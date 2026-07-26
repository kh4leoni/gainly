"use client";

// Workout-level plumbing shared by the classic and focus loggers: the workout
// query, the idempotent workout_logs row, the day note, the set roll-up that
// gates "Merkitse valmiiksi", and the complete mutation.

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getScheduledWorkout } from "@/lib/queries/workouts";
import { toast } from "@/components/ui/use-toast";
import { completeWorkout, ensureWorkoutLog } from "@/lib/offline/writes";
import {
  hydrateSetLogs,
  hydrateWorkoutLog,
  mergeById,
  useDeletedSetIds,
  useLocalScheduledWorkout,
  useLocalSetLogs,
  useLocalWorkoutLog,
} from "@/lib/offline/reads";

export function useWorkoutSession(scheduledWorkoutId: string) {
  const supabase = createClient();
  const qc = useQueryClient();
  const [showCelebration, setShowCelebration] = useState(false);

  const { data: workout, error: workoutError, isLoading: workoutLoading } = useQuery({
    queryKey: ["workout", scheduledWorkoutId],
    queryFn: () => getScheduledWorkout(supabase, scheduledWorkoutId),
    // Don't bubble RLS / network failures to a parent boundary —
    // the offline / cross-user case has to render a friendly fallback
    // instead of crashing the whole tree.
    retry: false,
    throwOnError: false,
  });

  const [workoutLogId, setWorkoutLogId] = useState<string | null>(null);
  const [dayNote, setDayNote] = useState("");
  const [savedDayNote, setSavedDayNote] = useState("");
  const [dayNoteSaving, setDayNoteSaving] = useState(false);
  const [dayNoteSaved, setDayNoteSaved] = useState(false);
  const localWorkoutLog = useLocalWorkoutLog(scheduledWorkoutId);
  const localScheduledWorkout = useLocalScheduledWorkout(scheduledWorkoutId);

  useEffect(() => {
    if (!workout) return;
    const clientId = workout.client_id;
    if (!clientId) return;
    let cancelled = false;
    (async () => {

      let serverId: string | null = null;
      let serverNotes: string | null = null;
      try {
        const { data: existing } = await supabase
          .from("workout_logs")
          .select("id, notes, scheduled_workout_id, client_id, logged_at, updated_at")
          .eq("scheduled_workout_id", scheduledWorkoutId)
          .eq("client_id", clientId)
          .order("logged_at", { ascending: true })
          .limit(1);
        if (existing && existing[0]) {
          serverId = existing[0].id;
          serverNotes = existing[0].notes;
          await hydrateWorkoutLog(existing[0]);
        }
      } catch {
        // offline — fall through to local
      }

      if (cancelled) return;

      const local = await ensureWorkoutLog({
        scheduled_workout_id: scheduledWorkoutId,
        client_id: clientId,
        existingId: serverId,
      });
      if (cancelled) return;
      setWorkoutLogId(local.id);
      const seeded = serverNotes ?? local.notes ?? "";
      setDayNote(seeded);
      setSavedDayNote(seeded);
    })();
    return () => { cancelled = true; };
  }, [workout, scheduledWorkoutId, supabase]);

  useEffect(() => {
    if (localWorkoutLog && !workoutLogId) setWorkoutLogId(localWorkoutLog.id);
  }, [localWorkoutLog, workoutLogId]);

  const dayNoteDirty = dayNote.trim() !== savedDayNote.trim();

  async function saveDayNote() {
    if (!workoutLogId || !dayNoteDirty) return;
    setDayNoteSaving(true);
    try {
      const trimmed = dayNote.trim();
      await supabase.from("workout_logs").update({ notes: trimmed || null }).eq("id", workoutLogId);
      setSavedDayNote(trimmed);
      setDayNoteSaved(true);
      setTimeout(() => setDayNoteSaved(false), 1500);
    } finally {
      setDayNoteSaving(false);
    }
  }

  const complete = useMutation({
    mutationFn: async () => {
      const clientId = workout?.client_id;
      if (!clientId) throw new Error("not signed in");
      await completeWorkout({
        scheduled_workout_id: scheduledWorkoutId,
        client_id: clientId,
        scheduled_date: null,
        program_id: null,
        day_id: null,
      });
    },
    onSuccess: () => {
      const clientId = workout?.client_id;
      qc.invalidateQueries({ queryKey: ["workout", scheduledWorkoutId] });
      qc.invalidateQueries({ queryKey: ["set_logs"] });
      if (clientId) {
        qc.invalidateQueries({ queryKey: ["today", clientId] });
        qc.invalidateQueries({ queryKey: ["schedule", clientId] });
        qc.invalidateQueries({ queryKey: ["compliance", clientId] });
        qc.invalidateQueries({ queryKey: ["streak", clientId] });
        qc.invalidateQueries({ queryKey: ["prs", clientId] });
        qc.invalidateQueries({ queryKey: ["past-workouts", clientId] });
      }
      qc.invalidateQueries({ queryKey: ["coach-dashboard"] });
      qc.invalidateQueries({ queryKey: ["client-workouts"] });
      setShowCelebration(true);
    },
    onError: (e: any) => {
      toast({ title: "Virhe tallennuksessa", description: e?.message ?? "Yritä uudelleen." });
    },
  });

  const isCompleted = workout?.status === "completed" || localScheduledWorkout?.status === "completed";

  // All confirmed set_logs for this workout — gates the complete button.
  const localSets = useLocalSetLogs(workoutLogId);
  const deletedSetIds = useDeletedSetIds(workoutLogId);
  const { data: serverLoggedSets = [] } = useQuery({
    queryKey: ["set_logs", workoutLogId],
    enabled: !!workoutLogId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("set_logs")
        .select("id, workout_log_id, exercise_id, program_exercise_id, set_number, weight, reps, rpe, is_pr, estimated_1rm, updated_at")
        .eq("workout_log_id", workoutLogId!);
      if (error) throw error;
      if (data) await hydrateSetLogs(data);
      return data ?? [];
    },
  });
  const loggedSets = useMemo(
    () => mergeById(serverLoggedSets, localSets ?? []).filter((s) => !deletedSetIds.has(s.id)),
    [serverLoggedSets, localSets, deletedSetIds],
  );

  return {
    workout, workoutError, workoutLoading,
    workoutLogId, isCompleted, loggedSets,
    dayNote, setDayNote, dayNoteDirty, dayNoteSaving, dayNoteSaved, saveDayNote,
    complete, showCelebration, setShowCelebration,
  };
}

// Per-exercise target/done roll-up. `kind` decides what counts as "all sets":
// free exercises are a single marker row, cardio uses `sets`, lifting uses the
// per-set config length.
export function exerciseProgress(exercises: any[], loggedSets: { program_exercise_id?: string | null }[]) {
  const setCountByPe = new Map<string, number>();
  for (const s of loggedSets) {
    const id = s.program_exercise_id as string | null;
    if (id) setCountByPe.set(id, (setCountByPe.get(id) ?? 0) + 1);
  }
  return exercises.map((pe: any) => {
    const kind = pe.exercises?.kind ?? "lifting";
    const target =
      kind === "free"
        ? 1
        : kind === "cardio"
          ? (pe.sets ?? 1)
          : (pe.set_configs?.length ?? pe.sets ?? 3);
    const done = setCountByPe.get(pe.id) ?? 0;
    return { id: pe.id, target, done, name: pe.exercises?.name ?? "Harjoitus" };
  });
}

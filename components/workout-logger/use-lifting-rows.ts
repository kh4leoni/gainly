"use client";

// Set-row state machine for a single lifting prescription: seeds rows from the
// program, merges server + Dexie logs (LWW), and owns confirm / unconfirm /
// auto-unconfirm-on-edit plus the persistent per-exercise note.
//
// Both loggers consume this so the two views write identical data.

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getLastSetsByReps } from "@/lib/queries/workouts";
import { toast } from "@/components/ui/use-toast";
import { deleteSet, logSet, saveExerciseNote } from "@/lib/offline/writes";
import { getDB } from "@/lib/offline/db";
import {
  hydrateExerciseNote,
  hydrateSetLogs,
  mergeById,
  useLocalExerciseNote,
  useLocalSetLogsAndDeleted,
} from "@/lib/offline/reads";
import {
  RPE_STEPS,
  type RowState,
  type SetConfig,
  resolveHeaderCfgs,
  resolveInitialRows,
} from "./shared";

export function useLiftingRows({
  programExercise, workoutLogId, clientId,
}: {
  programExercise: any;
  workoutLogId: string | null;
  clientId: string;
}) {
  const supabase = createClient();
  const qc = useQueryClient();

  const targetSets: number = (programExercise.set_configs?.length) ?? programExercise.sets ?? 3;
  const exerciseId: string | null = programExercise.exercise_id ?? null;

  const [rows, setRows] = useState<RowState[]>(() => resolveInitialRows(programExercise));

  // ── Exercise note ──
  // Persistent per-exercise note keyed by (client, exercise) — survives across
  // workouts so the athlete sees their own reminder every time this movement
  // comes up. Local-first (Dexie) so it works offline and syncs later.
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  const localNote = useLocalExerciseNote(clientId, exerciseId);

  // Seed the server note into Dexie once so it's there when offline.
  useEffect(() => {
    if (!clientId || !exerciseId) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("client_exercise_notes")
        .select("client_id, exercise_id, notes, updated_at")
        .eq("client_id", clientId)
        .eq("exercise_id", exerciseId)
        .maybeSingle();
      if (cancelled || !data) return;
      await hydrateExerciseNote(data);
    })();
    return () => { cancelled = true; };
  }, [clientId, exerciseId, supabase]);

  // Seed the textarea from the stored note the first time it resolves.
  const noteSeededRef = useRef(false);
  useEffect(() => {
    if (noteSeededRef.current || localNote === undefined) return;
    noteSeededRef.current = true;
    if (localNote?.notes) { setNoteText(localNote.notes); setNoteOpen(true); }
  }, [localNote]);

  const savedNote = localNote?.notes ?? "";
  const noteDirty = noteText.trim() !== savedNote;

  async function handleSaveNote() {
    if (!clientId || !exerciseId || !noteDirty) return;
    setNoteSaving(true);
    try {
      await saveExerciseNote(clientId, exerciseId, noteText);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 1500);
    } finally {
      setNoteSaving(false);
    }
  }

  // ── Edellinen suoritus -hint: viime kerran painot per toistomäärä ──
  const { data: lastByReps } = useQuery({
    queryKey: ["last-by-reps", clientId, exerciseId],
    queryFn: () => getLastSetsByReps(supabase, clientId, exerciseId!),
    enabled: !!clientId && !!exerciseId,
    staleTime: 60_000,
  });

  // Apply suggestion: kun lastByReps latautuu, jos rivin reps täsmää aiempaan
  // suoritukseen ja painoa ei ole muokattu (weight === initialWeight) → täytä
  // weight viime kerran painolla. Säilytä initialWeight (ohjelman target)
  // ennallaan, jotta carry-forward-logiikka tunnistaa silti "mirroroitumisen"
  // toistomäärien välillä.
  const appliedHintRef = useRef(false);
  useEffect(() => {
    if (!lastByReps || appliedHintRef.current) return;
    appliedHintRef.current = true;
    setRows((prev) => prev.map((r) => {
      if (r.confirmed || r.setLogId) return r;
      const repsNum = r.reps ? parseInt(r.reps, 10) : null;
      if (repsNum === null || Number.isNaN(repsNum)) return r;
      if (r.weight !== r.initialWeight) return r;
      // Valmentajan paino (tarkka tai välin keskikohta) on ehdotus sellaisenaan —
      // älä korvaa sitä edellisellä suorituksella. Historiapaino täyttää vain
      // täysin tyhjän kentän (valmentaja ei antanut painoa lainkaan).
      if (r.weight.trim() !== "") return r;
      const hint = lastByReps.get(repsNum);
      if (!hint) return r;
      return { ...r, weight: String(hint.weight) };
    }));
  }, [lastByReps]);

  const { sets: localSets, deletedIds } = useLocalSetLogsAndDeleted(workoutLogId);
  const { data: serverSets = [] } = useQuery({
    queryKey: ["set_logs", workoutLogId, programExercise.id],
    enabled: !!workoutLogId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("set_logs").select("id, workout_log_id, exercise_id, program_exercise_id, set_number, weight, reps, rpe, is_pr, estimated_1rm, updated_at")
        .eq("workout_log_id", workoutLogId!)
        .eq("program_exercise_id", programExercise.id)
        .order("set_number");
      if (error) throw error;
      if (data) await hydrateSetLogs(data);
      return data ?? [];
    },
  });
  const sets = useMemo(() => {
    const localForExercise = localSets.filter((s) => s.program_exercise_id === programExercise.id);
    return mergeById(serverSets, localForExercise)
      .filter((s) => !deletedIds.has(s.id))
      .sort((a, b) => (a.set_number ?? 0) - (b.set_number ?? 0));
  }, [serverSets, localSets, deletedIds, programExercise.id]);

  const syncedById = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const l of localSets) map.set(l.id, l.synced === 1);
    return map;
  }, [localSets]);

  useEffect(() => {
    setRows((prev) => prev.map((r, i) => {
      const setNumber = i + 1;
      const match = sets.find((s) => s.set_number === setNumber);
      if (!match) {
        if (!r.confirmed && r.setLogId === null) return r;
        return { ...r, confirmed: false, setLogId: null, isPr: false, synced: true };
      }
      const dbRpeIdx = match.rpe === null
        ? -1
        : (RPE_STEPS as readonly number[]).indexOf(match.rpe as number);
      const synced = syncedById.has(match.id) ? syncedById.get(match.id)! : true;
      return {
        ...r,
        weight: match.weight != null ? String(match.weight) : r.weight,
        reps: match.reps != null ? String(match.reps) : r.reps,
        rpeIdx: dbRpeIdx >= 0 ? dbRpeIdx : r.rpeIdx,
        confirmed: true,
        setLogId: match.id,
        isPr: !!match.is_pr,
        synced,
      };
    }));
  }, [sets, syncedById]);

  // Tracks rows where the user hit unconfirm while add was still in-flight,
  // so add.onSuccess doesn't re-confirm them.
  const cancelledRef = useRef(new Set<number>());

  const add = useMutation({
    mutationFn: async ({ rowIdx, row }: { rowIdx: number; row: RowState }) => {
      if (!workoutLogId) throw new Error("no workout log");
      const setNumber = rowIdx + 1;
      const rpe: number | null = row.rpeIdx >= 0 ? RPE_STEPS[row.rpeIdx] ?? null : null;
      const inserted = await logSet({
        workout_log_id: workoutLogId,
        exercise_id: programExercise.exercise_id,
        program_exercise_id: programExercise.id,
        set_number: setNumber,
        weight: row.weight ? Number(row.weight) : null,
        reps: row.reps ? Number(row.reps) : null,
        rpe,
      });
      return { rowIdx, id: inserted.id };
    },
    onSuccess: ({ rowIdx, id }) => {
      if (cancelledRef.current.has(rowIdx)) {
        cancelledRef.current.delete(rowIdx);
        return;
      }
      setRows((prev) => prev.map((r, i) => i === rowIdx ? { ...r, confirmed: true, setLogId: id } : r));
      qc.invalidateQueries({ queryKey: ["set_logs"] });
    },
    onError: (e: any, { rowIdx }) => {
      cancelledRef.current.delete(rowIdx);
      setRows((prev) => prev.map((r, i) => i === rowIdx ? { ...r, confirmed: false } : r));
      toast({ title: "Sarjan tallennus epäonnistui", description: e?.message ?? "Yritä uudelleen." });
    },
  });

  const unconfirm = useMutation({
    mutationFn: async (rowIdx: number) => {
      const row = rows[rowIdx];
      // First try the confirmed row's cached id.
      let id = row?.setLogId ?? null;

      if (!id && workoutLogId) {
        // Closure is stale — query Dexie directly for the freshest data.
        const setNumber = rowIdx + 1;
        const fresh = await getDB()
          .set_logs.where("workout_log_id").equals(workoutLogId)
          .filter(
            (s) =>
              s.set_number === setNumber &&
              s.program_exercise_id === programExercise.id &&
              s.deleted !== 1,
          )
          .first();
        id = fresh?.id ?? null;
      }

      if (!id || !workoutLogId) return;
      cancelledRef.current.add(rowIdx);
      await deleteSet(id, workoutLogId);
    },
    onSuccess: (_d, rowIdx) => {
      setRows((prev) => prev.map((r, i) => i === rowIdx ? { ...r, confirmed: false, setLogId: null, isPr: false, synced: true } : r));
    },
    onError: (_e, rowIdx) => {
      cancelledRef.current.delete(rowIdx);
    },
  });

  function confirmRow(i: number) {
    const row = rows[i];
    if (!row || row.confirmed) return;
    cancelledRef.current.delete(i);
    // Carry the just-confirmed weight/reps forward to subsequent unconfirmed
    // rows — but only if the next row hasn't been edited (still matches its
    // own program target) AND the two rows were programmed to mirror each
    // other (same initial target). Skips per-set varying schemes like 8/6/4
    // reps where each row was meant to differ.
    setRows((prev) => prev.map((r, idx) => {
      if (idx === i) return { ...r, confirmed: true };
      if (idx > i && !r.confirmed) {
        const untouchedW = r.weight === r.initialWeight;
        const untouchedR = r.reps === r.initialReps;
        const mirroredW = row.initialWeight === r.initialWeight;
        const mirroredR = row.initialReps === r.initialReps;
        return {
          ...r,
          weight: untouchedW && mirroredW ? row.weight : r.weight,
          reps: untouchedR && mirroredR ? row.reps : r.reps,
        };
      }
      return r;
    }));
    add.mutate({ rowIdx: i, row });
  }

  function updateRow(i: number, patch: Partial<RowState>) {
    const cur = rows[i];
    if (cur?.confirmed) {
      // Auto-unconfirm: value changed on a saved set — delete it and mark editable.
      const id = cur.setLogId;
      if (id && workoutLogId) {
        cancelledRef.current.add(i);
        void deleteSet(id, workoutLogId).catch(() => {});
      }
      setRows((prev) => prev.map((r, idx) =>
        idx === i ? { ...r, ...patch, confirmed: false, setLogId: null, isPr: false, synced: true } : r
      ));
    } else {
      setRows((prev) => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
    }
  }

  const confirmedCount = rows.filter((r) => r.confirmed).length;
  const allDone = confirmedCount === targetSets;

  // Active set = first incomplete. Highlighted in-place; no row re-ordering.
  const firstOpenIdx = rows.findIndex((r) => !r.confirmed);

  const headerCfgs: SetConfig[] = resolveHeaderCfgs(programExercise, targetSets);

  return {
    rows, targetSets, exerciseId,
    confirmRow, updateRow, unconfirm,
    confirmedCount, allDone, firstOpenIdx, headerCfgs,
    note: {
      open: noteOpen, setOpen: setNoteOpen,
      text: noteText, setText: setNoteText,
      dirty: noteDirty, saving: noteSaving, saved: noteSaved,
      save: handleSaveNote,
    },
  };
}

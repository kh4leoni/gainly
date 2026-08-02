"use client";

// The workout logger: every exercise stacked on one page as an accordion card,
// opening to one card per set. Data layer lives in use-workout-session.ts and
// use-lifting-rows.ts; the card itself is lifting-block.tsx.

import { useState } from "react";
import { WorkoutHeader } from "./workout-header";
import { RestPill, REST_SECONDS } from "./rest-pill";
import { CardioExerciseBlock, FreeExerciseBlock } from "./alt-blocks";
import { WorkoutCelebration, WorkoutMissing, WorkoutSkeleton } from "./states";
import { LiftingExerciseBlock } from "./lifting-block";
import { exerciseProgress, useWorkoutSession } from "./use-workout-session";

// ── Main logger ───────────────────────────────────────────────────────────────
export function WorkoutLogger({ scheduledWorkoutId }: { scheduledWorkoutId: string }) {
  // undefined = follow the first unfinished exercise; string/null = user's choice.
  const [openIdOverride, setOpenId] = useState<string | null | undefined>(undefined);
  // Rest clock: when the current rest began, and the target it climbs toward
  // ("+1 min" raises the target rather than moving the start).
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);
  const [restTarget, setRestTarget] = useState(REST_SECONDS);
  const {
    workout, workoutError, workoutLoading,
    workoutLogId, isCompleted, loggedSets,
    dayNote, setDayNote, dayNoteDirty, dayNoteSaving, dayNoteSaved, saveDayNote,
    complete, showCelebration, setShowCelebration,
  } = useWorkoutSession(scheduledWorkoutId);

  if (!workout) {
    // Still loading vs definitively missing. Missing usually means the
    // workout id was cached from another user (stale offline cache) or
    // the row was deleted server-side. Don't try to render the logger
    // shell — just say so.
    if (workoutError || !workoutLoading) return <WorkoutMissing />;
    return <WorkoutSkeleton />;
  }

  const day = workout.program_days;
  const exercises = (day?.program_exercises ?? []).slice().sort((a: any, b: any) => a.order_idx - b.order_idx);

  const targetsByPe = exerciseProgress(exercises, loggedSets);
  const pendingExercises = targetsByPe.filter((t: { done: number; target: number }) => t.done < t.target);
  const allSetsConfirmed = pendingExercises.length === 0 && exercises.length > 0;

  // Header roll-up: confirmed sets against the prescription.
  const setsTotal = targetsByPe.reduce((n: number, t: { target: number }) => n + t.target, 0);
  const setsDone = targetsByPe.reduce((n: number, t: { done: number; target: number }) => n + Math.min(t.done, t.target), 0);
  // Accordion: one exercise open at a time. `openId === undefined` means the
  // user hasn't touched it yet, so the first unfinished exercise is open —
  // resuming a half-done workout lands on the right card. An explicit null
  // (everything collapsed) is a deliberate choice and is left alone.
  const firstPendingId = pendingExercises[0]?.id ?? null;
  const openId = openIdOverride === undefined ? firstPendingId : openIdOverride;

  function nextPendingId(afterId: string): string | null {
    const idx = targetsByPe.findIndex((t: { id: string }) => t.id === afterId);
    const rest = targetsByPe.slice(idx + 1).concat(targetsByPe.slice(0, Math.max(0, idx)));
    return rest.find((t: { done: number; target: number }) => t.done < t.target)?.id ?? null;
  }

  if (showCelebration) {
    return (
      <WorkoutCelebration
        dayName={workout?.program_days?.name ?? "Treeni"}
        onEdit={() => setShowCelebration(false)}
      />
    );
  }

  return (
    <div className="client-app">
      <WorkoutHeader
        dayName={day?.name ?? "Treeni"}
        scheduledFor={workout.scheduled_date}
        setsDone={setsDone}
        setsTotal={setsTotal}
      />
      <RestPill
        startedAt={restStartedAt}
        targetSeconds={restTarget}
        onExtend={() => setRestTarget((t) => t + 60)}
        onSkip={() => setRestStartedAt(null)}
      />
      <div style={{ padding: "14px 12px 32px" }}>
      {(day?.program_weeks || day?.description) && (
        <div style={{ marginBottom: 14 }}>
          {day?.program_weeks && (
            <div style={{ fontSize: 12, color: "var(--c-text-muted)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "1.4px" }}>
              Viikko {day.program_weeks.week_number}
            </div>
          )}
          {day?.description && (
            <div style={{ fontSize: 14, color: "var(--c-text-muted)", fontStyle: "italic", marginTop: 8, lineHeight: 1.5 }}>
              {day.description}
            </div>
          )}
        </div>
      )}

      {isCompleted && (
        <div style={{
          background: "color-mix(in srgb, var(--c-success) 14%, transparent)",
          border: "none",
          borderRadius: "var(--r-lg)",
          padding: "12px 16px",
          marginBottom: 14,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--c-success)" }}>
            Treeni merkitty valmiiksi
            {workout.completed_at && (
              <span style={{ fontWeight: 400, color: "var(--c-text-muted)", marginLeft: 6 }}>
                {new Date(workout.completed_at).toLocaleDateString("fi-FI")}
              </span>
            )}
            <span style={{ fontWeight: 400, color: "var(--c-text-muted)", marginLeft: 6, fontSize: 12 }}>
              — voit muokata sarjoja
            </span>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {exercises.map((pe: any) => (
          <ExerciseBlock
            key={pe.id}
            programExercise={pe}
            workoutLogId={workoutLogId}
            clientId={workout.client_id}
            open={openId === pe.id}
            onToggle={() => setOpenId(openId === pe.id ? null : pe.id)}
            onAllDone={() => setOpenId(nextPendingId(pe.id))}
            onSetConfirmed={() => { setRestStartedAt(Date.now()); setRestTarget(REST_SECONDS); }}
          />
        ))}
        {exercises.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0", color: "var(--c-text-muted)", fontSize: 14 }}>
            Ei harjoituksia tässä treeniä.
          </div>
        )}
      </div>

      {/* Day note */}
      <div style={{ marginTop: 20 }}>
        <textarea
          value={dayNote}
          onChange={(e) => setDayNote(e.target.value)}
          placeholder="Muistiinpanoja treenistä…"
          rows={3}
          style={{
            width: "100%", resize: "none",
            background: "var(--c-surface)",
            border: "none", borderRadius: "var(--r-lg)",
            padding: "12px 14px", fontSize: 14, color: "var(--c-text)",
            fontFamily: "inherit", outline: "none", boxSizing: "border-box",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
          {dayNoteSaved && (
            <span style={{ fontSize: 12, color: "var(--c-success)", fontWeight: 600 }}>Tallennettu ✓</span>
          )}
          <button
            type="button"
            onClick={saveDayNote}
            disabled={!dayNoteDirty || dayNoteSaving}
            style={{
              padding: "8px 16px", borderRadius: "var(--r-md)", border: "none",
              background: dayNoteDirty ? "var(--c-pink)" : "var(--c-surface3)",
              color: dayNoteDirty ? "#fff" : "var(--c-text-subtle)",
              fontSize: 13, fontWeight: 700, fontFamily: "inherit",
              cursor: !dayNoteDirty || dayNoteSaving ? "default" : "pointer",
              transition: "all 0.15s",
            }}
          >
            {dayNoteSaving ? "Tallennetaan…" : "Tallenna"}
          </button>
        </div>
      </div>

      {/* Complete button — hidden once completed */}
      {!isCompleted && (
        <>
          <button
            onClick={() => complete.mutate()}
            disabled={complete.isPending || !allSetsConfirmed}
            title={!allSetsConfirmed ? "Merkitse kaikki sarjat tehdyksi ensin" : undefined}
            style={{
              marginTop: 20, width: "100%", padding: "15px", borderRadius: "var(--r-lg)",
              background: allSetsConfirmed ? "var(--c-green)" : "var(--c-surface2)",
              border: "none",
              color: allSetsConfirmed ? "#fff" : "var(--c-text-muted)",
              fontSize: 15, fontWeight: 700,
              cursor: complete.isPending || !allSetsConfirmed ? "not-allowed" : "pointer",
              fontFamily: "inherit",
              boxShadow: allSetsConfirmed ? "0 0 24px color-mix(in srgb, var(--c-success) 30%, transparent)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              opacity: complete.isPending ? 0.6 : 1, transition: "all 0.2s",
            }}
          >
            <svg width="40%" height="40%" viewBox="0 0 24 24" fill="none"
              stroke={allSetsConfirmed ? "white" : "var(--c-text-muted)"}
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            {complete.isPending ? "Tallennetaan..." : "Merkitse valmiiksi"}
          </button>
          {!allSetsConfirmed && (
            <div style={{
              marginTop: 10, fontSize: 12, color: "var(--c-text-muted)",
              textAlign: "center", lineHeight: 1.5,
            }}>
              Merkitse kaikki sarjat tehdyksi ennen treenin tallennusta
              {pendingExercises.length > 0 && pendingExercises.length <= 3 && (
                <div style={{ marginTop: 4, fontSize: 11, color: "var(--c-text-subtle)" }}>
                  Puuttuu: {pendingExercises.map((p: { name: string; done: number; target: number }) => `${p.name} (${p.done}/${p.target})`).join(", ")}
                </div>
              )}
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}

// ── Exercise block dispatcher ─────────────────────────────────────────────────
// Only lifting blocks take part in the accordion — cardio and free blocks are
// single rows with nothing to collapse, so they always render open.
function ExerciseBlock({
  programExercise, workoutLogId, clientId, open, onToggle, onAllDone, onSetConfirmed,
}: {
  programExercise: any;
  workoutLogId: string | null;
  clientId: string;
  open: boolean;
  onToggle: () => void;
  onAllDone: () => void;
  onSetConfirmed: () => void;
}) {
  const kind: string = programExercise.exercises?.kind ?? "lifting";
  if (kind === "free") {
    return <FreeExerciseBlock programExercise={programExercise} workoutLogId={workoutLogId} />;
  }
  if (kind === "cardio") {
    return <CardioExerciseBlock programExercise={programExercise} workoutLogId={workoutLogId} />;
  }
  return (
    <LiftingExerciseBlock
      programExercise={programExercise}
      workoutLogId={workoutLogId}
      clientId={clientId}
      open={open}
      onToggle={onToggle}
      onAllDone={onAllDone}
      onSetConfirmed={onSetConfirmed}
    />
  );
}

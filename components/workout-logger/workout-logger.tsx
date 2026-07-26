"use client";

// Classic logger: every exercise stacked on one page, each with a table of set
// rows. Selectable from settings ("Klassinen näkymä"); the default is the focus
// logger in focus-logger.tsx. Both share the data layer — see use-workout-session.ts
// and use-lifting-rows.ts.

import { useState } from "react";
import { ExerciseInfoDialog } from "@/components/client/exercise-info-dialog";
import { ExerciseHistoryDialog } from "@/components/client/exercise-history-dialog";
import { usePageTitle } from "@/lib/page-title-context";
import { PlateLoaderDialog } from "@/components/client/plate-loader-dialog";
import { CardioExerciseBlock, FreeExerciseBlock } from "./alt-blocks";
import { WorkoutCelebration, WorkoutMissing, WorkoutSkeleton } from "./states";
import { RPE_STEPS, type RowState, caretToEnd, rpeLabel } from "./shared";
import { useLiftingRows } from "./use-lifting-rows";
import { exerciseProgress, useWorkoutSession } from "./use-workout-session";

// ── Main logger ───────────────────────────────────────────────────────────────
export function WorkoutLogger({ scheduledWorkoutId }: { scheduledWorkoutId: string }) {
  const {
    workout, workoutError, workoutLoading,
    workoutLogId, isCompleted, loggedSets,
    dayNote, setDayNote, dayNoteDirty, dayNoteSaving, dayNoteSaved, saveDayNote,
    complete, showCelebration, setShowCelebration,
  } = useWorkoutSession(scheduledWorkoutId);

  // Publish workout day name as the shell's page title so the large→compact
  // title handoff (scroll-driven fade) applies to the logger view too.
  usePageTitle(workout?.program_days?.name ?? "Treeni");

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
      <div style={{ padding: "20px 14px 32px" }}>
      {/* Header — day name is rendered by the shell (large→compact title handoff) */}
      {(day?.program_weeks || day?.description) && (
        <div style={{ marginBottom: 18 }}>
          {day?.program_weeks && (
            <div style={{ fontSize: 11, color: "var(--c-text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>
              Viikko {day.program_weeks.week_number}
            </div>
          )}
          {day?.description && (
            <div style={{ fontSize: 13, color: "var(--c-text-muted)", fontStyle: "italic", marginTop: 8, lineHeight: 1.5 }}>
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

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {exercises.map((pe: any) => (
          <ExerciseBlock
            key={pe.id}
            programExercise={pe}
            workoutLogId={workoutLogId}
            clientId={workout.client_id}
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
function ExerciseBlock({ programExercise, workoutLogId, clientId }: { programExercise: any; workoutLogId: string | null; clientId: string }) {
  const kind: string = programExercise.exercises?.kind ?? "lifting";
  if (kind === "free") {
    return <FreeExerciseBlock programExercise={programExercise} workoutLogId={workoutLogId} />;
  }
  if (kind === "cardio") {
    return <CardioExerciseBlock programExercise={programExercise} workoutLogId={workoutLogId} />;
  }
  return <LiftingExerciseBlock programExercise={programExercise} workoutLogId={workoutLogId} clientId={clientId} />;
}

// ── Lifting block ─────────────────────────────────────────────────────────────
function LiftingExerciseBlock({ programExercise, workoutLogId, clientId }: { programExercise: any; workoutLogId: string | null; clientId: string }) {
  const {
    rows, targetSets, exerciseId,
    confirmRow, updateRow, unconfirm,
    confirmedCount, allDone, firstOpenIdx, headerCfgs,
    note,
  } = useLiftingRows({ programExercise, workoutLogId, clientId });

  return (
    <div style={{
      background: allDone ? "color-mix(in srgb, var(--c-success) 7%, var(--c-surface))" : "var(--c-surface)",
      border: "none",
      borderRadius: "var(--r-xl)",
      overflow: "hidden",
    }}>
      {/* ── Card header ── */}
      <div style={{ padding: "14px 16px 12px", display: "flex", alignItems: "flex-start", gap: 12 }}>
        {/* Progress circle */}
        <div style={{
          width: 36, height: 36, borderRadius: "50%", flexShrink: 0,
          border: "none",
          display: "flex", alignItems: "center", justifyContent: "center",
          background: allDone ? "var(--c-success)" : "var(--c-surface2)",
          transition: "all 0.2s",
        }}>
          {allDone
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            : <span style={{ fontSize: 11, fontWeight: 700, color: "var(--c-text-muted)" }}>{confirmedCount}/{targetSets}</span>
          }
        </div>

        {/* Name + meta */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "var(--c-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {programExercise.exercises?.name ?? "Harjoitus"}
          </div>
          {/* Coach's per-exercise note — the extra instruction for THIS prescription
              (e.g. "eka sarja x-tekniikalla"). Surfaced right under the name so it's
              read before the sets, not buried below the table. */}
          {programExercise.notes && (
            <div style={{
              marginTop: 6,
              background: "color-mix(in srgb, var(--c-pink) 12%, transparent)",
              border: "none",
              borderRadius: "var(--r-md)",
              padding: "8px 10px",
              fontSize: 13, lineHeight: 1.45, color: "var(--c-text)",
              whiteSpace: "pre-wrap",
              display: "flex", gap: 8,
            }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-pink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span>{programExercise.notes}</span>
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            {(
              <ExerciseInfoDialog
                exercises={[{
                  name: programExercise.exercises?.name ?? "Harjoitus",
                  instructions: programExercise.exercises?.instructions ?? null,
                  video_path: programExercise.exercises?.video_path ?? null,
                }]}
                trigger={
                  <button
                    type="button"
                    title="Katso harjoitteen kuvaus"
                    style={{
                      flexShrink: 0, width: 30, height: 30, borderRadius: "50%", border: "none",
                      background: "var(--c-surface2)",
                      color: "var(--c-text-muted)",
                      display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                  </button>
                }
              />
            )}
            {(() => {
              const idx = firstOpenIdx >= 0 ? firstOpenIdx : rows.length - 1;
              const rawW = rows[idx]?.weight;
              const parsed = rawW && rawW.trim() !== "" ? parseFloat(rawW) : NaN;
              // Fall back to the prescribed weight; a range ("160-170") coerces to its
              // lower bound so the plate loader still has a numeric starting point.
              const cfgW = headerCfgs[idx]?.weight;
              const cfgNum = cfgW != null ? parseFloat(String(cfgW)) : NaN;
              const w = Number.isFinite(parsed) ? parsed : Number.isFinite(cfgNum) ? cfgNum : null;
              return (
                <PlateLoaderDialog
                  exerciseName={programExercise.exercises?.name ?? "Harjoitus"}
                  nextSetNumber={idx + 1}
                  nextSetWeight={w}
                  trigger={
                    <button
                      type="button"
                      title="Laske levyt"
                      style={{
                        flexShrink: 0, height: 30, padding: "0 10px",
                        borderRadius: "var(--r-lg)", border: "none",
                        background: "var(--c-surface2)",
                        color: "var(--c-text-muted)",
                        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5,
                        cursor: "pointer", fontFamily: "inherit",
                        fontSize: 11, fontWeight: 700,
                        transition: "all 0.15s",
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="6" width="3" height="12" rx="0.5" />
                        <rect x="8" y="3" width="4" height="18" rx="0.5" />
                        <rect x="14" y="9" width="7" height="6" rx="0.5" />
                      </svg>
                      Levyt
                    </button>
                  }
                />
              );
            })()}
            {exerciseId && clientId && (
              <ExerciseHistoryDialog
                exerciseName={programExercise.exercises?.name ?? "Harjoitus"}
                exerciseId={exerciseId}
                clientId={clientId}
                trigger={
                  <button
                    type="button"
                    title="Liikkeen historia"
                    style={{
                      flexShrink: 0, height: 30, padding: "0 10px",
                      borderRadius: "var(--r-lg)", border: "none",
                      background: "var(--c-surface2)",
                      color: "var(--c-text-muted)",
                      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5,
                      cursor: "pointer", fontFamily: "inherit",
                      fontSize: 11, fontWeight: 700,
                      transition: "all 0.15s",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <polyline points="12 7 12 12 15 14" />
                    </svg>
                    Historia
                  </button>
                }
              />
            )}
            <button
              type="button"
              onClick={() => { note.setOpen((o) => !o); }}
              title="Lisää muistiinpano"
              style={{
                flexShrink: 0, width: 24, height: 24, borderRadius: "50%", border: "none",
                background: note.open ? "color-mix(in srgb, var(--c-pink) 16%, transparent)" : "var(--c-surface2)",
                color: note.open ? "var(--c-pink)" : "var(--c-text-muted)",
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <svg width="40%" height="40%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>

          {/* Static per-set target list. Active row highlighted in place. */}
          <div style={{ marginTop: 4, display: "flex", flexDirection: "column", gap: 2 }}>
            {headerCfgs.map((c, i) => {
              const repsLbl = c.reps ? `${c.reps} toistoa` : "— toistoa";
              const weightLbl = c.weight != null ? `, ${c.weight} kg` : "";
              const rpeLbl = c.rpe ? `, rpe ${c.rpe === "5" ? "<6" : c.rpe}` : "";
              const isActive = i === firstOpenIdx;
              const isDone = rows[i]?.confirmed ?? false;
              return (
                <div key={i} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? "var(--c-pink)" : isDone ? "var(--c-text-subtle)" : "var(--c-text-muted)",
                  textDecoration: isDone ? "line-through" : "none",
                  letterSpacing: isActive ? "-0.1px" : 0,
                }}>
                  <span style={{
                    display: "inline-block",
                    width: 6, height: 6, borderRadius: "50%",
                    background: isActive ? "var(--c-pink)" : "transparent",
                    boxShadow: isActive ? "0 0 8px var(--c-pink-glow)" : "none",
                    flexShrink: 0,
                  }} />
                  <span>sarja {i + 1}: {repsLbl}{weightLbl}{rpeLbl}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Table ── */}
      <div style={{ paddingBottom: 4 }}>
        <div style={{
          display: "grid", gridTemplateColumns: "16px minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1.1fr) clamp(34px, 9vw, 44px)",
          gap: 2, padding: "0 clamp(4px, 1.5vw, 8px) 6px",
          borderBottom: "1px solid var(--c-border)",
        }}>
          <span style={{ fontSize: 10, color: "var(--c-text-subtle)", fontWeight: 600 }}>#</span>
          <span style={{ fontSize: 10, color: "var(--c-text-muted)", fontWeight: 600, textAlign: "center" }}>Paino (kg)</span>
          <span style={{ fontSize: 10, color: "var(--c-text-muted)", fontWeight: 600, textAlign: "center" }}>Toistot</span>
          <span style={{ fontSize: 10, color: "var(--c-pink)", fontWeight: 600, textAlign: "center" }}>RPE</span>
          <span />
        </div>

        {rows.map((row, i) => (
          <SetTableRow
            key={i}
            rowNum={i + 1}
            row={row}
            onChange={(patch) => updateRow(i, patch)}
            onConfirm={() => confirmRow(i)}
            onUnconfirm={() => unconfirm.mutate(i)}
          />
        ))}
      </div>

      {/* Client note */}
      {note.open && (
        <div style={{ borderTop: "1px solid var(--c-border)", padding: "10px 12px" }}>
          <textarea
            autoFocus={!note.text}
            value={note.text}
            onChange={(e) => note.setText(e.target.value)}
            placeholder="Muistiinpano tähän liikkeeseen…"
            rows={2}
            style={{
              width: "100%", resize: "none", background: "var(--c-surface2)",
              border: "none", borderRadius: "var(--r-md)",
              padding: "8px 10px", fontSize: 13, color: "var(--c-text)",
              fontFamily: "inherit", outline: "none", boxSizing: "border-box",
            }}
          />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            {note.saved && (
              <span style={{ fontSize: 12, color: "var(--c-success)", fontWeight: 600 }}>Tallennettu ✓</span>
            )}
            <button
              type="button"
              onClick={note.save}
              disabled={!note.dirty || note.saving}
              style={{
                padding: "7px 14px", borderRadius: "var(--r-md)", border: "none",
                background: note.dirty ? "var(--c-pink)" : "var(--c-surface3)",
                color: note.dirty ? "#fff" : "var(--c-text-subtle)",
                fontSize: 13, fontWeight: 700, fontFamily: "inherit",
                cursor: !note.dirty || note.saving ? "default" : "pointer",
                transition: "all 0.15s",
              }}
            >
              {note.saving ? "Tallennetaan…" : "Tallenna"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Shared stepper cell ───────────────────────────────────────────────────────
function StepperCell({
  display, disabled, onDec, onInc, canDec, canInc,
  rawValue, onRawChange, inputMode,
}: {
  display: string;
  disabled: boolean;
  onDec: () => void;
  onInc: () => void;
  canDec: boolean;
  canInc: boolean;
  rawValue?: string;
  onRawChange?: (v: string) => void;
  inputMode?: "decimal" | "numeric";
}) {
  function btn(active: boolean, onClick: () => void, kind: "plus" | "minus") {
    const stroke = (!active || disabled) ? "var(--c-text-subtle)" : "var(--c-text)";
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={!active || disabled}
        aria-label={kind === "plus" ? "Lisää" : "Vähennä"}
        style={{
          width: "clamp(24px, 6.5vw, 30px)", height: "clamp(24px, 6.5vw, 30px)",
          borderRadius: "50%", flexShrink: 0,
          background: (!active || disabled) ? "transparent" : "var(--c-surface3)",
          border: "none",
          cursor: (!active || disabled) ? "default" : "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 0,
          transition: "background 0.1s",
        }}
      >
        <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none"
          stroke={stroke} strokeWidth="3" strokeLinecap="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          {kind === "plus" && <line x1="12" y1="5" x2="12" y2="19" />}
        </svg>
      </button>
    );
  }

  const centerStyle: React.CSSProperties = {
    flex: 1, textAlign: "center", lineHeight: 1,
    fontSize: "clamp(14px, 3.8vw, 16px)", fontWeight: 700,
    color: display === "–" ? "var(--c-text-subtle)" : "var(--c-text)",
    background: disabled ? "transparent" : "var(--c-surface2)",
    border: "none",
    borderRadius: "var(--r-sm)", padding: "9px 0",
    minWidth: 0, outline: "none",
    fontFamily: "inherit",
    fontVariantNumeric: "tabular-nums",
    overflow: "hidden",
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
      {btn(canDec, onDec, "minus")}
      {onRawChange ? (
        <input
          // type="text" (not "number") so the caret is addressable: number
          // inputs reject setSelectionRange. inputMode keeps the numeric keypad.
          type="text"
          inputMode={inputMode ?? "decimal"}
          value={rawValue ?? ""}
          // iOS numeric keypad has no period — Finns type a comma. Normalise to
          // a dot at the boundary so every downstream parseFloat/Number is safe.
          onChange={(e) => onRawChange(e.target.value.replace(/,/g, "."))}
          disabled={disabled}
          placeholder="–"
          style={{ ...centerStyle, width: "100%", minWidth: 0 }}
          // Borderless by design, so focus is signalled by a filled tint instead
          // of an outline — same affordance, no edge line.
          onFocus={(e) => {
            if (!disabled) e.currentTarget.style.background = "color-mix(in srgb, var(--c-pink) 18%, var(--c-surface2))";
            caretToEnd(e.currentTarget);
          }}
          // Also on click/tap: covers tapping an already-focused field, where
          // focus doesn't refire but iOS still re-places the caret at the touch.
          onClick={(e) => caretToEnd(e.currentTarget)}
          onBlur={(e) => { e.target.style.background = disabled ? "transparent" : "var(--c-surface2)"; }}
        />
      ) : (
        // Static value (e.g. RPE "6.5"): never clip. Real iOS Safari renders
        // digits slightly wider than Chrome's device emulation, so overflow:hidden
        // here hid the value entirely on iPhone. Let it show, single line.
        <div style={{ ...centerStyle, overflow: "visible", whiteSpace: "nowrap" }}>{display}</div>
      )}
      {btn(canInc, onInc, "plus")}
    </div>
  );
}

// ── Set table row ─────────────────────────────────────────────────────────────
function SetTableRow({
  rowNum, row, onChange, onConfirm, onUnconfirm,
}: {
  rowNum: number;
  row: RowState;
  onChange: (patch: Partial<RowState>) => void;
  onConfirm: () => void;
  onUnconfirm: () => void;
}) {
  const inputsDisabled = false;
  const weightNum = row.weight !== "" ? parseFloat(row.weight) : null;
  function decWeight() {
    if (weightNum === null || weightNum <= 0) return;
    const next = Math.max(0, weightNum - 2.5);
    onChange({ weight: next === 0 ? "0" : String(next) });
  }
  function incWeight() {
    if (weightNum === null) { onChange({ weight: "20" }); return; }
    onChange({ weight: String(weightNum + 2.5) });
  }

  const repsNum = row.reps !== "" ? parseInt(row.reps, 10) : null;
  function decReps() {
    if (repsNum === null || repsNum <= 1) return;
    onChange({ reps: String(repsNum - 1) });
  }
  function incReps() {
    if (repsNum === null) { onChange({ reps: "1" }); return; }
    onChange({ reps: String(repsNum + 1) });
  }

  const currentRpe = row.rpeIdx >= 0 ? RPE_STEPS[row.rpeIdx] : undefined;

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "16px minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1.1fr) clamp(34px, 9vw, 44px)",
      gap: 2, padding: "8px clamp(4px, 1.5vw, 8px)",
      borderBottom: "1px solid var(--c-border)",
      background: row.isPr ? "color-mix(in srgb, var(--c-warning) 5%, transparent)" : "transparent",
      opacity: row.confirmed ? 0.7 : 1,
      transition: "opacity 0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: row.isPr ? "var(--c-warning)" : "var(--c-text-subtle)" }}>
          {row.isPr ? "PR" : rowNum}
        </span>
      </div>

      <StepperCell
        display={row.weight !== "" ? row.weight : "–"}
        disabled={inputsDisabled}
        canDec={weightNum !== null && weightNum > 0}
        canInc={true}
        onDec={decWeight}
        onInc={incWeight}
        rawValue={row.weight}
        onRawChange={(v) => onChange({ weight: v })}
        inputMode="decimal"
      />

      <StepperCell
        display={row.reps !== "" ? row.reps : "–"}
        disabled={inputsDisabled}
        canDec={repsNum !== null && repsNum > 1}
        canInc={true}
        onDec={decReps}
        onInc={incReps}
        rawValue={row.reps}
        onRawChange={(v) => onChange({ reps: v })}
        inputMode="numeric"
      />

      <StepperCell
        display={currentRpe !== undefined ? rpeLabel(currentRpe) : "–"}
        disabled={inputsDisabled}
        canDec={row.rpeIdx > 0}
        canInc={row.rpeIdx < RPE_STEPS.length - 1}
        onDec={() => onChange({ rpeIdx: Math.max(0, row.rpeIdx - 1) })}
        onInc={() => onChange({ rpeIdx: row.rpeIdx < 0 ? 0 : Math.min(RPE_STEPS.length - 1, row.rpeIdx + 1) })}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <button
          type="button"
          onClick={row.confirmed ? onUnconfirm : onConfirm}
          title={row.confirmed ? "Peru sarja" : "Merkitse tehdyksi"}
          style={{
            width: "clamp(40px, 11vw, 48px)", height: "clamp(40px, 11vw, 48px)",
            borderRadius: "50%", padding: 0, flexShrink: 0,
            background: row.confirmed && !row.synced
              ? "color-mix(in srgb, var(--c-warning) 22%, transparent)"
              : row.confirmed ? "color-mix(in srgb, var(--c-success) 22%, transparent)" : "var(--c-surface3)",
            border: "none",
            cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.2s",
          } as React.CSSProperties}
        >
          {row.confirmed && !row.synced ? (
            <svg width="46%" height="46%" viewBox="0 0 24 24" fill="none"
              stroke="var(--c-warning)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" />
            </svg>
          ) : (
            <svg width="46%" height="46%" viewBox="0 0 24 24" fill="none"
              stroke={row.confirmed ? "var(--c-success)" : "var(--c-text-muted)"}
              strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

"use client";

// Focus logger (default). One exercise, one set at a time: big weight readout,
// a drag ruler for the load, reps + RPE, one confirm button, one rest clock.
// The classic table logger lives in workout-logger.tsx and stays selectable
// from settings. Both share the data layer, so either view writes identical rows.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExerciseInfoDialog } from "@/components/client/exercise-info-dialog";
import { ExerciseHistoryDialog } from "@/components/client/exercise-history-dialog";
import { PlateLoaderDialog } from "@/components/client/plate-loader-dialog";
import { usePageTitle } from "@/lib/page-title-context";
import { CardioExerciseBlock, FreeExerciseBlock } from "./alt-blocks";
import { WorkoutCelebration, WorkoutMissing, WorkoutSkeleton } from "./states";
import { RPE_STEPS, fmtClock, fmtKg, rpeLabel } from "./shared";
import { useLiftingRows } from "./use-lifting-rows";
import { exerciseProgress, useWorkoutSession } from "./use-workout-session";

// Rest is always measured against 8 minutes. Long enough that a 2-, 5- or
// 7-minute rest all read off the same bar — the athlete decides when to lift,
// the clock just reports.
const REST_TARGET_S = 480;

// ── Dial geometry ─────────────────────────────────────────────────────────────
const PX_PER_KG = 22;      // drag sensitivity: 22px of travel = 1 kg, 55px between numbers
const DIAL_STEP = 0.25;    // committed precision
const LABEL_KG = 2.5;      // numbered every 2.5 kg, minor tick every 1.25 kg
const MAJOR_KG = 5;        // taller tick every 5 kg
const BUTTON_STEP = 2.5;   // −/− buttons: one small plate per side
const MAX_KG = 500;

function clampKg(v: number) {
  return Math.min(MAX_KG, Math.max(0, v));
}
function snapKg(v: number) {
  return Math.round(clampKg(v) / DIAL_STEP) * DIAL_STEP;
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function FocusWorkoutLogger({ scheduledWorkoutId }: { scheduledWorkoutId: string }) {
  const {
    workout, workoutError, workoutLoading,
    workoutLogId, isCompleted, loggedSets,
    dayNote, setDayNote, dayNoteDirty, dayNoteSaving, dayNoteSaved, saveDayNote,
    complete, showCelebration, setShowCelebration,
  } = useWorkoutSession(scheduledWorkoutId);

  const day = workout?.program_days;
  const exercises: any[] = useMemo(
    () => (day?.program_exercises ?? []).slice().sort((a: any, b: any) => a.order_idx - b.order_idx),
    [day],
  );

  const [exIdx, setExIdx] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const [dayNoteOpen, setDayNoteOpen] = useState(false);
  // Rest lives at workout level: switching set or exercise must not reset it.
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);

  const safeIdx = exercises.length > 0 ? Math.min(exIdx, exercises.length - 1) : 0;
  const current = exercises[safeIdx];

  // The shell renders the title; in focus mode the title is what you're doing
  // right now, not which day it is.
  usePageTitle(current?.exercises?.name ?? day?.name ?? "Treeni");

  if (!workout) {
    if (workoutError || !workoutLoading) return <WorkoutMissing />;
    return <WorkoutSkeleton />;
  }

  if (showCelebration) {
    return (
      <WorkoutCelebration
        dayName={day?.name ?? "Treeni"}
        onEdit={() => setShowCelebration(false)}
      />
    );
  }

  const progress = exerciseProgress(exercises, loggedSets);
  const pending = progress.filter((p) => p.done < p.target);
  const allSetsConfirmed = pending.length === 0 && exercises.length > 0;
  const here = progress[safeIdx];

  const kind: string = current?.exercises?.kind ?? "lifting";
  const hasNext = safeIdx < exercises.length - 1;

  function goto(idx: number) {
    setExIdx(Math.min(Math.max(0, idx), Math.max(0, exercises.length - 1)));
    setListOpen(false);
  }

  const restSlot = (
    <RestTimer
      startedAt={restStartedAt}
      onRestart={() => setRestStartedAt(Date.now())}
    />
  );

  return (
    <div className="client-app" style={{ padding: "2px 14px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Where we are: day + week, under the exercise name the shell renders */}
      <div style={{
        fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
        color: "var(--c-text-subtle)",
      }}>
        {day?.name ?? "Treeni"}
        {day?.program_weeks && ` · Viikko ${day.program_weeks.week_number}`}
      </div>

      {/* ── Exercise pager ── */}
      {exercises.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <PagerArrow dir="prev" disabled={safeIdx === 0} onClick={() => goto(safeIdx - 1)} />
          <button
            type="button"
            onClick={() => setListOpen((o) => !o)}
            style={{
              flex: 1, minWidth: 0, height: 46,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              background: listOpen ? "var(--c-surface3)" : "var(--c-surface)",
              border: "none", borderRadius: "var(--r-lg)",
              cursor: "pointer", fontFamily: "inherit",
              transition: "background 150ms ease",
            }}
            aria-expanded={listOpen}
          >
            <span style={{
              fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
              color: "var(--c-text-muted)",
            }}>
              Liike {safeIdx + 1}/{exercises.length}
            </span>
            {here && (
              <>
                <span style={{ color: "var(--c-text-subtle)", fontSize: 11 }}>·</span>
                <span style={{
                  fontSize: 11, fontWeight: 700,
                  color: here.done >= here.target ? "var(--c-success)" : "var(--c-text-subtle)",
                }}>
                  {here.done}/{here.target} tehty
                </span>
              </>
            )}
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden
              style={{ transform: listOpen ? "rotate(180deg)" : "none", transition: "transform 200ms ease" }}>
              <path d="M2 4l4 4 4-4" stroke="var(--c-text-subtle)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <PagerArrow dir="next" disabled={!hasNext} onClick={() => goto(safeIdx + 1)} />
        </div>
      )}

      {/* Jump list */}
      {listOpen && (
        <div style={{
          background: "var(--c-surface)", border: "none", borderRadius: "var(--r-lg)",
          overflow: "hidden", display: "flex", flexDirection: "column",
        }}>
          {exercises.map((pe: any, i: number) => {
            const p = progress[i];
            const done = !!p && p.done >= p.target;
            const active = i === safeIdx;
            return (
              <button
                key={pe.id}
                type="button"
                onClick={() => goto(i)}
                style={{
                  display: "flex", alignItems: "center", gap: 10, textAlign: "left",
                  padding: "12px 14px", background: active ? "var(--c-pink-dim)" : "transparent",
                  border: "none", cursor: "pointer", fontFamily: "inherit",
                }}
              >
                <span style={{
                  width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                  background: done ? "var(--c-success)" : "var(--c-surface2)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 10, fontWeight: 700, color: done ? "#fff" : "var(--c-text-muted)",
                }}>
                  {done
                    ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    : i + 1}
                </span>
                <span style={{
                  flex: 1, minWidth: 0, fontSize: 14, fontWeight: active ? 700 : 500,
                  color: "var(--c-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {pe.exercises?.name ?? "Harjoitus"}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--c-text-subtle)", flexShrink: 0 }}>
                  {p ? `${p.done}/${p.target}` : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Current exercise ── */}
      {!current ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: "var(--c-text-muted)", fontSize: 14 }}>
          Ei harjoituksia tässä treenissä.
        </div>
      ) : kind === "free" ? (
        <>
          <FreeExerciseBlock programExercise={current} workoutLogId={workoutLogId} />
          {restSlot}
        </>
      ) : kind === "cardio" ? (
        <>
          <CardioExerciseBlock programExercise={current} workoutLogId={workoutLogId} />
          {restSlot}
        </>
      ) : (
        <FocusLiftingExercise
          key={current.id}
          programExercise={current}
          workoutLogId={workoutLogId}
          clientId={workout.client_id}
          restSlot={restSlot}
          onSetConfirmed={() => setRestStartedAt(Date.now())}
          onNextExercise={hasNext ? () => goto(safeIdx + 1) : null}
        />
      )}

      {/* ── Workout footer ── */}
      {isCompleted ? (
        <div style={{
          background: "color-mix(in srgb, var(--c-success) 14%, transparent)",
          border: "none", borderRadius: "var(--r-lg)", padding: "12px 16px",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--c-success)" }}>
            Treeni merkitty valmiiksi
            <span style={{ fontWeight: 400, color: "var(--c-text-muted)", marginLeft: 6, fontSize: 12 }}>
              — voit muokata sarjoja
            </span>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => complete.mutate()}
            disabled={complete.isPending || !allSetsConfirmed}
            title={!allSetsConfirmed ? "Merkitse kaikki sarjat tehdyksi ensin" : undefined}
            style={{
              width: "100%", padding: "15px", borderRadius: "var(--r-lg)", border: "none",
              background: allSetsConfirmed ? "var(--c-green)" : "var(--c-surface2)",
              color: allSetsConfirmed ? "#fff" : "var(--c-text-muted)",
              fontSize: 15, fontWeight: 700, fontFamily: "inherit",
              cursor: complete.isPending || !allSetsConfirmed ? "not-allowed" : "pointer",
              boxShadow: allSetsConfirmed ? "0 0 24px color-mix(in srgb, var(--c-success) 30%, transparent)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              opacity: complete.isPending ? 0.6 : 1, transition: "all 0.2s",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke={allSetsConfirmed ? "#fff" : "var(--c-text-muted)"}
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            {complete.isPending ? "Tallennetaan…" : "Merkitse treeni valmiiksi"}
          </button>
          {!allSetsConfirmed && pending.length > 0 && pending.length <= 3 && (
            <div style={{ fontSize: 11, color: "var(--c-text-subtle)", textAlign: "center", lineHeight: 1.5 }}>
              Puuttuu: {pending.map((p) => `${p.name} (${p.done}/${p.target})`).join(", ")}
            </div>
          )}
        </>
      )}

      {/* Workout-level note, folded away until wanted */}
      <div>
        <button
          type="button"
          onClick={() => setDayNoteOpen((o) => !o)}
          style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "11px 14px", background: "var(--c-surface)", border: "none",
            borderRadius: "var(--r-lg)", cursor: "pointer", fontFamily: "inherit",
            fontSize: 12, fontWeight: 700, color: "var(--c-text-muted)",
          }}
        >
          <span>Treenin muistiinpanot{!dayNoteOpen && dayNote.trim() ? " ·" : ""}</span>
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden
            style={{ transform: dayNoteOpen ? "rotate(180deg)" : "none", transition: "transform 200ms ease" }}>
            <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {dayNoteOpen && (
          <div style={{ marginTop: 8 }}>
            <textarea
              value={dayNote}
              onChange={(e) => setDayNote(e.target.value)}
              placeholder="Muistiinpanoja treenistä…"
              rows={3}
              style={{
                width: "100%", resize: "none", background: "var(--c-surface)",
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
                }}
              >
                {dayNoteSaving ? "Tallennetaan…" : "Tallenna"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Pager arrow ───────────────────────────────────────────────────────────────
function PagerArrow({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Edellinen liike" : "Seuraava liike"}
      style={{
        width: 40, height: 46, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: disabled ? "transparent" : "var(--c-surface)",
        border: "none", borderRadius: "var(--r-lg)",
        cursor: disabled ? "default" : "pointer",
        transition: "background 150ms ease",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke={disabled ? "var(--c-text-subtle)" : "var(--c-text-muted)"}
        strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
        style={{ transform: dir === "next" ? "rotate(180deg)" : "none" }}>
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
  );
}

// ── Focused lifting exercise ──────────────────────────────────────────────────
function FocusLiftingExercise({
  programExercise, workoutLogId, clientId, restSlot, onSetConfirmed, onNextExercise,
}: {
  programExercise: any;
  workoutLogId: string | null;
  clientId: string;
  restSlot: React.ReactNode;
  onSetConfirmed: () => void;
  onNextExercise: (() => void) | null;
}) {
  const {
    rows, targetSets, exerciseId,
    confirmRow, updateRow, unconfirm,
    allDone, firstOpenIdx, headerCfgs, note,
  } = useLiftingRows({ programExercise, workoutLogId, clientId });

  const [setIdx, setSetIdx] = useState(0);

  // On first load the rows arrive empty and fill in from server + Dexie. Once
  // logged sets show up, jump to the first set that still needs doing — but
  // only once, so a manual tab pick is never overridden.
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current) return;
    if (!rows.some((r) => r.confirmed)) return;
    seededRef.current = true;
    setSetIdx(firstOpenIdx >= 0 ? firstOpenIdx : targetSets - 1);
  }, [rows, firstOpenIdx, targetSets]);

  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advanceRef.current) clearTimeout(advanceRef.current); }, []);

  const idx = Math.min(setIdx, Math.max(0, targetSets - 1));
  const row = rows[idx];
  const cfg = headerCfgs[idx];

  function handleConfirm() {
    if (!row) return;
    if (row.confirmed) { unconfirm.mutate(idx); return; }
    confirmRow(idx);
    onSetConfirmed();
    // Let the check land before sliding to the next set.
    if (idx + 1 < targetSets) {
      if (advanceRef.current) clearTimeout(advanceRef.current);
      advanceRef.current = setTimeout(() => setSetIdx(idx + 1), 420);
    }
  }

  const targetLine = useMemo(() => {
    if (!cfg) return null;
    const parts: string[] = [];
    if (cfg.weight != null && String(cfg.weight).trim() !== "") parts.push(`${String(cfg.weight).replace(".", ",")} kg`);
    if (cfg.reps) parts.push(`× ${cfg.reps}`);
    const line = parts.join(" ");
    const rpe = cfg.rpe ? `RPE ${cfg.rpe === "5" ? "<6" : cfg.rpe}` : "";
    return [line, rpe].filter(Boolean).join(" · ") || null;
  }, [cfg]);

  const repsNum = row && row.reps !== "" ? parseInt(row.reps, 10) : null;

  return (
    <>
      {/* ── Set tabs ── */}
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, scrollbarWidth: "none" }}>
        {rows.map((r, i) => {
          const active = i === idx;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSetIdx(i)}
              style={{
                flex: "1 0 auto", minWidth: 74, padding: "9px 10px 8px",
                background: active ? "var(--c-cta-bg)" : "var(--c-surface)",
                border: "none", borderRadius: "var(--r-md)",
                cursor: "pointer", fontFamily: "inherit",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                transition: "background 160ms ease",
              }}
            >
              <span style={{
                fontSize: 10, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase",
                color: active ? "var(--c-cta-fg, #fff)" : "var(--c-text-muted)",
                whiteSpace: "nowrap",
              }}>
                Sarja {i + 1}
              </span>
              {r.confirmed ? (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
                  stroke={active ? "var(--c-cta-fg, #fff)" : "var(--c-success)"}
                  strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              ) : (
                <span style={{
                  width: active ? 5 : 8, height: active ? 5 : 2, borderRadius: 3,
                  background: active ? "var(--c-cta-fg, #fff)" : "var(--c-text-subtle)",
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Coach's instruction for this prescription */}
      {programExercise.notes && (
        <div style={{
          background: "color-mix(in srgb, var(--c-pink) 12%, transparent)",
          border: "none", borderRadius: "var(--r-md)", padding: "10px 12px",
          fontSize: 13, lineHeight: 1.45, color: "var(--c-text)", whiteSpace: "pre-wrap",
          display: "flex", gap: 8,
        }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-pink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span>{programExercise.notes}</span>
        </div>
      )}

      {/* ── The set ── */}
      <div style={{
        background: "var(--c-surface)", border: "none", borderRadius: "var(--r-xl)",
        padding: "14px 14px 16px", display: "flex", flexDirection: "column", gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <span style={{
            fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
            color: "var(--c-pink)", flexShrink: 0,
          }}>
            Sarja {idx + 1}/{targetSets}
          </span>
          {targetLine && (
            <span style={{
              fontSize: 11, fontWeight: 600, color: "var(--c-text-muted)",
              textAlign: "right", minWidth: 0,
            }}>
              Tavoite {targetLine}
            </span>
          )}
        </div>

        {row && (
          <>
            <WeightDial
              value={row.weight}
              isPr={row.isPr}
              onCommit={(v) => updateRow(idx, { weight: v })}
            />

            {/* Reps — typeable, since any integer is valid */}
            <StepperField
              label="Toistot"
              canDec={repsNum !== null && repsNum > 1}
              canInc
              onDec={() => updateRow(idx, { reps: String(Math.max(1, (repsNum ?? 2) - 1)) })}
              onInc={() => updateRow(idx, { reps: String((repsNum ?? 0) + 1) })}
            >
              <input
                type="text"
                inputMode="numeric"
                value={row.reps}
                placeholder="–"
                onChange={(e) => updateRow(idx, { reps: e.target.value.replace(/[^\d]/g, "") })}
                style={{ ...stepperCenterStyle, width: "100%" }}
              />
            </StepperField>

            {/* RPE — same control, but the scale is fixed (…8, 8.5, 9…, "<6"),
                so the centre reports the step instead of taking free input. */}
            <StepperField
              label="RPE"
              canDec={row.rpeIdx > 0}
              canInc={row.rpeIdx < RPE_STEPS.length - 1}
              onDec={() => updateRow(idx, { rpeIdx: Math.max(0, row.rpeIdx - 1) })}
              onInc={() => updateRow(idx, { rpeIdx: row.rpeIdx < 0 ? 0 : Math.min(RPE_STEPS.length - 1, row.rpeIdx + 1) })}
            >
              <div style={{
                ...stepperCenterStyle,
                color: row.rpeIdx >= 0 ? "var(--c-text)" : "var(--c-text-subtle)",
              }}>
                {row.rpeIdx >= 0 ? rpeLabel(RPE_STEPS[row.rpeIdx]) : "–"}
              </div>
            </StepperField>

            {/* Confirm */}
            <button
              type="button"
              onClick={handleConfirm}
              style={{
                width: "100%", padding: "17px", borderRadius: "var(--r-lg)", border: "none",
                background: row.confirmed
                  ? "color-mix(in srgb, var(--c-success) 18%, transparent)"
                  : "var(--c-cta-bg)",
                color: row.confirmed ? "var(--c-green)" : "var(--c-cta-fg, #fff)",
                fontSize: 16, fontWeight: 800, fontFamily: "inherit", letterSpacing: "-0.2px",
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 9,
                transition: "background 180ms ease, color 180ms ease",
              }}
            >
              {row.confirmed ? "Tehty — peru" : "Merkitse tehdyksi"}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </button>

            {row.confirmed && !row.synced && (
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                fontSize: 11, fontWeight: 600, color: "var(--c-warning)",
              }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" />
                </svg>
                Tallennettu laitteelle — synkronoidaan verkossa
              </div>
            )}
          </>
        )}

        {restSlot}
      </div>

      {/* All sets done → nudge onward */}
      {allDone && onNextExercise && (
        <button
          type="button"
          onClick={onNextExercise}
          style={{
            width: "100%", padding: "14px", borderRadius: "var(--r-lg)", border: "none",
            background: "color-mix(in srgb, var(--c-success) 14%, transparent)",
            color: "var(--c-green)", fontSize: 14, fontWeight: 800, fontFamily: "inherit",
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          }}
        >
          Seuraava liike →
        </button>
      )}

      {/* ── Tools ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
        <ExerciseInfoDialog
          exercises={[{
            name: programExercise.exercises?.name ?? "Harjoitus",
            instructions: programExercise.exercises?.instructions ?? null,
            video_path: programExercise.exercises?.video_path ?? null,
          }]}
          trigger={<ToolButton label="Tiedot" />}
        />
        <PlateLoaderDialog
          exerciseName={programExercise.exercises?.name ?? "Harjoitus"}
          nextSetNumber={idx + 1}
          nextSetWeight={(() => {
            const raw = row?.weight;
            const parsed = raw && raw.trim() !== "" ? parseFloat(raw) : NaN;
            if (Number.isFinite(parsed)) return parsed;
            const cfgNum = cfg?.weight != null ? parseFloat(String(cfg.weight)) : NaN;
            return Number.isFinite(cfgNum) ? cfgNum : null;
          })()}
          trigger={<ToolButton label="Levyt" />}
        />
        {exerciseId && clientId ? (
          <ExerciseHistoryDialog
            exerciseName={programExercise.exercises?.name ?? "Harjoitus"}
            exerciseId={exerciseId}
            clientId={clientId}
            trigger={<ToolButton label="Historia" />}
          />
        ) : <span />}
        <ToolButton
          label="Muistiot"
          active={note.open}
          onClick={() => note.setOpen((o) => !o)}
        />
      </div>

      {/* Personal note on this movement */}
      {note.open && (
        <div style={{ background: "var(--c-surface)", border: "none", borderRadius: "var(--r-lg)", padding: "12px 12px 10px" }}>
          <textarea
            autoFocus={!note.text}
            value={note.text}
            onChange={(e) => note.setText(e.target.value)}
            placeholder="Muistiinpano tähän liikkeeseen…"
            rows={2}
            style={{
              width: "100%", resize: "none", background: "var(--c-surface2)",
              border: "none", borderRadius: "var(--r-md)",
              padding: "10px 12px", fontSize: 13, color: "var(--c-text)",
              fontFamily: "inherit", outline: "none", boxSizing: "border-box",
            }}
          />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            {note.saved && <span style={{ fontSize: 12, color: "var(--c-success)", fontWeight: 600 }}>Tallennettu ✓</span>}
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
              }}
            >
              {note.saving ? "Tallennetaan…" : "Tallenna"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
      color: "var(--c-text-subtle)", marginBottom: 6,
    }}>
      {children}
    </div>
  );
}

// Reps and RPE are the same control: −, value, +. Only the centre differs —
// reps takes free input, RPE reports a step off a fixed scale.
const stepperCenterStyle: React.CSSProperties = {
  flex: 1, minWidth: 0, textAlign: "center", boxSizing: "border-box",
  background: "var(--c-surface2)", border: "none", borderRadius: "var(--r-md)",
  padding: "12px 0", fontSize: 20, fontWeight: 800, color: "var(--c-text)",
  fontFamily: "inherit", fontVariantNumeric: "tabular-nums", outline: "none",
  lineHeight: 1.2,
};

function StepperField({
  label, canDec, canInc, onDec, onInc, children,
}: {
  label: string;
  canDec: boolean;
  canInc: boolean;
  onDec: () => void;
  onInc: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <RoundStep kind="minus" disabled={!canDec} onClick={onDec} />
        {children}
        <RoundStep kind="plus" disabled={!canInc} onClick={onInc} />
      </div>
    </div>
  );
}

function RoundStep({ kind, disabled, onClick }: { kind: "plus" | "minus"; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={kind === "plus" ? "Lisää" : "Vähennä"}
      style={{
        width: 46, height: 46, flexShrink: 0, borderRadius: "50%", padding: 0,
        background: disabled ? "transparent" : "var(--c-surface3)",
        border: "none", cursor: disabled ? "default" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "background 120ms ease",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke={disabled ? "var(--c-text-subtle)" : "var(--c-text)"}
        strokeWidth="3" strokeLinecap="round">
        <line x1="5" y1="12" x2="19" y2="12" />
        {kind === "plus" && <line x1="12" y1="5" x2="12" y2="19" />}
      </svg>
    </button>
  );
}

function ToolButton({ label, active, onClick }: { label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: "100%", padding: "12px 4px", borderRadius: "var(--r-md)", border: "none",
        background: active ? "var(--c-pink-dim)" : "var(--c-surface)",
        color: active ? "var(--c-pink)" : "var(--c-text-muted)",
        fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
        transition: "background 150ms ease",
      }}
    >
      {label}
    </button>
  );
}

// ── Weight dial ───────────────────────────────────────────────────────────────
// A ruler you drag. The browser never owns this gesture, so it can't fight the
// page: touch-action pans vertically, we take the horizontal axis. Value tracks
// the finger continuously (sub-kg), snaps to 0.25 kg on release, and only then
// commits — a confirmed set is auto-unconfirmed by its write, so one gesture
// must produce exactly one write.
function WeightDial({
  value, isPr, onCommit,
}: {
  value: string;
  isPr: boolean;
  onCommit: (v: string) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 320);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const empty = value.trim() === "";
  const parsed = empty ? NaN : parseFloat(value);
  const external = Number.isFinite(parsed) ? clampKg(parsed) : 20;

  const [live, setLive] = useState(external);
  const [active, setActive] = useState(false);   // dragging or coasting
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");

  const liveRef = useRef(live);
  const activeRef = useRef(false);
  const lastXRef = useRef(0);
  const lastTRef = useRef(0);
  const velRef = useRef(0);                      // kg per ms
  const rafRef = useRef<number | null>(null);

  const setLiveBoth = useCallback((v: number) => {
    liveRef.current = v;
    setLive(v);
  }, []);

  // Reseat when the value changes from outside (set switch, carry-forward,
  // server merge) — never mid-gesture.
  useEffect(() => {
    if (activeRef.current) return;
    setLiveBoth(external);
  }, [external, setLiveBoth]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const reducedMotion = typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const finish = useCallback(() => {
    const snapped = snapKg(liveRef.current);
    setLiveBoth(snapped);
    activeRef.current = false;
    setActive(false);
    onCommit(String(snapped));
  }, [onCommit, setLiveBoth]);

  const coast = useCallback(() => {
    let v = velRef.current * 16;                 // kg per frame
    if (reducedMotion || Math.abs(v) < 0.02) { finish(); return; }
    const step = () => {
      v *= 0.92;
      const next = clampKg(liveRef.current + v);
      if (Math.abs(v) < 0.02 || next === liveRef.current) {
        rafRef.current = null;
        finish();
        return;
      }
      setLiveBoth(next);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [finish, reducedMotion, setLiveBoth]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    activeRef.current = true;
    setActive(true);
    setTyping(false);
    lastXRef.current = e.clientX;
    lastTRef.current = e.timeStamp;
    velRef.current = 0;
    liveRef.current = live;
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!activeRef.current) return;
    const dx = e.clientX - lastXRef.current;
    if (dx === 0) return;
    const dt = Math.max(1, e.timeStamp - lastTRef.current);
    lastXRef.current = e.clientX;
    lastTRef.current = e.timeStamp;
    // Drag left = push the ruler left = larger numbers arrive at the caret.
    const dKg = -dx / PX_PER_KG;
    velRef.current = dKg / dt;
    setLiveBoth(clampKg(liveRef.current + dKg));
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!activeRef.current) return;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already gone */ }
    // Stale flick: a finger held still before lifting shouldn't coast.
    if (e.timeStamp - lastTRef.current > 90) velRef.current = 0;
    coast();
  }

  function bump(delta: number) {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    const next = snapKg(liveRef.current + delta);
    setLiveBoth(next);
    onCommit(String(next));
  }

  const shown = snapKg(live);
  const halfW = width / 2;
  const offset = halfW - live * PX_PER_KG;

  const labels = useMemo(() => {
    const visKg = halfW / PX_PER_KG + LABEL_KG;
    const from = Math.max(0, Math.ceil((live - visKg) / LABEL_KG) * LABEL_KG);
    const to = Math.min(MAX_KG, live + visKg);
    const out: number[] = [];
    for (let k = from; k <= to + 1e-6; k += LABEL_KG) out.push(Math.round(k * 100) / 100);
    return out;
  }, [live, halfW]);

  return (
    <div>
      {/* Readout */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 8, minHeight: 62 }}>
        {typing ? (
          <input
            autoFocus
            type="text"
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              const n = parseFloat(draft.replace(",", "."));
              setTyping(false);
              if (Number.isFinite(n)) {
                const snapped = snapKg(n);
                setLiveBoth(snapped);
                onCommit(String(snapped));
              }
            }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            style={{
              width: "70%", textAlign: "center",
              background: "var(--c-surface2)", border: "none", borderRadius: "var(--r-md)",
              padding: "6px 0", fontSize: 40, fontWeight: 800, color: "var(--c-text)",
              fontFamily: "inherit", fontVariantNumeric: "tabular-nums", outline: "none",
              letterSpacing: "-1.5px",
            }}
          />
        ) : (
          <>
            <button
              type="button"
              onClick={() => { setDraft(empty ? "" : fmtKg(shown)); setTyping(true); }}
              title="Syötä paino"
              style={{
                background: "none", border: "none", padding: 0, cursor: "pointer",
                fontFamily: "inherit", color: "var(--c-text)",
                fontSize: "clamp(42px, 13vw, 58px)", fontWeight: 800, lineHeight: 1,
                letterSpacing: "-2px", fontVariantNumeric: "tabular-nums",
              }}
            >
              {active || !empty ? fmtKg(shown) : "–"}
            </button>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--c-text-muted)" }}>kg</span>
            {isPr && (
              <span style={{
                alignSelf: "center",
                fontSize: 10, fontWeight: 800, letterSpacing: "0.06em",
                color: "var(--c-warning)",
                background: "color-mix(in srgb, var(--c-warning) 16%, transparent)",
                padding: "3px 7px", borderRadius: "var(--r-pill)",
              }}>
                PR
              </span>
            )}
          </>
        )}
      </div>

      {/* Ruler */}
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="slider"
        aria-label="Paino"
        aria-valuemin={0}
        aria-valuemax={MAX_KG}
        aria-valuenow={shown}
        aria-valuetext={`${fmtKg(shown)} kg`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); bump(DIAL_STEP); }
          if (e.key === "ArrowLeft") { e.preventDefault(); bump(-DIAL_STEP); }
          if (e.key === "PageUp") { e.preventDefault(); bump(BUTTON_STEP); }
          if (e.key === "PageDown") { e.preventDefault(); bump(-BUTTON_STEP); }
        }}
        style={{
          position: "relative", height: 74, marginTop: 2,
          background: "var(--c-surface2)", border: "none", borderRadius: "var(--r-md)",
          overflow: "hidden", touchAction: "pan-y", cursor: active ? "grabbing" : "grab",
          userSelect: "none", WebkitUserSelect: "none",
          // Soften both ends so labels arrive and leave instead of popping.
          maskImage: "linear-gradient(to right, transparent 0, #000 14%, #000 86%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 14%, #000 86%, transparent 100%)",
        }}
      >
        {/* Centre highlight */}
        <div aria-hidden style={{
          position: "absolute", left: "50%", top: 6, bottom: 6, width: 46,
          transform: "translateX(-50%)",
          background: "var(--c-pink-dim)", borderRadius: "var(--r-sm)",
          pointerEvents: "none",
        }} />

        {/* Ticks — infinite tiling shifted by background-position, so there is no
            multi-thousand-pixel element to composite. */}
        <div aria-hidden style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: [
            `linear-gradient(to right, var(--c-text-muted) 0 2px, transparent 2px)`,
            `linear-gradient(to right, var(--c-text-subtle) 0 1.5px, transparent 1.5px)`,
          ].join(","),
          backgroundSize: `${MAJOR_KG * PX_PER_KG}px 15px, ${(LABEL_KG / 2) * PX_PER_KG}px 9px`,
          backgroundPosition: `${offset}px 100%, ${offset}px 100%`,
          backgroundRepeat: "repeat-x, repeat-x",
        }} />

        {/* Numbers — size and opacity fall off from the caret */}
        <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {labels.map((k) => {
            const dx = (k - live) * PX_PER_KG;
            const t = Math.max(0, 1 - Math.abs(dx) / Math.max(1, halfW));
            const centred = Math.abs(k - live) < LABEL_KG / 2;
            return (
              <span
                key={k}
                style={{
                  position: "absolute",
                  left: halfW + dx,
                  top: 14,
                  transform: "translateX(-50%)",
                  fontSize: 10 + 10 * t * t,
                  fontWeight: t > 0.8 ? 800 : t > 0.5 ? 700 : 500,
                  color: centred ? "var(--c-pink)" : "var(--c-text)",
                  opacity: 0.16 + 0.84 * Math.pow(t, 1.4),
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                  lineHeight: 1,
                }}
              >
                {fmtKg(k)}
              </span>
            );
          })}
        </div>

        {/* Caret */}
        <div aria-hidden style={{
          position: "absolute", left: "50%", bottom: 5, width: 2, height: 26,
          transform: "translateX(-50%)",
          background: "var(--c-pink)", borderRadius: 1,
          boxShadow: "0 0 10px var(--c-pink-glow)",
          pointerEvents: "none",
        }} />
      </div>

      <div style={{
        marginTop: 5, textAlign: "center",
        fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
        color: "var(--c-text-subtle)",
      }}>
        Vedä asteikkoa · {fmtKg(DIAL_STEP)} kg tarkkuus
      </div>

      {/* −/+ one small plate per side */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
        <PlateButton kind="minus" onClick={() => bump(-BUTTON_STEP)} />
        <PlateButton kind="plus" onClick={() => bump(BUTTON_STEP)} />
      </div>
    </div>
  );
}

function PlateButton({ kind, onClick }: { kind: "plus" | "minus"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={kind === "plus" ? `Lisää ${BUTTON_STEP} kg` : `Vähennä ${BUTTON_STEP} kg`}
      style={{
        flex: 1, minWidth: 0, height: 52, borderRadius: "var(--r-lg)", border: "none",
        background: "var(--c-surface3)", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
        fontFamily: "inherit", fontSize: 15, fontWeight: 800, color: "var(--c-text)",
        fontVariantNumeric: "tabular-nums",
        transition: "background 120ms ease",
      }}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
        stroke="var(--c-text)" strokeWidth="3" strokeLinecap="round">
        <line x1="5" y1="12" x2="19" y2="12" />
        {kind === "plus" && <line x1="12" y1="5" x2="12" y2="19" />}
      </svg>
      {fmtKg(BUTTON_STEP)}
    </button>
  );
}

// ── Rest clock ────────────────────────────────────────────────────────────────
// Counts up to 8 minutes and keeps going. Nothing is enforced: the bar just
// shows how far into a long rest you are, so 2, 5 or 7 minutes are all readable
// at a glance. Derived from a timestamp, so backgrounding the PWA can't drift it.
function RestTimer({ startedAt, onRestart }: { startedAt: number | null; onRestart: () => void }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!startedAt) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    const resync = () => setNow(Date.now());
    document.addEventListener("visibilitychange", resync);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", resync); };
  }, [startedAt]);

  const elapsed = startedAt ? Math.max(0, (now - startedAt) / 1000) : 0;
  const pct = Math.min(1, elapsed / REST_TARGET_S);
  const full = startedAt !== null && elapsed >= REST_TARGET_S;

  return (
    <button
      type="button"
      onClick={onRestart}
      title={startedAt ? "Nollaa palautus" : "Käynnistä palautus"}
      style={{
        width: "100%", background: "none", border: "none", padding: "2px 0 0",
        cursor: "pointer", fontFamily: "inherit", textAlign: "left",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
        <span style={{
          fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
          color: "var(--c-text-subtle)",
        }}>
          Palautus
        </span>
        <span style={{
          fontSize: 13, fontWeight: 800, fontVariantNumeric: "tabular-nums",
          color: full ? "var(--c-success)" : startedAt ? "var(--c-pink)" : "var(--c-text-subtle)",
        }}>
          {startedAt ? fmtClock(elapsed) : "–:––"}
        </span>
      </div>
      <div style={{
        marginTop: 6, height: 4, borderRadius: 2, overflow: "hidden",
        background: "var(--c-surface3)",
      }}>
        {/* scaleX, not width: the fill advances on the compositor */}
        <div style={{
          width: "100%", height: "100%", borderRadius: 2,
          background: full ? "var(--c-success)" : "var(--c-cta-bg)",
          transform: `scaleX(${pct})`, transformOrigin: "left center",
          transition: "transform 500ms linear",
        }} />
      </div>
      <div style={{ marginTop: 5, fontSize: 10, color: "var(--c-text-subtle)" }}>
        {startedAt
          ? full ? "8 min täynnä — napauta nollataksesi" : "Palkki täyttyy 8 minuutissa"
          : "Käynnistyy kun merkitset sarjan tehdyksi"}
      </div>
    </button>
  );
}

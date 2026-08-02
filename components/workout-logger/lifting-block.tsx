"use client";

// v6 lifting block for the classic logger: an accordion card per exercise,
// closed by default, opening to one card per set with thumb-sized steppers.
// Data comes from useLiftingRows — this file is presentation only.

import * as React from "react";
import { useEffect, useRef } from "react";
import { ExerciseInfoDialog } from "@/components/client/exercise-info-dialog";
import { ExerciseHistoryDialog } from "@/components/client/exercise-history-dialog";
import { PlateLoaderDialog } from "@/components/client/plate-loader-dialog";
import { RPE_STEPS, type RowState, type SetConfig, caretToEnd, fmtKg, rpeLabel } from "./shared";
import { useLiftingRows } from "./use-lifting-rows";

export function LiftingExerciseBlock({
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
  const {
    rows, targetSets, exerciseId,
    confirmRow, updateRow, unconfirm,
    confirmedCount, allDone, firstOpenIdx, headerCfgs,
    note,
  } = useLiftingRows({ programExercise, workoutLogId, clientId });

  // Hand control to the next unfinished exercise the moment this one closes
  // out, so the athlete never has to find their place between sets.
  const wasAllDone = useRef(allDone);
  useEffect(() => {
    if (allDone && !wasAllDone.current) onAllDone();
    wasAllDone.current = allDone;
  }, [allDone, onAllDone]);

  const name = programExercise.exercises?.name ?? "Harjoitus";
  const summary = `${targetSets} ${targetSets === 1 ? "sarja" : "sarjaa"}${weightRangeLabel(rows, headerCfgs)}`;

  // The plate loader needs a concrete number: the set you're on, else the last
  // one, falling back to the prescription.
  const plateIdx = firstOpenIdx >= 0 ? firstOpenIdx : rows.length - 1;
  const plateWeight = (() => {
    const raw = rows[plateIdx]?.weight;
    const parsed = raw && raw.trim() !== "" ? parseFloat(raw) : NaN;
    const cfg = headerCfgs[plateIdx]?.weight;
    const cfgNum = cfg != null ? parseFloat(String(cfg)) : NaN;
    return Number.isFinite(parsed) ? parsed : Number.isFinite(cfgNum) ? cfgNum : null;
  })();

  return (
    <section style={{
      background: open ? "var(--c-surface-open)" : "var(--c-surface)",
      border: "none",
      borderRadius: "var(--r-card-lg)",
      overflow: "hidden",
      transition: "background var(--d-fast) var(--ease-ios)",
    }}>
      {/* ── Card header — the whole row toggles ── */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 14,
          padding: "20px 18px", border: 0, background: "transparent",
          textAlign: "left", cursor: "pointer", fontFamily: "inherit",
        }}
      >
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{
            fontSize: 22, lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.3px",
            textWrap: "pretty",
            color: allDone ? "var(--c-text-muted)" : "var(--c-text)",
          }}>
            {name}
          </div>
          <div style={{
            fontSize: 15, fontWeight: 600, fontVariantNumeric: "tabular-nums",
            color: allDone ? "var(--c-text-subtle)" : "var(--c-text-muted)",
          }}>
            {summary}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span style={{ display: "flex", gap: 5 }} aria-label={`${confirmedCount} / ${targetSets} sarjaa tehty`}>
            {rows.map((r, i) => (
              <span key={i} style={{
                width: 9, height: 9, borderRadius: "50%",
                background: r.confirmed ? "var(--c-success)" : "var(--c-surface3)",
                transition: "background var(--d-fast) var(--ease-ios)",
              }} />
            ))}
          </span>
          <span style={{
            width: "var(--h-ctrl)", height: "var(--h-ctrl)", borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: open ? "var(--c-cta-bg)" : "var(--c-surface2)",
            color: open ? "var(--c-cta-fg, #fff)" : "var(--c-text-muted)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--d-base) var(--ease-ios), background var(--d-fast) var(--ease-ios)",
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </span>
        </div>
      </button>

      {open && (
        <div style={{ padding: "0 12px 12px", display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Coach's note for THIS prescription — read before the sets, not after */}
          {programExercise.notes && (
            <div style={{
              padding: "0 6px", fontSize: 16, lineHeight: 1.35, fontWeight: 600,
              color: "var(--c-pink)", whiteSpace: "pre-wrap", textWrap: "pretty",
            }}>
              {programExercise.notes}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, padding: "0 2px" }}>
            <ExerciseInfoDialog
              exercises={[{
                name,
                instructions: programExercise.exercises?.instructions ?? null,
                video_path: programExercise.exercises?.video_path ?? null,
              }]}
              trigger={<SecondaryPill label="Ohjeet" />}
            />
            <PlateLoaderDialog
              exerciseName={name}
              nextSetNumber={plateIdx + 1}
              nextSetWeight={plateWeight}
              trigger={<SecondaryPill label="Levyt" />}
            />
            {exerciseId && clientId ? (
              <ExerciseHistoryDialog
                exerciseName={name}
                exerciseId={exerciseId}
                clientId={clientId}
                trigger={<SecondaryPill label="Historia" />}
              />
            ) : null}
            {/* Note is the odd one out — a toggle, not a dialog — and four
                equal pills overflow a 390px phone. It gets a fixed square
                instead so the three labelled pills keep their width. */}
            <SecondaryPill
              label="Muistiinpano"
              aria-label="Muistiinpano"
              active={note.open}
              onClick={() => note.setOpen((o) => !o)}
              icon
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((row, i) => (
              <SetCard
                key={i}
                rowNum={i + 1}
                row={row}
                target={targetLabel(headerCfgs[i])}
                onChange={(patch) => updateRow(i, patch)}
                onConfirm={() => { confirmRow(i); onSetConfirmed(); }}
                onUnconfirm={() => unconfirm.mutate(i)}
              />
            ))}
          </div>

          {note.open && (
            <div>
              <textarea
                autoFocus={!note.text}
                value={note.text}
                onChange={(e) => note.setText(e.target.value)}
                placeholder="Muistiinpano tähän liikkeeseen…"
                rows={2}
                style={{
                  width: "100%", resize: "none", background: "var(--c-sunken)",
                  border: "none", borderRadius: "var(--r-inset)",
                  padding: "12px 14px", fontSize: 15, color: "var(--c-text)",
                  fontFamily: "inherit", outline: "none", boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                {note.saved && (
                  <span style={{ fontSize: 13, color: "var(--c-success)", fontWeight: 600 }}>Tallennettu ✓</span>
                )}
                <button
                  type="button"
                  onClick={note.save}
                  disabled={!note.dirty || note.saving}
                  style={{
                    height: "var(--h-ctrl)", padding: "0 20px",
                    borderRadius: "var(--r-pill)", border: "none",
                    background: note.dirty ? "var(--c-cta-bg)" : "var(--c-surface2)",
                    color: note.dirty ? "var(--c-cta-fg, #fff)" : "var(--c-text-subtle)",
                    fontSize: 15, fontWeight: 700, fontFamily: "inherit",
                    cursor: !note.dirty || note.saving ? "default" : "pointer",
                  }}
                >
                  {note.saving ? "Tallennetaan…" : "Tallenna"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// Collapsed-card weight range: what the athlete has actually entered, falling
// back to the prescription. Empty when neither carries a number, so the
// summary never reads "3 sarjaa · – kg".
function weightRangeLabel(rows: RowState[], cfgs: SetConfig[]): string {
  const vals = rows
    .map((r, i) => {
      const own = r.weight.trim() !== "" ? parseFloat(r.weight) : NaN;
      if (Number.isFinite(own)) return own;
      const cfg = cfgs[i]?.weight;
      const n = cfg != null ? parseFloat(String(cfg)) : NaN;
      return Number.isFinite(n) ? n : NaN;
    })
    .filter((n) => Number.isFinite(n));
  if (vals.length === 0) return "";
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  return ` · ${lo === hi ? fmtKg(lo) : `${fmtKg(lo)}–${fmtKg(hi)}`} kg`;
}

// The prescription for one set as a single line: "2 × 220 kg · rpe 6".
function targetLabel(cfg: SetConfig | undefined): string {
  if (!cfg) return "";
  const parts: string[] = [];
  if (cfg.reps) parts.push(cfg.weight != null ? `${cfg.reps} × ${cfg.weight} kg` : `${cfg.reps} toistoa`);
  else if (cfg.weight != null) parts.push(`${cfg.weight} kg`);
  if (cfg.rpe) parts.push(`rpe ${cfg.rpe === "5" ? "<6" : cfg.rpe}`);
  return parts.join(" · ");
}

// ── Secondary pill (Ohjeet / Levyt / Historia / Muistiinpano) ─────────────────
// forwardRef + prop spread so Radix dialog triggers can drive it via `asChild`.
const SecondaryPill = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean; icon?: boolean }
>(({ label, active, icon, style, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    title={label}
    {...props}
    style={{
      flex: icon ? "0 0 auto" : 1,
      width: icon ? "var(--h-ctrl)" : undefined,
      minWidth: 0,
      height: "var(--h-ctrl)",
      borderRadius: "var(--r-pill)",
      border: 0,
      background: active ? "var(--c-pink-dim)" : "var(--c-surface2)",
      color: active ? "var(--c-pink)" : "var(--c-text-muted)",
      fontSize: 15,
      fontWeight: 600,
      fontFamily: "inherit",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      transition: "background var(--d-fast) var(--ease-ios), color var(--d-fast) var(--ease-ios)",
      ...style,
    }}
  >
    {icon ? (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ) : label}
  </button>
));
SecondaryPill.displayName = "SecondaryPill";

// ── Stepper row ───────────────────────────────────────────────────────────────
// One value flanked by two 72px buttons. Sized for a thumb with chalk on it;
// the weight row is tallest because it's the one that changes most.
function StepperRow({
  height, unit, unitLeading = false, display, dimmed,
  onDec, onInc, canDec, canInc,
  rawValue, onRawChange, inputMode,
}: {
  height: number;
  unit: string;
  unitLeading?: boolean;
  display: string;
  dimmed: boolean;
  onDec: () => void;
  onInc: () => void;
  canDec: boolean;
  canInc: boolean;
  rawValue?: string;
  onRawChange?: (v: string) => void;
  inputMode?: "decimal" | "numeric";
}) {
  const tall = height >= 78;
  const radius = tall ? 24 : 22;
  const valueSize = tall ? "clamp(26px, 7.5vw, 34px)" : "clamp(22px, 6vw, 28px)";

  function stepBtn(kind: "minus" | "plus", enabled: boolean, onClick: () => void) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={!enabled}
        aria-label={kind === "plus" ? "Lisää" : "Vähennä"}
        style={{
          // The v6 spec is 72px, which assumes a 430px viewport. On a 375px
          // phone that leaves the value box too narrow to show "141,25", so
          // the button tracks the viewport and only reaches 72 at full width.
          width: "clamp(52px, 15vw, 72px)", height, flexShrink: 0,
          borderRadius: radius, border: 0,
          background: "var(--c-surface3)",
          color: enabled ? "var(--c-text)" : "var(--c-text-subtle)",
          cursor: enabled ? "pointer" : "default",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 0,
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          {kind === "plus" && <line x1="12" y1="5" x2="12" y2="19" />}
        </svg>
      </button>
    );
  }

  const valueColor = dimmed ? "var(--c-text-muted)" : "var(--c-text)";
  const unitEl = <span style={{ fontSize: 14, fontWeight: 700, color: "var(--c-text-subtle)" }}>{unit}</span>;

  return (
    <div style={{ display: "flex", gap: 8 }}>
      {stepBtn("minus", canDec, onDec)}
      <div style={{
        flex: 1, minWidth: 0, height,
        borderRadius: radius,
        background: "var(--c-sunken)",
        display: "flex", alignItems: "baseline", justifyContent: "center", gap: 5,
        paddingTop: tall ? 20 : 18,
      }}>
        {unitLeading && unitEl}
        {onRawChange ? (
          <input
            // type="text" (not "number") so the caret is addressable: number
            // inputs reject setSelectionRange. inputMode keeps the numeric keypad.
            type="text"
            inputMode={inputMode ?? "decimal"}
            value={rawValue ?? ""}
            // iOS numeric keypads have no period — Finns type a comma. Normalise
            // at the boundary so every downstream parseFloat is safe.
            onChange={(e) => onRawChange(e.target.value.replace(/,/g, "."))}
            placeholder="–"
            onFocus={(e) => caretToEnd(e.currentTarget)}
            onClick={(e) => caretToEnd(e.currentTarget)}
            style={{
              // Sized to the content so the value stays optically centred next
              // to its unit instead of centring inside a fixed-width box — but
              // allowed to shrink, so a long value never clips on a narrow phone.
              width: `${Math.max(2, display.length)}ch`,
              maxWidth: "100%",
              flexShrink: 1,
              minWidth: 0,
              border: 0, outline: "none", background: "transparent",
              textAlign: "center",
              fontFamily: "inherit",
              fontSize: valueSize, fontWeight: 800, lineHeight: 1,
              letterSpacing: tall ? "-0.6px" : 0,
              fontVariantNumeric: "tabular-nums",
              color: valueColor,
              padding: 0,
            }}
          />
        ) : (
          <span style={{
            fontSize: valueSize, fontWeight: 800, lineHeight: 1,
            fontVariantNumeric: "tabular-nums", color: valueColor,
          }}>
            {display}
          </span>
        )}
        {!unitLeading && unitEl}
      </div>
      {stepBtn("plus", canInc, onInc)}
    </div>
  );
}

// ── Set card ──────────────────────────────────────────────────────────────────
function SetCard({
  rowNum, row, target, onChange, onConfirm, onUnconfirm,
}: {
  rowNum: number;
  row: RowState;
  target: string;
  onChange: (patch: Partial<RowState>) => void;
  onConfirm: () => void;
  onUnconfirm: () => void;
}) {
  const weightNum = row.weight !== "" ? parseFloat(row.weight) : null;
  const repsNum = row.reps !== "" ? parseInt(row.reps, 10) : null;
  const currentRpe = row.rpeIdx >= 0 ? RPE_STEPS[row.rpeIdx] : undefined;
  const done = row.confirmed;
  const pendingSync = done && !row.synced;

  return (
    <div style={{
      borderRadius: 24,
      padding: 12,
      background: done
        ? "color-mix(in srgb, var(--c-success) 9%, transparent)"
        : "var(--c-sunken)",
      transition: "background var(--d-fast) var(--ease-ios)",
    }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, padding: "0 6px 10px" }}>
        <span style={{
          fontSize: 14, fontWeight: 800, letterSpacing: "0.3px", flexShrink: 0,
          color: row.isPr ? "var(--c-warning)" : done ? "var(--c-success)" : "var(--c-text)",
        }}>
          {row.isPr ? `Sarja ${rowNum} · PR` : `Sarja ${rowNum}`}
        </span>
        {target && (
          <span style={{
            flex: 1, minWidth: 0,
            fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums",
            color: done ? "var(--c-text-subtle)" : "var(--c-text-muted)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {target}
          </span>
        )}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <StepperRow
            height={78}
            unit="kg"
            display={row.weight !== "" ? row.weight : "–"}
            dimmed={done}
            canDec={weightNum !== null && weightNum > 0}
            canInc
            onDec={() => {
              if (weightNum === null || weightNum <= 0) return;
              const next = Math.max(0, weightNum - 2.5);
              onChange({ weight: next === 0 ? "0" : String(next) });
            }}
            onInc={() => onChange({ weight: weightNum === null ? "20" : String(weightNum + 2.5) })}
            rawValue={row.weight}
            onRawChange={(v) => onChange({ weight: v })}
            inputMode="decimal"
          />
          <StepperRow
            height={66}
            unit="toistoa"
            display={row.reps !== "" ? row.reps : "–"}
            dimmed={done}
            canDec={repsNum !== null && repsNum > 1}
            canInc
            onDec={() => { if (repsNum !== null && repsNum > 1) onChange({ reps: String(repsNum - 1) }); }}
            onInc={() => onChange({ reps: repsNum === null ? "1" : String(repsNum + 1) })}
            rawValue={row.reps}
            onRawChange={(v) => onChange({ reps: v })}
            inputMode="numeric"
          />
          <StepperRow
            height={66}
            unit="rpe"
            unitLeading
            display={currentRpe !== undefined ? rpeLabel(currentRpe) : "–"}
            dimmed={done}
            canDec={row.rpeIdx > 0}
            canInc={row.rpeIdx < RPE_STEPS.length - 1}
            onDec={() => onChange({ rpeIdx: Math.max(0, row.rpeIdx - 1) })}
            onInc={() => onChange({ rpeIdx: row.rpeIdx < 0 ? 0 : Math.min(RPE_STEPS.length - 1, row.rpeIdx + 1) })}
          />
        </div>

        {/* Full-height confirm target: the one control you hit with chalk on
            your hands, so it owns the whole right edge of the card. */}
        <button
          type="button"
          onClick={done ? onUnconfirm : onConfirm}
          title={done ? "Peru sarja" : "Merkitse tehdyksi"}
          aria-pressed={done}
          style={{
            width: "clamp(60px, 18vw, 84px)", alignSelf: "stretch", flexShrink: 0,
            borderRadius: 26, border: 0,
            background: pendingSync
              ? "var(--c-warning)"
              : done ? "var(--c-success)" : "var(--c-surface3)",
            color: done || pendingSync ? "var(--c-bg)" : "var(--c-text-muted)",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer",
            transition: "background var(--d-fast) var(--ease-ios)",
          }}
        >
          {pendingSync ? (
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" />
            </svg>
          ) : (
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

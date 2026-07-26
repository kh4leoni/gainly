// Shared, UI-free logger primitives. Consumed by both the classic table logger
// (workout-logger.tsx) and the focus logger (focus-logger.tsx) so the two views
// can never drift on how a prescription is read or a value is parsed.

// ── RPE ───────────────────────────────────────────────────────────────────────
// Stored as numeric. "<6" is stored as 5 so the DB formula (coalesce rpe,10)
// yields meaningful effort instead of treating null as "max effort".
export const RPE_STEPS = [5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;

export function rpeLabel(v: number | null | undefined): string {
  if (v === undefined || v === null) return "–";
  if (v === 5) return "<6";
  return String(v);
}

// Target rpe may be a number (legacy) or a free-text range string ("6-7").
// For seeding the single-value stepper we take the lower bound.
export function targetRpeIdx(t: number | string | null): number {
  if (t == null) return 0;
  const n = typeof t === "number" ? t : parseFloat(String(t).split("-")[0] ?? "");
  if (Number.isNaN(n) || n === 0 || n === 5) return 0;
  const i = (RPE_STEPS as readonly number[]).indexOf(n);
  return i >= 0 ? i : 0;
}

// A prescribed range ("10-12") is a target hint, not a loggable value — never
// prefill it into the editable field (Number("10-12") is NaN).
export function isRange(s: string | null | undefined): boolean {
  return !!s && s.includes("-");
}

// Prescribed weight range ("160-170") → its midpoint ("165") as a concrete,
// editable starting point. Non-range / unparseable → null.
export function rangeMidpoint(s: string): string | null {
  const m = s.match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/);
  if (!m) return null;
  return String((parseFloat(m[1]!) + parseFloat(m[2]!)) / 2);
}

// ── Row state ─────────────────────────────────────────────────────────────────
export type RowState = {
  weight: string;
  reps: string;
  rpeIdx: number;   // index into RPE_STEPS, -1 = not picked
  confirmed: boolean;
  setLogId: string | null;
  isPr: boolean;
  synced: boolean;
  // Original program target for this row — used to decide whether a value
  // has been touched by the user, so confirm-row carry-forward can skip
  // user-edited rows and rows whose programmed target differs.
  initialWeight: string;
  initialReps: string;
};

// weight may be a prescribed range string ("160-170") or a legacy number.
export type SetConfig = { reps: string | null; weight: string | number | null; rpe: string | null };

export function resolveInitialRows(pe: any): RowState[] {
  const cfgs: SetConfig[] | null = pe.set_configs ?? null;
  if (cfgs && cfgs.length > 0) {
    return cfgs.map((c) => {
      // A prescribed range can't prefill the single loggable field (Number("160-170")
      // is NaN) — leave it blank so the athlete enters their actual weight.
      const rawWeight = c.weight != null ? String(c.weight) : (pe.intensity != null ? String(pe.intensity) : "");
      const weight = isRange(rawWeight) ? (rangeMidpoint(rawWeight) ?? "") : rawWeight;
      const targetReps = c.reps ?? pe.reps ?? "";
      const reps = isRange(targetReps) ? "" : targetReps;
      return {
        weight,
        reps,
        rpeIdx: targetRpeIdx(c.rpe ?? null),
        confirmed: false,
        setLogId: null,
        isPr: false,
        synced: true,
        initialWeight: weight,
        initialReps: reps,
      };
    });
  }
  const sets: number = pe.sets ?? 3;
  const perSetRpe: (number | null)[] | null = pe.target_rpes ?? null;
  return Array.from({ length: sets }, (_, i) => {
    const rawWeight = pe.intensity != null ? String(pe.intensity) : "";
    const weight = isRange(rawWeight) ? (rangeMidpoint(rawWeight) ?? "") : rawWeight;
    const reps = isRange(pe.reps) ? "" : (pe.reps ?? "");
    return {
      weight,
      reps,
      rpeIdx: targetRpeIdx(perSetRpe ? (perSetRpe[i] ?? null) : (pe.target_rpe ?? null)),
      confirmed: false,
      setLogId: null,
      isPr: false,
      synced: true,
      initialWeight: weight,
      initialReps: reps,
    };
  });
}

// Per-set target list for header summaries. Labels stay fixed regardless of
// what the athlete logs — this is the prescription, not the log.
export function resolveHeaderCfgs(pe: any, targetSets: number): SetConfig[] {
  const cfgs: SetConfig[] | null = pe.set_configs?.length > 0 ? pe.set_configs : null;
  if (cfgs) return cfgs;
  const rpeVals: (number | null)[] = pe.target_rpes
    ?? (pe.target_rpe != null ? Array(targetSets).fill(pe.target_rpe) : Array(targetSets).fill(null));
  return Array.from({ length: targetSets }, (_, i) => ({
    reps: pe.reps ?? null,
    weight: pe.intensity ?? null,
    rpe: rpeVals[i] != null ? String(rpeVals[i]) : null,
  }));
}

// ── Cardio duration ───────────────────────────────────────────────────────────
export function parseDurationStr(s: string): number | null {
  const trimmed = s.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(":").map((p) => p.trim());
  if (parts.some((p) => p === "" || !/^\d+$/.test(p))) return null;
  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.length === 1) return nums[0]!;
  if (nums.length === 2) return nums[0]! * 60 + nums[1]!;
  if (nums.length === 3) return nums[0]! * 3600 + nums[1]! * 60 + nums[2]!;
  return null;
}

export function formatDurationSec(s: number | null | undefined): string {
  if (s == null) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

// ── Misc ──────────────────────────────────────────────────────────────────────
// Move the caret to the end of a text input, reliably on both iOS and Android.
// Deferred via setTimeout(0) so it runs AFTER the browser's own tap-to-caret
// placement (on iOS that happens on touchend, which can fire after rAF).
export function caretToEnd(el: HTMLInputElement) {
  setTimeout(() => {
    const n = el.value.length;
    try { el.setSelectionRange(n, n); } catch { /* type doesn't support it */ }
  }, 0);
}

// Finnish decimal comma, no trailing zeros: 141.25 → "141,25", 140 → "140".
export function fmtKg(n: number): string {
  const r = Math.round(n * 100) / 100;
  return (Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, "")).replace(".", ",");
}

// mm:ss (or h:mm:ss past an hour) for the rest clock.
export function fmtClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

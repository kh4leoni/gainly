"use client";

import { useEffect, useState } from "react";
import { BottomSlot } from "@/components/client/bottom-slot";
import { fmtClock } from "./shared";

/** Default rest between sets, in seconds. */
export const REST_SECONDS = 480;

/**
 * Floating rest clock: sits in the bottom stack directly above the navbar, so
 * it stays readable with the phone on the floor and never steals space from
 * the set you're logging. Starts on set confirmation.
 *
 * Counts UP from zero toward the target rather than down to it — the elapsed
 * number is the one that matters between sets, and it keeps running past the
 * target instead of stopping dead at zero.
 */
export function RestPill({
  startedAt,
  targetSeconds,
  onExtend,
  onSkip,
}: {
  startedAt: number | null;
  targetSeconds: number;
  onExtend: () => void;
  onSkip: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    // Timers throttle in background tabs — resync on return so the clock never
    // shows a stale value after the screen wakes.
    const resync = () => setNow(Date.now());
    document.addEventListener("visibilitychange", resync);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", resync); };
  }, [startedAt]);

  if (startedAt === null) return null;

  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const over = elapsed >= targetSeconds;

  return (
    <BottomSlot>
      <div style={{
        marginBottom: 10,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 10px 10px 20px",
        borderRadius: "var(--r-2xl)",
        background: "var(--c-surface)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.22)",
      }}>
        <div
          role="timer"
          aria-live="off"
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "baseline",
            gap: 6,
          }}
        >
          <span style={{
            fontSize: 34,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: "-1.2px",
            fontVariantNumeric: "tabular-nums",
            color: over ? "var(--c-success)" : "var(--c-text)",
          }}>
            {fmtClock(elapsed)}
          </span>
          {/* The target is what the clock is climbing toward — without it the
              running number has nothing to be measured against. */}
          <span style={{
            fontSize: 14,
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
            color: over ? "var(--c-success)" : "var(--c-text-subtle)",
            whiteSpace: "nowrap",
          }}>
            {over ? "Lepo ohi" : `/ ${fmtClock(targetSeconds)}`}
          </span>
        </div>
        <button
          type="button"
          onClick={onExtend}
          style={{
            height: 52, padding: "0 20px", borderRadius: 26, border: 0,
            background: "var(--c-surface3)", color: "var(--c-text)",
            fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
            flexShrink: 0,
          }}
        >
          +1 min
        </button>
        <button
          type="button"
          onClick={onSkip}
          style={{
            height: 52, padding: "0 22px", borderRadius: 26, border: 0,
            background: "var(--c-cta-bg)", color: "var(--c-cta-fg, #fff)",
            fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
            flexShrink: 0,
          }}
        >
          Ohita
        </button>
      </div>
    </BottomSlot>
  );
}

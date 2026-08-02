"use client";

import { useRouter } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react";
import { AppHeader } from "@/components/client/app-header";
import type { CSSProperties } from "react";

const FI_DAYS = ["Sunnuntai", "Maanantai", "Tiistai", "Keskiviikko", "Torstai", "Perjantai", "Lauantai"];

/**
 * Accent header for the active workout: the one place besides Koti that fills
 * the panel with the brand surface, because it's the screen you're standing
 * in front of a barbell holding. Carries the only number that matters mid-set
 * — sets confirmed — plus the progress bar.
 *
 * Chips sit on a neutral black scrim so they hold up over both the default
 * rainbow fill and the solid co-brand accent.
 */
const ON_ACCENT_CHIP = "rgba(0,0,0,0.22)";

export function WorkoutHeader({
  dayName,
  scheduledFor,
  setsDone,
  setsTotal,
}: {
  dayName: string;
  scheduledFor?: string | null;
  setsDone: number;
  setsTotal: number;
}) {
  const router = useRouter();
  const pct = setsTotal > 0 ? Math.round((setsDone / setsTotal) * 100) : 0;
  const weekday = scheduledFor ? FI_DAYS[new Date(scheduledFor).getDay()] : null;

  return (
    <AppHeader
      variant="accent"
      // Two stacked lines at 15/21 already — the default 0.588 collapse would
      // make them unreadable, so this title barely shrinks.
      style={{ "--header-title-scale": 0.86 } as CSSProperties}
      leading={
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Takaisin"
          style={{
            width: "var(--h-ctrl)",
            height: "var(--h-ctrl)",
            flexShrink: 0,
            border: 0,
            borderRadius: "50%",
            background: ON_ACCENT_CHIP,
            color: "inherit",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CaretLeft size={20} weight="bold" />
        </button>
      }
      title={
        <span style={{ display: "block" }}>
          {weekday && (
            <span style={{ display: "block", fontSize: 15, fontWeight: 600, opacity: 0.72, letterSpacing: 0 }}>
              {weekday}
            </span>
          )}
          <span style={{ display: "block", fontSize: 21, fontWeight: 800, letterSpacing: "-0.3px", textWrap: "pretty" }}>
            {dayName}
          </span>
        </span>
      }
    >
      <div style={{ paddingTop: 22 }}>
        <div style={{ fontSize: 15, fontWeight: 600, opacity: 0.72 }}>Sarjat tehty</div>
        <div style={{
          marginTop: 2,
          fontSize: 52,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: "-2px",
          fontVariantNumeric: "tabular-nums",
        }}>
          {setsDone}/{setsTotal}
        </div>
      </div>
      {/* Scaled rather than resized — the fill animates on the compositor,
          so confirming a set never costs a layout pass mid-workout. */}
      <div style={{ marginTop: 16, height: 8, borderRadius: 4, background: ON_ACCENT_CHIP, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: "100%",
          transformOrigin: "left center",
          transform: `scaleX(${pct / 100})`,
          borderRadius: 4,
          background: "var(--c-cta-fg, #fff)",
          transition: "transform var(--d-base) var(--ease-ios)",
        }} />
      </div>
    </AppHeader>
  );
}

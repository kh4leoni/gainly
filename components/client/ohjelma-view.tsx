"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getClientSchedule, type ScheduleDay } from "@/lib/queries/workouts";
import { ExerciseInfoDialog } from "@/components/client/exercise-info-dialog";
import { stripCopySuffix } from "@/lib/utils";
import { StatusPill } from "@/components/ui/status";
import { useLocalHasSets } from "@/lib/offline/reads";
import { EmptyState } from "@/components/ui/empty-state";
import { ClipboardText } from "@phosphor-icons/react";
import { Subtitle, SectionLabel } from "@/components/ui/typography";
import { AppHeader } from "@/components/client/app-header";
import type { ReactNode } from "react";

type WeekPane = {
  weekId: string;
  weekNumber: number;
  weekName: string | null;
  description: string | null;
  isActive: boolean;
  blockId: string;
  blockNumber: number;
  blockName: string | null;
  days: ScheduleDay[];
};

function buildWeeks(workouts: ScheduleDay[]): { weeks: WeekPane[]; orphans: ScheduleDay[] } {
  const orphans: ScheduleDay[] = [];
  const byWeek = new Map<string, WeekPane>();

  for (const w of workouts) {
    const week = w.program_days?.program_weeks;
    if (!week) { orphans.push(w); continue; }
    const block = week.program_blocks;
    let pane = byWeek.get(week.id);
    if (!pane) {
      pane = {
        weekId: week.id,
        weekNumber: week.week_number,
        weekName: week.name,
        description: week.description,
        isActive: week.is_active,
        blockId: block?.id ?? `__noblock_${week.id}`,
        blockNumber: block?.block_number ?? 0,
        blockName: block?.name ?? null,
        days: [],
      };
      byWeek.set(week.id, pane);
    }
    pane.days.push(w);
  }

  const weeks = Array.from(byWeek.values()).sort(
    (a, b) => a.blockNumber - b.blockNumber || a.weekNumber - b.weekNumber
  );
  for (const w of weeks) {
    w.days.sort((a, b) => (a.program_days?.day_number ?? 0) - (b.program_days?.day_number ?? 0));
  }
  return { weeks, orphans };
}

function WeekChips({
  weeks,
  current,
  active,
  onSelect,
}: {
  weeks: WeekPane[];
  current: number;
  active: number;
  onSelect: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Scroll the selected chip into view when current changes.
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const chip = row.children[current] as HTMLElement | undefined;
    if (!chip) return;
    const rowRect = row.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    if (chipRect.left < rowRect.left || chipRect.right > rowRect.right) {
      chip.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [current]);

  return (
    <div
      ref={ref}
      style={{
        display: "flex",
        gap: 8,
        padding: "14px 12px 2px",
        overflowX: "auto",
        scrollbarWidth: "none",
        WebkitOverflowScrolling: "touch",
      }}
      className="ohjelma-week-chips"
    >
      {weeks.map((w, i) => {
        const selected = i === current;
        const isLive = i === active;
        return (
          <button
            key={w.weekId}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={selected}
            style={{
              flex: "0 0 auto",
              height: 52,
              padding: "0 22px",
              borderRadius: 26,
              border: "none",
              background: selected ? "var(--c-pink-dim)" : "var(--c-surface)",
              color: selected ? "var(--c-pink)" : "var(--c-text-muted)",
              fontFamily: "inherit",
              fontSize: 17,
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              transition: "background var(--d-fast) var(--ease-ios), color var(--d-fast) var(--ease-ios)",
            }}
          >
            Vk {w.weekNumber}
            {isLive && (
              <span
                aria-hidden
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "var(--c-pink)",
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

function DayRow({ day }: { day: ScheduleDay }) {
  const router = useRouter();
  const done = day.status === "completed";
  // Started = at least one set logged, server-side or still only in Dexie.
  const localHasSets = useLocalHasSets(day.id);
  const serverHasSets = (day.workout_logs ?? []).some((wl) => (wl.set_logs ?? []).length > 0);
  const started = !done && (serverHasSets || localHasSets);
  const exNames = (day.program_days?.program_exercises ?? [])
    .slice()
    .sort((a, b) => a.order_idx - b.order_idx)
    .map((e) => e.exercises?.name)
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");
  const infoExercises = (day.program_days?.program_exercises ?? [])
    .slice()
    .sort((a, b) => a.order_idx - b.order_idx)
    .filter((e) => e.exercises != null)
    .map((e) => ({
      name: e.exercises!.name,
      instructions: e.exercises!.instructions,
      video_path: e.exercises!.video_path,
    }));
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(`/client/workout/${day.id}`)}
      onKeyDown={(e) => { if (e.key === "Enter") router.push(`/client/workout/${day.id}`); }}
      className="ios-group-row"
      style={{ padding: "18px 0", gap: 12 }}
    >
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{
          fontWeight: 700, fontSize: 17, lineHeight: 1.2, letterSpacing: "-0.2px",
          textTransform: "uppercase", textWrap: "pretty",
          color: done ? "var(--c-text-muted)" : "var(--c-text)",
        }}>
          {day.program_days?.name ?? `Treeni ${day.program_days?.day_number ?? ""}`}
        </div>
        {exNames && (
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--c-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {exNames}
          </div>
        )}
      </div>
      <StatusPill kind={done ? "done" : started ? "progress" : "pending"} />
      {infoExercises.length > 0 && (
        <div onClick={(e) => e.stopPropagation()}>
          <ExerciseInfoDialog
            exercises={infoExercises}
            title={day.program_days?.name ?? "Harjoitteet"}
            trigger={
              <button
                type="button"
                title="Katso harjoitteiden kuvaukset"
                style={{
                  width: 40, height: 40, borderRadius: "50%",
                  border: "none",
                  background: "var(--c-surface2)",
                  color: "var(--c-text-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", flexShrink: 0,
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
        </div>
      )}
    </div>
  );
}

export function OhjelmaView({ clientId, headerExtra }: { clientId: string; headerExtra?: ReactNode }) {
  const supabase = createClient();

  const schedule = useQuery({
    queryKey: ["schedule", clientId],
    queryFn: () => getClientSchedule(supabase, clientId),
    enabled: !!clientId,
    staleTime: 60_000,
  });

  const { weeks, orphans } = useMemo(
    () => buildWeeks(schedule.data ?? []),
    [schedule.data]
  );

  const activeIdx = useMemo(() => {
    const i = weeks.findIndex((w) => w.isActive);
    return i === -1 ? 0 : i;
  }, [weeks]);

  const [currentIdx, setCurrentIdx] = useState(activeIdx);
  const didInit = useRef(false);

  // First render: jump to the live week without animation.
  useEffect(() => {
    if (didInit.current || weeks.length === 0) return;
    didInit.current = true;
    setCurrentIdx(activeIdx);
  }, [activeIdx, weeks.length]);

  const current = weeks[currentIdx];
  const totalWorkouts = schedule.data?.length ?? 0;

  const header = (
    <AppHeader title="Ohjelma">
      {headerExtra}
      {current && (
        <div style={{ paddingTop: 16, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <SectionLabel style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px" }}>
              {stripCopySuffix(current.blockName) || `Jakso ${current.blockNumber || "—"}`}
            </SectionLabel>
            <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.6px" }}>
                {stripCopySuffix(current.weekName) || `Viikko ${current.weekNumber}`}
              </span>
              {current.isActive && (
                <span style={{
                  height: 28, padding: "0 12px", borderRadius: 14,
                  display: "flex", alignItems: "center",
                  background: "var(--c-pink-dim)", color: "var(--c-pink)",
                  fontSize: 12, fontWeight: 800, letterSpacing: "0.8px",
                  textTransform: "uppercase",
                }}>
                  Aktiivinen
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--c-text-muted)" }}>
              {weeks.length} vk · {totalWorkouts} treeniä
            </div>
            <div style={{ marginTop: 4, fontSize: 18, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "var(--c-text)" }}>
              {currentIdx + 1} / {weeks.length}
            </div>
          </div>
        </div>
      )}
      {current?.description && (
        <Subtitle style={{ paddingTop: 10, fontSize: 14 }}>{current.description}</Subtitle>
      )}
    </AppHeader>
  );

  if (schedule.isLoading) {
    return (
      <>
        <AppHeader title="Ohjelma">{headerExtra}</AppHeader>
        <div style={{ padding: "14px 12px" }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 72, borderRadius: "var(--r-card)", background: "var(--c-surface)", marginBottom: 12, opacity: 0.5 }} />
          ))}
        </div>
      </>
    );
  }

  if (weeks.length === 0 && orphans.length === 0) {
    return (
      <>
        <AppHeader title="Ohjelma">{headerExtra}</AppHeader>
        <div style={{ flex: 1, padding: "0 20px" }}>
          <EmptyState
            icon={ClipboardText}
            title="Ei ohjelmaa vielä"
            description="Valmentaja luo ohjelmasi pian. Tämä näkymä päivittyy automaattisesti."
          />
        </div>
      </>
    );
  }

  return (
    <div style={{ flex: 1, padding: "0 0 24px" }}>
      {header}

      <WeekChips
        weeks={weeks}
        current={currentIdx}
        active={activeIdx}
        onSelect={setCurrentIdx}
      />

      {current && (
        <div style={{ padding: "0 12px" }}>
          <div className="ios-group ios-group-flush" style={{ borderRadius: "var(--r-card-lg)", padding: "0 18px", margin: 0 }}>
            {current.days.map((day) => <DayRow key={day.id} day={day} />)}
          </div>
        </div>
      )}

      {currentIdx !== activeIdx && (
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
          <button
            type="button"
            onClick={() => setCurrentIdx(activeIdx)}
            style={{
              fontSize: 11, fontWeight: 600,
              padding: "6px 14px", borderRadius: "var(--r-pill)",
              background: "color-mix(in srgb, var(--c-pink) 18%, transparent)",
              color: "var(--c-pink)",
              border: "none",
              cursor: "pointer",
            }}
          >
            Aktiiviseen viikkoon
          </button>
        </div>
      )}

      {orphans.length > 0 && (
        <div style={{ margin: "22px 20px 0" }}>
          <span className="ios-group-label">Treenit ilman ohjelmaa ({orphans.length})</span>
          <div className="ios-group" style={{ borderStyle: "dashed" }}>
            {orphans.map((day) => <DayRow key={day.id} day={day} />)}
          </div>
        </div>
      )}
    </div>
  );
}


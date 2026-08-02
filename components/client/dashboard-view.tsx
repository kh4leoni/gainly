"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getNextWorkout, getWeeklyVolume, getWeeklyCompletion, getLatestPRs } from "@/lib/queries/workouts";
import { usePrToast } from "@/hooks/use-pr-toast";
import { ExerciseInfoDialog } from "@/components/client/exercise-info-dialog";
import { usePendingNav } from "@/lib/nav-context";
import { EmptyState } from "@/components/ui/empty-state";
import { SurfaceCard, surfaceCardStyle } from "@/components/ui/surface-card";
import { AppHeader } from "@/components/client/app-header";
import { Moon } from "@phosphor-icons/react";
import { Eyebrow, SectionLabel, Subtitle } from "@/components/ui/typography";
import { useLocalHasSets } from "@/lib/offline/reads";

const FI_DAYS = ["sunnuntai","maanantai","tiistai","keskiviikko","torstai","perjantai","lauantai"];

const WEIGHT_REFS = [
  { min: 0,      max: 150,    text: "Olet nostanut painoa Vespan verran." },
  { min: 151,    max: 400,    text: "Olet nostanut painoa flyygelin verran." },
  { min: 401,    max: 800,    text: "Olet nostanut painoa harmaakarhun verran." },
  { min: 801,    max: 1500,   text: "Olet nostanut painoa pienen henkilöauton verran." },
  { min: 1501,   max: 3000,   text: "Olet nostanut painoa valkoisen sarvikuonon verran." },
  { min: 3001,   max: 6000,   text: "Olet nostanut painoa afrikannorsun verran." },
  { min: 6001,   max: 12000,  text: "Olet nostanut painoa Tyrannosaurus Rexin verran." },
  { min: 12001,  max: 25000,  text: "Olet nostanut painoa paikallisbussin verran." },
  { min: 25001,  max: 45000,  text: "Olet nostanut painoa täyteen lastatun paloauton verran." },
  { min: 45001,  max: 75000,  text: "Olet nostanut painoa Leopard 2 -panssarivaunun verran." },
  { min: 75001,  max: 130000, text: "Olet nostanut painoa sinivalaan verran." },
  { min: 130001, max: Infinity, text: "Olet nostanut painoa Boeing 747 -lentokoneen verran." },
] as const;

function getWeightRef(kg: number): string {
  return WEIGHT_REFS.find((r) => kg >= r.min && kg <= r.max)?.text ?? WEIGHT_REFS[WEIGHT_REFS.length - 1]!.text;
}

function getCompletionFeedback(pct: number): string {
  if (pct === 0)  return "Viikko alkaa – kaikki vielä edessä.";
  if (pct <= 33)  return "Hyvä alku, jatka samaan malliin.";
  if (pct <= 66)  return "Puolivälissä – pidä vauhti yllä.";
  if (pct < 100)  return "Melkein maalissa – loistava viikko.";
  return "Täydellinen viikko. Upea suoritus.";
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export function ClientDashboardView({
  clientId,
  firstName,
  bwQuickLog,
}: {
  clientId: string;
  firstName: string | null;
  bwQuickLog?: React.ReactNode;
}) {
  const supabase = createClient();
  const { setPendingHref } = usePendingNav();
  usePrToast(clientId);

  const nextWorkout = useQuery({
    queryKey: ["next-workout", clientId],
    queryFn: () => getNextWorkout(supabase, clientId),
    enabled: !!clientId,
    staleTime: 60_000,
  });
  const weeklyVolume = useQuery({
    queryKey: ["weekly-volume", clientId],
    queryFn: () => getWeeklyVolume(supabase, clientId),
    enabled: !!clientId,
    staleTime: 60_000,
  });
  const weeklyCompletion = useQuery({
    queryKey: ["weekly-completion", clientId],
    queryFn: () => getWeeklyCompletion(supabase, clientId),
    enabled: !!clientId,
    staleTime: 60_000,
  });
  const latestPRs = useQuery({
    queryKey: ["latest-prs", clientId],
    queryFn: () => getLatestPRs(supabase, clientId),
    enabled: !!clientId,
    staleTime: 60_000,
  });

  const now = new Date();
  const dateLabel = `${FI_DAYS[now.getDay()] ?? ""} ${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`;

  const workout = nextWorkout.data;
  // Started = at least one set logged, on the server or still only in Dexie.
  const localHasSets = useLocalHasSets(workout?.id);
  const serverHasSets = (workout?.workout_logs ?? []).some((wl) => (wl.set_logs ?? []).length > 0);
  const started = serverHasSets || localHasSets;
  const exercises = workout?.program_days?.program_exercises ?? [];
  const exNames = exercises
    .slice()
    .sort((a, b) => a.order_idx - b.order_idx)
    .map((e) => e.exercises?.name)
    .filter(Boolean)
    .slice(0, 4);
  const volume = weeklyVolume.data ?? 0;
  const wc = weeklyCompletion.data;
  const wcTotal = wc?.total ?? 0;
  const wcDone = wc?.completed ?? 0;
  const wcPct = wcTotal > 0 ? Math.round((wcDone / wcTotal) * 100) : 0;

  const enterStyle = (delay: number): React.CSSProperties => ({
    animation: "card-enter 0.45s var(--ease-ios-snap) both",
    animationDelay: `${delay}ms`,
  });

  return (
    <>
      {/* Accent header panel — the greeting rides inside it, under the title
          row, so the fold opens on the brand surface. */}
      <AppHeader title="Koti" variant="accent">
        <div style={{ paddingTop: 20, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.4px" }}>
            Hei{firstName ? `, ${firstName}` : ""}.
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, opacity: 0.7, textTransform: "capitalize", flexShrink: 0 }}>
            {dateLabel}
          </div>
        </div>
      </AppHeader>

      <div style={{ flex: 1, minHeight: 0, padding: "14px 12px 0", display: "flex", flexDirection: "column" }}>
      {/* ── Fold section ──
          Cards flow naturally top-down. Hero ends up wherever the stack
          ends — close to the bottom on phones where the stack fills the
          fold, slightly higher when there's less content. Quote/week
          desc sit immediately below, no leftover gap. */}
      <section style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Weekly stats — 2-column grid */}
      {(wcTotal > 0 || volume > 0) && (
        <div style={{
          display: "grid",
          gridTemplateColumns: wcTotal > 0 && volume > 0 ? "1fr 1fr" : "1fr",
          gap: 12,
          marginBottom: 16,
          ...enterStyle(90),
        }}>
          {wcTotal > 0 && (
            <Link
              href="/client/history"
              className="card-grow"
              style={{
                ...surfaceCardStyle({ padding: 18 }),
                borderRadius: "var(--r-card)",
                display: "block",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <SectionLabel style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px" }}>
                Viikon treenit
              </SectionLabel>
              <div style={{ marginTop: 8, fontSize: 40, fontWeight: 800, letterSpacing: "-1.5px", color: wcPct === 100 ? "var(--c-success)" : "var(--c-text)", lineHeight: 1 }}>
                {wcPct} %
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--c-text-muted)", marginTop: 6, marginBottom: 12 }}>
                {wcDone} / {wcTotal} tehty
              </div>
              <div style={{ height: 7, background: "var(--c-surface3)", borderRadius: 4, overflow: "hidden" }}>
                <div className="bar-fill" style={{
                  height: "100%",
                  width: `${wcPct}%`,
                  background: wcPct === 100
                    ? "linear-gradient(90deg, var(--c-success), color-mix(in srgb, var(--c-success) 75%, #000))"
                    : "var(--c-cta-bg)",
                  borderRadius: 4,
                  minWidth: wcDone > 0 ? 7 : 0,
                }} />
              </div>
            </Link>
          )}

          {volume > 0 && (
            <SurfaceCard padding={18} style={{ borderRadius: "var(--r-card)" }}>
              <SectionLabel style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px" }}>
                Viikon volyymi
              </SectionLabel>
              <div style={{ marginTop: 8, fontSize: 40, fontWeight: 800, letterSpacing: "-1.5px", color: "var(--c-text)", lineHeight: 1 }}>
                {volume >= 1000
                  ? `${(volume / 1000).toLocaleString("fi-FI", { maximumFractionDigits: 1 })} t`
                  : `${volume.toLocaleString("fi-FI")} kg`}
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--c-text-muted)", marginTop: 8, lineHeight: 1.35 }}>
                {getWeightRef(volume).split("!")[0]!.trim() + "!"}
              </div>
            </SurfaceCard>
          )}
        </div>
      )}

      {/* Recent PRs */}
      {(latestPRs.data?.length ?? 0) > 0 && (
        <Link
          href="/client/progress"
          className="card-grow"
          style={{
            ...surfaceCardStyle({ padding: 18 }),
            borderRadius: "var(--r-card)",
            display: "block",
            marginBottom: 16,
            textDecoration: "none",
            color: "inherit",
            ...enterStyle(130),
          }}
        >
          <SectionLabel style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px" }}>
            Viimeisimmät ennätykset
          </SectionLabel>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column" }}>
            {latestPRs.data!.map((pr, i) => {
              const name = (pr.exercises as { name: string } | null)?.name ?? "—";
              const label = pr.reps === 1
                ? `1RM · ${pr.weight} kg`
                : `${pr.weight} kg × ${pr.reps}`;
              return (
                <div key={pr.id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "13px 0",
                  borderTop: i === 0 ? "none" : "1px solid var(--c-border)",
                }}>
                  <div style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 600, color: "var(--c-text)" }}>{name}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--c-text)", flexShrink: 0 }}>{label}</div>
                </div>
              );
            })}
          </div>
        </Link>
      )}

      {/* Bodyweight quick-log — sits right above the hero so logging the
          morning weight and starting the workout are a thumb-pair. */}
      {bwQuickLog && <div style={{ marginBottom: 16, ...enterStyle(170) }}>{bwQuickLog}</div>}

      {/* HERO: Next workout — the dashboard's reason to exist.
          `marginTop: auto` inside the fold section pushes it to the
          bottom of the visible viewport on landing. */}
      {workout ? (
        <div style={{
          /* Accent wash bleeding in from the top-left and dissolving into the
             card plane. --c-cta-glow is a single translucent colour (rainbow
             mid-tone by default, the coach accent under co-brand), so it
             layers over --c-surface without needing a colour of its own. */
          background: "linear-gradient(135deg, var(--c-cta-glow) 0%, transparent 62%), var(--c-surface)",
          border: "none",
          borderRadius: 30,
          padding: "22px 20px 20px",
          marginTop: "auto",
          marginBottom: 16,
          position: "relative",
          ...enterStyle(60),
        }}>
          {exercises.length > 0 && (
            <ExerciseInfoDialog
              exercises={exercises
                .slice()
                .sort((a, b) => a.order_idx - b.order_idx)
                .filter((e) => e.exercises != null)
                .map((e) => ({
                  name: e.exercises!.name,
                  instructions: e.exercises!.instructions,
                  video_path: e.exercises!.video_path,
                }))}
              title={workout.program_days?.name ?? "Harjoitteet"}
              trigger={
                <button
                  type="button"
                  title="Katso harjoitteiden kuvaukset"
                  style={{
                    position: "absolute", top: 18, right: 18,
                    width: 38, height: 38, borderRadius: "50%",
                    border: "none",
                    background: "var(--c-surface3)",
                    color: "var(--c-text)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                </button>
              }
            />
          )}
          <Eyebrow tone="accent" style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px", paddingRight: 46 }}>
            {started ? "Treeni kesken" : "Seuraava treeni"}
          </Eyebrow>
          <div style={{
            marginTop: 10,
            fontSize: 29,
            fontWeight: 800,
            letterSpacing: "-0.6px",
            lineHeight: 1.1,
            textTransform: "uppercase",
            textWrap: "pretty",
          }}>
            {workout.program_days?.name ?? "Treeni"}
          </div>

          {workout.program_days?.description && (
            <div style={{ marginTop: 12, fontSize: 14, color: "var(--c-text-muted)", fontStyle: "italic", lineHeight: 1.45 }}>
              {workout.program_days.description}
            </div>
          )}

          {exNames.length > 0 && (
            <div style={{ marginTop: 12, fontSize: 15, fontWeight: 600, color: "var(--c-text-muted)", lineHeight: 1.4, textWrap: "pretty" }}>
              {exNames.join(" · ")}{exercises.length > 4 ? ` +${exercises.length - 4}` : ""}
            </div>
          )}

          <Link
            href={`/client/workout/${workout.id}`}
            onClick={() => setPendingHref(`/client/workout/${workout.id}`)}
            style={{
              marginTop: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "var(--h-cta)",
              background: "var(--c-cta-bg)",
              borderRadius: "var(--r-pill)",
              color: "var(--c-cta-fg, #fff)",
              fontSize: 19,
              fontWeight: 800,
              textDecoration: "none",
              boxShadow: "0 6px 24px var(--c-cta-glow)",
              letterSpacing: "-0.3px",
            }}
          >
            {started ? "Jatka treeniä" : "Aloita treeni"}
          </Link>
        </div>
      ) : (
        <SurfaceCard radius="2xl" padding={0} style={{ marginTop: "auto", marginBottom: 16, ...enterStyle(60) }}>
          <EmptyState
            icon={Moon}
            title="Ei tulevia treenejä"
            description="Ohjelmassasi ei ole tulevia treenejä."
            action={
              <Link
                href="/client/ohjelma"
                onClick={() => setPendingHref("/client/ohjelma")}
                style={{
                  display: "inline-block",
                  padding: "11px 18px",
                  borderRadius: "var(--r-md)",
                  background: "var(--c-surface2)",
                  border: "none",
                  color: "var(--c-text)",
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Selaa ohjelmaa
              </Link>
            }
          />
        </SurfaceCard>
      )}
      </section>

      {/* Week description */}
      {workout?.program_days?.program_weeks?.description && (
        <SurfaceCard padding={18} style={{ borderRadius: "var(--r-card)", marginBottom: 16, ...enterStyle(270) }}>
          <SectionLabel style={{ fontSize: 12, fontWeight: 800, letterSpacing: "1.4px", marginBottom: 8 }}>
            Viikkojen kuvaus
          </SectionLabel>
          <Subtitle style={{ fontSize: 14 }}>{workout.program_days.program_weeks.description}</Subtitle>
        </SurfaceCard>
      )}
      </div>
    </>
  );
}

function Bone({ w = "100%", h = 14, r = 8, style }: { w?: string | number; h?: number; r?: number; style?: React.CSSProperties }) {
  return (
    <div
      className="c-shimmer"
      style={{ width: w, height: h, borderRadius: r, flexShrink: 0, ...style }}
    />
  );
}

function Row({ gap = 8, style, children }: { gap?: number; style?: React.CSSProperties; children: React.ReactNode }) {
  return <div style={{ display: "flex", gap, alignItems: "center", ...style }}>{children}</div>;
}

function Gap({ h }: { h: number }) {
  return <div style={{ height: h, flexShrink: 0 }} />;
}

/**
 * Stand-in for the v6 header panel every view now renders. `extra` is the
 * height of the view-specific controls below the title row (segmented,
 * search, coach card) so the panel lands at roughly its real size and the
 * body doesn't jump when real content arrives.
 */
function SkeletonHeader({ accent = false, extra = 0 }: { accent?: boolean; extra?: number }) {
  return (
    <div style={{
      flexShrink: 0,
      background: accent ? "var(--c-cta-bg)" : "var(--c-surface)",
      borderRadius: "0 0 var(--r-panel) var(--r-panel)",
      paddingTop: "calc(env(safe-area-inset-top, 0px) + 22px)",
      paddingLeft: 20,
      paddingRight: 20,
      paddingBottom: 22,
      opacity: accent ? 0.6 : 1,
    }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Bone w={130} h={34} r={10} />
        <Bone w={130} h={46} r={999} />
      </Row>
      {extra > 0 && <Bone h={extra} r={26} style={{ marginTop: 18 }} />}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div style={{ flex: 1, padding: "14px 12px 20px", display: "flex", flexDirection: "column" }}>

      {/* HERO: Next workout — pink-tinted */}
      <div style={{
        background: "linear-gradient(135deg,color-mix(in srgb, var(--c-pink) 14%, transparent) 0%,color-mix(in srgb, var(--c-pink) 9%, transparent) 100%)",
        border: "none",
        borderRadius: "var(--r-2xl)",
        padding: "22px 22px 20px",
        marginBottom: 22,
        position: "relative",
      }}>
        <Bone w={92} h={9} r={4} style={{ marginBottom: 10 }} />
        <Bone w="55%" h={28} r={10} style={{ marginBottom: 18 }} />
        <Bone w="80%" h={12} r={4} style={{ marginBottom: 22 }} />
        <Bone w="100%" h={54} r={16} />
      </div>

      {/* Weekly stats — 2 cards */}
      <Row gap={12} style={{ marginBottom: 20, alignItems: "stretch" }}>
        {[0, 1].map((i) => (
          <div key={i} style={{
            flex: 1,
            background: "var(--c-surface)",
            border: "none",
            borderRadius: "var(--r-xl)",
            padding: 16,
          }}>
            <Bone w={84} h={9} r={4} style={{ marginBottom: 10 }} />
            <Bone w="55%" h={30} r={10} style={{ marginBottom: 8 }} />
            <Bone w="40%" h={10} r={4} style={{ marginBottom: 10 }} />
            <Bone h={4} r={2} />
          </div>
        ))}
      </Row>

      {/* Latest PRs */}
      <div style={{
        background: "var(--c-surface)",
        border: "none",
        borderRadius: "var(--r-xl)",
        padding: 20,
      }}>
        <Bone w={140} h={10} r={4} style={{ marginBottom: 14 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <Row key={i} style={{ justifyContent: "space-between" }}>
              <Bone w={`${48 + i * 6}%`} h={13} r={6} />
              <Bone w={70} h={13} r={6} />
            </Row>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Ohjelma ──────────────────────────────────────────────────────────────────

function OhjelmaSkeleton() {
  return (
    <div style={{ flex: 1, padding: "0 0 24px", display: "flex", flexDirection: "column" }}>
      {/* Week chips row */}
      <div style={{ padding: "14px 12px 12px" }}>
        <Row gap={8}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Bone key={i} w={82} h={52} r={999} />
          ))}
        </Row>
      </div>

      {/* Day rows (ios-group) */}
      <div style={{ padding: "0 12px" }}>
        <div style={{
          background: "var(--c-surface)",
          border: "none",
          borderRadius: "var(--r-lg)",
          overflow: "hidden",
        }}>
          {[0, 1, 2, 3, 4].map((i, idx, arr) => (
            <div key={i} style={{
              padding: "14px 16px",
              borderBottom: idx === arr.length - 1 ? "none" : "1px solid var(--c-border)",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}>
              <Bone w={32} h={32} r={999} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                <Bone w={`${52 + i * 6}%`} h={13} r={6} />
                <Bone w={`${68 + i * 4}%`} h={10} r={4} />
              </div>
              <Bone w={18} h={18} r={4} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Gains / Progress ─────────────────────────────────────────────────────────

function ProgressSkeleton() {
  return (
    <div style={{ flex: 1, padding: "16px 12px 24px", display: "flex", flexDirection: "column" }}>
      <Bone w="70%" h={13} r={4} style={{ marginBottom: 18 }} />

      {/* Section label */}
      <Bone w={170} h={12} r={4} style={{ marginBottom: 12 }} />

      {/* Best exercises list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{
            background: "var(--c-surface)",
            border: "none",
            borderRadius: "var(--r-card)",
            padding: "14px 20px",
            minHeight: 72,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <Bone w={`${44 + i * 6}%`} h={18} r={6} />
            <Bone w={78} h={24} r={6} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Historia ─────────────────────────────────────────────────────────────────

function HistoriaSkeleton() {
  return (
    <div style={{ flex: 1, padding: "16px 12px 32px", display: "flex", flexDirection: "column" }}>
      {/* Workout cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{
            background: "var(--c-surface)",
            border: "none",
            borderRadius: "var(--r-card)",
            padding: "18px 20px",
          }}>
            <Row gap={12} style={{ alignItems: "flex-start" }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <Bone w={72} h={15} r={5} />
                <Bone w={`${50 + i * 7}%`} h={18} r={6} />
                <Bone w={`${60 + i * 4}%`} h={14} r={4} />
              </div>
              <Bone w={40} h={40} r={999} />
            </Row>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Workout Logger ───────────────────────────────────────────────────────────

function WorkoutSkeleton() {
  return (
    <div style={{ flex: 1, padding: "20px 14px 32px", display: "flex", flexDirection: "column" }}>
      {/* Week eyebrow + description (day name is the shell title, not part of body) */}
      <div style={{ marginBottom: 18 }}>
        <Bone w={70} h={10} r={4} style={{ marginBottom: 8 }} />
        <Bone w="85%" h={11} r={4} />
      </div>

      {/* Exercise cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{
            background: "var(--c-surface)",
            border: "none",
            borderRadius: "var(--r-xl)",
            overflow: "hidden",
          }}>
            {/* Header */}
            <div style={{ padding: "14px 16px 12px", display: "flex", alignItems: "center", gap: 12 }}>
              <Bone w={36} h={36} r={999} />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                <Row gap={6}>
                  <Bone w={`${45 + i * 7}%`} h={14} r={6} />
                  <Bone w={30} h={30} r={999} />
                  <Bone w={56} h={30} r={10} />
                </Row>
                {/* Target lines */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 2 }}>
                  {[0, 1, 2].map((s) => (
                    <Bone key={s} w={`${50 + s * 6}%`} h={10} r={4} />
                  ))}
                </div>
              </div>
            </div>
            {/* Table header */}
            <div style={{
              padding: "0 10px 6px",
              display: "grid",
              gridTemplateColumns: "16px 1.5fr 1fr 1fr 40px",
              gap: 4,
              borderBottom: "1px solid var(--c-border)",
            }}>
              <Bone w={8} h={8} r={2} />
              <Bone h={9} r={3} />
              <Bone h={9} r={3} />
              <Bone h={9} r={3} />
              <Bone h={9} r={3} />
            </div>
            {/* Set rows */}
            <div style={{ padding: "6px 6px 8px", display: "flex", flexDirection: "column", gap: 4 }}>
              {[0, 1, 2].map((s) => (
                <div key={s} style={{
                  display: "grid",
                  gridTemplateColumns: "16px 1.5fr 1fr 1fr 40px",
                  gap: 4,
                  alignItems: "center",
                  padding: "4px",
                }}>
                  <Bone w={10} h={10} r={2} />
                  <Bone h={36} r={8} />
                  <Bone h={36} r={8} />
                  <Bone h={36} r={8} />
                  <Bone w={28} h={28} r={999} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Messages (client mobile) ─────────────────────────────────────────────────

function MessagesSkeleton() {
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", width: "100%" }}>
      {/* Message bubbles */}
      <div style={{ flex: 1, padding: "20px", display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
        {[
          { w: 180, side: "left" as const },
          { w: 120, side: "right" as const },
          { w: 220, side: "left" as const },
          { w: 90,  side: "right" as const },
          { w: 160, side: "left" as const },
          { w: 140, side: "right" as const },
        ].map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.side === "right" ? "flex-end" : "flex-start" }}>
            <Bone w={m.w} h={36} r={16} />
          </div>
        ))}
      </div>

      {/* Composer pill */}
      <div style={{
        margin: "0 12px 10px",
        padding: "8px 8px 8px 20px",
        borderRadius: "var(--r-2xl)",
        background: "var(--c-surface)",
        display: "flex",
        gap: 10,
        alignItems: "center",
        flexShrink: 0,
      }}>
        <Bone h={52} r={12} />
        <Bone w={52} h={52} r={999} />
      </div>
    </div>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function RouteSkeleton({ href }: { href: string }) {
  if (href.startsWith("/client/dashboard")) return <><SkeletonHeader accent extra={30} /><DashboardSkeleton /></>;
  if (href.startsWith("/client/ohjelma"))   return <><SkeletonHeader extra={60} /><OhjelmaSkeleton /></>;
  if (href.startsWith("/client/progress"))  return <><SkeletonHeader extra={130} /><ProgressSkeleton /></>;
  if (href.startsWith("/client/history"))   return <><SkeletonHeader extra={118} /><HistoriaSkeleton /></>;
  if (href.startsWith("/client/messages"))  return <><SkeletonHeader extra={72} /><MessagesSkeleton /></>;
  if (href.startsWith("/client/workout"))   return <><SkeletonHeader accent extra={100} /><WorkoutSkeleton /></>;
  return null;
}

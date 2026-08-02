"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { House, CalendarDots, TrendUp, ClockCounterClockwise, ChatCircle, DeviceMobile } from "@phosphor-icons/react";
import { setBrandVars, clearBrandVars } from "@/lib/branding";
import { SyncBar } from "@/components/offline/sync-bar";
import { BottomSlotTarget } from "@/components/client/bottom-slot";
import { useWorkoutPrefetch } from "@/hooks/use-workout-prefetch";
import { usePendingNav } from "@/lib/nav-context";
import { createClient } from "@/lib/supabase/client";
import { getUnreadCount } from "@/lib/queries/messages";
import { RouteSkeleton } from "@/components/client/route-skeleton";
import { AppSplash } from "@/components/client/app-splash";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";
import { ClientSessionProvider } from "@/lib/client-session";
import type { Me, Coach } from "@/lib/client-session";
import type { ReactNode } from "react";

const NAV = [
  { href: "/client/dashboard", label: "Koti",     Icon: House },
  { href: "/client/ohjelma",   label: "Ohjelma",  Icon: CalendarDots },
  { href: "/client/progress",  label: "Gains",    Icon: TrendUp },
  { href: "/client/history",   label: "Historia", Icon: ClockCounterClockwise },
  { href: "/client/messages",  label: "Viestit",  Icon: ChatCircle },
] as const;

const NAV_PATHS = NAV.map((n) => n.href);
function navIndex(path: string) {
  return NAV_PATHS.findIndex((p) => path.startsWith(p));
}

export function ClientShell({
  me,
  coach,
  unreadMessages = 0,
  children,
}: {
  me: Me;
  coach?: Coach;
  unreadMessages?: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { pendingHref, setPendingHref } = usePendingNav();
  const onMessages = pathname.startsWith("/client/messages") || !!pendingHref?.startsWith("/client/messages");

  const supabase = createClient();
  const qc = useQueryClient();
  const handleRefresh = () => qc.invalidateQueries({ refetchType: "active" });
  const { data: liveUnread = unreadMessages } = useQuery({
    queryKey: ["unread-count", me?.id],
    queryFn: () => me ? getUnreadCount(supabase, me.id) : Promise.resolve(0),
    initialData: unreadMessages,
    initialDataUpdatedAt: Date.now(),
    enabled: !!me?.id,
    staleTime: 30_000,
  });
  const unread = onMessages ? 0 : liveUnread;

  // animKey: drives the slide animation on the content wrapper. Always keyed
  // by pendingHref on click so the slide fires immediately with a skeleton.
  // When the route swaps, pendingHref clears and animKey resolves to the new
  // pathname — same string as the pendingHref was — so no second remount.
  const animKey = pendingHref ?? pathname;

  const dirRef = useRef("c-ani");
  const dirPrevRef = useRef(pathname);

  if (dirPrevRef.current !== animKey) {
    const prev = dirPrevRef.current;
    const prevIdx = navIndex(prev);
    const currIdx = navIndex(animKey);
    dirRef.current = prevIdx !== -1 && currIdx !== -1 && prevIdx !== currIdx
      ? currIdx > prevIdx ? "c-slide-right" : "c-slide-left"
      : "c-ani";
    dirPrevRef.current = animKey;
  }

  const dir = dirRef.current;
  const isMessages = pathname.startsWith("/client/messages");

  // The shell flips one class and CSS does the rest — the sticky header panel
  // snaps to its compact state. Threshold is a single pixel and the CSS carries
  // no transition, so the panel is only ever fully open or fully compact.
  // Anything in between has to re-lay-out the list under it every frame.
  const shellRef = useRef<HTMLDivElement>(null);
  const scrolledRef = useRef(false);
  const handleContentScroll = useCallback((scrollTop: number) => {
    const next = scrollTop > 0;
    if (next === scrolledRef.current) return;
    scrolledRef.current = next;
    shellRef.current?.classList.toggle("client-shell-scrolled", next);
  }, []);
  useEffect(() => {
    scrolledRef.current = false;
    shellRef.current?.classList.remove("client-shell-scrolled");
  }, [pathname]);

  useWorkoutPrefetch(me?.id ?? "");

  // Apply the coach's co-brand accent only when enabled in their theme.
  // Default CSS = plain B/W neutral, so non-cobrand renders without pink flash.
  const theme = coach?.theme;
  useEffect(() => {
    const root = document.documentElement;
    if (theme?.enabled) {
      root.classList.add("gainly-cobrand");
      setBrandVars(root, theme.accent);
      root.style.setProperty("--cobrand-logo-url", `url("${theme.logoUrl}")`);
    } else {
      root.classList.remove("gainly-cobrand");
      clearBrandVars(root);
      root.style.removeProperty("--cobrand-logo-url");
    }
    return () => {
      root.classList.remove("gainly-cobrand");
      clearBrandVars(root);
      root.style.removeProperty("--cobrand-logo-url");
    };
  }, [theme?.enabled, theme?.accent, theme?.logoUrl]);

  return (
    <ClientSessionProvider me={me} coach={coach ?? null}>
    <div
      className="client-app"
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "var(--c-bg)",
      }}
    >
      <AppSplash theme={theme ? { enabled: theme.enabled, logoUrl: theme.logoUrl } : null} />
      {/* Phones can't be locked to portrait on iOS (Safari ignores manifest
          orientation + screen.orientation.lock), so block landscape with a
          CSS-only overlay. Scoped to the client shell + small heights so
          tablets/desktop are unaffected. */}
      <div className="rotate-lock" aria-hidden>
        <DeviceMobile size={40} weight="light" color="var(--c-text-muted)" />
        <p>Käännä puhelin pystyasentoon</p>
      </div>
      <div
        ref={shellRef}
        style={{
          width: "100%",
          maxWidth: 480,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* Sync status floats over the header panel, near the top edge where
            status belongs. It only appears when rows are unsynced, and it
            centres itself inside this zero-height box — the title sits left
            and the profile pill right, so the middle stays clear. */}
        <div
          style={{
            position: "absolute",
            top: "calc(env(safe-area-inset-top, 0px) + 54px)",
            left: 0,
            right: 0,
            height: 0,
            zIndex: 45,
            pointerEvents: "none",
          }}
        >
          <SyncBar />
        </div>

        {/* ── Content ──
            The v6 header panel is part of the view, not the shell: it sticks
            to the top and carries per-view controls. Views render <AppHeader>
            as their first child, and it pads itself past the status bar so
            the panel fill reaches the top edge. */}
        <main style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden" }}>
          {/* Outer: slide animation fires immediately on click */}
          <div
            key={animKey}
            className={dir}
            style={{
              position: "absolute",
              inset: 0,
              background: "var(--c-bg)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {pendingHref ? (
              /* Skeleton during slide-in. Swaps to real content the moment
                 pathname updates (pendingHref clears) — for prefetched routes
                 this is near-instant, so the skeleton just flashes briefly
                 inside the same animated wrapper. */
              <RouteSkeleton href={pendingHref} />
            ) : isMessages ? (
              <div
                key={pathname}
                className="c-fade"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: "var(--client-nav-inset)",
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                }}
              >
                {children}
              </div>
            ) : (
              <PullToRefresh
                key={pathname}
                onRefresh={handleRefresh}
                onScroll={handleContentScroll}
                className="c-fade"
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, paddingBottom: "var(--client-nav-inset)" }}>
                  {children}
                </div>
              </PullToRefresh>
            )}
          </div>
        </main>

        {/* ── Bottom stack: sync pill, view slot (rest timer / composer),
            floating navbar. All share one scrim so content fades out
            behind them instead of running under a hard edge. */}
        <div className="client-bottom-stack">
          <BottomSlotTarget />

          <nav className="client-navbar">
            {NAV.map(({ href, label, Icon }) => {
              const checkHref = pendingHref ?? pathname;
              const active = checkHref.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setPendingHref(href)}
                  aria-current={active ? "page" : undefined}
                  title={label}
                  className="client-navbar-item"
                  data-active={active ? "1" : "0"}
                >
                  <span style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
                    <Icon size={22} weight={active ? "fill" : "regular"} />
                    {href === "/client/messages" && unread > 0 && (
                      <span style={{
                        position: "absolute", top: -5, right: -7,
                        minWidth: 16, height: 16, borderRadius: "var(--r-sm)",
                        background: active ? "var(--c-cta-fg, #fff)" : "var(--c-cta-bg)",
                        color: active ? "var(--c-pink-fg)" : "var(--c-cta-fg, #fff)",
                        fontSize: 10, fontWeight: 700, lineHeight: "16px",
                        textAlign: "center", padding: "0 3px",
                      }}>
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </span>
                  {active && (
                    <span style={{ fontSize: 15, fontWeight: 700, whiteSpace: "nowrap" }}>
                      {label}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
    </ClientSessionProvider>
  );
}

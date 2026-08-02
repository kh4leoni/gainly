"use client";

import { useEffect, useRef, useState } from "react";
import { Gear } from "@phosphor-icons/react";
import { SettingsPanel } from "@/components/client/settings-panel";
import { useClientSession } from "@/lib/client-session";
import { useChangelog } from "@/hooks/use-changelog";
import { avatarHex, nameInitials } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";

/**
 * v6 header panel — a full-bleed block with a 34px-rounded bottom edge that
 * scrolls away with the content. Two registers:
 *
 *  - `accent`  — Koti and the active workout. Filled with the brand CTA
 *                surface (`--c-cta-bg`): the rainbow by default, solid coach
 *                accent under `html.gainly-cobrand`. Everything on top reads
 *                against `--c-cta-fg`, and chips use a neutral black scrim so
 *                they hold up over both the gradient and the solid fill.
 *  - `neutral` — every other view. Plain `--c-surface`.
 *
 * Views own their header because the panel carries view-specific content
 * (segmented controls, search field, program meta). `children` renders under
 * the title row, inside the panel.
 */
export type HeaderVariant = "accent" | "neutral";

/** Scrim used for chips/controls sitting on top of the accent fill. */
const ON_ACCENT_CHIP = "rgba(0,0,0,0.22)";
const ON_ACCENT_CHIP_SOFT = "rgba(0,0,0,0.18)";

export function AppHeader({
  title,
  variant = "neutral",
  leading,
  children,
  style,
}: {
  title?: ReactNode;
  variant?: HeaderVariant;
  /** Rendered left of the title — e.g. the workout view's back button. */
  leading?: ReactNode;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const onAccent = variant === "accent";
  return (
    <header
      className="app-header-panel"
      style={{
        flexShrink: 0,
        background: onAccent ? "var(--c-cta-bg)" : "var(--c-surface)",
        color: onAccent ? "var(--c-cta-fg, #fff)" : "var(--c-text)",
        borderRadius: "0 0 var(--r-panel) var(--r-panel)",
        /* Pad past the status bar so the panel fill reaches the top edge. */
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 22px)",
        paddingLeft: 20,
        paddingRight: 20,
        paddingBottom: 22,
        ...style,
      }}
    >
      <div className="app-header-title-row">
        {leading}
        {title !== undefined && (
          <h1 className="app-header-title" style={{
            flex: 1,
            minWidth: 0,
            margin: 0,
            lineHeight: 1,
            fontWeight: 800,
            color: "inherit",
          }}>
            {title}
          </h1>
        )}
        <ProfilePill variant={variant} />
      </div>
      {/* Everything below the title row collapses once the view scrolls, so
          the sticky panel shrinks to just title + profile pill. */}
      {children !== undefined && (
        <div className="app-header-secondary">
          <div>{children}</div>
        </div>
      )}
    </header>
  );
}

/**
 * Avatar + first name + gear, opening the settings panel. Lives in the header
 * panel on every view; reads the session from context rather than props.
 */
export function ProfilePill({ variant = "neutral" }: { variant?: HeaderVariant }) {
  const { me, coach } = useClientSession();
  const { hasUnread, markRead } = useChangelog("client");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const onAccent = variant === "accent";

  function close() { setClosing(true); }
  function toggle() {
    if (open && !closing) close();
    else { setOpen(true); setClosing(false); }
  }

  useEffect(() => {
    if (!open || closing) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open, closing]);

  const color = avatarHex(me?.full_name);
  const firstName = me?.full_name?.split(" ")[0] ?? "";

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        onClick={toggle}
        title="Asetukset"
        aria-expanded={open}
        className="client-pill"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          padding: "0 8px",
          borderRadius: "var(--r-pill)",
          border: "none",
          background: onAccent ? ON_ACCENT_CHIP : "var(--c-surface2)",
          color: "inherit",
          cursor: "pointer",
          // Transition lives in .client-pill — an inline one would override
          // the class and kill the collapse transform.
        }}
      >
        <span className="client-pill-avatar" style={{
          borderRadius: "50%",
          background: color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          fontWeight: 800,
          color: "#fff",
          flexShrink: 0,
        }}>
          {nameInitials(me?.full_name)}
        </span>
        {firstName && (
          <span className="client-pill-name" style={{ fontSize: 15, fontWeight: 700 }}>
            {firstName}
          </span>
        )}
        <span className="client-pill-gear" style={{
          borderRadius: "50%",
          background: onAccent ? ON_ACCENT_CHIP_SOFT : "var(--c-surface3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}>
          <Gear
            size={16}
            weight={open ? "fill" : "regular"}
            style={{
              transition: "transform 320ms var(--ease-ios-spring)",
              transform: open ? "rotate(60deg)" : "rotate(0deg)",
            }}
          />
        </span>
      </button>

      {hasUnread && !open && (
        <span
          aria-hidden
          style={{
            position: "absolute", top: -2, right: -2,
            width: 10, height: 10, borderRadius: "50%",
            background: onAccent ? "var(--c-cta-fg, #fff)" : "var(--c-cta-bg)",
            pointerEvents: "none",
          }}
        />
      )}

      {open && (
        <SettingsPanel
          me={me}
          coach={coach}
          closing={closing}
          onAnimationEnd={() => { if (closing) { setOpen(false); setClosing(false); } }}
          hasUnread={hasUnread}
          markRead={markRead}
        />
      )}
    </div>
  );
}

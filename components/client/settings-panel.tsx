"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Sun, Moon, SignOut, PencilSimple, Key, UserMinus, Sparkle, CaretRight } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import { ChangePasswordDialog } from "@/components/client/change-password-dialog";
import { DeleteAccountDialog } from "@/components/client/delete-account-dialog";
import { PushMessagesToggle } from "@/components/settings/push-toggle";
import { WhatsNewDialog } from "@/components/changelog/whats-new-dialog";
import { avatarHex, nameInitials } from "@/lib/utils";
import { updateProfileName } from "@/app/client/actions";
import type { Me, Coach } from "@/lib/client-session";
import type { ReactNode } from "react";

function CollapsibleSection({ title, open, onToggle, children }: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "13px 16px",
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "var(--c-text-muted)",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        <span>{title}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 240ms ease", flexShrink: 0 }}>
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <div className={`settings-section-body${open ? " open" : ""}`}>
        <div className="settings-section-inner">
          <div style={{ padding: "0 16px 14px" }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function OmatTiedotSection({ me }: { me: Me }) {
  const [editing, setEditing] = useState(false);
  const [nameVal, setNameVal] = useState(me?.full_name ?? "");
  const [displayName, setDisplayName] = useState(me?.full_name ?? "");
  const [saved, setSaved] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [isPending, startTransition] = useTransition();
  const btnRef = useRef<HTMLButtonElement>(null);
  const color = avatarHex(displayName);
  const email = me?.email ?? null;

  function save() {
    const trimmed = nameVal.trim();
    if (!trimmed) return;
    setDisplayName(trimmed);
    setSaved(true);
    setAnimKey(k => k + 1);
    setEditing(false);
    const btn = btnRef.current;
    if (btn) {
      btn.classList.remove("bw-save-pop");
      void btn.offsetWidth;
      btn.classList.add("bw-save-pop");
    }
    startTransition(async () => {
      try { await updateProfileName(trimmed); } catch {}
    });
  }

  return (
    <div>
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{
        width: 36, height: 36, borderRadius: "50%", background: color, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 13, fontWeight: 700, color: "#fff", boxShadow: `0 0 10px ${color}55`,
      }}>
        {nameInitials(displayName)}
      </div>

      {editing ? (
        <>
          <input
            autoFocus
            type="text"
            value={nameVal}
            onChange={(e) => { setNameVal(e.target.value); if (saved) setSaved(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") { setEditing(false); setNameVal(displayName); } }}
            style={{
              flex: 1, minWidth: 0, maxWidth: 148, padding: "5px 8px", borderRadius: "var(--r-sm)",
              border: "none", background: "var(--c-surface2)",
              color: "var(--c-text)", fontSize: 13, fontWeight: 600, outline: "none",
            }}
          />
          <button
            ref={btnRef}
            type="button"
            onClick={save}
            disabled={isPending}
            title="Tallenna"
            className="bw-save-btn"
            style={{
              width: 30, height: 30, borderRadius: "50%", padding: 0, flexShrink: 0,
              background: saved ? "color-mix(in srgb, var(--c-success) 22%, transparent)" : "var(--c-surface2)",
              border: "none",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              opacity: isPending ? 0.5 : 1,
              transition: "background 200ms ease",
            }}
          >
            <svg key={animKey} width="11" height="11" viewBox="0 0 24 24" fill="none"
              stroke={saved ? "var(--c-success)" : "var(--c-text-subtle)"}
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline className={animKey > 0 ? "check-draw" : ""} points="20 6 9 17 4 12"/>
            </svg>
          </button>
        </>
      ) : (
        <>
          <p style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--c-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {displayName || "—"}
          </p>
          <button
            type="button"
            onClick={() => { setEditing(true); setSaved(false); }}
            style={{
              width: 28, height: 28, borderRadius: "50%", padding: 0, flexShrink: 0,
              background: "var(--c-surface2)", border: "none",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--c-text-muted)", transition: "background 150ms ease",
            }}
            title="Muokkaa nimeä"
          >
            <PencilSimple size={13} />
          </button>
        </>
      )}
    </div>
    {email && (
      <p style={{
        marginTop: 8,
        paddingLeft: 46,
        fontSize: 11,
        color: "var(--c-text-muted)",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}>
        {email}
      </p>
    )}
    </div>
  );
}

export function SettingsPanel({ me, coach, closing, onAnimationEnd, hasUnread, markRead }: {
  me: Me;
  coach?: Coach;
  closing: boolean;
  onAnimationEnd: () => void;
  hasUnread: boolean;
  markRead: () => void;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [omatOpen, setOmatOpen] = useState(true);
  const [tiliOpen, setTiliOpen] = useState(false);
  const [ilmoOpen, setIlmoOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = !mounted || resolvedTheme === "dark";
  const D = <div style={{ height: 1, background: "var(--c-border)" }} />;

  return (
    <div
      onAnimationEnd={onAnimationEnd}
      style={{
        position: "absolute",
        top: "calc(100% + 8px)",
        right: 0,
        width: 272,
        background: "var(--c-surface)",
        border: "none",
        borderRadius: "var(--r-lg)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.28)",
        zIndex: 50,
        animation: closing ? "c-fadeDown 0.15s ease-in both" : "c-fadeUp 0.18s ease-out both",
        maxHeight: "70vh",
        overflowY: "auto",
        overflowX: "visible",
      }}
    >
      {/* Omat tiedot */}
      <CollapsibleSection title="Omat tiedot" open={omatOpen} onToggle={() => setOmatOpen(v => !v)}>
        <OmatTiedotSection me={me} />
      </CollapsibleSection>

      {D}

      {/* Uutta Gainlyssä */}
      <div style={{ padding: "8px 12px" }}>
        <button
          type="button"
          onClick={() => { setWhatsNewOpen(true); markRead(); }}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10,
            padding: "9px 12px", borderRadius: "var(--r-md)", fontSize: 13, fontWeight: 500,
            cursor: "pointer", border: "none",
            background: "var(--c-surface2)", color: "var(--c-text)",
            transition: "background 150ms ease",
          }}
        >
          <Sparkle size={15} weight={hasUnread ? "fill" : "regular"} color="var(--c-pink)" />
          <span style={{ flex: 1, textAlign: "left" }}>Uutta Gainlyssä</span>
          {hasUnread && (
            <span style={{
              fontSize: 10, fontWeight: 700, letterSpacing: "0.04em",
              color: "var(--c-cta-fg, #fff)", background: "var(--c-cta-bg)",
              padding: "1px 7px", borderRadius: "var(--r-pill)",
            }}>
              Uutta
            </span>
          )}
          <CaretRight size={13} color="var(--c-text-muted)" />
        </button>
      </div>

      {D}

      {/* Tili */}
      <CollapsibleSection title="Tili" open={tiliOpen} onToggle={() => setTiliOpen(v => !v)}>
        <button
          type="button"
          onClick={() => setPwOpen(true)}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10,
            padding: "9px 12px", borderRadius: "var(--r-md)", fontSize: 13, fontWeight: 500,
            cursor: "pointer", border: "none",
            background: "var(--c-surface2)", color: "var(--c-text)",
            transition: "background 150ms ease",
          }}
        >
          <Key size={15} color="var(--c-text-muted)" />
          Vaihda salasana
        </button>
        <div style={{ height: 8 }} />
        <button
          type="button"
          onClick={() => setDelOpen(true)}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10,
            padding: "9px 12px", borderRadius: "var(--r-md)", fontSize: 13, fontWeight: 500,
            cursor: "pointer",
            border: "none",
            background: "color-mix(in srgb, var(--c-danger, #ef4444) 13%, transparent)",
            color: "var(--c-danger, #ef4444)",
            transition: "background 150ms ease",
          }}
        >
          <UserMinus size={15} />
          Poista tili
        </button>
      </CollapsibleSection>

      {D}

      {/* Notifications — collapsed by default. The toggle queries Supabase
          + PushManager on mount, so only render it once the user opens
          the section to keep the panel snappy. */}
      <CollapsibleSection title="Ilmoitukset" open={ilmoOpen} onToggle={() => setIlmoOpen(v => !v)}>
        {ilmoOpen && <PushMessagesToggle variant="client" bare />}
      </CollapsibleSection>

      {D}

      {/* Coach info */}
      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--c-text-subtle)" }}>
          Valmentajan tiedot
        </p>
        {coach ? (
          <>
            <p style={{ fontSize: 14, fontWeight: 600, color: "var(--c-text)" }}>{coach.name ?? "—"}</p>
            {coach.email && (
              <p style={{ fontSize: 12, color: "var(--c-text-muted)" }}>{coach.email}</p>
            )}
            {coach.phone && (
              <p style={{ fontSize: 12, color: "var(--c-text-muted)" }}>{coach.phone}</p>
            )}
          </>
        ) : (
          <p style={{ fontSize: 13, color: "var(--c-text-muted)" }}>—</p>
        )}
      </div>

      {D}

      {/* Theme */}
      <div style={{ padding: "11px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--c-text-subtle)" }}>
          Teema
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Sun size={14} color={!isDark ? "var(--c-pink)" : "var(--c-text-subtle)"} weight={!isDark ? "fill" : "regular"} />
          <button
            role="switch"
            aria-checked={isDark}
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="ios-toggle"
            data-on={isDark ? "1" : "0"}
          >
            <span className="ios-toggle-thumb" />
          </button>
          <Moon size={14} color={isDark ? "var(--c-pink)" : "var(--c-text-subtle)"} weight={isDark ? "fill" : "regular"} />
        </div>
      </div>

      {D}

      {/* Logout */}
      <form action="/auth/logout" method="post" style={{ padding: "10px 12px 12px" }}>
        <button
          type="submit"
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 8,
            padding: "9px 12px", borderRadius: "var(--r-md)", fontSize: 13, fontWeight: 500,
            cursor: "pointer", border: "none",
            background: "var(--c-surface2)", color: "var(--c-text-muted)",
          }}
        >
          <SignOut size={15} />
          Kirjaudu ulos
        </button>
      </form>

      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
      <DeleteAccountDialog open={delOpen} onOpenChange={setDelOpen} />
      <WhatsNewDialog role="client" open={whatsNewOpen} onOpenChange={setWhatsNewOpen} />
    </div>
  );
}

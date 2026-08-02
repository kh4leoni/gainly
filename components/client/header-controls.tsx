"use client";

import { MagnifyingGlass } from "@phosphor-icons/react";
import type { CSSProperties } from "react";

/**
 * Controls that live inside the v6 header panel. All three sit on
 * `--c-sunken` — a recess cut into the panel — so they read as inputs
 * rather than as cards floating on it.
 */

/**
 * Segmented control: an inset track with the selected item raised out of it.
 * Neutral by design — selection is shown by elevation, not by colour, so the
 * accent stays reserved for actions.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  style?: CSSProperties;
}) {
  return (
    <div
      role="tablist"
      style={{
        display: "flex",
        gap: 6,
        padding: 6,
        borderRadius: "var(--r-card)",
        background: "var(--c-sunken)",
        ...style,
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            style={{
              flex: 1,
              minWidth: 0,
              height: 48,
              borderRadius: 24,
              border: 0,
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: options.length > 2 ? 15 : 16,
              fontWeight: 700,
              background: active ? "var(--c-surface2)" : "transparent",
              color: active ? "var(--c-text)" : "var(--c-text-muted)",
              transition: "background var(--d-fast) var(--ease-ios), color var(--d-fast) var(--ease-ios)",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Filter pills: a free-standing row where the selected pill carries the
 * accent tint. Used where the choice narrows content (Historia) rather than
 * switching between peer views (Segmented).
 */
export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  style?: CSSProperties;
}) {
  return (
    <div style={{ display: "flex", gap: 8, ...style }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            style={{
              height: 48,
              padding: "0 24px",
              borderRadius: 24,
              border: 0,
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 16,
              fontWeight: 700,
              background: active ? "var(--c-pink-dim)" : "var(--c-surface2)",
              color: active ? "var(--c-pink)" : "var(--c-text-muted)",
              transition: "background var(--d-fast) var(--ease-ios), color var(--d-fast) var(--ease-ios)",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Full-width search field, recessed into the header panel. */
export function SearchField({
  value,
  onChange,
  placeholder = "Hae liikenimellä, esim. kyykky",
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        height: "var(--h-field)",
        padding: "0 20px",
        borderRadius: "var(--r-xl)",
        background: "var(--c-sunken)",
        ...style,
      }}
    >
      <MagnifyingGlass size={18} color="var(--c-text-subtle)" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          flex: 1,
          minWidth: 0,
          border: 0,
          outline: "none",
          background: "transparent",
          fontFamily: "inherit",
          fontSize: 16,
          fontWeight: 600,
          color: "var(--c-text)",
        }}
      />
    </div>
  );
}

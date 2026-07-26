"use client";

import { Check, Star, Circle, ArrowRight } from "@phosphor-icons/react";

export type StatusKind = "done" | "pending" | "progress" | "pr";

/** Pills are a single flat fill — no outline. `bg` carries the whole signal. */
export const STATUS = {
  done: {
    fg: "var(--c-success)",
    bg: "color-mix(in srgb, var(--c-success) 18%, transparent)",
    label: "Tehty",
  },
  pending: {
    fg: "var(--c-text-muted)",
    bg: "var(--c-surface3)",
    label: "Odottaa",
  },
  // Started but not finished — the workout is waiting on the client, not on time.
  progress: {
    fg: "var(--c-warning)",
    bg: "color-mix(in srgb, var(--c-warning) 20%, transparent)",
    label: "Jatka",
  },
  pr: {
    fg: "var(--c-warning)",
    bg: "color-mix(in srgb, var(--c-warning) 20%, transparent)",
    label: "PR",
  },
} as const;

type Props = {
  kind: StatusKind;
  label?: string;
  compact?: boolean;
  hideIcon?: boolean;
  hideLabel?: boolean;
};

export function StatusPill({ kind, label, compact, hideIcon, hideLabel }: Props) {
  const t = STATUS[kind];
  const Icon = kind === "done" ? Check : kind === "pr" ? Star : kind === "progress" ? ArrowRight : Circle;
  const iconSize = compact ? 10 : 12;
  const text = label ?? t.label;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: hideLabel ? 0 : 4,
        fontSize: compact ? 10 : 11,
        fontWeight: 700,
        padding: compact ? "2px 7px" : "3px 9px",
        borderRadius: 20,
        background: t.bg,
        border: "none",
        color: t.fg,
        whiteSpace: "nowrap",
        lineHeight: 1,
      }}
    >
      {!hideIcon && <Icon size={iconSize} weight={kind === "pr" ? "fill" : "bold"} />}
      {!hideLabel && <span>{text}</span>}
    </span>
  );
}

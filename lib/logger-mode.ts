"use client";

// Which workout logger the athlete gets. Device-local (same treatment as the
// theme) so the choice survives reloads and works offline without a round-trip.
//
//   focus   — one exercise, one set at a time, weight dial (default)
//   classic — every exercise stacked, table of set rows
//
// Read through useSyncExternalStore with a fixed server snapshot: SSR always
// renders the default, and React re-renders once after hydration if this device
// picked the other mode. That's the sanctioned pattern — no hydration mismatch.

import { useSyncExternalStore } from "react";

export type LoggerMode = "focus" | "classic";

const KEY = "gainly_logger_mode";
const DEFAULT_MODE: LoggerMode = "focus";

const listeners = new Set<() => void>();
let cached: LoggerMode | null = null;

function read(): LoggerMode {
  try {
    return localStorage.getItem(KEY) === "classic" ? "classic" : DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Another tab / the settings panel in a different window flipped it.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cached = read();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): LoggerMode {
  if (cached === null) cached = read();
  return cached;
}

function getServerSnapshot(): LoggerMode {
  return DEFAULT_MODE;
}

export function setLoggerMode(mode: LoggerMode) {
  cached = mode;
  try { localStorage.setItem(KEY, mode); } catch { /* private mode / quota */ }
  emit();
}

export function useLoggerMode(): [LoggerMode, (mode: LoggerMode) => void] {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return [mode, setLoggerMode];
}

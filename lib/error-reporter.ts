"use client";

// Fire-and-forget client error reporting → /api/errors → client_errors
// table (admin virheloki). Client-side guards keep noise down; the
// server-side RPC enforces the real 20/h cap.

type Source = "error-boundary" | "window-error" | "unhandledrejection";

const SESSION_CAP = 10;
const DEDUPE_WINDOW_MS = 60_000;

let sent = 0;
const lastSent = new Map<string, number>();
let installed = false;

export function reportClientError(err: unknown, source: Source) {
  try {
    if (sent >= SESSION_CAP) return;

    const message =
      err instanceof Error ? err.message : typeof err === "string" ? err : String(err ?? "unknown");
    if (!message) return;

    const now = Date.now();
    const last = lastSent.get(message);
    if (last && now - last < DEDUPE_WINDOW_MS) return;
    lastSent.set(message, now);
    sent++;

    const stack = err instanceof Error ? err.stack ?? null : null;
    void fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: message.slice(0, 500),
        stack: stack?.slice(0, 4000) ?? null,
        url: typeof location !== "undefined" ? location.pathname : null,
        source,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never let the reporter itself throw.
  }
}

export function installGlobalErrorReporter() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => {
    reportClientError(e.error ?? e.message, "window-error");
  });
  window.addEventListener("unhandledrejection", (e) => {
    reportClientError(e.reason, "unhandledrejection");
  });
}

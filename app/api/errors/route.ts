import { NextResponse } from "next/server";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { rejectIfCrossOrigin } from "@/lib/api/csrf";

export const dynamic = "force-dynamic";

const SOURCES = new Set(["error-boundary", "window-error", "unhandledrejection"]);

// Client error reports → log_client_error RPC. Attribution (client →
// their coach) and the 20/h rate limit live inside the SECDEF RPC, so a
// direct PostgREST call hits identical caps. Always 204 — the reporter
// must never get signal to probe with.
export async function POST(req: Request) {
  const csrf = rejectIfCrossOrigin(req);
  if (csrf) return csrf;
  const user = await getCachedUser();
  if (!user) return new NextResponse(null, { status: 204 });

  let body: { message?: unknown; stack?: unknown; url?: unknown; source?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const message = typeof body.message === "string" ? body.message.slice(0, 500) : "";
  if (!message) return new NextResponse(null, { status: 204 });
  const stack = typeof body.stack === "string" ? body.stack.slice(0, 4000) : null;
  const url = typeof body.url === "string" ? body.url.slice(0, 300) : null;
  const source =
    typeof body.source === "string" && SOURCES.has(body.source) ? body.source : "window-error";
  const ua = req.headers.get("user-agent")?.slice(0, 300) ?? null;

  const supabase = await createClient();
  await supabase.rpc("log_client_error", {
    _message: message,
    _stack: stack ?? undefined,
    _url: url ?? undefined,
    _source: source,
    _user_agent: ua ?? undefined,
  });

  return new NextResponse(null, { status: 204 });
}

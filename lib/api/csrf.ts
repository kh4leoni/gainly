import { NextResponse } from "next/server";

// Lightweight CSRF defence: any state-changing request to an API route
// must come from our own origin. Browsers always set `Origin` on POST/
// DELETE (or `Sec-Fetch-Site: same-origin` for fetch requests). Combined
// with the `SameSite=Lax` cookies Supabase ships, this closes the
// remaining sub-domain-redirect vector for CSRF.
export function rejectIfCrossOrigin(req: Request): NextResponse | null {
  const sfs = req.headers.get("sec-fetch-site");
  if (sfs && sfs !== "same-origin" && sfs !== "none") {
    return NextResponse.json({ error: "cross-origin request rejected" }, { status: 403 });
  }
  const origin = req.headers.get("origin");
  if (origin) {
    const allowed = process.env.NEXT_PUBLIC_SITE_URL;
    if (allowed && origin !== new URL(allowed).origin) {
      return NextResponse.json({ error: "cross-origin request rejected" }, { status: 403 });
    }
  }
  return null;
}

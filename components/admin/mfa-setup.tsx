"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Mode = "loading" | "enroll" | "challenge" | "error";

// TOTP enrollment + challenge for the admin account. The middleware and
// (dash) layout force every aal1 admin session through this page.
export function MfaSetup() {
  const supabase = createClient();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("loading");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: listErr } = await supabase.auth.mfa.listFactors();
      if (cancelled) return;
      if (listErr) {
        setError(listErr.message);
        setMode("error");
        return;
      }
      const verified = data.totp.find((f) => f.status === "verified");
      if (verified) {
        setFactorId(verified.id);
        setMode("challenge");
        return;
      }
      // Clean up abandoned unverified factors before enrolling a new one —
      // GoTrue rejects a second factor with the same (empty) friendly name.
      // NB: data.totp lists only verified factors; unverified live in data.all.
      const stale = (data.all ?? []).filter(
        (f) => f.factor_type === "totp" && f.status !== "verified"
      );
      for (const f of stale) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      // Unique friendly name: dev StrictMode double-mounts this effect and
      // GoTrue rejects duplicate names, so two concurrent enrolls must not
      // collide. The loser becomes a stale factor cleaned on next mount.
      const { data: enroll, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `admin-totp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      if (cancelled) return;
      if (enrollErr || !enroll) {
        setError(enrollErr?.message ?? "Enrollment failed");
        setMode("error");
        return;
      }
      setFactorId(enroll.id);
      setQrCode(enroll.totp.qr_code);
      setSecret(enroll.totp.secret);
      setMode("enroll");
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function verify() {
    if (!factorId || code.length !== 6) return;
    setError(null);
    startTransition(async () => {
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
      if (chErr || !challenge) {
        setError(chErr?.message ?? "Challenge failed");
        return;
      }
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code,
      });
      if (vErr) {
        setError("Väärä koodi. Yritä uudelleen.");
        setCode("");
        return;
      }
      router.replace("/admin/coaches");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <ShieldCheck size={32} className="text-primary" />
        <h1 className="text-xl font-semibold">Kaksivaiheinen tunnistautuminen</h1>
        <p className="text-sm text-muted-foreground">
          {mode === "enroll"
            ? "Admin-tili vaatii MFA:n. Skannaa QR-koodi todennussovelluksella (esim. Google Authenticator) ja syötä 6-numeroinen koodi."
            : "Syötä todennussovelluksen 6-numeroinen koodi jatkaaksesi."}
        </p>
      </div>

      {mode === "loading" && (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-muted-foreground" />
        </div>
      )}

      {mode === "enroll" && qrCode && (
        <div className="flex flex-col items-center gap-3">
          {/* qr_code is a data: URI SVG from GoTrue — next/image rejects those */}
          <div className="rounded-xl border bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrCode} alt="MFA QR" width={192} height={192} />
          </div>
          {secret && (
            <p className="break-all text-center font-mono text-xs text-muted-foreground">
              {secret}
            </p>
          )}
        </div>
      )}

      {(mode === "enroll" || mode === "challenge") && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && verify()}
            placeholder="000000"
            className="h-12 rounded-xl border bg-background text-center font-mono text-xl tracking-[0.4em]"
            autoFocus
          />
          <button
            type="button"
            onClick={verify}
            disabled={pending || code.length !== 6}
            className="h-11 rounded-xl bg-primary font-medium text-primary-foreground disabled:opacity-50"
          >
            {pending ? "Tarkistetaan…" : "Vahvista"}
          </button>
        </div>
      )}

      {error && <p className="text-center text-sm text-destructive">{error}</p>}

      <form action="/auth/logout" method="post" className="text-center">
        <button type="submit" className="text-sm text-muted-foreground underline">
          Kirjaudu ulos
        </button>
      </form>
    </div>
  );
}

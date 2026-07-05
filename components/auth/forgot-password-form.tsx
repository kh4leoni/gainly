"use client";

import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile, isTurnstileConfigured, type TurnstileHandle } from "@/components/auth/turnstile";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (isTurnstileConfigured() && !captchaToken) {
      setError("Vahvista ettet ole botti.");
      return;
    }
    setLoading(true);

    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    const redirectTo = `${origin}/auth/confirm?type=recovery&next=/auth/update-password`;

    const { error: resetError } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo,
      ...(captchaToken ? { captchaToken } : {}),
    });

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      captchaRef.current?.reset();
      setCaptchaToken(null);
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="flex items-start gap-2.5 text-sm">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" style={{ color: "var(--c-success)" }} aria-hidden />
        <p className="text-foreground">
          Linkki lähetetty. Tarkista sähköpostisi ja klikkaa linkkiä asettaaksesi uuden salasanan.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="email">Sähköposti</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-invalid={!!error}
          aria-describedby={error ? "fp-error" : undefined}
        />
      </div>
      <Turnstile onToken={setCaptchaToken} onRef={(h) => (captchaRef.current = h)} />
      {error && (
        <p id="fp-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Lähetetään…" : "Lähetä palautuslinkki"}
      </Button>
    </form>
  );
}

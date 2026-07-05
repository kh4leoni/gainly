"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Link from "next/link";
import { LoginSchema, type LoginInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile, isTurnstileConfigured, type TurnstileHandle } from "@/components/auth/turnstile";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    if (isTurnstileConfigured() && !captchaToken) {
      setServerError("Vahvista ettet ole botti.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      ...values,
      options: captchaToken ? { captchaToken } : undefined,
    });
    if (error) {
      setServerError(error.message);
      captchaRef.current?.reset();
      setCaptchaToken(null);
      return;
    }
    setIsRedirecting(true);
    router.push(next ?? "/");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="email">Sähköposti</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" role="alert" className="mt-1 text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Salasana</Label>
          <Link href="/forgot-password" className="text-sm text-muted-foreground underline">
            Unohditko salasanan?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
        {errors.password && (
          <p id="password-error" role="alert" className="mt-1 text-sm text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>

      <Turnstile onToken={setCaptchaToken} onRef={(h) => (captchaRef.current = h)} />

      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting || isRedirecting} className="w-full">
        {isSubmitting || isRedirecting ? "Kirjaudutaan…" : "Kirjaudu sisään"}
      </Button>
    </form>
  );
}

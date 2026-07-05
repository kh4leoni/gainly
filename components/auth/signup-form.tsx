"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SignupSchema, type SignupInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile, isTurnstileConfigured, type TurnstileHandle } from "@/components/auth/turnstile";

export function SignupForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(SignupSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    if (isTurnstileConfigured() && !captchaToken) {
      setServerError("Vahvista ettet ole botti.");
      return;
    }
    const supabase = createClient();
    // Role is never sent: handle_new_user assigns client (or coach when
    // an admin invite exists for this email).
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.full_name },
        ...(captchaToken ? { captchaToken } : {}),
      },
    });
    if (error) {
      setServerError(error.message);
      captchaRef.current?.reset();
      setCaptchaToken(null);
      return;
    }
    router.push("/");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="full_name">Nimi</Label>
        <Input
          id="full_name"
          autoComplete="name"
          aria-invalid={!!errors.full_name}
          aria-describedby={errors.full_name ? "full_name-error" : undefined}
          {...register("full_name")}
        />
        {errors.full_name && (
          <p id="full_name-error" role="alert" className="mt-1 text-sm text-destructive">
            {errors.full_name.message}
          </p>
        )}
      </div>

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
        <Label htmlFor="password">Salasana</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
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

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Luodaan tiliä…" : "Luo tili"}
      </Button>
    </form>
  );
}

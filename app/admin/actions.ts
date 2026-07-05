"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isTier } from "@/lib/tiers";

// Defense in depth: JWT claim alone is not enough for writes. Role is
// re-read with the service client, and the session must be aal2. Every
// action below runs through this.
async function requireAdmin() {
  const user = await getCachedUser();
  if (!user) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") throw new Error("MFA required");

  const svc = createServiceClient();
  const { data } = await svc.from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "admin") throw new Error("Unauthorized");

  return { userId: user.id, svc };
}

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://gainly-lilac.vercel.app";
}

async function audit(
  svc: ReturnType<typeof createServiceClient>,
  actorId: string,
  event: string,
  targetId: string | null,
  metadata: Record<string, unknown>
) {
  await svc.from("audit_log").insert({
    actor_id: actorId,
    event,
    target_id: targetId ?? actorId,
    metadata: metadata as never,
  });
}

const EmailSchema = z.string().trim().toLowerCase().email().max(200);

export async function inviteCoach(email: string, name?: string) {
  const { userId, svc } = await requireAdmin();
  const parsedEmail = EmailSchema.parse(email);
  const fullName = (name ?? "").trim().slice(0, 100);

  // Existing users are rejected outright: converting a live client
  // account into a coach is a manual support decision, not a button.
  const { data: exists, error: existsErr } = await svc.rpc("email_user_exists", {
    _email: parsedEmail,
  });
  if (existsErr) throw existsErr;
  if (exists === true) return { type: "exists" as const };

  // Row first: handle_new_user reads it when inviteUserByEmail creates
  // the auth user, so the profile is born with role='coach'.
  const { error: invErr } = await svc.from("coach_invitations").insert({
    email: parsedEmail,
    invited_name: fullName || null,
    invited_by: userId,
  });
  if (invErr) {
    if (invErr.code === "23505") return { type: "pending" as const }; // already invited
    throw invErr;
  }

  const { error: sendErr } = await svc.auth.admin.inviteUserByEmail(parsedEmail, {
    redirectTo: `${siteUrl()}/auth/callback`,
    data: { full_name: fullName },
  });
  if (sendErr) {
    await svc.from("coach_invitations").delete().eq("email", parsedEmail);
    throw sendErr;
  }

  await audit(svc, userId, "admin.coach_invited", null, { email: parsedEmail });
  revalidatePath("/admin/invitations");
  return { type: "invited" as const };
}

export async function revokeCoachInvitation(id: string) {
  const { userId, svc } = await requireAdmin();

  const { data: inv } = await svc
    .from("coach_invitations")
    .select("email, status")
    .eq("id", id)
    .single();
  if (!inv) return;
  if (inv.status !== "pending") throw new Error("Invitation already accepted");

  // The invite created an auth user that has never signed in — remove it
  // so the email can be re-invited cleanly (profile row cascades).
  const { data: found } = await svc.rpc("auth_user_by_email", { _email: inv.email });
  const invitee = found?.find((u) => !u.last_sign_in_at);
  if (invitee) {
    const { error: delErr } = await svc.auth.admin.deleteUser(invitee.id);
    if (delErr) throw delErr;
  }

  const { error } = await svc.from("coach_invitations").delete().eq("id", id);
  if (error) throw error;

  await audit(svc, userId, "admin.coach_invite_revoked", null, { email: inv.email });
  revalidatePath("/admin/invitations");
}

export async function resendCoachInvitation(id: string) {
  const { userId, svc } = await requireAdmin();

  const { data: inv } = await svc
    .from("coach_invitations")
    .select("email, invited_name, status")
    .eq("id", id)
    .single();
  if (!inv || inv.status !== "pending") throw new Error("No pending invitation");

  // inviteUserByEmail errors on an existing auth user, so resend =
  // delete the never-signed-in user and invite again.
  const { data: found } = await svc.rpc("auth_user_by_email", { _email: inv.email });
  const invitee = found?.find((u) => !u.last_sign_in_at);
  if (invitee) {
    const { error: delErr } = await svc.auth.admin.deleteUser(invitee.id);
    if (delErr) throw delErr;
  }

  const { error: sendErr } = await svc.auth.admin.inviteUserByEmail(inv.email, {
    redirectTo: `${siteUrl()}/auth/callback`,
    data: { full_name: inv.invited_name ?? "" },
  });
  if (sendErr) throw sendErr;

  await audit(svc, userId, "admin.coach_invite_resent", null, { email: inv.email });
  revalidatePath("/admin/invitations");
}

export async function setCoachTier(coachId: string, tier: string) {
  const { userId, svc } = await requireAdmin();
  const id = z.string().uuid().parse(coachId);
  if (!isTier(tier)) throw new Error("Invalid tier");

  const { data: coach } = await svc
    .from("profiles")
    .select("role, subscription_tier")
    .eq("id", id)
    .single();
  if (coach?.role !== "coach") throw new Error("Not a coach");

  const { error } = await svc.from("profiles").update({ subscription_tier: tier }).eq("id", id);
  if (error) throw error;

  await audit(svc, userId, "admin.tier_changed", id, {
    from: coach.subscription_tier,
    to: tier,
  });
  revalidatePath("/admin/coaches");
  revalidatePath(`/admin/coaches/${id}`);
}

const ThemeSchema = z.object({
  coBrandEnabled: z.boolean(),
  label: z.string().trim().min(1).max(60).nullable(),
  brandColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable(),
});

export async function setCoachTheme(
  coachId: string,
  theme: { coBrandEnabled: boolean; label: string | null; brandColor: string | null }
) {
  const { userId, svc } = await requireAdmin();
  const id = z.string().uuid().parse(coachId);
  const parsed = ThemeSchema.parse(theme);

  const { data: coach } = await svc.from("profiles").select("role").eq("id", id).single();
  if (coach?.role !== "coach") throw new Error("Not a coach");

  const { error } = await svc
    .from("profiles")
    .update({
      co_brand_enabled: parsed.coBrandEnabled,
      co_brand_label: parsed.label,
      brand_color: parsed.brandColor,
    })
    .eq("id", id);
  if (error) throw error;

  await audit(svc, userId, "admin.theme_changed", id, parsed);
  revalidatePath("/admin/coaches");
  revalidatePath(`/admin/coaches/${id}`);
}

const LOGO_TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/png": {
    ext: "png",
    magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  "image/jpeg": {
    ext: "jpg",
    magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  "image/webp": {
    ext: "webp",
    magic: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
};

export async function uploadCoachLogo(coachId: string, formData: FormData) {
  const { userId, svc } = await requireAdmin();
  const id = z.string().uuid().parse(coachId);

  const file = formData.get("logo");
  if (!(file instanceof File)) throw new Error("No file");
  if (file.size > 1024 * 1024) throw new Error("Max 1 MB");

  // No SVG: an svg logo rendered from a public bucket is stored XSS.
  const type = LOGO_TYPES[file.type];
  if (!type) throw new Error("Only png, jpeg or webp");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!type.magic(bytes)) throw new Error("File content does not match its type");

  const { data: coach } = await svc.from("profiles").select("role").eq("id", id).single();
  if (coach?.role !== "coach") throw new Error("Not a coach");

  const path = `${id}/logo.${type.ext}`;
  const { error: upErr } = await svc.storage
    .from("coach-logos")
    .upload(path, bytes, { contentType: file.type, upsert: true });
  if (upErr) throw upErr;

  const { error } = await svc.from("profiles").update({ logo_path: path }).eq("id", id);
  if (error) throw error;

  await audit(svc, userId, "admin.logo_uploaded", id, { path });
  revalidatePath(`/admin/coaches/${id}`);
}

export async function removeCoachLogo(coachId: string) {
  const { userId, svc } = await requireAdmin();
  const id = z.string().uuid().parse(coachId);

  const { data: coach } = await svc.from("profiles").select("logo_path").eq("id", id).single();
  // Only storage objects are deletable; Fanni's '/fs collab.png' is a
  // bundled asset — just detach it.
  if (coach?.logo_path && !coach.logo_path.startsWith("/")) {
    await svc.storage.from("coach-logos").remove([coach.logo_path]);
  }

  const { error } = await svc.from("profiles").update({ logo_path: null }).eq("id", id);
  if (error) throw error;

  await audit(svc, userId, "admin.logo_removed", id, {});
  revalidatePath(`/admin/coaches/${id}`);
}

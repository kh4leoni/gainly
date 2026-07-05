"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { BigThreeKey } from "@/lib/powerlifting";
import { TIERS, isTier } from "@/lib/tiers";

// Coach's competition-lift pick for a client. RLS ("coach manages own
// relations") scopes the update to the caller's own coach_clients rows.
export async function setCompLift(clientId: string, key: BigThreeKey, exerciseId: string | null) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase.from("coach_clients")
    .update({ [`comp_${key}_exercise_id`]: exerciseId })
    .eq("coach_id", user.id)
    .eq("client_id", clientId);
  if (error) throw error;
  revalidatePath(`/coach/clients/${clientId}`);
}

export async function inviteClient(coachId: string, email: string, name?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.id !== coachId) throw new Error("Unauthorized");

  const serviceClient = createServiceClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gainly-lilac.vercel.app";

  // 0. Tier cap (UX check — the authoritative guard lives in
  //    accept_invitation, which also serializes concurrent accepts).
  //    Pending invitations consume slots so a coach can't mass-pre-invite.
  const { data: me } = await serviceClient
    .from("profiles")
    .select("subscription_tier")
    .eq("id", coachId)
    .single();
  const tier = me && isTier(me.subscription_tier) ? me.subscription_tier : "aloitus";
  const limit = TIERS[tier].limit;
  if (limit != null) {
    const [{ count: active }, { count: invited }] = await Promise.all([
      serviceClient
        .from("coach_clients")
        .select("*", { count: "exact", head: true })
        .eq("coach_id", coachId)
        .eq("status", "active"),
      serviceClient
        .from("invitations")
        .select("*", { count: "exact", head: true })
        .eq("coach_id", coachId)
        .eq("status", "pending"),
    ]);
    if ((active ?? 0) + (invited ?? 0) >= limit) {
      return { type: "limit" as const, limit, active: active ?? 0 };
    }
  }

  // 1. Always insert an invitations row. coach_clients is never written
  //    here — only accept_invitation (SECURITY DEFINER) creates that link
  //    after the invitee proves ownership of the email.
  const { data: inv, error: invErr } = await serviceClient
    .from("invitations")
    .upsert(
      { coach_id: coachId, email: email.toLowerCase(), invited_name: name ?? null, status: "pending" },
      { onConflict: "coach_id,email" }
    )
    .select("token")
    .single();
  if (invErr || !inv) throw invErr ?? new Error("Failed to create invitation");

  // 2. Send the Supabase invite email only if the email isn't already a
  //    Gainly user. For existing users, the pending invitation surfaces
  //    via the dashboard banner on their next login.
  const { data: alreadyUser, error: existsErr } = await serviceClient.rpc(
    "email_user_exists",
    { _email: email }
  );
  if (existsErr) throw existsErr;

  if (alreadyUser === true) {
    return { type: "linked" as const };
  }

  // After password setup the user lands on /client/dashboard, which renders
  // a banner listing pending invitations (rendered from my_pending_invitations).
  const redirectTo = `${siteUrl}/auth/callback`;
  const { error: inviteErr } = await serviceClient.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { full_name: name ?? "" },
  });
  if (inviteErr) throw inviteErr;

  return { type: "invited" as const };
}

export async function revokeInvitation(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // RLS ("coach deletes own invitations") scopes this to the caller's
  // own rows, so no service client and no extra coach_id filter needed.
  const { error } = await supabase.from("invitations").delete().eq("id", id);
  if (error) throw error;
}

import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TierSelect } from "@/components/admin/tier-select";
import { ThemeEditor } from "@/components/admin/theme-editor";
import { TIERS, isTier } from "@/lib/tiers";
import { coachLogoUrl } from "@/lib/branding";

export const dynamic = "force-dynamic";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fi-FI", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso)
  );
}

export default async function AdminCoachDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: coach }, { count: activeClients }, { data: errors }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, subscription_tier, co_brand_enabled, co_brand_label, brand_color, logo_path")
      .eq("id", id)
      .eq("role", "coach")
      .single(),
    supabase
      .from("coach_clients")
      .select("*", { count: "exact", head: true })
      .eq("coach_id", id)
      .eq("status", "active"),
    supabase
      .from("client_errors")
      .select("id, occurred_at, role, message, source, url")
      .eq("coach_id", id)
      .order("occurred_at", { ascending: false })
      .limit(20),
  ]);

  if (!coach) notFound();

  const tier = isTier(coach.subscription_tier) ? coach.subscription_tier : "aloitus";
  const limit = TIERS[tier].limit;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-xl font-semibold">{coach.full_name || coach.email}</h1>
        <p className="text-sm text-muted-foreground">{coach.email}</p>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Tilaustaso</h2>
        <TierSelect coachId={coach.id} current={tier} />
        <p className="text-xs text-muted-foreground">
          Aktiivisia asiakkaita: {activeClients ?? 0}
          {limit != null && ` / ${limit}`}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Teema</h2>
        <ThemeEditor
          coachId={coach.id}
          initial={{
            coBrandEnabled: coach.co_brand_enabled,
            label: coach.co_brand_label,
            brandColor: coach.brand_color,
          }}
          logoUrl={coachLogoUrl(coach.logo_path)}
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Viimeisimmät virheet</h2>
        {(!errors || errors.length === 0) && (
          <p className="text-sm text-muted-foreground">Ei virheitä.</p>
        )}
        {errors?.map((e) => (
          <div key={e.id} className="rounded-xl border px-4 py-3">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {formatDate(e.occurred_at)} · {e.role ?? "?"} · {e.source}
              </span>
            </div>
            <p className="mt-1 break-words font-mono text-xs">{e.message}</p>
            {e.url && <p className="mt-0.5 break-all text-xs text-muted-foreground">{e.url}</p>}
          </div>
        ))}
      </section>
    </div>
  );
}

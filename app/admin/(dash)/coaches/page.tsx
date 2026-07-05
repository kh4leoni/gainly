import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TIERS, isTier } from "@/lib/tiers";

export const dynamic = "force-dynamic";

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("fi-FI", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso)
  );
}

export default async function AdminCoachesPage() {
  const supabase = await createClient();
  const { data: coaches, error } = await supabase.rpc("admin_coach_overview");
  if (error) throw error;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Valmentajat</h1>
      {(!coaches || coaches.length === 0) && (
        <p className="text-sm text-muted-foreground">Ei valmentajia vielä.</p>
      )}
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">Nimi</th>
              <th className="px-4 py-3 font-medium">Taso</th>
              <th className="px-4 py-3 font-medium">Asiakkaat</th>
              <th className="px-4 py-3 font-medium">Co-brand</th>
              <th className="px-4 py-3 font-medium">Viimeksi kirjautunut</th>
            </tr>
          </thead>
          <tbody>
            {coaches?.map((c) => {
              const tier = isTier(c.subscription_tier) ? TIERS[c.subscription_tier] : null;
              return (
                <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link href={`/admin/coaches/${c.id}`} className="font-medium hover:underline">
                      {c.full_name || c.email}
                    </Link>
                    <div className="text-xs text-muted-foreground">{c.email}</div>
                  </td>
                  <td className="px-4 py-3">{tier?.label ?? c.subscription_tier}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.active_clients}
                    {tier?.limit != null && ` / ${tier.limit}`}
                    {c.pending_invitations > 0 && (
                      <span className="ml-1 text-xs text-muted-foreground">
                        (+{c.pending_invitations} kutsuttu)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {c.co_brand_enabled ? (c.co_brand_label ?? "Päällä") : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(c.last_sign_in_at)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";
import { InviteCoachForm, PendingInvitationRow } from "@/components/admin/invitation-actions";

export const dynamic = "force-dynamic";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fi-FI", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso)
  );
}

export default async function AdminInvitationsPage() {
  const supabase = await createClient();
  const { data: invitations, error } = await supabase
    .from("coach_invitations")
    .select("id, email, invited_name, status, created_at, accepted_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  const pending = invitations?.filter((i) => i.status === "pending") ?? [];
  const accepted = invitations?.filter((i) => i.status === "accepted") ?? [];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <h1 className="text-xl font-semibold">Valmentajakutsut</h1>

      <InviteCoachForm />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Avoimet kutsut ({pending.length})
        </h2>
        {pending.length === 0 && <p className="text-sm text-muted-foreground">Ei avoimia kutsuja.</p>}
        {pending.map((inv) => (
          <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3">
            <div>
              <div className="text-sm font-medium">{inv.invited_name || inv.email}</div>
              <div className="text-xs text-muted-foreground">
                {inv.email} · kutsuttu {formatDate(inv.created_at)}
              </div>
            </div>
            <PendingInvitationRow id={inv.id} email={inv.email} />
          </div>
        ))}
      </section>

      {accepted.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Hyväksytyt ({accepted.length})
          </h2>
          {accepted.map((inv) => (
            <div key={inv.id} className="rounded-xl border px-4 py-3">
              <div className="text-sm font-medium">{inv.invited_name || inv.email}</div>
              <div className="text-xs text-muted-foreground">
                {inv.email} · hyväksytty {inv.accepted_at ? formatDate(inv.accepted_at) : "—"}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

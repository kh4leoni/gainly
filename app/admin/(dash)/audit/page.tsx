import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fi-FI", { dateStyle: "short", timeStyle: "medium" }).format(
    new Date(iso)
  );
}

export default async function AdminAuditPage() {
  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("audit_log")
    .select("id, occurred_at, actor_id, event, target_id, metadata")
    .order("occurred_at", { ascending: false })
    .limit(200);
  if (error) throw error;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <h1 className="text-xl font-semibold">Tapahtumaloki</h1>
      {(!rows || rows.length === 0) && (
        <p className="text-sm text-muted-foreground">Ei tapahtumia.</p>
      )}
      <div className="flex flex-col gap-2">
        {rows?.map((r) => (
          <div key={r.id} className="rounded-xl border px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium">{r.event}</span>
              <span className="text-xs text-muted-foreground">{formatDate(r.occurred_at)}</span>
            </div>
            <div className="mt-1 break-all font-mono text-xs text-muted-foreground">
              {JSON.stringify(r.metadata)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

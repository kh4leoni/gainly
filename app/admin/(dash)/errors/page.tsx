import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fi-FI", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso)
  );
}

export default async function AdminErrorsPage() {
  const supabase = await createClient();

  const [{ data: errors, error }, { data: coaches }] = await Promise.all([
    supabase
      .from("client_errors")
      .select("id, occurred_at, coach_id, role, message, source, url")
      .order("occurred_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("id, full_name, email").eq("role", "coach"),
  ]);
  if (error) throw error;

  const coachName = new Map(coaches?.map((c) => [c.id, c.full_name || c.email || c.id]) ?? []);

  // Group by coach, newest group first (errors already ordered).
  const groups = new Map<string, NonNullable<typeof errors>>();
  for (const e of errors ?? []) {
    const key = e.coach_id ?? "none";
    const list = groups.get(key);
    if (list) list.push(e);
    else groups.set(key, [e]);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
      <h1 className="text-xl font-semibold">Virheloki</h1>
      {groups.size === 0 && <p className="text-sm text-muted-foreground">Ei virheitä. 🎉</p>}
      {[...groups.entries()].map(([coachId, list]) => (
        <section key={coachId} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">
            {coachId === "none" ? (
              "Ilman valmentajaa"
            ) : (
              <Link href={`/admin/coaches/${coachId}`} className="hover:underline">
                {coachName.get(coachId) ?? coachId}
              </Link>
            )}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {list.length} kpl
            </span>
          </h2>
          {list.map((e) => (
            <div key={e.id} className="rounded-xl border px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {formatDate(e.occurred_at)} · {e.role ?? "?"} · {e.source}
              </div>
              <p className="mt-1 break-words font-mono text-xs">{e.message}</p>
              {e.url && <p className="mt-0.5 break-all text-xs text-muted-foreground">{e.url}</p>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

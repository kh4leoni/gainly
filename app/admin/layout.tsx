import { redirect } from "next/navigation";
import { getCachedUser, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Role gate only — /admin/mfa must render at aal1 so the admin can
// enroll/verify. The (dash) layout adds the aal2 requirement. Never
// trust the middleware alone (its bypass is a known CVE class).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCachedUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "admin") redirect("/");

  return children;
}

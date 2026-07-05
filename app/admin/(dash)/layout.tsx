import { redirect } from "next/navigation";
import { Users, MailPlus, Bug, ScrollText } from "lucide-react";
import { AppShell } from "@/components/app-shell/shell";
import { getCachedUser, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDashLayout({ children }: { children: React.ReactNode }) {
  const user = await getCachedUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect("/admin/mfa");

  const { data: me } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("id", user.id)
    .single();

  const nav = [
    { href: "/admin/coaches", icon: <Users size={20} />, label: "Valmentajat", mobilePrimary: true },
    { href: "/admin/invitations", icon: <MailPlus size={20} />, label: "Kutsut", mobilePrimary: true },
    { href: "/admin/errors", icon: <Bug size={20} />, label: "Virheloki", mobilePrimary: true },
    { href: "/admin/audit", icon: <ScrollText size={20} />, label: "Tapahtumat", mobilePrimary: true },
  ];

  return (
    <AppShell title="Gainly Admin" nav={nav} variant="coach" me={me ?? null}>
      {children}
    </AppShell>
  );
}

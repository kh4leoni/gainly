-- =====================================================================
-- Admin role for the platform owner.
--
-- Admin accounts are created ONLY out-of-band (SQL editor / seed script
-- running as postgres — protect_profile_role passes because auth.role()
-- is not 'authenticated' there). There is no signup or elevation path.
--
-- is_admin() requires BOTH role='admin' AND an aal2 session (MFA
-- verified). A stolen password alone (aal1) reads nothing through RLS,
-- even if the Next.js middleware were bypassed entirely.
-- =====================================================================

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('coach','client','admin'));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
  and coalesce(auth.jwt()->>'aal', '') = 'aal2';
$$;
grant execute on function public.is_admin() to authenticated;

-- Read-only visibility for the admin dashboard. Writes stay
-- service-role-only (protect_* triggers block authenticated writes).
create policy "admin reads profiles" on public.profiles
  for select using (public.is_admin());
create policy "admin reads coach_clients" on public.coach_clients
  for select using (public.is_admin());
create policy "admin reads invitations" on public.invitations
  for select using (public.is_admin());
create policy "admin reads audit_log" on public.audit_log
  for select using (public.is_admin());

-- admin_coach_overview() RPC is created in 20260705000300_coach_theme.sql
-- once all the profile columns it returns exist.

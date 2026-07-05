-- =====================================================================
-- Coach onboarding becomes invite-only.
--
-- New table coach_invitations (admin → coach), separate from
-- `invitations` (coach → client): different semantics, no coach_id,
-- accept means "profile.role = coach", not a coach_clients row.
--
-- SECURITY FIX bundled in: handle_new_user used to trust
-- raw_user_meta_data.role, so ANY caller could self-register as coach
-- via a raw supabase.auth.signUp() call. Role assignment is now
-- server-authoritative: coach only when a pending coach_invitations
-- row exists for the email, otherwise always client.
-- =====================================================================

create table public.coach_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  invited_name text,
  status text not null default 'pending' check (status in ('pending','accepted')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

alter table public.coach_invitations enable row level security;

create policy "admin reads coach invitations" on public.coach_invitations
  for select using (public.is_admin());
-- No write policies: rows are created/deleted only by service-role
-- server actions and the SECDEF triggers below.

-- Role is decided here, never from client-supplied metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _role text := 'client';
begin
  if exists (
    select 1 from public.coach_invitations ci
    where ci.email = lower(new.email) and ci.status = 'pending'
  ) then
    _role := 'coach';
  end if;

  insert into public.profiles (id, role, full_name)
  values (new.id, _role, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

-- inviteUserByEmail creates the auth user at invite time; "accepted"
-- = the invitee's first successful sign-in.
create or replace function public.mark_coach_invitation_accepted()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.last_sign_in_at is null and new.last_sign_in_at is not null then
    update public.coach_invitations
       set status = 'accepted', accepted_at = now()
     where email = lower(new.email) and status = 'pending';
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_first_sign_in on auth.users;
create trigger on_auth_user_first_sign_in
  after update on auth.users
  for each row execute function public.mark_coach_invitation_accepted();

-- Revoke/resend needs to find the invited auth user without a
-- listUsers() scan. Service-role only, like email_user_exists.
create or replace function public.auth_user_by_email(_email text)
returns table (id uuid, last_sign_in_at timestamptz)
language sql security definer set search_path = public, auth stable as $$
  select u.id, u.last_sign_in_at from auth.users u
  where lower(u.email) = lower(_email);
$$;
revoke execute on function public.auth_user_by_email(text) from public, anon, authenticated;
grant execute on function public.auth_user_by_email(text) to service_role;

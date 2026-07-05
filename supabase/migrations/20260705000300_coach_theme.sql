-- =====================================================================
-- Per-coach theme, admin-managed: co-brand on/off, accent color, logo.
--
-- Until now the co-brand was `co_brand_label is not null` + a hardcoded
-- #FF1D8C and /fs collab.png. These become data. The Fanni backfill
-- below makes the change a visual no-op for her clients.
-- =====================================================================

alter table public.profiles
  add column co_brand_enabled boolean not null default false,
  add column brand_color text check (brand_color is null or brand_color ~ '^#[0-9a-fA-F]{6}$'),
  add column logo_path text check (logo_path is null or length(logo_path) <= 300);

-- Backfill: any coach with a label was co-branded under the old rule.
update public.profiles
   set co_brand_enabled = true,
       brand_color = '#FF1D8C',
       logo_path = '/fs collab.png'   -- leading '/' = local public asset
 where co_brand_label is not null;

-- Tier + theme are admin-set only. Same pattern as protect_profile_role:
-- reject changes from authenticated/anon; service role passes.
create or replace function public.protect_admin_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.subscription_tier is distinct from old.subscription_tier
      or new.co_brand_enabled is distinct from old.co_brand_enabled
      or new.brand_color is distinct from old.brand_color
      or new.logo_path is distinct from old.logo_path)
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'subscription and theme columns are protected — only service role may modify them';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_admin_columns on public.profiles;
create trigger protect_admin_columns
  before update on public.profiles
  for each row execute function public.protect_admin_columns();

-- Coach logos: public read (client app renders them), writes only via
-- service-role admin actions — no authenticated write policies.
insert into storage.buckets (id, name, public)
values ('coach-logos', 'coach-logos', true)
on conflict (id) do nothing;

create policy "coach logos public read" on storage.objects
  for select using (bucket_id = 'coach-logos');

-- Coach roster for the admin dashboard. SECDEF because
-- auth.users.last_sign_in_at is not reachable through PostgREST.
-- Lives here so every returned column already exists.
create or replace function public.admin_coach_overview()
returns table (
  id uuid,
  full_name text,
  email text,
  subscription_tier text,
  co_brand_enabled boolean,
  co_brand_label text,
  active_clients bigint,
  pending_invitations bigint,
  last_sign_in_at timestamptz,
  created_at timestamptz
) language plpgsql security definer set search_path = public, auth stable as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  return query
  select
    p.id, p.full_name, u.email::text, p.subscription_tier,
    p.co_brand_enabled, p.co_brand_label,
    (select count(*) from public.coach_clients cc
      where cc.coach_id = p.id and cc.status = 'active'),
    (select count(*) from public.invitations i
      where i.coach_id = p.id and i.status = 'pending'),
    u.last_sign_in_at,
    p.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'coach'
  order by p.created_at;
end $$;

grant execute on function public.admin_coach_overview() to authenticated;

-- =====================================================================
-- Manual subscription tier per coach (admin-set, no billing automation).
--   aloitus → max 10 active clients (39 €/kk)
--   kasvu   → max 50 active clients (59 €/kk)
--   rajaton → unlimited            (99 €/kk)
--
-- Enforcement lives in accept_invitation: the invite path writes with
-- the service client, so RLS cannot enforce the cap, and concurrent
-- accepts would race a client-side count. The advisory lock serializes
-- accepts per coach for the duration of the transaction.
-- =====================================================================

alter table public.profiles
  add column subscription_tier text not null default 'aloitus'
  check (subscription_tier in ('aloitus','kasvu','rajaton'));

-- Existing coaches keep working without intervention: Fanni is the only
-- production coach and gets rajaton.
update public.profiles set subscription_tier = 'rajaton'
  where role = 'coach' and co_brand_label is not null;

create or replace function public.coach_client_limit(_coach uuid)
returns int language sql stable security definer set search_path = public as $$
  select case p.subscription_tier
    when 'aloitus' then 10
    when 'kasvu'   then 50
    else null
  end
  from public.profiles p where p.id = _coach;
$$;
revoke execute on function public.coach_client_limit(uuid) from public, anon;
grant execute on function public.coach_client_limit(uuid) to authenticated;

-- accept_invitation: same body as 20260525000001 + the tier guard.
create or replace function public.accept_invitation(_token uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  _inv record;
  _caller_email text;
  _limit int;
begin
  select email into _caller_email from auth.users where id = auth.uid();
  if _caller_email is null then
    raise exception 'not authenticated';
  end if;

  select * into _inv from public.invitations
  where token = _token and status = 'pending';
  if not found then
    raise exception 'invalid or expired invitation';
  end if;

  if lower(_inv.email) <> lower(_caller_email) then
    raise exception 'this invitation was issued to a different email';
  end if;

  -- Tier cap. Serialize accepts per coach so two concurrent accepts
  -- cannot both pass the count check at limit-1.
  perform pg_advisory_xact_lock(hashtext('coach_limit:' || _inv.coach_id::text));
  _limit := public.coach_client_limit(_inv.coach_id);
  if _limit is not null and (
    select count(*) from public.coach_clients
    where coach_id = _inv.coach_id and status = 'active'
  ) >= _limit then
    raise exception 'coach client limit reached';
  end if;

  -- Exclusive coaching: deactivate any other active relationship.
  update public.coach_clients
     set status = 'inactive'
   where client_id = auth.uid()
     and status = 'active'
     and coach_id <> _inv.coach_id;

  insert into public.coach_clients (coach_id, client_id, status)
  values (_inv.coach_id, auth.uid(), 'active')
  on conflict (coach_id, client_id) do update set status = 'active';

  update public.invitations
     set status = 'accepted', accepted_at = now()
   where id = _inv.id;
end;
$$;

grant execute on function public.accept_invitation(uuid) to authenticated;

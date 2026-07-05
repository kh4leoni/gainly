-- =====================================================================
-- Close the third path around the tier client cap.
--
-- Caps are enforced at invite (server action UX check) and at
-- accept_invitation (authoritative). But "coach updates own relations"
-- RLS lets a coach flip their own coach_clients.status, so a coach at
-- the cap could deactivate a client, accept a new one, then reactivate
-- the old one — exceeding the limit without ever passing a guard.
--
-- BEFORE UPDATE trigger: a status flip to 'active' by a non-service
-- caller re-checks the cap under the same advisory lock key as
-- accept_invitation. Service role passes so the admin can always fix
-- states by hand. Existing over-cap coaches (e.g. after a downgrade)
-- keep their current actives — only NEW activations are blocked.
-- =====================================================================

create or replace function public.enforce_tier_on_reactivate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _limit int;
begin
  if new.status = 'active' and old.status is distinct from 'active'
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    perform pg_advisory_xact_lock(hashtext('coach_limit:' || new.coach_id::text));
    _limit := public.coach_client_limit(new.coach_id);
    if _limit is not null and (
      select count(*) from public.coach_clients
      where coach_id = new.coach_id and status = 'active' and client_id <> new.client_id
    ) >= _limit then
      raise exception 'coach client limit reached';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_tier_on_reactivate on public.coach_clients;
create trigger enforce_tier_on_reactivate
  before update on public.coach_clients
  for each row execute function public.enforce_tier_on_reactivate();

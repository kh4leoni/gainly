-- =====================================================================
-- Per-coach client error log.
--
-- Client-side errors (error boundaries, window.onerror,
-- unhandledrejection) are reported through /api/errors → this SECDEF
-- RPC. Attribution happens here, not in the client: a coach's error
-- lands under themselves, a client's error under their active coach.
--
-- Abuse controls (hold even for direct PostgREST calls):
--   * auth required (no anon inserts)
--   * rl_hit cap 20/hour/user, silent drop over the cap
--   * length caps on every text field
--   * opportunistic 90-day retention sweep
-- Reads: admin only. No insert/update/delete policies.
-- =====================================================================

create table public.client_errors (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  user_id uuid,
  coach_id uuid,
  role text,
  message text not null,
  stack text,
  url text,
  source text not null check (source in ('error-boundary','window-error','unhandledrejection')),
  user_agent text
);

create index client_errors_coach_time on public.client_errors (coach_id, occurred_at desc);

alter table public.client_errors enable row level security;

create policy "admin reads client errors" on public.client_errors
  for select using (public.is_admin());

create or replace function public.log_client_error(
  _message text,
  _stack text default null,
  _url text default null,
  _source text default 'window-error',
  _user_agent text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _role text;
  _coach uuid;
begin
  if auth.uid() is null then
    return; -- never error toward the reporter
  end if;

  if not public.rl_hit('cerr:' || auth.uid()::text, 20, 3600) then
    return; -- over cap: silent drop
  end if;

  if _source not in ('error-boundary','window-error','unhandledrejection') then
    _source := 'window-error';
  end if;

  select p.role into _role from public.profiles p where p.id = auth.uid();
  if _role = 'coach' then
    _coach := auth.uid();
  elsif _role = 'client' then
    select cc.coach_id into _coach from public.coach_clients cc
    where cc.client_id = auth.uid() and cc.status = 'active'
    limit 1;
  end if;

  insert into public.client_errors (user_id, coach_id, role, message, stack, url, source, user_agent)
  values (
    auth.uid(), _coach, _role,
    left(coalesce(_message, ''), 500),
    left(_stack, 4000),
    left(_url, 300),
    _source,
    left(_user_agent, 300)
  );

  -- Opportunistic retention sweep, same 1% trick as rl_gc callers.
  if random() < 0.01 then
    delete from public.client_errors where occurred_at < now() - interval '90 days';
  end if;
end $$;

revoke execute on function public.log_client_error(text, text, text, text, text) from public, anon;
grant execute on function public.log_client_error(text, text, text, text, text) to authenticated;

-- GDPR: pseudonymise on account deletion (mirror of audit_log scrub).
create or replace function public.scrub_client_errors_on_user_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.client_errors
     set user_id  = case when user_id  = old.id then null else user_id  end,
         coach_id = case when coach_id = old.id then null else coach_id end
   where user_id = old.id or coach_id = old.id;
  return old;
end $$;

drop trigger if exists scrub_client_errors_on_user_delete on auth.users;
create trigger scrub_client_errors_on_user_delete
  after delete on auth.users
  for each row execute function public.scrub_client_errors_on_user_delete();

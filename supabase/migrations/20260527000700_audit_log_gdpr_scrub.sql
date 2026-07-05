-- =====================================================================
-- GDPR — pseudonymise audit_log when the underlying auth.users row is
-- deleted.
--
-- audit_log intentionally has no FK cascade: forensic data must survive
-- account deletion. But the rows can carry personal data in two places:
--   * actor_id / target_id  → direct uuid references
--   * metadata jsonb        → invite emails, free-form fields
--
-- After a user requests deletion (auth.users row dropped) we:
--   1. NULL the actor_id / target_id (so the row can no longer be tied
--      to a natural person via DB joins).
--   2. Strip any `email` keys inside metadata and replace with the
--      marker '<deleted>'.
--
-- Triggered AFTER DELETE on auth.users so it runs after the CASCADE
-- has already removed profiles, messages, etc. The audit_log itself
-- doesn't cascade (no FK) so the rows remain — just anonymised.
-- =====================================================================

create or replace function public.scrub_audit_log_on_user_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.audit_log
     set actor_id  = case when actor_id  = old.id then null else actor_id  end,
         target_id = case when target_id = old.id then null else target_id end,
         metadata  = case
                       when metadata ? 'email'
                         then jsonb_set(metadata, '{email}', '"<deleted>"'::jsonb, false)
                       else metadata
                     end
   where actor_id = old.id or target_id = old.id;
  return old;
end $$;

drop trigger if exists scrub_audit_log_on_user_delete on auth.users;
create trigger scrub_audit_log_on_user_delete
  after delete on auth.users
  for each row execute function public.scrub_audit_log_on_user_delete();

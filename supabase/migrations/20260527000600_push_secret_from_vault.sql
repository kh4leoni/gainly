-- =====================================================================
-- Move PUSH_FUNCTION_SECRET out of migration text and into Supabase Vault.
--
-- Earlier migrations (20260526000200, 20260527000100) inlined the
-- shared secret because `ALTER DATABASE … SET app.* = …` requires
-- superuser which we don't have on hosted Supabase. The side effect
-- was that the secret lived forever in git history (and in any tool
-- that read these files).
--
-- Vault is the supported replacement: secrets are encrypted at rest and
-- readable from PL/pgSQL via `vault.decrypted_secrets`. The actual
-- secret value never appears in migration text — it is created via
-- `select vault.create_secret(...)` from a one-off psql session, or
-- via Supabase Dashboard → Project Settings → Vault.
--
-- Manual steps that MUST be done before applying this migration:
--   1. supabase secrets set PUSH_FUNCTION_SECRET=<new-32-byte-hex>
--      (so the edge function picks up the new value)
--   2. Supabase Dashboard → Project Settings → Vault → New secret:
--        name  = push_function_secret
--        value = <same value as step 1>
--      (or via SQL: select vault.create_secret('<value>', 'push_function_secret');)
-- =====================================================================

create or replace function public.notify_message_push() returns trigger
language plpgsql security definer set search_path = public, extensions, vault as $$
declare
  v_secret text;
begin
  select decrypted_secret into v_secret
    from vault.decrypted_secrets
   where name = 'push_function_secret'
   limit 1;

  if v_secret is null then
    return NEW;  -- vault not configured yet; skip silently
  end if;

  perform net.http_post(
    url     := 'https://xvhbwyxihcrugeditchm.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'x-push-secret', v_secret
    ),
    body    := jsonb_build_object('message_id', NEW.id)
  );
  return NEW;
end $$;

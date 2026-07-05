-- =====================================================================
-- Fix Supabase linter finding: public.rate_limits had RLS disabled, so
-- anyone with the anon key could read it (leaks user UUIDs + activity
-- patterns in bucket keys) and write it (pre-fill someone's bucket =
-- denial of service, or delete own rows = rate-limit bypass).
--
-- RLS on with ZERO policies = no API access at all. The only intended
-- writers are the SECURITY DEFINER functions (rl_hit, rl_gc), which run
-- as the table owner and are unaffected. Belt and braces: also revoke
-- the default PostgREST grants.
-- =====================================================================

alter table public.rate_limits enable row level security;

revoke all on table public.rate_limits from anon, authenticated;

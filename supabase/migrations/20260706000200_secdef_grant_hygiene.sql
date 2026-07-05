-- =====================================================================
-- Security audit follow-up: tighten EXECUTE grants on SECURITY DEFINER
-- RPCs. Supabase grants execute to public by default on function
-- creation; these all no-op or raise for anon, but there is no reason
-- to leave them callable below their intended audience.
--
--   accept_invitation / my_pending_invitations / admin_coach_overview /
--   is_admin  → authenticated only
--   coach_client_limit → internal only (called from SECDEF bodies,
--   which run as owner; app code never RPCs it — and leaving it open
--   would let any user query any coach's tier limit)
-- =====================================================================

revoke execute on function public.accept_invitation(uuid) from public, anon;
revoke execute on function public.my_pending_invitations() from public, anon;
revoke execute on function public.admin_coach_overview() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.coach_client_limit(uuid) from public, anon, authenticated;

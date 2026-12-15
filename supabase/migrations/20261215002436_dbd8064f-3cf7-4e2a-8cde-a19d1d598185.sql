DROP POLICY IF EXISTS users_can_update_own_subscription ON public.subscribers;
DROP POLICY IF EXISTS users_can_insert_own_subscription ON public.subscribers;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.subscribers FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.subscribers TO service_role;

REVOKE EXECUTE ON FUNCTION public.get_partner_profile_count(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_partner_profile_limit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_partner_profile_count(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_partner_profile_limit(uuid) TO service_role;
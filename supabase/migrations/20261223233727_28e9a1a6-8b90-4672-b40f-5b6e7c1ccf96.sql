DROP POLICY IF EXISTS "Users can view their own token usage" ON public.user_token_usage;

CREATE POLICY "Admins can view their own token usage"
ON public.user_token_usage
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  AND public.has_role((SELECT auth.uid()), 'admin'::app_role)
);
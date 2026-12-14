CREATE OR REPLACE FUNCTION public.get_public_waitlist_status()
RETURNS TABLE(waitlist_active boolean, waitlist_message text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT l.waitlist_active, l.waitlist_message
  FROM public.launch_limits AS l
  ORDER BY l.created_at, l.id
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_public_waitlist_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_waitlist_status() TO anon, authenticated, service_role;

DROP POLICY "Anyone can read waitlist status" ON public.launch_limits;
CREATE POLICY "Admins can read launch limits" ON public.launch_limits
FOR SELECT TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

ALTER POLICY "Anyone can join waitlist" ON public.waitlist TO anon, authenticated
WITH CHECK (
  email = lower(btrim(email))
  AND char_length(email) BETWEEN 3 AND 254
  AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  AND (name IS NULL OR char_length(btrim(name)) BETWEEN 1 AND 200)
  AND notified IS FALSE
  AND priority_code IS NULL
  AND priority_expires_at IS NULL
  AND created_at IS NOT NULL
  AND created_at BETWEEN statement_timestamp() - interval '5 minutes' AND statement_timestamp() + interval '1 minute'
);

ALTER POLICY "Users can view any avatar" ON storage.objects TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
);
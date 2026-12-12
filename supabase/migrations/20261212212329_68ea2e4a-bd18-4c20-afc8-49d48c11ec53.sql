ALTER POLICY "Admins can view social posts" ON public.social_posts
  USING (public.has_role((select auth.uid()), 'admin'));
ALTER POLICY "Admins can add social posts" ON public.social_posts
  WITH CHECK (public.has_role((select auth.uid()), 'admin'));
ALTER POLICY "Admins can change social posts" ON public.social_posts
  USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));
ALTER POLICY "Admins can remove social posts" ON public.social_posts
  USING (public.has_role((select auth.uid()), 'admin'));
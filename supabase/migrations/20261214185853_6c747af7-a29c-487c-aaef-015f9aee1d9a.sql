-- 1. Message usage: only the trusted service may write, in bounded steps
CREATE OR REPLACE FUNCTION public.increment_message_usage(
  p_user_id uuid,
  p_usage_month date DEFAULT (date_trunc('month'::text, (CURRENT_DATE)::timestamp with time zone))::date,
  p_delta integer DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'member is required';
  END IF;
  IF p_delta IS NULL OR p_delta < 1 OR p_delta > 10 THEN
    RAISE EXCEPTION 'usage delta must be between 1 and 10';
  END IF;

  INSERT INTO public.user_message_usage (user_id, usage_month, current_month_usage, updated_at)
  VALUES (p_user_id, p_usage_month, p_delta, now())
  ON CONFLICT (user_id, usage_month)
  DO UPDATE SET
    current_month_usage = public.user_message_usage.current_month_usage + p_delta,
    updated_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION public.increment_message_usage(uuid, date, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_message_usage(uuid, date, integer) FROM anon;
REVOKE ALL ON FUNCTION public.increment_message_usage(uuid, date, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.increment_message_usage(uuid, date, integer) TO service_role;

-- Members only read their own usage; every write goes through the service
DROP POLICY IF EXISTS "Users can insert their own usage" ON public.user_message_usage;
DROP POLICY IF EXISTS "Users can update their own usage" ON public.user_message_usage;
REVOKE INSERT, UPDATE, DELETE ON public.user_message_usage FROM anon, authenticated;

-- 2. Spending summaries: service only, and run with the reader's own permissions
ALTER VIEW public.daily_ai_spend_summary SET (security_invoker = true);
ALTER VIEW public.hourly_ai_spend SET (security_invoker = true);
REVOKE ALL ON public.daily_ai_spend_summary FROM PUBLIC;
REVOKE ALL ON public.daily_ai_spend_summary FROM anon;
REVOKE ALL ON public.daily_ai_spend_summary FROM authenticated;
REVOKE ALL ON public.hourly_ai_spend FROM PUBLIC;
REVOKE ALL ON public.hourly_ai_spend FROM anon;
REVOKE ALL ON public.hourly_ai_spend FROM authenticated;
GRANT SELECT ON public.daily_ai_spend_summary TO service_role;
GRANT SELECT ON public.hourly_ai_spend TO service_role;

-- 3. Admin-only spend summary for the budget screen
CREATE OR REPLACE FUNCTION public.get_admin_spend_summary()
RETURNS TABLE(today_spend numeric, month_spend numeric, week_spend numeric, week_days_with_data integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    COALESCE(SUM(u.estimated_cost) FILTER (WHERE u.created_at >= CURRENT_DATE), 0)::numeric,
    COALESCE(SUM(u.estimated_cost) FILTER (WHERE u.created_at >= date_trunc('month', CURRENT_DATE)), 0)::numeric,
    COALESCE(SUM(u.estimated_cost) FILTER (WHERE u.created_at >= CURRENT_DATE - 6), 0)::numeric,
    COUNT(DISTINCT u.created_at::date) FILTER (WHERE u.created_at >= CURRENT_DATE - 6)::integer
  FROM public.user_token_usage AS u
  WHERE u.created_at >= LEAST(date_trunc('month', CURRENT_DATE), (CURRENT_DATE - 6)::timestamp with time zone)
    AND public.has_role(auth.uid(), 'admin'::public.app_role);
$function$;

REVOKE ALL ON FUNCTION public.get_admin_spend_summary() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_spend_summary() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_spend_summary() TO authenticated, service_role;
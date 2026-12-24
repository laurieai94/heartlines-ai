-- 1. Kai's lasting facts: members read them, only the server writes them.
DROP POLICY IF EXISTS "Users can insert their own patterns" ON public.relationship_patterns;
DROP POLICY IF EXISTS "Users can update their own patterns" ON public.relationship_patterns;

-- 2. Request and caching records: admins read daily totals only, never per-member rows.
CREATE OR REPLACE FUNCTION public.get_daily_api_health_summary()
RETURNS SETOF public.daily_api_health_summary
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT s.*
  FROM public.daily_api_health_summary AS s
  WHERE public.has_role(auth.uid(), 'admin'::public.app_role)
  ORDER BY s.date DESC
  LIMIT 30;
$function$;

CREATE OR REPLACE FUNCTION public.get_daily_cache_summary()
RETURNS SETOF public.daily_cache_summary
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT s.*
  FROM public.daily_cache_summary AS s
  WHERE public.has_role(auth.uid(), 'admin'::public.app_role)
  ORDER BY s.date DESC
  LIMIT 30;
$function$;

REVOKE ALL ON FUNCTION public.get_daily_api_health_summary() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_daily_cache_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_daily_api_health_summary() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_daily_cache_summary() TO authenticated, service_role;

DROP POLICY IF EXISTS "Admins can view all metrics" ON public.api_request_metrics;
DROP POLICY IF EXISTS "Admins can view all cache metrics" ON public.cache_metrics;

-- 3. Partner profile limit follows the active subscription only; a tier kept in usage history grants nothing.
CREATE OR REPLACE FUNCTION public.get_partner_profile_limit(user_id_input uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  tier text;
  has_override boolean;
BEGIN
  -- Check for account override first
  SELECT unlimited_messages INTO has_override
  FROM public.account_overrides ao
  JOIN auth.users u ON u.email = ao.email
  WHERE u.id = user_id_input
  LIMIT 1;

  IF has_override = true THEN
    RETURN 9999; -- Unlimited for overrides
  END IF;

  -- Only an active subscription raises the limit
  SELECT subscription_tier INTO tier
  FROM public.subscribers
  WHERE subscribers.user_id = user_id_input
    AND subscribed = true
  LIMIT 1;

  -- Return limit based on tier (matches pricingPlans.ts)
  RETURN CASE tier
    WHEN 'unlimited' THEN 9999
    WHEN 'vibe' THEN 6
    WHEN 'glow' THEN 2
    ELSE 1 -- freemium/begin
  END;
END;
$function$;

-- 4. A waitlist priority code admits one account, once.
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS priority_used_at timestamp with time zone;

CREATE OR REPLACE FUNCTION public.check_signup_cap()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  current_count integer;
  max_allowed integer;
  cap_enabled boolean;
  waitlist_is_active boolean;
  waitlist_msg text;
  today_spend numeric;
  max_spend numeric;
  auto_throttle boolean;
BEGIN
  -- Check if user has a valid, unused priority code
  IF NEW.raw_user_meta_data->>'priority_code' IS NOT NULL THEN
    -- Claim the code in the same step that checks it, so it admits one account only
    UPDATE public.waitlist
    SET priority_used_at = now()
    WHERE id = (
      SELECT w.id FROM public.waitlist w
      WHERE w.priority_code = NEW.raw_user_meta_data->>'priority_code'
        AND w.priority_used_at IS NULL
        AND (w.priority_expires_at IS NULL OR w.priority_expires_at > NOW())
      LIMIT 1
      FOR UPDATE
    );
    IF FOUND THEN
      RETURN NEW;
    END IF;
  END IF;

  -- Get launch limits configuration
  SELECT max_concurrent_users, waitlist_active, waitlist_message, max_daily_ai_spend, auto_throttle_enabled
  INTO max_allowed, waitlist_is_active, waitlist_msg, max_spend, auto_throttle
  FROM public.launch_limits
  LIMIT 1;
  
  -- If waitlist is explicitly active, block signup
  IF waitlist_is_active THEN
    RAISE EXCEPTION 'WAITLIST_ACTIVE: %', COALESCE(waitlist_msg, 'We''re at capacity. Join the waitlist!');
  END IF;
  
  -- Get current signup cap settings (legacy check)
  SELECT max_users, is_enabled 
  INTO max_allowed, cap_enabled
  FROM public.signup_cap
  LIMIT 1;
  
  -- If cap is disabled, check AI spend throttle
  IF NOT cap_enabled AND auto_throttle THEN
    -- Get today's AI spend
    SELECT COALESCE(SUM(estimated_cost), 0) INTO today_spend
    FROM public.user_token_usage
    WHERE created_at >= CURRENT_DATE;
    
    -- If spend exceeds threshold, activate waitlist
    IF today_spend >= max_spend THEN
      -- Auto-activate waitlist
      UPDATE public.launch_limits SET waitlist_active = true, updated_at = now();
      RAISE EXCEPTION 'WAITLIST_ACTIVE: We''re experiencing high demand! Join the waitlist and we''ll email you soon.';
    END IF;
    
    RETURN NEW;
  END IF;
  
  -- Count existing users
  SELECT COUNT(*) INTO current_count FROM auth.users;
  
  -- Check if we've hit the cap
  IF current_count >= max_allowed THEN
    RAISE EXCEPTION 'WAITLIST_ACTIVE: %', COALESCE(waitlist_msg, 'We''re at capacity. Join the waitlist!');
  END IF;
  
  RETURN NEW;
END;
$function$;
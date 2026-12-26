-- =====================================================================================
-- heartlines launch measurement (first-party)                      REVIEW ONLY, NOT APPLIED
-- =====================================================================================
-- Prepared in a draft on 26 Dec 2026. Nothing in this file has been run against any
-- database. Apply it from the main project with the migration tool after review.
-- It only adds objects whose names start with "growth_" (plus the two dashboard
-- functions); it changes no existing table, policy, function or trigger.
--
-- What is stored, and what is not:
--   growth_touches      one row per consented /ig visit per day: a random visit id, the
--                       day, and four campaign labels. No account, IP, device or time.
--   growth_members      one row per NEW member who allowed measurement: sign-up day,
--                       campaign labels, exchange counters and milestone times.
--                       No email, name, chat text, profile answers or message ids.
--   growth_active_days  the days a measured member completed an exchange (for returns).
--   growth_spend        ad spend typed in by an admin, per creative. Never synced.
-- Every table is closed to the browser (no grants, no policies). Reads happen only
-- through get_growth_dashboard(), which returns totals and refuses non-admins.
-- Deleting an account removes its rows through profiles -> growth_members ->
-- growth_active_days (all ON DELETE CASCADE). Turning measurement off removes them too.
-- =====================================================================================

-- ---------- tables ----------

CREATE TABLE public.growth_touches (
  visit_id     uuid NOT NULL,
  kind         text NOT NULL CHECK (kind IN ('ig_view', 'ig_cta')),
  day          date NOT NULL DEFAULT ((now() AT TIME ZONE 'utc')::date),
  utm_source   text CHECK (utm_source   ~ '^[a-z0-9_.-]{1,64}$'),
  utm_medium   text CHECK (utm_medium   ~ '^[a-z0-9_.-]{1,64}$'),
  utm_campaign text CHECK (utm_campaign ~ '^[a-z0-9_.-]{1,64}$'),
  utm_content  text CHECK (utm_content  ~ '^c[0-9]{2}$'),
  PRIMARY KEY (visit_id, kind, day)
);
CREATE INDEX growth_touches_day_idx ON public.growth_touches (day);

CREATE TABLE public.growth_members (
  user_id                 uuid PRIMARY KEY REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  signup_day              date NOT NULL,
  entry                   text CHECK (entry = 'ig'),
  utm_source              text CHECK (utm_source   ~ '^[a-z0-9_.-]{1,64}$'),
  utm_medium              text CHECK (utm_medium   ~ '^[a-z0-9_.-]{1,64}$'),
  utm_campaign            text CHECK (utm_campaign ~ '^[a-z0-9_.-]{1,64}$'),
  utm_content             text CHECK (utm_content  ~ '^c[0-9]{2}$'),
  enrolled_at             timestamptz NOT NULL DEFAULT now(),
  onboarding_completed_at timestamptz,
  exchange_count          integer NOT NULL DEFAULT 0,
  session_exchange_count  integer NOT NULL DEFAULT 0,
  last_exchange_key       uuid,
  first_exchange_at       timestamptz,
  last_exchange_at        timestamptz,
  activated_at            timestamptz,
  five_exchanges_at       timestamptz,
  free_limit_at           timestamptz
);
CREATE INDEX growth_members_signup_day_idx ON public.growth_members (signup_day);

CREATE TABLE public.growth_active_days (
  user_id uuid NOT NULL REFERENCES public.growth_members (user_id) ON DELETE CASCADE,
  day     date NOT NULL,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE public.growth_spend (
  creative   text PRIMARY KEY CHECK (creative ~ '^c[0-9]{2}$'),
  amount     numeric(10, 2) NOT NULL CHECK (amount >= 0),
  as_of      date NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- access: nobody but the server key touches the tables ----------

REVOKE ALL ON public.growth_touches, public.growth_members, public.growth_active_days, public.growth_spend
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.growth_touches, public.growth_members, public.growth_active_days, public.growth_spend
  TO service_role;

ALTER TABLE public.growth_touches     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_active_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_spend       ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: with RLS on and no policy, anon and signed-in members can
-- neither read nor write a single row, even if a grant were added by mistake later.

-- ---------- label cleaning (anything unexpected becomes NULL, never an error) ----------

CREATE FUNCTION public.growth_label(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT CASE WHEN p ~ '^[a-z0-9_.-]{1,64}$' THEN p END $$;

CREATE FUNCTION public.growth_creative(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT CASE WHEN p ~ '^c[0-9]{2}$' THEN p END $$;

-- ---------- 1. anonymous /ig visit and button tap (browser calls it only with consent) ----------

CREATE FUNCTION public.record_growth_touch(
  p_kind text, p_visit uuid,
  p_source text DEFAULT NULL, p_medium text DEFAULT NULL,
  p_campaign text DEFAULT NULL, p_content text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF p_visit IS NULL OR p_kind IS NULL OR p_kind NOT IN ('ig_view', 'ig_cta') THEN
    RETURN;
  END IF;
  -- One row per visit, kind and day: reloading the page or tapping twice adds nothing.
  INSERT INTO public.growth_touches (visit_id, kind, utm_source, utm_medium, utm_campaign, utm_content)
  VALUES (p_visit, p_kind, public.growth_label(p_source), public.growth_label(p_medium),
          public.growth_label(p_campaign), public.growth_creative(p_content))
  ON CONFLICT DO NOTHING;
END;
$$;

-- ---------- 2. a new member allows measurement (campaign labels ride along) ----------

CREATE FUNCTION public.enroll_growth_measurement(
  p_entry text DEFAULT NULL, p_source text DEFAULT NULL, p_medium text DEFAULT NULL,
  p_campaign text DEFAULT NULL, p_content text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_created timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  -- The account's age comes from the server, so a returning member is never counted as a sign-up.
  SELECT created_at INTO v_created FROM public.profiles WHERE user_id = v_uid;
  IF v_created IS NULL OR v_created < now() - interval '24 hours' THEN
    RETURN false;
  END IF;
  INSERT INTO public.growth_members (user_id, signup_day, entry, utm_source, utm_medium, utm_campaign, utm_content)
  VALUES (v_uid, (v_created AT TIME ZONE 'utc')::date,
          CASE WHEN p_entry = 'ig' THEN 'ig' END,
          public.growth_label(p_source), public.growth_label(p_medium),
          public.growth_label(p_campaign), public.growth_creative(p_content))
  ON CONFLICT (user_id) DO NOTHING;   -- first touch stays; a second call changes nothing
  RETURN true;
END;
$$;

-- ---------- 3. a member turns measurement off: their rows are removed ----------

CREATE FUNCTION public.forget_growth_measurement() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.growth_members WHERE user_id = auth.uid();  -- active days cascade
END;
$$;

-- ---------- 4. a measured member finished the profile (once) ----------

CREATE FUNCTION public.mark_growth_onboarding() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  UPDATE public.growth_members
     SET onboarding_completed_at = now()
   WHERE user_id = auth.uid() AND onboarding_completed_at IS NULL;
END;
$$;

-- ---------- 5. one completed exchange (server key only, from the chat function) ----------
-- Called after the message allowance was counted for a reply Kai actually returned.
-- A member with no growth_members row (never allowed measurement, or turned it off)
-- is left completely alone. Sessions close after 30 minutes without an exchange.

CREATE FUNCTION public.record_growth_exchange(
  p_user_id uuid, p_exchange_key uuid, p_free_limit_reached boolean DEFAULT false
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  m public.growth_members%ROWTYPE;
  v_session integer;
BEGIN
  IF p_user_id IS NULL OR p_exchange_key IS NULL THEN
    RETURN;
  END IF;
  SELECT * INTO m FROM public.growth_members WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND OR m.last_exchange_key = p_exchange_key THEN
    RETURN;   -- not measured, or this exchange was already counted
  END IF;

  v_session := CASE
    WHEN m.last_exchange_at IS NULL OR v_now - m.last_exchange_at > interval '30 minutes' THEN 1
    ELSE m.session_exchange_count + 1
  END;

  UPDATE public.growth_members SET
    exchange_count         = m.exchange_count + 1,
    session_exchange_count = v_session,
    last_exchange_key      = p_exchange_key,
    last_exchange_at       = v_now,
    first_exchange_at      = COALESCE(m.first_exchange_at, v_now),
    activated_at           = COALESCE(m.activated_at, CASE WHEN v_session >= 2 THEN v_now END),
    five_exchanges_at      = COALESCE(m.five_exchanges_at, CASE WHEN m.exchange_count + 1 >= 5 THEN v_now END),
    free_limit_at          = COALESCE(m.free_limit_at, CASE WHEN p_free_limit_reached THEN v_now END)
  WHERE user_id = p_user_id;

  INSERT INTO public.growth_active_days (user_id, day)
  VALUES (p_user_id, (v_now AT TIME ZONE 'utc')::date)
  ON CONFLICT DO NOTHING;
END;
$$;

-- ---------- 6. admin: typed-in ad spend per creative (NULL amount clears it) ----------

CREATE FUNCTION public.set_growth_spend(p_creative text, p_amount numeric, p_as_of date) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  IF public.growth_creative(p_creative) IS NULL THEN
    RAISE EXCEPTION 'Unknown creative';
  END IF;
  IF p_amount IS NULL THEN
    DELETE FROM public.growth_spend WHERE creative = p_creative;
    RETURN;
  END IF;
  IF p_amount < 0 OR p_amount > 1000000 OR p_as_of IS NULL THEN
    RAISE EXCEPTION 'Invalid spend';
  END IF;
  INSERT INTO public.growth_spend (creative, amount, as_of)
  VALUES (p_creative, round(p_amount, 2), p_as_of)
  ON CONFLICT (creative) DO UPDATE SET amount = EXCLUDED.amount, as_of = EXCLUDED.as_of, updated_at = now();
END;
$$;

-- ---------- 7. admin: totals only ----------
-- Returns counts and sums. It never returns a member id, an email or a row per person.
-- Days are UTC. "Paid" and the monthly run-rate read the existing subscribers table,
-- which only the payment webhook and billing refresh write.

CREATE FUNCTION public.get_growth_dashboard(p_from date, p_to date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'utc')::date;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  IF p_from IS NULL OR p_to IS NULL OR p_to < p_from OR p_to - p_from > 366 THEN
    RAISE EXCEPTION 'Invalid date range';
  END IF;

  WITH cohort AS (
    SELECT m.*, b.paid, b.monthly
    FROM public.growth_members m
    CROSS JOIN LATERAL (
      -- Monthly prices match the advertised plans and checkout: glow 19, vibe 29, unlimited 39.
      SELECT count(*) > 0 AS paid,
             COALESCE(max(CASE s.subscription_tier WHEN 'glow' THEN 19 WHEN 'vibe' THEN 29 WHEN 'unlimited' THEN 39 ELSE 0 END), 0) AS monthly
      FROM public.subscribers s
      WHERE s.user_id = m.user_id AND s.subscribed = true
    ) b
    WHERE m.signup_day BETWEEN p_from AND p_to
  ),
  touches AS (
    SELECT * FROM public.growth_touches t WHERE t.day BETWEEN p_from AND p_to
  ),
  keys AS (
    SELECT COALESCE(utm_campaign, '') AS campaign, COALESCE(utm_content, '') AS creative FROM touches
    UNION
    SELECT COALESCE(utm_campaign, ''), COALESCE(utm_content, '') FROM cohort
  )
  SELECT jsonb_build_object(
    'from', p_from, 'to', p_to, 'today', v_today,
    'funnel', jsonb_build_object(
      'visits',      (SELECT count(DISTINCT visit_id) FROM touches WHERE kind = 'ig_view'),
      'cta_clicks',  (SELECT count(DISTINCT visit_id) FROM touches WHERE kind = 'ig_cta'),
      'new_accounts',(SELECT count(*) FROM public.profiles p
                       WHERE (p.created_at AT TIME ZONE 'utc')::date BETWEEN p_from AND p_to),
      'signups',     (SELECT count(*) FROM cohort),
      'ig_signups',  (SELECT count(*) FROM cohort WHERE entry = 'ig'),
      'onboarded',   (SELECT count(*) FROM cohort WHERE onboarding_completed_at IS NOT NULL),
      'first_exchange', (SELECT count(*) FROM cohort WHERE first_exchange_at IS NOT NULL),
      'activated',   (SELECT count(*) FROM cohort WHERE activated_at IS NOT NULL),
      'five_exchanges', (SELECT count(*) FROM cohort WHERE five_exchanges_at IS NOT NULL),
      'free_limit',  (SELECT count(*) FROM cohort WHERE free_limit_at IS NOT NULL),
      'paid',        (SELECT count(*) FROM cohort WHERE paid),
      'monthly_revenue', (SELECT COALESCE(sum(monthly), 0) FROM cohort WHERE paid),
      'exchanges',   (SELECT COALESCE(sum(exchange_count), 0) FROM cohort)
    ),
    'activated_all_time', (SELECT count(*) FROM public.growth_members WHERE activated_at IS NOT NULL),
    'retention', (
      SELECT jsonb_agg(jsonb_build_object(
        'day', n,
        -- Only members whose day n has fully ended count, so a recent sign-up never drags the rate down.
        'eligible', (SELECT count(*) FROM cohort c WHERE c.signup_day + n < v_today),
        'returned', (SELECT count(*) FROM cohort c WHERE c.signup_day + n < v_today
                      AND EXISTS (SELECT 1 FROM public.growth_active_days d
                                   WHERE d.user_id = c.user_id AND d.day = c.signup_day + n))
      ) ORDER BY n)
      FROM generate_series(1, 7) AS n
    ),
    'breakdown', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'campaign', k.campaign, 'creative', k.creative,
        'visits',    (SELECT count(DISTINCT visit_id) FROM touches t WHERE t.kind = 'ig_view'
                        AND COALESCE(t.utm_campaign, '') = k.campaign AND COALESCE(t.utm_content, '') = k.creative),
        'cta_clicks',(SELECT count(DISTINCT visit_id) FROM touches t WHERE t.kind = 'ig_cta'
                        AND COALESCE(t.utm_campaign, '') = k.campaign AND COALESCE(t.utm_content, '') = k.creative),
        'signups',   (SELECT count(*) FROM cohort c
                       WHERE COALESCE(c.utm_campaign, '') = k.campaign AND COALESCE(c.utm_content, '') = k.creative),
        'activated', (SELECT count(*) FROM cohort c WHERE c.activated_at IS NOT NULL
                        AND COALESCE(c.utm_campaign, '') = k.campaign AND COALESCE(c.utm_content, '') = k.creative),
        'paid',      (SELECT count(*) FROM cohort c WHERE c.paid
                        AND COALESCE(c.utm_campaign, '') = k.campaign AND COALESCE(c.utm_content, '') = k.creative),
        'monthly_revenue', (SELECT COALESCE(sum(c.monthly), 0) FROM cohort c WHERE c.paid
                        AND COALESCE(c.utm_campaign, '') = k.campaign AND COALESCE(c.utm_content, '') = k.creative)
      ) ORDER BY k.campaign, k.creative)
      FROM keys k
    ), '[]'::jsonb),
    -- Spend is typed in by hand and compared with every activation ever attributed to that creative.
    'spend', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'creative', s.creative, 'amount', s.amount, 'as_of', s.as_of,
        'signups',   (SELECT count(*) FROM public.growth_members g WHERE g.utm_content = s.creative),
        'activated', (SELECT count(*) FROM public.growth_members g WHERE g.utm_content = s.creative AND g.activated_at IS NOT NULL)
      ) ORDER BY s.creative)
      FROM (
        SELECT c.creative, sp.amount, sp.as_of
        FROM (SELECT unnest(ARRAY['c01', 'c02', 'c03']) AS creative
              UNION SELECT creative FROM public.growth_spend) c
        LEFT JOIN public.growth_spend sp ON sp.creative = c.creative
      ) s
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- ---------- who may call what ----------

REVOKE ALL ON FUNCTION
  public.growth_label(text), public.growth_creative(text),
  public.record_growth_touch(text, uuid, text, text, text, text),
  public.enroll_growth_measurement(text, text, text, text, text),
  public.forget_growth_measurement(), public.mark_growth_onboarding(),
  public.record_growth_exchange(uuid, uuid, boolean),
  public.set_growth_spend(text, numeric, date),
  public.get_growth_dashboard(date, date)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.record_growth_touch(text, uuid, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enroll_growth_measurement(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.forget_growth_measurement() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_growth_onboarding() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_growth_exchange(uuid, uuid, boolean) TO service_role;
-- Signed-in members can reach these two, and both refuse anyone who is not an admin.
GRANT EXECUTE ON FUNCTION public.set_growth_spend(text, numeric, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_growth_dashboard(date, date) TO authenticated;

-- ---------- to undo everything ----------
-- DROP FUNCTION public.get_growth_dashboard(date, date), public.set_growth_spend(text, numeric, date),
--   public.record_growth_exchange(uuid, uuid, boolean), public.mark_growth_onboarding(),
--   public.forget_growth_measurement(), public.enroll_growth_measurement(text, text, text, text, text),
--   public.record_growth_touch(text, uuid, text, text, text, text),
--   public.growth_creative(text), public.growth_label(text);
-- DROP TABLE public.growth_active_days, public.growth_members, public.growth_touches, public.growth_spend;

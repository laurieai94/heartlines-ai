CREATE TABLE public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 0,
  post_type text NOT NULL DEFAULT 'text_card',
  headline text NOT NULL DEFAULT '',
  subhead text NOT NULL DEFAULT '',
  show_subhead boolean NOT NULL DEFAULT true,
  thread_messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  background text NOT NULL DEFAULT 'burgundy',
  photo_key text,
  caption text NOT NULL DEFAULT '',
  cta text NOT NULL DEFAULT '',
  unpaid_only boolean NOT NULL DEFAULT false,
  pinned boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  scheduled_for timestamptz,
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX social_posts_position_idx ON public.social_posts (position);
CREATE INDEX social_posts_scheduled_for_idx ON public.social_posts (scheduled_for);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_posts TO authenticated;
GRANT ALL ON public.social_posts TO service_role;

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view social posts" ON public.social_posts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can add social posts" ON public.social_posts
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can change social posts" ON public.social_posts
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can remove social posts" ON public.social_posts
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.social_posts_before_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.post_type NOT IN ('text_card','intro','thread','title_card','photo') THEN
    RAISE EXCEPTION 'unknown post type: %', NEW.post_type;
  END IF;
  IF NEW.background NOT IN ('burgundy','cream','coral') THEN
    RAISE EXCEPTION 'unknown background: %', NEW.background;
  END IF;
  IF NEW.status NOT IN ('draft','approved','scheduled','posted') THEN
    RAISE EXCEPTION 'unknown status: %', NEW.status;
  END IF;
  IF NEW.status = 'scheduled' AND NEW.scheduled_for IS NULL THEN
    RAISE EXCEPTION 'a scheduled post needs a date';
  END IF;
  IF NEW.status IN ('scheduled','posted') AND (TG_OP = 'INSERT' OR OLD.status = 'draft') THEN
    RAISE EXCEPTION 'approve the post before scheduling or posting it';
  END IF;
  IF NEW.pinned AND (TG_OP = 'INSERT' OR NOT OLD.pinned) THEN
    IF (SELECT count(*) FROM public.social_posts WHERE pinned AND id <> NEW.id) >= 3 THEN
      RAISE EXCEPTION 'only three posts can be pinned';
    END IF;
  END IF;
  IF NEW.status = 'posted' AND NEW.posted_at IS NULL THEN
    NEW.posted_at = now();
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER social_posts_before_write
  BEFORE INSERT OR UPDATE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.social_posts_before_write();

INSERT INTO public.social_posts (position, post_type, headline, subhead, show_subhead, thread_messages, background, photo_key, caption, cta, unpaid_only, pinned) VALUES
(1, 'text_card', 'horny is not a reason to reopen negotiations.', '', true, '[]', 'burgundy', NULL,
 'some conversations do not need a reboot just because somebody got lonely at 11:43 pm.', 'heartlines — messy, modern love.', true, false),
(2, 'intro', 'meet heartlines.', 'less spiral, more send.', true, '[]', 'cream', NULL,
 'heartlines is your ai relationship coach for messy, modern love. for the texts you rewrite ten times, the “can we talk?” moments, and the conversations you want to handle better.', 'start free at heartlines.ai', false, true),
(3, 'photo', 'your heartbreak isn’t training data.', 'private by design.', false, '[]', 'burgundy', 'privacy_couch',
 'you should be able to tell the truth without wondering where it ends up.', 'private by design. heartlines.ai', false, true),
(4, 'thread', 'things we text.', '', true,
 '[{"side":"left","text":"can we have sex instead of talking about our feelings?"},{"side":"right","text":"we tried that."},{"side":"left","text":"fair."}]',
 'coral', NULL, 'heartlines presents: conflict resolution, modern methods edition.', 'messy, modern love.', true, false),
(5, 'photo', 'in 2085, let’s still be dancing in the kitchen.', '', true, '[]', 'burgundy', 'two_women_couch',
 'that’s the whole point. better words. fewer regrets. stronger relationships.', '2085 — what it’s all for.', false, false),
(6, 'text_card', 'unfortunately, being hot is not a communication style.', '', true, '[]', 'cream', NULL,
 'this has been a public service announcement for the people dating charisma with no follow-through.', 'heartlines. messy, modern love.', false, false),
(7, 'thread', 'things we text.', '', true,
 '[{"side":"left","text":"i’m not looking for anything serious."},{"side":"right","text":"you literally have a toothbrush here."}]',
 'burgundy', NULL, 'the toothbrush has entered the chat.', 'less spiral, more send.', false, false),
(8, 'title_card', '2085', 'what it’s all for.', true, '[]', 'burgundy', NULL,
 'heartlines isn’t about replacing human connection. it’s about helping people build the kind that lasts.', 'heartlines.ai', false, true),
(9, 'thread', 'things we text.', '', true,
 '[{"side":"left","text":"i feel like you never listen to me."},{"side":"right","text":"that’s not true."},{"side":"left","text":"incredible demonstration."}]',
 'cream', NULL, 'sometimes the problem arrives with a live demo.', 'heartlines.', false, false);
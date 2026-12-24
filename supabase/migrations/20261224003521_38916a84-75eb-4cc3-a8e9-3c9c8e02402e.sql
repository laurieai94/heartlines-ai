-- Private record of the replies Kai's server sent: a fingerprint only, never the text.
CREATE TABLE public.kai_reply_records (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  content_hash text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT kai_reply_records_member_hash_key UNIQUE (user_id, content_hash)
);

-- Server only: members and visitors get no access at all.
REVOKE ALL ON public.kai_reply_records FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.kai_reply_records TO service_role;
ALTER TABLE public.kai_reply_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages reply records" ON public.kai_reply_records
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- One-time registration of Kai's replies in chats saved before this record existed,
-- so nobody loses context in an existing conversation.
DO $$
DECLARE
  c record;
  msgs jsonb;
BEGIN
  FOR c IN SELECT id, user_id, messages FROM public.chat_conversations LOOP
    BEGIN
      msgs := CASE WHEN jsonb_typeof(c.messages) = 'string' THEN (c.messages #>> '{}')::jsonb ELSE c.messages END;
      IF jsonb_typeof(msgs) <> 'array' THEN CONTINUE; END IF;
      INSERT INTO public.kai_reply_records (user_id, content_hash)
      SELECT DISTINCT c.user_id,
        encode(sha256(convert_to(btrim(regexp_replace(left(m->>'content', 8000), '[ \t\n\r]+', ' ', 'g'), ' '), 'UTF8')), 'hex')
      FROM jsonb_array_elements(msgs) AS m
      WHERE jsonb_typeof(m) = 'object'
        AND jsonb_typeof(m->'content') = 'string'
        AND btrim(m->>'content') <> ''
        AND COALESCE(m->>'type', m->>'role', '') <> 'user'
        AND COALESCE(m->>'isError', 'false') <> 'true'
      ON CONFLICT (user_id, content_hash) DO NOTHING;
    EXCEPTION WHEN others THEN
      -- A chat that cannot be read is skipped; it must not block the others.
      NULL;
    END;
  END LOOP;
END $$;
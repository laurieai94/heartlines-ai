ALTER TABLE public.conversation_summaries
  ADD COLUMN IF NOT EXISTS conversation_id text,
  ADD COLUMN IF NOT EXISTS partner_profile_id text;

ALTER TABLE public.conversation_summaries
  ADD CONSTRAINT conversation_summaries_user_conversation_key UNIQUE (user_id, conversation_id);

CREATE INDEX IF NOT EXISTS conversation_summaries_user_recent_idx
  ON public.conversation_summaries (user_id, last_updated DESC);

ALTER TABLE public.chat_conversations
  ADD COLUMN IF NOT EXISTS partner_profile_id text,
  ADD COLUMN IF NOT EXISTS summarized_at timestamp with time zone;

ALTER TABLE public.relationship_patterns
  ADD COLUMN IF NOT EXISTS partner_profile_id text;

CREATE INDEX IF NOT EXISTS relationship_patterns_user_partner_idx
  ON public.relationship_patterns (user_id, partner_profile_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_summaries, public.chat_conversations, public.relationship_patterns TO authenticated;
GRANT ALL ON public.conversation_summaries, public.chat_conversations, public.relationship_patterns TO service_role;
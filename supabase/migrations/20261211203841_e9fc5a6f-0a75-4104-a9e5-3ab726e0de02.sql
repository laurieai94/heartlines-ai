ALTER TABLE public.conversation_summaries DISABLE TRIGGER update_conversation_summaries_updated_at;
UPDATE public.conversation_summaries SET last_updated = created_at WHERE conversation_id IS NULL AND last_updated > created_at + interval '1 minute';
ALTER TABLE public.conversation_summaries ENABLE TRIGGER update_conversation_summaries_updated_at;
# supabase/functions rules

- Record every reply Kai's server returns with `recordReply` in `_shared/kaiReplyRecord.ts` (fingerprint only, service-only table `kai_reply_records`), and pass browser-sent history through `findUnrecordedReplies` before the model sees it, so a member cannot forge what Kai said. The crisis-handoff check still reads the browser's history, so care never depends on the record.

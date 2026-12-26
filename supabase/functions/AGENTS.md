# supabase/functions rules

- Record every reply Kai's server returns with `recordReply` in `_shared/kaiReplyRecord.ts` (fingerprint only, service-only table `kai_reply_records`), and pass browser-sent history through `findUnrecordedReplies` before the model sees it, so a member cannot forge what Kai said. The crisis-handoff check still reads the browser's history, so care never depends on the record.
- Count launch exchange milestones only with `_shared/growthMeasure.ts`, after the usage increment succeeds, with ids and flags only and never awaited by the reply, so analytics cannot change chat, quotas or safety.

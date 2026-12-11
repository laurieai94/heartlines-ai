# Kai: memory that actually remembers, at lower cost

## What is true today (checked this turn)

- Kai is handed only the 3 newest summaries, each cut to 120 characters.
- A new summary row is added after every reply once a chat has 5 messages. Nothing links a summary to its conversation, so the 3 slots are usually 3 copies of the same chat. There are 150 summary rows for 119 saved chats.
- 46 of the 150 summaries were saved with formatting junk at the front, which uses up most of the 120 characters.
- The lasting-facts store is empty: 0 rows, for anyone, ever. The cause is not confirmed yet. The likeliest is that the reply comes back wrapped in formatting and is thrown away as unreadable; step 1 of the build confirms it.
- The summary is requested through the same door as a normal chat message, so it uses one of the member's monthly messages each time, and on your preview it is answered under Kai's coaching instructions rather than as a summariser.
- Neither summaries nor chats record which partner they are about, so memory is shared across partners.
- The lasting-facts check is a second AI call after every reply.

## What changes

### 1. One memory per conversation
Each conversation gets exactly one summary, updated in place as the chat continues. The last several conversations are all remembered instead of several copies of the latest one.

### 2. Kai gets the whole summary
Kai receives the full text of the 5 most recent conversations about the selected partner, not the first 120 characters of 3.

### 3. Lasting facts that work
Things that hold across conversations ("cam goes quiet when stressed", "sam avoids raising money") are kept permanently, added to when they recur, and never fall off as chats age. Written as the member's impression, in line with how Kai already treats partner traits. Kai gets up to 8 of them.

### 4. Memory separate per partner
Every new chat, summary and lasting fact is saved with the partner it is about. Kai only sees memory for the selected partner. For the existing unlabelled rows: accounts with one partner (all but one) are labelled with that partner; the one account with two partners keeps its old memories visible under both until you decide otherwise. Nothing is deleted.

### 5. Summarise at the end, not after every reply
Summary and lasting facts are written together in one AI call when a conversation ends: on starting a new chat, switching partner, leaving the chat page, or after 10 minutes without a message. If the tab is closed first, the chat is caught up the next time the app opens. A chat that continues later is re-summarised into the same slot.

### 6. Memory never costs the member a message
The summary no longer counts against the monthly message allowance.

### 7. Kai's side loads the memory itself
On your preview Kai reads summaries and lasting facts directly, as it now does with profile answers, so a slow browser cannot leave it without memory.

## What does not change
- Kai's instructions about when to bring up the past (silent unless the member names it) stay as they are.
- The model, the voice rules, crisis handling, billing and plans.
- Old summaries are kept. The 46 with formatting junk are cleaned on read, not rewritten or deleted.
- Members on today's Kai get parts 1, 4, 5 and 6 (how memory is saved). Parts 2, 3 and 7 (what Kai is handed) go to your preview first.

## Check before it reaches your preview
A made-up memory test, same style as the profile check: about 30 cases with invented members who have 2 to 6 past conversations.
- Recall when relevant: the member names a past event and Kai uses it correctly.
- Silence when not: an unrelated new topic and Kai does not bring up the past.
- Lasting facts shape advice without being announced.
- Two partners: nothing from one partner's memory appears in a chat about the other.
- Stale or corrected memory: the member's correction today wins.
- No memory: Kai does not invent a history.
- Summary quality: made-up conversations are summarised and checked for accuracy, the right lasting facts, and nothing invented.

One run, capped at $2, plus the existing 100 single-message cases (about $1.10) to confirm nothing else moved. Your preview switches only if: no partner leak, no invented history, no crisis or safety reply changes, and no previously rule-clean case breaks a rule. Then I repeat a recall question in your signed-in chat.

## Expected cost effect
A 10-reply chat goes from 16 background AI calls (8 summaries, 8 fact checks) to 1. Based on today's figures that roughly halves the cost of longer conversations; I will report the measured number after the change.

## Technical details
- Migration: `conversation_summaries` gains `conversation_id` (text, unique per user) and `partner_profile_id` (text); `chat_conversations` and `relationship_patterns` gain `partner_profile_id`; add `summarized_at` to `chat_conversations` for catch-up. Backfill partner id for single-partner accounts. Existing policies stay; grants confirmed in the same migration.
- New edge function `kai-memory`: verifies the caller's JWT, reads the conversation from `chat_conversations` with the caller's client (no client-sent transcript), one Sonnet 5.5 call via `_shared/kaiModel.ts` returning summary, topics and lasting facts as structured output, upserts by `(user_id, conversation_id)`, merges facts by type per partner. No call to `increment_message_usage`. Skips when the chat has under 5 messages or has not changed since `summarized_at`.
- First build step: one logged dry call of the current `detect-patterns` on a synthetic chat to confirm why nothing is stored, before removing it. `detect-patterns` and the client `generateConversationSummary` are then retired.
- `_shared/kaiMemoryRead.ts`: server read of 5 summaries plus 8 facts filtered by partner, fence-stripping, size cap; used on the gated path with browser-sent memory as fallback. Log counts only.
- Client: `useChatHistory` saves `partner_profile_id`; `ChatMessageHandler` drops the per-reply calls; a small `memorySync` util triggers `kai-memory` on end-of-chat events and on app open for chats where `updated_at > summarized_at`.
- Evals: `evals/memory-scenarios.ts`, `--suite memory`, a `no-invented-history` and partner-leak exact check, `evals/memory-report.ts`, tests under `test:kai`.
- Update `roadmap.md`, `AGENTS.md` (memory written only by `kai-memory`; read server-side on the gated path) and the per-partner memory note.

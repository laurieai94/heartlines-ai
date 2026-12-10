# Kai: model, prompting and how Kai works

The visual refresh is parked, not dropped. Nothing on the homepage, headings or pages changes in this plan.

## What Kai looks like today

Read from the code and the live data this session:

- **Model:** Claude Sonnet 4.5, replies capped at 500 tokens, temperature 0.75, no streaming. Anthropic's current lineup is Sonnet 5.5, Haiku 5.5 and Opus 5.5 ([models overview](https://platform.claude.com/docs/en/models/overview)).
- **Speed:** across the 428 recorded replies, the average wait is 5.2 seconds (7.2 seconds for the slowest tenth) for a reply that averages about 50 tokens. The whole reply arrives at once.
- **Cost:** about 1.3 cents per message. Every message carries roughly 11,000 tokens of instructions. 97 of 554 recorded calls got no caching benefit.
- **Instructions:** one 1,846-line file with 33 lines marked critical, non-negotiable, never or always, several sections that override each other, and long phrase libraries. The last 100-scenario test passed 42%, and that test set was never saved in the project.
- **Where the instructions live:** in the browser. The app sends Kai's full instructions with every message, and the server accepts whatever instructions a signed-in person sends. Kai's prompt is readable by anyone, and the endpoint can be used as a general chatbot on your Anthropic bill.
- **Safety:** the crisis handoff exists only as text inside the instructions. Nothing outside the model guarantees it fires.
- **Memory:** 144 conversation summaries exist for 5 people, because each new summary is added as a new row instead of replacing the old one. Making a summary goes through the same path as a chat reply, so it uses up one of the person's monthly messages. Pattern detection has stored 0 patterns, ever.
- **Conversation history** is sent twice: once as the real message thread and again pasted into the instructions.
- **First reply:** a suggested opening question is picked at random from 10 fixed questions regardless of topic, then handed to Kai.
- **Errors:** when Anthropic is busy, people see "claude's servers are having a moment rn 😅 ... no cap 💅", and other failures show "API Key Issue" style messages. Neither is Kai's voice.
- **Traffic:** the last recorded message was on 2 August 2026, so there is room to change things safely.

## Order of work

### 1. A saved test set, and a baseline score
- Save a scenario set in the project, written from your existing rules: crisis handoff, naming bias directly, always using the partner's name, invisible profile knowledge, one question per message, short replies, lowercase, no dashes, no AI phrasing, answering practical questions literally, and not dragging past situations into new conversations.
- Score today's Kai against it before changing anything. Every later step is judged against this number, and none ships if it scores lower.

### 2. Move Kai's instructions to the server
- Instructions are assembled on the server. The app sends only the message, the conversation, and the person's profile facts, with size limits.
- Remove the path that accepts free-form instructions.
- Behaviour should be identical after this step; the test set confirms it.

### 3. Upgrade the model
- Move Kai from Sonnet 4.5 to Sonnet 5.5, staying inside your Sonnet-only rule. One shared setting names the model for chat, the health check and the cost tracking.
- Follow Anthropic's migration guide for the request changes, and choose the thinking level by test score and reply speed.
- Update the cost figures: Sonnet 5.5 is listed at $2 in / $10 out per million tokens against the $3 / $15 the code assumes, though the newer models count the same text as about 30% more tokens ([pricing](https://platform.claude.com/docs/en/about-claude/pricing), [tokenizer note](https://platform.claude.com/docs/en/models/haiku-5-5/overview)).

### 4. Rewrite the instructions for the newer model
- Same Kai: every rule in your saved brand and behaviour notes stays. What changes is the shape.
- One clear structure: who Kai is and how Kai sounds, how a conversation moves, safety, then specialist knowledge (polyamory, long distance, neurodivergence, intercultural, age gap).
- Resolve the sections that override each other into one stated order of priority: safety, then naming bias, then everything else.
- Replace the phrase libraries with a small set of full example conversations, and calm the capitalised emphasis, which newer models tend to over-apply.
- Retire the random opening question; the first-reply rule stays in the instructions and is checked by the test set.
- Goal: a higher test score with a meaningfully shorter prompt, which also lowers cost per message.

### 5. A safety net outside the instructions
- A separate check on each incoming message for suicide, self-harm and immediate danger. When it fires, your scripted handoff is sent word for word.
- Violence, assault and coercive control keep the resources-first handling, also checked by the test set.

### 6. Fix memory
- Summaries get their own background step that does not use up the person's monthly messages and returns structured results.
- One summary per conversation, updated in place, plus a clean-up of the stacked duplicates. The clean-up deletes rows, so it waits for your go-ahead.
- Find out why pattern detection has never stored anything, and fix it or remove it.
- Send conversation history once.

### 7. How Kai feels to use
- Replies stream in as they are written, with lowercase and dash clean-up still applied.
- Rewrite every error message in Kai's lowercase voice, with no mention of the provider or API keys.

## Verification

- Test set run before step 1 and after steps 2, 3, 4 and 5, with scores reported side by side.
- Unit tests for the rules that are code: monthly message limits, lowercase and dash clean-up, the crisis check.
- A real signed-in conversation in the preview for streaming, the first reply, a practical question, a bias scenario and a crisis message. This needs a test account; without one I will say what was not checked.
- Speed and cost per message compared with today's 5.2 seconds and 1.3 cents.

## Technical details

- `supabase/functions/anthropic-chat/index.ts`: validate the body with Zod, build system blocks server-side, drop `systemPrompt`/`staticPrompt` inputs, model constant from `_shared`, streaming response, remove the opener rotator and `kai_opener_history` reads/writes (table left in place).
- Prompt source moves from `src/utils/prompt/promptTemplate.ts` to `supabase/functions/_shared/`; the profile builders (`relationshipMapper`, `insightBuilders`, etc.) move with it or their output is sent as bounded structured fields.
- Caching: keep the static block cached; add a cache breakpoint on the conversation so long chats reuse earlier turns; drop the duplicated history text from the dynamic block.
- New `summarize-conversation` function replaces the `anthropic-chat` call in `src/services/patternDetectionService.ts`; `detect-patterns` gets JWT verification and structured output.
- Schema: add `conversation_id` with a unique constraint to `conversation_summaries` so upserts replace rather than stack.
- Crisis check: fast classifier call run in parallel with the main call, plus the existing trigger phrases; the scripted text lives in `_shared`.
- Eval set and runner live under `evals/`, run with bun against the deployed function; rule checks in code, judgment checks by a grader model.
- `health-check` and `cache-alert-email` model references updated.

## Optional ideas

- Use Haiku 5.5 for summaries and pattern detection only, never for coaching replies.
- Load profile facts from the database on the server instead of receiving them from the app.

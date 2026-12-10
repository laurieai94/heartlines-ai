# Kai: unblock and ship the model, instructions, memory and streaming updates

## Where things stand

Sonnet 5.5 is the chosen model. Nothing live has changed yet except the fix that stops crisis phone numbers being cut off. Two things hold everything else:

1. The automatic scoring cannot be trusted. It contradicted itself on several replies, and the shorter draft instructions asked more than one question in 15 replies (today's instructions did so in 2).
2. I cannot sign in to this app from here, so I cannot try a real conversation as a member.

This plan removes both blocks first, then ships each update one at a time.

## Part 1: make the quality check trustworthy

- Fix the draft instructions so Kai asks one question at most, then rerun the 100 scenarios.
- Find out why one scenario returns an empty reply, and fix or handle it so live chat can never show a blank message.
- Make the rule checks (lowercase, no dashes, one question, partner name, crisis numbers present, no "you mentioned") the hard pass or fail line. These are exact, not opinion.
- Replace the unreliable scorer: use a different, stronger model as the judge, and reject any verdict whose explanation disagrees with its own answer.
- Give you a short side-by-side review document: about 20 conversations, today's Kai next to new Kai, including every crisis scenario. Your picks become the reference the judge is checked against. New Kai moves forward only if the rule checks pass and you prefer or accept it in that review.

## Part 2: make signed-in testing possible without sharing a password

- Add a private "new Kai" switch on the server that is on for your account only. Everyone else keeps today's Kai until you say so.
- You send a few messages in the preview as yourself; I read what was sent and received from the preview's activity log and the server logs, and confirm each update behaved correctly.
- The switch is one setting, so going back to today's Kai is instant.

## Part 3: ship the updates behind that switch, in this order

1. **Instructions built on the server.** The server writes Kai's instructions from your saved profile instead of trusting whatever the browser sends. The current message is sent once, not twice.
2. **Sonnet 5.5** with the settings it requires, staying Sonnet-only.
3. **New shorter instructions**, only once Part 1 passes.
4. **Crisis safety net.** Clear statements of suicide or self-harm get the fixed handoff with the help numbers even if the model fails or is slow.
5. **Memory.** Summaries stop counting against a member's monthly messages, each conversation keeps one summary that updates, and I find out why pattern detection has saved nothing and fix it.
6. **Streaming and errors.** Replies appear as they are written, and error messages match Kai's voice.

After each step you try it in your account, I confirm from the logs, and only then do we move on. When all six pass, you decide when to turn new Kai on for everyone.

## Not in this plan

- Deleting the older saved summaries. That needs your separate go-ahead.
- The visual refresh, which stays parked.

## Technical details

- Switch: first check whether an admin role already exists in `user_roles`; if so gate on it, otherwise use an allowlist of user ids held in a function secret (`KAI_CANDIDATE_USER_IDS`). The check happens in `anthropic-chat` after `auth.getUser()`, never from client input.
- `anthropic-chat` keeps the existing path untouched for non-allowlisted users; the candidate path imports `_shared/kaiPrompt.ts` and `_shared/kaiSafety.ts`, loads profile and partner data with the caller's JWT so RLS applies, and ignores any client-sent system prompt.
- Model settings come from one shared module mirrored from `evals/model-settings.ts` (no temperature on Sonnet 5.5; empty-text responses retried once, then an on-voice fallback).
- Summaries and pattern detection move to their own function path that does not increment usage; the real conversation UUID is threaded through the chat flow before adding a unique `(user_id, conversation_id)` key via migration.
- Streaming: SSE from the edge function; `sanitizeVoice` and lowercase applied per chunk on the server with dash handling across chunk boundaries; safety handoffs are sent whole, never streamed partially.
- Evals: judge model set separately from the model under test, constrained JSON output, verdict and rationale consistency check, human-labelled subset saved in `evals/` as calibration; `report.ts` keeps `shipEligible: false` until mechanical gates pass and calibration agreement is recorded.
- Tests: Deno tests for the switch, server prompt assembly, safety net and usage accounting; vitest for stream parsing in the client; all under the existing `test:kai` run.
- `AGENTS.md` and `roadmap.md` updated when building starts.

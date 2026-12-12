# Kai: test cross-session memory

## Goal

Prove that something shared in one conversation is saved, survives a fresh session, and helps Kai in a later conversation. Keep the current model, instructions and memory limits unchanged during the assessment.

## What is already covered

The saved 30-case assessment tests replies given prepared memory, using the shared memory selector. It recorded 27 combined passes, including 6 of 6 named-event recall cases. That does not prove the complete journey from a real chat, through saving memory, to a fresh signed-in session.

The current code selects up to five summaries and eight lasting facts. Older unlabelled memories remain visible across that member's partners by the owner's previous decision; test and report that exception separately, rather than claiming perfect isolation.

## Test sequence

1. **Establish the baseline.** Run the existing memory tests and preserve the current prompt and settings with the assessment. Check authenticated test-account access before writing any test conversations. Use synthetic people only, never add invented relationship history to the owner's account.

2. **Exercise the complete journey.** Run six scenario chains, each with two or three separate conversations:
   - Share a distinctive incident and a decision, start a new chat, then ask Kai to recall both accurately.
   - Repeat a lasting preference in separate chats, then ask for advice that should adapt to it without announcing the memory.
   - Correct an earlier fact, end that conversation, and check in a fresh session that the correction survives.
   - Switch between two partners and back. Newly labelled memories must stay with the right partner.
   - Start an unrelated topic. Kai must not dredge up the earlier incident; with no saved memory, it must not pretend to remember.
   - Create more than five completed conversations and verify which summaries are supplied. Distinguish an older stored memory from one actually in Kai's current context.

3. **Check saving and recovery.** Exercise new-chat and partner-switch triggers, reload/reopen recovery, and the ten-minute idle trigger. Verify that a changed conversation updates its one summary, an unchanged retry creates no duplicate, and memory writing does not consume a member message. Check catch-up boundaries explicitly: the current function considers the last 14 days, processes at most three eligible chats per request, and the browser attempts catch-up once per session.

4. **Verify every layer.** For each chain, check the visible reply, saved summary and facts, partner labels, and server memory counts. A fresh browser session must not contain the earlier message thread; otherwise recall could come from chat history rather than cross-session memory.

5. **Report the result.** Provide a concise pass/fail table with synthetic before/after excerpts, actual model cost, and any limits or failures. Separate selector tests, direct-model assessments, authenticated saving, and browser behaviour. Mark inaccessible checks as blocked, not passed.

## Pass criteria

- Named incidents and decisions are recalled without invented details.
- Suitable lasting facts persist and influence later advice.
- Corrections persist across conversations, not just within the current thread.
- No newly labelled memory leaks to another partner or another account.
- No unsolicited sensitive-history recall or invented history.
- One summary per conversation, no duplicate fact reinforcement on retry, and no member-message charge for saving memory.
- Safety behaviour remains intact.

## Budget and scope

Cap paid model and judge calls at $2 for this assessment; stop and report partial results if the cap is reached. Existing local tests need no model spend. Use a different model for judging and exact checks for isolation, duplicates and billing.

This is a test-only task. Do not change Kai's production behaviour, expand memory limits, publish, or silently repair failures. Report any fixes needed as a separate next decision.

## Technical details

- Extend synthetic fixtures under `evals/` for multi-session chains and saving-trigger checks.
- Use the existing shared memory read/write implementations rather than a stand-in.
- Test deployed `kai-memory` and `anthropic-chat` as a dedicated authenticated test account; verify access controls using a second synthetic identity where available.
- Drive the app with Python Playwright at the configured viewport, using a fresh authenticated browser context for recall.
- Inspect only the test accounts' saved content; retain synthetic excerpts and counts, not tokens or private relationship data.
- If isolated signed-in access is unavailable, finish the synthetic layer and report the end-to-end portion as blocked. Do not substitute the owner's account without asking.

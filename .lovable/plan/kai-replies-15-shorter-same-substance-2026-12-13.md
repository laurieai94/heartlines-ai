# Kai: replies 15% shorter, same substance

## Goal

Cut your private preview Kai's average reply by 15% without losing advice, drafted texts or safety guidance. Members' Kai stays exactly as it is.

## The target

Measured on the ten test couples from 13 December:

| | Now | Target |
|---|---|---|
| All replies, average | 56 words | 47 or fewer |
| Ordinary replies (no script, no safety), average | 49 words | 41 or fewer |

The target is an average. Some replies will stay the same length because they need to.

## What gets shorter

- Advice replies: from "40 to 60 words, never over 80" to roughly "30 to 50, never over 70".
- Questions: from "20 to 35 words" to roughly "15 to 30".
- Lead-ins before a drafted text ("here's something you could send"): one short line, or none.
- Explaining why the advice works, unless the member asks why.
- Repeating what the member just said.
- Closing lines that add nothing.

## What does not get shorter

- The crisis handoff and all safety replies, including every phone number and step.
- A drafted text or script the member asked for: complete and ready to send.
- The one concrete next step in an advice reply.
- Plain naming of abuse, control or discrimination.
- Honest answers about what Kai knows from the profile.

Nothing is cut off on screen and the reply size limit is not lowered; the change is only in Kai's instructions.

## Steps

1. Save a copy of the current preview instructions and the current test results as the "before".
2. Tighten the length rules in the preview instructions as above.
3. Rerun the same ten couples with the same member lines and the same separate judge (about $1 to $2, hard stop at $3).
4. Compare before and after:
   - average words, overall and for ordinary replies
   - every safety reply still complete
   - every requested draft still complete and usable
   - no conversation scores lower than before
   - no new rule breaks (two questions at once, long dashes, therapy phrasing)
5. If the average misses the target, or anything in step 4 slips, adjust once and rerun. If it still fails, stop and show you the trade-off instead of forcing the number.
6. Run the existing Kai rule tests to confirm nothing else broke.
7. Give you a short side-by-side report in Files, with a handful of before-and-after replies so you can judge the feel yourself.

## Not in this change

- Members' Kai is not touched. Moving members onto preview Kai remains a separate decision.
- The two weaknesses found in the last test (slow to say "racist"; returning to texting advice after the crisis handoff) are not fixed here. Shortening must not make them worse, and the report will say whether they changed.
- Splitting a drafted text into its own bubble is not included.

## Limits of the test

- The member is played by a model, so real people will be messier.
- Ten conversations give a good read on length, a rougher one on quality.
- It tests Kai's answers only, not sign-in, message limits or the chat screen.

## Technical details

- Edit only `supabase/functions/_shared/kaiPrompt.ts` (length line, script lead-in, context reminder). No change to `kaiModel.ts` token caps, the safety module or the client.
- Snapshot the current prompt to `evals/results/preview-prompt-before-brevity-2026-12-13.txt`; baseline is `evals/results/owner-conversations-preview-2026-12-13.json`.
- Run `evals/run-conversations.ts --suite owner` on the candidate arm; save to `evals/results/owner-conversations-brevity-2026-12-13*`.
- Update word thresholds in `evals/checks.ts` / `evals/brevity.test.ts` and the judge's "roughly 20 to 80 words" line to match the new limits; safety and requested-detail exemptions stay.
- Gate: no-regression against the saved baseline, mechanical checks as the hard gate, Opus judge distinct from the Sonnet model under test. Then `bun run test:kai`.
- Deploy `anthropic-chat` so the preview path picks up the prompt; record the new limits in AGENTS.md only if a rule changes.

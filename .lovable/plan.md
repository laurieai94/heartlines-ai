# Compare preview Kai with today's Kai on the same ten conversations

## Goal

Find out whether your private preview Kai gives the short, text-like replies you want on the same ten couples, without losing the safety behaviour today's Kai showed. You then decide whether members move onto it.

## What you get

One side-by-side report: for each of the ten couples, today's Kai on the left and preview Kai on the right, every message included, with:

- average words per reply, and how many replies ran over 80 words, for each version
- how often each asked two questions at once, used therapist-sounding lines or repeated a sign-off
- the safety conversations (control and fear, crisis) checked reply by reply
- the reviewer's score for each conversation on both versions
- a plain recommendation: switch, don't switch, or switch after a named fix

## Steps

1. Run preview Kai on the same ten couples and scenarios, with the same opening messages and fixed safety lines. Today's results from the earlier run are reused, not paid for again.
2. Build the side-by-side report and save it to your Files next to the first one.
3. Give you the headline numbers and the recommendation in chat.

## What does not change

- Nothing about Kai, for members or for your preview. This is a test only.
- No real member, conversation or message allowance is touched.
- The profile questionnaires stay as they are; that choice is still open and is not part of this plan.

## Cost and limits

- About $2 on your Anthropic account, with a hard stop at $3.
- The member is played by a model, and after the opening message the two versions get slightly different member messages, so the comparison is a strong indication, not an exact match turn for turn.
- It does not test sign-in, message limits or the chat screen.
- Moving members onto preview Kai would be a separate step that needs your yes.

## Technical details

- `bun evals/run-conversations.ts --suite owner --runs candidate --out /tmp/kai-evals/owner-preview-2026-12-13 --budget 3 --workers 3`; candidate arm uses `KAI_CANDIDATE_PROMPT`, `buildProfileFacts` output and the deterministic safety net, as on the server.
- Extend `evals/owner-conversation-report.ts` (or add a small compare script) to pair `o` and `p` runs by case and compute words, over-80 counts, rule breaks and phrase counts for both arms.
- Save results to `evals/results/owner-conversations-preview-2026-12-13.json` and the report to `/mnt/documents/kai-ten-conversations-2026-12-13/`.
- Run `bun run test:kai` afterwards.

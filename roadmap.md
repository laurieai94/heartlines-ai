# Kai model and prompting refresh

Plan: `.lovable/plan/kai-unblock-and-ship-the-model-instructions-memory-and-strea-2026-12-10.md`

## Done
- [x] 100 synthetic scenarios, rule checks and tests (48 tests under `bun run test:kai`).
- [x] Crisis numbers no longer cut off by the app.
- [x] Sonnet 5.5 chosen as the model.
- [x] Quality check repaired: separate judge model (Opus 5.5), self-contradicting verdicts discarded, quoted scripts no longer counted as Kai's questions, empty provider refusals shown as a fixed short reply.
- [x] New instructions revised and re-run: 100 of 100 replies, 94 rule-clean, 88 judge passes (existing instructions: 99 replies, 91 and 58). Results in `evals/results/`.
- [x] Owner-only switch deployed in `anthropic-chat`: admin-role accounts get server-owned instructions, Sonnet 5.5, single-send history, the safety net before limits, and the blank-reply guard. `KAI_CANDIDATE_MODE=off` turns it off. Everyone else is on the existing path.

## Waiting on the owner
- [ ] Side-by-side review (`kai-side-by-side-review.pdf` in Files): the owner's picks decide whether new Kai can go wider and calibrate the judge.
- [ ] Signed-in check: the owner sends a few messages in the preview on the admin account; then confirm from the preview network log (`kaiVersion: "candidate"`) and the function logs. Not yet exercised by anyone.

## Open, can proceed after the signed-in check
- [ ] Load profile facts on the server from the saved profile instead of accepting them (as validated data) from the browser. Needs the profile mapping in `src/utils/personContext.ts` ported and the active partner profile id sent with the message.
- [ ] Clean up the remaining 6 rule breaks in the new instructions (one-question 2, partner-name 2, short-discovery 2).
- [ ] Memory: summaries off the member's monthly count, one summary per conversation using the real conversation id, find why pattern detection stores nothing.
- [ ] Streaming replies and on-voice error messages.
- [ ] Turn new Kai on for everyone (owner's decision after the items above).

## Held
- [ ] Deleting older saved summaries: needs separate approval.
- [ ] Visual refresh: parked.

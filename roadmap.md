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
- [x] Brevity candidate instructions prepared: discovery 20–35 words (under 40), ordinary advice 40–60 (at most 80), safety and explicit detail exempt. No client clipping or token-budget change. 60 tests pass.
- [ ] Brevity quality comparison: one authorized 100-case run is in progress under `/tmp/kai-evals/concise-2026-12-10`, with a $3 estimated-spend limit. On completion, normalize saved results with `evals/brevity-report.ts`, deliver before/after review, and deploy only if there are no new paired rule or judge failures. No additional run is authorized. Signed-in verification remains blocked by the user-managed Supabase session restriction; member release remains gated.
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

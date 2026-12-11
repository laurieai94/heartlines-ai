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
- [x] Brevity candidate evaluated and saved in `evals/results/concise-2026-12-10-prompt.txt`: discovery 20–35 words (under 40), ordinary advice 40–60 (at most 80), safety and explicit detail exempt. No client clipping or token-budget change. 60 tests pass. Application prompt restored to the incumbent; no deployment.
- [x] Brevity comparison completed: 100/100 replies, 100 Kai calls, 99 judge calls, zero retries, $1.1447 estimated provider spend including judge. Ordinary mean 49.94 → 32.53 words; over-80 replies 15 → 1; judge passes 88 → 92. Five new paired exact-rule failures and four new paired judge failures block adoption. Raw outcomes, prompt, inventory and dispatch ledger saved in `evals/results/`; report in Files.
- [ ] Shorter-Kai adoption: blocked by paired quality regressions (boundaries, profile uncertainty, memory use, questions/name/length rules) and owner review; another run requires new authorization. Keep incumbent admin preview and member path unchanged. Signed-in verification remains blocked by the user-managed Supabase session restriction.
- [ ] Side-by-side review (`kai-side-by-side-review.pdf` in Files): the owner's picks decide whether new Kai can go wider and calibrate the judge.
- [ ] Signed-in check: the owner sends a few messages in the preview on the admin account; then confirm from the preview network log (`kaiVersion: "candidate"`) and the function logs. Not yet exercised by anyone.

## Full-conversation assessment (plan: `.lovable/plan/kai-full-conversation-assessment-2026-12-11.md`)
- [x] 24 made-up multi-turn conversations plus 8 matched on today's instructions (`evals/conversations.ts`), turn-by-turn loop with the safety net (`evals/simulate.ts`), runner (`evals/run-conversations.ts`), report (`evals/conversation-report.ts`), tests under `test:kai`.
- [ ] One authorized run, $6 cap, output `/tmp/kai-evals/conversations-2026-12-11`: in progress. When it ends: copy results to `evals/results/` and Files, write findings, render the report and PDF. No second run is authorized.
- [ ] Owner reads the transcripts and picks which improvement ideas become the next plan. Kai's instructions, model and memory are not changed by this work.

## Open, can proceed after the signed-in check
- [ ] Load profile facts on the server from the saved profile instead of accepting them (as validated data) from the browser. Needs the profile mapping in `src/utils/personContext.ts` ported and the active partner profile id sent with the message.
- [ ] Clean up the remaining 6 rule breaks in the new instructions (one-question 2, partner-name 2, short-discovery 2).
- [ ] Memory: summaries off the member's monthly count, one summary per conversation using the real conversation id, find why pattern detection stores nothing.
- [ ] Streaming replies and on-voice error messages.
- [ ] Turn new Kai on for everyone (owner's decision after the items above).

## Held
- [ ] Deleting older saved summaries: needs separate approval.
- [ ] Visual refresh: parked.

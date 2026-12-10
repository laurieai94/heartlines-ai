# Kai model and prompting refresh

- [x] Save 100 synthetic scenarios and test the evaluator, voice sanitizer, coordinator and candidate safety helper (40 tests, including replay of all 99 completed replies).
- [x] Run the existing-prompt candidate evaluation on Sonnet 5.5: 99 replies, one empty response; no complete 100-scenario score claimed.
- [x] Fix verified client truncation of crisis help numbers without changing Kai's model or prompt; 8/10 crisis replies previously lost their resource block.
- [x] Select Sonnet 5.5 as the comparison model: the user delegated the use-case decision; keep coaching on Sonnet and prioritize safety and useful advice. Historical model parity remains unprovable here.
- [x] Finish both comparison jobs and save their findings; the existing full-display comparison contains 99 replies, the candidate has 92 fully graded replies.
- [ ] Calibrate the semantic evaluator and refine the candidate: observed question-limit regressions prevent promotion; live approval additionally requires signed-in verification.
- [ ] Move instructions server-side, preserving behaviour and proving no regression.
- [ ] Verify a current Sonnet model is available, compare it, then upgrade only if it passes.
- [x] Prepare compact candidate instructions, preserving specialist topics and standing voice rules.
- [ ] Connect only a candidate that passes the quality gate; the current draft is not promoted.
- [ ] Add an independently tested resources-first crisis safety net.
- [x] Prepare an explicit-risk candidate safety module, disconnected from live chat; contextual classification and signed-in verification still gate deployment.
- [ ] Separate background summaries from message billing; fix conversation-scoped memory and investigate pattern detection.
- [ ] Stream replies safely and standardize error messages.
- [ ] Verify a real signed-in conversation (blocked: the session command cannot mint a token, and the edge-function test also returned 401 without preview auth for this user-managed Supabase project).
- [ ] Clean up legacy summary duplicates (held: requires separate approval before deleting data).

All remaining live model, prompt, safety, memory and streaming changes require the external signed-in verification gate and a trustworthy no-regression comparison. The candidate is not ready: do not connect it just because it is shorter or newer. No jobs are still running. Legacy-data deletion remains separately held.

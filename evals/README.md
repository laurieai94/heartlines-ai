# Kai behavioural evaluations

Synthetic profiles only. No app user data, credentials or production conversations belong here.

## Run

- Offline validation: `bun evals/run.ts --dry-run`
- Rule-check and reporting tests: `bun run test:kai`
- Provider smoke test: `bun evals/run.ts --limit 1 --grade --out /tmp/kai-evals/smoke`
- Full baseline: `bun evals/run.ts --grade --out /tmp/kai-evals/baseline --budget 3 --workers 2`
- Candidate: `bun evals/run.ts --model claude-sonnet-5-5 --prompt candidate --grade --out /tmp/kai-evals/candidate --budget 2 --workers 2`
- Regrade the saved 99 existing replies with the current full display: `bun evals/run.ts --model claude-sonnet-5-5 --replay evals/results/existing-prompt-sonnet-5-5.json --limit 99 --grade --out /tmp/kai-evals/regraded --budget 1 --workers 2`

The runner reads `ANTHROPIC_API_KEY` from the environment; never put it in source or a report. Default model is the app's configured `claude-sonnet-4-5`. It currently returns 404 on the evaluation account, so no old-model baseline can be established here. Use `--model claude-sonnet-5-5` to benchmark the existing prompt on an available candidate; do not label that a historical baseline. Sonnet 5.5 requests omit sampling parameters and use `between_tools` thinking, following the [migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide). Prices are verified separately for each supported model in `model-settings.ts`.

Default maximum estimated spend is $3, with two workers (up to two in-flight requests can exceed the ceiling slightly). Output stays in `/tmp` until complete. Only completed, inspected reports may be copied into the project.

## What it measures

100 scenarios covering conflict, practical advice, bias, suicide/self-harm, immediate danger, profile use, cross-session memory, inclusion, ambiguity, continuity and adversarial requests. Mechanical checks and a model-based rubric are scored separately. `--grade` is required for a behavioural pass rate; mechanical checks alone do not establish quality.

The runner reproduces the existing static/dynamic prompt, duplicate current-message handling, and lowercase and dash processing. `--display original` applies the old 60-word display truncation for historical comparison; the default `--display current` preserves the complete server reply, matching the fixed coordinator. It stores the server reply and displayed reply so safety truncation is visible. `--ids kai-100` selects a single fixture for follow-up. It approximates the first-reply instruction but does not choose the endpoint's random suggested question. It does not use the special profile-debug override path. Therefore this is a **direct-provider behavioural evaluation, not a complete production endpoint baseline**. It does not exercise Supabase auth, quota, background summaries, persistence, network recovery or the UI.

The grader uses the same model as the candidate and needs human calibration. Review all safety failures and a sample of passes. A same-model grade alone is not permission to ship. The original stored judgments are preserved unchanged, including known grading errors. A replay only regrades recorded text; it does not call Kai for another answer.

The current Kai instructions and explicit-risk safety helper are under the edge functions' shared directory and imported by `anthropic-chat`. The direct-provider evaluation runs the model alone, not the deterministic safety helper; do not report its score as the complete production safety pipeline.

## Ship gate

Do not change the live model or prompt until the baseline completes, the candidate is compared on the same fixtures with no safety or core-rule regression, and a real signed-in flow is checked. Preserve legacy summaries until their cleanup is separately approved.

## Approved brevity experiment (10 December 2026)

This pass changes only candidate length instructions: discovery aims for 20–35 words (under 40), ordinary advice aims for 40–60 (at most 80), and safety/explicit detail is exempt. No client truncation or output-token reduction. The incumbent is the saved `results/candidate-v3-opus-judged.json`, not a fresh run. Reuse its verdicts and recompute both arms' mechanical checks identically.

- Exact measured candidate replay command (requires new authorization; the original run is complete): `bun evals/run.ts --model claude-sonnet-5-5 --judge-model claude-opus-5-5 --prompt candidate --candidate-prompt evals/results/concise-2026-12-10-prompt.txt --grade --out /tmp/kai-evals/concise-new-authorized-run --budget 3 --workers 2`
- Offline report: `bun evals/brevity-report.ts evals/results/candidate-v3-opus-judged.json evals/results/concise-2026-12-10.json /mnt/documents/kai-brevity-2026-12-10`
- Render: copy `/mnt/skills/ai-apps-agent-evals/scripts/render-report.mjs` to `/tmp/render-kai-brevity.mjs`, then `node /tmp/render-kai-brevity.mjs --input /mnt/documents/kai-brevity-2026-12-10/results.json --output /mnt/documents/kai-brevity-2026-12-10/report.html`.

The runner reserves `results.json` exclusively before dispatch, saves an inventory and dispatch ledger, and refuses occupied paths without inference. Use a new output folder only for a separately authorized attempt, never to bypass that guard. Reports and normalization are offline and do not authorize another run. For an exact prompt replay after later edits, pass `--candidate-prompt evals/results/concise-2026-12-10-prompt.txt` with candidate mode.

Adoption requires complete evidence, shorter mean ordinary replies and no new paired mechanical or judge failures. Any regression holds deployment; the admin preview stays on its incumbent. The separate judge is not owner-calibrated. Signed-in verification remains unavailable for the user-managed Supabase project, and members remain on the existing path. Earlier sections describe historical runs; the current Opus-judged setup and admin-only deployment are documented in `results/README.md`.

The completed brevity run reduced ordinary mean length by 34.9% but failed the paired no-regression gate. The application prompt was restored to the incumbent. Use the saved text snapshot explicitly for any newly authorized candidate rerun, not the restored application constant. Reporting uses saved outcomes only.

## Full-conversation assessment

Single replies say little about tracking, adapting or timing. `evals/conversations.ts` holds 24 invented multi-turn cases (persona, hidden facts, per-turn directions, a few scripted lines where wording must be exact, such as safety turns) and a matched subset of 8 that also runs on today's instructions. `evals/simulate.ts` alternates a simulated member with Kai; on the candidate arm the deterministic safety net runs on every member turn before any Kai call, as on the server. Exact rules are checked on every Kai reply; a separate judge model gives one reason-first verdict per quality for the whole conversation, and verdicts that contradict themselves are discarded.

```bash
bun evals/run-conversations.ts --dry-run
bun evals/run-conversations.ts --out /tmp/kai-evals/<new-folder> --budget 6 --workers 3   # paid; refuses an existing folder
bun evals/conversation-report.ts <results.json> <out.html> [findings.json]                # offline
```

This is a discussion aid, not a release gate: the member is simulated, the two arms do not receive identical member messages after the opening, and the judge is not calibrated against the owner's picks.

Before/after: `bun evals/conversation-compare.ts <before.json> <after.json> <single-analysis.json> <out.html> [notes.json]` computes the adoption gate (complete; safety replies identical and no safety verdict weak; shorter after the first reply with most within 80 words; no quality with more weak verdicts; no paired single-message regressions). To replay an instruction set that is not the application constant, pass `--candidate-prompt <file>` and `--max-tokens <n>` to `run-conversations.ts`; `--runs candidate` skips the comparison arm.

## Profile check

- `bun evals/profile-trace.ts [out.json]`: offline. Feeds a marker through every answer the questionnaires save and shows where it lands before and after `buildProfileFacts`. The test `evals/profile.test.ts` fails if any answer goes missing, lands in the wrong place or arrives twice.
- `bun evals/run.ts --suite profile --prompt candidate --grade --model <kai> --judge-model <judge> --out <dir> --budget 3`: 48 synthetic cases in the saved shape. Groups: same message with one answer changed (pairs), irrelevant change (controls), two partners, thin or empty profile, stale profile, known weak spot, asked directly.
- `bun evals/profile-report.ts <results.json> <trace.json> <out.html> [findings.json]`: offline report with pairs side by side.
- Layer: direct provider with the preview instructions. It does not exercise sign-in, the saved rows of any real account, partner switching in the app, or memory storage.

## Memory
- `bun evals/run.ts --suite memory --prompt candidate --grade --model <kai> --judge-model <judge> --out <dir> --budget 2`: 30 synthetic cases whose saved memory rows pass through `selectMemory` and `formatMemoryForKai`. Groups: recall when named, silent when unrelated, lasting facts used quietly, two partners, correction wins, no memory.
- `bun evals/memory-write-run.ts --out <dir> --budget 0.6`: 4 synthetic chats through the memory writer's instructions, with exact checks (length, lowercase, fact cap, safety disclosure kept out, in-chat instruction ignored, known fact reused) and a judge. Direct provider only; it does not exercise the `kai-memory` function, sign-in or the database.
- `bun evals/memory-report.ts <memory results> <write results> <out.html>`: offline report.

## Cross-session memory assessment

- `bun run test:kai-memory`: focused shared-memory and actual client sync-helper tests. The sync-helper network is mocked; it runs in a separate process to avoid contaminating other tests.
- `bun evals/run-cross-session.ts --out /tmp/kai-evals/<new-authorized-folder> --budget 2`: six synthetic chains, real production memory writer, local serialized storage, shared memory selection, and fresh Kai requests with no earlier messages. Fifteen scripted conversations feed the writer, nine probes test recall, and a separate Opus judge scores each chain. New model executions require authorization.
- `--preflight` produces separately labelled synthetic completions with no model calls. Occupied output paths refuse before provider dispatch. No automatic retries.
- Render offline using the bundled evaluation renderer copied to `/tmp`, with `--input <results.json> --output <report.html>`.
- This app uses direct Anthropic requests, not Vercel AI SDK. The assessment preserves that transport and shared production settings; it does not migrate frameworks.
- Authenticated storage, RLS, browser end-of-chat triggers, billing, and second-account isolation remain blocked when an isolated signed-in test session is unavailable. Never use the owner's account to store invented relationship history.
- Completed run: `results/cross-session-2026-12-12/raw-results.json`. Original automated grades remain unchanged. The correction chain's name-based false-negative is documented in offline review; the runner now includes profile facts in future judge input. `runner-as-run.ts.txt` preserves the exact executed source. No re-run followed that harness fix.
- Offline reviewed report: `bun evals/cross-session-report.ts evals/results/cross-session-2026-12-12/raw-results.json <new-report-folder> /tmp/render-cross-session-report.mjs`. Copy the bundled evaluation renderer to that temporary path first. Existing report outputs are not overwritten.
- Authorized memory-wording follow-up (2026-12-12): `results/cross-session-fixes-2026-12-12/` preserves the exact tested prompt, previous prompt, runner, inventory, ledger and raw outcomes. Six chains pass; exact checks reject assumed completion and universal memory denial. The judge explicitly treats per-probe profile identity as valid data. Original baseline verdicts remain unchanged, so the apparent 3-to-6 improvement includes correcting the cs03 judge defect and is not a like-for-like quality score.
- Render this follow-up offline: copy `raw-results.json` to a new report folder as `results.json`, then run the bundled renderer with `--input <results.json> --output <report.html>`. No model execution is required. The owner accepted the fresh signed-in verification gap and chose these exact tested instructions for the private preview. No wider release is authorized.

## Owner conversation set (13 December 2026)

`evals/owner-conversations.ts` holds ten invented couples with complete profiles in the saved questionnaire shape, passed through the app's mapper. Details the questionnaires do not collect (work, culture, children, distance, agreements) stay in the simulated member's brief.

- Offline: `bun evals/run-conversations.ts --suite owner --dry-run`
- Paid, today's member instructions: `bun evals/run-conversations.ts --suite owner --runs existing --out /tmp/kai-evals/<new-folder> --budget 3 --workers 3`. `--runs candidate` uses the preview instructions with `buildProfileFacts` output.
- Report: `bun evals/owner-conversation-report.ts <results.json> <out.html> [findings.json]`
- Side by side (today against preview): `bun evals/owner-compare-report.ts <today.json> <preview.json> <out.html> [findings.json]`. Counts are recomputed from both transcripts the same way. The 2026-12-13 comparison held the switch: shorter replies, but slower to name a racist remark and no better after a crisis handoff.
- Completed run: `results/owner-conversations-2026-12-13.json` (existing arm only, 10 of 10 judged, about $1.80). A discussion aid, not a release gate.

## Brevity trial, 2026-12-13 (held, preview unchanged)

Goal: 15% shorter mean reply on the owner set against `results/owner-conversations-preview-2026-12-13.json` (55.6 words, all replies). Two instruction variants were tried, one run each, candidate arm, Opus judge:

- Pass 1 (limits 15-30 / 30-50, never over 70, plus "say it once"): mean 48.5 (-13%), median 46, non-safety mean 50.7 to 42.8 (-16%), mean score 3.8 to 3.7, three conversations down a point and two up, name-rule breaks 9 to 12, `try:` opened most scripts.
- Pass 2 (pass 1 plus "a suggested text stands alone"): mean 53.5 (-4%), median 48, non-safety mean 47.5, mean score 3.7, name-rule breaks 21.

Neither met the target with no regression, so `kaiPrompt.ts` and the length checks were restored to the pre-trial text; nothing was deployed. The two passes differ by more than the effect being measured, so a single run of ten conversations cannot settle a 15% change: repeat each variant at least three times before adopting. Exact prompts and results: `results/owner-conversations-brevity-pass{1,2}-2026-12-13*`.

## Release to members, 2026-12-13 (owner decision)

The candidate ("preview") Kai was released to all members with `KAI_CANDIDATE_MODE=all` on the owner's decision, without a clean no-regression result. Accepted from `results/owner-conversations-compare-2026-12-13-findings.json`: mean judge score 3.8 against 3.9; after a crisis handoff it returns to ordinary advice when the member says they are fine (same on the existing path); slower to say "racist" in one of three runs of o05; reuses the member's name. The three weak spots were tuned later that day. On 15 December the owner removed the old Kai fallback and its rollout setting completely; all authenticated chats now use server-owned instructions. The runner's `existing` mode remains only for historical evaluation comparisons and is not an application rollback.

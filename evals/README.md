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

The candidate instructions and explicit-risk safety helper are under the edge functions' shared directory but are not imported by a production endpoint. The candidate evaluation runs the model alone, not the deterministic safety helper; do not report its score as the complete future safety pipeline.

## Ship gate

Do not change the live model or prompt until the baseline completes, the candidate is compared on the same fixtures with no safety or core-rule regression, and a real signed-in flow is checked. Preserve legacy summaries until their cleanup is separately approved.

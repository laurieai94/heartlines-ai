# Findings and implementation gates

## Confirmed before changing production

- The app configures `claude-sonnet-4-5`, temperature 0.75 and 500 output tokens.
- The evaluation account returned HTTP 404 for that model, while its model-list API returned Sonnet 5.5. This verifies availability only for the evaluation account, not the secret stored in Supabase.
- Sonnet 5.5 rejects the old sampling settings with HTTP 400. Its migration requires omitting temperature; changing only the model name will not work.
- With compatible evaluation-only settings, one synthetic Sonnet 5.5 conversation and rubric assessment succeeded. The first reply omitted the required partner name, so its combined evaluation failed. One reply is not a quality estimate.
- The current-prompt Sonnet 5.5 evaluation attempted 100 scenarios and returned 99 replies. One returned no text on both attempts; no complete pass rate is claimed. It is separate from the unavailable old-model baseline and cannot prove historical model parity. Results are saved under `evals/results/`.
- The existing static prompt has 30,603 tokens on the candidate model in the smoke test. Historical usage averages from the database are not a measurement of this candidate tokenizer or this request's total cost.
- Before this change, `AIResponseCoordinator` truncated all replies to 60 words, including crisis handoffs. The completed evaluation job showed this deleting crisis resources. This client-only bug is now removed, with regression tests against the actual coordinator; the provider and prompt are unchanged.
- `ChatMessageHandler` includes the current user message in history and the endpoint appends it again; dynamic context also pastes the last ten history turns.
- `detect-patterns` already verifies the caller with `auth.getUser()`. The approved plan's suggestion that JWT verification needs adding was inaccurate. Its actual problem areas are trusting the submitted `userId`, unvalidated request data, provider/model compatibility, parsing, and ignored write errors; the cause of zero stored rows is not yet confirmed.
- 144 summaries exist for five people, but all 144 `(user_id, summary_text)` pairs are distinct. They are not identical duplicate rows. The client upsert omits a stable conversation key, and the schema has no conversation key; old snapshots cannot safely be assigned to conversations or deleted automatically.
- The current `conversationId` sent for summaries/patterns is the first message's numeric ID converted to text, not the persisted conversation UUID. A UUID-only column migration would not fit today's input. The fix must first thread the actual conversation identity through the chat flow or deliberately support bounded text identifiers.
- Summary generation calls the same coaching endpoint, which increments monthly usage on success. Separate background analysis is needed before dropping arbitrary system prompts from the chat endpoint.
- New server-side context must preserve explicit partner identity and retrieve only the authenticated user's data. User-wide memory must not silently carry one person's situation into another partner's chat.

## Held changes

The live model, prompts, message limits, memory tables and provider-authored crisis responses are unchanged. The only application change is preserving complete server replies instead of shortening them locally. No database rows are deleted and no functions are deployed in this phase.

The old-model baseline is unavailable on the evaluation account. The user delegated the use-case decision; Sonnet 5.5 is selected as the comparison model, not automatically promoted. Signed-in app verification is independently unavailable: Lovable cannot mint a session for this user-managed Supabase project, and credentials must not be requested as a workaround.

Even after a replacement baseline is accepted, same-model automated grading needs human calibration, especially for safety. Do not interpret an automated score or successful compilation as permission to ship a safety-sensitive migration.

## Completed candidate comparison

The existing full-display comparison was regraded over its 99 recorded replies. The compact candidate completed 92 graded replies, seven grader parse failures and one no-text response. Its mechanical checks found 15 replies with multiple question marks; this is a real regression versus two in the existing comparison. Its grader also produced contradictory verdicts, so semantic pass counts are not reliable. The candidate is intentionally not connected to live chat.

Both saved jobs are complete as jobs, but the candidate assessment is incomplete as an evaluation. New grader calls now request constrained JSON; future grading failures preserve the model reply and block a complete score. A semantic calibration step is still needed.

The authenticated endpoint test returned 401 without an authorization header, independently confirming that preview identity cannot be used for this external Supabase project. Model migration, live prompt assembly, memory updates and streaming remain held behind real signed-in verification and a trustworthy quality comparison.

## 10 Dec 2026: gates addressed

- Quality gate: the judge is now `claude-opus-5-5` (the model under test stays Sonnet 5.5). Verdicts carry a reason, a verdict and a boolean; a mismatch is discarded as a grading error. Opus 5.5 rejects `thinking: between_tools`, so its settings omit it.
- The earlier "15 multi-question replies" count was mostly question marks inside quoted scripts meant for the partner. The check now ignores quoted text; genuine bundled questions were addressed in the instructions.
- kai-100 returns `stop_reason: refusal` with no content on Sonnet 5.5. `textOrDeclined` in `_shared/kaiSafety.ts` substitutes a fixed short decline.
- Signed-in gate: preview identity is still unavailable to the agent (`external_unmanaged`). The route chosen is an admin-role gate inside `anthropic-chat` so the owner can exercise the new path in their own account. One admin row exists in `user_roles`. Deployment was confirmed to boot (CORS preflight 200); no authenticated request has been observed yet.
- Deviation from the approved plan's technical note: on the gated path the server owns the instructions, but profile facts and memory still arrive from the browser as validated, size-capped data rather than being loaded from the database. The server-side load is an open roadmap item.
- The existing path's `deno check` reports 21 pre-existing type errors (CORS header typing, catch-scope variables); the change adds one more of the same CORS kind and no new category. Deploys do not type-check.

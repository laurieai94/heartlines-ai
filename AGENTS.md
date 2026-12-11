# Project architecture rules

- Keep Kai behavioural evaluation fixtures and runners in `evals/`, separate from application code, so synthetic testing never changes user conversations or message allowances.
- Gate production model and prompt changes on a saved baseline and a no-regression evaluation; provider reachability or compilation alone is not evidence of coaching quality.
- Evaluation reports identify the transport and layer under test; a direct provider run does not verify authenticated Supabase, billing, memory persistence or the UI.
- Use only synthetic profiles and conversations in evaluation fixtures and reports so testing does not expose people's relationship data.
- Keep server-authored Kai replies intact in the chat coordinator; client word caps can delete crisis resources and practical scripts.
- Reach candidate Kai behaviour only through a verified server-side admin role or the owner-approved `KAI_CANDIDATE_USER_IDS` server allowlist, never request data; allowlisted preview users receive no admin privileges, and the off switch disables both paths.
- On the gated path the server owns Kai's instructions; anything the browser sends is validated, size-capped data about the people, so a caller cannot replace the system prompt.
- Grade evaluations with a judge model different from the model under test and discard self-contradicting verdicts; mechanical rule checks are the hard gate because they are exact.
- Run the explicit-risk safety net before usage limits and before any provider call so a crisis reply is never blocked by billing or an outage.
- Define the candidate suicide handoff once in the shared safety module and reuse it in instructions and deterministic responses so the scripted response cannot drift.
- Enforce Kai brevity through server instructions and evaluation checks, not client truncation or smaller token budgets, so complete safety guidance and usable scripts survive.
- Send Kai profile facts only through `buildProfileFacts` in `supabase/functions/_shared/profileFacts.ts` (re-exported by `src/utils/profileFacts.ts`; mapper in `_shared/profileMapper.ts`, one implementation for browser, server and evals), which drops blanks, duplicates and comparisons against missing answers, so empty slots are never read as information.
- Write profile evaluation fixtures in the saved questionnaire shape and pass them through the app's mapper and `buildProfileFacts`, so a test cannot pass on fields real members do not have.
- Never log profile or questionnaire answers in the browser console; they are private relationship data.
- Keep live Anthropic model settings in `_shared/kaiModel.ts` for chat, pattern detection and health checks, so a retired model cannot survive on another live path; preserve path-specific prompts and output caps.
- Hold every chat send behind `waitForProfiles` in `src/utils/profileReady.ts` until the unified profile data is loaded, so Kai never answers a member from an empty profile; the wait times out rather than blocking chat.
- On the gated Kai path the server reads `user_profiles` itself with the caller's own client (`_shared/kaiProfileRead.ts`); the browser sends only the selected `partnerProfileId`, which must match one of the caller's rows, and browser-sent facts are a fallback, so a slow or stale browser cannot leave Kai without saved answers. Log fact counts only.

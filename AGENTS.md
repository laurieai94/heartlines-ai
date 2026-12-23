# Project architecture rules

- Keep homepage critical-image preloads aligned with `HeroCarousel.tsx`; use clean homepage photo pointers, not rendered posts, so photo swaps load correctly without embedded campaign lettering.
- Use portrait homepage photos on phones and landscape room extensions on wider or landscape screens; cap the carousel to the viewport minus navigation so captions stay in the first screen. Stack slides in one grid cell to prevent rotation shifts and preserve original sources.
- Anchor the mobile homepage wordmark at the carousel photo's top right, sized clear of faces and scrolling with the photo; keep the fixed desktop stamp unchanged.

- Keep Kai behavioural evaluation fixtures and runners in `evals/`, separate from application code, so synthetic testing never changes user conversations or message allowances.
- Gate production model and prompt changes on a saved baseline and a no-regression evaluation; provider reachability or compilation alone is not evidence of coaching quality. If the owner releases without a clean no-regression result, record the accepted regressions beside the results.
- Evaluation reports identify the transport and layer under test; a direct provider run does not verify authenticated Supabase, billing, memory persistence or the UI.
- Use only synthetic profiles and conversations in evaluation fixtures and reports so testing does not expose people's relationship data.
- Keep server-authored Kai replies intact in the chat coordinator; client word caps can delete crisis resources and practical scripts.
- Every authenticated Kai chat uses the server-owned instructions in `kaiCandidateRequest.ts`; the legacy prompt path and one-setting rollback were removed by owner decision. Browser requests carry only validated, size-capped message and relationship data, never prompt fields.
- Grade evaluations with a judge model different from the model under test and discard self-contradicting verdicts; mechanical rule checks are the hard gate because they are exact.
- Run the explicit-risk safety net before usage limits and before any provider call so a crisis reply is never blocked by billing or an outage.
- Define the candidate suicide handoff once in the shared safety module and reuse it in instructions and deterministic responses so the scripted response cannot drift.
- Enforce Kai brevity through server instructions and evaluation checks, not client truncation or smaller token budgets, so complete safety guidance and usable scripts survive.
- Send Kai profile facts only through `buildProfileFacts` in `supabase/functions/_shared/profileFacts.ts` (re-exported by `src/utils/profileFacts.ts`; mapper in `_shared/profileMapper.ts`, one implementation for browser, server and evals), which drops blanks, duplicates and comparisons against missing answers, so empty slots are never read as information.
- Write profile evaluation fixtures in the saved questionnaire shape and pass them through the app's mapper and `buildProfileFacts`, so a test cannot pass on fields real members do not have.
- Never log profile or questionnaire answers in the browser console; they are private relationship data.
- Keep live Anthropic model settings in `_shared/kaiModel.ts` for chat and health checks, so a retired model cannot survive on another live path; preserve the evaluated prompt and output cap.
- Hold every chat send behind `waitForProfiles` in `src/utils/profileReady.ts` until the unified profile data is loaded, so Kai never answers a member from an empty profile; the wait times out rather than blocking chat.
- For every Kai chat the server reads `user_profiles` itself with the caller's own client (`_shared/kaiProfileRead.ts`); the browser sends only the selected `partnerProfileId`, which must match one of the caller's rows, and browser-sent facts are a fallback, so a slow or stale browser cannot leave Kai without saved answers. Log fact counts only.
- Write Kai's memory only in the `kai-memory` function (one summary per conversation plus lasting facts, read from the saved chat, never billed as a member message); per-reply summarising from the browser doubled cost and overwrote one slot.
- Select and format memory only through `_shared/kaiMemoryRead.ts` (re-exported by `src/utils/kaiMemory.ts`), filtered by the selected partner; the server reads it itself for every chat. Log memory counts only, never the text.
- Cross-session evaluations use empty earlier-message history for recall probes and disclose local storage substitutes, so history reuse cannot masquerade as authenticated memory persistence.
- Cross-session judges treat per-probe profile facts as valid identity data alongside original dialogue for events; exact wording checks additionally block universal memory denials and assumed plan completion, so profile names are not misgraded as invented history.
- Draw Instagram studio posts only from `BRAND` and the templates in `src/lib/socialPosts.ts` and `src/components/studio/PostCanvas.tsx`, so every post shares the app's colours, fonts, margins and logo placement; no new colours or typefaces.
- Keep the post studio (`/studio`, table `social_posts`) admin-only through `useIsAdmin` and `has_role` policies, and enforce status and pin rules in both `socialPosts.ts` and the table trigger, so members never see it and the rules hold outside the page.
- Run front-end rule tests with `bunx vitest run --maxWorkers=2 --minWorkers=1` (Vitest 2, matching Vite 5); Kai evaluations stay on `bun test`.
- A thread post whose label names Kai is an "ask kai." post (`isKaiThread` in `socialPosts.ts`): left bubbles are Kai, right the member; no new post type, so the table rules stay unchanged.
- Add an optional profile answer as an optional field on the saved profile and one line in `_shared/profileMapper.ts`, with its key in `evals/profile-trace.ts`; keep it out of `requirements.ts` and the submit check, so completion never changes for existing members.
- When an answer choice is renamed, keep the old saved value valid and show it as the new choice; never rewrite members' saved answers.
- Remove the member's name where Kai addresses them after the first reply with `stripUserNameAddress` in `_shared/sanitizeVoice.ts` (server and evaluation runner alike), never inside quoted drafts, because the instruction alone did not hold in testing.
- Detect an earlier suicide/self-harm handoff with `hadCrisisHandoff` over the whole conversation and pass `afterCrisisHandoff` in the server-built context, so staying with the member after a crisis does not depend on the model noticing its own earlier reply.

- Use `BRAND.coach.avatarSrc` for every Kai portrait, including showcase recordings; align HTML preloads with its hosted asset so replacements stay consistent.

- Keep the mission manifesto styles scoped to `.mission-page` and `mission-*` classes, using existing brand tokens and open reading sections, so editorial changes cannot restyle other pages.
- Scope chat member avatar refinements to `chat-user-avatar*` classes and brand tokens, so initial styling never changes Kai portraits or shared avatar defaults.
- Read public capacity status only through `get_public_waitlist_status`; keep full launch settings admin-only, public waitlist inserts free of invite privileges, and avatar listings scoped to the caller's folder so sign-up and known image links remain usable without exposing internal records.
- Keep Stripe checkout's ongoing-subscription guard and webhook persistence rules in `_shared/stripeBilling.ts`; preserve current prices, verify member identity, read current Stripe state, acknowledge only successful writes and never reset existing usage on retries so payment delivery remains safe.

- Keep usage writes service-only and bounded; admin aggregate spending goes through `get_admin_spend_summary`, never publicly readable views, so member allowances and business costs cannot be tampered with.
- Delete accounts through the authenticated `delete-account` function: password recheck, billing cancellation, Storage API removal, unlinked records, then Auth deletion; acknowledge only completion so retries remain possible.
- Use `src/lib/consent.ts` as the only analytics choice source; gate Google initialization and all Google events, so device settings and cookie choices agree.
- Stamp recovery with member and partner and preserve the original partner through queued saves; restore only matching ownership, so a retry or reload never merges partners.
- Contact delivery requires a provider acceptance id; a failed courtesy confirmation does not undo successful support delivery.
- Conversion events count verified email sign-up and confirmed active paid tiers only, without personal properties.
- Internal functions (`notify-waitlist`, `check-launch-budget`, `api-error-alert`) admit only the server key or a verified admin through `_shared/callerGuard.ts`; payment return links come from `_shared/appOrigin.ts`, never the request, so outside callers cannot trigger email, read spend or redirect members.
- Members read but never write `subscribers`; a paid allowance requires `subscribed = true` via `allowanceTier` in `_shared/stripeBilling.ts`, so a recorded tier alone grants nothing.
- Log ids and counts only in functions, never email addresses, subjects or transcripts.

- Resolve billing-refresh and portal identity through `_shared/billingIdentity.ts`: confirmed email, member-linked customer first, and conflicting owners refused, so an email alone cannot claim another member’s plan.
- Persist billing refreshes through `persistSubscription`, including the no-customer case, so refreshing never resets consumed messages or bypasses write failures.
- Scheduled health and cache checks use the exact-token guard and fail closed when the cron secret is missing, so missing configuration never admits outside requests.

- Forward inbound support and partnership emails with `forwardedText` and only a text body; preserve full messages and reply addresses so untrusted markup cannot become active email formatting.

- Visitor answers live only in `src/lib/guestProfile.ts`'s device copy and move once into an account with no required answers, so a member's profile is never overwritten.

- Keep the Instagram entry page's drafts and campaign attribution in `src/lib/igEntry.ts`: starters travel by id through device storage into the chat box, never through a URL or an automatic send, and its events are consent-gated and carry campaign labels only, so no conversation text can reach a link or analytics.

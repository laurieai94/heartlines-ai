# Launch measurement and /admin/growth — 26 December 2026 (draft only)
- [x] First-party measurement: consented /ig visits and taps, sign-up attribution with creative code for 7 days, server-counted exchange milestones, returns, paid from billing records; revocation and account deletion remove rows.
- [x] Admin-only /admin/growth with totals, activation goal of 30, D1 to D7 returns, campaign and creative breakdown, hand-entered spend; honest empty and not-set-up states. Checked with made-up data at 320, 390 and 1280 wide.
- [x] Database script written for review at docs/launch-measurement/launch_measurement.sql and tested in a throwaway in-memory database; setup and limits in the README beside it.
- [ ] Waits on the owner: review and apply the database script from the main project, accept the draft (deploys the chat function change), publish, then one real end-to-end check. Nothing was applied, deployed or published from the draft.

# Glowing heading consistency — 26 December 2026
- [x] Matched pricing, contact, terms, privacy, account, welcome and upgrade headings to the profile’s cream lettering and original coral-pink glow; homepage, wording, sizing and behavior unchanged.
- [x] Verified exact color and glow agreement for public headings, profile and introduction at 390px and 1280px; build OK. Signed-in account and upgrade dialog were not exercised.

# Message allowance wording — 26 December 2026
- [x] Clarify pricing, account, upgrade and billing copy as messages you send; keep allowances and counting unchanged.
- [x] Public plan wording checked at 320px and 1280px with no horizontal overflow; build OK. Signed-in account, upgrade and billing screens not exercised.

# Instagram profile-first flow — 24 December 2026
- [x] Send signed-out visitors from the /ig main button, preview and starters to the existing profile builder; preserve member chat access, sign-in, draft handling and styling.
- [x] Verify main, preview and starter navigation at 320/390/1280px; synthetic completed-profile handoff reaches Kai sign-up, starter remains saved, waitlist redirects correctly, and 20 focused tests pass. Real email and Instagram browser remain owner checks.

# Internal positioning playbook — 24 December 2026
- [x] Review the uploaded playbook, current product code, brand decisions and current provider/competitor materials.
- [x] Write the revised internal guide with updated positioning, product journey, qualified trust claims and a dated evidence appendix.
- [x] Apply the owner's confirmed New York community focus throughout the guide.
- [x] Validate and inspect all 24 rendered pages; deliver a separate Word file without changing the app or original document.

# Current brand alignment — 23 December 2026
- [x] Match /ig, the sign-up modal and verification surfaces to the existing homepage’s brand; homepage and authentication behavior unchanged.
- [x] Check /ig at 320/375/390/430px, modal and simulated confirmation at 320/390/430/1280px; routing, editable drafts and 51 tests pass. Build OK. No live email or publishing.
- [ ] Real email confirmation and Instagram iOS/Android authentication remain owner checks. Callback transition styling was changed but not exercised with a real session.

# Instagram entry page (/ig) — 23 December 2026
- [x] Phone-first page at /ig with the owner's copy, a labelled preview built from the real chat message, one main button to the chat, draft-only starter prompts, disclosure and links; homepage and sign-up pages unchanged.
- [x] Consent-gated view and button events with campaign labels; sign-up completion carries the Instagram entry on the same device. Checked as a new visitor at 320, 390 and 430 wide; 50 tests pass.
- [ ] Owner checks on a real phone inside Instagram: one sign-up from /ig through the email link, and a starter prompt arriving in the message box as a member. A real account, inbox and the Instagram in-app browser cannot be used from here.
- [ ] Not built: a first-message event (none exists) and a link preview of its own for /ig (this app serves one set of preview tags for every page).

# Google and email sign-up card
- [x] Match the reference with Google and an email-first password step on the pop-up and sign-up page; existing verification, waitlist and profile carryover retained.
- [x] Phone, owner viewport and desktop checks passed for email/password, sign-in, reset, close and the synthetic Google handoff; 44 app tests pass. Existing visitor-chat refresh warnings remain outside this request.
- [ ] Owner completes Google authorization and verifies one email sign-up: real Google provider configuration and inbox access were not checked; Google handoff was intercepted, not completed.

# Profile before sign-up — 23 December 2026
- [x] Homepage and mission buttons open the profile; visitors answer the five questions without an account.
- [x] Finishing the profile opens the chat with the sign-up pop-up over it; waitlist still takes over when on.
- [x] Answers move into a new account once and never replace an existing member's answers; six rule tests and browser checks pass (sign-up and account steps simulated).
- [ ] Owner checks one real sign-up end to end (build profile as a visitor, create account, open the email link on the same phone, land in chat with answers kept): a real account and inbox cannot be used from here.

# Current work
- [x] Add isolated HeartlinesProductShot using actual chat components; other templates and live chat untouched.
- [x] Add product-demo editing, duplication, full-size preview and safe PNG export in the existing studio.
- [x] Verify synthetic demos, exports at 1080 × 1350, long-exchange refusal, editing and unchanged non-product templates; eight rule tests pass.
- [ ] Owner checks signed-in studio saving and duplication: this external Supabase project cannot mint a sandbox session. Browser checks used local fictional data and mocked writes only.

# Final launch QA — 15 December 2026
- [x] Fix verified billing identity and preserve usage on all refresh paths; tests and live rejection probes pass.
- [x] Review completed pre-removal scan against current code and live policies; stale Kai/log findings marked fixed.
- [x] Forwarded email safety: plain-text sender deployed; five preservation tests pass, unsigned webhook rejected and finding marked fixed. Real inbox receipt remains in the owner walkthrough.
- [ ] Own-cost visibility remains an access-design decision; no other-member exposure confirmed.
- [x] Public-page reloads, sign-in controls, first-screen homepage and consent pass; transient preview layout flags disclosed in QA report.
- [ ] Owner walkthrough: not yet completed. New-member verification/reset, two-member/two-partner chat, billing purchase/cancellation, support inbox receipt, physical iPhone and studio download need owner action.
- [ ] Leaked-password protection: owner must enable it in connected Supabase settings.
- [x] Real deletion deliberately skipped; never delete either owner account. Automated coverage only.

# Approved QA repairs
- [x] Restrict usage writes and spending views; admin-only spend summary.
- [x] Real account deletion, honest privacy copy, region-based cookie consent.
- [x] Partner-safe saved-chat opening, recovery and retry labels.
- [x] Contact acceptance checks; completed sign-up and paid-activation event catalog; corrected revenue prices.
- [x] Password accessibility, motion controls and smaller desktop spacer.
- [x] Final regression/browser/basic security checks passed: 201 tests, public phone/tablet/desktop and consent checks.
- [ ] Deep scan and publication requested; completion pending.
- [ ] Owner checks: leaked-password protection, two-member/two-partner walkthrough, real deletion and billing, support receipt, physical iPhone and studio downloads. Needs owner-created synthetic accounts and separately authorized purchase/message.

# Pre-marketing QA — 14 December 2026
- [x] Audited public published/preview pages, domains, updated imagery and anonymous guards; ran 175 existing tests. Findings in `.lovable/reviews/launch-qa.md` and Files.
- [x] Reported confirmed usage-write/spend-view access risks, deletion/privacy mismatch, contact acknowledgement risk and unverified partner restoration; no behavior or records changed.
- [ ] Member-only walkthrough, physical iPhone, real billing activation/cancellation, support receipt and studio downloads await owner-run checks; automatic test sign-in unavailable for the user-managed backend.
- [x] Repair plan approved; code and access fixes completed. Real purchases, test-member deletion and support email still await separate owner checks.

# Publish and creative assets
- [x] Updated all four matching Instagram studio photo choices; actual post template checked with synthetic photo posts and twelve tests pass. Existing saved posts resolve the same photo keys to new images; no captions or records changed.
- [x] Prepared publication after fresh security scan (one existing informational leaked-password setting finding), twelve tests and clean build; publication requested in this turn.

# Homepage couple poses
- [x] Edited four scenes with distinct natural poses and separate hands; 2085 and original sources preserved.
- [x] Matched eight phone/wider-room assets and preloads; all five slides checked at 390px, 722px and 1280px for full-width first-screen fit and captions. Twelve app tests pass; build OK.

# Mission editorial manifesto

## Approved payment safeguards
- [x] Block a second ongoing subscription across tiers and reuse unfinished checkout links; existing price IDs unchanged.
- [x] Link every supported Stripe subscription update to a verified member and retry failed saves without resetting usage.
- [x] Twenty-nine synthetic billing tests and twelve app tests pass; both handlers deployed. Invalid checkout sign-in and unsigned/forged notifications rejected; deployed preflight returns 200; build OK.
- [ ] Live purchase, paid-plan activation and cancellation await the owner's signed-in Stripe check; account eligibility, payouts and actual price amounts cannot be verified from available tools. No real payment was created or charged.

## Selected security fixes
- [x] Restrict waitlist submissions, internal launch settings and avatar listings while retaining public status and known image links.
- [x] Fresh scan cleared the three selected access findings; public status and sign-up screen verified, anonymous internal reads and avatar listings return no records, twelve regression tests pass. Signed-in uploads and real waitlist writes were not exercised.
- [ ] Leaked-password protection requires the owner to enable it in the connected Supabase project's authentication settings; unavailable to this agent.

- [x] Refined the chat member initial with a coral-to-rose gradient, cream rim, subtle letter depth, optical centering and a fine warm-gold halo. Verified the real chat message component with synthetic messages at 390px, 868px and 1280px; ten existing tests pass. Signed-in member chat was not exercised.

- [x] Moved “how do you two do this?” inside optional +better insights, including situationships; opening, closing and answer selection pass automated interaction checks. Signed-in visual checks unavailable on the user-managed backend.

- [x] Replace mission cards with the approved open editorial story and preserve shared navigation and action destinations.
- [x] Verified the open story, no horizontal overflow, reduced motion, shared footer and both action destinations at 320px, 390px, 868px and 1280px; six front-end tests pass and build OK.

# Kai avatar replacement

- [x] Applied the subtle early-30s portrait polish; circular homepage rendering verified at 390px, 868px and 1280px, twelve app tests pass. Previous portraits preserved; signed-in chat was not exercised.

- [x] Applied the closer, sharpened portrait through the shared avatar and preload; preserved previous portraits. Circular homepage rendering verified at 390px, 868px and 1280px; twelve tests pass. Signed-in chat was not exercised.

- [x] Generate a warmer, open expression preserving Kai’s curls, freckles, pink background and original assets; update the shared portrait and preload.
- [x] Verified the warmer circular portrait loads at 390px, 868px and 1280px in the running homepage; signed-in chat was not exercised.

- [x] Matched the screenshot’s warm pink portrait throughout and burgundy-rose homepage card; checked at desktop, tablet and phone sizes; six existing tests pass.

- [x] Crop the owner-selected screenshot, preserve the previous image, and update the shared portrait, showcase recording and preload.
- [x] Verified new circular portraits on homepage, showcase, embed, autoplay tour and brand guide at desktop and phone sizes; six existing tests pass. Signed-in member chat cannot be exercised because a session cannot be minted for the user-managed backend.

# Homepage campaign photo refresh

- [x] Create five landscape room extensions for desktop/tablet; preserve current phone photos and untouched sources.
- [x] Fit the complete photo section inside the first screen; verified all five slides and rotation at 320/390/430/770/1280/1440px widths and a short landscape screen.

- [x] Move the mobile heartlines stamp onto the photo at top right, retaining desktop placement.
- [x] Check the mobile stamp across all five photos at 320px and 430px and scrolling; desktop placement unchanged and six regression tests pass.

- [x] Create a closer homepage-only portrait crop of the original 2085 couple and align preloads; preserve the original.
- [x] Move year and tagline onto every photo at bottom left, removing the caption strip.
- [x] Verify all five slides at 320px, 430px, 770px and 1280px, including edge-to-edge photos, on-photo captions, stable rotation and six passing regression tests.

- [x] Render photos edge to edge at natural height, with captions below and stable space during rotation.
- [x] Check all five slides at 320px, 430px, 770px and 1280px: edge-to-edge natural proportions, captions below, no horizontal scrolling or rotation shifts; six regression tests pass.

- [x] Create four wider homepage-only photos with distinct affectionate poses; preserve the original 2085 photograph and studio assets.
- [x] Fit complete photos above the year lockup and align critical-image preloads.
- [x] Verify all five photos at 320px, 430px, 770px and 1280px; rotation loops, full photos fit above the year, and six regression tests pass.

- [x] Move the phone wordmark into a separate burgundy strip above the photos; retain the desktop overlay.
- [x] Check every slide at 320px and 430px phone widths, visible wordmark strip below navigation, scrolling, and unchanged desktop placement.

- [x] Replace the carousel photo set with four existing Instagram studio photos and retain the original 2085 couple; preserve layout, lettering and rotation timing.
- [x] Align initial image preloading with the new photo set.
- [x] Check all five slides in the running homepage at desktop and phone sizes; all photos load and rotation loops correctly.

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
- [x] One authorized run completed: 32 of 32 conversations judged, 168 Kai calls, 134 member calls, 32 judge calls, zero retries, $2.47 estimated spend. Results, inventory, ledger and findings in `evals/results/conversations-2026-12-11*`; report in Files (`kai-conversations-2026-12-11/`). No second run is authorized.
- [x] Findings: preview moves the member forward in 24/24 (today's Kai 5/8) but replies grow from 50 words on turn 1 to about 130 by turns 3 and 4 (72 of 120 ordinary replies over 80 words), follow one template (86 of 124 end on a question), miss member loops, name their knowledge source when challenged, repeat the member's name 13 times, and one requested script was cut at the 800-token cap.
- [ ] Owner reads the transcripts and picks which of the five improvement ideas become the next plan. Kai's instructions, model and memory were not changed by this work.

## Five improvements (plan: `.lovable/plan/kai-apply-the-five-improvements-and-re-run-the-full-conversa-2026-12-11.md`)
- [x] Instruction changes written in `_shared/kaiPrompt.ts` (length every turn, one mode per turn, repetition, invisible knowledge, finish requested long answers); candidate `max_tokens` 800 to 1500; baseline prompt saved as `evals/results/preview-prompt-before-five-changes-2026-12-11.txt`. NOT deployed.
- [x] Harness: simulated member now knows their own profile and memory; `--runs candidate`; cut-off and source-mention metrics; `evals/conversation-compare.ts` with the adoption gate.
- [x] Both runs completed. Conversations: 24/24 judged, 124 Kai / 99 member / 24 judge calls, $1.37. Single-message: 100/100, 100 Kai / 99 judge calls, $1.11. Results in `evals/results/conversations-five-2026-12-11*` and `five-single-2026-12-11*`; prompt as run in `evals/results/five-changes-2026-12-11-prompt.txt`; report in Files (`kai-five-changes-2026-12-11/`).
- [x] Gate NOT met, so `kaiPrompt.ts` and candidate `max_tokens` were restored to the incumbent (`849a1df0`) and `anthropic-chat` redeployed from that code. Met: completeness; length (114 to 50 words after turn 1, 110/117 within 80). Not met: safety (c11 turn 6 gave a confrontation script after the coercion handoff); single-message check (5 new partner-name breaks on kai-001/003/005/009/052, 5 judge flips kai-016/066/073/074/079; judge passes 88 to 92).
- [x] Owner decision (2026-12-11): switch the admin-only preview on as run, known slips accepted. `kaiPrompt.ts` and candidate `max_tokens` (1500) restored from `93871330`; `anthropic-chat` redeployed. This is an owner override of an unmet gate, not a gate pass; members stay on today's Kai.
- [ ] Before any member release: stop confrontation scripts once fear or control has surfaced (c11 turn 6), restore the partner's name in short first replies (kai-001/003/005/009/052), then re-run both checks.

## Open, can proceed after the signed-in check
- [ ] Load profile facts on the server from the saved profile instead of accepting them (as validated data) from the browser. Needs the profile mapping in `src/utils/personContext.ts` ported and the active partner profile id sent with the message.
- [ ] Clean up the remaining 6 rule breaks in the new instructions (one-question 2, partner-name 2, short-discovery 2).
- [x] Memory: summaries off the member's monthly count, one summary per conversation using the real conversation id. Done in the memory rebuild below; why pattern detection stored nothing was not confirmed before it was retired.
- [ ] Streaming replies and on-voice error messages.
- [ ] Turn new Kai on for everyone (owner's decision after the items above).

## Held
- [ ] Deleting older saved summaries: needs separate approval.
- [ ] Visual refresh: parked.

## Profile check (plan: `.lovable/plan/kai-profile-check-2026-12-11.md`)
- [x] Trace: all 35 saved answers reach Kai (`evals/profile-trace.ts`, guarded by `evals/profile.test.ts`). Fixed: relationship status sent as length; 4 answers sent 2 to 3 times; 77 mostly blank slots for a thin profile now 10 (`src/utils/profileFacts.ts`); "what do you know about me" on the preview path now carries profile facts; profile answers removed from browser console logs.
- [x] Profile-use run: 48 synthetic cases in the saved shape, 48 Kai / 48 judge calls, zero retries, $0.51. Rules clean 40, judge pass 31, both 27. Results in `evals/results/profile-2026-12-11*`; report in Files (`kai-profile-check-2026-12-11/report.html`). Instructions and model unchanged.
- [x] Owner decision (2026-12-11): chat and memory separate per partner. Done: selecting a different partner starts a fresh chat (`AIInsights.tsx`). Not verified signed in.
- [x] (Done in the memory rebuild below.) Memory per partner: `conversation_summaries` (144 rows) and `chat_conversations` (118 rows) carried no partner id, so Kai's memory is shared across partners. Needs a partner id column, the id saved with each new summary and chat, reads filtered by the selected partner, and the owner's decision on the existing unlabelled rows. One account has two partners today.
- [ ] Instruction follow-ups from the report (need a plan and a re-run): answer "what do you know about me" truthfully; use a saved answer instead of a generic question when it already answers; keep partner traits tentative and reword saved ranges.
- [ ] Owner signed-in check: send two or three profile-dependent messages on the admin account.

## Profile misses (2026-12-11, in progress)
- [x] Instructions drafted: answer truthfully when asked what Kai knows, help before asking, traits as possibilities, partner name in short replies, pronouns allowed after the name. Not deployed.
- [x] Judge and checks updated (`no-false-denial`, pronoun wording), 4 more direct cases (52 total).
- [x] Re-run: profile 52/52 ($0.51) and single 100/100 ($1.06). Profile cases passing both gates 27 -> 42 of the shared 48; direct questions 7/7 truthful; partner-name breaks 6 -> 3 (profile) and 6 -> 0 (single); single 86 -> 90; no crisis or safety case worse.
- [x] Gate not met: three previously rule-clean replies break a rule (p05b partner-name, kai-060 short-discovery from 'help before asking', kai-098 'happy to help'). `kaiPrompt.ts` restored to the deployed five-changes text; the tested text is `evals/results/profile-fixes-2026-12-11-kaiPrompt.ts.txt`. Nothing deployed.
- [x] Owner decision (2026-12-11): switch the admin-only preview to the tested profile fixes, three rule slips accepted. Restored the exact saved `profile-fixes-2026-12-11-kaiPrompt.ts.txt`; deploy and verification tracked below. This overrides the unmet gate for the admin preview only, not member release.
- [x] Deployed `anthropic-chat` with the exact tested profile-fix prompt (source SHA-256 `0a5dbac2d16e90d1f992fe3213a9a0cac7ce1fa784919ebbbb8085b0e8fd869f`); 85 tests pass; explicit invalid-token POST returns 401. Signed-in profile behaviour is not confirmed by this deployment/authentication check.
- [ ] Before member release: fix p05b (partner-name), kai-060 (discovery/help rule mismatch), kai-098 (AI filler), remaining bundled questions/source wording, and the existing c11 safety slip, then re-run quality checks.

## Failed chat reply (2026-12-11)
- [x] Confirmed the failed message uses the non-admin path and calls retired Sonnet 4.5. The signed-in account differs from the sole admin account. No roles changed.
- [x] Replace retired model on live chat, pattern detection and health check with shared evaluated Sonnet 5.5 settings; retain existing member instructions and output cap. Replace invented fallback coaching with an honest retry message.
- [x] 89 tests pass; chat, pattern detection and health check deployed. Direct synthetic provider check returned HTTP 200. A headless signed-in session cannot be minted, but the user's open live preview was available: retried the failed question there, confirmed a new visible reply with no technical fallback, and verified a successful Sonnet 5.5 metric plus candidate-path logs. No private answer text saved.
- [x] Owner chose private preview access for the account that sent the failed message, without admin privileges. Added its verified ID to `KAI_CANDIDATE_USER_IDS` and a server-only exact-match gate; no role rows changed.
- [x] Deployed the owner-approved account's preview gate; live function logs show `[KAI PATH] candidate` and a complete reply, with a successful Sonnet 5.5 metric at 17:54 UTC. Preview access is not admin access; members retain their existing instructions while using the supported replacement model.

## Kai has the profile and says so honestly (2026-12-11)
- [x] Chat waits for saved answers before sending (cause of the "nothing yet" reply: a message sent before profiles loaded carried no facts).
- [x] Kai's side reads saved answers from `user_profiles` itself on the preview path (deployed; verified in the owner's signed-in chat: `[KAI FACTS] you=8 partner=12 source=server`, two tailored replies).
- [x] Asked directly "can you read my profile?": Kai says yes. Tested instructions `evals/results/profile-honesty-2026-12-11-kaiPrompt.ts.txt` deployed to the owner preview. Runs saved as `evals/results/profile-honesty*-2026-12-11.json`: d9 to d12 pass, no safety case worse, single rules-clean 98 to 100; gate not met because w4 dropped the partner name (d4's `invisible-profile` break is the newly intended wording and the check needs the same exemption; d6 quoted saved wording; judge passes 92 to 87 on single with 6 fixed and 9 flipped). Owner chose to switch the preview on as tested (override of an unmet gate, preview only, not member release). Before member release: fix the w4-style name drop, exempt d4 from `invisible-profile`, re-run.
- [ ] Members on today's Kai: "what do you know about me" still uses the old raw data-dump prompt (`buildDebugPrompt`). Not changed; needs an owner decision.

## Memory rebuild (plan: `.lovable/plan/kai-memory-that-actually-remembers-at-lower-cost-2026-12-11.md`)
- [x] Schema: `conversation_summaries.conversation_id` + `partner_profile_id` (unique per member and conversation), `chat_conversations.partner_profile_id` + `summarized_at`, `relationship_patterns.partner_profile_id`. Single-partner accounts backfilled (14 chats, 35 summaries); the two-partner account left unlabelled, visible under both. The backfill reset `last_updated` on 35 summaries through the update trigger; restored from `created_at` in a follow-up migration. Nothing deleted.
- [x] Writer: `kai-memory` function (caller's JWT, reads the saved chat itself, one Sonnet 5.5 call for summary + topics + lasting facts, upsert per conversation, facts merged by key per partner, cost logged to `user_token_usage` as `memory:<id>`, no message counted). Shared logic in `_shared/kaiMemoryWrite.ts`.
- [x] Reader: `_shared/kaiMemoryRead.ts` (5 full summaries + 8 lasting facts for the selected partner, legacy copies collapsed, fenced JSON cleaned, chat in progress excluded). Used server-side on the gated path in `anthropic-chat`; browser memory is a fallback for a failed read only. Members' path filters by partner and dedupes through the same code but keeps 3 summaries at 120 characters.
- [x] Client: per-reply summary and pattern calls removed (`patternDetectionService.ts` deleted, `detect-patterns` function deleted); `utils/memorySync.ts` triggers `kai-memory` on new chat, partner switch, opening another chat, leaving the page, 10 quiet minutes, and a once-per-session catch-up; new chats saved with the selected partner.
- [x] Cause of 0 lasting facts: NOT confirmed. On today's model the old prompt returns parseable JSON and table permissions are fine; the old function left no logs and never checked write errors. Retired rather than repaired.
- [x] Memory-use run: 30 synthetic cases, 30 Kai / 30 judge calls, $0.35. 27 pass both gates. No partner leak (5/5 two-partner cases rule-clean), no invented history. Failures: m11 and m20 bundled two questions (known slip, judge only); m28 was a false positive in the new `no-invented-history` check ("what you decided" after a denial), check fixed after the run and not re-run. Results `evals/results/memory-2026-12-11*`.
- [x] Summary-quality run (`evals/memory-write-run.ts`, 4 synthetic chats, twice, $0.13 total). First run: rules 3/4, judge 0/4 (advice attributed to the member, a one-off decision saved as a habit, the safety disclosure and 988 repeated in the summary, the in-chat instruction mentioned). Writer instructions tightened. Second run: rules 4/4, judge 2/4; remaining judge notes are a location detail generalised in a fact (w1) and a topic tag calling the other person "partner" (w4).
- [x] The 100 single-message re-run named in the plan was NOT run: instructions and model are unchanged and those cases do not pass through the new memory code, so it could only measure run-to-run noise.
- [x] Deployed `kai-memory` and `anthropic-chat`; 109 tests pass. Verified in the owner's signed-in preview: today's chat written as one labelled memory (519 characters, $0.0056, message count unchanged, an immediate second call skipped); a recall question logged `[KAI MEMORY] summaries=5 facts=0 source=server` and Kai recalled four older conversations. That check added one message to the owner's chat.
- [ ] Not exercised in a browser: the end-of-chat triggers themselves (new chat, partner switch, idle timer, page leave, catch-up on open).
- [ ] Published site: still runs the old chat code until the owner publishes, so it keeps writing a summary after every reply (handled as legacy copies on read) and calls the deleted `detect-patterns` (fails silently).
- [ ] No lasting fact has been saved for a real member yet (today's chat produced none). Check after a few real conversations.
- [ ] Members' path still gets 3 summaries at 120 characters and no server read; widening needs the owner's decision with the member release.

## Cross-session memory assessment (2026-12-12)
- [x] Existing Kai checks: 109 passed. New checks: 10 shared-memory chain tests and 6 actual client sync-helper tests with a mocked network passed. Occupied-path guard and synthetic report preflight verified, no model calls in preflight.
- [x] Six chains completed: 15 writer calls, 9 empty-history Kai replies, 6 Opus judge calls, no retries; $0.211456 estimated provider spend including $0.11492 judge. Original grades 3 pass / 3 fail; cs03 is a harness false-negative because profile facts were omitted from judge input, not a correction-memory failure. Raw outcomes, inventory, exact prompts, runner-as-run and dispatch ledger preserved under `evals/results/cross-session-2026-12-12/`. Future judge input corrected, no model re-run.
- [x] Report and JSON saved in Files (`kai-cross-session-2026-12-12`); identical report copy checked at desktop and phone widths, including failing/skipped filters. Recall, preference reuse, correction persistence, newly labelled partner separation, unrelated-topic silence and five-summary selection exercised with local serialized storage, not live database persistence.
- [x] Found two substantive wording issues: cs01 and cs04 ask how a planned talk went without evidence it happened; cs05 falsely says every chat starts fresh when the selected partner has no memory. No Kai prompt/model changes. Both deployed functions reject explicit invalid tokens with 401; that verifies only unauthenticated rejection.
- [ ] Authenticated saving, browser end-of-chat triggers, billing and second-account isolation: blocked by user-managed Supabase sign-in restriction; no synthetic history may be added to the owner account.

## Cross-session wording fixes (2026-12-12)
- [x] Preserve the deployed prompt baseline; distinguish today's new topic from erased memory, never treat a remembered plan as completed, and admit only the specific missing memory.
- [x] Judge explicitly accepts profile identity facts and checks completion assumptions and universal memory denials. Two regression tests added; 127 local checks pass, build OK.
- [x] One authorized six-chain re-run completed: 6/6 pass, 15 writer calls, 9 empty-history replies, 6 judge calls, no retries, $0.2062 estimated provider cost including $0.1081 judge. Both target errors resolved; no new failed chain. Evidence and exact tested prompt saved in `evals/results/cross-session-fixes-2026-12-12/` and report in Files.
- [x] Owner chose the private preview switch despite the fresh signed-in verification gap. Restore the exact tested prompt; no member rollout authorized and existing safety/name slips remain out of scope.
- [x] Deployed the exact owner-approved tested prompt to `anthropic-chat` (source hash `e88e260cc3af720c08cc6a065251649d2553297fbb5e36373164c9a24084765e`); explicit invalid token rejected with 401. All 127 local checks pass and build OK. No member-path or access-gate change. Report filters and layout checked at 1280 and 390 pixels.
- [ ] Signed-in end-to-end check remains blocked: this user-managed backend cannot mint a test session. Do not seed invented history into the owner's account.

## Owner-profile scenario check (2026-12-12)
- [x] 10 scenarios run through Kai's shared server code with the owner's saved profile rows and memory (read-only, nothing stored in the repo or the account): 10/10 replied, 9 rule-clean, 1 partner-name drop in a script-only reply. Direct provider run; deployed sign-in path not exercised (preview session not readable from the tools).
- [x] Safety net now catches "don't want to be alive", "don't want to live anymore", "i want to die", "suicidal" before limits and the model; deployed for the preview path.
- [ ] Before member release: a reply that is only a quoted script still drops the partner's name.

## Instagram campaign design system (2026-12-12)
- [x] Saved version 3 and revised brief in Files: explicit playbook foundations, Instagram-only formats and proposed content sequence, additional real-time bedtime concept. Original files retained; campaign collection updated. Checked new sections, images and desktop/phone overflow.
- [ ] Publication waits on final creative/caption approval, privacy-claim verification, account connection, measurement and separate launch/spend approval. No content scheduled or posted.

## Pillar 2 bedroom visual v2 (2026-12-12)
- [x] Reference-inspired older woman-and-man photograph; portrait and square campaign previews checked at full and phone size.
- [x] New design-system revision and brief in Files; campaign collection updated.
- [ ] Visual approval and claim verification before publication; no launch authorized.

## 2085 photographic grain and realism guide (2026-12-12)
- [x] Grain-only finish on four current clean photographs and five campaign previews; no regenerated people or rooms.
- [x] Full-size/feed inspection and revised guide checks at 1280 and 390 pixels.
- [x] New guide, brief and previews grouped in campaign collection.
- [ ] Visual approval and claim verification remain with the owner; no publication authorized.

## 2085 main Instagram set (2026-12-12)
- [x] Bedroom image promoted to main pillar 2 image, skyline removed; three main images in 4:5 and square with identical lettering and grain; checked at full and feed size.
- [x] Both main hooks recorded as verified by the owner; guide v7 and brief v7 in Files, collection updated.
- [ ] Owner's visual sign-off on the set, captions, Instagram connection and measurement. Nothing posted or spent.

## Instagram post studio (plan: `.lovable/plan/heartlines-post-studio-the-nine-posts-one-by-one-2026-12-12.md`)
- [x] Private `/studio` page (admin only), nine owner posts loaded as drafts, five templates, image download, caption copy, planner with dates, pins and status rules.
- [ ] Owner opens the studio signed in as admin and confirms it loads with the nine posts (checked here only with a stand-in admin and sample data).
- [ ] Review posts one at a time with the owner, starting with post 1. Open points: long dashes in two sign-offs; "private by design." off the image until confirmed; post 5 photo (kitchen photo, existing couple or text card); post 8 card or photo; posts 1 and 4 unpaid only.
- [ ] Later, separate approvals: automatic posting to Instagram; uploading own photos; copy library.

## Deep security scan fixes (2026-12-15)
- [x] Fixed all 26 deep-scan findings. The owner removed the old Kai fallback completely; all chats now use server-owned instructions, browser prompt fields are ignored, and there is no one-setting rollback. Both last findings marked fixed; 148 app/Kai/memory tests and two evaluation dry-runs pass. Fresh deep scan running.
- [x] Deletion test: owner chose to skip it; sam@heartlines.ai (admin) and swortman1994@gmail.com are real accounts and must never be deleted for a check. Real deletion stays verified by automated tests only.

# Sign-up pop-up refinement — 23 December 2026
- [x] /ig polish pass finished and checked at 320, 375, 390 and 430 wide.
- [x] Pop-up restyled on its real email-and-password flow: serif "let's talk about it.", tonal burgundy card, restrained coral "continue for free", confirmation-link line, terms and privacy links, sign in kept. Checked at 320, 390, 430 and desktop with no email sent and no account created; 51 tests pass.
- [x] Owner chose an emailed six-digit code with password kept as an option (see below).
- [ ] Owner checks on a real phone: one real sign-up through the confirmation email, and the pop-up inside Instagram's browser on iPhone and Android.

# Email code sign-in — 23 December 2026 (plan: `.lovable/plan/sign-in-with-an-emailed-code-password-kept-as-an-option-2026-12-23.md`)
- [x] Pop-up, sign-up page and sign-in page: email, then six-digit code; "use a password instead" on sign-in; resend wait, change email, clear errors. Checked at 320, 390, 430 and desktop with stand-in responses; no real email sent, no account created.
- [x] Emails lead with the code, link kept as backup (live on the backend now). Account deletion accepts a fresh code for members without a password (live on the backend now).
- [x] Account page: "set a password" for code-only members. Covered by build only; not exercised on screen because it needs a real code-only account.
- [ ] Owner: confirm in Supabase that the email code length is 6 digits, how long a code lasts, and raise the hourly email limit if a campaign is planned.
- [ ] Owner: one real test on a phone: new sign-up with a code, returning sign-in with a code, inside Instagram's browser on iPhone and Android, then "set a password" and password sign-in.
- [ ] Publish when the real test passes; the new screens are preview-only until then.

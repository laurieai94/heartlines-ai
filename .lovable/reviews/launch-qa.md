# heartlines: pre-marketing QA

Reviewed 14 December 2026. **Recommendation: hold paid traffic until the priority access and privacy issues are resolved and the signed-in/payment walkthrough passes.** The visual site is much further along than its verified member journey. No redesign is needed for launch.

This was a read-only QA audit. No app behavior, member records, prices, provider settings, advertising settings or access policies were changed. No emails, purchases, deletions, live AI evaluation batches or publishing were initiated.

## What passed

| Check | Evidence and limits |
|---|---|
| Published release | Publish settings show public visibility, updated at 16:41 UTC on 14 December, commit `c719198a`, with no unpublished saved changes at the time checked. |
| Public domains | A fresh browser opened heartlines.ai without a Lovable gate. www.heartlines.ai and heartlines-ai.lovable.app reached the same canonical site. |
| Public pages | Homepage, plans, mission, contact, terms and privacy opened; public content pages survived direct reloads. Checked the published site at 390×844, 722×833 and 1280×1800, and preview at 1280×1800. No horizontal document overflow on those five content pages. |
| Updated imagery | All five photos loaded; four changed scenes used the new varied-pose assets. First-screen full-width carousel fit passed at each checked size. All five captions and the phone wordmark were visually reviewed on the published phone layout. Original 2085 remains. Shared Kai image loaded the mature portrait. |
| Anonymous access | Coach led to sign-in; account returned to the homepage; admin and studio showed Access Denied. This does not verify ordinary signed-in members are denied admin access. |
| Navigation | Missing route showed 404, its home link returned to the homepage, and browser back/forward worked between mission and plans. A sampled keyboard focus had a visible outline; this is not a full accessibility certification. |
| Existing regression tests | 12 front-end tests, 116 Kai tests, 12 cross-session tests, 6 client memory-helper tests and 29 billing tests passed: **175 total**. Synthetic tests do not prove live member behavior, provider quality or Stripe delivery. |
| Deployed invalid requests | Checkout and Kai rejected explicit invalid tokens with 401. Stripe webhook rejected a request without signature with 400. Contact rejected an empty submission with 400, without sending an email. |
| Recent selected access restrictions | Anonymous internal launch-limit read returned no rows. Public capacity read returned 200. Current policies restrict waitlist priority fields, avatar ownership and studio access. Real waitlist submissions and signed-in uploads were not performed. |

Fresh first-visit checks took approximately 3.2–3.9 seconds through the splash on the successful published-site run. This is one sandbox observation, not a real-user performance percentile or a slow-network benchmark.

## Priority findings

### 1. Public action can alter a member's message usage — release blocker

The message-usage function is executable by both anonymous visitors and signed-in members, runs with elevated permissions, and accepts any supplied member ID and positive or negative usage delta. Its body does not verify the caller or constrain the delta. An outside caller with a member ID can change that member's monthly usage.

**Evidence:** live function definition and effective execution privileges. The function was **not invoked** to test exploitation: that would change member records.

**Smallest proposed fix:** reserve usage writes for the trusted chat service, remove public/member execution permission, and verify legitimate chat still records exactly one successful send. Test anonymous and normal-member rejection without altering real accounts.

### 2. Internal spending summaries are publicly readable — access issue

Two aggregate spending views return internal daily/hourly AI spend and request counts; the daily view also includes unique-member counts. They run with their creator's permissions and are selectable anonymously. Anonymous read-only requests returned one row from each. No private row values were reproduced in this report.

**Smallest proposed fix:** remove anonymous and ordinary-member access and preserve a verified admin-only reporting path. These are aggregate business metrics, not exposed relationship transcripts.

The database advisor reported 39 flags across six types. This does **not** mean 39 exploits: several functions are intentional public endpoints, trigger functions cannot be called as normal data APIs, and the two analytics functions inspected have internal admin checks. Effective privileges and handler behavior need individual review. Do not blindly change every flagged item.

### 3. Account deletion promises do not match the action — trust/privacy blocker

The confirmation says the account and all data will be permanently deleted. The handler instead verifies a password, clears local sign-in state, signs out, then asks the member to contact support. No account-deletion operation occurs in this handler.

**Smallest proposed fix:** either make this an honest deletion-request flow with a real owner-delivered request, or separately approve complete deletion with billing and storage handling. Do not merely change the success wording while leaving the confirmation promise intact.

### 4. Privacy controls and claims overstate what is enforced — trust/privacy blocker

The retention, marketing-email and anonymous-usage preferences are saved as browser settings by PrivacyManager. The inspected preference keys are not read by a server retention worker or tracking gate. The public page says changes take effect immediately and offers account deletion anytime.

Other claims require correction or verification:
- “no personally identifiable information is ever sent” conflicts with sending saved personal and partner names in Kai's context.
- “certificate pinning” is stated, but no implementation was established in this web app.
- Provider training, encryption-at-rest/backups and retention assurances require evidence beyond the public copy; they were not certified here.
- Google Analytics loads and sends a collection request before any consent choice in the fresh-browser check. The browser “anonymous usage” preference is not consulted by the inspected loading code. Verify consent requirements for the actual audiences before ads.

**Smallest proposed fix:** publish accurate claims now and separately scope any genuinely enforced retention/deletion/preferences work. Do not remove essential disclosures about the AI provider to make the wording easier.

### 5. Saved chats can be restored for a different selected partner — high-priority unverified runtime risk

Both history opening and automatic recovery load messages without checking the chat's partner. Session recovery also reads a shared `current_chat` key. A partner switch clearing the screen does not establish that these later restore paths are safe.

The retry queue also drops the partner label when it writes a failed chat. This needs separate approval for the previously identified larger fix: capture one immutable save payload and preserve it for initial save and retries.

**Smallest proposed next step:** run the two-partner and two-member walkthrough below; then approve matching-partner restoration and consistent ownership across retries. Code evidence confirms missing checks; a live cross-partner or cross-member leak was not reproduced in this audit.

### 6. Contact delivery can report success without confirmed delivery — support risk

The sender awaits two Resend send calls but does not inspect their returned errors before returning success. The browser also does not inspect the response's `success` field. A returned provider error could be presented as a successful submission.

**Smallest proposed fix:** acknowledge only accepted delivery and store/notify requests reliably. Then send one authorized test message and confirm receipt in support@heartlines.ai. No message was sent during this audit because a test sender and submission were not authorized.

## Before scaling marketing

- **Real billing delivery remains unverified.** Local tests passed, but an actual authorized checkout, subscription activation, allowance, receipt, cancellation and cycle-end downgrade must pass. Stripe eligibility, payout details and current price amounts need owner verification. Do not infer success from the redirect alone.
- **Conversion measurement is incomplete.** Visitor analytics and clicks are enabled, Google Analytics requests were observed, but no custom project events appeared in the 7 December 18:42 UTC–14 December 18:42 UTC window. No project event registration file was found. Completed sign-up and paid activation are not established conversion events. GA4 account configuration was not accessible; goals configured there remain unverified.
- **Owner revenue reporting uses old assumptions.** The live admin subscription summary computes glow/vibe/unlimited revenue at $15/$30/$50, while the site advertises $19/$29/$39. Its broad joins also warrant validation before using totals for profitability. This is an analytics issue, not proof of an incorrect customer charge. The budget display uses a fixed $0.30 per trial-member estimate; do not treat it as measured acquisition cost.
- **Known-leaked password protection remains off in the saved scan.** Owner must enable it in the connected Supabase project's authentication settings, then recheck. Existing saved database and dependency results are marked stale. This audit did not start a full deep security scan or claim the app is clean.
- **Accessibility polish:** password visibility controls have no accessible name. The repeated public-page button initially flagged by the simple DOM check actually gets “Menu” from its child image: that is not a missing-name finding. The carousel continues rotating with reduced motion requested and has no pause control; consider accessible motion controls before broad rollout. Full contrast, screen-reader and focus-trap review remains unverified.
- **Desktop layout polish:** the tall-desktop first screen shows a large burgundy gap below the photo before the next content. This is a non-blocking visual observation, not a reason to redesign before launch.

## Not reproduced / not checked

A previous dev-server log contains a maximum-update-depth warning at AIInsights. Signed-in coach was unavailable, so this is a historical symptom to reproduce, not a confirmed current loop or named root cause.

Some automated page transitions logged a failed capacity request. An independent read from the published signup page returned 200 successfully. Treat this as intermittent/possibly transition-aborted, not proof that capacity status is broken. Verify the fresh-member signup path on a real device.

The recorded public-error query returned no joined error rows for 13 December 18:43 UTC–14 December 18:43 UTC. That does not establish zero client errors: captured telemetry and joins are limited.

Not exercised: new account creation, verification/reset emails, welcome dialog, signed-in profile saving/avatar uploads, live chat sends and retries, live memory triggers, physical iPhone keyboard/Safari, signed-in studio downloads, slow-network recovery, exact contrast audit, search indexing/Search Console, receipts/payouts and real support delivery. The connected user-managed Supabase project does not allow Lovable to mint a test session. No credentials are requested.

## Owner walkthrough: use made-up relationship data

1. Create two dedicated test members yourself; do not use real relationship answers. Verify email, welcome, sign-out/sign-in and password reset links all return to heartlines.ai.
2. For test member A, save a personal profile, add partner A and partner B, leave the relationship-structure question optional, reload and confirm saved answers/completion. Upload an avatar and reload it.
3. Chat about partner A; switch to B; open A's saved conversation; leave coach and return; reload. Confirm the partner selected, messages displayed and Kai's answers always agree. Record failures without sharing private text.
4. Start a chat, send a final exchange, start another chat, and later ask about a made-up remembered plan. Check it remains a plan until you explicitly say it happened. Test a failed save/retry with a delayed connection.
5. Sign out A and sign in B in the same browser. Confirm no A messages/profiles/avatar appear. Test across tabs as well.
6. On an actual iPhone, open the keyboard and send, scroll, reload and switch partners. Confirm controls remain visible and the screen does not freeze.
7. In a separately authorized Stripe test-mode or controlled real purchase, verify the advertised plan, checkout, receipt, account tier and allowance. Attempt duplicate checkout, cancel and verify cycle-end benefits. Clearly label test mode versus a real charge.
8. As admin, confirm studio loads saved drafts, download one image and verify the actual file. Confirm a normal member cannot open studio or admin. Send a separately authorized contact test and confirm owner delivery.

## Recommended repair order

1. Restrict message-usage writes and spending-summary access.
2. Resolve deletion and privacy/consent promises accurately.
3. Verify/fix partner restoration and retry ownership, then complete the two-member walkthrough.
4. Confirm billing and support delivery end to end.
5. Establish completed-sign-up/paid-activation measurement and validate owner revenue numbers.
6. Address accessible password controls/motion and optional desktop spacing polish.

Keep changes reversible and narrow. No shorter-reply tuning, new models, redesigned pages or ad spend is included.

## Technical evidence index

- `src/components/account/AccountSecurity.tsx`: deletion handler and confirmation.
- `src/utils/encryption.ts`, `src/components/privacy/PrivacySettings.tsx`, `src/components/privacy/DataFlowCards.tsx`, `SecurityDeepDive.tsx`, `index.html`: local preferences and privacy/analytics claims.
- `src/hooks/useChatHistory.tsx`, `src/components/system/AIInsights.tsx`, `src/utils/chatQueue.ts`: restore paths and queued ownership.
- Live definitions/privileges for `public.increment_message_usage(uuid,date,integer)`, `public.daily_ai_spend_summary`, `public.hourly_ai_spend`.
- Live `get_subscription_analytics_summary()` uses $15/$30/$50; admin checks in this and `get_user_analytics_summary()` were confirmed, so anonymous-execution advisor flags alone do not prove those return private records.
- `supabase/functions/send-contact-email/index.ts`: unchecked Resend return objects.
- Browser evidence under `/tmp/browser/launch-qa`, `launch-followup`, `launch-network`, `launch-kai`; synthetic test output captured for this turn. Temporary scripts/screenshots are not guaranteed to persist.

The test report is complete within accessible, non-destructive scope. **Launch clearance is not granted:** the above fixes need separate approval, and member/payment checks await owner-run evidence.


## Approved repairs: verification addendum

The owner approved the repair plan, real immediate account deletion and region-based cookie consent.

- Usage RPC execution is now refused for visitors and ordinary members; direct member usage writes also removed. Anonymous REST attempts returned permission errors. Trusted chat and billing service execution is retained. No real allowance was changed for a test.
- Daily/hourly spend views now deny visitors and ordinary members. Admin spend uses a role-checked summary; the automated budget reader remains service-side. A general advisor warning for the intentional role-checked function remains, not a public exposure. Live privilege checks confirm restrictions. Admin rendering requires the owner walkthrough.
- Real deletion checks identity and password, cancels ongoing subscriptions, removes files via Storage API, removes unlinked records, then removes Auth and cascading records. Old storage cleanup triggers now return without attempting forbidden direct Storage deletes. Closing Stripe notifications for deleted accounts are handled without recreating their records. Synthetic tests pass; **no real account deleted**.
- Removed device-only retention and marketing-email controls, corrected privacy claims, disclosed public avatar links, and linked the analytics switch to cookie choices.
- Consent banner tested: no Google requests before choice or after rejection, policy remains readable, settings reopen and save. It appears in required regions or if location cannot be established. Lovable still counts basic visits before consent; this is not a promise of zero collection. Google is more conservatively held back using permission, including Canada, rather than relying on cookieless Consent Mode pings. Not a compliance certification.
- Saved chat opening follows its original partner; deleted partner profiles cannot be reopened. Recovery is member-and-partner keyed; old unowned copies ignored. Retries retain original partner, and wrong-member retries do not write. Synthetic ownership tests pass; signed-in runtime verification still pending.
- Contact support acceptance must include a provider id; failed confirmations do not hide successful support delivery. Three synthetic tests pass, no real email sent.
- Two non-personal event schemas registered and validated: verified new-account signup and confirmed paid-plan activation. Actual captured conversions await published testing; events do not count every existing subscriber or guarantee payment delivery.
- Admin MRR/ARR prices corrected to 19/29/39. Live definition verified; no subscribed rows were returned for a hand calculation, and admin RPC needs an admin session. Current revenue is a tier-based estimate, not Stripe settlement. Capacity assumptions clearly labelled unmeasured.
- Show/hide password controls named; homepage pause button and reduced-motion stop verified. Smaller desktop spacer retained full-width, first-screen image fit.

**201 tests passed**: 29 app, 116 Kai, 12 cross-session, 6 memory-helper and 38 edge-function tests. Public sign-in/password toggle and reduced-motion homepage passed at 390×844, 868×732 and 1280×1800. Latest typecheck is clean.

### Still awaiting owner or asynchronous checks

- Owner: turn on leaked-password protection in Supabase; verify Stripe eligibility/payouts and delivery; perform two-member/two-partner, physical iPhone, real deletion, controlled purchase/cancellation, support receipt and studio-download walkthroughs using synthetic data. No credentials required in chat.
- Historical maximum-update-depth coach warning not reproduced: member session unavailable. Stable persistence callbacks were added; compilation and tests do not prove the symptom fixed.
- Intermittent capacity/signup requests and real verification/reset/welcome flows need owner fresh-member testing.
- Full contrast/screen-reader/focus audit and search indexing remain unverified; password and consent focus checks are targeted, not accessibility certification.
- Deep security scan runs on committed code and reports separately. Do not treat the basic scan as exhaustive.

**Marketing gate: HOLD** until the owner checks above and the deep scan are reviewed. Code fixes may be published, but no campaign, charge, account deletion or real email is authorized by publication.

## Final checks, 15 December 2026: deep security scan

The deep scan finished with **5 serious and 21 lower findings**. Marketing gate stays **HOLD**. Nothing was changed.

Serious (two confirmed directly against live policies and configuration, the rest as reported by the scan):
- A signed-in member can edit their own subscription row and set themselves to unlimited (confirmed: live update policy `users_can_update_own_subscription` on `subscribers`).
- A lapsed subscriber keeps the paid message allowance because chat does not check the subscribed flag.
- The billing portal looks up the Stripe customer by account email without requiring a confirmed email.
- `notify-waitlist` can be called by anyone: it can switch the waitlist off and send priority invitation emails (two findings).

Lower: emails and a voice transcript written to server logs (7), public `check-launch-budget` and `api-error-alert` (5), caller-chosen return address for checkout and billing portal (2), browser-supplied Kai instructions on the rollback path (2), markup in waitlist names, self-issued priority link, and two lookups that reveal another member's profile count or limit.

Other final-check status: leaked-password protection still off (owner setting). Stripe test/live mode could not be read: no recent checkout or payment notice logs exist. Member walkthrough waits on the two test email addresses.

### Deep-scan repairs, 15 December 2026

24 of 26 findings fixed and probed live; 5 new rule tests pass alongside the 38 existing function tests.
- Plan records: members can read but no longer create or edit their own; only the payment system writes them (live privilege check: member update and insert false).
- Lapsed plans: a paid allowance now needs an active subscription in chat and in the plan refresh.
- Billing page: needs a confirmed email, uses the payment-linked billing account first, returns only to heartlines addresses. Checkout return links likewise.
- Waitlist release, budget check and alert functions: server or admin only (visitor and public-key calls return 401; waitlist setting unchanged by the probes).
- Invitation greeting carries letters only; emails, subjects and the voice transcript removed from server records.
- Partner profile count and limit lookups closed to visitors and members.
- Still open: the old Kai fallback path accepts instructions from the browser (2 findings). Closing it means retiring that fallback; owner decision pending. Not reachable while `KAI_CANDIDATE_MODE=all`.
- Real deletion test skipped at the owner's choice: both supplied emails are real accounts. Deletion remains verified by automated tests only.

**Marketing gate: HOLD** until billing, partner-chat, support receipt and iPhone walkthroughs pass, and leaked-password protection is on.

## Final QA execution: 15 December 2026, 00:40 UTC

**Verdict: hold paid marketing.** The owner confirmed the signed-in and physical iPhone walkthrough has not been performed. No purchase, support email or deletion was made during these checks.

- Published release confirmed at 00:31 UTC: `5e7b4eb8`, public heartlines.ai. Later billing and scheduled-check repairs below are deployed directly as functions; no additional website publication was requested.
- The completed deep scan reports itself as out of date and includes the removed Kai path. Current source and 113 Kai regression tests confirm that path and its chat-excerpt logging are absent; the three stale findings were marked fixed, not ignored.
- Confirmed and repaired billing refresh: unconfirmed email addresses are refused before Stripe lookup, member-linked customers take priority, ambiguous or conflicting customer/member identities are refused, and portal uses the same identity helper. Subscriber and usage write failures cannot report refresh success.
- Free-plan refresh and retry use the shared insert-without-overwrite persistence; existing consumed messages are not reset. Existing price amounts and aliases remain unchanged.
- Health and cache scheduled checks fail closed when the cron secret is unset. Explicit no-token deployed probes return 401; invalid-token billing and portal probes return 401 at authentication. These probes do not prove a signed-in purchase or plan activation.
- Regression checks: 52 function/security/billing tests, 29 app tests, 113 Kai tests, 12 cross-session tests and 6 memory-helper tests passed (212 total). Tests use synthetic data and no live model evaluation batch.
- Running preview: sign-in password controls, reduced-motion homepage and first-screen photo fit pass at 390×844, 868×732 and 1280×1800. Consent checks pass: no Google requests before choice or after rejection; policy remains readable and choices reopen/save.
- Preview and published public-page headings/direct reloads pass at 390×844 and 1280×1800 for mission, plans, contact, privacy, terms and 404, without recorded page errors. A strict immediate overflow assertion intermittently flagged preview route transitions; subsequent measurements were 390/390 and the published run had no overflow flags. Do not call this a full stable-layout certification; no speculative layout edit was made.
- Quick security recheck reports one informational item: leaked-password protection remains off. No quick-scan database access errors were reported; this is not a full deep-scan clearance.

### Remaining active security review

- Forwarded-email warning confirmed in code: unescaped sender, subject and incoming body enter a formatted email. Hold a plain-text safety change for the owner's choice; preserve all messages and existing support/partnerships routing. No message filtering or blocking is approved.
- Own-usage-cost warning confirmed against live policy: authenticated members can read only their own token-usage rows, although the visible analytics card is admin-only. This does not establish access to another member's costs or private chats. No access policy was changed or finding ignored; owner decision is needed if their own cost figures must also be hidden.
- Leaked-password protection: owner must enable it in connected Supabase authentication settings.

### Checks still requiring owner evidence

New-member signup/verification/reset/welcome, saved profiles/avatars, two-member/two-partner chat and recovery, actual Stripe mode/purchase/receipt/cancellation/allowance, support inbox receipt, physical iPhone keyboard/Safari and admin studio download remain unverified. Completed signup and paid-activation events also need actual end-to-end confirmation.

Real deletion stays deliberately skipped at the owner's request; automated tests are not live deletion evidence. Neither real owner account may be deleted for QA.

## Plain-text forwarding: 15 December 2026

Owner approved removing active formatting while preserving all support/partnership messages, reply addresses and existing recipients. The sender now provides only a plain-text body, with sender/subject included as literal text. It prefers the original text part without trimming; HTML-only messages are retained as literal HTML text rather than dropped. No filtering, routing or recipient changes were made.

Five focused tests pass for full text preservation, HTML-only content, untrusted headers, reply addresses and automated messages. The function is deployed; an unsigned live request returned 400 before sending. The forwarded-content finding was marked fixed. Actual email/inbox delivery was not exercised and remains part of the owner walkthrough. The own-cost-visibility warning and leaked-password setting were left untouched. Paid-marketing hold remains.

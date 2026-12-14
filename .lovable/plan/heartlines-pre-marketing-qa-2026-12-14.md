# heartlines pre-marketing QA

## Recommendation
Run a focused launch-readiness audit before paid traffic. Prioritize the complete member journey, relationship-data separation, real billing delivery and truthful privacy promises. Do not redesign the site, add features, change Kai's voice or resume the shelved shorter-replies work.

This plan approves QA and a findings report, not automatic repairs, real charges, account deletion or a marketing launch. Present material fixes separately for approval.

## Evidence reviewed
- The current account deletion handler verifies a password, clears local sign-in state and signs out. It then tells the member to contact support. The confirmation dialog instead promises permanent account and data deletion. This mismatch needs resolution before marketing.
- Saved-chat opening and automatic recovery return messages without comparing the saved partner with the selected partner. Test both paths and cross-account browser recovery before calling data separation launch-ready.
- Dev-server output contains a maximum-update-depth warning at AIInsights. Its current reproducibility and cause are not established; reproduce on a signed-in coaching journey before proposing a fix.
- The work tracker records synthetic billing checks but leaves an actual purchase, paid-plan activation, cancellation and payout readiness unverified.
- The saved security results contain an informational finding for known-leaked passwords being accepted. The database and dependency results are marked out of date; they do not establish current overall security readiness.
- The saved SEO report passes nine foundations checks, not indexing or rankings.
- Several older work-tracker entries describe pre-release Kai states. They are historical notes, not reliable evidence of the current live release. Verify current behavior rather than treating every unchecked historical item as a launch blocker.

## 1. Establish the release under test
Check the public site at heartlines.ai, preview and direct page links. Confirm the deployed couple photos and Kai portrait, public access without a Lovable gate, HTTPS and both custom-domain variants. Record the release and environment for every result. Do not infer completed publication from an earlier publication request.

## 2. Walk the public journey
On phone, tablet and desktop:
- Open the homepage as a genuinely new visitor, including the splash screen and all five photos.
- Check first-screen photo fit, face-clear wordmark, captions, navigation, calls to action and footer links.
- Open plans, mission, contact, terms and privacy pages directly; reload and use back/forward navigation.
- Check missing-page behavior, text overflow, image failures and slow-connection recovery.
- Check keyboard navigation, visible focus, readable contrast, labelled controls and reduced motion.

Report device/browser coverage honestly: sandbox Chromium phone sizing does not verify physical iPhone Safari or its keyboard.

## 3. Test the signed-in member journey
Use authorized test accounts containing only made-up relationship data. If sign-in is unavailable for the connected Supabase project, give the owner an exact walkthrough and mark those checks unverified; never replace live sign-in with a mock and call it passed.
- Sign up, verify email, see the welcome screen, sign out and sign back in.
- Reset a password and verify email links land on the published app.
- Save personal and partner answers, leave optional answers blank, reload and confirm completion and answers persist.
- Upload and reload a member avatar after the recent storage restriction.
- Send a profile-dependent Kai message, retry a failed send and confirm no duplicate message or incorrect allowance charge.
- Reload coach, start a new chat, open history, switch partners and return to coach. Verify displayed messages and Kai's selected profile agree.
- Use two test members in the same browser sequentially. Verify no prior member's messages, profiles or avatars appear.
- Test memory after a chat transition and a later session, distinguishing completed actions from remembered plans.
- Inspect the chat update warning during these steps; report a current failure only if reproduced.
- Check phone keyboard, scrolling and send controls on an actual iPhone before scaling traffic.

## 4. Verify billing from checkout to entitlement
Preserve advertised prices and message allowances. Start with synthetic/local checks and non-charging paths.
- Verify begin, glow, vibe and unlimited displays match checkout and enforcement.
- Check sign-in requirements, abandoned checkout, double clicks, an existing subscriber attempting a second checkout and billing-management links.
- With separate owner authorization, perform a controlled purchase and verify payment delivery, paid-tier activation, allowance, receipt and account display.
- Verify retries do not reset usage; check cancellation and downgrade retain benefits through the applicable cycle end.
- Owner confirms Stripe live-mode account eligibility, payout details and actual product prices where tool access cannot establish them.

A payment test must specify whether it used Stripe test mode or a real charge. A successful checkout redirect alone is not a pass.

## 5. Privacy, safety and support
- Verify what the deletion flow actually removes and compare with the account confirmation and privacy text. Propose a truthful manual-request flow or a separately approved complete deletion implementation; do not delete accounts during this audit.
- Compare claims about encryption, third-party sharing, retention and privacy with actual storage and AI-provider flows. Flag unverified claims rather than certifying them.
- Recheck the previously restricted public capacity status, waitlist inserts and avatar access; signed-in avatar uploading must still work.
- Verify support/contact submissions reach their intended destination using an authorized test submission.
- Check deterministic crisis replies remain available through allowance exhaustion or provider failure, and post-crisis replies do not resume unsafe advice. Use synthetic cases only.
- Confirm admin and studio access are denied to normal members and anonymous visitors; verify studio downloads using sample content.
- Record the existing leaked-password setting issue and the owner action it requires. A full deep security audit is a separate opt-in, not silently started by this QA plan.

## 6. Measurement and operational readiness
Before ads, verify a controlled visitor journey can be measured from landing page to completed sign-up and paid activation, without collecting message text or questionnaire answers. Check any consent requirements for the actual tracking installed. Do not add ad tracking or connect advertising accounts during QA.

Confirm the owner can see chat/payment failures and daily running costs, identify the rollback for the released Kai path, and use the existing capacity controls. Review search indexing and share previews separately from the earlier foundations report. No advertising budget or campaign is activated.

## Deliverable and launch gate
Provide a concise readiness report with:
- Passed checks and the environment/date exercised.
- Reproduced blockers with member impact and smallest proposed fix.
- Unverified checks and exactly whose action or access they await.
- Non-blocking polish kept separate from launch requirements.

Do not recommend scaling paid traffic while cross-member/partner isolation is failing, deletion promises are misleading, the primary chat journey fails, or payment-to-entitlement delivery is unverified. A limited owner-led soft launch can be assessed separately from readiness for broad marketing.

## Technical details
Use the project's existing Vitest tests for front-end rules, synthetic Kai tests under evals and the billing tests beside the checkout/webhook functions. Reuse existing browser checks where applicable. No provider evaluation batch, production data seeding, migration, account deletion, charge or publishing is authorized by this plan. Any later rule fix needs a focused regression test and verification on the affected live path.

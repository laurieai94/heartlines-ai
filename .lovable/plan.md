# Fix every pre-marketing QA finding

Covers all items in the 14 December QA report, in the report's repair order. Each step is narrow and reversible, with its own check. No redesign, no Kai tuning, no ad spend.

Two choices are pending your answers; the plan currently assumes **real account deletion** and a **cookie banner where consent is required**.

## Step 1. Close the two access holes (release blockers)

- **Message allowances.** Only the chat service may change a member's usage count. Visitors and ordinary members lose that ability; the count can only move by a small bounded amount per call.
- **Internal spending summaries.** Daily and hourly spend become visible to admins only. The admin budget screen and the automatic budget check keep working.
- Check: an anonymous and a normal-member call are both refused; a normal chat send still counts exactly once; the admin budget screen still loads.

## Step 2. Make privacy promises true

- **Account deletion (assumed: really delete).** The button cancels any active subscription, removes chats, profiles, memory, reminders and photos, then removes the account. Billing records required for tax stay with Stripe. The confirmation wording matches what happens. If you choose "send a request" instead, the button emails you the request and the wording says so.
- **Privacy settings.** Remove the "take effect immediately" claim for settings that are only stored on the device. The retention and marketing-email switches either get wired to something real or are removed; the plan removes the two that do nothing today and keeps honest wording. (Optional idea below.)
- **Privacy page claims.** Correct "no personally identifiable information is ever sent" (names are sent to the AI provider as coaching context), remove "certificate pinning", and soften any claim that could not be evidenced.
- **Tracking consent (assumed: banner where required).** Google Analytics waits for a choice in regions that require consent; the choice is remembered and changeable from the footer.
- Check: deletion run on a made-up test member you create; fresh-browser check that tracking does not start before consent.

## Step 3. Keep partner chats separate

- Opening a saved chat or returning to coach restores messages only when the chat belongs to the selected partner; otherwise the selection follows the chat or a fresh chat starts.
- The recovery copy kept in the browser becomes per-member and per-partner.
- A chat whose first save fails keeps its original partner on retry (the larger fix previously offered: one save payload captured at chat start, used for the first write and every retry).
- Investigate the earlier "maximum update depth" warning in coach while in that code; fix only if reproduced.
- Check: new tests for each restore path and the retry path; then your two-partner, two-member walkthrough.

## Step 4. Contact form tells the truth

- The form reports success only when the support email was actually accepted; otherwise the visitor sees a clear retry message.
- Check: tests for accepted and rejected sends; one test message you authorize, confirmed in the support inbox.

## Step 5. Measurement and owner numbers

- Record two events: completed sign-up and paid plan activated, with no message text or profile answers.
- Admin revenue summary uses the real prices ($19 / $29 / $39) from the same price list as checkout.
- Replace the fixed $0.30 per-trial estimate label with the measured figure or mark it as an estimate.
- Check: events appear after a test sign-up; admin totals match a hand calculation.

## Step 6. Accessibility and polish

- Name the show/hide password buttons for screen readers (sign-in, sign-up, account).
- Homepage photos stop auto-rotating when the visitor's device asks for reduced motion, and gain a pause control.
- Close the large empty gap under the photo on tall desktop screens.
- Check: phone, tablet and desktop review; keyboard pass.

## Step 7. Things only you can do

- Turn on leaked-password protection in your Supabase project's authentication settings (I'll recheck the scan after).
- Confirm Stripe account verification, payouts and that the webhook is delivering.
- Run the eight-step walkthrough from the QA report with made-up data, including one controlled purchase and cancellation.

## Step 8. Re-verify and release

- Rerun all 175 regression tests plus the new ones, rerun the security scan and a deep scan, repeat the public-site check, then publish.
- Update the QA report with what passed, what is still awaiting your walkthrough, and a final go / hold for marketing.

## Technical details

- Step 1: migration revoking `EXECUTE` on `public.increment_message_usage(uuid,date,integer)` from `PUBLIC`, `anon`, `authenticated` (kept for `service_role`; `anthropic-chat` already calls it with its service client) and bounding `p_delta`. Revoke `SELECT` on `daily_ai_spend_summary` and `hourly_ai_spend` from `anon`/`authenticated`, set `security_invoker`, and add an admin-checked `SECURITY DEFINER` function (via `has_role`) for `useAdminBudgetAnalytics.ts`; confirm which client `check-launch-budget` reads with and keep it on the service client.
- Step 2: new `delete-account` edge function (verifies the caller's token, cancels Stripe subscriptions through `_shared/stripeBilling.ts`, deletes rows and `avatars` folder, then the auth user); `AccountSecurity.tsx` calls it. Copy edits in `SecurityDeepDive.tsx`, `DataFlowCards.tsx`, `PrivacySettings.tsx`. Move the gtag loader out of `index.html` behind the `lovable-cookie-consent-banner` skill with Consent Mode; gate the `gtag` calls in `productionLogger.ts` and `MobileProfileBoundary.tsx`.
- Step 3: partner check in both restore paths of `useChatHistory.tsx` and `AIInsights.tsx`; key `current_chat` by member and partner; carry `partner_profile_id` through `chatQueue.ts`. Clears codebase gotchas 1 and 2.
- Step 4: inspect each Resend result's `error` in `send-contact-email`; `Contact.tsx` checks `data.success`.
- Step 5: events via the `user-app-events-instrumentation` skill; migration updating `get_subscription_analytics_summary()` prices.
- Step 6: `aria-label` on toggles in `Auth.tsx`, `SignUpModal.tsx`, `AccountSecurity.tsx`; `prefers-reduced-motion` and pause in `HeroCarousel.tsx`.
- Rule tests added beside existing ones for steps 1 to 5; AGENTS.md gets one rule per new decision.

## Optional ideas

- A real server-side retention job that deletes chats older than the member's chosen period, with the setting saved to their account. Not required for launch once the wording is honest.

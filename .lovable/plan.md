# Final QA before opening heartlines to customers

## Current verdict

The latest release is publicly published at heartlines.ai, confirmed at 00:31 UTC on 15 December for commit `5e7b4eb8`. Publication is not the same as launch clearance. Keep paid marketing on hold until the checks below pass.

The saved QA report contains passing automated and public-browser checks, but signed-in customer journeys remain unverified. The latest available security results contain warnings, including older Kai findings from before its removal. The deep scan has now finished, but it reports itself as out of date and includes the pre-removal Kai path. Do not treat those older findings as proof the removed path still exists, or treat the app as security-cleared yet.

## 1. Close the security review

- Compare the completed deep scan with the published release.
- Fix the confirmed billing-refresh gap first: `check-subscription` checks for an email but not confirmed ownership before searching Stripe by email and saving the resulting plan. Require verified identity, prefer the member-linked Stripe customer, and prevent another member’s billing account from being claimed. Add regression tests for unconfirmed addresses and mismatched ownership.
- Preserve existing usage on billing refresh: the no-customer branch currently upserts zero usage. Add a regression check so refreshing cannot restore consumed free messages.
- Treat the scan’s new own-usage-cost visibility warning as an access-design review, not evidence of another member’s data being exposed. Verify current policies before deciding whether admin-only restriction is necessary.
- Review the remaining warnings individually: forwarded email content, waitlist confirmations, billing refresh, scheduled checks, private chat logging and role lookups. Confirm applicability before proposing repairs; do not silently ignore them.
- Owner enables leaked-password protection in the connected Supabase authentication settings. Recheck afterward; the latest available result still flags it as off.
- Keep an unresolved material access, payment or private-data issue as a launch blocker.

## 2. Test one complete new-member journey

Use a newly created account and made-up relationship answers. Do not delete or seed synthetic history into the owner's real accounts.

- Sign up, receive verification, return to heartlines.ai, see the welcome flow, sign out and sign back in.
- Request a password reset and verify the link works.
- Save personal and partner answers, leave optional questions blank, reload and confirm completion and avatar persistence.
- Send a message to Kai, confirm a complete reply, reload and confirm the conversation survives.

## 3. Verify member and partner separation

- With two separate members and two partners for one member, send clearly different synthetic conversations.
- Switch partners, open an older chat, reload mid-chat, and sign out and into the other member in the same browser.
- Verify the visible partner, saved messages and memory agree, with no other member's content appearing.
- Check failed-save recovery and retry ownership without losing or duplicating the final exchange.
- Confirm ordinary members cannot open admin or studio pages.

The owner performs signed-in steps; read-only record and log checks corroborate them. No passwords are shared.

## 4. Verify an authorized payment and support delivery

### Payment

- Establish Stripe test versus live mode before attempting any purchase. Never use a test card in live mode.
- With separate owner authorization, complete one checkout; verify the charged amount, receipt, active plan, message allowance and payment notice, not just the success page.
- Confirm a second ongoing subscription is refused and billing management works.
- Verify cancellation retains benefits through the paid period, followed by the intended downgrade.
- Owner confirms Stripe account verification and payouts.

### Support

- Owner sends an explicitly authorized test contact submission.
- Confirm provider acceptance and actual support inbox receipt; check the courtesy confirmation separately.

## 5. Test physical iPhone and final public release

- On an actual iPhone in Safari, check sign-in autofill, chat with keyboard open, sending, scrolling, reload and partner switching.
- Verify homepage images and wordmark, readable captions and cookie choices.
- Recheck the published homepage, plans, mission, contact, privacy, navigation and missing-page handling at phone and desktop sizes.
- As admin, download one studio image and open the actual downloaded file.
- Verify completed signup and paid activation are captured once, with Google tracking respecting cookie choices.

## 6. Record the deletion limitation and decide

The owner explicitly chose to skip real account deletion. Do not delete sam@heartlines.ai or swortman1994@gmail.com. Retain automated deletion coverage and report live deletion as untested, not passed.

Record each check as passed, failed or unverified, with its evidence. Lift the paid-marketing hold only after the applicable security review, new-member journey, isolation, billing, support receipt and physical iPhone checks pass. No redesign, Kai prompt tuning, advertising spend or automatic purchase is included.

## Technical details

- Review completed scan timestamps against published commit `5e7b4eb8`.
- Use owner-run signed-in screens plus scoped read-only records and function logs; this user-managed Supabase setup does not provide an agent-minted member session.
- Run applicable regression tests only after implementation approval; tests alone do not establish live payment delivery or phone behavior.
- Update the launch QA report and current task list after checks are performed in build mode.

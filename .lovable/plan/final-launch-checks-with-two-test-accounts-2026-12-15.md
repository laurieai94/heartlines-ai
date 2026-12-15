# Final launch checks with two test accounts

Goal: clear, or keep, the hold on paid marketing by checking the five things that could not be tested without a signed-in member: real deletion, billing, partner chats, support receipt and iPhone behaviour. Plus the two open security items.

## How we work together

You do each step in your own browser or phone with the two disposable test accounts (call them A and B). After each step you tell me "done", and I confirm what actually happened behind the scenes by reading the saved records and the activity logs. You never send me a password.

Before starting, I need only the two test email addresses, so I can find the right records and never touch a real member.

Nothing in this plan changes the app. If a check fails, I stop, report what failed, and propose a fix for your approval.

## Step 1: Security items (about 5 minutes)

- You: turn on leaked-password protection in your Supabase sign-in settings (I cannot switch this on for a backend I do not manage).
- Me: rerun the quick security scan to confirm it closed.
- Me: read the deeper security scan. Its report was not in the latest results I pulled, so I check whether it finished and review every finding before anything else is cleared.

## Step 2: Two members stay separate

- You: sign in as A, complete the profile, add two partners with clearly different made-up names, send two messages to Kai about each.
- You: sign in as B in a private window, add one partner, send one message.
- Me: confirm each chat is saved under the right member and the right partner, that B has none of A's records, and that message counts went up only for the member who sent them.
- You: as A, open an older chat from history. It should switch to that chat's partner. Reload mid-chat and confirm nothing from the other partner appears.
- You: as A or B, open the admin and studio addresses. Both should show Access Denied.

## Step 3: Billing

- Me first: confirm whether checkout is in Stripe test mode or live mode, without revealing any key. This decides the next line.
- Test mode: you buy glow as A with Stripe's test card. Live mode: you buy glow as A with a real card and refund it in Stripe afterwards. You decide; I do not make purchases.
- Me: confirm the payment notice arrived, A's plan and message allowance updated, and the plan-activated event was recorded once.
- You: try to buy a second plan as A. It should be refused and point you to manage billing.
- You: confirm in Stripe that account verification and payouts are complete (only you can see this).

## Step 4: Support receipt

- You: send one message through the contact page from a test address.
- Me: confirm the email provider accepted it. You: confirm it arrived in the support inbox and that the courtesy confirmation reached the sender.

## Step 5: iPhone

- You, on a physical iPhone in Safari: homepage photos and wordmark, cookie banner, sign-in with Face ID autofill, and a Kai chat with the keyboard open (the box stays visible and the newest message scrolls into view).
- Send a screenshot of anything that looks wrong; I diagnose from there.

## Step 6: Real deletion (last, because it cannot be undone)

- You: name which test account to delete, in writing. I will suggest A, since it has the subscription, chats, partners and avatar.
- You: delete it from the account page with its password.
- Me: confirm the subscription was cancelled in Stripe's notices, and that the sign-in, profile, partners, chats, memory, usage and uploaded picture for that account are all gone, while B is untouched.
- You: try signing in as the deleted account. It should fail.

## Step 7: Decision

I update the QA report with a pass or fail for every step and the evidence behind it, then give a single recommendation: lift the marketing hold, or the specific item still blocking it.

## Technical details

- Verification is read-only: database reads scoped to the two test user ids, edge function logs for `stripe-webhook`, `create-checkout`, `delete-account`, `send-contact-email` and `anthropic-chat`, and the published site's recorded events for `project.signup_completed` and `project.plan_activated`.
- Tables checked for isolation and deletion: `profiles`, `user_profiles`, chat and conversation tables, `conversation_summaries`, `user_message_usage`, `subscribers`, `kai_opener_history`, plus the avatars storage folder.
- Stripe mode is read from the key prefix through a length-and-prefix check only; the value is never printed.
- I cannot sign in as a member on this backend, so signed-in screens are verified by you and the stored results by me.
- Results are appended to `.lovable/reviews/launch-qa.md` and the report in Files once you approve and the checks run.

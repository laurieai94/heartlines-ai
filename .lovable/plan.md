# Instagram profile-first flow

## Goal
For visitors, use **/ig → profile builder → Kai chat → email-code sign-up**. Do not ask for an account before they build their profile.

## Changes
- Send the main /ig button, clickable chat preview and all three starter rows to `/profile` for signed-out visitors instead of `/coach`.
- Reuse the existing profile page and its “heartlines calling” introduction. Do not create another questionnaire or sign-up screen.
- Keep signed-in members going straight to Kai, and preserve the discreet “sign in” link for returning members.
- Keep the approved /ig copy, styling and the profile screen’s cream letters with its original glow unchanged.
- Preserve the existing waitlist restrictions.

## Profile and sign-up handoff
- Use the existing profile-first behaviour: visitors answer the required questions, then reach Kai with the existing sign-up pop-up.
- Keep the emailed six-digit code flow and the existing transfer of visitor answers into a new account. Never overwrite an existing member’s answers.
- A starter selected on /ig stays an editable draft for the later chat. Do not consume it on the profile page, auto-send it, or put it in a URL or analytics.
- Keep consent-gated Instagram campaign attribution unchanged.

## Technical details
- `InstagramLanding.tsx` currently points the main button, preview and starter links to `/coach`. Use one shared destination for these entry points, based on whether the visitor is signed in.
- `/profile` already renders `Dashboard`, which handles the visitor invitation and blocks visitor chat until the profile is complete. Reuse that path without changing global navigation or authentication.
- Continue using `igEntry.ts` for starter IDs and attribution. Leave the sign-in return destination unchanged.

## Verification
- Add a focused rule test for visitor versus member destinations.
- Check the main button, preview and starters from /ig: signed-out visitors reach `/profile`, with no early sign-up pop-up.
- Exercise the existing profile-completion handoff to Kai and the sign-up pop-up using fictional visitor answers, without sending emails or creating accounts.
- Verify starter preservation and no automatic send; check the active-waitlist case and the signed-in destination with stand-in responses where needed.
- Check at 320px, 390px and desktop, run relevant tests and review the latest build result.

## Boundaries
No homepage, chat appearance, pricing, security, email-provider or published-site changes. Real email verification and the Instagram in-app browser remain owner checks.

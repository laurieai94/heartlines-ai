# Sign in with an emailed code, password kept as an option

## What changes for people

New visitor (chat pop-up and the sign-up page):
1. Enter email, tap "continue for free". No password field.
2. A six-digit code arrives by email.
3. Type or paste the code on the same screen. They are signed in, their profile answers and starter draft carry over, and they land in the chat.

Returning member:
1. Tap "sign in", enter email, get a fresh code, enter it.
2. Or tap "use a password instead" and sign in with email and password exactly as today. Phones and browsers keep offering to save and fill that password.

Members who joined with a code can add a password later from the account page ("set a password"). Nobody is forced to create one.

```text
email  ->  "continue for free"  ->  code screen  ->  chat
                |                      |- resend (with cooldown)
                |                      |- change email
                '- "use a password instead" -> email + password (as today)
```

## Wording

- Pop-up headline stays "let's talk about it."
- Subheadline: "just your email. no password needed."
- Under the button: "we'll email you a sign-in code."
- Code screen: "enter the 6-digit code we sent to <email>", with "resend code" and "use a different email".
- The same message is shown whether or not the email already has an account, so the screen never reveals who is a member.
- The terms and privacy line you removed from the pop-up stays removed.

## What stays the same

- Existing accounts, passwords, password reset and Google (still hidden until you enable it).
- The waitlist and sign-up capacity rule, the profile-before-sign-up flow, Kai, billing, tracking and the homepage.
- The look of the pop-up and sign-up page: same card, serif headline, coral button and flip-phone wordmark.
- The link in the email keeps working as a backup for anyone who taps it instead of typing the code.

## Steps

1. Confirm the sign-in settings in your Supabase account (see "Needs you" below). The code length on screen follows what is set there.
2. Add the code sign-in to the pop-up and the sign-up/sign-in page: email step, code step, resend with cooldown, change email, clear error and loading states.
3. Code box: one-tap fill from the phone's keyboard suggestion, full-code paste, numbers keyboard, submits once when complete, with a visible "verify" button as fallback.
4. Keep "use a password instead" on sign-in, with the saved-password and Face ID behaviour unchanged.
5. Update the emails so the code is the main thing in them, with the link beneath as a backup, in the existing heartlines email style.
6. Account page: show "set a password" for members who have none, and "change password" for members who have one.
7. Account deletion: members without a password confirm with a fresh emailed code instead of a password. Today deletion asks for a password, which a code-only member would not have.
8. Sign-up tracking fires once when a new member's first code is accepted, never on a returning sign-in.
9. Tests and checks, then update the saved project notes and wording rule.

## Checks before I call it done

- Automated tests for: code accepted, wrong or expired code, resend cooldown, single submit on a complete code, password sign-in still works, profile answers and starter draft survive, no chat text in the web address.
- Pop-up and page checked at 320, 390, 430 and desktop.
- These run against stand-in responses, so no real email is sent and no account is created or deleted.

## Needs you

- Supabase settings I cannot see from here: the code length (six digits expected), how long a code lasts, and the hourly limit on sign-in emails. Every sign-in now sends an email, so that limit may need raising before a campaign.
- One real test on your phone after it is built: a new sign-up with a code, a returning sign-in with a code, and both inside Instagram's browser on iPhone and Android.
- Nothing is published until you say so.

## Trade-offs

- Sign-in depends on email arriving quickly; a member without a password needs their inbox on each new device.
- More sign-in emails are sent than today.

## Technical details

- `AuthContext.tsx`: add `sendEmailCode(email)` using `signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } })` and `verifyEmailCode(email, token)` using `verifyOtp({ type: 'email' })`. Keep `signIn`, `signUp`, `resetPassword`. Map the existing `SIGNUP_CAP_REACHED` error the same way as `signUp` does.
- `SignUpModal.tsx` and `Auth.tsx`: replace the reveal-password-on-`@` sign-up step with the code step, sharing one small code-entry component built on the existing `src/components/ui/input-otp.tsx` (`autoComplete="one-time-code"`, `inputMode="numeric"`, single-flight guard on auto-submit). Sign-in mode keeps the password form behind "use a password instead" with `autocomplete="username"` / `current-password`.
- `send-auth-email`: the `magiclink` and `signup` templates already receive and print `token`; reorder so the code leads. No change to the hook, sender address or secrets.
- `AccountSecurity.tsx`: when the member has no password, "set a password" calls `updateUser({ password })` after a fresh code check; the existing change-password path is unchanged. Whether a member has a password is not readable from the browser, so this needs either a small server check or a profile flag set when a password is first saved; decided during the build, with no change to existing rows' access rules.
- `delete-account`: accept either the current password recheck or a just-verified emailed code; all other steps unchanged.
- Guest profile carryover and the starter draft already run on session start (`AuthCallback.tsx`, `guestProfile.ts`), so the code path reuses them on the same device.
- No new dependencies, no new tables for codes, no change to Supabase email or security configuration from code.

# Kai: read the saved profile answers itself, every time

## Where things stand

- Your most recent message to Kai (1:21 pm) did carry your profile answers. The earlier "nothing yet" reply happened because that message left before your answers had loaded; the chat now waits for them.
- The weak point is still there in principle: Kai only knows your answers if your browser hands them over with each message. If the browser has them late, stale or not at all, Kai gets less than you saved.
- The honest "yes, i can read your profile" answer passed all four of its new test cases. The second test run is still finishing.

## What changes

1. **Kai reads your answers directly from where they are saved.** For every message, Kai's side looks up your saved answers and the selected partner's saved answers itself, instead of relying on what the browser sends. Loading delays, old cached copies and a second device can no longer leave Kai without them.
   - The browser only says which partner is selected. Kai's side checks that partner belongs to you and reads nothing about any other partner.
   - If the lookup ever fails, Kai falls back to what the browser sent, so chat never breaks.
   - Applies to your preview first. Members follow when the preview goes to everyone; until then they keep today's Kai, with the new wait-for-answers fix.

2. **Proof on every reply, without exposing answers.** Kai's log records how many saved answers it had for you and for the partner on each message (counts only, never the answers), so "did Kai have my profile?" can be checked in seconds.

3. **Finish the honest-answer update.** When the run that is still going completes, your preview is switched to the version that says yes when asked whether it can read your profile, provided no safety reply changed and no clean case broke a rule. If it falls short, you see the results first.

4. **Custom feedback check in your signed-in chat.** I send three messages whose best answer depends on your saved answers (for example what to ask cam for, how to raise something with cam, what you know about us) and confirm each reply reflects them.

## Worth knowing

Kai can only tailor to what is filled in. Your own profile has 9 answers and cam's has 12. Your side has no answer yet for how you handle conflict or how long you have been together, so advice on those leans on cam's answers and what you say in chat.

## Not in this plan

- The open slips already listed (controlling-partner script, three wording slips).
- Separate memories per partner.
- Changing what members on today's Kai get when they ask "what do you know about me".

## Technical details

- Confirmed: no edge function reads `user_profiles` today; `anthropic-chat` uses `profileFacts` from the request body only.
- Move the pure mapping (`PersonContextBuilder.buildPersonContext` inputs to `buildProfileFacts` output) into `supabase/functions/_shared/profileFacts.ts`; `src/utils/profileFacts.ts` re-exports it so browser, server and evals share one implementation (keeps the AGENTS.md rule).
- In `anthropic-chat`, on the candidate path after auth: read `user_profiles` with the caller's own client (RLS scoped to `auth.uid()`), personal row plus the partner row matching a validated `partnerProfileId` from the body (must match `partner_profile_id` on one of the caller's rows; otherwise ignored). Build facts server-side; fall back to body `profileFacts` only on read error.
- Client sends `partnerProfileId` (active partner) with each message.
- Log `[KAI FACTS] you=<n> partner=<n> source=server|browser`.
- Tests: mapper parity between old client output and new shared module on the trace fixture; partner id not owned by caller yields no partner facts; fallback path.
- Deploy `anthropic-chat`; apply the honest-answer prompt (`evals/results/profile-honesty-2026-12-11-kaiPrompt.ts.txt`) only if the gate passes.

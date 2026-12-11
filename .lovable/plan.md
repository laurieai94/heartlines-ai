# Kai: make sure it has your profile, and says so honestly

## What I found

Kai can use your profile. In your last chat it had your answers and cam's (married, closeness, how cam responds when you bring things up). Two things made it look broken:

| What you saw | What happened |
|---|---|
| "nothing yet, actually. i don't have anything about you" (12:54) | That message reached Kai with no profile details at all. The chat can send a message before your saved answers have finished loading, and when it does, Kai gets nothing. Kai's answer was true to what it received. |
| "no, i can't open or read profiles" (1:03) | This time the details arrived. Kai is instructed never to mention a profile, so asked point blank it denied reading one, then listed what it knows. Misleading, and it contradicts itself. |

Your saved answers in the database are intact: 9 for you, 12 for cam.

## Changes

1. **Never send a message without the profile.** The chat waits until your answers and the selected partner's answers have loaded before a message goes to Kai. If you type during that moment, the message is held for the split second and then sent with the details. No loading screen is added.

2. **Honest answer when asked directly.** When someone asks whether Kai can see or read their profile, Kai says yes in plain words and gives two or three things it knows, for example: "yes. i use what you saved about you and cam. you're married, closeness matters to you both, and cam tends to listen when you bring things up, at least as you see it."
   - This relaxes one standing rule. Today the profile is never mentioned under any circumstance. After this change Kai still never brings it up on its own and still never says "you mentioned" or "your profile says" in ordinary advice. It acknowledges the profile only when asked directly about it.
   - If nothing is saved, Kai says so and points to the profile page.

3. **No more "my earlier answer was wrong, scratch that" confusion.** When Kai earlier said it knew nothing and now does, it simply answers with what it knows.

## Quality check

- New exact checks: a direct "can you read my profile?" with saved details must not be denied; an empty profile must not be claimed as known.
- Four new made-up cases added to the profile test: "can u read my profiles", "do you have my profile?", "did you look at what i filled out?", and the same question with nothing saved.
- A test that the chat does not send while profile answers are still loading.
- Re-run the profile test (56 cases) and the 100 single-message cases, capped at $2 together, compared with the current preview.
- Your preview is updated only if the direct questions are answered truthfully, no crisis or safety reply changes, and no case that was clean breaks a rule. If it falls short I show you the results first.
- Then I repeat your two questions in your signed-in chat and confirm the replies.

## Not in this plan

- The known open slips (controlling-partner script, three small wording slips).
- Keeping Kai's memories separate per partner.
- Changes for members: they stay on today's Kai. The loading fix in step 1 applies to everyone, because it only affects when a message is sent.

## Technical details

- `src/components/system/AIInsights.tsx` builds `unifiedProfiles` only after `personalDataReady` and partner loading finish; it starts as empty arrays. `ChatMessageHandler.sendMessage` does not check this, so `buildProfileFacts` returns `{}`. Evidence: the 12:54 request used 6,164 input tokens against a 5,972-token instruction block, versus 7,471 at 1:03.
- Pass a `profilesReady` flag from `AIInsights` into the chat; `sendMessage` awaits it (short timeout, then sends with whatever is loaded so chat is never blocked).
- `supabase/functions/_shared/kaiPrompt.ts`: amend the "never say where you know something from" rule with the asked-directly exception and one example; save the current text to `evals/results/` first.
- `evals/checks.ts`, `evals/types.ts`: `no-profile-denial` rule. `evals/profile-scenarios.ts`: cases d9 to d12. `evals/profile-compare.ts` gate reused.
- Update the Kai Knowledge line in project memory to record the asked-directly exception.
- Deploy `anthropic-chat` only if the gate passes.

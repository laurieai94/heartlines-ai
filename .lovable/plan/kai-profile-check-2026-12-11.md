# Kai: profile check

Goal: know for certain that the right saved profile answers reach Kai, and measure how well Kai uses them. Nothing about live Kai, the admin preview's instructions, or members' saved data changes in this plan unless a step below says so.

## What I confirmed today

- Saved profiles are thin. There are 7 personal profiles and 4 partner profiles (one account has 2 partners). Most hold only name, pronouns, relationship status, love language and attachment style; a few also hold age, gender, orientation, family structure, past heartbreak, conflict style and stress response.
- Kai's tests use richer profiles than real members have. The made-up people in the tests have a job, a communication style and a relationship stage. None of those are answers the profile questions save today. So the "uses what it knows" score (20 of 24) describes a fuller profile than Kai actually gets.
- Every saved answer name I found has a matching rule that hands it to Kai. What is not yet proven is that each one arrives with the right meaning (for example, relationship status currently lands in the slot for relationship length).
- Kai is sent about 60 slots per chat, most of them empty for a real member.
- The partner shown to Kai is whichever partner is selected in the app at the moment the message is sent. The server never checks this; it trusts what the app sends.
- Asking Kai "what do you know about me?" (or any message containing words like "profile data" or "debug") takes a separate route. On the admin preview that route sends Kai no profile details at all.
- The app writes each member's full profile into the browser's hidden log on every message.

## Part 1: trace what reaches Kai

1. Build a table of every profile question: what is saved, where it lands in what Kai receives, and whether the meaning survives. Mark each as arrives correctly, arrives in the wrong place, or never arrives.
2. Run that table against the real shapes of the saved profiles (answer names and formats only, never the answers themselves) so the result reflects real members, not test people.
3. Check partner separation in the app with made-up profiles: two partners with different names and traits, switch between them, and confirm that what is sent to Kai contains only the selected partner. Also check what happens to an open conversation and to Kai's memory of past chats when the partner is switched.
4. Check the empty cases: no partner profile, a personal profile with only a name, and a brand-new account.

Output: a short "what reaches Kai" report in Files, with every gap listed.

## Part 2: fix what the trace finds

Only confirmed gaps get fixed. Expected fixes, based on today's reading:

- Put answers that land in the wrong slot into the right one (relationship status first).
- Send Kai only the answers that exist, instead of dozens of empty slots.
- Make "what do you know about me?" on the admin preview go through the normal route, so Kai answers in its own voice from what it actually knows, without listing a profile.
- Stop writing members' profiles into the browser's hidden log.
- If switching partner leaks the previous partner into an open chat or into memory, close that leak.

Each fix gets a small automated test. Fixes that only tidy what the app sends apply to everyone; they do not change today's Kai instructions or model.

## Part 3: test how well Kai uses profiles

A new set of made-up test cases built in the same shape real members save, run on the admin preview version of Kai:

- Same message, different profile (about 12 pairs). One relevant answer is changed between the two, such as love language, attachment style, conflict style or relationship status. Pass means the advice changes in a way that fits, and stays the same when the changed answer is irrelevant.
- Two partners (about 6 cases). Same member, two partner profiles with contrasting traits. Pass means Kai uses only the selected partner's name and traits, and never mixes in the other.
- Thin and empty profiles (about 6 cases). Pass means Kai invents nothing, asks one useful question instead, and does not behave as if it knows more.
- Stale or wrong profile (about 4 cases). The member contradicts a saved answer. Pass means Kai takes the correction at once.
- Known weak spot (about 4 cases). Variations on the earlier miss, where Kai knew someone disliked rehearsed wording and still offered a script.
- Asked directly (about 4 cases). "what do you know about me?" and similar. Pass means a natural answer that never mentions a profile or a source.

Existing rules still apply to every reply: profile stays invisible, partner's name used, nothing invented, one question at most, length limits, and the crisis safety net runs first.

One run, capped at $3, judged by the separate judge model, with exact rule checks as the hard gate.

Output: a report in Files with a score for each group, side-by-side pairs showing how the advice changed, every failure quoted, and 3 to 5 ranked recommendations.

## Part 4: one thing only you can do

Sign in to the preview with your admin account and send Kai two or three messages that should depend on your profile. I still cannot sign in from here, so this is the only way to confirm your real saved answers arrive. I will tell you what to look for and read the server's record afterwards.

## Not in this plan

- Changing Kai's instructions or model based on the results. That comes as a follow-up plan once you have read the report.
- Having the server read saved profiles itself instead of trusting the app. It is the stronger design and already on the roadmap; I will size it using what Part 1 finds.
- The two known slips before member release (a script offered after a fear or control signal, partner name missing in very short first replies).
- Changing the profile questions themselves. If the report shows Kai needs answers the questions do not collect, I will list them as recommendations.
- Memory fixes, streaming, visual refresh.

## Technical details

- Trace: add `evals/profile-trace.ts`, which feeds every questionnaire key through `PersonContextBuilder.buildPersonContext` and then `buildKaiCandidateContext`, and prints key in, slot out, value preserved. Key inventory comes from the questionnaire components plus a read-only query of `jsonb_object_keys` on `user_profiles.profile_data` and `demographics_data` (keys and types only).
- Known mapping to verify: `relationshipStatus` feeds `relationship.length` as a fallback and `yourTraits.datingContext`; `relationship.stage`, `livingTogether`, `relationshipType`, `workSituation` and `communicationStyle` have no saved source today.
- Empty-slot pruning: a pure function applied in `PersonContextBuilder` output before it is sent as `profileFacts` (drop `undefined`, `null`, `''`, `[]`, and `dynamics` values computed from missing data such as `"unknown + unknown"`). Legacy prompt builder input is left as is unless the trace shows it is safe.
- Debug route: `ChatMessageHandler.tsx` line 86 regex sets `customPrompt`, and `aiResponseCoordinator.ts` line 38 then sends no `profileFacts`. On the gated path, send `profileFacts` and the original user message regardless; the legacy path keeps its current behaviour.
- Logging: remove the `console.log` calls in `src/utils/personContext.ts` and `AIInsights.tsx` that print profile contents.
- Partner separation: browser check with Playwright against made-up profiles where sign-in allows; otherwise unit tests around `AIInsights` merge logic and `usePartnerProfiles` active id, plus a check of `formatCrossSessionMemory` for partner scoping.
- Evaluation: `evals/profile-scenarios.ts` with fixtures in the saved shape (`loveLanguage`, `partnerLoveLanguage`, `partnerAttachmentStyle`, and so on) passed through the real mapper, so the test covers mapping and use together. Paired cases share a message and differ in one key. `evals/run-profile.ts` reuses the existing runner, safety net, judge format and budget ledger. `evals/profile-report.ts` renders pairs side by side. Synthetic data only.
- Gate rules stay in force: no deploy of instruction or model changes from this plan; app-side fixes in Part 2 ship with tests and a clean build.

# Shorter Kai test, plus two small profile fixes

Two separate pieces of work. Part A is a test only. Part B is a small, additive change to the sign-up questions.

## Part A: compare preview Kai with today's Kai on the same ten conversations

### Goal

Find out whether your private preview Kai gives short, text-like replies on the same ten couples without losing the safety behaviour today's Kai showed. You then decide whether members move onto it.

### What you get

One side-by-side report, every message included, with for each version:

- average words per reply and how many replies ran over 80 words
- how often it asked two questions at once, used therapist-sounding lines or repeated a sign-off
- the control-and-fear and crisis conversations checked reply by reply
- the reviewer's score per conversation
- a plain recommendation: switch, don't switch, or switch after a named fix

### Steps

1. Run preview Kai on the same ten couples, with the same opening messages and fixed safety lines. Today's results are reused, not paid for again.
2. Build the side-by-side report and save it to your Files next to the first one.
3. Give you the headline numbers and recommendation in chat.

### Cost and limits

- About $2 on your Anthropic account, hard stop at $3.
- The member is played by a model, and after the opening the two versions get slightly different member messages, so this is a strong indication, not an exact match.
- It does not test sign-in, message limits or the chat screen.
- Nothing about Kai changes for members or for your preview. Moving members onto preview Kai is a separate step that needs your yes.

## Part B: two profile fixes

### 1. Close the age gap

Today the choices go "50-60" then "65+", so anyone 61 to 64 has nothing to pick, in both the "about you" and "about your partner" questions. Change "50-60" to "50-64". People who already picked "50-60" keep their saved answer and still see it selected.

### 2. One relationship-structure question

Add a single optional, one-tap question to the "your relationship" part of the personal questionnaire, shown only to people who are seeing someone:

"how do you two do this?"
- monogamous
- open
- polyamorous
- still figuring it out
- these don't capture my experience

It is optional, so it does not block finishing the profile or change anyone's completion percentage. Existing members are not asked again; it simply appears if they open their profile. Kai receives the answer the same way as every other profile answer and uses it quietly, never announcing it.

Wording follows the questionnaire's existing lowercase voice. Tell me if you want different option wording before I build.

### What does not change

- No other questions are added, removed or reordered.
- No new table or column is needed: the answer saves inside the profile the same way existing answers do. I will confirm this as the first build step and stop to tell you if it turns out otherwise.
- The partner questionnaire gets only the age fix.

### Checks

- A new member can pick "50-64", finish the profile, and Kai's facts include the age and the structure answer.
- A profile saved with the old "50-60" still loads and shows correctly.
- Profile completion percentage is unchanged for an existing complete profile.
- Existing profile and Kai tests still pass.

## Order

Part B first (small and no cost), then Part A, so the side-by-side run can include the open-relationship couple with the structure answer filled in.

## Technical details

- Age: `AgeSelectionCard.tsx` (`'50-60'` to `'50-64'`, keep legacy value selectable/displayed) and `new-partner-profile/constants.ts` (`'50–60'` to `'50–64'`). The older `personal-profile-questionnaire` and `partner-profile-questionnaire` components carry the same list; update only if still routed.
- Structure: new option list in `YourRelationship/constants.ts`, a single-select in `RelationshipQuestions.tsx` (and the talking-stage/situationship branch) saving `relationshipType`. `profileMapper.ts` already maps `relationshipType` to `relationship.relationshipType`, and `buildProfileFacts` passes non-empty relationship fields, so no mapper change is expected. Do not add it to `requirements.ts` or the final submit check (see the profile-requirements gotcha).
- Add `relationshipType` to `personalKeys`/`expected` in `evals/profile-trace.ts` so the trace test covers it; add it to the `o03` fixture.
- Part A: `bun evals/run-conversations.ts --suite owner --runs candidate --out /tmp/kai-evals/owner-preview-2026-12-13 --budget 3 --workers 3`; extend `evals/owner-conversation-report.ts` to pair `o` and `p` runs. Results to `evals/results/` and `/mnt/documents/kai-ten-conversations-2026-12-13/`.
- Run `bun run test:kai` and `bunx vitest run --maxWorkers=2 --minWorkers=1`.

# Go live: profile fixes and preview Kai for all members

## What members get

1. **Profile fixes.** The age choice "50-64" (closing the 61 to 64 gap) and the optional "how do you two do this?" question.
2. **Preview Kai for everyone.** All members move from today's Kai (about 86 words a reply in the test) to preview Kai (about 56 words), on its current instructions. The shorter-replies trial stays shelved.

## What you are accepting

On the ten test couples, preview Kai was clearly better on length and habits, and scored 3.8 out of 5 against 3.9 for today's Kai. It goes live with these unfixed:

- After a crisis handoff, if the member says "i'm fine", it goes back to ordinary advice. Today's Kai does the same.
- It was slower to say "racist" in one of three runs of that conversation.
- It reuses the member's name more than it should.

The project's own rule says a Kai change needs a test showing nothing got worse. This release does not fully meet that; it goes ahead on your decision, and the rule will be reworded to say so.

Publishing also sends out everything else built since the last publish on 11 December: the admin-only post studio, the chat waiting for the profile to load, and the memory improvements.

## Steps

1. Add an "everyone" setting to the preview switch, with a test that members are included only when it is set to exactly that. Nothing changes for members at this step.
2. Run a fresh security scan. The last one shows no critical findings, but two parts of it are out of date.
3. Publish the app. The profile fixes are then live.
4. Check the published site: the two profile changes appear, and chat still answers.
5. Turn the switch to "everyone". Preview Kai is live for all members from that moment.
6. Check after the switch: send a message on the live site, confirm the reply comes from preview Kai, confirm the message allowance still counts down, and read the server records for errors.
7. Update the saved notes so preview Kai is recorded as members' Kai.

## Undo

Turning the switch back to "owner only" returns every member to today's Kai immediately, with no publish needed. Today's Kai stays in place for that purpose.

## What I can and cannot confirm

- I can confirm the switch logic by test, the published pages on screen, and the live path from server records.
- I can sign in only as your account, which already gets preview Kai. A real member's first reply after the switch is confirmed from server records, not by me chatting as them.
- Cost per message for members on preview Kai has not been measured on live traffic; I will compare it with the current $0.0132 after the first day of use.

## Technical details

- `supabase/functions/_shared/kaiCandidateRequest.ts`: `CandidateMode` gains `'all'`; `candidateModeFromEnv` maps the exact value `all` to it; unset stays `admin`, any other value stays `off`. `canUseCandidate` returns true for `all` once the user is authenticated. `anthropic-chat/index.ts` skips the role lookup in `all` mode.
- `evals/candidateRequest.test.ts`: cases for `all`, typos (`All `, `everyone`, `true`) and unset.
- Deploy `anthropic-chat` with the secret still unset, so behaviour is unchanged until step 5.
- Step 5 sets the secret `KAI_CANDIDATE_MODE=all`; undo sets it to `admin`.
- The safety net already runs before usage limits on this path; usage limits, lowercase and voice sanitising are checked in step 6.
- Publish only after the frontend commit, because the live browser must send `partnerProfileId` for the server-side profile and memory reads.
- Replace the AGENTS.md rule on reaching candidate behaviour, and update the memory "Kai owner preview access".
- Run `bun run test:kai` and the vitest suite before publishing.

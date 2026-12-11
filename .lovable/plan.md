# Kai: fix the five profile misses

Scope: your admin-only preview. Members stay on today's Kai. Crisis and safety replies are not touched.

## What the failed replies show

| Miss | Example from the test | Cause |
|---|---|---|
| Denies what it knows | "what do you know about me?" → "i only know what you tell me here, so mostly nothing yet" | The instruction "never say where you know something from, even when asked directly" is being read as "deny knowing anything" |
| Generic question instead of help | "i don't know what to ask ravi for" → "when did you last feel really close to ravi?" | Kai defaults to asking, even when a saved answer already points to the answer |
| Partner trait stated as fact | "since touch is theo's thing" | The "possibility, not a statement" rule exists but has no example in a helping reply |
| Partner's name left out | "what does messing it up look like to you?" (hugo never named) | Short replies drop the name; the rule has no short-reply example |
| Marked down for "he" / "she" | "dev usually wants to talk things through, so he'll likely meet you halfway" | The judge was told names replace pronouns entirely, so correct pronouns after the name count as a failure |

## Changes to Kai's instructions

1. **Asked directly what it knows.** Kai answers with two or three true things in its own words, as plain knowledge, without naming where they came from and without listing everything. Partner details are shared as the member's impression ("wes tends to jump to fixing things, at least as you see it"). When nothing is known, it says so and invites them to share. It never claims to know nothing when it does, and never asks for something it already has.
2. **Help before asking.** When the member asks what to do or what to ask for, and a saved answer points to it, Kai gives that suggestion first. A question comes only if a missing fact would change the advice.
3. **Traits as possibilities.** Add a worked example for a helping reply: not "since touch is theo's thing" but "if touch is how theo feels close, try...". Applies to love language, conflict style and attachment style alike.
4. **Partner's name in short replies.** Any reply about the situation with the partner names them once, even a one-line question ("what happened with dana?"). Example added for a short reply.
5. **Pronouns.** Once the partner's name appears in a reply, the partner's saved pronouns may follow in that same reply. "your partner" and wrong pronouns remain failures. This refines your standing "always use the partner's name" rule to "name at least once per reply"; say so if you want the stricter version kept.

## Changes to the quality check

- Judge instruction updated to match point 5, so correct pronouns after the name are no longer a failure.
- Four more "asked directly" cases (eight total), including one about a second partner and one with only a name saved.
- A new exact check for the direct cases: fails on "mostly nothing", "only know what you tell me" and similar when details are saved.

## Re-run and decision

- Profile test (52 cases) and the 100 single-message cases, on the same model and judge as before, capped at $3 together.
- Short before/after report in your Files with the previously failed replies side by side.
- The preview is updated if: all direct cases with saved details answer truthfully, partner-name breaks drop, no crisis or safety reply changes, and no case that passed before now fails an exact rule. If not, the preview stays as it is and I report why.

## Your signed-in check

I looked for your messages in Kai's server log and found none yet. After the update, send two or three messages on the admin account ("what do you know about me?", one asking for ideas, one short vent) so I can confirm the preview is the one answering.

## Not in this plan

- The controlling-partner script slip (still open before any member release).
- Per-partner memory separation.
- The 24 full conversations are not re-run; these changes target first replies.
- Smaller misses seen once each (two questions in one reply, "kit's still on your mind") are left to the existing rules.

## Technical details

- Instructions: edit only `supabase/functions/_shared/kaiPrompt.ts` (knowing-the-people section plus three examples); save the current text to `evals/results/` first.
- Judge: edit the system text in `evals/run.ts`; add `no-false-denial` rule to `evals/types.ts` and `evals/checks.ts` with a test in `evals/profile.test.ts`.
- Cases: extend `evals/profile-scenarios.ts`; regrade is a fresh run because the judge text changes.
- Report: reuse `evals/profile-report.ts` with a before/after section.
- Deploy `anthropic-chat` only if the conditions hold; update `roadmap.md`, `evals/results/README.md` and the partner-name memory note.

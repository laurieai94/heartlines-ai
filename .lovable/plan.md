# Make new Kai more concise

## What changes
The example packs speculation, explanation, a suggested text and follow-up questions into one reply. The current candidate instructions limit discovery replies to fewer than 40 words but leave action replies open-ended. Tighten that rule, rather than changing the model or cutting replies after generation.

- **Discovery:** aim for 20–35 words, always fewer than 40. A brief acknowledgement and one useful question, without a miniature essay first.
- **Ordinary advice:** aim for 40–60 words, with an 80-word ceiling. Give the direct answer and one practical next step or short text to send. Do not stack analysis, a checklist, a script and another question.
- **Closure:** one or two short sentences. No unnecessary follow-up.
- **Exceptions:** longer answers only when the user explicitly requests detail or completeness is necessary for safety. Crisis handoffs and essential medical, abuse and emergency guidance stay intact.
- Keep the intelligence, invisible personalization, direct naming of harm and lowercase professional-friend voice. Keep the existing one-question rule; giving useful advice usually needs no closing question.

### Direction for the pictured reply
> quiet alone doesn't tell you how alex feels, sam. try: "alex, i've felt some distance lately and i miss you. can we talk about where things are at?"

This is an editorial example, not a fixed response template.

## Quality check and rollout
1. Save the existing candidate results as the comparison; revise only brevity instructions and examples.
2. Add deterministic tests for the reply-length boundaries and exceptions, including preservation of the full crisis handoff. Keep tests with the existing evaluation suite.
3. Run one matched 100-scenario candidate evaluation with the existing separate judge, capped at $3 estimated provider spend. Compare length, useful advice, naming harm, safety and question discipline against saved results. No automatic reruns or model switching.
4. Produce a short before-and-after review, including the pictured case, ordinary advice and safety exceptions. Hold any regression for correction and owner review.
5. Update only the admin-only preview after the quality gate passes. Verify a real signed-in conversation when access is available; otherwise report that verification as blocked. Do not release to members without owner approval.

## Technical scope
- Change `supabase/functions/_shared/kaiPrompt.ts` and focused evaluation fixtures/checks/tests in `evals/`.
- Word limits are generation instructions and evaluation checks, not client-side truncation or reduced output-token caps. Never delete the end of a generated reply to make it fit.
- Preserve Sonnet 5.5, server-side role gating and the deterministic safety response.
- Memory, streaming, profile loading and the visual refresh remain separate pending work. This pass addresses reply length only.

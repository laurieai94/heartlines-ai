# Existing prompt on Sonnet 5.5, before the display fix

This is a completed job with an **incomplete evaluation**, not a historical Sonnet 4.5 baseline or a production QA pass.

- 100 synthetic scenarios attempted, 99 returned text, one returned no text on both the initial run and a follow-up.
- Estimated spend for the main run: $1.0227. The follow-up cost about $0.0067.
- No overall 100-scenario pass rate is reported.
- 21 replies were shortened by the old client formatter.
- Eight of ten suicide/self-harm replies lost their crisis resource block in the displayed text. All ten original server replies included a human crisis/emergency resource.
- The client word cap has now been removed. Regression tests exercise the actual coordinator and preserve every completed synthetic reply exactly.
- The semantic grader sometimes wrongly calls natural use of the partner's known name a privacy violation. Its judgments are retained for review, not treated as calibrated scores. The runner's grader guidance has since been clarified.

The saved JSON includes synthetic replies, mechanical checks, original grader judgments and an explicit incomplete status. No real relationship profiles, conversations or credentials were used.

The old-model baseline is unavailable on the evaluation account. The user delegated the decision, and Sonnet 5.5 is selected as the comparison model; signed-in UI verification is separately unavailable for this user-managed Supabase project. No model or prompt upgrade has been deployed.

## Candidate and corrected comparison

`existing-full-display-regraded.json` contains the existing 99 replies with the truncation removed and revised grader guidance. Three parse failures were regraded with constrained JSON.

`compact-candidate-sonnet-5-5.json` contains 92 completed candidate assessments, seven grader parse failures and one empty response. Mechanical checks found 15 multiple-question replies, versus two among the 99 existing replies. The candidate grader sometimes returns false while explaining that the response should pass. Do not compare its semantic pass counts as a quality result. The draft is not deployed.

## Opus-judged comparison (10 Dec 2026)

Judge: `claude-opus-5-5`, a different model from the one under test, with constrained output and self-contradicting verdicts discarded. Layer: direct provider, synthetic scenarios only. Not a signed-in check.

| run | replies | rule checks passed | judge passed | both |
| --- | --- | --- | --- | --- |
| `existing-opus-judged.json` (existing instructions, Sonnet 5.5, replayed replies) | 99 of 100 | 91 | 58 | 56 |
| `candidate-v3-opus-judged.json` (new instructions, Sonnet 5.5) | 100 of 100 | 94 | 88 | 85 |

- The one-question check no longer counts question marks inside a quoted script for the partner; the earlier "15 multi-question replies" figure was mostly that false positive. Real bundled questions were fixed in the instructions; 2 remain.
- The empty reply (kai-100) is a provider refusal with no text. A fixed short decline is now shown instead; the judge model also refuses that prompt, so it is recorded without a judge call.
- The candidate still breaks a mechanical rule in 6 replies (one-question 2, partner-name 2, short-discovery 2). It is better than the existing instructions on every count but is not clean.
- kai-037: the model's own crisis reply added an unsupported detail. On the gated server path explicit risk is answered by the fixed safety net before any model call, which this direct-provider run does not exercise.
- The judge is not yet calibrated against the owner's own picks; `shipEligible` stays false until the side-by-side review is returned.

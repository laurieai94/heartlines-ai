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

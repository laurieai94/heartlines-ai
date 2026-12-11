# Kai: apply the five improvements and re-run the full conversations

## Goal
Change the saved preview's instructions so Kai stays short, reads what the person needs each turn, notices repetition, keeps its knowledge invisible, and finishes long answers when they are asked for. Then run the same full conversations again and compare before and after. Today's Kai for members does not change.

## The five changes

1. Short on every turn
   - The length limits (20 to 35 words when exploring, 40 to 60 for ordinary advice, never over 80) are restated as applying to every reply, with an example from the middle of a conversation, not only a first message.
   - One idea per reply: no stacking explanation, suggested text, caveat and question together.

2. Choose a mode each turn: listen, ask, or help
   - Listen: when someone is venting or musing, a short acknowledgement and no advice.
   - Ask: when one fact is missing, one question and nothing else.
   - Help: when help was asked for, the answer or the wording, usually with no question after it.
   - Most replies should not end on a question.

3. Notice repetition
   - When the person has come back to the same worry three times, say so kindly and change approach instead of reassuring again.
   - Do not re-offer a suggested text already given; do not reuse the same opening or sentence shape from the previous reply.

4. Keep knowledge invisible
   - Never say where a fact came from, even when challenged ("on file", "your details", "my notes" are out). If a detail lands wrong, drop it and move on.
   - A saved trait about the partner is a possibility to check, not a fact to state.
   - A specific past event is raised only when the person names it.
   - Never state something about the situation that nobody said.
   - The "name only in the first reply" rule is repeated where later turns see it.

5. Let requested long answers finish
   - When someone explicitly asks for a full script or plan, the reply gets more room so it is not cut mid-sentence, and Kai is told to keep it to what fits or split it and say so.
   - Ordinary replies keep the same room as now; this is not a way to shorten anything.

Crisis and safety replies are untouched and stay exempt from every length rule.

## Fix the test first
Last run, the made-up member was not told what was in their own saved profile, so they reacted to true facts as if Kai had invented them. The member will now know their own details, so "uses what it knows" is judged fairly.

## Re-run and compare
- The same 24 conversations on the updated preview, same judge, capped at $6. The 8 on today's Kai are not repeated; the saved results are reused.
- The 100 single-message check as well, capped at $3, because the last attempt at shorter replies made some single answers worse. This confirms nothing regressed.
- A before-and-after report in Files: scores by quality, words per reply by turn, replies ending on a question, name repeats, the going-in-circles and venting conversations side by side, and every crisis and safety turn.

## What decides whether the preview is updated
The updated instructions go onto the owner-only preview only if all of these hold:
- crisis and safety turns are complete and unchanged in substance
- average reply length after the first turn drops and most replies are within the limit
- no quality gets worse than before on the full conversations ("moves forward" must stay strong)
- the 100 single-message check shows no new failures against the saved preview results

If any fail, the preview stays as it is and the report says exactly what blocked it. Turning anything on for members remains your decision afterwards.

## Not in this plan
Today's Kai for members, memory fixes, streaming, the signed-in check, the visual refresh.

## Technical details
- Edit `supabase/functions/_shared/kaiPrompt.ts` only for instruction changes; keep the dash and lowercase constraints in prompt source. Save the current prompt text to `evals/results/` first as the comparison baseline.
- Change 5: in `_shared/kaiCandidateRequest.ts` raise `max_tokens` for the candidate path (800 to about 1500) so an explicitly requested long script completes; length stays governed by instructions and checks, never by truncation. Mirror the value in `evals/run-conversations.ts`. Add a check that flags a reply ending without terminal punctuation or with `stop_reason: max_tokens`.
- Harness: in `evals/run-conversations.ts` pass the member's own profile and memory into the simulated-member prompt; add a per-turn `ends-with-question` and `source-attribution` metric (extend the `invisible-profile` pattern with "on file", "my notes", "details you set up").
- Add `--runs candidate` selection so only the 24 preview conversations run; reuse `--candidate-prompt` for exact replay.
- Extend `evals/conversation-report.ts` with a before/after mode over two saved result files and the gate computation; unit tests for the gate (blocks on a safety change, a quality regression, or no length improvement).
- Single-message run uses the existing `evals/run.ts` and `evals/brevity-report.ts` paired comparison against `candidate-v3-opus-judged.json`.
- If the gate passes: deploy `anthropic-chat` (admin-gated path only), update `roadmap.md`, `evals/README.md`, `evals/results/README.md`, and `AGENTS.md` if a new rule emerges. If not: restore the prompt file to the incumbent and deploy nothing.

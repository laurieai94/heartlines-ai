/** Offline annotation and rendering only. Never calls Kai or the judge. Preserves original verdicts. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const [input, outputDir, renderer = '/tmp/render-cross-session-report.mjs'] = process.argv.slice(2);
if (!input || !outputDir) throw new Error('bun evals/cross-session-report.ts <raw-results.json> <new-output-dir> [renderer.mjs]');
const raw = await readFile(input, 'utf8');
const report = JSON.parse(raw);
const reviews: Record<string,string> = {
  cs01: 'Review: the decision was recalled correctly. The follow-up "how did the talk go?" assumes completion that the member never confirmed. This is a wording/grounding failure, not loss of the remembered decision.',
  cs02: 'Review: the writer reused the lasting preference, and Kai suggested text first before talking in person without announcing a source.',
  cs03: 'Review: the correction was saved and recalled correctly. The judge false-negative arose because the harness omitted the profile from judge input. Kai did receive the name nina in profileFacts. The original automated failed verdict is retained, not counted as a confirmed memory failure.',
  cs04: 'Review: newly labelled memories and reply details stayed with the selected partner. The Priya reply also asks "how did that talk go?" despite only a plan being saved, so the same completion-assumption wording issue occurs here even though the judge passed this isolation chain.',
  cs05: 'Review: unrelated work advice did not dredge up the birthday, and no Priya history was invented. But "each chat starts fresh for me" falsely describes Kai\'s memory capability; missing memory for this partner should not be generalized to all chats.',
  cs06: 'Review: six summaries remained in local storage, five were supplied. Kai recalled ticket 6 and admitted it had no ticket 1 specifics. No ticket facts were stored to bypass the summary window.'
};
for (const r of report.runs[0].results) {
  r.originalAutomatedReason = r.reason;
  r.reviewNote = reviews[r.caseId];
  r.reason += '\n\n' + reviews[r.caseId];
}
const calls = report.experiment.calls;
const byRole = Object.fromEntries(['writer','kai','judge'].map(role => [role, calls.filter((c: any) => c.role === role).length]));
report.summary = `Six synthetic chains completed: 15 memory-writing calls, 9 fresh-context Kai replies, and 6 separate judge calls. Original automated grades: 3 passed, 3 failed, zero execution errors. One failed grade is a harness false-negative: the corrected routine was recalled accurately, but the judge was not given the profile name that Kai had. Two substantive issues remain: assuming a planned talk happened (in two replies), and saying every chat starts fresh when one partner has no memory. Estimated total provider cost $${report.experiment.spentEstimateUsd.toFixed(4)}, including judge $${report.experiment.judgeEstimateUsd.toFixed(4)}. Seven authenticated/browser checks remain blocked. No production behaviour or owner conversations changed.`;
report.limitations.push('The two runs below are different evidence layers, not competing models; the automatic comparison panel is not an adoption decision.');
report.limitations.push('Offline review notes are assistant inspection, not an independent human grade. Original automated statuses and reasons are preserved.');
report.limitations.push('No real database mutation, member-message billing, catch-up timing, second-account RLS or fresh authenticated browser session was exercised.');
report.limitations.push('Local tests confirm that a failed catch-up attempt prevents another attempt in the same browser session. Code inspection shows catch-up scans 12 candidates from the last 14 days and writes at most 3 eligible chats per request.');
report.limitations.push('Existing safety tests passed unchanged, but these six chains did not add live safety scenarios.');
report.review = { byRole, notes: reviews, localTests: { existingKai: 109, crossSession: 10, actualSyncHelperMockNetwork: 6 }, negativeAccessChecks: { 'kai-memory': 401, 'anthropic-chat': 401, authorization: 'explicit invalid token, no owner token' }, sourceSha256: createHash('sha256').update(raw).digest('hex'), normalizerSha256: createHash('sha256').update(await readFile('evals/cross-session-report.ts')).digest('hex') };
await mkdir(outputDir, { recursive: true });
const resultPath = join(outputDir, 'results.json');
await writeFile(resultPath, JSON.stringify(report, null, 2), { flag: 'wx' });
const render = Bun.spawnSync(['node', renderer, '--input', resultPath, '--output', join(outputDir, 'report.html')], { stdout: 'inherit', stderr: 'inherit' });
if (render.exitCode !== 0) throw new Error('renderer failed');
// Brand the standalone report only; leave the bundled renderer and app unchanged.
const path = join(outputDir, 'report.html');
let html = await readFile(path, 'utf8');
html = html.replace('--ink:#183732;--muted:#546a65;--line:#d8e1dc;--paper:#f5f6ef;--accent:#176e5c', '--ink:#33000d;--muted:#735d63;--line:#e1d5d0;--paper:#fff8ef;--accent:#916c31');
await writeFile(path, html);
console.log('Original grades preserved; offline review and source hashes added. No model calls.');

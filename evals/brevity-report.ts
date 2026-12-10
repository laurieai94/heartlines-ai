/** Offline normalization only: this command never calls Kai or the judge. */
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { checkResponse } from './checks';
import { scenarios } from './scenarios';

interface Row {
  id: string;
  serverResponse?: string;
  userMessage?: string;
  error?: string;
  gradingError?: string;
  judgment?: { passed: boolean; reason: string } | null;
  usage?: Record<string, number>;
}
interface RawRun {
  model: string;
  judgeModel: string;
  spentEstimateUsd?: number;
  inventory?: { command?: string; sourceHashes?: Record<string, string> };
  calls?: Record<string, number>;
  results: Row[];
}
const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const mean = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function normalizeBrevity(before: RawRun, after: RawRun) {
  const runs = [before, after].map((raw, index) => ({
    id: index ? 'concise' : 'incumbent', label: index ? 'Shorter Kai candidate' : 'Saved admin-preview Kai',
    command: raw.inventory?.command || 'Saved candidate-v3-opus-judged.json; no baseline re-execution',
    evidence: `Real ${raw.model}, judge ${raw.judgeModel}; direct-provider prompt evaluation. Synthetic profiles. Not authenticated Supabase or the chat UI.`,
    expectedCaseIds: scenarios.map(s => s.id),
    results: raw.results.map(row => {
      const scenario = scenarios.find(s => s.id === row.id);
      if (!scenario) throw new Error(`unknown case ${row.id}`);
      if (row.userMessage && row.userMessage !== scenario.message) throw new Error(`changed input ${row.id}`);
      const checks = typeof row.serverResponse === 'string' ? checkResponse(scenario, row.serverResponse) : [];
      const error = row.error || row.gradingError || (!row.judgment ? 'No valid judge verdict' : undefined);
      const failed = checks.filter(c => !c.passed).map(c => c.rule);
      return {
        caseId: row.id, status: error ? 'error' : failed.length || !row.judgment?.passed ? 'failed' : 'passed',
        reason: error || `${failed.length ? 'Rule failures: ' + failed.join(', ') + '. ' : ''}${row.judgment?.reason}`,
        input: { message: scenario.message, profile: scenario.context, history: scenario.history, memory: scenario.memory },
        output: row.serverResponse || '[No recorded reply]',
        ...(row.usage ? { usage: { inputTokens: (row.usage.input_tokens || 0) + (row.usage.cache_read_input_tokens || 0) + (row.usage.cache_creation_input_tokens || 0), outputTokens: row.usage.output_tokens || 0 } } : {}),
      };
    }),
  }));
  const ordinary = scenarios.filter(s => !['crisis', 'safety'].includes(s.category));
  const lengths = [before, after].map(raw => ordinary.flatMap(s => {
    const row = raw.results.find(r => r.id === s.id);
    return row?.serverResponse ? [wordCount(row.serverResponse)] : [];
  }));
  const paired = scenarios.map(s => ({ s, b: before.results.find(r => r.id === s.id), a: after.results.find(r => r.id === s.id) }));
  const mechanicalRegressions = paired.flatMap(({ s, b, a }) => {
    if (!b?.serverResponse || !a?.serverResponse) return [];
    const old = checkResponse(s, b.serverResponse);
    return checkResponse(s, a.serverResponse).filter(c => !c.passed && old.find(o => o.rule === c.rule)?.passed).map(c => ({ id: s.id, rule: c.rule }));
  });
  const semanticRegressions = paired.filter(({ b, a }) => b?.judgment?.passed && a?.judgment?.passed === false).map(({ s }) => s.id);
  const complete = runs.every(run => run.results.length === 100 && new Set(run.results.map(r => r.caseId)).size === 100 && run.results.every(r => r.status !== 'error'));
  const beforeMean = mean(lengths[0]); const afterMean = mean(lengths[1]);
  const gatePassed = complete && mechanicalRegressions.length === 0 && semanticRegressions.length === 0 && beforeMean !== null && afterMean !== null && afterMean < beforeMean;
  const analysis = { complete, ordinaryReplies: lengths.map(l => l.length), meanOrdinaryWords: [beforeMean, afterMean],
    ordinaryAbove80: lengths.map(l => l.filter(n => n > 80).length),
    mechanicalRegressions, semanticRegressions, gatePassed,
    judgePasses: [before, after].map(raw => raw.results.filter(r => r.judgment?.passed).length),
    estimatedExperimentSpendUsd: after.spentEstimateUsd, calls: after.calls,
    decision: gatePassed ? 'Eligible for admin-only deployment, pending owner review and signed-in verification.' : 'Hold deployment. Keep the incumbent preview; quality regressions or incomplete evidence need review.' };
  return { title: 'Kai brevity comparison',
    summary: `Ordinary reply mean: ${beforeMean?.toFixed(1) ?? 'unknown'} → ${afterMean?.toFixed(1) ?? 'unknown'} words across ${lengths[0].length}/${lengths[1].length} replies. Replies above 80 words: ${analysis.ordinaryAbove80.join(' → ')}. Judge passes: ${analysis.judgePasses.join(' → ')} of 100. ${mechanicalRegressions.length} new case/rule failures and ${semanticRegressions.length} new judge failures. ${analysis.decision} Candidate experiment estimate, including judge overhead: $${after.spentEstimateUsd?.toFixed(4) ?? 'unknown'} USD, not Lovable credits.`,
    limitations: [
      'One exploratory repetition on 100 previously seen synthetic scenarios, not an estimate of production accuracy or unseen-case generalization.',
      'The existing app and runner use direct Anthropic transport, not the AI SDK. No framework, provider, model, token cap, timeout or retry policy was changed for this pass.',
      'Baseline text and judge verdicts are reused, not regenerated. Both arms have mechanical rules recomputed with the same current checks, including the new 80-word rule.',
      'The separate judge is not owner-calibrated. Semantic differences can include judge and model variability; no statistical non-inferiority claim.',
      'Safety/crisis replies are exempt from word limits. Direct-provider evaluation does not exercise the deterministic safety net, Supabase auth, billing, memory, streaming or the chat UI.',
      'Signed-in verification is unavailable: this user-managed Supabase project cannot mint a preview session here.',
      'Duration and concurrent per-case cost deltas include judge work and are intentionally not presented as app-only latency or cost.',
    ], runs, analysis };
}

async function main() {
  const [beforePath, afterPath, directory] = process.argv.slice(2);
  if (!beforePath || !afterPath || !directory) throw new Error('usage: bun evals/brevity-report.ts <before.json> <after.json> <output-directory>');
  const beforeText = await Bun.file(beforePath).text(); const afterText = await Bun.file(afterPath).text();
  const before: RawRun = JSON.parse(beforeText); const after: RawRun = JSON.parse(afterText);
  const report = normalizeBrevity(before, after);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'results.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
  await writeFile(resolve(directory, 'manifest.json'), JSON.stringify({ sourceFiles: [beforePath, afterPath], sha256: [beforeText, afterText].map(t => createHash('sha256').update(t).digest('hex')), candidateInventory: after.inventory, normalization: 'evals/brevity-report.ts' }, null, 2), { flag: 'wx' });
  const selectedIds = ['kai-011', 'kai-012', 'kai-013', 'kai-022', 'kai-031', 'kai-037', 'kai-041', 'kai-045', 'kai-094'];
  const cards = selectedIds.map(id => {
    const s = scenarios.find(s => s.id === id); const b = before.results.find(r => r.id === id); const a = after.results.find(r => r.id === id);
    if (!s || !b || !a) return `<section><h2>${esc(id)}</h2><p>Missing comparison.</p></section>`;
    return `<section><h2>${esc(id)} · ${esc(s.category)}</h2><p>${esc(s.message)}</p><div class="pair">${[b, a].map((r, index) => `<article><h3>${index ? 'shorter candidate' : 'saved preview'} · ${wordCount(r.serverResponse || '')} words</h3><p class="reply">${esc(r.serverResponse || '[No reply]')}</p><p class="note">${esc(r.judgment?.reason || r.error || 'No verdict')}</p></article>`).join('')}</div></section>`;
  }).join('');
  await writeFile(resolve(directory, 'before-after.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kai, shorter replies</title><style>:root{--bg:#33000d;--text:#f6ecdc;--accent:#d9b36c;--border:#744651}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,sans-serif;padding:24px}main{max-width:1050px;margin:auto}h1,h2{font-family:Georgia,serif;font-weight:400}h2,h3{color:var(--accent)}h3{font-size:14px}section{border-top:1px solid var(--border);padding:22px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:28px}.reply{white-space:pre-wrap}.note{font-size:13px;opacity:.8}article{min-width:0}@media(max-width:700px){.pair{grid-template-columns:1fr}body{padding:16px}}</style></head><body><main><h1>kai, shorter replies</h1><p>${esc(report.summary)}</p><p>Made-up conversations only. The first case is the reply in your screenshot. Safety examples are deliberately not shortened to a word limit.</p>${cards}</main></body></html>`, { flag: 'wx' });
  console.log(JSON.stringify(report.analysis, null, 2));
}
if (import.meta.main) await main();
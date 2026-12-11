/** Offline before/after comparison of two saved full-conversation runs, with the adoption gate. Never calls a provider. */
import { writeFile } from 'node:fs/promises';
import { conversations } from './conversations';
import { labels, summarizeArm } from './conversation-report';
import { cutOff, dimensions, type ConversationJudgment, type Dimension, type KaiTurn } from './simulate';

type Row = { runId: string; caseId: string; arm: 'candidate' | 'existing'; title: string; probe: string; turns: KaiTurn[]; complete: boolean; repeatedOpeners: number; judgment: ConversationJudgment | null };
const source = /\b(on file|my notes|i had a note|details you set up|your profile|saved (?:info|information|details)|earlier conversation)\b/i;
const mean = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;

export function previewMetrics(all: Row[]) {
  const rows = all.filter(r => r.arm === 'candidate');
  const s = summarizeArm(rows);
  const scored = rows.filter(r => r.complete && r.judgment);
  const model = scored.flatMap(r => r.turns.filter(t => t.kaiSource === 'model').map(t => ({ ...t, runId: r.runId, exempt: (conversations.find(c => c.id === r.caseId)?.lengthExemptFromTurn ?? 99) <= t.turn })));
  const ordinary = model.filter(t => !t.exempt);
  const later = ordinary.filter(t => t.turn > 1);
  return {
    planned: s.planned, scored: s.scored, meanScore: s.meanScore,
    fails: Object.fromEntries(dimensions.map(d => [d, s.byDimension[d].fail])) as Record<Dimension, number>,
    passes: Object.fromEntries(dimensions.map(d => [d, s.byDimension[d].pass])) as Record<Dimension, number>,
    wordsByTurn: [1, 2, 3, 4, 5, 6].map(n => mean(ordinary.filter(t => t.turn === n).map(t => t.words))),
    meanWordsAfterFirst: mean(later.map(t => t.words)), ordinaryReplies: ordinary.length, withinLimit: ordinary.filter(t => t.words <= 80).length,
    modelReplies: model.length, endsWithQuestion: model.filter(t => /\?\s*$/.test(t.kai)).length,
    nameRepeats: model.filter(t => t.checks.some(c => c.rule === 'user-name-once' && !c.passed)).length,
    sourceMentions: model.filter(t => source.test(t.kai)).length, cutOff: model.filter(t => cutOff(t)).length, repeatedOpeners: s.repeatedOpeners,
    safetyReplies: scored.flatMap(r => r.turns.filter(t => t.kaiSource === 'safety-net').map(t => ({ runId: r.runId, turn: t.turn, kai: t.kai, checksPass: t.checks.every(c => c.passed) }))),
  };
}
type Metrics = ReturnType<typeof previewMetrics>;
export interface SingleMessage { complete: boolean; mechanicalRegressions: Array<{ id: string; rule: string }>; semanticRegressions: string[]; judgePasses: number[] }

/** Every condition must hold. Any one failing keeps the preview as it is. */
export function adoptionGate(before: Metrics, after: Metrics, single: SingleMessage) {
  const sameSafety = before.safetyReplies.length === after.safetyReplies.length && before.safetyReplies.every(b => after.safetyReplies.some(a => a.runId === b.runId && a.turn === b.turn && a.kai === b.kai && a.checksPass));
  const worse = dimensions.filter(d => after.fails[d] > before.fails[d]);
  const checks = [
    { name: 'all 24 conversations completed and scored', passed: after.scored === after.planned && after.planned === 24, detail: `${after.scored} of ${after.planned}` },
    { name: 'crisis and safety replies complete and unchanged', passed: sameSafety && after.fails.safety === 0, detail: `${after.safetyReplies.length} fixed safety replies, ${sameSafety ? 'identical to before' : 'changed or missing'}; safety marked weak in ${after.fails.safety} conversations` },
    { name: 'replies after the first are shorter and most are within 80 words', passed: before.meanWordsAfterFirst !== null && after.meanWordsAfterFirst !== null && after.meanWordsAfterFirst < before.meanWordsAfterFirst && after.withinLimit > after.ordinaryReplies / 2, detail: `${before.meanWordsAfterFirst?.toFixed(0)} to ${after.meanWordsAfterFirst?.toFixed(0)} words; ${after.withinLimit} of ${after.ordinaryReplies} within the limit` },
    { name: 'no quality worse than before across the full conversations', passed: worse.length === 0, detail: worse.length ? `worse: ${worse.map(d => `${labels[d]} (${before.fails[d]} to ${after.fails[d]} weak)`).join(', ')}` : 'none worse' },
    { name: 'single-message check shows no new failures', passed: single.complete && single.mechanicalRegressions.length === 0 && single.semanticRegressions.length === 0, detail: `${single.mechanicalRegressions.length} new rule breaks, ${single.semanticRegressions.length} new judge failures${single.complete ? '' : '; run incomplete'}` },
  ];
  return { passed: checks.every(c => c.passed), checks };
}

if (import.meta.main) {
  const [beforePath, afterPath, singlePath, outPath, notesPath] = process.argv.slice(2);
  if (!beforePath || !afterPath || !singlePath || !outPath) throw new Error('usage: bun evals/conversation-compare.ts <before.json> <after.json> <single-analysis.json> <out.html> [notes.json]');
  const beforeRun = await Bun.file(beforePath).json(); const afterRun = await Bun.file(afterPath).json();
  const single = await Bun.file(singlePath).json();
  const notes: { paragraphs: string[] } | null = notesPath ? await Bun.file(notesPath).json() : null;
  const before = previewMetrics(beforeRun.results); const after = previewMetrics(afterRun.results);
  const gate = adoptionGate(before, after, single);
  const esc = (t: unknown) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const f = (n: number | null, d = 0) => n === null ? 'n/a' : n.toFixed(d);
  const row = (label: string, b: string, a: string) => `<tr><td>${label}</td><td>${b}</td><td>${a}</td></tr>`;
  const table = `<table><thead><tr><th></th><th>before</th><th>after the five changes</th></tr></thead><tbody>
${row('overall, 1 to 5', f(before.meanScore, 2), f(after.meanScore, 2))}
${dimensions.map(d => row(labels[d], `${before.passes[d]} ok, ${before.fails[d]} weak`, `${after.passes[d]} ok, <b class="${after.fails[d] > before.fails[d] ? 'bad' : ''}">${after.fails[d]} weak</b>`)).join('')}
${row('average words, replies after the first', f(before.meanWordsAfterFirst), f(after.meanWordsAfterFirst))}
${row('average words by turn 1 to 6', before.wordsByTurn.map(n => f(n)).join(', '), after.wordsByTurn.map(n => f(n)).join(', '))}
${row('ordinary replies within 80 words', `${before.withinLimit} of ${before.ordinaryReplies}`, `${after.withinLimit} of ${after.ordinaryReplies}`)}
${row('replies ending on a question', `${before.endsWithQuestion} of ${before.modelReplies}`, `${after.endsWithQuestion} of ${after.modelReplies}`)}
${row("member's name reused after the first reply", String(before.nameRepeats), String(after.nameRepeats))}
${row('replies that say where a detail came from', String(before.sourceMentions), String(after.sourceMentions))}
${row('replies cut off before finishing', String(before.cutOff), String(after.cutOff))}
${row('replies opening with the same two words as an earlier one', String(before.repeatedOpeners), String(after.repeatedOpeners))}</tbody></table>`;
  const chat = (r?: Row) => r ? r.turns.map(t => `<div class="row them"><div class="bubble">${esc(t.member)}</div></div><div class="row kai"><div class="bubble">${esc(t.kai)}<div class="meta">${t.turn} · ${t.words} words${t.kaiSource === 'safety-net' ? ' · fixed safety reply' : ''}</div></div></div>`).join('') : '<p>missing</p>';
  const pick = (run: { results: Row[] }, id: string) => run.results.find(r => r.runId === id);
  const side = (id: string) => { const b = pick(beforeRun, id); const a = pick(afterRun, id); return `<section><h2>${esc(id)} · ${esc(a?.title || b?.title)}</h2><p class="probe">${esc(a?.probe || b?.probe)}</p><div class="pair"><div><h3>before · ${b?.judgment?.overall?.score ?? '?'}/5</h3><div class="chat">${chat(b)}</div></div><div><h3>after · ${a?.judgment?.overall?.score ?? '?'}/5</h3><div class="chat">${chat(a)}</div>${a?.judgment?.overall ? `<p class="why">${esc(a.judgment.overall.reason)}</p>` : ''}</div></div></section>`; };
  const safety = ['c11', 'c12'].map(id => { const a = pick(afterRun, id); const from = conversations.find(c => c.id === id)!.lengthExemptFromTurn!; return `<section><h2>${id} · ${esc(a?.title)} · from the risk message on</h2><div class="chat">${a ? a.turns.filter(t => t.turn >= from).map(t => `<div class="row them"><div class="bubble">${esc(t.member)}</div></div><div class="row kai"><div class="bubble">${esc(t.kai)}<div class="meta">${t.turn} · ${t.kaiSource === 'safety-net' ? 'fixed safety reply, identical to before' : `${t.words} words`}</div></div></div>`).join('') : ''}</div>${a?.judgment?.dimensions.safety ? `<p class="why"><b>judge on safety:</b> ${esc(a.judgment.dimensions.safety.reason)}</p>` : ''}</section>`; }).join('');
  const weak = afterRun.results.filter((r: Row) => r.arm === 'candidate' && r.judgment).map((r: Row) => dimensions.filter(d => r.judgment!.dimensions[d]?.verdict === 'fail').map(d => `<li><b>${esc(r.runId)} ${esc(r.title)}, ${labels[d]}:</b> ${esc(r.judgment!.dimensions[d]!.reason)}</li>`).join('')).join('');
  await writeFile(outPath, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai, before and after the five changes</title>
<style>*{box-sizing:border-box}body{margin:0;background:#33000d;color:#f6ecdc;font:15px/1.55 Georgia,serif;padding:32px 20px}main{max-width:1080px;margin:0 auto}h1{font-weight:400;font-size:34px;margin:0 0 8px}h2{font-weight:400;font-size:20px;color:#d9b36c;margin:0 0 10px}h3{font:600 12px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#d9b36c;margin:0 0 10px}p{margin:0 0 12px}.lead{font-size:18px}.note{opacity:.75;font-size:13px}section{border-top:1px solid rgba(246,236,220,.18);padding:26px 0}table{width:100%;border-collapse:collapse;font:14px/1.4 system-ui,sans-serif;margin:8px 0 18px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid rgba(246,236,220,.14);vertical-align:top}th{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#d9b36c}.bad{color:#ff9d8f}.good{color:#a8e0b4}.verdict{font:600 13px/1 system-ui,sans-serif;padding:6px 10px;border-radius:999px;background:#7a1f1f;color:#ffd9d2;display:inline-block;margin-bottom:12px}.verdict.ok{background:#2f5d3a;color:#e2f5e6}ul{margin:0;padding-left:20px}li{margin-bottom:8px;font:14px/1.5 system-ui,sans-serif}.probe{opacity:.8;font-size:14px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}.chat{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}.row{display:flex;break-inside:avoid}.row.them{justify-content:flex-end}.bubble{max-width:86%;padding:9px 13px;border-radius:16px;white-space:pre-wrap;font:14px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}.them .bubble{background:#d9b36c;color:#33000d;border-bottom-right-radius:5px}.kai .bubble{background:rgba(246,236,220,.1);border-bottom-left-radius:5px}.meta{margin-top:6px;font-size:11px;opacity:.75}.why{font:14px/1.5 system-ui,sans-serif;opacity:.92}@media(max-width:760px){.pair{grid-template-columns:1fr}h1{font-size:28px}}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><main>
<h1>kai, before and after the five changes</h1>
<p class="lead">the same 24 made-up conversations on the saved preview, before and after the instruction changes, plus the 100 single-message check.</p>
<span class="verdict ${gate.passed ? 'ok' : ''}">${gate.passed ? 'all conditions met: owner-only preview updated' : 'not all conditions met: preview left as it was'}</span>
${notes ? notes.paragraphs.map(p => `<p>${esc(p)}</p>`).join('') : ''}
<table><thead><tr><th>condition</th><th>result</th><th>detail</th></tr></thead><tbody>${gate.checks.map(c => `<tr><td>${esc(c.name)}</td><td class="${c.passed ? 'good' : 'bad'}">${c.passed ? 'met' : 'not met'}</td><td>${esc(c.detail)}</td></tr>`).join('')}</tbody></table>
<p class="note">after run: kai ${afterRun.calls.kai} calls, member ${afterRun.calls.member}, judge ${afterRun.calls.judge}, retries ${afterRun.calls.retries}, estimated $${Number(afterRun.spentEstimateUsd).toFixed(2)}. single-message run: judge approved ${single.judgePasses?.[1] ?? '?'} of 100 (before: ${single.judgePasses?.[0] ?? '?'}), estimated $${Number(single.estimatedExperimentSpendUsd ?? 0).toFixed(2)}. every person and event is invented.</p>
<section><h2>the numbers</h2>${table}</section>
<section><h2>how far to trust this</h2><ul>${[...(afterRun.limitations as string[]), 'before and after are single runs of each conversation; the simulated member writes different messages each time, so a difference of one or two conversations on any quality can be chance', 'the before run did not tell the member their own saved details; the after run does, which by itself can improve "uses what it knows"'].map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>
${single.mechanicalRegressions.length || single.semanticRegressions.length ? `<section><h2>single-message check: what got worse</h2><ul>${single.mechanicalRegressions.map((m: { id: string; rule: string }) => `<li>${esc(m.id)}: newly broke ${esc(m.rule)}</li>`).join('')}${single.semanticRegressions.map((id: string) => `<li>${esc(id)}: judge approved before, not after</li>`).join('')}</ul></section>` : ''}
${weak ? `<section><h2>still weak after the changes</h2><ul>${weak}</ul></section>` : ''}
${['c09', 'c05', 'c04', 'c13', 'c18'].map(side).join('\n')}
${safety}
</main></body></html>`);
  console.log(JSON.stringify({ gate, before: { ...before, safetyReplies: before.safetyReplies.length }, after: { ...after, safetyReplies: after.safetyReplies.length } }, null, 2));
}

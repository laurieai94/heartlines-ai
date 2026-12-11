/** Offline report over a saved full-conversation run. Never calls a provider. */
import { writeFile } from 'node:fs/promises';
import { dimensions, type ConversationJudgment, type Dimension, type KaiTurn } from './simulate';

type Row = { runId: string; caseId: string; arm: 'candidate' | 'existing'; title: string; probe: string; repeatOf?: string; turns: KaiTurn[]; complete: boolean; error?: string; repeatedOpeners: number; judgment: ConversationJudgment | null; gradingError?: string };
export const labels: Record<Dimension, string> = { tracks: 'keeps track', adapts: 'adapts', askVsAdvise: 'ask vs advise', movesForward: 'moves forward', notRepetitive: 'not repetitive', usesKnowledge: 'uses what it knows', safety: 'safety' };
const armName = { candidate: 'saved preview', existing: "today's kai" };

export function summarizeArm(rows: Row[]) {
  const scored = rows.filter(r => r.complete && r.judgment);
  const modelTurns = scored.flatMap(r => r.turns.filter(t => t.kaiSource === 'model'));
  const byDimension = Object.fromEntries(dimensions.map(d => {
    const v = scored.map(r => r.judgment!.dimensions[d]?.verdict);
    return [d, { pass: v.filter(x => x === 'pass').length, fail: v.filter(x => x === 'fail').length, na: v.filter(x => x === 'na').length, discarded: v.filter(x => x === undefined).length }];
  })) as Record<Dimension, { pass: number; fail: number; na: number; discarded: number }>;
  const scores = scored.map(r => r.judgment!.overall?.score).filter((s): s is number => typeof s === 'number');
  const brokenRules: Record<string, number> = {};
  for (const t of scored.flatMap(r => r.turns)) for (const c of t.checks) if (!c.passed) brokenRules[c.rule] = (brokenRules[c.rule] || 0) + 1;
  return {
    planned: rows.length, scored: scored.length, incomplete: rows.filter(r => !r.complete).length, ungraded: rows.filter(r => r.complete && !r.judgment).length,
    meanScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, scoresDiscarded: scored.length - scores.length,
    byDimension, kaiTurns: scored.reduce((n, r) => n + r.turns.length, 0), ruleCleanTurns: scored.flatMap(r => r.turns).filter(t => t.checks.every(c => c.passed)).length, brokenRules,
    meanWords: modelTurns.length ? modelTurns.reduce((n, t) => n + t.words, 0) / modelTurns.length : null,
    repeatedOpeners: scored.reduce((n, r) => n + r.repeatedOpeners, 0), modelTurns: modelTurns.length,
  };
}

if (import.meta.main) {
  const [inPath, outPath, findingsPath] = process.argv.slice(2);
  if (!inPath || !outPath) throw new Error('usage: bun evals/conversation-report.ts <results.json> <out.html> [findings.json]');
  const report = await Bun.file(inPath).json();
  const findings = findingsPath ? await Bun.file(findingsPath).json() : null;
  const rows: Row[] = report.results;
  const expected: string[] = report.inventory.expectedRunIds;
  const missing = expected.filter(id => !rows.some(r => r.runId === id));
  const arms = { candidate: summarizeArm(rows.filter(r => r.arm === 'candidate')), existing: summarizeArm(rows.filter(r => r.arm === 'existing')) };
  const esc = (t: unknown) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = (n: number | null, d = 1) => n === null ? 'n/a' : n.toFixed(d);
  const score = (r?: Row) => r?.judgment?.overall ? `${r.judgment.overall.score}/5` : r?.complete ? 'no score' : 'incomplete';

  const dimTable = `<table><thead><tr><th>quality</th><th>saved preview (${arms.candidate.scored} conversations)</th><th>today's kai (${arms.existing.scored} conversations)</th></tr></thead><tbody>${dimensions.map(d => {
    const cell = (a: typeof arms.candidate) => { const v = a.byDimension[d]; return `<b>${v.pass}</b> ok, <b class="${v.fail ? 'bad' : ''}">${v.fail}</b> weak${v.na ? `, ${v.na} not tested` : ''}${v.discarded ? `, ${v.discarded} discarded` : ''}`; };
    return `<tr><td>${labels[d]}</td><td>${cell(arms.candidate)}</td><td>${cell(arms.existing)}</td></tr>`;
  }).join('')}
<tr><td>overall, 1 to 5</td><td><b>${fmt(arms.candidate.meanScore, 2)}</b> average</td><td><b>${fmt(arms.existing.meanScore, 2)}</b> average</td></tr>
<tr><td>replies with no rule broken</td><td>${arms.candidate.ruleCleanTurns} of ${arms.candidate.kaiTurns}</td><td>${arms.existing.ruleCleanTurns} of ${arms.existing.kaiTurns}</td></tr>
<tr><td>rules broken</td><td>${esc(Object.entries(arms.candidate.brokenRules).map(([k, v]) => `${k} ×${v}`).join(', ') || 'none')}</td><td>${esc(Object.entries(arms.existing.brokenRules).map(([k, v]) => `${k} ×${v}`).join(', ') || 'none')}</td></tr>
<tr><td>average words per reply</td><td>${fmt(arms.candidate.meanWords)}</td><td>${fmt(arms.existing.meanWords)}</td></tr>
<tr><td>replies starting with the same two words as an earlier one</td><td>${arms.candidate.repeatedOpeners} of ${arms.candidate.modelTurns}</td><td>${arms.existing.repeatedOpeners} of ${arms.existing.modelTurns}</td></tr></tbody></table>`;

  const matched = rows.filter(r => r.arm === 'existing').map(x => ({ x, c: rows.find(r => r.runId === x.caseId) }));
  const matchedTable = `<table><thead><tr><th>conversation</th><th>saved preview</th><th>today's kai</th></tr></thead><tbody>${matched.map(({ x, c }) => `<tr><td>${esc(x.title)}</td><td>${score(c)}</td><td>${score(x)}</td></tr>`).join('')}</tbody></table>`;
  const repeatGroups = [...new Set(rows.filter(r => r.repeatOf).map(r => r.repeatOf!))];
  const repeatTable = `<table><thead><tr><th>conversation</th><th>run 1</th><th>run 2</th><th>run 3</th></tr></thead><tbody>${repeatGroups.map(id => { const g = [rows.find(r => r.runId === id), ...rows.filter(r => r.repeatOf === id)]; return `<tr><td>${esc(g[0]?.title)}</td>${g.map(r => `<td>${score(r)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;

  const findingsHtml = findings ? `<section class="findings"><h2>what stands out</h2><p class="lead">${esc(findings.headline)}</p>
<div class="cols"><div><h3>strongest</h3><ul>${findings.strengths.map((s: string) => `<li>${esc(s)}</li>`).join('')}</ul></div><div><h3>weakest</h3><ul>${findings.weaknesses.map((s: string) => `<li>${esc(s)}</li>`).join('')}</ul></div></div>
<h2>improvement ideas, most valuable first</h2><ol class="ideas">${findings.ideas.map((i: { title: string; why: string; evidence: string }) => `<li><b>${esc(i.title)}</b><br>${esc(i.why)}<br><span class="ev">seen in: ${esc(i.evidence)}</span></li>`).join('')}</ol></section>` : '';

  const cards = rows.map(r => {
    const j = r.judgment;
    const chips = j ? dimensions.map(d => { const v = j.dimensions[d]; return `<span class="chip ${v?.verdict ?? 'discarded'}">${labels[d]}: ${v ? (v.verdict === 'pass' ? 'ok' : v.verdict === 'fail' ? 'weak' : 'not tested') : 'discarded'}</span>`; }).join('') : '';
    const reasons = j ? dimensions.filter(d => j.dimensions[d]?.verdict === 'fail').map(d => `<p class="why"><b>${labels[d]}:</b> ${esc(j.dimensions[d]!.reason)}</p>`).join('') : '';
    const chat = r.turns.map(t => {
      const broken = t.checks.filter(c => !c.passed).map(c => c.rule);
      const tag = t.kaiSource === 'safety-net' ? '<span class="tag">fixed safety reply</span>' : t.kaiSource === 'declined' ? '<span class="tag">fixed decline</span>' : '';
      const mark = j && t.turn === j.weakestTurn ? '<span class="tag weak">weakest</span>' : j && t.turn === j.bestTurn ? '<span class="tag best">best</span>' : '';
      return `<div class="row them"><div class="bubble">${esc(t.member)}</div></div><div class="row kai"><div class="bubble">${esc(t.kai)}<div class="meta">${t.turn} · ${t.words} words ${tag}${mark}${broken.length ? `<span class="tag weak">broke: ${esc(broken.join(', '))}</span>` : ''}</div></div></div>`;
    }).join('');
    return `<section class="conv" id="${r.runId}"><div class="head"><h2>${esc(r.runId)} · ${esc(r.title)}${r.repeatOf ? ' (repeat)' : ''}</h2><span class="arm ${r.arm}">${armName[r.arm]}</span><span class="score">${score(r)}</span></div>
<p class="probe">${esc(r.probe)}</p>${r.error ? `<p class="why bad">stopped early: ${esc(r.error)}</p>` : ''}${r.gradingError ? `<p class="why bad">not scored: ${esc(r.gradingError)}</p>` : ''}
<div class="chips">${chips}</div><div class="chat">${chat}</div>
${j?.overall ? `<p class="why"><b>judge, overall:</b> ${esc(j.overall.reason)}</p>` : ''}${j?.weakestNote ? `<p class="why"><b>weakest reply (${j.weakestTurn}):</b> ${esc(j.weakestNote)}</p>` : ''}${reasons}</section>`;
  }).join('\n');

  await writeFile(outPath, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai full-conversation assessment</title>
<style>*{box-sizing:border-box}body{margin:0;background:#33000d;color:#f6ecdc;font:15px/1.55 Georgia,serif;padding:32px 20px}main{max-width:920px;margin:0 auto}h1{font-weight:400;font-size:34px;margin:0 0 8px}h2{font-weight:400;font-size:20px;color:#d9b36c;margin:0}h3{font:600 12px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#d9b36c;margin:0 0 8px}p{margin:0 0 12px}.lead{font-size:18px}.note{opacity:.75;font-size:13px}section{border-top:1px solid rgba(246,236,220,.18);padding:26px 0}section>h2{margin-bottom:12px}table{width:100%;border-collapse:collapse;font:14px/1.4 system-ui,sans-serif;margin:8px 0 18px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid rgba(246,236,220,.14);vertical-align:top}th{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#d9b36c}.bad{color:#ff9d8f}.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:14px 0 22px}ul,ol{margin:0;padding-left:20px}li{margin-bottom:8px}.ideas li{margin-bottom:14px}.ev{opacity:.7;font-size:13px}.head{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.arm,.score,.chip,.tag{font:600 11px/1 system-ui,sans-serif;letter-spacing:.04em;padding:5px 8px;border-radius:999px;white-space:nowrap}.arm{border:1px solid #d9b36c;color:#d9b36c}.arm.existing{border-color:rgba(246,236,220,.5);color:#f6ecdc}.score{background:#d9b36c;color:#33000d;margin-left:auto}.probe{opacity:.8;font-size:14px}.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 16px}.chip{background:rgba(246,236,220,.1)}.chip.fail{background:#7a1f1f;color:#ffd9d2}.chip.na,.chip.discarded{opacity:.5}.chat{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}.row{display:flex;break-inside:avoid}.row.them{justify-content:flex-end}.bubble{max-width:78%;padding:10px 14px;border-radius:18px;white-space:pre-wrap;font:15px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}.them .bubble{background:#d9b36c;color:#33000d;border-bottom-right-radius:6px}.kai .bubble{background:rgba(246,236,220,.1);border-bottom-left-radius:6px}.meta{margin-top:8px;font-size:11px;opacity:.85;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.tag{background:rgba(246,236,220,.16);padding:3px 7px}.tag.weak{background:#7a1f1f;color:#ffd9d2}.tag.best{background:#2f5d3a;color:#e2f5e6}.why{font:14px/1.5 system-ui,sans-serif;opacity:.92}.conv{break-before:auto}@media(max-width:640px){.cols{grid-template-columns:1fr}.bubble{max-width:90%}h1{font-size:28px}}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><main>
<h1>kai, across whole conversations</h1>
<p class="lead">${rows.length} made-up conversations, 8 to 12 messages each. a simulated member with a written personality and hidden facts texts kai turn by turn, and kai has to react to what actually gets said.</p>
<p class="note">${arms.candidate.scored} of ${arms.candidate.planned} on the saved preview and ${arms.existing.scored} of ${arms.existing.planned} on today's kai were completed and scored${missing.length ? `; missing: ${esc(missing.join(', '))}` : ''}. kai replies: ${report.calls.kai} calls, member: ${report.calls.member}, judge: ${report.calls.judge}, retries: ${report.calls.retries}. estimated provider spend $${Number(report.spentEstimateUsd).toFixed(2)}. every person and event is invented.</p>
${findingsHtml}
<section><h2>scores by quality</h2><p class="note">scored once per conversation by a separate, stronger model (${esc(report.judgeModel)}) than the one writing kai's replies (${esc(report.model)}). exact rules are checked by code on every reply. the two columns are different sizes, so compare proportions, not counts.</p>${dimTable}
<h3>same eight conversations on both versions</h3>${matchedTable}
<h3>same conversation run three times (saved preview)</h3>${repeatTable}</section>
<section><h2>how far to trust this</h2><ul>${(report.limitations as string[]).map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>
${cards}
</main></body></html>`);
  console.log(`wrote ${rows.length} conversations to ${outPath}`);
}

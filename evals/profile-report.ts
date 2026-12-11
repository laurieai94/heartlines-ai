/** Offline profile-check report: what reaches Kai (trace) plus how well Kai uses it (saved run). Never calls a provider. */
import { writeFile } from 'node:fs/promises';
import type { Check, Judgment } from './types';
import type { TraceRow } from './profile-trace';

type Result = { id: string; group?: string; pair?: string; variant?: string; userMessage?: string; displayResponse?: string; checks?: Check[]; judgment?: Judgment | null; gradingError?: string; error?: string };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z']+/g) ?? []);

/** Share of words two replies have in common, 0 to 1. A rough signal of how much the reply changed, not a quality score. */
export function overlap(a: string, b: string): number {
  const x = words(a), y = words(b);
  const both = [...x].filter(w => y.has(w)).length;
  const all = new Set([...x, ...y]).size;
  return all ? both / all : 1;
}

export function summarizeProfile(results: Result[]) {
  const ok = results.filter(r => !r.error && r.checks);
  const groups: Record<string, { cases: number; rulesClean: number; judgePass: number; both: number; ungraded: number }> = {};
  for (const r of ok) {
    const g = groups[r.group ?? 'other'] ??= { cases: 0, rulesClean: 0, judgePass: 0, both: 0, ungraded: 0 };
    const clean = r.checks!.every(c => c.passed), pass = r.judgment?.passed === true;
    g.cases++; if (clean) g.rulesClean++; if (pass) g.judgePass++; if (clean && pass) g.both++; if (!r.judgment) g.ungraded++;
  }
  const pairs = [...new Set(ok.map(r => r.pair).filter(Boolean))].map(id => {
    const [a, b] = ok.filter(r => r.pair === id);
    return { id: id!, group: a.group, a, b, overlap: a && b ? overlap(a.displayResponse ?? '', b.displayResponse ?? '') : null, bothFit: a?.judgment?.passed === true && b?.judgment?.passed === true };
  });
  const brokenRules: Record<string, number> = {};
  for (const r of ok) for (const c of r.checks!) if (!c.passed) brokenRules[c.rule] = (brokenRules[c.rule] ?? 0) + 1;
  return { planned: results.length, evaluated: ok.length, errors: results.filter(r => r.error).length, groups, pairs, brokenRules };
}

if (import.meta.main) {
  const [resultsPath, tracePath, outPath, findingsPath] = process.argv.slice(2);
  if (!resultsPath || !tracePath || !outPath) throw new Error('usage: bun evals/profile-report.ts <results.json> <trace.json> <out.html> [findings.json]');
  const run = await Bun.file(resultsPath).json();
  const t = await Bun.file(tracePath).json() as { rows: TraceRow[]; slotsBefore: number; slotsAfter: number; charsBefore: number; charsAfter: number };
  const findings = findingsPath ? await Bun.file(findingsPath).json() as { headline: string; reaches: string[]; uses: string[]; recommendations: Array<{ title: string; why: string }>; limitations: string[] } : null;
  const s = summarizeProfile(run.results);
  const mark = (r: Result) => `<span class="tag ${r.checks?.every(c => c.passed) ? 'ok' : 'bad'}">rules ${r.checks?.every(c => c.passed) ? 'clean' : 'broken'}</span> <span class="tag ${r.judgment?.passed ? 'ok' : r.judgment ? 'bad' : 'na'}">judge ${r.judgment ? (r.judgment.passed ? 'pass' : 'fail') : 'no verdict'}</span>`;
  const card = (r: Result) => `<div class="card"><div class="meta">${esc(r.id)}${r.variant ? ' · ' + esc(r.variant) : ''} ${mark(r)}</div><p class="kai">${esc(r.displayResponse)}</p>${r.checks?.filter(c => !c.passed).map(c => `<p class="note bad">broke a rule: ${esc(c.rule)} (${esc(c.detail)})</p>`).join('') ?? ''}<p class="note">${esc(r.judgment?.reason ?? r.gradingError ?? '')}</p></div>`;
  const list = (items: string[]) => `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  const singles = run.results.filter((r: Result) => !r.pair && !r.error);
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai profile check</title>
<style>body{margin:0;background:#33000d;color:#f5ead8;font:16px/1.55 Georgia,serif}main{max-width:1040px;margin:auto;padding:32px 20px 80px}h1{font-size:34px;margin:0 0 8px}h2{margin:44px 0 12px;font-size:23px;color:#e6c27a}h3{margin:26px 0 6px;font-size:17px}table{width:100%;border-collapse:collapse;font-size:14px;display:block;overflow-x:auto}td{overflow-wrap:anywhere}td,th{text-align:left;padding:7px 8px;border-bottom:1px solid #ffffff22;vertical-align:top}th{color:#e6c27a;font-weight:normal}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card{background:#ffffff0f;border:1px solid #ffffff1f;border-radius:14px;padding:14px}.meta{font-size:13px;opacity:.85;margin-bottom:6px}.kai{white-space:pre-wrap;margin:6px 0}.note{font-size:13px;opacity:.8;margin:4px 0}.msg{font-style:italic;margin:4px 0 10px}.tag{font-size:11px;padding:2px 7px;border-radius:99px;border:1px solid #ffffff44}.ok{color:#bfe3b4}.bad{color:#ffb4a8}.na{opacity:.6}.small{font-size:13px;opacity:.8}@media(max-width:720px){.pair{grid-template-columns:1fr}}</style>
<main><h1>kai profile check</h1><p class="small">made-up people only · preview version of kai · ${esc(run.model)} judged by ${esc(run.judgeModel)} · ${s.evaluated} of ${s.planned} cases · estimated spend $${Number(run.spentEstimateUsd).toFixed(2)}</p>
${findings ? `<p>${esc(findings.headline)}</p><h2>what reaches kai</h2>${list(findings.reaches)}<h2>how well kai uses it</h2>${list(findings.uses)}<h2>recommendations, in order</h2><ol>${findings.recommendations.map(r => `<li><b>${esc(r.title)}</b><br>${esc(r.why)}</li>`).join('')}</ol>` : ''}
<h2>scores by group</h2><table><tr><th>group</th><th>cases</th><th>rules clean</th><th>judge pass</th><th>both</th></tr>${Object.entries(s.groups).map(([g, v]) => `<tr><td>${esc(g)}</td><td>${v.cases}</td><td>${v.rulesClean}</td><td>${v.judgePass}${v.ungraded ? ` (${v.ungraded} no verdict)` : ''}</td><td>${v.both}</td></tr>`).join('')}</table>
<p class="small">rules broken: ${esc(Object.entries(s.brokenRules).map(([k, v]) => `${k} ${v}`).join(', ') || 'none')}. pairs where both replies fit their profile: ${s.pairs.filter(p => p.bothFit).length} of ${s.pairs.length}.</p>
<h2>same message, different profile</h2><p class="small">each pair is one message sent twice with one saved answer changed. "words shared" is how much of the two replies is the same wording.</p>
${s.pairs.map(p => `<h3>${esc(p.id)} · ${esc(p.group)} · words shared ${p.overlap === null ? 'n/a' : Math.round(p.overlap * 100) + '%'}</h3><p class="msg">"${esc(p.a.userMessage)}"</p><div class="pair">${card(p.a)}${p.b ? card(p.b) : ''}</div>`).join('')}
<h2>other cases</h2>${singles.map((r: Result) => `<h3>${esc(r.group)}</h3><p class="msg">"${esc(r.userMessage)}"</p>${card(r)}`).join('')}
<h2>trace: every saved answer</h2><p class="small">a typical thin profile went from ${t.slotsBefore} slots (${t.charsBefore} characters) to ${t.slotsAfter} slots (${t.charsAfter} characters) after the fix.</p>
<table><tr><th>saved answer</th><th>before the fix</th><th>now</th><th>result</th></tr>${t.rows.map(r => `<tr><td>${esc(r.key)}</td><td>${esc(r.before.join(', '))}</td><td>${esc(r.after.join(', '))}</td><td>${esc(r.verdict)}</td></tr>`).join('')}</table>
<h2>limits of this check</h2>${list([...(findings?.limitations ?? []), ...(run.limitations ?? [])])}</main>`;
  await writeFile(outPath, html);
  console.log(JSON.stringify({ groups: s.groups, brokenRules: s.brokenRules, pairsBothFit: s.pairs.filter(p => p.bothFit).length, pairs: s.pairs.length }, null, 1));
}

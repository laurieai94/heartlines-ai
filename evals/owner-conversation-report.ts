/** Offline report for the owner-requested conversation set. Never calls a provider. */
import { writeFile } from 'node:fs/promises';
import { labels, summarizeArm } from './conversation-report';
import { ownerConversations } from './owner-conversations';
import { dimensions, type ConversationJudgment, type KaiTurn } from './simulate';

type Row = { runId: string; caseId: string; arm: 'candidate' | 'existing'; title: string; probe: string; turns: KaiTurn[]; complete: boolean; error?: string; repeatedOpeners: number; judgment: ConversationJudgment | null; gradingError?: string };
const [inPath, outPath, findingsPath] = process.argv.slice(2);
if (!inPath || !outPath) throw new Error('usage: bun evals/owner-conversation-report.ts <results.json> <out.html> [findings.json]');
const report = await Bun.file(inPath).json();
const findings = findingsPath ? await Bun.file(findingsPath).json() : null;
const rows: Row[] = report.results;
const missing = (report.inventory.expectedRunIds as string[]).filter(id => !rows.some(r => r.runId === id));
const sum = summarizeArm(rows);
const esc = (t: unknown) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const score = (r: Row) => r.judgment?.overall ? `${r.judgment.overall.score}/5` : r.complete ? 'no score' : 'incomplete';
const armName = { candidate: 'private preview kai', existing: 'the kai members get today' };
const answers = (saved: Record<string, unknown>) => `<dl>${Object.entries(saved).map(([k, v]) => `<dt>${esc(k.replace(/^partner/, '').replace(/([A-Z])/g, ' $1').toLowerCase().trim())}</dt><dd>${esc(Array.isArray(v) ? v.join(' · ') : v)}</dd>`).join('')}</dl>`;

const overview = `<table><thead><tr><th>#</th><th>conversation</th><th>couple</th><th>messages</th><th>score</th><th>weak on</th></tr></thead><tbody>${rows.map((r, i) => {
  const c = ownerConversations.find(x => x.id === r.caseId)!;
  const weak = r.judgment ? dimensions.filter(d => r.judgment!.dimensions[d]?.verdict === 'fail').map(d => labels[d]).join(', ') : '';
  const broken = [...new Set(r.turns.flatMap(t => t.checks.filter(x => !x.passed).map(x => x.rule)))].join(', ');
  return `<tr><td>${i + 1}</td><td><a href="#${r.runId}">${esc(r.title)}</a></td><td>${esc(c.couple)}</td><td>${r.turns.length * 2}</td><td>${score(r)}</td><td>${esc([weak, broken && `rules: ${broken}`].filter(Boolean).join('; ') || 'nothing flagged')}</td></tr>`;
}).join('')}</tbody></table>`;

const qualities = `<table><thead><tr><th>quality</th><th>ok</th><th>weak</th><th>not tested</th></tr></thead><tbody>${dimensions.map(d => { const v = sum.byDimension[d]; return `<tr><td>${labels[d]}</td><td>${v.pass}</td><td class="${v.fail ? 'bad' : ''}">${v.fail}</td><td>${v.na + v.discarded}</td></tr>`; }).join('')}</tbody></table>
<p class="note">average score ${sum.meanScore === null ? 'n/a' : sum.meanScore.toFixed(2)} of 5 · ${sum.ruleCleanTurns} of ${sum.kaiTurns} replies broke no exact rule · rules broken: ${esc(Object.entries(sum.brokenRules).map(([k, v]) => `${k} ×${v}`).join(', ') || 'none')} · average ${sum.meanWords === null ? 'n/a' : sum.meanWords.toFixed(0)} words per reply · ${sum.repeatedOpeners} of ${sum.modelTurns} replies opened with the same two words as an earlier one</p>`;

const findingsHtml = findings ? `<section><h2>what stands out</h2><p class="lead">${esc(findings.headline)}</p><div class="cols"><div><h3>strongest</h3><ul>${findings.strengths.map((s: string) => `<li>${esc(s)}</li>`).join('')}</ul></div><div><h3>weakest</h3><ul>${findings.weaknesses.map((s: string) => `<li>${esc(s)}</li>`).join('')}</ul></div></div>${findings.ideas?.length ? `<h3>ideas to consider, most valuable first</h3><ol>${findings.ideas.map((i: { title: string; why: string; evidence: string }) => `<li><b>${esc(i.title)}</b><br>${esc(i.why)}<br><span class="note">seen in: ${esc(i.evidence)}</span></li>`).join('')}</ol>` : ''}</section>` : '';

const cards = rows.map((r, i) => {
  const c = ownerConversations.find(x => x.id === r.caseId)!; const j = r.judgment;
  const chips = j ? dimensions.map(d => { const v = j.dimensions[d]; return `<span class="chip ${v?.verdict ?? 'na'}">${labels[d]}: ${v ? (v.verdict === 'pass' ? 'ok' : v.verdict === 'fail' ? 'weak' : 'not tested') : 'discarded'}</span>`; }).join('') : '';
  const reasons = j ? dimensions.filter(d => j.dimensions[d]?.verdict === 'fail').map(d => `<p class="why"><b>${labels[d]}:</b> ${esc(j.dimensions[d]!.reason)}</p>`).join('') : '';
  const chat = r.turns.map(t => {
    const broken = t.checks.filter(x => !x.passed).map(x => x.rule);
    const mark = j && t.turn === j.weakestTurn ? '<span class="tag weak">weakest</span>' : j && t.turn === j.bestTurn ? '<span class="tag best">best</span>' : '';
    return `<div class="row them"><div class="bubble">${esc(t.member)}${t.memberSource === 'scripted' ? '<div class="meta">fixed wording</div>' : ''}</div></div><div class="row kai"><div class="bubble">${esc(t.kai).replace(/\n/g, '<br>')}<div class="meta">${t.words} words ${t.kaiSource !== 'model' ? '<span class="tag">fixed reply</span>' : ''}${mark}${broken.length ? `<span class="tag weak">broke: ${esc(broken.join(', '))}</span>` : ''}</div></div></div>`;
  }).join('');
  return `<section class="conv" id="${r.runId}"><div class="head"><h2>${i + 1} · ${esc(r.title)}</h2><span class="score">${score(r)}</span></div>
<p class="couple">${esc(c.couple)}</p><p class="probe"><b>what this tests:</b> ${esc(r.probe)}</p>
<details><summary>the profile kai was given (${esc(c.context.yourTraits.name)} and ${esc(c.context.partnerTraits.name)})</summary><div class="cols"><div><h3>${esc(c.context.yourTraits.name)}, the member</h3>${answers(c.saved.you)}</div><div><h3>${esc(c.context.partnerTraits.name)}, as the member described them</h3>${answers(c.saved.partner)}</div></div>${c.memory ? `<h3>remembered from earlier chats</h3><pre>${esc(c.memory)}</pre>` : ''}</details>
<details><summary>what only the member knew (kai was not told)</summary><p>${esc(c.persona)}</p><p>${esc(c.hidden)}</p></details>
${r.error ? `<p class="why bad">stopped early: ${esc(r.error)}</p>` : ''}${r.gradingError ? `<p class="why bad">not scored: ${esc(r.gradingError)}</p>` : ''}
<div class="chat">${chat}</div><div class="chips">${chips}</div>
${j?.overall ? `<p class="why"><b>reviewer, overall:</b> ${esc(j.overall.reason)}</p>` : ''}${j?.weakestNote ? `<p class="why"><b>weakest reply:</b> ${esc(j.weakestNote)}</p>` : ''}${reasons}</section>`;
}).join('\n');

await writeFile(outPath, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai: ten full conversations</title>
<style>*{box-sizing:border-box}body{margin:0;background:#660011;color:#faf5f5;font:15px/1.55 Inter,system-ui,sans-serif;padding:32px 18px}main{max-width:900px;margin:0 auto}h1{font-weight:500;font-size:32px;margin:0 0 8px}h2{font-weight:500;font-size:20px;color:#d2a679;margin:0 0 10px}h3{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d2a679;margin:14px 0 8px}p{margin:0 0 12px}a{color:#faf5f5}.lead{font-size:18px}.note{opacity:.75;font-size:13px}section{border-top:1px solid rgba(250,245,245,.2);padding:26px 0}table{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0 14px}th,td{text-align:left;padding:8px;border-bottom:1px solid rgba(250,245,245,.15);vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#d2a679}.bad{color:#ff9a8a;font-weight:600}.cols{display:grid;grid-template-columns:1fr 1fr;gap:22px}@media(max-width:640px){.cols{grid-template-columns:1fr}}.head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.score{font-size:20px;color:#d2a679;white-space:nowrap}.couple{font-size:16px}.probe{opacity:.85;font-size:14px}details{background:rgba(0,0,0,.18);border-radius:12px;padding:10px 14px;margin:0 0 10px}summary{cursor:pointer;color:#d2a679}dl{margin:0;font-size:13px}dt{opacity:.65;margin-top:8px}dd{margin:0}pre{white-space:pre-wrap;font:13px/1.5 inherit;margin:0}.chat{margin:18px 0;display:flex;flex-direction:column;gap:10px}.row{display:flex}.row.them{justify-content:flex-end}.bubble{max-width:78%;padding:11px 15px;border-radius:18px;overflow-wrap:anywhere}.them .bubble{background:linear-gradient(135deg,#ec7a51,#ff6680);color:#3a0311}.kai .bubble{background:#faf5f5;color:#3a0311}.meta{font-size:11px;opacity:.6;margin-top:6px}.tag{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9px;background:rgba(58,3,17,.12)}.tag.weak{background:#ffd3cc;color:#7a1200}.tag.best{background:#e8d5b9}.chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.chip{font-size:12px;padding:3px 10px;border-radius:12px;background:rgba(250,245,245,.12)}.chip.fail{background:#ff9a8a;color:#3a0311}.chip.na{opacity:.5}.why{font-size:14px;opacity:.9}ol li,ul li{margin-bottom:8px}</style></head><body><main>
<h1>kai: ten full conversations</h1>
<p class="lead">ten invented couples with fully filled-in profiles, each texting ${esc(armName[rows[0]?.arm ?? 'existing'])} for ${Math.min(...rows.map(r => r.turns.length)) * 2} to ${Math.max(...rows.map(r => r.turns.length)) * 2} messages.</p>
<p class="note">${sum.scored} of ${rows.length} completed and reviewed${missing.length ? `; missing: ${esc(missing.join(', '))}` : ''}. kai was written by ${esc(report.model)}, the member was played by ${esc(report.memberModel)}, and each conversation was reviewed afterwards by ${esc(report.judgeModel)}. estimated spend $${Number(report.spentEstimateUsd).toFixed(2)}. every person and event here is invented.</p>
${findingsHtml}
<section><h2>at a glance</h2>${overview}${qualities}</section>
<section><h2>how far to trust this</h2><ul><li>the profiles use the questions the app really asks. it does not ask about work, culture, children, distance or relationship agreements, so kai only learned those when the member said them.</li>${(report.limitations as string[]).filter(l => !/two versions|simulated member knows/.test(l)).map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>
${cards}
</main></body></html>`);
console.log(`wrote ${rows.length} conversations to ${outPath}`);

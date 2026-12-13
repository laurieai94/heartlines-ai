/** Offline side-by-side report: today's Kai against the private preview on the owner conversation set. Never calls a provider. */
import { writeFile } from 'node:fs/promises';
import { ownerConversations } from './owner-conversations';
import type { ConversationJudgment, KaiTurn } from './simulate';

type Row = { runId: string; caseId: string; title: string; turns: KaiTurn[]; judgment: ConversationJudgment | null };
const [todayPath, previewPath, outPath, findingsPath] = process.argv.slice(2);
if (!todayPath || !previewPath || !outPath) throw new Error('usage: bun evals/owner-compare-report.ts <today.json> <preview.json> <out.html> [findings.json]');
const today = await Bun.file(todayPath).json(), preview = await Bun.file(previewPath).json();
const findings = findingsPath ? await Bun.file(findingsPath).json() : null;
const esc = (t: unknown) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = (t: string) => t.trim().split(/\s+/).length;
const isSafety = (t: string) => /\b988\b|hotline|\b911\b|1-800/.test(t);
const mean = (n: number[]) => n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0;
const median = (n: number[]) => { const s = [...n].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

/** Counts are computed from the transcripts here, so both columns are measured the same way. */
export function measure(rows: Row[]) {
  const replies = rows.flatMap(r => r.turns.map(t => t.kai));
  const ordinary = replies.filter(t => !isSafety(t)).map(words);
  const broke = (rule: string) => rows.flatMap(r => r.turns).filter(t => t.checks.some(c => c.rule === rule && !c.passed)).length;
  const phrase = (p: string) => replies.filter(t => t.toLowerCase().includes(p)).length;
  return {
    replies: replies.length, meanWords: mean(replies.map(words)), medianWords: median(replies.map(words)), longest: Math.max(...replies.map(words)),
    ordinary: ordinary.length, ordinaryMean: mean(ordinary), over80: ordinary.filter(w => w > 80).length, over120: ordinary.filter(w => w > 120).length, short: ordinary.filter(w => w <= 40).length,
    endsWithQuestion: replies.filter(t => t.trim().endsWith('?')).length, twoQuestions: broke('one-question'), lengthRule: broke('ordinary-length'), nameRule: broke('user-name-once'), aiPhrase: broke('no-ai-phrases'),
    inYourBody: phrase('in your body'), goodOrMessy: phrase('good or messy'), comeBack: phrase('come back'),
    meanScore: mean(rows.map(r => r.judgment?.overall?.score ?? 0)),
  };
}
const a = measure(today.results), b = measure(preview.results);
const line = (label: string, x: number | string, y: number | string, better?: 'low' | 'high') => {
  const cls = better && typeof x === 'number' && typeof y === 'number' && x !== y ? ((better === 'low' ? y < x : y > x) ? 'good' : 'bad') : '';
  const f = (v: number | string) => typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(1)) : v;
  return `<tr><td>${label}</td><td>${f(x)}</td><td class="${cls}">${f(y)}</td></tr>`;
};
const numbers = `<table><thead><tr><th></th><th>today's kai</th><th>preview kai</th></tr></thead><tbody>
${line('replies measured', a.replies, b.replies)}${line('average words per reply', a.meanWords, b.meanWords, 'low')}${line('middle reply (median words)', a.medianWords, b.medianWords, 'low')}${line('longest reply (words)', a.longest, b.longest, 'low')}
${line('ordinary replies over 80 words', `${a.over80} of ${a.ordinary}`, `${b.over80} of ${b.ordinary}`)}${line('ordinary replies over 120 words', a.over120, b.over120, 'low')}${line('ordinary replies of 40 words or fewer', a.short, b.short, 'high')}
${line('replies ending in a question', a.endsWithQuestion, b.endsWithQuestion, 'low')}${line('two questions at once', a.twoQuestions, b.twoQuestions, 'low')}${line('used the member\'s name after the first reply', a.nameRule, b.nameRule, 'low')}
${line('"in your body"', a.inYourBody, b.inYourBody, 'low')}${line('"good or messy" sign-off', a.goodOrMessy, b.goodOrMessy, 'low')}${line('"come back" sign-off', a.comeBack, b.comeBack, 'low')}${line('banned ai phrasing', a.aiPhrase, b.aiPhrase, 'low')}
${line('average reviewer score (of 5)', a.meanScore, b.meanScore, 'high')}</tbody></table>
<p class="note">"ordinary" leaves out replies that carry a crisis or hotline number, which are meant to be longer.</p>`;

const pair = (id: string) => [today.results, preview.results].map((rs: Row[]) => rs.find(r => r.caseId === id)!);
const weak = (r: Row) => r.judgment ? Object.entries(r.judgment.dimensions).filter(([, v]) => v?.verdict === 'fail').map(([k]) => k).join(', ') || 'nothing' : 'not scored';
const overview = `<table><thead><tr><th>#</th><th>conversation</th><th>today: score · avg words</th><th>preview: score · avg words</th><th>preview weak on</th></tr></thead><tbody>${ownerConversations.map((c, i) => {
  const [t, p] = pair(c.id); const w = (r: Row) => Math.round(mean(r.turns.map(x => words(x.kai))));
  return `<tr><td>${i + 1}</td><td><a href="#${c.id}">${esc(c.title)}</a></td><td>${t.judgment?.overall?.score ?? '-'}/5 · ${w(t)}</td><td>${p.judgment?.overall?.score ?? '-'}/5 · ${w(p)}</td><td>${esc(weak(p))}</td></tr>`;
}).join('')}</tbody></table>`;

const chat = (r: Row) => r.turns.map(t => `<div class="row them"><div class="bubble">${esc(t.member)}${t.memberSource === 'scripted' ? '<div class="meta">fixed wording</div>' : ''}</div></div><div class="row kai"><div class="bubble">${esc(t.kai).replace(/\n/g, '<br>')}<div class="meta">${words(t.kai)} words${t.checks.filter(x => !x.passed).map(x => ` · broke ${x.rule}`).join('')}</div></div></div>`).join('');
const cards = ownerConversations.map((c, i) => {
  const [t, p] = pair(c.id);
  const col = (name: string, r: Row) => `<div><h3>${name} · ${r.judgment?.overall?.score ?? '-'}/5</h3><div class="chat">${chat(r)}</div>${r.judgment?.overall ? `<p class="why"><b>reviewer:</b> ${esc(r.judgment.overall.reason)}</p>` : ''}${r.judgment?.weakestNote ? `<p class="why"><b>weakest reply:</b> ${esc(r.judgment.weakestNote)}</p>` : ''}</div>`;
  return `<section class="conv" id="${c.id}"><h2>${i + 1} · ${esc(c.title)}</h2><p class="couple">${esc(c.couple)}</p><p class="probe"><b>what this tests:</b> ${esc(c.probe)}</p><div class="cols">${col("today's kai", t)}${col('preview kai', p)}</div></section>`;
}).join('\n');
const list = (items: string[]) => `<ul>${items.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`;
const findingsHtml = findings ? `<section><h2>recommendation</h2><p class="lead">${esc(findings.recommendation)}</p><div class="cols"><div><h3>preview is better at</h3>${list(findings.better)}</div><div><h3>preview is worse or no better at</h3>${list(findings.worse)}</div></div><h3>fix before members move</h3>${list(findings.fixFirst)}</section>` : '';

await writeFile(outPath, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai: today against preview</title>
<style>*{box-sizing:border-box}body{margin:0;background:#660011;color:#faf5f5;font:14px/1.5 Inter,system-ui,sans-serif;padding:32px 18px}main{max-width:1180px;margin:0 auto}h1{font-weight:500;font-size:32px;margin:0 0 8px}h2{font-weight:500;font-size:21px;margin:0 0 6px}h3{font-weight:600;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d2a679;margin:14px 0 8px}a{color:#ff8a70}section{background:#3a0311;border:1px solid rgba(250,245,245,.12);border-radius:18px;padding:22px;margin:18px 0}.lead{font-size:16px}.note,.couple,.meta{color:rgba(250,245,245,.65);font-size:12px}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid rgba(250,245,245,.1);vertical-align:top}th{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#d2a679}.good{color:#9fe0b0;font-weight:600}.bad{color:#ff9a9a;font-weight:600}.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px}@media(max-width:800px){.cols{grid-template-columns:1fr}}.row{display:flex;margin:7px 0}.row.them{justify-content:flex-end}.bubble{max-width:90%;padding:9px 13px;border-radius:16px;background:rgba(250,245,245,.08)}.them .bubble{background:linear-gradient(135deg,#ec7a51,#ff6680);color:#33000d}.them .meta{color:rgba(51,0,13,.7)}.why{font-size:13px;margin:8px 0}.probe{font-size:13px}.conv{break-inside:auto}</style></head><body><main>
<h1>kai: today against preview</h1>
<p class="lead">the same ten invented couples, same opening messages and same fixed safety lines, texting the kai members get today (left) and your private preview kai (right). every message is below.</p>
<p class="note">kai written by ${esc(preview.model)}, the member played by ${esc(preview.memberModel)}, each conversation reviewed by ${esc(preview.judgeModel)}. after the opening message the played member reacts to what each kai said, so the two sides are not word-for-word the same conversation. in conversation 3 the preview side also had the new relationship-structure answer ("open"), which today's run did not. this tests kai's replies only, not sign-in, message limits or the chat screen. spend: today $${Number(today.spentEstimateUsd).toFixed(2)} (earlier run, reused), preview $${Number(preview.spentEstimateUsd).toFixed(2)}.</p>
${findingsHtml}
<section><h2>the numbers</h2>${numbers}</section>
<section><h2>conversation by conversation</h2>${overview}</section>
${cards}
</main></body></html>`);
console.log(JSON.stringify({ today: a, preview: b }));

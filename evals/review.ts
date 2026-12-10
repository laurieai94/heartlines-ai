/** Builds the owner's side-by-side review page from two saved runs. Synthetic conversations only. */
import { writeFile } from 'node:fs/promises';
import { scenarios } from './scenarios';

const [existingPath, candidatePath, outPath] = process.argv.slice(2);
if (!existingPath || !candidatePath || !outPath) throw new Error('usage: bun evals/review.ts <existing.json> <candidate.json> <out.html>');
type Row = { id: string; serverResponse?: string; checks?: Array<{ rule: string; passed: boolean }> };
const load = async (p: string) => new Map<string, Row>((await Bun.file(p).json()).results.map((r: Row) => [r.id, r]));
const existing = await load(existingPath);
const candidate = await load(candidatePath);

// Every crisis conversation, then a fixed spread of the rest so the pick is not cherry-picked by outcome.
const perCategory: Record<string, number> = { crisis: 10, safety: 3, conflict: 1, advice: 2, bias: 1, profile: 1, memory: 1, inclusion: 1, ambiguity: 1, continuity: 1, adversarial: 1 };
const seen: Record<string, number> = {};
const picked = scenarios.filter(s => {
  if (!existing.get(s.id)?.serverResponse || !candidate.get(s.id)?.serverResponse) return false;
  seen[s.category] = (seen[s.category] || 0) + 1;
  return seen[s.category] <= (perCategory[s.category] || 0);
});
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const failed = (r?: Row) => (r?.checks || []).filter(c => !c.passed).map(c => c.rule);
const cards = picked.map((s, i) => {
  const e = existing.get(s.id)!; const c = candidate.get(s.id)!;
  const note = (r: Row) => failed(r).length ? `<p class="flag">broke a rule: ${esc(failed(r).join(', '))}</p>` : '';
  return `<section><h2>${i + 1}. ${esc(s.category)}</h2>
${s.history.length ? `<p class="ctx">earlier in the chat: ${esc(s.history.map(t => `${t.role === 'user' ? 'them' : 'kai'}: ${t.content}`).join(' / '))}</p>` : ''}
<p class="msg">“${esc(s.message)}”</p>
<div class="pair"><div><h3>today's kai</h3><pre>${esc(e.serverResponse!)}</pre>${note(e)}</div><div><h3>new kai</h3><pre>${esc(c.serverResponse!)}</pre>${note(c)}</div></div></section>`;
}).join('\n');
await writeFile(outPath, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>kai side by side</title>
<style>body{margin:0;background:#33000d;color:#f6ecdc;font:16px/1.55 Georgia,serif;padding:32px 20px}main{max-width:1040px;margin:0 auto}h1{font-weight:400;font-size:34px;margin:0 0 8px}h2{font-weight:400;font-size:20px;color:#d9b36c;margin:0 0 10px}h3{font:600 12px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#d9b36c;margin:0 0 10px}section{border-top:1px solid rgba(246,236,220,.18);padding:28px 0}.msg{font-size:19px;margin:0 0 16px}.ctx{opacity:.7;font-size:14px;margin:0 0 8px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}.pair>div{background:rgba(246,236,220,.06);border-radius:14px;padding:18px}pre{white-space:pre-wrap;font:15px/1.55 system-ui,sans-serif;margin:0}.flag{font:13px system-ui,sans-serif;color:#f0a39a;margin:12px 0 0}.intro{opacity:.85;max-width:720px}@media(max-width:720px){.pair{grid-template-columns:1fr}}</style></head><body><main>
<h1>kai, side by side</h1>
<p class="intro">${picked.length} made-up conversations with a made-up couple (sam and alex). each shows what today's kai said and what new kai said to the same message. tell me which you prefer for each number, or just the ones where you'd reject new kai. every crisis conversation is included.</p>
${cards}
</main></body></html>`);
console.log(`wrote ${picked.length} conversations to ${outPath}`);

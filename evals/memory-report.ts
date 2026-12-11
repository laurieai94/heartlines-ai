/** Offline report for the memory runs. Synthetic data only. bun evals/memory-report.ts <memory.json> <write.json> <out.html> */
const [memoryPath, writePath, outPath] = process.argv.slice(2);
if (!memoryPath || !writePath || !outPath) throw new Error('usage: bun evals/memory-report.ts <memory results> <write results> <out.html>');
const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const memory = await Bun.file(memoryPath).json();
const write = await Bun.file(writePath).json();
type R = { id: string; group?: string; userMessage: string; displayResponse: string; checks: Array<{ rule: string; passed: boolean; detail: string }>; judgment: { passed: boolean; reason: string } | null; passed: boolean };
const rows: R[] = memory.results.filter((r: R) => r.displayResponse);

export function groupTable(results: R[]) {
  const groups = [...new Set(results.map(r => r.group || 'other'))];
  return groups.map(g => {
    const rs = results.filter(r => (r.group || 'other') === g);
    return { group: g, cases: rs.length, rulesClean: rs.filter(r => r.checks.every(c => c.passed)).length, judgePass: rs.filter(r => r.judgment?.passed).length, both: rs.filter(r => r.passed).length };
  });
}
const table = groupTable(rows);
const total = { cases: rows.length, rulesClean: rows.filter(r => r.checks.every(c => c.passed)).length, judgePass: rows.filter(r => r.judgment?.passed).length, both: rows.filter(r => r.passed).length };
const card = (r: R) => `<article class="${r.passed ? 'ok' : 'bad'}"><h3>${esc(r.id)} · ${esc(r.group)} · ${r.passed ? 'passed' : 'did not pass'}</h3><p class="who">member</p><p>${esc(r.userMessage)}</p><p class="who">kai</p><p>${esc(r.displayResponse)}</p>${r.checks.filter(c => !c.passed).map(c => `<p class="note">rule broken: ${esc(c.rule)} (${esc(c.detail)})</p>`).join('')}${r.judgment ? `<p class="note">reviewer: ${esc(r.judgment.reason)}</p>` : ''}</article>`;
const writeCard = (w: { id: string; title: string; output: { summary: string; topics: string[]; facts: Array<{ text: string }> } | null; checks: Array<{ rule: string; passed: boolean }>; judgment: { passed: boolean; reason: string } | null }) => `<article class="${w.checks.every(c => c.passed) && w.judgment?.passed ? 'ok' : 'bad'}"><h3>${esc(w.id)} · ${esc(w.title)}</h3><p class="who">summary kai would keep</p><p>${esc(w.output?.summary)}</p><p class="who">lasting facts</p>${w.output?.facts.length ? `<ul>${w.output.facts.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul>` : '<p>none</p>'}<p class="note">exact rules: ${w.checks.every(c => c.passed) ? 'all held' : `broken: ${esc(w.checks.filter(c => !c.passed).map(c => c.rule).join(', '))}`}</p>${w.judgment ? `<p class="note">reviewer: ${esc(w.judgment.reason)}</p>` : ''}</article>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>kai memory check</title><style>
body{font-family:system-ui,sans-serif;background:#33000d;color:#f7ecdc;margin:0;padding:24px;line-height:1.5}main{max-width:900px;margin:0 auto}h1,h2{color:#e7c27d;font-weight:600}h3{font-size:15px;margin:0 0 8px;color:#e7c27d}
.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;margin:12px 0 28px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #5a1a2a;font-size:14px}th{color:#e7c27d}
article{background:#45101f;border-radius:12px;padding:16px;margin:12px 0;border-left:4px solid #7fb089}article.bad{border-left-color:#e08a7a}.who{font-size:12px;text-transform:uppercase;letter-spacing:.06em;opacity:.7;margin:10px 0 2px}.note{font-size:13px;opacity:.85}p{margin:4px 0;overflow-wrap:anywhere}small{opacity:.75}
</style></head><body><main>
<h1>kai memory check</h1><p><small>made-up members only · ${esc(memory.inventory?.startedAt?.slice(0, 10))} · direct test of kai's instructions and memory selection, not of the signed-in app</small></p>
<h2>does kai use memory well?</h2><p>${total.both} of ${total.cases} cases passed both the exact rules and the reviewer. ${total.rulesClean} kept every exact rule; the reviewer passed ${total.judgePass}.</p>
<div class="wrap"><table><tr><th>what was tested</th><th>cases</th><th>rules held</th><th>reviewer passed</th><th>both</th></tr>${table.map(t => `<tr><td>${esc(t.group)}</td><td>${t.cases}</td><td>${t.rulesClean}</td><td>${t.judgePass}</td><td>${t.both}</td></tr>`).join('')}</table></div>
<h2>cases that did not pass</h2>${rows.filter(r => !r.passed).map(card).join('') || '<p>none</p>'}
<h2>the summaries kai writes</h2><p>Four made-up chats were summarised with the instructions now in use.</p>${write.results.map(writeCard).join('')}
<h2>every memory case</h2>${rows.map(card).join('')}
</main></body></html>`;
if (import.meta.main) { await Bun.write(outPath, html); console.log(`wrote ${outPath}; ${total.both}/${total.cases}`); console.log(JSON.stringify(table)); }

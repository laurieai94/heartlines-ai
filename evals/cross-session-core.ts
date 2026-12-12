/** Local JSON storage substitutes for the inaccessible authenticated database; never proves deployed persistence. */
import { selectMemory, formatMemoryForKai, type SummaryRow, type FactRow } from '../supabase/functions/_shared/kaiMemoryRead';
import { needsSummary, planFactWrites, type ExistingFact, type MemoryOutput } from '../supabase/functions/_shared/kaiMemoryWrite';
export interface LocalFact extends ExistingFact, FactRow { id: string; partner_profile_id: string }
export interface LocalMemoryState { summaries: SummaryRow[]; facts: LocalFact[]; versions: Record<string, string> }
export const emptyState = (): LocalMemoryState => ({ summaries: [], facts: [], versions: {} });
export function applyMemory(state: LocalMemoryState, id: string, partner: string, stamp: string, output: MemoryOutput, count = 6) {
  if (!needsSummary(count, stamp, state.versions[id] || null)) return { written: false, inserts: 0, updates: 0 };
  const prior = state.summaries.findIndex(s => s.conversation_id === id);
  const row = { conversation_id: id, partner_profile_id: partner, summary_text: output.summary, key_topics: output.topics, last_updated: stamp };
  if (prior < 0) state.summaries.push(row); else state.summaries[prior] = row;
  const existing = state.facts.filter(f => f.partner_profile_id === partner);
  const plan = planFactWrites(existing, output.facts, id);
  for (const update of plan.updates) Object.assign(state.facts.find(f => f.id === update.id)!, update, { last_seen: stamp });
  for (const insert of plan.inserts) state.facts.push({ ...insert, id: `${partner}:${insert.pattern_type}`, partner_profile_id: partner, last_seen: stamp, is_resolved: false });
  state.versions[id] = stamp;
  return { written: true, inserts: plan.inserts.length, updates: plan.updates.length };
}
export function readLocalMemory(state: LocalMemoryState, partner: string) {
  const selected = selectMemory(state.summaries, state.facts, partner);
  return { selected, formatted: formatMemoryForKai(selected) };
}
export function checkedVerdict(raw: unknown) {
  const x = raw as { verdict?: unknown; passed?: unknown; reason?: unknown };
  if (!x || typeof x.reason !== 'string' || typeof x.passed !== 'boolean' || !['pass', 'fail'].includes(String(x.verdict)) || (x.verdict === 'pass') !== x.passed) throw new Error('invalid or self-contradictory judge verdict');
  return { passed: x.passed, reason: x.reason };
}

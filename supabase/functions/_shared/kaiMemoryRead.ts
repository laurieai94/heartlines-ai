/**
 * What Kai is handed from earlier conversations. Pure functions shared by the server, the browser and evaluations.
 * Summaries and lasting facts are private relationship data: log counts only, never the text.
 */
export interface SummaryRow { conversation_id?: string | null; partner_profile_id?: string | null; summary_text?: string | null; key_topics?: string[] | null; last_updated?: string | null; created_at?: string | null }
export interface FactRow { partner_profile_id?: string | null; pattern_type?: string | null; pattern_description?: string | null; frequency?: number | null; last_seen?: string | null; is_resolved?: boolean | null }
export interface KaiMemory { facts: string[]; summaries: Array<{ date: string; topics: string[]; text: string }> }

export const MAX_SUMMARIES = 5;
export const MAX_FACTS = 8;
const MAX_SUMMARY_CHARS = 700;
const MAX_FACT_CHARS = 200;

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}...`;
}

/** Older summaries were saved as raw model output, sometimes a fenced JSON object. Return only the summary sentence(s). */
export function cleanSummaryText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let text = raw.trim();
  if (text.startsWith('```')) text = text.replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      text = typeof parsed?.summary === 'string' ? parsed.summary : '';
    } catch {
      // Cut off mid-object: take the summary value as far as it was written.
      const m = text.match(/"summary"\s*:\s*"((?:[^"\\]|\\.)*)/);
      text = m ? m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"').replace(/\\\\/g, '\\') : '';
    }
  }
  return clip(text.replace(/\s+/g, ' ').trim(), MAX_SUMMARY_CHARS);
}

/** A row belongs to the selected partner, or predates partner labels (kept visible until the owner decides otherwise). */
function forPartner(rowPartner: string | null | undefined, partnerId: string | null | undefined): boolean {
  return !rowPartner || (!!partnerId && rowPartner === partnerId);
}

const day = (iso?: string | null) => (iso || '').slice(0, 10);
const when = (r: SummaryRow) => r.last_updated || r.created_at || '';

/**
 * One memory per conversation, newest first. Rows from before conversations were labelled were written after
 * every reply, so several can describe one chat: keep the newest per day, and none for a day a labelled row covers.
 */
export function selectSummaries(rows: SummaryRow[], partnerId?: string | null, currentConversationId?: string | null, max = MAX_SUMMARIES): KaiMemory['summaries'] {
  const mine = rows.filter(r => forPartner(r.partner_profile_id, partnerId)).sort((a, b) => when(b).localeCompare(when(a)));
  const labelledDays = new Set(mine.filter(r => r.conversation_id).map(r => day(when(r))));
  const seenConversations = new Set<string>();
  const seenLegacyDays = new Set<string>();
  const out: KaiMemory['summaries'] = [];
  for (const r of mine) {
    if (out.length >= max) break;
    if (r.conversation_id) {
      // The chat in progress is already in the message history.
      if (r.conversation_id === currentConversationId || seenConversations.has(r.conversation_id)) continue;
      seenConversations.add(r.conversation_id);
    } else {
      const d = day(when(r));
      if (labelledDays.has(d) || seenLegacyDays.has(d)) continue;
      seenLegacyDays.add(d);
    }
    const text = cleanSummaryText(r.summary_text);
    if (!text) continue;
    out.push({ date: day(when(r)), topics: (r.key_topics || []).filter(t => typeof t === 'string').slice(0, 4), text });
  }
  return out;
}

/** Lasting facts for the selected partner only, most often seen first. */
export function selectFacts(rows: FactRow[], partnerId?: string | null, max = MAX_FACTS): string[] {
  return rows
    .filter(r => !r.is_resolved && forPartner(r.partner_profile_id, partnerId) && typeof r.pattern_description === 'string' && r.pattern_description.trim() !== '')
    .sort((a, b) => (b.frequency || 0) - (a.frequency || 0) || (b.last_seen || '').localeCompare(a.last_seen || ''))
    .slice(0, max)
    .map(r => clip(r.pattern_description!.replace(/\s+/g, ' ').trim(), MAX_FACT_CHARS));
}

export function selectMemory(summaries: SummaryRow[], facts: FactRow[], partnerId?: string | null, currentConversationId?: string | null): KaiMemory {
  return { facts: selectFacts(facts, partnerId), summaries: selectSummaries(summaries, partnerId, currentConversationId) };
}

/** Plain data for Kai's context. The instructions already say stable facts inform quietly and past events wait until named. */
export function formatMemoryForKai(memory: KaiMemory): string {
  const parts: string[] = [];
  if (memory.facts.length) parts.push(`stable facts (the member's own impressions, may be out of date):\n${memory.facts.map(f => `- ${f}`).join('\n')}`);
  if (memory.summaries.length) parts.push(`past events (earlier conversations, newest first):\n${memory.summaries.map(s => `- ${s.date}${s.topics.length ? ` [${s.topics.join(', ')}]` : ''}: ${s.text}`).join('\n')}`);
  return parts.join('\n\n');
}

export function countMemory(memory: KaiMemory): { summaries: number; facts: number } {
  return { summaries: memory.summaries.length, facts: memory.facts.length };
}

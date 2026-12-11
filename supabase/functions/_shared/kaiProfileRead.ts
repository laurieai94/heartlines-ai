/**
 * Kai reads the member's saved answers itself, so a slow or stale browser can never leave it without them.
 * Rows are fetched with the caller's own client (row-level security limits them to the signed-in member).
 */
import { PersonContextBuilder } from './profileMapper.ts';
import { buildProfileFacts } from './profileFacts.ts';

export interface ProfileRow { profile_type: string; partner_profile_id: string | null; profile_data: unknown; demographics_data: unknown }

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v)) ? v as Record<string, unknown> : {};
// Same precedence as the app: profile_data overrides the legacy demographics_data column.
const answers = (row?: ProfileRow) => row ? { ...obj(row.demographics_data), ...obj(row.profile_data) } : null;

/** The selected partner must be one of the caller's own rows. With no valid selection, a sole partner is used; with several, none. */
export function pickPartnerRow(rows: ProfileRow[], partnerProfileId: unknown): ProfileRow | undefined {
  const partners = rows.filter(r => r.profile_type === 'partner');
  if (typeof partnerProfileId === 'string' && partnerProfileId.length <= 100) {
    const match = partners.find(r => r.partner_profile_id === partnerProfileId);
    if (match) return match;
  }
  return partners.length === 1 ? partners[0] : undefined;
}

export function factsFromRows(rows: ProfileRow[], partnerProfileId: unknown): Record<string, unknown> {
  const you = answers(rows.find(r => r.profile_type === 'your'));
  const partner = answers(pickPartnerRow(rows, partnerProfileId));
  const context = PersonContextBuilder.buildPersonContext({ your: you ? [you] : [], partner: partner ? [partner] : [] }, { your: you, partner });
  return buildProfileFacts(context);
}

/** Counts only, for the log. Never the answers themselves. */
export function countFacts(facts: unknown): { you: number; partner: number } {
  const f = obj(facts);
  return { you: Object.keys(obj(f.yourTraits)).length, partner: Object.keys(obj(f.partnerTraits)).length };
}

/** Server-read facts win whenever the read worked and found anything; otherwise what the browser sent. */
export function chooseFacts(serverFacts: Record<string, unknown> | null, browserFacts: unknown): { facts: unknown; source: 'server' | 'browser' } {
  if (serverFacts && Object.keys(serverFacts).length > 0) return { facts: serverFacts, source: 'server' };
  return { facts: browserFacts, source: 'browser' };
}

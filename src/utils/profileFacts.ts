import type { PersonContext } from "../types/AIInsights";

/**
 * The profile facts sent to the server-owned Kai instructions.
 * Pure: takes the mapped PersonContext and returns only answers that exist, each once, under a name that says what it is.
 */

const isEmpty = (v: unknown): boolean =>
  v === undefined || v === null || v === '' ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0);

function prune(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(prune).filter(v => !isEmpty(v));
    return items;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith('_')) continue;
      const p = prune(v);
      if (!isEmpty(p)) out[k] = p;
    }
    return out;
  }
  return typeof value === 'string' ? value.trim() : value;
}

// Legacy aliases that only repeat a more specific answer. Dropped when another slot already carries the same value.
const ALIASES = ['strengths', 'growthAreas', 'familyDynamics', 'relationshipLength', 'datingContext'];
// Bookkeeping, not facts about a person.
const NOISE = ['profileComplete', 'completedAt'];

function dedupe(person: Record<string, unknown>): Record<string, unknown> {
  const out = { ...person };
  for (const k of NOISE) delete out[k];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  for (const alias of ALIASES) {
    if (!(alias in out)) continue;
    if (Object.entries(out).some(([k, v]) => k !== alias && same(v, out[alias]))) delete out[alias];
  }
  const family = out.familyBackground as Record<string, unknown> | undefined;
  if (family && Object.keys(family).length === 1 && 'situation' in family && same(family.situation, out.familyStructure)) delete out.familyBackground;
  return out;
}

const has = (v: unknown) => !isEmpty(v);

export function buildProfileFacts(context: PersonContext | null | undefined): Record<string, unknown> {
  if (!context) return {};
  const raw = context as unknown as { relationship?: Record<string, unknown>; yourTraits?: Record<string, unknown>; partnerTraits?: Record<string, unknown> };
  const relationship = { ...(prune(raw.relationship ?? {}) as Record<string, unknown>) };
  const you = prune(raw.yourTraits ?? {}) as Record<string, unknown>;
  const partner = prune(raw.partnerTraits ?? {}) as Record<string, unknown>;

  // The mapper uses relationship status as a stand-in for length when no length was answered. Name it for what it is.
  const status = you.datingContext;
  if (has(status)) {
    relationship.status = status;
    if (relationship.length === status) delete relationship.length;
  }
  if (has(you.relationshipLength) && !has(relationship.length)) relationship.length = you.relationshipLength;

  const yourTraits = dedupe(you);
  delete yourTraits.datingContext;
  delete yourTraits.relationshipLength;
  const partnerTraits = dedupe(partner);

  // Comparisons are only stated when both sides were actually answered; a comparison against a blank is not a fact.
  const dynamics: Record<string, unknown> = {};
  const mine = Array.isArray(yourTraits.loveLanguages) ? yourTraits.loveLanguages as unknown[] : [];
  const theirs = Array.isArray(partnerTraits.loveLanguages) ? partnerTraits.loveLanguages as unknown[] : [];
  if (mine.length && theirs.length) dynamics.sharedLoveLanguage = mine.some(l => theirs.includes(l));

  const facts: Record<string, unknown> = {};
  if (has(relationship)) facts.relationship = relationship;
  if (has(yourTraits)) facts.yourTraits = yourTraits;
  if (has(partnerTraits)) facts.partnerTraits = partnerTraits;
  if (has(dynamics)) facts.dynamics = dynamics;
  return facts;
}

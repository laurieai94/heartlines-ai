/**
 * Offline trace: every answer the profile questions save -> where it lands in what Kai receives.
 * Uses marker values only; never reads or prints a real person's answers. Never calls a provider.
 */
import { PersonContextBuilder } from '../src/utils/personContext';
import { buildProfileFacts } from '../src/utils/profileFacts';
import { buildKaiCandidateContext } from '../supabase/functions/_shared/kaiPrompt';

type Shape = 'string' | 'array';
/** Answer names and shapes saved by the current questionnaires (src/components/new-personal-questionnaire, new-partner-profile). */
export const personalKeys: Record<string, Shape> = {
  name: 'string', age: 'string', gender: 'string', orientation: 'string', pronouns: 'string',
  relationshipStatus: 'string', relationshipLength: 'string', relationshipStructure: 'string', talkingDuration: 'string', talkingDescription: 'array', talkingChallenges: 'array',
  relationshipChallenges: 'array', relationshipWorking: 'array', datingChallenges: 'array', separationSituation: 'array', datingReadiness: 'array',
  timeSinceLoss: 'string', grievingProcess: 'array', stressResponse: 'array', conflictStyle: 'array', loveLanguage: 'array',
  heartbreakBetrayal: 'array', familyStructure: 'array', attachmentStyle: 'string',
};
export const partnerKeys: Record<string, Shape> = {
  partnerName: 'string', partnerPronouns: 'string', partnerAge: 'string', partnerOrientation: 'string', partnerGender: 'array',
  partnerLoveLanguage: 'array', partnerConflictStyle: 'array', partnerCommunicationResponse: 'array', partnerSelfAwareness: 'string',
  partnerHeartbreakBetrayal: 'array', partnerFamilyStructure: 'array', partnerAttachmentStyle: 'string',
};
/** Where each answer should arrive. Anything else is "wrong place"; nowhere is "never arrives". */
export const expected: Record<string, string> = {
  name: 'yourTraits.name', age: 'yourTraits.age', gender: 'yourTraits.genderIdentity', orientation: 'yourTraits.sexualOrientation', pronouns: 'yourTraits.pronouns',
  relationshipStatus: 'relationship.status', relationshipLength: 'relationship.length', relationshipStructure: 'relationship.structure', talkingDuration: 'yourTraits.talkingDuration', talkingDescription: 'yourTraits.talkingDescription',
  talkingChallenges: 'yourTraits.talkingChallenges', relationshipChallenges: 'yourTraits.relationshipChallenges', relationshipWorking: 'yourTraits.relationshipWorking',
  datingChallenges: 'yourTraits.datingChallenges', separationSituation: 'yourTraits.separationSituation', datingReadiness: 'yourTraits.datingReadiness',
  timeSinceLoss: 'yourTraits.timeSinceLoss', grievingProcess: 'yourTraits.grievingProcess', stressResponse: 'yourTraits.stressResponse', conflictStyle: 'yourTraits.conflictStyle',
  loveLanguage: 'yourTraits.loveLanguages', heartbreakBetrayal: 'yourTraits.heartbreakBetrayal', familyStructure: 'yourTraits.familyStructure', attachmentStyle: 'yourTraits.attachmentStyle',
  partnerName: 'partnerTraits.name', partnerPronouns: 'partnerTraits.pronouns', partnerAge: 'partnerTraits.age', partnerOrientation: 'partnerTraits.sexualOrientation',
  partnerGender: 'partnerTraits.genderIdentity', partnerLoveLanguage: 'partnerTraits.loveLanguages', partnerConflictStyle: 'partnerTraits.conflictStyle',
  partnerCommunicationResponse: 'partnerTraits.communicationResponse', partnerSelfAwareness: 'partnerTraits.selfAwareness', partnerHeartbreakBetrayal: 'partnerTraits.heartbreakBetrayal',
  partnerFamilyStructure: 'partnerTraits.familyStructure', partnerAttachmentStyle: 'partnerTraits.attachmentStyle',
};

function paths(value: unknown, marker: string, prefix = ''): string[] {
  if (value === marker) return [prefix];
  if (Array.isArray(value)) return value.some(v => v === marker) ? [prefix] : value.flatMap(v => paths(v, marker, prefix));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => paths(v, marker, prefix ? `${prefix}.${k}` : k));
  return [];
}
const leafCount = (v: unknown): number => v && typeof v === 'object' ? Object.values(v).reduce((n: number, x) => n + (Array.isArray(x) ? 1 : leafCount(x)), 0) : 1;

export type TraceRow = { key: string; side: 'you' | 'partner'; before: string[]; after: string[]; expected: string; verdict: 'arrives correctly' | 'arrives in the wrong place' | 'arrives more than once' | 'never arrives' };

export function trace(): { rows: TraceRow[]; slotsBefore: number; slotsAfter: number; charsBefore: number; charsAfter: number } {
  const mark = (keys: Record<string, Shape>) => Object.fromEntries(Object.entries(keys).map(([k, shape]) => [k, shape === 'array' ? [`<<${k}>>`] : `<<${k}>>`]));
  const you = mark(personalKeys), partner = mark(partnerKeys);
  const context = PersonContextBuilder.buildPersonContext({ your: [you], partner: [partner] }, { your: you, partner });
  const facts = buildProfileFacts(context);
  const rows = [...Object.keys(personalKeys).map(k => ['you', k] as const), ...Object.keys(partnerKeys).map(k => ['partner', k] as const)].map(([side, key]) => {
    const before = paths(context, `<<${key}>>`), after = paths(facts, `<<${key}>>`);
    const verdict = after.length === 0 ? 'never arrives' : !after.includes(expected[key]) ? 'arrives in the wrong place' : after.length > 1 ? 'arrives more than once' : 'arrives correctly';
    return { key, side, before, after, expected: expected[key], verdict } as TraceRow;
  });
  // A thin real-shaped profile: the five answers most saved profiles hold.
  const thinYou = { name: 'a', pronouns: 'b', relationshipStatus: 'c', loveLanguage: ['d'], attachmentStyle: 'e' };
  const thinPartner = { partnerName: 'f', partnerPronouns: 'g', partnerLoveLanguage: ['h'], partnerAttachmentStyle: 'i' };
  const thin = PersonContextBuilder.buildPersonContext({ your: [thinYou], partner: [thinPartner] }, { your: thinYou, partner: thinPartner });
  const thinFacts = buildProfileFacts(thin);
  return { rows, slotsBefore: leafCount(thin), slotsAfter: leafCount(thinFacts), charsBefore: buildKaiCandidateContext(thin, true, '').length, charsAfter: buildKaiCandidateContext(thinFacts, true, '').length };
}

if (import.meta.main) {
  const t = trace();
  for (const r of t.rows) console.log(`${r.verdict.padEnd(26)} ${r.key.padEnd(30)} before: ${r.before.join(', ') || '-'}\n${' '.repeat(58)}after:  ${r.after.join(', ') || '-'}`);
  console.log(`\nthin profile (9 answers): ${t.slotsBefore} slots / ${t.charsBefore} chars before, ${t.slotsAfter} slots / ${t.charsAfter} chars after`);
  const out = process.argv[2];
  if (out) await Bun.write(out, JSON.stringify(t, null, 2));
}

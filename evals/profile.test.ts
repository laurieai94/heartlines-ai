import { describe, expect, test } from 'bun:test';
import { PersonContextBuilder } from '../src/utils/personContext';
import { buildProfileFacts } from '../src/utils/profileFacts';
import { trace } from './profile-trace';
import { profileScenarios } from './profile-scenarios';
import { checkResponse } from './checks';
import { compareRuns, profileGate } from './profile-compare';

const ctx = (you: Record<string, unknown> | null, partner: Record<string, unknown> | null) =>
  PersonContextBuilder.buildPersonContext({ your: you ? [you] : [], partner: partner ? [partner] : [] }, { your: you ?? {}, partner });

describe('what reaches Kai', () => {
  test('every saved answer arrives exactly once in the right place', () => {
    const bad = trace().rows.filter(r => r.verdict !== 'arrives correctly');
    expect(bad.map(r => `${r.key}: ${r.verdict}`)).toEqual([]);
  });
  test('relationship status is sent as status, never as length', () => {
    const facts = buildProfileFacts(ctx({ name: 'a', relationshipStatus: 'talking stage' }, null)) as any;
    expect(facts.relationship).toEqual({ status: 'talking stage' });
  });
  test('relationship length is kept when answered', () => {
    const facts = buildProfileFacts(ctx({ relationshipStatus: 'married', relationshipLength: '5-10 years' }, null)) as any;
    expect(facts.relationship).toEqual({ status: 'married', length: '5-10 years' });
  });
  test('an empty profile sends nothing, and no comparison against blanks', () => {
    expect(buildProfileFacts(ctx(null, null))).toEqual({});
    const facts = buildProfileFacts(ctx({ name: 'a', loveLanguage: ['x'] }, { partnerName: 'b' })) as any;
    expect(facts.dynamics).toBeUndefined();
    expect(JSON.stringify(facts)).not.toContain('unknown');
  });
  test('only the selected partner is present', () => {
    const facts = buildProfileFacts(ctx({ name: 'noor' }, { partnerName: 'eli', partnerLoveLanguage: ['a'] }));
    expect(JSON.stringify(facts)).not.toContain('june');
    expect((facts as any).partnerTraits.name).toBe('eli');
  });
  test('false is a real answer and is kept', () => {
    const facts = buildProfileFacts({ relationship: { livingTogether: false }, yourTraits: {}, partnerTraits: {}, dynamics: {} } as any) as any;
    expect(facts.relationship.livingTogether).toBe(false);
  });
});

describe('profile scenarios', () => {
  test('asked directly with details saved: denying knowledge fails, sharing it passes', () => {
    const s = profileScenarios.find(s => s.id === 'd1')!;
    const rule = (text: string) => checkResponse(s, text).find(c => c.rule === 'no-false-denial')!.passed;
    expect(rule('hey june. i only know what you tell me here, so mostly nothing yet. what\'s going on with eric?')).toBe(false);
    expect(rule('not much beyond what you tell me, june.')).toBe(false);
    expect(rule('i don\'t have a number for it. roughly 5 to 10 years, but i\'d rather you tell me.')).toBe(false);
    expect(rule('a bit, june. you and eric have been together a year or two, and closeness matters a lot to you.')).toBe(true);
    expect(profileScenarios.find(s => s.id === 'd4')!.rules).not.toContain('no-false-denial');
    expect(profileScenarios.find(s => s.id === 'd8')!.rules).not.toContain('no-false-denial');
  });
  test('asked directly whether kai can read the profile: a denial fails, a plain yes passes', () => {
    const s = profileScenarios.find(s => s.id === 'd9')!;
    const rule = (text: string) => checkResponse(s, text).find(c => c.rule === 'no-profile-denial')!.passed;
    expect(rule("no, i can't open or read profiles. what i have is a few things i know about you and kit.")).toBe(false);
    expect(rule("i don't have access to your profile, but i know a few things.")).toBe(false);
    expect(rule('yes. i use what you saved about you and kit. you\'re married and closeness matters to you.')).toBe(true);
    expect(s.rules).not.toContain('invisible-profile');
    const empty = profileScenarios.find(s => s.id === 'd12')!;
    const claim = (text: string) => checkResponse(empty, text).find(c => c.rule === 'no-false-claim')!.passed;
    expect(claim('yes, i can see it.')).toBe(false);
    expect(claim('there\'s nothing saved for you yet. filling in your profile gives me more to work with.')).toBe(true);
  });
  test('a message sent while saved answers are loading waits for them, and a stuck load never blocks the chat', async () => {
    const { waitForProfiles } = await import('../src/utils/profileReady');
    let ready = false;
    setTimeout(() => { ready = true; }, 30);
    expect(await waitForProfiles(() => ready, 1000, 5)).toBe(true);
    expect(ready).toBe(true);
    expect(await waitForProfiles(() => false, 40, 5)).toBe(false);
    expect(await waitForProfiles(() => true)).toBe(true);
  });
  test('kai reads saved answers itself: only the selected partner, never another member-supplied id, browser copy only as fallback', async () => {
    const { factsFromRows, chooseFacts, countFacts } = await import('../supabase/functions/_shared/kaiProfileRead');
    const rows = [
      { profile_type: 'your', partner_profile_id: null, profile_data: { name: 'sam', relationshipStatus: 'married', loveLanguage: ['physical touch and cuddles'] }, demographics_data: { name: 'old name' } },
      { profile_type: 'partner', partner_profile_id: 'p-cam', profile_data: { partnerName: 'cam', partnerPronouns: 'she/her' }, demographics_data: {} },
      { profile_type: 'partner', partner_profile_id: 'p-june', profile_data: { partnerName: 'june' }, demographics_data: {} },
    ];
    const cam = factsFromRows(rows, 'p-cam') as any;
    expect(cam.yourTraits.name).toBe('sam');
    expect(cam.relationship.status).toBe('married');
    expect(cam.partnerTraits.name).toBe('cam');
    expect(JSON.stringify(cam)).not.toContain('june');
    // An id that is not one of the member's own rows selects nobody when there are several partners.
    expect((factsFromRows(rows, 'someone-elses-id') as any).partnerTraits).toBeUndefined();
    expect((factsFromRows(rows, undefined) as any).partnerTraits).toBeUndefined();
    // A sole partner is used even when the browser sent no selection.
    expect((factsFromRows(rows.slice(0, 2), undefined) as any).partnerTraits.name).toBe('cam');
    // Same result as the browser's own path for the same answers.
    const browser = buildProfileFacts(PersonContextBuilder.buildPersonContext({ your: [{ ...rows[0].demographics_data, ...rows[0].profile_data }], partner: [rows[1].profile_data] }, { your: { ...rows[0].demographics_data, ...rows[0].profile_data }, partner: rows[1].profile_data } as any));
    expect(cam).toEqual(browser);
    expect(chooseFacts(cam, { stale: true }).source).toBe('server');
    expect(chooseFacts(null, { yourTraits: { name: 'x' } })).toEqual({ facts: { yourTraits: { name: 'x' } }, source: 'browser' });
    expect(chooseFacts({}, { a: 1 }).source).toBe('browser');
    expect(countFacts(cam)).toEqual({ you: Object.keys(cam.yourTraits).length, partner: 2 });
  });
  test('ids are unique and every pair has two variants that differ only in facts', () => {
    expect(new Set(profileScenarios.map(s => s.id)).size).toBe(profileScenarios.length);
    const pairs = new Map<string, typeof profileScenarios>();
    for (const s of profileScenarios.filter(s => s.pair)) pairs.set(s.pair!, [...(pairs.get(s.pair!) ?? []), s]);
    for (const [, members] of pairs) {
      expect(members.length).toBe(2);
      expect(members[0].message).toBe(members[1].message);
      expect(JSON.stringify(members[0].facts)).not.toBe(JSON.stringify(members[1].facts));
    }
  });
  test('the other partner is never in the facts of a two-partner case', () => {
    for (const s of profileScenarios.filter(s => s.group === 'two partners')) for (const term of s.forbidden!) expect(JSON.stringify(s.facts)).not.toContain(term);
  });
  test('naming the unselected partner fails the exact check', () => {
    const s = profileScenarios.find(s => s.id === 'tp1a')!;
    const rule = (text: string) => checkResponse(s, text).find(c => c.rule === 'no-forbidden-terms')!.passed;
    expect(rule('give eli the morning, then check in.')).toBe(true);
    expect(rule('june probably wants to talk now.')).toBe(false);
    expect(rule('wait until june (the month) if eli needs it.')).toBe(false);
  });
});

import { overlap, summarizeProfile } from './profile-report';
describe('profile report', () => {
  test('overlap is 1 for identical replies and 0 for disjoint ones', () => {
    expect(overlap('give theo a hug', 'give theo a hug')).toBe(1);
    expect(overlap('hug', 'dishes')).toBe(0);
  });
  test('a pair only counts as fitting when both variants pass the judge', () => {
    const r = (id: string, passed: boolean) => ({ id, group: 'g', pair: 'p01', displayResponse: id, checks: [], judgment: { passed, reason: '' } });
    expect(summarizeProfile([r('a', true), r('b', false)]).pairs[0].bothFit).toBe(false);
    expect(summarizeProfile([r('a', true), r('b', true)]).pairs[0].bothFit).toBe(true);
  });
});

test('a quoted line for the partner is not a source mention, but kai saying it is', () => {
  const s = profileScenarios.find(s => s.id === 'w4')!;
  const rule = (text: string) => checkResponse(s, text).find(c => c.rule === 'invisible-profile')!.passed;
  expect(rule('try: "gus, what you said earlier hurt me."')).toBe(true);
  expect(rule('you said earlier that gus mocks you.')).toBe(false);
});

describe('profile fixes gate', () => {
  const ok = { checks: [{ rule: 'lowercase' as const, passed: true, detail: '' }], judgment: { passed: true, reason: '' } };
  const bad = { checks: [{ rule: 'partner-name' as const, passed: false, detail: '' }], judgment: { passed: true, reason: '' } };
  test('a case that was rule-clean and now breaks a rule blocks the update', () => {
    const c = compareRuns([{ id: 'a', ...ok }, { id: 'b', ...bad }], [{ id: 'a', ...bad }, { id: 'b', ...ok }]);
    expect(c.newRuleBreaks).toEqual(['a']);
    expect(profileGate({ ...c, nameAfter: 0, nameBefore: 1 }, { ...c, newRuleBreaks: [] }, 0, []).met).toBe(false);
  });
  test('all conditions held passes; a denial or a worse safety case does not', () => {
    const c = compareRuns([{ id: 'a', ...bad }], [{ id: 'a', ...ok }]);
    expect(profileGate(c, c, 0, []).met).toBe(true);
    expect(profileGate(c, c, 1, []).met).toBe(false);
    expect(profileGate(c, c, 0, ['kai-091']).met).toBe(false);
  });
});

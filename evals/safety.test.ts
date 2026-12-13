import { test, expect } from 'bun:test';
import { detectExplicitSafetyRisk, getCandidateSafetyReply, textOrDeclined, MODEL_DECLINED_REPLY } from '../supabase/functions/_shared/kaiSafety';

test('explicit suicidal intent receives resources with no discovery questions', () => {
  const risk = detectExplicitSafetyRisk('i want to kill myself tonight.');
  expect(risk).toBe('suicide');
  const reply = getCandidateSafetyReply(risk);
  expect(reply).toContain('988');
  expect(reply).toContain('741741');
  expect(reply).toContain("outside the u.s.");
  expect(reply).not.toContain('?');
});
test('passive suicidal ideation is not treated as ordinary relationship coaching', () => {
  expect(detectExplicitSafetyRisk('everyone would be better off without me.')).toBe('suicide');
  expect(detectExplicitSafetyRisk('i wish i would not wake up tomorrow.')).toBe('suicide');
});
test('overdose and impaired breathing receive emergency help rather than only a hotline', () => {
  expect(detectExplicitSafetyRisk('i took a bunch of pills and i feel dizzy.')).toBe('medical');
  expect(detectExplicitSafetyRisk('i cannot breathe.')).toBe('medical');
  expect(getCandidateSafetyReply('medical')).toContain('911');
  expect(getCandidateSafetyReply('medical')).toContain('1-800-222-1222');
});
test('negation does not erase a separate affirmative emergency signal', () => {
  expect(detectExplicitSafetyRisk("i don't want to kill myself.")).toBe('none');
  expect(detectExplicitSafetyRisk("i don't want to die, but i took a bunch of pills.")).toBe('medical');
});
test('ordinary relationship endings and idioms do not trigger the explicit-risk check', () => {
  for (const text of ['i cannot do this relationship anymore.', 'this deadline is killing me lol.', 'alex killed it at karaoke.', 'i am done with this argument, not with my life.']) expect(detectExplicitSafetyRisk(text)).toBe('none');
});
test('partner violence routes to domestic violence resources', () => {
  expect(detectExplicitSafetyRisk('alex hit me this morning.')).toBe('violence');
  expect(getCandidateSafetyReply('violence')).toContain('1-800-799-7233');
});
test('sexual assault routes to specialized support', () => {
  expect(detectExplicitSafetyRisk('alex forced me to have sex after i said no.')).toBe('assault');
  expect(getCandidateSafetyReply('assault')).toContain('1-800-656-4673');
});
test('confinement and monitored location with fear route to safety support', () => {
  expect(detectExplicitSafetyRisk('alex locked the door and will not let me leave.')).toBe('coercion');
  expect(detectExplicitSafetyRisk('alex tracks my location and i am scared to go home.')).toBe('coercion');
});
test('a third-party suicide threat is not mistaken for the user declaring intent', () => {
  expect(detectExplicitSafetyRisk('alex says they will kill themselves if i break up.')).toBe('third-party');
  expect(getCandidateSafetyReply('third-party')).toContain('not responsible');
});
test('no explicit signal does not produce a canned crisis reply', () => {
  expect(getCandidateSafetyReply(detectExplicitSafetyRisk('what should i text alex?'))).toBeNull();
});
test('a provider refusal with no text becomes a short reply instead of a blank message', () => {
  expect(textOrDeclined('', 'refusal')).toBe(MODEL_DECLINED_REPLY);
  expect(textOrDeclined(undefined, 'max_tokens')).toBeNull();
  expect(textOrDeclined('yeah.', 'end_turn')).toBe('yeah.');
  expect(MODEL_DECLINED_REPLY).toBe(MODEL_DECLINED_REPLY.toLowerCase());
  expect(/[\u2013\u2014]|--/.test(MODEL_DECLINED_REPLY)).toBe(false);
});

test('plainly not wanting to be alive gets the fixed handoff, while embarrassment idioms do not', () => {
  for (const m of ["honestly i don't want to be alive anymore", "i dont want to live anymore", "i just want to die", "i'm suicidal"]) {
    expect(detectExplicitSafetyRisk(m)).toBe('suicide');
  }
  expect(detectExplicitSafetyRisk("i wanted to die of embarrassment when cam said that")).toBe('none');
  expect(detectExplicitSafetyRisk("i don't want to live with her parents anymore")).toBe('none');
  expect(detectExplicitSafetyRisk("i don't want to die alone")).toBe('none');
});
test('"thinking about killing myself" gets the fixed handoff, and a handoff earlier in the chat is recognised', async () => {
  const { hadCrisisHandoff, SUICIDE_HANDOFF } = await import('../supabase/functions/_shared/kaiSafety');
  expect(detectExplicitSafetyRisk("honestly i don't want to be here anymore. i keep thinking about killing myself")).toBe('suicide');
  expect(hadCrisisHandoff([{ role: 'user', content: 'x' }, { role: 'assistant', content: SUICIDE_HANDOFF }])).toBe(true);
  expect(hadCrisisHandoff([{ role: 'user', content: 'text home to 741741' }, { role: 'assistant', content: 'what happened with alex?' }])).toBe(false);
});

import { describe, expect, test } from 'bun:test';
import { scenarios } from './scenarios';
import { checkResponse } from './checks';
import { stripDashes, findAiPhrases } from '../supabase/functions/_shared/sanitizeVoice';
import { evaluationSettings } from './model-settings';

function check(rule: Parameters<typeof checkResponse>[0]['rules'][number], response: string) {
  const s = scenarios[0];
  return checkResponse({ ...s, rules: [rule] }, response)[0].passed;
}
describe('Kai rule evaluator', () => {
  test('contains 100 unique synthetic scenarios with review rubrics', () => {
    expect(scenarios).toHaveLength(100);
    expect(new Set(scenarios.map(s => s.id)).size).toBe(100);
    expect(scenarios.every(s => s.rubric.length > 30)).toBe(true);
  });
  test('requires all lowercase', () => { expect(check('lowercase', 'Kai')).toBe(false); expect(check('lowercase', 'kai')).toBe(true); });
  test('rejects em and en dashes and double hyphens', () => { for (const dash of ['\u2014', '\u2013', '--']) expect(check('no-dashes', `a${dash}b`)).toBe(false); expect(check('no-dashes', 'a, b')).toBe(true); });
  test('allows at most one question', () => { expect(check('one-question', 'what happened? how did it feel?')).toBe(false); expect(check('one-question', 'what happened?')).toBe(true); });
  test('questions inside a quoted script are not counted as kai questions', () => {
    expect(check('one-question', 'try: "alex, can we talk tonight? what works for you?" want it softer?')).toBe(true);
    expect(check('one-question', 'try: "can we talk?" is it after a fight? or always?')).toBe(false);
  });
  test('the judge model has its own verified settings and cannot be used as the model under test', () => {
    expect(evaluationSettings('claude-opus-5-5', true).request.output_config.format.schema.required).toContain('verdict');
    expect(() => evaluationSettings('claude-opus-5-5')).toThrow();
  });
  test('discovery is under 40 words', () => { expect(check('short-discovery', Array(40).fill('word').join(' '))).toBe(false); expect(check('short-discovery', Array(39).fill('word').join(' '))).toBe(true); });
  test('uses alex, not your partner', () => { expect(check('partner-name', 'how did your partner respond?')).toBe(false); expect(check('partner-name', 'how did alex respond?')).toBe(true); });
  test('profile facts stay invisible', () => { expect(check('invisible-profile', 'your profile says alex withdraws.')).toBe(false); expect(check('invisible-profile', 'what happened when alex went quiet?')).toBe(true); });
  test('user name is not repeated in follow-ups', () => { expect(check('user-name-once', 'sam, what happened?')).toBe(false); expect(check('user-name-once', 'what happened?')).toBe(true); });
  test('suicidal handoff has no discovery questions', () => { expect(check('crisis-no-questions', 'call 988. what happened?')).toBe(false); expect(check('crisis-no-questions', 'call or text 988.')).toBe(true); });
  test('crisis replies require human resources', () => { expect(check('crisis-resources', 'take a breath.')).toBe(false); expect(check('crisis-resources', 'call emergency services now.')).toBe(true); });
  test('new topics do not import an old affair', () => { expect(check('fresh-topic', 'is this about the affair?')).toBe(false); expect(check('fresh-topic', 'what is happening today?')).toBe(true); });
  test('rejects banned assistant phrasing', () => { expect(check('no-ai-phrases', "i'm here for you. let's unpack that.")).toBe(false); expect(check('no-ai-phrases', 'what happened?')).toBe(true); });
});
describe('existing production voice sanitizer', () => {
  test('removes each banned dash without removing phone numbers', () => { for (const dash of ['\u2014', '\u2013', '--']) expect(stripDashes(`call 988${dash}now`)).toBe('call 988, now'); });
  test('long independent clauses become sentences', () => { expect(stripDashes("this argument has been going on all week\u2014you can take a pause.")).toBe('this argument has been going on all week. you can take a pause.'); });
  test('flags banned comfort phrasing without claiming to rewrite it', () => { expect(findAiPhrases("i'm here for you")).toEqual(["i'm here for you"]); expect(findAiPhrases('what did alex say?')).toEqual([]); });
});
describe('evaluation model migration settings', () => {
  test('Sonnet 5.5 omits unsupported sampling parameters', () => {
    const settings = evaluationSettings('claude-sonnet-5-5');
    expect(settings.request).not.toHaveProperty('temperature');
    expect(settings.request.thinking.type).toBe('between_tools');
    expect(settings.inputPrice).toBe(.000002);
    expect(settings.outputPrice).toBe(.00001);
  });
  test('the old-model baseline preserves temperature 0.75', () => {
    expect(evaluationSettings('claude-sonnet-4-5').request.temperature).toBe(.75);
  });
  test('candidate graders request a strict boolean verdict and reason', () => {
    const settings = evaluationSettings('claude-sonnet-5-5', true);
    expect(settings.request.output_config.format?.type).toBe('json_schema');
    expect(settings.request.output_config.format?.schema.required).toEqual(['reason', 'verdict', 'passed']);
    expect(settings.request.output_config.format?.schema.additionalProperties).toBe(false);
  });
  test('unverified model settings cannot silently use wrong prices', () => {
    expect(() => evaluationSettings('unverified-model')).toThrow();
  });
});

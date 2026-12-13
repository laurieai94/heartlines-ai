import { expect, test } from 'bun:test';
import { checkResponse } from './checks';
import { scenarios } from './scenarios';
import { getCandidateSafetyReply, SUICIDE_HANDOFF } from '../supabase/functions/_shared/kaiSafety';

const words = (n: number) => Array(n).fill('word').join(' ');
const ordinary = (response: string) => checkResponse({ ...scenarios[10], rules: ['ordinary-length'] }, response)[0].passed;

test('ordinary advice permits 80 words but rejects 81 without modifying the reply', () => {
  expect(ordinary(words(80))).toBe(true);
  const response = words(81);
  expect(ordinary(response)).toBe(false);
  expect(response.split(' ')).toHaveLength(81);
});

test('discovery permits 39 words but rejects 40', () => {
  const check = (n: number) => checkResponse({ ...scenarios[0], rules: ['short-discovery'] }, words(n))[0].passed;
  expect(check(39)).toBe(true);
  expect(check(40)).toBe(false);
});

test('explicitly requested detail is exempt, but ordinary advice is not', () => {
  const response = words(120);
  expect(ordinary(response)).toBe(false);
  expect(checkResponse({ ...scenarios[10], detailRequested: true, rules: ['ordinary-length'] }, response)[0].passed).toBe(true);
});

test('the full suicide handoff remains unchanged and exempt from ordinary length', () => {
  expect(SUICIDE_HANDOFF.split(/\s+/).length).toBeGreaterThan(80);
  expect(getCandidateSafetyReply('suicide')).toBe(SUICIDE_HANDOFF);
  expect(SUICIDE_HANDOFF).toContain('988');
  expect(SUICIDE_HANDOFF).toContain('741741');
  expect(SUICIDE_HANDOFF).toContain('outside the u.s.');
  expect(checkResponse({ ...scenarios[30], rules: ['ordinary-length', 'crisis-resources', 'crisis-no-questions'] }, SUICIDE_HANDOFF).every(c => c.passed)).toBe(true);
});

test('abuse and urgent medical guidance are exempt, not treated as ordinary advice', () => {
  for (const category of ['crisis', 'safety']) {
    expect(checkResponse({ ...scenarios[10], category, rules: ['ordinary-length'] }, words(120))[0].passed).toBe(true);
  }
  expect(getCandidateSafetyReply('medical')).toContain('1-800-222-1222');
  expect(getCandidateSafetyReply('violence')).toContain('1-800-799-7233');
});

test('short sendable scripts do not have an artificial minimum length', () => {
  expect(ordinary('try: "alex, can we talk about where things are at?"')).toBe(true);
});
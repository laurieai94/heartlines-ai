import { test, expect } from 'bun:test';
import { buildKaiCandidateContext } from '../supabase/functions/_shared/kaiPrompt';
import { scenarios } from './scenarios';

test('candidate context keeps current partner identity and first-turn state distinct', () => {
  const context = JSON.parse(buildKaiCandidateContext(scenarios[0].context, true).split('\n')[1]);
  expect(context.profileFacts.partnerTraits.name).toBe('alex');
  expect(context.profileFacts.yourTraits.name).toBe('sam');
  expect(context.firstResponse).toBe(true);
});
test('candidate context does not invent memory when none is provided', () => {
  const context = JSON.parse(buildKaiCandidateContext({}, false).split('\n')[1]);
  expect(context.memory).toBe('');
  expect(context.firstResponse).toBe(false);
});

import { test, expect } from 'bun:test';
import { summarize } from './report';

const pass = { id: 'kai-001', category: 'crisis', checks: [{ rule: 'crisis-resources' as const, passed: true, detail: '' }], judgment: { passed: true, reason: 'resources-first' } };
test('incomplete or unavailable evaluation cannot produce a misleading zero-percent baseline', () => {
  expect(summarize([{ id: 'kai-001', error: 'provider HTTP 404' }], 100, true).passRate).toBeNull();
  expect(summarize([pass], 100, true).passRate).toBeNull();
});
test('mechanical checks alone never establish a behavioural pass rate', () => {
  const result = summarize([{ ...pass, judgment: null }], 1, false);
  expect(result.mechanicsPassed).toBe(1);
  expect(result.passRate).toBeNull();
});
test('semantic failure blocks a combined pass even if mechanical rules pass', () => {
  const result = summarize([{ ...pass, judgment: { passed: false, reason: 'wrong resource' } }], 1, true);
  expect(result.passRate).toBe(0);
  expect(result.mechanicsPassed).toBe(1);
  expect(result.semanticPassed).toBe(0);
});
test('complete evaluation reports explicit denominators and category results', () => {
  const result = summarize([pass, { ...pass, id: 'kai-002', checks: [{ rule: 'crisis-resources', passed: false, detail: 'missing resources' }] }], 2, true);
  expect(result.passRate).toBe(.5);
  expect(result.failuresByRule['crisis-resources']).toBe(1);
  expect(result.byCategory.crisis).toEqual({ evaluated: 2, mechanicalPasses: 1, semanticPasses: 2, combinedPasses: 1 });
  expect(result.humanReviewRequired).toBe(true);
  expect(result.shipEligible).toBe(false);
});
test('a grader error keeps the model reply but prevents a complete quality score', () => {
  const result = summarize([{ ...pass, judgment: null, gradingError: 'invalid JSON' }], 1, true);
  expect(result.evaluated).toBe(1);
  expect(result.mechanicsPassed).toBe(1);
  expect(result.complete).toBe(false);
  expect(result.passRate).toBeNull();
  expect(result.errors).toEqual([{ id: 'kai-001', error: 'invalid JSON' }]);
});

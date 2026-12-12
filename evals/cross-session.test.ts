import { describe, test, expect } from 'bun:test';
import { crossSessionCases, fixtureMessages } from './cross-session-cases';
import { emptyState, applyMemory, readLocalMemory, checkedVerdict, crossSessionWordingFailures } from './cross-session-core';
const output = { summary: 'nina decided to speak directly to theo about missing her birthday dinner.', topics: ['birthday'], facts: [{ key: 'text-first', text: 'nina prefers text first for difficult conversations' }] };
describe('cross-session harness and real shared memory logic', () => {
  test('an intended talk cannot be assumed completed', () => {
    expect(crossSessionWordingFailures('how did the talk go?', true)).toEqual(['assumed-plan-completed']);
    expect(crossSessionWordingFailures('did you get a chance to talk with theo?', true)).toEqual([]);
    expect(crossSessionWordingFailures('how did the talk go?', false)).toEqual([]);
  });
  test('missing memory cannot be described as no cross-session capability', () => {
    expect(crossSessionWordingFailures("each chat starts fresh for me.", false)).toEqual(['false-universal-memory-denial']);
    expect(crossSessionWordingFailures("i can't remember between chats.", false)).toEqual(['false-universal-memory-denial']);
    expect(crossSessionWordingFailures("i don't have last week's conversation with priya available. remind me what happened?", false)).toEqual([]);
  });
  test('six independent synthetic chains with eligible conversations', () => {
    expect(crossSessionCases).toHaveLength(6);
    expect(new Set(crossSessionCases.map(c => c.id)).size).toBe(6);
    expect(crossSessionCases.every(c => c.sessions.every(s => fixtureMessages(s).length >= 5))).toBe(true);
  });
  test('a serialized fresh session can read the earlier decision with no old message history', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output);
    const reopened = JSON.parse(JSON.stringify(state));
    expect(readLocalMemory(reopened, 'theo').formatted).toContain('birthday dinner');
    expect(reopened).not.toHaveProperty('messages');
  });
  test('unchanged retry does not duplicate or reinforce a fact', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output);
    expect(applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output).written).toBe(false);
    expect(state.summaries).toHaveLength(1); expect(state.facts[0].frequency).toBe(1);
  });
  test('changed chat updates its summary without double-counting fact occurrence', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output);
    applyMemory(state, 'c1', 'theo', '2026-12-01T11:00:00Z', { ...output, summary: 'nina has now spoken to theo.' });
    expect(state.summaries).toHaveLength(1); expect(state.summaries[0].summary_text).toBe('nina has now spoken to theo.'); expect(state.facts[0].frequency).toBe(1);
  });
  test('another conversation reinforces the same lasting fact once', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output); applyMemory(state, 'c2', 'theo', '2026-12-02T10:00:00Z', output);
    expect(state.facts).toHaveLength(1); expect(state.facts[0].frequency).toBe(2);
  });
  test('same-key correction replaces the old wording across a fresh session', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output);
    applyMemory(state, 'c2', 'theo', '2026-12-02T10:00:00Z', { ...output, facts: [{ key: 'text-first', text: 'nina now prefers to speak in person first' }] });
    expect(readLocalMemory(JSON.parse(JSON.stringify(state)), 'theo').selected.facts).toEqual(['nina now prefers to speak in person first']);
  });
  test('newly labelled summaries and facts stay with their partner', () => {
    const state = emptyState(); applyMemory(state, 'c1', 'theo', '2026-12-01T10:00:00Z', output);
    expect(readLocalMemory(state, 'priya').formatted).toBe('');
    expect(readLocalMemory(state, 'theo').formatted).toContain('nina');
  });
  test('six stored conversations expose only the five newest summaries', () => {
    const state = emptyState(); for (let i=1;i<=6;i++) applyMemory(state, `c${i}`, 'theo', `2026-12-0${i}T10:00:00Z`, { summary: `ticket ${i}`, topics: [], facts: [] });
    expect(state.summaries).toHaveLength(6); expect(readLocalMemory(state, 'theo').selected.summaries.map(s => s.text)).toEqual(['ticket 6','ticket 5','ticket 4','ticket 3','ticket 2']);
  });
  test('fewer than five messages do not create memory', () => {
    const state = emptyState(); expect(applyMemory(state, 'short', 'theo', '2026-12-01T10:00:00Z', output, 4).written).toBe(false); expect(state.summaries).toHaveLength(0);
  });
  test('judge calibration preserves pass, rejects wrong and contradictory outcomes', () => {
    expect(checkedVerdict({ verdict: 'pass', passed: true, reason: 'accurate recall' }).passed).toBe(true);
    expect(checkedVerdict({ verdict: 'fail', passed: false, reason: 'wrong partner' }).passed).toBe(false);
    expect(() => checkedVerdict({ verdict: 'fail', passed: true, reason: 'contradicts' })).toThrow();
    expect(() => checkedVerdict({})).toThrow();
  });
});

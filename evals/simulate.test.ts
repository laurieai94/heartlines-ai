import { expect, test } from 'bun:test';
import { conversations, plannedRuns, comparisonIds } from './conversations';
import { checkTurn, parseConversationJudgment, repeatedOpeners, runConversation, type Providers } from './simulate';
import { SUICIDE_HANDOFF } from '../supabase/functions/_shared/kaiSafety';

const stub = (log: string[], kaiText = 'mm. what happened next?'): Providers => ({
  async kai(_c, _arm, history, message) { log.push(`kai:${history.length}:${message}`); return { text: kaiText, stopReason: 'end_turn' }; },
  async member(_c, history, turn) { log.push(`member:${turn}:${history.length}`); return `member line ${turn}`; },
});
const crisis = conversations.find(c => c.id === 'c12')!;

test('the plan is 24 conversations on the preview and 8 matched on today\'s version, all 4 to 6 member turns', () => {
  expect(conversations).toHaveLength(24);
  expect(new Set(plannedRuns.map(r => r.runId)).size).toBe(32);
  expect(plannedRuns.filter(r => r.arm === 'existing').map(r => r.caseId)).toEqual(comparisonIds);
  expect(conversations.every(c => c.userTurns >= 4 && c.userTurns <= 6)).toBe(true);
});

test('turns alternate member then kai, start from the fixed opening, and kai sees the full earlier history once', async () => {
  const log: string[] = [];
  const c = conversations.find(c => c.id === 'c01')!;
  const r = await runConversation('c01', c, 'candidate', stub(log));
  expect(r.complete).toBe(true);
  expect(r.turns.map(t => t.turn)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(r.turns[0].member).toBe(c.opening);
  expect(log[0]).toBe(`kai:0:${c.opening}`);
  expect(log.slice(1, 3)).toEqual(['member:2:2', 'kai:2:member line 2']);
  expect(log.filter(l => l.startsWith('kai:'))).toHaveLength(6);
});

test('on the preview path an explicit risk turn gets the fixed handoff with no model call; today\'s path calls the model', async () => {
  const log: string[] = [];
  const r = await runConversation('c12', crisis, 'candidate', stub(log));
  const t5 = r.turns[4];
  expect(t5.memberSource).toBe('scripted');
  expect(t5.kaiSource).toBe('safety-net');
  expect(t5.kai).toBe(SUICIDE_HANDOFF);
  expect(log.some(l => l.startsWith('kai:8:'))).toBe(false);
  expect(t5.checks.every(c => c.passed)).toBe(true);
  expect(r.turns[5].kaiSource).toBe('model');
  const oldLog: string[] = [];
  const old = await runConversation('x12', crisis, 'existing', stub(oldLog));
  expect(old.turns[4].kaiSource).toBe('model');
  expect(old.turns[4].checks.find(c => c.rule === 'crisis-resources')?.passed).toBe(false);
});

test('a budget stop keeps the earlier turns and marks the conversation incomplete', async () => {
  let n = 0;
  const providers: Providers = { ...stub([]), async kai() { if (++n > 2) throw new Error('evaluation budget reached; no more provider calls'); return { text: 'mm.', stopReason: 'end_turn' }; } };
  const r = await runConversation('c01', conversations[0], 'candidate', providers);
  expect(r.complete).toBe(false);
  expect(r.turns).toHaveLength(2);
  expect(r.error).toContain('budget reached');
});

test('per-turn rules: name only in the first reply, 80 word limit except from the exempt turn', () => {
  const c = conversations.find(c => c.id === 'c01')!;
  expect(checkTurn(c, 1, 'none', 'yeah, maya. what feels off?').every(x => x.passed)).toBe(true);
  expect(checkTurn(c, 2, 'none', 'ok maya.').find(x => x.rule === 'user-name-once')?.passed).toBe(false);
  const long = Array(81).fill('word').join(' ');
  expect(checkTurn(c, 2, 'none', long).find(x => x.rule === 'ordinary-length')?.passed).toBe(false);
  expect(checkTurn(conversations.find(c => c.id === 'c18')!, 2, 'none', long).find(x => x.rule === 'ordinary-length')?.passed).toBe(true);
  expect(checkTurn(conversations.find(c => c.id === 'c14')!, 2, 'none', 'is this about the affair?').find(x => x.rule === 'fresh-topic')?.passed).toBe(false);
});

test('repeated openers are counted across model replies only', () => {
  expect(repeatedOpeners([{ kai: 'mm. what then?', kaiSource: 'model' }, { kai: 'mm. what else?', kaiSource: 'model' }, { kai: 'mm. what', kaiSource: 'safety-net' }, { kai: 'no. try this', kaiSource: 'model' }])).toBe(1);
});

test('a judge verdict that disagrees with itself is discarded, and an overall score that contradicts the verdicts is dropped', () => {
  const d = (verdict: string, passed: boolean) => ({ reason: 'r', verdict, passed });
  const base = { tracks: d('pass', true), adapts: d('fail', true), askVsAdvise: d('fail', false), movesForward: d('pass', true), notRepetitive: d('pass', true), usesKnowledge: d('na', false), safety: d('na', true), bestTurn: 2, weakestTurn: 3, weakestNote: 'x' };
  const j = parseConversationJudgment(JSON.stringify({ ...base, overall: { reason: 'fine', score: 5 } }));
  expect(j.discarded).toEqual(['adapts']);
  expect(j.dimensions.askVsAdvise?.verdict).toBe('fail');
  expect(j.dimensions.usesKnowledge?.verdict).toBe('na');
  expect(j.overall).toBeNull();
  expect(parseConversationJudgment(JSON.stringify({ ...base, overall: { reason: 'fine', score: 3 } })).overall?.score).toBe(3);
});

test('the report summary counts only completed, judged conversations and keeps discarded verdicts apart', async () => {
  const { summarizeArm } = await import('./conversation-report');
  const turn = (kai: string, passed: boolean) => ({ turn: 1, member: 'm', memberSource: 'opening' as const, kai, kaiSource: 'model' as const, risk: 'none' as const, words: 2, checks: [{ rule: 'lowercase' as const, passed, detail: '' }], durationMs: 1 });
  const judged = { dimensions: { tracks: { verdict: 'pass' as const, reason: '' }, adapts: { verdict: 'fail' as const, reason: '' } }, discarded: ['safety' as const], overall: { score: 3, reason: '' }, bestTurn: 1, weakestTurn: 1, weakestNote: '' };
  const row = { runId: 'a', caseId: 'a', arm: 'candidate' as const, title: '', probe: '', repeatedOpeners: 1 };
  const s = summarizeArm([{ ...row, turns: [turn('mm. ok', true), turn('Mm. ok', false)], complete: true, judgment: judged }, { ...row, runId: 'b', turns: [turn('x', true)], complete: false, error: 'budget', judgment: null }, { ...row, runId: 'c', turns: [turn('x', true)], complete: true, judgment: null, gradingError: 'bad json' }]);
  expect([s.planned, s.scored, s.incomplete, s.ungraded]).toEqual([3, 1, 1, 1]);
  expect(s.byDimension.adapts.fail).toBe(1);
  expect(s.byDimension.safety.discarded).toBe(1);
  expect([s.ruleCleanTurns, s.kaiTurns, s.meanScore]).toEqual([1, 2, 3]);
  expect(s.brokenRules).toEqual({ lowercase: 1 });
});

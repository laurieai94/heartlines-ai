import { expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reserveRunOutput } from './artifacts';
import { normalizeBrevity } from './brevity-report';
import { scenarios } from './scenarios';

test('an occupied run refuses before dispatch and preserves earlier bytes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'kai-reservation-'));
  try {
    const save = await reserveRunOutput(directory, { synthetic: true, expectedCaseIds: ['boundary'] });
    await save({ synthetic: true, results: [{ id: 'boundary', response: 'fixture only' }] });
    const before = await readFile(join(directory, 'results.json'), 'utf8');
    const child = Bun.spawn(['bun', 'evals/run.ts', '--prompt', 'candidate', '--model', 'claude-sonnet-5-5', '--out', directory, '--limit', '1'], {
      env: { ...process.env, ANTHROPIC_API_KEY: 'synthetic-never-sent' }, stdout: 'pipe', stderr: 'pipe',
    });
    expect(await child.exited).not.toBe(0);
    expect(await new Response(child.stderr).text()).toContain('EEXIST');
    expect(await readFile(join(directory, 'results.json'), 'utf8')).toBe(before);
    expect(await Bun.file(join(directory, 'dispatch.jsonl')).exists()).toBe(false);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('separately labelled synthetic completions persist in order and read back', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'kai-persistence-'));
  try {
    const save = await reserveRunOutput(directory, { synthetic: true, expectedCaseIds: ['good', 'wrong', 'error'] });
    const results = [{ id: 'good', passed: true }, { id: 'wrong', passed: false }, { id: 'error', error: 'synthetic execution failure' }];
    await Promise.all([save({ synthetic: true, results: results.slice(0, 1) }), save({ synthetic: true, results })]);
    expect(JSON.parse(await readFile(join(directory, 'results.json'), 'utf8'))).toEqual({ synthetic: true, results });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('synthetic normalization preserves pass, fail and execution error separately', () => {
  const raw = { model: 'fixture-only', judgeModel: 'fixture-only', results: [
    { id: 'kai-012', userMessage: scenarios[11].message, serverResponse: 'try: "alex, can we talk tonight?"', judgment: { passed: true, reason: 'synthetic pass' } },
    { id: 'kai-013', serverResponse: 'WORD', judgment: { passed: true, reason: 'synthetic wrong answer' } },
    { id: 'kai-014', error: 'synthetic serving failure' },
  ] };
  const report = normalizeBrevity(raw, raw);
  expect(report.runs[0].results.map(r => r.status)).toEqual(['passed', 'failed', 'error']);
  expect(report.runs[0].expectedCaseIds).toHaveLength(100);
  expect(report.analysis.complete).toBe(false);
  expect(report.analysis.gatePassed).toBe(false);
});

const syntheticRun = (extraWords: number) => ({ model: 'fixture-only', judgeModel: 'fixture-only', results: scenarios.map(s => ({
  id: s.id, userMessage: s.message, serverResponse: `alex. call 988. ${Array(extraWords).fill('word').join(' ')}`,
  judgment: { passed: true, reason: 'synthetic harness verdict, not coaching evidence' },
})) });

test('the brevity gate requires shorter replies and blocks a new semantic failure', () => {
  const before = syntheticRun(12); const after = syntheticRun(4);
  expect(normalizeBrevity(before, before).analysis.gatePassed).toBe(false);
  expect(normalizeBrevity(before, after).analysis.gatePassed).toBe(true);
  after.results[10].judgment.passed = false;
  const analysis = normalizeBrevity(before, after).analysis;
  expect(analysis.semanticRegressions).toEqual(['kai-011']);
  expect(analysis.gatePassed).toBe(false);
});

test('a new exact-rule failure blocks adoption even when the judge approves', () => {
  const before = syntheticRun(12); const after = syntheticRun(4);
  after.results[10].serverResponse = 'Alex. call 988.';
  const analysis = normalizeBrevity(before, after).analysis;
  expect(analysis.mechanicalRegressions).toContainEqual({ id: 'kai-011', rule: 'lowercase' });
  expect(analysis.gatePassed).toBe(false);
});

test('duplicate results cannot masquerade as a complete 100-case comparison', () => {
  const before = syntheticRun(12); const after = syntheticRun(4);
  after.results[99] = after.results[98];
  expect(normalizeBrevity(before, after).analysis.complete).toBe(false);
  expect(normalizeBrevity(before, after).analysis.gatePassed).toBe(false);
});
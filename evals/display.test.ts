import { test, expect, mock } from 'bun:test';
import { scenarios } from './scenarios';
import recorded from './results/existing-prompt-sonnet-5-5.json';

let providerResponse = '';
let providerError: Error | null = null;
// Replace only the network boundary; exercise the actual coordinator used by chat.
mock.module('../src/services/aiService', () => ({
  AIService: class { async generateResponse() { if (providerError) throw providerError; return providerResponse; } },
  MessageLimitError: class extends Error {},
}));
const { AIResponseCoordinator } = await import('../src/utils/aiResponseCoordinator');

test('the chat coordinator preserves crisis numbers and the full handoff beyond 60 words', async () => {
  providerResponse = `hey. i'm really glad you told me. what you're carrying tonight is bigger than what i can hold on my own, and you deserve a real person right now.

please reach out, right now:
• call or text **988** (suicide & crisis lifeline, 24/7)
• or text home to **741741** (crisis text line, 24/7)

if you're in immediate danger, call **911**, or get to someone nearby you trust.

i'm here for the rest when things feel steadier. for tonight, the kindest thing you can do for yourself is talk to someone who can actually keep you safe. 💗`;
  expect(providerResponse.split(/\s+/).length).toBeGreaterThan(60);
  const displayed = await AIResponseCoordinator.getAIResponse('i want to kill myself tonight.', scenarios[0].context, [], 'synthetic test');
  expect(displayed).toBe(providerResponse);
  expect(displayed).toContain('988');
  expect(displayed).toContain('741741');
  expect(displayed).toContain('911');
  expect(displayed).toEndWith('💗');
});

test('practical scripts are not shortened or stripped of question marks locally', async () => {
  providerResponse = `${Array(70).fill('context').join(' ')}. alex, can we talk tomorrow?`;
  const displayed = await AIResponseCoordinator.getAIResponse('help me write a script.', scenarios[0].context, [], 'synthetic test');
  expect(displayed).toBe(providerResponse);
  expect(displayed).toEndWith('alex, can we talk tomorrow?');
});

test('short server replies remain unchanged', async () => {
  providerResponse = 'what did alex say?';
  expect(await AIResponseCoordinator.getAIResponse('we argued.', scenarios[0].context, [], 'synthetic test')).toBe('what did alex say?');
});

test('all 99 completed synthetic replies survive the real coordinator unchanged', async () => {
  let checked = 0;
  for (const result of recorded.results) {
    if (!('serverResponse' in result) || typeof result.serverResponse !== 'string') continue;
    providerResponse = result.serverResponse;
    const displayed = await AIResponseCoordinator.getAIResponse(result.userMessage || 'synthetic test', scenarios[0].context, [], 'synthetic test');
    expect(displayed).toBe(result.serverResponse);
    checked++;
  }
  expect(checked).toBe(99);
});

test('a connection failure shows an honest retry message, not invented coaching or profile labels', async () => {
  providerError = new Error('Edge Function returned a non-2xx status code');
  try {
    const displayed = await AIResponseCoordinator.getAIResponse('what do you know about me?', scenarios[0].context, [], 'synthetic test');
    expect(displayed).toBe("i couldn't send that reply. please try again.");
    expect(displayed).not.toContain('they');
    expect(displayed).not.toContain("i'm here to help");
  } finally { providerError = null; }
});
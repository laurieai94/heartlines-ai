/**
 * Server-owned request for the new Kai. Instructions come only from this codebase;
 * anything the browser sends is treated as data about the people, never as instructions.
 */
import { KAI_CANDIDATE_PROMPT, buildKaiCandidateContext } from './kaiPrompt.ts';

export type CandidateMode = 'off' | 'admin';

/** Unset means the owner preview is on. Any unrecognised value turns it off, so a typo can never widen access. */
export function candidateModeFromEnv(value: string | undefined): CandidateMode {
  if (value === undefined || value.trim() === '') return 'admin';
  return value.trim().toLowerCase() === 'admin' ? 'admin' : 'off';
}

export const CANDIDATE_MODEL_CONFIG = {
  model: 'claude-sonnet-5-5',
  // Room for an explicitly requested full script to finish. Length is governed by instructions, never by this cap.
  max_tokens: 1500,
  // Per-token prices. This model rejects temperature, so sampling settings are omitted.
  inputCostPer1M: 0.000002,
  outputCostPer1M: 0.00001,
  cacheReadMultiplier: 0.05,
  request: { thinking: { type: 'between_tools' }, output_config: { effort: 'low' } } as Record<string, unknown>,
  betaHeader: null as string | null,
};

const MAX_FACTS_BYTES = 30_000;
const MAX_MEMORY_CHARS = 6_000;
const MAX_TURN_CHARS = 8_000;
const MAX_HISTORY = 15;

type Turn = { role: 'user' | 'assistant'; content: string };

function cleanFacts(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  try { return JSON.stringify(value).length <= MAX_FACTS_BYTES ? value as Record<string, unknown> : {}; }
  catch { return {}; }
}

function cleanHistory(value: unknown, userMessage: string): Turn[] {
  if (!Array.isArray(value)) return [];
  const turns = value
    .filter((t): t is Turn => !!t && typeof t === 'object' && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim() !== '')
    .map(t => ({ role: t.role, content: t.content.slice(0, MAX_TURN_CHARS) }));
  // The app includes the message being sent as the last history turn. Send it once.
  const last = turns[turns.length - 1];
  if (last && last.role === 'user' && last.content === userMessage) turns.pop();
  return turns.slice(-MAX_HISTORY);
}

export function buildCandidateRequest(input: { userMessage: string; conversationHistory?: unknown; profileFacts?: unknown; memory?: unknown }) {
  const history = cleanHistory(input.conversationHistory, input.userMessage);
  const isFirstResponse = !history.some(t => t.role === 'assistant');
  const memory = typeof input.memory === 'string' ? input.memory.slice(0, MAX_MEMORY_CHARS) : '';
  return {
    isFirstResponse,
    system: [
      { type: 'text', text: KAI_CANDIDATE_PROMPT, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: buildKaiCandidateContext(cleanFacts(input.profileFacts), isFirstResponse, memory) },
    ],
    messages: [...history, { role: 'user' as const, content: input.userMessage.slice(0, MAX_TURN_CHARS) }],
  };
}

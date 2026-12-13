/**
 * Server-owned request for the new Kai. Instructions come only from this codebase;
 * anything the browser sends is treated as data about the people, never as instructions.
 */
import { KAI_CANDIDATE_PROMPT, buildKaiCandidateContext } from './kaiPrompt.ts';
import { KAI_MODEL_CONFIG } from './kaiModel.ts';
import { hadCrisisHandoff } from './kaiSafety.ts';

export type CandidateMode = 'off' | 'admin' | 'all';

/**
 * Unset means owner preview only. The exact value `all` releases it to every signed-in member.
 * Any unrecognised value turns it off, so a typo can never widen access.
 */
export function candidateModeFromEnv(value: string | undefined): CandidateMode {
  if (value === undefined || value.trim() === '') return 'admin';
  if (value === 'all') return 'all';
  return value.trim().toLowerCase() === 'admin' ? 'admin' : 'off';
}

/** Only call with the authenticated user ID, a verified role, and the server's private allowlist. */
export function canUseCandidate(mode: CandidateMode, isAdmin: boolean, userId: string, serverUserIds?: string): boolean {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (mode === 'all') return uuid.test(userId);
  if (mode !== 'admin') return false;
  if (isAdmin) return true;
  if (!uuid.test(userId)) return false;
  return (serverUserIds || '').split(',').slice(0, 50)
    .map(id => id.trim().toLowerCase())
    .filter(id => uuid.test(id))
    .includes(userId.toLowerCase());
}

export const CANDIDATE_MODEL_CONFIG = {
  ...KAI_MODEL_CONFIG,
  // Room for an explicitly requested full script to finish. Length is governed by instructions, never by this cap.
  max_tokens: 1500,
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

function cleanHistory(value: unknown, userMessage: string, keep = MAX_HISTORY): Turn[] {
  if (!Array.isArray(value)) return [];
  const turns = value
    .filter((t): t is Turn => !!t && typeof t === 'object' && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim() !== '')
    .map(t => ({ role: t.role, content: t.content.slice(0, MAX_TURN_CHARS) }));
  // The app includes the message being sent as the last history turn. Send it once.
  const last = turns[turns.length - 1];
  if (last && last.role === 'user' && last.content === userMessage) turns.pop();
  return turns.slice(-keep);
}

export function buildCandidateRequest(input: { userMessage: string; conversationHistory?: unknown; profileFacts?: unknown; memory?: unknown }) {
  // The handoff is looked for in the whole conversation, not only the turns sent to the model.
  const whole = cleanHistory(input.conversationHistory, input.userMessage, Infinity);
  const afterCrisisHandoff = hadCrisisHandoff(whole);
  const history = whole.slice(-MAX_HISTORY);
  const isFirstResponse = !whole.some(t => t.role === 'assistant');
  const memory = typeof input.memory === 'string' ? input.memory.slice(0, MAX_MEMORY_CHARS) : '';
  return {
    isFirstResponse,
    afterCrisisHandoff,
    system: [
      { type: 'text', text: KAI_CANDIDATE_PROMPT, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: buildKaiCandidateContext(cleanFacts(input.profileFacts), isFirstResponse, memory, afterCrisisHandoff) },
    ],
    messages: [...history, { role: 'user' as const, content: input.userMessage.slice(0, MAX_TURN_CHARS) }],
  };
}

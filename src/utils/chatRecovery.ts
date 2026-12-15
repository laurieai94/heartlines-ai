// Who a chat belongs to, and the quick-recovery copy kept in this browser tab.
// A chat belongs to the partner selected when it began; chats saved before labels existed belong to every partner.
import type { ChatMessage } from '@/types/AIInsights';

const KEY = 'current_chat';
const recoveryKey = (userId: string, partnerId?: string | null) => `${KEY}_${userId}_${partnerId || 'unlabelled'}`;
const MAX_AGE_MS = 60 * 60 * 1000;

export const chatBelongsToPartner = (chatPartnerId: string | null | undefined, selectedPartnerId: string | null | undefined): boolean =>
  !chatPartnerId || chatPartnerId === selectedPartnerId;

interface RecoveryCopy {
  userId: string;
  partnerId: string | null;
  conversationId: string | null;
  messages: ChatMessage[];
  timestamp: number;
}

/** Returns the copy only for the same member and partner it was written for. */
export const parseRecovery = (
  raw: string | null,
  reader: { userId: string | null | undefined; partnerId: string | null | undefined; now?: number },
): { conversationId: string | null; messages: ChatMessage[] } | null => {
  if (!raw || !reader.userId) return null;
  try {
    const copy = JSON.parse(raw) as Partial<RecoveryCopy>;
    if (copy.userId !== reader.userId) return null;
    if ((copy.partnerId || null) !== (reader.partnerId || null)) return null;
    if (typeof copy.timestamp !== 'number' || (reader.now ?? Date.now()) - copy.timestamp >= MAX_AGE_MS) return null;
    if (!Array.isArray(copy.messages)) return null;
    return { conversationId: copy.conversationId ?? null, messages: copy.messages };
  } catch {
    return null;
  }
};

let owner: { userId: string | null; partnerId: string | null } = { userId: null, partnerId: null };

/** The member and the open chat's partner; every recovery copy is stamped with both. */
export const setRecoveryOwner = (next: { userId?: string | null; partnerId?: string | null }) => {
  owner = { ...owner, ...next };
};

export const writeRecovery = (copy: { conversationId: string | null; messages: ChatMessage[] }) => {
  if (!owner.userId) return; // never write a copy nobody owns
  try {
    sessionStorage.setItem(recoveryKey(owner.userId, owner.partnerId), JSON.stringify({ ...copy, userId: owner.userId, partnerId: owner.partnerId, timestamp: Date.now() }));
  } catch { /* storage full or unavailable */ }
};

export const readRecovery = (userId: string | null | undefined, partnerId: string | null | undefined) => {
  try {
    return parseRecovery(sessionStorage.getItem(recoveryKey(userId || '', partnerId)), { userId, partnerId });
  } catch {
    return null;
  }
};

export const clearRecovery = () => {
  try { if (owner.userId) sessionStorage.removeItem(recoveryKey(owner.userId, owner.partnerId)); sessionStorage.removeItem(KEY); } catch { /* unavailable */ }
};

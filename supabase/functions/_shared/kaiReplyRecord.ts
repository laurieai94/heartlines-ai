/**
 * Kai's server keeps a private record (a fingerprint, never the text) of every reply it sends.
 * Earlier "Kai" messages arriving from the browser are only passed to the model when they match
 * that record, so a member cannot make Kai believe it said something it never did.
 */

/** Spacing differences never change a fingerprint; must match the one-time SQL registration of existing chats. */
export function normalizeReply(content: string): string {
  return content.replace(/[ \t\n\r]+/g, ' ').replace(/^ +| +$/g, '');
}

export async function replyHash(content: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeReply(content));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Saved before the reply is returned, so the next message can already rely on it. Logs ids and counts only. */
// deno-lint-ignore no-explicit-any
export async function recordReply(service: any, userId: string, content: string, maxChars: number): Promise<void> {
  try {
    const content_hash = await replyHash(content.slice(0, maxChars));
    const { error } = await service.from('kai_reply_records')
      .upsert({ user_id: userId, content_hash }, { onConflict: 'user_id,content_hash', ignoreDuplicates: true });
    if (error) console.error('[KAI REPLY RECORD] save failed:', error.message);
  } catch (e) {
    console.error('[KAI REPLY RECORD] save failed:', e instanceof Error ? e.message : 'unknown error');
  }
}

/**
 * Returns the "Kai" turns the server has no record of sending. When the record cannot be read,
 * every Kai turn is treated as unrecorded: nothing unverified ever reaches the model.
 */
export async function findUnrecordedReplies(
  // deno-lint-ignore no-explicit-any
  service: any, userId: string, turns: Array<{ role: string; content: string }>,
): Promise<Set<string>> {
  const replies = [...new Set(turns.filter(t => t.role === 'assistant').map(t => t.content))];
  if (!replies.length) return new Set();
  const hashes = await Promise.all(replies.map(replyHash));
  let known = new Set<string>();
  try {
    const { data, error } = await service.from('kai_reply_records')
      .select('content_hash').eq('user_id', userId).in('content_hash', hashes);
    if (error) throw new Error(error.message);
    known = new Set((data ?? []).map((r: { content_hash: string }) => r.content_hash));
  } catch (e) {
    console.error('[KAI REPLY RECORD] read failed:', e instanceof Error ? e.message : 'unknown error');
  }
  return new Set(replies.filter((_, i) => !known.has(hashes[i])));
}

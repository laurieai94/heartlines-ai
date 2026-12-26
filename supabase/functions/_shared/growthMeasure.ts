// Launch measurement for a completed exchange. It runs after the reply exists and the
// allowance was counted, sees no message text, and can never fail or delay a chat.
type RpcClient = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ error: { message?: string } | null }> };

const MAX_WAIT_MS = 1500;

/** True when this reply is the one that uses up a free member's monthly allowance. */
export function reachesFreeLimit(tier: string, usedBefore: number, limit: number): boolean {
  return tier === 'begin' && limit > 0 && usedBefore + 1 >= limit;
}

/** Records one successful exchange. Resolves to whether it was written; never rejects. */
export async function recordGrowthExchange(
  client: RpcClient, userId: string, exchangeKey: string, freeLimitReached: boolean,
  log: (message: string) => void = console.error,
): Promise<boolean> {
  try {
    const call = Promise.resolve(client.rpc('record_growth_exchange', {
      p_user_id: userId, p_exchange_key: exchangeKey, p_free_limit_reached: freeLimitReached,
    }));
    const timeout = new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), MAX_WAIT_MS));
    const outcome = await Promise.race([call, timeout]);
    if (outcome === 'timeout') { log('[GROWTH] exchange not recorded: timed out'); return false; }
    if (outcome.error) { log('[GROWTH] exchange not recorded'); return false; }
    return true;
  } catch {
    log('[GROWTH] exchange not recorded');
    return false;
  }
}

/** Hands the work to the runtime after the response when it can, so the member never waits on it. */
export function recordGrowthExchangeInBackground(client: RpcClient, userId: string, exchangeKey: string, freeLimitReached: boolean): void {
  const work = recordGrowthExchange(client, userId, exchangeKey, freeLimitReached);
  try {
    (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime?.waitUntil?.(work);
  } catch { /* the promise above never rejects */ }
}

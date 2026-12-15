// Keep existing live prices unchanged. This module has no provider side effects.
export const CHECKOUT_PRICES = {
  glow: 'price_1SPptv0Qbw5K8bv3ZSnhora7',
  vibe: 'price_1SPpwt0Qbw5K8bv3SylnAw9H',
  unlimited: 'price_1SPpxr0Qbw5K8bv32sY31kqe',
} as const;

export type PaidTier = keyof typeof CHECKOUT_PRICES;
export const TIER_LIMITS: Record<string, number> = { begin: 25, glow: 150, vibe: 300, unlimited: 0 };

// A paid allowance needs a currently active subscription; a lapsed or unpaid plan is the free tier.
export function allowanceTier(sub: { subscribed?: boolean | null; subscription_tier?: string | null } | null | undefined, usageTier?: string | null): string {
  if (sub?.subscribed !== true) return 'begin';
  const tier = (sub.subscription_tier || usageTier || 'begin').toLowerCase();
  return tier in TIER_LIMITS ? tier : 'begin';
}

export function tierForPrice(id: string): PaidTier {
  const tier = (Object.keys(CHECKOUT_PRICES) as PaidTier[]).find(t => CHECKOUT_PRICES[t] === id);
  if (!tier) throw new Error('Unrecognized subscription price');
  return tier;
}

export function blocksNewSubscription(status: string): boolean {
  return ['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused'].includes(status);
}

export function reusableCheckoutUrl(session: {
  mode: string | null; metadata?: Record<string, string> | null; url?: string | null;
}, memberId: string, tier: PaidTier): string | null {
  if (session.mode !== 'subscription') return null;
  if (session.metadata?.user_id === memberId && session.metadata?.tier === tier && session.url) return session.url;
  throw new Error('You already have an unfinished checkout. Complete it or let it expire before choosing another plan.');
}

export function retainedUsageTier(current: string | null, next: string): string {
  if (!current || !(current in TIER_LIMITS)) return next;
  const currentLimit = TIER_LIMITS[current] === 0 ? Infinity : TIER_LIMITS[current];
  const nextLimit = TIER_LIMITS[next] === 0 ? Infinity : TIER_LIMITS[next];
  return currentLimit > nextLimit ? current : next;
}

// Each write must succeed before a webhook is acknowledged. Retrying never resets usage.
export async function persistSubscription(client: any, record: {
  user_id: string; email: string; stripe_customer_id: string | null;
  subscribed: boolean; subscription_tier: string | null; subscription_end: string | null;
}, now = new Date()): Promise<void> {
  const month = now.toISOString().slice(0, 7) + '-01';
  const updated_at = now.toISOString();
  const nextTier = record.subscription_tier || 'begin';
  const { data: usage, error: readError } = await client.from('user_message_usage')
    .select('subscription_tier').eq('user_id', record.user_id).eq('usage_month', month).maybeSingle();
  if (readError) throw new Error('Could not read billing usage');
  const usageTier = retainedUsageTier(usage?.subscription_tier, nextTier);

  const { error: subscriberError } = await client.from('subscribers')
    .upsert({ ...record, updated_at }, { onConflict: 'email' });
  if (subscriberError) throw new Error('Could not save subscription');

  const { error: insertError } = await client.from('user_message_usage').upsert({
    user_id: record.user_id, usage_month: month, subscription_tier: usageTier,
    current_month_usage: 0, updated_at,
  }, { onConflict: 'user_id,usage_month', ignoreDuplicates: true });
  if (insertError) throw new Error('Could not initialize billing usage');

  const { error: updateError } = await client.from('user_message_usage')
    .update({ subscription_tier: usageTier, updated_at })
    .eq('user_id', record.user_id).eq('usage_month', month);
  if (updateError) throw new Error('Could not update billing usage');
}
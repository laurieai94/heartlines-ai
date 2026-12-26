import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn() } }));

import { cleanCreative, costPer, isEmptyDashboard, parseDashboard, rate, showMoney, showPercent } from './growth';
import { reachesFreeLimit, recordGrowthExchange } from '../../supabase/functions/_shared/growthMeasure';

describe('creative label', () => {
  it('keeps a neutral code like c01 and drops anything else', () => {
    expect(cleanCreative('c01')).toBe('c01');
    expect(cleanCreative(' C02 ')).toBe('c02');
    for (const bad of ['sam@example.com', 'c1', 'c001', 'jane-doe', 'c01<script>', '', null, undefined]) {
      expect(cleanCreative(bad as string)).toBeUndefined();
    }
  });
});

describe('dashboard maths with nothing to divide by', () => {
  it('gives no rate rather than 0% when the denominator is zero', () => {
    expect(rate(0, 0)).toBeNull();
    expect(rate(3, 0)).toBeNull();
    expect(showPercent(rate(0, 0))).toBe('—');
    expect(rate(1, 4)).toBe(0.25);
    expect(showPercent(rate(1, 4))).toBe('25%');
  });
  it('gives no cost per activation without spend or without activations', () => {
    expect(costPer(null, 5)).toBeNull();
    expect(costPer(undefined, 5)).toBeNull();
    expect(costPer(30, 0)).toBeNull();
    expect(showMoney(costPer(30, 0))).toBe('—');
    expect(costPer(30, 4)).toBe(7.5);
    expect(showMoney(costPer(30, 4))).toBe('$7.50');
    expect(costPer(0, 4)).toBe(0);
  });
});

describe('reading the totals', () => {
  it('treats a missing number as zero and a missing spend as missing', () => {
    const data = parseDashboard({ from: '2026-12-01', to: '2026-12-26', funnel: {}, spend: [{ creative: 'c01', amount: null }] });
    expect(data?.funnel.signups).toBe(0);
    expect(data?.spend[0]).toEqual({ creative: 'c01', amount: null, asOf: null, signups: 0, activated: 0 });
    expect(data && isEmptyDashboard(data)).toBe(true);
    expect(parseDashboard(null)).toBeNull();
  });
  it('is not empty once a visit or sign-up exists', () => {
    const data = parseDashboard({ funnel: { visits: 2 } });
    expect(data && isEmptyDashboard(data)).toBe(false);
  });
});

describe('chat-side exchange measurement', () => {
  it('flags only the free reply that uses up the allowance', () => {
    expect(reachesFreeLimit('begin', 24, 25)).toBe(true);
    expect(reachesFreeLimit('begin', 23, 25)).toBe(false);
    expect(reachesFreeLimit('glow', 149, 150)).toBe(false);
    expect(reachesFreeLimit('unlimited', 500, 0)).toBe(false);
  });
  it('never throws into the chat when the database call fails, rejects or hangs', async () => {
    const quiet = () => undefined;
    expect(await recordGrowthExchange({ rpc: async () => ({ error: { message: 'function does not exist' } }) }, 'u', 'k', false, quiet)).toBe(false);
    expect(await recordGrowthExchange({ rpc: () => Promise.reject(new Error('network')) }, 'u', 'k', false, quiet)).toBe(false);
    expect(await recordGrowthExchange({ rpc: () => { throw new Error('boom'); } }, 'u', 'k', false, quiet)).toBe(false);
    vi.useFakeTimers();
    const hanging = recordGrowthExchange({ rpc: () => new Promise(() => undefined) }, 'u', 'k', false, quiet);
    await vi.advanceTimersByTimeAsync(1600);
    expect(await hanging).toBe(false);
    vi.useRealTimers();
  });
  it('sends ids and a flag only, never message text', async () => {
    const rpc = vi.fn(async () => ({ error: null }));
    expect(await recordGrowthExchange({ rpc }, 'member', 'key', true)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('record_growth_exchange', { p_user_id: 'member', p_exchange_key: 'key', p_free_limit_reached: true });
  });
});

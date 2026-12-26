import { beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({ canTrack: vi.fn(), readChoice: vi.fn() }));
vi.mock('@/lib/consent', () => consent);
const rpc = vi.hoisted(() => vi.fn(async (..._args: any[]) => ({ error: null as null })));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@/lib/guestProfile', () => ({
  hasAllRequiredAnswers: (profile: any) => profile?.done === true,
  personalProfileStorageKey: (id: string) => `personal_profile_v2_${id}`,
}));

import { syncMeasurement } from './growthSync';
import { recordIgView } from './igEntry';

const now = Date.parse('2026-12-26T12:00:00Z');
const member = (hoursOld: number) => ({ id: 'synthetic-member', created_at: new Date(now - hoursOld * 3_600_000).toISOString() });
const calls = (name: string) => rpc.mock.calls.filter(([called]) => called === name);

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); rpc.mockClear();
  consent.canTrack.mockReset(); consent.readChoice.mockReset();
  window.__lovableEvents = { track: vi.fn() };
});

describe('measurement follows the analytics choice', () => {
  it('enrols a brand-new member once, with the campaign and creative from /ig', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_source=instagram&utm_medium=paid_social&utm_campaign=launch&utm_content=c02', now - 3 * 86_400_000);
    await syncMeasurement(member(1), now);
    await syncMeasurement(member(1), now);
    expect(calls('enroll_growth_measurement')).toHaveLength(1);
    expect(calls('enroll_growth_measurement')[0][1]).toEqual({
      p_entry: 'ig', p_source: 'instagram', p_medium: 'paid_social', p_campaign: 'launch', p_content: 'c02',
    });
  });
  it('drops the campaign after 7 days', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_campaign=launch&utm_content=c01', now - 8 * 86_400_000);
    await syncMeasurement(member(1), now);
    expect(calls('enroll_growth_measurement')[0][1]).toEqual({ p_entry: null, p_source: null, p_medium: null, p_campaign: null, p_content: null });
  });
  it('never enrols a returning member or anyone without consent', async () => {
    consent.canTrack.mockResolvedValue(true);
    await syncMeasurement(member(24 * 30), now);
    expect(calls('enroll_growth_measurement')).toHaveLength(0);
    consent.canTrack.mockResolvedValue(false);
    consent.readChoice.mockReturnValue(null);
    await syncMeasurement(member(1), now);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('records nothing for a visitor who has not allowed analytics', async () => {
    consent.canTrack.mockResolvedValue(false);
    await recordIgView('?utm_campaign=launch&utm_content=c01', now);
    expect(rpc).not.toHaveBeenCalled();
    expect(localStorage.getItem('heartlines_entry')).toBeNull();
  });
  it('turning analytics off forgets the campaign on the device and removes the member\'s measurement', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_campaign=launch&utm_content=c01', now);
    await syncMeasurement(member(1), now);
    expect(localStorage.getItem('heartlines_entry')).not.toBeNull();

    consent.canTrack.mockResolvedValue(false);
    consent.readChoice.mockReturnValue('denied');
    expect(await syncMeasurement(member(1), now)).toBe('off');
    expect(localStorage.getItem('heartlines_entry')).toBeNull();
    expect(calls('forget_growth_measurement')).toHaveLength(1);
    await syncMeasurement(member(1), now);
    expect(calls('forget_growth_measurement')).toHaveLength(1);
  });
  it('notes a finished profile once, and sends no answers', async () => {
    consent.canTrack.mockResolvedValue(true);
    localStorage.setItem('personal_profile_v2_synthetic-member', JSON.stringify({ done: true, secret: 'private answer' }));
    await syncMeasurement(member(1), now);
    await syncMeasurement(member(1), now);
    expect(calls('mark_growth_onboarding')).toHaveLength(1);
    expect(JSON.stringify(rpc.mock.calls)).not.toContain('private answer');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({ canTrack: vi.fn() }));
vi.mock('@/lib/consent', () => consent);
const rpc = vi.hoisted(() => vi.fn(async (..._args: any[]) => ({ error: null as null })));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));

import { growthAttribution, igEntryDestination, readUtm, recordIgView, saveStarterDraft, signupAttribution, takeStarterDraft, trackIg } from './igEntry';

const track = vi.fn();

beforeEach(() => {
  localStorage.clear();
  track.mockReset();
  rpc.mockClear();
  consent.canTrack.mockReset();
  window.__lovableEvents = { track };
});

describe('Instagram entry destination', () => {
  it('sends visitors to the profile builder before sign-up', () => {
    expect(igEntryDestination(false)).toBe('/profile');
  });
  it('keeps signed-in members going straight to Kai', () => {
    expect(igEntryDestination(true)).toBe('/coach');
  });
});

describe('starter draft', () => {
  it('is handed over once as the picked starter text', () => {
    saveStarterDraft('something-off');
    expect(takeStarterDraft()).toBe('i love them, but something feels off.');
    expect(takeStarterDraft()).toBeNull();
  });
  it('ignores a pick older than a day and anything that is not a known starter', () => {
    saveStarterDraft('send-the-text', 0);
    expect(takeStarterDraft(25 * 60 * 60 * 1000)).toBeNull();
    localStorage.setItem('heartlines_starter_draft', JSON.stringify({ id: 'tell kai my secret', at: Date.now() }));
    expect(takeStarterDraft()).toBeNull();
  });
});

describe('campaign labels', () => {
  it('keeps only the three standard labels as short plain tokens', () => {
    expect(readUtm('?utm_source=Instagram&utm_medium=social&utm_campaign=bio&email=a@b.co&utm_content=x')).toEqual({
      utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio',
    });
    expect(readUtm('?utm_source=someone%40example.com%20hi')).toEqual({ utm_source: 'someoneexample.comhi' });
    expect(readUtm('?utm_campaign=' + 'a'.repeat(200)).utm_campaign).toHaveLength(64);
  });
});

describe('consent', () => {
  it('sends nothing and remembers nothing when analytics is refused', async () => {
    consent.canTrack.mockResolvedValue(false);
    await recordIgView('?utm_source=instagram');
    await trackIg('project.ig_cta_clicked', { placement: 'hero' });
    expect(track).not.toHaveBeenCalled();
    expect(signupAttribution()).toEqual({});
  });
  it('records the view and attributes a sign-up within seven days when analytics is allowed', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_source=instagram&utm_medium=social&utm_campaign=bio', 1000);
    expect(track).toHaveBeenCalledWith('project.ig_viewed', { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio' });
    expect(signupAttribution(2000)).toEqual({ entry: 'ig', utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio' });
    expect(signupAttribution(1000 + 8 * 24 * 60 * 60 * 1000)).toEqual({});
  });
});

describe('creative label and first-party visit count', () => {
  it('keeps utm_content only as a neutral code', () => {
    expect(readUtm('?utm_content=c03').utm_content).toBe('c03');
    expect(readUtm('?utm_content=sam@example.com').utm_content).toBeUndefined();
    expect(readUtm('?utm_content=my-name-is-sam').utm_content).toBeUndefined();
  });
  it('with consent, counts one visit per device and carries the creative to sign-up for 7 days', async () => {
    consent.canTrack.mockResolvedValue(true);
    const start = Date.parse('2026-12-20T10:00:00Z');
    await recordIgView('?utm_source=instagram&utm_campaign=launch&utm_content=c01', start);
    await recordIgView('?utm_source=instagram&utm_campaign=launch&utm_content=c01', start + 60_000);
    const views = rpc.mock.calls.filter(([name]) => name === 'record_growth_touch');
    expect(views).toHaveLength(2);
    expect(views[0][1].p_visit).toBe(views[1][1].p_visit);
    expect(views[0][1]).toMatchObject({ p_kind: 'ig_view', p_source: 'instagram', p_campaign: 'launch', p_content: 'c01' });
    expect(growthAttribution(start + 6 * 86_400_000)).toEqual({ entry: 'ig', utm_source: 'instagram', utm_campaign: 'launch', utm_content: 'c01' });
    expect(growthAttribution(start + 8 * 86_400_000)).toEqual({});
  });
  it('keeps the creative code out of the existing visit events', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_campaign=launch&utm_content=c01');
    await trackIg('project.ig_cta_clicked', { placement: 'hero', utm_campaign: 'launch', utm_content: 'c01' });
    for (const [, properties] of track.mock.calls) expect(properties).not.toHaveProperty('utm_content');
    expect(signupAttribution()).not.toHaveProperty('utm_content');
    expect(rpc.mock.calls.filter(([, args]) => args.p_kind === 'ig_cta')).toHaveLength(1);
  });
  it('does not count the sign-in link as a tap toward sign-up', async () => {
    consent.canTrack.mockResolvedValue(true);
    await recordIgView('?utm_content=c01');
    rpc.mockClear();
    await trackIg('project.ig_cta_clicked', { placement: 'sign_in' });
    expect(rpc).not.toHaveBeenCalled();
  });
  it('without consent nothing is stored or sent anywhere', async () => {
    consent.canTrack.mockResolvedValue(false);
    await recordIgView('?utm_content=c01');
    await trackIg('project.ig_cta_clicked', { placement: 'hero' });
    expect(rpc).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
    expect(growthAttribution()).toEqual({});
  });
});

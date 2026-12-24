import { beforeEach, describe, expect, it, vi } from 'vitest';

const consent = vi.hoisted(() => ({ canTrack: vi.fn() }));
vi.mock('@/lib/consent', () => consent);

import { igEntryDestination, readUtm, recordIgView, saveStarterDraft, signupAttribution, takeStarterDraft, trackIg } from './igEntry';

const track = vi.fn();

beforeEach(() => {
  localStorage.clear();
  track.mockReset();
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

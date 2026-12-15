import { beforeEach, describe, it, expect, vi } from 'vitest';
import { canTrack, readChoice, saveChoices } from './consent';

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: false, configurable: true });
  (window as any).consentAskEverywhere = true;
});
describe('analytics consent', () => {
  it('stays off before the visitor chooses in a consent region', async () => {
    expect(await canTrack('analytics')).toBe(false);
  });
  it('acceptance allows tracking and rejection stops it', async () => {
    saveChoices({ analytics: 'granted' });
    expect(await canTrack('analytics')).toBe(true);
    saveChoices({ analytics: 'denied' });
    expect(await canTrack('analytics')).toBe(false);
  });
  it('a browser privacy signal overrides acceptance', async () => {
    saveChoices({ analytics: 'granted' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true });
    expect(readChoice('analytics')).toBe('denied');
    expect(await canTrack('analytics')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { guestAnswers, hasAllRequiredAnswers, parseGuestProfile, shouldAdoptGuestProfile } from './guestProfile';

const complete = {
  name: 'jo',
  pronouns: 'they/them',
  relationshipStatus: 'dating',
  loveLanguage: ['quality time'],
  attachmentStyle: 'secure',
};

describe('visitor profile before sign-up', () => {
  it('moves into an account that has no answers yet', () => {
    expect(shouldAdoptGuestProfile(complete, { name: '', loveLanguage: [] })).toBe(true);
    expect(shouldAdoptGuestProfile(complete, null)).toBe(true);
  });

  it('never replaces answers an account already has', () => {
    expect(shouldAdoptGuestProfile(complete, { name: 'sam' })).toBe(false);
  });

  it('has nothing to move when the visitor answered nothing', () => {
    expect(shouldAdoptGuestProfile({ name: '  ', loveLanguage: [] }, null)).toBe(false);
  });

  it('counts as ready for chat only with all five required answers', () => {
    expect(hasAllRequiredAnswers(complete)).toBe(true);
    expect(hasAllRequiredAnswers({ ...complete, attachmentStyle: '' })).toBe(false);
  });

  it('carries answered questions only', () => {
    expect(guestAnswers({ ...complete, age: '', gender: [], version: '2.0', lastUpdated: 'x' })).toEqual(complete);
  });

  it('discards visitor answers older than 30 days', () => {
    const now = Date.parse('2026-12-23T00:00:00Z');
    const stored = (lastSaved: string) => JSON.stringify({ profile: complete, lastSaved });
    expect(parseGuestProfile(stored('2026-12-01T00:00:00Z'), now)).toEqual(complete);
    expect(parseGuestProfile(stored('2026-11-01T00:00:00Z'), now)).toBeNull();
    expect(parseGuestProfile('not json', now)).toBeNull();
  });
});

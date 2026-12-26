import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanCode, countSignupOnce, emailCodeError, isBrandNewMember } from './emailCode';

vi.mock('@/lib/igEntry', () => ({ signupAttribution: () => ({}) }));
const consent = vi.hoisted(() => ({ canTrack: vi.fn(async () => true) }));
vi.mock('@/lib/consent', () => consent);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const track = vi.fn();
beforeEach(() => { localStorage.clear(); track.mockClear(); (window as any).__lovableEvents = { track }; });
const now = Date.parse('2026-12-23T12:00:00Z');
const member = (minutesOld: number) => ({ id: 'synthetic-member', created_at: new Date(now - minutesOld * 60_000).toISOString() });

describe('emailed sign-in code rules', () => {
  it('accepts a pasted code with spaces or dashes and never more than six digits', () => {
    expect(cleanCode('123 456')).toBe('123456');
    expect(cleanCode('123-456')).toBe('123456');
    expect(cleanCode('12345678')).toBe('123456');
    expect(cleanCode('abc')).toBe('');
  });
  it('counts a sign-up once for a new member and never for a returning sign-in', async () => {
    consent.canTrack.mockResolvedValue(true);
    expect(countSignupOnce(member(2), now)).toBe(true);
    expect(countSignupOnce(member(2), now)).toBe(false);
    await settle();
    expect(track).toHaveBeenCalledTimes(1);
    localStorage.clear();
    expect(countSignupOnce(member(60 * 24 * 30), now)).toBe(false);
    await settle();
    expect(track).toHaveBeenCalledTimes(1);
  });
  it('sends no sign-up event for a member who has not allowed analytics', async () => {
    consent.canTrack.mockResolvedValue(false);
    expect(countSignupOnce(member(2), now)).toBe(true);
    await settle();
    expect(track).not.toHaveBeenCalled();
  });
  it('treats only a just-created account as brand new', () => {
    expect(isBrandNewMember(member(2), now)).toBe(true);
    expect(isBrandNewMember(member(60), now)).toBe(false);
    expect(isBrandNewMember(null, now)).toBe(false);
  });
  it('explains a wrong or expired code and a rate limit without saying whether the email is a member', () => {
    expect(emailCodeError({ message: 'Token has expired or is invalid' })).toMatch(/didn't work or has expired/);
    expect(emailCodeError({ message: 'For security purposes, you can only request this after 42 seconds.' })).toMatch(/42 seconds/);
    expect(emailCodeError({ status: 429, message: 'email rate limit exceeded' })).toMatch(/wait a minute/);
    expect(emailCodeError({ message: 'User not found' })).not.toMatch(/user|account|member/);
  });
});

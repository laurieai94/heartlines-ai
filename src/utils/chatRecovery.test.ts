import { describe, it, expect } from 'vitest';
import { chatBelongsToPartner, parseRecovery } from './chatRecovery';

const now = 1_800_000_000_000;
const copy = (over: Record<string, unknown> = {}) => JSON.stringify({
  userId: 'member-a', partnerId: 'partner-a', conversationId: 'c1',
  messages: [{ id: 1, type: 'user', content: 'synthetic', timestamp: 't' }], timestamp: now - 1000, ...over,
});

describe('a chat belongs to the partner selected when it began', () => {
  it('opens for its own partner', () => expect(chatBelongsToPartner('partner-a', 'partner-a')).toBe(true));
  it('does not open for a different partner', () => expect(chatBelongsToPartner('partner-a', 'partner-b')).toBe(false));
  it('does not open when no partner is selected', () => expect(chatBelongsToPartner('partner-a', null)).toBe(false));
  it('older chats without a label stay available for every partner', () => {
    expect(chatBelongsToPartner(null, 'partner-b')).toBe(true);
    expect(chatBelongsToPartner(undefined, null)).toBe(true);
  });
});

describe('the recovery copy is restored only for its member and partner', () => {
  it('restores for the same member and partner', () => {
    expect(parseRecovery(copy(), { userId: 'member-a', partnerId: 'partner-a', now })?.conversationId).toBe('c1');
  });
  it('is never restored for another member', () => {
    expect(parseRecovery(copy(), { userId: 'member-b', partnerId: 'partner-a', now })).toBeNull();
  });
  it('is never restored for another partner', () => {
    expect(parseRecovery(copy(), { userId: 'member-a', partnerId: 'partner-b', now })).toBeNull();
  });
  it('ignores copies written before owners were recorded', () => {
    expect(parseRecovery(JSON.stringify({ conversationId: 'c1', messages: [], timestamp: now }), { userId: 'member-a', partnerId: null, now })).toBeNull();
  });
  it('expires after an hour', () => {
    expect(parseRecovery(copy({ timestamp: now - 3_600_000 }), { userId: 'member-a', partnerId: 'partner-a', now })).toBeNull();
  });
});

import { vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

describe('a retried save keeps the chat\'s original partner', () => {
  it('sends the original partner with the retry', async () => {
    const { queuedPartnerLabel } = await import('./chatQueue');
    expect(queuedPartnerLabel({ partner_profile_id: 'partner-a' })).toEqual({ partner_profile_id: 'partner-a' });
  });
  it('sends no label for a chat that never had one, so an existing label is not erased', async () => {
    const { queuedPartnerLabel } = await import('./chatQueue');
    expect(queuedPartnerLabel({})).toEqual({});
    expect(queuedPartnerLabel({ partner_profile_id: null })).toEqual({});
  });
});

it('an unlabelled browser copy is not restored under a newly selected partner', () => {
  expect(parseRecovery(copy({ partnerId: null }), { userId: 'member-a', partnerId: 'partner-b', now })).toBeNull();
});

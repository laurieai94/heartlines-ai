import { assertEquals, assertThrows } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { blocksNewSubscription, reusableCheckoutUrl } from '../_shared/stripeBilling.ts';

for (const status of ['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused']) {
  Deno.test(`blocks a second subscription when the existing subscription is ${status}`, () => {
    assertEquals(blocksNewSubscription(status), true);
  });
}
for (const status of ['canceled', 'incomplete_expired']) {
  Deno.test(`allows a new subscription after ${status}`, () => {
    assertEquals(blocksNewSubscription(status), false);
  });
}

Deno.test('an unfinished checkout for the same member and tier reuses its existing link', () => {
  assertEquals(reusableCheckoutUrl({ mode: 'subscription', metadata: { user_id: 'synthetic', tier: 'glow' }, url: 'https://checkout.stripe.com/synthetic' }, 'synthetic', 'glow'), 'https://checkout.stripe.com/synthetic');
});

Deno.test('an unfinished checkout prevents choosing a second paid tier', () => {
  assertThrows(() => reusableCheckoutUrl({ mode: 'subscription', metadata: { user_id: 'synthetic', tier: 'glow' }, url: 'https://checkout.stripe.com/synthetic' }, 'synthetic', 'vibe'));
});

Deno.test('an unfinished checkout is never reused for a different member', () => {
  assertThrows(() => reusableCheckoutUrl({ mode: 'subscription', metadata: { user_id: 'other', tier: 'glow' }, url: 'https://checkout.stripe.com/synthetic' }, 'synthetic', 'glow'));
});
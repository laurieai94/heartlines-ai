import { assertEquals } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { bearerToken, isServiceToken } from './callerGuard.ts';
import { safeAppOrigin } from './appOrigin.ts';
import { allowanceTier } from './stripeBilling.ts';
import { greetingName } from '../notify-waitlist/greeting.ts';

Deno.test('a lapsed plan gets the free allowance even when a paid tier is still recorded', () => {
  assertEquals(allowanceTier({ subscribed: false, subscription_tier: 'unlimited' }, 'vibe'), 'begin');
  assertEquals(allowanceTier(null, 'glow'), 'begin');
});
Deno.test('an active plan gets its own allowance', () => {
  assertEquals(allowanceTier({ subscribed: true, subscription_tier: 'vibe' }, null), 'vibe');
  assertEquals(allowanceTier({ subscribed: true, subscription_tier: 'made-up' }, null), 'begin');
});
Deno.test('payment pages return only to the app, never to a caller-chosen address', () => {
  assertEquals(safeAppOrigin('https://evil.example'), 'https://heartlines.ai');
  assertEquals(safeAppOrigin(null), 'https://heartlines.ai');
  assertEquals(safeAppOrigin('https://www.heartlines.ai'), 'https://www.heartlines.ai');
});
Deno.test('only the exact server key counts as a server caller', () => {
  assertEquals(isServiceToken('secret-key', 'secret-key'), true);
  assertEquals(isServiceToken('secret-kez', 'secret-key'), false);
  assertEquals(isServiceToken(null, 'secret-key'), false);
  assertEquals(isServiceToken('', undefined), false);
  assertEquals(bearerToken('Basic abc'), null);
  assertEquals(bearerToken('Bearer abc'), 'abc');
});
Deno.test('invitation greeting carries letters only', () => {
  assertEquals(greetingName('<img src=x onerror=alert(1)> Sam'), 'img');
  assertEquals(greetingName('Sam Wortman'), 'sam');
  assertEquals(greetingName('<>'), null);
  assertEquals(greetingName(null), null);
});

Deno.test('scheduled checks fail closed when the cron secret is unset', () => {
  assertEquals(isServiceToken(bearerToken(null), undefined), false);
  assertEquals(isServiceToken(bearerToken('Bearer anything'), undefined), false);
  assertEquals(isServiceToken(bearerToken('Bearer cron-test'), 'cron-test'), true);
});

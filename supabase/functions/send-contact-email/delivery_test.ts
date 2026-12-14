import { assertEquals } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { deliveryAccepted } from './delivery.ts';

Deno.test('a send the provider accepted counts as delivered', () => {
  assertEquals(deliveryAccepted({ data: { id: 'synthetic-id' }, error: null }), true);
});
Deno.test('a send the provider refused is not reported as delivered', () => {
  assertEquals(deliveryAccepted({ data: null, error: { message: 'domain not verified' } }), false);
});
Deno.test('a send with no confirmation id is not reported as delivered', () => {
  assertEquals(deliveryAccepted({ data: null, error: null }), false);
  assertEquals(deliveryAccepted(undefined), false);
});

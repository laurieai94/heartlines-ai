import { assertEquals, assertThrows, assertRejects } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { requireVerifiedBillingMember, assertBillingCustomer, resolveBillingCustomer } from './billingIdentity.ts';
const member = { id: 'synthetic-member', email: 'synthetic@example.test', email_confirmed_at: '2026-12-15' };
Deno.test('unconfirmed emails cannot enter billing lookup', () => {
  assertThrows(() => requireVerifiedBillingMember({ ...member, email_confirmed_at: null }));
  requireVerifiedBillingMember(member);
});
Deno.test('another member customer metadata cannot be claimed', () => {
  assertThrows(() => assertBillingCustomer({ id: 'cus_test', email: member.email, metadata: { user_id: 'other' } }, member, null));
});
Deno.test('verified legacy email must match while an existing link survives email changes', () => {
  assertThrows(() => assertBillingCustomer({ id: 'cus_test', email: 'other@example.test' }, member, null));
  assertBillingCustomer({ id: 'cus_test', email: 'old@example.test' }, member, 'cus_test');
});
function fixture(linked: string | null, owners: any[], matches: any[] = []) {
  let listed = false;
  const client = { from() {
    let key = '';
    const chain: any = { select() { return chain; }, eq(k: string) { key = k; return chain; },
      maybeSingle() { return Promise.resolve({ data: { stripe_customer_id: linked }, error: null }); },
      then(resolve: any) { return Promise.resolve({ data: key === 'stripe_customer_id' ? owners : [], error: null }).then(resolve); } };
    return chain;
  } };
  const stripe = { customers: {
    retrieve: async (id: string) => ({ id, email: 'old@example.test', metadata: { user_id: member.id } }),
    list: async () => { listed = true; return { data: matches }; },
  } };
  return { client, stripe, listed: () => listed };
}
Deno.test('member-linked customer is preferred over email search', async () => {
  const f = fixture('cus_test', [{ user_id: member.id }]);
  assertEquals(await resolveBillingCustomer(f.client, f.stripe, member), 'cus_test');
  assertEquals(f.listed(), false);
});
Deno.test('customer linked to another member is refused', async () => {
  const f = fixture(null, [{ user_id: 'other' }], [{ id: 'cus_test', email: member.email }]);
  await assertRejects(() => resolveBillingCustomer(f.client, f.stripe, member));
});
Deno.test('ambiguous legacy customers cannot choose a paid identity', async () => {
  const f = fixture(null, [], [{ id: 'cus_one', email: member.email }, { id: 'cus_two', email: member.email }]);
  await assertRejects(() => resolveBillingCustomer(f.client, f.stripe, member));
});
Deno.test('no billing customer leaves the member on the free path', async () => {
  const f = fixture(null, []);
  assertEquals(await resolveBillingCustomer(f.client, f.stripe, member), null);
});

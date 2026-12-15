import { assertEquals, assertRejects } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { CHECKOUT_PRICES, persistSubscription, retainedUsageTier } from '../_shared/stripeBilling.ts';
import { processBillingEvent } from './handler.ts';

const memberId = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';
const member = { id: memberId, email: 'synthetic@example.test' };
const record = { user_id: memberId, email: member.email, stripe_customer_id: 'cus_synthetic',
  subscribed: true, subscription_tier: 'glow', subscription_end: null };

function fixture(options: { fail?: string; legacy?: boolean; status?: string; mismatch?: boolean; unknownPrice?: boolean } = {}) {
  let subscriber: any = null;
  let usage: any = { user_id: memberId, usage_month: new Date().toISOString().slice(0, 7) + '-01',
    current_month_usage: 73, subscription_tier: 'begin' };
  const calls: any[] = [];
  const pages: number[] = [];
  const client = {
    from(table: string) {
      let operation = 'read';
      let payload: any;
      let settings: any;
      const filters: any = {};
      const execute = () => {
        const name = table === 'subscribers' ? (operation === 'read' ? 'identityRead' : 'subscriberWrite')
          : operation === 'read' ? 'usageRead' : operation === 'upsert' ? 'usageInsert' : 'usageUpdate';
        calls.push({ table, operation, payload, settings, filters: { ...filters } });
        if (options.fail === name) return { data: null, error: { message: 'synthetic write failure' } };
        if (operation === 'read') return { data: table === 'subscribers' ? subscriber : usage, error: null };
        if (table === 'subscribers') subscriber = { ...subscriber, ...payload };
        else if (operation === 'upsert') { if (!usage) usage = payload; }
        else usage = { ...usage, ...payload };
        return { data: null, error: null };
      };
      const chain: any = {
        select() { return chain; },
        eq(key: string, value: any) { filters[key] = value; return chain; },
        maybeSingle() { return Promise.resolve(execute()); },
        upsert(value: any, config: any) { operation = 'upsert'; payload = value; settings = config; return chain; },
        update(value: any) { operation = 'update'; payload = value; return chain; },
        then(resolve: any, reject: any) { return Promise.resolve(execute()).then(resolve, reject); },
      };
      return chain;
    },
    auth: { admin: {
      getUserById(id: string) { return Promise.resolve({ data: { user: id === memberId ? member : null }, error: null }); },
      listUsers({ page }: { page: number }) {
        pages.push(page);
        return Promise.resolve({ data: { users: page === 1 ? Array.from({ length: 1000 }, (_, i) => ({ id: 'synthetic-'+i, email: 'other-'+i+'@example.test' })) : [member] }, error: null });
      },
    } },
  };
  const subscription = { id: 'sub_synthetic', customer: 'cus_synthetic', status: options.status || 'active',
    current_period_end: 2000000000, metadata: options.legacy ? {} : { user_id: memberId },
    items: { data: [{ price: { id: options.unknownPrice ? 'price_unknown' : CHECKOUT_PRICES.glow } }] } };
  const stripe = {
    subscriptions: { retrieve: () => Promise.resolve(subscription) },
    customers: { retrieve: () => Promise.resolve({ id: 'cus_synthetic', email: member.email,
      metadata: options.mismatch ? { user_id: otherId } : {} }) },
  };
  const event = { type: 'checkout.session.completed', data: { object: {
    mode: 'subscription', subscription: 'sub_synthetic',
    metadata: options.legacy ? {} : { user_id: memberId },
  } } };
  return { client, stripe, event, calls, pages, subscriber: () => subscriber, usage: () => usage };
}

Deno.test('checkout completion links the verified member and preserves used messages', async () => {
  const f = fixture();
  await processBillingEvent(f.event, f.stripe, f.client);
  assertEquals(f.subscriber().user_id, memberId);
  assertEquals(f.subscriber().subscription_tier, 'glow');
  assertEquals(f.usage().current_month_usage, 73);
  assertEquals(f.usage().subscription_tier, 'glow');
});

Deno.test('a repeated payment notification never resets member usage', async () => {
  const f = fixture();
  await processBillingEvent(f.event, f.stripe, f.client);
  await processBillingEvent(f.event, f.stripe, f.client);
  assertEquals(f.usage().current_month_usage, 73);
  const inserts = f.calls.filter(c => c.table === 'user_message_usage' && c.operation === 'upsert');
  assertEquals(inserts.every(c => c.settings.ignoreDuplicates === true), true);
});

for (const fail of ['identityRead', 'usageRead', 'subscriberWrite', 'usageInsert', 'usageUpdate']) {
  Deno.test(`payment notification is not acknowledged after ${fail} fails`, async () => {
    const f = fixture({ fail });
    await assertRejects(() => processBillingEvent(f.event, f.stripe, f.client));
  });
}

Deno.test('legacy billing lookup searches beyond the first page of members', async () => {
  const f = fixture({ legacy: true });
  await processBillingEvent(f.event, f.stripe, f.client);
  assertEquals(f.pages, [1, 2]);
  assertEquals(f.subscriber().user_id, memberId);
});

Deno.test('conflicting member identities cannot activate a plan', async () => {
  const f = fixture({ mismatch: true });
  await assertRejects(() => processBillingEvent(f.event, f.stripe, f.client), Error, 'identity mismatch');
  assertEquals(f.subscriber(), null);
});

Deno.test('unknown Stripe price is not silently treated as a free plan', async () => {
  const f = fixture({ unknownPrice: true });
  await assertRejects(() => processBillingEvent(f.event, f.stripe, f.client), Error, 'Unrecognized subscription price');
  assertEquals(f.subscriber(), null);
});

Deno.test('a delayed checkout event cannot reactivate a currently canceled subscription', async () => {
  const f = fixture({ status: 'canceled' });
  await processBillingEvent(f.event, f.stripe, f.client);
  assertEquals(f.subscriber().subscribed, false);
  assertEquals(f.subscriber().subscription_tier, null);
});

for (const type of ['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'invoice.payment_succeeded', 'checkout.session.async_payment_succeeded']) {
  Deno.test(`${type} uses the same checked member persistence`, async () => {
    const f = fixture();
    const object = type.startsWith('customer.subscription.') ? { id: 'sub_synthetic' } : f.event.data.object;
    await processBillingEvent({ type, data: { object } }, f.stripe, f.client);
    assertEquals(f.subscriber().user_id, memberId);
    assertEquals(f.usage().current_month_usage, 73);
  });
}

Deno.test('downgrades keep the current month allowance while upgrades apply immediately', () => {
  assertEquals(retainedUsageTier('vibe', 'glow'), 'vibe');
  assertEquals(retainedUsageTier('glow', 'vibe'), 'vibe');
  assertEquals(retainedUsageTier('unlimited', 'begin'), 'unlimited');
});

Deno.test('persisting a subscription cannot acknowledge a failed usage save', async () => {
  const f = fixture({ fail: 'usageUpdate' });
  await assertRejects(() => persistSubscription(f.client, record), Error, 'Could not update billing usage');
  assertEquals(f.usage().current_month_usage, 73);
});

Deno.test('the closing event for a deleted account is acknowledged without writing anything', async () => {
  const f = fixture({ status: 'canceled' });
  const sub: any = await f.stripe.subscriptions.retrieve();
  sub.metadata = { account_deleted: 'true' };
  await processBillingEvent({ type: 'customer.subscription.deleted', data: { object: { id: 'sub_synthetic' } } }, f.stripe, f.client);
  assertEquals(f.calls.length, 0);
});

Deno.test('a deleted-account mark cannot hide a subscription that is still active', async () => {
  const f = fixture();
  const sub: any = await f.stripe.subscriptions.retrieve();
  sub.metadata = { user_id: memberId, account_deleted: 'true' };
  await processBillingEvent(f.event, f.stripe, f.client);
  assertEquals(f.subscriber().subscribed, true);
});

Deno.test('no-customer billing refresh preserves consumed free messages on every retry', async () => {
  const f = fixture();
  const free = { ...record, stripe_customer_id: null, subscribed: false, subscription_tier: 'begin' };
  await persistSubscription(f.client, free);
  await persistSubscription(f.client, free);
  assertEquals(f.usage().current_month_usage, 73);
  assertEquals(f.subscriber().subscribed, false);
  const writes = f.calls.filter(c => c.table === 'user_message_usage' && c.operation === 'update');
  assertEquals(writes.every(c => !('current_month_usage' in c.payload)), true);
});

import { persistSubscription, tierForPrice } from '../_shared/stripeBilling.ts';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const objectId = (value: any): string | null => typeof value === 'string' ? value : value?.id || null;

// Only called after Stripe signature verification. Read current provider state so
// delayed/repeated notifications cannot reactivate an already canceled subscription.
export async function processBillingEvent(event: any, stripe: any, client: any): Promise<void> {
  const supported = ['checkout.session.completed', 'checkout.session.async_payment_succeeded',
    'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
    'invoice.payment_succeeded'];
  if (!supported.includes(event.type)) return;
  const object = event.data.object;
  const checkout = event.type.startsWith('checkout.session.');
  if (checkout && object.mode !== 'subscription') return;
  const subscriptionId = event.type.startsWith('customer.subscription.')
    ? object.id : objectId(object.subscription);
  if (!subscriptionId) {
    if (!checkout) return; // A one-time invoice has no subscription to activate.
    throw new Error('Missing checkout subscription');
  }
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  // A member who deleted their account has nothing left to update once the subscription is closed.
  if (subscription.metadata?.account_deleted === 'true'
    && ['canceled', 'incomplete_expired'].includes(subscription.status)) return;
  const customerId = objectId(subscription.customer);
  if (!customerId) throw new Error('Missing subscription customer');
  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted) throw new Error('Billing customer is deleted');

  const { data: linked, error: linkError } = await client.from('subscribers')
    .select('user_id,email').eq('stripe_customer_id', customerId).maybeSingle();
  if (linkError) throw new Error('Could not read billing account');

  const ids = [linked?.user_id, subscription.metadata?.user_id,
    checkout ? object.metadata?.user_id : null, checkout ? object.client_reference_id : null,
    customer.metadata?.user_id].filter(Boolean);
  if (ids.some(id => !uuid.test(id)) || new Set(ids).size > 1) {
    throw new Error('Billing identity mismatch');
  }
  let member: { id: string; email: string } | null = null;
  if (ids.length) {
    const { data, error } = await client.auth.admin.getUserById(ids[0]);
    if (error || !data?.user?.email) throw new Error('Could not verify billing member');
    member = data.user;
  } else {
    // Existing subscriptions may predate server-authored member metadata.
    // Search every page, not just the first 50 users, and reject ambiguity.
    const email = (customer.email || linked?.email || '').trim().toLowerCase();
    if (!email) throw new Error('Missing legacy billing email');
    for (let page = 1; ; page++) {
      const { data, error } = await client.auth.admin.listUsers({ page, perPage: 1000 });
      if (error || !data?.users) throw new Error('Could not resolve legacy billing member');
      for (const user of data.users) {
        if (user.email?.toLowerCase() === email) {
          if (member && member.id !== user.id) throw new Error('Ambiguous billing member');
          member = user;
        }
      }
      if (data.users.length < 1000) break;
    }
  }
  if (!member?.email) throw new Error('Billing member not found');

  // Refuse to overwrite a different member/customer association on email conflict.
  const { data: existing, error: existingError } = await client.from('subscribers')
    .select('user_id,stripe_customer_id').eq('email', member.email).maybeSingle();
  if (existingError) throw new Error('Could not verify existing subscription');
  if (existing?.user_id && existing.user_id !== member.id) throw new Error('Member association mismatch');
  if (existing?.stripe_customer_id && existing.stripe_customer_id !== customerId) {
    throw new Error('Customer association mismatch');
  }

  const subscribed = ['active', 'trialing'].includes(subscription.status);
  const terminated = ['canceled', 'incomplete_expired'].includes(subscription.status);
  const tier = terminated ? null : tierForPrice(subscription.items.data[0]?.price?.id);
  const timestamp = subscription.current_period_end;
  const end = timestamp ? new Date(timestamp * 1000) : null;
  if (end && !Number.isFinite(end.getTime())) throw new Error('Invalid subscription end');
  await persistSubscription(client, {
    user_id: member.id, email: member.email, stripe_customer_id: customerId,
    subscribed, subscription_tier: tier,
    subscription_end: terminated ? null : end?.toISOString() || null,
  });
}
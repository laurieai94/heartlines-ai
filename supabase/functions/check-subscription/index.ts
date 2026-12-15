import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { allowanceTier, persistSubscription, TIER_LIMITS } from '../_shared/stripeBilling.ts';
import { requireVerifiedBillingMember, resolveBillingCustomer } from '../_shared/billingIdentity.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const schema = z.object({ skipStripe: z.boolean().optional() });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const header = req.headers.get('Authorization');
    if (!header?.startsWith('Bearer ')) return json({ error: 'Please sign in to check billing.' }, 401);
    const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
      auth: { persistSession: false },
    });
    const { data, error } = await client.auth.getUser(header.slice(7));
    const user = data?.user;
    if (error || !user?.email) return json({ error: 'Please sign in to check billing.' }, 401);
    try { requireVerifiedBillingMember(user); }
    catch { return json({ error: 'Please confirm your email before checking billing.' }, 403); }
    const text = await req.text();
    let body: unknown;
    try { body = text ? JSON.parse(text) : {}; }
    catch { return json({ error: 'Invalid billing request.' }, 400); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return json({ error: 'Invalid billing request.', fields: parsed.error.flatten() }, 400);
    const month = new Date().toISOString().slice(0, 7) + '-01';

    if (!parsed.data.skipStripe) {
      const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', { apiVersion: '2023-10-16' });
      const customerId = await resolveBillingCustomer(client, stripe, user);
      let subscribed = false;
      let tier = 'begin';
      let end: string | null = null;
      if (customerId) {
        const subscriptions = await stripe.subscriptions.list({ customer: customerId, status: 'active', limit: 2 });
        if (subscriptions.data.length > 1) throw new Error('Multiple active subscriptions require billing review');
        const subscription = subscriptions.data[0];
        if (subscription) {
          if (subscription.metadata?.user_id && subscription.metadata.user_id !== user.id) throw new Error('Billing identity mismatch');
          subscribed = true;
          end = new Date(subscription.current_period_end * 1000).toISOString();
          // Preserve the existing amount aliases; changing the price catalog is separate work.
          const amount = subscription.items.data[0].price.unit_amount || 0;
          if (amount === 1900) tier = 'glow';
          else if (amount === 2900) tier = 'vibe';
          else if ([3900, 4900, 5900].includes(amount)) tier = 'unlimited';
          else throw new Error('Unrecognized subscription price');
        }
      }
      await persistSubscription(client, {
        user_id: user.id, email: user.email, stripe_customer_id: customerId,
        subscribed, subscription_tier: tier, subscription_end: end,
      });
    }
    const { data: sub, error: subError } = await client.from('subscribers').select('subscribed, subscription_tier, subscription_end')
      .eq('user_id', user.id).maybeSingle();
    const { data: usage, error: usageError } = await client.from('user_message_usage').select('current_month_usage, subscription_tier')
      .eq('user_id', user.id).eq('usage_month', month).maybeSingle();
    if (subError || usageError) throw new Error('Could not read billing state');
    // Retained usage tiers apply only while the subscription is still active.
    const tier = allowanceTier(sub, usage?.subscription_tier);
    console.log('[CHECK-SUBSCRIPTION] refreshed', { userId: user.id, subscribed: sub?.subscribed === true });
    return json({ subscribed: sub?.subscribed === true, subscription_tier: tier,
      subscription_end: sub?.subscription_end || null, message_limit: TIER_LIMITS[tier],
      messages_used: usage?.current_month_usage || 0 });
  } catch {
    console.error('[CHECK-SUBSCRIPTION] refresh failed');
    return json({ error: 'Unable to check billing. Please try again.' }, 500);
  }
});

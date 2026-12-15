import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { safeAppOrigin } from '../_shared/appOrigin.ts';
import { CHECKOUT_PRICES, blocksNewSubscription, reusableCheckoutUrl } from '../_shared/stripeBilling.ts';

const checkoutSchema = z.object({
  tier: z.enum(['glow', 'vibe', 'unlimited']),
  returnUrl: z.enum(['/plans', '/pricing', '/account', '/coach', '/profile']).optional(),
});

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Please sign in to subscribe.' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data, error: authError } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (authError || !user?.email) {
      return new Response(JSON.stringify({ error: 'Please sign in to subscribe.' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!user.email_confirmed_at) {
      return new Response(JSON.stringify({ error: 'Please confirm your email before subscribing.' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const appOrigin = safeAppOrigin(req.headers.get('origin'));
    logStep("User authenticated", { userId: user.id });

    const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Invalid checkout request.' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { tier, returnUrl } = parsed.data;
    const priceIds = CHECKOUT_PRICES;
    
    logStep("Tier validated", { tier, priceId: priceIds[tier as keyof typeof priceIds] });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { 
      apiVersion: "2023-10-16" 
    });

    // Read the caller's existing link, including when their email has changed.
    const callerClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: linked, error: linkError } = await callerClient.from('subscribers')
      .select('stripe_customer_id').eq('user_id', user.id).maybeSingle();
    if (linkError) throw new Error('Could not check existing billing account');
    const customerIds = new Set<string>();
    if (linked?.stripe_customer_id) customerIds.add(linked.stripe_customer_id);
    for await (const customer of stripe.customers.list({ email: user.email, limit: 100 })) {
      customerIds.add(customer.id);
    }
    for (const id of customerIds) {
      for await (const sub of stripe.subscriptions.list({ customer: id, status: 'all', limit: 100 })) {
        if (blocksNewSubscription(sub.status)) {
          return new Response(JSON.stringify({ error: "You already have an ongoing subscription. Manage your existing plan from your account page." }), {
            status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }
    }
    const customerId = customerIds.values().next().value || (await stripe.customers.create({
      email: user.email, metadata: { user_id: user.id },
    }, { idempotencyKey: `heartlines-customer-${user.id}` })).id;

    // Reuse an unfinished checkout instead of creating multiple payable links.
    for await (const pending of stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 100 })) {
      try {
        const url = reusableCheckoutUrl(pending, user.id, tier);
        if (url) return new Response(JSON.stringify({ url }), {
            status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
      } catch {
        return new Response(JSON.stringify({ error: 'You already have an unfinished checkout. Complete it or let it expire before choosing another plan.' }), {
          status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [
        {
          price: priceIds[tier as keyof typeof priceIds],
          quantity: 1,
        },
      ],
      mode: "subscription",
      client_reference_id: user.id,
      subscription_data: { metadata: { user_id: user.id, tier } },
      success_url: `${appOrigin}/coach?upgraded=true`,
      cancel_url: `${appOrigin}${returnUrl || '/plans'}`,
      metadata: {
        tier: tier,
        user_id: user.id
      }
    }, { idempotencyKey: `heartlines-checkout-${user.id}-${Math.floor(Date.now() / 1800000)}` });

    logStep("Checkout session created", { sessionId: session.id });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    
    // Return 400 for client errors (duplicate subscription, invalid tier, etc.)
    const isClientError = errorMessage.includes("already subscribed") || 
                          errorMessage.includes("Invalid subscription tier");
    
    return new Response(JSON.stringify({ error: 'Unable to open checkout. Please try again or manage your existing plan from your account.' }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: isClientError ? 400 : 500,
    });
  }
});
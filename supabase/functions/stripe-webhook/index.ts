import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.21.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { processBillingEvent } from './handler.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const reply = (body: object, status: number) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
  const signature = req.headers.get('stripe-signature');
  if (!signature) return reply({ error: 'Missing signature' }, 400);
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!key || !webhookSecret) return reply({ error: 'Payment notifications are unavailable.' }, 500);
  const stripe = new Stripe(key, { apiVersion: '2023-10-16' });
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await req.text(), signature, webhookSecret);
  } catch {
    return reply({ error: 'Invalid signature' }, 400);
  }
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
    await processBillingEvent(event, stripe, supabase);
    console.log('[Stripe Webhook] Saved event', { eventId: event.id, type: event.type });
    return reply({ received: true }, 200);
  } catch (error) {
    console.error('[Stripe Webhook] Event not saved', { eventId: event.id, type: event.type, reason: error instanceof Error ? error.message : 'Unknown failure' });
    // Stripe must retry: never acknowledge failed identity lookup or persistence.
    return reply({ error: 'Payment update could not be saved. Please retry.' }, 500);
  }
});

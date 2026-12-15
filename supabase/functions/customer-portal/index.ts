import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { safeAppOrigin } from '../_shared/appOrigin.ts';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Please sign in to manage billing.' }, 401);
    const token = authHeader.slice(7);

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) return json({ error: 'Please sign in to manage billing.' }, 401);
    // An unconfirmed address proves nothing about who owns the billing account.
    if (!user.email_confirmed_at) return json({ error: 'Please confirm your email before managing billing.' }, 403);

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: "2023-10-16" });

    // Prefer the billing account the payment system linked to this member; members cannot edit that record.
    const { data: linked, error: linkError } = await supabaseClient.from('subscribers')
      .select('stripe_customer_id').eq('user_id', user.id).maybeSingle();
    if (linkError) throw new Error('Could not read billing link');
    let customerId: string | null = linked?.stripe_customer_id ?? null;
    if (!customerId) {
      const customers = await stripe.customers.list({ email: user.email, limit: 1 });
      customerId = customers.data[0]?.id ?? null;
    }
    if (!customerId) return json({ error: 'No billing account found for this member.' }, 404);

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${safeAppOrigin(req.headers.get("origin"))}/pricing`,
    });
    console.log('[CUSTOMER-PORTAL] session created for member', user.id);

    return json({ url: portalSession.url }, 200);
  } catch (error) {
    console.error('[CUSTOMER-PORTAL] error:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'Unable to open billing. Please try again.' }, 500);
  }
});

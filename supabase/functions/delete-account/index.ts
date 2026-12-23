import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { deleteMemberAccount } from './handler.ts';

// The member proves who they are with their password, or with a fresh emailed code when they have none.
const bodySchema = z.object({
  confirmation: z.literal('DELETE'),
  password: z.string().min(1).max(200).optional(),
  code: z.string().regex(/^\d{6,10}$/).optional(),
}).refine((body) => !!body.password !== !!body.code, { message: 'Send a password or a code.', path: ['password'] });

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
  if (!url || !anonKey || !serviceKey || !stripeKey) return json({ error: 'Deletion is not available right now.' }, 500);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Please sign in.' }, 401);
    const anon = createClient(url, anonKey, { auth: { persistSession: false } });
    const { data, error: authError } = await anon.auth.getUser(authHeader.replace('Bearer ', ''));
    const user = data?.user;
    if (authError || !user?.email) return json({ error: 'Please sign in.' }, 401);

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    // A signed-in browser alone is not enough: the member proves the password, or a fresh emailed code, again.
    const verifier = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    if (parsed.data.password) {
      const { error: passwordError } = await verifier.auth.signInWithPassword({ email: user.email, password: parsed.data.password });
      if (passwordError) return json({ error: 'Invalid password.' }, 403);
    } else {
      const { data: checked, error: codeError } = await verifier.auth.verifyOtp({ email: user.email, token: parsed.data.code!, type: 'email' });
      if (codeError || checked?.user?.id !== user.id) return json({ error: 'Invalid code.' }, 403);
    }

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' });
    await deleteMemberAccount({ id: user.id, email: user.email }, { stripe, admin });
    console.log('[DELETE-ACCOUNT] account removed');
    return json({ deleted: true }, 200);
  } catch (error) {
    console.error('[DELETE-ACCOUNT] failed:', error instanceof Error ? error.message : 'unknown');
    return json({ error: 'We could not finish deleting your account. Your subscription may already be cancelled and some data removed. Please retry to finish.' }, 500);
  }
});

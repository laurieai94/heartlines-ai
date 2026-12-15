import { createClient } from 'npm:@supabase/supabase-js@2';

// Internal functions (alerts, budget, waitlist release) are reachable from the internet,
// so each one checks its caller here: another server function or a verified admin.
export function bearerToken(header: string | null): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export function isServiceToken(token: string | null, serviceKey: string | undefined): boolean {
  if (!token || !serviceKey || token.length !== serviceKey.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ serviceKey.charCodeAt(i);
  return diff === 0;
}

/** Returns 0 when the caller is trusted, otherwise the status to refuse with. */
export async function refuseUnlessServiceOrAdmin(req: Request): Promise<0 | 401 | 403> {
  const token = bearerToken(req.headers.get('Authorization'));
  if (!token) return 401;
  if (isServiceToken(token, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))) return 0;
  const caller = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data, error } = await caller.auth.getUser(token);
  if (error || !data.user) return 401;
  const { data: isAdmin, error: roleError } = await caller.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
  return !roleError && isAdmin === true ? 0 : 403;
}

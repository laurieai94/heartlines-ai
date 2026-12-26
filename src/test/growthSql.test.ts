// Runs the reviewable launch-measurement script against a throwaway in-memory Postgres
// with made-up members. It never connects to heartlines' real database.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = readFileSync(resolve(process.cwd(), 'docs/launch-measurement/launch_measurement.sql'), 'utf8');

// The smallest stand-in for the parts of the real database the script relies on.
const STAND_IN = `
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE TABLE auth.users (id uuid PRIMARY KEY);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
  CREATE TABLE public.user_roles (user_id uuid NOT NULL, role public.app_role NOT NULL);
  CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
    AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
  CREATE TABLE public.profiles (
    user_id uuid NOT NULL UNIQUE REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE public.subscribers (user_id uuid, subscribed boolean NOT NULL DEFAULT false, subscription_tier text);
`;

const ADMIN = '00000000-0000-4000-8000-0000000000aa';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const visit = (n: number) => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`;
const key = (n: number) => `22222222-2222-4222-8222-${String(n).padStart(12, '0')}`;

let db: PGlite;

/** Runs one statement as a role, optionally signed in as a made-up member. */
const as = async (role: 'anon' | 'authenticated' | 'service_role', uid: string | null, sql: string) => {
  await db.exec(`SELECT set_config('test.uid', '${uid ?? ''}', false); SET ROLE ${role};`);
  try { return (await db.query<Record<string, any>>(sql)).rows; }
  finally { await db.exec('RESET ROLE'); }
};
const root = async (sql: string) => (await db.query<Record<string, any>>(sql)).rows;
const refused = async (run: Promise<unknown>) => { await expect(run).rejects.toThrow(/permission denied|not authorized|not authenticated/i); };

const addMember = async (n: number, ageHours = 1) => {
  await db.exec(`INSERT INTO auth.users (id) VALUES ('${id(n)}');
    INSERT INTO public.profiles (user_id, created_at) VALUES ('${id(n)}', now() - interval '${ageHours} hours');`);
};
const enroll = (n: number, content: string | null = 'c01', campaign: string | null = 'launch') =>
  as('authenticated', id(n), `SELECT public.enroll_growth_measurement('ig', 'instagram', 'paid_social', ${campaign ? `'${campaign}'` : 'NULL'}, ${content ? `'${content}'` : 'NULL'}) AS ok`);
const exchange = (n: number, k: number, freeLimit = false) =>
  as('service_role', null, `SELECT public.record_growth_exchange('${id(n)}', '${key(k)}', ${freeLimit})`);
const minutesPass = (n: number, minutes: number) =>
  db.exec(`UPDATE public.growth_members SET last_exchange_at = last_exchange_at - interval '${minutes} minutes' WHERE user_id = '${id(n)}'`);
const memberRow = async (n: number) => (await root(`SELECT * FROM public.growth_members WHERE user_id = '${id(n)}'`))[0];
const dashboard = async (from = `current_date - 60`, to = `current_date + 1`) =>
  (await as('authenticated', ADMIN, `SELECT public.get_growth_dashboard((${from})::date, (${to})::date) AS d`))[0].d;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(STAND_IN);
  await db.exec(SCRIPT);
  await db.exec(`INSERT INTO auth.users (id) VALUES ('${ADMIN}');
    INSERT INTO public.profiles (user_id, created_at) VALUES ('${ADMIN}', now() - interval '90 days');
    INSERT INTO public.user_roles VALUES ('${ADMIN}', 'admin');`);
}, 60_000);

beforeEach(async () => {
  await db.exec(`RESET ROLE; DELETE FROM public.growth_touches; DELETE FROM public.growth_spend; DELETE FROM public.subscribers;
    DELETE FROM auth.users WHERE id <> '${ADMIN}';`);
});

describe('access', () => {
  it('lets no browser role read or write the measurement tables', async () => {
    for (const table of ['growth_touches', 'growth_members', 'growth_active_days', 'growth_spend']) {
      for (const role of ['anon', 'authenticated'] as const) {
        await refused(as(role, id(1), `SELECT * FROM public.${table}`));
        await refused(as(role, id(1), `DELETE FROM public.${table}`));
      }
    }
    await refused(as('authenticated', id(1), `INSERT INTO public.growth_spend VALUES ('c01', 5, current_date)`));
  });
  it('gives the totals and the spend form to admins only', async () => {
    await addMember(1);
    await refused(as('anon', null, `SELECT public.get_growth_dashboard(current_date - 7, current_date)`));
    await refused(as('authenticated', id(1), `SELECT public.get_growth_dashboard(current_date - 7, current_date)`));
    await refused(as('authenticated', id(1), `SELECT public.set_growth_spend('c01', 10, current_date)`));
    await refused(as('anon', null, `SELECT public.set_growth_spend('c01', 10, current_date)`));
    expect(await dashboard()).toHaveProperty('funnel');
  });
  it('lets only the server count an exchange', async () => {
    await addMember(1); await enroll(1);
    await refused(as('authenticated', id(1), `SELECT public.record_growth_exchange('${id(1)}', '${key(1)}', false)`));
    await refused(as('anon', null, `SELECT public.record_growth_exchange('${id(1)}', '${key(1)}', false)`));
    expect((await memberRow(1)).exchange_count).toBe(0);
  });
  it('returns totals only: no member id anywhere in the result', async () => {
    await addMember(1); await enroll(1); await exchange(1, 1);
    expect(JSON.stringify(await dashboard())).not.toContain(id(1));
  });
});

describe('attribution', () => {
  it('stores clean labels and drops anything that is not a neutral code', async () => {
    await addMember(1); await addMember(2);
    await enroll(1, 'c02');
    await as('authenticated', id(2), `SELECT public.enroll_growth_measurement('ig', 'Sam Wortman', 'paid_social', 'launch', 'sam@example.com')`);
    expect(await memberRow(1)).toMatchObject({ entry: 'ig', utm_source: 'instagram', utm_campaign: 'launch', utm_content: 'c02' });
    expect(await memberRow(2)).toMatchObject({ utm_source: null, utm_content: null, utm_campaign: 'launch' });
  });
  it('keeps the first attribution and never enrols an older account', async () => {
    await addMember(1); await addMember(2, 30);
    await enroll(1, 'c01'); await enroll(1, 'c03');
    expect((await memberRow(1)).utm_content).toBe('c01');
    expect((await enroll(2))[0].ok).toBe(false);
    expect(await memberRow(2)).toBeUndefined();
  });
  it('counts a visit once per day however often the page reloads', async () => {
    for (let i = 0; i < 3; i++) await as('anon', null, `SELECT public.record_growth_touch('ig_view', '${visit(1)}', 'instagram', 'paid_social', 'launch', 'c01')`);
    await as('anon', null, `SELECT public.record_growth_touch('ig_cta', '${visit(1)}', 'instagram', 'paid_social', 'launch', 'c01')`);
    await as('anon', null, `SELECT public.record_growth_touch('page_view', '${visit(2)}', NULL, NULL, NULL, NULL)`);
    const d = await dashboard();
    expect(d.funnel.visits).toBe(1);
    expect(d.funnel.cta_clicks).toBe(1);
  });
  it('breaks the funnel down by campaign and creative', async () => {
    await as('anon', null, `SELECT public.record_growth_touch('ig_view', '${visit(1)}', 'instagram', 'paid_social', 'launch', 'c01')`);
    await as('anon', null, `SELECT public.record_growth_touch('ig_view', '${visit(2)}', 'instagram', 'paid_social', 'launch', 'c02')`);
    await addMember(1); await addMember(2); await addMember(3);
    await enroll(1, 'c01'); await enroll(2, 'c01'); await enroll(3, null, null);
    await exchange(1, 1); await exchange(1, 2);
    const rows = (await dashboard()).breakdown;
    expect(rows.find((r: any) => r.creative === 'c01')).toMatchObject({ campaign: 'launch', visits: 1, signups: 2, activated: 1 });
    expect(rows.find((r: any) => r.creative === 'c02')).toMatchObject({ visits: 1, signups: 0, activated: 0 });
    expect(rows.find((r: any) => r.creative === '' && r.campaign === '')).toMatchObject({ signups: 1 });
  });
});

describe('consent', () => {
  it('counts nothing for a member who never allowed measurement', async () => {
    await addMember(1);
    await exchange(1, 1); await exchange(1, 2);
    expect(await memberRow(1)).toBeUndefined();
    const d = await dashboard();
    expect(d.funnel).toMatchObject({ new_accounts: 1, signups: 0, activated: 0 });
  });
  it('removes a member\'s measurement when they turn it off, and stays off afterwards', async () => {
    await addMember(1); await enroll(1); await exchange(1, 1);
    await as('authenticated', id(1), `SELECT public.forget_growth_measurement()`);
    expect(await memberRow(1)).toBeUndefined();
    expect(await root(`SELECT 1 FROM public.growth_active_days`)).toHaveLength(0);
    await exchange(1, 2); await exchange(1, 3);
    expect(await memberRow(1)).toBeUndefined();
  });
  it('removes everything when the account is deleted', async () => {
    await addMember(1); await enroll(1); await exchange(1, 1);
    await db.exec(`DELETE FROM auth.users WHERE id = '${id(1)}'`);
    expect(await root(`SELECT 1 FROM public.growth_members UNION ALL SELECT 1 FROM public.growth_active_days`)).toHaveLength(0);
  });
});

describe('activation', () => {
  it('happens once, on the second complete exchange of one sitting', async () => {
    await addMember(1); await enroll(1);
    await exchange(1, 1);
    expect((await memberRow(1)).activated_at).toBeNull();
    await exchange(1, 2);
    const first = (await memberRow(1)).activated_at;
    expect(first).not.toBeNull();
    await exchange(1, 3); await minutesPass(1, 45); await exchange(1, 4); await exchange(1, 5);
    expect((await memberRow(1)).activated_at).toEqual(first);
    expect((await dashboard()).activated_all_time).toBe(1);
  });
  it('does not happen when the two exchanges are more than 30 minutes apart', async () => {
    await addMember(1); await enroll(1);
    await exchange(1, 1); await minutesPass(1, 31); await exchange(1, 2);
    expect(await memberRow(1)).toMatchObject({ exchange_count: 2, session_exchange_count: 1, activated_at: null });
    await minutesPass(1, 29); await exchange(1, 3);
    expect((await memberRow(1)).activated_at).not.toBeNull();
  });
  it('ignores the same exchange reported twice', async () => {
    await addMember(1); await enroll(1);
    await exchange(1, 1); await exchange(1, 1);
    expect(await memberRow(1)).toMatchObject({ exchange_count: 1, activated_at: null });
  });
  it('marks five exchanges, the free limit, a finished profile and a paid plan', async () => {
    await addMember(1); await enroll(1);
    for (let k = 1; k <= 4; k++) await exchange(1, k);
    expect((await memberRow(1)).five_exchanges_at).toBeNull();
    await exchange(1, 5, true);
    await as('authenticated', id(1), `SELECT public.mark_growth_onboarding()`);
    await db.exec(`INSERT INTO public.subscribers VALUES ('${id(1)}', true, 'vibe')`);
    await addMember(2); await enroll(2);
    await db.exec(`INSERT INTO public.subscribers VALUES ('${id(2)}', false, 'glow')`);   // a recorded tier alone is not paid
    expect((await dashboard()).funnel).toMatchObject({
      signups: 2, onboarded: 1, first_exchange: 1, activated: 1, five_exchanges: 1, free_limit: 1, paid: 1, monthly_revenue: 29, exchanges: 5,
    });
  });
});

describe('returning on later days', () => {
  it('counts only days that have fully ended, and only members who came back that day', async () => {
    await addMember(1); await addMember(2); await addMember(3);
    await enroll(1); await enroll(2); await enroll(3);
    // Members 1 and 2 signed up 3 days ago; member 3 signed up today.
    await db.exec(`UPDATE public.growth_members SET signup_day = (now() AT TIME ZONE 'utc')::date - 3 WHERE user_id IN ('${id(1)}', '${id(2)}');
      INSERT INTO public.growth_active_days VALUES
        ('${id(1)}', (now() AT TIME ZONE 'utc')::date - 3), ('${id(1)}', (now() AT TIME ZONE 'utc')::date - 2),
        ('${id(2)}', (now() AT TIME ZONE 'utc')::date - 3);`);
    const days = (await dashboard()).retention;
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({ day: 1, eligible: 2, returned: 1 });   // day 1 ended for the two older members
    expect(days[1]).toEqual({ day: 2, eligible: 2, returned: 0 });
    expect(days[2]).toEqual({ day: 3, eligible: 0, returned: 0 });   // day 3 is today: not over yet
    expect(days[6]).toEqual({ day: 7, eligible: 0, returned: 0 });
  });
  it('records an active day from a counted exchange', async () => {
    await addMember(1); await enroll(1); await exchange(1, 1); await exchange(1, 2);
    expect(await root(`SELECT 1 FROM public.growth_active_days WHERE user_id = '${id(1)}'`)).toHaveLength(1);
  });
});

describe('empty states and spend', () => {
  it('returns zeros and empty lists, never an error, when nothing was measured', async () => {
    const d = await dashboard();
    expect(d.funnel).toMatchObject({ visits: 0, cta_clicks: 0, signups: 0, activated: 0, paid: 0, monthly_revenue: 0, exchanges: 0 });
    expect(d.breakdown).toEqual([]);
    expect(d.retention.every((day: any) => day.eligible === 0 && day.returned === 0)).toBe(true);
    expect(d.spend.map((row: any) => [row.creative, row.amount, row.activated])).toEqual([['c01', null, 0], ['c02', null, 0], ['c03', null, 0]]);
  });
  it('keeps typed-in spend per creative and lets an admin clear it', async () => {
    await addMember(1); await enroll(1, 'c01'); await exchange(1, 1); await exchange(1, 2);
    await as('authenticated', ADMIN, `SELECT public.set_growth_spend('c01', 42.5, current_date)`);
    let row = (await dashboard()).spend.find((r: any) => r.creative === 'c01');
    expect(row).toMatchObject({ amount: 42.5, signups: 1, activated: 1 });
    await as('authenticated', ADMIN, `SELECT public.set_growth_spend('c01', NULL, current_date)`);
    row = (await dashboard()).spend.find((r: any) => r.creative === 'c01');
    expect(row.amount).toBeNull();
    await expect(as('authenticated', ADMIN, `SELECT public.set_growth_spend('meta', 5, current_date)`)).rejects.toThrow(/unknown creative/i);
    await expect(as('authenticated', ADMIN, `SELECT public.set_growth_spend('c01', -1, current_date)`)).rejects.toThrow(/invalid spend/i);
  });
  it('refuses a backwards or oversized date range', async () => {
    await expect(dashboard('current_date', 'current_date - 1')).rejects.toThrow(/invalid date range/i);
    await expect(dashboard('current_date - 800', 'current_date')).rejects.toThrow(/invalid date range/i);
  });
});

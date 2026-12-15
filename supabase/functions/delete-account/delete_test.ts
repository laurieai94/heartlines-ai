import { assertEquals, assertRejects } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import { deleteMemberAccount, UNLINKED_MEMBER_TABLES } from './handler.ts';

const member = { id: '11111111-1111-4111-8111-111111111111', email: 'synthetic@example.test' };

function fixture(options: { cancelFails?: boolean; deleteFails?: boolean } = {}) {
  const log: string[] = [];
  async function* gen(items: any[]) { for (const i of items) yield i; }
  const stripe = {
    customers: { list: () => gen([
      { id: 'cus_own', metadata: { user_id: member.id } },
      { id: 'cus_other', metadata: { user_id: '22222222-2222-4222-8222-222222222222' } },
    ]) },
    subscriptions: {
      list: ({ customer }: any) => gen(customer === 'cus_own'
        ? [{ id: 'sub_active', status: 'active', metadata: {} }, { id: 'sub_old', status: 'canceled', metadata: {} }]
        : [{ id: 'sub_other', status: 'active', metadata: {} }]),
      update: async (id: string, body: any) => { log.push(`mark:${id}:${body.metadata.account_deleted}`); },
      cancel: async (id: string) => { if (options.cancelFails) throw new Error('synthetic'); log.push(`cancel:${id}`); },
    },
  };
  const listed = new Set<string>();
  const admin = {
    from: (table: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { stripe_customer_id: 'cus_own' }, error: null }) }) }),
      delete: () => ({ eq: async (col: string, value: string) => { log.push(`rows:${table}:${col}:${value}`); return { error: null }; } }),
    }),
    storage: { from: (bucket: string) => ({
      list: async () => { const first = !listed.has(bucket); listed.add(bucket); return { data: first && bucket === 'avatars' ? [{ name: 'a.png' }] : [], error: null }; },
      remove: async (paths: string[]) => { log.push(`files:${bucket}:${paths.join(',')}`); return { error: null }; },
    }) },
    auth: { admin: { deleteUser: async (id: string) => {
      if (options.deleteFails) return { error: { message: 'synthetic' } };
      log.push(`account:${id}`); return { error: null };
    } } },
  };
  return { log, deps: { stripe, admin } };
}

Deno.test('deleting an account cancels its ongoing subscription, removes files and records, then the account', async () => {
  const f = fixture();
  await deleteMemberAccount(member, f.deps);
  assertEquals(f.log, [
    'mark:sub_active:true', 'cancel:sub_active',
    `files:avatars:${member.id}/a.png`,
    ...UNLINKED_MEMBER_TABLES.map(t => `rows:${t}:user_id:${member.id}`),
    `rows:waitlist:email:${member.email}`,
    `rows:account_overrides:email:${member.email}`,
    `account:${member.id}`,
  ]);
});

Deno.test('deleting an account never cancels another member\'s subscription', async () => {
  const f = fixture();
  await deleteMemberAccount(member, f.deps);
  assertEquals(f.log.some(l => l.includes('sub_other')), false);
});

Deno.test('nothing is removed when the subscription cannot be cancelled', async () => {
  const f = fixture({ cancelFails: true });
  await assertRejects(() => deleteMemberAccount(member, f.deps));
  assertEquals(f.log.filter(l => !l.startsWith('mark:')), []);
});

Deno.test('a failed account removal is reported, never acknowledged as deleted', async () => {
  const f = fixture({ deleteFails: true });
  await assertRejects(() => deleteMemberAccount(member, f.deps), Error, 'Could not remove the account');
});

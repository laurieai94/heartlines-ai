import { blocksNewSubscription } from '../_shared/stripeBilling.ts';

// Tables that hold a member's rows without a link that removes them with the account.
export const UNLINKED_MEMBER_TABLES = ['conversation_summaries', 'kai_opener_history', 'api_request_metrics', 'cache_metrics', 'kai_reply_records'];
export const MEMBER_FILE_BUCKETS = ['avatars', 'email'];

export interface DeletionDeps {
  stripe: any;   // Stripe client
  admin: any;    // service client; never the caller's
}

// Order matters: billing stops first so nobody is charged for a deleted account,
// and the account itself goes last so a failed step can be retried by the member.
export async function deleteMemberAccount(member: { id: string; email: string }, deps: DeletionDeps): Promise<void> {
  const { stripe, admin } = deps;

  const { data: linked, error: linkError } = await admin.from('subscribers')
    .select('stripe_customer_id').eq('user_id', member.id).maybeSingle();
  if (linkError) throw new Error('Could not read billing account');
  const customerIds = new Set<string>();
  if (linked?.stripe_customer_id) customerIds.add(linked.stripe_customer_id);
  for await (const customer of stripe.customers.list({ email: member.email, limit: 100 })) {
    // Another person's billing account can share an email only by mistake; never cancel theirs.
    const owner = customer.metadata?.user_id;
    if (!owner || owner === member.id) customerIds.add(customer.id);
  }
  for (const customerId of customerIds) {
    for await (const sub of stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 })) {
      if (!blocksNewSubscription(sub.status)) continue;
      // The mark lets the payment webhook acknowledge the closing event for a member who is gone.
      await stripe.subscriptions.update(sub.id, { metadata: { ...(sub.metadata || {}), account_deleted: 'true' } });
      await stripe.subscriptions.cancel(sub.id);
    }
  }

  for (const bucket of MEMBER_FILE_BUCKETS) {
    const removeFolder = async (folder: string): Promise<void> => {
      for (;;) {
        const { data: files, error } = await admin.storage.from(bucket).list(folder, { limit: 100 });
        if (error) throw new Error('Could not list stored files');
        if (!files?.length) break;
        const paths: string[] = [];
        for (const file of files) {
          if (file.id === null) await removeFolder(`${folder}/${file.name}`);
          else paths.push(`${folder}/${file.name}`);
        }
        if (paths.length) {
          const { error: removeError } = await admin.storage.from(bucket).remove(paths);
          if (removeError) throw new Error('Could not remove stored files');
        }
        if (files.length < 100) break;
      }
    };
    await removeFolder(member.id);
  }

  for (const table of UNLINKED_MEMBER_TABLES) {
    const { error } = await admin.from(table).delete().eq('user_id', member.id);
    if (error) throw new Error('Could not remove member records');
  }
  const { error: waitlistError } = await admin.from('waitlist').delete().eq('email', member.email);
  if (waitlistError) throw new Error('Could not remove member records');

  const { error: overrideError } = await admin.from('account_overrides').delete().eq('email', member.email);
  if (overrideError) throw new Error('Could not remove member records');

  // Removes the sign-in and every linked table (chats, profiles, memory, reminders, usage, billing link).
  const { error: deleteError } = await admin.auth.admin.deleteUser(member.id);
  if (deleteError) throw new Error('Could not remove the account');
}

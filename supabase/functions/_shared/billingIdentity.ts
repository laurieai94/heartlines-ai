// Email-based legacy lookup is allowed only after the caller proves email ownership.
export function requireVerifiedBillingMember(user: { id: string; email?: string | null; email_confirmed_at?: string | null }) {
  if (!user.email || !user.email_confirmed_at) throw new Error('Please confirm your email before checking billing.');
}

export function assertBillingCustomer(customer: any, member: { id: string; email?: string | null }, linkedId: string | null) {
  if (customer.deleted || (customer.metadata?.user_id && customer.metadata.user_id !== member.id)) {
    throw new Error('Billing identity mismatch');
  }
  if (linkedId ? customer.id !== linkedId : customer.email?.toLowerCase() !== member.email?.toLowerCase()) {
    throw new Error('Billing identity mismatch');
  }
}

export async function resolveBillingCustomer(client: any, stripe: any, member: any): Promise<string | null> {
  requireVerifiedBillingMember(member);
  const { data: emailOwners, error: emailOwnerError } = await client.from('subscribers').select('user_id')
    .eq('email', member.email);
  if (emailOwnerError) throw new Error('Could not verify billing owner');
  if (emailOwners?.some((owner: any) => owner.user_id && owner.user_id !== member.id)) throw new Error('Billing identity mismatch');
  const { data: linked, error } = await client.from('subscribers').select('stripe_customer_id')
    .eq('user_id', member.id).maybeSingle();
  if (error) throw new Error('Could not read billing link');
  const linkedId = linked?.stripe_customer_id || null;
  let customer: any;
  if (linkedId) customer = await stripe.customers.retrieve(linkedId);
  else {
    const matches = await stripe.customers.list({ email: member.email, limit: 2 });
    if (matches.data.length === 0) return null;
    if (matches.data.length !== 1) throw new Error('Ambiguous billing identity');
    customer = matches.data[0];
  }
  assertBillingCustomer(customer, member, linkedId);
  const { data: owners, error: ownerError } = await client.from('subscribers').select('user_id')
    .eq('stripe_customer_id', customer.id);
  if (ownerError) throw new Error('Could not verify billing owner');
  if (owners?.some((owner: any) => owner.user_id && owner.user_id !== member.id)) throw new Error('Billing identity mismatch');
  return customer.id;
}

// The email provider reports a refused send in its result instead of throwing.
// A message counts as delivered to us only when the provider accepted it and returned an id.
export function deliveryAccepted(result: { data?: { id?: string } | null; error?: unknown } | null | undefined): boolean {
  return !!result && !result.error && typeof result.data?.id === 'string' && result.data.id.length > 0;
}

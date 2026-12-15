// The name comes from a public form, so only letters reach the invitation email.
export function greetingName(name: string | null): string | null {
  const first = (name ?? '').trim().split(/\s+/)[0] ?? '';
  const clean = first.replace(/[^\p{L}\p{M}'-]/gu, '').slice(0, 40).toLowerCase();
  return clean || null;
}

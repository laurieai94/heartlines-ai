// Rules for the emailed sign-in code, shared by every screen that asks for one.
import { canTrack } from '@/lib/consent';
import { signupAttribution } from '@/lib/igEntry';

export const EMAIL_CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 60;

/** Keeps digits only, so a pasted "123 456" or "123-456" still fills the box. */
export const cleanCode = (raw: string) => raw.replace(/\D/g, '').slice(0, EMAIL_CODE_LENGTH);

/** Plain words for a failed send or check. Never says whether the email has an account. */
export const emailCodeError = (error: { message?: string; status?: number; code?: string } | null | undefined) => {
  const message = error?.message || '';
  if (error?.status === 429 || /rate limit|only request this after/i.test(message)) {
    const seconds = message.match(/after (\d+) seconds?/)?.[1];
    return seconds ? `please wait ${seconds} seconds before asking for another code.` : 'too many tries. wait a minute and try again.';
  }
  if (/expired|invalid|otp/i.test(message)) return "that code didn't work or has expired. check it, or ask for a new one.";
  return "something went wrong. please try again.";
};

type SignedInUser = { id: string; created_at?: string } | null | undefined;

/** A member whose account was created in the last ten minutes is treated as brand new. */
export const isBrandNewMember = (user: SignedInUser, now = Date.now()) => {
  const createdAt = user?.created_at ? new Date(user.created_at).getTime() : 0;
  return !!user && now - createdAt < 10 * 60 * 1000;
};

/** Counts a completed sign-up once per account, and never for a returning member's sign-in. */
export const countSignupOnce = (user: SignedInUser, now = Date.now()) => {
  const createdAt = user?.created_at ? new Date(user.created_at).getTime() : 0;
  if (!user || now - createdAt >= 24 * 60 * 60 * 1000) return false;
  const key = `signup_counted_${user.id}`;
  if (localStorage.getItem(key)) return false;
  localStorage.setItem(key, 'true');
  // Counted only for a member who allows analytics.
  void canTrack('analytics').then((allowed) => {
    if (allowed) (window as any).__lovableEvents?.track?.('project.signup_completed', signupAttribution());
  }).catch(() => undefined);
  return true;
};

/** What the emailed confirmation link used to do on arrival, for a member who typed the code instead. */
export const recordCodeSignIn = (user: SignedInUser) => {
  if (!user) return;
  countSignupOnce(user);
  if (!isBrandNewMember(user)) return;
  sessionStorage.setItem(`first_email_verification_${user.id}`, 'true');
  sessionStorage.setItem('email_just_verified', 'true');
  localStorage.setItem(`pending_welcome_${user.id}`, 'true');
};

import { batchedStorage } from '@/utils/batchedStorage';
import {
  getCompletedRequiredFieldsCount,
  getTotalRequiredFieldsCount,
} from '@/components/new-personal-questionnaire/utils/requirements';

/**
 * A visitor's personal profile answers before they have an account.
 * They stay on this device only, and move into an account once, when that account has no answers of its own.
 */
export const GUEST_PROFILE_KEY = 'personal_profile_v2_guest';
export const SIGNUP_PROMPT_EVENT = 'guest:signupPrompt';
const GUEST_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const META_FIELDS = ['lastUpdated', 'version', '_updateTimestamp'];

type Answers = Record<string, any>;

const isFilled = (value: unknown) =>
  Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim() !== '';

export const personalProfileStorageKey = (userId?: string | null) =>
  userId ? `personal_profile_v2_${userId}` : GUEST_PROFILE_KEY;

const completedRequired = (profile: Answers | null | undefined) =>
  profile ? getCompletedRequiredFieldsCount(profile as any) : 0;

export const hasAnyRequiredAnswer = (profile: Answers | null | undefined) => completedRequired(profile) > 0;

export const hasAllRequiredAnswers = (profile: Answers | null | undefined) =>
  completedRequired(profile) >= getTotalRequiredFieldsCount();

/** A visitor's answers are adopted only by an account that has no required answers yet. */
export const shouldAdoptGuestProfile = (guest: Answers | null | undefined, account: Answers | null | undefined) =>
  hasAnyRequiredAnswer(guest) && !hasAnyRequiredAnswer(account);

/** The answered questions only, without bookkeeping fields. */
export const guestAnswers = (guest: Answers): Answers =>
  Object.fromEntries(Object.entries(guest).filter(([key, value]) => !META_FIELDS.includes(key) && isFilled(value)));

/** Parses stored visitor answers; anything unreadable or older than 30 days counts as absent. */
export const parseGuestProfile = (raw: string | null, now = Date.now()): Answers | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const profile = parsed?.profile;
    if (!profile || typeof profile !== 'object') return null;
    const savedAt = new Date(parsed.lastSaved || profile.lastUpdated || 0).getTime();
    if (!savedAt || now - savedAt > GUEST_MAX_AGE_MS) return null;
    return profile;
  } catch {
    return null;
  }
};

export const readGuestProfile = (): Answers | null => {
  const profile = parseGuestProfile(batchedStorage.getItem(GUEST_PROFILE_KEY));
  if (!profile && batchedStorage.getItem(GUEST_PROFILE_KEY)) clearGuestProfile();
  return profile;
};

export const clearGuestProfile = () => {
  batchedStorage.removeItem(GUEST_PROFILE_KEY);
  try { localStorage.removeItem(GUEST_PROFILE_KEY); } catch { /* storage unavailable */ }
};

export const hasCompleteGuestProfile = () => hasAllRequiredAnswers(readGuestProfile());

/** Asks the open page to show its sign-up pop-up. Returns false when no page answered. */
export const requestSignUpPrompt = (action = 'chat') => {
  const event = new CustomEvent(SIGNUP_PROMPT_EVENT, { detail: { action }, cancelable: true });
  return !window.dispatchEvent(event);
};

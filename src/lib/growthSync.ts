import { canTrack, readChoice } from '@/lib/consent';
import { forgetEntry, growthAttribution } from '@/lib/igEntry';
import { enrollMeasurement, forgetMeasurement, markOnboardingComplete } from '@/lib/growth';
import { hasAllRequiredAnswers, personalProfileStorageKey } from '@/lib/guestProfile';

type Member = { id: string; created_at?: string } | null | undefined;

const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;
const enrolledKey = (id: string) => `growth_enrolled_${id}`;
const onboardedKey = (id: string) => `growth_onboarded_${id}`;
const triedKey = (id: string) => `growth_tried_${id}`;
const forgottenKey = (id: string) => `growth_forgotten_${id}`;

const get = (store: Storage, key: string) => { try { return store.getItem(key); } catch { return null; } };
const set = (store: Storage, key: string) => { try { store.setItem(key, 'true'); } catch { /* storage unavailable */ } };
const drop = (store: Storage, key: string) => { try { store.removeItem(key); } catch { /* storage unavailable */ } };

const profileIsComplete = (id: string): boolean => {
  try {
    return hasAllRequiredAnswers(JSON.parse(localStorage.getItem(personalProfileStorageKey(id)) ?? 'null'));
  } catch {
    return false;
  }
};

/**
 * Keeps heartlines' own measurement in step with the visitor's analytics choice.
 * Off: the remembered campaign is forgotten and a member's measurement rows are removed.
 * On: a brand-new member is enrolled once with their campaign labels, and a finished profile is noted once.
 * Only the fact "profile finished" leaves the device, never an answer.
 */
export const syncMeasurement = async (member: Member, now = Date.now()): Promise<'off' | 'visitor' | 'member'> => {
  if (!(await canTrack('analytics'))) {
    forgetEntry();
    if (member) {
      const refused = readChoice('analytics') === 'denied';
      const known = !!get(localStorage, enrolledKey(member.id));
      if ((known || refused) && !get(sessionStorage, forgottenKey(member.id))) {
        if (await forgetMeasurement()) set(sessionStorage, forgottenKey(member.id));
        drop(localStorage, enrolledKey(member.id));
        drop(localStorage, onboardedKey(member.id));
      }
    }
    return 'off';
  }
  if (!member) return 'visitor';
  drop(sessionStorage, forgottenKey(member.id));

  if (!get(localStorage, enrolledKey(member.id)) && !get(sessionStorage, triedKey(member.id))) {
    const createdAt = member.created_at ? new Date(member.created_at).getTime() : 0;
    if (now - createdAt < NEW_ACCOUNT_MS) {
      // One try per browser session, so a database without the measurement script is not asked on every page.
      set(sessionStorage, triedKey(member.id));
      if (await enrollMeasurement(growthAttribution(now))) set(localStorage, enrolledKey(member.id));
    }
  }

  if (get(localStorage, enrolledKey(member.id)) && !get(localStorage, onboardedKey(member.id)) && profileIsComplete(member.id)) {
    if (await markOnboardingComplete()) set(localStorage, onboardedKey(member.id));
  }
  return 'member';
};

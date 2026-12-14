import { useEffect, useState } from 'react';
import { canTrack, onConsentChange, saveChoices } from '@/lib/consent';

/** The account's analytics switch is the same answer the cookie banner stores. */
export const useAnalyticsConsent = () => {
  const [enabled, setEnabled] = useState(false);
  const locked = typeof navigator !== 'undefined'
    && (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

  useEffect(() => {
    const read = () => { canTrack('analytics').then(setEnabled).catch(() => setEnabled(false)); };
    read();
    return onConsentChange(read);
  }, []);

  const set = (on: boolean) => {
    if (locked) return;
    setEnabled(on);
    saveChoices({ analytics: on ? 'granted' : 'denied' });
  };

  return { enabled, set, locked };
};

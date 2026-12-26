import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { onConsentChange } from '@/lib/consent';
import { syncMeasurement } from '@/lib/growthSync';

/** Shows nothing. Keeps launch measurement in step with sign-in and the analytics choice, including turning it off. */
const GrowthMeasurement = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    const sync = () => { void syncMeasurement(user).catch(() => undefined); };
    sync();
    return onConsentChange(sync);
    // The account id and creation time are all this reads from the member.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, pathname]);

  return null;
};

export default GrowthMeasurement;

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Switch } from '@/components/ui/switch';
import { canTrack, needsAnswer, onConsentChange, readChoice, saveChoices, type Purpose } from '@/lib/consent';

const PURPOSES: Purpose[] = ['analytics'];
const POLICY_PATH = '/privacy-and-security';
let googleLoaded = false;
const syncGoogle = async () => {
  if (!await canTrack('analytics') || googleLoaded) return;
  googleLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-6GBTLQ3600';
  document.head.appendChild(script);
  const gtag = (window as any).gtag;
  gtag?.('js', new Date());
  gtag?.('config', 'G-6GBTLQ3600');
};
const OPEN_EVENT = 'open-cookie-settings';

/** Opens cookie settings from any permanent link, without a reload. */
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

export const CookieSettingsLink = ({ className = '' }: { className?: string }) => (
  <button type="button" onClick={openCookieSettings} className={className}>
    cookie settings
  </button>
);

const gpc = () => (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

const equalButton = 'flex-1 rounded-full border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

const CookieConsent = () => {
  const { pathname } = useLocation();
  const [asking, setAsking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => {
    needsAnswer(PURPOSES).then(setAsking).catch(() => setAsking(true));
  }, []);

  useEffect(() => {
    refresh();
    void syncGoogle();
    const stop = onConsentChange(() => { refresh(); void syncGoogle(); });
    const open = () => {
      setAnalyticsOn(readChoice('analytics') === 'granted');
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => { stop(); window.removeEventListener(OPEN_EVENT, open); };
  }, [refresh]);

  const visible = asking || settingsOpen;
  const onPolicy = pathname === POLICY_PATH;
  // The visitor must be able to read the policy before choosing, so the banner never blocks it.
  const blocking = visible && !onPolicy;

  useEffect(() => {
    const root = document.getElementById('root');
    if (!visible || !root) return;
    if (blocking) {
      root.setAttribute('inert', '');
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const trap = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); return; }
        if (e.key !== 'Tab') return;
        const nodes = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[role="switch"]:not(:disabled)') ?? []);
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      };
      document.addEventListener('keydown', trap);
      panelRef.current?.querySelector<HTMLElement>('button')?.focus();
      return () => { document.removeEventListener('keydown', trap); root.removeAttribute('inert'); document.body.style.overflow = previous; };
    }
    const pad = () => { document.body.style.paddingBottom = `${panelRef.current?.offsetHeight ?? 0}px`; };
    pad();
    window.addEventListener('resize', pad);
    return () => { window.removeEventListener('resize', pad); document.body.style.paddingBottom = ''; };
  }, [visible, blocking]);

  if (!visible) return null;

  const answer = (choice: 'granted' | 'denied') => {
    saveChoices({ analytics: choice });
    setSettingsOpen(false);
    refresh();
  };

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={blocking ? 'true' : undefined}
      aria-labelledby="cookie-consent-title"
      data-testid="cookie-consent"
      className={`w-full max-w-md rounded-2xl border border-white/15 bg-burgundy-900 p-5 text-left text-white shadow-2xl ${blocking ? '' : 'rounded-b-none sm:max-w-2xl'}`}
    >
      <h2 id="cookie-consent-title" className="font-brand text-xl lowercase">
        {settingsOpen ? 'cookie settings' : 'your privacy'}
      </h2>

      {settingsOpen ? (
        <div className="mt-3 space-y-4 text-sm text-white/80">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-medium text-white">necessary</p>
              <p>needed for sign-in and for the site to work. always on.</p>
            </div>
            <span className="shrink-0 text-xs text-white/60">always on</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p id="cookie-analytics-label" className="font-medium text-white">analytics, provided by lovable and google</p>
              <p>we count visits without identifying you. when this is on, analytics cookies also measure clicks and other actions.</p>
              {gpc() && <p className="mt-1 text-white/60">your browser's privacy signal applies, so this stays off.</p>}
            </div>
            <Switch
              aria-labelledby="cookie-analytics-label"
              checked={!gpc() && analyticsOn}
              disabled={gpc()}
              onCheckedChange={setAnalyticsOn}
              className="shrink-0"
            />
          </div>
          <button type="button" className={`${equalButton} w-full`} onClick={() => answer(analyticsOn && !gpc() ? 'granted' : 'denied')}>
            save settings
          </button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-white/80">
            we count visits without identifying you. if you accept, analytics cookies also measure clicks and other
            actions. this helps us improve the site. read our{' '}
            <Link to={POLICY_PATH} className="underline hover:text-white">privacy page</Link>.
          </p>
          <div className="mt-4 flex gap-3">
            <button type="button" className={equalButton} onClick={() => answer('denied')}>reject all</button>
            <button type="button" className={equalButton} onClick={() => answer('granted')}>accept all</button>
          </div>
          <button
            type="button"
            className="mt-3 w-full text-center text-xs text-white/60 underline hover:text-white"
            onClick={() => { setAnalyticsOn(readChoice('analytics') === 'granted'); setSettingsOpen(true); }}
          >
            cookie settings
          </button>
        </>
      )}
    </div>
  );

  return createPortal(
    blocking ? (
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4">{panel}</div>
    ) : (
      <div className="fixed inset-x-0 bottom-0 z-[1000] flex justify-center px-2">{panel}</div>
    ),
    document.body,
  );
};

export default CookieConsent;

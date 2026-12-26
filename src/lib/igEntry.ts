import { canTrack } from '@/lib/consent';
import { cleanCreative, newVisitId, recordTouch } from '@/lib/growth';

/**
 * Instagram entry page helpers: starter drafts handed to the chat box, and non-personal campaign attribution.
 * Nothing here holds chat or account content; a starter is stored by id, never as free text.
 */
export const STARTER_PROMPTS = [
  { id: 'send-the-text', text: 'should i send the text?' },
  { id: 'too-much', text: 'am i asking for too much?' },
  { id: 'something-off', text: 'i love them, but something feels off.' },
] as const;

export type StarterId = (typeof STARTER_PROMPTS)[number]['id'];

/** Visitors build their profile before sign-up; existing members can open Kai directly. */
export const igEntryDestination = (signedIn: boolean): '/coach' | '/profile' =>
  signedIn ? '/coach' : '/profile';

const DRAFT_KEY = 'heartlines_starter_draft';
const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const ENTRY_KEY = 'heartlines_entry';
const ENTRY_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const read = (key: string) => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
};
const remove = (key: string) => {
  try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
};

/** Remembers which starter a visitor picked so the chat box can offer it as an editable draft. */
export const saveStarterDraft = (id: StarterId, now = Date.now()) => write(DRAFT_KEY, { id, at: now });

/** Returns the picked starter once, then forgets it. Unknown or day-old picks count as absent. */
export const takeStarterDraft = (now = Date.now()): string | null => {
  const saved = read(DRAFT_KEY);
  if (!saved) return null;
  remove(DRAFT_KEY);
  if (typeof saved.at !== 'number' || now - saved.at > DRAFT_MAX_AGE_MS) return null;
  return STARTER_PROMPTS.find((prompt) => prompt.id === saved.id)?.text ?? null;
};

export type Utm = { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string };
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;

/** Standard campaign labels only, reduced to short plain tokens so nothing personal can ride along. */
export const readUtm = (search: string): Utm => {
  const params = new URLSearchParams(search);
  const utm: Utm = {};
  for (const key of UTM_KEYS) {
    const value = (params.get(key) ?? '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 64);
    if (value) utm[key] = value;
  }
  // The creative is kept only as a neutral code such as c01.
  const creative = cleanCreative(params.get('utm_content'));
  if (creative) utm.utm_content = creative;
  return utm;
};

/** The labels the existing visit events carry; the creative code stays in heartlines' own measurement. */
const eventLabels = ({ utm_content: _creative, ...labels }: Utm): Record<string, string> => labels;

/** The Instagram entry remembered on this device, when it is under a week old. Only ever written with consent. */
const savedEntry = (now = Date.now()) => {
  const saved = read(ENTRY_KEY);
  return saved && saved.entry === 'ig' && typeof saved.at === 'number' && now - saved.at <= ENTRY_MAX_AGE_MS ? saved : null;
};

/** Forgets the remembered campaign and visit, for a visitor who turns analytics off. */
export const forgetEntry = () => remove(ENTRY_KEY);

export type IgPlacement = 'hero' | 'preview' | 'starter' | 'sign_in';

/** Sends an Instagram-page event only when the visitor's analytics choice allows it. */
export const trackIg = async (event: 'project.ig_viewed' | 'project.ig_cta_clicked', properties: Record<string, string>) => {
  if (!(await canTrack('analytics'))) return;
  window.__lovableEvents?.track?.(event, eventLabels(properties));
  // heartlines' own count of taps toward sign-up; the sign-in link is not one.
  const entry = savedEntry();
  if (event === 'project.ig_cta_clicked' && properties.placement !== 'sign_in' && entry?.visit) {
    void recordTouch('ig_cta', entry.visit, entry);
  }
};

/** Records the page view and, with consent, remembers the campaign on this device for sign-up attribution. */
export const recordIgView = async (search: string, now = Date.now()) => {
  if (!(await canTrack('analytics'))) return;
  const utm = readUtm(search);
  // One random visit id per device per week, so a reload is not a second visit. It is never tied to an account.
  const visit = savedEntry(now)?.visit || newVisitId();
  write(ENTRY_KEY, { entry: 'ig', ...utm, visit, at: now });
  window.__lovableEvents?.track?.('project.ig_viewed', eventLabels(utm));
  void recordTouch('ig_view', visit, utm);
};

/** Properties for the sign-up completed event: the Instagram entry and its campaign labels, when recent. */
export const signupAttribution = (now = Date.now()): Record<string, string> => {
  const saved = savedEntry(now);
  if (!saved) return {};
  const properties: Record<string, string> = { entry: 'ig' };
  for (const key of UTM_KEYS) if (typeof saved[key] === 'string' && saved[key]) properties[key] = saved[key];
  return properties;
};

/** The same attribution plus the creative code, for heartlines' own sign-up measurement only. */
export const growthAttribution = (now = Date.now()): Record<string, string> => {
  const properties = signupAttribution(now);
  const creative = cleanCreative(savedEntry(now)?.utm_content);
  if (creative) properties.utm_content = creative;
  return properties;
};

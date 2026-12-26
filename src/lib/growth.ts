import { supabase } from '@/integrations/supabase/client';

/**
 * heartlines' own launch measurement: campaign labels, sign-ups and exchange milestones,
 * kept in heartlines' database and shown as totals on /admin/growth.
 * Nothing here reaches Google or an ad tool, and nothing here holds chat or profile content.
 * Every caller checks the visitor's analytics choice (src/lib/consent.ts) first.
 */

/** Members who reach a second complete exchange in one sitting. The launch goal is this many. */
export const ACTIVATION_TARGET = 30;
/** Ad creatives the owner types spend for. */
export const SPEND_CREATIVES = ['c01', 'c02', 'c03'] as const;

/** A creative label is a neutral code like c01. Anything else is dropped, so nothing personal can ride along. */
export const cleanCreative = (raw: string | null | undefined): string | undefined => {
  const value = (raw ?? '').trim().toLowerCase();
  return /^c\d{2}$/.test(value) ? value : undefined;
};

export const newVisitId = (): string =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : '';

type Labels = { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string };

// The measurement functions are added by the launch-measurement database script; until it is
// applied these calls fail quietly and the app behaves exactly as before.
const call = async (name: string, args?: Record<string, unknown>): Promise<boolean> => {
  try {
    const { error } = await (supabase as any).rpc(name, args);
    return !error;
  } catch {
    return false;
  }
};

export const recordTouch = (kind: 'ig_view' | 'ig_cta', visitId: string, labels: Labels) =>
  visitId
    ? call('record_growth_touch', {
        p_kind: kind, p_visit: visitId,
        p_source: labels.utm_source ?? null, p_medium: labels.utm_medium ?? null,
        p_campaign: labels.utm_campaign ?? null, p_content: labels.utm_content ?? null,
      })
    : Promise.resolve(false);

export const enrollMeasurement = (attribution: Labels & { entry?: string }) =>
  call('enroll_growth_measurement', {
    p_entry: attribution.entry ?? null,
    p_source: attribution.utm_source ?? null, p_medium: attribution.utm_medium ?? null,
    p_campaign: attribution.utm_campaign ?? null, p_content: attribution.utm_content ?? null,
  });

export const forgetMeasurement = () => call('forget_growth_measurement');
export const markOnboardingComplete = () => call('mark_growth_onboarding');

// ---------- dashboard maths: a missing denominator is "no data", never 0% or $0 ----------

/** A share between 0 and 1, or null when there is nothing to divide by. */
export const rate = (part: number, whole: number): number | null =>
  whole > 0 && Number.isFinite(part) ? part / whole : null;

/** Cost per result, or null when there is no spend entered or nothing to divide by. */
export const costPer = (spend: number | null | undefined, results: number): number | null =>
  spend == null || !Number.isFinite(spend) || results <= 0 ? null : spend / results;

export const showPercent = (value: number | null): string =>
  value === null ? '—' : `${(value * 100).toFixed(value > 0 && value < 0.1 ? 1 : 0)}%`;

export const showMoney = (value: number | null): string =>
  value === null ? '—' : `$${value.toFixed(2)}`;

export interface GrowthFunnel {
  visits: number; ctaClicks: number; newAccounts: number; signups: number; igSignups: number;
  onboarded: number; firstExchange: number; activated: number; fiveExchanges: number;
  freeLimit: number; paid: number; monthlyRevenue: number; exchanges: number;
}
export interface GrowthBreakdownRow {
  campaign: string; creative: string; visits: number; ctaClicks: number;
  signups: number; activated: number; paid: number; monthlyRevenue: number;
}
export interface GrowthRetentionDay { day: number; eligible: number; returned: number }
export interface GrowthSpendRow { creative: string; amount: number | null; asOf: string | null; signups: number; activated: number }
export interface GrowthDashboard {
  from: string; to: string; today: string;
  funnel: GrowthFunnel; activatedAllTime: number;
  retention: GrowthRetentionDay[]; breakdown: GrowthBreakdownRow[]; spend: GrowthSpendRow[];
}

const count = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value : []);

/** Reads the totals the database returns. A missing number is zero; a missing spend stays missing. */
export const parseDashboard = (raw: unknown): GrowthDashboard | null => {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const funnel = (data.funnel ?? {}) as Record<string, unknown>;
  return {
    from: text(data.from), to: text(data.to), today: text(data.today),
    funnel: {
      visits: count(funnel.visits), ctaClicks: count(funnel.cta_clicks), newAccounts: count(funnel.new_accounts),
      signups: count(funnel.signups), igSignups: count(funnel.ig_signups), onboarded: count(funnel.onboarded),
      firstExchange: count(funnel.first_exchange), activated: count(funnel.activated),
      fiveExchanges: count(funnel.five_exchanges), freeLimit: count(funnel.free_limit),
      paid: count(funnel.paid), monthlyRevenue: count(funnel.monthly_revenue), exchanges: count(funnel.exchanges),
    },
    activatedAllTime: count(data.activated_all_time),
    retention: list(data.retention).map((row) => ({ day: count(row.day), eligible: count(row.eligible), returned: count(row.returned) })),
    breakdown: list(data.breakdown).map((row) => ({
      campaign: text(row.campaign), creative: text(row.creative), visits: count(row.visits), ctaClicks: count(row.cta_clicks),
      signups: count(row.signups), activated: count(row.activated), paid: count(row.paid), monthlyRevenue: count(row.monthly_revenue),
    })),
    spend: list(data.spend).map((row) => ({
      creative: text(row.creative),
      amount: row.amount === null || row.amount === undefined || !Number.isFinite(Number(row.amount)) ? null : Number(row.amount),
      asOf: text(row.as_of) || null, signups: count(row.signups), activated: count(row.activated),
    })),
  };
};

/** True when the period holds nothing measured at all, so the page says so instead of showing zeros as results. */
export const isEmptyDashboard = (data: GrowthDashboard): boolean =>
  data.funnel.visits + data.funnel.ctaClicks + data.funnel.signups === 0;

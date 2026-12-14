import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('./useUserRole', () => ({ useIsAdmin: () => ({ isAdmin: false }) }));

import { toSpendSummary } from './useAdminBudgetAnalytics';

describe('admin spend summary', () => {
  it('averages the week over the days that had spend', () => {
    const s = toSpendSummary([{ today_spend: '1.50', month_spend: '12.79', week_spend: '6.00', week_days_with_data: 4 }]);
    expect(s).toEqual({ todaySpend: 1.5, monthSpend: 12.79, avgDailySpend: 1.5 });
  });

  it('reads an empty answer (not an admin) as zero spend', () => {
    expect(toSpendSummary([])).toEqual({ todaySpend: 0, monthSpend: 0, avgDailySpend: 0 });
    expect(toSpendSummary(null)).toEqual({ todaySpend: 0, monthSpend: 0, avgDailySpend: 0 });
  });
});

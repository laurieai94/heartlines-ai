import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useIsAdmin } from './useUserRole';

interface LaunchLimits {
  max_daily_ai_spend: number;
  max_concurrent_users: number;
  waitlist_active: boolean;
  auto_throttle_enabled: boolean;
  waitlist_message: string | null;
}

interface BudgetAnalytics {
  // Daily metrics
  todaySpend: number;
  dailyLimit: number;
  dailyPercentUsed: number;
  dailyRemaining: number;
  
  // Monthly metrics
  monthSpend: number;
  monthlyBudget: number;
  monthlyPercentUsed: number;
  monthlyRemaining: number;
  
  // Projections
  avgDailySpend: number;
  projectedMonthlySpend: number;
  runwayDays: number;
  
  // Capacity estimates (based on ~$0.30 per trial user)
  trialsLeftToday: number;
  trialsLeftMonthly: number;
  costPerTrial: number;
  
  // Launch status
  waitlistActive: boolean;
  autoThrottleEnabled: boolean;
  currentUserCount: number;
  maxConcurrentUsers: number;
  waitlistMessage: string | null;
  
  // Health status
  budgetHealth: 'healthy' | 'warning' | 'critical';
}

export interface SpendSummary {
  todaySpend: number;
  monthSpend: number;
  avgDailySpend: number;
}

// Non-admins get no row back; that must read as zero spend, never as an error or a guess.
export const toSpendSummary = (rows: unknown): SpendSummary => {
  const row = (Array.isArray(rows) ? rows[0] : rows) as Record<string, unknown> | null | undefined;
  const todaySpend = Number(row?.today_spend ?? 0) || 0;
  const monthSpend = Number(row?.month_spend ?? 0) || 0;
  const weekSpend = Number(row?.week_spend ?? 0) || 0;
  const days = Math.max(1, Number(row?.week_days_with_data ?? 0) || 0);
  return { todaySpend, monthSpend, avgDailySpend: weekSpend / days };
};

export const useAdminBudgetAnalytics = () => {
  const { isAdmin } = useIsAdmin();

  return useQuery({
    queryKey: ['adminBudgetAnalytics'],
    queryFn: async (): Promise<BudgetAnalytics> => {
      console.log('Fetching budget analytics...');
      
      // Fetch launch limits
      const { data: launchLimits, error: limitsError } = await supabase
        .from('launch_limits')
        .select('*')
        .limit(1)
        .single();

      if (limitsError) {
        console.error('Error fetching launch limits:', limitsError);
        throw limitsError;
      }

      const limits = launchLimits as LaunchLimits;

      // Spend across all members comes from one admin-only summary
      const { data: spendRows, error: spendError } = await supabase.rpc('get_admin_spend_summary');

      if (spendError) {
        console.error('Error fetching spend summary:', spendError);
        throw spendError;
      }

      const spend = toSpendSummary(spendRows);
      const { todaySpend, monthSpend, avgDailySpend } = spend;

      // Fetch user count
      const { count: userCount, error: userCountError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (userCountError) {
        console.error('Error fetching user count:', userCountError);
      }

      // Constants
      const monthlyBudget = 100;
      const costPerTrial = 0.30; // Planning assumption only; not measured from real usage

      // Calculate metrics
      const dailyLimit = limits.max_daily_ai_spend;
      const dailyPercentUsed = (todaySpend / dailyLimit) * 100;
      const dailyRemaining = Math.max(0, dailyLimit - todaySpend);
      
      const monthlyPercentUsed = (monthSpend / monthlyBudget) * 100;
      const monthlyRemaining = Math.max(0, monthlyBudget - monthSpend);
      
      const projectedMonthlySpend = avgDailySpend * 30;
      const runwayDays = avgDailySpend > 0 ? monthlyRemaining / avgDailySpend : 30;
      
      const trialsLeftToday = Math.floor(dailyRemaining / costPerTrial);
      const trialsLeftMonthly = Math.floor(monthlyRemaining / costPerTrial);

      // Determine budget health
      let budgetHealth: 'healthy' | 'warning' | 'critical' = 'healthy';
      if (dailyPercentUsed >= 90 || monthlyPercentUsed >= 90) {
        budgetHealth = 'critical';
      } else if (dailyPercentUsed >= 70 || monthlyPercentUsed >= 70) {
        budgetHealth = 'warning';
      }

      return {
        todaySpend,
        dailyLimit,
        dailyPercentUsed,
        dailyRemaining,
        monthSpend,
        monthlyBudget,
        monthlyPercentUsed,
        monthlyRemaining,
        avgDailySpend,
        projectedMonthlySpend,
        runwayDays,
        trialsLeftToday,
        trialsLeftMonthly,
        costPerTrial,
        waitlistActive: limits.waitlist_active,
        autoThrottleEnabled: limits.auto_throttle_enabled,
        currentUserCount: userCount || 0,
        maxConcurrentUsers: limits.max_concurrent_users,
        waitlistMessage: limits.waitlist_message,
        budgetHealth,
      };
    },
    enabled: isAdmin,
    refetchInterval: 60000, // Auto-refresh every 60 seconds
    staleTime: 30000, // Consider data stale after 30 seconds
  });
};

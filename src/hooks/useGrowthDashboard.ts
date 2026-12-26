import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { parseDashboard, type GrowthDashboard } from '@/lib/growth';
import { useIsAdmin } from './useUserRole';

/** Raised when the measurement database script has not been applied yet. */
export class GrowthNotSetUpError extends Error {}

const notSetUp = (error: { code?: string; message?: string }) =>
  error.code === 'PGRST202' || error.code === '42883' || /could not find the function|does not exist/i.test(error.message ?? '');

export const useGrowthDashboard = (from: string, to: string) => {
  const { isAdmin } = useIsAdmin();
  return useQuery({
    queryKey: ['growthDashboard', from, to],
    enabled: isAdmin,
    staleTime: 60 * 1000,
    refetchOnMount: 'always',
    retry: false,
    queryFn: async (): Promise<GrowthDashboard> => {
      const { data, error } = await (supabase as any).rpc('get_growth_dashboard', { p_from: from, p_to: to });
      if (error) {
        if (notSetUp(error)) throw new GrowthNotSetUpError('not set up');
        throw new Error(error.message || 'could not load');
      }
      const parsed = parseDashboard(data);
      if (!parsed) throw new Error('could not read the totals');
      return parsed;
    },
  });
};

export const useSetGrowthSpend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ creative, amount, asOf }: { creative: string; amount: number | null; asOf: string }) => {
      const { error } = await (supabase as any).rpc('set_growth_spend', { p_creative: creative, p_amount: amount, p_as_of: asOf });
      if (error) throw new Error(error.message || 'could not save');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['growthDashboard'] }),
  });
};

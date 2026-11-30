import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/api';
import { useDashboardRefresh } from '../hooks/useDashboardRefresh';
import { GamificationSection } from '../components/gamification/GamificationSection';

export function Leaderboard() {
  useDashboardRefresh();

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', 'gamification'],
    queryFn: dashboardApi.getGamification,
    refetchInterval: 60000,
    staleTime: 30000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-700">Leaderboard</h1>
        <p className="text-neutral-500 mt-1">Repository health leaderboard and badges</p>
      </div>

      <GamificationSection
        summary={data}
        isLoading={isLoading}
        error={error instanceof Error ? error : null}
      />
    </div>
  );
}

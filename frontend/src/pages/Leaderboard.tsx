import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/api';
import { useDashboardRefresh } from '../hooks/useDashboardRefresh';
import { GamificationSection } from '../components/gamification/GamificationSection';

export function Leaderboard() {
  useDashboardRefresh();

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', 'gamification'],
    queryFn: dashboardApi.getGamification,
    refetchInterval: 60_000,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1>Leaderboard</h1>
        <p className="mt-1 text-sm text-neutral-500">Repository health scores and organization badges</p>
      </div>
      <GamificationSection
        summary={data}
        isLoading={isLoading}
        error={error instanceof Error ? error : null}
      />
    </div>
  );
}
import { Link } from 'react-router-dom';
import { Activity, ShieldCheck, TrendingDown } from 'lucide-react';
import type { GamificationSummary } from '../../types';
import { formatRelativeTime } from '../../lib/utils';

const badgeIcons = {
  debt_crusher_org: TrendingDown,
  consistent_maintainer_org: Activity,
  zero_major_drift_repo: ShieldCheck,
};

interface GamificationSectionProps {
  summary?: GamificationSummary;
  isLoading: boolean;
  error: Error | null;
}

export function GamificationSection({ summary, isLoading, error }: GamificationSectionProps) {
  if (isLoading) return <p role="status">Loading health scores...</p>;
  if (!summary) return error ? <p role="alert">Could not load achievements.</p> : null;
  if (!summary.enabled) return (
    <p className="text-sm text-neutral-400">
      Health scores and badges are off. Set <code>GAMIFICATION_ENABLED=true</code> and restart the server to enable them.
    </p>
  );
  const trend = summary.orgTrend14d;
  return (
    <section className="grid items-start gap-5 text-sm lg:grid-cols-2">
      <div className="card p-4 sm:p-5">
        <h2>Health leaderboard</h2>
        <p className="mt-1 text-neutral-500">{summary.headline} · Score {summary.scoreVersion}</p>
        {trend?.startOutdated != null && trend.endOutdated != null && (
          <p className="mt-2 text-xs text-neutral-500">
            Outdated over 14 days: {trend.startOutdated} → {trend.endOutdated}
            {trend.percentImproved != null && trend.percentImproved > 0 && ` (${Math.round(trend.percentImproved * 100)}% fewer)`}
          </p>
        )}
        <ol className="mt-3 divide-y divide-neutral-200">
          {summary.leaderboard.map(row => (
            <li key={row.repositoryId}>
              <Link to={`/repositories/${row.repositoryId}#repo-health`} state={{ from: '/' }}
                className="flex items-center gap-3 rounded-hds-md py-3 text-neutral-600 hover:bg-neutral-200">
                <span className="font-mono text-xs text-neutral-400">#{row.rank}</span>
                <span className="flex-1 font-semibold">{row.name}
                  <span className="block text-xs font-normal text-neutral-400">
                    {row.outdatedDependencies} outdated · {row.majorOutdatedCount} major
                  </span>
                </span>
                <span className={row.score >= 80 ? 'badge-success' : row.score >= 50 ? 'badge-warning' : 'badge-danger'}>
                  {row.score}<span className="sr-only"> out of 100</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {!summary.leaderboard.length && <p>Run a scan to compare repository health.</p>}
      </div>
      <div className="card p-4 sm:p-5">
        <h2>Achievements</h2>
        <p className="mt-1 text-neutral-500">Badges earned from repository health and the last 14 days of scans.</p>
        <ul className="mt-3 divide-y divide-neutral-200">
          {summary.recentBadges.map(badge => {
            const Icon = badgeIcons[badge.badgeId];
            return (
              <li key={`${badge.badgeId}:${badge.repositoryId}:${badge.unlockedAt}`} className="flex gap-3 py-3">
                <Icon className="size-5 shrink-0 text-success-200" />
                <div>
                  <h3>{badge.label}</h3>
                  <p className="text-neutral-500">{badge.description}</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {badge.repositoryName ?? 'Organization'} · {formatRelativeTime(badge.unlockedAt)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        {!summary.recentBadges.length && <p className="text-neutral-400">No badges yet. Merge Renovate PRs to reduce major version drift.</p>}
      </div>
    </section>
  );
}

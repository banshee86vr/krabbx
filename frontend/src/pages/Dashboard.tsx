import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight, ArrowRight, CheckCircle2, ChevronDown, Clock, ExternalLink, GitBranch,
  GitPullRequest, Package, RefreshCw, ShieldCheck,
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useScan } from '../context/ScanContext';
import { dashboardApi } from '../services/api';
import { formatRelativeTime, getDependencyTypeLabel, getUpdateTypeColor } from '../lib/utils';
import { GamificationSection } from '../components/gamification/GamificationSection';
import { ScanTrends } from '../components/ScanTrends';
import type { DashboardSummary } from '../types';

const repositoriesUrl = '/repositories?hasOutdated=true';
const dependenciesUrl = '/dependencies?isOutdated=true';
const number = new Intl.NumberFormat('en-US');

function Overview({ repositories, dependencies }: DashboardSummary) {
  const metrics = [
    { label: 'Outdated', value: number.format(dependencies.outdated), icon: Package,
      note: `of ${number.format(dependencies.total)} dependencies`, to: dependenciesUrl, color: 'text-warning-200' },
    { label: 'Open PRs', value: number.format(dependencies.openPRs), icon: GitPullRequest,
      note: 'Renovate updates', to: '/dependencies?hasOpenPR=true', color: 'text-action-200' },
    { label: 'Adoption', value: `${repositories.adoptionRate}%`, icon: ShieldCheck,
      note: `${repositories.adopted} adopted · ${repositories.notAdopted} pending`, to: '/repositories?adopted=true', color: 'text-success-200' },
    { label: 'Repositories', value: number.format(repositories.total), icon: GitBranch,
      note: `${repositories.archived} archived`, to: '/repositories', color: 'text-neutral-500' },
  ];
  return (
    <div className="card grid grid-cols-2 gap-px overflow-hidden bg-neutral-300 sm:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, note, to, color }) => (
        <Link key={label} to={to}
          className="group bg-neutral-100 p-3 text-neutral-600 hover:bg-neutral-200 focus-visible:outline-offset-[-3px] sm:p-5">
          <span className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
            <Icon className={`size-4 shrink-0 ${color}`} /> {label}
            <ArrowUpRight className="ml-auto hidden size-4 text-neutral-400 group-hover:text-action-200 lg:block" />
          </span>
          <strong className="my-1 block font-heading text-[clamp(1.65rem,4vw,2.25rem)] leading-tight tracking-tight text-neutral-700">{value}</strong>
          <span className="block text-xs leading-relaxed text-neutral-400">{note}</span>
        </Link>
      ))}
    </div>
  );
}

type PackageUpdate = Awaited<ReturnType<typeof dashboardApi.getTopOutdated>>[number];

function PackageRow({ item }: { item: PackageUpdate }) {
  return (
    <details className="group">
      <summary className="flex min-h-16 list-none items-center gap-2 rounded-hds-md px-4 hover:bg-neutral-200 sm:px-5">
        <span className="min-w-0 flex-1 py-2">
          <span className="block font-semibold text-neutral-700">{item.packageName}</span>
          <span className="text-xs text-neutral-400">
            {getDependencyTypeLabel(item.dependencyType)} · <span className="font-mono">{item.currentVersion} → {item.latestVersion}</span>
          </span>
        </span>
        <span className={getUpdateTypeColor(item.updateType)}>{item.updateType ?? 'update'}</span>
        <span className="flex min-w-10 items-center justify-end gap-1 text-xs text-neutral-500">
          <GitBranch className="size-3.5" />{item.occurrences}<span className="sr-only">repositories</span>
        </span>
        <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <ul className="bg-neutral-50 px-5">
        {item.repositories.map(repo => (
          <li key={repo.id} className="flex min-h-11 items-center justify-between gap-2">
            <Link className="py-2" to={`/repositories/${repo.id}`} state={{ from: '/' }}>{repo.name}</Link>
            {repo.hasOpenPR && repo.prUrl && (
              <a href={repo.prUrl} className="flex shrink-0 items-center gap-1 py-2" target="_blank" rel="noopener noreferrer">
                View PR <ExternalLink className="size-3" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function PanelTitle({ title, to }: { title: string; to: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2 sm:px-5">
      <h2>{title}</h2>
      <Link to={to} aria-label={`View all ${title.toLowerCase()}`}
        className="flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold">
        View all <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function Dashboard() {
  const [allRepos, setAllRepos] = useState(false);
  const [allPackages, setAllPackages] = useState(false);
  const { socket } = useSocket();
  const { scan, organizationScan } = useScan();
  const client = useQueryClient();
  const options = { staleTime: 30_000, refetchInterval: 60_000, refetchOnWindowFocus: false, retry: 2 };
  const summary = useQuery({ ...options, queryKey: ['dashboard', 'summary'], queryFn: dashboardApi.getSummary });
  const packages = useQuery({ ...options, queryKey: ['dashboard', 'top-outdated'], queryFn: () => dashboardApi.getTopOutdated(10) });
  const health = useQuery({ ...options, queryKey: ['dashboard', 'gamification'], queryFn: dashboardApi.getGamification, retry: 1 });

  useEffect(() => {
    if (!socket) return;
    const update = () => void client.invalidateQueries({ queryKey: ['dashboard'] }, { cancelRefetch: false });
    socket.on('repository:updated', update);
    socket.on('repo:scanned', update);
    return () => {
      socket.off('repository:updated', update);
      socket.off('repo:scanned', update);
    };
  }, [socket, client]);

  const data = summary.data;
  if (summary.isLoading) return (
    <div role="status" className="space-y-5">
      <h1>Dashboard</h1><span className="sr-only">Loading dashboard</span>
      <div className="card h-36" /><div className="card h-96" />
    </div>
  );
  if (!data || !data.repositories.total) {
    const failed = summary.isError;
    return (
      <section className="card space-y-4 px-4 py-16 text-center">
        <h1>{failed ? 'Could not load dashboard' : scan.isScanning ? 'Discovering repositories' : 'No repositories yet'}</h1>
        <p className="text-sm text-neutral-500">
          {failed ? 'Check your connection and try again.' : 'Scan your organization to see Renovate adoption and dependency updates.'}
        </p>
        {failed ? <button className="btn-secondary" onClick={() => summary.refetch()}>Retry</button>
          : !scan.isScanning && <button className="btn-primary" disabled={organizationScan.isPending} onClick={() => organizationScan.mutate()}>Start scan</button>}
      </section>
    );
  }

  const maxOutdated = Math.max(1, ...data.topOutdated.map(row => row.outdatedDependencies));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>Dashboard</h1>
        {summary.isError ? <button className="btn-ghost" onClick={() => summary.refetch()}>Refresh failed. Retry</button>
          : data.recentScans[0] && (
            <span className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
              <Clock className="size-3.5" /> Last scan {formatRelativeTime(data.recentScans[0].createdAt)}
            </span>
          )}
      </div>
      <Overview {...data} />
      <div className="grid items-start gap-5 text-sm lg:grid-cols-2">
        <section className="card">
          <PanelTitle title="Outdated repositories" to={repositoriesUrl} />
          <ul className="divide-y divide-neutral-200">
            {data.topOutdated.slice(0, allRepos ? undefined : 5).map(repo => (
              <li key={repo.id}>
                <Link to={`/repositories/${repo.id}`} state={{ from: '/' }}
                  className="group flex min-h-16 items-center gap-3 rounded-hds-md px-4 py-2 hover:bg-neutral-200 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-neutral-700 group-hover:text-action-200">{repo.name}</span>
                    <span className="flex flex-wrap gap-x-3 text-xs text-neutral-400">
                      {(['major', 'minor', 'patch'] as const).map(type => repo.updateTypeSummary[type] > 0 && (
                        <span key={type}>{repo.updateTypeSummary[type]} {type}</span>
                      ))}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="hidden h-1.5 w-20 rounded-full bg-neutral-300 sm:block" aria-hidden>
                      <span className="block h-full rounded-full bg-warning-200"
                        style={{ width: `${100 * repo.outdatedDependencies / maxOutdated}%` }} />
                    </span>
                    <strong className="min-w-6 text-right font-mono text-neutral-700">{repo.outdatedDependencies}</strong>
                    <span className="sr-only">outdated dependencies</span>
                    <ArrowUpRight className="size-4 text-neutral-400 group-hover:text-action-200" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data.topOutdated.length > 5 && (
            <button className="btn-ghost w-full" aria-expanded={allRepos} onClick={() => setAllRepos(!allRepos)}>
              {allRepos ? 'Show fewer repositories' : `Show top ${data.topOutdated.length} repositories`}
            </button>
          )}
          {!data.topOutdated.length && <p className="p-5 text-neutral-500">No outdated repositories.</p>}
        </section>
        <section className="card">
          <PanelTitle title="Outdated dependencies" to={dependenciesUrl} />
          <div className="divide-y divide-neutral-200">
            {packages.data?.slice(0, allPackages ? undefined : 5).map(item => (
              <PackageRow key={`${item.packageManager}:${item.packageName}`} item={item} />
            ))}
          </div>
          {packages.data && packages.data.length > 5 && (
            <button className="btn-ghost w-full" aria-expanded={allPackages} onClick={() => setAllPackages(!allPackages)}>
              {allPackages ? 'Show fewer packages' : `Show top ${packages.data.length} packages`}
            </button>
          )}
          {packages.isError ? <button className="btn-ghost" onClick={() => packages.refetch()}><RefreshCw className="size-4" /> Retry loading packages</button>
            : !packages.data?.length && <p className="p-5 text-neutral-500">{packages.isLoading ? 'Loading packages...' : 'All dependencies are up to date.'}</p>}
        </section>
      </div>
      <ScanTrends />
      <section className="card p-4 sm:p-5">
        <h2>Recent activity</h2>
        <ul className="mt-2 divide-y divide-neutral-200 text-sm">
          {data.recentScans.map(item => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
              {item.status === 'completed' ? <CheckCircle2 className="size-4 text-success-200" /> : <Clock className="size-4" />}
              <span className="font-semibold">{item.repository?.name || 'Organization scan'}</span>
              <span className="text-xs text-neutral-500">{item.status} · {item.newUpdatesFound} new updates</span>
              <time dateTime={item.createdAt} className="ml-auto text-xs text-neutral-400">{formatRelativeTime(item.createdAt)}</time>
            </li>
          ))}
        </ul>
        {!data.recentScans.length && <p className="text-sm text-neutral-500">No recent scans.</p>}
      </section>
      <GamificationSection summary={health.data} isLoading={health.isLoading} error={health.error} />
    </div>
  );
}

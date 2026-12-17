import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, FileJson, RefreshCw } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { RepositoryHealthPanel } from '../components/gamification/RepositoryHealthPanel';
import { DataList, MobileRow, Retry } from '../components/lists/DataList';
import { dependencyType, PullRequestLink, updateBadge, versions } from '../components/lists/DependencyCells';
import { ListToolbar, updateFilter } from '../components/lists/ListToolbar';
import { useScan } from '../context/ScanContext';
import { useList, useLiveLists } from '../hooks/useList';
import { listOrigin, pullRequestFilters, pullRequestPage, type PullRequest } from '../lib/listState';
import { formatDateTime, formatRelativeTime } from '../lib/utils';
import { repositoryApi } from '../services/api';
import type { ScanHistory } from '../types';

export function RepositoryDetail() {
  const { id = '' } = useParams();
  const location = useLocation();
  const origin = listOrigin(location.state);
  const client = useQueryClient();
  const { scan, organizationScan } = useScan();
  const refetchInterval = useLiveLists();
  const query = useQuery({
    queryKey: ['repository', id],
    queryFn: () => repositoryApi.get(id),
    refetchInterval,
  });
  const repo = query.data;
  const showHealth = Boolean(repo?.gamification);

  useEffect(() => {
    if (!showHealth || location.hash !== '#repo-health') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = requestAnimationFrame(() => {
      document.getElementById('repo-health')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [showHealth, location.hash, location.key]);

  const mutation = useMutation({
    mutationFn: () => repositoryApi.scanOne(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['repository', id] });
      for (const key of ['repositories', 'dependencies', 'dashboard']) {
        void client.invalidateQueries({ queryKey: [key] });
      }
    },
  });
  const scanning = mutation.isPending || organizationScan.isPending || scan.isScanning;

  return (
    <div className="space-y-5">
      <Link to={origin.to} className="inline-flex min-h-11 items-center gap-2 text-sm">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to {origin.label}
      </Link>
      {query.isPending && <p role="status" className="card p-6">Loading repository...</p>}
      {query.isError && (
        <Retry
          message={query.error.message === 'Repository not found' ? 'Repository not found.' : 'Could not load repository.'}
          retry={query.refetch}
        />
      )}
      {repo && (
        <>
          <div className="card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-[1_1_24rem] space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1>{repo.name}</h1>
                  {repo.renovateAdopted
                    ? <span className="badge-success">Renovate adopted</span>
                    : <span className="badge-neutral">Not adopted</span>}
                </div>
                {repo.description && <p className="text-sm text-neutral-500">{repo.description}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => mutation.mutate()}
                  disabled={scanning}
                  className="btn-secondary px-3"
                >
                  <RefreshCw aria-hidden="true" className="size-4" />
                  {scanning ? 'Scanning...' : 'Scan now'}
                </button>
                <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="btn-primary px-3">
                  <ExternalLink aria-hidden="true" className="size-4" /> View on GitHub
                </a>
              </div>
            </div>
            {mutation.isError && <p role="alert" className="text-sm text-critical-200">Scan failed. Select Scan now to retry.</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-neutral-200 pt-3 text-sm text-neutral-500">
              <span className="text-warning-200">{repo.outdatedDependencies} outdated dependencies</span>
              {repo.gamification && (
                <Link
                  to={{ search: location.search, hash: '#repo-health' }}
                  state={location.state}
                  className="badge-info"
                >
                  Health score {repo.gamification.finalScore} · Details
                </Link>
              )}
              <span>Last scan: {repo.lastScanAt ? formatRelativeTime(repo.lastScanAt) : 'Never'}</span>
              {repo.renovateConfigPath && (
                <span className="inline-flex min-w-0 items-center gap-1 font-mono text-xs">
                  <FileJson aria-hidden="true" className="size-4 shrink-0" />
                  {repo.renovateConfigPath}
                </span>
              )}
            </div>
          </div>
          {repo.gamification && (
            <RepositoryHealthPanel gamification={repo.gamification} rankHidden={repo.isArchived} />
          )}
          <OpenPullRequests repositoryId={id} />
          <History rows={repo.scanHistory ?? []} />
        </>
      )}
    </div>
  );
}

function OpenPullRequests({ repositoryId }: { repositoryId: string }) {
  const list = useList(pullRequestFilters);
  const query = useQuery({
    queryKey: ['repository', repositoryId, 'prs'],
    queryFn: async ({ signal }): Promise<PullRequest[]> => {
      const response = await fetch(`/api/dependencies/prs/${encodeURIComponent(repositoryId)}`, { signal });
      if (!response.ok) throw new Error('Could not load open pull requests');
      return (await response.json()).data;
    },
  });
  const result = query.data && pullRequestPage(query.data, list.filters);
  const prLink = (pr: PullRequest) => <PullRequestLink url={pr.html_url} number={pr.number} />;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2>Open Renovate PRs</h2>
        {result && <span className="text-sm text-neutral-500">{result.pagination.total} results</span>}
      </div>
      <ListToolbar list={list} searchLabel="Search open PRs" filters={[updateFilter(true)]} />
      <DataList<PullRequest>
        label="open Renovate PRs"
        list={list}
        result={result}
        failed={query.isError}
        retry={query.refetch}
        empty={<p role="status">No open Renovate PRs.</p>}
        rowKey={pr => pr.number}
        columns={[
          { label: 'PR', sort: 'number', width: '100px', cell: prLink },
          {
            label: 'Dependency', sort: 'packageName',
            cell: pr => (
              <div>
                <p className="font-semibold text-neutral-700">{pr.packageName || pr.title}</p>
                {pr.packageName && <p className="truncate text-neutral-500" title={pr.title}>{pr.title}</p>}
              </div>
            ),
          },
          { label: 'Type', sort: 'dependencyType', width: '18%', cell: dependencyType },
          { label: 'Current', width: '14%', cell: pr => <code>{pr.currentVersion || '-'}</code> },
          { label: 'Latest', width: '14%', cell: pr => <code>{pr.latestVersion || '-'}</code> },
          { label: 'Update', sort: 'updateType', width: '108px', cell: updateBadge },
        ]}
        mobile={pr => (
          <MobileRow
            name={pr.packageName || pr.title}
            status={updateBadge(pr)}
            summary={<><span>#{pr.number}</span>{versions(pr)}</>}
          >
            {pr.packageName && <p>{pr.title}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {dependencyType(pr)}
              {prLink(pr)}
            </div>
          </MobileRow>
        )}
      />
    </section>
  );
}

function History({ rows }: { rows: ScanHistory[] }) {
  return (
    <section className="space-y-3">
      <h2>Scan history</h2>
      {rows.length === 0 ? (
        <p className="card p-4 text-sm text-neutral-500">No scans recorded yet.</p>
      ) : (
        <ul className="card divide-y divide-neutral-200 text-sm">
          {rows.map(row => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="font-semibold capitalize">{row.scanType} scan</span>
              <span className={row.status === 'completed' ? 'badge-success' : row.status === 'failed' ? 'badge-danger' : 'badge-neutral'}>
                {row.status}
              </span>
              <span className="text-neutral-500">
                {row.newUpdatesFound} new updates
                {row.durationMs != null && ` · ${(row.durationMs / 1000).toFixed(1)}s`}
              </span>
              <time className="text-xs text-neutral-500 sm:ml-auto" dateTime={row.createdAt}>
                {formatDateTime(row.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

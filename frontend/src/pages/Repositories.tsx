import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AvatarGroup } from '../components/Avatar';
import { DataList, MobileRow } from '../components/lists/DataList';
import { ListToolbar } from '../components/lists/ListToolbar';
import { useList, useLiveLists } from '../hooks/useList';
import { repositoryFilters } from '../lib/listState';
import { formatRelativeTime } from '../lib/utils';
import { repositoryApi } from '../services/api';
import type { Repository } from '../types';

const filters = [
  {
    field: 'adopted',
    label: 'Renovate adoption',
    options: [
      { value: 'all', label: 'All adoption states' },
      { value: 'true', label: 'Adopted' },
      { value: 'false', label: 'Not adopted' },
    ],
  },
  {
    field: 'hasOutdated',
    label: 'Outdated dependencies',
    options: [
      { value: 'all', label: 'All repositories' },
      { value: 'true', label: 'Needs updates' },
      { value: 'false', label: 'Up to date' },
    ],
  },
];

function adoption(repo: Repository) {
  return repo.renovateAdopted
    ? <span className="badge-success">Adopted</span>
    : <span className="badge-neutral">Not adopted</span>;
}

function contributors(repo: Repository) {
  return repo.contributors?.length
    ? <AvatarGroup contributors={repo.contributors} max={4} size="sm" />
    : <span className="text-neutral-400">No data</span>;
}

function lastScan(repo: Repository) {
  return repo.lastScanAt ? formatRelativeTime(repo.lastScanAt) : 'Never';
}

export function Repositories() {
  const list = useList(repositoryFilters);
  const refetchInterval = useLiveLists();
  const query = useQuery({
    queryKey: ['repositories', list.filters],
    queryFn: () => repositoryApi.list(list.filters),
    refetchInterval,
  });
  const showHealth = query.data?.data.some(repo => repo.healthScore !== undefined);

  function health(repo: Repository) {
    const score = repo.healthScore;
    if (score === undefined) return 'n/a';
    return (
      <Link
        to={`/repositories/${repo.id}#repo-health`}
        state={list.linkState}
        aria-label={`${repo.name} health score: ${score}. View details`}
        className={score >= 80 ? 'badge-success' : score >= 50 ? 'badge-warning' : 'badge-danger'}
      >
        {score}
      </Link>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1>Repositories</h1>
        {query.data && <span className="text-sm text-neutral-500">{query.data.pagination.total} results</span>}
      </div>
      <ListToolbar list={list} searchLabel="Search repositories" filters={filters} />
      <DataList<Repository>
        label="repositories"
        list={list}
        result={query.data}
        failed={query.isError}
        retry={query.refetch}
        rowKey={repo => repo.id}
        columns={[
          {
            label: 'Repository', sort: 'name',
            cell: repo => (
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Link to={`/repositories/${repo.id}`} state={list.linkState} className="inline-block min-h-6 text-sm font-semibold">
                    {repo.name}
                  </Link>
                  {repo.description && <p className="truncate text-neutral-500" title={repo.description}>{repo.description}</p>}
                </div>
                <a
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${repo.name} on GitHub`}
                  className="p-1.5 text-neutral-400 hover:text-action-200"
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
              </div>
            ),
          },
          { label: 'Renovate', sort: 'renovateAdopted', width: '114px', cell: adoption },
          ...(showHealth ? [{ label: 'Health', sort: 'healthScore', width: '80px', cell: health }] : []),
          {
            label: 'Outdated', sort: 'outdatedDependencies', width: '98px',
            cell: repo => (
              <div className="space-y-0.5">
                <div className={repo.outdatedDependencies ? 'font-semibold text-warning-200' : ''}>
                  {repo.outdatedDependencies}
                </div>
                <div className="text-neutral-500">{repo.openRenovatePRs} open PRs</div>
              </div>
            ),
          },
          { label: 'Last scan', sort: 'lastScanAt', width: '96px', cell: lastScan },
          { label: 'Updated', sort: 'updatedAt', width: '92px', cell: repo => formatRelativeTime(repo.updatedAt) },
          { label: 'Contributors', width: '112px', cell: contributors },
        ]}
        mobile={repo => (
          <MobileRow
            name={repo.name}
            status={adoption(repo)}
            summary={
              <>
                <span className="text-warning-200">{repo.outdatedDependencies} outdated</span>
                <span>{repo.openRenovatePRs} open PRs</span>
                {repo.healthScore !== undefined && <span>Health {repo.healthScore}</span>}
              </>
            }
          >
            {repo.description && <p>{repo.description}</p>}
            <p>Last scan: {lastScan(repo)} · Updated: {formatRelativeTime(repo.updatedAt)}</p>
            <div className="flex items-center gap-2">Contributors {contributors(repo)}</div>
            <div className="flex flex-wrap items-center gap-x-4">
              <Link to={`/repositories/${repo.id}`} state={list.linkState} className="py-3 font-semibold">
                View repository
              </Link>
              {repo.healthScore !== undefined && (
                <Link to={`/repositories/${repo.id}#repo-health`} state={list.linkState} className="py-3">
                  Health details
                </Link>
              )}
              <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-3">
                GitHub <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            </div>
          </MobileRow>
        )}
      />
    </div>
  );
}

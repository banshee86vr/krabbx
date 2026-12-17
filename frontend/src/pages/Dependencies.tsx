import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { DataList, MobileRow, Retry } from '../components/lists/DataList';
import { dependencyType, PullRequestLink, updateBadge, versions } from '../components/lists/DependencyCells';
import { ListToolbar, updateFilter } from '../components/lists/ListToolbar';
import { useList, useLiveLists } from '../hooks/useList';
import { dependencyFilters } from '../lib/listState';
import { formatRelativeTime } from '../lib/utils';
import { dependencyApi } from '../services/api';
import type { Dependency } from '../types';

const filters = [
  {
    field: 'isOutdated',
    label: 'Dependency status',
    options: [
      { value: 'all', label: 'All dependencies' },
      { value: 'true', label: 'Outdated only' },
      { value: 'false', label: 'Up to date' },
    ],
  },
  updateFilter(),
  {
    field: 'hasOpenPR',
    label: 'Open pull requests',
    options: [
      { value: 'all', label: 'All PR states' },
      { value: 'true', label: 'With open PR' },
      { value: 'false', label: 'No open PR' },
    ],
  },
];

function pullRequest(dep: Dependency) {
  if (!dep.prUrl) return dep.hasOpenPR ? 'Open' : '-';
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      {!dep.hasOpenPR && <span className="text-neutral-500">Previous</span>}
      <PullRequestLink url={dep.prUrl} number={dep.prNumber} />
    </span>
  );
}

export function Dependencies() {
  const list = useList(dependencyFilters);
  const refetchInterval = useLiveLists();
  const query = useQuery({
    queryKey: ['dependencies', list.filters],
    queryFn: () => dependencyApi.list(list.filters),
    refetchInterval,
  });
  const stats = useQuery({
    queryKey: ['dependencies', 'stats'],
    queryFn: dependencyApi.getStats,
    refetchInterval,
  });

  function repository(dep: Dependency) {
    if (!dep.repository) return 'Unknown repository';
    return (
      <Link to={`/repositories/${dep.repository.id}`} state={list.linkState}
        className="inline-flex min-h-11 items-center lg:min-h-6">
        {dep.repository.name}
      </Link>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1>Dependencies</h1>
        {query.data && <span className="text-sm text-neutral-500">{query.data.pagination.total} results</span>}
        {stats.data && (
          <div role="group" className="flex flex-wrap gap-2 sm:ml-auto" aria-label="Organization totals">
            <span className="badge-warning">{stats.data.outdated} outdated</span>
            <span className="badge-info">{stats.data.withOpenPR} with open PRs</span>
          </div>
        )}
      </div>
      {stats.isError && <Retry message="Could not load dependency totals." retry={stats.refetch} />}
      <ListToolbar list={list} searchLabel="Search packages" filters={filters} />
      <DataList<Dependency>
        label="dependencies"
        list={list}
        result={query.data}
        failed={query.isError}
        retry={query.refetch}
        rowKey={dep => dep.id}
        columns={[
          {
            label: 'Package', sort: 'packageName',
            cell: dep => <span className="font-semibold text-neutral-700">{dep.packageName}</span>,
          },
          { label: 'Repository', width: '16%', cell: repository },
          { label: 'Type', width: '15%', cell: dependencyType },
          { label: 'Current', width: '11%', cell: dep => <code>{dep.currentVersion || '-'}</code> },
          { label: 'Latest', width: '11%', cell: dep => <code>{dep.latestVersion || '-'}</code> },
          { label: 'Update', sort: 'updateType', width: '94px', cell: updateBadge },
          { label: 'PR', width: '76px', cell: pullRequest },
          { label: 'Checked', sort: 'lastCheckedAt', width: '96px', cell: dep => formatRelativeTime(dep.lastCheckedAt) },
        ]}
        mobile={dep => (
          <MobileRow
            name={dep.packageName}
            status={updateBadge(dep)}
            summary={
              <>
                {versions(dep)}
                <span>{dep.repository?.name}</span>
                {dep.hasOpenPR && <span className="text-action-200">Open PR</span>}
              </>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              {dependencyType(dep)}
              <span>Checked {formatRelativeTime(dep.lastCheckedAt)}</span>
            </div>
            {dep.sourceFile && <p className="font-mono">{dep.sourceFile}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 py-2">
              {repository(dep)}
              {(dep.hasOpenPR || dep.prUrl) && pullRequest(dep)}
            </div>
          </MobileRow>
        )}
      />
    </div>
  );
}

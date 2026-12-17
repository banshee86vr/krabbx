import { describe, expect, it } from 'vitest';
import {
  activeFilters, changeParams, dependencyFilters, listOrigin, nextSort, pullRequestFilters,
  pullRequestPage, repositoryFilters, type PullRequest,
} from '../src/lib/listState';

describe('list URLs', () => {
  it('toggles the default repository sort and health scores in both directions', () => {
    const params = new URLSearchParams('page=4&adopted=false');
    const initial = repositoryFilters(params);
    expect(nextSort(initial, 'outdatedDependencies')).toEqual({
      sortBy: 'outdatedDependencies', sortOrder: 'asc',
    });
    const health = changeParams(params, nextSort(initial, 'healthScore'));
    expect(repositoryFilters(health)).toMatchObject({
      sortBy: 'healthScore', sortOrder: 'desc', page: 1, adopted: 'false',
    });
    expect(nextSort(repositoryFilters(health), 'healthScore').sortOrder).toBe('asc');
    expect(params.get('page')).toBe('4');
  });

  it('changes field and direction together without losing dashboard or search filters', () => {
    const params = new URLSearchParams('hasOpenPR=true&search=all&sortOrder=desc&page=3');
    const next = changeParams(params, nextSort(dependencyFilters(params), 'updateType'));
    const filters = dependencyFilters(next);
    expect(filters).toMatchObject({ sortBy: 'updateType', sortOrder: 'asc', page: 1 });
    expect(Object.fromEntries(activeFilters(filters))).toEqual({ hasOpenPR: 'true', search: 'all' });
    const paged = changeParams(next, { page: '2' });
    expect(dependencyFilters(paged)).toEqual({ ...filters, page: 2 });
    const cleared = changeParams(paged, { search: '', hasOpenPR: '' });
    expect(Object.fromEntries(cleared)).toEqual({ sortBy: 'updateType', sortOrder: 'asc' });
    expect(activeFilters(dependencyFilters(cleared))).toEqual([]);
  });

  it('does not send invalid enum values or fractional pages to the API', () => {
    const params = new URLSearchParams('page=1.5&sortBy=name&sortOrder=down&hasOpenPR=no&updateType=bump');
    expect(dependencyFilters(params)).toMatchObject({
      page: 1, sortBy: 'packageName', sortOrder: 'asc', hasOpenPR: 'all', updateType: 'all',
    });
  });

  it('restores the filtered origin and falls back on direct detail links', () => {
    const from = '/dependencies?hasOpenPR=true&search=%40org%2Fpkg&page=2';
    expect(listOrigin({ from })).toEqual({ to: from, label: 'dependencies' });
    expect(listOrigin({ from: '/repositories?adopted=false' }).to).toBe('/repositories?adopted=false');
    expect(listOrigin({ from: '//example.org' }).to).toBe('/repositories');
    expect(listOrigin(null).to).toBe('/repositories');
  });
});

describe('repository pull requests', () => {
  const rows: PullRequest[] = Array.from({ length: 22 }, (_, index) => ({
    number: 22 - index,
    title: `Update package ${index}`,
    html_url: `https://example.org/pull/${22 - index}`,
    packageName: index === 0 ? null : `package-${index}`,
    dependencyType: 'npm',
    currentVersion: null,
    latestVersion: null,
    updateType: index === 0 ? 'major' : 'patch',
  }));

  it('keeps server priority by default and sorts the full dataset before paging', () => {
    const first = pullRequestPage(rows, pullRequestFilters(new URLSearchParams()));
    expect(first.data[0].number).toBe(22);
    const second = pullRequestPage(rows, pullRequestFilters(new URLSearchParams('sortBy=number&page=2')));
    expect(second.data.map(row => row.number)).toEqual([21, 22]);
    expect(second.pagination).toMatchObject({ total: 22, totalPages: 2, page: 2 });
    expect(rows[0].number).toBe(22);
  });

  it('finds an unmapped PR by title or number and combines search with update type', () => {
    for (const search of ['UPDATE', '#22']) {
      const params = new URLSearchParams({ search, updateType: 'major' });
      expect(pullRequestPage(rows, pullRequestFilters(params)).data).toEqual([rows[0]]);
    }
  });

  it('sorts pull requests by update type before paging', () => {
    const sorted = pullRequestPage(
      rows,
      pullRequestFilters(new URLSearchParams('sortBy=updateType&sortOrder=asc')),
    );
    expect(sorted.data[0].updateType).toBe('major');
    const desc = pullRequestPage(
      rows,
      pullRequestFilters(new URLSearchParams('sortBy=updateType&sortOrder=desc')),
    );
    expect(desc.data[0].updateType).toBe('patch');
  });
});

import type { DependencyFilters, RepositoryFilters } from '../services/api';
import type { PaginatedResponse } from '../types';

export const updateTypes = ['major', 'minor', 'patch', 'digest', 'pin'] as const;
export const prUpdateTypes = [...updateTypes, 'rollback', 'bump'] as const;

function choice<T extends string>(params: URLSearchParams, key: string, values: readonly T[]) {
  return values.find(value => value === params.get(key));
}

function common<const T extends string>(params: URLSearchParams, limit: number, fields: readonly [T, ...T[]]) {
  const page = Number(params.get('page'));
  const sortBy = choice(params, 'sortBy', fields) ?? fields[0];
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    limit,
    search: params.get('search')?.trim() || undefined,
    sortBy,
    sortOrder: choice(params, 'sortOrder', ['asc', 'desc']) ?? initialOrder(sortBy),
  } as const;
}

function flag(params: URLSearchParams, key: string): 'true' | 'false' | 'all' {
  return choice(params, key, ['true', 'false']) ?? 'all';
}

export function repositoryFilters(params: URLSearchParams) {
  return {
    ...common(params, 20, [
      'outdatedDependencies', 'name', 'renovateAdopted', 'lastScanAt', 'updatedAt', 'healthScore',
    ]),
    adopted: flag(params, 'adopted'),
    hasOutdated: flag(params, 'hasOutdated'),
  } satisfies RepositoryFilters;
}

export function dependencyFilters(params: URLSearchParams) {
  return {
    ...common(params, 30, ['packageName', 'updateType', 'lastCheckedAt']),
    isOutdated: flag(params, 'isOutdated'),
    hasOpenPR: flag(params, 'hasOpenPR'),
    updateType: choice(params, 'updateType', updateTypes) ?? 'all',
    packageManager: params.get('packageManager') || undefined,
    repositoryId: params.get('repositoryId') || undefined,
  } satisfies DependencyFilters;
}

export function pullRequestFilters(params: URLSearchParams) {
  return {
    ...common(params, 20, ['updateType', 'number', 'packageName', 'dependencyType']),
    updateType: choice(params, 'updateType', prUpdateTypes) ?? 'all',
  };
}

function initialOrder(field: string): 'asc' | 'desc' {
  return field === 'healthScore' || field === 'outdatedDependencies' ? 'desc' : 'asc';
}

export type ListFilters = ReturnType<typeof repositoryFilters | typeof dependencyFilters | typeof pullRequestFilters>;

export function activeFilters(filters: ListFilters) {
  return Object.entries(filters).filter((entry): entry is [string, string] => {
    const [key, value] = entry;
    if (typeof value !== 'string' || key === 'sortBy' || key === 'sortOrder') return false;
    return value !== 'all' || ['search', 'packageManager', 'repositoryId'].includes(key);
  });
}

export function nextSort(filters: ListFilters, field: string) {
  const same = field === filters.sortBy;
  const order = same ? (filters.sortOrder === 'asc' ? 'desc' : 'asc') : initialOrder(field);
  return { sortBy: field, sortOrder: order };
}

export function changeParams(params: URLSearchParams, changes: Record<string, string>) {
  const next = new URLSearchParams(params);
  next.delete('page');
  for (const [key, value] of Object.entries(changes)) {
    if (!value || (key === 'page' && value === '1')) next.delete(key);
    else next.set(key, value);
  }
  return next;
}

export function listOrigin(state: unknown) {
  const from = state && typeof state === 'object' && 'from' in state ? state.from : undefined;
  if (typeof from === 'string') {
    const path = from.split(/[?#]/)[0];
    if (path === '/dependencies') return { to: from, label: 'dependencies' };
    if (path === '/repositories') return { to: from, label: 'repositories' };
    if (path === '/') return { to: from, label: 'dashboard' };
  }
  return { to: '/repositories', label: 'repositories' };
}

export interface PullRequest {
  number: number;
  title: string;
  html_url: string;
  packageName: string | null;
  dependencyType: string | null;
  currentVersion: string | null;
  latestVersion: string | null;
  updateType: string | null;
}

// The PR endpoint returns the complete list in update priority order.
export function pullRequestPage(
  rows: PullRequest[],
  filters: ReturnType<typeof pullRequestFilters>,
): PaginatedResponse<PullRequest> {
  const { search, sortBy, sortOrder, updateType, page, limit } = filters;
  const term = search?.toLowerCase();
  const matches = rows.filter(pr =>
    (updateType === 'all' || pr.updateType === updateType) &&
    (!term || `#${pr.number} ${pr.packageName ?? ''} ${pr.title}`.toLowerCase().includes(term))
  );
  if (sortBy === 'number') matches.sort((a, b) => a.number - b.number);
  if (sortBy === 'packageName' || sortBy === 'dependencyType' || sortBy === 'updateType') {
    matches.sort((a, b) => (a[sortBy] ?? '').localeCompare(b[sortBy] ?? ''));
  }
  if (sortOrder === 'desc') matches.reverse();
  const total = matches.length;
  return {
    data: matches.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

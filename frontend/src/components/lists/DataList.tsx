import type { Key, ReactNode } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Zap,
} from 'lucide-react';
import { useScan } from '../../context/ScanContext';
import type { ListState } from '../../hooks/useList';
import { cn } from '../../lib/utils';
import type { PaginatedResponse } from '../../types';
import { Select } from '../Select';

export function Retry({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-2 p-3 text-sm text-critical-200">
      {message}
      <button type="button" className="btn-secondary" onClick={retry}>Retry</button>
    </div>
  );
}

function StartScan({ label }: { label: string }) {
  const { scan, organizationScan: mutation } = useScan();
  if (scan.isScanning || mutation.isPending) {
    return <p role="status">Scanning for {label}...</p>;
  }
  return (
    <>
      <h2>No {label} yet</h2>
      <p>Scan your organization to discover {label}.</p>
      <button type="button" className="btn-primary" onClick={() => mutation.mutate()}>
        <Zap aria-hidden="true" className="size-4" /> Start scan
      </button>
    </>
  );
}

interface Column<T> {
  label: string;
  sort?: string;
  width?: string;
  cell: (row: T) => ReactNode;
}

interface ListProps<T> {
  label: string;
  list: ListState;
  result?: PaginatedResponse<T>;
  failed: boolean;
  retry: () => void;
  empty?: ReactNode;
  columns: Column<T>[];
  rowKey: (row: T) => Key;
  mobile: (row: T) => ReactNode;
}

export function DataList<T>({
  label, list, result, failed, retry, empty, columns, rowKey, mobile,
}: ListProps<T>) {
  const { sortBy, sortOrder } = list.filters;
  const ascending = sortOrder === 'asc';
  const Direction = ascending ? ArrowUp : ArrowDown;
  const sortOptions = columns.flatMap(column =>
    column.sort ? [{ value: column.sort, label: column.label }] : []
  );
  const { page, limit } = list.filters;
  const { total, totalPages } = result?.pagination ?? { total: 0, totalPages: 0 };

  return (
    <div className="card @container">
      {failed && <Retry message={`Could not load ${label}.`} retry={retry} />}
      {!result && !failed && <p role="status" className="p-8 text-center text-sm">Loading {label}...</p>}
      {result && !result.data.length && !failed && (
        <div className="space-y-3 px-4 py-8 text-center text-sm text-neutral-500">
          {total > 0 ? (
            <>
              <p role="status">This page is empty.</p>
              <button type="button" className="btn-secondary" onClick={() => list.change({ page: '1' })}>
                Go to first page
              </button>
            </>
          ) : list.active.length ? (
            <p role="status">No {label} match your filters.</p>
          ) : empty ?? <StartScan label={label} />}
        </div>
      )}
      {!failed && result && result.data.length > 0 && (
        <>
          <table className="hidden w-full table-fixed text-left text-xs @min-[768px]:table">
            <caption className="sr-only">{label}</caption>
            <thead className="text-neutral-500">
              <tr>
                {columns.map(column => {
                  const { sort, label } = column;
                  const selected = sort === sortBy;
                  const Icon = selected ? Direction : ArrowUpDown;
                  return (
                    <th
                      key={label}
                      scope="col"
                      className="px-2 font-semibold first:pl-4 last:pr-4"
                      style={{ width: column.width }}
                      aria-sort={selected ? (ascending ? 'ascending' : 'descending') : undefined}
                    >
                      {sort ? (
                        <button
                          type="button"
                          className={cn('flex min-h-11 items-center gap-1 text-left hover:text-action-300', selected && 'text-action-200')}
                          onClick={() => list.sort(sort)}
                        >
                          {label}
                          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                        </button>
                      ) : label}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {result.data.map(row => (
                <tr key={rowKey(row)} className="border-t border-neutral-200 hover:bg-neutral-200">
                  {columns.map(column => (
                    <td key={column.label} className="px-2 py-3 first:pl-4 last:pr-4">
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="@min-[768px]:hidden">
            <div className="flex items-center gap-2 border-b border-neutral-200 p-3">
              <span className="text-xs text-neutral-500">Sort</span>
              <Select
                label={`Sort ${label} by`}
                className="min-w-0 flex-1"
                options={sortOptions}
                value={sortBy}
                onChange={field => { if (field !== sortBy) list.sort(field); }}
              />
              <button
                type="button"
                className="btn-secondary px-3"
                aria-label={ascending ? 'Sorted ascending. Sort descending' : 'Sorted descending. Sort ascending'}
                onClick={() => list.sort(sortBy)}
              >
                <Direction aria-hidden="true" className="size-4" />
              </button>
            </div>
            <ul aria-label={label} className="divide-y divide-neutral-200">
              {result.data.map(row => <li key={rowKey(row)}>{mobile(row)}</li>)}
            </ul>
          </div>
          {totalPages > 1 && (
            <nav
              aria-label={`${label} pages`}
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-neutral-200 p-3 text-xs text-neutral-500 sm:justify-between"
            >
              <span role="status">
                {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="btn-secondary px-3"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => list.change({ page: String(page - 1) })}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </button>
                Page {page} of {totalPages}
                <button
                  type="button"
                  className="btn-secondary px-3"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => list.change({ page: String(page + 1) })}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

interface MobileRowProps {
  name: string;
  status: ReactNode;
  summary: ReactNode;
  children: ReactNode;
}

export function MobileRow({ name, status, summary, children }: MobileRowProps) {
  return (
    <details className="group text-sm open:bg-neutral-50">
      <summary className="flex list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-semibold text-neutral-700">{name}</span>
            {status}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
            {summary}
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-neutral-400 group-open:rotate-180" />
      </summary>
      <div className="space-y-2 px-3 pb-3 text-xs text-neutral-500">{children}</div>
    </details>
  );
}

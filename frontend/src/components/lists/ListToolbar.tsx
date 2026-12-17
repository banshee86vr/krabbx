import { useId, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { ListState } from '../../hooks/useList';
import { prUpdateTypes, updateTypes } from '../../lib/listState';
import { cn } from '../../lib/utils';
import { Select } from '../Select';

interface Filter {
  field: string;
  label: string;
  options: { value: string; label: string }[];
}

export function updateFilter(includeAllTypes = false): Filter {
  const types = includeAllTypes ? prUpdateTypes : updateTypes;
  return {
    field: 'updateType',
    label: 'Update type',
    options: [
      { value: 'all', label: 'All update types' },
      ...types.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) })),
    ],
  };
}

const labels: Record<string, string> = {
  search: 'Search',
  repositoryId: 'Repository',
  packageManager: 'Manager',
};

interface ToolbarProps {
  list: ListState;
  searchLabel: string;
  filters: Filter[];
}

export function ListToolbar({ list, searchLabel, filters }: ToolbarProps) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const selected = Object.fromEntries(list.active);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <form
          role="search"
          aria-label={searchLabel}
          className="relative min-w-0 flex-1 sm:basis-52"
          onSubmit={event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            list.change({ search: String(data.get('search')).trim() });
          }}
        >
          <input
            key={list.filters.search ?? ''}
            type="search"
            name="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            defaultValue={list.filters.search}
            className="input pr-12"
          />
          <button
            type="submit"
            aria-label={searchLabel}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-hds-md text-action-200 hover:text-action-300"
          >
            <Search aria-hidden="true" className="size-4" />
          </button>
        </form>
        <button
          type="button"
          className="btn-secondary px-3 sm:hidden"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          <span className="sr-only min-[380px]:not-sr-only">Filters</span>
        </button>
        <div id={id} className={cn('w-full flex-wrap gap-2 sm:flex sm:w-auto', expanded ? 'flex' : 'hidden')}>
          {filters.map(({ field, label, options }) => (
            <Select
              key={field}
              label={label}
              className="min-w-0 flex-[1_1_10rem] sm:w-44 sm:flex-none"
              options={options}
              value={selected[field] ?? 'all'}
              onChange={value => list.change({ [field]: value === 'all' ? '' : value })}
            />
          ))}
        </div>
      </div>
      {list.active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {list.active.map(([key, value]) => {
            const option = filters.find(f => f.field === key)?.options.find(o => o.value === value);
            const text = option?.label ?? `${labels[key]}: ${value}`;
            return (
              <button
                key={key}
                type="button"
                aria-label={`Remove filter: ${text}`}
                className="badge-info min-h-9 max-w-full gap-2 hover:bg-action-100"
                onClick={() => list.change({ [key]: '' })}
              >
                <span className="truncate">{text}</span>
                <X aria-hidden="true" className="size-3 shrink-0" />
              </button>
            );
          })}
          <button type="button" className="btn-ghost min-h-9 px-2 text-xs" onClick={list.clear}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

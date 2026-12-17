import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dependencyApi } from '../services/api';

const typeColors: Record<string, string> = {
  major: 'var(--color-critical-200)',
  minor: 'var(--color-warning-200)',
  patch: 'var(--color-action-200)',
};
const typeOrder = ['major', 'minor', 'patch'];

export function OutdatedByUpdateType() {
  const query = useQuery({
    queryKey: ['dependencies', 'stats'],
    queryFn: dependencyApi.getStats,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    retry: 2,
  });

  const rank = (type: string) => {
    const index = typeOrder.indexOf(type);
    return index === -1 ? typeOrder.length : index;
  };
  const rows = (query.data?.byUpdateType ?? [])
    .map(({ type, count }) => ({ type: type ?? 'other', count }))
    .sort((a, b) => rank(a.type) - rank(b.type));

  if (query.isError) {
    return (
      <section className="card p-4 sm:p-5">
        <h2>Outdated by update type</h2>
        <button type="button" className="btn-secondary mt-3" onClick={() => query.refetch()}>Retry</button>
      </section>
    );
  }

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2>Outdated by update type</h2>
        <span className="text-xs text-neutral-400">One count per package across repos</span>
      </div>
      {!rows.length ? (
        <p role="status" className="text-sm text-neutral-500">
          {query.isLoading ? 'Loading breakdown...' : 'No outdated dependencies.'}
        </p>
      ) : (
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 28 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="type" width={72} tickLine={false} axisLine={false}
                stroke="var(--color-neutral-400)" fontSize={12} />
              <Tooltip
                cursor={{ fill: 'var(--color-neutral-200)' }}
                contentStyle={{ background: 'var(--color-neutral-50)', border: 'none', borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="count" name="Packages" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {rows.map(row => (
                  <Cell key={row.type} fill={typeColors[row.type] ?? 'var(--color-neutral-400)'} />
                ))}
                <LabelList dataKey="count" position="right" fill="var(--color-neutral-500)" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '../services/api';

const series = [
  { field: 'totalDependencies', title: 'Tracked dependencies', color: 'var(--color-action-200)' },
  { field: 'openPRs', title: 'Open pull requests', color: 'var(--color-success-200)' },
  { field: 'outdatedDependencies', title: 'Outdated dependencies', color: 'var(--color-warning-200)' },
] as const;
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

export function ScanTrends() {
  const query = useQuery({
    queryKey: ['dashboard', 'trends'],
    queryFn: () => dashboardApi.getTrends(30),
    staleTime: 30_000,
    retry: 2,
  });
  const points = query.data?.dependencyTrends ?? [];
  if (query.isError) return <button className="btn-secondary" onClick={() => query.refetch()}>Retry loading trends</button>;
  if (!points.length) return (
    <p role="status" className="card p-5 text-sm text-neutral-500">
      {query.isLoading ? 'Loading trends...' : 'Trends appear after the first full scan.'}
    </p>
  );
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2>Scan trends</h2>
        <span className="text-xs text-neutral-400">Last 30 days</span>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {series.map(({ field, title, color }) => (
          <figure key={field} className="card p-4 sm:p-5">
            <figcaption className="mb-4 flex items-center justify-between gap-2 text-sm font-semibold">
              {title}
              <span className="font-mono text-lg" style={{ color }}>
                <span className="sr-only">Last scan: </span>{points[points.length - 1][field].toLocaleString('en-US')}
              </span>
            </figcaption>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ left: -16, right: 12, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-neutral-300)" strokeDasharray="3 5" />
                  <XAxis dataKey="timestamp" tickFormatter={value => date.format(new Date(value))}
                    minTickGap={35} stroke="var(--color-neutral-400)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickFormatter={value => compact.format(value)}
                    stroke="var(--color-neutral-400)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip labelFormatter={value => new Date(String(value)).toLocaleString('en-US')}
                    contentStyle={{ background: 'var(--color-neutral-50)', border: 'none', borderRadius: 8, fontSize: 12 }} />
                  <Area dataKey={field} name={title} strokeWidth={2} stroke={color} fill={color} fillOpacity={0.1}
                    dot={points.length === 1} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </figure>
        ))}
      </div>
      <details className="mt-2 text-sm">
        <summary className="w-fit py-2 text-action-200">Scan values</summary>
        <div className="max-h-60 overflow-auto">
          <table className="w-full text-right text-xs">
            <thead><tr><th className="text-left">Scan time</th><th>Dependencies</th><th>Outdated</th><th>Open PRs</th></tr></thead>
            <tbody>{points.map(point => (
              <tr key={point.timestamp} className="border-t border-neutral-200">
                <th className="py-2 text-left font-normal">{new Date(point.timestamp).toLocaleString('en-US')}</th>
                <td>{point.totalDependencies}</td><td>{point.outdatedDependencies}</td><td>{point.openPRs}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

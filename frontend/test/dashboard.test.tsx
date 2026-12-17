import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ScanProvider } from '../src/context/ScanContext';
import { Dashboard } from '../src/pages/Dashboard';
import type { DashboardSummary } from '../src/types';

function dashboard(total: number) {
  const client = new QueryClient();
  client.setQueryData<DashboardSummary>(['dashboard', 'summary'], {
    repositories: { total, adopted: total, adoptionRate: total ? 100 : 0, notAdopted: 0, archived: 0 },
    dependencies: { total: 0, outdated: 0, openPRs: 0 },
    topOutdated: [],
    recentScans: [],
  });
  client.setQueryData(['dashboard', 'top-outdated'], []);
  client.setQueryData(['dashboard', 'trends'], { dependencyTrends: [] });
  return renderToStaticMarkup(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <ScanProvider><Dashboard /></ScanProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe('dashboard', () => {
  it('offers a first scan instead of reporting a clean organization before discovery', () => {
    const page = dashboard(0);
    expect(page).toContain('Start scan');
    expect(page).not.toContain('All dependencies are up to date');
  });

  it('retains filtered shortcuts and distinguishes a clean result from missing history', () => {
    const page = dashboard(3);
    expect(page).toContain('href="/repositories?hasOutdated=true"');
    expect(page).toContain('href="/dependencies?isOutdated=true"');
    expect(page).toContain('href="/dependencies?hasOpenPR=true"');
    expect(page).toContain('All dependencies are up to date');
    expect(page).toContain('Trends appear after the first full scan');
  });
});

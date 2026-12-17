import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useScan } from '../context/ScanContext';
import { useSocket } from '../context/SocketContext';
import { activeFilters, changeParams, nextSort, type ListFilters } from '../lib/listState';

export function useList<T extends ListFilters>(parse: (params: URLSearchParams) => T) {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const filters = parse(params);
  const active = activeFilters(filters);

  function change(changes: Record<string, string>) {
    setParams(changeParams(params, changes), { state: location.state });
  }

  return {
    filters,
    active,
    change,
    clear: () => change(Object.fromEntries(active.map(([key]) => [key, '']))),
    sort: (field: string) => change(nextSort(filters, field)),
    linkState: { from: location.pathname + location.search },
  };
}

export type ListState = ReturnType<typeof useList>;

export function useLiveLists(): number | false {
  const client = useQueryClient();
  const { socket } = useSocket();
  const { scan } = useScan();

  useEffect(() => {
    // ScanProvider invalidates all results at completion, including missed events.
    function refresh(id: string) {
      for (const key of ['repositories', 'dependencies', 'dashboard'] as const) {
        void client.invalidateQueries({ queryKey: [key] }, { cancelRefetch: false });
      }
      void client.invalidateQueries({ queryKey: ['repository', id] }, { cancelRefetch: false });
    }
    const updated = ({ id }: { id: string }) => refresh(id);
    const scanned = ({ repositoryId }: { repositoryId: string }) => refresh(repositoryId);
    socket?.on('repository:updated', updated);
    socket?.on('repo:scanned', scanned);
    return () => {
      socket?.off('repository:updated', updated);
      socket?.off('repo:scanned', scanned);
    };
  }, [client, socket]);

  // Poll cached list data during scans even if the socket disconnects.
  return scan.isScanning ? 5000 : false;
}

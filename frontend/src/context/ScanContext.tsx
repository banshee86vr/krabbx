import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { repositoryApi } from '../services/api';
import { useSocket } from './SocketContext';

interface ScanProgress {
  isScanning: boolean;
  scannedCount: number;
  totalToScan: number;
  progress: number;
  rateLimited: boolean;
  totalAvailable: number;
}

interface ScanContextType {
  scan: ScanProgress;
  organizationScan: UseMutationResult<Awaited<ReturnType<typeof repositoryApi.scan>>, Error, void>;
}

const ScanContext = createContext<ScanContextType | undefined>(undefined);

const emptyScanState: ScanProgress = {
  isScanning: false,
  scannedCount: 0,
  totalToScan: 0,
  progress: 0,
  rateLimited: false,
  totalAvailable: 0,
};

export function ScanProvider({ children }: { children: React.ReactNode }) {
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [scan, setScan] = useState<ScanProgress>(emptyScanState);
  const revision = useRef(0);
  const scanningRef = useRef(false);
  useEffect(() => {
    scanningRef.current = scan.isScanning;
  }, [scan.isScanning]);

  const applyScanStatus = useCallback((status: Partial<ScanProgress>) => {
    revision.current++;
    setScan((prev) => ({
      ...prev,
      ...status,
    }));
  }, []);

  const startScan = useCallback(() => {
    revision.current++;
    setScan(prev => prev.isScanning ? prev : { ...emptyScanState, isScanning: true });
  }, []);

  // All launch buttons share the pending state, including during navigation.
  const organizationScan = useMutation({
    mutationFn: repositoryApi.scan,
    onSuccess: startScan,
  });

  const refreshResults = useCallback(() => {
    for (const key of ['repository', 'repositories', 'dependencies', 'dashboard', 'settings']) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  }, [queryClient]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let failures = 0;
    const maxFailures = 5;

    async function sync() {
      // An event received during the request supersedes its snapshot.
      const requestedAt = revision.current;
      const wasScanning = scanningRef.current;
      try {
        const status = await repositoryApi.getScanStatus();
        failures = 0;
        if (!cancelled && requestedAt === revision.current) {
          if (wasScanning && !status.isScanning) refreshResults();
          setScan(status.isScanning ? status : emptyScanState);
        }
      } catch (error) {
        console.error('[ScanContext] Failed to sync scan status', error);
        failures += 1;
        if (failures >= maxFailures && scanningRef.current) {
          revision.current += 1;
          setScan(emptyScanState);
        }
      }
      if (!cancelled && scanningRef.current) timer = window.setTimeout(sync, 2000);
    }

    void sync();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [scan.isScanning, refreshResults]);

  useEffect(() => {
    if (!socket) return;

    // Scan lifecycle events
    function onStart() {
      startScan();
    }

    function onLimit(data: { total: number; totalAvailable: number }) {
      applyScanStatus({
        totalToScan: data.total,
        totalAvailable: data.totalAvailable,
        rateLimited: true,
      });
    }

    function onProgress(data: { scannedCount: number; totalToScan: number; progress: number }) {
      applyScanStatus({
        isScanning: true,
        scannedCount: data.scannedCount,
        totalToScan: data.totalToScan,
        progress: data.progress,
      });
    }

    function onComplete() {
      revision.current++;
      setScan(emptyScanState);
      refreshResults();
    }

    socket.on('scan:start', onStart);
    socket.on('scan:rate-limited', onLimit);
    socket.on('repo:scanned', onProgress);
    socket.on('scan:complete', onComplete);

    return () => {
      socket.off('scan:start', onStart);
      socket.off('scan:rate-limited', onLimit);
      socket.off('repo:scanned', onProgress);
      socket.off('scan:complete', onComplete);
    };
  }, [applyScanStatus, refreshResults, socket, startScan]);

  return <ScanContext.Provider value={{ scan, organizationScan }}>{children}</ScanContext.Provider>;
}

export function useScan() {
  const context = useContext(ScanContext);
  if (!context) {
    throw new Error('useScan must be used within ScanProvider');
  }
  return context;
}

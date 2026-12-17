import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '../context/SocketContext';
import { useScan } from '../context/ScanContext';

export function useDashboardRefresh() {
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const { scan } = useScan();
  const scanningRef = useRef(false);

  useEffect(() => {
    if (!socket) return;

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' });
    };

    socket.on('repository:updated', refresh);
    socket.on('repo:scanned', refresh);
    socket.on('scan:complete', refresh);

    return () => {
      socket.off('repository:updated', refresh);
      socket.off('repo:scanned', refresh);
      socket.off('scan:complete', refresh);
    };
  }, [socket, queryClient]);

  useEffect(() => {
    const wasScanning = scanningRef.current;
    scanningRef.current = scan.isScanning;
    if (!wasScanning || scan.isScanning) return;

    const refreshTimeout = window.setTimeout(() => {
      void queryClient.refetchQueries({ queryKey: ['dashboard'], type: 'active' });
    }, 750);

    return () => window.clearTimeout(refreshTimeout);
  }, [scan.isScanning, queryClient]);
}
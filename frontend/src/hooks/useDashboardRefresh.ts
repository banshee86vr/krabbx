import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '../context/SocketContext';
import { useScan } from '../context/ScanContext';

export function useDashboardRefresh() {
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const { scan } = useScan();
  const wasScanningRef = useRef(scan.isScanning);

  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => {
      queryClient.invalidateQueries({ 
        queryKey: ['dashboard'],
        refetchType: 'active',
      });
    };

    const handleScanComplete = () => {
      console.log('Scan completed, refreshing dashboard data');
      queryClient.invalidateQueries({ 
        queryKey: ['dashboard'],
        refetchType: 'active',
      });
    };

    socket.on('repository:updated', handleUpdate);
    socket.on('repo:scanned', handleUpdate);
    socket.on('scan:complete', handleScanComplete);

    return () => {
      socket.off('repository:updated', handleUpdate);
      socket.off('repo:scanned', handleUpdate);
      socket.off('scan:complete', handleScanComplete);
    };
  }, [socket, queryClient]);

  useEffect(() => {
    const wasScanning = wasScanningRef.current;
    wasScanningRef.current = scan.isScanning;

    if (!wasScanning || scan.isScanning) {
      return;
    }

    const refreshTimeout = window.setTimeout(() => {
      void queryClient.refetchQueries({
        queryKey: ['dashboard'],
        type: 'active',
      });
    }, 750);

    return () => {
      window.clearTimeout(refreshTimeout);
    };
  }, [scan.isScanning, queryClient]);
}

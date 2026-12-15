import { useCallback } from 'react';
import { fetchStats } from '../api/stats';
import { useRemote } from './useRemote';
export function useStats() {
  const load = useCallback((signal: AbortSignal) => fetchStats(signal), []);
  return useRemote(load);
}

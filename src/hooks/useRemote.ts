import { useCallback, useEffect, useState } from 'react';
import { ApiError, errorMessage, isAbort } from '../api/client';
export const REQUEST_TIMEOUT_MS = 8000;
// 每次调用独立拥有状态和 Effect，两个区域不共享 loading/error。
export function useRemote<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let timedOut = false;
    setLoading(true); setError(null); setData(undefined);
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);
    async function run() {
      try {
        const result = await load(controller.signal);
        if (!disposed && !controller.signal.aborted) setData(result);
      } catch (cause: unknown) {
        if (disposed) return;
        if (timedOut) setError(errorMessage(new ApiError('timeout', '请重试。')));
        else if (!isAbort(cause)) setError(errorMessage(cause));
      } finally {
        clearTimeout(timer);
        if (!disposed) setLoading(false);
      }
    }
    void run();
    return () => { disposed = true; clearTimeout(timer); controller.abort(); };
  }, [load, revision]);
  return { data, loading, error, retry };
}

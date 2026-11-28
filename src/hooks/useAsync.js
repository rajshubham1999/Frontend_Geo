import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async loader, tracking loading / error / data and exposing reload(). */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const callId = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (callId === latest.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (callId === latest.current) setState((s) => ({ ...s, loading: false, error }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}

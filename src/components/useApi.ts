import { useEffect, useState } from "react";
import { apiGet } from "../api";

// pollMs: refetch silently every pollMs while the page is visible (intraday cards)
export function useApi<T>(path: string, deps: unknown[] = [], pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const load = (first: boolean) => {
      if (first) setLoading(true);
      apiGet<T>(path)
        .then((d) => { if (alive) { setData(d); setError(null); } })
        .catch((e) => { if (alive && first) setError(e); })
        .finally(() => { if (alive && first) setLoading(false); });
    };
    load(true);
    const t = pollMs ? window.setInterval(() => { if (document.visibilityState === "visible") load(false); }, pollMs) : undefined;
    return () => { alive = false; if (t) window.clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, pollMs, ...deps]);
  return { data, error, loading };
}

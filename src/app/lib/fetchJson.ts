/** Small JSON fetch helper with an in-memory + sessionStorage cache and a timeout. */
const memory = new Map<string, Promise<unknown>>();

export async function fetchJson<T>(url: string, opts: { ttlMs?: number; timeoutMs?: number; init?: RequestInit } = {}): Promise<T> {
  const { ttlMs = 10 * 60_000, timeoutMs = 15_000, init } = opts;
  const key = `json:${init?.method ?? 'GET'}:${url}:${typeof init?.body === 'string' ? init.body : ''}`;
  if (ttlMs > 0) {
    try {
      const hit = sessionStorage.getItem(key);
      if (hit) {
        const { t, v } = JSON.parse(hit) as { t: number; v: T };
        if (Date.now() - t < ttlMs) return v;
      }
    } catch {
      /* storage unavailable */
    }
    const inflight = memory.get(key);
    if (inflight) return inflight as Promise<T>;
  }
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const v = (await res.json()) as T;
      if (ttlMs > 0) {
        try {
          sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
        } catch {
          /* quota */
        }
      }
      return v;
    } finally {
      clearTimeout(timer);
      memory.delete(key);
    }
  })();
  if (ttlMs > 0) memory.set(key, p);
  return p;
}

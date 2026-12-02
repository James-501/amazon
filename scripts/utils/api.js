// ---------- Talks to the shop server (backend/server.js) ----------
import { API_BASE } from '../../data/config.js';

let working = null;   // the address that answered last time
// Returns the server's JSON. If no server answers, returns { ok: false, unreachable: true }.
export async function api(path, { method = 'GET', body } = {}) {
  const tries = working !== null ? [working] : [...new Set([API_BASE, '', 'http://localhost:3000'])];
  for (const base of tries) {
    try {
      const res = await fetch(base + path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000)
      });
      // Anything that is not JSON is not our server (for example a 404 page from another tool)
      if (!(res.headers.get('content-type') || '').includes('application/json')) continue;
      working = base;
      return { httpStatus: res.status, ...(await res.json()) };
    } catch (error) { /* try the next address */ }
  }
  return { ok: false, unreachable: true, error: 'The payment server could not be reached.' };
}

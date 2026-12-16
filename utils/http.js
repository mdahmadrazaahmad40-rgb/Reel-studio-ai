import { AppError } from './errors.js';

// fetch wrapper: timeout + readable upstream errors (never echoes request headers/keys)
export async function request(url, { method = 'POST', headers = {}, body, timeout = 90000, label = 'Upstream' } = {}) {
  let r;
  try { r = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(timeout) }); }
  catch (e) { throw new AppError(504, `${label}: ${e.name === 'TimeoutError' ? 'request timed out' : e.message}`); }
  if (!r.ok) {
    let m = await r.text().catch(() => '');
    try { const j = JSON.parse(m); m = j.error?.message || j.detail?.message || j.detail || j.error || m; } catch {}
    throw new AppError(502, `${label}: ${(typeof m === 'string' ? m : JSON.stringify(m)).slice(0, 250) || r.status}`);
  }
  return r;
}

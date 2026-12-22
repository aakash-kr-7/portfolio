import { HEALTH_URL } from './config';

/**
 * Asks the real Asweare API whether it's ready. If the request is blocked (no CORS header,
 * offline, ad blocker), the badge falls back to a plain fact instead of pretending.
 */
export async function checkLive(): Promise<void> {
  const el = document.querySelector<HTMLElement>('[data-live]');
  const text = el?.querySelector('.live-text');
  if (!el || !text) return;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(HEALTH_URL, { signal: ctrl.signal, cache: 'no-store', credentials: 'omit' });
    const body = await res.json();
    if (res.ok && body?.status === 'ready') {
      el.dataset.state = 'up';
      text.textContent = `api.asweare.app is up right now, database ${body.database ?? 'ready'}`;
    } else throw new Error('not ready');
  } catch {
    el.dataset.state = 'unknown';
    text.textContent = 'Live on AWS Mumbai since December 14, 2026';
  } finally {
    clearTimeout(timer);
  }
}

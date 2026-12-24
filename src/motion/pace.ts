const KEY = 'map-quality', FULL = 3, WINDOW = 60, SLOW_MS = 24;

/**
 * Watches how long frames really take while the map is on screen and steps its quality down when
 * the device can't keep up: two slow stretches of 60 frames in a row cost one level. It never steps
 * back up during a visit, because the change itself is more distracting than the lower quality.
 * `?quality=0` to `3` in the address fixes a level, for comparing them on a phone.
 */
export function watchPace(canvas: HTMLElement, setQuality: (level: number) => void): void {
  const forced = new URLSearchParams(location.search).get('quality');
  if (forced !== null && /^[0-3]$/.test(forced)) { setQuality(Number(forced)); return; }

  let level = FULL;
  try { const saved = sessionStorage.getItem(KEY); if (saved !== null && /^[0-3]$/.test(saved)) level = Number(saved); } catch { /* private mode */ }
  if (level < FULL) setQuality(level);

  let last = 0, sum = 0, count = 0, slow = 0, running = false;
  const reset = () => { last = 0; sum = 0; count = 0; };
  const tick = (now: number) => {
    if (!running || level === 0) return;
    const dt = last ? now - last : 0; last = now;
    // A gap this long is a hidden tab or a page still loading, not a slow map.
    if (dt > 0 && dt < 250) { sum += dt; count++; }
    if (count === WINDOW) {
      slow = sum / count > SLOW_MS ? slow + 1 : 0;
      sum = 0; count = 0;
      if (slow === 2) {
        slow = 0; level--; setQuality(level);
        try { sessionStorage.setItem(KEY, String(level)); } catch { /* private mode */ }
      }
    }
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    const on = e.isIntersecting;
    if (on && !running) { running = true; reset(); requestAnimationFrame(tick); }
    if (!on) running = false;
  }).observe(canvas);
}

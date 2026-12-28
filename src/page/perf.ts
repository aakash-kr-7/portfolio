import type { World } from '../world/world';

/**
 * ?perf=1: a small meter in the corner, for finding out why a machine is slow. Nobody else ever downloads it. What it says is
 * also in the console every five seconds, as a table that can be pasted somewhere.
 */
export function perf(world: () => World | null): void {
  const box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:8px 10px;border-radius:8px;background:rgba(10,12,16,.86);color:#d7ffe4;font:11px/1.45 ui-monospace,monospace;pointer-events:none;white-space:pre'; document.body.append(box);
  // every loop on the page asks for its next frame through here, so they can be counted
  let asked = 0, loops = 0; const own = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { asked++; return own(f); };
  let last = performance.now(), said = last, told = last, gaps: number[] = []; const long: number[] = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push(e.duration); }).observe({ type: 'longtask', buffered: false }); } catch { /* not every browser counts these */ }
  const chip = (w: World): string => { const g = w.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \([^,]*, |\(0x.*$| Direct3D.*$/g, '') : 'unknown'; };
  const tick = (n: number): void => {
    own(tick); loops = asked; asked = 0; gaps.push(n - last); last = n; if (gaps.length > 600) gaps.shift(); if (n - said < 500) return; said = n;
    const s = [...gaps].sort((a, b) => a - b), mean = s.reduce((a, b) => a + b, 0) / s.length, slow = s.slice(-Math.max(1, Math.ceil(s.length / 100))), low = 1000 / (slow.reduce((a, b) => a + b, 0) / slow.length), w = world(), i = w?.renderer.info, heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    const out: Record<string, string | number> = { chip: w ? chip(w) : 'no 3D yet', fps: (1000 / mean).toFixed(1), '1% low fps': low.toFixed(1), 'frame ms': mean.toFixed(1), 'graphics ms': w?.cost ? w.cost.toFixed(1) : 'not measured', 'draw calls': w?.running ? i!.render.calls : 0, triangles: w?.running ? i!.render.triangles : 0, geometries: i?.memory.geometries ?? 0, textures: i?.memory.textures ?? 0, picture: w ? `${w.canvas.width}x${w.canvas.height}, level ${w.quality}${w.eased ? ', eased' : ''}` : '', loops, 'long tasks': long.length, 'heap MB': heap ? Math.round(heap / 1e6) : 'unknown' };
    box.textContent = Object.entries(out).map(([k, v]) => `${k.padEnd(12)} ${v}`).join('\n'); if (n - told > 5000) { told = n; console.table(out); }
  }; own(tick);
}

/**
 * Shoots the opening film inside the real building, one frame at a time. Only for remaking it: nothing on the site loads this.
 * The dev page runs with ?debug&quality=0, a script calls shoot(i) for every frame and saves the canvas. See docs/BUILD_STATUS.md.
 */
import { AT, clamp, lerp } from '../src/world/journey';
import { shared, Y } from '../src/world/light';
import * as S from '../src/page/shots';
import type { Shot, World } from '../src/world/world';

export const FPS = 60;
type V3 = [number, number, number];
interface Take { len: number; room: string; night?: number; hour?: number; /** where the message is on its trip, k is 0 to 1 through the take */ trip?: (k: number) => number; stage?: Parameters<typeof S.stage>[0]; begin?: (w: World) => void; each?: (w: World, k: number, t: number) => void; shot: (k: number, w: World, tall: boolean) => Shot }
const out = (k: number): number => 1 - (1 - k) ** 4, v = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** From one place to another, looking at one thing. On a phone everything stands in the middle and a little further off. */
const move = (floor: keyof typeof Y, pa: V3, pb: V3, ta: V3, tb: V3, f = 38, a = 0.35, ease = out) => (k: number, _w: World, tall: boolean): Shot => { const e = ease(k), t = v(ta, tb, e), p = v(pa, pb, e), m = tall ? 1.35 : 1; return { p: [t[0] + (p[0] - t[0]) * m, t[1] + (p[1] - t[1]) * m + Y[floor], t[2] + (p[2] - t[2]) * m], t: [t[0], t[1] + Y[floor], t[2]], f, a, x: 0 }; };

export const TAKES: Take[] = [
  // V, asleep in the dark. Then not
  { len: 0.62, room: '#1a2440', night: 1, each: (w, _k, t) => { (w.tower as unknown as { blink: number }).blink = t < 0.2 ? -0.065 : 2; const on = t < 0.3 ? 0.04 : 1; shared.uOnF.value.fill(on); }, shot: move('v', [-1.2, 1.35, 6.4], [-1.7, 1.45, 4.3], [-1.95, 1.5, 0.9], [-1.95, 1.5, 0.9], 34, 0.3, (k) => k * k) },
  // the message leaves the phone and comes straight at you
  { len: 0.6, room: '#ff7a3c', trip: (k) => lerp(0.25, AT.hole - 0.15, k), shot: (k, w, tall) => { const h = w.tower.hero; return { p: [h.x + 2.0 - k * 0.8, h.y + 0.3, h.z + (tall ? 5 : 3.5) - k * 1.5], t: [h.x - 0.25, h.y + 0.35, h.z - 0.6], f: 48, a: 0.5, x: 0 }; } },
  // his photo goes over this one
  { len: 0.5, room: '#efb9ba', shot: move('phone', [-3, 3.2, 13], [-2, 3.2, 11], [0, 2.6, 0], [0, 2.6, 0]) },
  // off the edge of the roof, all the way down
  { len: 0.85, room: '#7cc4f2', trip: (k) => lerp(AT.hole - 0.1, AT.pins[0] + 0.05, k), shot: (k, w, tall) => { const h = w.tower.hero; return { p: [h.x * 0.6 - 4.4 + k * 2.2, h.y + 2.6 - k * 2.2, h.z + (tall ? 11 : 8)], t: [h.x * 0.8, h.y - 0.5, h.z - 0.4], f: 50, a: 0.35, x: 0 }; } },
  // the press comes down
  { len: 0.85, room: '#ffb12e', trip: (k) => (k < 0.32 ? lerp(AT.cup + 0.06, AT.down + 0.005, (k / 0.32) ** 2) : lerp(AT.down + 0.005, AT.up + 0.1, (k - 0.32) / 0.68)), shot: (k, _w, tall) => { const z = k < 0.32 ? 6.2 - k * 3 : 4.2 + (k - 0.32) * 1.6; return { p: [-0.9, Y.seal + 1.35, z + (tall ? 3.2 : 0.6)], t: [0, Y.seal + 1.75, 0.95], f: 44, a: 0.4, x: 0 }; } },
  // five floors, five cuts
  { len: 0.34, room: '#8cc8f5', stage: { glass: true }, shot: move('phone', [-4.6, 4.4, 10.5], [-1.2, 3.3, 8.6], [-0.6, 3.1, 3], [-0.5, 3.0, 3.2], 40) },
  { len: 0.34, room: '#ff8fa8', begin: (w) => w.tower.poke('V'), shot: move('v', [1.6, 0.7, 5.6], [-0.4, 1.1, 5.0], [-1.6, 1.5, 0.6], [-1.6, 1.55, 0.6], 42) },
  { len: 0.34, room: '#ffd257', begin: (w) => w.tower.ring(1.1), shot: move('live', [-3.4, 1.0, 5.4], [-1.0, 1.5, 5.2], [-0.4, 2.1, 0.8], [-0.4, 2.2, 0.8], 44) },
  { len: 0.34, room: '#5fd3a6', trip: (k) => lerp(AT.stored - 0.05, AT.turned, k), shot: move('db', [2.8, 3.6, 7.6], [0.6, 2.6, 6.2], [-0.3, 2.4, 0.5], [-0.4, 2.4, 0.5], 44) },
  { len: 0.36, room: '#6aa8ff', stage: { cloud: { up: 1, load: 1, gone: 0 } }, shot: move('cloud', [-5.4, 1.6, 11], [-2.4, 2.4, 9.4], [0, 2.0, 2.6], [0, 2.2, 2.6], 46) },
  // up the tube
  { len: 0.86, room: '#ff6a2a', trip: (k) => lerp(AT.launch + 0.12, AT.arrive - 0.3, k * k * (3 - 2 * k)), shot: (k, w, tall) => { const h = w.tower.hero; return { p: [h.x - 3.6 + k * 1.2, h.y - 2.6 + k * 2.0, h.z + (tall ? 8.5 : 5.6)], t: [h.x - 0.5, h.y + 0.7, h.z - 0.2], f: 54, a: 0.3, x: 0 }; } },
  // it lands, and the camera falls back to where the page starts
  { len: 1.5, room: '#a4cbe8', hour: 7.4, trip: (k) => lerp(AT.arrive - 0.1, AT.end - 0.2, k), shot: (k, _w, tall) => { const near: Shot = { p: [0.2, Y.phone + 2.9, 7.4], t: [1.5, Y.phone + 2.5, -0.4], f: 34, x: 0, y: 0, a: 0.4 }, asp = tall ? 0.5 : 2, end = S.fit(S.HERO, asp, tall ? -0.33 : -0.24); return S.between(near, end, 1 - (1 - k) ** 5); } },
];
export const LENGTH = TAKES.reduce((n, t) => n + t.len, 0);

let clock = 1000, at = -1;
/** Get the stage to itself: the page's own loop stops, and time only moves when a frame is shot. */
export function ready(w: World, W: number, H: number): number {
  w.stop(); w.onFrame = () => {}; performance.now = () => clock; const m = w.tower as unknown as { trip: { t: number; step: (dt: number, to: number) => number } }; m.trip.step = () => m.trip.t; at = -1;
  w.canvas.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;opacity:1`; Object.assign(w, { size: () => {} }); const x = w as unknown as { w: number; h: number; renderer: World['renderer']; cam: World['cam'] }; x.w = W; x.h = H; x.renderer.setSize(W, H, false); w.post.size(W, H); w.post.scale = 1; shared.uRes.value.set(W, H); w.cam.aspect = W / H; w.cam.updateProjectionMatrix(); w.post.panes = []; w.post.side = 0; w.post.right = 0; shared.uOnF.value.fill(1); w.tower.fx.on = true; return Math.round(LENGTH * FPS);
}
export function shoot(w: World, i: number, tall: boolean): void {
  let t = i / FPS, n = 0; while (n < TAKES.length - 1 && t >= TAKES[n].len - 1e-6) t -= TAKES[n++].len; const T = TAKES[n], k = clamp(t / T.len), m = w.tower, dt = 1 / FPS;
  const cue = (kk: number): void => { w.cue = { stage: S.stage({ ...(T.trip ? { mode: 'trip', want: 99 } : {}), ...T.stage }), shot: T.shot(kk, w, tall), room: T.room, night: T.night ?? 0, quick: 60, hour: T.hour ?? 10 }; };
  if (n !== at) { at = n; if (!T.each) shared.uOnF.value.fill(1); cue(0); /* let the floor settle into its part before the cut */ const pre = T.stage || !T.trip ? 40 : 14; for (let j = pre; j > 0; j--) { clock += 1000 / FPS; if (T.trip) m.trip.t = Math.max(0.01, T.trip(0) - (j * dt) * 0.4); T.each?.(w, 0, 0); cue(0); w.jump = true; w.frame(dt, clock / 1000); } if (T.trip) m.trip.t = T.trip(0); T.begin?.(w); w.jump = true; }
  clock += 1000 / FPS; if (T.trip) m.trip.t = T.trip(k); T.each?.(w, k, t); cue(k); w.frame(dt, clock / 1000);
}

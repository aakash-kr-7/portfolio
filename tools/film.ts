/**
 * Shoots the opening film inside the real building, one frame at a time. Only for remaking it: nothing on the site loads this.
 * It's a single camera move with no cuts: V wakes up, then the camera goes down the building with one message, stops at each
 * floor for as long as it takes to read its line, and rides back up to where the page starts. See docs/BUILD_STATUS.md.
 */
import { AT, clamp, lerp } from '../src/world/journey';
import { shared, Y } from '../src/world/light';
import * as S from '../src/page/shots';
import type { Shot, World } from '../src/world/world';

export const FPS = 60, SKY = '#a4cbe8', NIGHT = '#1a2440';
type V3 = [number, number, number];
interface Stop { /** when the camera is there, and when it leaves */ at: number; go: number; from: Shot; to: Shot; /** where the message is on its trip, from arriving to leaving */ trip: [number, number]; glass?: boolean; cloud?: boolean; act?: (w: World) => void }
const on = (floor: keyof typeof Y, p: V3, t: V3, f = 34, a = 0.35, x = 0.2): Shot => ({ p: [p[0], p[1] + Y[floor], p[2]], t: [t[0], t[1] + Y[floor], t[2]], f, a, x });

export const STOPS: Stop[] = [
  { at: 0, go: 0.95, trip: [0.01, 0.02], from: on('v', [-1.0, 1.5, 8.2], [-1.9, 1.5, 0.9], 32, 0.3, 0), to: on('v', [-1.6, 1.5, 6.4], [-1.9, 1.5, 0.9], 32, 0.3, 0) },
  // his name, while the message leaves the phone
  { at: 1.5, go: 2.65, trip: [0.12, 1.5], from: on('phone', [-3.6, 3.5, 14.2], [0, 2.4, 0], 34, 0.35), to: on('phone', [-2.6, 3.2, 13.2], [0, 2.4, 0], 34, 0.35) },
  // the app itself
  { at: 3.1, go: 4.15, trip: [1.5, 2.05], glass: true, from: on('phone', [-3.0, 3.6, 13.2], [-0.2, 3.05, 4.0], 33, 0.32), to: on('phone', [-1.7, 3.3, 12.6], [-0.2, 3.1, 4.0], 33, 0.35) },
  { at: 4.6, go: 5.2, trip: [2.3, 2.9], act: (w) => w.tower.poke('V'), from: on('v', [-3.2, 2.5, 11.4], [-0.7, 1.75, 0.6], 33, 0.4), to: on('v', [-2.6, 2.4, 11.0], [-0.7, 1.75, 0.6], 33, 0.4) },
  { at: 5.65, go: 6.25, trip: [3.3, 3.6], act: (w) => w.tower.ring(0.7), from: on('live', [-2.8, 2.8, 11.6], [-0.2, 1.85, 0.2], 33, 0.4), to: on('live', [-2.2, 2.6, 11.2], [-0.2, 1.85, 0.2], 33, 0.4) },
  // the press comes down just as the camera settles
  { at: 6.7, go: 7.4, trip: [AT.down - 0.1, AT.up + 0.25], from: on('seal', [-2.6, 2.5, 10.8], [0, 1.7, 0.6], 33, 0.4), to: on('seal', [-2.1, 2.4, 10.4], [0, 1.7, 0.6], 33, 0.4) },
  { at: 7.9, go: 8.5, trip: [AT.stored - 0.02, AT.turned], from: on('db', [-3.2, 3.8, 13.2], [-0.2, 2.45, 0.5], 33, 0.38), to: on('db', [-2.6, 3.6, 12.8], [-0.2, 2.45, 0.5], 33, 0.38) },
  { at: 8.95, go: 9.6, trip: [AT.wire, AT.ring], cloud: true, from: on('cloud', [-3.8, 4.8, 17.8], [0, 2.5, 3], 34, 0.32), to: on('cloud', [-3.2, 4.6, 17.2], [0, 2.5, 3], 34, 0.32) },
  // all the way back up with it, to the first view of the page
  { at: 11.15, go: 12, trip: [AT.arrive + 0.05, AT.end - 0.1], from: S.HERO, to: S.HERO },
];
export const LENGTH = 11.9;

/** Leaves gently, arrives gently, and gets on with it in between. */
const glide = (k: number): number => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2);
let clock = 1000, last = -1;
/** Get the stage to itself: the page's own loop stops, and time only moves when a frame is shot. */
export function ready(w: World, W: number, H: number): number {
  w.stop(); w.onFrame = () => {}; performance.now = () => clock; const m = w.tower as unknown as { trip: { t: number; step: (dt: number, to: number) => number } }; m.trip.step = () => m.trip.t; last = -1;
  w.canvas.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;opacity:1`; Object.assign(w, { size: () => {} }); const x = w as unknown as { w: number; h: number; renderer: World['renderer'] }; x.w = W; x.h = H; x.renderer.setSize(W, H, false); w.post.size(W, H); w.post.scale = 1; shared.uRes.value.set(W, H); w.cam.aspect = W / H; w.cam.updateProjectionMatrix(); w.post.panes = []; w.post.right = 0; w.post.edge = 0.36; w.tower.fx.on = true; return Math.round(LENGTH * FPS);
}
export function shoot(w: World, i: number, tall: boolean): void {
  const t = i / FPS, m = w.tower, dt = 1 / FPS, asp = tall ? 0.5 : 2; let n = STOPS.length - 1; while (n > 0 && t < STOPS[n - 1].go) n--; const A = STOPS[Math.max(0, n - 1)], B = STOPS[n], moving = t < B.at, k = moving ? clamp((t - A.go) / (B.at - A.go)) : clamp((t - B.at) / (B.go - B.at));
  const near = moving ? (k < 0.5 ? A : B) : B, fit = (s: Shot): Shot => S.fit(s, asp, tall ? (s === S.HERO ? -0.33 : 0.2) : s === S.HERO ? -0.24 : s.y ?? 0), shot = moving ? S.between(fit(A.to), fit(B.from), glide(k)) : S.between(fit(B.from), fit(B.to), k);
  // the way up: the capsule leaves the bell and the camera goes with it
  const up = moving && B.trip[0] > AT.arrive; m.trip.t = up ? lerp(AT.launch, AT.arrive + 0.05, clamp(k * 1.05)) : moving ? (k < 0.5 ? A.trip[1] : B.trip[0]) : lerp(B.trip[0], B.trip[1], k);
  if (!up && !moving && B.trip[1] === AT.up + 0.25) m.trip.t = k < 0.22 ? lerp(AT.down - 0.1, AT.down + 0.01, k / 0.22) : lerp(AT.down + 0.01, AT.up + 0.25, (k - 0.22) / 0.78);
  const dark = t < 0.42; if (t < 1) shared.uOnF.value.fill(dark ? 0.05 : 1); (m as unknown as { blink: number }).blink = t < 0.3 ? -0.065 : t < 1.4 ? 2 : (m as unknown as { blink: number }).blink; /* the words' side of the picture is kept clear: the left, or the bottom on a phone, until his name comes in at the top */ w.post.side = clamp((t - 0.95) / 0.5) * (tall ? 0.95 * (1 - clamp((t - 10) / 0.5)) : 0.8); w.post.tall = tall; w.post.edge = 0.36;
  const cue = (): void => { w.cue = { stage: S.stage({ mode: 'trip', want: 99, glass: near.glass ?? false, cloud: near.cloud ? { up: 1, load: 1, gone: 0 } : { up: 0, load: 0, gone: 0 } }), shot, room: t < 0.6 ? NIGHT : SKY, night: t < 0.6 ? 1 : 0, quick: 60, hour: 7.4 }; };
  if (last < 0) for (let j = 0; j < 40; j++) { (m as unknown as { blink: number }).blink = -0.065; clock += 1000 / FPS; cue(); w.jump = true; w.frame(dt, clock / 1000); }
  if (n !== last && !moving) { last = n; B.act?.(w); } else if (last < 0) last = 0; clock += 1000 / FPS; cue(); w.frame(dt, clock / 1000);
}

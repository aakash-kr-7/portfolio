/**
 * Shoots the opening film inside the real building, one frame at a time. Only for remaking it: nothing on the site loads this.
 * It's a single camera move with no cuts: from the phone on the roof, down past four things that went wrong, and back up to
 * where the page starts. It holds at each one for as long as it takes to read its two lines. See docs/BUILD_STATUS.md.
 */
import { AT, clamp, lerp } from '../src/world/journey';
import { shared, Y } from '../src/world/light';
import * as S from '../src/page/shots';
import type { Stage } from '../src/world/tower';
import type { Shot, World } from '../src/world/world';

export const FPS = 60, SKY = '#a4cbe8';
type V3 = [number, number, number];
interface Stop { /** when the camera is there, and when it leaves */ at: number; go: number; from: Shot; to: Shot; /** where the message is on its trip, from arriving to leaving */ trip: [number, number]; mode?: Stage['mode']; stage?: (t: number) => Partial<Stage>; act?: (w: World) => void }
const on = (floor: keyof typeof Y, p: V3, t: V3, f = 34, a = 0.35, x = 0.2): Shot => ({ p: [p[0], p[1] + Y[floor], p[2]], t: [t[0], t[1] + Y[floor], t[2]], f, a, x });

export const STOPS: Stop[] = [
  // the app
  { at: 0, go: 1.35, trip: [1.2, 2.05], stage: () => ({ glass: true }), from: on('phone', [-4.4, 4.4, 16.4], [-0.2, 2.9, 4.0], 33, 0.3), to: on('phone', [-2.2, 3.4, 12.8], [-0.2, 3.1, 4.0], 33, 0.35) },
  // V said it was done
  { at: 1.85, go: 3.3, trip: [2.3, 2.9], act: (w) => w.tower.poke('V'), from: on('v', [-3.2, 2.5, 11.4], [-0.7, 1.75, 0.6], 33, 0.4), to: on('v', [-2.4, 2.3, 10.4], [-0.8, 1.75, 0.6], 33, 0.4) },
  // the uploads
  { at: 3.8, go: 5.25, trip: [3.3, 3.6], mode: 'break', act: (w) => { w.tower.setMode('break'); w.tower.attack('flood'); }, from: on('door', [-3.4, 3.4, 14.2], [0.3, 1.5, 0.8], 33, 0.35), to: on('door', [-2.8, 3.1, 13.4], [0.3, 1.5, 0.8], 33, 0.35) },
  // the bill: everything AWS added, and then most of it gone
  { at: 5.75, go: 7.2, trip: [AT.wire, AT.ring], stage: (t) => ({ cloud: { up: 1, load: 1 - clamp((t - 6.2) / 0.5), gone: clamp((t - 6.1) / 0.9) } }), from: on('cloud', [-3.8, 4.8, 17.8], [0, 2.5, 3], 34, 0.32), to: on('cloud', [-3.2, 4.6, 17.0], [0, 2.5, 3], 34, 0.32) },
  // MENO, next door
  { at: 7.7, go: 9.15, trip: [AT.wire, AT.ring], mode: 'meno', from: { p: [7.4, 9.4, 19.4], t: [13, 6.6, 0], f: 34, x: 0.2, a: 0.25 }, to: { p: [8.8, 9.0, 18.4], t: [13, 6.6, 0], f: 34, x: 0.2, a: 0.25 } },
  // back up with the message, to the first view of the page
  { at: 10.6, go: 12, trip: [AT.arrive + 0.05, AT.end - 0.1], from: S.HERO, to: S.HERO },
];
export const LENGTH = 11.4;

/** Leaves gently, arrives gently, and gets on with it in between. */
const glide = (k: number): number => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2);
let clock = 1000, last = -1;
/** Get the stage to itself: the page's own loop stops, and time only moves when a frame is shot. */
export function ready(w: World, W: number, H: number): number {
  w.stop(); w.onFrame = () => {}; performance.now = () => clock; const m = w.tower as unknown as { trip: { t: number; step: (dt: number, to: number) => number } }; m.trip.step = () => m.trip.t; last = -1;
  w.canvas.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;opacity:1`; Object.assign(w, { size: () => {} }); const x = w as unknown as { w: number; h: number; renderer: World['renderer'] }; x.w = W; x.h = H; x.renderer.setSize(W, H, false); w.post.size(W, H); w.post.scale = 1; shared.uRes.value.set(W, H); shared.uOnF.value.fill(1); w.cam.aspect = W / H; w.cam.updateProjectionMatrix(); w.post.panes = []; w.post.right = 0; w.post.edge = 0.36; w.tower.fx.on = true; return Math.round(LENGTH * FPS);
}
export function shoot(w: World, i: number, tall: boolean): void {
  const t = i / FPS, m = w.tower, dt = 1 / FPS, asp = tall ? 0.5 : 2; let n = STOPS.length - 1; while (n > 0 && t < STOPS[n - 1].go) n--; const A = STOPS[Math.max(0, n - 1)], B = STOPS[n], moving = t < B.at, k = moving ? clamp((t - A.go) / (B.at - A.go)) : clamp((t - B.at) / (B.go - B.at));
  const near = moving ? (k < 0.5 ? A : B) : B, fit = (s: Shot): Shot => S.fit(s, asp, tall ? (s === S.HERO ? -0.33 : 0.2) : s === S.HERO ? -0.24 : s.y ?? 0), shot = moving ? S.between(fit(A.to), fit(B.from), glide(k)) : S.between(fit(B.from), fit(B.to), k);
  // the way up: the capsule leaves the bell and the camera goes with it
  const up = moving && B.trip[0] > AT.arrive; m.trip.t = up ? lerp(AT.launch, AT.arrive + 0.05, clamp(k * 1.05)) : moving ? (k < 0.5 ? A.trip[1] : B.trip[0]) : lerp(B.trip[0], B.trip[1], k);
  w.post.side = tall ? 0.95 * (1 - clamp((t - 9.6) / 0.5)) : 0.8; w.post.tall = tall; w.post.edge = 0.36;
  const cue = (): void => { w.cue = { stage: S.stage({ mode: near.mode ?? 'trip', want: 99, ...near.stage?.(t) }), shot, room: SKY, night: 0, quick: 60, hour: 7.4 }; };
  if (last < 0) for (let j = 0; j < 40; j++) { clock += 1000 / FPS; cue(); w.jump = true; w.frame(dt, clock / 1000); }
  const here = STOPS.indexOf(near); if (here !== last) { last = here; near.act?.(w); } clock += 1000 / FPS; cue(); w.frame(dt, clock / 1000);
}

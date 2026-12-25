import { AT, io, seg } from '../world/journey';
import { Y } from '../world/light';
import { REST, type Attack, type Focus, type Stage } from '../world/tower';
import type { Shot } from '../world/world';

type V3 = [number, number, number];
/** A shot written from the floor it's on. x is where the subject sits: positive is right of the middle. */
const s = (floor: keyof typeof Y, p: V3, t: V3, f = 32, a = 0.7, x = 0.2, back = 1.24): Shot => ({ p: [t[0] + (p[0] - t[0]) * back, t[1] + (p[1] - t[1]) * back + Y[floor], t[2] + (p[2] - t[2]) * back], t: [t[0], t[1] + Y[floor], t[2]], f, a: a / back, x });

export const HERO: Shot = { p: [-10.8, 46.0, 22.5], t: [-0.2, 39.4, 0], f: 31, x: 0.22, y: -0.045, a: 0.28 };
/** Low, looking up the whole height: where the page starts while the lights come on. */
export const INTRO: Shot = { p: [-13, 5, 40], t: [0, 17, 0], f: 40, x: 0.2, a: 0.1 };
export const MAP: Shot = { p: [-19, 21, 97], t: [4.6, 20.9, 0], f: 31, x: 0.17, a: 0.02 };
/** On a phone the words sit under the tower, so it stands further off. */
export const MAP_TALL: Shot = { p: [-16, 27, 112], t: [5.2, 22.6, 0], f: 31, x: 0, a: 0.02 };
export const END: Shot = { p: [-17, 56, 42], t: [1.5, 27, 0], f: 33, x: 0.22, a: 0.1 };

export const FOCUS: Record<Focus, Shot> = {
  phone: s('phone', [-3.4, 3.7, 12.4], [-0.35, 2.65, 0.8], 33, 0.35), door: s('door', [-2.9, 2.9, 10.6], [0, 1.75, 0.5], 31, 0.45), api: s('api', [-2.6, 3.0, 10.4], [0.05, 1.65, 0.4], 31, 0.45), seal: s('seal', [-2.3, 2.9, 9.8], [0, 1.8, 0.5], 31, 0.5),
  v: s('v', [-2.7, 2.6, 10.2], [-0.2, 1.65, 0.3], 31, 0.45), evals: s('evals', [-2.3, 2.7, 9.8], [0, 1.45, 0.5], 31, 0.45), queue: s('queue', [-2.7, 3.0, 11.0], [-0.1, 1.75, 0.3], 32, 0.45), db: s('db', [-3.0, 4.4, 13.0], [0.1, 2.5, 0.5], 32, 0.4),
  live: s('live', [-2.4, 2.9, 10.6], [0, 1.75, 0.3], 32, 0.45), cloud: s('cloud', [-3.4, 5.4, 16.6], [0, 2.9, 2.6], 33, 0.35, 0.2, 1.05), ship: s('ship', [-2.4, 2.8, 11.4], [0, 1.6, 0.5], 32, 0.45),
  m3: { p: [10.6, 11.2, 7.8], t: [13, 9.95, 0], f: 32, x: 0.2, a: 0.5 }, m2: { p: [10.8, 8.9, 7.8], t: [13, 7.0, 0], f: 32, x: 0.2, a: 0.5 }, m1: { p: [10.8, 5.7, 7.8], t: [13, 4.35, 0], f: 32, x: 0.2, a: 0.5 }, m0: { p: [10.8, 2.9, 7.8], t: [13, 1.45, 0], f: 32, x: 0.2, a: 0.5 },
};

/**
 * One section, one part of the tower. The camera arrives at `a` and keeps moving to `b` as the section goes by, so the
 * scroll wheel always moves something. `stage` is what the machine is doing there; k is how far through we are.
 */
export interface Act { a: Shot; b: Shot; /** instead of both, on a phone held upright */ tall?: [Shot, Shot]; room: string; edge: string; /** which side the words are on */ words: 'left' | 'right'; stage: (k: number) => Partial<Stage> }
const R = -0.215, L = 0.215;
export const ACTS: Record<string, Act> = {
  front: { room: '#9dc0d8', edge: '#7396ad', words: 'left', a: s('phone', [-4.6, 3.9, 15.2], [-0.1, 3.0, 4.0], 32, 0.55, L, 1), b: s('phone', [-1.5, 3.3, 13.4], [-0.25, 3.12, 4.1], 32, 0.75, L, 1), stage: () => ({ glass: true }) },
  api: { room: '#a9d3c0', edge: '#97c1ae', words: 'right', a: s('api', [4.4, 3.6, 12.6], [0.3, 1.7, 0.3], 32, 0.4, R, 1.1), b: s('api', [2.4, 2.8, 9.8], [0.25, 1.55, 0.3], 31, 0.55, R, 1.16), stage: () => ({ mode: 'trip', want: AT.cup }) },
  agent: { room: '#b9d3de', edge: '#657773', words: 'left', a: { p: [-3.4, 27.6, 18.2], t: [0.1, 25.2, 1.4], f: 32, x: 0.215, a: 0.3 }, b: { p: [-0.4, 25.9, 16.0], t: [0.1, 24.8, 1.6], f: 32, x: 0.215, a: 0.38 }, tall: [{ p: [-1.0, 26.2, 17.6], t: [0.05, 24.85, 1.6], f: 32, a: 0.35 }, { p: [-0.6, 26.0, 17.2], t: [0.05, 24.85, 1.6], f: 32, a: 0.35 }], stage: () => ({ fork: true }) },
  data: { room: '#ecdaa8', edge: '#c9b57f', words: 'right', a: s('db', [4.4, 4.6, 13.6], [-0.1, 2.5, 0.5], 32, 0.35, R, 1.12), b: s('db', [-0.2, 2.9, 8.6], [-0.62, 2.45, 0.7], 32, 0.55, R, 1.06), stage: (k) => ({ mode: 'trip', want: AT.turned, loom: io(seg(k, 0.1, 0.62)) }) },
  live: { room: '#9dc0d8', edge: '#567787', words: 'left', a: s('live', [-4.6, 3.2, 12.8], [0, 1.9, 0.2], 32, 0.4, L, 1.16), b: s('live', [-0.8, 2.2, 10.6], [0, 1.8, 0.2], 32, 0.5, L, 1.3), stage: () => ({ mode: 'trip', want: AT.launch - 0.05, slow: true }) },
  tests: { room: '#a9d3c0', edge: '#97c1ae', words: 'right', a: s('ship', [4.6, 3.8, 13.0], [0.1, 1.7, 0.5], 32, 0.35, -0.205, 1.2), b: s('ship', [1.8, 2.5, 10.0], [0, 1.6, 0.6], 32, 0.5, -0.205, 1.36), stage: () => ({}) },
  aws: { room: '#9dc0d8', edge: '#567787', words: 'left', a: s('cloud', [-4.6, 5.8, 17.5], [0, 3.1, 3], 33, 0.3, L, 1.05), b: s('cloud', [-1.8, 4.6, 14.6], [0, 2.9, 3], 33, 0.4, L, 1.12), tall: [s('cloud', [-3.0, 4.0, 19], [0, 1.9, 3], 33, 0.3, 0, 1.1), s('cloud', [-1.2, 3.6, 17.5], [0, 1.5, 3], 33, 0.35, 0, 1.1)], stage: () => ({}) },
  meno: { room: '#eebfb6', edge: '#dcada5', words: 'left', a: { p: [-3, 15.5, 44], t: [5.7, 11.6, 0], f: 31, x: 0.205, a: 0.05 }, b: { p: [1.5, 13.4, 39.5], t: [5.8, 11.4, 0], f: 31, x: 0.205, a: 0.05 }, stage: () => ({ mode: 'meno', notes: true }) },
};
export const ATTACKS: Record<Attack, Shot> = {
  server: { p: [-14, 21, 83], t: [2, 21.0, 0], f: 32, x: 0.0, a: 0.04 }, flood: { p: [-4.6, Y.door + 4.8, 19], t: [0.2, Y.door - 0.2, 0.8], f: 33, x: 0.1, a: 0.3 }, photo: s('queue', [-3.0, 2.8, 11.4], [0.1, 1.6, 0.4], 33, 0.45, 0.1, 1.3),
  ai: s('v', [-2.2, 2.6, 11.2], [0.1, 1.55, 0.3], 33, 0.45, 0.1, 1.3), steal: s('db', [-3.0, 4.2, 14.2], [0.1, 2.0, 0.6], 33, 0.35, 0.07, 1.3), leave: s('db', [-1.6, 4.0, 13.4], [0.7, 2.0, 0.6], 33, 0.35, 0.07, 1.3),
};
export const stage = (x: Partial<Stage>): Stage => ({ ...REST, ...x });
/** Part of the way from one shot to another. The camera goes round what it's looking at, like a dolly on a curved track, and doesn't cut the corner. */
export const between = (a: Shot, b: Shot, k: number): Shot => { const m = (x = 0, y = 0): number => x + (y - x) * k, v = (x: V3, y: V3): V3 => [m(x[0], y[0]), m(x[1], y[1]), m(x[2], y[2])]; const t = v(a.t, b.t), polar = (s: Shot): V3 => { const [x, y, z] = [s.p[0] - s.t[0], s.p[1] - s.t[1], s.p[2] - s.t[2]], r = Math.hypot(x, y, z); return [r, Math.atan2(x, z), Math.asin(y / r)]; }, [r, turn, up] = v(polar(a), polar(b)); return { p: [t[0] + r * Math.cos(up) * Math.sin(turn), t[1] + r * Math.sin(up), t[2] + r * Math.cos(up) * Math.cos(turn)], t, f: m(a.f, b.f), x: m(a.x, b.x), y: m(a.y, b.y), a: m(a.a ?? 1, b.a ?? 1) }; };

/** Beside the message all the way down, a little ahead of it, then up behind the capsule. */
export function chase(h: { x: number; y: number; z: number }, t: number): Shot {
  const up = io(seg(t, AT.launch, AT.launch + 0.5)) * (1 - io(seg(t, AT.arrive - 0.9, AT.arrive))), done = io(seg(t, AT.arrive - 0.9, AT.arrive)), fall = io(seg(t, AT.exit, AT.exit + 0.5)) * (1 - io(seg(t, AT.land - 0.2, AT.land + 0.4))), l = (a: number, b: number, c: number): number => (a * (1 - up) + b * up) * (1 - done) + c * done;
  return { p: [l(h.x * 0.35 - 2.0, h.x - 5.8, 0.3), l(h.y + 1.25, h.y - 0.8, Y.phone + 3.1), l(9.6 + fall * 4, h.z + 11, 9.4)], t: [l(h.x * 0.62, h.x - 0.9, 1.4), l(h.y + 0.05 - fall * 1.2, h.y + 0.6, Y.phone + 2.4), 0.3], f: 35, a: 0.5, x: 0.17, y: 0 };
}
/** The same view on a taller or narrower screen: further back, with the machine above the words. */
export function fit(x: Shot, aspect: number, up = 0.2): Shot {
  const tall = aspect < 1, k = Math.max(1, (tall ? 1.42 : 1.6) / Math.max(aspect, 0.46)) ** (tall ? 0.52 : 0.8); return { ...x, p: [0, 1, 2].map((i) => x.t[i] + (x.p[i] - x.t[i]) * k * (tall && i === 0 ? 0.6 : 1)) as V3, x: tall ? 0 : x.x, y: tall ? up : x.y };
}

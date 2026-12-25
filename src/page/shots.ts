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
export const MAP: Shot = { p: [-17, 27, 94], t: [4.6, 22.4, 0], f: 31, x: 0.17, a: 0.02 };
/** On a phone the words sit under the tower, so it stands further off. */
export const MAP_TALL: Shot = { p: [-16, 27, 112], t: [5.2, 22.6, 0], f: 31, x: 0, a: 0.02 };
export const END: Shot = { p: [-17, 56, 42], t: [1.5, 27, 0], f: 33, x: 0.22, a: 0.1 };

export const FOCUS: Record<Focus, Shot> = {
  phone: s('phone', [-3.4, 3.7, 12.4], [-0.35, 2.65, 0.8], 33, 0.35), door: s('door', [-2.9, 2.9, 10.6], [0, 1.75, 0.5], 31, 0.45), api: s('api', [-2.6, 3.0, 10.4], [0.05, 1.65, 0.4], 31, 0.45), seal: s('seal', [-2.3, 2.9, 9.8], [0, 1.8, 0.5], 31, 0.5),
  v: s('v', [-2.7, 2.6, 10.2], [-0.2, 1.65, 0.3], 31, 0.45), evals: s('evals', [-2.3, 2.7, 9.8], [0, 1.45, 0.5], 31, 0.45), queue: s('queue', [-2.7, 3.0, 11.0], [-0.1, 1.75, 0.3], 32, 0.45), db: s('db', [-3.0, 4.4, 13.0], [0.1, 2.5, 0.5], 32, 0.4),
  live: s('live', [-2.4, 2.9, 10.6], [0, 1.75, 0.3], 32, 0.45), cloud: s('cloud', [-3.4, 5.4, 16.6], [0, 2.9, 2.6], 33, 0.35, 0.2, 1.05), ship: s('ship', [-2.4, 2.8, 11.4], [0, 1.6, 0.5], 32, 0.45),
  m3: { p: [10.6, 11.2, 7.8], t: [13, 9.95, 0], f: 32, x: 0.2, a: 0.5 }, m2: { p: [10.8, 8.9, 7.8], t: [13, 7.0, 0], f: 32, x: 0.2, a: 0.5 }, m1: { p: [10.8, 5.7, 7.8], t: [13, 4.35, 0], f: 32, x: 0.2, a: 0.5 }, m0: { p: [10.8, 2.9, 7.8], t: [13, 1.45, 0], f: 32, x: 0.2, a: 0.5 },
};
export const MENO: Shot = { p: [6.2, 10.6, 25], t: [12.7, 6.5, 0], f: 32, x: 0.2, a: 0.15 };
/** All four floors, sign and all, in the space a phone has above the words. */
export const MENO_TALL: Shot = { ...MENO, p: [3.2, 12.4, 38], t: [12.7, 6.9, 0] };

export interface Step { shot: Shot; stage: Partial<Stage>; night?: number }
const R = -0.225; // for the sections with their words on the right
/** What the camera and the machine do at each step of the deep dives. */
export const DIVES: Record<number, Step[]> = {
  3: [
    { shot: s('door', [6.2, 5.0, 17.5], [0, 0.6, 0.8], 33, 0.3, R, 1), stage: { flood: 1 } },
    { shot: s('door', [8.4, 4.4, 27], [0, -2.6, 0.4], 34, 0.15, R, 1), stage: { dark: true }, night: 1 },
    { shot: s('door', [4.0, 2.7, 9.6], [0.75, 1.75, 0.9], 32, 0.55, R), stage: { flood: 2 } },
    { shot: s('door', [5.6, 3.4, 14.5], [0.1, 1.2, 0.9], 32, 0.35, R, 1.1), stage: { flood: 2 } },
  ],
  4: [
    { shot: s('cloud', [-3.8, 5.6, 17.5], [0, 3.3, 3], 33, 0.35, 0.2, 1.05), stage: { cloud: { up: 1, load: 0, gone: 0 } } },
    { shot: s('cloud', [-2.4, 5.0, 14.5], [0, 3.4, 3.2], 34, 0.4, 0.225, 1.18), stage: { cloud: { up: 1, load: 1, gone: 0 } } },
    { shot: s('cloud', [-2.3, 5.0, 10.4], [-0.25, 1.1, 2.7], 32, 0.55, 0.225, 1.4), stage: { cloud: { up: 1, load: 0, gone: 1 } } },
    { shot: { p: [-11, 2.6, 31], t: [0, 14.5, 0.5], f: 46, x: 0.19, a: 0.1 }, stage: { cloud: { up: 1, load: 1, gone: 0 } } },
  ],
  5: [
    { shot: s('api', [3.0, 3.0, 10.2], [0.25, 1.6, 0.3], 32, 0.5, R), stage: { mode: 'trip', want: AT.cup, repeats: true } },
    { shot: s('db', [2.6, 4.5, 11.2], [-0.05, 2.75, 0.5], 32, 0.45, R, 1.32), stage: { mode: 'trip', want: AT.turned } },
    { shot: s('live', [2.4, 2.7, 10.4], [0, 1.85, 0.2], 32, 0.5, R, 1.4), stage: { mode: 'trip', want: AT.launch - 0.05, slow: true } },
    { shot: s('phone', [3.4, 3.3, 10.6], [1.0, 2.5, -0.1], 33, 0.45, R), stage: { mode: 'trip', want: AT.end } },
  ],
};
/** The fork in front of V, down to its two boards on the eval floor. */
export const FORK: Shot = { p: [-1.4, 26.4, 16.6], t: [0.1, 24.95, 1.6], f: 32, x: 0.215, a: 0.35 };
export const FORK_TALL: Shot = { ...FORK, p: [-1.0, 26.2, 17.6], t: [0.05, 24.85, 1.6] };
/** Leans toward the ball while it's on its way, without ever losing the boards. */
export const lean = (h: { x: number; y: number }, k: number, tall: boolean): Shot => { const F = tall ? FORK_TALL : FORK, x = (h.x - F.t[0]) * k, y = (h.y - F.t[1]) * k; return { ...F, p: [F.p[0] + x * 1.6, F.p[1] + y, F.p[2]], t: [F.t[0] + x, F.t[1] + y, F.t[2]] }; };
export const ATTACKS: Record<Attack, Shot> = {
  server: { p: [-14, 25, 80], t: [2, 22.4, 0], f: 32, x: 0.0, a: 0.04 }, flood: { p: [-4.6, Y.door + 4.8, 19], t: [0.2, Y.door - 0.2, 0.8], f: 33, x: 0.14, a: 0.3 }, photo: s('queue', [-3.0, 2.8, 11.4], [0.1, 1.6, 0.4], 33, 0.45, 0.13, 1.3),
  ai: s('v', [-2.2, 2.6, 11.2], [0.1, 1.55, 0.3], 33, 0.45, 0.13, 1.3), steal: s('db', [-3.0, 4.2, 14.2], [0.1, 2.0, 0.6], 33, 0.35, 0.09, 1.3), leave: s('db', [-1.6, 4.0, 13.4], [0.7, 2.0, 0.6], 33, 0.35, 0.09, 1.3),
};
export const stage = (x: Partial<Stage>): Stage => ({ ...REST, ...x });

/** Beside the message all the way down, a little ahead of it, then up behind the capsule. */
export function chase(h: { x: number; y: number; z: number }, t: number): Shot {
  const up = io(seg(t, AT.launch, AT.launch + 0.5)) * (1 - io(seg(t, AT.arrive - 0.9, AT.arrive))), done = io(seg(t, AT.arrive - 0.9, AT.arrive)), fall = io(seg(t, AT.exit, AT.exit + 0.5)) * (1 - io(seg(t, AT.land - 0.2, AT.land + 0.4))), l = (a: number, b: number, c: number): number => (a * (1 - up) + b * up) * (1 - done) + c * done;
  return { p: [l(h.x * 0.35 - 2.0, h.x - 5.8, 0.3), l(h.y + 1.25, h.y - 0.8, Y.phone + 3.1), l(9.6 + fall * 4, h.z + 11, 9.4)], t: [l(h.x * 0.62, h.x - 0.9, 1.4), l(h.y + 0.05 - fall * 1.2, h.y + 0.6, Y.phone + 2.4), 0.3], f: 35, a: 0.5, x: 0.17, y: 0 };
}
/** The same view on a taller or narrower screen: further back, with the machine above the words. */
export function fit(x: Shot, aspect: number, up = 0.2): Shot {
  const tall = aspect < 1, k = Math.max(1, (tall ? 1.42 : 1.6) / Math.max(aspect, 0.46)) ** (tall ? 0.52 : 0.8); return { ...x, p: [0, 1, 2].map((i) => x.t[i] + (x.p[i] - x.t[i]) * k * (tall && i === 0 ? 0.6 : 1)) as V3, x: tall ? 0 : x.x, y: tall ? up : x.y };
}

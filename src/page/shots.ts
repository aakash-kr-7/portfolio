import { AT, io, seg } from '../world/journey';
import { Y } from '../world/light';
import { REST, type Attack, type Focus, type Stage } from '../world/tower';
import type { Shot } from '../world/world';

type V3 = [number, number, number];
/** A shot written from the floor it's on. x is where the subject sits: positive is right of the middle. */
const s = (floor: keyof typeof Y, p: V3, t: V3, f = 32, a = 0.7, x = 0.2, back = 1.24): Shot => ({ p: [t[0] + (p[0] - t[0]) * back, t[1] + (p[1] - t[1]) * back + Y[floor], t[2] + (p[2] - t[2]) * back], t: [t[0], t[1] + Y[floor], t[2]], f, a: a / back, x });

/** The whole building. The first screen and the one after it share this view, so nothing moves between them. */
export const MAP: Shot = { p: [-22.5, 26.3, 105], t: [4.6, 20.9, 0], f: 31, x: 0.17, y: -0.03, a: 0.02 };
/** On a phone the words sit under the building, so it stands further off. */
export const MAP_TALL: Shot = { p: [-16, 30, 118], t: [5.2, 21.6, 0], f: 31, x: 0, a: 0.02 };

/** The first screen on a phone: closer and further right, with MENO just off the screen and the stack beside it. It keeps its own x. */
export const TOP_TALL: Shot = { ...MAP_TALL, t: [0, 20, 0], p: [-14, 27, 100], x: 0.33 };

export const FOCUS: Record<Focus, Shot> = {
  phone: s('phone', [-3.4, 3.7, 12.4], [-0.35, 2.65, 0.8], 33, 0.35), door: s('door', [-2.9, 2.9, 10.6], [0, 1.75, 0.5], 31, 0.45), api: s('api', [-2.6, 3.0, 10.4], [0.05, 1.65, 0.4], 31, 0.45), seal: s('seal', [-2.3, 2.9, 9.8], [0, 1.8, 0.5], 31, 0.5),
  v: s('v', [-2.7, 2.6, 10.2], [-0.2, 1.65, 0.3], 31, 0.45), evals: s('evals', [-2.3, 2.7, 9.8], [0, 1.45, 0.5], 31, 0.45), queue: s('queue', [-2.7, 3.0, 11.0], [-0.1, 1.75, 0.3], 32, 0.45), db: s('db', [-3.0, 4.4, 13.0], [0.1, 2.5, 0.5], 32, 0.4),
  live: s('live', [-2.4, 2.9, 10.6], [0, 1.75, 0.3], 32, 0.45), cloud: s('cloud', [-3.4, 5.4, 16.6], [0, 2.9, 2.6], 33, 0.35, 0.2, 1.05), ship: s('ship', [-2.4, 2.8, 11.4], [0, 1.6, 0.5], 32, 0.45),
  m2: { p: [10.4, 10.6, 8.6], t: [13, 9.0, 0], f: 33, x: 0.2, a: 0.45 }, m1: { p: [10.4, 6.9, 8.6], t: [13, 5.5, 0], f: 33, x: 0.2, a: 0.45 }, m0: { p: [10.6, 3.4, 8.2], t: [13, 2.0, 0], f: 33, x: 0.2, a: 0.45 },
};

/**
 * One section, one part of the tower. The camera arrives at `a` and keeps moving to `b` as the section goes by, so the
 * scroll wheel always moves something. It moves in more than it moves along: once the floor's left edge is past 40% of the
 * screen it melts under the words. `stage` is what the machine is doing there; k is how far through we are.
 */
export interface Act { a: Shot; b: Shot; /** instead of both, on a phone held upright */ tall?: [Shot, Shot]; room: string; edge: string; stage: (k: number) => Partial<Stage> }
const BLUE = { room: '#9dc6e4', edge: '#7fa9c8' }, PINK = { room: '#e9b9c4', edge: '#d3a0ac' }, MINT = { room: '#a5d3c3', edge: '#8dbcab' }, GOLD = { room: '#eccd96', edge: '#d4b57e' }, ROSE = { room: '#efbda8', edge: '#d9a792' }, HAZE = { room: '#b4c6e2', edge: '#9aaccb' };
const X = 0.16;
/** V's floor, a little higher on the screen, so the edge of the roof closes the picture and the phones on it stay out. */
const high = (x: Shot): Shot => ({ ...x, y: 0.155 });
/** The same view from further off. */
export const off = (x: Shot, k: number): Shot => ({ ...x, p: x.p.map((v, i) => x.t[i] + (v - x.t[i]) * k) as V3, a: (x.a ?? 1) / k });
/** Every section, and every feature inside the ones that have a menu. The key is the id on the page. */
export const ACTS: Record<string, Act> = {
  'front-glass': { ...BLUE, a: s('phone', [-4.6, 3.9, 15.2], [-0.1, 3.0, 4.0], 32, 0.3, X, 1.14), b: s('phone', [-1.5, 3.3, 13.8], [-0.25, 3.12, 4.1], 32, 0.36, X, 1.14), stage: () => ({ glass: true }) },
  'front-island': { ...BLUE, a: s('phone', [-2.6, 4.9, 12.6], [-0.2, 4.1, 4.0], 32, 0.4, X, 1.2), b: s('phone', [-1.2, 4.6, 11.6], [-0.2, 4.15, 4.0], 32, 0.45, X, 1.2), stage: () => ({ glass: true, only: 'island' }) },
  'front-settings': { ...MINT, a: s('phone', [-3.0, 3.6, 13.2], [0.3, 2.65, 0.8], 33, 0.3, X, 1.24), b: s('phone', [-1.8, 3.4, 12.4], [0.3, 2.65, 0.8], 33, 0.35, X, 1.24), stage: () => ({ focus: 'phone' }) },
  'front-offline': { ...HAZE, a: s('phone', [-3.4, 3.7, 13.0], [-0.35, 2.65, 0.8], 33, 0.3, X, 1.24), b: s('phone', [-1.4, 3.3, 12.0], [-0.35, 2.65, 0.8], 33, 0.35, X, 1.24), stage: () => ({ focus: 'phone', hold: true }) },
  'front-look': { ...ROSE, a: { p: [-17, 43, 30], t: [0.2, 36.2, 0], f: 33, x: 0.17, a: 0.12 }, b: { p: [-11, 39, 32], t: [0.2, 35.4, 0], f: 33, x: 0.17, a: 0.12 }, stage: () => ({}) },
  'v-talk': { ...PINK, a: high(s('v', [-4.1, 3.5, 15.6], [-0.2, 1.9, 0.6], 32, 0.31, X, 1)), b: high(s('v', [-3.0, 3.1, 15.1], [-0.1, 1.85, 0.6], 32, 0.36, 0.18, 1)), stage: () => ({ talk: true, board: 'talk' }) },
  'v-first': { ...GOLD, a: high(s('v', [-4.9, 3.3, 14.2], [-0.4, 1.85, 0.6], 32, 0.36, X, 1)), b: high(s('v', [-3.7, 3.0, 13.8], [-0.4, 1.85, 0.6], 32, 0.38, 0.17, 1)), stage: () => ({ talk: true }) },
  'v-plan': { ...MINT, a: high(s('v', [-2.9, 3.0, 14.6], [-0.4, 1.9, 0.4], 32, 0.34, 0.17, 1)), b: high(s('v', [-1.6, 2.7, 14.2], [-0.3, 1.8, 0.4], 32, 0.38, 0.18, 1)), stage: () => ({ tools: true, board: 'plan' }) },
  'people-feed': { ...GOLD, a: s('live', [-5.2, 3.6, 13.6], [-0.2, 1.8, 0.2], 32, 0.35, X, 1.12), b: s('live', [-4.6, 3.4, 14.6], [-0.2, 1.8, 0.2], 32, 0.35, X, 1), stage: () => ({ feed: 'rank' }) },
  'people-add': { ...ROSE, a: s('live', [-4.4, 3.3, 14.2], [-0.2, 1.85, 0.2], 32, 0.35, X, 1.06), b: s('live', [-3.4, 3.0, 13.8], [-0.2, 1.8, 0.2], 32, 0.38, 0.17, 1.02), stage: () => ({ feed: 'add' }) },
  'people-chat': { ...BLUE, a: s('live', [-3.9, 3.1, 14.9], [-0.2, 1.85, 0.2], 32, 0.35, 0.17, 1), b: s('live', [-2.9, 2.7, 14.4], [-0.2, 1.8, 0.2], 32, 0.39, 0.185, 1), stage: () => ({ mode: 'trip', want: AT.launch - 0.05, slow: true, from: AT.wire }) },
  api: { ...MINT, a: s('api', [-4.4, 3.8, 14.2], [0.1, 1.7, 0.3], 32, 0.36, 0.175, 1), b: s('api', [-3.4, 3.3, 13.8], [0.15, 1.6, 0.3], 32, 0.4, 0.2, 1), stage: () => ({ mode: 'trip', want: AT.cup }) },
  data: { ...GOLD, a: s('db', [-4.6, 4.6, 14.4], [-0.1, 2.5, 0.5], 32, 0.35, X, 1.12), b: s('db', [-3.5, 3.8, 14.5], [-0.4, 2.45, 0.7], 32, 0.42, X, 1), stage: (k) => ({ mode: 'trip', want: AT.turned, loom: io(seg(k, 0.1, 0.62)) }) },
  github: { ...MINT, a: s('ship', [-4.4, 3.4, 12.6], [-0.2, 1.75, 0.5], 32, 0.35, X, 1.14), b: s('ship', [-3.6, 3.1, 13.9], [-0.2, 1.7, 0.6], 32, 0.38, 0.18, 1), stage: () => ({}) },
  aws: { ...BLUE, a: s('cloud', [-4.6, 5.8, 17.5], [0, 3.1, 3], 33, 0.3, X, 1.05), b: s('cloud', [-1.8, 4.6, 14.9], [0, 2.9, 3], 33, 0.4, X, 1.12), tall: [s('cloud', [-3.0, 4.0, 19], [0, 1.9, 3], 33, 0.3, 0, 1.1), s('cloud', [-1.2, 3.6, 17.5], [0, 1.5, 3], 33, 0.35, 0, 1.1)], stage: () => ({}) },
  /* starts on the shelf, with the notes from the page before it in order, and rises to the agents */ 'meno-team': { ...HAZE, a: { p: [6.6, 9.6, 19.0], t: [13, 7.0, 0], f: 33, x: X, y: -0.05, a: 0.2 }, b: { p: [11.4, 10.8, 11.6], t: [13, 9.3, 0], f: 33, x: X, y: -0.04, a: 0.4 }, stage: () => ({ mode: 'meno', focus: 'm2' }) },
  'meno-stale': { ...PINK, a: { p: [10.0, 3.7, 11.6], t: [13, 2.1, 0.2], f: 33, x: 0.135, a: 0.34 }, b: { p: [10.8, 3.4, 11.4], t: [13, 2.05, 0.2], f: 33, x: 0.15, a: 0.38 }, stage: () => ({ mode: 'meno', focus: 'm0' }) },
};
export const ATTACKS: Record<Attack, Shot> = {
  server: { p: [-17, 24, 86], t: [2, 20.9, 0], f: 36, x: 0.0, a: 0.04 }, flood: { p: [-4.6, Y.door + 4.8, 19], t: [0.2, Y.door + 0.6, 0.8], f: 33, x: 0.1, a: 0.3 }, photo: s('queue', [-3.0, 2.8, 11.4], [0.1, 1.6, 0.4], 33, 0.45, 0.1, 1.3),
  ai: s('v', [-2.2, 2.6, 11.2], [0.1, 1.55, 0.3], 33, 0.45, 0.1, 1.3), steal: s('db', [-3.0, 4.2, 14.2], [0.1, 2.0, 0.6], 33, 0.35, 0.07, 1.3), leave: s('db', [-1.6, 4.0, 13.4], [0.7, 2.0, 0.6], 33, 0.35, 0.07, 1.3),
};

/**
 * What the building does while somebody reads a story. A heading in stories/*.md names one: "## Real tools {receipt}".
 * The name of a floor works too, and is just that floor. `does` happens once, as that part comes up.
 */
export interface Scene extends Omit<Act, 'edge'> { night?: boolean; /** follow the message */ chase?: boolean; /** 1 the big setup, 0 the small one */ load?: 0 | 1; does?: 'receipt' }
const still = (x: Shot, room: string, stage: Partial<Stage> = {}, more: Partial<Scene> = {}): Scene => ({ a: x, b: x, room, stage: () => stage, ...more }), trip = (want: number, room: string): Scene => still(FOCUS.api, room, { mode: 'trip', want, from: 0.01 }, { chase: true });
export const SCENES: Record<string, Scene> = {
  receipt: { ...ACTS['v-talk'], does: 'receipt' }, first: ACTS['v-first'],
  rules: { ...HAZE, a: s('v', [-1.6, 3.0, 11.8], [0.05, 1.7, 0.3], 32, 0.42, X, 1.24), b: s('v', [0.4, 2.6, 11.0], [0.1, 1.65, 0.3], 32, 0.46, X, 1.24), stage: () => ({ brain: 0 }) },
  memory: { ...PINK, a: s('v', [-3.2, 2.5, 10.6], [-1.0, 1.75, 0.6], 32, 0.5, 0.11, 1.16), b: s('v', [-1.6, 2.3, 10.0], [-0.95, 1.75, 0.6], 32, 0.5, 0.11, 1.16), stage: () => ({ talk: true }) },
  push: { ...HAZE, a: { p: [-9.5, 45.0, 19.5], t: [0.6, 41.4, 0], f: 32, x: 0.19, a: 0.26 }, b: { p: [-6.0, 44.2, 19.8], t: [0.6, 41.6, 0], f: 32, x: 0.19, a: 0.28 }, stage: () => ({ mode: 'trip', want: AT.arrive + 0.8, from: AT.launch - 0.3 }) },
  held: still(ATTACKS.flood, '#1a2440', { flood: 2 }, { night: true }), photo: still(ATTACKS.photo, PINK.room),
  feed: ACTS['people-feed'], discover: { ...PINK, a: s('live', [-3.4, 3.2, 10.8], [-0.9, 1.75, 0.3], 32, 0.45, X, 1.16), b: s('live', [-1.6, 2.7, 10.2], [-0.7, 1.75, 0.3], 32, 0.5, X, 1.16), stage: () => ({}) },
  wide: still(MAP, '#93c1ec', {}),
  glass: ACTS['front-glass'], island: ACTS['front-island'],
  'm-phone': trip(1.7, BLUE.room), 'm-door': trip(5.0, ROSE.room), 'm-api': trip(8.7, MINT.room), 'm-seal': trip(13.0, BLUE.room), 'm-db': trip(AT.stored, ROSE.room), 'm-bell': trip(AT.launch - 0.1, GOLD.room), 'm-push': trip(AT.launch + 1.2, MINT.room), 'm-done': trip(AT.arrive + 0.9, BLUE.room),
  tests: { ...GOLD, a: s('ship', [-2.4, 2.8, 8.0], [-0.5, 1.75, 0.2], 32, 0.55, X, 1.2), b: s('ship', [-1.4, 2.5, 7.8], [-0.4, 1.75, 0.2], 32, 0.55, X, 1.2), stage: () => ({}) },
  big: { ...ACTS.aws, load: 1 }, small: { ...ACTS.aws, load: 0 },
  'meno-team': ACTS['meno-team'], 'meno-stale': ACTS['meno-stale'], 'meno-notes': { ...ROSE, a: { p: [6.6, 9.6, 19.0], t: [13, 7.0, 0], f: 33, x: X, a: 0.2 }, b: { p: [9.4, 8.8, 17.4], t: [13, 7.0, 0], f: 33, x: X, a: 0.24 }, stage: () => ({ mode: 'meno' }) },
};
/**
 * What the shadow on the wall does in each section: how far the light pushes it sideways from one end to the other, how lit its
 * screen is, and how much of MENO's note is there. Up close it's a soft shape beside the building, so it stays quiet there.
 */
export const SHADE: Record<string, { x: [number, number]; tall?: [number, number]; wake: number; note: number; phone?: number }> = {
  top: { x: [-1.5, -0.5], tall: [-34, -33], wake: 0.3, note: 1 }, tower: { x: [-0.5, 1.5], tall: [-9, -8], wake: 1, note: 1 }, security: { x: [-2, 2], tall: [-10, -8], wake: 0.9, note: 0.6 }, meno: { x: [-1, 1], wake: 0.2, note: 1, phone: 0 }, other: { x: [0, 0], wake: 0.5, note: 0.5 },
};
export const stage = (x: Partial<Stage>): Stage => ({ ...REST, ...x });
/** Part of the way from one shot to another. The camera goes round what it's looking at, like a dolly on a curved track, and doesn't cut the corner. */
export const between = (a: Shot, b: Shot, k: number): Shot => { const m = (x = 0, y = 0): number => x + (y - x) * k, v = (x: V3, y: V3): V3 => [m(x[0], y[0]), m(x[1], y[1]), m(x[2], y[2])]; const t = v(a.t, b.t), polar = (s: Shot): V3 => { const [x, y, z] = [s.p[0] - s.t[0], s.p[1] - s.t[1], s.p[2] - s.t[2]], r = Math.hypot(x, y, z); return [r, Math.atan2(x, z), Math.asin(y / r)]; }, [r, turn, up] = v(polar(a), polar(b)); return { p: [t[0] + r * Math.cos(up) * Math.sin(turn), t[1] + r * Math.sin(up), t[2] + r * Math.cos(up) * Math.cos(turn)], t, f: m(a.f, b.f), x: m(a.x, b.x), y: m(a.y, b.y), a: m(a.a ?? 1, b.a ?? 1) }; };

/** Beside the message all the way down, a little ahead of it, then up behind the capsule. */
export function chase(h: { x: number; y: number; z: number }, t: number): Shot {
  const up = io(seg(t, AT.launch, AT.launch + 0.5)) * (1 - io(seg(t, AT.arrive - 0.9, AT.arrive))), done = io(seg(t, AT.arrive - 0.9, AT.arrive)), drop = (a: number, b: number): number => io(seg(t, a, a + 0.5)) * (1 - io(seg(t, b - 0.2, b + 0.4))), fall = Math.max(drop(AT.exit, AT.land), drop(AT.hole, AT.door), drop(AT.wire, AT.ring)), l = (a: number, b: number, c: number): number => (a * (1 - up) + b * up) * (1 - done) + c * done;
  return { p: [l(h.x * 0.35 - 2.0, h.x - 5.8, 0.3), l(h.y + 1.25, h.y - 0.8, Y.phone + 3.1), l(9.6 + fall * 4, h.z + 11, 9.4)], t: [l(h.x * 0.62, h.x - 0.9, 1.4), l(h.y + 0.05 - fall * 1.2, h.y + 0.6, Y.phone + 2.4), 0.3], f: 35, a: 0.5, x: 0.17, y: 0 };
}
/** The same view on a taller or narrower screen: further back, with the machine above the words. */
export function fit(x: Shot, aspect: number, up = 0.2): Shot {
  const tall = aspect < 1, k = Math.max(1, (tall ? 1.42 : 1.6) / Math.max(aspect, 0.46)) ** (tall ? 0.52 : 0.8); return { ...x, p: [0, 1, 2].map((i) => Math.max(/* never under the floor */ i === 1 ? 0.7 : -Infinity, x.t[i] + (x.p[i] - x.t[i]) * k * (tall && i === 0 ? 0.6 : 1))) as V3, x: tall && x.x !== TOP_TALL.x ? 0 : x.x, y: tall ? up : x.y };
}

/**
 * Between one section and the next the camera leaves with the message and rides down with it. For each pair: where in its
 * trip the message is when you leave, and where it is when you get there.
 */
export const LEGS: Record<string, [number, number]> = { 'people>api': [AT.hole - 0.5, AT.cup], 'api>data': [AT.cup, AT.turned] };

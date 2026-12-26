import * as THREE from 'three';
import type { Focus } from './tower';

/**
 * The building's shadow is a phone. The building is the code and the shadow is what somebody holds, so it shows the screen
 * that the floor you're pointing at runs. MENO next door is made of notes, so its shadow is one.
 *
 * Everything on that screen is a soft rectangle: where the light comes through, how much of it, and whether it's orange.
 * There are always the same few, so one screen turns into the next by moving them, and nothing is ever swapped.
 */
export const ITEMS = 16;
/** x, y, width and height on a screen 100 across and 205 down, how round, how much light (0 none, 1 all of it), and 1 for orange. */
type Bit = [x: number, y: number, w: number, h: number, r: number, light?: number, hot?: number];
export type Screen = Exclude<Focus, 'm0' | 'm1' | 'm2'>;
/** The screen itself lets some light through, and a mark on something lit lets through this much. */
export const DIM = 0.34;
const ISLE: Bit = [37, 6, 26, 8, 4, 0], hop = (t: number, at: number, long = 0.5): number => { const k = Math.min(1, Math.max(0, (t - at) / long)); return k * k * (3 - 2 * k); };
const row = (y: number, on: number, w: number): Bit[] => [[8, y, 14, 14, 7, 1, on], [29, y + 4, w, 6, 3, 1]];

/** What each floor puts on the phone. t is the seconds since it came up, and it starts over every eight. */
const SCREENS: Record<Screen, (t: number) => Bit[]> = {
  // today's plan, and one thing getting ticked off
  phone: (t) => { const k = hop(t, 1.6); return [ISLE, [8, 24, 48, 10, 5], [8, 44, 84, 30, 9], [14, 52, 14, 14, 7, 1 - (1 - DIM) * (1 - k), k], [35, 56, 44, 6, 3, DIM], [8, 80, 84, 30, 9], [14, 88, 14, 14, 7, DIM], [35, 92, 32, 6, 3, DIM], [8, 116, 84, 30, 9], [14, 124, 14, 14, 7, DIM], [35, 128, 40, 6, 3, DIM], [71, 154, 21, 21, 10.5, 1, 1], [8, 182, 84, 15, 7.5]]; },
  // a chat with V: you say it, it does it, it answers
  v: (t) => { const a = hop(t, 0.9), b = hop(t, 2.2), c = hop(t, 3.4); return [ISLE, [30, 28, 62, 18, 9, 1, 1], [8, 54 + 8 * (1 - a), 66 * a, 32 * a, 10], [15, 62, 48 * a, 6, 3, DIM], [15, 73, 34 * a, 6, 3, DIM], [92 - 44 * b, 96, 44 * b, 18 * b, 9, 1, 1], [8, 122 + 8 * (1 - c), 74 * c, 34 * c, 10], [15, 130, 54 * c, 6, 3, DIM], [15, 141, 38 * c, 6, 3, DIM], [8, 180, 84, 17, 8.5], [75, 181.5, 14, 14, 7, 1, 1]]; },
  // the test run: one tick after another
  evals: (t) => [ISLE, [8, 24, 60, 10, 5], ...[0, 1, 2, 3, 4, 5].flatMap((i) => row(48 + i * 23, i === 3 ? 0 : hop(t, 0.5 + i * 0.45, 0.25), [54, 40, 60, 46, 56, 36][i]))],
  // the feed: somebody's photo, and the next one coming up under it
  live: (t) => { const up = 34 * hop(t, 3, 1.1); return [ISLE, [8, 26 - up * 0.2, 15, 15, 7.5, 1, 1], [28, 31 - up * 0.2, 38, 6, 3], [8, 47 - up, 84, 66, 10], [58, 60 - up, 20, 20, 10, DIM], [18, 88 - up, 44, 17, 8, DIM], [8, 120 - up, 58, 6, 3], [8, 138 - up, 15, 15, 7.5], [28, 143 - up, 30, 6, 3], [8, 159 - up, 84, 16 + up, 8], [8, 182, 84, 15, 7.5]]; },
  // the code from your email, one box at a time
  door: (t) => { const n = [0, 1, 2, 3, 4, 5].map((i) => hop(t, 0.8 + i * 0.32, 0.2)), k = hop(t, 3.1); return [ISLE, [32, 34, 36, 36, 18], [43, 43, 14, 14, 7, DIM], [38, 59, 24, 8, 4, DIM], [22, 82, 56, 7, 3.5], ...n.map((q, i): Bit => [8 + i * 14.5, 104, 11.5, 17, 4, 0.62 + 0.38 * q, q]), [8, 136, 84, 19, 9.5, 0.62 + 0.38 * k, k], [32, 143, 36, 5, 2.5, DIM]]; },
  // the same message sent four times lands once
  api: (t) => { const k = hop(t, 1.4, 0.9); return [ISLE, [8, 28, 58, 20, 10], [15, 35, 38, 6, 3, DIM], [8, 56, 44, 20, 10], [15, 63, 28, 6, 3, DIM], ...[3, 2, 1, 0].map((i): Bit => [30, 92 + i * 24 * (1 - k), 62, 20, 10, i ? 0.62 + 0.38 * k : 1, i ? k : 1]), [37, 99, 40, 6, 3, DIM], [8, 180, 84, 17, 8.5]]; },
  // a padlock closing
  seal: (t) => { const k = 1 - hop(t, 1.2, 0.35); return [ISLE, [30, 46 - 13 * k, 40, 70, 20], [40, 56 - 13 * k, 20, 60, 10, DIM], [22, 84, 56, 48, 12, 1, 1], [45.5, 98, 9, 9, 4.5, 0], [47.5, 103, 5, 15, 2.5, 0], [26, 146, 48, 7, 3.5], [35, 159, 30, 6, 3]]; },
  // photos, each in when it's been cleaned
  queue: (t) => [ISLE, [8, 24, 40, 10, 5], ...[0, 1, 2, 3, 4, 5].map((i): Bit => { const k = hop(t, 0.3 + i * 0.32, 0.45), x = 8 + (i % 2) * 43, y = 44 + Math.floor(i / 2) * 45; return [x + 20.5 * (1 - k), y + 20.5 * (1 - k), 41 * k, 41 * k, 8, 1, i === 3 ? 1 : 0]; }), [8, 182, 84, 15, 7.5]],
  // who gets to see what
  db: (t) => { const k = hop(t, 1.8, 0.35); return [ISLE, [8, 24, 52, 10, 5], ...[0, 1, 2, 3].flatMap((i): Bit[] => { const on = i === 1 ? k : i === 2 ? 0 : 1, y = 52 + i * 27; return [[8, y + 5, [44, 36, 48, 30][i], 6, 3], [68, y, 24, 15, 7.5, 0.62 + 0.38 * on, on], [69.5 + 9 * on, y + 1.5, 12, 12, 6, DIM * 0.4]]; })]; },
  // an update going out
  ship: (t) => { const k = Math.min(1, hop(t, 0.6, 1.2) * 0.62 + hop(t, 2.3, 0.8) * 0.38); return [ISLE, [30, 44, 40, 40, 11, 1, 1], [43, 57, 14, 14, 7, 0], [26, 96, 48, 8, 4], [16, 118, 68, 7, 3.5, 0.6], [16, 118, 7 + 61 * k, 7, 3.5, 1, 1], [30, 134, 40, 6, 3]]; },
  // half past five, and the reminder shows up on time
  cloud: (t) => { const k = hop(t, 1.3, 0.6), y = 92 - 26 * (1 - k); return [ISLE, [18, 34, 13, 36, 6], [36, 34, 13, 36, 6], [53, 42, 5, 5, 2.5, 1, 1], [53, 57, 5, 5, 2.5, 1, 1], [62, 34, 13, 36, 6], [80, 34, 8, 36, 4], [8, y, 84, 32 * k, 10], [15, y + 8, 16 * k, 16 * k, 5, 1, 1], [38, y + 8, 42 * k, 6, 3, DIM], [38, y + 18, 28 * k, 6, 3, DIM], [36, 192, 28, 4, 2]]; },
};
/** With nobody pointing at anything, it goes through the app by itself. With a role picked, through that role's floors. */
export const TOUR: Screen[] = ['phone', 'v', 'live', 'door', 'seal', 'queue', 'cloud'], STAY = 4.6;

export class Shade {
  /** what the wall reads, two for each piece */ readonly a = Array.from({ length: ITEMS }, () => new THREE.Vector4(50, 100, 0, 0)); readonly b = Array.from({ length: ITEMS }, () => new THREE.Vector4(1, 1, 0, 0));
  /** the floor somebody's pointing at */ want: Screen | null = null; /** 0 is a phone with its screen off */ wake = 1; /** false holds the first screen still */ tour = true; /** the floors it goes through by itself */ round: Screen[] = TOUR; /** the screen that's up */ now: Screen = 'phone'; onTurn: (s: Screen) => void = () => {};
  private t = 0; private v = Array.from({ length: ITEMS }, () => new Float32Array(7)); private x = Array.from({ length: ITEMS }, () => new Float32Array([50, 100, 0, 0, 1, 1, 0]));
  step(dt: number): void { for (let n = Math.ceil(dt / 0.02), i = 0; i < n; i++) this.move(dt / n); }
  private move(dt: number): void {
    this.t += dt; let to = this.now; if (this.want) to = this.want; else if (this.tour && (this.t > STAY || !this.round.includes(this.now))) { to = this.round[(this.round.indexOf(this.now) + 1) % this.round.length]; }
    if (to !== this.now) { this.now = to; this.t = 0; this.onTurn(to); } else if (this.t > 8) this.t = 0.001;
    const all = SCREENS[this.now](this.t);
    for (let i = 0; i < ITEMS; i++) {
      const q = all[i], x = this.x[i], v = this.v[i], /* a little later for each one, so they arrive like a row of dominoes */ k = 15 - Math.min(i, 12) * 0.5;
      const goal = q ? [q[0] + q[2] / 2, q[1] + q[3] / 2, Math.max(0, q[2]) / 2, Math.max(0, q[3]) / 2, q[4], q[5] ?? 1, q[6] ?? 0] : [x[0], x[1], 0, 0, x[4], x[5], x[6]];
      for (let j = 0; j < 7; j++) { v[j] += ((goal[j] - x[j]) * k * k - v[j] * 2 * k * 0.82) * dt; x[j] += v[j] * dt; }
      this.a[i].set(x[0], x[1], Math.max(0, x[2]), Math.max(0, x[3])); this.b[i].set(Math.max(0, x[4]), Math.min(1.1, Math.max(0, x[5])), Math.min(1, Math.max(0, x[6])), 0);
    }
  }
}

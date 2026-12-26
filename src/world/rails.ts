import * as THREE from 'three';

/** A rail is a list of evenly spaced points for the middle of the ball, or for a signal running along a wire. */
export class Rail {
  readonly n: number; readonly length: number;
  constructor(readonly p: number[]) { this.n = p.length / 3; this.length = Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]) * (this.n - 1); }
  /** k runs from 0 to 1. */
  at(k: number, out: THREE.Vector3): THREE.Vector3 {
    const f = Math.min(Math.max(k * (this.n - 1), 0), this.n - 1.0001), i = Math.floor(f) * 3, t = f - Math.floor(f), p = this.p;
    return out.set(p[i] + (p[i + 3] - p[i]) * t, p[i + 1] + (p[i + 4] - p[i + 1]) * t, p[i + 2] + (p[i + 5] - p[i + 2]) * t);
  }
  dir(k: number, out: THREE.Vector3): THREE.Vector3 {
    const i = Math.min(Math.max(Math.round(k * (this.n - 1)), 0), this.n - 2) * 3, p = this.p;
    return out.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]).normalize();
  }
  /** How far along it is where it passes x. */
  nearX(x: number): number { for (let i = 0; i < this.n - 1; i++) { const a = this.p[i * 3] - x, b = this.p[i * 3 + 3] - x; if (a === 0 || a * b < 0) return (i + a / (a - b)) / (this.n - 1); } return 1; }
}
const NAMES = ['deck', 'door', 'ain', 'aout', 'sin', 'sout', 'din', 'push', 'notify', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'c0', 'c1', 'c2'] as const;
export type Rails = Record<(typeof NAMES)[number], Rail>;
type P3 = [number, number, number];
/** Places on the machine that the page moves things to and from. Written by build.py. */
export interface Spots {
  table: [number, number, number, number]; ret: P3; stampface: P3; lens: P3; dead: P3; /** where the belt runs: depth and height */ belt: [number, number];
  queues: P3[]; sockets: Array<[number, number, number, number]>;
  /** MENO: the agents' screens and how they're turned, where their wires meet, the pigeonholes, and the note and the code it quotes */ agents: Array<[number, number, number, number]>; hub: P3; slots: P3[]; check: P3[]; /** the hours of the sundial: see land.ts */ hours: Array<[number, number, number, number, number]>;
}
export interface PathFile { holes: Array<[number, number]>; wheel: P3; pivots: Record<string, P3>; scale: { set: P3; land_sky: number }; spots: Spots }
export function rails(path: PathFile): Rails { const src = path as unknown as Record<string, { p: number[] }>; return Object.fromEntries(NAMES.map((k) => [k, new Rail(src[k].p)])) as Rails; }

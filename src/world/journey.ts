import * as THREE from 'three';
import { Y } from './light';
import type { Rails, Spots } from './rails';

export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const io = (x: number): number => x * x * (3 - 2 * x);
export const back = (x: number): number => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
/** Up between a and b, down again between c and d. */
export const pulse = (t: number, a: number, b: number, c: number, d: number): number => io(seg(t, a, b)) * (1 - io(seg(t, c, d)));
/** Rolling away from a standstill, the way gravity does it. */
const roll = (k: number): number => k * (0.45 + 0.55 * k);

export const R = 0.2, RS = 0.26, LANE = 0.95;
/** The middle of the ball while it's being pressed. */
export const CUP = new THREE.Vector3(0, Y.seal + 1.62, LANE);
export interface Pose { p: THREE.Vector3; kind: 0 | 1; r: number; /** put away: inside a phone, a shell or a pocket */ shown: boolean; spin: number }

/**
 * One message's whole trip, in seconds. It's a plain function of time with no memory, so it can play at any speed and
 * in both directions, and the machine at rest just runs a few of them spaced apart.
 */
export const AT = {
  deck: 0.7, hole: 2.1, door: 3.25, pins: [3.7, 4.6, 5.5], wait: 0.45, doorEnd: 6.7,
  api: 7.05, table: 7.95, stamp: 8.4, stamped: 9.0, off: 9.45, tray: 9.67, apiEnd: 10.9,
  seal: 11.3, lip: 12.3, cup: 12.52, down: 12.88, up: 13.2, out: 13.75, exit: 15.0,
  land: 15.85, slot: 16.75, stored: 16.93, turn: 17.1, turned: 17.9, wire: 17.95, ring: 19.05, fan: 19.15, launch: 19.4, arrive: 21.6, end: 22.8,
};

export class Journey {
  private stops: number[]; readonly pocket = new THREE.Vector3(); readonly start = new THREE.Vector3(-1.3, Y.phone + 2.8, 0.72);
  private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(private r: Rails, private spots: Spots, wheel: [number, number, number], hole: [number, number]) { this.stops = [1.3, 0, -1.3].map((x) => r.door.nearX(x + 0.105 + R)); this.pocket.set(wheel[0] + hole[0], wheel[1] + hole[1], wheel[2]); }
  private fall(from: THREE.Vector3, to: THREE.Vector3, k: number, out: THREE.Vector3): void { /* it leaves with the speed it had on the rail, so there's no corner where the rail ends */ const h = 1 - (1 - k) ** 1.7; out.set(from.x + (to.x - from.x) * h, from.y + (to.y - from.y) * k * (0.16 + 0.84 * k), from.z + (to.z - from.z) * h); }
  /** A few small, dying bounces after a drop. */
  private settle(t: number, landed: number, p: THREE.Vector3, power = 0.13): void { const x = t - landed; if (x > 0 && x < 0.7) p.y += power * Math.abs(Math.sin(x * 12.5)) * Math.exp(-x * 7); }
  /** How far round the turntable a message is: 0 where it arrives, a half turn where it leaves. */
  turn(t: number): number { return Math.PI / 2 * (io(seg(t, AT.table, AT.stamp)) + io(seg(t, AT.stamped, AT.off))); }
  onTable(turn: number, out: THREE.Vector3): THREE.Vector3 { const [x, y, z, r] = this.spots.table, a = Math.PI + turn; return out.set(x + r * Math.cos(a), y, z - r * Math.sin(a)); }

  at(t: number, o: Pose): Pose {
    const { a, b, r } = this, p = o.p; o.kind = t >= AT.down ? 1 : 0; o.r = o.kind ? RS : R; o.shown = t > 0 && t < AT.stored;
    if (t < AT.deck) { const k = seg(t, 0, AT.deck); r.deck.at(0, b); p.lerpVectors(this.start, b, k); p.y = this.start.y + (b.y - this.start.y) * k * k; p.z = this.start.z + (b.z - this.start.z) * Math.sqrt(k); o.r = R * clamp(k * 4); }
    else if (t < AT.hole) { r.deck.at(roll(seg(t, AT.deck, AT.hole)), p); this.settle(t, AT.deck, p); }
    else if (t < AT.door) this.fall(r.deck.at(1, a), r.door.at(0, b), seg(t, AT.hole, AT.door), p);
    else if (t < AT.doorEnd) {
      let from = 0, t0 = AT.door;
      for (let i = 0; i <= 3; i++) {
        const to = i < 3 ? this.stops[i] : 1, t1 = i < 3 ? AT.pins[i] : AT.doorEnd;
        if (t < t1 || i === 3) { r.door.at(from + (to - from) * roll(seg(t, t0, t1)), p); break; }
        if (t < t1 + AT.wait) { r.door.at(to, p); p.x += 0.035 * Math.abs(Math.sin((t - t1) * 16)) * Math.exp(-(t - t1) * 13); break; }
        from = to; t0 = t1 + AT.wait;
      }
      this.settle(t, AT.door, p);
    }
    else if (t < AT.api) this.fall(r.door.at(1, a), r.ain.at(0, b), seg(t, AT.doorEnd, AT.api), p);
    else if (t < AT.table) { r.ain.at(roll(seg(t, AT.api, AT.table)), p); this.settle(t, AT.api, p); }
    else if (t < AT.off) this.onTable(this.turn(t), p);
    else if (t < AT.tray) this.fall(this.onTable(Math.PI, a), r.aout.at(0, b), seg(t, AT.off, AT.tray), p);
    else if (t < AT.apiEnd) { r.aout.at(roll(seg(t, AT.tray, AT.apiEnd)), p); this.settle(t, AT.tray, p, 0.07); }
    else if (t < AT.seal) this.fall(r.aout.at(1, a), r.sin.at(0, b), seg(t, AT.apiEnd, AT.seal), p);
    else if (t < AT.lip) { r.sin.at(roll(seg(t, AT.seal, AT.lip)), p); this.settle(t, AT.seal, p); }
    else if (t < AT.cup) { const k = seg(t, AT.lip, AT.cup); r.sin.at(1, a); p.lerpVectors(a, CUP, k); p.y = a.y + (CUP.y - a.y) * k * k + Math.sin(k * Math.PI) * 0.05; }
    else if (t < AT.up) p.copy(CUP);
    else if (t < AT.out) { r.sout.at(0, b); const k = io(seg(t, AT.up + 0.15, AT.out)); p.set(CUP.x + (b.x - CUP.x) * io(seg(k, 0.6, 1)), CUP.y + (b.y - CUP.y) * io(seg(k, 0, 0.75)), LANE); }
    else if (t < AT.exit) r.sout.at(roll(seg(t, AT.out, AT.exit)), p);
    else if (t < AT.land) this.fall(r.sout.at(1, a), r.din.at(0, b), seg(t, AT.exit, AT.land), p);
    else if (t < AT.slot) { r.din.at(roll(seg(t, AT.land, AT.slot)), p); this.settle(t, AT.land, p, 0.16); }
    else { const k = seg(t, AT.slot, AT.stored); p.lerpVectors(r.din.at(1, a), this.pocket, k); p.y = a.y + (this.pocket.y - a.y) * k * k; }
    o.spin = -p.x / o.r; return o;
  }
  /** What the parts are doing because of a message at time t. All of these are 0 at rest. */
  pin(i: number, t: number): number { const a = AT.pins[i]; return t < a + 0.12 || t > a + 1.1 ? 0 : t < a + 0.4 ? back(seg(t, a + 0.12, a + 0.4)) : 1 - io(seg(t, a + 0.8, a + 1.1)); }
  /** 1 when the stamp is touching the message. */
  stamp(t: number): number { return t < AT.stamp ? 0 : t < AT.stamp + 0.25 ? seg(t, AT.stamp, AT.stamp + 0.22) ** 2.4 : 1 - io(seg(t, AT.stamp + 0.3, AT.stamped)); }
  /** 1 when the gate over the last rail is open. */
  gate(t: number): number { return pulse(t, AT.land + 0.15, AT.land + 0.42, AT.slot + 0.1, AT.slot + 0.4); }
  /** 1 when the upper shell meets the lower one. */
  ram(t: number): number { return t < AT.up ? seg(t, AT.cup + 0.06, AT.down) ** 2.4 : 1 - io(seg(t, AT.up, AT.up + 0.45)); }
}

/**
 * A message with somewhere to be. The page sets the destination; the ball gets there on its own clock, speeding up and
 * slowing down like something with weight, so it never jumps and never freezes halfway.
 */
export class Trip {
  t = 0; private v = 0;
  jump(t: number): void { this.t = t; this.v = 0; }
  step(dt: number, to: number): number {
    const d = to - this.t, far = Math.abs(d), top = far > 4 ? 3 : 1 + 0.5 * Math.max(0, far - 1), want = Math.sign(d) * Math.min(top, Math.sqrt(2 * 3.2 * far));
    this.v += clamp(want - this.v, -6 * dt, 6 * dt); const next = this.t + this.v * dt;
    if (far < 0.004 || (to - next) * d < 0) { this.t = to; this.v = 0; } else this.t = next;
    return this.t;
  }
}

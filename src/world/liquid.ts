/**
 * How a drop of liquid glass moves. Ported from Asweare's Flutter code (liquid_motion.dart), with the
 * same spring numbers: each edge is a spring on the same target, and a third spring is how much glass there is. The
 * edge it's heading for gets there first and the other is drawn after it, so it runs out long and gathers itself up.
 */
type Spring = readonly [period: number, damping: number];
const AHEAD: Spring = [0.27, 0.86], BEHIND: Spring = [0.43, 0.74], AHEAD_HELD: Spring = [0.1, 1], BEHIND_HELD: Spring = [0.26, 0.86], RISE: Spring = [0.24, 0.66], MELT: Spring = [0.4, 1];
const push = (x: number, v: number, to: number, [period, damping]: Spring, dt: number): number => { const w = 2 * Math.PI / period; return (-w * w * (x - to) - 2 * damping * w * v) * dt; };

export class LiquidMotion {
  aim: number; start: number; end: number; lift = 0; private vs = 0; private ve = 0; private vl = 0; private held = false; private lifting = false; still = true;
  constructor(at = 0) { this.aim = this.start = this.end = at; }
  jump(at: number): void { this.aim = this.start = this.end = at; this.vs = this.ve = this.vl = this.lift = 0; this.held = this.lifting = false; this.still = true; }
  /** Sent there by itself: glass on the way, flat once it has landed. */
  fly(at: number): void { if (at === this.aim && !this.held) return; this.aim = at; this.held = false; this.lifting = true; this.still = false; }
  /** Under a finger. */
  hold(at: number): void { this.aim = at; this.held = this.lifting = true; this.still = false; }
  release(at = this.aim): void { this.aim = at; this.held = false; this.still = false; }
  private near(by: number): boolean { return Math.abs(this.start - this.aim) < by && Math.abs(this.end - this.aim) < by; }
  tick(seconds: number): void {
    if (this.still) return; let left = Math.min(seconds, 0.05);
    while (left > 0) {
      const dt = Math.min(left, 1 / 400), a = this.held ? AHEAD_HELD : AHEAD, b = this.held ? BEHIND_HELD : BEHIND; left -= dt;
      this.vs += push(this.start, this.vs, this.aim, this.aim < this.start ? a : b, dt); this.start += this.vs * dt;
      this.ve += push(this.end, this.ve, this.aim, this.aim > this.end ? a : b, dt); this.end += this.ve * dt;
      if (this.lifting && !this.held && this.lift > 0.82 && this.near(0.09)) this.lifting = false;
      this.vl += push(this.lift, this.vl, this.lifting ? 1 : 0, this.lifting ? RISE : MELT, dt); this.lift += this.vl * dt;
    }
    if (!this.lifting && Math.abs(this.lift) < 0.004 && Math.abs(this.vl) < 0.05 && this.near(0.0015) && Math.abs(this.vs) < 0.02 && Math.abs(this.ve) < 0.02) { this.start = this.end = this.aim; this.vs = this.ve = this.vl = this.lift = 0; this.still = true; }
  }
  /** Longer than it was, it's thinner: there is only so much of it. */
  shape(restW: number, restH: number, growW: number, growH: number, a: number, b: number): { mid: number; w: number; h: number } {
    const raw = b - a, most = raw > 0 ? restW * 0.55 : restW * 0.12, drawn = most * Math.tanh(raw / most), wide = restW + growW * this.lift, w = wide + drawn; return { mid: (a + b) / 2, w, h: (restH + growH * this.lift) * (wide / w) ** 0.42 };
  }
}

/** A plain spring for everything else that moves. */
export class Spring1 { v = 0; constructor(public x = 0, private k = 9, private z = 0.82) {} to(want: number, dt: number): number { let left = Math.min(dt, 0.05); while (left > 0) { const h = Math.min(left, 1 / 120); left -= h; this.v += ((want - this.x) * this.k * this.k - 2 * this.z * this.k * this.v) * h; this.x += this.v * h; } return this.x; } jump(x: number): void { this.x = x; this.v = 0; } }

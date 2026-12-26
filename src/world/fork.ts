import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from './floors';
import { FRONT } from './fx';
import { back, clamp, io, lerp, R } from './journey';
import { lamp, printed, solid, worn, Y } from './light';
import { slab } from './phone';

/**
 * A decision Aakash really made, built both ways. One request rests in a cradle in front of V. Tip it left and V only
 * answers. Tip it right and it has to go through the tool. Both results stay up, side by side.
 *
 * Rails behave like real ones: a rail that's used is polished bright by what runs on it, and one nobody uses tarnishes.
 */
export type Way = 'a' | 'b';
/** Reminders that were really saved, out of 18. tooling/acceptance/REPORT.md in the Asweare repo, group remind-soon. */
export const SAVED: Record<Way, number> = { a: 4, b: 15 };
const TESTS = 18, Z = 2.75, V0 = Y.v, E0 = Y.evals;

/** Gravity, gentler than the real thing so the eye can follow, and what a rolling ball keeps of it: 5/7. */
const G = 10.5, ROLL = 5 / 7, DRAG = 0.42, TOP = 4.6;
/** The cradle: half its length, how much it dips in the middle, and how far it tips. */
const HALF = 0.62, DIP = 0.12, TIP = 0.62, PIVOT = new THREE.Vector3(1.2, V0 + 2.02, Z);

type P3 = [number, number, number];
const LINE: Record<'in' | Way, P3[]> = {
  in: [[-4.8, V0 + 3.28, Z], [-3, V0 + 3.05, Z], [-1, V0 + 2.78, Z], [0.4, V0 + 2.58, Z], [0.98, V0 + 2.48, Z]],
  a: [[0.42, V0 + 1.58, Z], [0.0, V0 + 1.46, Z - 0.02], [-0.42, V0 + 1.2, Z - 0.18], [-0.68, V0 + 0.86, Z - 0.5], [-0.78, V0 + 0.6, Z - 0.85]],
  b: [[1.98, V0 + 1.58, Z], [2.5, V0 + 1.42, Z], [3.1, V0 + 1.16, Z], [3.52, V0 + 0.74, Z], [3.5, V0 + 0.3, Z], [3.05, V0 + 0.02, Z], [2.3, V0 - 0.2, Z], [1.6, V0 - 0.4, Z - 0.04], [1.22, V0 - 0.58, Z - 0.16]],
};
/** The boards overhang the eval floor a little, in front of its tray. */
const BZ = 2.46, BY = E0 + 0.96, FUNNEL = new THREE.Vector3(1.2, BY + 1.04, BZ), BOARD: Record<Way, number> = { a: -1.75, b: 1.75 };

/** A line a ball rolls along, measured in real length so speed means speed. */
class Line {
  readonly curve: THREE.CatmullRomCurve3; readonly length: number; private q = new THREE.Vector3();
  constructor(pts: P3[]) { this.curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); this.curve.arcLengthDivisions = 160; this.length = this.curve.getLength(); }
  at(s: number, out: THREE.Vector3): THREE.Vector3 { return this.curve.getPointAt(clamp(s / this.length), out); }
  /** How steeply it falls here: 0 flat, 1 straight down. */
  slope(s: number): number { return -this.curve.getTangentAt(clamp(s / this.length), this.q).y; }
}
/** Two rods and their ties under a line, the way every other rail in the tower is made. u runs along the rail. */
function rods(line: { curve: THREE.Curve<THREE.Vector3> }, n: number): THREE.BufferGeometry {
  const gauge = 0.15, rr = 0.045, drop = Math.sqrt((R + rr) ** 2 - gauge ** 2), up = new THREE.Vector3(0, 1, 0), A: THREE.Vector3[] = [], B: THREE.Vector3[] = [], parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i <= n; i++) { const p = line.curve.getPointAt(i / n), t = line.curve.getTangentAt(i / n), s = t.clone().cross(up).normalize(), d = s.clone().cross(t).normalize(); A.push(p.clone().addScaledVector(s, gauge).addScaledVector(d, -drop)); B.push(p.clone().addScaledVector(s, -gauge).addScaledVector(d, -drop)); }
  const flat = (g: THREE.BufferGeometry, u: number): THREE.BufferGeometry => { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, u); return g; };
  for (const L of [A, B]) { parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), n * 2, rr, 8)); for (const [i, u] of [[0, 0], [n, 1]]) { const e = new THREE.SphereGeometry(rr * 1.35, 12, 8); e.translate(L[i].x, L[i].y, L[i].z); parts.push(flat(e, u)); } }
  for (let i = 3; i < n - 1; i += 5) { const m = A[i].clone().add(B[i]).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.09, 0)), a = A[i].clone().sub(B[i]).multiplyScalar(0.22); parts.push(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A[i], m.clone().add(a), m.clone().sub(a), B[i]]), 6, 0.024, 5), i / n)); }
  return mergeGeometries(parts)!;
}
/** A plate with real holes through it, so the light and the dark in them are real too. */
function board(w: number, h: number, holes: Array<[number, number]>, r: number): THREE.BufferGeometry {
  const s = new THREE.Shape(), x = w / 2 - 0.03, y = h / 2 - 0.03, c = 0.2; s.moveTo(-x + c, -y).lineTo(x - c, -y).absarc(x - c, -y + c, c, -Math.PI / 2, 0, false).lineTo(x, y - c).absarc(x - c, y - c, c, 0, Math.PI / 2, false).lineTo(-x + c, y).absarc(-x + c, y - c, c, Math.PI / 2, Math.PI, false).lineTo(-x, -y + c).absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5, false);
  for (const [hx, hy] of holes) { const p = new THREE.Path(); p.absarc(hx, hy, r + 0.03, 0, Math.PI * 2, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -0.09); return g;
}

type Leg = 'in' | 'fall' | 'rest' | Way | 'gone'; type Leg3 = 'in' | Way;
export class Fork {
  readonly root = new THREE.Group(); /** invisible, for pointing at: the left and right half of the cradle */ readonly halves: THREE.Mesh[] = [];
  /** the cradle has just been tipped */ onSend: (w: Way) => void = () => {}; /** V says it did something */ onClaim: () => void = () => {}; /** one side has run and its board is up */ onDone: (w: Way) => void = () => {};
  /** what the score gauge should read */ share = 0; private speed = 0; private tail: THREE.Vector3[] = []; readonly ball = new THREE.Vector3();
  /** the ball is on its way somewhere */ get busy(): boolean { return this.doing !== null || this.plan.length > 0; }
  private line = { in: new Line(LINE.in), a: new Line(LINE.a), b: new Line(LINE.b) }; private rail = {} as Record<Leg3, THREE.ShaderMaterial>; private len: Record<Leg3, number> = { in: 1, a: 0, b: 0 }; private last: Way = 'b'; private cradle = new THREE.Group(); private ram = new THREE.Group(); private bubble: THREE.Mesh; private light: THREE.ShaderMaterial;
  private leg: Leg = 'gone'; private s = 0; private v = 0; private spin = 0; private t = 0; private from = new THREE.Vector3(); private to = new THREE.Vector3(); private next: Leg = 'rest'; private T = 0.2;
  private lean = 0; private leanV = 0; private want = 0; private hit = 0; private struck = false; private said = 0; private saying = 0; private plan: Way[] = []; private doing: Way | null = null; private filling: { w: Way; t: number } | null = null;
  private count: Record<Way, number> = { a: 0, b: 0 }; private pop: Record<Way, number[]> = { a: [], b: [] }; private holes: Array<[number, number]> = []; private age: Record<Way, number> = { a: 0.55, b: 0.55 }; private front: Record<Way, number> = { a: 0, b: 0 }; private out = 1; private away = true; private p = new THREE.Vector3(); private q = new THREE.Vector3();

  constructor(private k: Kit) {
    const add = (g: THREE.BufferGeometry, m: THREE.Material, at: P3 = [0, 0, 0], to: THREE.Object3D = this.root): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(...at); to.add(o); return o; };
    // whatever stands still is gathered by material and drawn in one go
    const still = new Map<THREE.Material, THREE.BufferGeometry[]>(), fix = (g: THREE.BufferGeometry, m: THREE.Material, at: P3 = [0, 0, 0]): void => { const c = g.index ? g.toNonIndexed() : g.clone(); c.translate(...at); still.set(m, [...(still.get(m) ?? []), c]); };
    const rod = (a: P3, b: P3, r = 0.045, m: THREE.Material = steel): void => fix(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, 12), m);
    const steel = solid(11), brass = solid(12), wine = solid(5), green = solid(3), cream = solid(0), dark = solid(6);
    // only the rail in use is out. The others draw back into where they start, or they'd all cross in front of V
    const hang: Record<Leg3, Array<[P3, number]>> = { in: [[[-1.35, V0 + 2.58, Z], 0.6]], a: [], b: [[[2.5, V0 + 1.18, Z], 0.16], [[3.3, V0 - 0.08, Z], 0.55]] };
    for (const w of ['in', 'a', 'b'] as const) {
      const parts = [rods(this.line[w], w === 'a' ? 18 : 40)], at = (g: THREE.BufferGeometry, u: number): void => { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, u); parts.push(g); };
      for (const [[x, y, z], u] of hang[w]) { const end = y > V0 + 2 ? V0 + 3.42 : V0 - 0.2; at(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x, y, z), new THREE.Vector3(x, end, 2.2)), 1, 0.035, 12), u); }
      this.rail[w] = worn(); this.rail[w].uniforms.uAge.value = 0; add(mergeGeometries(parts)!, this.rail[w]);
    }

    // the cradle hangs from the floor above
    const dip = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const x = lerp(-HALF, HALF, i / 8); return new THREE.Vector3(x, DIP * (x / HALF) ** 2, 0); })); add(rods({ curve: dip }, 14), brass, [0, 0, 0], this.cradle); this.cradle.position.copy(PIVOT); this.root.add(this.cradle);
    const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.42, 28); hub.rotateX(Math.PI / 2); add(hub, brass, [0, -0.32, -0.1], this.cradle); add(slab(0.09, 0.2, 0.04, 0.3, 0.02), brass, [0, -0.22, 0], this.cradle);
    fix(slab(0.62, 0.36, 0.08, 0.5, 0.05), wine, [PIVOT.x, V0 + 3.42, 2.3]); rod([PIVOT.x, V0 + 3.3, Z - 0.42], [PIVOT.x, PIVOT.y - 0.32, Z - 0.42], 0.055); rod([PIVOT.x, PIVOT.y - 0.32, Z - 0.44], [PIVOT.x, PIVOT.y - 0.32, Z - 0.1], 0.055, brass);
    for (const x of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.8)); m.visible = false; m.position.set(PIVOT.x + x * 0.58, PIVOT.y, Z); this.root.add(m); this.halves.push(m); }

    // the tool: the only thing here that can change the database
    const tx = 2.3, ty = V0 + 0.74; fix(slab(1.62, 0.44, 0.12, 0.62, 0.06), green, [tx, ty, Z]); const name = k.sign('change_tasks', 1.36, 0.27, '', '#fff'); name.position.set(tx, ty, Z + 0.32); this.root.add(name);
    for (const x of [-0.68, 0.68]) rod([tx + x, ty, Z - 0.34], [tx + x, V0 - 0.1, 2.12], 0.045, brass);
    const shaft = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 24), pad = new THREE.CylinderGeometry(0.2, 0.24, 0.12, 32); add(shaft, steel, [0, 0.16, 0], this.ram); add(pad, wine, [0, -0.1, 0], this.ram); this.ram.position.set(tx, ty - 0.24, Z); this.root.add(this.ram);
    this.light = lamp('#ffb03a', 0.15); add(new THREE.SphereGeometry(0.06, 18, 12), this.light, [tx + 0.64, ty + 0.1, Z + 0.31]);

    // the two boards, standing on the eval floor
    for (let i = 0; i < TESTS; i++) this.holes.push([-1.15 + (i % 6) * 0.46, 0.47 - Math.floor(i / 6) * 0.47]);
    const plate = board(3.0, 1.58, this.holes, 0.17); for (const w of ['a', 'b'] as const) { fix(plate, cream, [BOARD[w], BY, BZ]); fix(new THREE.PlaneGeometry(2.8, 1.4), dark, [BOARD[w], BY, BZ - 0.13]); for (const x of w === 'a' ? [-0.1, 1.1] : [-1.1, 1.1]) fix(slab(0.34, 0.16, 0.04, 0.7, 0.03), wine, [BOARD[w] + x, E0 + 0.09, BZ - 0.22]); }
    const cone = new THREE.CylinderGeometry(0.42, 0.22, 0.3, 36, 1, true); const cm = solid(12); cm.side = THREE.DoubleSide; add(cone, cm, [FUNNEL.x, FUNNEL.y - 0.06, FUNNEL.z]);

    for (const [m, g] of still) add(mergeGeometries(g)!, m);

    // what V says
    const c = document.createElement('canvas'); c.width = 1024; c.height = 352; const g = c.getContext('2d')!; g.fillStyle = '#fbf8f1'; g.beginPath(); g.roundRect(4, 4, 1016, 250, 96); g.fill(); g.beginPath(); g.moveTo(150, 230); g.quadraticCurveTo(150, 310, 84, 348); g.quadraticCurveTo(230, 330, 270, 240); g.fill(); g.fillStyle = '#17181d'; g.font = '680 98px "Hubot Sans Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('I’ve set a reminder.', 512, 132);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const bm = printed(tex); bm.uniforms.uGlow.value = 0.45; const bg = new THREE.PlaneGeometry(2.1, 0.722); bg.translate(0.8, 0.36, 0); this.bubble = add(bg, bm, [-2.15, V0 + 2.36, Z + 0.35]); this.bubble.visible = false; this.root.visible = false;
  }

  /** Starts over from an empty pair of boards. */
  reset(): void { this.plan = []; this.doing = this.filling = null; this.count = { a: 0, b: 0 }; this.pop = { a: [], b: [] }; this.age = { a: 0.55, b: 0.55 }; this.front = { a: 0, b: 0 }; this.share = 0; this.saying = this.said = 0; this.want = 0; this.enter(); }
  private enter(): void { this.leg = 'in'; this.s = this.line.in.length * 0.45; this.v = 0.6; }
  /** Send it one way, or down both in the order he really tried them. */
  send(ways: Way[]): void {
    this.filling = null; this.doing = null; this.saying = 0; this.want = 0; this.plan = [...ways]; for (const w of ways) { this.count[w] = 0; this.pop[w] = []; } if (this.leg !== 'rest' && this.leg !== 'in') this.drop();
  }
  /** Straight to the answer, with nothing moving. */
  show(ways: Way[]): void { this.reset(); for (const w of ways) { this.count[w] = SAVED[w]; this.pop[w] = Array(SAVED[w]).fill(1); this.share = SAVED[w] / TESTS; } }
  private drop(): void { this.from.copy(PIVOT).y += 0.75; this.fall(this.from, PIVOT, 'rest'); this.want = 0; }
  private fall(a: THREE.Vector3, b: THREE.Vector3, next: Leg): void { this.from.copy(a); this.to.copy(b); this.next = next; this.t = 0; this.leg = 'fall'; this.T = clamp(Math.sqrt(2 * Math.max(0.02, a.y - b.y) / G), 0.1, 0.6); }

  /** on: whether anybody is here to see it. */
  step(dt: number, on: boolean): void {
    if (on && this.away) { this.away = false; if (!this.count.a && !this.count.b && !this.plan.length) this.reset(); } if (!on && this.out > 0.99) { this.away = true; this.root.visible = false; return; }
    this.out += ((on ? 0 : 1) - this.out) * (1 - Math.exp(-dt * (on ? 5 : 9))); this.root.visible = true; this.root.position.x = this.out * 11;
    // small fixed steps, so it rolls the same on every screen
    for (let left = Math.min(dt, 0.05); left > 1e-6; left -= 1 / 240) this.tick(Math.min(left, 1 / 240));

    this.cradle.rotation.z = -this.lean; this.hit = Math.max(0, this.hit - dt * 3.2); const down = this.hit > 0.7 ? 1 - (this.hit - 0.7) / 0.3 : io(this.hit / 0.7); this.ram.position.y = V0 + 0.5 - down * 0.32; this.light.uniforms.uOn.value = 0.15 + this.hit * 1.4; (this.light.uniforms.uC.value as THREE.Color).set(this.hit > 0 ? '#5dffa0' : '#ffb03a');
    this.said += ((this.saying > 0 ? 1 : 0) - this.said) * (1 - Math.exp(-dt * 12)); this.bubble.visible = this.said > 0.03; this.bubble.scale.setScalar(Math.max(0.01, back(clamp(this.said))));
    for (const w of ['a', 'b'] as const) {   // the rail in use is polished by the ball; the other one is left to the air
      const used = this.doing === w || this.filling?.w === w; if (used) this.last = w; if (!used && this.doing) this.age[w] = Math.min(1, this.age[w] + dt * 0.34); if (!used && this.front[w] >= 1) { this.front[w] = 0; this.age[w] = 0.02; } this.rail[w].uniforms.uAge.value = this.age[w]; this.rail[w].uniforms.uFront.value = this.front[w];
      this.pop[w].forEach((x, i) => { const e = this.pop[w][i] = Math.min(1, x + dt * 4.5); this.p.set(BOARD[w] + this.holes[i][0] + this.root.position.x, BY + this.holes[i][1], BZ - 0.01); this.k.put(this.p, 0.17 * back(e), 4, i * 1.7, 0, false); });
    }
    for (const w of ['in', 'a', 'b'] as const) { const out = w === 'in' ? this.leg === 'in' : this.last === w && this.leg !== 'in'; this.len[w] = clamp(this.len[w] + dt * (out ? 4.5 : -2.6)); this.rail[w].uniforms.uLen.value = this.len[w] >= 1 ? 2 : io(this.len[w]) - 0.001; }
    if (this.leg === 'gone') { this.speed = 0; this.tail = []; return; } this.p.copy(this.ball).x += this.root.position.x; this.k.put(this.p, R, 4, this.spin); this.tail.unshift(this.p.clone()); if (this.tail.length > 26) this.tail.pop(); { const step = Math.max(dt, 0.004); this.k.fx.trail((ago, out) => { const i = Math.round(ago / step); if (!this.tail[i]) return false; out.copy(this.tail[i]); return true; }, R * 0.9, clamp(this.speed / 1.8)); }
  }

  private tick(h: number): void {
    // the cradle is a spring with a bit of wobble left in it
    this.leanV += ((this.want - this.lean) * 190 - this.leanV * 11) * h; this.lean += this.leanV * h; if (this.saying > 0) this.saying -= h;
    if (this.leg === 'fall') {
      this.t += h; const k = Math.min(1, this.t / this.T); this.ball.lerpVectors(this.from, this.to, k); this.ball.y = this.from.y + (this.to.y - this.from.y) * k * k; if (k < 1) return;
      if (this.next === 'gone') { this.leg = 'gone'; this.filling = { w: 'b', t: 0 }; return; } this.leg = this.next; if (this.leg === 'rest') { this.s = 0; this.v = 0.5; } else { this.s = 0; this.v = Math.max(0.7, Math.abs(this.v) * 0.7); } this.k.fx.hit(this.q.copy(this.ball).setY(this.ball.y - R), 'steel', 0.45);
    } else if (this.leg === 'in') {
      this.roll(this.line.in, h); if (this.s >= this.line.in.length) this.fall(this.ball, PIVOT, 'rest');
    } else if (this.leg === 'rest') {
      const dy = 2 * DIP * this.s / HALF ** 2; this.v += (-ROLL * G * Math.sin(Math.atan(dy) - this.lean) - this.v * 2.2 * (this.want ? 0.2 : 1)) * h; this.s += this.v * h; this.spin -= this.v * h / R; this.speed = Math.abs(this.v) * 0.3;
      const c = Math.cos(this.lean), n = Math.sin(this.lean), y = DIP * (this.s / HALF) ** 2; this.ball.set(PIVOT.x + this.s * c + y * n, PIVOT.y - this.s * n + y * c, Z);
      if (!this.want && this.plan.length && this.saying <= 0) { this.doing = this.plan.shift()!; this.want = this.doing === 'a' ? -TIP : TIP; this.struck = false; this.onSend(this.doing); }
      if (Math.abs(this.s) > HALF) { const w: Way = this.s < 0 ? 'a' : 'b'; this.fall(this.ball, this.line[w].at(0, this.q), w); }
    } else if (this.leg === 'a' || this.leg === 'b') {
      const w = this.leg, L = this.line[w]; this.roll(L, h); this.front[w] = Math.max(this.front[w], this.s / L.length); if (this.want && this.s > 0.4) this.want = 0;
      if (w === 'b' && !this.struck && this.ball.x < 2.62 && this.ball.y < V0) { this.struck = true; this.hit = 1; this.v *= 0.35; this.q.set(2.3, V0 + 0.12, Z); this.k.fx.hit(this.q, 'good', 1.1); this.k.fx.wave(this.q.set(2.3, V0 + 0.74, Z + 0.35), 1.2, 'good', 2); }
      if (this.s >= L.length) { this.front[w] = 1.01; if (w === 'b') this.fall(this.ball, FUNNEL, 'gone'); else if (this.v > 0.9) { this.v *= -0.3; this.s = L.length - 0.001; } else if (!this.filling) { this.v = 0; this.speed = 0; this.s = L.length; this.saying = 2.6; this.onClaim(); this.filling = { w: 'a', t: -1.15 }; } else this.v = 0; }
    }
    const F = this.filling; if (!F) return; F.t += h;   // after a claim, nothing happens for a moment. That's the point.
    if (F.t > 0) this.share += (SAVED[F.w] / TESTS - this.share) * 4 * h; while (this.count[F.w] < SAVED[F.w] && F.t > this.count[F.w] * 0.075) { this.pop[F.w].push(0); const h_ = this.holes[this.count[F.w]++]; this.k.fx.ring(this.q.set(BOARD[F.w] + h_[0], BY + h_[1], BZ + 0.12), 0.42, F.w === 'b' ? 'good' : 'hot', FRONT, 0.45, 0.9); }
    if (this.count[F.w] === SAVED[F.w] && F.t > SAVED[F.w] * 0.075 + 0.45) { this.share = SAVED[F.w] / TESTS; this.filling = null; const w = F.w; this.doing = null; this.saying = Math.min(this.saying, 0.9); this.drop(); this.onDone(w); }
  }
  private roll(L: Line, h: number): void { this.v = clamp(this.v + (ROLL * G * L.slope(this.s) - DRAG * this.v) * h, -TOP, TOP); this.s += this.v * h; L.at(this.s, this.ball); this.spin -= this.v * h / R; this.speed = Math.abs(this.v) * 0.55; }
}

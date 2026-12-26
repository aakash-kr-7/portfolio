import * as THREE from 'three';
import { FRONT, UP, type Fx } from './fx';
import { back, clamp, io, lerp, pulse, R, seg } from './journey';
import { lamp, printed, solid, Y } from './light';
import { Spring1 } from './liquid';
import type { Endpoints } from './live';
import { Card, INK, line, MILK, MONO, SANS } from './net';
import { now as page } from './now';
import { slab } from './phone';
import type { Rails, Spots } from './rails';

/** What every floor's machinery is given to work with. */
export interface Kit {
  root: THREE.Group; part: Record<string, THREE.Object3D>; lamps: Record<string, THREE.ShaderMaterial>; spots: Spots; rails: Rails; pivot(id: string): [number, number, number];
  /** Draws one ball this frame. kind: 0 orange, 1 sealed, 2 white, 3 bad. */
  put(p: THREE.Vector3, r: number, kind: number, spin?: number, hot?: number, shadow?: boolean): void;
  sign(text: string, w: number, h: number, bg: string, ink: string): THREE.Mesh; /** rings, sparks, dust and light */ fx: Fx;
}
const v = new THREE.Vector3(), w = new THREE.Vector3(), GOOD = '#5dffa0', BAD = '#ff3b30', WARM = '#ffb03a';
const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const color = (m: THREE.ShaderMaterial, c: string): void => { (m.uniforms.uC.value as THREE.Color).set(c); };
/** How far something tips when what it stands on moves off, k from 0 to 1, and stops, with q seconds since. */
const tip = (k: number, q: number): number => (k < 1 ? Math.sin(k * Math.PI * 2) * 0.05 : -0.055 * Math.exp(-q * 5) * Math.sin(q * 17));
/** Throws a ball from a to b, up over the top. */
const toss = (a: THREE.Vector3, b: THREE.Vector3, k: number, high: number, out: THREE.Vector3): THREE.Vector3 => { out.lerpVectors(a, b, k); out.y += Math.sin(k * Math.PI) * high; return out; };

/** A repeat of a request that already ran: the turntable knows its number, so it goes back up with the first answer. */
export class Api {
  private seen = -9; private was = false; constructor(private k: Kit, private wall: Endpoints) {}
  /** t is how far a repeat has got, on the same clock as a message, or below 0 for none. */
  repeat(t: number, at: (t: number) => THREE.Vector3, from: number, off: number, now: number): void {
    const told = t > from + 1.35 && t < off + 1.6; if (told && !this.was) this.wall.flare(1); this.was = told; if (told) this.seen = now; this.wall.tell(now - this.seen < 1.1 ? 1 : 0); if (t < from) return;
    if (t < off) { this.k.put(at(t), R, 0, -v.x / R); return; }
    const [x, y, z] = this.k.spots.ret; w.set(x, y, z); const hop = seg(t, off, off + 0.4), up = seg(t, off + 0.4, off + 1.25); v.copy(at(off)); toss(v, w, hop, 0.55, v); v.y += up * up * 2.2; if (up < 1) this.k.put(v, R * (1 - 0.3 * hop), 0, hop * -6, up * 0.8);
  }
}

const CARDS = ['remind me to stretch in 2 minutes', 'move the dentist to thursday', 'add buy milk tomorrow at 5pm', 'cancel the CEO meeting', 'when did I last do laundry?', 'snooze it another 5'];
/** Test cards run past a lens. What the database says decides, not what the agent says. */
export class Evals {
  private cards: Array<{ m: THREE.Mesh; badge: THREE.ShaderMaterial; dot: THREE.Mesh }> = []; private clock = 0; score = 0.8; private flash = 0; private hand = new Spring1(0, 11, 0.34);
  constructor(private k: Kit) {
    CARDS.forEach((s) => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#1c5244'; g.fillRect(0, 0, 384, 40); g.fillStyle = '#17181d'; g.font = '680 47px "Hubot Sans Variable", sans-serif'; g.textBaseline = 'top';
      let line = '', y = 62; for (const word of s.split(' ')) { const n = line ? `${line} ${word}` : word; if (g.measureText(n).width > 336) { g.fillText(line, 24, y); y += 54; line = word; } else line = n; } g.fillText(line, 24, y);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const box = slab(0.9, 0.6, 0.05, 0.04, 0.012), uv = box.getAttribute('uv'), p = box.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.9 + 0.5, p.getY(i) / 0.6 + 0.5);
      const mat = printed(t); mat.uniforms.uGlow.value = 0.12; const m = new THREE.Mesh(box, mat), badge = lamp(GOOD, 0.7), dot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), badge); dot.position.set(0.38, 0.24, 0.03); m.add(dot); k.root.add(m); this.cards.push({ m, badge, dot });
    });
  }
  step(dt: number, share: number, speed: number): void {
    const du = dt * 0.115 * speed, fx = this.k.fx; this.clock += du; this.score += (share - this.score) * (1 - Math.exp(-dt * 1.8)); const [bz, by] = [-this.k.spots.belt[0], this.k.spots.belt[1]], [lx] = this.k.spots.lens, n = this.cards.length; let light = 0, verdict = true;
    this.cards.forEach(({ m, badge, dot }, i) => {
      const c = this.clock + i / n, u = c % 1, ok = hash(Math.floor(c) * 7 + i * 3) < share, on = io(seg(u, 0, 0.05)); let x: number, y = by + 0.31, z = bz, tip = 0, size = on;
      if (u < 0.4) x = lerp(-2.95, lx, u / 0.4); else if (u < 0.5) { x = lx; light = Math.max(light, pulse(u, 0.4, 0.42, 0.48, 0.5)); verdict = ok; }
      else if (ok) { x = lerp(lx, 1.55, seg(u, 0.5, 0.84)); const h = seg(u, 0.84, 0.95); x = lerp(x, 2.0, h); z = lerp(bz, 0.15, h); y += Math.sin(h * Math.PI) * 0.35 - h * 0.02; size *= 1 - io(seg(u, 0.95, 1)); }
      else { x = lerp(lx, 0.75, seg(u, 0.5, 0.72)); const f = seg(u, 0.72, 0.84); z = lerp(bz, 1.62, f); y += Math.sin(f * Math.PI) * 0.3 - f * f * 0.62; tip = f * 1.35; size *= 1 - io(seg(u, 0.94, 1)); }
      const at = (a: number): boolean => u >= a && u - du < a; if (at(0.42)) { v.set(lx, by + 0.66, 1.5); fx.ring(v, 0.95, ok ? 'good' : 'bad', FRONT, 0.5, 0.9); fx.flash(v, ok ? 'good' : 'bad', 0.8, 0.35); } if (!ok && at(0.835)) { v.set(0.75, Y.evals + 0.3, 1.62); fx.hit(v, 'stone', 0.7); fx.flash(v, 'bad', 0.7, 0.3); } if (ok && at(0.945)) { v.set(2.0, Y.evals + 0.4, 0.3); fx.ring(v, 0.7, 'good', UP, 0.5, 0.9); fx.spark(v, 4, 1.8, 'good'); }
      m.position.set(x, y, z); m.rotation.set(tip, 0, 0); m.scale.setScalar(Math.max(0.001, size)); dot.visible = u > 0.45; color(badge, ok ? GOOD : BAD);
    });
    this.flash += (light - this.flash) * Math.min(1, dt * 14); const L = this.k.lamps.lamp_eval; L.uniforms.uOn.value = 0.15 + this.flash * 1.5; color(L, light ? (verdict ? GOOD : BAD) : WARM);
    this.k.part.needle.rotation.z = this.hand.to((0.5 - this.score) * 4.19 + this.flash * (verdict ? -0.05 : 0.09), dt);
  }
}

/** Three queues. A job gets three tries, then it goes in the tray for a person to look at. */
export class Queues {
  private clock = 0; private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(private k: Kit) {}
  step(dt: number, stuck: boolean): void {
    const fx = this.k.fx; this.clock += dt; const { a, b } = this, top = [0.34, 0.72, 1.05], sx = [0.82, 1.62, 2.16];
    this.k.spots.queues.forEach(([x, y, z], q) => {
      const T = 2.4, c = this.clock / T + q * 0.37, n = Math.floor(c), u = c - n, bad = hash(n * 5 + q) < (stuck && q === 1 ? 1 : 0.16), waiting = 3 + (hash(n + q * 9) > 0.5 ? 1 : 0);
      for (let i = 0; i < waiting; i++) { const drop = i === 0 && u < 0.2 ? 0 : 1; a.set(x, y - 0.03 + (i + (drop ? 1 - io(seg(u, 0.2, 0.42)) : 0)) * 0.4, z); this.k.put(a, 0.19 * (i === waiting - 1 ? back(seg(u, 0.3, 0.6)) : 1), 2, 0, 0, false); }
      const du = dt / T, at = (q_: number): boolean => u >= q_ && u - du < q_; if (u < 0.2) return; a.set(x, y - 0.05, z + 0.1); b.set(sx[q], Y.queue + top[q] + 0.19, -0.1); const f = seg(u, 0.2, 0.36), kind = bad ? 3 : 0; if (at(0.36)) { v.copy(b).y -= 0.18; fx.ring(v, 0.55, bad ? 'bad' : 'stone', UP, 0.4, 0.9); fx.dust(v, 3, 0.35, 0.6); } if (!bad && at(0.5)) { fx.wave(b, 0.6, 'hot', 1); fx.flash(b, 'hot', 0.6, 0.3); } if (bad) { for (const g of [0.48, 0.6, 0.72]) if (at(g)) { v.copy(b).y -= 0.18; fx.ring(v, 0.5, 'bad', UP, 0.35, 0.8); fx.spark(v, 3, 1.6, 'bad'); } if (at(0.88)) { const [dx, dy, dz] = this.k.spots.dead; v.set(dx + (q - 1) * 0.36, dy, dz); fx.hit(v, 'bad', 0.6); } }
      if (f < 1) { toss(a, b, f, 0.25, v); this.k.put(v, 0.19, kind, f * -5); return; }
      if (!bad) { this.k.put(b, 0.19 * (1 - io(seg(u, 0.44, 0.56))), 0, 0, seg(u, 0.4, 0.56) * 0.9); return; }
      const h = seg(u, 0.36, 0.72) * 3; if (h < 3) { v.copy(b); v.y += Math.abs(Math.sin(h * Math.PI)) * 0.34; this.k.put(v, 0.19, 3, h * 2); return; }
      const [dx, dy, dz] = this.k.spots.dead, g = seg(u, 0.72, 0.88); w.set(dx + (q - 1) * 0.36, dy, dz); toss(b, w, g, 0.6, v); this.k.put(v, 0.19 * (1 - io(seg(u, 0.95, 1))), 3, g * -7);
    });
  }
}

/** Every phone with the app open holds a live connection. One ring reaches all of them; one that can't keep up is let go. */
export class Live {
  private t = 9; private screens: Array<{ m: THREE.Mesh; mat: THREE.ShaderMaterial; lit: number; idle: THREE.CanvasTexture; got: THREE.CanvasTexture }> = []; private lag = 0;
  constructor(private k: Kit) {
    const WHO = [['R', '#f4b3b6'], ['K', '#a6cfe6'], ['I', '#f3c04a'], ['D', '#b2dcc6'], ['M', '#c9bff0'], ['Z', '#ff8a5c'], ['A', '#f0cba8']];
    const face = (i: number, on: boolean): THREE.CanvasTexture => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 420; const g = c.getContext('2d')!, [who, tint] = WHO[i], bub = (x: number, y: number, w: number, fill: string, ink: string, lines: number): void => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, 22 + lines * 18, 18); g.fill(); g.fillStyle = ink; for (let l = 0; l < lines; l++) g.fillRect(x + 16, y + 16 + l * 18, (w - 32) * (l === lines - 1 ? 0.6 : 1), 7); };
      g.fillStyle = on ? '#fff6ee' : '#e9e4da'; g.fillRect(0, 0, 200, 420); g.fillStyle = tint; g.fillRect(0, 0, 200, 78); g.fillStyle = '#17181d'; g.beginPath(); g.arc(42, 42, 21, 0, 7); g.fill(); g.fillStyle = tint; g.font = SANS(800, 25); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who, 42, 44); g.fillStyle = '#17181d'; g.fillRect(74, 36, 74, 11);
      const up = on ? 0 : 74; bub(14, 100 + up, 112, '#ffffff', '#b9b4aa', 1); bub(64, 152 + up, 122, '#2b3a40', '#8fa0a6', 2); bub(14, 224 + up, 134, '#ffffff', '#b9b4aa', 1); if (on) bub(14, 280, 168, '#ff5416', '#fff', 2); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(12, 372, 176, 34, 17); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    k.spots.sockets.forEach((_, i) => { const idle = face(i, false), got = face(i, true), mat = printed(idle), m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.05), mat); m.position.z = 0.04; k.part[`sock${i}`].add(m); this.screens.push({ m, mat, lit: 0, idle, got }); });
  }
  ring(): void { this.t = 0; }
  /** away: the phones step back while something else has the floor. cut: the slow one has been let go. */
  step(dt: number, slow: boolean, turnOf: (i: number) => number, away = 0, off = false): void {
    const size = Math.max(0.001, 1 - away) * (1 + 0.24 * this.lag);
    this.t += dt; this.lag += ((slow ? 1 : 0) - this.lag) * Math.min(1, dt * 3);
    this.screens.forEach((s, i) => {
      const cut = i === 5 && slow && off, t = this.t - 0.05 * Math.abs(i - 3), f = seg(t, 0.05, 0.62), L = this.k.lamps[`lamp_sock${i}`];
      const was = t - dt, S0 = this.k.spots.sockets[i]; if (!cut && t >= 0.62 && was < 0.62) { v.set(S0[0], S0[1] + 0.05, S0[2] + 0.12); this.k.fx.ring(v, 0.85, 'hot', FRONT, 0.55, 0.8); this.k.fx.flash(v, 'hot', 0.5, 0.35); } if (cut && t >= 0.38 && was < 0.38) { this.k.rails.w5.at(0.5, v); this.k.fx.hit(v, 'bad', 0.9, FRONT); }
      if (f > 0 && f < (cut ? 0.55 : 1)) { this.k.rails[`w${i}` as 'w0'].at(io(f), v); this.k.put(v, 0.085, 0, 0, 1.2, false); }
      if (cut && t > 0.38 && t < 1.2) { this.k.rails.w5.at(0.5, v); const d = t - 0.38; v.y -= 9 * d * d; v.z += d * 0.6; if (v.y > Y.live + 0.08) this.k.put(v, 0.085, 3, 0, 0, false); }
      const on = !cut && t > 0.62 && t < 2.5 ? 1 : 0; s.lit += (on - s.lit) * Math.min(1, dt * (on ? 16 : 4)); s.mat.uniforms.tMap.value = s.lit > 0.4 ? s.got : s.idle; s.mat.uniforms.uGlow.value = cut ? 0 : 0.42 + s.lit * 0.5; s.mat.uniforms.uBad.value = cut ? 1 : 0;
      L.uniforms.uOn.value = cut ? 0.9 : 0.12 + s.lit; color(L, cut ? BAD : GOOD); const S = this.k.part[`sock${i}`]; S.scale.setScalar(size); L.uniforms.uOn.value *= 1 - away; S.rotation.set(cut ? -0.42 : 0, turnOf(i), 0); S.position.y = this.k.pivot(`sock${i}`)[1] + s.lit * 0.05 * Math.sin(Math.min(1, (t - 0.62) * 3) * Math.PI);
    });
  }
}

/** The architecture as it ran for nine days, standing in front of the host it was folded into. */
export class Cloud {
  private box: Array<{ m: THREE.Mesh; home: THREE.Vector3; kind: 'lb' | 'task' | 'nat'; i: number; on: number; up?: boolean; in?: boolean; lamp?: THREE.ShaderMaterial }> = []; private flow = 0; gone = 0;
  constructor(private k: Kit) {
    const y = Y.cloud, make = (kind: 'lb' | 'task' | 'nat', s: string, i: number, wide: number, h: number, x: number, up: number, paint: number): void => {
      const mat = solid(paint), m = new THREE.Mesh(slab(wide, h, 0.1, 0.8, 0.05), mat), label = k.sign(s, wide * 0.86, h * (kind === 'task' ? 0.3 : 0.56), '', paint === 5 || paint === 3 ? '#fff' : '#17181d'); label.position.set(0, kind === 'task' ? 0.22 : 0, 0.405); m.add(label); m.visible = false; k.root.add(m); const b: (typeof this.box)[number] = { m, home: new THREE.Vector3(x, y + up, 3.5), kind, i, on: 0 };
      if (kind === 'task') { b.lamp = lamp(GOOD, 1); for (let q = 0; q < 3; q++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), q ? solid(6) : b.lamp); d.position.set(-0.38 + q * 0.3, -0.22, 0.405); m.add(d); } }
      this.box.push(b);
    };
    make('lb', 'Load balancer', 0, 5.4, 0.52, 0, 4.25, 4); [-0.8, 0.8, -2.4, 2.4].forEach((x, i) => make('task', 'Fargate task', i, 1.42, 0.98, x, 2.85, 2)); make('nat', 'NAT gateway, zone A', 0, 2.5, 0.42, -1.45, 1.65, 3); make('nat', 'NAT gateway, zone B', 1, 2.5, 0.42, 1.45, 1.65, 3);
  }
  /** up: how much of it is standing. load: 0 quiet, 1 busy. gone: folded away. Everything drops into the server's drawer, the lowest first, small enough to fit by the time it's there. */
  step(dt: number, up: number, load: number, gone: number, now: number): void {
    this.gone = gone; this.flow += dt * (0.5 + load * 1.5); let tasks = 0;
    for (const b of this.box) {
      const want = up > 0 && (b.kind !== 'task' || b.i < 2 || load > (b.i === 2 ? 0.35 : 0.7)) ? 1 : 0; b.on += (want - b.on) * Math.min(1, dt * 5); const a = back(clamp(b.on)), g = clamp((gone - (b.kind === 'lb' ? 0.5 : b.kind === 'task' ? 0.3 + b.i * 0.04 : 0.18 + b.i * 0.04)) / 0.42), e = g * g * (3 - 2 * g); if (g >= 1 && !b.in) { b.in = true; if (b.on > 0.5) { v.set(b.home.x * 0.4 - 0.35, Y.cloud + 1.0, 2.6); this.k.fx.ring(v, 0.7, 'stone', UP, 0.4, 0.7); } } if (g < 0.9) b.in = false; b.m.visible = b.on > 0.02 && g < 1; if (!b.m.visible) continue; if (b.kind === 'task') tasks++;
      b.m.position.copy(b.home); b.m.position.y += (1 - a) * -1.4 + Math.sin(now * 1.3 + b.i * 2) * 0.018 * (1 - e); b.m.position.lerp(v.set(b.home.x * 0.4 - 0.35, Y.cloud + 0.95, 2.6), e); b.m.scale.setScalar(Math.max(0.01, a * (1 - 0.78 * e))); if (b.on > 0.9 && !b.up) { b.up = true; v.copy(b.home).y -= b.kind === 'task' ? 0.5 : 0.24; v.z += 0.3; this.k.fx.ring(v, b.kind === 'lb' ? 2.6 : 1.3, 'stone', UP, 0.5, 0.8); this.k.fx.dust(v, 4, 0.7, 0.9); } if (b.on < 0.3) b.up = false; b.lamp && (b.lamp.uniforms.uOn.value = 0.4 + 0.8 * Number(hash(Math.floor(now * (4 + load * 14)) + b.i * 17) > 0.4));
    }
  }
}

/** What's in each pull request, and the line that's wrong with it: three good ones, a leaked key, a query made from what somebody typed, and a broken test. */
const DIFFS: Array<[file: string, rows: string[], bad: number]> = [
  ['planner.ts', [' if (late) {', '- moveAll(day)', '+ moveAfter(now)', ' }'], -1], ['feed.sql', [' ORDER BY tier,', '- likes DESC', '+ published_at DESC'], -1], ['island.dart', [' final queue =', '+ PriorityQueue()', '+ ..add(error)'], -1],
  ['config.ts', [' export const', '- key = env.KEY', '+ key = "sk-9f…"', ' }'], 2], ['search.ts', [' db.query(', '+ `… ${typed}`', ' )'], 1], ['retry.test.ts', [' send(twice)', '+ expect(2)', '- expect(1)'], 1],
];

/** Every change to the app comes through here as a pull request: the machine checks it three ways, and one red light keeps it out. */
export class Ship {
  private crates: Array<{ card: Card; m: THREE.Group; beam: THREE.Mesh; what: number }> = []; private light = lamp('#8fffd0', 1); private clock = 0; private blade = new Spring1(0, 15, 0.5); private hands = [0, 1, 2].map((i) => new Spring1(0, 9 + i, 0.32)); alarm = 0; /** which of the three caught it: 0 Actions, 1 scanners, 2 reviewers */ caught = 0; private red = 0; private spoiled = -1; /** a bad build has just been turned away */ onRefuse: () => void = () => {}; private told = false;
  constructor(private k: Kit) { for (let i = 0; i < 3; i++) { const card = new Card(1.2, 1.04, { r: 0.08, deep: 0.1, body: 6, dense: 250, glow: 0.7 }), beam = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.12, 0.05), this.light); beam.position.z = 0.09; card.root.add(beam); k.root.add(card.root); this.crates.push({ card, m: card.root, beam, what: i }); } }
  /** The diff itself. What's wrong with it turns red once the scanner has gone over it. */
  private diff(c: Card, what: number, state: 0 | 1 | 2): void {
    const [file, rows, bad] = DIFFS[what]; c.paint(`${what}|${state}`, '#101418', (g, W, H) => {
      g.fillStyle = '#fff'; g.font = SANS(700, H * 0.105); line(g, file, W * 0.06, H * 0.1, W * 0.62); g.textAlign = 'right'; g.fillStyle = '#8fa39b'; g.font = MONO(600, H * 0.09); g.fillText(`+${rows.filter((r) => r[0] === '+').length} −${rows.filter((r) => r[0] === '-').length}`, W * 0.94, H * 0.1); g.textAlign = 'left';
      rows.forEach((r, i) => { const y = H * (0.25 + i * 0.132), hit = i === bad && state === 2; if (r[0] !== ' ') { g.fillStyle = hit ? '#ff3b30' : r[0] === '+' ? 'rgba(70, 200, 130, .26)' : 'rgba(255, 90, 80, .22)'; g.fillRect(W * 0.03, y - H * 0.061, W * 0.94, H * 0.122); } g.fillStyle = hit ? '#fff' : r[0] === '+' ? '#a5f3c4' : r[0] === '-' ? '#ffb1a8' : '#8fa39b'; g.font = MONO(600, H * 0.092); line(g, r, W * 0.055, y + H * 0.004, W * 0.89); });
      if (state) { g.fillStyle = state === 2 ? '#ff3b30' : '#1f7a55'; g.fillRect(0, H * 0.865, W, H * 0.135); g.fillStyle = '#fff'; g.font = SANS(740, H * 0.098); g.textAlign = 'center'; g.fillText(state === 2 ? 'Stopped' : 'Passed', W / 2, H * 0.93); g.textAlign = 'left'; }
    });
  }
  /** Something is wrong with the next build that hasn't reached the gate yet. */
  spoil(): void { let best = -1, far = -1; this.crates.forEach((_, i) => { const t = this.clock + i / 3, u = t % 1; if (u < 0.3 && u > far) { far = u; best = Math.floor(t) * 3 + i; } }); if (best < 0) { const next = this.crates.map((_, i) => { const t = this.clock + i / 3; return [Math.ceil(t) - t, Math.ceil(t) * 3 + i]; }).sort((a, b) => a[0] - b[0])[0]; best = next[1]; } this.spoiled = best; this.told = false; }
  step(dt: number, now: number, load: number): void {
    const du = dt * 0.17, fx = this.k.fx; this.clock += du; this.red = Math.max(0, this.red - dt); let checking = 0; let open = 0, refuse = 0; const y = Y.ship + 0.58 + 0.53;
    this.crates.forEach((c, i) => {
      const t = this.clock + i / 3, u = t % 1, n = Math.floor(t), mine = n * 3 + i === this.spoiled, fail = mine || (i === 1 && n % 4 === 0); if (u < 0.04) c.what = mine ? { key: 3, risky: 4, test: 5, clean: 0 }[page.change] : i === 1 && n % 4 === 0 ? 4 : i; if (mine && u < 0.35) c.what = { key: 3, risky: 4, test: 5, clean: 0 }[page.change]; if (mine && u > 0.4 && !this.told) { this.told = true; this.red = 5; this.onRefuse(); } checking = Math.max(checking, pulse(u, 0.12, 0.2, 0.36, 0.44)); let x: number, z = 1.02, up = 0, turn = 0, sway = tip(clamp(u / 0.36), Math.max(0, u - 0.36) / 0.17), s = back(seg(u, 0, 0.06));
      if (u < 0.36) x = lerp(-2.6, -0.1, io(u / 0.36)); else if (!fail) { open = Math.max(open, pulse(u, 0.38, 0.44, 0.62, 0.68)); x = lerp(-0.1, 2.75, io(seg(u, 0.45, 0.9))); s *= 1 - io(seg(u, 0.93, 1)); }
      else { refuse = Math.max(refuse, pulse(u, 0.36, 0.38, 0.62, 0.66)); x = -0.1 - 0.12 * Math.abs(Math.sin(seg(u, 0.36, 0.5) * Math.PI * 3)) * (1 - seg(u, 0.36, 0.5)); const f = seg(u, 0.56, 0.74); x -= f * 0.5; z += f * 1.7; up = Math.sin(f * Math.PI) * 0.6 - f * f * 2.1; turn = f * 1.9; s *= 1 - seg(u, 0.7, 0.76); }
      const at = (a: number): boolean => u >= a && u - du < a; if (fail) { [0.36, 0.4067, 0.4533].forEach((a, j) => { if (at(a + 0.004)) { v.set(0.53, y + 0.05, 1.05); fx.hit(v, 'bad', 0.95 - j * 0.28, w.set(-1, 0, 0).clone()); } }); if (at(0.56)) { v.set(-0.1, Y.ship + 0.62, 1.2); fx.dust(v, 5, 0.6, 0.9); } } else if (at(0.905)) { v.set(2.8, Y.ship + 0.62, 0.95); fx.ring(v, 0.8, 'good', UP, 0.5, 0.8); }
      if (u > 0.45 && !fail) sway = tip(seg(u, 0.45, 0.9), Math.max(0, u - 0.9) / 0.17); c.m.position.set(x, y + up + Math.abs(sway) * 0.3, z); c.m.rotation.set(turn, 0, sway); c.m.scale.setScalar(Math.max(0.001, s)); this.diff(c.card, c.what, u < 0.35 ? 0 : fail ? 2 : 1); const k = seg(u, 0.13, 0.34); c.beam.visible = k > 0 && k < 1; c.beam.position.x = -0.6 + 1.2 * k;
    });
    { const b = this.blade; b.to(open, dt); if (b.x < 0) { if (b.v < -1.2) { v.set(0.6, Y.ship + 0.6, 1.0); fx.hit(v, 'steel', 0.7); fx.dust(v, 5, 0.8, 0.9); } b.x = 0; b.v *= -0.35; } this.k.part.blade.position.y = this.k.pivot('blade')[1] + b.x * 1.02; } const G = this.k.lamps.lamp_gate; color(G, refuse ? BAD : open ? GOOD : WARM); G.uniforms.uOn.value = refuse ? Number(now % 0.3 < 0.15) * 1.3 : 0.4 + open;
    [0, 1, 2].forEach((i) => { const hit = this.red > 0 && this.caught === i, g = hit ? 0.96 : 0.12 + checking * (0.5 + 0.08 * i) + load * 0.1, n = clamp(g + 0.012 * Math.sin(now * (1.3 + i) + i * 2)); this.k.part[`gn${i}`].rotation.z = this.hands[i].to((0.5 - n) * 4.19, dt); const L = this.k.lamps[`lamp_alarm${i}`], hot = hit || (this.alarm && i === 0); color(L, hot ? BAD : GOOD); L.uniforms.uOn.value = hot ? Number(now % 0.5 < 0.3) * 1.5 : 0.3 + checking * 0.8; });
  }
}

const AGENTS = ['Claude', 'ChatGPT', 'Antigravity'];
/**
 * One memory for every agent. Upstairs one of them settles something. The note goes down into the repo, and when another
 * one asks, it comes back up. On the ground floor a note stands beside the code it quotes, so you can see when they part.
 */
export class Meno {
  private clock = 0; private faces: Array<{ tex: THREE.CanvasTexture; c: HTMLCanvasElement; said: string }> = []; private boards: Array<{ m: THREE.Mesh; mats: [THREE.ShaderMaterial, THREE.ShaderMaterial]; turn: number; v: number }> = []; private moving: THREE.Mesh; private tail: THREE.Vector3[] = [];
  /** the code under the note has changed */ stale = false; private was = false; private roll = new Spring1(0.68, 2.6, 0.7); /** they can read each other's notes */ memory = true; private had = true;
  constructor(private k: Kit) {
    const S = k.spots; S.agents.forEach(([x, y, z, t], i) => { const c = document.createElement('canvas'); c.width = 512; c.height = 384; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const mat = printed(tex); mat.uniforms.uGlow.value = 0.8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.7), mat); m.position.set(x + Math.sin(t) * 0.072, y, z + Math.cos(t) * 0.072); m.rotation.y = t; k.root.add(m); this.faces.push({ tex, c, said: '' }); this.face(i, '', 0); });
    const paper = [0, 1, 4, 2, 9]; S.slots.forEach(([x, y, z], i) => { if (i === 7) return; const q = hash(i + 2), m = new THREE.Mesh(slab(0.42, 0.42 + q * 0.06, 0.03, 0.035, 0.01), solid(paper[Math.floor(hash(i * 3 + 1) * 5)])); m.position.set(x + (hash(i) - 0.5) * 0.05, y - 0.03, z - 0.2 - q * 0.12); m.rotation.set(-0.12 - q * 0.1, 0, (q - 0.5) * 0.12); k.root.add(m); });
    this.moving = new THREE.Mesh(slab(0.46, 0.46, 0.03, 0.04, 0.012), solid(7)); k.root.add(this.moving);
    const page = (head: string, t: string[], bg: string, ink: string, hot = -1, stamp = ''): THREE.ShaderMaterial => {
      const c = document.createElement('canvas'); c.width = 720; c.height = 864; const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, 720, 864); g.fillStyle = ink; g.font = '720 78px "Hubot Sans Variable", sans-serif'; g.letterSpacing = '-2px'; g.fillText(head, 48, 118); g.letterSpacing = '0px';
      t.forEach((l, i) => { const y = 236 + i * 88, code = /[:({})]/.test(l); if (i === hot) { g.fillStyle = '#ff5416'; g.fillRect(24, y - 60, 672, 84); g.fillStyle = '#260b02'; } else g.fillStyle = ink; g.font = code ? '600 52px "Geist Mono Variable", monospace' : '620 62px "Hubot Sans Variable", sans-serif'; g.save(); g.translate(48, y); g.scale(code ? 0.78 : 1, 1); g.fillText(l, 0, 0); g.restore(); });
      if (stamp) { g.fillStyle = '#ff5416'; g.fillRect(0, 690, 720, 174); g.fillStyle = '#260b02'; g.font = '760 94px "Hubot Sans Variable", sans-serif'; g.textAlign = 'center'; g.letterSpacing = '-2px'; g.fillText(stamp, 360, 810); }
      const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; const m = printed(x); m.uniforms.uGlow.value = 0.5; return m; };
    const said = ['Login codes last', '10 minutes.', '', 'It quotes:', 'minutes: 10'], code = (n: number): string[] => ['loginCode({', '  digits: 6,', `  minutes: ${n},`, '})'], P = '#fbf8ef', I = '#17181d';
    const mats: Array<[THREE.ShaderMaterial, THREE.ShaderMaterial]> = [[page('The note', said, P, I), page('The note', said, P, I, -1, 'Check first')], [page('The code', code(10), I, P), page('The code', code(5), I, P, 2)]];
    S.check.forEach(([x, y, z], i) => { const back_ = new THREE.Mesh(slab(1.52, 1.8, 0.06, 0.08, 0.02), solid(i ? 6 : 0)); back_.position.set(x, y, z); back_.rotation.x = -0.06; const f = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.73), mats[i][0]); f.position.z = 0.043; back_.add(f); k.root.add(back_); this.boards.push({ m: f, mats: mats[i], turn: 0, v: 0 }); });
  }
  /** mood: 0 idle, 1 it's speaking, 2 it's wrong */
  private face(i: number, s: string, mood: 0 | 1 | 2): void { const F = this.faces[i], key = `${s}|${mood}`; if (F.said === key) return; F.said = key; const g = F.c.getContext('2d')!; g.fillStyle = ['#17181d', '#ff5416', '#fbf8ef'][mood]; g.fillRect(0, 0, 512, 384); g.fillStyle = ['#fbf8ef', '#260b02', '#a81c12'][mood]; g.textAlign = 'center'; g.font = `720 ${i === 2 ? 76 : 88}px "Hubot Sans Variable", sans-serif`; g.fillText(AGENTS[i], 256, s ? 138 : 214); if (s) { let z = 58; const L = s.split('|'); g.font = `640 ${z}px "Hubot Sans Variable", sans-serif`; while (Math.max(...L.map((l) => g.measureText(l).width)) > 460) g.font = `640 ${--z}px "Hubot Sans Variable", sans-serif`; L.forEach((l, n) => g.fillText(l, 256, 226 + n * 68)); } g.textAlign = 'left'; F.tex.needsUpdate = true; }
  step(dt: number, focus: number): void {
    if (this.memory !== this.had) { this.had = this.memory; this.clock = Math.ceil(this.clock / 9) * 9; } this.clock += dt; const fx = this.k.fx, S = this.k.spots, T = 9, u = (this.clock / T) % 1, du = dt / T, n = Math.floor(this.clock / T), told = focus === 2 || !this.memory, from = told ? 0 : n % 3, to = told ? 1 : (n + 1 + Math.floor(hash(n) * 2)) % 3, [hx, hy, hz] = S.hub, slot = S.slots[7], at = (x: number): boolean => u >= x && u - du < x, keep = this.memory;
    const screen = (i: number): THREE.Vector3 => v.set(S.agents[i][0], S.agents[i][1], S.agents[i][2] + 0.14);
    this.faces.forEach((_, i) => { if (i === from && u < 0.36) this.face(i, u > 0.03 ? 'We’re using|one server' : '', 1); else if (i === to && u > 0.5) { if (keep) this.face(i, u > 0.76 ? 'One server.|I read the note' : 'How many|servers?', u > 0.76 ? 1 : 0); else this.face(i, u > 0.66 ? 'Let’s add a|load balancer!' : 'How many|servers?', u > 0.66 ? 2 : 0); } else this.face(i, '', 0); });
    if (at(0.03)) { fx.ring(screen(from), 1.0, 'hot', FRONT, 0.6, 0.9); fx.flash(v, 'hot', 1, 0.45); } if (at(0.5)) fx.ring(screen(to), 0.8, 'glass', FRONT, 0.6, 0.7); if (keep && at(0.76)) { fx.hit(screen(to), 'good', 0.9, FRONT); } if (!keep && at(0.66)) fx.hit(screen(to), 'bad', 1.1, FRONT);
    // it's settled on one screen, goes down into the repo, and comes back up on another
    const M = this.moving, a = S.agents[from], b = S.agents[to], down = io(seg(u, 0.14, 0.38)), up = io(seg(u, 0.54, 0.76)), out = v;
    const leg = (p: number[], k: number): void => { const h = seg(k, 0, 0.35), d = seg(k, 0.35, 1); out.set(lerp(p[0], hx, h), lerp(p[1] + 0.1, hy + 0.35, h) + Math.sin(h * Math.PI) * 0.3, lerp(p[2] + 0.25, hz + 1.7, h)); w.set(slot[0], slot[1], slot[2] + (d < 0.75 ? 1.3 : 1.3 * (1 - seg(d, 0.75, 1)) - 0.16 * seg(d, 0.75, 1))); if (d > 0) out.lerp(w, d < 0.75 ? io(d / 0.75) : 1); };
    let size: number; if (keep) { if (u < 0.46) leg(a, down); else leg(b, 1 - up); size = back(clamp(seg(u, 0.08, 0.14))) * (1 - io(seg(u, 0.76, 0.8))); } else { const f = seg(u, 0.14, 0.34); leg(a, 0.35 * f); size = back(clamp(seg(u, 0.08, 0.14))) * (1 - io(seg(u, 0.34, 0.38))); if (at(0.36)) { fx.dust(out, 8, 0.5, 0.9); fx.spark(out, 14, 2.2, 'hot'); } }
    M.position.copy(out); M.scale.setScalar(Math.max(0.001, size * (u > 0.38 && u < 0.54 ? 1 : 1.15))); M.rotation.set(-0.1, 0, Math.sin(this.clock * 2) * 0.05); if (keep && at(0.375)) { v.set(slot[0], slot[1], slot[2] + 0.1); fx.hit(v, 'hot', focus === 0 ? 0.22 : 0.6, FRONT); if (focus) fx.wave(v, 1.4, 'hot', 2); }
    this.tail.unshift(M.position.clone()); if (this.tail.length > 40) this.tail.pop(); const step = Math.max(dt, 0.004), run = keep ? pulse(u, 0.14, 0.18, 0.33, 0.38) + pulse(u, 0.54, 0.58, 0.72, 0.76) : pulse(u, 0.14, 0.18, 0.3, 0.35); if (run > 0.05) fx.trail((ago, o) => { const q = this.tail[Math.round(ago * 1.7 / step)]; if (!q) return false; o.copy(q); return true; }, 0.17, run);
    S.agents.forEach((_, i) => { const L = this.k.lamps[`lamp_mcp${i}`], on = (i === from && u < 0.36) || (i === to && u > 0.5); color(L, on ? (!keep && i === to && u > 0.66 ? BAD : '#ff7a3c') : GOOD); L.uniforms.uOn.value = on ? 1.4 : 0.3; });
    // the ladder rolls to wherever the next note is going to be looked for, and stops with a little shake. It never stands in front of the one in the middle
    { const spot = [-1.36, 1.36, -0.68, 0.68][Math.floor(this.clock / T + 0.45) % 4], x = this.roll.to(spot, dt); this.k.part.ladder.position.x = this.k.pivot('ladder')[0] + x; this.k.part.ladder.rotation.z = Math.max(-0.05, Math.min(0.05, -this.roll.v * 0.025)); }
    // the note beside the code it quotes
    if (this.stale !== this.was) { this.was = this.stale; this.boards.forEach((q, i) => { q.v = 0; const p = S.check[i]; v.set(p[0], p[1], p[2] + 0.12); fx.wave(v, 1.5, this.stale ? 'hot' : 'good', 2); }); const p = S.check[1]; v.set(p[0], p[1] - 0.05, p[2] + 0.14); fx.hit(v, this.stale ? 'hot' : 'good', 1.3, FRONT); }
    this.boards.forEach((q, i) => { const want = this.stale ? 1 : 0, slow = i ? 0 : 0.35; q.v = Math.min(1, q.v + dt); if (q.v > slow) q.turn += (want - q.turn) * (1 - Math.exp(-dt * 7)); q.m.scale.x = Math.max(0.001, Math.abs(1 - 2 * q.turn)); q.m.material = q.mats[q.turn > 0.5 ? 1 : 0]; });
    const L = this.k.lamps.lamp_check; color(L, this.stale ? '#ff7a3c' : GOOD); L.uniforms.uOn.value = this.stale ? 0.9 + 0.6 * Math.sin(this.clock * 7) : 0.9; for (let i = 0; i < 3; i++) this.k.lamps[`lamp_m${i}`].uniforms.uOn.value = focus === i ? 1.25 : 0.75;
  }
}

/** The tools V may pick up. The orange one is the only one that can change anything. */
export class Rack {
  private clock = 0; constructor(private k: Kit) {}
  /** use: 0 leaves them on the rack, 1 keeps V busy. Returns 1 at the moment a tool is in hand. */
  step(dt: number, use: number): number {
    this.clock += dt * 0.55; const u = this.clock % 1, i = [0, 2, 4, 1, 3, 4][Math.floor(this.clock) % 6]; let hand = 0;
    for (let t = 0; t < 5; t++) { const [x, y, z] = this.k.pivot(`tool${t}`), T = this.k.part[`tool${t}`], a = t === i ? use * pulse(u, 0.08, 0.34, 0.66, 0.92) : 0; T.position.set(lerp(x, -0.78, a), y - a * 0.55 + Math.sin(a * Math.PI) * 0.1, lerp(z, 0.75, a)); T.rotation.set(0, 0, a * -0.5 + (t === i ? Math.sin(u * 40) * 0.12 * a : Math.sin(this.clock * 3 + t) * 0.02)); T.scale.setScalar(1 + a * 0.35); if (a > 0.95) hand = 1; }
    return hand;
  }
}

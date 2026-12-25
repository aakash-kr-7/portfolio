import * as THREE from 'three';
import { back, clamp, io, lerp, pulse, R, seg } from './journey';
import { lamp, printed, solid, Y } from './light';
import { Spring1 } from './liquid';
import { slab } from './phone';
import type { Rails, Spots } from './rails';

/** What every floor's machinery is given to work with. */
export interface Kit {
  root: THREE.Group; part: Record<string, THREE.Object3D>; lamps: Record<string, THREE.ShaderMaterial>; spots: Spots; rails: Rails; pivot(id: string): [number, number, number];
  /** Draws one ball this frame. kind: 0 orange, 1 sealed, 2 white, 3 bad. */
  put(p: THREE.Vector3, r: number, kind: number, spin?: number, hot?: number, shadow?: boolean): void;
  sign(text: string, w: number, h: number, bg: string, ink: string): THREE.Mesh;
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
  private plate: THREE.Mesh; private notes: THREE.Mesh[]; private shown = -1; private seen = 0;
  constructor(private k: Kit) {
    const [x, y, z] = k.spots.stampface; this.plate = new THREE.Mesh(slab(1.9, 0.42, 0.1, 0.06, 0.02), solid(0)); this.plate.position.set(x, y, z + 0.05); k.root.add(this.plate);
    this.notes = [k.sign('New: runs once', 1.75, 0.3, '', '#17181d'), k.sign('Seen: same answer', 1.75, 0.3, '', '#c2360a')]; for (const n of this.notes) { n.position.z = 0.036; this.plate.add(n); }
  }
  /** t is how far a repeat has got, on the same clock as a message, or below 0 for none. */
  repeat(t: number, at: (t: number) => THREE.Vector3, from: number, off: number, now: number): void {
    const told = t > from + 1.35 && t < off + 1.6; if (told) this.seen = now; const s = now - this.seen < 0.6 ? 1 : 0; if (s !== this.shown) { this.shown = s; this.notes.forEach((n, i) => { n.visible = i === s; }); }
    this.plate.scale.setScalar(1 + 0.09 * (told ? Math.max(0, Math.sin((t - from) * 9)) * 0.5 : 0)); if (t < from) return;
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
      const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#1c5244'; g.fillRect(0, 0, 384, 40); g.fillStyle = '#17181d'; g.font = '680 47px "Mona Sans Variable", sans-serif'; g.textBaseline = 'top';
      let line = '', y = 62; for (const word of s.split(' ')) { const n = line ? `${line} ${word}` : word; if (g.measureText(n).width > 336) { g.fillText(line, 24, y); y += 54; line = word; } else line = n; } g.fillText(line, 24, y);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const box = slab(0.9, 0.6, 0.05, 0.04, 0.012), uv = box.getAttribute('uv'), p = box.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.9 + 0.5, p.getY(i) / 0.6 + 0.5);
      const mat = printed(t); mat.uniforms.uGlow.value = 0.12; const m = new THREE.Mesh(box, mat), badge = lamp(GOOD, 0.7), dot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), badge); dot.position.set(0.38, 0.24, 0.03); m.add(dot); k.root.add(m); this.cards.push({ m, badge, dot });
    });
  }
  step(dt: number, share: number, speed: number): void {
    this.clock += dt * 0.115 * speed; this.score += (share - this.score) * (1 - Math.exp(-dt * 1.8)); const [bz, by] = [-this.k.spots.belt[0], this.k.spots.belt[1]], [lx] = this.k.spots.lens, n = this.cards.length; let light = 0, verdict = true;
    this.cards.forEach(({ m, badge, dot }, i) => {
      const c = this.clock + i / n, u = c % 1, ok = hash(Math.floor(c) * 7 + i * 3) < share, on = io(seg(u, 0, 0.05)); let x: number, y = by + 0.31, z = bz, tip = 0, size = on;
      if (u < 0.4) x = lerp(-2.95, lx, u / 0.4); else if (u < 0.5) { x = lx; light = Math.max(light, pulse(u, 0.4, 0.42, 0.48, 0.5)); verdict = ok; }
      else if (ok) { x = lerp(lx, 1.55, seg(u, 0.5, 0.84)); const h = seg(u, 0.84, 0.95); x = lerp(x, 2.0, h); z = lerp(bz, 0.15, h); y += Math.sin(h * Math.PI) * 0.35 - h * 0.02; size *= 1 - io(seg(u, 0.95, 1)); }
      else { x = lerp(lx, 0.75, seg(u, 0.5, 0.72)); const f = seg(u, 0.72, 0.84); z = lerp(bz, 1.62, f); y += Math.sin(f * Math.PI) * 0.3 - f * f * 0.62; tip = f * 1.35; size *= 1 - io(seg(u, 0.94, 1)); }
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
    this.clock += dt; const { a, b } = this, top = [0.34, 0.72, 1.05], sx = [0.82, 1.62, 2.16];
    this.k.spots.queues.forEach(([x, y, z], q) => {
      const T = 2.4, c = this.clock / T + q * 0.37, n = Math.floor(c), u = c - n, bad = hash(n * 5 + q) < (stuck && q === 1 ? 1 : 0.16), waiting = 3 + (hash(n + q * 9) > 0.5 ? 1 : 0);
      for (let i = 0; i < waiting; i++) { const drop = i === 0 && u < 0.2 ? 0 : 1; a.set(x, y - 0.03 + (i + (drop ? 1 - io(seg(u, 0.2, 0.42)) : 0)) * 0.4, z); this.k.put(a, 0.19 * (i === waiting - 1 ? back(seg(u, 0.3, 0.6)) : 1), 2, 0, 0, false); }
      if (u < 0.2) return; a.set(x, y - 0.05, z + 0.1); b.set(sx[q], Y.queue + top[q] + 0.19, -0.1); const f = seg(u, 0.2, 0.36), kind = bad ? 3 : 0;
      if (f < 1) { toss(a, b, f, 0.25, v); this.k.put(v, 0.19, kind, f * -5); return; }
      if (!bad) { this.k.put(b, 0.19 * (1 - io(seg(u, 0.44, 0.56))), 0, 0, seg(u, 0.4, 0.56) * 0.9); return; }
      const h = seg(u, 0.36, 0.72) * 3; if (h < 3) { v.copy(b); v.y += Math.abs(Math.sin(h * Math.PI)) * 0.34; this.k.put(v, 0.19, 3, h * 2); return; }
      const [dx, dy, dz] = this.k.spots.dead, g = seg(u, 0.72, 0.88); w.set(dx + (q - 1) * 0.36, dy, dz); toss(b, w, g, 0.6, v); this.k.put(v, 0.19 * (1 - io(seg(u, 0.95, 1))), 3, g * -7);
    });
  }
}

/** Every phone with the app open holds a live connection. One ring reaches all of them; one that can't keep up is let go. */
export class Live {
  private t = 9; private screens: Array<{ m: THREE.Mesh; mat: THREE.ShaderMaterial; lit: number }> = []; private idle: THREE.CanvasTexture; private got: THREE.CanvasTexture; private lag = 0;
  constructor(private k: Kit) {
    const face = (on: boolean): THREE.CanvasTexture => { const c = document.createElement('canvas'); c.width = 160; c.height = 320; const g = c.getContext('2d')!; g.fillStyle = on ? '#fbf3ee' : '#27323a'; g.fillRect(0, 0, 160, 320); if (on) { g.fillStyle = '#ff5416'; g.beginPath(); g.roundRect(16, 118, 128, 76, 22); g.fill(); g.fillStyle = '#fff'; g.fillRect(34, 142, 88, 9); g.fillRect(34, 162, 56, 9); } else { g.fillStyle = '#3c4b55'; g.beginPath(); g.roundRect(16, 28, 96, 34, 14); g.fill(); g.beginPath(); g.roundRect(48, 76, 96, 34, 14); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.idle = face(false); this.got = face(true);
    k.spots.sockets.forEach((_, i) => { const mat = printed(this.idle), m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.05), mat); m.position.z = 0.04; k.part[`sock${i}`].add(m); this.screens.push({ m, mat, lit: 0 }); });
  }
  ring(): void { this.t = 0; }
  step(dt: number, slow: boolean, turnOf: (i: number) => number): void {
    this.t += dt; this.lag += ((slow ? 1 : 0) - this.lag) * Math.min(1, dt * 3);
    this.screens.forEach((s, i) => {
      const cut = i === 5 && slow, t = this.t - 0.05 * Math.abs(i - 3), f = seg(t, 0.05, 0.62), L = this.k.lamps[`lamp_sock${i}`];
      if (f > 0 && f < (cut ? 0.55 : 1)) { this.k.rails[`w${i}` as 'w0'].at(io(f), v); this.k.put(v, 0.085, 0, 0, 1.2, false); }
      if (cut && t > 0.38 && t < 1.2) { this.k.rails.w5.at(0.5, v); const d = t - 0.38; v.y -= 9 * d * d; v.z += d * 0.6; if (v.y > Y.live + 0.08) this.k.put(v, 0.085, 3, 0, 0, false); }
      const on = !cut && t > 0.62 && t < 2.5 ? 1 : 0; s.lit += (on - s.lit) * Math.min(1, dt * (on ? 16 : 4)); s.mat.uniforms.tMap.value = s.lit > 0.4 ? this.got : this.idle; s.mat.uniforms.uGlow.value = 0.1 + s.lit * 0.75;
      L.uniforms.uOn.value = cut ? 0.9 : 0.12 + s.lit; color(L, cut ? BAD : GOOD); const S = this.k.part[`sock${i}`]; S.rotation.set(i === 5 ? -0.42 * this.lag : 0, turnOf(i), 0); S.position.y = this.k.pivot(`sock${i}`)[1] + s.lit * 0.05 * Math.sin(Math.min(1, (t - 0.62) * 3) * Math.PI);
    });
  }
}

/** The architecture as it ran for nine days, standing in front of the host it was folded into. */
export class Cloud {
  private box: Array<{ m: THREE.Mesh; mat: THREE.ShaderMaterial; label: THREE.Mesh; home: THREE.Vector3; kind: 'lb' | 'task' | 'nat'; i: number; on: number; lamp?: THREE.ShaderMaterial }> = []; private flow = 0; gone = 0;
  constructor(private k: Kit) {
    const y = Y.cloud, make = (kind: 'lb' | 'task' | 'nat', s: string, i: number, wide: number, h: number, x: number, up: number, paint: number): void => {
      const mat = solid(paint, { dissolve: true }), m = new THREE.Mesh(slab(wide, h, 0.1, 0.8, 0.05), mat), label = k.sign(s, wide * 0.86, h * (kind === 'task' ? 0.3 : 0.56), '', paint === 5 || paint === 3 ? '#fff' : '#17181d'); label.position.set(0, kind === 'task' ? 0.22 : 0, 0.405); m.add(label); m.visible = false; k.root.add(m); const b: (typeof this.box)[number] = { m, mat, label, home: new THREE.Vector3(x, y + up, 3.5), kind, i, on: 0 };
      if (kind === 'task') { b.lamp = lamp(GOOD, 1); for (let q = 0; q < 3; q++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), q ? solid(6) : b.lamp); d.position.set(-0.38 + q * 0.3, -0.22, 0.405); m.add(d); } }
      this.box.push(b);
    };
    make('lb', 'Load balancer', 0, 5.4, 0.52, 0, 4.25, 4); [-0.8, 0.8, -2.4, 2.4].forEach((x, i) => make('task', 'Fargate task', i, 1.42, 0.98, x, 2.85, 2)); make('nat', 'NAT gateway, zone A', 0, 2.5, 0.42, -1.45, 1.65, 3); make('nat', 'NAT gateway, zone B', 1, 2.5, 0.42, 1.45, 1.65, 3);
  }
  /** up: how much of it is standing. load: 0 quiet, 1 busy. gone: folded away. */
  step(dt: number, up: number, load: number, gone: number, now: number): void {
    this.gone = gone; this.flow += dt * (0.5 + load * 1.5); let tasks = 0;
    for (const b of this.box) {
      const want = up > 0 && (b.kind !== 'task' || b.i < 2 || load > (b.i === 2 ? 0.35 : 0.7)) ? 1 : 0; b.on += (want - b.on) * Math.min(1, dt * 5); const a = back(clamp(b.on)), g = clamp(gone * 1.5 - (b.kind === 'lb' ? 0 : b.kind === 'task' ? 0.12 + b.i * 0.08 : 0.4)); b.m.visible = b.on > 0.02 && g < 1; if (!b.m.visible) continue; if (b.kind === 'task') tasks++;
      b.m.position.copy(b.home); b.m.position.y += (1 - a) * -1.4 + Math.sin(now * 1.3 + b.i * 2) * 0.018 - g * 0.6; b.m.position.z -= g * 0.9; b.m.scale.setScalar(Math.max(0.01, a)); b.mat.uniforms.uGone.value = g; (b.label.material as THREE.ShaderMaterial).uniforms.uGone.value = g * 1.2; b.lamp && (b.lamp.uniforms.uOn.value = 0.4 + 0.8 * Number(hash(Math.floor(now * (4 + load * 14)) + b.i * 17) > 0.4));
    }
    if (up > 0 && gone < 0.05) for (let i = 0; i < 6 + load * 22; i++) { const c = this.flow * 0.55 + i * 0.137, u = c % 1, n = Math.floor(c), to = this.box[1 + Math.floor(hash(n * 3 + i) * Math.max(1, tasks))]; if (!to?.m.visible) continue; const x0 = (hash(i * 5 + n) - 0.5) * 4.6, y = Y.cloud; if (u < 0.45) v.set(x0, y + 6.3 - u / 0.45 * 1.75, 3.5); else v.set(lerp(x0, to.home.x, io(seg(u, 0.45, 1))), y + lerp(4.0, 3.36, seg(u, 0.45, 1)), 3.5); this.k.put(v, 0.075, 0, 0, 0.35, false); }
  }
}

/** Every release runs the same gauntlet. A build that fails never reaches the drawer above. */
export class Ship {
  private crates: Array<{ m: THREE.Mesh; mat: THREE.ShaderMaterial; bad: THREE.Mesh; ok: THREE.Mesh }> = []; private clock = 0; private blade = new Spring1(0, 15, 0.5); private hands = [0, 1, 2].map((i) => new Spring1(0, 9 + i, 0.32)); alarm = 0; private spoiled = -1; /** a bad build has just been turned away */ onRefuse: () => void = () => {}; private told = false;
  constructor(private k: Kit) { for (let i = 0; i < 3; i++) { const mat = solid([1, 4, 2][i]), m = new THREE.Mesh(slab(0.64, 0.6, 0.06, 0.62, 0.035), mat), ok = k.sign('Build', 0.52, 0.2, '', '#17181d'), bad = k.sign('Failed', 0.56, 0.2, '#ff3b30', '#fff'); ok.position.z = bad.position.z = 0.315; m.add(ok, bad); k.root.add(m); this.crates.push({ m, mat, ok, bad }); } }
  /** Something is wrong with the next build that hasn't reached the gate yet. */
  spoil(): void { let best = -1, far = -1; this.crates.forEach((_, i) => { const t = this.clock + i / 3, u = t % 1; if (u < 0.3 && u > far) { far = u; best = Math.floor(t) * 3 + i; } }); if (best < 0) { const next = this.crates.map((_, i) => { const t = this.clock + i / 3; return [Math.ceil(t) - t, Math.ceil(t) * 3 + i]; }).sort((a, b) => a[0] - b[0])[0]; best = next[1]; } this.spoiled = best; this.told = false; }
  step(dt: number, now: number, load: number): void {
    this.clock += dt * 0.17; let open = 0, refuse = 0; const y = Y.ship + 0.58 + 0.3;
    this.crates.forEach((c, i) => {
      const t = this.clock + i / 3, u = t % 1, n = Math.floor(t), mine = n * 3 + i === this.spoiled, fail = mine || (i === 1 && n % 4 === 0); if (mine && u > 0.4 && !this.told) { this.told = true; this.onRefuse(); } let x: number, z = 0.95, up = 0, turn = 0, sway = tip(clamp(u / 0.36), Math.max(0, u - 0.36) / 0.17), s = back(seg(u, 0, 0.06));
      if (u < 0.36) x = lerp(-2.75, 0.18, io(u / 0.36)); else if (!fail) { open = Math.max(open, pulse(u, 0.38, 0.44, 0.62, 0.68)); x = lerp(0.18, 2.8, io(seg(u, 0.45, 0.9))); s *= 1 - io(seg(u, 0.93, 1)); }
      else { refuse = Math.max(refuse, pulse(u, 0.36, 0.38, 0.62, 0.66)); x = 0.18 - 0.12 * Math.abs(Math.sin(seg(u, 0.36, 0.5) * Math.PI * 3)) * (1 - seg(u, 0.36, 0.5)); const f = seg(u, 0.56, 0.74); x -= f * 0.5; z += f * 1.7; up = Math.sin(f * Math.PI) * 0.6 - f * f * 2.1; turn = f * 1.9; s *= 1 - seg(u, 0.7, 0.76); }
      if (u > 0.45 && !fail) sway = tip(seg(u, 0.45, 0.9), Math.max(0, u - 0.9) / 0.17); c.m.position.set(x, y + up + Math.abs(sway) * 0.3, z); c.m.rotation.set(turn, 0, sway); c.m.scale.setScalar(Math.max(0.001, s)); c.bad.visible = fail && u > 0.38; c.ok.visible = !c.bad.visible;
    });
    { const b = this.blade; b.to(open, dt); if (b.x < 0) { b.x = 0; b.v *= -0.35; } this.k.part.blade.position.y = this.k.pivot('blade')[1] + b.x * 1.02; } const G = this.k.lamps.lamp_gate; color(G, refuse ? BAD : open ? GOOD : WARM); G.uniforms.uOn.value = refuse ? Number(now % 0.3 < 0.15) * 1.3 : 0.4 + open;
    [0.34 + load * 0.5, 0.28 + load * 0.3, 0.12 + load * 0.35].forEach((g, i) => { const n = clamp(g + 0.02 * Math.sin(now * (1.3 + i) + i * 2) + 0.012 * Math.sin(now * 5.1 + i)); this.k.part[`gn${i}`].rotation.z = this.hands[i].to((0.5 - n) * 4.19, dt); const L = this.k.lamps[`lamp_alarm${i}`], hot = this.alarm && i === 0; color(L, hot ? BAD : GOOD); L.uniforms.uOn.value = hot ? Number(now % 0.5 < 0.25) * 1.4 : 0.35; });
  }
}

/** A question goes in at the top as a tool call and comes out at the bottom as the few memories worth having. */
export class Meno {
  private clock = 0; constructor(private k: Kit) {}
  step(dt: number, focus: number): void {
    this.clock += dt; const S = this.k.spots, u = (this.clock / 7) % 1, n = Math.floor(this.clock / 7), on = (i: number, a: number, b: number): number => focus === i ? 1 : focus >= 0 ? 0.25 : pulse(u, a, a + 0.04, b, b + 0.06);
    const call = n % 9; S.mcp.forEach((_, i) => { const L = this.k.lamps[`lamp_mcp${i}`]; const hit = i === (focus === 3 ? Math.floor(this.clock * 1.6) % 9 : call); color(L, hit ? '#ff7a3c' : GOOD); L.uniforms.uOn.value = hit ? 0.3 + on(3, 0, 0.2) * 1.4 : 0.2; });
    const s = S.mcp[call]; if (focus < 0 && u < 0.16) { const f = u / 0.16; v.set(lerp(S.mcp[0][0] - 4, s[0], io(f)), s[1] + Math.sin(f * 3.14) * 0.3, 1.5 - f * 1.35); this.k.put(v, 0.12 * (1 - seg(f, 0.9, 1)), 0, f * -8, 0.4, false); }
    // the closest points in meaning, inside the ring
    const c0 = S.vec[Math.floor(hash(n + 3) * S.vec.length)], c1 = S.vec[Math.floor(hash(n + 4) * S.vec.length)], q = io(seg(u, 0.86, 1)), px = clamp(lerp(c0[0], c1[0], q), 12.1, 13.9), pz = clamp(lerp(c0[2], c1[2], q), -0.5, 0.6), P = this.k.part.probe, near = on(2, 0.18, 0.4); P.position.set(px, this.k.pivot('probe')[1] - 0.1 * near + 0.03 * Math.sin(this.clock * 2), pz);
    S.vec.forEach(([x, y, z], i) => { const inside = Math.hypot(x - px, z - pz) < 0.6; v.set(x, y + (inside ? near * 0.05 : 0), z); this.k.put(v, 0.052 + (inside ? 0.034 * near : 0), inside && near > 0.3 ? 0 : 2, 0, inside ? near * 0.5 : 0, false); void i; });
    // out along the edges from one memory to the ones it's tied to
    const start = n % S.nodes.length, dist = S.nodes.map(() => 9); dist[start] = 0; for (let r = 0; r < 4; r++) for (const [a, b] of S.edges) { dist[a] = Math.min(dist[a], dist[b] + 1); dist[b] = Math.min(dist[b], dist[a] + 1); }
    const wave = focus === 1 ? (this.clock * 1.4) % 4.5 : seg(u, 0.4, 0.62) * 3.4 - 0.2; S.nodes.forEach(([x, y, z], i) => { const lit = dist[i] <= 2 && wave > dist[i] && (focus === 1 || u < 0.94); v.set(x, y, z); this.k.put(v, 0.15 + (dist[i] === 0 ? 0.05 : 0) + (lit ? 0.02 * Math.max(0, 1 - Math.abs(wave - dist[i] - 0.3) * 3) : 0), lit ? 0 : 2, 0, lit ? 0.18 : 0, false); });
    // a decision keeps its place for months; small talk is gone in days
    S.ranks.forEach(([x, y, z], i) => { const age = (this.clock * 0.09 * (i + 0.4) + hash(i) * 0.6) % 1, keep = i < 2, size = keep ? 0.25 : 0.24 * (1 - age * 0.75); v.set(x, y + size, z); this.k.put(v, size, i === 0 ? 0 : 2, 0, 0, false); });
    // only the top floor is still in use: the rest is the first version
    for (let i = 0; i < 4; i++) this.k.lamps[`lamp_m${i}`].uniforms.uOn.value = focus === i ? 1.25 : i === 3 ? 0.6 : 0.06;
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

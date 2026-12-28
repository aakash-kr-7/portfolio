import * as THREE from 'three';
import type { Kit } from './floors';
import { FRONT, UP } from './fx';
import { back, clamp, lerp, seg } from './journey';
import { lamp, shared, solid, Y } from './light';
import { Spring1 } from './liquid';
import { BAD, Card, GOOD, HOT, INK, Keys, line, MILK, MONO, SANS, Wire } from './net';
import { now, type Block, type Post } from './now';
import { slab } from './phone';

/**
 * What the app is doing, acted out on its floors. Everything the page changes is in now.ts, and everything here moves on
 * springs, so a reader who presses twice bends a move that's under way instead of starting it over.
 */
const v = new THREE.Vector3(), w = new THREE.Vector3(), ORANGE = new THREE.Color(HOT), GREEN = new THREE.Color(GOOD), RED = new THREE.Color(BAD), WARM = new THREE.Color('#ffe2b0');
const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), hash = (n: number): number => { const x = Math.sin(n * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };
/** Something that goes to a place, and turns, by itself. */
class Mover {
  x: Spring1; y: Spring1; z: Spring1; size: Spring1; constructor(k = 9, z = 0.78) { this.x = new Spring1(0, k, z); this.y = new Spring1(0, k, z); this.z = new Spring1(0, k, z); this.size = new Spring1(0, k * 1.2, 0.62); }
  jump(x: number, y: number, z: number): void { this.x.jump(x); this.y.jump(y); this.z.jump(z); }
  to(x: number, y: number, z: number, size: number, dt: number, o: THREE.Object3D): void { o.position.set(this.x.to(x, dt), this.y.to(y, dt), this.z.to(z, dt)); const s = this.size.to(size, dt); o.scale.setScalar(Math.max(0.001, s)); o.visible = s > 0.02; }
}

// ---------------------------------------------------------------- the whole building
/** The cable every request takes through the building: down one line to the floor that answers it, and back up another. */
export class Trunk {
  private down: Wire; private up: Wire; private taps: Wire[] = []; private runs: Array<{ from: number; to: number; t: number; c: THREE.Color; back: boolean; far: number }> = []; private next = 0; private bottom = Y.cloud + 1.2; private top = Y.phone + 0.35;
  constructor(root: THREE.Group) {
    const x = 3.42, z = 2.02, line_ = (dx: number): Wire => new Wire([V3(x + dx, this.bottom, z), V3(x + dx, (this.bottom + this.top) / 2, z), V3(x + dx, this.top, z)], 0.05, '#26323a', 1.7); this.down = line_(-0.085); this.up = line_(0.085); root.add(this.down.mesh, this.up.mesh);
    for (const y of [Y.v, Y.live, Y.door, Y.api, Y.seal, Y.db]) { const t = new Wire([V3(x, y + 0.5, z), V3(x - 0.25, y + 0.24, z - 0.1), V3(x - 0.7, y + 0.06, z - 0.5)], 0.026, '#26323a'); this.taps.push(t); root.add(t.mesh); const box = new THREE.Mesh(slab(0.32, 0.34, 0.06, 0.16, 0.03), solid(12)); box.position.set(x, y + 0.5, z); root.add(box); }
  }
  /** One request from the phone to a height, and the answer. */
  send(to: number, c = ORANGE): void { if (this.runs.length < 10) this.runs.push({ from: this.top, to, t: 0, c, back: false, far: Math.abs(this.top - to) }); }
  step(dt: number, busy: number): void {
    this.next -= dt * busy; if (this.next < 0) { this.next = 0.35 + Math.random() * 0.6; this.send([Y.db, Y.db, Y.api, Y.v, Y.live, Y.door][Math.floor(Math.random() * 6)] + 0.5, Math.random() < 0.5 ? ORANGE : WARM); }
    this.down.begin(); this.up.begin(); for (const t of this.taps) t.begin(); const at = (y: number): number => (y - this.bottom) / (this.top - this.bottom);
    for (const r of this.runs) { r.t += dt * 13 / Math.max(6, r.far); const k = Math.min(1, r.t); if (!r.back) { /* the wire is drawn from the bottom, so the tail of something going down is above it */ this.down.pulse(at(lerp(r.from, r.to, k)), r.c, 1.15); if (r.t >= 1) { r.back = true; r.t = -0.35; } } else if (r.t > 0) this.up.pulse(at(lerp(r.to, r.from, k)), GREEN, 0.7); else { const i = [Y.v, Y.live, Y.door, Y.api, Y.seal, Y.db].findIndex((y) => Math.abs(y + 0.5 - r.to) < 0.1); if (i >= 0) this.taps[i].pulse(1 - Math.abs(r.t + 0.17) / 0.17, r.c); } }
    this.runs = this.runs.filter((r) => !r.back || r.t < 1.05);
  }
}

// ---------------------------------------------------------------- 10: V
/** V's day board. Your words fly in, V works out what they mean, and what it saved comes out as blocks on the day. */
export class Day {
  readonly root = new THREE.Group(); private blocks = new Map<string, { card: Card; m: Mover; b: Block; row: number; turn: Spring1; hot: number; dead: number; wait: number }>(); private big = new Spring1(0, 7, 0.8); private spare: Card[] = []; private words: Array<{ card: Card; t: number; i: number; n: number }> = []; private drop = new Spring1(0, 7, 0.72); private heard = 0; private board: Card; private seen: Block[] | null = null; private wait = 0; /** a word has just gone in */ onWord: () => void = () => {};
  constructor(private k: Kit) {
    this.board = new Card(2.86, 2.02, { body: 6, r: 0.13, deep: 0.12, glow: 0.5, dense: 200 }); this.root.add(this.board.root); for (const x of [-1.1, 1.1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 10), solid(12)); rod.position.set(x, 1.62, -0.04); this.root.add(rod); } this.root.position.set(1.42, Y.v + 1.24, 1.72);
    for (let i = 0; i < 14; i++) { const card = new Card(0.62, 0.21, { dense: 260, r: 0.07, deep: 0.05, glow: 0.7 }); card.root.visible = false; k.root.add(card.root); this.words.push({ card, t: 9, i, n: 0 }); } k.root.add(this.root); this.root.visible = false;
  }
  /** Words that say when are orange, and what they're about stays white: that's all V needs from a sentence. */
  private say(text: string): void {
    const list = text.split(/\s+/).filter(Boolean).slice(0, 14); this.words.forEach((x, i) => { const s = list[i]; if (!s) { x.t = 9; return; } const when = /^\d|^(?:am|pm|at|in|min|mins|minutes|mintues|late|today|tomorrow|tmrw|tonight|noon)\b/i.test(s); x.card.paint(s, when ? HOT : MILK, (g, W, H) => { g.fillStyle = when ? '#220b02' : INK; g.font = SANS(700, H * 0.62); g.textAlign = 'center'; const m = g.measureText(s).width, q = Math.min(1, (W - 20) / m); g.save(); g.translate(W / 2, H * 0.53); g.scale(q, q); g.fillText(s, 0, 0); g.restore(); }); x.t = -i * 0.055; x.i = i; x.n = list.length; });
  }
  private sync(list: Block[]): void {
    const n = Math.max(5, list.length); for (const [id, q] of this.blocks) if (!list.some((b) => b.id === id) && !q.dead) q.dead = 0.001;
    let turned = 0; list.forEach((b, row) => {
      let q = this.blocks.get(b.id); const fresh = !q; if (!q) { const card = this.spare.pop() ?? new Card(2.6, 0.29, { dense: 230, r: 0.07, deep: 0.09, glow: 0.6 }), m = new Mover(8.5, 0.74); this.root.add(card.root); /* it comes out of V */ m.jump(-3.0, 0.15, -0.1); q = { card, m, b, row, turn: new Spring1(0, 9, 0.6), hot: 0, dead: 0, wait: 0 }; this.blocks.set(b.id, q); }
      if (fresh || q.b.when !== b.when || q.b.done !== b.done) { /* one after another, so the eye can follow each */ q.wait = turned++ * 0.09; q.hot = 1; if (!fresh) q.turn.x = -Math.PI * 2; } q.b = b; q.row = row; q.dead = 0;
      const dark = ['#1d5a49', INK].includes(b.c); q.card.paint(`${b.text}|${b.when}|${b.done}|${b.c}`, b.done ? '#d9d5cb' : b.c, (g, W, H) => { g.fillStyle = dark && !b.done ? '#fff' : INK; g.font = SANS(740, H * 0.56); line(g, b.text, H * 0.42, H * 0.54, W * 0.52); if (b.done) g.fillRect(H * 0.42, H * 0.5, Math.min(W * 0.52, g.measureText(b.text).width), 4); g.textAlign = 'right'; g.font = SANS(640, H * 0.46); g.globalAlpha = b.when ? 1 : 0.62; g.fillText(b.done ? 'Done' : b.when || 'No time yet', W - H * 0.42, H * 0.54); g.globalAlpha = 1; });
    }); this.board.paint(`day${n}`, '#101418', (g, W, H) => { g.fillStyle = '#8fa39b'; g.font = SANS(660, H * 0.075); g.fillText('Your day', W * 0.05, H * 0.08); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2; for (let i = 0; i < n; i++) { const y = H * (0.15 + 0.83 * (i + 0.5) / n); g.beginPath(); g.moveTo(W * 0.05, y); g.lineTo(W * 0.95, y); g.stroke(); } });
  }
  step(dt: number, which: 'talk' | 'plan' | null): void {
    const d = this.drop.to(which ? 1 : 0, dt); this.root.visible = d > 0.01; if (now.saidN !== this.heard) { this.heard = now.saidN; if (which === 'talk') this.say(now.said); }
    for (const x of this.words) {
      if (x.t > 1) { x.card.root.visible = false; continue; } const was = x.t; x.t += dt / 0.62; const o = x.card.root; if (x.t < 0) { o.visible = false; continue; } o.visible = true; const k = x.t, e = k * k * (3 - 2 * k), side = (x.i % 3 - 1) * 0.42;
      o.position.set(lerp(-4.5, -1.95, e), Y.v + lerp(0.75 + (x.i % 4) * 0.2, 1.5, e) + Math.sin(k * Math.PI) * (0.75 + side), lerp(3.3, 1.05, e * e)); o.rotation.set(0, lerp(0.5, 0, k), Math.sin(k * 5 + x.i) * 0.16); o.scale.setScalar(Math.max(0.001, back(seg(k, 0, 0.3)) * (1 - 0.72 * seg(k, 0.72, 1)) * 1.12));
      if (was < 0.97 && x.t >= 0.97) { this.onWord(); this.k.fx.ring(v.set(-1.95, Y.v + 1.5, 1.1), 0.42, 'hot', FRONT, 0.3, 0.4); }
    }
    if (!this.root.visible) { return; } const g = this.big.to(which === 'plan' ? 1 : 0, dt); /* with nothing hanging above it, the board can be bigger */ this.root.scale.setScalar(1 + g * 0.24); this.root.position.set(1.42 - g * 0.12, Y.v + 1.24 + g * 0.24 + (1 - d) * 2.9, 1.72); const list = which ? now[which] : this.seen; if (list && list !== this.seen) { this.wait += dt; if (this.wait > 0.12) { this.seen = list; this.wait = 0; this.sync(list); } }
    const n = Math.max(5, [...this.blocks.values()].filter((q) => !q.dead).length), high = 1.68 / n;
    for (const [id, q] of this.blocks) {
      const o = q.card.root; if (q.dead) { q.dead += dt; const t = q.dead; o.position.y -= dt * t * 9; o.position.z += dt * 1.6; o.rotation.set(t * 4, 0, t * 1.4); o.scale.setScalar(Math.max(0.001, 1 - t * 1.3)); if (t > 0.75) { this.root.remove(o); o.rotation.set(0, 0, 0); this.spare.push(q.card); this.blocks.delete(id); } continue; }
      if (q.wait > 0) { q.wait -= dt; if (q.turn.x === 0 && q.m.size.x < 0.01) o.visible = false; continue; } const y = 0.7 - (q.row + 0.5) * high; q.m.to(0, y, 0.12, Math.min(1, high / 0.33), dt, o); o.position.z += Math.min(0.6, Math.abs(q.m.y.v) * 0.09); const a = q.turn.to(0, dt); o.rotation.x = Math.abs(a) < 0.002 ? 0 : a;
      if (q.hot && Math.abs(q.m.x.x) < 0.12 && Math.abs(q.m.y.x - y) < 0.05) { q.hot = 0; o.getWorldPosition(v).z += 0.1; this.k.fx.ring(v, 0.55, 'good', FRONT, 0.35, 0.3); }
    }
  }
}

// ---------------------------------------------------------------- 8: people
/** The feed as real cards. The order is the page's: swap how it's sorted, or hide something, and they climb past each other. */
export class Feed {
  readonly root = new THREE.Group(); private cards = new Map<string, { card: Card; m: Mover; row: number; lift: Spring1; dead: number; up: boolean }>(); private seen: Post[] | null = null; private on = new Spring1(0, 7, 0.8); private far = new Spring1(0, 7, 0.8);
  private post: Card; private mine: Card; private slot: Card; private note: Card; private slotM = new Mover(7.5, 0.7); private noteM = new Mover(9, 0.6); private had = false; private since = 0;
  constructor(private k: Kit) {
    this.post = new Card(2.05, 1.62, { r: 0.14, deep: 0.1, dense: 210 }); this.mine = new Card(2.05, 1.92, { r: 0.14, deep: 0.1, body: 6, dense: 210 }); this.slot = new Card(1.8, 0.36, { r: 0.08, deep: 0.1, body: 7, dense: 230 }); this.note = new Card(1.95, 0.34, { r: 0.15, deep: 0.08, body: 6, dense: 230 }); this.root.add(this.post.root, this.mine.root, this.slot.root, this.note.root); k.root.add(this.root);
    this.post.paint('riya', MILK, (g, W, H) => { this.face(g, '#f4b3b6', 'R', W * 0.13, H * 0.15, H * 0.085); g.fillStyle = INK; g.font = SANS(740, H * 0.095); g.fillText('Riya', W * 0.24, H * 0.15); /* a bowl on a wheel */ g.fillStyle = '#f3dcc6'; g.beginPath(); g.roundRect(W * 0.06, H * 0.28, W * 0.88, H * 0.42, 22); g.fill(); g.fillStyle = '#a8613a'; g.beginPath(); g.ellipse(W * 0.5, H * 0.625, W * 0.2, H * 0.035, 0, 0, 7); g.fill(); g.fillStyle = '#d98a55'; g.beginPath(); g.moveTo(W * 0.36, H * 0.42); g.quadraticCurveTo(W * 0.38, H * 0.61, W * 0.46, H * 0.62); g.lineTo(W * 0.54, H * 0.62); g.quadraticCurveTo(W * 0.62, H * 0.61, W * 0.64, H * 0.42); g.fill(); g.fillStyle = '#8f4c2b'; g.beginPath(); g.ellipse(W * 0.5, H * 0.42, W * 0.14, H * 0.035, 0, 0, 7); g.fill(); g.fillStyle = INK; g.font = SANS(580, H * 0.083); line(g, 'pottery class on saturday,', W * 0.07, H * 0.79, W * 0.86); line(g, 'who’s in', W * 0.07, H * 0.895, W * 0.86); });
    this.mine.paint('mine', '#101418', (g, W, H) => { g.fillStyle = '#fff'; g.font = SANS(740, H * 0.085); g.fillText('Your Saturday', W * 0.07, H * 0.11); [['9 AM', 'Laundry', '#a6cfe6'], ['', '', ''], ['2 PM', 'Lab record', '#f3c04a'], ['6 PM', 'Chai', '#b2dcc6']].forEach(([t, s, c], i) => { const y = H * (0.2 + i * 0.198), h = H * 0.17; if (!s) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.setLineDash([12, 10]); g.lineWidth = 3; g.beginPath(); g.roundRect(W * 0.06, y, W * 0.88, h, 14); g.stroke(); g.setLineDash([]); return; } g.fillStyle = c; g.beginPath(); g.roundRect(W * 0.06, y, W * 0.88, h, 14); g.fill(); g.fillStyle = INK; g.font = SANS(720, h * 0.48); g.fillText(s, W * 0.11, y + h * 0.53); g.textAlign = 'right'; g.font = SANS(620, h * 0.42); g.fillText(t, W * 0.89, y + h * 0.53); g.textAlign = 'left'; }); });
    this.slot.paint('slot', HOT, (g, W, H) => { g.fillStyle = '#220b02'; g.font = SANS(740, H * 0.5); g.fillText('Pottery', W * 0.06, H * 0.53); g.textAlign = 'right'; g.font = SANS(640, H * 0.44); g.fillText('11 AM', W * 0.94, H * 0.53); }); this.note.paint('note', '#1c5244', (g, W, H) => { g.fillStyle = '#fff'; g.font = SANS(660, H * 0.44); line(g, 'Aakash added this to their plan', H * 0.4, H * 0.53, W - H * 0.8); });
  }
  private face(g: CanvasRenderingContext2D, c: string, s: string, x: number, y: number, r: number): void { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = INK; g.font = SANS(760, r * 1.15); g.textAlign = 'center'; g.fillText(s, x, y + r * 0.08); g.textAlign = 'left'; }
  private sync(list: Post[]): void {
    for (const [id, q] of this.cards) if (!list.some((p) => p.id === id) && !q.dead) q.dead = 0.001;
    list.forEach((p, row) => {
      let q = this.cards.get(p.id); if (!q || q.dead) { q?.card.free(); const card = new Card(3.9, 0.56, { r: 0.14, deep: 0.12, dense: 190 }); this.root.add(card.root); q = { card, m: new Mover(7.5 - row * 0.35, 0.72), row, lift: new Spring1(0, 8, 0.5), dead: 0, up: false }; q.m.jump(-0.45, Y.live + 0.2, -0.6); this.cards.set(p.id, q); } else if (q.row !== row) q.lift.v = row < q.row ? 9 : -3;
      q.row = row; q.up = !!p.up; q.card.paint(`${p.text}|${p.up}`, MILK, (g, W, H) => { this.face(g, p.c, p.who[0], H * 0.55, H * 0.5, H * 0.32); g.fillStyle = INK; g.font = SANS(780, H * 0.36); g.fillText(p.who, H * 1.05, H * 0.31); g.fillStyle = '#26302c'; g.font = SANS(600, H * 0.35); line(g, p.text, H * 1.05, H * 0.7, W - H * (p.up ? 3.1 : 1.5)); if (p.up) { g.fillStyle = HOT; g.beginPath(); g.roundRect(W - H * 2.02, H * 0.27, H * 1.76, H * 0.46, H * 0.23); g.fill(); g.fillStyle = '#220b02'; g.font = SANS(720, H * 0.27); g.textAlign = 'center'; g.fillText('Moved up', W - H * 1.14, H * 0.51); g.textAlign = 'left'; } });
    });
  }
  /** Returns how much of the floor it has taken over, from 0 to 1. */
  step(dt: number, which: 'rank' | 'add' | null): number {
    const a = clamp(this.on.to(which === 'rank' ? 1 : 0, dt)), b = clamp(this.far.to(which === 'add' ? 1 : 0, dt)); this.root.visible = a + b > 0.01; if (!this.root.visible) return 0; if (now.feed !== this.seen && a > 0.02) { this.seen = now.feed; this.sync(now.feed.slice(0, 5)); }
    for (const [id, q] of this.cards) {
      const o = q.card.root; if (q.dead) { q.dead += dt; const t = q.dead; o.position.x += dt * (0.6 + t * 2); o.position.y -= dt * t * 12; o.position.z += dt * 2.4; o.rotation.set(t * 1.8, t * 0.6, -t * 1.5); o.scale.setScalar(Math.max(0.001, a * (1 - clamp(t - 0.7) * 3))); if (t > 1.05) { q.card.free(); this.cards.delete(id); } continue; }
      q.m.to(-0.42 + q.row * 0.05, Y.live + 3.0 - q.row * 0.625, 1.62 - q.row * 0.06, a, dt, o); const l = q.lift.to(0, dt); o.position.z += l * 0.55; o.position.x += l * 0.3; o.rotation.set(-0.03, -0.05 + l * 0.12, l * -0.05);
    }
    // your friend's post on one side, your own day on the other
    this.post.root.visible = this.mine.root.visible = b > 0.02; const t = shared.uTime.value, size = Math.max(0.001, b * 1.2); this.post.root.position.set(-1.78, Y.live + 1.84 + Math.sin(t * 0.9) * 0.02 - (1 - b) * 1.4, 1.3); this.post.root.rotation.y = 0.16; this.post.root.scale.setScalar(size); this.mine.root.position.set(1.18, Y.live + 1.72 + Math.sin(t * 0.8 + 2) * 0.02 - (1 - b) * 1.4, 1.2); this.mine.root.rotation.y = -0.1; this.mine.root.scale.setScalar(size);
    if (now.added !== this.had) { this.had = now.added; this.since = 0; if (now.added) { this.slotM.jump(-1.7, Y.live + 1.7, 1.6); this.slotM.z.v = 7; this.slotM.y.v = 5; } } this.since += dt; const in_ = now.added && b > 0.3 ? 1 : 0, was = this.since - dt;
    this.slotM.to(in_ ? 1.18 : -1.7, Y.live + 1.72 + (0.96 - 1.92 * 0.483) * 1.2, in_ ? 1.38 : 1.5, in_ * 1.2, dt, this.slot.root); this.slot.root.rotation.y = -0.1; if (in_ && was < 0.55 && this.since >= 0.55) { v.copy(this.slot.root.position).z += 0.1; this.k.fx.wave(v, 1.2, 'hot', 2); this.k.fx.flash(v, 'hot', 0.8, 0.4); }
    const told = in_ && this.since > 0.9 ? 1 : 0; this.noteM.to(-1.78, Y.live + (told ? 0.72 : 0.3), 1.75, told * 1.2, dt, this.note.root); this.note.root.rotation.y = 0.16; if (told && was < 0.9 && this.since >= 0.9) this.k.fx.ring(v.set(-1.72, Y.live + 0.72, 1.7), 1.2, 'good', FRONT, 0.5, 0.8); return Math.max(a, b);
  }
}

/** One phone on a slow connection. What it hasn't collected piles up on the server's side, and at 64 KB it's let go. */
export class Slow {
  private cubes: THREE.Mesh[] = []; private tag: Card; private t = 0; private show = new Spring1(0, 8, 0.8); private lampMat = lamp(HOT, 0.6); /** 0 fine, 1 cut off, 2 catching up */ state: 0 | 1 | 2 = 0;
  constructor(private k: Kit) { const g = slab(0.25, 0.115, 0.03, 0.2, 0.02); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(g, this.lampMat); k.root.add(m); this.cubes.push(m); } this.tag = new Card(1.3, 0.32, { r: 0.1, deep: 0.05, dense: 250, body: 6 }); k.root.add(this.tag.root); }
  /** A message for everybody is one more thing waiting for this one. */
  more(): void { if (this.t < 5.2) this.t = Math.min(5.2, this.t + 0.7); }
  step(dt: number, on: boolean): void {
    const s = clamp(this.show.to(on ? 1 : 0, dt)); if (on) this.t += dt; else this.t = 0; const vis = s > 0.02; for (const c of this.cubes) c.visible = vis; this.tag.root.visible = vis; if (!vis) { this.state = 0; return; }
    const T = 10.5, t = this.t % T; if (this.t > T) this.t = t; const [x, y, z] = this.k.spots.sockets[5], bx = x + 0.5, by = Y.live + 0.2, bz = z + 1.95, full = 5.6, held = Math.min(8, Math.floor(t / full * 8) + 1), fell = t - full; const was = this.state; this.state = t < full ? 0 : t < 8 ? 1 : 2;
    if (was === 0 && this.state === 1) { v.set(bx, by + 0.5, bz + 0.1); this.k.fx.hit(v, 'bad', 1.1, FRONT); } if (was === 1 && this.state === 2) { v.set(x, y, z + 0.3); this.k.fx.wave(v, 1.1, 'good', 3); this.k.fx.flash(v, 'good', 0.8, 0.5); }
    this.cubes.forEach((c, i) => { const born = i / 8 * full, a = back(seg(t, born, born + 0.25)); if (fell < 0) { c.position.set(bx, by + i * 0.135 + (1 - a) * 0.3, bz); c.rotation.set(0, 0, 0); c.scale.setScalar(Math.max(0.001, a * s)); } else { const f = Math.max(0, fell - i * 0.02), side = hash(i) - 0.5; c.position.set(bx + side * 2.6 * f, Math.max(Y.live + 0.06, by + i * 0.135 + 2.4 * f - 7 * f * f), bz + (0.5 + hash(i + 9)) * f); c.rotation.set(f * 6, f * 4 * side, f * 5); c.scale.setScalar(Math.max(0.001, s * (1 - seg(f, 0.9, 1.4)))); } });
    (this.lampMat.uniforms.uC.value as THREE.Color).set(held > 6 || fell > 0 ? BAD : HOT); this.lampMat.uniforms.uOn.value = 0.35 + (held > 6 ? 0.3 * Math.sin(t * 16) + 0.3 : 0);
    const text = this.state === 0 ? `${held * 8} of 64 KB` : this.state === 1 ? 'Dropped' : 'Caught up', bg = this.state === 1 ? BAD : this.state === 2 ? '#1c5244' : '#101418'; this.tag.paint(text, bg, (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = SANS(720, H * 0.58); g.fillText(text, W / 2, H * 0.54); }); this.tag.root.position.set(bx, by + 1.3, bz); this.tag.root.scale.setScalar(s);
  }
}

// ---------------------------------------------------------------- 6: the API
/** One light for each of the 312 endpoints. A request lights the one it's for, and the card says what the server made of it. */
export class Endpoints {
  private keys = new Keys(26, 12, 0.194, 0.196, [0.158, 0.158]); private card: Card; private pop = new Spring1(0, 13, 0.45); private next = 0; private state = -1; private spin = 0; static readonly SEND = 4 * 26 + 6; /** a request has reached its light */ onHit: () => void = () => {};
  constructor(private k: Kit) {
    /* it stands inside the alcove on that floor's back wall, clear of the strip of light round it */ const backing = new THREE.Mesh(slab(5.1, 2.42, 0.1, 0.08, 0.02), solid(6, { gloss: 0.3 })); backing.position.set(0, Y.api + 1.64, -1.66); k.root.add(backing); this.keys.mesh.position.set(0, Y.api + 1.64, -1.6); k.root.add(this.keys.mesh);
    this.card = new Card(2.5, 1.0, { r: 0.12, deep: 0.1, body: 6, dense: 230, glow: 0.65 }); this.card.root.position.set(-1.62, Y.api + 2.42, 1.55); this.card.root.rotation.y = 0.12; k.root.add(this.card.root); this.tell(0);
  }
  /** 0 new and saved, 1 seen before, so nothing's saved twice */
  tell(s: 0 | 1): void {
    if (s === this.state) return; this.state = s; this.pop.v = 6; this.card.paint(`s${s}`, '#101418', (g, W, H) => { g.fillStyle = HOT; g.beginPath(); g.roundRect(W * 0.05, H * 0.12, W * 0.2, H * 0.22, 9); g.fill(); g.fillStyle = '#220b02'; g.font = MONO(700, H * 0.145); g.textAlign = 'center'; g.fillText('POST', W * 0.15, H * 0.235); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = MONO(600, H * 0.15); line(g, '/threads/:id/messages', W * 0.285, H * 0.235, W * 0.67); g.fillStyle = '#8fa39b'; g.font = MONO(520, H * 0.135); line(g, 'operation_id: 7f3a…', W * 0.05, H * 0.5, W * 0.9); g.fillStyle = s ? '#ffb594' : GOOD; g.beginPath(); g.arc(W * 0.075, H * 0.78, H * 0.055, 0, 7); g.fill(); g.font = SANS(740, H * 0.19); line(g, s ? 'Seen it. Not saved again' : 'New, so it’s saved', W * 0.13, H * 0.785, W * 0.82); });
  }
  flare(hue: 0 | 1): void { const c = Endpoints.SEND; this.keys.hit(c, hue, 1.6); for (let i = 1; i < 5; i++) for (const d of [-i, i]) { this.keys.hit(c + d, hue, 0.9 / i); if (c + d * 26 > 0 && c + d * 26 < 312) this.keys.hit(c + d * 26, hue, 0.9 / i); } this.keys.where(c, v).z += 0.1; this.k.fx.ring(v, 0.7, hue ? 'good' : 'hot', FRONT, 0.5, 0.8); }
  step(dt: number, busy: number): void { this.spin += dt; this.next -= dt * busy; while (this.next < 0) { this.next += 0.06; const i = Math.floor(Math.random() * 312); this.keys.hit(i, Math.random() < 0.34 ? 1 : 2, 0.3 + Math.random() * 0.5); } this.keys.step(dt); const p = this.pop.to(0, dt); this.card.root.scale.setScalar(1 + p * 0.09); this.card.root.position.y = Y.api + 2.42 + Math.sin(this.spin * 0.8) * 0.015; this.card.root.rotation.z = p * 0.03; }
}

// ---------------------------------------------------------------- 5: encryption
/** Your message, a letter on each tile. When the press lands they turn over, and what's on the back is what a thief would get. */
export class Letters {
  private tiles: Array<{ card: Card; turn: Spring1; a: string; b: string; side: boolean }> = []; private text = ''; private shut = false; private at = 9;
  constructor(private k: Kit) { for (let i = 0; i < 12; i++) { const card = new Card(0.36, 0.42, { r: 0.06, deep: 0.07, dense: 220, glow: 0.6 }); k.root.add(card.root); this.tiles.push({ card, turn: new Spring1(0, 15, 0.5), a: '', b: '', side: false }); } }
  step(dt: number, message: string, cipher: string, sealed: boolean): void {
    const said = (message || 'Chai at 6?').slice(0, 12), key = `${said}|${cipher.slice(0, 12)}`; if (key !== this.text) { this.text = key; this.tiles.forEach((t, i) => { t.a = said[i] ?? ''; t.b = cipher[i] ?? 'x7Qf+0aZ9kLe'[i]; this.draw(i); }); } if (sealed !== this.shut) { this.shut = sealed; this.at = 0; } this.at += dt; const n = said.length;
    this.tiles.forEach((t, i) => { const o = t.card.root; o.visible = i < n; if (i >= n) return; if (this.at > i * 0.045 && t.side !== this.shut) { t.side = this.shut; t.turn.v = t.side ? 24 : -14; this.draw(i); if (t.side) this.k.fx.spark(v.copy(o.position), 1, 1.2, 'hot', FRONT); } const a = t.turn.to(0, dt), x = (i - (n - 1) / 2) * 0.42; o.position.set(x, Y.seal + 0.42 + Math.abs(a) * 0.1, 1.98 - Math.abs(x) * 0.09); o.rotation.set(a * 1.1, -x * 0.06, 0); });
  }
  private draw(i: number): void { const t = this.tiles[i], s = t.side ? t.b : t.a; t.card.paint(`${s}|${t.side}`, t.side ? '#101418' : MILK, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = t.side ? '#ff8a5c' : INK; g.font = t.side ? MONO(640, H * 0.6) : SANS(780, H * 0.68); g.fillText(s, W / 2, H * 0.54); }); }
}

// ---------------------------------------------------------------- 11: the app
/** What you did with no connection. It waits beside the phone in the order you did it, and leaves down the tube when you're back. */
export class Outbox {
  private items: Array<{ id: number; card: Card; m: Mover; go: number }> = []; private show = new Spring1(0, 8, 0.8); private link: Wire; private flow = 0; private sign: Card; private was = true;
  constructor(private k: Kit) { this.link = new Wire([V3(0.5, Y.phone + 4.6, 0.6), V3(2.0, Y.phone + 5.5, 0.6), V3(3.5, Y.phone + 5.0, 0.55), V3(4.42, Y.phone + 3.9, 0.55)], 0.034); k.root.add(this.link.mesh); this.sign = new Card(1.5, 0.36, { r: 0.16, deep: 0.08, body: 6, dense: 230 }); k.root.add(this.sign.root); }
  step(dt: number, on: boolean): void {
    const s = clamp(this.show.to(on ? 1 : 0, dt)); this.link.begin(s); this.sign.root.visible = s > 0.02; if (s < 0.02) { for (const q of this.items) q.card.free(); this.items = []; return; }
    this.flow += dt; if (now.online) for (let i = 0; i < 3; i++) this.link.pulse((this.flow * 0.55 + i / 3) % 1.1, GREEN, 0.6); else this.link.pulse(0.03 + 0.02 * Math.sin(this.flow * 7), RED, 0.9);
    if (now.online !== this.was) { this.was = now.online; this.link.at(0.02, v); this.k.fx.wave(v, 1.3, now.online ? 'good' : 'bad', 3); this.k.fx.flash(v, now.online ? 'good' : 'bad', 1, 0.5); }
    const text = now.online ? 'Online' : 'No connection'; this.sign.paint(text, now.online ? '#1c5244' : '#7a1a14', (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = SANS(720, H * 0.52); g.fillText(text, W / 2, H * 0.54); }); this.sign.root.position.set(1.55, Y.phone + 4.98, 0.9); this.sign.root.scale.setScalar(s);
    for (const h of now.outbox) { let q = this.items.find((x) => x.id === h.id); if (!q) { if (h.sent) continue; const card = new Card(2.3, 0.4, { r: 0.12, deep: 0.1, dense: 210 }), m = new Mover(8, 0.68); m.jump(-0.9, Y.phone + 2.2, 1.6); this.k.root.add(card.root); q = { id: h.id, card, m, go: -1 }; this.items.push(q); card.paint(h.text, MILK, (g, W, H) => { g.strokeStyle = HOT; g.lineWidth = 6; g.beginPath(); g.arc(H * 0.5, H * 0.5, H * 0.17, 0, 7); g.stroke(); g.fillStyle = INK; g.font = SANS(660, H * 0.44); line(g, h.text, H * 0.95, H * 0.53, W - H * 1.3); }); } if (h.sent && q.go < 0) q.go = 0; }
    const waiting = this.items.filter((q) => q.go < 0); this.items = this.items.filter((q) => { const o = q.card.root; if (q.go >= 0) { q.go += dt * 1.15; const k = q.go, e = clamp(k * k * 1.2); if (k < 0.25) { this.link.at(0, w); o.position.lerp(w, 1 - Math.exp(-dt * 12)); } else this.link.at((e - 0.07) / 0.93, o.position); o.scale.setScalar(Math.max(0.001, s * (1 - 0.72 * seg(k, 0.05, 0.4)) * (1 - seg(k, 0.88, 1)))); o.rotation.z = -k * 2.2; if (k >= 1) { this.link.at(1, v); this.k.fx.hit(v, 'good', 0.7, UP); q.card.free(); return false; } return true; } const i = waiting.indexOf(q); q.m.to(2.05 + i * 0.05, Y.phone + 1.15 + (waiting.length - 1 - i) * 0.48, 1.9 - i * 0.05, /* more than six would climb past the phone */ i < waiting.length - 6 ? 0 : s, dt, o); o.rotation.set(0, -0.06, Math.sin(this.flow * 1.4 + q.id) * 0.012); return true; });
  }
}

// ---------------------------------------------------------------- 3: the database
/** The same query, twice: once as the person whose messages they are, and once as somebody else. The database answers both, and the second gets nothing. */
export class Query {
  private card = new Card(2.0, 1.36, { r: 0.12, deep: 0.1, body: 6, dense: 230, glow: 0.65 }); private t = 0; private turn = new Spring1(0, 9, 0.6); private mine = true;
  constructor(private k: Kit) { this.card.root.position.set(2.2, Y.db + 2.72, 1.5); this.card.root.rotation.y = -0.16; k.root.add(this.card.root); this.draw(); }
  private draw(): void { const m = this.mine; this.card.paint(String(m), '#101418', (g, W, H) => { g.fillStyle = '#8fa39b'; g.font = MONO(600, H * 0.12); g.fillText('SELECT * FROM', W * 0.07, H * 0.15); g.fillStyle = '#fff'; g.fillText('dm_message;', W * 0.07, H * 0.31); g.fillStyle = m ? '#b9efd0' : '#ffb1a8'; g.font = SANS(700, H * 0.125); line(g, m ? 'Asked by Riya' : 'Asked by a stranger', W * 0.07, H * 0.52, W * 0.86); g.fillStyle = m ? '#1f7a55' : BAD; g.fillRect(0, H * 0.66, W, H * 0.34); g.fillStyle = '#fff'; g.font = SANS(780, H * 0.2); g.textAlign = 'center'; g.fillText(m ? '3 rows' : '0 rows', W / 2, H * 0.835); }); }
  /** on: somebody's looking at this floor. there: in Security the report needs its place. */
  step(dt: number, on: boolean, there: boolean): void {
    this.card.root.visible = there; this.t += on ? dt : 0; if (this.t > 3.2) { this.t = 0; this.mine = !this.mine; this.turn.x = Math.PI * 2; this.draw(); if (this.mine) { v.set(-0.7, Y.db + 2.5, 0.75); this.k.fx.wave(v, 1.7, 'good', 2); } else { v.set(1.62, Y.db + 4.12, 0.75); this.k.fx.hit(v, 'bad', 1, FRONT); } }
    const a = this.turn.to(0, dt); this.card.root.rotation.x = Math.abs(a) < 0.002 ? 0 : a; this.card.root.position.y = Y.db + 2.72 + Math.sin(shared.uTime.value / 1.2) * 0.015;
  }
}

// ---------------------------------------------------------------- 1: AWS
/** Where the traffic goes. Built big: people, a load balancer, four tasks, two gateways. Now: people, and one server. */
export class Traffic {
  private big: Wire[] = []; private small: Wire[] = []; private people: THREE.Mesh[] = []; private t = 0; private a = 0; private b = 0;
  constructor(root: THREE.Group) {
    const y = Y.cloud, z = 3.75, from = [-3.3, -1.65, 0, 1.65, 3.3], add = (list: Wire[], ...p: THREE.Vector3[]): void => { const q = new Wire(p, 0.03, '#4d5f68'); list.push(q); root.add(q.mesh); };
    from.forEach((x, i) => { const top = y + 5.55 + 0.3 * Math.cos(i - 2); const m = new THREE.Mesh(slab(0.3, 0.56, 0.06, 0.07, 0.02), solid(6)), lit = lamp(['#ff7a3c', '#ffd27a', '#ffb3b8', '#a9d8f5', '#b9efd0'][i], 0.42), face = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.49), lit); face.position.z = 0.04; m.add(face); m.rotation.set(-0.08, x * 0.06, x * -0.03); m.position.set(x, top + 0.16, z + 0.25); this.people.push(m); root.add(m); add(this.big, V3(x, top - 0.12, z + 0.22), V3(x * 0.8, y + 4.95, z + 0.1), V3(x * 0.62, y + 4.53, z - 0.1)); add(this.small, V3(x, top - 0.12, z + 0.22), V3(x * 0.95 - 0.1, y + 3.4, z + 0.75), V3(x * 0.42 - 0.35, y + 1.35, z + 0.55)); });
    for (const x of [-2.4, -0.8, 0.8, 2.4]) { add(this.big, V3(x * 0.8, y + 3.98, z - 0.02), V3(x * 0.95, y + 3.68, z + 0.16), V3(x, y + 3.36, z - 0.02)); add(this.big, V3(x, y + 2.35, z - 0.02), V3(x * 0.9, y + 2.12, z + 0.16), V3(Math.sign(x) * 1.45 + x * 0.12, y + 1.88, z - 0.02)); }
  }
  step(dt: number, up: number, load: number, gone: number): void {
    this.a += ((up > 0 && gone < 0.12 ? 1 : 0) - this.a) * (1 - Math.exp(-dt * 7)); this.b += ((up > 0 && gone > 0.85 ? 1 : 0) - this.b) * (1 - Math.exp(-dt * 5)); this.t += dt * (0.5 + load * 0.45); const show = Math.max(this.a, this.b);
    this.people.forEach((m, i) => { m.visible = show > 0.02; m.scale.setScalar(Math.max(0.001, show * (1 + 0.06 * Math.sin(this.t * 3 + i * 2)))); }); this.big.forEach((q, i) => { q.begin(this.a); const step = i < 5 ? 0 : (i - 5) % 2 ? 0.62 : 0.32; for (let j = 0; j < 2 + Math.round(load); j++) q.pulse((this.t * 1.1 + hash(i) * 0.7 - step + j / (2 + Math.round(load)) + 4) % 1.12, (i + j) % 3 ? ORANGE : WARM, 0.85); });
    this.small.forEach((q, i) => { q.begin(this.b); for (let j = 0; j < 2; j++) q.pulse((this.t * 0.8 + hash(i + 3) + j / 2) % 1.12, j ? GREEN : ORANGE, 0.85); });
  }
}

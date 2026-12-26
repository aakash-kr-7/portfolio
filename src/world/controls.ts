import * as THREE from 'three';
import { glass, paintable, shared, solid } from './light';
import { LiquidMotion, Spring1 } from './liquid';
import { slab, type Phone } from './phone';

/**
 * Asweare's own controls, lifted off the phone so the glass can be seen from the side: the tab bar, the create button, the
 * three-way switch, the week and the little island that says what just happened. Each one works. Left alone they take turns.
 * The motion is the app's: see liquid.ts. At rest a thumb lies flat, on its way it's a drop.
 */
const F = (w: number, s: number): string => `${w} ${s}px "Hubot Sans Variable", system-ui, sans-serif`, INK = '#17181d', HOT = '#ff5416';
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, now: number) => void;

/** Words and marks, printed on the glass. */
class Decal {
  readonly mesh: THREE.Mesh; private c = document.createElement('canvas'); private t: THREE.CanvasTexture; private was = '';
  constructor(w: number, h: number, private draw: Draw, dense = 460) { this.c.width = Math.round(w * dense); this.c.height = Math.round(h * dense); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; const m = paintable({ transparent: true, depthWrite: false, uniforms: { ...shared, tMap: { value: this.t }, uShow: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D tMap; uniform float uShow, uNight; void main() { vec4 t = texture2D(tMap, vUv); if (t.a < 0.01) discard; gl_FragColor = vec4(t.rgb / max(t.a, 0.01) * mix(1.0, 0.8, uNight), t.a * uShow); }' }); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); this.mesh.renderOrder = 9; }
  paint(key: string, now = 0): void { if (key === this.was) return; this.was = key; const g = this.c.getContext('2d')!; g.clearRect(0, 0, this.c.width, this.c.height); g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineCap = g.lineJoin = 'round'; this.draw(g, this.c.width, this.c.height, now); this.t.needsUpdate = true; }
  set show(x: number) { (this.mesh.material as THREE.ShaderMaterial).uniforms.uShow.value = x; }
}
/** The four places in the app, as marks. s is how big. */
const ICON: Draw[] = [
  (g, x, y) => { g.beginPath(); g.roundRect(x - 26, y - 25, 52, 52, 9); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(x - 13, y - 2, 8, 16, 4); g.roundRect(x + 5, y - 2, 8, 16, 4); g.fill(); g.globalCompositeOperation = 'source-over'; },
  (g, x, y) => { g.beginPath(); g.arc(x - 9, y - 12, 12, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 9, y + 23, 23, 17, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(x + 17, y - 9, 9, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 21, y + 23, 14, 13, 0, Math.PI, 0); g.fill(); },
  (g, x, y) => { g.lineWidth = 6; g.beginPath(); g.arc(x, y, 25, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x + 12, y - 12); g.lineTo(x + 4, y + 5); g.lineTo(x - 12, y + 12); g.lineTo(x - 4, y - 5); g.closePath(); g.fill(); },
  (g, x, y) => { g.lineWidth = 6; g.beginPath(); g.moveTo(x - 25, y + 27); g.lineTo(x - 25, y - 14); g.quadraticCurveTo(x - 25, y - 22, x - 17, y - 22); g.lineTo(x + 17, y - 22); g.quadraticCurveTo(x + 25, y - 22, x + 25, y - 14); g.lineTo(x + 25, y + 7); g.quadraticCurveTo(x + 25, y + 15, x + 17, y + 15); g.lineTo(x - 12, y + 15); g.closePath(); g.stroke(); },
];

/** Makes a round piece of glass this wide and this high, with round ends. */
const size = (m: THREE.Mesh, w: number, h: number, deep: number): void => { ((m.material as THREE.ShaderMaterial).uniforms.uCap.value as THREE.Vector2).set(Math.max(w, 0.001), Math.max(h, 0.001)); m.scale.set(1, 1, deep); };

interface Slide { at: THREE.Vector3; w: number; h: number; stops: number[]; tw: number; th: number; motion: LiquidMotion; place: number; thumb: THREE.Mesh; mark: THREE.Mesh; group: THREE.Group; words: Decal; key: () => string; grow: [number, number]; press: Spring1 }
export type Scene = 'planner' | 'people' | 'discover' | 'messages' | 'post';
const TABS: Scene[] = ['planner', 'people', 'discover', 'messages'];

/** Something for the island to say. Kinds and their order are the app's: see page/island.ts. */
export interface Tell { kind: string; text: string; action?: string }
/** where the island rests: round the camera, at the top of the screen */ const DOT = new THREE.Vector3(0.02, 1.84, 0.2), ISLE = 2.9, FIRST = ['error', 'undo', 'offline', 'sending', 'news', 'live'];

export class Controls {
  private span = 1.3; /** only the island, and larger */ only = false;
  tell(t: Tell): void { this.touched = true; this.queue.push(t); this.queue.sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind)); if (!this.cur) this.told = Math.min(this.told, 0.05); else if (FIRST.indexOf(t.kind) <= FIRST.indexOf(this.cur.kind)) this.told = Math.min(this.told, 0.2); }
  readonly glassy: THREE.Mesh[] = []; readonly root = new THREE.Group(); private bar: Slide; private pill: Slide; private week: Slide; private orb = new THREE.Group(); private swell = new Spring1(0, 17, 0.38); private isle = new THREE.Group(); private isleGlass: THREE.Mesh; private isleWords: Decal; private wide = new Spring1(0, 13, 0.62); private isleW = new Spring1(0.16, 14, 0.6); private away = new Spring1(0, 11, 0.6); private dot: THREE.Mesh; private queue: Tell[] = []; private cur: Tell | null = null; private solo = new Spring1(0, 6, 1); private out = new Spring1(0, 7, 0.72); private wait = 1.4; private turn = 0; private told = 0; private hold: Slide | 'orb' | null = null; private pulled = new THREE.Vector2(); private px = new Spring1(0, 15, 0.4); private py = new Spring1(0, 15, 0.4); private inv = new THREE.Matrix4(); private hit = new THREE.Vector3(); private ray = new THREE.Ray(); private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); /** a finger has been on it */ touched = false; /** another screen */ onScene: (s: Scene) => void = () => {}; onTap: () => void = () => {};
  constructor(phone: Phone) {
    phone.root.add(this.root); const T = (): string => 'x';
    this.bar = this.slide(new THREE.Vector3(0, -1.74, 0.62), 2.2, 0.5, [-0.78, -0.26, 0.26, 0.78], 0.5, 0.4, 1, (g, w, h) => { const u = w / 2.2; ['Planner', 'People', 'Discover', 'Messages'].forEach((s, i) => { const x = w / 2 + (-0.78 + i * 0.52) * u; g.save(); g.fillStyle = g.strokeStyle = INK; g.translate(x, h * 0.4); g.scale(0.78, 0.78); ICON[i](g, 0, 0, 0); g.restore(); g.fillStyle = INK; g.font = F(620, 33); g.fillText(s, x, h * 0.79); }); g.fillStyle = HOT; g.beginPath(); g.arc(w / 2 + (0.78 + 0.075) * u, h * 0.23, 8, 0, 7); g.fill(); }, T, [0.16, 0.14]);
    this.pill = this.slide(new THREE.Vector3(-0.5, 0.98, 0.7), 2.16, 0.36, [-0.72, 0.0, 0.72], 0.68, 0.28, 0, (g, w, h) => { const u = w / 2.16; g.fillStyle = INK; g.font = F(640, 50); ['Everyone', 'Close friends', 'Last bench'].forEach((s, i) => g.fillText(s, w / 2 + (i - 1) * 0.72 * u, h * 0.53)); }, T, [0.14, 0.12]);
    this.week = this.slide(new THREE.Vector3(0.78, 0.0, 0.95), 2.2, 0.56, Array.from({ length: 7 }, (_, i) => (i - 3) * 0.29), 0.27, 0.44, 1, (g, w, h) => { const u = w / 2.2; ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((s, i) => { const x = w / 2 + (i - 3) * 0.29 * u; g.fillStyle = '#5c5a62'; g.font = F(600, 38); g.fillText(s, x, h * 0.31); g.fillStyle = INK; g.font = F(700, 52); g.fillText(String(21 + i), x, h * 0.66); }); }, T, [0.14, 0.16]);
    // the create button: one flat orange disc that swells under a thumb
    const drop = new THREE.Mesh(slab(0.46, 0.46, 0.23, 0.2, 0.09), glass(0.1, HOT, 1.15)); (drop.material as THREE.ShaderMaterial).depthWrite = true; drop.renderOrder = 6; const plus = new Decal(0.3, 0.3, (g, w) => { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(w / 2, w * 0.24); g.lineTo(w / 2, w * 0.76); g.moveTo(w * 0.24, w / 2); g.lineTo(w * 0.76, w / 2); g.stroke(); }); plus.paint('+'); plus.mesh.position.z = 0.13; this.orb.add(drop, plus.mesh); this.glassy.push(drop, plus.mesh); this.root.add(this.orb);
    // the island: a dot until there's something to say
    this.isleGlass = new THREE.Mesh(slab(1, 1, 0.5, 0.16, 0.07), glass(0.08, '#2a2830', 0.72, 0, false, 0.012, true)); (this.isleGlass.material as THREE.ShaderMaterial).depthWrite = true; this.isleGlass.renderOrder = 6; this.isleWords = new Decal(ISLE, 0.5, (g, w, h) => { const c = this.cur ?? { kind: 'undo', text: 'Done.', action: 'Undo' }, u = 460; let size = 74; const all = c.action ? `${c.text}   ${c.action}` : c.text; for (; size > 34; size -= 2) { g.font = F(640, size); if (g.measureText(all).width < (ISLE - 0.72) * u) break; } const tw = g.measureText(all).width, x0 = w / 2 - tw / 2 + 0.13 * u; this.span = tw / u + 0.72; g.textAlign = 'left'; const x = x0 - 0.2 * u; g.lineWidth = 7; g.fillStyle = g.strokeStyle = c.kind === 'error' ? '#ff6b5e' : HOT; g.beginPath(); g.arc(x, h / 2, 15, 0, 7); if (c.kind === 'offline') g.stroke(); else g.fill(); if (c.kind === 'sending') { g.globalAlpha = 0.35; g.lineWidth = 9; g.beginPath(); g.arc(x, h / 2, 26, 0, 7); g.stroke(); g.globalAlpha = 1; } g.fillStyle = '#fff'; g.fillText(c.text, x0, h * 0.52); if (c.action) { g.fillStyle = '#ffa678'; g.fillText(c.action, x0 + g.measureText(`${c.text}   `).width, h * 0.52); } }); this.isleWords.paint('1'); this.isleWords.mesh.position.z = 0.1;
    // the orange light inside it while there's nothing to say
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 28, 20), solid(7, { gloss: 0.05 })); this.root.add(this.dot); this.isle.add(this.isleGlass, this.isleWords.mesh); this.isle.position.set(0.05, 1.86, 0.62); this.glassy.push(this.isleGlass, this.isleWords.mesh); this.root.add(this.isle); this.root.visible = false;
  }
  private slide(at: THREE.Vector3, w: number, h: number, stops: number[], tw: number, th: number, place: number, draw: Draw, key: () => string, grow: [number, number]): Slide {
    const group = new THREE.Group(), base = new THREE.Mesh(slab(w, h, h / 2, 0.15, 0.065), glass(0.085, '#ffffff', 0.62, 0, false, 0.022)), mark = new THREE.Mesh(slab(1, 1, 0.5, 0.04, 0.015), glass(0, '#6a6872', 0.02, 0, true, 0, true)), thumb = new THREE.Mesh(slab(1, 1, 0.5, 0.26, 0.12), glass(0.2, '#ffffff', 0.03, 0.2, false, 0, true)), words = new Decal(w, h, draw); (base.material as THREE.ShaderMaterial).depthWrite = true; /* or the lens focuses on the wall behind it */ base.renderOrder = 6; mark.renderOrder = 7; thumb.renderOrder = 8; words.mesh.position.z = 0.1; mark.position.z = 0.085; group.add(base, mark, thumb, words.mesh); words.paint('1'); this.root.add(group); this.glassy.push(base, mark, thumb, words.mesh);
    const motion = new LiquidMotion(stops[place]); return { at, w, h, stops, tw, th, motion, place, thumb, mark, group, words, key, grow, press: new Spring1(0, 18, 0.5) };
  }
  /** The ray, in the phone's own space, where it crosses the depth a piece floats at. */
  private meet(ray: THREE.Ray, z: number): THREE.Vector3 | null { this.ray.copy(ray).applyMatrix4(this.inv.copy(this.root.matrixWorld).invert()); this.plane.constant = -z; return this.ray.intersectPlane(this.plane, this.hit); }
  private find(ray: THREE.Ray): Slide | 'orb' | null { if (!this.root.visible) return null; let p = this.meet(ray, 0.95); if (p && Math.hypot(p.x - 1.2, p.y + 1.28) < 0.34) return 'orb'; for (const s of [this.week, this.pill, this.bar]) { p = this.meet(ray, s.at.z + 0.1); if (p && Math.abs(p.x - s.at.x) < s.w / 2 + 0.05 && Math.abs(p.y - s.at.y) < s.h / 2 + 0.08) return s; } return null; }
  over(ray: THREE.Ray): boolean { return this.find(ray) !== null; }
  get held(): boolean { return this.hold !== null; }
  down(ray: THREE.Ray): boolean { const f = this.find(ray); if (!f) return false; this.hold = f; this.touched = true; this.wait = 7; this.onTap(); if (f === 'orb') { this.meet(ray, 0.95); this.pulled.set(this.hit.x, this.hit.y); } else f.press.v = 6; this.move(ray, true); return true; }
  move(ray: THREE.Ray, first = false): void { const h = this.hold; if (!h) return; if (h === 'orb') { const p = this.meet(ray, 0.95); if (p && !first) { this.px.x += (Math.tanh((p.x - this.pulled.x) * 1.6) * 0.2 - this.px.x) * 0.5; this.py.x += (Math.tanh((p.y - this.pulled.y) * 1.6) * 0.2 - this.py.x) * 0.5; } return; } const p = this.meet(ray, h.at.z + 0.1); if (p) h.motion.hold(Math.max(h.stops[0], Math.min(h.stops[h.stops.length - 1], p.x - h.at.x))); }
  up(): void { const h = this.hold; this.hold = null; if (!h) return; this.wait = 6; if (h === 'orb') { this.onScene('post'); this.told = 0; return; } const i = h.stops.reduce((b, s, j) => (Math.abs(s - h.motion.aim) < Math.abs(h.stops[b] - h.motion.aim) ? j : b), 0); h.motion.release(h.stops[i]); this.land(h, i); }
  private land(s: Slide, i: number): void { s.place = i; if (s === this.bar) this.onScene(TABS[i]); else this.done(); }
  private done(): void { this.cur = null; this.isleWords.paint('done'); this.told = 2.4; }
  private fly(s: Slide, i: number): void { s.motion.fly(s.stops[i]); this.land(s, i); }
  /** Nobody's touching it: one control at a time shows what it does. */
  private demo(): void { const t = this.turn++ % 6; this.wait = 1.9; if (t === 0) this.fly(this.bar, 0); else if (t === 1) this.fly(this.pill, (this.pill.place + 1) % 3); else if (t === 2) this.fly(this.week, (this.week.place + 3) % 7); else if (t === 3) { this.swell.v = 9; this.onScene('post'); this.wait = 3.2; } else if (t === 4) this.fly(this.bar, 3); else this.fly(this.bar, 1); }
  step(dt: number, on: boolean, now: number): void {
    const o = this.out.to(on ? 1 : 0, dt); this.root.visible = o > 0.02; if (!this.root.visible) return; if (on && !this.hold && !this.only && (this.wait -= dt) < 0) this.demo(); this.told -= dt; if (this.queue.length && this.told < 0) { this.cur = this.queue.shift()!; this.isleWords.paint(`${this.cur.kind}${this.cur.text}${Math.random()}`); this.told = this.cur.kind === 'sending' ? 1.8 : this.queue.length ? 1.9 : 3.2; } else if (this.cur && this.told < 0 && !this.queue.length) this.cur = null; const solo = this.solo.to(this.only ? 1 : 0, dt), rest = 1 - Math.min(1, Math.max(0, solo));
    [this.bar, this.pill, this.week].forEach((s, i) => {
      const e = Math.max(0, Math.min(1.1, o * 1.5 - i * 0.18)) * rest, m = s.motion; s.group.visible = e > 0.02; m.tick(dt); const p = s.press.to(this.hold === s ? 1 : 0, dt), l = Math.max(0, m.lift), v = m.shape(s.tw, s.th, s.grow[0], s.grow[1], m.start, m.end); s.group.position.set(s.at.x * (0.6 + 0.4 * e), s.at.y + Math.sin(now * 0.9 + i * 2) * 0.012, 0.14 + (s.at.z - 0.14) * e); s.group.scale.setScalar((0.82 + 0.18 * e) * (1 + p * 0.02)); s.group.rotation.set(Math.sin(now * 0.7 + i) * 0.012, Math.sin(now * 0.55 + i * 1.7) * 0.02, 0);
      s.thumb.visible = l > 0.03; s.thumb.position.set(v.mid, 0, 0.12 + l * 0.14); size(s.thumb, v.w, v.h, 0.35 + l * 0.75); const flat = 1 - Math.min(1, l * 1.6); s.mark.visible = flat > 0.02; s.mark.position.x = v.mid; size(s.mark, v.w * (0.94 + 0.06 * flat), v.h, 1); (s.mark.material as THREE.ShaderMaterial).uniforms.uBody.value = 0.15 * flat; s.words.show = Math.min(1, e * 1.4);
    });
    const sw = this.swell.to(this.hold === 'orb' ? 1 : 0, dt), x = this.px.to(0, this.hold === 'orb' ? 0 : dt), y = this.py.to(0, this.hold === 'orb' ? 0 : dt), far = Math.hypot(x, y); this.orb.visible = rest > 0.05; this.orb.position.set(1.2 + x, -1.28 + y, 0.95 * Math.min(1, o) + sw * 0.05); this.orb.scale.set((1 + sw * 0.2) * (1 + far * 0.5), (1 + sw * 0.2) * (1 - far * 0.4), 1 + sw * 0.5); this.orb.rotation.z = far > 0.01 ? Math.atan2(y, x) * Math.min(1, far * 8) * 0 : 0;
    // a small pill at the top of the screen, which opens when there's something to say
    const talks = this.told > 0 && (this.only ? !!this.cur : true), k = this.wide.to(talks ? 1 : 0, dt), fly = this.away.to(talks ? 1 : 0, dt), big = this.only ? 1 : 0.62 + 0.38 * Math.min(1, Math.max(0, solo)), w = this.isleW.to(talks ? this.span : 0.16, dt), open = Math.min(1, Math.max(0, k));
    const thin = this.only ? 0.17 : 0.12, H = thin + (0.42 - thin) * Math.min(1, open * 2.2); size(this.isleGlass, Math.max(this.only ? 0.56 : H, w * Math.min(1, open * 1.15)), H, 1); this.isle.visible = o > 0.5 && (this.only || k > 0.03); this.isleWords.mesh.visible = k > 0.5; this.isleWords.show = Math.max(0, Math.min(1, (k - 0.62) * 3.2)); this.isleWords.mesh.scale.setScalar(0.94 + 0.06 * open); this.isle.scale.setScalar(big);
    const f = Math.min(1, Math.max(0, fly)); this.isle.position.set(DOT.x + (0.02 - DOT.x) * f, DOT.y + (1.72 - DOT.y) * f, DOT.z + (0.8 - DOT.z) * f); this.dot.position.copy(this.isle.position); this.dot.position.x += 0.17 * big; this.dot.position.z += 0.1; this.dot.visible = o > 0.5 && this.only; this.dot.scale.setScalar(0.8 * (1 - Math.min(1, open * 3)) + 0.001);
  }
}

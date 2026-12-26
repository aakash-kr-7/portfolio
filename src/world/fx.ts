import * as THREE from 'three';
import { FLOOR_Y, NOISE, paintable, shared } from './light';

/**
 * What a hit leaves behind. When two things meet there's a ring that runs out from where they touched, sparks if it was
 * metal, dust if it was stone, and a flash that really lights the room for a moment (uHitP in light.ts). Everything
 * comes out of four fixed pools, so a busy second costs the same as a quiet one.
 */
export type Look = 'steel' | 'stone' | 'hot' | 'bad' | 'good' | 'ink' | 'glass';
const COLOR: Record<Look, [number, number, number]> = { steel: [1, 0.80, 0.50], stone: [1, 0.93, 0.82], hot: [1, 0.40, 0.10], bad: [1, 0.10, 0.05], good: [0.28, 1, 0.52], ink: [1, 0.33, 0.09], glass: [0.80, 0.95, 1] };
const RINGS = 40, SPARKS = 260, PUFFS = 110, TRAILS = 7, LINKS = 18, LIGHTS = 3, UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
interface Ring { p: THREE.Vector3; n: THREE.Vector3; c: readonly number[]; r: number; t: number; life: number; thick: number; k: number }
interface Spark { p: THREE.Vector3; v: THREE.Vector3; c: readonly number[]; t: number; life: number; w: number; g: number; drag: number }
interface Puff { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; r: number; a: number; q: number; dark: number }
interface Light { p: THREE.Vector3; c: readonly number[]; t: number; life: number; k: number; f: number }

/** One quad drawn many times, each with a few numbers of its own. */
class Pool {
  readonly mesh: THREE.Mesh; private a: Record<string, THREE.InstancedBufferAttribute> = {}; private g = new THREE.InstancedBufferGeometry();
  constructor(max: number, fields: Record<string, number>, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform> = {}) {
    const q = new THREE.PlaneGeometry(2, 2); this.g.index = q.index; this.g.setAttribute('position', q.getAttribute('position')); for (const [n, size] of Object.entries(fields)) { const b = this.a[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, b); } this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, paintable({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  set(i: number, n: string, ...v: number[]): void { (this.a[n].array as Float32Array).set(v, i * v.length); }
  count(n: number): void { this.g.instanceCount = n; this.mesh.visible = n > 0; for (const b of Object.values(this.a)) { b.clearUpdateRanges(); if (n) { b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } } }
}

export class Fx {
  readonly root = new THREE.Group(); /** the switch in Settings */ on = true; private rings: Ring[] = []; private sparks: Spark[] = []; private puffs: Puff[] = []; private lights: Light[] = [];
  private ringP = new Pool(RINGS, { aP: 3, aN: 3, aC: 3, aR: 3 }, 'attribute vec3 aP, aN, aC, aR; varying vec2 vQ; varying vec3 vC, vR; void main() { vQ = position.xy; vC = aC; vR = aR; vec3 a = normalize(abs(aN.y) > 0.9 ? cross(aN, vec3(1.0, 0.0, 0.0)) : cross(vec3(0.0, 1.0, 0.0), aN)), b = cross(aN, a); gl_Position = projectionMatrix * viewMatrix * vec4(aP + (a * position.x + b * position.y) * aR.x, 1.0); }',
    // x: size, y: how far through its life, z: how bright
    'varying vec2 vQ; varying vec3 vC, vR; void main() { float r = length(vQ); if (r > 1.0) discard; float e = 1.0 - pow(1.0 - vR.y, 3.0), at = 0.12 + 0.82 * e, w = mix(0.20, 0.035, e), d = (r - at) / w, a = exp(-d * d) + 0.07 * smoothstep(at, 0.0, r) * (1.0 - e); a *= (1.0 - vR.y) * vR.z; if (a < 0.003) discard; gl_FragColor = vec4(vC * a * 1.7, a * 0.12); }');
  private sparkP = new Pool(SPARKS, { aP: 3, aV: 3, aC: 3, aS: 2 }, 'attribute vec3 aP, aV, aC; attribute vec2 aS; varying vec2 vQ; varying vec3 vC; void main() { vQ = position.xy; vC = aC; vec4 p = viewMatrix * vec4(aP, 1.0); vec3 v = mat3(viewMatrix) * aV; float l = length(v.xy); vec2 d = l > 0.001 ? v.xy / l : vec2(1.0, 0.0); float len = aS.x + min(l * aS.y, 0.55); p.xy += d * position.x * len + vec2(-d.y, d.x) * position.y * aS.x; gl_Position = projectionMatrix * p; }',
    'varying vec2 vQ; varying vec3 vC; void main() { float a = smoothstep(1.0, 0.1, abs(vQ.y)) * smoothstep(1.0, 0.55, abs(vQ.x)); if (a < 0.01) discard; gl_FragColor = vec4(vC * a, a * 0.15); }');
  private puffP = new Pool(PUFFS, { aP: 3, aS: 4 }, 'attribute vec3 aP; attribute vec4 aS; varying vec2 vQ; varying vec4 vS; varying vec3 vW; void main() { vQ = position.xy; vS = aS; vec4 p = viewMatrix * vec4(aP, 1.0); p.xy += position.xy * aS.x; vW = aP; gl_Position = projectionMatrix * p; }',
    `${NOISE} varying vec2 vQ; varying vec4 vS; varying vec3 vW; uniform vec3 uRoom, uLampCol, uW; void main() { float r = length(vQ); if (r > 1.0) discard; float n = n3(vec3(vQ * 1.7, vS.z)) * 0.65 + n3(vec3(vQ * 4.1, vS.z + 3.0)) * 0.35, a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * vS.y; if (a < 0.004) discard; float up = 0.5 + 0.5 * vQ.y; vec3 c = mix(vec3(1.0, 0.95, 0.88), uRoom, 0.25) * (uW.x * (0.5 + 1.3 * up) + uW.y * 0.8) + uLampCol * uW.z * 0.10; c = mix(c, c * vec3(0.10, 0.09, 0.10), vS.w); gl_FragColor = vec4(c * a, a); }`);
  // --- a tail of light behind anything that rolls
  private tail: THREE.Mesh; private tp: THREE.BufferAttribute; private td: THREE.BufferAttribute; private tk: THREE.BufferAttribute; private tails = 0;
  constructor() {
    this.root.add(this.puffP.mesh, this.ringP.mesh, this.sparkP.mesh); this.puffP.mesh.renderOrder = 7; const n = TRAILS * LINKS, g = new THREE.BufferGeometry(), dyn = (size: number): THREE.BufferAttribute => { const b = new THREE.BufferAttribute(new Float32Array(n * 2 * size), size); b.setUsage(THREE.DynamicDrawUsage); return b; }; this.tp = dyn(3); this.td = dyn(3); this.tk = dyn(3); g.setAttribute('position', this.tp); g.setAttribute('aD', this.td); g.setAttribute('aK', this.tk); const ix: number[] = []; for (let t = 0; t < TRAILS; t++) for (let i = 0; i < LINKS - 1; i++) { const q = (t * LINKS + i) * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } g.setIndex(ix);
    // aK: which side, how wide, how bright (below zero is steel)
    this.tail = new THREE.Mesh(g, paintable({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, uniforms: { ...shared }, vertexShader: 'attribute vec3 aD, aK; varying vec2 vK; void main() { vec4 p = viewMatrix * vec4(position, 1.0); vec2 d = (mat3(viewMatrix) * aD).xy; d /= max(length(d), 0.0001); p.xy += vec2(-d.y, d.x) * aK.x * aK.y; vK = aK.xz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 uHot; varying vec2 vK; void main() { float s = 1.0 - vK.x * vK.x, b = abs(vK.y), a = s * s * b; if (a < 0.003) discard; vec3 c = vK.y < 0.0 ? vec3(1.0, 0.86, 0.70) : mix(uHot, vec3(1.0, 0.78, 0.45), s * s * b); gl_FragColor = vec4(c * a * 1.35, a * 0.85); }' })); this.tail.frustumCulled = false; this.tail.renderOrder = 6; this.root.add(this.tail);
  }

  private eye = 0; private reach = 99;
  /** Nothing is made for a floor nobody is looking at. */
  see(y: number, dist: number): void { this.eye = y; this.reach = 5 + dist * 0.45; }
  private off(p: THREE.Vector3): boolean { return !this.on || Math.abs(p.y - this.eye) > this.reach; }

  // ------------------------------------------------------------------ the words for it

  ring(p: THREE.Vector3, size: number, look: Look = 'stone', n: THREE.Vector3 = UP, life = 0.55, k = 1): void { if (this.off(p)) return; if (this.rings.length >= RINGS) this.rings.shift(); this.rings.push({ p: p.clone().addScaledVector(n, 0.015), n, c: COLOR[look], r: size, t: 0, life, thick: 1, k }); }
  /** Rings in the air, one after another: a sound, or a signal. They face the reader, or lie flat on whatever they come from. */
  wave(p: THREE.Vector3, size: number, look: Look = 'steel', n = 3, face: THREE.Vector3 = FRONT): void { for (let i = 0; i < n; i++) this.ring(p, size * (1 - i * 0.16), look, face, 0.9 + i * 0.22, 0.6 - i * 0.13); }
  spark(p: THREE.Vector3, n: number, speed: number, look: Look = 'steel', dir: THREE.Vector3 | null = null, size = 1): void {
    if (this.off(p)) return; const c = COLOR[look]; for (let i = 0; i < n; i++) { if (this.sparks.length >= SPARKS) this.sparks.shift(); const a = rnd(0, 6.283), up = rnd(0.1, 1), v = new THREE.Vector3(Math.cos(a) * rnd(0.4, 1), up, Math.sin(a) * rnd(0.3, 1)).multiplyScalar(speed * rnd(0.45, 1)); if (dir) v.addScaledVector(dir, speed * 0.9); const b = rnd(1.6, 3.6); this.sparks.push({ p: p.clone(), v, c: [c[0] * b, c[1] * b, c[2] * b], t: 0, life: rnd(0.28, 0.75), w: rnd(0.010, 0.022) * size, g: 13, drag: 1.1 }); }
  }
  dust(p: THREE.Vector3, n: number, wide: number, size = 1, dark = 0, rise = 0.25): void {
    if (this.off(p)) return; for (let i = 0; i < n; i++) { if (this.puffs.length >= PUFFS) this.puffs.shift(); const a = (i + Math.random()) / n * 6.283; this.puffs.push({ p: p.clone().add(new THREE.Vector3(Math.cos(a) * wide * 0.25, 0.04, Math.sin(a) * wide * 0.2)), v: new THREE.Vector3(Math.cos(a) * wide * rnd(1.4, 2.6), rnd(0.2, 1) * rise * 3, Math.sin(a) * wide * rnd(1, 2)), t: 0, life: rnd(0.7, 1.35), r: rnd(0.12, 0.24) * size, a: rnd(0.35, 0.6) * (dark ? 0.9 : 0.75), q: rnd(0, 60), dark }); }
  }
  /** A light that goes on and straight off again, and lands on whatever is near it on that floor. */
  flash(p: THREE.Vector3, look: Look, k = 1, life = 0.3): void { if (this.off(p)) return; let f = 0; for (let i = 1; i < 11; i++) if (p.y > FLOOR_Y[i] - 0.3) f = i; if (p.x > 8.6) f = 11; const l = { p: p.clone(), c: COLOR[look], t: 0, life, k, f }; if (this.lights.length < LIGHTS) this.lights.push(l); else { let old = 0; this.lights.forEach((x, i) => { if (x.k * (1 - x.t / x.life) < this.lights[old].k * (1 - this.lights[old].t / this.lights[old].life)) old = i; }); this.lights[old] = l; } }
  /** The strokes the app draws round V when something's done: short, dry, and only a few. */
  ink(p: THREE.Vector3, size = 1): void { if (this.off(p)) return; const c = COLOR.ink; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.25 + i * 0.46, d = new THREE.Vector3(Math.cos(a) * s, Math.sin(a), 0.1); if (this.sparks.length >= SPARKS) this.sparks.shift(); this.sparks.push({ p: p.clone().addScaledVector(d, 0.95 * size), v: d.multiplyScalar(5.2 * size), c: [c[0] * 1.15, c[1] * 1.15, c[2] * 1.15], t: 0, life: 0.5, w: 0.05 * size, g: 0, drag: 7 }); } }

  /** Something lands. power 0.3 is a marble on a rail, 1 is a crate, 2 is the press. */
  hit(p: THREE.Vector3, look: Look, power = 0.5, n: THREE.Vector3 = UP): void {
    if (this.off(p)) return; const metal = look !== 'stone' && look !== 'glass'; this.ring(p, 0.35 + power * 1.0, look, n, 0.32 + power * 0.18, Math.min(1, 0.35 + power * 0.6)); if (metal) this.spark(p, Math.round(3 + power * 13), 1.7 + power * 2.5, look, n === UP ? null : n); if (power > 0.55 || look === 'stone') this.dust(p, Math.round(3 + power * 6), 0.45 + power * 0.55, 0.7 + power * 0.7); this.flash(p, look, power * 0.9, 0.16 + power * 0.13);
  }

  /** A tail for one ball this frame. at gives where it was some seconds ago, or null when it wasn't anywhere. */
  trail(at: (ago: number, out: THREE.Vector3) => boolean, r: number, k: number, steel = false): void {
    if (!this.on || this.tails >= TRAILS || k < 0.02) return; const b = this.tails++ * LINKS * 2, P = this.tp.array as Float32Array, D = this.td.array as Float32Array, K = this.tk.array as Float32Array, a = Fx.a, c = Fx.b; let last = false;
    for (let i = 0; i < LINKS; i++) { const ok = at(i * 0.022, a); if (!ok) a.copy(c); const go = i ? Fx.d.copy(c).sub(a) : Fx.d.set(0.001, 0, 0), far = go.lengthSq() > 2.2; const f = 1 - i / (LINKS - 1), w = r * (0.25 + 0.72 * f), glow = !ok || far || (i > 0 && !last) ? 0 : k * f * f * Math.min(1, (i + 0.5) * 0.6); last = ok; for (const s of [0, 1]) { const q = (b + i * 2 + s) * 3; P[q] = a.x; P[q + 1] = a.y; P[q + 2] = a.z; D[q] = go.x; D[q + 1] = go.y; D[q + 2] = go.z; K[q] = s ? 1 : -1; K[q + 1] = w; K[q + 2] = steel ? -glow * 0.6 : glow; } c.copy(a); }
    for (const s of [0, 1]) { const q = (b + s) * 3; for (let j = 0; j < 3; j++) D[q + j] = D[q + 6 + j]; }
  }
  private static a = new THREE.Vector3(); private static b = new THREE.Vector3(); private static d = new THREE.Vector3();
  /** Call before the trails of a frame. */
  begin(): void { this.tails = 0; }
  clear(): void { this.rings = []; this.sparks = []; this.puffs = []; this.lights = []; }

  step(dt: number): void {
    const alive = <T extends { t: number; life: number }>(l: T[]): T[] => { for (const x of l) x.t += dt; return l.some((x) => x.t >= x.life) ? l.filter((x) => x.t < x.life) : l; };
    this.rings = alive(this.rings); this.sparks = alive(this.sparks); this.puffs = alive(this.puffs); this.lights = alive(this.lights);
    this.rings.forEach((r, i) => { const R = this.ringP; R.set(i, 'aP', r.p.x, r.p.y, r.p.z); R.set(i, 'aN', r.n.x, r.n.y, r.n.z); R.set(i, 'aC', r.c[0], r.c[1], r.c[2]); R.set(i, 'aR', r.r, r.t / r.life, r.k); }); this.ringP.count(this.rings.length);
    this.sparks.forEach((s, i) => { const S = this.sparkP; s.v.y -= s.g * dt; s.v.multiplyScalar(Math.exp(-s.drag * dt)); s.p.addScaledVector(s.v, dt); if (s.g && s.v.y < 0 && Math.abs(s.p.x) < 3.7 && Math.abs(s.p.z) < 2.15) for (const y of FLOOR_Y) if (s.p.y < y + 0.02 && s.p.y > y - 0.25) { s.p.y = y + 0.02; s.v.y *= -0.42; s.v.x *= 0.7; s.v.z *= 0.7; break; } const f = 1 - s.t / s.life, k = s.g ? f * f : Math.min(1, f * 2.4); S.set(i, 'aP', s.p.x, s.p.y, s.p.z); S.set(i, 'aV', s.v.x, s.v.y, s.v.z); S.set(i, 'aC', s.c[0] * k, s.c[1] * k, s.c[2] * k); S.set(i, 'aS', s.w * (s.g ? 0.6 + 0.4 * f : Math.min(1, f * 3)), s.g ? 0.028 : 0.05); }); this.sparkP.count(this.sparks.length);
    this.puffs.forEach((q, i) => { const P = this.puffP, k = q.t / q.life; q.v.multiplyScalar(Math.exp(-dt * 3.4)); q.p.addScaledVector(q.v, dt); q.p.y += dt * (q.dark ? 0.7 : 0.10); P.set(i, 'aP', q.p.x, q.p.y, q.p.z); P.set(i, 'aS', q.r * (1 + 2.6 * (1 - (1 - k) ** 2)), q.a * Math.min(1, k * 9) * (1 - k) ** 1.4, q.q + k * 0.7, q.dark); }); this.puffP.count(this.puffs.length);
    for (let i = 0; i < LIGHTS; i++) { const l = this.lights[i], P = shared.uHitP.value[i], C = shared.uHitC.value[i]; if (!l) { P.set(0, -99, 0, -1); C.set(0, 0, 0); continue; } const f = 1 - l.t / l.life, k = l.k * f * f * Math.min(1, l.t * 60 + 0.35) * 2.6; P.set(l.p.x, l.p.y, l.p.z, l.f); C.set(l.c[0] * k, l.c[1] * k, l.c[2] * k); }
    { const K = this.tk.array as Float32Array; for (let i = this.tails * LINKS * 2 * 3; i < K.length; i += 3) K[i + 2] = 0; this.tail.visible = this.tails > 0; this.tail.geometry.setDrawRange(0, this.tails * (LINKS - 1) * 6); for (const b of [this.tp, this.td, this.tk]) b.needsUpdate = true; }
  }
}
export { FRONT, UP };

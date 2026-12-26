import * as THREE from 'three';
import { ENV, paintable, printed, shared, solid } from './light';
import { slab } from './phone';

/** The three things every live floor is made of: cards with real words on them, wires with something running in them, and walls of small lights. */
export const SANS = (weight: number, size: number): string => `${weight} ${size}px "Digits", "Hubot Sans Variable", system-ui, sans-serif`;
export const MONO = (weight: number, size: number): string => `${weight} ${size}px "Geist Mono Variable", monospace`;
export const INK = '#17181d', MILK = '#fbf8f1', HOT = '#ff5416', GOOD = '#5dffa0', BAD = '#ff3b30';
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** A card with thickness. It's only drawn again when its key changes. */
export class Card {
  readonly root = new THREE.Group(); readonly mat: THREE.ShaderMaterial; private c = document.createElement('canvas'); private t: THREE.CanvasTexture; private was = '';
  constructor(readonly w: number, readonly h: number, o: { dense?: number; r?: number; deep?: number; body?: number; glow?: number } = {}) {
    const dense = o.dense ?? 230, deep = o.deep ?? 0.07; this.c.width = Math.round(w * dense); this.c.height = Math.round(h * dense);
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.mat = printed(this.t); this.mat.uniforms.uGlow.value = o.glow ?? 0.55;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat); face.position.z = deep / 2 + 0.004; this.root.add(new THREE.Mesh(slab(w, h, o.r ?? 0.09, deep, 0.016), solid(o.body ?? 0)), face);
  }
  /** Gone for good: the graphics card gets its memory back. */
  free(): void { this.root.removeFromParent(); this.t.dispose(); this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
  /** `bg` fills the face up to its round corners before anything is drawn on it. */
  paint(key: string, bg: string, draw: Draw): void {
    if (key === this.was) return; this.was = key; const g = this.c.getContext('2d')!, { width: W, height: H } = this.c; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, H * 0.16); g.fill(); g.textAlign = 'left'; g.textBaseline = 'middle'; draw(g, W, H); this.t.needsUpdate = true;
  }
}
/** Writes a line, and squeezes it until it fits. */
export const line = (g: CanvasRenderingContext2D, s: string, x: number, y: number, most: number): void => { const w = g.measureText(s).width, k = Math.min(1, most / w); g.save(); g.translate(x, y); g.scale(k, k); g.fillText(s, 0, 0); g.restore(); };

const HEADS = 6;
/** A cable. What runs in it is only light: up to six pulses, each at its own place from 0 to 1. */
export class Wire {
  readonly mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>; private n = 0; readonly curve: THREE.CatmullRomCurve3;
  constructor(points: THREE.Vector3[], r = 0.022, base = '#3a4a52', tail = 0.7) {
    this.curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.35); const long = this.curve.getLength();
    const mat = paintable({
      transparent: true, uniforms: { ...shared, uBase: { value: new THREE.Color(base) }, uHead: { value: Array.from({ length: HEADS }, () => new THREE.Vector4(-9, 0, 0, 0)) }, uTail: { value: Math.min(0.5, tail / long) }, uShown: { value: 1 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vP, vN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      /* bright at the head, and it fades out behind it. The sign of the tail says which way it's going */
      fragmentShader: /* glsl */ `${ENV} varying vec2 vUv; varying vec3 vP, vN; uniform vec3 uBase; uniform vec4 uHead[${HEADS}]; uniform float uTail, uShown;
      void main() { vec3 n = normalize(vN); int f = floorAt(vP); vec3 c = uBase * lit(vP, n, f) * 0.8; for (int i = 0; i < ${HEADS}; i++) { float d = uHead[i].x - vUv.x, b = d > 0.0 ? exp(-d * 3.2 / uTail) : exp(d * 34.0 / uTail); c += uHead[i].yzw * b * 5.0; } gl_FragColor = vec4(min(faded(c, f, vP), vec3(9.0)), uShown); }`,
    });
    this.u = mat.uniforms; this.mesh = new THREE.Mesh(new THREE.TubeGeometry(this.curve, Math.max(12, Math.round(long * 9)), r, 7), mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  begin(shown = 1): void { this.n = 0; this.u.uShown.value = shown; this.mesh.visible = shown > 0.02; for (const h of this.u.uHead.value as THREE.Vector4[]) h.x = -9; }
  pulse(k: number, c: THREE.Color, bright = 1): void { if (this.n >= HEADS || k < 0 || k > 1.3) return; (this.u.uHead.value as THREE.Vector4[])[this.n++].set(k, c.r * bright, c.g * bright, c.b * bright); }
  at(k: number, out: THREE.Vector3): THREE.Vector3 { return this.curve.getPoint(Math.min(1, Math.max(0, k)), out); }
}

/** A wall of small keys. Any of them can be lit, and goes out by itself. */
export class Keys {
  readonly mesh: THREE.InstancedMesh; private on: Float32Array; private hue: Float32Array; private a: THREE.InstancedBufferAttribute;
  constructor(readonly cols: number, readonly rows: number, stepX: number, stepY: number, size: [number, number]) {
    const n = cols * rows, g = new THREE.BoxGeometry(size[0], size[1], 0.05); this.on = new Float32Array(n); this.hue = new Float32Array(n); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aOn', this.a);
    this.mesh = new THREE.InstancedMesh(g, paintable({
      uniforms: { ...shared, uGood: { value: new THREE.Color(GOOD) } },
      vertexShader: 'attribute vec2 aOn; varying vec2 vOn; varying vec3 vP, vN; void main() { vOn = aOn; vec4 w = modelMatrix * instanceMatrix * vec4(position + vec3(0.0, 0.0, aOn.x * 0.05), 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `${ENV} varying vec2 vOn; varying vec3 vP, vN; uniform vec3 uGood; void main() { int f = floorAt(vP); vec3 n = normalize(vN), c = uPal[3] * 0.8 * lit(vP, n, f) + (vOn.y > 1.5 ? vec3(1.0, 0.93, 0.8) : vOn.y > 0.5 ? uGood : uHot) * vOn.x * 3.4; gl_FragColor = vec4(min(faded(c, f, vP), vec3(9.0)), 1.0); }`,
    }), n);
    const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, m.makeTranslation((i % cols - (cols - 1) / 2) * stepX, ((rows - 1) / 2 - Math.floor(i / cols)) * stepY, 0)); this.mesh.frustumCulled = false;
  }
  /** hue: 0 orange, 1 green, 2 warm white */
  hit(i: number, hue: 0 | 1 | 2, power = 1): void { if (this.on[i] > power) return; this.on[i] = power; this.hue[i] = hue; }
  where(i: number, out: THREE.Vector3): THREE.Vector3 { const m = new THREE.Matrix4(); this.mesh.getMatrixAt(i, m); return out.setFromMatrixPosition(m).add(this.mesh.position); }
  step(dt: number): void { const e = Math.exp(-dt * 1.7); for (let i = 0; i < this.on.length; i++) { this.on[i] *= e; this.a.setXY(i, this.on[i], this.hue[i]); } this.a.needsUpdate = true; }
}

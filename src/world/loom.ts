import * as THREE from 'three';
import schema from '../data/schema.json';
import { ENV, paintable, shared, solid } from './light';

/**
 * Asweare's real schema, strung on the face of the database wheel: a pin for each of the 137 tables and a thread for
 * each of the 230 foreign keys. src/data/schema.json holds the shape of it and no names.
 */
export const GROUPS = schema.groups as Array<[string, number]>;
/** One colour for each group. Messages are orange, like the message everywhere else. */
export const THREAD = ['#7c1f38', '#ff5416', '#1c6b52', '#c2407a', '#2f7fae', '#2b2f3a'];
const RIM = 1.965, Z0 = 0.3;

export class Loom {
  readonly root = new THREE.Group(); private mat: THREE.ShaderMaterial; private grow = 0; private pick = -1; private fade = 0;
  constructor(at: [number, number, number]) {
    this.root.position.set(at[0], at[1], at[2]); const group: number[] = []; GROUPS.forEach(([, n], g) => { for (let i = 0; i < n; i++) group.push(g); });
    const N = group.length, spot = (i: number): [number, number] => { const a = Math.PI / 2 - (i + group[i] * 0.9) / (N + GROUPS.length * 0.9) * Math.PI * 2; return [Math.cos(a) * RIM, Math.sin(a) * RIM]; };
    const A: number[] = [], B: number[] = [], I: number[] = []; const put = (a: number[], b: number[], order: number, g: number, r: number): void => { A.push(...a); B.push(...b); I.push(order, g, r); };
    for (let i = 0; i < N; i++) { const [x, y] = spot(i); put([x, y, Z0 - 0.2], [x, y, Z0 + 0.1], -1, group[i], 0.026); }
    const edges = (schema.edges as Array<[number, number]>).filter(([a, b]) => a !== b).sort((p, q) => p[0] - q[0]); edges.forEach(([a, b], i) => { const p = spot(a), q = spot(b), z = Z0 + 0.03 + (i * 0.618 % 1) * 0.05; put([...p, z], [...q, z], i / edges.length, group[a], 0.0088); });
    const bar = new THREE.CylinderGeometry(1, 1, 1, 7, 1, false), g = new THREE.InstancedBufferGeometry(); g.index = bar.index; g.setAttribute('position', bar.getAttribute('position')); g.setAttribute('normal', bar.getAttribute('normal')); g.instanceCount = I.length / 3;
    for (const [n, a] of [['aA', A], ['aB', B], ['aI', I]] as const) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), 3));
    this.mat = paintable({
      uniforms: { ...shared, uGrow: { value: 0 }, uPick: { value: -1 }, uFade: { value: 0 }, uCol: { value: THREAD.map((c) => new THREE.Color(c)) } },
      vertexShader: /* glsl */ `attribute vec3 aA, aB, aI; uniform float uGrow, uPick, uFade; varying vec3 vP, vN; varying float vG, vOff;
      void main() {
        float k = aI.x < 0.0 ? smoothstep(0.0, 0.25, uGrow) : clamp((uGrow * 1.25 - 0.1 - aI.x) / 0.15, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k); vG = aI.y; vOff = uPick < -0.5 || abs(uPick - aI.y) < 0.5 ? 0.0 : uFade;
        vec3 d = aB - aA, t = normalize(d), s = normalize(cross(t, abs(t.z) > 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0))), u = cross(s, t); float r = aI.z * step(0.001, k) * (aI.x < 0.0 ? 1.0 : mix(1.0, 0.45, vOff) + (vOff < 0.01 ? uFade * step(-0.5, uPick) * 0.5 : 0.0));
        vec3 p = aA + d * (position.y + 0.5) * k + (s * position.x + u * position.z) * r; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * (s * normal.x + u * normal.z + t * normal.y)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `${ENV} varying vec3 vP, vN; varying float vG, vOff; uniform vec3 uCol[6];
      void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); int f = floorAt(vP); vec3 c = uCol[int(vG + 0.5)]; c = mix(c, vec3(0.62, 0.58, 0.5), vOff * 0.85); gl_FragColor = vec4(c * (lit(vP, n, f) * 0.85 + 0.12) + seen(vP, reflect(-v, n), 0.3, f) * fres(dot(n, v), 0.04) * 0.4, 1.0); }`,
    });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.root.add(m);
    // a brass hoop to hold the pins, so they don't stand on the pockets
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.034, 12, 160), solid(12)); hoop.position.z = Z0 - 0.17; this.root.add(hoop); this.root.visible = false;
  }
  /** on: 0 to 1, how much of it is strung. pick: which group to bring forward, or -1. */
  step(dt: number, on: number, pick: number, turn: number): void {
    this.grow += (on - this.grow) * Math.min(1, dt * (on > this.grow ? 2.4 : 5)); if (Math.abs(on - this.grow) < 0.002) this.grow = on; this.root.visible = this.grow > 0.004; if (!this.root.visible) return;
    if (pick >= 0) this.pick = pick; this.fade += ((pick >= 0 ? 1 : 0) - this.fade) * Math.min(1, dt * 9); const u = this.mat.uniforms; u.uGrow.value = this.grow; u.uPick.value = this.fade > 0.01 ? this.pick : -1; u.uFade.value = this.fade; this.root.rotation.z = turn; const s = 0.96 + 0.04 * Math.min(1, this.grow * 5); this.root.scale.set(s, s, 1);
  }
}

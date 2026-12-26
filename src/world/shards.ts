import * as THREE from 'three';
import type { Fx } from './fx';
import { FRONT } from './fx';
import { printed } from './light';

/** A photo that comes apart. The pieces are real pieces of the picture, and they never get past the glass of the room they're in. */
const N = 7;
interface Piece { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; rest: number }
export class Shards {
  readonly root = new THREE.Group(); private all: Piece[] = []; private t = 99; private mat: THREE.ShaderMaterial;
  constructor(tex: THREE.Texture, /** the inside of the room: its middle and half its size */ private mid: THREE.Vector3, private half: THREE.Vector3) {
    this.mat = printed(tex); this.mat.uniforms.uBad.value = 0.55; this.mat.uniforms.uGlow.value = 0.35;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = new THREE.BoxGeometry(0.96 / N, 0.96 / N, 0.03), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i)) / N, (y + uv.getY(i)) / N); const m = new THREE.Mesh(g, this.mat); this.root.add(m); this.all.push({ m, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), rest: 0 }); }
    this.root.visible = false;
  }
  burst(at: THREE.Vector3, size: number): void { this.t = 0; this.root.visible = true; this.all.forEach((q, i) => { const x = ((i % N) + 0.5) / N - 0.5, y = (Math.floor(i / N) + 0.5) / N - 0.5; q.p.set(at.x + x * size, at.y + y * size, at.z); q.v.set(x * 9 + (Math.random() - 0.5) * 3, y * 7 + 2.6 + Math.random() * 2.4, (Math.random() - 0.35) * 7); q.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(26); q.m.rotation.set(0, 0, 0); q.m.scale.setScalar(size); q.rest = 0; }); }
  hide(): void { this.t = 99; this.root.visible = false; }
  step(dt: number, fx: Fx): void {
    if (!this.root.visible) return; this.t += dt; if (this.t > 3.6) { this.hide(); return; } const { mid, half } = this, gone = Math.max(0, (this.t - 2.9) / 0.7); let loud = 0;
    for (const q of this.all) {
      if (!q.rest) {
        q.v.y -= 15 * dt; q.p.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt;
        for (const a of ['x', 'z', 'y'] as const) { const d = q.p[a] - mid[a], lim = half[a] - 0.07; if (Math.abs(d) > lim) { const hard = Math.abs(q.v[a]); q.p[a] = mid[a] + Math.sign(d) * lim; q.v[a] *= -0.42; q.w.multiplyScalar(0.7); if (a !== 'y' && hard > 2 && loud++ < 3) { fx.ring(q.p, 0.32, 'glass', a === 'z' ? FRONT : Shards.X, 0.4, 0.9); fx.spark(q.p, 1, 1.4, 'glass'); } if (a === 'y' && d < 0) { q.v.x *= 0.7; q.v.z *= 0.7; if (hard < 0.9) { q.rest = 1; q.m.rotation.set(Math.PI / 2, 0, q.m.rotation.z); } } } }
      }
      q.m.position.copy(q.p); q.m.scale.setScalar(Math.max(0.001, 1.22 * (1 - gone)));
    }
  }
  private static X = new THREE.Vector3(1, 0, 0);
}

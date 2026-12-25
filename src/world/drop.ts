import * as THREE from 'three';
import { glass } from './light';
import { LiquidMotion, Spring1 } from './liquid';
import { slab, type Phone } from './phone';

/**
 * The liquid glass from Asweare, on the phone in the tower. The motion is the app's own, ported from Dart: see liquid.ts.
 * Left alone it runs from tab to tab. Pick it up and it goes wherever you take it, bending what's underneath.
 */
const TABS = [-0.69, -0.235, 0.235, 0.69], BAR = -1.735, W = 0.56, H = 0.42, EDGE = 0.72, TOP = 1.75;

export class Drop {
  readonly mesh: THREE.Mesh; private x = new LiquidMotion(TABS[1]); private y = new Spring1(BAR, 15, 0.8); private wantY = BAR; private tab = 1; private wait = 1.2; private on = 0; held = false; /** somebody has touched it */ touched = false; private at = new THREE.Vector3(); private inv = new THREE.Matrix4();
  constructor(private phone: Phone) { this.mesh = new THREE.Mesh(slab(1, 1, 0.5, 0.3, 0.14), glass(0.2, '#ffffff', 0.02, 0.26)); this.mesh.visible = false; this.mesh.renderOrder = 7; phone.root.add(this.mesh); }
  /** Where a ray meets the screen, measured from its middle, or null when it misses the phone. */
  under(ray: THREE.Ray, slack = 0.12): { x: number; y: number } | null { const r = ray.clone().applyMatrix4(this.inv.copy(this.phone.root.matrixWorld).invert()), p = r.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.1), this.at); return p && Math.abs(p.x) < 1 + slack && Math.abs(p.y) < 2.15 + slack ? { x: p.x, y: p.y } : null; }
  hold(p: { x: number; y: number }): void { this.held = this.touched = true; this.x.hold(Math.max(-EDGE, Math.min(EDGE, p.x))); this.wantY = Math.max(BAR, Math.min(TOP, p.y)); }
  release(): void {
    if (!this.held) return; this.held = false; this.tab = TABS.reduce((b, t, i) => (Math.abs(t - this.x.aim) < Math.abs(TABS[b] - this.x.aim) ? i : b), 0); this.x.release(TABS[this.tab]); this.wantY = BAR; this.wait = 3.4;
  }
  step(dt: number, on: boolean): void {
    this.on += ((on ? 1 : 0) - this.on) * Math.min(1, dt * 6); this.mesh.visible = this.on > 0.03; if (!this.mesh.visible) return;
    if (!this.held && on && (this.wait -= dt) < 0) { this.tab = [2, 3, 0, 1][this.tab] ?? 0; this.x.fly(TABS[this.tab]); this.wait = 2.1; }
    this.x.tick(dt); const y = this.y.to(this.wantY, dt), up = Math.min(1, Math.max(0, (y - BAR) / 0.5)), s = this.x.shape(W, H, 0.24 + up * 0.22, 0.16 + up * 0.44, this.x.start, this.x.end), lift = Math.max(0, this.x.lift);
    this.mesh.position.set(s.mid, y, 0.2 + lift * 0.16 + up * 0.05); this.mesh.scale.set(s.w * this.on, s.h * this.on, 0.5 + lift * 0.6);
  }
}

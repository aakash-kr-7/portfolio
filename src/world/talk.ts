import * as THREE from 'three';
import type { Kit } from './floors';
import { FRONT } from './fx';
import { seg } from './journey';
import { lamp, printed, solid, Y } from './light';
import { Spring1 } from './liquid';
import { slab } from './phone';

/** Texting V, in the tower. Your words roll in as a marble, the one tool it may change things with lights up, and V answers. */
export interface Said { text: string; tool: string; result: string; ok: boolean | null; /** nobody texted: V goes first, and this is what the sign says instead of a tool */ sign?: [string, string] }
const F = (w: number, s: number): string => `${w} ${s}px "Hubot Sans Variable", system-ui, sans-serif`;
export class Talk {
  readonly root = new THREE.Group(); private c = document.createElement('canvas'); private tex: THREE.CanvasTexture; private bubble: THREE.Mesh; private pc = document.createElement('canvas'); private ptex: THREE.CanvasTexture; private plate = new THREE.Group(); private light: THREE.ShaderMaterial; private pop = new Spring1(0, 17, 0.5); private drop = new Spring1(0, 11, 0.55); private kick = new Spring1(0, 26, 0.25); private t = 99; private said: Said | null = null; private p = new THREE.Vector3(); private hit = false; private spoke = true; onCatch: () => void = () => {};
  constructor(private k: Kit) {
    this.c.width = 1024; this.c.height = 420; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; const m = printed(this.tex); m.uniforms.uGlow.value = 0.86; const g = new THREE.PlaneGeometry(2.1, 0.861); g.translate(0.8, 0.43, 0); this.bubble = new THREE.Mesh(g, m); /* over V's head, with only the tail coming down to it */ this.bubble.position.set(-2.3, Y.v + 2.44, 2.1); this.root.add(this.bubble);
    this.pc.width = 1024; this.pc.height = 300; this.ptex = new THREE.CanvasTexture(this.pc); this.ptex.colorSpace = THREE.SRGBColorSpace; this.ptex.anisotropy = 8; const pm = printed(this.ptex); pm.uniforms.uGlow.value = 0.4; const face = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.516), pm); face.position.z = 0.09; this.plate.add(new THREE.Mesh(slab(1.88, 0.62, 0.1, 0.14, 0.04), solid(3)), face); this.light = lamp('#ffb03a', 0.2); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), this.light); dot.position.set(0.77, 0.16, 0.09); this.plate.add(dot); for (const x of [-0.8, 0.8]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 10), solid(12)); /* up to the ceiling and no further */ r.position.set(x, 0.54, -0.02); this.plate.add(r); } this.root.add(this.plate); k.root.add(this.root); this.root.visible = false; this.print('change_tasks', 'Waiting for a message');
  }
  private print(a: string, b: string): void { const g = this.pc.getContext('2d')!; g.clearRect(0, 0, 1024, 300); g.fillStyle = '#1c5244'; g.fillRect(0, 0, 1024, 300); g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '640 98px "Geist Mono Variable", monospace'; g.save(); g.scale(0.86, 1); g.fillText(a, 44, 102); g.restore(); g.fillStyle = '#cfe6d8'; g.font = F(600, 72); g.fillText(b, 40, 222); this.ptex.needsUpdate = true; }
  private speak(s: string): void {
    const g = this.c.getContext('2d')!; let size = 84, lines: string[] = []; for (; size > 44; size -= 6) { g.font = F(660, size); lines = []; let line = ''; for (const w of s.split(' ')) { const n = line ? `${line} ${w}` : w; if (g.measureText(n).width > 880) { lines.push(line); line = w; } else line = n; } lines.push(line); if (lines.length <= 3 && lines.length * size * 1.16 < 262) break; }
    const h = Math.max(170, lines.length * size * 1.16 + 90), top = 340 - h; g.clearRect(0, 0, 1024, 420); g.fillStyle = '#fbf8f1'; g.beginPath(); g.roundRect(6, top, 1012, h, 74); g.fill(); g.beginPath(); g.moveTo(130, 330); g.quadraticCurveTo(128, 392, 74, 414); g.quadraticCurveTo(200, 404, 252, 334); g.fill(); g.fillStyle = '#17181d'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = F(660, size); lines.forEach((l, i) => g.fillText(l, 64, top + h / 2 + (i - (lines.length - 1) / 2) * size * 1.16 + 4)); this.tex.needsUpdate = true;
  }
  send(s: Said): void { this.said = s; this.t = s.sign ? 0.8 : 0; this.hit = this.spoke = false; if (s.sign) this.onCatch(); }
  step(dt: number, on: boolean): void {
    const d = this.drop.to(on ? 1 : 0, dt); this.root.visible = d > 0.01; if (!this.root.visible) return; this.t += dt; const t = this.t, S = this.said; this.plate.position.set(1.42, Y.v + 2.62 + (1 - d) * 2.4, 1.95); this.plate.rotation.set(0, 0, this.kick.to(0, dt) * 0.12); this.plate.scale.setScalar(1);
    if (S) {
      if (t < 0.75) { const k = seg(t, 0, 0.75); this.p.set(-5.4 + 3.4 * k, Y.v + 1.35 + Math.sin(k * Math.PI) * 1.5, 2.3 - 0.9 * k); this.k.put(this.p, 0.24 * (1 - seg(k, 0.94, 1)), 4, -k * 9, 0.1); this.k.fx.trail((ago, out) => { const q = seg(t - ago, 0, 0.75); out.set(-5.4 + 3.4 * q, Y.v + 1.35 + Math.sin(q * Math.PI) * 1.5, 2.3 - 0.9 * q); return t - ago > 0; }, 0.21, 0.9); }
      if (t > 0.72 && t - dt <= 0.72) { this.onCatch(); if (!S.sign) this.k.fx.hit(this.p.set(-2.0, Y.v + 1.35, 1.5), 'hot', 0.6, FRONT); }
      if (t > 1.05 && !this.hit) { this.hit = true; if (S.sign) { this.print(...S.sign); this.kick.v = 5; } else if (S.tool) { this.print(S.tool, S.result); this.kick.v = 9; this.p.set(1.42, Y.v + 2.62, 2.12); this.k.fx.wave(this.p, 1.5, S.ok === false ? 'hot' : 'good', 2); this.k.fx.flash(this.p, S.ok === false ? 'hot' : 'good', 1.3, 0.45); this.k.fx.spark(this.p.set(2.19, Y.v + 2.78, 2.1), 8, 2, S.ok === false ? 'hot' : 'good'); } else this.print('No tool used', 'Nothing changed'); }
      if (/* never after the receipt */ t > (S.tool ? 1.05 : 1.1) && !this.spoke) { this.spoke = true; this.speak(S.text); this.k.fx.ring(this.p.set(-1.9, Y.v + 2.3, 2.0), 0.7, 'stone', FRONT, 0.4, 0.35); }
    }
    const lit = S?.tool && t > 1.05 ? Math.exp(-(t - 1.05) * 0.5) * 1.3 : 0; (this.light.uniforms.uC.value as THREE.Color).set(S?.ok === false ? '#ff9a3a' : '#5dffa0'); this.light.uniforms.uOn.value = 0.15 + lit; const b = this.pop.to(on && S && this.spoke ? 1 : 0, dt); this.bubble.visible = b > 0.02; this.bubble.scale.setScalar(Math.max(0.01, b)); this.bubble.rotation.z = Math.sin(t * 1.1) * 0.008;
  }
}

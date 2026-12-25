import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit } from './floors';
import { back, clamp } from './journey';
import { printed, solid, Y } from './light';
import { slab } from './phone';

/**
 * What MENO does, in one picture: decisions kept as notes, each one wired to the floor whose code it came from. When that
 * code changes the wire lets go, and the note says to check before trusting it.
 */
export const NOTES = [
  { floor: 'queue', text: ['Never open a photo', 'inside the API'], code: 'the photo worker', x: 5.5 },
  { floor: 'db', text: ['Postgres decides', 'who reads a row'], code: 'the database', x: 5.0 },
  { floor: 'live', text: ['Drop slow phones,', 'let them catch up'], code: 'the live updates', x: 5.4 },
  { floor: 'cloud', text: ['One server until', 'we need more'], code: 'the servers', x: 4.9 },
] as const;
const W = 5.3, H = 2.53, SEG = 26, ROUND = 7, RAD = 0.045, Z = 3.0;

interface Note { root: THREE.Group; good: THREE.Mesh; bad: THREE.Mesh; wire: THREE.Mesh; tight: Float32Array; loose: Float32Array; stale: boolean; k: number; v: number; turn: number }
export class Notes {
  readonly root = new THREE.Group(); private all: Note[] = []; private on = 0;
  constructor(k: Kit) {
    const face = (t: readonly string[], stale: boolean): THREE.Mesh => {
      const c = document.createElement('canvas'); c.width = 860; c.height = 410; const g = c.getContext('2d')!; g.fillStyle = stale ? '#ff5416' : '#fbf8ef'; g.fillRect(0, 0, 860, 410); g.fillStyle = stale ? '#260b02' : '#15201d'; g.textBaseline = 'alphabetic'; g.font = '700 84px "Mona Sans Variable", sans-serif'; g.letterSpacing = '-3px'; g.fillText(t[0], 56, 132); g.fillText(t[1], 56, 226); g.letterSpacing = '-1px'; g.font = '600 50px "Mona Sans Variable", sans-serif'; if (!stale) g.fillStyle = '#4d5a53'; g.fillText(stale ? 'Check first. The code changed.' : 'Still matches the code', 56, 338);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = printed(tx); m.uniforms.uGlow.value = 0.32; const p = new THREE.PlaneGeometry(W - 0.06, H - 0.06); return new THREE.Mesh(p, m);
    };
    for (const n of NOTES) {
      const y = Y[n.floor] + 1.95, root = new THREE.Group(); root.position.set(n.x, y, Z); const card = new THREE.Group(); card.position.x = W / 2; root.add(card); card.add(new THREE.Mesh(mergeGeometries([slab(W, H, 0.16, 0.14, 0.04)])!, solid(0))); const good = face(n.text, false), bad = face(n.text, true); good.position.z = 0.074; bad.position.set(0, 0, -0.074); bad.rotation.y = Math.PI; card.add(good, bad);
      const a = new THREE.Vector3(3.62, Y[n.floor] + 0.06, 2.28), b = new THREE.Vector3(n.x + 0.02, y, Z), path = (loose: boolean): Float32Array => {
        const mid = loose ? [new THREE.Vector3(b.x - 0.32, b.y - 0.5, Z), new THREE.Vector3(b.x - 0.34, b.y - 1.25, Z + 0.05), new THREE.Vector3(b.x - 0.08, b.y - 1.95, Z)] : [a, new THREE.Vector3(a.x + (b.x - a.x) * 0.34, a.y - 0.12, 2.9), new THREE.Vector3(a.x + (b.x - a.x) * 0.72, b.y - 0.62, Z)];
        return (new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loose ? [b, ...mid].reverse() : [...mid, b]), SEG, RAD, ROUND).getAttribute('position').array as Float32Array).slice();
      };
      const geo = new THREE.TubeGeometry(new THREE.LineCurve3(a, b), SEG, RAD, ROUND), wire = new THREE.Mesh(geo, solid(6)); wire.frustumCulled = false; const tight = path(false), loose = path(true); this.root.add(root, wire);
      const plug = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), solid(12)); plug.position.copy(b); this.root.add(plug); const socket = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), solid(7)); socket.position.copy(a); this.root.add(socket);
      (geo.getAttribute('position').array as Float32Array).set(tight); this.all.push({ root: card, good, bad, wire, tight, loose, stale: false, k: 0, v: 0, turn: 0 });
    }
    k.root.add(this.root); this.root.visible = false;
  }
  /** Changes the code under one note. Below 0 puts everything back. */
  change(i: number): void { this.all.forEach((n, j) => { if (i < 0) n.stale = false; else if (i === j) n.stale = true; }); }
  step(dt: number, on: boolean, now: number): void {
    this.on += ((on ? 1 : 0) - this.on) * Math.min(1, dt * (on ? 2.6 : 7)); this.root.visible = this.on > 0.02; if (!this.root.visible) return;
    this.all.forEach((n, i) => {
      const show = back(clamp(this.on * 1.9 - (3 - i) * 0.2)); n.root.scale.setScalar(Math.max(0.001, show)); n.wire.visible = show > 0.4;
      // the wire falls like something with weight, and swings a little before it hangs still
      const to = n.stale ? 1 : 0; let left = Math.min(dt, 0.05); while (left > 0) { const h = Math.min(left, 1 / 120); left -= h; n.v += ((to - n.k) * 70 - n.v * 7.5) * h; n.k += n.v * h; }
      if (Math.abs(n.v) > 0.001 || Math.abs(to - n.k) > 0.0005) { const p = n.wire.geometry.getAttribute('position') as THREE.BufferAttribute, o = p.array as Float32Array; for (let q = 0; q < o.length; q++) o[q] = n.tight[q] + (n.loose[q] - n.tight[q]) * n.k; p.needsUpdate = true; n.wire.geometry.computeVertexNormals(); }
      n.turn += (to * Math.PI - n.turn) * (1 - Math.exp(-dt * 6)); n.root.rotation.set(0, n.turn, Math.sin(now * 0.8 + i * 1.7) * 0.008 + (to - n.k) * 0.12);
    });
  }
}

import * as THREE from 'three';
import { solid, Y } from './light';
import { slab } from './phone';

/** Every story is also a notebook, left on the floor it happened on. Where each one lies, and which way it's turned. */
const LIE: Record<string, [x: number, y: number, z: number, turn: number]> = {
  screens: [2.85, Y.phone, 1.62, -0.3], glass: [2.05, Y.phone, 1.95, 0.2], settings: [3.3, Y.phone, 0.5, 0.35], offline: [2.3, Y.phone, 0.75, -0.15],
  'v-tools': [3.02, Y.v, 1.72, -0.24], planner: [2.3, Y.v, 0.8, 0.3], quiet: [2.05, Y.v, 1.78, 0.22], feed: [2.7, Y.live, 1.75, 0.25], 'add-to-plan': [2.9, Y.live, 0.75, -0.1], 'took-out': [0.9, Y.live, 1.85, -0.28],
  security: [3.0, Y.door, 1.74, -0.25], 'one-message': [3.0, Y.api, 1.74, 0.3], database: [3.1, Y.db, 1.9, -0.28], missed: [3.02, Y.ship, 1.8, 0.24], 'aws-bill': [3.0, 0.5, 2.6, -0.3], 'meno-twice': [14.75, 7.5, 1.35, -0.26],
};
/** Wine cover, cream pages, a brass band to keep it shut. */
export class Books {
  readonly root = new THREE.Group(); readonly all = new Map<string, THREE.Group>();
  constructor(ids: string[]) {
    const cover = slab(0.62, 0.84, 0.05, 0.035, 0.012), pages = slab(0.57, 0.79, 0.03, 0.1, 0.008), band = new THREE.BoxGeometry(0.05, 0.846, 0.176), wine = solid(5, { gloss: 0.12 }), cream = solid(0), brass = solid(12);
    for (const id of ids) {
      const at = LIE[id]; if (!at) continue; const g = new THREE.Group(), flat = new THREE.Group(); flat.rotation.x = -Math.PI / 2; g.add(flat); g.position.set(at[0], at[1], at[2]); g.rotation.y = at[3];
      for (const [shape, look, x, z] of [[cover, wine, 0, 0.018], [pages, cream, 0.008, 0.085], [cover, wine, 0, 0.152], [band, brass, 0.19, 0.086]] as const) { const m = new THREE.Mesh(shape, look); m.position.set(x, 0, z); flat.add(m); }
      this.root.add(g); this.all.set(id, g);
    }
  }
  /** A little above it, for the arrow that points at it. */
  above(id: string, out: THREE.Vector3): THREE.Vector3 { return out.copy(this.all.get(id)?.position ?? out).add(new THREE.Vector3(0, 0.3, 0)); }
}

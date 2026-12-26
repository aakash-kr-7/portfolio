import * as THREE from 'three';
import { solid, Y } from './light';
import { slab } from './phone';

/** Every story is also a notebook, left on the floor it happened on. Floors with several keep them all in one spot and only show the one that's being talked about. */
type Spot = [x: number, y: number, z: number, turn: number]; const APP: Spot = [2.85, Y.phone, 1.62, -0.3], V: Spot = [3.02, Y.v, 1.72, -0.24], PEOPLE: Spot = [1.7, Y.live, 1.8, -0.28];
const LIE: Record<string, Spot> = {
  screens: APP, glass: APP, settings: APP, offline: APP, 'v-tools': V, planner: V, quiet: V, feed: PEOPLE, 'add-to-plan': PEOPLE, 'took-out': PEOPLE,
  security: [3.0, Y.door, 1.75, 0.25], 'one-message': [3.0, Y.api, 1.74, 0.3], database: [3.0, Y.db, 1.75, -0.25], missed: [3.02, Y.ship, 1.8, 0.24], 'aws-bill': [3.0, 0.5, 2.6, -0.3], 'meno-twice': [14.75, 7.5, 1.35, -0.26],
};
/** The shared spots, by the section of the page that floor has. */
const HERE: Record<string, Spot> = { front: APP, v: V, people: PEOPLE };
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
  /** The one that's being talked about. On every other floor it's the first of its spot. */
  show(id: string, floor = ''): void { const here = LIE[id] ?? HERE[floor], seen = new Set<Spot>(); for (const [k, g] of this.all) { const at = LIE[k]; g.visible = here === at ? k === id : !seen.has(at); seen.add(at); } }
  /** A little above it, for the arrow that points at it. */
  above(id: string, out: THREE.Vector3): THREE.Vector3 { return out.copy(this.all.get(id)?.position ?? out).add(new THREE.Vector3(0, 0.3, 0)); }
}

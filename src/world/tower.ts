import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Api, Cloud, Evals, Live, Meno, Queues, Rack, Ship, type Kit } from './floors';
import { Fork } from './fork';
import { AT, back, clamp, CUP, io, Journey, pulse, R, RS, seg, Trip, type Pose } from './journey';
import { ballMaterial, DAY_PAINT, enamel, FLOORS, FLOOR_Y, FULL, GLASS, glass, ink, lamp, MAX_BALLS, outline, printed, shared, solid, Y, type FloorName, type Maps } from './light';
import { Books } from './books';
import { Controls } from './controls';
import { Fx, FRONT, UP } from './fx';
import { Land } from './land';
import { Day, Endpoints, Feed, Letters, Outbox, Query, Slow, Traffic, Trunk } from './live';
import { Spring1 } from './liquid';
import { Loom } from './loom';
import { Talk } from './talk';
import { Chat, Phone, slab } from './phone';
import { rails, type PathFile, type Rails } from './rails';
import { Shards } from './shards';

export type Mode = 'idle' | 'trip' | 'break' | 'meno';
export type Attack = 'server' | 'flood' | 'photo' | 'ai' | 'steal' | 'leave';
/** A floor, or one of MENO's three, counted from the ground: m0 to m2. */
export type Focus = Exclude<FloorName, 'meno'> | 'm0' | 'm1' | 'm2';
/** What the page wants the machine to be doing. Everything here eases into place by itself. */
export interface Stage {
  mode: Mode; /** where the followed message should get to, in seconds of its trip */ want: number; focus: Focus | null;
  /** share of eval cases passing */ share: number; /** uploads: 1 they get in, 2 they're turned away */ flood: 0 | 1 | 2; dark: boolean;
  cloud: { up: number; load: number; gone: number }; repeats: boolean; slow: boolean; tools: boolean; /** which way V answers */ brain: 0 | 1 | 2;
  /** brightness of each floor's lamps, against its usual */ glow: number[] | null; /** how much of each floor to show, 0 to 1 */ show?: number[]; /** the decision in front of V: see fork.ts */ fork: boolean;
  /** the app's controls, off the phone: see controls.ts */ glass: boolean; /** how much of the schema is strung on the wheel, and which group is picked: see loom.ts */ loom: number; pick: number;
  /** V's day board, and whose day is on it */ board: 'talk' | 'plan' | null; /** the feed has the floor, or a friend's post and your plan */ feed: 'rank' | 'add' | null; /** what's waiting for a connection. All of these are in live.ts */ hold: boolean;
  /** somebody is texting V: see talk.ts */ talk: boolean; /** the phone comes off its stand by itself, for the island and the layers inside: 0 to 1 */ lift?: number; /** the phone's own controls that float: all of them, or only the island */ only?: 'island'; /** where in its trip a message starts, when it isn't three seconds back */ from?: number;
}
export const REST: Stage = { mode: 'idle', want: 0, focus: null, share: 0.83, flood: 0, dark: false, cloud: { up: 0, load: 0, gone: 0 }, repeats: false, slow: false, tools: false, brain: 0, glow: null, fork: false, glass: false, loom: 0, pick: -1, talk: false, board: null, feed: null, hold: false };
/** The building's own paint, and Asweare's: ink, paper, lavender, the green of something done, and one orange. */
const PAINTS = { building: DAY_PAINT, app: ['#fafaf7', '#ff6a1f', '#e9e5fa', '#19191f', '#cfc7f2', '#28244a', '#15131c', '#ff6a1f', '#19191f', '#d9f3e6'] };
interface Free { p: THREE.Vector3; v: THREE.Vector3; r: number; kind: number; life: number; spin: number }

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), sc = new THREE.Vector3(), SIGN = new THREE.Color('#ffd9b8'), ZAX = new THREE.Vector3(0, 0, 1), YAX = new THREE.Vector3(0, 1, 0);
const N = 14, STEP = Math.PI * 2 / N, IDLE = 6, GAP = AT.end / IDLE, MAX = 420, i_ = (f: FloorName): number => FLOORS.indexOf(f);

/**
 * The marble, the metal and the lettering each arrive as one mesh for both buildings. Cut up by storey, over the same numbers,
 * a close look at one floor doesn't have to draw the other thirteen.
 */
function storeys(m: THREE.Mesh): THREE.Mesh[] {
  const g = m.geometry, ix = g.index, at = g.getAttribute('position'); if (!ix || ix.count < 9000) return [m]; const y = new Float32Array(at.count), x = new Float32Array(at.count), p = new THREE.Vector3(), cuts = [3.9, 7.4, 12.8, 17, 21, 24.7, 28.4, 32.4, 36.1, 39.8, 99], bins: number[][] = Array.from({ length: 15 }, () => []);
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); p.applyMatrix4(m.matrixWorld); y[i] = p.y; x[i] = p.x; }
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), h = (y[a] + y[b] + y[c]) / 3, far = (x[a] + x[b] + x[c]) / 3 > 9.2; bins[far ? 11 + (h < 3.9 ? 0 : h < 7.4 ? 1 : h < 10.9 ? 2 : 3) : cuts.findIndex((q) => h < q)].push(a, b, c); }
  return bins.filter((b) => b.length).map((b) => {
    const s = new THREE.BufferGeometry(); for (const [n, q] of Object.entries(g.attributes)) s.setAttribute(n, q); s.setIndex(new THREE.BufferAttribute(at.count > 65535 ? new Uint32Array(b) : new Uint16Array(b), 1));
    const box = new THREE.Box3(); for (const i of b) box.expandByPoint(p.fromBufferAttribute(at, i)); s.boundingBox = box; s.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(s, m.material); o.name = m.name; o.renderOrder = m.renderOrder; return o;
  });
}

export class Tower {
  /** where the pointer is, for V to look at */ readonly gaze = new THREE.Vector2(); /** something heavy just landed: the camera feels it */ thud = 0; private fine!: THREE.BufferGeometry; private rough!: THREE.BufferGeometry;
  /** everything that comes off a hit: see fx.ts */ readonly fx = new Fx(); land!: Land; readonly root = new THREE.Group(); readonly clear: THREE.Mesh[] = []; stage: Stage = REST; mode: Mode = 'idle'; message = ''; cipher = ''; operation = '';
  part: Record<string, THREE.Object3D> = {}; lamps: Record<string, THREE.ShaderMaterial> = {}; you!: Phone; friend!: Phone; journey!: Journey; rails!: Rails; readonly trip = new Trip(); readonly hero = new THREE.Vector3(0, Y.phone + 2.5, 1);
  private yours = new Chat('you'); private theirs = new Chat('friend'); private path!: PathFile; private pose: Pose = { p: new THREE.Vector3(), kind: 0, r: R, shown: false, spin: 0 }; private pose2: Pose = { p: new THREE.Vector3(), kind: 0, r: R, shown: false, spin: 0 };
  private balls!: THREE.InstancedMesh; private aKind!: THREE.InstancedBufferAttribute; private n = 0; private near = Array.from({ length: MAX_BALLS }, () => new THREE.Vector4(0, -99, 0, 0)); private nears = 0;
  private shellA!: THREE.Mesh; private shellB!: THREE.Mesh; private capsule = new THREE.Group(); private band!: THREE.Mesh; private bandTex!: THREE.CanvasTexture; private bandKey = ''; private tiles: THREE.Mesh[] = []; private tags: THREE.Mesh[] = []; private drawer = new THREE.Group(); private V = new THREE.Group();
  private safe = new Spring1(0, 5, 0.55); private opened = 0; private chatter = 2.6; private trunk!: Trunk; private day!: Day; private feed!: Feed; private slow!: Slow; private wall!: Endpoints; private letters!: Letters; private query!: Query; private outbox!: Outbox; private traffic!: Traffic; private api!: Api; private evals!: Evals; private queues!: Queues; private live!: Live; private cloud!: Cloud; ship!: Ship; meno!: Meno; private rack!: Rack; fork!: Fork; controls!: Controls; talk!: Talk; private loom!: Loom; private once = false;
  private free: Free[] = []; private clock = 0; /** seconds the building has been running: it stops when the building does */ private now = 0; private speed = 1; private was = 0; private swing = 0; private swingV = 0; private hop = 0; private blink = 2; private board = new Spring1(1, 6, 1); private tray = new Spring1(0, 7, 0.55); private spill = new Spring1(0, 13, 0.32); private buzz = new Spring1(0, 42, 0.12); private lean = new Spring1(0, 9, 0.4); private eyes = new THREE.Vector2(); private valves = [1, 0.3, 0.12]; private fuse = 1; private open = 0; private look = 0; private film = 0;
  private pocketKind = new Uint8Array(22).fill(1); private pocketSize = new Float32Array(22).fill(1); private lost = new Uint8Array(22); /** what a message sets off on its way, and when */ private marks: Array<{ t: number; go: (k: number) => void }> = []; private prev: number[] = []; private pose3: Pose = { p: new THREE.Vector3(), kind: 0, r: R, shown: false, spin: 0 }; private squash = new Spring1(0, 19, 0.32); private wobble = new Spring1(0, 27, 0.16); private rattle = 0; private dim = 0; private shards!: Shards; private slid = 0; private shred = 0; private poured = 0; private queue: number[] = []; private rep = 0; private power: { t: number } | null = null;
  attacking: { a: Attack; t: number; said: number; n: number; did: Set<string> } | null = null;
  onSay: (s: string) => void = () => {};
  /** the stories, lying on their floors */ books!: Books;
  constructor(private low: boolean, private small = low, private stories: string[] = [], private maps = '') {}

  async load(base: string, video: THREE.Texture): Promise<void> {
    const tl = new THREE.TextureLoader(), sfx = this.maps;
    const map = async (n: string): Promise<THREE.Texture> => { const t = await tl.loadAsync(`${base}world/${n}.webp`); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
    const [g, path, sk, ss, sl, probes, photo, sky] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}world/machine.glb`), fetch(`${base}world/path.json`).then((r) => r.json()) as Promise<PathFile>, map(`set_key${sfx}`), map(`set_sky${sfx}`), map(`set_lamp${sfx}`), this.probes(`${base}world/probes.webp`), tl.loadAsync(`${base}media/photo.webp`), map(`land_sky${sfx === '_s' ? '_s' : ''}`)]);
    shared.tProbe.value = probes; this.path = path; this.rails = rails(path); this.journey = new Journey(this.rails, path.spots, path.wheel, path.holes[1]);
    const set: Maps = { key: sk, sky: ss, lamp: sl, scale: path.scale.set }, paint = enamel(set, this.small ? 4 : MAX_BALLS), metal = solid(), tube = glass(0.045, '#f4fbf8'), first = outline();
    const meshes: THREE.Mesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const m of meshes) {
      const id = m.name || m.parent!.name; m.renderOrder = 0;
      if (id === 'LAND' || id === 'PROPS') continue; if (id === 'SET' || id === 'disc' || id === 'drawer' || id === 'table') m.material = paint; else if (id === 'LABELS') m.material = ink();
      else if (id.startsWith('lamp_')) m.material = this.lamps[id] = lamp(/valve|fuse/.test(id) ? '#ffa21f' : /pin|eval|gate/.test(id) ? '#ffb03a' : /server|sock|alarm|mcp|check/.test(id) ? '#6dffa8' : id.startsWith('lamp_glow') ? '#ffc98a' : id === 'lamp_scan' ? '#8fffd0' : id === 'lamp_sign' || id === 'lamp_name' ? '#ff9a6a' : '#ffd9a0', 1);
      else if (id.startsWith('glass')) { m.material = /valve|fuse/.test(id) ? glass(0.02, '#fff6ea') : id === 'glass_room' ? glass(0, '#eefaf4', 0, 0, true) : id === 'glass_lens' || id === 'glass_mlens' ? glass(0.02, '#ffffff', 0.01, 0.28) : tube; m.renderOrder = 5; this.clear.push(m); }
      else if (id === 'v_body') m.material = solid(6, { gloss: 0.16, shine: true }); else if (/^v_(fold|dot)/.test(id)) m.material = solid(7, { shine: true }); else if (/^v_eye/.test(id)) m.material = lamp('#fffaf0', 0.26); else if (/^stand/.test(id)) m.material = metal; else if (/^sock/.test(id)) m.material = solid(6, { gloss: 0.06 });
      else m.material = metal;
      const p = path.pivots[id]; if (!p) { for (const s of storeys(m)) { this.root.add(s); s.matrixAutoUpdate = false; s.matrix.copy(m.matrixWorld); if (this.small && m.material === paint) { /* a big chip doesn't need the help, and it's more for the processor to do */ const o = new THREE.Mesh(s.geometry, first); o.name = 'outline'; o.renderOrder = -1; o.matrixAutoUpdate = false; o.matrix.copy(m.matrixWorld); this.root.add(o); } } continue; }
      const grp = this.part[id] = new THREE.Group(); grp.position.set(...p); const w = m.matrixWorld.clone(); m.removeFromParent(); m.matrixAutoUpdate = false;
      if (/^sock/.test(id)) grp.rotation.y = path.spots.sockets[Number(id.slice(4))][3]; grp.updateMatrix(); m.matrix.copy(w).premultiply(m4.copy(grp.matrix).invert()); grp.add(m); this.root.add(grp);
    }
    const gather = (o: THREE.Group, at: THREE.Vector3, re: RegExp): void => { o.position.copy(at); this.root.add(o); for (const [k, c] of Object.entries(this.part)) if (re.test(k)) { c.position.sub(at); o.add(c); } };
    gather(this.V, new THREE.Vector3(-1.95, Y.v + 0.36, 0.55), /^v_/); gather(this.drawer, new THREE.Vector3(), /^(drawer|handle|dl_)/); for (const [k, c] of Object.entries(this.part)) if (/^dl_(?!front)/.test(k)) { this.loads.set(c, c.position.z); /* the names lie flat and are seen from low down, so they're printed tall, like words on a road */ c.scale.z = 1.5; } this.part.V = this.V;
    this.land = new Land(sky, path.scale.land_sky); this.root.add(this.land.root, this.fx.root);
    this.build(photo, video); for (const m of this.clear) m.layers.set(GLASS); this.apply(0.016);
  }
  /** Small pictures of what each floor looks like from the inside, by day and by night. */
  private async probes(url: string): Promise<THREE.DataArrayTexture> {
    const im = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), W = 512, H = 256, L = im.height / H, c = document.createElement('canvas'); c.width = W * 2; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!, o = new Uint8Array(W * H * L * 4);
    for (let l = 0; l < L; l++) { g.drawImage(im, 0, -l * H); const d = g.getImageData(0, 0, W * 2, H).data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W * 2 + x) * 4, t = ((l * H + y) * W + x) * 4; o[t] = d[s]; o[t + 1] = d[s + 1]; o[t + 2] = d[s + 2]; o[t + 3] = d[s + W * 4]; } }
    const t = new THREE.DataArrayTexture(o, W, H, L); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true; im.close(); /* the graphics card has its own copy by then: give these megabytes back */ t.onUpdate = () => { t.image.data = null as unknown as Uint8Array<ArrayBuffer>; t.onUpdate = null; }; return t;
  }

  private build(photo: THREE.Texture, video: THREE.Texture): void {
    const ball = new THREE.SphereGeometry(1, this.small ? 24 : 40, this.small ? 16 : 28); this.aKind = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); this.aKind.setUsage(THREE.DynamicDrawUsage); ball.setAttribute('aKind', this.aKind); this.fine = ball; this.rough = new THREE.SphereGeometry(1, 14, 10); this.rough.setAttribute('aKind', this.aKind); this.balls = new THREE.InstancedMesh(ball, ballMaterial(), MAX); this.balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.balls.frustumCulled = false; this.root.add(this.balls);
    this.you = new Phone(this.yours, video, [-1.75, Y.phone + 2.42, -0.45], 0.16, true); this.friend = new Phone(this.theirs, this.theirs.texture, [1.55, Y.phone + 2.42, -0.45], -0.14, false); this.root.add(this.you.root, this.friend.root); for (const g of [...this.you.glassy, ...this.friend.glassy]) { g.renderOrder = 6; this.clear.push(g); }
    // the two halves of the shell
    const half = new THREE.SphereGeometry(RS, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2 - 0.05), steel = solid(11); steel.side = THREE.DoubleSide; this.shellA = new THREE.Mesh(half, steel); this.shellB = new THREE.Mesh(half, steel); this.shellB.rotation.x = Math.PI; this.root.add(this.shellA, this.shellB);
    // the message as it really looks, sealed, running round the anvil
    const bc = document.createElement('canvas'); bc.width = 2048; bc.height = 72; this.bandTex = new THREE.CanvasTexture(bc); this.bandTex.colorSpace = THREE.SRGBColorSpace; this.bandTex.anisotropy = 8; this.bandTex.wrapS = THREE.RepeatWrapping; const pm = printed(this.bandTex); pm.uniforms.uGlow.value = 0.35; this.band = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.148, 96, 1, true), pm); this.band.position.set(0, Y.seal + 1.382, 0.95); this.root.add(this.band);
    // an empty capsule: brass ends and nothing in the middle
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 10, 28), glass(0, '#ffffff', 0.1, 0, true)); shell.renderOrder = 4; this.capsule.add(shell); for (const y of [-0.2, 0.2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.035, 10, 40), solid(7)); t.rotation.x = Math.PI / 2; t.position.y = y; this.capsule.add(t); } this.root.add(this.capsule);
    // a photo, the tags on it, and the three sizes it leaves as
    const pc = document.createElement('canvas'); pc.width = pc.height = 512; const g = pc.getContext('2d')!; g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 512, 512); g.drawImage(photo.image as CanvasImageSource, 28, 28, 456, 456); const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
    const box = slab(1, 1, 0.05, 0.05, 0.012), uv = box.getAttribute('uv'), ps = box.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) + 0.5, ps.getY(i) + 0.5);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(box, printed(pt)); this.tiles.push(m); this.root.add(m); }
    ['Location', 'Time', 'Device'].forEach((s) => { const m = this.sign(s, s.length > 6 ? 0.56 : 0.44, 0.17, '#e2a24a', '#17181d'); this.tags.push(m); this.root.add(m); });
    const kit: Kit = { root: this.root, part: this.part, lamps: this.lamps, spots: this.path.spots, rails: this.rails, pivot: (id) => this.path.pivots[id], put: (...a) => this.put(...a), fx: this.fx, sign: (...a) => this.sign(...a) };
    this.trunk = new Trunk(this.root); this.day = new Day(kit); this.day.onWord = () => { this.squash.v += 1.1; }; this.feed = new Feed(kit); this.slow = new Slow(kit); this.wall = new Endpoints(kit); this.letters = new Letters(kit); this.query = new Query(kit); this.outbox = new Outbox(kit); this.traffic = new Traffic(this.root); this.api = new Api(kit, this.wall); this.evals = new Evals(kit); this.queues = new Queues(kit); this.live = new Live(kit); this.cloud = new Cloud(kit); this.ship = new Ship(kit); this.meno = new Meno(kit); this.rack = new Rack(kit);
    this.controls = new Controls(this.you); this.clear.push(...this.controls.glassy); this.talk = new Talk(kit); this.talk.onCatch = () => { this.hop = 1; }; this.loom = new Loom(this.path.wheel); this.root.add(this.loom.root);
    this.shards = new Shards(pt, new THREE.Vector3(-1.1, Y.queue + 1.31, 0.7), new THREE.Vector3(0.93, 1.19, 0.76)); this.root.add(this.shards.root); this.score();
    this.books = new Books(this.stories); this.root.add(this.books.root);
    this.fork = new Fork(kit); this.root.add(this.fork.root); this.fork.onClaim = () => { this.hop = 1; };
  }
  /** Every place on the way where something touches something else. */
  private score(): void {
    const J = this.journey, fx = this.fx, at = v1, mark = (t: number, go: (k: number) => void): void => { this.marks.push({ t, go }); }, drop = (t: number, look: 'steel' | 'hot' | 'glass', power: number, r = R): void => mark(t, (k) => { at.copy(J.at(t + 0.001, this.pose2).p).y -= r; fx.hit(at, look, power * k); });
    mark(0.06, (k) => { this.you.point(0.5, -0.4, 0.14, at); fx.wave(at, 0.8, 'hot', 2, this.you.facing()); fx.flash(at, 'hot', k, 0.35); });
    drop(AT.deck, 'steel', 0.3); drop(AT.door, 'steel', 0.45); drop(AT.api, 'steel', 0.4); drop(AT.tray, 'steel', 0.3); drop(AT.seal, 'steel', 0.4); drop(AT.cup, 'steel', 0.5); drop(AT.land, 'steel', 0.55, RS);
    AT.pins.forEach((t, i) => { mark(t, (k) => { at.copy(J.at(t, this.pose2).p).x -= R; fx.spark(at, 4, 1.6 * k + 0.6); fx.ring(at, 0.34, 'steel', v2.set(1, 0, 0).clone(), 0.35, 0.8 * k); }); mark(t + 0.2, (k) => { at.set([1.3, 0, -1.3][i], Y.door + 2.47, 1.44); fx.ring(at, 0.5, 'good', FRONT, 0.6, k); fx.flash(at, 'good', 0.55 * k, 0.4); }); });
    /* all three checks passed: the safe behind the lock turns */ mark(AT.pins[2] + 0.3, () => { this.opened += Math.PI * 0.8; });
    mark(AT.stamp + 0.22, (k) => { at.copy(J.at(AT.stamp + 0.22, this.pose2).p).y -= R; fx.hit(at, 'hot', 0.8 * k); this.wobble.v += 1.5 * k; this.wall.flare(0); });
    // the press: it comes down hard, and the whole room knows
    mark(AT.down, (k) => { at.set(0, CUP.y + 0.02, 0.95); fx.hit(at, 'steel', 1.35 * k); fx.spark(at, Math.round(34 * k), 6.5 * k, 'hot', FRONT, 1.3); fx.ring(at.set(0, Y.seal + 0.02, 0.95), 2.4 * k, 'stone', UP, 0.8, 0.5); fx.dust(at, Math.round(9 * k) + 2, 1.5, 1.5); for (const s of [-1, 1]) fx.dust(at.set(s * 0.85, Y.seal + 2.36, 1.1), 3, 0.3, 0.8, 0, -0.3); this.rattle = k; if (this.mode === 'trip') this.thud = 1; });
    mark(AT.up + 0.12, (k) => { for (const s of [-1, 1]) { fx.dust(at.set(s * 1.42, Y.seal + 2.7, 1.0), Math.round(5 * k) + 1, 0.55, 1, 0, 0.5); } });
    mark(AT.stored, (k) => { at.copy(this.journey.pocket).z += 0.24; fx.hit(at, 'steel', 0.75 * k, FRONT); });
    mark(AT.turned, (k) => { fx.spark(at.set(1.2, Y.db + 1.78, 0.4), 6, 2 * k, 'steel', FRONT); fx.dust(at, 3, 0.3, 0.6); });
    mark(AT.launch + 0.1, (k) => { at.set(4.42, Y.live + 0.56, 0.55); fx.hit(at, 'glass', 1.1 * k); fx.wave(at, 0.9, 'hot', 2); });
    mark(AT.arrive, (k) => { /* from the notification, flat on the glass, and gone before they reach the time above it */ this.friend.point(0, 0.2, 0.16, at); fx.wave(at, 0.74, 'hot', 3, this.friend.facing()); fx.flash(at, 'hot', 1.2 * k, 0.6); fx.spark(at, Math.round(12 * k), 2.6, 'hot', FRONT); });
  }
  private sign(s: string, w: number, h: number, bg: string, ink: string): THREE.Mesh {
    const c = document.createElement('canvas'); c.height = 128; c.width = Math.round(128 * w / h); const g = c.getContext('2d')!; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, 128); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${bg ? 82 : 92}px "Hubot Sans Variable", sans-serif`; const k = Math.min(1, (c.width - 24) / g.measureText(s).width); g.setTransform(k, 0, 0, k, c.width / 2, 66); g.fillText(s, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = printed(t); m.uniforms.uGlow.value = 0.25; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }

  private home: Record<string, THREE.Vector3> = {}; private loads = new Map<THREE.Object3D, number>();
  /** From across the room a ball doesn't need two thousand triangles. */
  detail(dist: number): void { this.balls.geometry = dist > 34 ? this.rough : this.fine; }

  // ------------------------------------------------------------------ helpers

  /** stretch: how far the ball smears along the way it's going, like a photo of something fast. */
  private put(p: THREE.Vector3, r: number, kind: number, spin = 0, hot = 0, shadow = true, stretch: THREE.Vector3 | null = null): void {
    if (this.n >= MAX || r < 0.004) return; q0.setFromAxisAngle(ZAX, spin); m4.compose(p, q0, sc.setScalar(r));
    if (stretch) { const k = Math.min(0.14, stretch.length() * 0.008); if (k > 0.03) { const d = v2.copy(stretch).normalize(), a = 1 + k, b = 1 / Math.sqrt(a) - 1, e = m5.identity().elements, f = a - 1 - b; e[0] = 1 + b + f * d.x * d.x; e[4] = e[1] = f * d.x * d.y; e[8] = e[2] = f * d.x * d.z; e[5] = 1 + b + f * d.y * d.y; e[9] = e[6] = f * d.y * d.z; e[10] = 1 + b + f * d.z * d.z; m4.setPosition(0, 0, 0).premultiply(m5).setPosition(p); } }
    this.balls.setMatrixAt(this.n, m4); this.aKind.setXY(this.n++, kind, hot); if (shadow && this.nears < MAX_BALLS) this.near[this.nears++].set(p.x, p.y, p.z, r + (kind === 0 ? 10 : kind === 4 ? 20 : 0));
  }
  private slot(i: number, turn: number, out: THREE.Vector3): THREE.Vector3 { const [x, y] = this.path.holes[i], [wx, wy, wz] = this.path.wheel, c = Math.cos(turn), s = Math.sin(turn); return out.set(wx + x * c - y * s, wy + x * s + y * c, wz); }
  private dust(at: THREE.Vector3, n: number, kind: number): void { for (let i = 0; i < n; i++) this.free.push({ p: at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.3)), v: new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 3, Math.random() * 2.4), r: 0.03 + Math.random() * 0.04, kind, life: 1.2 + Math.random() * 0.5, spin: 0 }); }
  ring(p = 1): void { this.swingV += 6 * p; this.live.ring(); if (p > 0.6) this.fx.wave(v1.set(-0.15, Y.live + 1.74, -1.58), 2.3 + p * 0.5, 'glass', 3); if (p > 0.8) this.slow.more(); const at = v1.set(-0.5, Y.live + 2.45, 1.0); this.fx.wave(at, 1.1 + p * 1.1, 'steel', p > 0.8 ? 3 : 2); this.fx.flash(at.set(-0.5, Y.live + 2.3, 1.5), 'steel', p * 0.9, 0.5); if (p > 0.8) this.fx.spark(at.set(-0.5 + Math.sign(this.swing || 1) * 0.42, Y.live + 2.24, 1.0), 6, 1.6); }
  private clean(): void { this.prev = []; this.dim = 0; this.shards?.hide(); this.free = []; this.queue = []; this.attacking = null; this.lost.fill(0); this.pocketSize.fill(1); this.pocketKind.fill(1); this.speed = 1; this.poured = 0; }
  setMode(m: Mode): void { if (m === this.mode) return; this.mode = m; this.clean(); if (m === 'trip') { this.trip.jump(this.stage.from ?? Math.max(0, this.stage.want - 3)); this.was = this.trip.t; } }
  attack(a: Attack): void { this.clean(); this.attacking = { a, t: 0, said: -1, n: 0, did: new Set() }; }
  stop(): void { this.clean(); }
  /** Where the message will be at second t of its trip, so the camera can get there first. */
  ahead(t: number, out: THREE.Vector3): THREE.Vector3 {
    if (t < AT.stored) return out.copy(this.journey.at(Math.max(0.01, t), this.pose2).p); if (t < AT.wire) return this.slot(1, -io(seg(t, AT.turn, AT.turned)) * STEP, out);
    if (t < AT.launch) return this.rails.notify.at(io(seg(t, AT.wire, AT.ring)), out); return this.rails.push.at(io(seg(t, AT.launch, AT.arrive)), out);
  }
  private paints: THREE.Color[] = PAINTS.building.map((c) => new THREE.Color(c)); private painting = 0;
  /** The whole building in other colours. It's only paint: the light on it is worked out again every frame. */
  repaint(which: string): void { const c = which.trim(), app = PAINTS.app; this.paints = (c in PAINTS ? PAINTS[c as keyof typeof PAINTS] : /* one colour on every wall, and the app's own for the rest */ app.map((x, i) => ([1, 2, 4, 9].includes(i) ? c : x))).map((x) => new THREE.Color(x)); this.painting = 3; }
  private repainting(dt: number): void { if (this.painting <= 0) return; this.painting -= dt; shared.uPal.value.forEach((c, i) => c.lerp(this.paints[i], 1 - Math.exp(-dt * 4))); }
  poke(w: string): void { if (w === 'bell') this.ring(); if (w === 'V') { this.hop = 1; this.fx.ink(v1.set(-2.0, Y.v + 1.45, 1.5), 1.15); } }
  /** One more copy of a request that already ran. */
  repeat(): void { this.once = true; this.rep = 0; this.trunk.send(Y.api + 0.5); }
  /** A build with something wrong in it goes up to the gate. */
  spoil(): void { this.ship.spoil(); }
  /** The lights come on from the ground up, once, when the page opens. */
  powerOn(): void { this.power = { t: 0 }; shared.uOnF.value.fill(0); }

  // ------------------------------------------------------------------ every frame

  step(dt: number): void { this.clock += dt * this.speed; this.apply(dt); }
  private apply(dt: number): void {
    const { mode, stage: S } = this, P = this.part, J = this.journey, trip = mode === 'trip', now = this.now += dt, A = this.attacking, F = S.focus; this.n = 0; this.nears = 0; if (A) A.t += dt;
    const fx = this.fx; fx.begin(); const tau = trip ? this.trip.step(dt, S.want) : 0, times = trip ? [tau] : Array.from({ length: IDLE }, (_, i) => (this.clock + i * GAP) % AT.end); for (const q of this.queue) times.push(q);
    { const mine = times.slice(0, trip ? 1 : IDLE); mine.forEach((t, i) => { const p = this.prev[i]; if (p === undefined || t <= p || t - p > 0.6) return; for (const m of this.marks) if (p < m.t && t >= m.t && !(S.glass && m.t < AT.hole)) m.go(trip ? 1 : 0.6); }); this.prev = mine; }

    // --- the balls on their way
    const going = trip ? clamp(Math.abs(tau - this.was) / Math.max(dt, 0.001), 0, 1.4) : this.speed;
    for (const [i, t] of times.entries()) {
      const o = J.at(t, this.pose); if (!o.shown || (S.glass && t < AT.deck) || (i >= IDLE && !trip && t > AT.exit)) continue; const o2 = J.at(t - 0.02, this.pose2), fast = v1.copy(o.p).sub(o2.p).divideScalar(0.02).multiplyScalar(trip ? clamp(Math.abs(tau - this.was) / Math.max(dt, 0.001), 0, 2.2) : 1);
      this.put(o.p, o.r, o.kind, o.spin, t > AT.down ? Math.exp(-(t - AT.down) * 1.6) : 0, true, fast.length() > 4 ? fast.clone() : null); if (i === 0) this.hero.copy(o.p);
      { const s = clamp((fast.length() * (trip ? 1 : 1) - 0.5) / 5) * going, kind = o.kind; if (s > 0.03) fx.trail((ago, out) => { const q = J.at(t - ago, this.pose3); out.copy(q.p); return q.shown && t - ago > 0.02 && q.kind === kind; }, o.r * 0.92, s * (kind ? 0.8 : 1), kind === 1); }
    }

    // --- the lock
    for (let i = 0; i < 3; i++) { let k = 0; for (const t of times) k = Math.max(k, J.pin(i, t)); P[`pin${i}`].position.y = this.path.pivots[`pin${i}`][1] + k * 0.34; P[`pin${i}`].scale.y = 0.88 + i * 0.05; const u = this.lamps[`lamp_pin${i}`].uniforms; u.uOn.value = 0.12 + clamp(k) * 1.1; (u.uC.value as THREE.Color).set(k > 0.5 ? '#7dffb0' : '#ffb03a'); }

    if (P.vaultw) P.vaultw.rotation.z = -this.safe.to(this.opened, dt);

    // --- the turntable and its stamp
    const loop = S.repeats || F === 'api', again = loop || this.once; if (!again) this.rep = -1; else { this.rep = Math.max(0, this.rep) + dt * 0.95; if (this.rep > 5.2) { this.rep = loop ? 0 : -1; this.once = false; } } const rt = this.rep < 0 ? -1 : AT.doorEnd + 0.05 + this.rep; let stamp = 0, turn = 0; for (const t of rt >= 0 ? [...times, rt] : times) { stamp = Math.max(stamp, J.stamp(t)); if (t > AT.table && t < AT.off) turn = J.turn(t); }
    P.stamp.position.y = this.path.pivots.stamp[1] - stamp * 0.43; P.table.rotation.y = turn; P.table.rotation.x = this.wobble.to(0, dt); this.api.repeat(rt, (t) => J.at(Math.min(t, AT.off - 0.001), this.pose2).p, AT.doorEnd, AT.off, now);

    // --- the press: the ram stops exactly where the shell is
    let press = 0, near = -9; for (const t of times) { press = Math.max(press, J.ram(t)); if (t > AT.seal && t < AT.exit) near = t; } const ramY = CUP.y + RS + 0.24 + 0.64 * (1 - press); this.rattle *= Math.exp(-dt * 7); const shake_ = this.rattle * Math.sin(now * 74); P.ram.position.y = ramY + shake_ * 0.018; P.gear0.rotation.z = press * 2.6 + shake_ * 0.12; P.gear1.rotation.z = -press * 2.6 * 14 / 9 - shake_ * 0.16;
    const capA = near > AT.down ? back(seg(near, AT.up + 0.55, AT.up + 0.9)) : 1, capB = near > AT.down ? io(seg(near, AT.out + 0.15, AT.out + 0.7)) : 1; this.shellA.visible = capA > 0.01; this.shellA.scale.setScalar(Math.max(0.01, capA)); this.shellA.position.set(0, ramY - 0.24 - RS, 0.95); this.shellB.visible = capB > 0.01; this.shellB.position.set(0, CUP.y - 0.5 * (1 - capB), 0.95);
    this.print(trip ? tau > AT.down : (this.clock % GAP) / GAP > 0.5); this.band.rotation.y = this.clock * 0.25;

    // --- photos, and the queues they wait in
    let ph = (this.clock * 0.13) % 1.25, bad = 0, gone = 0, shake = 0;
    if (A?.a === 'photo') { const once = (when: number, id: string, f: () => void): void => { if (A.t >= when && !A.did.has(id)) { A.did.add(id); f(); } }; if (A.t < 9.4) { ph = Math.min(0.4, A.t * 0.1); bad = 1; shake = seg(A.t, 2.6, 5.6); gone = A.t > 5.7 ? 1 : 0; for (let i = 0; i < 5; i++) once(3 + i * 0.55, `knock${i}`, () => { v1.set(-1.1 + (i % 2 ? 0.88 : -0.88), Y.queue + 0.8 + i * 0.22, 0.75); fx.hit(v1, 'bad', 0.45 + i * 0.12, v2.set(i % 2 ? -1 : 1, 0, 0).clone()); this.thud = 0.12 + i * 0.05; }); once(5.7, 'burst', () => { v1.set(-1.1, Y.queue + 1.19, 0.75); this.shards.burst(v1, 1.22); fx.wave(v1, 1.5, 'bad', 3); fx.flash(v1, 'bad', 3.2, 0.7); fx.spark(v1, 40, 5, 'bad'); fx.dust(v1, 10, 0.8, 1.3, 1); this.thud = 1; }); } else ph = clamp((A.t - 9.4) * 0.17); } this.shards.step(dt, fx); { const g = P.glass_room; this.home.glass_room ??= g.position.clone(); g.position.x = this.home.glass_room.x + (gone ? 0 : Math.sin(now * 53) * 0.012 * shake); } this.photos(clamp(ph), bad, gone, shake, now);
    this.queues.step(dt * this.speed, F === 'queue');

    // --- V and its three ways to answer
    let brain: number = S.brain, fuse = 0.75; if (F === 'v') brain = Math.floor((this.clock / 2.6) % 3); if (A?.a === 'ai') brain = A.t < 3 ? 0 : A.t < 3.7 ? 3 : A.t < 7 ? 1 : A.t < 9.1 ? 3 : A.t < 15 ? 2 : 0; const want = [[1.15, 0.22, 0.1], [0, 1.15, 0.1], [0, 0, 1.2], [0, 0, 0.04]][brain], tense = A?.a === 'ai' ? [seg(A.t, 1.7, 3) * Number(A.t < 3), seg(A.t, 5.4, 7) * Number(A.t < 7), 0] : [0, 0, 0];
    for (let i = 0; i < 3; i++) { this.valves[i] += (want[i] - this.valves[i]) * Math.min(1, dt * (want[i] < this.valves[i] ? 9 : 3.4)); { const u = this.lamps[`lamp_valve${i}`].uniforms; u.uOn.value = Math.max(0, this.valves[i] * (0.94 + 0.06 * Math.sin(now * 21 + i * 9)) * (1 + tense[i] * (0.9 + 0.8 * Math.sin(now * 57) * Math.sin(now * 23)))); (u.uC.value as THREE.Color).set(i === 2 ? '#5dffa0' : '#ffa21f'); } } this.fuse += (fuse - this.fuse) * Math.min(1, dt * 16); this.lamps.lamp_fuse.uniforms.uOn.value = this.fuse;
    const lift = this.rack.step(dt * this.speed, F === 'v' || S.tools ? 1 : 0); { const up = this.hop > 0; this.hop = Math.max(0, this.hop - dt * 2); if (up && !this.hop) { this.squash.v += 2.7; fx.ring(v1.set(-1.95, Y.v + 0.37, 0.6), 1.35, 'stone', UP, 0.6, 0.9); fx.dust(v1, 6, 0.8, 0.9); } } const flat = this.squash.to(0, dt), h = Math.sin(this.hop * Math.PI); this.V.position.y = Y.v + 0.36 + h * 0.4 + lift * 0.05 + Math.sin(now * 1.7) * 0.012; this.V.scale.set(1 + Math.sin(this.hop * 6.28) * 0.05 + flat * 0.6, 1 - Math.sin(this.hop * 6.28) * 0.07 - flat, 1 + flat * 0.3); this.V.rotation.z = Math.sin(now * 1.1) * 0.02 + this.lean.to(-lift * 0.05 - this.eyes.x * 0.035, dt); { const e = 1 - Math.exp(-dt * 9); this.eyes.x += (this.gaze.x - this.eyes.x) * e; this.eyes.y += (this.gaze.y - this.eyes.y) * e; for (const n of ['v_eye0', 'v_eye1']) { const o = this.home[n] ??= P[n].position.clone(); P[n].position.set(o.x + this.eyes.x * 0.09, o.y - this.eyes.y * 0.07, o.z); } } this.blink -= dt; if (this.blink < -0.13) this.blink = 2 + Math.random() * 3; for (const n of ['v_eye0', 'v_eye1']) P[n].scale.y = this.blink < 0 ? 0.12 : 1; P.v_key.rotation.z = now * (want[2] > 1 ? 6 : 0.5);
    this.fork.step(dt, S.fork); this.evals.step(dt * this.speed, S.fork ? this.fork.share : S.share, F === 'evals' ? 1.25 : 1);

    // --- the wheel
    let steps: number, stored: boolean; const settle = (x: number): number => (x > 0 ? Math.exp(-x * 4.6) * Math.sin(x * 19) * 0.032 : 0); let over = 0; if (trip) { steps = io(seg(tau, AT.turn, AT.turned)); stored = tau >= AT.stored; over = settle(tau - AT.turned) + settle(tau - AT.stored) * 0.5; } else { const x = (this.clock - AT.turn) / GAP + 40, f = (x - Math.floor(x)) * GAP; steps = Math.floor(x) + io(seg(f, 0, AT.turned - AT.turn)); stored = f > GAP - (AT.turn - AT.stored); over = settle(f - (AT.turned - AT.turn)); }
    const spin = -steps * STEP - over; P.wheel.rotation.z = P.disc.rotation.z = spin; P.pinion.rotation.z = -spin * 60 / 13; this.pockets(steps, stored, spin, dt); let gate = 0; for (const t of times) gate = Math.max(gate, J.gate(t)); P.rls.rotation.x = -gate * 1.15; this.loom.step(dt, S.loom, S.pick, spin); this.talk.step(dt, S.talk);
    this.shred *= Math.exp(-dt * 1.5); P.shred0.rotation.x += this.shred * dt; P.shred1.rotation.x -= this.shred * dt; if (this.shred > 1.2 && Math.random() < dt * 26) fx.spark(v1.set(2.1 + Math.random() * 0.7, Y.db + 0.86, 1.15), 3, 2.6, 'hot', UP);

    // --- word gets out: down the wire, the bell, then everybody who's listening
    for (const t of times) if (t > AT.wire && t < AT.ring) { this.rails.notify.at(io(seg(t, AT.wire, AT.ring)), v1); this.put(v1, 0.1, 0, 0, 1.4, false); if (trip) this.hero.copy(v1); }
    if (trip && this.was < AT.ring && tau >= AT.ring && tau - this.was < 1) this.ring(1.3); if (!trip && this.speed && Math.floor((this.clock - AT.ring) / GAP) !== Math.floor((this.clock - dt * this.speed - AT.ring) / GAP)) this.ring(0.5);
    this.swingV += (-this.swing * 95 - this.swingV * 1.4) * dt; this.swing += this.swingV * dt; P.bell.rotation.z = this.swing * 0.8; P.clapper.rotation.z = -this.swing * 1.4; P.clapper.position.x = this.path.pivots.clapper[0] + this.swing * 1.1; { /* somebody always has something to say */ if (S.slow && (this.chatter -= dt) < 0) { this.chatter = 3.4; this.ring(0.7); } const away = this.feed.step(dt, S.feed); this.slow.step(dt, S.slow && away < 0.1); this.live.step(dt, S.slow, (i) => this.path.spots.sockets[i][3], away, this.slow.state === 1); P.bell.scale.setScalar(Math.max(0.001, 1 - away)); P.clapper.scale.setScalar(Math.max(0.001, 1 - away)); for (let i = 0; i < 7; i++) P[`stand${i}`]?.scale.setScalar(Math.max(0.001, 1 - away)); }

    // --- the host in its drawer, what it used to be, and the gate every release goes through
    const C = F === 'cloud' ? (() => { const t = (this.clock * 0.09) % 1; return { up: pulse(t, 0.02, 0.06, 0.98, 1), load: pulse(t, 0.12, 0.4, 0.55, 0.62), gone: io(seg(t, 0.68, 0.8)) }; })() : S.cloud, out = A?.a === 'server' ? 1 : C.up > 0 ? io(seg(C.gone, 0, 0.4)) : 0; { // the drawer has weight: it runs a little past, and whatever is in it slides after it
      const T = this.tray, before = T.v; T.to(out, dt); if (T.x < 0) { if (T.v < -0.6) { this.thud = 0.45; fx.hit(v1.set(-0.35, Y.cloud + 0.44, 2.2), 'steel', 1.1, FRONT); fx.dust(v1.set(-0.35, Y.cloud + 0.05, 2.3), 8, 1.6, 1.1); } T.x = 0; T.v *= -0.22; } if (before > 0.5 && T.x >= 1 && this.slid < 1) { fx.hit(v1.set(-0.35, Y.cloud + 0.42, 3.4), 'steel', 0.9, FRONT); fx.dust(v1.set(-0.35, Y.cloud - 0.2, 3.3), 7, 1.8, 1.1); this.thud = 0.3; } this.slid = T.x; this.drawer.position.z = -2.42 + /* far enough to see in, and not so far that it hides the floor's name */ 1.5 * T.x; const s = clamp(this.spill.to(clamp((before - T.v) / Math.max(dt, 0.004) * 0.012, -0.12, 0.12), dt), -0.14, 0.14); for (const c of this.drawer.children) if (this.loads.has(c)) c.position.z = this.loads.get(c)! + s; } this.cloud.step(dt, C.up, C.load, C.gone, now); this.traffic.step(dt, C.up, C.load, C.gone);
    this.ship.alarm = S.dark || S.flood === 1 || A?.a === 'server' ? 1 : 0; this.ship.step(dt * this.speed, now, S.dark ? 1.2 : S.flood === 1 ? 1.15 : C.load * 0.6); this.meno.step(dt, F && F[0] === 'm' ? Number(F[1]) : -1);

    // --- up the tube, to somebody else's phone
    let up = -1; for (const t of times) if (t > AT.launch - 0.4 && t < AT.arrive) up = seg(t, AT.launch, AT.arrive); if (this.speed === 0) up = -1; this.capsule.visible = up >= 0; if (up >= 0) { const e = up * up * (3 - 2 * up); this.rails.push.at(e, this.capsule.position); this.rails.push.dir(e, v1); this.capsule.quaternion.setFromUnitVectors(YAX, v1); if (trip && tau > AT.launch) this.hero.copy(this.capsule.position); } if (up >= 0.985) this.buzz.v = 3.2; { const b = this.buzz.to(0, dt), r = this.friend.root; r.rotation.z = b * 0.35; r.position.x = 1.55 + b * 0.25; }

    // --- what the page is doing, on the floor it's about
    this.trunk.step(dt, this.speed); this.wall.step(dt, this.speed); this.day.step(dt, S.board); this.outbox.step(dt, S.hold); this.query.step(dt, S.loom > 0 || F === 'db', mode !== 'break'); this.letters.step(dt, this.message, this.cipher, near > AT.down + 0.04);

    // --- the phones
    this.open += ((F === 'phone' ? 1 : 0) - this.open) * Math.min(1, dt * 4); this.look += (0 - this.look) * Math.min(1, dt * 4); this.film += ((S.glass ? 1 : 0) - this.film) * Math.min(1, dt * 3.4); this.you.pose(io(clamp(this.open)), this.look, 0, io(clamp(this.film))); this.you.display.uniforms.uMix.value = Math.max(clamp(this.open * 2), this.film); this.controls.only = S.only === 'island'; this.controls.step(dt, S.glass, now); this.repainting(dt); { const u = this.you.display.uniforms; u.uDim.value += (u.uSwap.value - u.uDim.value) * (1 - Math.exp(-dt * 16)); } this.you.saved.draw(this.message || 'Chai at 6?');
    this.yours.draw(this.message, trip ? (tau > 0.02 ? 2 : 1) : 0); this.theirs.draw(this.message, trip ? (tau < AT.arrive ? 0 : tau < AT.arrive + 0.45 ? 1 : 2) : mode === 'break' ? 2 : 0); if (trip && tau >= AT.arrive) this.hero.set(1.5, Y.phone + 2.6, 0);

    // --- light, and breaking it
    { const w = shared.uShow.value; for (let i = 0; i < 12; i++) w[i] += ((S.show?.[i] ?? 1) - w[i]) * (1 - Math.exp(-dt * 7)); }
    const on = shared.uOnF.value, sl = this.lamps.lamp_server.uniforms; let dead = 0;
    if (this.power) { this.power.t += dt; on.forEach((x, i) => { const f = this.power!.t - 0.12 - (i === 11 ? 0.9 : i) * 0.13, flick = f < 0 ? 0 : f < 0.16 ? Number(Math.sin(f * 90) > 0) : 1; on[i] = x + (flick * FULL[i] * 1.12 - x) * Math.min(1, dt * 26); }); if (this.power.t > 2.4) this.power = null; }
    else if (S.dark) on.forEach((x, i) => { on[i] = x + (0 - x) * Math.min(1, dt * 14); });
    else if (A?.a !== 'server') on.forEach((x, i) => { on[i] = x + (FULL[i] * (S.glow?.[i] ?? 1) - x) * Math.min(1, dt * 7); });
    if (A) dead = this.breaking(A, dt); else this.speed = S.dark ? 0 : 1; if (S.dark) dead = 1; this.pour(S.flood, dt);
    sl.uOn.value = dead ? Number(now % 0.7 < 0.35) * 0.8 : 0.6; (sl.uC.value as THREE.Color).set(dead ? '#ff3b30' : '#6dffa8'); for (const k of ['ship', 'live', 'db', 'queue', 'evals', 'v', 'seal', 'api', 'door'] as const) { const n = shared.uNight.value, lit = on[i_(k)] / FULL[i_(k)]; this.lamps[`lamp_${k}`].uniforms.uOn.value = 0.1 + n * 1.1 * on[i_(k)]; /* the strips in the alcoves and the globes: always on, unless that floor has lost its power */ const g = this.lamps[`lamp_glow_${k}`]; if (g) g.uniforms.uOn.value = (0.95 - 0.2 * n) * Math.min(1, lit); }
    // the two names: ink by day and lit at night, with a tube that isn't quite well
    { const g = shared.uNight.value; for (const [n, up] of [['lamp_sign', clamp(on[11] * 2.4)], ['lamp_name', clamp(on[10])]] as const) { const q = this.lamps[n].uniforms; (q.uC.value as THREE.Color).set('#1c1d22').lerp(SIGN, io(seg(g, 0.4, 0.9))); q.uOn.value = 0.34 + g * 0.5 * (mode === 'break' && n === 'lamp_sign' ? 0.15 : up) * (n === 'lamp_name' || Math.sin(now * 47) > -0.98 ? 1 : 0.6); }
      /* its frame goes down with it */ const up = shared.uSign.value = this.board.to(S.glass || F === 'phone' ? 0 : 1, dt), name = this.part.lamp_name; name.visible = up > 0.72; name.position.y = this.path.pivots.lamp_name[1] - (1 - up) * 5;
      /* the lights along the way in, and MENO's own */ this.lamps.lamp_glow_way.uniforms.uOn.value = 0.55 + 0.4 * g; for (const k of ['m0', 'm1', 'm2']) this.lamps[`lamp_glow_${k}`].uniforms.uOn.value = (0.95 - 0.2 * g) * Math.min(1, on[11] / FULL[11]); }
    if (this.dim > 0) { this.dim = Math.max(0, this.dim - dt * 0.5); on[i_('v')] *= 1 - 0.85 * clamp(this.dim * 3); }
    this.loose(dt); fx.step(dt); this.balls.count = this.n; this.balls.instanceMatrix.needsUpdate = true; this.aKind.needsUpdate = true; const u = shared.uBalls.value; for (let i = 0; i < MAX_BALLS; i++) { if (i < this.nears) u[i].copy(this.near[i]); else u[i].set(0, -99, 0, 0); } this.was = tau;
  }

  /** Uploads from nobody in particular. First they walk straight in; then the first pin turns every one of them away. */
  private pour(kind: 0 | 1 | 2, dt: number): void {
    if (!kind) return; this.poured += dt * (kind === 1 ? 13 : 15); const top = this.rails.door.at(0.03, v1);
    while (this.poured > 1) { this.poured--; const x = Math.random(); if (kind === 1) this.free.push({ p: new THREE.Vector3(-2.6 + x * 5.2, Y.door + 2.9, 1.2 + Math.random() * 0.8), v: new THREE.Vector3((Math.random() - 0.5) * 1.6, -2, (Math.random() - 0.3) * 1.4), r: 0.17 + Math.random() * 0.07, kind: 3, life: 5, spin: 0 }); else this.free.push({ p: top.clone().add(new THREE.Vector3(-x * 0.9, Math.random() * 0.9, 0)), v: new THREE.Vector3(-1.5 + Math.random() * 3, 2.4 + Math.random() * 2.4, 4 + Math.random() * 3.6), r: 0.15 + Math.random() * 0.05, kind: 3, life: 3, spin: 0 }); if (kind === 2) { const b = this.free[this.free.length - 1].p; this.fx.ring(b, 0.6, 'bad', FRONT, 0.4, 0.8); this.fx.spark(b, 3, 2.6, 'bad', FRONT); if (x < 0.3) this.fx.flash(b, 'bad', 0.9, 0.22); } }
  }
  /** The words round the anvil: yours, and then what they turn into. */
  private print(sealed: boolean): void {
    const text = sealed ? this.cipher || 'kQ3v9xT0pLm2' : this.message || 'Chai at 6?', key = `${sealed}${text}`; if (key === this.bandKey) return; this.bandKey = key; const c = this.bandTex.image as HTMLCanvasElement, g = c.getContext('2d')!; g.fillStyle = sealed ? '#17181d' : '#ece5d6'; g.fillRect(0, 0, 2048, 72); g.fillStyle = sealed ? '#ffb38f' : '#17181d'; g.font = sealed ? '500 44px "Geist Mono Variable", monospace' : '700 50px "Hubot Sans Variable", sans-serif'; g.textBaseline = 'middle'; const gap = sealed ? 30 : 70, w = g.measureText(text).width + gap, n = Math.max(1, Math.round(2048 / w)), pad = 2048 / n; for (let i = 0; i < n; i++) { g.save(); const k = Math.min(1, (pad - gap / 2) / (w - gap)); g.translate(i * pad, 38); g.scale(k, 1); g.fillText(text, 0, 0); g.restore(); } this.bandTex.needsUpdate = true;
  }
  private photos(p: number, bad: number, gone: number, shake: number, now: number): void {
    const base = Y.queue, top = base + 0.58, S = 1.22, cx = -1.1, scan = seg(p, 0.32, 0.6), x = p < 0.3 ? -3.0 + (cx + 3.0) * io(p / 0.3) : p < 0.62 ? cx : cx + 1.75 * io(seg(p, 0.62, 0.78)), split = io(seg(p, 0.78, 0.97)), off = 1 - io(seg(p, 0.985, 1));
    const steps = [[0.82, 0.34, 0.95], [1.62, 0.72, 0.6], [2.16, 1.05, 0.38]]; this.tiles.forEach((m, i) => { m.visible = p > 0.002 && off > 0.02 && (i === 0 || split > 0.01) && gone < 1; const [sx, sh, ss] = steps[i], size = (S + (ss - S) * split) * off * back(seg(p, 0, 0.06)); m.scale.set(size, size, 1); m.position.set(x + (sx - x) * split, top + S / 2 + (base + sh + ss / 2 - top - S / 2) * split + Math.sin(split * Math.PI) * 0.35, 0.75 + (0.12 - 0.75) * split + i * 0.01); if (shake) { m.position.x += Math.sin(now * 61) * 0.05 * shake; m.position.y += Math.abs(Math.sin(now * 37)) * 0.09 * shake; m.rotation.z = Math.sin(now * 47) * 0.09 * shake; } else m.rotation.z = 0; const u = (m.material as THREE.ShaderMaterial).uniforms; u.uBad.value = bad; u.uGone.value = gone; });
    this.tags.forEach((m, i) => { const at = 0.36 + i * 0.075, f = seg(p, at, at + 0.07); m.visible = p > 0.002 && p < 0.9 && !bad; m.position.set((f > 0 ? cx : x) - 0.32 + i * 0.3 + f * (i - 1) * 0.16, top + 0.14 + i * 0.2 - f * f * (0.14 + i * 0.2 + 0.38), 0.8 + f * 0.5); m.rotation.set(f * -0.35, 0, f * (i - 1) * 0.14 + Math.sin(f * 3.14) * 0.7); });
    const L = this.part.lamp_scan, on = p > 0.31 && p < 0.61 && !gone; L.position.x = cx - 0.78 + 1.56 * (0.5 - 0.5 * Math.cos(scan * Math.PI * 3)); const u = this.lamps.lamp_scan.uniforms; u.uOn.value = on ? 1 : 0.05; (u.uC.value as THREE.Color).set(bad ? '#ff3b30' : '#8fffd0');
  }
  private pockets(steps: number, stored: boolean, turn: number, dt: number): void {
    for (let i = 0; i < 22; i++) { let want = this.lost[i] ? 0 : 1; if (i < N) { const s = (((i + steps) % N) + N) % N; if (s > 12.4 || s < 0.999) want = 0; else if (s < 1.001 && !stored) want = 0; if (s >= 0.999 && s < 1.001 && stored) this.pocketSize[i] = this.lost[i] ? 0 : 1; } const k = this.pocketSize[i]; this.pocketSize[i] = k + (want - k) * Math.min(1, dt * 7); this.slot(i, turn, v1); this.put(v1, RS * this.pocketSize[i], this.pocketKind[i], turn + i * 0.9, 0, false); }
  }
  private say(A: NonNullable<Tower['attacking']>, n: number, s: string): void { if (A.said < n) { A.said = n; this.onSay(s); } }
  /** Each way of breaking it. Returns 1 while the server is down. */
  private breaking(A: NonNullable<Tower['attacking']>, dt: number): number {
    const t = A.t, on = shared.uOnF.value, wheel = this.part.disc.rotation.z, fx = this.fx, once = (when: number, id: string, f: () => void): void => { if (t >= when && !A.did.has(id)) { A.did.add(id); f(); } };
    if (A.a === 'server') {
      const up = 5.6; once(0.1, 'off', () => { fx.flash(v1.set(2.75, Y.cloud + 2.1, 2.3), 'bad', 3, 0.8); fx.spark(v1, 26, 4, 'bad', FRONT); fx.dust(v1, 5, 0.5, 1, 1); this.thud = 0.5; }); FLOOR_Y.slice(0, 10).forEach((y, i) => once(up + 0.1 + i * 0.17, `on${i}`, () => { fx.ring(v1.set(0, y + 0.04, 0.6), 3.6, 'steel', UP, 0.7, 0.8); fx.flash(v1.set(0, y + 2.2, 1.2), 'steel', 0.9, 0.35); })); for (let i = 0; i < 10; i++) on[i] += ((t < up + i * 0.17 && t > 0.1 + i * 0.05 ? 0 : FULL[i]) - on[i]) * Math.min(1, dt * 16); this.speed = t < up + 1.7 ? 0 : 1; const waiting = Math.min(5, Math.floor(t / 0.9) + 1);
      while (t < up && this.queue.length < waiting) this.queue.push(AT.deck); this.queue = this.queue.map((q, i) => t < up + 1.7 + i * 0.6 && q < AT.hole ? Math.min(q + dt * 0.7, AT.hole - 0.1 - i * 0.19) : q + dt).filter((q) => q < AT.exit);
      this.say(A, 0, 'The API stops for a restart'); if (t > 1.9) this.say(A, 1, 'The proxy waits up to 30 seconds'); if (t > 3.8) this.say(A, 2, 'A replacement starts and passes its health check'); if (t > up) { this.say(A, 3, 'The API accepts requests again'); } if (t > up + 3) this.say(A, 4, 'Waiting requests go through'); return t < up ? 1 : 0;
    }
    if (A.a === 'flood') { this.say(A, 0, 'Uploads come in with nobody signed in'); if (t > 0.5 && t < 8.6 && t * 7 > A.n) { A.n++; this.pour(2, 1 / 15); if (A.n % 9 === 0) this.onSay(`${A.n} rejected before reading the file`); } if (t > 9.2) this.say(A, 99, `${A.n} rejected before image processing`); }
    if (A.a === 'photo') { this.say(A, 0, 'A worker opens the damaged file'); if (t > 3) this.say(A, 1, 'It’s stuck, so it gets 30 seconds'); if (t > 5.7) this.say(A, 2, 'Time’s up. The worker goes, and the API is fine'); if (t > 14.4) this.say(A, 3, 'The next photo goes through as normal'); }
    if (A.a === 'ai') { const hop = (n: number, s: string): void => { if (A.said < n) this.hop = 1; this.say(A, n, s); }; const blow = (i: number, k: number): void => { v1.set([0.15, 1.0, 1.85][i], Y.v + 1.75, 0.2); fx.flash(v1, 'hot', 2.4 * k, 0.55); fx.wave(v1, 1.1 * k, 'hot', 2); fx.spark(v1, Math.round(30 * k), 4.4, 'hot'); fx.dust(v1.setY(Y.v + 2.35), 7, 0.22, 1.1, 1, 0.9); this.thud = 0.45 * k; this.dim = 0.5 * k; this.valves[i] = 0; }, run = (i: number, from: number, to: number): void => { const k = seg(t, from, to); if (k > 0 && k < 1) for (let q = 0; q < 5; q++) { this.rails[`c${i}` as 'c0'].at(clamp(k - q * 0.035), v1); this.put(v1, 0.085 - q * 0.011, 0, 0, 1.5, false); } }, wake = (i: number): void => { v1.set([0.15, 1.0, 1.85][i], Y.v + 1.7, 0.4); const l = i === 2 ? 'good' : 'steel'; fx.wave(v1, 1.0, l, 3); fx.flash(v1, l, 2, 0.6); this.valves[i] = 1.9; }; once(3, 'a', () => blow(0, 0.85)); run(1, 3.05, 3.7); once(3.7, 'b', () => wake(1)); once(7, 'c', () => blow(1, 1.2)); run(2, 8.3, 9.1); once(9.1, 'd', () => { wake(2); fx.ink(v1.set(-2.0, Y.v + 1.45, 1.5), 1.15); }); hop(0, 'V uses the first model'); if (t > 3) hop(1, 'The first model fails. V tries the second'); if (t > 7) hop(3, 'Now both models are gone'); if (t > 9.1) hop(4, 'Plain code takes over. The planner still works'); }
    if (A.a === 'steal') { this.say(A, 0, 'The copy only has encrypted text'); const take = [3, 5, 7, 9, 11, 15, 18, 20]; if (t > 0.7 + A.n * 0.22 && A.n < take.length) { const i = take[A.n++]; this.slot(i, wheel, v1); this.lost[i] = 1; this.pocketSize[i] = 0; this.free.push({ p: v1.clone(), v: new THREE.Vector3((Math.random() - 0.4) * 3, 3 + Math.random() * 2, 4 + Math.random() * 2.4), r: RS, kind: 1, life: 5, spin: 0 }); v1.z += 0.2; fx.hit(v1, 'steel', 0.6, FRONT); } if (t > 3) this.say(A, 1, 'The root key lives outside the database'); }
    if (A.a === 'leave') { const mine = [4, 6, 9, 16, 19]; if (t < 0.05) mine.forEach((i) => { this.pocketKind[i] = 0; }); this.say(A, 0, 'Everything in orange belongs to the account'); mine.forEach((i, k) => { const a = 1.9 + k * 0.5, f = seg(t, a, a + 0.8); if (f <= 0) return; this.lost[i] = 1; this.pocketSize[i] = 0; if (f < 1) { this.slot(i, wheel, v1); const sy = Y.db + 0.95, x = v1.x + (2.45 - v1.x) * f, y = v1.y + 2.2 * f - (v1.y + 2.2 - sy) * f * f, z = v1.z + (1.15 - v1.z) * f + Math.sin(f * 3.14) * 0.9; this.put(new THREE.Vector3(x, y, z), RS, 0, f * -9); } else if (A.n <= k) { A.n = k + 1; this.shred = 9; fx.hit(v1.set(2.45, Y.db + 0.9, 1.15), 'hot', 1.1); this.thud = 0.2; this.dust(new THREE.Vector3(2.45, Y.db + 1.0, 1.15), 12, 0); } }); if (t > 5.4) this.say(A, 1, 'The deletion job clears those records'); }
    return 0;
  }
  private loose(dt: number): void {
    let taps = 0;
    for (const b of this.free) { b.life -= dt; b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); b.spin -= b.v.x * dt / b.r; let ground = 0; if (Math.abs(b.p.x) < 3.75 && b.p.z < 2.2) for (const y of FLOOR_Y) if (b.p.y > y - 0.35 && y > ground) ground = y; if (b.p.y < ground + b.r && b.v.y < 0) { b.p.y = ground + b.r; if (b.v.y < -2.4 && b.r > 0.1 && taps++ < 3) { this.fx.ring(v1.copy(b.p).setY(ground), 0.55, b.kind === 3 ? 'bad' : 'stone', UP, 0.4, 0.8); this.fx.dust(v1, 2, 0.35, 0.6); } b.v.y *= -0.42; b.v.x *= 0.8; b.v.z *= 0.86; } this.put(b.p, b.r * clamp(b.life * 3), b.kind, b.spin); }
    this.free = this.free.filter((b) => b.life > 0);
  }
}

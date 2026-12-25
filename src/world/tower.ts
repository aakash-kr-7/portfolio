import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Api, Cloud, Evals, Live, Meno, Queues, Rack, Ship, type Kit } from './floors';
import { Fork, type ForkSound } from './fork';
import { AT, back, clamp, CUP, io, Journey, pulse, R, RS, seg, Trip, type Pose } from './journey';
import { ballMaterial, enamel, FLOORS, FLOOR_Y, FULL, GLASS, glass, ink, lamp, MAX_BALLS, printed, shared, solid, WALL, Y, type FloorName, type Maps } from './light';
import { Drop } from './drop';
import { Spring1 } from './liquid';
import { Loom } from './loom';
import { Notes } from './notes';
import { Chat, Phone, slab } from './phone';
import { rails, type PathFile, type Rails } from './rails';

export type Mode = 'idle' | 'trip' | 'break' | 'meno';
export type Attack = 'server' | 'flood' | 'photo' | 'ai' | 'steal' | 'leave';
export type Sound = 'door' | 'press' | 'store' | 'bell' | 'whoosh' | 'pop' | 'refuse' | 'crunch' | 'off' | 'on' | 'hop' | ForkSound;
/** A floor, or one of MENO's four, counted from the ground: m0 to m3. */
export type Focus = Exclude<FloorName, 'meno'> | 'm0' | 'm1' | 'm2' | 'm3';
/** What the page wants the machine to be doing. Everything here eases into place by itself. */
export interface Stage {
  mode: Mode; /** where the followed message should get to, in seconds of its trip */ want: number; focus: Focus | null;
  /** share of eval cases passing */ share: number; /** uploads: 1 they get in, 2 they're turned away */ flood: 0 | 1 | 2; dark: boolean;
  cloud: { up: number; load: number; gone: number }; repeats: boolean; slow: boolean; tools: boolean; /** which way V answers */ brain: 0 | 1 | 2;
  /** brightness of each floor's lamps, against its usual */ glow: number[] | null; /** the decision in front of V: see fork.ts */ fork: boolean;
  /** the liquid glass on the phone: see drop.ts */ glass: boolean; /** how much of the schema is strung on the wheel, and which group is picked: see loom.ts */ loom: number; pick: number; /** the decisions MENO keeps: see notes.ts */ notes: boolean;
}
export const REST: Stage = { mode: 'idle', want: 0, focus: null, share: 0.83, flood: 0, dark: false, cloud: { up: 0, load: 0, gone: 0 }, repeats: false, slow: false, tools: false, brain: 0, glow: null, fork: false, glass: false, loom: 0, pick: -1, notes: false };
interface Free { p: THREE.Vector3; v: THREE.Vector3; r: number; kind: number; life: number; spin: number }

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), sc = new THREE.Vector3(), ZAX = new THREE.Vector3(0, 0, 1), YAX = new THREE.Vector3(0, 1, 0);
const N = 14, STEP = Math.PI * 2 / N, IDLE = 6, GAP = AT.end / IDLE, MAX = 420, i_ = (f: FloorName): number => FLOORS.indexOf(f);

export class Tower {
  /** the room itself */ cove!: THREE.Mesh; /** where the pointer is, for V to look at */ readonly gaze = new THREE.Vector2(); /** something heavy just landed: the camera feels it */ thud = 0; private fine!: THREE.BufferGeometry; private rough!: THREE.BufferGeometry;
  readonly root = new THREE.Group(); readonly clear: THREE.Mesh[] = []; stage: Stage = REST; mode: Mode = 'idle'; message = ''; cipher = ''; operation = '';
  part: Record<string, THREE.Object3D> = {}; lamps: Record<string, THREE.ShaderMaterial> = {}; you!: Phone; friend!: Phone; journey!: Journey; rails!: Rails; readonly trip = new Trip(); readonly hero = new THREE.Vector3(0, Y.phone + 2.5, 1);
  private yours = new Chat('you'); private theirs = new Chat('friend'); private path!: PathFile; private pose: Pose = { p: new THREE.Vector3(), kind: 0, r: R, shown: false, spin: 0 }; private pose2: Pose = { p: new THREE.Vector3(), kind: 0, r: R, shown: false, spin: 0 };
  private balls!: THREE.InstancedMesh; private aKind!: THREE.InstancedBufferAttribute; private n = 0; private near = Array.from({ length: MAX_BALLS }, () => new THREE.Vector4(0, -99, 0, 0)); private nears = 0;
  private shellA!: THREE.Mesh; private shellB!: THREE.Mesh; private capsule = new THREE.Group(); private band!: THREE.Mesh; private bandTex!: THREE.CanvasTexture; private bandKey = ''; private tiles: THREE.Mesh[] = []; private tags: THREE.Mesh[] = []; private drawer = new THREE.Group(); private V = new THREE.Group();
  private api!: Api; private evals!: Evals; private queues!: Queues; private live!: Live; private cloud!: Cloud; ship!: Ship; private meno!: Meno; private rack!: Rack; fork!: Fork; drop!: Drop; notes!: Notes; private loom!: Loom; private once = false;
  private free: Free[] = []; private clock = 0; private speed = 1; private was = 0; private swing = 0; private swingV = 0; private hop = 0; private blink = 2; private tray = new Spring1(0, 7, 0.55); private spill = new Spring1(0, 13, 0.32); private buzz = new Spring1(0, 42, 0.12); private lean = new Spring1(0, 9, 0.4); private eyes = new THREE.Vector2(); private valves = [1, 0.3, 0.12]; private fuse = 1; private open = 0; private look = 0; private film = 0;
  private pocketKind = new Uint8Array(22).fill(1); private pocketSize = new Float32Array(22).fill(1); private lost = new Uint8Array(22); private shred = 0; private poured = 0; private queue: number[] = []; private rep = 0; private power: { t: number } | null = null;
  attacking: { a: Attack; t: number; said: number; n: number } | null = null;
  onSound: (s: Sound, power?: number) => void = () => {}; onSay: (s: string) => void = () => {}; onRoll: (v: number) => void = () => {};
  constructor(private low: boolean) {}

  async load(base: string, video: THREE.Texture): Promise<void> {
    const tl = new THREE.TextureLoader(), sfx = this.low ? '_s' : '';
    const map = async (n: string): Promise<THREE.Texture> => { const t = await tl.loadAsync(`${base}world/${n}.webp`); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
    const [g, path, sk, ss, sl, ck, cs, cl, probes, photo] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}world/machine.glb`), fetch(`${base}world/path.json`).then((r) => r.json()) as Promise<PathFile>, map(`set_key${sfx}`), map(`set_sky${sfx}`), map(`set_lamp${sfx}`), map('cove_key'), map('cove_sky'), map('cove_lamp'), this.probes(`${base}world/probes.webp`), tl.loadAsync(`${base}media/photo.webp`)]);
    shared.tProbe.value = probes; this.path = path; this.rails = rails(path); this.journey = new Journey(this.rails, path.spots, path.wheel, path.holes[1]);
    const set: Maps = { key: sk, sky: ss, lamp: sl, scale: path.scale.set }, cove: Maps = { key: ck, sky: cs, lamp: cl, scale: path.scale.cove }, paint = enamel(set, false, this.low ? 4 : MAX_BALLS), metal = solid(), tube = glass(0.045, '#f4fbf8'), room = enamel(cove, true, 0);
    const meshes: THREE.Mesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const m of meshes) {
      const id = m.name || m.parent!.name; m.renderOrder = 0;
      if (id === 'COVE') { m.material = room; m.layers.enable(WALL); this.cove = m; } else if (id === 'SET' || id === 'disc' || id === 'drawer' || id === 'table') m.material = paint; else if (id === 'LABELS') m.material = ink();
      else if (id.startsWith('lamp_')) m.material = this.lamps[id] = lamp(/valve|fuse/.test(id) ? '#ffa21f' : /pin|eval|gate/.test(id) ? '#ffb03a' : /server|sock|alarm|mcp/.test(id) ? '#6dffa8' : id === 'lamp_scan' ? '#8fffd0' : id === 'lamp_sign' ? '#ff9a6a' : '#ffd9a0', 1);
      else if (id.startsWith('glass')) { m.material = /valve|fuse/.test(id) ? glass(0.02, '#fff6ea') : id === 'glass_room' ? glass(0, '#eefaf4', 0, 0, true) : id === 'glass_lens' ? glass(0.02, '#ffffff', 0.01, 0.28) : tube; m.renderOrder = 5; this.clear.push(m); }
      else if (id === 'v_body') m.material = solid(6, { gloss: 0.16 }); else if (/^v_(fold|dot)/.test(id)) m.material = solid(7); else if (/^v_eye/.test(id)) m.material = lamp('#fffaf0', 0.26); else if (/^sock/.test(id)) m.material = solid(6, { gloss: 0.06 });
      else m.material = metal;
      const p = path.pivots[id]; if (!p) { this.root.add(m); m.matrixAutoUpdate = false; m.matrix.copy(m.matrixWorld); continue; }
      const grp = this.part[id] = new THREE.Group(); grp.position.set(...p); const w = m.matrixWorld.clone(); m.removeFromParent(); m.matrixAutoUpdate = false;
      if (/^sock/.test(id)) grp.rotation.y = path.spots.sockets[Number(id.slice(4))][3]; grp.updateMatrix(); m.matrix.copy(w).premultiply(m4.copy(grp.matrix).invert()); grp.add(m); this.root.add(grp);
    }
    const gather = (o: THREE.Group, at: THREE.Vector3, re: RegExp): void => { o.position.copy(at); this.root.add(o); for (const [k, c] of Object.entries(this.part)) if (re.test(k)) { c.position.sub(at); o.add(c); } };
    gather(this.V, new THREE.Vector3(-1.95, Y.v + 0.36, 0.55), /^v_/); gather(this.drawer, new THREE.Vector3(), /^(drawer|handle|dl_)/); for (const [k, c] of Object.entries(this.part)) if (/^dl_(?!front)/.test(k)) this.loads.set(c, c.position.z); this.part.V = this.V;
    this.build(photo, video); for (const m of this.clear) m.layers.set(GLASS); this.apply(0.016);
  }
  /** Small pictures of what each floor looks like from the inside, by day and by night. */
  private async probes(url: string): Promise<THREE.DataArrayTexture> {
    const im = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), W = 512, H = 256, L = im.height / H, c = document.createElement('canvas'); c.width = W * 2; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!, o = new Uint8Array(W * H * L * 4);
    for (let l = 0; l < L; l++) { g.drawImage(im, 0, -l * H); const d = g.getImageData(0, 0, W * 2, H).data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W * 2 + x) * 4, t = ((l * H + y) * W + x) * 4; o[t] = d[s]; o[t + 1] = d[s + 1]; o[t + 2] = d[s + 2]; o[t + 3] = d[s + W * 4]; } }
    const t = new THREE.DataArrayTexture(o, W, H, L); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true; im.close(); /* the graphics card has its own copy by then: give these megabytes back */ t.onUpdate = () => { t.image.data = null as unknown as Uint8Array<ArrayBuffer>; t.onUpdate = null; }; return t;
  }

  private build(photo: THREE.Texture, video: THREE.Texture): void {
    const ball = new THREE.SphereGeometry(1, this.low ? 24 : 40, this.low ? 16 : 28); this.aKind = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); this.aKind.setUsage(THREE.DynamicDrawUsage); ball.setAttribute('aKind', this.aKind); this.fine = ball; this.rough = new THREE.SphereGeometry(1, 14, 10); this.rough.setAttribute('aKind', this.aKind); this.balls = new THREE.InstancedMesh(ball, ballMaterial(), MAX); this.balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.balls.frustumCulled = false; this.root.add(this.balls);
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
    const kit: Kit = { root: this.root, part: this.part, lamps: this.lamps, spots: this.path.spots, rails: this.rails, pivot: (id) => this.path.pivots[id], put: (...a) => this.put(...a), sign: (...a) => this.sign(...a) };
    this.api = new Api(kit); this.evals = new Evals(kit); this.queues = new Queues(kit); this.live = new Live(kit); this.cloud = new Cloud(kit); this.ship = new Ship(kit); this.meno = new Meno(kit); this.rack = new Rack(kit);
    this.drop = new Drop(this.you); this.clear.push(this.drop.mesh); this.loom = new Loom(this.path.wheel); this.root.add(this.loom.root); this.notes = new Notes(kit);
    this.fork = new Fork(kit); this.root.add(this.fork.root); this.fork.onSound = (s, i) => this.onSound(s, i); this.fork.onClaim = () => { this.hop = 1; };
  }
  private sign(s: string, w: number, h: number, bg: string, ink: string): THREE.Mesh {
    const c = document.createElement('canvas'); c.height = 128; c.width = Math.round(128 * w / h); const g = c.getContext('2d')!; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, 128); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${bg ? 82 : 92}px "Mona Sans Variable", sans-serif`; const k = Math.min(1, (c.width - 24) / g.measureText(s).width); g.setTransform(k, 0, 0, k, c.width / 2, 66); g.fillText(s, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = printed(t); m.uniforms.uGlow.value = 0.25; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }

  private home: Record<string, THREE.Vector3> = {}; private loads = new Map<THREE.Object3D, number>();
  /** From across the room a ball doesn't need two thousand triangles. */
  detail(dist: number): void { this.balls.geometry = dist > 34 ? this.rough : this.fine; }

  // ------------------------------------------------------------------ helpers

  /** stretch: how far the ball smears along the way it's going, like a photo of something fast. */
  private put(p: THREE.Vector3, r: number, kind: number, spin = 0, hot = 0, shadow = true, stretch: THREE.Vector3 | null = null): void {
    if (this.n >= MAX || r < 0.004) return; q0.setFromAxisAngle(ZAX, spin); m4.compose(p, q0, sc.setScalar(r));
    if (stretch) { const k = Math.min(0.5, stretch.length() * 0.028); if (k > 0.05) { const d = v2.copy(stretch).normalize(), a = 1 + k, b = 1 / Math.sqrt(a) - 1, e = m5.identity().elements, f = a - 1 - b; e[0] = 1 + b + f * d.x * d.x; e[4] = e[1] = f * d.x * d.y; e[8] = e[2] = f * d.x * d.z; e[5] = 1 + b + f * d.y * d.y; e[9] = e[6] = f * d.y * d.z; e[10] = 1 + b + f * d.z * d.z; m4.setPosition(0, 0, 0).premultiply(m5).setPosition(p); } }
    this.balls.setMatrixAt(this.n, m4); this.aKind.setXY(this.n++, kind, hot); if (shadow && this.nears < MAX_BALLS) this.near[this.nears++].set(p.x, p.y, p.z, r);
  }
  private slot(i: number, turn: number, out: THREE.Vector3): THREE.Vector3 { const [x, y] = this.path.holes[i], [wx, wy, wz] = this.path.wheel, c = Math.cos(turn), s = Math.sin(turn); return out.set(wx + x * c - y * s, wy + x * s + y * c, wz); }
  private dust(at: THREE.Vector3, n: number, kind: number): void { for (let i = 0; i < n; i++) this.free.push({ p: at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.3)), v: new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 3, Math.random() * 2.4), r: 0.03 + Math.random() * 0.04, kind, life: 1.2 + Math.random() * 0.5, spin: 0 }); }
  ring(p = 1): void { this.swingV += 6 * p; this.live.ring(); this.onSound('bell', p); }
  private clean(): void { this.free = []; this.queue = []; this.attacking = null; this.lost.fill(0); this.pocketSize.fill(1); this.pocketKind.fill(1); this.speed = 1; this.poured = 0; }
  setMode(m: Mode): void { if (m === this.mode) return; this.mode = m; this.clean(); if (m === 'trip') { this.trip.jump(Math.max(0, this.stage.want - 3)); this.was = this.trip.t; } }
  attack(a: Attack): void { this.clean(); this.attacking = { a, t: 0, said: -1, n: 0 }; }
  stop(): void { this.clean(); }
  /** Where the message will be at second t of its trip, so the camera can get there first. */
  ahead(t: number, out: THREE.Vector3): THREE.Vector3 {
    if (t < AT.stored) return out.copy(this.journey.at(Math.max(0.01, t), this.pose2).p); if (t < AT.wire) return this.slot(1, -io(seg(t, AT.turn, AT.turned)) * STEP, out);
    if (t < AT.launch) return this.rails.notify.at(io(seg(t, AT.wire, AT.ring)), out); return this.rails.push.at(io(seg(t, AT.launch, AT.arrive)), out);
  }
  poke(w: string): void { if (w === 'bell') this.ring(); if (w === 'V') { this.hop = 1; this.onSound('hop'); } }
  /** One more copy of a request that already ran. */
  repeat(): void { this.once = true; this.rep = 0; }
  /** A build with something wrong in it goes up to the gate. */
  spoil(): void { this.ship.spoil(); }
  /** The lights come on from the ground up, once, when the page opens. */
  powerOn(): void { this.power = { t: 0 }; shared.uOnF.value.fill(0); }

  // ------------------------------------------------------------------ every frame

  step(dt: number): void { this.clock += dt * this.speed; this.apply(dt); }
  private apply(dt: number): void {
    const { mode, stage: S } = this, P = this.part, J = this.journey, trip = mode === 'trip', now = performance.now() / 1000, A = this.attacking, F = S.focus; this.n = 0; this.nears = 0; if (A) A.t += dt;
    const tau = trip ? this.trip.step(dt, S.want) : 0, times = trip ? [tau] : Array.from({ length: IDLE }, (_, i) => (this.clock + i * GAP) % AT.end); for (const q of this.queue) times.push(q);
    const crossed = (x: number): boolean => trip && this.was < x && tau >= x && tau - this.was < 1;

    // --- the balls on their way
    let rolling = 0;
    for (const [i, t] of times.entries()) {
      const o = J.at(t, this.pose); if (!o.shown || (S.glass && t < AT.deck) || (i >= IDLE && !trip && t > AT.exit)) continue; const o2 = J.at(t - 0.02, this.pose2), fast = v1.copy(o.p).sub(o2.p).divideScalar(0.02).multiplyScalar(trip ? clamp(Math.abs(tau - this.was) / Math.max(dt, 0.001), 0, 2.2) : 1);
      this.put(o.p, o.r, o.kind, o.spin, t > AT.down ? Math.exp(-(t - AT.down) * 1.6) : 0, true, fast.length() > 4 ? fast.clone() : null); if (i === 0) this.hero.copy(o.p); if ((t > AT.deck && t < AT.hole) || (t > AT.api && t < AT.apiEnd) || (t > AT.seal && t < AT.lip) || (t > AT.out && t < AT.exit)) rolling = 1;
    }
    this.onRoll(S.fork ? this.fork.speed : trip ? Math.min(3, Math.abs(tau - this.was) / Math.max(dt, 0.001) * rolling * 1.6) : rolling * 1.2);

    // --- the lock
    for (let i = 0; i < 3; i++) { let k = 0; for (const t of times) k = Math.max(k, J.pin(i, t)); P[`pin${i}`].position.y = this.path.pivots[`pin${i}`][1] + k * 0.34; P[`pin${i}`].scale.y = 0.88 + i * 0.05; const u = this.lamps[`lamp_pin${i}`].uniforms; u.uOn.value = 0.12 + clamp(k) * 1.1; (u.uC.value as THREE.Color).set(k > 0.5 ? '#7dffb0' : '#ffb03a'); if (crossed(AT.pins[i] + 0.2)) this.onSound('door'); }

    // --- the turntable and its stamp
    const loop = S.repeats || F === 'api', again = loop || this.once; if (!again) this.rep = -1; else { this.rep = Math.max(0, this.rep) + dt * 0.95; if (this.rep > 5.2) { this.rep = loop ? 0 : -1; this.once = false; } } const rt = this.rep < 0 ? -1 : AT.doorEnd + 0.05 + this.rep; let stamp = 0, turn = 0; for (const t of rt >= 0 ? [...times, rt] : times) { stamp = Math.max(stamp, J.stamp(t)); if (t > AT.table && t < AT.off) turn = J.turn(t); }
    P.stamp.position.y = this.path.pivots.stamp[1] - stamp * 0.43; P.table.rotation.y = turn; this.api.repeat(rt, (t) => J.at(Math.min(t, AT.off - 0.001), this.pose2).p, AT.doorEnd, AT.off, now); if (crossed(AT.stamp + 0.22)) this.onSound('press', 0.4);

    // --- the press: the ram stops exactly where the shell is
    let press = 0, near = -9; for (const t of times) { press = Math.max(press, J.ram(t)); if (t > AT.seal && t < AT.exit) near = t; } const ramY = CUP.y + RS + 0.24 + 0.64 * (1 - press); P.ram.position.y = ramY; P.gear0.rotation.z = press * 2.6; P.gear1.rotation.z = -press * 2.6 * 14 / 9;
    const capA = near > AT.down ? back(seg(near, AT.up + 0.55, AT.up + 0.9)) : 1, capB = near > AT.down ? io(seg(near, AT.out + 0.15, AT.out + 0.7)) : 1; this.shellA.visible = capA > 0.01; this.shellA.scale.setScalar(Math.max(0.01, capA)); this.shellA.position.set(0, ramY - 0.24 - RS, 0.95); this.shellB.visible = capB > 0.01; this.shellB.position.set(0, CUP.y - 0.5 * (1 - capB), 0.95); if (crossed(AT.down)) { this.onSound('press'); this.thud = 1; }
    this.print(trip ? tau > AT.down : (this.clock % GAP) / GAP > 0.5); this.band.rotation.y = this.clock * 0.25;

    // --- photos, and the queues they wait in
    let ph = (this.clock * 0.13) % 1.25, bad = 0, gone = 0, shake = 0;
    if (A?.a === 'photo') { if (A.t < 7.4) { ph = Math.min(0.4, A.t * 0.1); bad = 1; shake = seg(A.t, 3.2, 4.2) * (1 - seg(A.t, 6, 6.4)); gone = seg(A.t, 6, 6.9); if (A.n === 0 && A.t > 6.1) { A.n = 1; this.thud = 0.7; this.onSound('crunch'); this.dust(new THREE.Vector3(-1.1, Y.queue + 1.1, 0.8), 34, 3); } } else ph = clamp((A.t - 7.4) * 0.17); } this.photos(clamp(ph), bad, gone, shake, now);
    this.queues.step(dt * this.speed, F === 'queue');

    // --- V and its three ways to answer
    let brain: number = S.brain, fuse = 0.75; if (F === 'v') brain = Math.floor((this.clock / 2.6) % 3); if (A?.a === 'ai') brain = A.t < 3 ? 0 : A.t < 7 ? 1 : A.t < 13 ? 2 : 0; const want = [[1.15, 0.22, 0.1], [0, 1.15, 0.1], [0, 0, 1.2]][brain];
    for (let i = 0; i < 3; i++) { this.valves[i] += (want[i] - this.valves[i]) * Math.min(1, dt * (want[i] < this.valves[i] ? 9 : 3.4)); this.lamps[`lamp_valve${i}`].uniforms.uOn.value = Math.max(0, this.valves[i] * (0.94 + 0.06 * Math.sin(now * 21 + i * 9))); } this.fuse += (fuse - this.fuse) * Math.min(1, dt * 16); this.lamps.lamp_fuse.uniforms.uOn.value = this.fuse;
    const lift = this.rack.step(dt * this.speed, F === 'v' || S.tools ? 1 : 0); this.hop = Math.max(0, this.hop - dt * 2); const h = Math.sin(this.hop * Math.PI); this.V.position.y = Y.v + 0.36 + h * 0.4 + lift * 0.05 + Math.sin(now * 1.7) * 0.012; this.V.scale.set(1 + Math.sin(this.hop * 6.28) * 0.05, 1 - Math.sin(this.hop * 6.28) * 0.07, 1); this.V.rotation.z = Math.sin(now * 1.1) * 0.02 + this.lean.to(-lift * 0.05 - this.eyes.x * 0.035, dt); { const e = 1 - Math.exp(-dt * 9); this.eyes.x += (this.gaze.x - this.eyes.x) * e; this.eyes.y += (this.gaze.y - this.eyes.y) * e; for (const n of ['v_eye0', 'v_eye1']) { const o = this.home[n] ??= P[n].position.clone(); P[n].position.set(o.x + this.eyes.x * 0.09, o.y - this.eyes.y * 0.07, o.z); } } this.blink -= dt; if (this.blink < -0.13) this.blink = 2 + Math.random() * 3; for (const n of ['v_eye0', 'v_eye1']) P[n].scale.y = this.blink < 0 ? 0.12 : 1; P.v_key.rotation.z = now * (want[2] > 1 ? 6 : 0.5);
    this.fork.step(dt, S.fork); this.evals.step(dt * this.speed, S.fork ? this.fork.share : S.share, F === 'evals' ? 1.25 : 1);

    // --- the wheel
    let steps: number, stored: boolean; if (trip) { steps = io(seg(tau, AT.turn, AT.turned)); stored = tau >= AT.stored; } else { const x = (this.clock - AT.turn) / GAP + 40, f = (x - Math.floor(x)) * GAP; steps = Math.floor(x) + io(seg(f, 0, AT.turned - AT.turn)); stored = f > GAP - (AT.turn - AT.stored); }
    const spin = -steps * STEP; P.wheel.rotation.z = P.disc.rotation.z = spin; P.pinion.rotation.z = -spin * 60 / 13; this.pockets(steps, stored, spin, dt); let gate = 0; for (const t of times) gate = Math.max(gate, J.gate(t)); P.rls.rotation.x = -gate * 1.15; this.loom.step(dt, S.loom, S.pick, spin); this.notes.step(dt, S.notes, now); if (crossed(AT.stored)) this.onSound('store');
    this.shred *= Math.exp(-dt * 1.5); P.shred0.rotation.x += this.shred * dt; P.shred1.rotation.x -= this.shred * dt;

    // --- word gets out: down the wire, the bell, then everybody who's listening
    for (const t of times) if (t > AT.wire && t < AT.ring) { this.rails.notify.at(io(seg(t, AT.wire, AT.ring)), v1); this.put(v1, 0.1, 0, 0, 1.4, false); if (trip) this.hero.copy(v1); }
    if (crossed(AT.ring)) this.ring(1.3); if (!trip && this.speed && Math.floor((this.clock - AT.ring) / GAP) !== Math.floor((this.clock - dt * this.speed - AT.ring) / GAP)) this.ring(0.5);
    this.swingV += (-this.swing * 95 - this.swingV * 1.4) * dt; this.swing += this.swingV * dt; P.bell.rotation.z = this.swing * 0.8; P.clapper.rotation.z = -this.swing * 1.4; P.clapper.position.x = this.path.pivots.clapper[0] + this.swing * 1.1; this.live.step(dt, F === 'live' || S.slow, (i) => this.path.spots.sockets[i][3]);

    // --- the host in its drawer, what it used to be, and the gate every release goes through
    const C = F === 'cloud' ? (() => { const t = (this.clock * 0.09) % 1; return { up: pulse(t, 0.02, 0.06, 0.98, 1), load: pulse(t, 0.12, 0.4, 0.55, 0.62), gone: io(seg(t, 0.68, 0.8)) }; })() : S.cloud, out = A?.a === 'server' ? 1 : C.up > 0 ? io(seg(C.gone, 0.35, 0.9)) : 0; { // the drawer has weight: it runs a little past, and whatever is in it slides after it
      const T = this.tray, before = T.v; T.to(out, dt); if (T.x < 0) { if (T.v < -0.6) this.thud = 0.35; T.x = 0; T.v *= -0.22; } this.drawer.position.z = -2.42 * (1 - T.x); const s = clamp(this.spill.to(clamp((before - T.v) / Math.max(dt, 0.004) * 0.012, -0.12, 0.12), dt), -0.14, 0.14); for (const c of this.drawer.children) if (this.loads.has(c)) c.position.z = this.loads.get(c)! + s; } this.cloud.step(dt, C.up, C.load, C.gone, now);
    this.ship.alarm = S.dark || S.flood === 1 || A?.a === 'server' ? 1 : 0; this.ship.step(dt * this.speed, now, S.dark ? 1.2 : S.flood === 1 ? 1.15 : C.load * 0.6); this.meno.step(dt, F && F[0] === 'm' ? Number(F[1]) : -1);

    // --- up the tube, to somebody else's phone
    let up = -1; for (const t of times) if (t > AT.launch - 0.4 && t < AT.arrive) up = seg(t, AT.launch, AT.arrive); if (this.speed === 0) up = -1; this.capsule.visible = up >= 0; if (up >= 0) { const e = up * up * (3 - 2 * up); this.rails.push.at(e, this.capsule.position); this.rails.push.dir(e, v1); this.capsule.quaternion.setFromUnitVectors(YAX, v1); if (trip && tau > AT.launch) this.hero.copy(this.capsule.position); } if (crossed(AT.launch + 0.1)) this.onSound('whoosh'); if (crossed(AT.arrive)) this.onSound('pop'); if (up >= 0.985) this.buzz.v = 3.2; { const b = this.buzz.to(0, dt), r = this.friend.root; r.rotation.z = b * 0.35; r.position.x = 1.55 + b * 0.25; }

    // --- the phones
    this.open += ((F === 'phone' ? 1 : 0) - this.open) * Math.min(1, dt * 4); this.look += (0 - this.look) * Math.min(1, dt * 4); this.film += ((S.glass ? 1 : 0) - this.film) * Math.min(1, dt * 3.4); this.you.pose(io(clamp(this.open)), this.look, 0, io(clamp(this.film))); this.you.display.uniforms.uMix.value = Math.max(clamp(this.open * 2), this.film); this.drop.step(dt, S.glass); this.you.saved.draw(this.message || 'Chai at 6?');
    this.yours.draw(this.message, trip ? (tau > 0.02 ? 2 : 1) : 0); this.theirs.draw(this.message, trip ? (tau < AT.arrive ? 0 : tau < AT.arrive + 0.45 ? 1 : 2) : mode === 'break' ? 2 : 0); if (trip && tau >= AT.arrive) this.hero.set(1.5, Y.phone + 2.6, 0);

    // --- light, and breaking it
    const on = shared.uOnF.value, sl = this.lamps.lamp_server.uniforms; let dead = 0;
    if (this.power) { this.power.t += dt; on.forEach((x, i) => { const f = this.power!.t - 0.12 - (i === 11 ? 0.9 : i) * 0.13, flick = f < 0 ? 0 : f < 0.16 ? Number(Math.sin(f * 90) > 0) : 1; on[i] = x + (flick * FULL[i] * 1.12 - x) * Math.min(1, dt * 26); }); if (this.power.t > 2.4) this.power = null; }
    else if (S.dark) on.forEach((x, i) => { on[i] = x + (0 - x) * Math.min(1, dt * 14); });
    else if (A?.a !== 'server') on.forEach((x, i) => { on[i] = x + (FULL[i] * (S.glow?.[i] ?? (mode === 'break' && i === 11 ? 0.12 : 1)) - x) * Math.min(1, dt * 7); });
    if (A) dead = this.breaking(A, dt); else this.speed = S.dark ? 0 : 1; if (S.dark) dead = 1; this.pour(S.flood, dt);
    sl.uOn.value = dead ? Number(now % 0.7 < 0.35) * 0.8 : 0.6; (sl.uC.value as THREE.Color).set(dead ? '#ff3b30' : '#6dffa8'); for (const k of ['ship', 'live', 'db', 'queue', 'evals', 'v', 'seal', 'api', 'door'] as const) this.lamps[`lamp_${k}`].uniforms.uOn.value = 0.1 + shared.uNight.value * 1.1 * on[i_(k)];
    this.lamps.lamp_sign.uniforms.uOn.value = 0.12 + shared.uNight.value * 0.75 * (mode === 'break' ? 0.15 : clamp(on[11] * 2.4)) * (Math.sin(now * 47) > -0.98 ? 1 : 0.6);
    this.loose(dt); this.balls.count = this.n; this.balls.instanceMatrix.needsUpdate = true; this.aKind.needsUpdate = true; const u = shared.uBalls.value; for (let i = 0; i < MAX_BALLS; i++) { if (i < this.nears) u[i].copy(this.near[i]); else u[i].set(0, -99, 0, 0); } this.was = tau;
  }

  /** Uploads from nobody in particular. First they walk straight in; then the first pin turns every one of them away. */
  private pour(kind: 0 | 1 | 2, dt: number): void {
    if (!kind) return; this.poured += dt * (kind === 1 ? 13 : 15); const top = this.rails.door.at(0.03, v1);
    while (this.poured > 1) { this.poured--; const x = Math.random(); if (kind === 1) this.free.push({ p: new THREE.Vector3(-2.6 + x * 5.2, Y.door + 2.9, 1.2 + Math.random() * 0.8), v: new THREE.Vector3((Math.random() - 0.5) * 1.6, -2, (Math.random() - 0.3) * 1.4), r: 0.17 + Math.random() * 0.07, kind: 3, life: 5, spin: 0 }); else this.free.push({ p: top.clone().add(new THREE.Vector3(-x * 0.9, Math.random() * 0.9, 0)), v: new THREE.Vector3(-1.5 + Math.random() * 3, 2.4 + Math.random() * 2.4, 4 + Math.random() * 3.6), r: 0.15 + Math.random() * 0.05, kind: 3, life: 3, spin: 0 }); if (x < 0.25) this.onSound('refuse'); }
  }
  /** The words round the anvil: yours, and then what they turn into. */
  private print(sealed: boolean): void {
    const text = sealed ? this.cipher || 'kQ3v9xT0pLm2' : this.message || 'Chai at 6?', key = `${sealed}${text}`; if (key === this.bandKey) return; this.bandKey = key; const c = this.bandTex.image as HTMLCanvasElement, g = c.getContext('2d')!; g.fillStyle = sealed ? '#17181d' : '#ece5d6'; g.fillRect(0, 0, 2048, 72); g.fillStyle = sealed ? '#ffb38f' : '#17181d'; g.font = sealed ? '500 44px "Martian Mono Variable", monospace' : '700 50px "Mona Sans Variable", sans-serif'; g.textBaseline = 'middle'; const gap = sealed ? 30 : 70, w = g.measureText(text).width + gap, n = Math.max(1, Math.round(2048 / w)), pad = 2048 / n; for (let i = 0; i < n; i++) { g.save(); const k = Math.min(1, (pad - gap / 2) / (w - gap)); g.translate(i * pad, 38); g.scale(k, 1); g.fillText(text, 0, 0); g.restore(); } this.bandTex.needsUpdate = true;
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
    const t = A.t, on = shared.uOnF.value, wheel = this.part.disc.rotation.z;
    if (A.a === 'server') {
      if (t < 0.05) this.onSound('off'); const up = 5.6; for (let i = 0; i < 10; i++) on[i] += ((t < up + i * 0.17 && t > 0.1 + i * 0.05 ? 0 : FULL[i]) - on[i]) * Math.min(1, dt * 16); this.speed = t < up + 1.7 ? 0 : 1; const waiting = Math.min(5, Math.floor(t / 0.9) + 1);
      while (t < up && this.queue.length < waiting) this.queue.push(AT.deck); this.queue = this.queue.map((q, i) => t < up + 1.7 + i * 0.6 && q < AT.hole ? Math.min(q + dt * 0.7, AT.hole - 0.1 - i * 0.19) : q + dt).filter((q) => q < AT.exit);
      this.say(A, 0, 'The API stops for a restart'); if (t > 1.9) this.say(A, 1, 'The proxy waits up to 30 seconds'); if (t > 3.8) this.say(A, 2, 'A replacement starts and passes its health check'); if (t > up) { if (A.said < 3) this.onSound('on'); this.say(A, 3, 'The API accepts requests again'); } if (t > up + 3) this.say(A, 4, 'Waiting requests go through'); return t < up ? 1 : 0;
    }
    if (A.a === 'flood') { this.say(A, 0, 'Uploads arrive without a signed-in user'); if (t > 0.5 && t < 8.6 && t * 7 > A.n) { A.n++; this.pour(2, 1 / 15); if (A.n % 9 === 0) this.onSay(`${A.n} rejected before reading the file`); } if (t > 9.2) this.say(A, 99, `${A.n} rejected before image processing`); }
    if (A.a === 'photo') { this.say(A, 0, 'A worker opens the damaged file'); if (t > 3.2) this.say(A, 1, 'The worker hits its time limit'); if (t > 6) this.say(A, 2, 'The worker stops processing that file'); if (t > 12.4) this.say(A, 3, 'The next photo is processed as normal'); }
    if (A.a === 'ai') { const hop = (n: number, s: string): void => { if (A.said < n) { this.hop = 1; this.onSound(n % 2 ? 'off' : 'hop'); } this.say(A, n, s); }; hop(0, 'V uses the first model'); if (t > 3) hop(1, 'The first model fails. V tries the second'); if (t > 7) hop(3, 'Neither model is available'); if (t > 9.2) hop(4, 'The planner still works on its own'); }
    if (A.a === 'steal') { this.say(A, 0, 'The database copy contains encrypted text'); const take = [3, 5, 7, 9, 11, 15, 18, 20]; if (t > 0.7 + A.n * 0.22 && A.n < take.length) { const i = take[A.n++]; this.slot(i, wheel, v1); this.lost[i] = 1; this.pocketSize[i] = 0; this.free.push({ p: v1.clone(), v: new THREE.Vector3((Math.random() - 0.4) * 3, 3 + Math.random() * 2, 4 + Math.random() * 2.4), r: RS, kind: 1, life: 5, spin: 0 }); this.onSound('store'); } if (t > 3) this.say(A, 1, 'The root key lives outside the database'); }
    if (A.a === 'leave') { const mine = [4, 6, 9, 16, 19]; if (t < 0.05) mine.forEach((i) => { this.pocketKind[i] = 0; }); this.say(A, 0, 'Everything in orange belongs to the account'); mine.forEach((i, k) => { const a = 1.9 + k * 0.5, f = seg(t, a, a + 0.8); if (f <= 0) return; this.lost[i] = 1; this.pocketSize[i] = 0; if (f < 1) { this.slot(i, wheel, v1); const sy = Y.db + 0.95, x = v1.x + (2.45 - v1.x) * f, y = v1.y + 2.2 * f - (v1.y + 2.2 - sy) * f * f, z = v1.z + (1.15 - v1.z) * f + Math.sin(f * 3.14) * 0.9; this.put(new THREE.Vector3(x, y, z), RS, 0, f * -9); } else if (A.n <= k) { A.n = k + 1; this.shred = 9; this.onSound('crunch'); this.dust(new THREE.Vector3(2.45, Y.db + 1.0, 1.15), 12, 0); } }); if (t > 5.4) this.say(A, 1, 'The deletion job clears the selected records'); }
    return 0;
  }
  private loose(dt: number): void {
    for (const b of this.free) { b.life -= dt; b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); b.spin -= b.v.x * dt / b.r; let ground = 0; if (Math.abs(b.p.x) < 3.75 && b.p.z < 2.2) for (const y of FLOOR_Y) if (b.p.y > y - 0.35 && y > ground) ground = y; if (b.p.y < ground + b.r && b.v.y < 0) { b.p.y = ground + b.r; b.v.y *= -0.42; b.v.x *= 0.8; b.v.z *= 0.86; } this.put(b.p, b.r * clamp(b.life * 3), b.kind, b.spin); }
    this.free = this.free.filter((b) => b.life > 0);
  }
}

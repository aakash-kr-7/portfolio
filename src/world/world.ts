import * as THREE from 'three';
import { FLOORS, shared, squeeze, WALL } from './light';
import { Spring1 } from './liquid';
import { Post } from './post';
import type { Screen } from './shade';
import { REST, Tower, type Stage } from './tower';

export interface Shot { p: [number, number, number]; t: [number, number, number]; /** lens, in degrees */ f: number; /** where the subject sits, as a share of the screen: right and up are positive */ x?: number; y?: number; /** how shallow the focus is */ a?: number }
export interface Cue { stage: Stage; shot: Shot; /** a name for this view: with less motion asked for, a new one is a cut */ view?: string; /** the room's colour */ room: string; /** 0 day, 1 night */ night: number; /** how eagerly the camera follows, about 3 for a slow flight and 9 for a chase */ quick: number; /** what the shadow on the wall is doing: how far the light has pushed it sideways, the screen that's asked for, how lit that is, and how much of MENO's note is there */ shade: { x: number; screen: Screen | null; wake: number; note: number; phone?: number; tour?: boolean } }
/**
 * The quality levels, 0 to 4. Effects go first and sharpness goes last, because a soft building next to sharp words looks broken
 * and nobody misses a blur. For each: pixels per CSS pixel on a computer and on a phone, and the most pixels in all.
 */
const LAST = 4, SHARP = [2, 1.75, 1.5, 1.25, 1], SHARP_PHONE = [2.5, 2.25, 2, 1.6, 1.15], MOST = [3.7e6, 2.8e6, 2.3e6, 1.35e6, 1.05e6];
/** The same for the matte look. It spends less on every pixel, so it can have more of them: on a computer it never goes below one for one until the last step. */
const CRISP = { computer: [2, 1.75, 1.5, 1.25, 1], phone: [3, 2.5, 2.25, 2, 1.75], most: [4.4e6, 3.2e6, 2.6e6, 2.2e6, 1.5e6], /** drawn finer than the screen and shrunk, where there's time for it */ fine: [1.5, 1.25, 1, 1, 1] };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** A value with weight: it speeds up and slows down on its way to where it should be, and never snaps. Solved exactly, so a slow screen and a fast one see the same move. */
class Spring { v = new THREE.Vector3(); constructor(readonly at = new THREE.Vector3()) {} to(want: THREE.Vector3, k: number, dt: number): void { const a = this.at, v = this.v, e = Math.exp(-k * dt); for (const c of ['x', 'y', 'z'] as const) { const d = a[c] - want[c], q = (v[c] + k * d) * dt; v[c] = (v[c] - k * q) * e; a[c] = want[c] + (d + q) * e; } } jump(want: THREE.Vector3): void { this.at.copy(want); this.v.set(0, 0, 0); } }

/** Owns the canvas: one room, one camera, one clock. The page only tells it what to show. */
export class World {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500); readonly tower: Tower; readonly post: Post;
  cue: Cue = { stage: REST, shot: { p: [0, 40, 30], t: [0, 40, 0], f: 30 }, room: '#a3c4bc', night: 0, quick: 4, shade: { x: 0, screen: null, wake: 0, note: 1 } }; ready = false; running = false; /** set to jump instead of glide */ jump = true;
  private pos = new Spring(); private tgt = new Spring(); private off = new Spring(); private lens = new Spring(new THREE.Vector3(30, 1, 0)); private night = 0; private col = new THREE.Color(); private mouse = new THREE.Vector3(); private soft = new Spring(); private pull = new Spring(new THREE.Vector3(3, 0, 0)); private jolt = new Spring1(0, 30, 0.22); private lean = new Spring1(0, 2.2, 1);
  private last = 0; private raf = 0; private times: number[] = []; private dpr = 1; private max = 1; private level: number; private w = 2; private h = 2; private ray = new THREE.Raycaster(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  /** the canvas changed size on the page: measured again before the next picture, so it's never blank */ stale = false;
  /** less motion was asked for: the camera stands still and cuts from view to view through a short fade */ calm = false; private view = ''; private fade = 0;
  /** stopped by the reader. What they press still plays, for as long as `awake` lasts */ paused = false; private awake = 0; private clock = 0; private drawn = ''; private same = 0; private late = 0;
  onFrame: (dt: number) => void = () => {}; /** the graphics driver gave up */ onLost: () => void = () => {};

  constructor(readonly canvas: HTMLCanvasElement, readonly low: boolean, private forced: number | null, /** a small graphics chip */ small = low, stories: string[] = [], /** which size of the baked light: '' is 4096, '_m' 3072, '_s' 2048 */ maps = small ? '_s' : '', /** the matte look, on the floors named here: see soft() in light.ts */ private matt: string[] = []) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.info.autoReset = false;
    this.level = forced ?? Number(sessionStorage.getItem('level') ?? (low ? 1 : 0)); this.tower = new Tower(low, small, stories, maps); this.post = new Post(this.renderer, low ? 2 : 4, matt.length > 0); if (this.post.lean) { FLOORS.forEach((f, i) => { shared.uMatt.value[i] = matt.includes(f) || matt.includes('all') ? 1 : 0; }); this.scene.add(this.post.drop); } this.scene.add(this.tower.root); shared.tBack.value = this.post.back.texture; this.scene.matrixWorldAutoUpdate = false; this.setLevel(this.level);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouse.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, 0); }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { this.stop(); this.ready = false; this.onLost(); });
  }
  async load(base: string, video: THREE.Texture): Promise<void> { await this.tower.load(base, video); performance.mark('loaded'); if (this.post.lean) this.tower.land.root.traverse((o) => { if (o.layers.isEnabled(WALL)) o.layers.set(WALL); }); this.ready = true; this.size(); await this.warm(); performance.mark('warm'); }
  /** Compiles every shader and uploads every texture behind the curtain, so nothing stutters the first time it's seen. */
  private async warm(): Promise<void> {
    const hidden: THREE.Object3D[] = []; this.tower.root.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } o.userData.fc = o.frustumCulled; o.frustumCulled = false; }); await this.renderer.compileAsync(this.scene, this.cam); performance.mark('compiled'); await this.upload(); this.scene.updateMatrixWorld(true); this.post.side = 1; this.post.aperture = 1; this.post.render(this.scene, this.cam, 0); this.post.side = 0; this.tower.root.traverse((o) => { o.frustumCulled = o.userData.fc; }); for (const o of hidden) o.visible = false;
  }
  /** Hands the big pictures to the graphics card one at a time, with a breath in between, so the page keeps moving. */
  private async upload(): Promise<void> {
    const all = new Set<THREE.Texture>(); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; for (const u of Object.values(m?.uniforms ?? {})) { const t = u.value as THREE.Texture; if (t?.isTexture && !t.isRenderTargetTexture && !(t as THREE.VideoTexture).isVideoTexture && t.image) all.add(t); } });
    for (const t of all) { this.renderer.initTexture(t); await new Promise((r) => setTimeout(r, 0)); }
  }
  /** Draws a few real frames behind the curtain and finds the best picture this machine can draw in time, before anyone sees a slow one. */
  /** False when it can't be drawn at a usable speed at all: no graphics chip, only the processor pretending to be one. */
  tune(): boolean {
    if (this.forced !== null || sessionStorage.getItem('level')) return true; const g = this.renderer.getContext(), px = new Uint8Array(4), shoot = (): void => { this.frame(0.016, 1); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
    for (;;) { /* the chip may still be waking up, so the best of a few counts */ shoot(); let ms = 1e3; for (let i = 0; i < 4; i++) { const t = performance.now(); shoot(); ms = Math.min(ms, performance.now() - t); } if (ms > 140 && this.level >= 3) return false; /* a cold phone measures slower than it is, so only slow frames on the screen can take the last step */ if (ms < (this.level < 3 ? 15 : 20) || this.level >= (this.low ? 3 : LAST)) break; this.setLevel(this.level + (ms > 26 && this.level < 2 ? 2 : 1)); } this.jump = true; return true;
  }
  setLevel(l: number): void { this.level = l; this.post.level = l; const lean = this.post.lean, max = (lean ? CRISP[this.low ? 'phone' : 'computer'] : this.low ? SHARP_PHONE : SHARP)[l]; this.max = max; shared.uClear.value = l < 2 && !lean ? 1 : 0; if (this.ready) this.size(); }
  size(): void { const r = this.canvas.getBoundingClientRect(); this.w = Math.max(2, r.width); this.h = Math.max(2, r.height); /* a big or very sharp screen doesn't get more pixels than it can show in time */ this.dpr = Math.min(Math.max(devicePixelRatio || 1, this.post.lean ? CRISP.fine[this.level] : 0), this.max, Math.sqrt((this.post.lean ? CRISP.most : MOST)[this.level] / (this.w * this.h))); this.renderer.setPixelRatio(1); const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr); this.renderer.setSize(W, H, false); this.post.size(W, H); this.post.scale = W / this.w; shared.uRes.value.set(W, H); this.moved = 0; this.cam.aspect = this.w / this.h; }
  start(): void { if (this.running || !this.ready) return; this.running = true; this.last = performance.now(); this.times = []; const loop = (n: number): void => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.pace(n); /* a 144 Hz screen gets every other frame, unless there's time for all of them */ if (!this.full && this.beat < 9.4 && n - this.last < 9.4) return; const dt = Math.min(0.05, Math.max(0, (n - this.last) / 1000)); /* the first frame can be stamped earlier than now */ this.watch(n - this.last); this.last = n; const t = performance.now(); this.frame(dt, n / 1000); this.work += (performance.now() - t - this.work) * 0.05; }; this.raf = requestAnimationFrame(loop); }
  stop(): void { this.running = false; cancelAnimationFrame(this.raf); }
  private beats: number[] = []; private beat = 16.7; private stamp = 0; private full = false; private barred = false; /** what a frame costs the processor, in milliseconds */ private work = 5;
  /** How often this screen can show a picture. If it's a fast one and a strong chip misses pictures at its full speed, it goes back to every other one and stays there. */
  private pace(n: number): void { const d = n - this.stamp; this.stamp = n; if (d > 100) return; this.beats.push(d); if (this.beats.length < 90) return; const b = this.beats.sort((x, y) => x - y), mid = b[45], late = b[81]; this.beats = []; if (this.full && (late > this.beat * 1.6 || mid > this.beat * 1.2)) { this.full = false; this.barred = true; } else if (!this.full) this.beat = mid; }
  private tried = 0; private first = 0; private settled = false; private born = performance.now();
  /** If this device can't keep up, step the picture down. If that changes nothing, the screen is what's slow (a phone saving its battery, say), so put it back. */
  private watch(ms: number): void {
    if (ms > 200 || document.hidden || this.settled || performance.now() - this.born < 2500) return; this.times.push(ms); if (this.times.length < 60) return; /* without the worst few: one hiccup while a film starts isn't a slow machine */ const med = this.times.sort((a, b) => a - b).slice(0, 54).reduce((a, b) => a + b) / 54; this.times = []; const keep = (l: number): void => { this.setLevel(l); sessionStorage.setItem('level', String(l)); };
    if (this.tried && med > this.tried * (this.post.lean ? /* smaller steps, so a smaller gain counts */ 0.97 : 0.9)) { this.settled = true; keep(this.first); return; } if (med > (this.post.lean ? /* its last step is still sharp, so a smooth sixty is worth it */ 18.2 : 20) && this.level < LAST) { if (!this.tried) this.first = this.level; this.tried = med; if (this.meter) this.meter.drops++; keep(this.level + 1); } else this.tried = 0;
  }
  /** What a frame really costs the graphics chip, where the browser can tell. With plenty to spare for long enough, the picture steps back up. */
  private meter: { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; q: WebGLQuery | null; busy: boolean; seen: number[]; n: number; drops: number } | null = null;
  private weigh(draw: () => void): void {
    const g = this.renderer.getContext() as WebGL2RenderingContext, M = this.meter ??= { ext: g.getExtension('EXT_disjoint_timer_query_webgl2'), q: null, busy: false, seen: [], n: 0, drops: 0 }; const quick = this.level === 0 && this.beat < 9.4 && !this.full && !this.barred; if (!M.ext || this.forced !== null || (this.level === 0 && !quick) || !this.running) { draw(); return; }
    if (M.busy && M.q && g.getQueryParameter(M.q, g.QUERY_RESULT_AVAILABLE)) { if (!g.getParameter(M.ext.GPU_DISJOINT_EXT)) { const ms = g.getQueryParameter(M.q, g.QUERY_RESULT) / 1e6; M.seen.push(ms); this.cost = this.cost ? this.cost * 0.8 + ms * 0.2 : ms; } M.busy = false; }
    if (!M.busy && !this.post.eased && ++M.n % 8 === 0) { M.q ??= g.createQuery(); g.beginQuery(M.ext.TIME_ELAPSED_EXT, M.q!); draw(); g.endQuery(M.ext.TIME_ELAPSED_EXT); M.busy = true; } else draw();
    if (M.seen.length < 10) return; const ms = M.seen.sort((a, b) => a - b)[7]; M.seen = []; if (quick) { /* half of the time is spare, for the page itself */ if (ms < this.beat * 0.5 && this.work < this.beat * 0.45) this.full = true; return; } if (M.drops < 2 && ms * [1, 1.9, 2, 1.8, 2][this.level] < 10.5) { this.tried = 0; this.times = []; this.setLevel(this.level - 1); sessionStorage.setItem('level', String(this.level)); }
  }
  /** what a whole, sharp frame costs the graphics chip, in milliseconds. 0 where the browser can't tell */ cost = 0; private moved = 0; get eased(): boolean { return this.post.eased; }
  /** While the camera travels, a chip that needs most of a frame for the picture draws the scene a little smaller. It's sharp again a moment after it stops. */
  private easing(dt: number, dist: number): void {
    const p = this.post; if (!p.lean || this.forced !== null || this.level < 2) { if (p.eased) p.ease(false); return; } const going = Math.max(this.pos.v.length(), this.tgt.v.length()) / Math.max(dist, 1); this.moved = going > 0.09 ? 0.22 : this.moved - dt;
    const heavy = this.cost ? this.cost > 9.5 : this.level >= 3, on = heavy && this.moved > 0; if (on !== p.eased) p.ease(on);
  }
  get quality(): number { return this.level; } get liquid(): boolean { return this.post.liquid; }
  /** Lets a paused building move for a moment, because somebody pressed something in it. */
  nudge(seconds = 4): void { this.awake = Math.max(this.awake, seconds); }
  /** Is this the picture that's already on the screen? A paused building isn't drawn again until something on the page moves. */
  private stands(): boolean { const p = this.post, now = [...this.cam.matrixWorld.elements, ...this.cam.projectionMatrix.elements, p.side, p.right, p.edge, this.fade, this.night, this.w, this.h, this.level, ...p.panes.flatMap((q) => [q.x, q.y, q.w, q.h, q.lift, q.mix, q.frost, q.alpha, q.glow, q.gx * q.glow, q.gy * q.glow])].map((x) => x.toFixed(2)).join() + shared.uRoom.value.getHexString(); this.same = now === this.drawn ? this.same + 1 : 0; this.drawn = now; return this.same > 2; }

  /** A magnifying glass needs to know where its middle is on the screen. */
  private lenses(): void { if (shared.uClear.value) for (const m of this.tower.clear) { const u = (m.material as THREE.ShaderMaterial).uniforms; if (u.uMag?.value) { const c = this.a.setFromMatrixPosition(m.matrixWorld).project(this.cam); u.uMid.value.set((c.x + 1) / 2, (c.y + 1) / 2); } } }
  frame(dt: number, time: number): void {
    const real = dt; if (this.stale) { this.stale = false; this.size(); } this.onFrame(dt); const c = this.cue, m = this.tower; m.stage = c.stage; if (m.mode !== c.stage.mode) m.setMode(c.stage.mode); const s = c.shot, cut = this.jump || this.calm, fresh = this.calm && (c.view ?? '') !== this.view, sway = this.calm ? 0 : 1; if (fresh && this.view && !this.jump) this.fade = 1; this.view = c.view ?? ''; this.jump = false;
    // a stopped building has no time passing in it. On a new view it's let run first, unseen, so what that floor shows is there
    if (this.calm) { if (this.paused) { const skip = (n: number): void => { for (let i = 0; i < n; i++) m.step(1 / 30); this.drawn = ''; }; if (fresh) { skip(110); this.late = 1.8; } else if (this.late > 0 && (this.late -= real) <= 0) /* the page has shown its own part by now */ skip(60); if (this.awake <= 0) dt = 0; } this.awake -= real; time = this.clock += dt; this.fade = Math.max(0, this.fade - real * 3.2); this.post.fade = this.fade; }
    this.b.fromArray(s.t); this.a.fromArray(s.p); const far = this.tgt.at.distanceTo(this.b);
    if (cut) { this.pos.jump(this.a); this.tgt.jump(this.b); this.off.jump(this.a.set(s.x ?? 0, s.y ?? 0, 0)); this.lens.jump(this.a.set(s.f, s.a ?? 1, 0)); this.lean.jump(c.shade.x); }
    // a long move swings out and back in, the way a crane would, so it never clips through a floor. It looks where it's going a moment before it gets there
    else { this.a.z += Math.min(9, Math.max(0, far - 3) * 0.55); this.pos.to(this.a, c.quick, dt); this.tgt.to(this.b, c.quick * 1.12, dt); this.off.to(this.a.set(s.x ?? 0, s.y ?? 0, 0), c.quick * 1.25, dt); this.lens.to(this.a.set(s.f, s.a ?? 1, 0), c.quick, dt); }
    this.soft.to(this.mouse, 7, dt); const pos = this.pos.at, tgt = this.tgt.at, dist = pos.distanceTo(tgt), k = Math.min(dist, 40), cam = this.cam, still = Math.min(1, this.lens.at.y * 2.5) * sway, hand = dist * 0.0022 * still; cam.position.copy(pos);
    // the pointer leans the camera a little, and a hand that's never quite still holds it, except in the wide shots where names sit on the picture
    cam.position.x += this.soft.at.x * k * 0.03 * sway + hand * (Math.sin(time * 0.61) + 0.6 * Math.sin(time * 1.07 + 1.3)); cam.position.y += -this.soft.at.y * k * 0.018 * sway + hand * (Math.sin(time * 0.73 + 2.1) + 0.5 * Math.sin(time * 1.31)) + this.jolt.to(0, dt) * dist * 0.004 * sway; if (m.thud) { this.jolt.v -= m.thud * 30; m.thud = 0; }
    cam.fov = this.lens.at.x; cam.near = Math.max(0.02, dist * 0.08); cam.far = 900; cam.lookAt(tgt); cam.rotateZ(Math.max(-0.022, Math.min(0.022, -this.pos.v.x / dist * 0.03 + this.soft.v.x * 0.0012 * sway))); cam.setViewOffset(this.w, this.h, -this.off.at.x * this.w, this.off.at.y * this.h, this.w, this.h);
    // the pointer carries the lamp a little, so the shadow goes the other way
    { const L = m.land, S = c.shade; L.x = this.lean.to(S.x, dt) - this.soft.at.x * 1.5 * sway; L.note = S.note; L.phone = S.phone ?? 1; L.busy = c.stage.mode === 'meno'; L.shade.want = S.screen; L.shade.wake = S.wake; L.shade.tour = S.tour ?? true; L.step(dt, time); }
    // whoever is on the lens turns the ring by hand: focus gets there just after the camera does
    this.a.set(Math.log(dist), 0, 0); if (cut) this.pull.jump(this.a); else this.pull.to(this.a, 6.5, dt); this.post.focus = Math.exp(this.pull.at.x); this.post.cut ||= cut; this.post.aperture = Math.max(0, this.lens.at.y); this.night = lerp(this.night, c.night, cut ? 1 : 1 - Math.exp(-dt * 2.6)); const n = this.night; shared.uNight.value = n; shared.uW.value.set(lerp(0.42, 0.035, n), lerp(0.46, 0.13, n), /* the lamps are on by day too, only lower */ lerp(1.0, 3.7, n)); shared.uTime.value = time;
    shared.uRoom.value.lerp(this.col.set(c.room), cut ? 1 : 1 - Math.exp(-dt * 3.2)); /* the app's own glass is always real glass: only in its section, so the rest of the building doesn't pay for it */ if (this.post.lean) shared.uClear.value = c.stage.glass && this.level < 4 ? 1 : 0; m.gaze.set(this.soft.at.x, this.soft.at.y); m.fx.see(tgt.y, dist); m.step(dt); this.renderer.setClearColor(squeeze(this.col.copy(shared.uRoom.value).multiplyScalar(0.6 * (1 - n * 0.95))), 1); this.renderer.info.reset();
    this.scene.updateMatrixWorld(); cam.updateMatrixWorld(); m.detail(dist); this.easing(real, dist); this.lenses(); { const star = this.post.final.uniforms.uStar.value as THREE.Vector3; if (c.stage.mode === 'trip') { const h = this.b.copy(m.hero), far = h.distanceTo(cam.position); h.project(cam); star.set((h.x + 1) / 2, (h.y + 1) / 2, 0.3 * cam.projectionMatrix.elements[5] / 2 / far); } else star.z = 0; } if (this.calm && this.paused && !dt && this.stands()) return; this.weigh(() => this.post.render(this.scene, cam, time, real));
  }
  toPage(p: THREE.Vector3): { x: number; y: number; behind: boolean } { const n = this.a.copy(p).project(this.cam); return { x: (n.x + 1) / 2 * this.w, y: (1 - n.y) / 2 * this.h, behind: n.z > 1 }; }
  /** The point on the front of the towers under the pointer. */
  under(x: number, y: number): THREE.Vector3 | null { this.aim(x, y); return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -2), this.a); }
  private aim(x: number, y: number): void { this.cam.updateMatrixWorld(); this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, -(y / this.h) * 2 + 1), this.cam); }
  /** The line from the eye through the pointer. */
  sight(x: number, y: number): THREE.Ray { this.aim(x, y); return this.ray.ray; }
  pick(x: number, y: number): string | null { this.aim(x, y); const P = this.tower.part; for (const [id, o] of this.tower.books.all) if (o.visible && this.ray.intersectObject(o, true).length) return `book:${id}`; for (const [n, o] of [['bell', P.bell], ['V', P.V]] as const) if (o && this.ray.intersectObject(o, true).length) return n; if (this.tower.stage.fork) for (const [i, o] of this.tower.fork.halves.entries()) if (this.ray.intersectObject(o).length) return i ? 'b' : 'a'; return null; }
}

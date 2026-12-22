import * as THREE from 'three';
import { NODES, EDGES, type Group, type Node } from './graph';
import { buildPart, type Part, type PartUniforms } from './models';

/**
 * The whole of Asweare as one 3D system you can play with. Every part is its own little object that
 * shows what it does; the wires between them carry flowing light and the odd packet of data. Drag to
 * turn it, hover (or tap) a part to see everything it talks to, click to read how it was built.
 * When a journey plays, the camera frames the lit path in the space the page leaves free for it.
 */
const GROUP_COLOR: Record<Group, THREE.Color> = {
  device: new THREE.Color('#ff6a1f'),
  cloud: new THREE.Color('#b9a8ff'),
  data: new THREE.Color('#5fe0b0'),
  outside: new THREE.Color('#aab0bd'),
};

const wireVert = /* glsl */`
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const wireFrag = /* glsl */`
  uniform vec3 uColor; uniform float uTime; uniform float uActive; uniform float uDir; uniform float uDim;
  varying vec2 vUv;
  void main(){
    float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x;
    float s = fract(x * 5.0 - uTime * (0.35 + uActive * 1.1));
    float dash = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.25, 0.5, s));
    float base = mix(0.16, 0.05, uDim) + uActive * 0.4;
    float a = base + dash * (0.18 + uActive * 0.9) * mix(1.0, 0.25, uDim * (1.0 - uActive));
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.86, 0.72), uActive * dash), a);
  }`;
const starVert = /* glsl */`
  uniform float uTime; uniform float uPixel; attribute float aSize; varying float vTw;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vTw = 0.55 + 0.45 * sin(uTime * 0.8 + position.x * 3.1 + position.y * 1.7);
    gl_PointSize = aSize * uPixel * (24.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const starFrag = /* glsl */`
  varying float vTw;
  void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.92, 0.86), smoothstep(0.5, 0.0, d) * 0.55 * vTw); }`;
const floorFrag = /* glsl */`
  uniform float uTime; varying vec2 vUv;
  void main(){
    vec2 g = vUv * 60.0;
    vec2 l = abs(fract(g - 0.5) - 0.5) / fwidth(g);
    float line = 1.0 - min(min(l.x, l.y), 1.0);
    float r = distance(vUv, vec2(0.5));
    float fade = smoothstep(0.5, 0.05, r);
    float pulse = 0.5 + 0.5 * sin(r * 40.0 - uTime * 1.2);
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.12), line * fade * (0.05 + 0.05 * pulse));
  }`;
const padFrag = /* glsl */`
  uniform vec3 uColor; uniform float uActive; uniform float uDim; varying vec2 vUv;
  void main(){
    float r = distance(vUv, vec2(0.5)) * 2.0;
    float ring = smoothstep(0.86, 0.9, r) * (1.0 - smoothstep(0.94, 1.0, r));
    float fill = (1.0 - smoothstep(0.0, 0.9, r)) * 0.18;
    float a = (ring * (0.5 + uActive) + fill * (0.6 + uActive)) * mix(1.0, 0.25, uDim * (1.0 - uActive));
    gl_FragColor = vec4(uColor * (1.0 + uActive), a);
  }`;

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,225,200,1)'); r.addColorStop(0.25, 'rgba(255,120,40,.85)'); r.addColorStop(1, 'rgba(255,106,31,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

interface Item { node: Node; root: THREE.Group; part: Part; u: PartUniforms; hit: THREE.Mesh; label: HTMLElement; active: number; target: number; hover: number }
interface Wire { a: string; b: string; curve: THREE.QuadraticBezierCurve3; mat: THREE.ShaderMaterial; active: number; target: number }
interface Spark { sprite: THREE.Sprite; wire: Wire; t: number; speed: number; dir: number }

export interface SceneOptions { mobile: boolean; still?: boolean; onPick?: (node: Node) => void; onSelect?: (node: Node | null) => void }

/** Where on screen the scene should put what it is showing: a box in fractions of the viewport. */
interface Band { cx: number; cy: number; w: number; h: number }

export class SystemScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private world = new THREE.Group();
  private camera: THREE.PerspectiveCamera;
  private items = new Map<string, Item>();
  private wires: Wire[] = [];
  private stars: THREE.Points;
  private floor: THREE.Mesh;
  private packet: THREE.Group;
  private trail: THREE.Points;
  private trailPos: Float32Array;
  private sparks: Spark[] = [];
  private clock = new THREE.Clock();
  private running = false;
  private visible = true;
  private pointer = new THREE.Vector2(9, 9);
  private pointerSmooth = new THREE.Vector2(0, 0);
  private ray = new THREE.Raycaster();
  private focus: Item | null = null;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private wantPos = new THREE.Vector3();
  private wantLook = new THREE.Vector3();
  private view = new THREE.Vector2();
  private viewWant = new THREE.Vector2();
  private path: string[] | null = null;
  private progress = 0;
  private dim = 0;
  private orbit = 0;
  private homeSpin = 0; private home = 0;
  private spin = 0; private spinVel = 0; private tilt = 0;
  private drag: { x: number; y: number; moved: number } | null = null;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement, private labels: HTMLElement, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.mobile, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 1.75));
    this.renderer.setClearColor('#0e0e12');
    this.scene.fog = new THREE.Fog('#0e0e12', 18, 60);
    this.camera = new THREE.PerspectiveCamera(opts.mobile ? 52 : 40, 1, 0.1, 140);
    this.scene.add(this.world);

    const padGeo = new THREE.CircleGeometry(0.95, 40);
    const hitGeo = new THREE.BoxGeometry(1.6, 1.6, 1.2);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    for (const node of NODES) {
      const u: PartUniforms = { uActive: { value: 0 }, uHover: { value: 0 }, uDim: { value: 0 }, uTime: { value: 0 } };
      const color = GROUP_COLOR[node.group];
      const root = new THREE.Group(); root.position.set(...node.pos);
      const part = buildPart(node.id, color, u);
      const pad = new THREE.ShaderMaterial({ vertexShader: wireVert, fragmentShader: padFrag, transparent: true, depthWrite: false,
        uniforms: { uColor: { value: color }, uActive: u.uActive, uDim: u.uDim } });
      const padMesh = new THREE.Mesh(padGeo, pad); padMesh.rotation.x = -Math.PI / 2; padMesh.position.y = -0.78;
      const hit = new THREE.Mesh(hitGeo, hitMat); hit.userData.id = node.id;
      root.add(part.obj, padMesh, hit);
      this.world.add(root);
      const label = document.createElement('span');
      label.className = 'sys-label'; label.dataset.group = node.group;
      label.innerHTML = `<b>${node.label}</b><i>${node.blurb}</i>`;
      labels.appendChild(label);
      this.items.set(node.id, { node, root, part, u, hit, label, active: 0, target: 0, hover: 0 });
    }

    for (const [a, b] of EDGES) {
      const pa = new THREE.Vector3(...this.items.get(a)!.node.pos), pb = new THREE.Vector3(...this.items.get(b)!.node.pos);
      const mid = pa.clone().lerp(pb, 0.5);
      const lift = pa.distanceTo(pb) * 0.18;
      mid.add(new THREE.Vector3(0, lift * 0.6, lift));
      const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      const mat = new THREE.ShaderMaterial({
        vertexShader: wireVert, fragmentShader: wireFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color('#ffb48a') }, uTime: { value: 0 }, uActive: { value: 0 }, uDir: { value: 1 }, uDim: { value: 0 } },
      });
      this.world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.03, 6, false), mat));
      this.wires.push({ a, b, curve, mat, active: 0, target: 0 });
    }

    const count = opts.mobile ? 500 : 1400;
    const pos = new Float32Array(count * 3), size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 16 + Math.random() * 26, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(p) * Math.cos(t), r * Math.cos(p) * 0.6, r * Math.sin(p) * Math.sin(t) - 6], i * 3);
      size[i] = 0.4 + Math.random() * 1.4;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    this.stars = new THREE.Points(sg, new THREE.ShaderMaterial({
      vertexShader: starVert, fragmentShader: starFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: this.renderer.getPixelRatio() } },
    }));
    this.scene.add(this.stars);

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({
      vertexShader: wireVert, fragmentShader: floorFrag, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } },
    }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -6.8;
    this.scene.add(this.floor);

    const glow = glowTexture();
    this.packet = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), new THREE.MeshBasicMaterial({ color: '#fff3e8' }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(1.4);
    this.packet.add(core, halo); this.packet.visible = false;
    this.world.add(this.packet);
    this.trailPos = new Float32Array(24 * 3);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    this.trail = new THREE.Points(tg, new THREE.PointsMaterial({ map: glow, size: 0.6, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ff6a1f' }));
    this.trail.visible = false;
    this.world.add(this.trail);

    // Data always moving through the system, even before anyone scrolls.
    for (let i = 0; i < (opts.mobile ? 4 : 7); i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      sprite.scale.setScalar(0.55);
      this.world.add(sprite);
      this.sparks.push({ sprite, wire: this.wires[(i * 5) % this.wires.length], t: Math.random(), speed: 0.35 + Math.random() * 0.3, dir: 1 });
    }

    this.resize();
    this.setPath(null);
    this.camPos.copy(this.wantPos); this.camLook.copy(this.wantLook); this.view.copy(this.viewWant); this.home = this.homeSpin;
    new ResizeObserver(() => { this.resize(); if (!this.path) this.setPath(null); }).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.loop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.loop());
    this.bindPointer();
  }

  private bindPointer(): void {
    const toNdc = (e: PointerEvent) => this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || this.drag) toNdc(e);
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        this.drag.moved += Math.abs(dx) + Math.abs(dy);
        this.spinVel = dx * 0.006; this.spin += dx * 0.006;
        if (!this.opts.mobile) this.tilt = Math.max(-0.35, Math.min(0.35, this.tilt + dy * 0.003));
        this.drag.x = e.clientX; this.drag.y = e.clientY;
      }
    }, { passive: true });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.path) return;
      this.drag = { x: e.clientX, y: e.clientY, moved: 0 }; this.canvas.classList.add('dragging');
    });
    const end = (e: PointerEvent) => {
      if (!this.drag) return;
      const tap = this.drag.moved < 8;
      this.drag = null; this.canvas.classList.remove('dragging');
      if (!tap) return;
      toNdc(e);
      const hit = this.pick();
      if (this.opts.mobile) {
        // First tap shows the part and what it talks to; a second tap on it opens its story.
        if (hit && hit === this.focus && this.opts.onPick) this.opts.onPick(hit.node);
        else this.select(hit);
      } else if (hit && this.opts.onPick) this.opts.onPick(hit.node);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', () => { this.drag = null; this.canvas.classList.remove('dragging'); });
  }

  private select(item: Item | null): void {
    if (item === this.focus) return;
    this.focus = item;
    this.opts.onSelect?.(item ? item.node : null);
  }

  private resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Fits a set of points into a band of the screen: distance from the band's size, offset from its centre. */
  private frame(points: THREE.Vector3[], band: Band, pad: number, minDist: number, spin = 0, elev = 0.08): void {
    const rot = new THREE.Matrix4().makeRotationY(spin);
    const box = new THREE.Box3().setFromPoints(points.map((p) => p.clone().applyMatrix4(rot)));
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), aspect = this.camera.aspect || 1.6;
    const dist = Math.max(minDist, (s.y + pad) / (2 * tan * band.h), (s.x + pad) / (2 * tan * aspect * band.w)) + s.z * 0.5;
    this.wantLook.copy(c);
    this.wantPos.set(c.x, c.y + dist * elev, c.z + dist);
    this.viewWant.set(band.cx - 0.5, band.cy - 0.5);
  }

  /** Light up one path (a step of a journey) and carry the packet along it. Null returns to the overview. */
  setPath(path: string[] | null, progress = 0): void {
    this.path = path; this.progress = progress;
    const on = new Set(path ?? []);
    this.items.forEach((t) => { t.target = on.has(t.node.id) ? 1 : 0; });
    this.wires.forEach((w) => {
      let hit = false, dir = 1;
      if (path) for (let i = 0; i < path.length - 1; i++) {
        if (path[i] === w.a && path[i + 1] === w.b) { hit = true; dir = 1; }
        if (path[i] === w.b && path[i + 1] === w.a) { hit = true; dir = -1; }
      }
      w.target = hit ? 1 : 0; w.mat.uniforms.uDir.value = dir;
    });
    const mobile = this.opts.mobile;
    if (path) {
      this.select(null);
      // The lit path goes where the page leaves room: between the caption card and the phone on a
      // computer, between the headline and the caption card on a phone.
      const pts = path.map((id) => new THREE.Vector3(...this.items.get(id)!.node.pos));
      this.frame(pts, mobile ? { cx: 0.5, cy: 0.53, w: 0.8, h: 0.22 } : { cx: 0.6, cy: 0.52, w: 0.44, h: 0.56 }, 1.9, mobile ? 10 : 8);
      this.homeSpin = 0;
    } else {
      const pts = NODES.map((n) => new THREE.Vector3(...n.pos));
      // The overview sits right of the text on a computer, and above the text on a phone.
      // Turned three-quarters, so the map reads as a 3D object and fits the space beside the words.
      this.homeSpin = mobile ? -0.5 : -0.72;
      if (mobile) this.frame(pts, { cx: 0.5, cy: 0.26, w: 1.05, h: 0.42 }, 1.5, 12, this.homeSpin, 0.22);
      else this.frame(pts, { cx: 0.745, cy: 0.5, w: 0.5, h: 0.98 }, 0.6, 10, this.homeSpin, 0.16);
    }
  }

  setProgress(p: number): void { this.progress = p; }
  setOrbit(o: number): void { this.orbit = o; }

  private pointOnPath(p: number): THREE.Vector3 | null {
    const path = this.path; if (!path || path.length < 2) return null;
    const segs = path.length - 1, f = Math.min(segs - 1e-4, Math.max(0, p) * segs), i = Math.floor(f), t = f - i;
    const a = path[i], b = path[i + 1];
    const w = this.wires.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    if (!w) return new THREE.Vector3(...this.items.get(a)!.node.pos).lerp(new THREE.Vector3(...this.items.get(b)!.node.pos), t);
    return w.curve.getPoint(w.a === a ? t : 1 - t);
  }

  private loop(): void {
    if (this.opts.still) return;
    const should = this.visible && document.visibilityState === 'visible';
    if (should && !this.running) { this.running = true; this.clock.getDelta(); requestAnimationFrame(this.frameLoop); }
    if (!should) this.running = false;
  }

  /** Draw one frame now, for the still versions (reduced motion, screenshots). */
  renderOnce(): void { this.tick(1, 2); this.draw(); }

  private frameLoop = (): void => {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    this.tick(dt, this.time);
    if (!this.opts.mobile && !this.drag && !this.path) this.select(this.pick());
    this.draw();
    requestAnimationFrame(this.frameLoop);
  };

  private draw(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.camera.setViewOffset(w, h, -this.view.x * w, -this.view.y * h, w, h);
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
  }

  private neighbours(id: string): Set<string> {
    const s = new Set<string>();
    for (const w of this.wires) { if (w.a === id) s.add(w.b); if (w.b === id) s.add(w.a); }
    return s;
  }

  private tick(dt: number, time: number): void {
    const k = 1 - Math.pow(0.0025, dt);
    // Focus on a part lights it, its wires and its neighbours: everything it talks to.
    const focusId = !this.path && this.focus ? this.focus.node.id : null;
    const near = focusId ? this.neighbours(focusId) : null;
    const dimWant = this.path ? 1 : focusId ? 0.8 : 0;
    this.dim += (dimWant - this.dim) * k;

    this.items.forEach((t) => {
      const amb = focusId ? (t.node.id === focusId ? 1 : near!.has(t.node.id) ? 0.75 : 0) : 0;
      t.active += (Math.max(t.target, amb) - t.active) * k;
      t.hover += ((this.focus === t ? 1 : 0) - t.hover) * k * 1.5;
      t.u.uActive.value = t.active; t.u.uHover.value = t.hover; t.u.uTime.value = time; t.u.uDim.value = this.dim;
      t.part.tick(time);
      t.root.position.y = t.node.pos[1] + Math.sin(time * 0.7 + t.node.pos[0]) * 0.08;
      t.root.scale.setScalar(1 + t.active * 0.14 + t.hover * 0.12);
      // Turn each part back toward the camera as the world turns, so its shape always reads.
      t.root.rotation.y = -(this.home + this.spin + this.orbit) * 0.75;
    });
    this.wires.forEach((w) => {
      const lit = focusId && (w.a === focusId || w.b === focusId) ? 1 : 0;
      if (lit) w.mat.uniforms.uDir.value = w.a === focusId ? 1 : -1;
      w.active += (Math.max(w.target, lit) - w.active) * k;
      w.mat.uniforms.uActive.value = w.active; w.mat.uniforms.uTime.value = time; w.mat.uniforms.uDim.value = this.dim;
    });
    (this.stars.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    (this.floor.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    this.stars.rotation.y = time * 0.01;

    // Sparks run along random wires in the overview; when a part is in focus they run its own wires.
    for (const s of this.sparks) {
      s.t += dt * s.speed;
      if (s.t >= 1) {
        const pool = focusId ? this.wires.filter((w) => w.a === focusId || w.b === focusId) : this.wires;
        s.wire = pool[Math.floor(Math.random() * pool.length)] ?? this.wires[0];
        s.dir = focusId ? (s.wire.a === focusId ? 1 : -1) : Math.random() < 0.5 ? 1 : -1; s.t = 0;
      }
      s.sprite.visible = !this.path;
      s.sprite.position.copy(s.wire.curve.getPoint(s.dir > 0 ? s.t : 1 - s.t));
      (s.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(s.t * Math.PI) * (focusId ? 1 : 0.8);
    }

    const p = this.pointOnPath(this.progress);
    this.packet.visible = this.trail.visible = !!p;
    if (p) {
      this.packet.position.lerp(p, this.packet.position.distanceTo(p) > 4 ? 1 : k * 2.2);
      this.trailPos.copyWithin(3, 0, this.trailPos.length - 3);
      this.trailPos.set([this.packet.position.x, this.packet.position.y, this.packet.position.z], 0);
      this.trail.geometry.attributes.position.needsUpdate = true;
      (this.packet.children[1] as THREE.Sprite).scale.setScalar(1.2 + Math.sin(time * 6) * 0.15);
    }

    // Dragging turns the world; it eases back home when a journey needs the real layout.
    if (!this.drag) { this.spin += this.spinVel; this.spinVel *= 0.92; }
    if (this.path) { this.spin += (0 - this.spin) * k; this.tilt += (0 - this.tilt) * k; this.spinVel = 0; }
    this.home += (this.homeSpin - this.home) * k * 0.6;
    this.world.rotation.set(this.tilt, this.home + this.spin + this.orbit + Math.sin(time * 0.08) * 0.05, 0);

    const pt = Math.abs(this.pointer.x) > 1 ? new THREE.Vector2() : this.pointer;
    if (!this.drag) this.pointerSmooth.lerp(pt, k * 0.5);
    this.camPos.lerp(this.wantPos, k * 0.6); this.camLook.lerp(this.wantLook, k * 0.6); this.view.lerp(this.viewWant, k * 0.6);
    const sway = this.path ? 0.3 : 0.8;
    this.camera.position.set(this.camPos.x + this.pointerSmooth.x * sway, this.camPos.y + this.pointerSmooth.y * sway * 0.5, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private pick(): Item | null {
    if (Math.abs(this.pointer.x) > 1 || Math.abs(this.pointer.y) > 1) return null;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.camera.setViewOffset(w, h, -this.view.x * w, -this.view.y * h, w, h);
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = this.ray.intersectObjects([...this.items.values()].map((t) => t.hit), false)[0];
    return hit ? this.items.get(hit.object.userData.id as string) ?? null : null;
  }

  private v = new THREE.Vector3();
  private placeLabels(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, mobile = this.opts.mobile;
    const overview = !this.path;
    this.canvas.style.cursor = this.focus && !mobile && overview ? 'pointer' : '';
    const rows: Array<{ t: Item; x: number; y: number; dist: number; want: boolean; prio: number }> = [];
    this.items.forEach((t) => {
      t.root.getWorldPosition(this.v);
      const dist = this.v.distanceTo(this.camera.position);
      this.v.project(this.camera);
      const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h + (mobile ? 26 : 34) * t.root.scale.x * Math.min(1.6, 18 / Math.max(6, dist));
      const focused = this.focus === t;
      // In the overview on a computer, names show only on the scene's side of the screen, never under the text.
      const clearOfText = !overview || mobile || x > w * 0.52;
      const want = this.v.z < 1 && dist > 3 && clearOfText && (t.active > 0.4 || focused || (overview && !mobile && !this.focus));
      rows.push({ t, x, y, dist, want, prio: focused ? 3 : t.active > 0.4 ? 2 : 1 });
    });
    // Nearest and most important names first; a name that would sit on top of another is hidden.
    rows.sort((a, b) => b.prio - a.prio || a.dist - b.dist);
    const taken: Array<[number, number, number, number]> = [];
    for (const r of rows) {
      const lw = r.t.label.offsetWidth || 90, lh = r.t.label.offsetHeight || 20;
      const box: [number, number, number, number] = [r.x - lw / 2 - 4, r.y - 2, r.x + lw / 2 + 4, r.y + lh + 2];
      const clash = taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
      const show = r.want && (!clash || r.prio === 3);
      if (show) taken.push(box);
      const focused = r.prio === 3;
      r.t.label.style.transform = `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0) translate(-50%, 0)`;
      r.t.label.style.opacity = show ? String(focused ? 1 : 0.5 + 0.5 * Math.min(1, r.t.active)) : '0';
      r.t.label.classList.toggle('on', r.t.active > 0.5 || focused);
      r.t.label.classList.toggle('open', focused);
    }
  }
}

export function webglAvailable(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NODES, EDGES, type Group, type Node } from './graph';

/**
 * The whole of Asweare as one 3D system: glass tiles for the parts, tubes for the wires between them,
 * light that flows along the wires, and a packet that carries one thing through when a journey plays.
 * Every material is a small custom shader, so the scene stays one cheap draw per object and holds up
 * on a mid-range Android phone.
 */
const GROUP_COLOR: Record<Group, THREE.Color> = {
  device: new THREE.Color('#ff6a1f'),
  cloud: new THREE.Color('#b9a8ff'),
  data: new THREE.Color('#5fe0b0'),
  outside: new THREE.Color('#9aa0ad'),
};
const ORANGE = new THREE.Color('#ff6a1f');

const tileVert = /* glsl */`
  varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
  void main(){
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const tileFrag = /* glsl */`
  uniform vec3 uColor; uniform float uActive; uniform float uHover; uniform float uTime; uniform float uDim;
  varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
  void main(){
    float fres = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 2.4);
    // Fine horizontal lines drifting upward: the glass looks alive without a texture.
    float lines = 0.5 + 0.5 * sin(vLocal.y * 38.0 - uTime * 2.2);
    vec3 body = vec3(0.08, 0.08, 0.10) + uColor * (0.12 + 0.12 * lines * (0.4 + uActive));
    vec3 rim = uColor * fres * (1.5 + 1.8 * uActive + 1.0 * uHover);
    vec3 col = body + rim + uColor * uActive * 0.35;
    float alpha = (0.72 + fres * 0.28) * mix(1.0, 0.3, uDim * (1.0 - uActive));
    gl_FragColor = vec4(col * mix(1.0, 0.45, uDim * (1.0 - uActive)), alpha);
  }`;

const wireVert = /* glsl */`
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const wireFrag = /* glsl */`
  uniform vec3 uColor; uniform float uTime; uniform float uActive; uniform float uDir; uniform float uDim;
  varying vec2 vUv;
  void main(){
    float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x;
    float dash = smoothstep(0.0, 0.25, fract(x * 5.0 - uTime * (0.35 + uActive * 1.1)));
    dash *= 1.0 - smoothstep(0.25, 0.5, fract(x * 5.0 - uTime * (0.35 + uActive * 1.1)));
    float base = mix(0.16, 0.06, uDim) + uActive * 0.4;
    float a = base + dash * (0.18 + uActive * 0.9) * mix(1.0, 0.25, uDim * (1.0 - uActive));
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.85, 0.7), uActive * dash), a);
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
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * 0.55 * vTw;
    gl_FragColor = vec4(vec3(1.0, 0.92, 0.86), a);
  }`;

const floorFrag = /* glsl */`
  uniform float uTime; varying vec2 vUv;
  void main(){
    vec2 g = vUv * 60.0;
    vec2 l = abs(fract(g - 0.5) - 0.5) / fwidth(g);
    float line = 1.0 - min(min(l.x, l.y), 1.0);
    float fade = smoothstep(0.5, 0.05, distance(vUv, vec2(0.5)));
    float pulse = 0.5 + 0.5 * sin(distance(vUv, vec2(0.5)) * 40.0 - uTime * 1.2);
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.12), line * fade * (0.05 + 0.05 * pulse));
  }`;

function glowTexture(white = false): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (white) { r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(0.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { r.addColorStop(0, 'rgba(255,220,190,1)'); r.addColorStop(0.25, 'rgba(255,120,40,.85)'); r.addColorStop(1, 'rgba(255,106,31,0)'); }
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

interface Tile { node: Node; mesh: THREE.Mesh; mat: THREE.ShaderMaterial; glow: THREE.Sprite; label: HTMLElement; active: number; target: number; hover: number }
interface Wire { a: string; b: string; curve: THREE.QuadraticBezierCurve3; mat: THREE.ShaderMaterial; active: number; target: number }

export interface SceneOptions { mobile: boolean; still?: boolean; onPick?: (node: Node) => void }

export class SystemScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private tiles = new Map<string, Tile>();
  private wires: Wire[] = [];
  private stars: THREE.Points;
  private floor: THREE.Mesh;
  private packet: THREE.Group;
  private trail: THREE.Points;
  private trailPos: Float32Array;
  private clock = new THREE.Clock();
  private running = false;
  private visible = true;
  private pointer = new THREE.Vector2(0, 0);
  private pointerSmooth = new THREE.Vector2(0, 0);
  private ray = new THREE.Raycaster();
  private hovered: Tile | null = null;
  private camPos = new THREE.Vector3(-1, 1.2, 20.5);
  private camLook = new THREE.Vector3(-2.2, 0, 0);
  private wantPos = new THREE.Vector3(-1, 1.2, 20.5);
  private wantLook = new THREE.Vector3(-2.2, 0, 0);
  private path: string[] | null = null;
  private progress = 0;
  private dim = 0;
  private dimTarget = 0;
  private orbit = 0;

  constructor(private canvas: HTMLCanvasElement, private labels: HTMLElement, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.mobile, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 1.75));
    this.renderer.setClearColor('#0e0e12');
    this.scene.fog = new THREE.Fog('#0e0e12', 16, 40);
    this.camera = new THREE.PerspectiveCamera(opts.mobile ? 58 : 42, 1, 0.1, 100);
    if (opts.mobile) { this.camPos.set(0, 1.2, 25); this.wantPos.copy(this.camPos); this.camLook.set(0, -2.6, 0); this.wantLook.copy(this.camLook); }

    const geo = new RoundedBoxGeometry(1.5, 0.95, 0.32, 4, 0.16);
    const haloTex = glowTexture(true);
    for (const node of NODES) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: tileVert, fragmentShader: tileFrag, transparent: true, depthWrite: false,
        uniforms: { uColor: { value: GROUP_COLOR[node.group] }, uActive: { value: 0 }, uHover: { value: 0 }, uTime: { value: 0 }, uDim: { value: 0 } },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...node.pos);
      mesh.rotation.y = -node.pos[0] * 0.035;
      mesh.userData.id = node.id;
      this.scene.add(mesh);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: GROUP_COLOR[node.group], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 }));
      glow.scale.set(4.2, 3, 1); glow.position.copy(mesh.position).add(new THREE.Vector3(0, 0, -0.3));
      this.scene.add(glow);
      const label = document.createElement('span');
      label.className = 'sys-label'; label.dataset.group = node.group; label.textContent = node.label;
      labels.appendChild(label);
      this.tiles.set(node.id, { node, mesh, mat, glow, label, active: 0, target: 0, hover: 0 });
    }

    for (const [a, b] of EDGES) {
      const pa = new THREE.Vector3(...this.tiles.get(a)!.node.pos), pb = new THREE.Vector3(...this.tiles.get(b)!.node.pos);
      const mid = pa.clone().lerp(pb, 0.5);
      const lift = pa.distanceTo(pb) * 0.18;
      mid.add(new THREE.Vector3(0, lift * 0.6, lift));
      const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      const mat = new THREE.ShaderMaterial({
        vertexShader: wireVert, fragmentShader: wireFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color('#ffb48a') }, uTime: { value: 0 }, uActive: { value: 0 }, uDir: { value: 1 }, uDim: { value: 0 } },
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.034, 6, false), mat);
      this.scene.add(tube);
      this.wires.push({ a, b, curve, mat, active: 0, target: 0 });
    }

    // Dust around the system, so depth reads when the camera moves.
    const count = opts.mobile ? 500 : 1400;
    const pos = new Float32Array(count * 3), size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 12 + Math.random() * 22, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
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

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({
      vertexShader: wireVert, fragmentShader: floorFrag, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } },
    }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -6.6;
    this.scene.add(this.floor);

    // The packet: a hot core, a soft glow and a short trail of where it has just been.
    const glow = glowTexture();
    this.packet = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: '#fff3e8' }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(1.3);
    this.packet.add(core, halo); this.packet.visible = false;
    this.scene.add(this.packet);
    this.trailPos = new Float32Array(24 * 3);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    this.trail = new THREE.Points(tg, new THREE.PointsMaterial({ map: glow, size: 0.55, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: ORANGE }));
    this.trail.visible = false;
    this.scene.add(this.trail);

    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.loop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.loop());
    window.addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    }, { passive: true });
    canvas.addEventListener('click', () => { if (this.hovered && this.opts.onPick) this.opts.onPick(this.hovered.node); });
  }

  private resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Light up one path (a step of a journey) and carry the packet along it. Null returns to the overview. */
  setPath(path: string[] | null, progress = 0): void {
    this.path = path; this.progress = progress;
    const on = new Set(path ?? []);
    this.tiles.forEach((t) => { t.target = on.has(t.node.id) ? 1 : 0; });
    this.wires.forEach((w) => {
      let hit = false, dir = 1;
      if (path) for (let i = 0; i < path.length - 1; i++) {
        if (path[i] === w.a && path[i + 1] === w.b) { hit = true; dir = 1; }
        if (path[i] === w.b && path[i + 1] === w.a) { hit = true; dir = -1; }
      }
      w.target = hit ? 1 : 0; w.mat.uniforms.uDir.value = dir;
    });
    this.dimTarget = path ? 1 : 0;
    if (path) {
      const box = new THREE.Box3();
      path.forEach((id) => box.expandByPoint(new THREE.Vector3(...this.tiles.get(id)!.node.pos)));
      const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
      const dist = Math.max(this.opts.mobile ? 14 : 10.5, size * (this.opts.mobile ? 2.2 : 1.6));
      // Keep the lit path clear of the caption card: right of it on desktop, above it on a phone.
      const shift = this.opts.mobile ? new THREE.Vector3(0, dist * 0.07, 0) : new THREE.Vector3(-dist * 0.16, -dist * 0.05, 0);
      this.wantLook.copy(c).add(shift);
      this.wantPos.set(c.x * 0.75 + 1.2 + shift.x, c.y + 1.6 + shift.y, c.z + dist);
    } else {
      this.wantLook.set(this.opts.mobile ? 0 : -2.2, this.opts.mobile ? -2.6 : 0, 0);
      this.wantPos.set(this.opts.mobile ? 0 : -1, 1.2, this.opts.mobile ? 25 : 20.5);
    }
  }

  /** Move along the current path: 0 at its first node, 1 at its last. */
  setProgress(p: number): void { this.progress = p; }

  /** How far the camera has drifted on its slow orbit; the hero scroll turns it a little. */
  setOrbit(o: number): void { this.orbit = o; }

  private pointOnPath(p: number): THREE.Vector3 | null {
    const path = this.path; if (!path || path.length < 2) return null;
    const segs = path.length - 1, f = Math.min(segs - 1e-4, Math.max(0, p) * segs), i = Math.floor(f), t = f - i;
    const a = path[i], b = path[i + 1];
    const w = this.wires.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    if (!w) return new THREE.Vector3(...this.tiles.get(a)!.node.pos).lerp(new THREE.Vector3(...this.tiles.get(b)!.node.pos), t);
    return w.curve.getPoint(w.a === a ? t : 1 - t);
  }

  private loop(): void {
    if (this.opts.still) return;
    const should = this.visible && document.visibilityState === 'visible';
    if (should && !this.running) { this.running = true; this.clock.getDelta(); requestAnimationFrame(this.frame); }
    if (!should) this.running = false;
  }

  /** Draw one frame now, for the still versions (reduced motion, screenshots). */
  renderOnce(): void { this.tick(0.016, 0); this.renderer.render(this.scene, this.camera); this.placeLabels(); }

  private frame = (): void => {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.tick(dt, this.clock.elapsedTime);
    this.hover();
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
    requestAnimationFrame(this.frame);
  };

  private tick(dt: number, time: number): void {
    const k = 1 - Math.pow(0.0025, dt);
    this.dim += (this.dimTarget - this.dim) * k;
    this.tiles.forEach((t) => {
      t.active += (t.target - t.active) * k;
      t.hover += ((this.hovered === t ? 1 : 0) - t.hover) * k * 1.5;
      t.mat.uniforms.uActive.value = t.active; t.mat.uniforms.uHover.value = t.hover;
      t.mat.uniforms.uTime.value = time; t.mat.uniforms.uDim.value = this.dim;
      t.mesh.position.y = t.node.pos[1] + Math.sin(time * 0.7 + t.node.pos[0]) * 0.08;
      t.mesh.scale.setScalar(1 + t.active * 0.12 + t.hover * 0.06);
      t.glow.position.y = t.mesh.position.y;
      (t.glow.material as THREE.SpriteMaterial).opacity = (0.3 + t.active * 0.9 + t.hover * 0.4) * (1 - this.dim * 0.75 * (1 - t.active));
    });
    this.wires.forEach((w) => {
      w.active += (w.target - w.active) * k;
      w.mat.uniforms.uActive.value = w.active; w.mat.uniforms.uTime.value = time; w.mat.uniforms.uDim.value = this.dim;
    });
    (this.stars.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    (this.floor.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    this.stars.rotation.y = time * 0.01;

    const p = this.pointOnPath(this.progress);
    this.packet.visible = this.trail.visible = !!p;
    if (p) {
      this.packet.position.lerp(p, this.packet.position.distanceTo(p) > 4 ? 1 : k * 2.2);
      this.trailPos.copyWithin(3, 0, this.trailPos.length - 3);
      this.trailPos.set([this.packet.position.x, this.packet.position.y, this.packet.position.z], 0);
      this.trail.geometry.attributes.position.needsUpdate = true;
      (this.packet.children[1] as THREE.Sprite).scale.setScalar(1.1 + Math.sin(time * 6) * 0.15);
    }

    this.pointerSmooth.lerp(this.pointer, k * 0.6);
    this.camPos.lerp(this.wantPos, k * 0.55); this.camLook.lerp(this.wantLook, k * 0.55);
    const sway = this.path ? 0.4 : 1.2;
    const ang = this.orbit + Math.sin(time * 0.08) * 0.06;
    this.camera.position.set(
      this.camLook.x + (this.camPos.x - this.camLook.x) * Math.cos(ang) + (this.camPos.z - this.camLook.z) * Math.sin(ang) + this.pointerSmooth.x * sway,
      this.camPos.y + this.pointerSmooth.y * sway * 0.6,
      this.camLook.z + (this.camPos.z - this.camLook.z) * Math.cos(ang) - (this.camPos.x - this.camLook.x) * Math.sin(ang),
    );
    this.camera.lookAt(this.camLook);
  }

  private hover(): void {
    if (this.opts.mobile) return;
    this.ray.setFromCamera(this.pointer, this.camera);
    const hit = this.ray.intersectObjects([...this.tiles.values()].map((t) => t.mesh), false)[0];
    const tile = hit ? this.tiles.get(hit.object.userData.id as string) ?? null : null;
    if (tile !== this.hovered) { this.hovered = tile; this.canvas.style.cursor = tile ? 'pointer' : ''; }
  }

  private v = new THREE.Vector3();
  private placeLabels(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.tiles.forEach((t) => {
      this.v.copy(t.mesh.position).project(this.camera);
      const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h + 30 * t.mesh.scale.x * (this.opts.mobile ? 0.6 : 1);
      const show = this.v.z < 1 && (t.active > 0.4 || t.hover > 0.3 || (!this.opts.mobile && this.dim < 0.5) || (this.opts.mobile && this.dim < 0.5 && t.node.group !== 'outside'));
      t.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0)`;
      t.label.style.opacity = show ? String(0.45 + 0.55 * Math.max(t.active, t.hover)) : '0';
      t.label.classList.toggle('on', t.active > 0.5);
    });
  }
}

export function webglAvailable(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

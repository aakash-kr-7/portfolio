import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { JOURNEYS, type CargoKind, type Step } from './graph';

/**
 * What the packet is carrying. A photo leaves as one card with a location pin and comes out of the
 * photo worker as three clean ones; a message is a speech bubble until the API seals it; a deleted
 * account's photos turn to embers. Everything here is driven by the step's progress, never by the
 * clock, so scrolling back undoes it.
 */
const lit = (color: string, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.4), m); o.position.set(x, y, z); return o;
};

/** A drawn photo: a dusk sky, a sun and two hills. No real person's picture is used. */
function photoTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 192; c.height = 136;
  const g = c.getContext('2d')!; const sky = g.createLinearGradient(0, 0, 0, 136);
  sky.addColorStop(0, '#5a4a9c'); sky.addColorStop(0.55, '#ff8a4c'); sky.addColorStop(1, '#ffd9a8');
  g.fillStyle = sky; g.fillRect(0, 0, 192, 136);
  g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(128, 62, 17, 0, 7); g.fill();
  g.fillStyle = '#3b2f63'; g.beginPath(); g.moveTo(0, 104); g.quadraticCurveTo(52, 52, 112, 100); g.lineTo(192, 136); g.lineTo(0, 136); g.fill();
  g.fillStyle = '#251d42'; g.beginPath(); g.moveTo(60, 136); g.quadraticCurveTo(140, 74, 192, 104); g.lineTo(192, 136); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function build(kind: CargoKind, photo: THREE.Texture): THREE.Group {
  const g = new THREE.Group(), white = lit('#f4f1ec', 0.85), orange = lit('#ff6a1f', 1.15), dark = lit('#24242e'), lav = lit('#b9a8ff', 0.9);
  const card = (s: number, x = 0, y = 0, z = 0) => {
    g.add(box(0.96 * s, 0.72 * s, 0.04, white, x, y, z));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.86 * s, 0.61 * s), new THREE.MeshBasicMaterial({ map: photo })); pic.position.set(x, y, z + 0.024); g.add(pic);
  };
  switch (kind) {
    case 'pass': g.add(box(0.8, 0.46, 0.04, orange), box(0.4, 0.06, 0.02, white, -0.12, 0.08, 0.03), box(0.26, 0.06, 0.02, white, -0.19, -0.06, 0.03), box(0.14, 0.14, 0.02, dark, 0.24, 0, 0.03)); break;
    case 'photo': {
      card(1);
      const pin = new THREE.Group(); // the hidden location that travels inside a photo file
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 16), orange); tip.rotation.x = Math.PI; tip.position.y = -0.13;
      pin.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), orange), tip); pin.position.set(0.36, 0.38, 0.08); g.add(pin); break;
    }
    case 'copies': card(0.9, -0.3, 0.12, -0.12); card(0.62, 0.16, 0, 0.02); card(0.4, 0.46, -0.14, 0.14); break;
    case 'bubble': {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 3), white); tail.position.set(-0.24, -0.3, 0); tail.rotation.z = Math.PI - 0.4;
      g.add(box(0.86, 0.5, 0.08, white), tail, box(0.54, 0.06, 0.02, dark, -0.06, 0.08, 0.05), box(0.36, 0.06, 0.02, dark, -0.15, -0.07, 0.05)); break;
    }
    case 'envelope': {
      const flap = new THREE.Shape([new THREE.Vector2(-0.4, 0.26), new THREE.Vector2(0.4, 0.26), new THREE.Vector2(0, -0.04)]);
      const f = new THREE.Mesh(new THREE.ShapeGeometry(flap), lit('#d8d0f4', 0.7)); f.position.z = 0.045;
      const seal = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), orange); seal.position.set(0, -0.02, 0.055);
      g.add(box(0.86, 0.56, 0.07, white), f, seal); break;
    }
    case 'question': {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 10, 32, Math.PI * 1.3), lav); arc.rotation.z = -Math.PI * 0.42; arc.position.y = 0.2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), orange); dot.position.y = -0.34;
      g.add(arc, box(0.1, 0.2, 0.1, lav, 0, -0.1, 0), dot); break;
    }
    case 'plan': [0.2, 0, -0.2].forEach((y, i) => {
      const tick = new THREE.Mesh(new THREE.CircleGeometry(0.05, 18), i < 2 ? orange : dark); tick.position.set(-0.28, y, 0.045);
      g.add(box(0.8, 0.16, 0.06, white, 0, y, 0), tick, box(0.38, 0.045, 0.02, dark, 0.02, y, 0.04));
    }); break;
    case 'key': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 28), orange); ring.position.x = -0.28;
      g.add(ring, box(0.52, 0.08, 0.08, orange, 0.12, 0, 0), box(0.07, 0.17, 0.07, orange, 0.32, -0.1, 0), box(0.07, 0.13, 0.07, orange, 0.18, -0.08, 0)); break;
    }
    case 'ripple': break; // carries no words, so there is nothing to show but the light itself
  }
  return g;
}

const shieldFrag = /* glsl */`
  uniform float uAge; varying vec3 vP; varying vec3 vN; varying vec3 vV;
  float hex(vec2 p){ p = abs(p); return max(dot(p, vec2(0.5, 0.8660254)), p.x); }
  void main(){
    vec2 r = vec2(1.0, 1.7320508), q = vP.xy * 3.4;
    vec2 a = mod(q, r) - r * 0.5, b = mod(q - r * 0.5, r) - r * 0.5;
    vec2 c = dot(a, a) < dot(b, b) ? a : b;
    float line = smoothstep(0.42, 0.49, hex(c));
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5);
    float d = length(vP.xy), wave = 1.0 - smoothstep(0.0, 0.3, abs(d - uAge * 1.9));
    float life = smoothstep(0.0, 0.12, uAge) * (1.0 - smoothstep(0.75, 1.0, uAge));
    float opened = smoothstep(uAge * 1.9 - 0.5, uAge * 1.9, d); // the wall opens behind the wave
    float al = (line * 0.3 * opened + rim * 0.35 * opened + wave * (0.25 + line * 0.75)) * life;
    gl_FragColor = vec4(mix(vec3(0.73, 0.66, 1.0), vec3(1.0, 0.62, 0.36), wave) * (0.8 + wave * 0.8), al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const shieldVert = /* glsl */`
  varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const emberVert = /* glsl */`
  attribute vec3 aSeed; uniform float uCut; uniform float uSize; varying float vA;
  void main(){
    float t = clamp((uCut - aSeed.x * 0.55) / 0.45, 0.0, 1.0);
    vec3 p = position + vec3(sin(aSeed.y * 6.3 + t * 5.0) * 0.5, 1.9, cos(aSeed.z * 6.3 + t * 4.0) * 0.5) * t * t;
    vA = step(0.001, t) * (1.0 - t);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.5 + aSeed.y) / max(1.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const emberFrag = /* glsl */`
  varying float vA;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(mix(vec3(1.0, 0.25, 0.05), vec3(1.4, 0.62, 0.2), vA), (1.0 - smoothstep(0.1, 0.5, d)) * vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const ease = (x: number) => { const t = THREE.MathUtils.clamp(x, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; }; // a small overshoot

export class Cargo {
  private group = new THREE.Group();
  private kinds = new Map<CargoKind, THREE.Group>();
  private photo = photoTexture();
  private step: Step | null = null;
  private stops: number[] = [];
  private shield: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private embers: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private doomed: THREE.Group;
  private toward = new THREE.Vector3();

  constructor(world: THREE.Group, private where: (id: string) => THREE.Vector3, private mobile: boolean) {
    world.add(this.group);
    // Built up front, so no new shader has to compile in the middle of a journey.
    JOURNEYS.forEach((j) => j.steps.forEach((s) => { if (s.cargo) this.get(s.cargo); if (s.changes) this.get(s.changes.to); }));
    // A curved wall of hexagons that every post meets on its way into moderation.
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(2, 40, 28, 0, Math.PI, 0.7, 1.75).translate(0, 0, -2),
      new THREE.ShaderMaterial({ vertexShader: shieldVert, fragmentShader: shieldFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uAge: { value: 0 } } }));
    this.shield.visible = false;
    // What an account leaves behind, burnt as the sweep arrives.
    this.doomed = build('copies', this.photo); this.doomed.visible = false;
    const n = mobile ? 350 : 1200, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.3], i * 3);
      seed.set([Math.random(), Math.random(), Math.random()], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    this.embers = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: emberVert, fragmentShader: emberFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCut: { value: 0 }, uSize: { value: mobile ? 34 : 50 } } }));
    this.embers.visible = false; this.embers.frustumCulled = false;
    world.add(this.shield, this.doomed, this.embers);
  }

  /**
   * Called with each new step. Two journeys share a route (phone, API, database), so the step's own
   * array decides first; a copied route falls back to the first step that takes it.
   */
  load(path: string[] | null, stops: number[]): void {
    this.stops = stops;
    const steps = JOURNEYS.flatMap((j) => j.steps), route = path?.join();
    this.step = path ? steps.find((s) => s.path === path) ?? steps.find((s) => s.path.join() === route) ?? null : null;
  }

  /** How much a part still holds, from 1 to 0: once a deletion reaches it, it stays empty. */
  left(id: string, progress: number): number {
    const s = this.step;
    return s?.burns && s.path[s.path.length - 1] === id ? 1 - THREE.MathUtils.smoothstep(progress, 0.45, 0.7) : 1;
  }

  private get(kind: CargoKind): THREE.Group {
    let g = this.kinds.get(kind);
    if (!g) { g = build(kind, this.photo); this.kinds.set(kind, g); this.group.add(g); }
    return g;
  }

  tick(progress: number, time: number, at: THREE.Vector3, camera: THREE.Vector3): void {
    this.kinds.forEach((g) => { g.visible = false; });
    this.shield.visible = this.doomed.visible = this.embers.visible = false;
    const s = this.step; if (!s) return;

    this.group.position.copy(at); this.group.position.y += 0.1 + Math.sin(time * 2.1) * 0.04;
    // At each stop it slides out towards the viewer, so the part it has reached doesn't swallow it.
    const beside = Math.max(0, ...this.stops.slice(1).map((x) => 1 - THREE.MathUtils.smoothstep(Math.abs(progress - x), 0.06, 0.24)));
    this.group.position.add(this.toward.copy(camera).sub(at).setLength(0.2 + beside * 1.15));
    this.group.rotation.set(0, Math.atan2(camera.x - at.x, camera.z - at.z) + Math.sin(time * 0.9) * 0.18, Math.sin(time * 1.3) * 0.05);
    // Handed back: once made, it leaves the last part and heads back the way the request came.
    if (s.returns) {
      const back = THREE.MathUtils.smoothstep(progress, 0.92, 1);
      this.group.position.lerp(this.where(s.path[s.path.length - 2]), (this.mobile ? 0.2 : 0.3) * back);
      if (this.mobile) this.group.position.y += 0.75 * back; // stays above the caption card
    }
    // A change at the end of the path happens just before arrival, so it is seen.
    const turn = s.changes ? Math.min(0.88, this.stops[s.path.indexOf(s.changes.at)] ?? 1) : 2;
    const swap = s.changes ? (progress - turn + 0.04) / 0.08 : 0;
    const show = (kind: CargoKind, k: number) => { if (k > 0.01) { const g = this.get(kind); g.visible = true; g.scale.setScalar(k * 0.85); } };
    if (s.cargo) show(s.cargo, s.changes ? 1 - THREE.MathUtils.clamp(swap * 2, 0, 1) : 1);
    if (s.changes) show(s.changes.to, swap > 0.5 ? ease(swap * 2 - 1) : 0);

    const gate = s.path.indexOf('moderation');
    if (gate > 0) {
      const centre = this.where('moderation'), before = this.where(s.path[gate - 1]);
      const dir = before.sub(centre).normalize();
      this.shield.visible = true;
      this.shield.position.copy(centre).addScaledVector(dir, 1.7);
      this.shield.rotation.y = Math.atan2(dir.x, dir.z);
      this.shield.material.uniforms.uAge.value = THREE.MathUtils.clamp((progress - this.stops[gate] + 0.28) / 0.34, 0, 1);
    }
    if (s.burns) {
      const spot = this.where(s.path[s.path.length - 1]); spot.add(this.toward.copy(camera).sub(spot).setLength(1.3)); spot.y += 0.25;
      const cut = THREE.MathUtils.clamp((progress - 0.45) / 0.55, 0, 1), facing = Math.atan2(camera.x - spot.x, camera.z - spot.z);
      this.doomed.visible = s.burns === 'photos' && cut < 0.5; this.doomed.position.copy(spot); this.doomed.rotation.y = facing;
      this.doomed.scale.setScalar(Math.max(0.01, 1.1 - cut * 2.2));
      this.embers.visible = cut > 0; this.embers.position.copy(spot); this.embers.rotation.y = facing;
      this.embers.material.uniforms.uCut.value = cut;
    }
  }
}

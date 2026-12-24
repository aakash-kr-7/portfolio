import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * One small 3D object per part of Asweare, each showing what that part does: a phone with a scrolling
 * feed, a database of stacked discs, a bell that rings, V blinking, a globe for the CDN, bars that move
 * on the admin console. All low-poly, all drawn with three tiny shaders that share per-part uniforms,
 * so a part can light up, dim or react to the pointer in one place.
 */
export interface PartUniforms {
  uActive: { value: number }; uHover: { value: number }; uDim: { value: number }; uTime: { value: number }; uReveal: { value: number };
}
export interface Part { obj: THREE.Group; /** `full` runs from 1 to 0 as a deletion empties the part. */
  tick: (t: number, full?: number) => void; ink: THREE.LineBasicMaterial }

const common = /* glsl */`
  uniform float uActive; uniform float uHover; uniform float uDim; uniform float uTime; uniform float uReveal;
  float fade(){ return mix(1.0, 0.2, uDim * (1.0 - uActive)) * uReveal; }`;

const bodyVert = /* glsl */`
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const glowFrag = /* glsl */`
  ${common}
  uniform vec3 uColor; uniform float uPower;
  void main(){
    float p = uPower * (1.1 + 0.6 * uActive + 0.5 * uHover);
    gl_FragColor = vec4(uColor * p, clamp(p, 0.0, 1.0) * fade());
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
/** A tiny screen: rows of content that scroll, like a feed or a list. */
const screenFrag = /* glsl */`
  ${common}
  uniform vec3 uColor; uniform float uSpeed; uniform float uRows;
  varying vec2 vUv;
  void main(){
    float y = vUv.y * uRows + uTime * uSpeed;
    float row = fract(y), id = floor(y);
    float len = 0.35 + 0.55 * fract(fract(id * 0.1031) * (fract(id * 0.1031) + 33.33) * 2.0);
    float bar = step(0.18, row) * step(row, 0.62) * step(0.1, vUv.x) * step(vUv.x, 0.1 + len * 0.8);
    float pic = step(0.5, fract(id * 0.37)) * step(0.1, vUv.x) * step(vUv.x, 0.9) * step(0.05, row) * step(row, 0.9) * 0.55;
    vec3 col = vec3(0.06, 0.06, 0.08) + uColor * (max(bar * 0.8, pic) * (1.1 + 1.2 * uActive + 0.5 * uHover));
    gl_FragColor = vec4(col * fade(), fade());
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
/** Dissolves in and out on a noise pattern: the erasure sweep. */
const dissolveFrag = /* glsl */`
  ${common}
  uniform vec3 uColor;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    float n = h(floor(vUv * 9.0));
    float cut = 0.5 + 0.5 * sin(uTime * 0.9);
    if (n < cut * 0.95) discard;
    float edge = 1.0 - smoothstep(cut * 0.95, cut * 0.95 + 0.08, n);
    float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), 2.0);
    vec3 col = vec3(0.1, 0.1, 0.13) + uColor * (f * 1.3 + edge * 1.6);
    gl_FragColor = vec4(col * fade(), fade());
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function mats(color: THREE.Color, u: PartUniforms, lite: boolean) {
  // A real lit material: it reflects the studio, and still answers to the part's own uniforms.
  const body = (tint = 0) => {
    // Phones get the cheaper standard material and softer reflections: with no bloom pass to absorb
    // them, full-strength highlights burn flat faces (the API above all) out to white.
    const look = { color: new THREE.Color('#3a3a48').lerp(color, Math.min(1, 0.18 + tint * 1.8)), metalness: 0.3 };
    const m = lite
      ? new THREE.MeshStandardMaterial({ ...look, roughness: 0.42, envMapIntensity: 0.9 })
      : new THREE.MeshPhysicalMaterial({ ...look, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 1.7 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u, { uRim: { value: color } });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCell;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${common}\nuniform vec3 uRim; varying vec3 vCell;
          float cell(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (cell(floor(vCell * 16.0) + 50.0) > uReveal * 1.02) discard;`)
        .replace('#include <opaque_fragment>', `
          float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
          outgoingLight += uRim * rim * (0.5 + 1.1 * uActive + 0.9 * uHover) + uRim * 0.04 * uActive;
          outgoingLight *= mix(1.0, 0.2, uDim * (1.0 - uActive));
          #include <opaque_fragment>`);
    };
    return m;
  };
  const glow = (power = 1, c: THREE.Color = color) => new THREE.ShaderMaterial({ vertexShader: bodyVert, fragmentShader: glowFrag, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, uColor: { value: c }, uPower: { value: power } } });
  const screen = (rows = 6, speed = 0.6) => new THREE.ShaderMaterial({ vertexShader: bodyVert, fragmentShader: screenFrag, transparent: true,
    uniforms: { ...u, uColor: { value: color }, uRows: { value: rows }, uSpeed: { value: speed } } });
  const dissolve = () => new THREE.ShaderMaterial({ vertexShader: bodyVert, fragmentShader: dissolveFrag, transparent: true,
    side: THREE.DoubleSide, uniforms: { ...u, uColor: { value: color } } });
  return { body, glow, screen, dissolve };
}

const WHITE = new THREE.Color('#ffffff');
const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

export function buildPart(id: string, color: THREE.Color, u: PartUniforms, lite = false): Part {
  const M = mats(color, u, lite), g = new THREE.Group();
  let tick: (t: number, full?: number) => void = () => {};
  switch (id) {
    case 'phone': {
      g.add(mesh(rbox(0.66, 1.25, 0.08, 0.09), M.body()));
      g.add(mesh(new THREE.PlaneGeometry(0.56, 1.1), M.screen(7, 0.5), 0, 0, 0.045));
      g.add(mesh(new THREE.CircleGeometry(0.025, 12), M.glow(1, WHITE), 0, 0.5, 0.05));
      g.rotation.set(-0.1, 0.35, 0.05);
      tick = (t) => { g.rotation.y = 0.35 + Math.sin(t * 0.6) * 0.18; };
      break;
    }
    case 'glass': {
      // A floating glass lens over coloured bars: the bars are what the glass bends.
      const bars = new THREE.Group();
      [-0.32, 0, 0.32].forEach((x, i) => bars.add(mesh(rbox(0.18, 0.7, 0.04, 0.05), M.glow(0.55, new THREE.Color(['#ff6a1f', '#b9a8ff', '#5fe0b0'][i])), x, 0, -0.18)));
      const lens = mesh(new THREE.CapsuleGeometry(0.24, 0.7, 6, 16), M.body(0.25));
      lens.rotation.z = Math.PI / 2;
      g.add(bars, lens);
      tick = (t) => { lens.position.x = Math.sin(t * 0.9) * 0.22; lens.scale.y = 1 + Math.sin(t * 1.8) * 0.04; };
      break;
    }
    case 'planner': {
      const checks: THREE.Mesh[] = [];
      [0, 1, 2].forEach((i) => {
        const card = mesh(rbox(0.95, 0.24, 0.05, 0.05), M.body(), 0, 0.32 - i * 0.32, -i * 0.04);
        const dot = mesh(new THREE.CircleGeometry(0.06, 16), M.glow(0.3), -0.34, 0.32 - i * 0.32, 0.03 - i * 0.04);
        const line = mesh(new THREE.PlaneGeometry(0.46, 0.05), M.glow(0.45, WHITE), 0.06, 0.32 - i * 0.32, 0.03 - i * 0.04);
        g.add(card, dot, line); checks.push(dot);
      });
      tick = (t) => { const k = Math.floor(t * 0.7) % 4; checks.forEach((c, i) => ((c.material as THREE.ShaderMaterial).uniforms.uPower.value = i < k ? 1.3 : 0.25)); };
      break;
    }
    case 'widget': {
      g.add(mesh(rbox(0.7, 0.7, 0.1, 0.16), M.body(0.15)));
      g.add(mesh(rbox(0.32, 0.3, 0.06, 0.08), M.body(), -0.08, 0.06, 0.07));
      g.add(mesh(new THREE.CircleGeometry(0.035, 10), M.glow(1, WHITE), -0.14, 0.07, 0.11), mesh(new THREE.CircleGeometry(0.035, 10), M.glow(1, WHITE), -0.02, 0.07, 0.11));
      g.add(mesh(new THREE.PlaneGeometry(0.42, 0.05), M.glow(0.6, WHITE), 0, -0.22, 0.06));
      tick = (t) => { g.rotation.y = Math.sin(t * 0.7) * 0.3; };
      break;
    }
    case 'web': {
      g.add(mesh(rbox(1.15, 0.78, 0.05, 0.05), M.body()));
      g.add(mesh(new THREE.PlaneGeometry(1.05, 0.1), M.glow(0.5), 0, 0.31, 0.03));
      [-0.44, -0.37, -0.3].forEach((x) => g.add(mesh(new THREE.CircleGeometry(0.022, 10), M.glow(1.2, WHITE), x, 0.31, 0.035)));
      g.add(mesh(new THREE.PlaneGeometry(1.0, 0.52), M.screen(5, 0.25), 0, -0.06, 0.03));
      break;
    }
    case 'console': {
      g.add(mesh(rbox(1.15, 0.74, 0.06, 0.05), M.body()));
      g.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.06), M.body(), 0, -0.5, -0.04), mesh(rbox(0.5, 0.05, 0.25, 0.02), M.body(), 0, -0.65, 0));
      const bars = [0, 1, 2, 3, 4, 5].map((i) => { const b = mesh(new THREE.BoxGeometry(0.11, 1, 0.02), M.glow(i === 5 ? 1.4 : 0.7, i === 5 ? color : WHITE), -0.38 + i * 0.15, -0.26, 0.04); g.add(b); return b; });
      tick = (t) => bars.forEach((b, i) => { const h = 0.12 + 0.36 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.1)); b.scale.y = h; b.position.y = -0.27 + h / 2; });
      break;
    }
    case 'cognito': {
      g.add(mesh(rbox(0.62, 0.5, 0.24, 0.07), M.body(0.1), 0, -0.12, 0));
      const shackle = mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 20, Math.PI), M.body(), 0, 0.13, 0);
      g.add(shackle, mesh(new THREE.CircleGeometry(0.05, 12), M.glow(1.3), 0, -0.1, 0.13));
      tick = (t) => { shackle.position.y = 0.13 + Math.max(0, Math.sin(t * 1.1)) * 0.1; };
      break;
    }
    case 'api': {
      g.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 6), M.body(0.1)));
      const ring = mesh(new THREE.TorusGeometry(0.66, 0.018, 6, 48), M.glow(0.9));
      ring.rotation.x = Math.PI / 2 - 0.35;
      const sats = [0, 1, 2].map(() => { const s = mesh(new THREE.SphereGeometry(0.055, 10, 10), M.glow(1.3, WHITE)); g.add(s); return s; });
      g.add(ring);
      g.rotation.x = 0.5;
      tick = (t) => sats.forEach((s, i) => { const a = t * 0.9 + i * 2.094; s.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66 * Math.sin(0.35) , Math.sin(a) * 0.66 * Math.cos(0.35) * -1); });
      break;
    }
    case 'realtime': {
      g.add(mesh(new THREE.SphereGeometry(0.17, 16, 16), M.body(0.3)));
      const rings = [0, 1, 2].map(() => { const r = mesh(new THREE.TorusGeometry(0.3, 0.014, 6, 40), M.glow(1)); g.add(r); return r; });
      tick = (t) => rings.forEach((r, i) => { const k = (t * 0.6 + i / 3) % 1; r.scale.setScalar(0.6 + k * 1.6); ((r.material as THREE.ShaderMaterial).uniforms.uPower.value = 1.2 * (1 - k)); });
      break;
    }
    case 'v': {
      // V, the Planner's companion: a dark body, an orange ear, eyes that blink.
      const body = mesh(rbox(0.66, 0.62, 0.42, 0.16), M.body(0));
      const ear = mesh(new THREE.ConeGeometry(0.14, 0.3, 3), M.glow(1.1), 0.22, 0.36, 0);
      ear.rotation.z = -0.7;
      const eyes = [-0.12, 0.08].map((x) => mesh(new THREE.CapsuleGeometry(0.035, 0.09, 4, 8), M.glow(1.6, WHITE), x, 0.02, 0.22));
      [-0.2, -0.14, -0.08].forEach((x) => g.add(mesh(new THREE.CircleGeometry(0.018, 8), M.glow(1.4), x, 0.22, 0.215)));
      const feet = [-0.18, 0.16].map((x) => mesh(rbox(0.14, 0.12, 0.2, 0.05), M.body(), x, -0.36, 0));
      g.add(body, ear, ...eyes, ...feet);
      tick = (t) => {
        const blink = (t % 3.6) < 0.12 ? 0.15 : 1;
        eyes.forEach((e) => { e.scale.y = blink; });
        g.position.y = Math.abs(Math.sin(t * 2)) * 0.06; g.rotation.y = Math.sin(t * 0.5) * 0.35;
      };
      break;
    }
    case 'queue': {
      g.add(mesh(rbox(1.4, 0.06, 0.34, 0.03), M.body(0.1), 0, -0.2, 0));
      const boxes = [0, 1, 2, 3].map(() => { const b = mesh(rbox(0.2, 0.2, 0.2, 0.04), M.body(0.35)); g.add(b); return b; });
      tick = (t) => boxes.forEach((b, i) => { const k = (t * 0.25 + i / 4) % 1; b.position.set(-0.65 + k * 1.3, -0.06, 0); b.scale.setScalar(Math.min(1, Math.min(k, 1 - k) * 8)); });
      break;
    }
    case 'media': {
      // One photo, redrawn in three sizes.
      const sizes = [[0.9, 0.62], [0.64, 0.44], [0.4, 0.28]];
      const frames = sizes.map(([w, h], i) => { const f = mesh(rbox(w, h, 0.04, 0.03), M.body(i === 0 ? 0.15 : 0.3), 0.18 * i - 0.18, -0.12 * i + 0.12, 0.12 * i); g.add(f); return f; });
      tick = (t) => frames.forEach((f, i) => { f.position.z = 0.12 * i + Math.sin(t * 1.2 + i) * 0.05; });
      break;
    }
    case 'moderation': {
      const s = new THREE.Shape();
      s.moveTo(0, 0.42); s.quadraticCurveTo(0.22, 0.34, 0.38, 0.36); s.lineTo(0.36, -0.02); s.quadraticCurveTo(0.3, -0.3, 0, -0.46);
      s.quadraticCurveTo(-0.3, -0.3, -0.36, -0.02); s.lineTo(-0.38, 0.36); s.quadraticCurveTo(-0.22, 0.34, 0, 0.42);
      const shield = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), M.body(0.2), 0, 0, -0.05);
      const tick1 = mesh(new THREE.BoxGeometry(0.1, 0.04, 0.02), M.glow(1.5, WHITE), -0.08, -0.04, 0.1); tick1.rotation.z = -0.8;
      const tick2 = mesh(new THREE.BoxGeometry(0.26, 0.04, 0.02), M.glow(1.5, WHITE), 0.05, 0.02, 0.1); tick2.rotation.z = 0.85;
      g.add(shield, tick1, tick2);
      tick = (t) => { g.rotation.y = Math.sin(t * 0.8) * 0.4; };
      break;
    }
    case 'push': {
      const pts = [[0.02, 0.4], [0.12, 0.36], [0.18, 0.25], [0.22, 0.05], [0.27, -0.12], [0.36, -0.2], [0.36, -0.24], [0, -0.24]].map(([x, y]) => new THREE.Vector2(x, y));
      const bell = new THREE.Group();
      bell.add(mesh(new THREE.LatheGeometry(pts, 20), M.body(0.15)), mesh(new THREE.SphereGeometry(0.07, 10, 10), M.glow(1.3), 0, -0.3, 0));
      bell.position.y = 0.05;
      const badge = mesh(new THREE.CircleGeometry(0.08, 14), M.glow(1.6, new THREE.Color('#ff6a1f')), 0.22, 0.3, 0.2);
      g.add(bell, badge);
      tick = (t) => { const k = t % 3; bell.rotation.z = k < 1 ? Math.sin(k * 18) * 0.35 * (1 - k) : 0; badge.scale.setScalar(k < 1 ? 1 + Math.sin(k * 10) * 0.2 : 1); };
      break;
    }
    case 'erasure': {
      g.add(mesh(rbox(0.58, 0.58, 0.58, 0.05), M.dissolve()));
      g.add(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshBasicMaterial({ visible: false })));
      tick = (t) => { g.rotation.set(t * 0.3, t * 0.45, 0); };
      break;
    }
    case 'db': {
      const discs = [0, 1, 2].map((i) => {
        const d = new THREE.Group();
        d.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 32), M.body(0.15)));
        const rim = mesh(new THREE.TorusGeometry(0.42, 0.012, 6, 48), M.glow(1)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.09;
        d.add(rim); d.position.y = 0.24 - i * 0.24; g.add(d); return d;
      });
      tick = (t) => discs.forEach((d, i) => { d.position.y = 0.24 - i * 0.24 + Math.sin(t * 1.4 + i * 0.8) * 0.02; });
      g.rotation.x = 0.25;
      break;
    }
    case 'storage': {
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.55, 28, 1, true), M.body(0.15)));
      const rim = mesh(new THREE.TorusGeometry(0.42, 0.014, 6, 48), M.glow(1)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.275;
      const photo = mesh(rbox(0.36, 0.26, 0.03, 0.02), M.glow(0.9, WHITE));
      g.add(rim, photo);
      g.rotation.x = 0.35;
      tick = (t, full = 1) => { photo.visible = full > 0.02; const k = (t * 0.45) % 1; photo.position.set(0, 0.7 - k * 0.8, 0); photo.rotation.z = k * 0.6; photo.scale.setScalar(Math.max(0.01, full) * (k > 0.85 ? (1 - k) / 0.15 : 1)); };
      break;
    }
    case 'cdn': {
      const globe = mesh(new THREE.IcosahedronGeometry(0.42, 2), Object.assign(M.glow(0.55), { wireframe: true }));
      const core = mesh(new THREE.SphereGeometry(0.4, 20, 20), M.body(0.05));
      const dots = [0, 1, 2].map(() => { const d = mesh(new THREE.SphereGeometry(0.045, 8, 8), M.glow(1.4, WHITE)); g.add(d); return d; });
      g.add(core, globe);
      tick = (t) => { globe.rotation.y = t * 0.3; dots.forEach((d, i) => { const a = t * (0.8 + i * 0.25) + i * 2; const tilt = i * 0.9; d.position.set(Math.cos(a) * 0.6, Math.sin(a) * 0.6 * Math.sin(tilt), Math.sin(a) * 0.6 * Math.cos(tilt)); }); };
      break;
    }
    case 'gemini': {
      const orb = mesh(new THREE.IcosahedronGeometry(0.36, 1), Object.assign(M.body(0.3), { flatShading: true }));
      const core = mesh(new THREE.SphereGeometry(0.2, 16, 16), M.glow(1));
      g.add(core, orb);
      tick = (t) => { orb.rotation.set(t * 0.4, t * 0.6, 0); core.scale.setScalar(1 + Math.sin(t * 2.2) * 0.15); };
      break;
    }
    case 'openai': {
      const lens = mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 32), M.body(0.2), -0.06, 0.08, 0);
      const glass = mesh(new THREE.CircleGeometry(0.22, 24), M.glow(0.35, WHITE), -0.06, 0.08, 0);
      const handle = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.36, 10), M.body(), 0.2, -0.2, 0); handle.rotation.z = 0.8;
      g.add(lens, glass, handle);
      tick = (t) => { g.position.x = Math.sin(t * 0.9) * 0.12; g.position.y = Math.cos(t * 1.3) * 0.06; };
      break;
    }
    case 'firebase': {
      g.add(mesh(new THREE.ConeGeometry(0.16, 0.8, 4), M.body(0.15), 0, -0.12, 0));
      g.add(mesh(new THREE.SphereGeometry(0.06, 10, 10), M.glow(1.5, WHITE), 0, 0.3, 0));
      const arcs = [0, 1].map(() => { const a = mesh(new THREE.TorusGeometry(0.22, 0.016, 6, 24, Math.PI * 0.7), M.glow(1)); a.rotation.z = Math.PI * 0.15; a.position.y = 0.3; g.add(a); return a; });
      tick = (t) => arcs.forEach((a, i) => { const k = (t * 0.7 + i * 0.5) % 1; a.scale.setScalar(0.6 + k * 1.5); ((a.material as THREE.ShaderMaterial).uniforms.uPower.value = 1.3 * (1 - k)); });
      break;
    }
    case 'posthog': {
      const parts = [[0, 1.2, '#ff6a1f'], [1.2, 2.3, '#b9a8ff'], [2.3, 3.4, '#5fe0b0'], [3.4, 6.28, '#ffffff']] as const;
      const ring = new THREE.Group();
      parts.forEach(([a, b, c], i) => { const s = mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 24, b - a - 0.06), i === 3 ? M.body(0.1) : M.glow(0.8, new THREE.Color(c))); s.rotation.z = a; ring.add(s); });
      g.add(ring);
      tick = (t) => { ring.rotation.z = t * 0.25; g.rotation.x = -0.35; };
      break;
    }
    default:
      g.add(mesh(rbox(1, 0.7, 0.2), M.body()));
  }
  // The blueprint: the real edges of every solid piece, shown only while the part is switching on.
  const ink = new THREE.LineBasicMaterial({ color: color.clone().multiplyScalar(1.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const solids: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) solids.push(o); });
  solids.forEach((o) => {
    let edges = new THREE.EdgesGeometry(o.geometry, 28);
    // Rounded boxes have no sharp edges to draw, so they get the outline of the box they fit in.
    if (!edges.attributes.position?.count) {
      o.geometry.computeBoundingBox();
      const box = o.geometry.boundingBox!, size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z).translate(mid.x, mid.y, mid.z));
    }
    o.add(new THREE.LineSegments(edges, ink));
  });
  return { obj: g, tick, ink };
}

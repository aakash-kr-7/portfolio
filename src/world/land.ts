import * as THREE from 'three';
import { ENV, paintable, shared, WALL } from './light';

/**
 * The building stands in the middle of a sundial, and it's the hand. Twelve hours stand along the back of a round stone
 * floor, and the shadow points at the one the page has reached: morning at the top, 6 in the evening at the end. The app
 * plans a day, so the page is one.
 *
 * The shadow isn't drawn from a shadow map. The building is close enough to a box, with a box for each phone on top, so
 * where the shadow falls is a few lines of arithmetic. It's sharp at its foot and soft at its tip, like a real one.
 */
export const HOURS = { first: 7, last: 18, step: 11.5 * Math.PI / 180 };
const RISE = 38 * Math.PI / 180;
/** Points the sun so the shadow falls on an hour. */
export function sunAt(hour: number): void { const a = (hour - 12) * HOURS.step, c = Math.cos(RISE); shared.uHour.value = hour; shared.uSun.value.set(-Math.sin(a) * c, Math.sin(RISE), Math.cos(a) * c); }

const COMMON = /* glsl */ `
  uniform vec3 uSun; uniform float uHour; const float FLOOR = -0.86;
  /** How much of one box is in the way, looking from p towards the sun. mid and half are from above, top is how high it goes. */
  float blocked(vec3 p, vec2 mid, vec2 half_, float low, float top, float soft) {
    vec2 l = normalize(uSun.xz), q = p.xz - mid; float rise = uSun.y / length(uSun.xz), s = -dot(q, l), d = abs(q.x * l.y - q.y * l.x), wide = abs(half_.x * l.y) + abs(half_.y * l.x), h = p.y + s * rise, w = 0.10 + max(s, 0.0) * soft;
    return smoothstep(wide + w, wide - w, d) * smoothstep(top + w, top - w, h) * smoothstep(low - w, low + w, h) * smoothstep(0.0, 0.6, s);
  }
  float sunlit(vec3 p) {
    float a = blocked(p, vec2(0.0), vec2(3.7, 2.15), -9.0, 40.1, 0.022); a = max(a, blocked(p, vec2(-1.75, -0.45), vec2(1.0, 0.12), 40.0, 44.6, 0.016)); a = max(a, blocked(p, vec2(1.55, -0.45), vec2(1.0, 0.12), 40.0, 44.6, 0.016));
    a = max(a, blocked(p, vec2(13.0, 0.0), vec2(2.5, 1.75), -9.0, 11.0, 0.022)); return 1.0 - a;
  }
  vec3 daylight(vec3 a, float sun, float sky, vec3 p) {
    float near = length(p - vec3(5.0, 6.0, 1.0)); vec3 day = a * (uKeyCol * sun * uW.x * 2.05 + uSkyCol * sky * uW.y * 1.02);
    return day + a * uNight * (vec3(0.05, 0.075, 0.15) * (0.45 + 0.55 * sun) * sky + uLampCol * uW.z * 0.075 * sky / (1.0 + near * near * 0.006));
  }
  /** The air between here and there takes the colour of the section you're reading. */
  vec3 air(vec3 c, vec3 p, float thick) {
    vec3 d = p - cameraPosition; float far = length(d); d /= far; vec3 mood = uRoom / max(dot(uRoom, vec3(0.3, 0.59, 0.11)), 0.02);
    c *= mix(vec3(1.0), mood, 0.42); float k = 1.0 - exp(-pow(max(far - 40.0, 0.0) * thick, 1.2)); return mix(c, room(vec3(d.x, 0.03, d.z)), min(k, 1.0));
  }`;
const PLAIN = 'varying vec2 vUv; varying vec3 vP, vN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';

/** The outlines of the hours, side by side, for the shadows they throw. */
function outlines(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), S = 128, g = c.getContext('2d')!; c.width = S * 12; c.height = S; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, S); g.fillStyle = '#fff'; g.font = '680 100px "Hubot Sans Variable", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  for (let i = 0; i < 12; i++) { const s = String((i + 6) % 12 + 1), m = g.measureText(s), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, pad = 14, k = S - pad * 2; g.save(); g.translate(i * S + pad, S - pad); g.scale(k / w, k / h); g.fillText(s, m.actualBoundingBoxLeft, -m.actualBoundingBoxDescent); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}

function stone(sky: THREE.Texture, scale: number, hours: Hour[]): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, tSky: { value: sky }, uLand: { value: scale }, tHour: { value: outlines() }, uAt: { value: hours.map(([x, y, turn, w]) => new THREE.Vector4(x, -y, turn, w)) }, uTall: { value: hours[0][4] } }, vertexShader: PLAIN,
    fragmentShader: /* glsl */ `${ENV}${COMMON} varying vec2 vUv; varying vec3 vP, vN; uniform sampler2D tSky, tHour; uniform float uLand, uTall; uniform vec4 uAt[12];
    float line(float d, float w) { float f = fwidth(d); return (1.0 - smoothstep(w - f, w + f, abs(d))) * min(1.0, w * 2.2 / max(f, 1e-4)); }
    void main() {
      vec3 v = normalize(cameraPosition - vP); vec2 q = vP.xz; float r = length(q), sky = texture2D(tSky, vUv).r, a = atan(q.x, -q.y); sky *= sky * uLand;
      // broad slabs in rings, quiet enough that the hours are what you see
      float ring = floor(r / 6.2), n = 8.0 * (ring + 1.0), turn = a / 6.2831853 + ring * 0.137, slab_ = floor(turn * n), s = fract(turn * n), joint = max(line(min(s, 1.0 - s) * 6.2831853 * r / n, 0.03), line(r - 6.2 * floor(r / 6.2 + 0.5), 0.03)), shade = fract(sin(ring * 91.7 + slab_ * 47.3) * 4375.85);
      vec3 c = uPal[0] * mix(vec3(0.845, 0.84, 0.825), vec3(0.905, 0.90, 0.885), shade); c *= 1.0 - 0.22 * joint;
      // a line of brass for every hour, a short one for every half
      float at = a / ${HOURS.step.toFixed(6)} + 5.0, h = floor(at + 0.5), off = (at - h) * ${HOURS.step.toFixed(6)} * r, on = step(-0.5, h) * step(h, 11.5), hot = on * exp(-pow((h + 7.0 - uHour) * 2.4, 2.0)) * (1.0 - smoothstep(0.4, 0.9, uNight)), brass = on * line(off, 0.075) * step(17.0, r) * step(r, 44.4);
      float half_ = floor(at) + 0.5; brass = max(brass, step(0.0, half_) * step(half_, 11.0) * line((at - half_) * ${HOURS.step.toFixed(6)} * r, 0.05) * step(41.6, r) * step(r, 44.4)); brass = max(brass, max(line(r - 44.5, 0.09), line(r - 57.6, 0.09))); brass = max(brass, line(r - 17.0, 0.09)); c = mix(c, BRASS * 0.66, brass);
      float sun = sunlit(vP);
      if (r > 40.0) for (int i = 0; i < 12; i++) { vec4 o = uAt[i]; vec2 t = vec2(cos(o.z), -sin(o.z)), f = vec2(sin(o.z), cos(o.z)); float g = dot(uSun.xz, f), k = dot(o.xy - q, f) / g; if (k <= 0.0) continue; vec3 p = vP + uSun * k; float u = dot(p.xz - o.xy, t) / o.w, y = (p.y - FLOOR) / uTall; if (abs(u) > 1.06 || y > 1.06) continue; sun *= 1.0 - textureLod(tHour, vec2((float(i) + 0.109 + (u * 0.5 + 0.5) * 0.782) / 12.0, 0.109 + y * 0.782), 0.5 + k * 0.16).r; }
      c = daylight(c, sun * 0.92, sky, vP) + room(reflect(-v, vec3(0.0, 1.0, 0.0))) * coat(v.y, 0.03) * 0.7 * sky; c = mix(c, uHot * (0.75 + 0.5 * uNight), hot * brass * step(17.2, r) * step(r, 44.2)); gl_FragColor = vec4(min(air(c, vP, 0.0024), vec3(9.0)), 1.0);
    }` });
}

/** The hours, and the edge of the floor. The hour the shadow is on lights up, by day: at night a sundial doesn't know. */
function hoursPaint(): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared }, vertexShader: 'attribute vec4 color; varying vec3 vP, vN, vB; void main() { vB = color.rgb; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${ENV}${COMMON} varying vec3 vP, vN, vB;
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float i = floor(vB.g * 32.0), up = 0.5 + 0.5 * n.y, now = i < 12.0 ? exp(-pow((i + 7.0 - uHour) * 2.4, 2.0)) * (1.0 - smoothstep(0.4, 0.9, uNight)) : 0.0; vec3 a = uPal[0] * 0.93;
      vec3 c = daylight(a, max(dot(n, uSun), 0.0) * 1.35 * sunlit(vP + n * 0.05), vB.b * (0.55 + 0.45 * up), vP) + a * (1.0 - up) * vB.b * uW.y * 0.36 + room(reflect(-v, n)) * coat(dot(n, v), 0.03) * 0.5;
      c = air(c * (1.0 - 0.55 * uNight), vP, 0.0024); c = mix(c, mix(air(uHot, vP, 0.0024), uHot, 0.72) * (0.86 + 0.34 * max(n.z, 0.0) + 0.5 * uNight), now); gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

/** Still water, out to where it turns into sky. */
function water(): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared }, vertexShader: PLAIN,
    fragmentShader: /* glsl */ `${ENV}${COMMON} varying vec2 vUv; varying vec3 vP, vN;
    void main() {
      vec3 v = cameraPosition - vP; float far = length(v), t = uTime; v /= far; vec2 p = vP.xz; float calm = 1.0 / (1.0 + far * 0.016), r = length(p);
      vec2 w = vec2(sin(p.x * 0.31 + p.y * 0.17 + t * 0.35) + 0.6 * sin(p.x * 0.73 - p.y * 0.41 - t * 0.5), sin(p.y * 0.37 - p.x * 0.13 - t * 0.3) + 0.6 * sin(p.y * 0.83 + p.x * 0.29 + t * 0.45)) * 0.016 * calm; w += normalize(p) * sin(r * 1.5 - t * 0.9) * 0.02 * exp(-(r - 63.0) * 0.10);
      vec3 n = normalize(vec3(w.x, 1.0, w.y)), rr = reflect(-v, n); rr.y = abs(rr.y); float f = 0.34 + 0.66 * pow(1.0 - max(dot(n, v), 0.0), 4.0), edge = smoothstep(63.0, 69.0, r);
      vec3 deep = uRoom * vec3(0.52, 0.74, 0.80) * (uW.x * 1.5 + uW.y * 0.7), c = mix(deep, room(rr), f) * (0.86 + 0.14 * edge); c += uKeyCol * pow(max(dot(rr, uSun), 0.0), 160.0) * uW.x * 2.0;
      gl_FragColor = vec4(min(air(c, vP, 0.0021), vec3(9.0)), 1.0);
    }` });
}

/** Where an hour stands, seen from above, how it's turned, half its width and its height. */
export type Hour = [number, number, number, number, number];
/** Everything outside. It's also what's behind the words once the building has faded away there. */
export class Land {
  readonly root = new THREE.Group();
  constructor(floor: THREE.Mesh, hours: THREE.Mesh, sky: THREE.Texture, scale: number, at: Hour[]) {
    floor.material = stone(sky, scale, at); hours.material = hoursPaint(); for (const m of [floor, hours]) { m.updateMatrixWorld(true); const w = m.matrixWorld.clone(); m.removeFromParent(); m.matrixAutoUpdate = false; m.matrix.copy(w); this.root.add(m); }
    const g = new THREE.RingGeometry(62.4, 860, 128, 24); g.rotateX(-Math.PI / 2); g.translate(0, -2.6, 0); this.root.add(new THREE.Mesh(g, water())); this.root.traverse((o) => { if (o !== hours) o.layers.enable(WALL); /* behind the words there's only stone, water and sky */ o.frustumCulled = false; }); sunAt(9);
  }
}

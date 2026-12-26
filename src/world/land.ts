import * as THREE from 'three';
import { ENV, paintable, shared, WALL } from './light';
import { DIM, ITEMS, Shade } from './shade';

/**
 * The building stands on a polished floor that curves up into one long wall, the way things are photographed. The light
 * comes from the front left, so its shadow runs back along the floor and up the wall, and there it's a phone: see shade.ts.
 *
 * None of it is a shadow map. The floor, the curve and the wall are treated as one strip of paper, x across and s from
 * the front to the top, and every shadow is a shape drawn on that paper: sharp at its foot and softer the further it gets.
 */
const BACK = 36, BEND = 13, FLOOR = -0.86, FOLD = BACK - BEND, UP = FOLD + BEND * Math.PI / 2;
/** Where the shadows stand on the wall: the middle, how high up the paper, and half their size. */
export const PHONE = { x: 26, s: 38.5, w: 10.4, h: 21.2 }, NOTE = { x: 44.5, s: 41.8, w: 4.9, h: 6.6 }, /** the same note, larger and closer, while MENO is what's being read */ NEAR = { x: 36.5, s: 30, w: 7.6, h: 10.2 };

const COMMON = /* glsl */ `
  uniform vec4 uPhone, uNote; uniform float uSoft;
  float box(vec2 p, vec2 b, float r) { r = min(r, min(b.x, b.y)); vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
  float ink(float d, float w) { return smoothstep(w, -w, d); }
  /** How far along the paper a point is. */
  float along(vec3 p) { if (p.y > ${(FLOOR + BEND).toFixed(3)}) return ${UP.toFixed(4)} + p.y - ${(FLOOR + BEND).toFixed(3)}; if (-p.z < ${FOLD.toFixed(1)}) return -p.z; return ${FOLD.toFixed(1)} + ${BEND.toFixed(1)} * atan(-p.z - ${FOLD.toFixed(1)}, ${(FLOOR + BEND).toFixed(3)} - p.y); }
  /** The part of a shadow on the floor: it leaves the foot of the building and widens on its way to the wall. */
  float trail(vec2 q, float x0, float w0, float s0, vec4 to) { float k = (q.y - s0) / (to.y - s0), c = mix(x0, to.x, k), w = mix(w0, to.z * 0.80, k * k * (3.0 - 2.0 * k)), soft = 0.12 + max(k, 0.0) * 1.1; return smoothstep(w + soft, w - soft, abs(q.x - c)) * smoothstep(-0.4, 0.4, q.y - s0) * smoothstep(to.y + 2.2, to.y + 0.8, q.y); }
  vec3 sunny(vec3 a, float sun, float sky) { return a * (uKeyCol * sun * uW.x * 2.05 + uSkyCol * sky * uW.y * 1.02); }`;

function paper(shade: Shade, sky: THREE.Texture, scale: number): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, uPhone: { value: new THREE.Vector4() }, uNote: { value: new THREE.Vector4() }, uSoft: { value: 1 }, uA: { value: shade.a }, uB: { value: shade.b }, uWake: { value: 1 }, uWrite: { value: 0 }, uPage: { value: 0 }, uBig: { value: 1 }, tSky: { value: sky }, uLand: { value: scale } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP, vN; void main() { vP = position; vN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `${ENV}${COMMON} varying vec3 vP, vN; uniform sampler2D tSky; uniform vec4 uA[${ITEMS}], uB[${ITEMS}]; uniform float uWake, uWrite, uPage, uBig, uLand;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + 1.0), f.x), f.y); }
    /** The colours of a building as the floor sees them: a band of its room for every storey, and marble between them. */
    vec3 bands(float y, int kind, float blur) {
      if (kind == 1) { float k = (y - 0.5) / 3.5, i = clamp(floor(k), 0.0, 2.0); vec3 c = i < 0.5 ? uPal[1] : i < 1.5 ? uPal[0] : uPal[9]; return mix(c * 0.62, uPal[0] * 0.95, smoothstep(0.10 + blur, 0.02, abs(fract(k + 0.04) - 0.04))); }
      int f = 0; for (int i = 1; i < 11; i++) if (y > uFloorY[i] - 0.3) f = i; int id = f == 0 ? 8 : f == 1 || f == 3 ? 3 : f == 2 ? 5 : f == 4 || f == 7 ? 2 : f == 5 ? 9 : f == 6 || f == 8 ? 1 : f == 9 ? 4 : 6;
      float edge = smoothstep(0.42 + blur, 0.1, abs(y - uFloorY[f] + 0.14)); return mix(mix(uPal[0] * 0.5, mix(uPal[id] * 0.62, uPal[0] * 0.95, edge), uShow[f]), uPal[0] * 0.55, min(blur * 0.5, 0.6));
    }
    float side_(vec3 p, vec3 r, vec3 b, out vec3 hit) { float t = (b.y - p.z) / r.z; hit = p + r * t; if (t < 0.0) return 0.0; float w = 0.03 + t * 0.045; return smoothstep(b.x * 0.0 + b.z + w, b.z - w, abs(hit.x - b.x)); }
    void main() {
      vec3 e = vP - cameraPosition; float far = length(e); vec3 v = -e / far; float s = along(vP); vec2 q = vec2(vP.x, s); float soft = uSoft;
      // the paper: plaster on the wall, polished stone on the floor
      float up = smoothstep(${(FOLD - 7).toFixed(1)}, ${(UP - 4).toFixed(1)}, s), fine = clamp(1.4 - far * 0.012, 0.0, 1.0), grain = 0.0; if (fine > 0.0) grain = ((vn(q * 0.9) - 0.5) + (vn(q * 5.0) - 0.5)) * 0.022 * fine; vec3 mood = uRoom / max(dot(uRoom, vec3(0.3, 0.59, 0.11)), 0.02), a;
      // a big soft light on the wall behind the building, and the room getting darker away from it
      vec2 g = (q - vec2(15.0, 44.0)) / vec2(56.0, 50.0); float pool = exp(-dot(g, g)), sun = 0.46 + 0.80 * pool, open = 1.0; a = mix(uRoom * 0.98, vec3(0.93, 0.90, 0.85), 0.16 + 0.50 * pool) * (0.96 + grain);
      if (abs(vP.x) < 56.0 && s < 30.0 && vP.z < 56.0) { float r = length(vP.xz), k = r / (r + 30.0) * 0.5 / (62.0 / 92.0) * 0.99; vec2 u = vec2(0.5) + vP.xz / max(r, 1e-4) * k; float o = texture2D(tSky, u).r; o *= o * uLand; open = mix(o, 1.0, smoothstep(24.0, 56.0, r)); }
      open *= 0.90 + 0.10 * smoothstep(0.0, 16.0, abs(s - ${((FOLD + UP) / 2).toFixed(2)}));   // a little less of the room gets into the curve
      // the shadow
      float dark = 0.0, light = 0.0, hot = 0.0, inside = 0.0; if (s > 1.5 && s < uPhone.y + 3.0) dark = trail(q, 0.0, 3.5, 2.1, uPhone) * uBig;
      if (uBig > 0.01 && abs(q.x - uPhone.x) < uPhone.z + 3.0 && s > uPhone.y - 3.0) { vec2 p = q - vec2(uPhone.x, uPhone.y + uPhone.w); float rise = clamp((p.y + uPhone.w) / (uPhone.w * 2.0), 0.0, 1.0), w = (0.16 + 0.34 * rise) * soft, body = box(p, uPhone.zw, 3.0);
        if (body < 3.0) {
          float on = ink(body, w); dark = max(dark, on * uBig); vec2 in_ = uPhone.zw - 0.62; float glass = ink(box(p, in_, 2.45), w); inside = glass * uBig;
          vec2 u = vec2(p.x + in_.x, in_.y - p.y) * 50.0 / in_.x; float one = in_.x / 50.0, wake = uWake; light = ${DIM.toFixed(2)} * mix(0.55, 1.0, wake);
          if (glass > 0.0) for (int i = 0; i < ${ITEMS}; i++) { vec4 A = uA[i], B = uB[i]; if (A.z * A.w < 0.02) continue; float k = ink(box(u - A.xy, A.zw, B.x) * one, w * 0.62) * wake * smoothstep(0.0, 1.5, min(A.z, A.w)); light = mix(light, B.y, k); hot = mix(hot, B.z, k); }
          light *= glass; hot *= glass;
        } }
      // the note next door, with a corner folded over
      float page = 0.0, lines = 0.0, spark = 0.0; if (uPage > 0.01 && abs(q.x - uNote.x) < uNote.z + 2.0 && abs(s - uNote.y - uNote.w) < uNote.w + 2.0) { vec2 p = q - vec2(uNote.x, uNote.y + uNote.w); float w = (0.14 + 0.10 * clamp(p.y / uNote.w * 0.5 + 0.5, 0.0, 1.0)) * soft, d = max(box(p, uNote.zw, 0.7), (p.x + p.y - (uNote.z + uNote.w - 2.5)) * 0.7071); page = ink(d, w);
        for (int i = 0; i < 6; i++) { float y = uNote.w - 2.9 - float(i) * 1.62, full = i == 0 ? 0.56 : i == 3 ? 0.74 : i == 5 ? 0.42 : 0.96, go = clamp(uWrite - float(i), 0.0, 1.0) * full, half_ = (uNote.z - 1.1) * go; if (go < 0.01) continue; float k = ink(box(p - vec2(-uNote.z + 1.1 + half_, y), vec2(half_, i == 0 ? 0.42 : 0.28), 0.28), w * 0.6); lines = max(lines, k); spark = max(spark, i == 3 ? k : 0.0); }
        float fold = max(max(uNote.z - 2.35 - p.x, uNote.w - 2.35 - p.y), (p.x + p.y - (uNote.z + uNote.w - 2.5)) * 0.7071); lines = max(lines, ink(fold, w * 0.6) * 0.55); }
      float dark2 = page * uPage; if (s > 1.0 && s < uNote.y + 3.0) dark2 = max(dark2, trail(q, 13.0, 2.4, 1.7, uNote) * uPage);
      float through = mix(1.0, light, dark); through = min(through, mix(1.0, lines, dark2)); hot = max(hot, spark * uPage);
      float held = max(dark, dark2) * (1.0 - through); vec3 beam = mix(a, uHot * 1.34, hot * 0.97), c = beam * uKeyCol * sun * through * uW.x * 2.05 + mix(a, uHot * 0.8, hot * 0.9) * mix(uSkyCol, mix(vec3(0.62, 0.74, 1.0), mood, 0.45), held * 0.75) * open * uW.y * 1.02 * mix(1.0, 0.86, held);
      c = mix(c, c * mood, 0.22 * (1.0 - hot));
      // at night the light is out, and what's left is the phone, shining
      float glow = uNight * (inside * (0.10 + 0.9 * light * light) + lines * page * uPage * 0.7); c += a * uNight * (vec3(0.032, 0.05, 0.11) * (0.30 + 0.70 * pool) * open + mix(vec3(0.42, 0.55, 0.95), uHot * 1.3, hot) * glow * 0.55);
      // what the lamps in the building throw on the floor round it
      { vec2 d = vP.xz - vec2(4.0, 0.0); c += a * uLampCol * uW.z * open * (0.012 + 0.10 * uNight) / (1.0 + dot(d, d) * 0.010) * (1.0 - up); }
      // the floor is polished: the buildings stand in it upside down, sharp where they touch it and lost a few storeys down
      float flat_ = 1.0 - smoothstep(0.0, 6.0, s - ${(FOLD - 6).toFixed(1)}); if (flat_ > 0.0 && vP.z > -3.0 && vP.x > -14.0 && vP.x < 26.0) {
        vec3 r = vec3(-v.x, v.y, -v.z), hit; float f = 0.10 + 0.70 * pow(1.0 - v.y, 5.0); vec3 m = vec3(0.0); float cover = 0.0;
        if (r.z < -0.01) { float k = side_(vP, r, vec3(0.0, 2.15, 3.7), hit); if (k > 0.0) { float t = length(hit - vP), z = k * smoothstep(-0.2, 0.3, hit.y) * smoothstep(40.6, 39.5, hit.y); m = bands(hit.y, 0, t * 0.05); cover = z * exp(-hit.y * 0.055); }
          k = side_(vP, r, vec3(13.0, 1.75, 2.5), hit); if (k * exp(-hit.y * 0.055) > cover && hit.y < 11.4) { m = bands(hit.y, 1, length(hit - vP) * 0.05); cover = k * smoothstep(-0.2, 0.3, hit.y) * smoothstep(11.4, 10.6, hit.y) * exp(-hit.y * 0.055); } }
        m *= uKeyCol * uW.x * 1.5 + uW.y * 0.7 + uLampCol * uNight * 0.55; c = mix(c, m, cover * f * 1.25 * flat_ * (0.5 + 0.5 * open)); }
      // far off to the sides it all runs into the colour of the section
      float off = smoothstep(60.0, 190.0, abs(vP.x)) + smoothstep(80.0, 220.0, vP.y); c = mix(c, uRoom * (uW.x * 1.9 + uW.y * 0.74) * 0.86, min(off, 1.0) * 0.8);
      gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

/** The floor, the curve and the wall, in one piece. */
function sheet(): THREE.BufferGeometry {
  const line: Array<[number, number]> = [[400, FLOOR], [60, FLOOR], [0, FLOOR], [-FOLD, FLOOR]]; for (let i = 1; i <= 28; i++) { const a = i / 28 * Math.PI / 2; line.push([-FOLD - BEND * Math.sin(a), FLOOR + BEND * (1 - Math.cos(a))]); } line.push([-BACK, 60], [-BACK, 420]);
  const p: number[] = [], ix: number[] = []; line.forEach(([z, y], i) => { p.push(-700, y, z, 700, y, z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}

/** Everything outside. It's also what's behind the words once the building has faded away there. */
export class Land {
  readonly root = new THREE.Group(); readonly shade = new Shade(); private u: Record<string, THREE.IUniform>; private wrote = 0; private wake = 0; private page = 0; private big = 1; private near = 0;
  /** where the light has pushed the shadow, sideways */ x = 0; /** how much of the note is there */ note = 1; /** and of the phone */ phone = 1; /** somebody's pointing at MENO */ busy = false;
  constructor(sky: THREE.Texture, scale: number) { const m = paper(this.shade, sky, scale); this.u = m.uniforms; const o = new THREE.Mesh(sheet(), m); o.frustumCulled = false; /* last, so it's only worked out where nothing stands in front of it */ o.renderOrder = 1; o.layers.enable(WALL); this.root.add(o); }
  /** Just over the phone, on the wall. */
  top(out: THREE.Vector3): THREE.Vector3 { return out.set(PHONE.x + this.x, PHONE.s - UP + BEND + FLOOR + PHONE.h * 2 + 0.9, -BACK); }
  step(dt: number, time: number): void {
    this.shade.step(dt); const ease = (a: number, b: number, k: number): number => a + (b - a) * (1 - Math.exp(-dt * k)), breeze = Math.sin(time * 0.23) * 0.22; this.wake = ease(this.wake, this.shade.wake, 3.2); this.page = ease(this.page, this.note, 3.2);
    /* it writes its lines, waits, and starts again */ this.wrote += dt * (this.busy ? 2.4 : 1.1); if (this.wrote > 12) this.wrote = 0; const u = this.u;
    u.uPhone.value.set(PHONE.x + this.x + breeze, PHONE.s, PHONE.w, PHONE.h); this.near = ease(this.near, this.busy ? 1 : 0, 2.4); this.big = ease(this.big, this.phone, 3.2); u.uBig.value = this.big; const n = this.near, m = (a: number, b: number): number => a + (b - a) * n; u.uNote.value.set(m(NOTE.x, NEAR.x) + this.x * 0.8 + breeze, m(NOTE.s, NEAR.s), m(NOTE.w, NEAR.w), m(NOTE.h, NEAR.h)); u.uWake.value = this.wake; u.uPage.value = this.page; u.uWrite.value = Math.min(6, this.wrote) * Math.min(1, (12 - this.wrote) * 2);
  }
}

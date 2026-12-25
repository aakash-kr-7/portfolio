import * as THREE from 'three';

/**
 * All the light in the scene. The bounce light was path traced once in Blender and kept in colour as three maps: the
 * key light, the sky and the night lamps. Steel, glass and enamel reflect pictures of the floor they're really on, bent
 * to where they really stand. Everything here is mixed live, so noon, night and new paint cost nothing.
 */
export const PAINT = ['cream', 'butter', 'sky', 'green', 'pink', 'wine', 'black', 'orange', 'slate', 'mint'] as const;
export const DAY_PAINT = ['#ece5d6', '#f0bf3c', '#9fc6dd', '#1c5244', '#f0a9b0', '#58202b', '#17181d', '#ff5416', '#33424a', '#a9d0bb'];
export const MAX_BALLS = 8;
/** Every floor from the ground up. Same heights as Z and H in build.py. MENO's four floors share the last slot. */
export const FLOORS = ['ship', 'cloud', 'live', 'db', 'queue', 'evals', 'v', 'seal', 'api', 'door', 'phone', 'meno'] as const;
export type FloorName = (typeof FLOORS)[number];
export const Y: Record<Exclude<FloorName, 'meno'>, number> = { ship: 0.5, cloud: 4.2, live: 7.7, db: 11.7, queue: 17.1, evals: 21.3, v: 25.0, seal: 28.7, api: 32.7, door: 36.4, phone: 40.1 };
export const FLOOR_Y = Object.values(Y), FLOOR_H = [3.24, 3.04, 3.54, 4.94, 3.74, 3.24, 3.24, 3.54, 3.24, 3.24, 9];
/** How bright the lamps are on each floor at full power: some floors are taller, or paler, than others. */
export const FULL = [0.95, 0.9, 0.95, 0.6, 1.1, 0.75, 0.82, 1.1, 0.9, 0.75, 1, 0.45];
/** MENO's tower: where it stands, how far apart its floors are, and its size. */
export const MENO = { x: 13, base: 0.5, pitch: 2.8, h: 2.39 };

/** What the camera can be asked to draw by itself: the empty room, and the glass that has to go on after everything else. */
export const WALL = 1, GLASS = 2;

export const shared = {
  uPal: { value: DAY_PAINT.map((c) => new THREE.Color(c)) }, uRoom: { value: new THREE.Color('#9fb9b4') }, uHot: { value: new THREE.Color('#ff5416') },
  uKeyCol: { value: new THREE.Color(1, 0.955, 0.88) }, uSkyCol: { value: new THREE.Color(0.86, 0.93, 1) }, uLampCol: { value: new THREE.Color(1, 0.74, 0.46) },
  /** how much key light, sky and lamplight */
  uW: { value: new THREE.Vector3(1, 0.5, 0) }, uNight: { value: 0 },
  /** the lamps on each floor, 0 to 1 */
  uOnF: { value: [...FULL] }, uFloorY: { value: FLOOR_Y }, uFloorH: { value: FLOOR_H },
  uBalls: { value: Array.from({ length: MAX_BALLS }, () => new THREE.Vector4(0, -99, 0, 0)) },
  tProbe: { value: null as THREE.DataArrayTexture | null }, uTime: { value: 0 },
  /** the picture behind the glass */
  tBack: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) }, uClear: { value: 1 },
  /** the towers upside down, for the polished floor, and how much of that to show */
  tMirror: { value: null as THREE.Texture | null }, uMirror: { value: 0 },
};

export const ENV = /* glsl */ `
precision highp sampler2DArray;
uniform vec3 uPal[10], uRoom, uHot, uKeyCol, uSkyCol, uLampCol, uW; uniform float uNight, uFloorY[11], uFloorH[11], uOnF[12], uTime; uniform sampler2DArray tProbe;
const vec3 KEY = vec3(-19.0, 34.0, 30.0); const vec2 KEYS = vec2(2.5, 13.0);
const vec3 STEEL = vec3(0.80, 0.82, 0.85), BRASS = vec3(0.93, 0.56, 0.20);
float spread = 0.0;
float sat(float x) { return clamp(x, 0.0, 1.0); }
int floorAt(vec3 p) { if (p.x > 8.6) return 11; int f = 0; for (int i = 1; i < 11; i++) if (p.y > uFloorY[i] - 0.3) f = i; return f; }
/** Nothing above it: the phones on top, and MENO's roof. */
bool roof(vec3 p, int f) { return f == 10 || (f == 11 && p.y > 11.4); }
float ground(vec3 p, int f) { return f == 11 ? 0.5 + 2.8 * clamp(floor((p.y - 0.2) / 2.8), 0.0, 3.0) : uFloorY[f]; }
float tall(int f) { return f == 11 ? 2.39 : uFloorH[f]; }
float fres(float nv, float f0) { return f0 + (1.0 - f0) * pow(1.0 - sat(nv), 5.0); }
/** Paint isn't a mirror: seen edge on it only gets part of the way there. All the way draws a bright line round everything. */
float coat(float nv, float f0) { return f0 + (0.42 - f0) * pow(1.0 - sat(nv), 5.0); }
/** Is the ceiling in the way? Every slab has the same outline, so this is exact and costs almost nothing. */
float under(vec3 p, vec3 d, int f, float soft) {
  if (roof(p, f) || d.y <= 0.001) return d.y <= 0.001 ? 0.0 : 1.0; float t = (ground(p, f) + tall(f) - p.y) / d.y; if (t < 0.0) return 1.0; vec2 q = abs(p.xz + d.xz * t - vec2(f == 11 ? 13.0 : 0.0, 0.0)) - (f == 11 ? vec2(2.4, 1.7) : vec2(3.7, 2.15)); return smoothstep(-soft, soft, max(q.x, q.y));
}
vec3 room(vec3 d) { return uRoom * mix(0.3, 1.02, smoothstep(-0.7, 0.75, d.y)) * (uW.x * 1.7 + uW.y * 0.7) + uRoom * uLampCol * uW.z * 0.004; }
/** What a shiny thing at p sees in the direction r. b is how blurred, 0 to 1. */
vec3 seen(vec3 p, vec3 r, float b, int f) {
  b = max(b, spread); vec3 d = r;
  if (f != 1 && !roof(p, f)) {   // bend the picture to where this thing really stands inside its floor
    float gy = ground(p, f), gh = tall(f), mx = f == 11 ? 13.0 : 0.0, hw = f == 11 ? 2.1 : 3.3; vec3 lo = vec3(mx - hw, gy, -1.5), hi = vec3(mx + hw, gy + gh, 9.0), c = vec3(mx, gy + gh * 0.5, 1.15), q = clamp(p, lo + 0.02, hi - 0.02), t = max((lo - q) / (r + 1e-5 * sign(r + 1e-9)), (hi - q) / (r + 1e-5 * sign(r + 1e-9)));
    d = normalize(q + r * min(t.x, min(t.y, t.z)) - c);
  }
  vec2 uv = vec2(0.5 + atan(d.x, -d.z) / 6.2831853, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.1415927); float lod = 0.4 + b * 6.5; float layer = float(f);
  vec4 a = textureLod(tProbe, vec3(uv, layer), lod), n = textureLod(tProbe, vec3(uv, layer + 12.0), lod); a.rgb *= a.rgb * 4.0; n.rgb *= n.rgb * 4.0;
  vec3 col = a.rgb * (1.0 - uNight) * (uW.x * 1.15 + uW.y * 1.1) + n.rgb * uNight * uW.z * 0.4 * uOnF[f] + room(r) * a.a;
  // the softbox itself, and a tall strip on the other side for the edges
  vec3 K = normalize(vec3(0.0, 22.0, 0.0) - KEY), kr = normalize(cross(vec3(0.0, 1.0, 0.0), K)), ku = cross(K, kr); float k = dot(r, K);
  if (k < -0.02) { float t = dot(KEY - p, K) / k; vec3 h = p + r * t - KEY; vec2 q = abs(vec2(dot(h, kr), dot(h, ku))) - KEYS, w = vec2(0.25 + b * 9.0); vec2 s = 1.0 - smoothstep(-w, w, q); col += uKeyCol * s.x * s.y * uW.x * 13.0 / (1.0 + b * 12.0) * a.a; }
  if (r.x > 0.05) { float t = (21.0 - p.x) / r.x; vec3 h = p + r * t; float w = 0.3 + b * 8.0; col += uSkyCol * (1.0 - smoothstep(1.0 - w, 1.0 + w, abs(h.z - 11.0))) * (1.0 - smoothstep(26.0, 28.0 + w, abs(h.y - 23.0))) * uW.y * 3.6 / (1.0 + b * 8.0) * a.a; }
  return col;
}
/** Light for things that move, which can't be baked. */
vec3 lit(vec3 p, vec3 n, int f) {
  vec3 l = normalize(KEY - p); float k = max(dot(n, l), 0.0) * under(p, l, f, 0.5);
  return uKeyCol * k * uW.x * 2.6 + seen(p, normalize(n + vec3(0.0, 0.05, 0.12)), 0.92, f) * 1.05 + uLampCol * uW.z * uOnF[f] * (0.25 + 0.5 * max(n.y, 0.0) + 0.3 * max(n.z, 0.0)) * (roof(p, f) ? 0.05 : 0.13);
}
vec3 paint(int i) { return i == 10 ? uRoom : i == 13 ? vec3(0.9) : uPal[clamp(i, 0, 9)]; }
`;

const NOISE = /* glsl */ `
    float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
`;
const VERT = /* glsl */ `
#ifdef TONE
attribute vec4 color; varying float vTone;
#endif
varying vec2 vUv; varying vec3 vP, vN, vO;
void main() { vUv = uv; vO = position;
  #ifdef TONE
  vTone = color.r;
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
/**
 * Every material leaves through here, with its brightness squeezed below 1. Smooth edges come from averaging the samples
 * inside a pixel, and a highlight nine times brighter than the paint beside it would win that average outright, which
 * leaves a staircase. Squeezed, both count. OPEN undoes it exactly, wherever the picture is read again.
 */
/** A thin rod far away squeezes the whole room into a pixel or two, so its reflection has to blur by that much, or it sparkles. */
const SPREAD = 'spread = clamp((log2(max(length(fwidth(normalize(vN))) * 110.0, 1.0)) - 0.4) / 6.5, 0.0, 0.8); ';
export const paintable = (o: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => new THREE.ShaderMaterial({ ...o, fragmentShader: `${o.fragmentShader!.replace('void main()', 'void shade()')}
void main() { ${o.fragmentShader!.includes('float spread') ? SPREAD : ''}shade(); vec3 q = max(gl_FragColor.rgb, vec3(0.0)); gl_FragColor.rgb = q / (1.0 + max(q.r, max(q.g, q.b))); }` });
export const OPEN = /* glsl */ `vec3 opened(vec3 q) { return q / max(1.0 - max(q.r, max(q.g, q.b)), 0.02); }`;
/** The same squeeze for a plain colour, like the one the picture is cleared to. */
export const squeeze = (c: THREE.Color): THREE.Color => c.multiplyScalar(1 / (1 + Math.max(c.r, c.g, c.b)));
const HEAD = 'varying vec2 vUv; varying vec3 vP, vN, vO;\n#ifdef TONE\nvarying float vTone;\n#endif\n';
export interface Maps { key: THREE.Texture; sky: THREE.Texture; lamp: THREE.Texture; scale: [number, number, number] }

/** Enamel: baked light under a clear, glossy coat. */
export function enamel(m: Maps, isRoom: boolean, balls: number): THREE.ShaderMaterial {
  return paintable({
    defines: { ...(isRoom ? { ROOM: 1 } : { TONE: 1 }), BALLS: balls }, vertexShader: VERT,
    uniforms: { ...shared, tKey: { value: m.key }, tSky: { value: m.sky }, tLamp: { value: m.lamp }, uEnc: { value: new THREE.Vector3(...m.scale) } },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tKey, tSky, tLamp; uniform vec3 uEnc; uniform vec4 uBalls[${MAX_BALLS}];
    #ifdef ROOM
    uniform sampler2D tMirror; uniform float uMirror; uniform vec2 uRes; ${OPEN}
    /** Light on the wall comes from the floors near that height, not from one floor, or dimming one would cut a stripe. */
    float near(vec3 p) { float a = 0.0, w = 0.0; for (int i = 0; i < 11; i++) { float d = p.y - uFloorY[i] - uFloorH[i] * 0.5, k = exp(-d * d * 0.05) + 1e-4; a += uOnF[i] * k; w += k; } return mix(a / w, uOnF[11], smoothstep(5.0, 11.0, p.x) * (1.0 - smoothstep(12.0, 18.0, p.y))); }
    #endif
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); int f = floorAt(vP);
      vec3 k = texture2D(tKey, vUv).rgb, s = texture2D(tSky, vUv).rgb, l = texture2D(tLamp, vUv).rgb; k *= k * uEnc.x; s *= s * uEnc.y; l *= l * uEnc.z;
      #if BALLS > 0
      float occ = 0.0, sh = 1.0; vec3 L = normalize(KEY - vP);
      for (int i = 0; i < BALLS; i++) { vec4 b = uBalls[i]; if (b.w <= 0.0) continue; vec3 d = b.xyz - vP; float q = dot(d, d); if (q > 16.0) continue;
        occ += sat(dot(n, d) / sqrt(q) * 0.7 + 0.3) * b.w * b.w / q; float t = dot(d, L); if (t > 0.0) { float h = sqrt(max(q - t * t, 0.0)); sh *= 1.0 - (1.0 - smoothstep(b.w * 0.55, b.w * 1.15 + t * 0.1, h)) * 0.85 / (1.0 + t * 0.2); } }
      k *= sh; s *= 1.0 - min(occ, 0.8); l *= 1.0 - min(occ, 0.8);
      #endif
      vec3 e = uKeyCol * k * uW.x + uSkyCol * s * uW.y + uLampCol * l * uW.z * uOnF[f];
      #ifdef TONE
      int id = int(vTone * 32.0); vec3 a = paint(id), r = reflect(-v, n); float nv = dot(n, v);
      float open = smoothstep(0.02, 0.5, max(s.r, max(s.g, s.b)));
      vec3 c = a * e + seen(vP, r, 0.13, f) * coat(nv, 0.045) * mix(0.35, 1.0, open);
      #else
      vec3 lamps = uLampCol * l * uW.z * near(vP), c = uRoom * (uKeyCol * k * uW.x + uSkyCol * s * uW.y + lamps) + lamps * uNight * vec3(0.20, 0.17, 0.15);
      // the floor is polished: it holds the towers upside down, sharp where they stand and softer the higher up they go
      if (uMirror > 0.01 && vP.y < 0.05) {
        vec2 a = abs(vP.xz) - vec2(3.9, 2.4), b = abs(vP.xz - vec2(13.0, 0.0)) - vec2(2.6, 1.9); float away = min(length(max(a, 0.0)), length(max(b, 0.0)));
        vec4 m = textureLod(tMirror, vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes, 0.4 + min(away * 0.22, 3.6));
        c = mix(c, opened(m.rgb / max(m.a, 0.001)), m.a * uMirror * mix(fres(dot(n, v), 0.07), min(1.0, fres(dot(n, v), 0.09) * 1.7), uNight) * exp(-away * 0.045));
      }
      #endif
      gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

/** Printed lettering. Only the face of each letter is drawn: its thin sides would catch the light and leave a ragged edge. */
export function ink(): THREE.ShaderMaterial {
  return paintable({ defines: { TONE: 1 }, vertexShader: VERT, uniforms: { ...shared }, fragmentShader: /* glsl */ `${ENV}${HEAD} void main() { vec3 n = normalize(vN); if (n.z < 0.5) discard; int f = floorAt(vP); int id = int(vTone * 32.0); vec3 l = lit(vP, n, f); gl_FragColor = vec4(min(id == 13 ? paint(id) * (l * 0.75 + 0.42) : paint(id) * l * 0.5, vec3(9.0)), 1.0); }` });
}

/** Steel, brass and painted parts that move, in one material: which one is written on each face. */
export function solid(fixed = -1, opts: { gloss?: number; dissolve?: boolean } = {}): THREE.ShaderMaterial {
  return paintable({
    defines: { ...(fixed < 0 ? { TONE: 1 } : {}), ID: fixed, ...(opts.dissolve ? { DISSOLVE: 1 } : {}) }, vertexShader: VERT, uniforms: { ...shared, uGloss: { value: opts.gloss ?? 0.1 }, uGone: { value: 0 } },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform float uGloss, uGone;
${NOISE}    void main() {
      #ifdef TONE
      int id = int(vTone * 32.0);
      #else
      int id = ID;
      #endif
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); float nv = dot(n, v); vec3 r = reflect(-v, n), glow = vec3(0.0);
      #ifdef DISSOLVE
      float g = n3(vO * 5.0) * 0.6 + n3(vO * 13.0) * 0.4; if (g < uGone * 1.1 - 0.05) discard; glow = uHot * 3.0 * smoothstep(uGone * 1.1 + 0.02, uGone * 1.1 - 0.05, g) * step(0.01, uGone);
      #endif
      vec3 c; if (id == 11 || id == 12) { vec3 t = id == 11 ? STEEL : BRASS; c = seen(vP, r, id == 11 ? 0.03 : 0.1, f) * mix(t, vec3(1.0), fres(nv, 0.0)) * 1.05 + t * lit(vP, n, f) * 0.1; }
      else c = paint(id) * lit(vP, n, f) + seen(vP, r, uGloss, f) * coat(nv, id == 6 ? 0.022 : 0.045);
      gl_FragColor = vec4(min(c + glow, vec3(9.0)), 1.0);
    }` });
}

/**
 * A brass rail that shows its use. Whatever rolls on it keeps the top of the rods bright; left alone, it tarnishes in
 * patches. uAge is how far that has gone, and everything behind uFront has just been run over. uv.x runs along the rail.
 */
export function worn(): THREE.ShaderMaterial {
  return paintable({ vertexShader: VERT, uniforms: { ...shared, uAge: { value: 0.5 }, uFront: { value: 0 } },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform float uAge, uFront;
${NOISE}
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); int f = floorAt(vP); float nv = dot(n, v);
      float grain = n3(vP * 3.2) * 0.7 + n3(vP * 13.0) * 0.3, age = uAge * smoothstep(uFront - 0.01, uFront + 0.05, vUv.x);
      float t = smoothstep(grain * 0.5, grain * 0.5 + 0.6, age * 1.15); t = max(t, 0.35 * (1.0 - smoothstep(-0.3, 0.6, n.y)) * step(0.001, uAge));
      vec3 bright = seen(vP, r, 0.06, f) * mix(BRASS, vec3(1.0), fres(nv, 0.0)) * 1.12 + BRASS * lit(vP, n, f) * 0.14;
      vec3 skin = mix(vec3(0.10, 0.058, 0.034), vec3(0.085, 0.105, 0.082), smoothstep(0.35, 0.9, n3(vP * 4.0 + 4.0))), dull = skin * lit(vP, n, f) * 1.25 + seen(vP, r, 0.6, f) * 0.05;
      gl_FragColor = vec4(min(mix(bright, dull, t), vec3(9.0)), 1.0);
    }` });
}

/** Real refraction: the picture behind, bent by the shape of the glass. On weaker machines it falls back to a clear film. */
export function glass(bend = 0.05, tint = '#ffffff', body = 0.0, mag = 0, pane = false): THREE.ShaderMaterial {
  return paintable({
    vertexShader: VERT, transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { ...shared, uBend: { value: bend }, uTint: { value: new THREE.Color(tint) }, uBody: { value: body }, uMag: { value: mag }, uMid: { value: new THREE.Vector2(0.5, 0.5) } }, defines: pane ? { PANE: 1 } : {},
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tBack; uniform vec2 uRes, uMid; uniform float uBend, uClear, uBody, uMag; uniform vec3 uTint; ${OPEN}
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); float nv = sat(dot(n, v)), F = fres(nv, 0.05), rim = pow(1.0 - nv, 3.0); vec3 r = reflect(-v, n), s = seen(vP, r, 0.02, f);
      #ifndef PANE
      if (uClear > 0.5) {
        vec2 uv = gl_FragCoord.xy / uRes, o = (viewMatrix * vec4(n, 0.0)).xy * uBend * (0.25 + 0.75 * (1.0 - nv)); o.x *= uRes.y / uRes.x; o += (uv - uMid) * uMag;
        vec3 b = vec3(opened(texture2D(tBack, uv - o * 0.96).rgb).r, opened(texture2D(tBack, uv - o).rgb).g, opened(texture2D(tBack, uv - o * 1.04).rgb).b);
        gl_FragColor = vec4(min(mix(b * mix(uTint, uTint * 0.72, rim) + uBody * lit(vP, n, f), s, F) + s * 0.03, vec3(9.0)), 1.0);
        return;
      }
      #endif
      gl_FragColor = vec4(s * F * 1.15 + uTint * rim * 0.2 * (uW.x + uW.y), F * 0.6 + rim * 0.2 + 0.02 + uBody);
    }` });
}

/** A lamp that can be switched, dimmed or coloured. */
export function lamp(color: string, on = 1): THREE.ShaderMaterial {
  return paintable({ uniforms: { uC: { value: new THREE.Color(color) }, uOn: { value: on } }, vertexShader: VERT,
    fragmentShader: 'uniform vec3 uC; uniform float uOn; varying vec3 vN; void main() { gl_FragColor = vec4(uC * (0.14 + uOn * 2.2) * (0.65 + 0.35 * abs(normalize(vN).z)), 1.0); }' });
}

/** A lit screen under glass. Two pictures, so one can fade into the other. */
export function screen(a: THREE.Texture, b: THREE.Texture): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, tA: { value: a }, tB: { value: b }, uMix: { value: 0 }, uOn: { value: 1 }, uSheen: { value: 1 }, uVideo: { value: (b as THREE.VideoTexture).isVideoTexture ? 1 : 0 } }, vertexShader: VERT, side: THREE.DoubleSide,
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tA, tB; uniform float uMix, uOn, uSheen, uVideo;
    void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) { gl_FragColor = vec4(vec3(0.02), 1.0); return; } vec3 b = texture2D(tB, vUv).rgb; if (uVideo > 0.5) b = mix(b / 12.92, pow((b + 0.055) / 1.055, vec3(2.4)), step(0.04045, b)); vec3 c = mix(texture2D(tA, vUv).rgb, b, uMix);
      gl_FragColor = vec4(c * uOn * mix(0.97, 0.8, uNight) + seen(vP, reflect(-v, n), 0.02, 10) * fres(dot(n, v), 0.035) * 0.55 * uSheen, 1.0); }` });
}

/** A printed thing: a photo, a label, a page. Lit like the room it's in. */
export function printed(map: THREE.Texture): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, tMap: { value: map }, uGone: { value: 0 }, uBad: { value: 0 }, uGlow: { value: 0 } }, vertexShader: VERT, transparent: true,
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tMap; uniform float uGone, uBad, uGlow; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); vec2 u = vUv; float bl = floor(u.y * 14.0) + floor(uTime * 9.0) * 7.0; u.x += uBad * (h(vec2(bl, 3.0)) - 0.5) * 0.3 * step(0.55, h(vec2(bl, 9.0))); vec4 t = texture2D(tMap, u); if (t.a < 0.5 || h(floor(vUv * 26.0)) < uGone) discard;
      t.rgb = mix(t.rgb, vec3(dot(t.rgb, vec3(0.3, 0.6, 0.1))) * vec3(1.5, 0.12, 0.08), uBad * 0.85);
      gl_FragColor = vec4(t.rgb * mix(lit(vP, n, f), vec3(1.0), uGlow) + seen(vP, reflect(-v, n), 0.2, f) * fres(dot(n, v), 0.03) * 0.5, 1.0); }` });
}

/** The balls. kind: 0 the message, 1 sealed in steel, 2 white, 3 bad. */
export function ballMaterial(): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared },
    vertexShader: 'attribute vec2 aKind; varying vec3 vP, vN, vO; varying vec2 vK; void main() { vK = aKind; vO = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${ENV} varying vec3 vP, vN, vO; varying vec2 vK;
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n), o = normalize(vO), c; int f = floorAt(vP), k = int(vK.x + 0.5); float nv = dot(n, v), seam = 1.0 - smoothstep(0.022, 0.05, abs(o.y));
      if (k == 1) { c = seen(vP, r, 0.025, f) * mix(STEEL, vec3(1.0), fres(nv, 0.0)) * 1.05; c = mix(c, uHot * (0.7 + vK.y * 3.0), seam); }
      else { vec3 a = k == 0 ? uHot : k == 2 ? vec3(0.84, 0.85, 0.87) : vec3(0.014, 0.012, 0.014); vec3 e = lit(vP, n, f); c = a * (e * 1.06 + 0.05 + vK.y) + seen(vP, r, 0.03, f) * fres(nv, 0.05); if (k == 3) c += vec3(1.0, 0.04, 0.02) * smoothstep(0.6, 0.66, abs(o.x * o.y * o.z) * 5.2) * 1.6; }
      gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

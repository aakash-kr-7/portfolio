import * as THREE from 'three';

/**
 * All the light in the scene. The bounce light was path traced once in Blender and kept in colour as three maps: the
 * key light, the sky and the night lamps. Steel, glass and enamel reflect pictures of the floor they're really on, bent
 * to where they really stand. Everything here is mixed live, so noon, night and new paint cost nothing.
 */
export const PAINT = ['cream', 'butter', 'sky', 'green', 'pink', 'wine', 'black', 'orange', 'slate', 'mint'] as const;
export const DAY_PAINT = ['#f4f0e8', '#f3c04a', '#a6cfe6', '#1d5a49', '#f4b3b6', '#641c30', '#17181d', '#ff5416', '#2f434e', '#b2dcc6'];
export const MAX_BALLS = 8;
/** Every floor from the ground up, which is the page's order backwards. Same heights as Z and H in build.py. MENO's floors share the last slot. */
export const FLOORS = ['cloud', 'ship', 'db', 'queue', 'seal', 'api', 'door', 'live', 'evals', 'v', 'phone', 'meno'] as const;
export type FloorName = (typeof FLOORS)[number];
export const Y: Record<Exclude<FloorName, 'meno'>, number> = { cloud: 0.5, ship: 4.0, db: 7.7, queue: 13.1, seal: 17.3, api: 21.3, door: 25.0, live: 28.7, evals: 32.7, v: 36.4, phone: 40.1 };
export const FLOOR_Y = Object.values(Y), FLOOR_H = [3.04, 3.24, 4.94, 3.74, 3.54, 3.24, 3.24, 3.54, 3.24, 3.24, 9];
/** How bright the lamps are on each floor at full power: some floors are taller, or paler, than others. */
export const FULL = [0.9, 0.95, 0.6, 1.1, 1.1, 0.9, 0.75, 0.95, 0.75, 0.82, 1, 0.62];
/** MENO's tower: where it stands, how far apart its floors are, and its size. */
export const MENO = { x: 13, base: 0.5, pitch: 3.5, h: 3.09, floors: 3 };

/** What the camera can be asked to draw by itself: the empty room, the glass that has to go on after everything else, and a finished picture of the empty room to put behind the building. */
export const WALL = 1, GLASS = 2, DROP = 3;

export const shared = {
  uPal: { value: DAY_PAINT.map((c) => new THREE.Color(c)) }, uRoom: { value: new THREE.Color('#9fb9b4') }, uHot: { value: new THREE.Color('#ff5416') },
  uKeyCol: { value: new THREE.Color(1, 0.955, 0.88) }, uSkyCol: { value: new THREE.Color(0.86, 0.93, 1) }, uLampCol: { value: new THREE.Color(1, 0.74, 0.46) },
  /** how much key light, sky and lamplight */
  uW: { value: new THREE.Vector3(1, 0.5, 0) }, uNight: { value: 0 },
  /** the lamps on each floor, 0 to 1 */
  uOnF: { value: [...FULL] }, /** how much of each floor is there: the ones nobody asked about fade into the sky */ uShow: { value: FULL.map(() => 1) },
  /** which floors are a matte model instead of enamel, brass and glass: 0 or 1 */ uMatt: { value: FULL.map(() => 0) },
  uBalls: { value: Array.from({ length: MAX_BALLS }, () => new THREE.Vector4(0, -99, 0, 0)) },
  /** the flash of something hitting something: where, on which floor, and its colour. See fx.ts */ uHitP: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, -99, 0, -1)) }, uHitC: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
  tProbe: { value: null as THREE.DataArrayTexture | null }, uTime: { value: 0 },
  /** how far the name on the roof is out of its frame: it goes down when something else needs the space */ uSign: { value: 1 },
  /** the picture behind the glass */
  tBack: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) }, uClear: { value: 1 },
};

/**
 * What every material needs to know about the light, sent to the graphics card once a frame instead of once for each of about
 * two hundred materials. The order and the types have to match the block at the top of ENV.
 */
const LIGHT = new THREE.UniformsGroup(); LIGHT.setName('Env');
const IN_LIGHT = ['uHitP', 'uHitC', 'uPal', 'uShow', 'uMatt', 'uOnF', 'uRoom', 'uHot', 'uKeyCol', 'uSkyCol', 'uLampCol', 'uW', 'uNight', 'uTime'] as const; for (const k of IN_LIGHT) LIGHT.add(shared[k] as THREE.Uniform);

export const ENV = /* glsl */ `
precision highp sampler2DArray;
layout(std140) uniform Env { vec4 uHitP[3]; vec3 uHitC[3], uPal[10]; float uShow[12], uMatt[12], uOnF[12]; vec3 uRoom, uHot, uKeyCol, uSkyCol, uLampCol, uW; float uNight, uTime; }; uniform sampler2DArray tProbe;
const float uFloorY[11] = float[11](${FLOOR_Y.map((y) => y.toFixed(4)).join()}), uFloorH[11] = float[11](${FLOOR_H.map((h) => h.toFixed(4)).join()});
const vec3 KEY = vec3(-21.0, 41.0, 28.0); const vec2 KEYS = vec2(2.5, 13.0);
const vec3 STEEL = vec3(0.80, 0.82, 0.85), BRASS = vec3(0.93, 0.56, 0.20);
float spread = 0.0;
float sat(float x) { return clamp(x, 0.0, 1.0); }
int floorAt(vec3 p) { if (p.x > 8.6) return 11; int f = 0; for (int i = 1; i < 11; i++) if (p.y > uFloorY[i] - 0.3) f = i; return f; }
/** Nothing above it: the phones on top, MENO's roof, and the steps down to the court. */
bool roof(vec3 p, int f) { return f == 10 || (f == 11 && p.y > 10.7) || p.y < 0.3; }
float ground(vec3 p, int f) { return f == 11 ? 0.5 + 3.5 * clamp(floor((p.y - 0.2) / 3.5), 0.0, 2.0) : uFloorY[f]; }
float tall(int f) { return f == 11 ? 3.09 : uFloorH[f]; }
float fres(float nv, float f0) { return f0 + (1.0 - f0) * pow(1.0 - sat(nv), 5.0); }
/** Paint isn't a mirror: seen edge on it only gets part of the way there. All the way draws a bright line round everything. */
float coat(float nv, float f0) { return f0 + (0.42 - f0) * pow(1.0 - sat(nv), 5.0); }
/** Is the ceiling in the way? Every slab has the same outline, so this is exact and costs almost nothing. */
float under(vec3 p, vec3 d, int f, float soft) {
  if (roof(p, f) || d.y <= 0.001) return d.y <= 0.001 ? 0.0 : 1.0; float t = (ground(p, f) + tall(f) - p.y) / d.y; if (t < 0.0) return 1.0; vec2 q = abs(p.xz + d.xz * t - vec2(f == 11 ? 13.0 : 0.0, 0.0)) - (f == 11 ? vec2(2.5, 1.75) : vec2(3.7, 2.15)); return smoothstep(-soft, soft, max(q.x, q.y));
}
/** The room everything stands in, as steel and glass see it: deeper overhead, pale at eye level, and what the floor sends back from below. */
vec3 room(vec3 d) {
  float up = smoothstep(-0.02, 0.46, d.y), low = smoothstep(-0.02, -0.3, d.y); vec3 deep = uRoom * mix(vec3(0.80, 0.93, 1.12), vec3(0.8, 0.85, 1.0), uNight), pale = mix(uRoom, vec3(1.0, 0.97, 0.93), 0.62 - 0.44 * uNight) * (1.24 - 0.12 * uNight), c = mix(pale, deep, up); c = mix(c, mix(uRoom, vec3(0.96, 0.94, 0.90), 0.5 - 0.3 * uNight) * 0.84, low * 0.85);
  return c * (uW.x * 1.7 + uW.y * 0.7) + uRoom * uLampCol * uW.z * 0.004;
}
/** Light from a hit, on the floor it happened on. */
vec3 hits(vec3 p, vec3 n, int f) { vec3 c = vec3(0.0); if (max(uHitP[0].w, max(uHitP[1].w, uHitP[2].w)) < -0.5) return c; for (int i = 0; i < 3; i++) { if (abs(uHitP[i].w - float(f)) > 0.5) continue; vec3 d = uHitP[i].xyz + vec3(0.0, 0.25, 0.25) - p; float q = dot(d, d); c += uHitC[i] * (0.18 + 0.82 * max(dot(n, d) / sqrt(q + 0.01), 0.0)) / (1.0 + q * 1.5); } return c; }
/** What a shiny thing at p sees in the direction r. b is how blurred, 0 to 1. */
vec3 seen(vec3 p, vec3 r, float b, int f) {
  b = max(b, spread); vec3 d = r;
  if (f != 0 && !roof(p, f)) {   // bend the picture to where this thing really stands inside its floor
    float gy = ground(p, f), gh = tall(f), mx = f == 11 ? 13.0 : 0.0, hw = f == 11 ? 2.2 : 3.3; vec3 lo = vec3(mx - hw, gy, -1.5), hi = vec3(mx + hw, gy + gh, 9.0), c = vec3(mx, gy + gh * 0.5, 1.15), q = clamp(p, lo + 0.02, hi - 0.02), t = max((lo - q) / (r + 1e-5 * sign(r + 1e-9)), (hi - q) / (r + 1e-5 * sign(r + 1e-9)));
    d = normalize(q + r * min(t.x, min(t.y, t.z)) - c);
  }
  vec2 uv = vec2(0.5 + atan(d.x, -d.z) / 6.2831853, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.1415927); float lod = 0.4 + b * 6.5; float layer = float(f);
  vec4 a = textureLod(tProbe, vec3(uv, layer), lod), n = uNight > 0.0 ? textureLod(tProbe, vec3(uv, layer + 12.0), lod) : vec4(0.0); a.rgb *= a.rgb * 4.0; n.rgb *= n.rgb * 4.0;
  vec3 col = a.rgb * (1.0 - uNight) * (uW.x * 1.15 + uW.y * 1.1) + n.rgb * uNight * uW.z * 0.4 * uOnF[f] + room(r) * a.a * 0.80;
  // the softbox itself, and a tall strip on the other side for the edges
  vec3 K = normalize(vec3(0.0, 22.0, 0.0) - KEY), kr = normalize(cross(vec3(0.0, 1.0, 0.0), K)), ku = cross(K, kr); float k = dot(r, K);
  if (k < -0.02) { float t = dot(KEY - p, K) / k; vec3 h = p + r * t - KEY; vec2 q = abs(vec2(dot(h, kr), dot(h, ku))) - KEYS, w = vec2(0.25 + b * 9.0); vec2 s = 1.0 - smoothstep(-w, w, q); col += uKeyCol * s.x * s.y * uW.x * 13.0 / (1.0 + b * 12.0) * a.a; }
  if (r.x > 0.05) { float t = (21.0 - p.x) / r.x; vec3 h = p + r * t; float w = 0.3 + b * 8.0; col += uSkyCol * (1.0 - smoothstep(1.0 - w, 1.0 + w, abs(h.z - 11.0))) * (1.0 - smoothstep(26.0, 28.0 + w, abs(h.y - 23.0))) * uW.y * 3.6 / (1.0 + b * 8.0) * a.a; }
  return col;
}
/** A room gets darker towards its back wall and up under its ceiling. That's what gives a floor its depth, and lets what's lit in it glow. */
float inside(vec3 p, int f) { if (roof(p, f) || f == 0) return 1.0; float back = smoothstep(2.2, -1.45, p.z), up = smoothstep(0.45, 1.0, (p.y - ground(p, f)) / tall(f)); return (1.0 - 0.24 * back) * (1.0 - 0.18 * up * (0.3 + 0.7 * back)); }
/**
 * The matte look: an architect's model in card and paint. Nothing in it mirrors anything, so there's no picture of the room to
 * look up, only soft light from the front left, light coming down from above, and a little of the floor's own colour from below.
 */
vec3 soft(vec3 p, vec3 n, int f) {
  vec3 l = normalize(KEY - p); float k = sat(dot(n, l) * 0.75 + 0.25), up = n.y * 0.5 + 0.5, deep = inside(p, f); vec3 air = mix(uRoom, vec3(1.0, 0.97, 0.93), 0.62);
  return (uKeyCol * k * k * under(p, l, f, 2.6) * uW.x * 1.7 + air * (uW.x * 0.85 + uW.y * 1.05) * mix(0.42, 1.0, up) * (0.72 + 0.28 * n.z)) * deep + uLampCol * uW.z * uOnF[f] * (0.17 + 0.05 * n.z) * (roof(p, f) ? 0.1 : 1.0) + hits(p, n, f);
}
/** Paint in shade goes deeper into its own colour, the way gouache does. Grey shade is what makes a model look like a computer made it. */
vec3 gouache(vec3 a, vec3 e) { float l = dot(e, vec3(0.3, 0.59, 0.11)), m = max(a.r, max(a.g, a.b)) + 1e-3; vec3 own = a * mix(vec3(1.0), a / m, 0.85); return mix(own * 1.08, a, smoothstep(0.12, 0.85, l)) * e; }
/** Steel and brass, as somebody with a brush would paint them. */
vec3 metal(int id) { return id == 11 ? vec3(0.66, 0.68, 0.69) : vec3(0.80, 0.47, 0.13); }
/** Light for things that move, which can't be baked. */
vec3 lit(vec3 p, vec3 n, int f) {
  vec3 c; if (uMatt[f] > 0.5) c = soft(p, n, f); else { vec3 l = normalize(KEY - p); float k = max(dot(n, l), 0.0) * under(p, l, f, 0.5);
  c = (uKeyCol * k * uW.x * 2.6 + seen(p, normalize(n + vec3(0.0, 0.05, 0.12)), 0.92, f) * 1.05) * (0.45 + 0.55 * inside(p, f)) + uLampCol * uW.z * uOnF[f] * (0.25 + 0.5 * max(n.y, 0.0) + 0.3 * max(n.z, 0.0)) * (roof(p, f) ? 0.05 : 0.13) + hits(p, n, f); }
  return c;
}
/** What stands on the floor beside the buildings belongs to no storey. */
vec3 faded(vec3 c, int f, vec3 p) { float k = p.y < 0.2 || (p.y < 4.0 && (p.x < -4.9 || (p.x > 4.9 && p.x < 8.2) || p.x > 16.7)) ? 1.0 : uShow[f]; return mix(uRoom * (uW.x * 1.7 + uW.y * 0.7) * 1.06 + c * 0.10, c, k); }
vec3 paint(int i) { return i == 10 ? uRoom : i == 13 ? vec3(0.9) : uPal[clamp(i, 0, 9)]; }
`;

export const NOISE = /* glsl */ `
    float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
`;
const VERT = /* glsl */ `
#ifdef TONE
attribute vec4 color; varying float vTone;
#endif
varying vec2 vUv; varying vec3 vP, vN, vO;
#ifdef CAP
uniform vec2 uCap;
#endif
void main() { vUv = uv; vO = position; vec3 at = position;
  #ifdef CAP   // a round drop pulled out into a capsule: the ends stay round however long it gets
  at.xy *= min(uCap.x, uCap.y); at.xy += sign(position.xy) * max(uCap - uCap.yx, 0.0) * 0.5;
  #endif
  #ifdef TONE
  vTone = color.r;
  #endif
  vec4 w = modelMatrix * vec4(at, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
/**
 * Every material leaves through here, with its brightness squeezed below 1. Smooth edges come from averaging the samples
 * inside a pixel, and a highlight nine times brighter than the paint beside it would win that average outright, which
 * leaves a staircase. Squeezed, both count. OPEN undoes it exactly, wherever the picture is read again.
 */
/** A thin rod far away squeezes the whole room into a pixel or two, so its reflection has to blur by that much, or it sparkles. */
const SPREAD = 'spread = clamp((log2(max(length(fwidth(normalize(vN))) * 110.0, 1.0)) - 0.4) / 6.5, 0.0, 0.8); ';
export const paintable = (o: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => { const m = new THREE.ShaderMaterial({ ...o, fragmentShader: `${o.fragmentShader!.replace('void main()', 'void shade()')}
void main() { ${o.fragmentShader!.includes('float spread') ? SPREAD : ''}shade(); vec3 q = max(gl_FragColor.rgb, vec3(0.0)); gl_FragColor.rgb = q / (1.0 + max(q.r, max(q.g, q.b))); }` }); if (o.fragmentShader!.includes('uniform Env')) { m.uniformsGroups = [LIGHT]; /* or three.js would go on sending them one by one as well */ for (const k of IN_LIGHT) delete m.uniforms[k]; } return m; };
export const OPEN = /* glsl */ `vec3 opened(vec3 q) { return q / max(1.0 - max(q.r, max(q.g, q.b)), 0.02); }`;
/** The same squeeze for a plain colour, like the one the picture is cleared to. */
export const squeeze = (c: THREE.Color): THREE.Color => c.multiplyScalar(1 / (1 + Math.max(c.r, c.g, c.b)));
const HEAD = 'varying vec2 vUv; varying vec3 vP, vN, vO;\n#ifdef TONE\nvarying float vTone;\n#endif\n';
export interface Maps { key: THREE.Texture; sky: THREE.Texture; lamp: THREE.Texture; scale: [number, number, number] }

/** Only how far away the marble is. It goes first, so the costly shader below only runs for the marble that ends up in the picture. */
export const outline = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', defines: { TONE: 1 }, colorWrite: false });

/** Enamel: baked light under a clear, glossy coat. */
export function enamel(m: Maps, balls: number): THREE.ShaderMaterial {
  return paintable({
    defines: { TONE: 1, BALLS: balls }, vertexShader: VERT,
    uniforms: { ...shared, tKey: { value: m.key }, tSky: { value: m.sky }, tLamp: { value: m.lamp }, uEnc: { value: new THREE.Vector3(...m.scale) } },
    fragmentShader: /* glsl */ `${ENV}${HEAD}${NOISE} uniform sampler2D tKey, tSky, tLamp; uniform vec3 uEnc; uniform vec4 uBalls[${MAX_BALLS}];
    /** White marble: a slow, folded noise makes the veins, and they thin out before they'd be finer than a pixel. */
    float vein(vec3 p) { p = p * 0.55 + vec3(0.0, p.x * 0.25, 0.0); float far = clamp(fwidth(p.x) * 26.0 + fwidth(p.y) * 26.0, 0.0, 1.0); if (far >= 1.0) return 0.0; float a = n3(p * 1.1), b = n3(p * 2.7 + 7.0), w = abs(n3(p * 0.8 + a * 2.2 + b * 0.7) - 0.5); return (smoothstep(0.045, 0.0, w) * 0.62 + smoothstep(0.16, 0.0, w) * 0.30) * (0.35 + 0.65 * b) * (1.0 - far); }
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); int f = floorAt(vP);
      vec3 k = texture2D(tKey, vUv).rgb, s = texture2D(tSky, vUv).rgb, l = texture2D(tLamp, vUv).rgb; k *= k * uEnc.x; s *= s * uEnc.y; l *= l * uEnc.z;
      #if BALLS > 0
      float occ = 0.0; vec3 sh = vec3(1.0), gather = vec3(0.0), L = normalize(KEY - vP);
      for (int i = 0; i < BALLS; i++) { vec4 b = uBalls[i]; if (b.w <= 0.0) continue; float kind = floor(b.w * 0.1); b.w -= kind * 10.0; vec3 d = b.xyz - vP; float q = dot(d, d); if (q > 16.0) continue;
        vec3 thru = kind < 0.5 ? vec3(0.0) : kind < 1.5 ? uHot : uPal[4];   // steel blocks the light, glass colours it and gathers it to a bright spot
        float o = sat(dot(n, d) / sqrt(q) * 0.7 + 0.3) * b.w * b.w / q; occ += o * (kind < 0.5 ? 1.0 : 0.6); gather += thru * o * 0.5 * step(0.5, kind);
        float t = dot(d, L); if (t > 0.0) { float h = sqrt(max(q - t * t, 0.0)), dark = (1.0 - smoothstep(b.w * 0.55, b.w * 1.15 + t * 0.1, h)) * 0.85 / (1.0 + t * 0.2); sh *= 1.0 - dark * (1.0 - thru * 0.55); gather += thru * step(0.5, kind) * (1.0 - smoothstep(0.0, b.w * 0.5 + t * 0.04, h)) * k * uW.x * 1.5 / (1.0 + t * 0.7); } }
      k *= sh; k += gather * 0.35; s *= 1.0 - min(occ, 0.8); s += gather * 0.25; l *= 1.0 - min(occ, 0.8);
      #endif
      float deep = inside(vP, f); vec3 e = (uKeyCol * k * uW.x + uSkyCol * s * uW.y) * deep + uLampCol * l * uW.z * uOnF[f] + hits(vP, n, f);
      int id = int(vTone * 32.0);
      if (uMatt[f] > 0.5) { vec3 a = paint(id); if (id == 0) a *= vec3(0.985, 0.965, 0.94); /* with no shine to show the shape, the baked shade has to: corners go a little deeper, open faces a little lighter */ e *= mix(0.70, 1.07, smoothstep(0.03, 0.62, dot(s, vec3(0.333)))); gl_FragColor = vec4(min(faded(gouache(a, e), f, vP), vec3(9.0)), 1.0); return; }
      vec3 a = paint(id), r = reflect(-v, n); float nv = dot(n, v), gloss = 0.13, stone = id == 0 ? 1.0 : 0.0;
      if (id == 0) { a *= mix(vec3(1.0), vec3(0.70, 0.71, 0.74), vein(vP)); gloss = 0.055; }
      float open = smoothstep(0.02, 0.5, max(s.r, max(s.g, s.b)));
      vec3 c = a * e + seen(vP, r, gloss, f) * coat(nv, 0.045 + 0.012 * stone) * mix(0.35, 1.0, open) * deep; c = faded(c, f, vP);
      gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

/** Printed lettering. Only the face of each letter is drawn: its thin sides would catch the light and leave a ragged edge. */
export function ink(): THREE.ShaderMaterial {
  return paintable({ defines: { TONE: 1 }, vertexShader: VERT, uniforms: { ...shared }, fragmentShader: /* glsl */ `${ENV}${HEAD} void main() { vec3 n = normalize(vN); if (n.z < 0.5) discard; int f = floorAt(vP); int id = int(vTone * 32.0); vec3 l = lit(vP, n, f); gl_FragColor = vec4(min(id == 13 ? paint(id) * (l * 0.75 + 0.42) : paint(id) * l * 0.5, vec3(9.0)), 1.0); }` });
}

/** Steel, brass and painted parts that move, in one material: which one is written on each face. */
export function solid(fixed = -1, opts: { gloss?: number; /** keeps its shine on a matte floor */ shine?: boolean } = {}): THREE.ShaderMaterial {
  return paintable({
    defines: { ...(fixed < 0 ? { TONE: 1 } : {}), ...(opts.shine ? { SHINE: 1 } : {}), ID: fixed }, vertexShader: VERT, uniforms: { ...shared, uGloss: { value: opts.gloss ?? 0.1 } },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform float uGloss, uSign;
    void main() {
      if (vP.z < -1.44 && vP.x < 8.0 && vP.y > 41.15 + 5.0 * uSign) discard;
      #ifdef TONE
      int id = int(vTone * 32.0);
      #else
      int id = ID;
      #endif
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); float nv = dot(n, v); vec3 r = reflect(-v, n);
      #ifdef SHINE   // V is glazed: with everything round it matte, the light on it is the only highlight in the room
      if (uMatt[f] > 0.5) { vec3 g = seen(vP, r, 0.10, f); float rim = pow(1.0 - sat(nv), 3.0); gl_FragColor = vec4(min(faded(paint(id) * soft(vP, n, f) * (id == 6 ? 0.7 : 1.0) + g * (0.026 + 0.42 * rim), f, vP), vec3(9.0)), 1.0); return; }
      #else
      if (uMatt[f] > 0.5) { gl_FragColor = vec4(min(faded(gouache(id == 11 || id == 12 ? metal(id) : paint(id), soft(vP, n, f)), f, vP), vec3(9.0)), 1.0); return; }
      #endif
      vec3 c; if (id == 11 || id == 12) { vec3 t = id == 11 ? STEEL : BRASS; c = seen(vP, r, id == 11 ? 0.03 : 0.1, f) * mix(t, vec3(1.0), fres(nv, 0.0)) * 1.05 + t * lit(vP, n, f) * 0.1; /* from across the room a thin line of metal is one flat colour. Its real reflection would only flicker */ c = mix(c, t * (uKeyCol * uW.x * 1.15 + uSkyCol * uW.y * 0.75 + uLampCol * uNight * 0.22), smoothstep(0.42, 0.8, spread) * 0.8); }
      else c = paint(id) * lit(vP, n, f) + seen(vP, r, uGloss, f) * coat(nv, id == 6 ? 0.022 : 0.045);
      gl_FragColor = vec4(min(faded(c, f, vP), vec3(9.0)), 1.0);
    }` });
}

/**
 * A brass rail that shows its use. Whatever rolls on it keeps the top of the rods bright; left alone, it tarnishes in
 * patches. uAge is how far that has gone, and everything behind uFront has just been run over. uv.x runs along the rail,
 * and uLen is how much of it is out.
 */
export function worn(): THREE.ShaderMaterial {
  return paintable({ vertexShader: VERT, uniforms: { ...shared, uAge: { value: 0.5 }, uFront: { value: 0 }, uLen: { value: 1 } },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform float uAge, uFront, uLen;
${NOISE}
    void main() {
      if (vUv.x > uLen) discard;
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); int f = floorAt(vP); float nv = dot(n, v);
      float grain = n3(vP * 3.2) * 0.7 + n3(vP * 13.0) * 0.3, age = uAge * smoothstep(uFront - 0.01, uFront + 0.05, vUv.x);
      float t = smoothstep(grain * 0.5, grain * 0.5 + 0.6, age * 1.15); t = max(t, 0.35 * (1.0 - smoothstep(-0.3, 0.6, n.y)) * step(0.001, uAge));
      vec3 bright = seen(vP, r, 0.06, f) * mix(BRASS, vec3(1.0), fres(nv, 0.0)) * 1.12 + BRASS * lit(vP, n, f) * 0.14;
      vec3 skin = mix(vec3(0.10, 0.058, 0.034), vec3(0.085, 0.105, 0.082), smoothstep(0.35, 0.9, n3(vP * 4.0 + 4.0))), dull = skin * lit(vP, n, f) * 1.25 + seen(vP, r, 0.6, f) * 0.05;
      gl_FragColor = vec4(min(mix(bright, dull, t), vec3(9.0)), 1.0);
    }` });
}

/** Real refraction: the picture behind, bent by the shape of the glass. On weaker machines it falls back to a clear film. */
export function glass(bend = 0.05, tint = '#ffffff', body = 0.0, mag = 0, pane = false, frost = 0, cap = false): THREE.ShaderMaterial {
  return paintable({
    vertexShader: VERT, transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { ...shared, uBend: { value: bend }, uTint: { value: new THREE.Color(tint) }, uBody: { value: body }, uMag: { value: mag }, uMid: { value: new THREE.Vector2(0.5, 0.5) }, uFrost: { value: frost }, uCap: { value: new THREE.Vector2(1, 1) } }, defines: { ...(pane ? { PANE: 1 } : {}), ...(cap ? { CAP: 1 } : {}) },
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tBack; uniform vec2 uRes, uMid; uniform float uBend, uClear, uBody, uMag, uFrost; uniform vec3 uTint; ${OPEN}
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); float nv = sat(dot(n, v)), F = fres(nv, 0.05), rim = pow(1.0 - nv, 3.0); vec3 r = reflect(-v, n);
      if (uMatt[f] > 0.5) { vec3 e = soft(vP, n, f); float a = min(0.17 + 0.42 * pow(1.0 - nv, 1.4) + uBody * 1.3, 0.92); gl_FragColor = vec4(uTint * (e * 0.8 + 0.22 * (uW.x + uW.y)) * a, a); return; }   // tracing paper: you see through it, and it keeps its shape
      vec3 s = seen(vP, r, 0.02, f);
      #ifndef PANE
      if (uClear > 0.5) {
        vec2 uv = gl_FragCoord.xy / uRes, o = (viewMatrix * vec4(n, 0.0)).xy * uBend * (0.25 + 0.75 * (1.0 - nv)); o.x *= uRes.y / uRes.x; o += (uv - uMid) * uMag;
        vec3 b = vec3(opened(texture2D(tBack, uv - o * 0.96).rgb).r, opened(texture2D(tBack, uv - o).rgb).g, opened(texture2D(tBack, uv - o * 1.04).rgb).b);
        if (uFrost > 0.0) { vec3 q = vec3(0.0); float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853; for (float i = 0.5; i < 14.0; i++) { float t = i * 2.39996 + spin; q += opened(texture2D(tBack, uv - o + vec2(cos(t) * uRes.y / uRes.x, sin(t)) * sqrt(i / 14.0) * uFrost).rgb); } b = mix(q / 14.0, b, rim * 0.8); }
        gl_FragColor = vec4(min(mix(b * mix(uTint, uTint * 0.72, rim) + uBody * uTint * lit(vP, n, f), s, F) + s * 0.03, vec3(9.0)), 1.0);
        return;
      }
      #endif
      float milk = min(uBody * 1.3, 0.92); gl_FragColor = vec4(s * F * 1.15 + uTint * rim * 0.2 * (uW.x + uW.y) + uTint * lit(vP, n, f) * milk, min(F * 0.6 + rim * 0.2 + 0.02 + milk, 1.0));
    }` });
}

/** A lamp that can be switched, dimmed or coloured. */
export function lamp(color: string, on = 1): THREE.ShaderMaterial {
  return paintable({ uniforms: { uC: { value: new THREE.Color(color) }, uOn: { value: on } }, vertexShader: VERT,
    fragmentShader: 'uniform vec3 uC; uniform float uOn; varying vec3 vN; void main() { gl_FragColor = vec4(uC * (0.14 + uOn * 2.2) * (0.65 + 0.35 * abs(normalize(vN).z)), 1.0); }' });
}

/** A lit screen under glass. Two pictures, so one can fade into the other. */
export function screen(a: THREE.Texture, b: THREE.Texture): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, tA: { value: a }, tB: { value: b }, uMix: { value: 0 }, uOn: { value: 1 }, uSheen: { value: 1 }, uClean: { value: 0 }, uSwap: { value: 0 }, uDim: { value: 0 }, uVideo: { value: (b as THREE.VideoTexture).isVideoTexture ? 1 : 0 } }, vertexShader: VERT, side: THREE.DoubleSide,
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tA, tB; uniform float uMix, uOn, uSheen, uClean, uDim, uVideo;
    void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) { gl_FragColor = vec4(vec3(0.02), 1.0); return; } vec3 b = texture2D(tB, vUv).rgb; if (uVideo > 0.5) b = mix(b / 12.92, pow((b + 0.055) / 1.055, vec3(2.4)), step(0.04045, b)); b = mix(b, vec3(0.93, 0.95, 0.88), uClean * smoothstep(vUv.x > 0.78 ? 0.800 : 0.828, vUv.x > 0.78 ? 0.812 : 0.840, vUv.y)); b = mix(b, vec3(0.93, 0.95, 0.88), uDim); vec3 c = mix(texture2D(tA, vUv).rgb, b, uMix);
      gl_FragColor = vec4(c * uOn * mix(0.97, 0.8, uNight) + seen(vP, reflect(-v, n), 0.02, 10) * fres(dot(n, v), 0.035) * 0.55 * uSheen, 1.0); }` });
}

/** A printed thing: a photo, a label, a page. Lit like the room it's in. */
export function printed(map: THREE.Texture): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared, tMap: { value: map }, uGone: { value: 0 }, uBad: { value: 0 }, uGlow: { value: 0 } }, vertexShader: VERT, transparent: true,
    fragmentShader: /* glsl */ `${ENV}${HEAD} uniform sampler2D tMap; uniform float uGone, uBad, uGlow; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (!gl_FrontFacing) n = -n; int f = floorAt(vP); vec2 u = vUv; float bl = floor(u.y * 14.0) + floor(uTime * 9.0) * 7.0; u.x += uBad * (h(vec2(bl, 3.0)) - 0.5) * 0.3 * step(0.55, h(vec2(bl, 9.0))); vec4 t = texture2D(tMap, u); if (t.a < 0.5 || h(floor(vUv * 26.0)) < uGone) discard;
      t.rgb = mix(t.rgb, vec3(dot(t.rgb, vec3(0.3, 0.6, 0.1))) * vec3(1.5, 0.12, 0.08), uBad * 0.85);
      gl_FragColor = vec4(t.rgb * mix(lit(vP, n, f), vec3(1.0), uGlow) + (uMatt[f] > 0.5 ? vec3(0.0) : seen(vP, reflect(-v, n), 0.2, f) * fres(dot(n, v), 0.03) * 0.5), 1.0); }` });
}

/**
 * The marbles. kind: 0 a message to a friend, 1 sealed in steel, 2 white, 3 bad, 4 a message to V.
 * A message is a real glass marble: the ray bends going in, walks through twisted ribbons of colour, and what gets out the
 * other side is the room. The idea of walking a ray through a marble is from Matt Rossman's "Magical Marbles" on Codrops.
 */
export function ballMaterial(): THREE.ShaderMaterial {
  return paintable({ uniforms: { ...shared },
    vertexShader: 'attribute vec2 aKind; varying vec3 vP, vN, vO, vE; varying vec2 vK; void main() { vK = aKind; vO = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; mat3 m = mat3(instanceMatrix); vN = normalize(m * normal); vec3 e = w.xyz - cameraPosition; vE = vec3(dot(m[0], e), dot(m[1], e), dot(m[2], e)) / dot(m[0], m[0]); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${ENV} varying vec3 vP, vN, vO, vE; varying vec2 vK;
    /** Colour and thickness of the ribbons at a point inside. Three vanes, twisted about the marble's own axis. */
    vec4 ribbon(vec3 p, vec3 deep, vec3 pale) {
      float rho = length(p.xz), a = atan(p.z, p.x) + p.y * 2.3 + 0.35 * sin(p.y * 4.0), vane = abs(sin(a * 1.5)) * (0.2 + rho), body = 1.0 - smoothstep(0.7, 0.9, length(p));
      return vec4(mix(deep, pale, smoothstep(0.17, 0.05, vane) * smoothstep(0.05, 0.4, rho)), (1.0 - smoothstep(0.07, 0.22, vane)) * body);
    }
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n), o = normalize(vO), c; int f = floorAt(vP), k = int(vK.x + 0.5); float nv = dot(n, v), seam = 1.0 - smoothstep(0.022, 0.05, abs(o.y));
      if (k == 1) { c = seen(vP, r, 0.025, f) * mix(STEEL, vec3(1.0), fres(nv, 0.0)) * 1.05; c = mix(c, uHot * (0.7 + vK.y * 3.0), seam); }
      else if (k == 0 || k == 4) {
        vec3 deep = k == 0 ? uHot : vec3(0.70, 0.07, 0.26), pale = k == 0 ? vec3(1.0, 0.88, 0.70) : vec3(1.0, 0.86, 0.88), soak = k == 0 ? vec3(0.0, 0.7, 2.0) : vec3(0.10, 1.15, 0.62), e = lit(vP, n, f);
        vec3 d = refract(normalize(vE), o, 0.69); float len = max(-2.0 * dot(d, o), 0.05), clear = 1.0; c = vec3(0.0);
        for (float i = 0.5; i < 16.0; i++) { vec4 q = ribbon(o + d * len * i / 16.0, deep, pale); float a = q.a * 0.42; c += clear * a * q.rgb * (e * (1.3 - 0.035 * i) + 0.12 + vK.y); clear *= 1.0 - a; }
        vec3 out_ = normalize(refract(-v, n, 0.69) - n * 0.35), far = seen(vP, out_, 0.2, f) * 0.62 + e * 0.5;   // the room, upside down, through coloured glass
        c += clear * (far * exp(-soak * len * 0.8) * 0.5 + deep * (e * 0.72 + 0.05)); c += deep * pow(1.0 - sat(nv), 2.0) * e * 0.3; c += seen(vP, r, 0.02, f) * fres(nv, 0.05);
      }
      else { vec3 a = k == 2 ? vec3(0.84, 0.85, 0.87) : vec3(0.014, 0.012, 0.014); vec3 e = lit(vP, n, f); c = a * (e * 1.06 + 0.05 + vK.y) + seen(vP, r, 0.03, f) * fres(nv, 0.05); if (k == 3) c += vec3(1.0, 0.04, 0.02) * smoothstep(0.6, 0.66, abs(o.x * o.y * o.z) * 5.2) * 1.6; }
      gl_FragColor = vec4(min(c, vec3(9.0)), 1.0);
    }` });
}

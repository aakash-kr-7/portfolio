import * as THREE from 'three';
import { DROP, GLASS, OPEN, shared, WALL } from './light';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

/** One piece of liquid glass on the page. Places and sizes are in CSS pixels, from the top left of the window. */
export interface Pane {
  /** its middle, and half its size */ x: number; y: number; w: number; h: number; r: number;
  /** what it's stained with, and how much of the picture that hides */ tint: readonly [number, number, number]; mix: number;
  /** 0 lies flat, 1 is a full drop: how hard it bends */ lift: number; /** 0 clear, 1 ground */ frost: number; alpha: number;
  /** a finger's light: where, and how bright */ gx: number; gy: number; glow: number; /** 0 lies on the picture, 1 lies on that glass */ layer: 0 | 1;
}
/** glass that has to be drawn together, and the box it's in */ interface Lot { x0: number; y0: number; x1: number; y1: number; panes: Pane[] }
const PANES = 26, clip = (x: number, most: number): number => Math.min(most, Math.max(0, x));

/** The lens: shallow focus like a photo of something small, a short shutter, a little glow, and gentle film tone. */
export class Post {
  /** what the scene is drawn on: the full one, or a smaller one while the camera moves on a chip that can't keep up */ private main: THREE.WebGLRenderTarget; private full!: THREE.WebGLRenderTarget; private light: THREE.WebGLRenderTarget | null = null; private blur: THREE.WebGLRenderTarget; private flat: THREE.WebGLRenderTarget; /** the land without the building, small */ private wall: THREE.WebGLRenderTarget; private haze: THREE.WebGLRenderTarget[] = []; private shade: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]; readonly back: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad();
  level = 0; aperture = 1; focus = 20; /** how much the words' side of the picture melts into the room, on the left and on the right */ side = 0; right = 0; tall = false; edge = 0.5; /** nothing glides: what changes is just changed */ calm = false; /** how much of the picture is only the colour of the room, after a cut */ fade = 0; private now = [0, 0]; private w = 2; private h = 2;
  /** set after a cut, so the jump itself doesn't smear */ cut = true; private vp = new THREE.Matrix4(); private was = new THREE.Matrix4(); private inv = new THREE.Matrix4();
  private dof = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tD, tA; uniform vec2 uPx, uPx1; uniform float uNear, uFar, uFocus, uAp; ${OPEN}
    float z(vec2 u) { float d = texture2D(tD, u).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
    float coc(float d) { return clamp(abs(d - uFocus) / d * uAp, 0.0, 1.0) * MAXR; }
    void main() {
      float cd = z(vUv), cs = coc(cd); vec3 c = opened(texture2D(tC, vUv).rgb); float tot = 1.0, r = 0.9;
      vec3 acc = c;
      for (float a = 0.0; r < MAXR; a += 2.39996323) {
        vec2 u = vUv + vec2(cos(a), sin(a)) * uPx * r; vec3 s = min(opened(texture2D(tC, u).rgb), vec3(6.0)); float sd = z(u), ss = coc(sd);
        if (sd > cd) ss = clamp(ss, 0.0, cs * 2.0);
        acc += mix(acc / tot, s, smoothstep(r - 0.6, r + 0.6, ss)); tot += 1.0; r += 0.95 / r * STEP;
      }
      // a blurred wall right behind a sharp edge keeps the edge's own pixel, or the smoothing on it is lost
      float near = min(min(z(vUv + vec2(uPx1.x, 0.0)), z(vUv - vec2(uPx1.x, 0.0))), min(z(vUv + vec2(0.0, uPx1.y)), z(vUv - vec2(0.0, uPx1.y))));
      acc = mix(acc / tot, c, smoothstep(0.02, 0.06, (cd - near) / cd) * (1.0 - smoothstep(0.5, 2.5, coc(near))));
      acc *= mix(texture2D(tA, vUv).r, 1.0, smoothstep(1.0, 7.0, cs)); gl_FragColor = vec4(acc / (1.0 + max(acc.r, max(acc.g, acc.b))), 1.0);
    }`, { tC: { value: null }, tD: { value: null }, tA: { value: null }, uPx: { value: new THREE.Vector2() }, uPx1: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 200 }, uFocus: { value: 20 }, uAp: { value: 1 } }, { defines: { MAXR: '11.0', STEP: '1.5' } });
  /**
   * Shade where things nearly touch. The set has it baked in, but the boards, cards, phones and crates move, and without
   * it they look pasted on. Half size, ten looks round each point, then smoothed without crossing an edge.
   */
  private touch = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tD; uniform mat4 uInv; uniform vec2 uPx; uniform float uK, uAsp;
    vec3 at(vec2 u) { vec4 p = uInv * vec4(vec3(u, texture2D(tD, u).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main() {
      vec3 p = at(vUv), a = at(vUv + vec2(uPx.x, 0.0)) - p, b = p - at(vUv - vec2(uPx.x, 0.0)), c = at(vUv + vec2(0.0, uPx.y)) - p, d = p - at(vUv - vec2(0.0, uPx.y)), n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float R = 0.5, k = min(R * uK / -p.z, 0.09), turn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2831853, o = 0.0;
      for (float i = 0.5; i < 10.0; i++) { float t = i * 2.39996 + turn; vec3 q = at(vUv + vec2(cos(t) / uAsp, sin(t)) * k * sqrt(i / 10.0)) - p; float l = length(q); o += max(dot(n, q) / (l + 0.001) - 0.14, 0.0) * (1.0 - smoothstep(R * 0.35, R * 1.3, l)); }
      gl_FragColor = vec4(1.0 - min(o * 0.13, 0.62), -p.z, 0.0, 1.0); }`, { tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 }, uAsp: { value: 1 } });
  private even = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; void main() { vec2 m = texture2D(tC, vUv).rg; float s = 0.0, w = 0.0; for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 q = texture2D(tC, vUv + vec2(x, y) * uPx).rg; float k = max(0.0, 1.0 - abs(q.g - m.g) / (m.g * 0.012)); s += q.r * k; w += k; } gl_FragColor = vec4(s / max(w, 0.001)); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() } });
  private copy = mat('varying vec2 vUv; uniform sampler2D tC; void main() { gl_FragColor = texture2D(tC, vUv); }', { tC: { value: null } });
  private down = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uCut; ${OPEN}
    vec3 g(vec2 o) { vec3 c = texture2D(tC, vUv + o * uPx).rgb; return min(uCut > 0.0 ? opened(c) : c, vec3(12.0)); }
    void main() { vec3 c = g(vec2(0.0)) * 0.25 + (g(vec2(1.0, 1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, -1.0))) * 0.125 + (g(vec2(2.0, 0.0)) + g(vec2(-2.0, 0.0)) + g(vec2(0.0, 2.0)) + g(vec2(0.0, -2.0))) * 0.0625;
      if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut + 0.9, l); } gl_FragColor = vec4(c, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  private up = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; void main() { vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(tC, vUv + vec2(x, y) * uPx).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  readonly final = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tB, tW, tD; uniform float uBloom, uVig, uSide, uRight, uTall, uEdge, uShut, uFade; uniform vec2 uSize; uniform vec3 uFlood, uStar; uniform mat4 uWas; ${OPEN}
    // Khronos PBR neutral: keeps the paint the colour it was mixed
    vec3 tone(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = 0.68; if (p < s) return c; float d = 1.0 - s; float np = 1.0 - d * d / (p + d - s); c *= np / p; float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g); }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb;
      // an open shutter: while the camera flies, each point smears along the way it moved since the last frame
      if (uShut > 0.0) { vec4 h = uWas * vec4(vec3(vUv, texture2D(tD, vUv).x) * 2.0 - 1.0, 1.0); vec2 go = (vUv - h.xy / h.w * 0.5 - 0.5) * uShut * smoothstep(uStar.z, uStar.z * 2.2 + 0.0001, length((vUv - uStar.xy) * vec2(uSize.x / uSize.y, 1.0)));   // the ball it's following stays sharp
         float l = length(go * uSize), most = uSize.y * 0.022;
        if (l > 0.8 && h.w > 0.0) { go *= min(1.0, most / l); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; for (float i = -3.0; i <= 3.0; i++) if (i != 0.0) c += texture2D(tC, vUv + go * (i + j) / 7.0).rgb; c /= 7.0; } }
      c = opened(c) + texture2D(tB, vUv).rgb * uBloom;
      // behind the words the machine fades away and leaves the land, softened and evened out so the words read well
      float x = uTall > 0.5 ? vUv.y : vUv.x, w = (1.0 - smoothstep(uEdge - 0.05, uEdge + 0.12, x)) * uSide, wr = uTall > 0.5 ? 0.0 : (1.0 - smoothstep(uEdge - 0.05, uEdge + 0.12, 1.0 - vUv.x)) * uRight, far = max((1.0 - smoothstep(uEdge - 0.32, uEdge + 0.06, x)) * uSide, uTall > 0.5 ? 0.0 : (1.0 - smoothstep(uEdge - 0.32, uEdge + 0.06, 1.0 - vUv.x)) * uRight);
      float cover = max(w, wr); if (cover > 0.0) { c = mix(c, mix(opened(texture2D(tW, vUv).rgb), uFlood * (0.93 + 0.12 * vUv.y), uTall > 0.5 ? 0.6 + 0.38 * far : 0.24 + 0.52 * far), cover); } c = mix(c, uFlood, uFade); vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig;
      c = tone(c * 0.97); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.05), 0.0); c *= mix(vec3(0.97, 1.0, 1.035), vec3(1.012, 1.0, 0.982), smoothstep(0.0, 0.55, l));   // cool shade, warm light
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); }`, { tC: { value: null }, tB: { value: null }, tW: { value: null }, tD: { value: null }, uShut: { value: 0 }, uFade: { value: 0 }, uSize: { value: new THREE.Vector2() }, uStar: { value: new THREE.Vector3(0, 0, 0) }, uWas: { value: new THREE.Matrix4() }, uBloom: { value: 0.5 }, uVig: { value: 0.28 }, uSide: { value: 0 }, uRight: { value: 0 }, uTall: { value: 0 }, uEdge: { value: 0.5 }, uFlood: { value: new THREE.Color() } });
  /**
   * The last look, on finished colours: find an edge, walk along it to see how long the step is, and slide the pixel by
   * its share. After Timothy Lottes' FXAA. Brightness waits in alpha. The film grain goes on afterwards, or it would count as edges.
   */
  private smooth = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uTime, uCrisp;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float L(vec2 u) { return texture2D(tC, u).a; }
    vec3 look() {
      vec4 m = texture2D(tC, vUv); float n = L(vUv + vec2(0.0, uPx.y)), s = L(vUv - vec2(0.0, uPx.y)), e = L(vUv + vec2(uPx.x, 0.0)), w = L(vUv - vec2(uPx.x, 0.0)), hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), range = hi - lo;
      vec3 own = m.rgb + clamp((m.a - (n + s + e + w) * 0.25) * uCrisp, lo - m.a, hi - m.a);   // a little sharper, but never past what's next to it
      if (range < max(0.035, hi * 0.11)) return own;
      float ne = L(vUv + uPx), sw = L(vUv - uPx), nw = L(vUv + vec2(-uPx.x, uPx.y)), se = L(vUv + vec2(uPx.x, -uPx.y));
      bool flat_ = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m.a) + abs(ne + se - 2.0 * e) >= abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m.a) + abs(sw + se - 2.0 * s);
      float a = flat_ ? s : w, b = flat_ ? n : e, ga = abs(a - m.a), gb = abs(b - m.a), side = ga >= gb ? -1.0 : 1.0, grad = max(ga, gb) * 0.25, mid = 0.5 * (m.a + (ga >= gb ? a : b));
      vec2 off = flat_ ? vec2(0.0, uPx.y) : vec2(uPx.x, 0.0), along = flat_ ? vec2(uPx.x, 0.0) : vec2(0.0, uPx.y), u = vUv + off * side * 0.5; float da = 0.0, db = 0.0, la = 0.0, lb = 0.0; bool ea = false, eb = false;
      for (int i = 0; i < 9; i++) { float k = i < 4 ? 1.0 : i < 7 ? 2.0 : 4.0; if (!ea) { da += k; la = L(u - along * da) - mid; ea = abs(la) >= grad; } if (!eb) { db += k; lb = L(u + along * db) - mid; eb = abs(lb) >= grad; } if (ea && eb) break; }
      bool nearA = da < db; float far = (nearA ? la : lb), slide = ((m.a - mid < 0.0) != (far < 0.0)) ? 0.5 - min(da, db) / (da + db) : 0.0;
      float soft = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m.a) / range, 0.0, 1.0); soft = smoothstep(0.0, 1.0, soft); return texture2D(tC, vUv + off * side * max(slide, soft * soft * 0.6)).rgb;
    }
    void main() { gl_FragColor = vec4(look() + (h(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uCrisp: { value: 0 } });

  /**
   * Liquid glass, over the finished picture. Each pane is a distance field; panes that nearly touch run together, the way
   * drops do. The rim bends what's behind it back towards the middle and splits it a little into colours, light catches
   * the edge that faces it and the edge that faces away, and there's a soft shade under the whole thing.
   */
  private lens = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC, tS; uniform vec2 uSize; uniform float uK, uN; uniform vec4 uA[${PANES}], uB[${PANES}], uT[${PANES}]; uniform vec3 uG[${PANES}];
    float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
    vec2 slope(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r, s = sign(p + 1e-4); return s * (q.x > 0.0 && q.y > 0.0 ? normalize(q) : q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)); }
    vec3 pic(vec2 p) { return texture2D(tC, vec2(p.x, uSize.y - p.y) / uSize).rgb; }
    vec3 soft(vec2 p) { return texture2D(tS, vec2(p.x, uSize.y - p.y) / uSize).rgb; }
    void main() {
      vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize; vec3 back = texture2D(tC, vUv).rgb; float sum = 0.0, low = 0.0, near = 1e5; vec4 B = vec4(0.0), T = vec4(0.0); vec3 G = vec3(0.0); vec2 n = vec2(0.0), mid = vec2(0.0), size = vec2(0.0); float k = 0.34 / uK;
      for (int i = 0; i < ${PANES}; i++) { if (float(i) >= uN) break; vec4 a = uA[i], b = uB[i]; vec2 q = p - a.xy; float d = box(q, a.zw, b.x); near = min(near, d); if (d > 34.0 * uK) continue;
        float w = exp(-k * max(d, -44.0 * uK)); sum += w; low += exp(-0.09 / uK * max(box(q - vec2(0.0, 5.0 * uK), a.zw, b.x), 0.0)) * b.w * (0.5 + 0.5 * b.y); B += b * w; T += uT[i] * w; G += uG[i] * w; n += slope(q, a.zw, b.x) * w; mid += a.xy * w; size += a.zw * w; }
      if (near > 34.0 * uK || sum <= 0.0) { gl_FragColor = vec4(back, 1.0); return; }
      float d = -log(sum) / k; B /= sum; T /= sum; G /= sum; mid /= sum; size /= sum; n = normalize(n + 1e-5); float lift = B.y, a = smoothstep(0.7, -0.7, d) * B.w;
      vec3 under = back * (1.0 - 0.20 * min(low, 1.0) * (1.0 - smoothstep(-1.0, 1.0, -d)));
      if (a < 0.002) { gl_FragColor = vec4(under, 1.0); return; }
      // a thick, round edge: the picture is squeezed and pulled round it, and the colours come apart
      float deep = min(min(size.x, size.y), mix(19.0, 34.0, lift) * uK), t = clamp(-d / deep, 0.0, 1.0), rim = 1.0 - t, curve = 1.0 - sqrt(max(1.0 - rim * rim, 0.0)), bend = (curve * 1.25 + pow(rim, 5.0) * 0.5) * deep * mix(1.05, 1.9, lift);
      vec2 at = mix(p, mid, 0.17 * lift * (1.0 - rim * rim)) - n * bend; float split = 0.10 + 0.14 * lift;
      vec3 sharp = vec3(pic(at - n * bend * split).r, pic(at).g, pic(at + n * bend * split).b), blur = vec3(soft(at - n * bend * split).r, soft(at).g, soft(at + n * bend * split).b), c = mix(sharp, blur, B.z * (1.0 - 0.8 * pow(rim, 2.0)));
      // clear where the words can be read anyway, and only as stained as it has to be where they couldn't
      float lum = dot(blur, vec3(0.3, 0.59, 0.11)), want = dot(T.rgb, vec3(0.3, 0.59, 0.11)), help = smoothstep(0.10, 0.62, abs(lum - want));
      c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.32); c = mix(c, T.rgb, clamp(T.a + (T.a < 0.5 ? 0.62 * help : 0.0), 0.0, 0.94) * (1.0 - 0.45 * pow(rim, 3.0)));
      vec2 L = normalize(vec2(-0.45, -0.9)); float face = dot(n, L), line = smoothstep(1.9, 0.0, abs(d + 1.1 * uK) / uK), inner = smoothstep(4.5, 0.0, abs(d + 4.6 * uK) / uK), shine = 0.20 + 0.80 * pow(max(face, 0.0), 1.6) + 0.62 * pow(max(-face, 0.0), 2.2);
      c *= 1.0 - 0.20 * pow(rim, 3.0) * (0.45 + 0.55 * lift) * (1.0 - 0.6 * max(face, 0.0)); c += (1.0 - c) * line * shine * mix(0.88, 1.0, lift); c += (1.0 - c) * inner * (0.05 + 0.20 * pow(max(-face, 0.0), 2.0) + 0.10 * pow(max(face, 0.0), 3.0));
      c += (1.0 - c) * (T.a > 0.5 ? 0.20 : 0.13) * smoothstep(0.25, -1.0, (p.y - mid.y) / size.y) * (1.0 - 0.5 * rim);
      vec2 g = (p - G.xy) / uK; c += (1.0 - c) * G.z * (0.30 * exp(-dot(g, g) / 1500.0) + 0.5 * line * exp(-dot(g, g) / 5200.0));
      gl_FragColor = vec4(mix(under, c, a), 1.0); }`, { tC: { value: null }, tS: { value: null }, uSize: { value: new THREE.Vector2() }, uK: { value: 1 }, uN: { value: 0 }, uA: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uT: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uG: { value: Array.from({ length: PANES }, () => new THREE.Vector3()) } });
  /** what the page wants made of glass this frame, and how many canvas pixels there are to a CSS pixel */ panes: Pane[] = []; scale = 1; private pic: THREE.WebGLRenderTarget; private pic2: THREE.WebGLRenderTarget; private soft: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private glaze(layer: 0 | 1, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null): void {
    const u = this.lens.uniforms, k = this.scale; u.uK.value = k; u.tC.value = from.texture; u.tS.value = this.soft[0].texture; u.uSize.value.set(this.w, this.h);
    for (const l of this.lots(layer)) this.only(l, to, () => this.put(l.panes, to));
  }
  /** Panes that can touch each other's edges or shade are drawn together, and nothing is worked out where there's no glass at all. */
  private lots(/** -1 is both */ layer: -1 | 0 | 1): Lot[] {
    const lots: Lot[] = [], far = 36; for (const p of this.panes) { if (layer >= 0 && p.layer !== layer) continue; let a = { x0: p.x - p.w - far, y0: p.y - p.h - far, x1: p.x + p.w + far, y1: p.y + p.h + far, panes: [p] }; for (let i = 0; i < lots.length; i++) { const b = lots[i]; if (a.x0 > b.x1 || a.x1 < b.x0 || a.y0 > b.y1 || a.y1 < b.y0) continue; a = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), panes: [...b.panes, ...a.panes] }; lots.splice(i, 1); i = -1; } lots.push(a); } return lots;
  }
  /** Draws in one part of the picture and leaves the rest alone. */
  private only(l: Lot, to: THREE.WebGLRenderTarget | null, draw: () => void, /** this much further out, in CSS pixels */ m = 0): void {
    const W = to ? to.width : this.w, H = to ? to.height : this.h, k = this.scale * W / this.w, x = clip(Math.floor((l.x0 - m) * k), W), y = clip(Math.floor(H - (l.y1 + m) * k), H), w = clip(Math.ceil((l.x1 + m) * k), W) - x, h = clip(Math.ceil(H - (l.y0 - m) * k), H) - y; if (w < 1 || h < 1) return; if (to) { to.scissor.set(x, y, w, h); to.scissorTest = true; } else { this.r.setScissor(x, y, w, h); this.r.setScissorTest(true); } draw(); if (to) { to.scissorTest = false; to.scissor.set(0, 0, W, H); } else this.r.setScissorTest(false);
  }
  private put(panes: Pane[], to: THREE.WebGLRenderTarget | null): void {
    const u = this.lens.uniforms, k = this.scale; let n = 0;
    for (const p of panes) { if (n >= PANES) break; u.uA.value[n].set(p.x * k, p.y * k, p.w * k, p.h * k); u.uB.value[n].set(Math.min(p.r, p.w, p.h) * k, p.lift, p.frost, p.alpha); u.uT.value[n].set(...p.tint, p.mix); u.uG.value[n].set(p.gx * k, p.gy * k, p.glow); n++; }
    u.uN.value = n; this.pass(this.lens, to, false);
  }

  /** The empty room again, as a picture: it's soft all over, so less than half size is plenty, and it only has to be worked out once. */
  readonly drop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999999, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D tC; void main() { gl_FragColor = texture2D(tC, vUv); }', uniforms: { tC: { value: null } } }));
  /** lean: a soft glow, one edge smoothing and a little sharpening. What that saves goes on drawing at the screen's full size */
  constructor(private r: THREE.WebGLRenderer, private samples: number, readonly lean = false) {
    this.drop.frustumCulled = false; this.drop.renderOrder = 1; this.drop.layers.set(DROP); this.smooth.uniforms.uCrisp.value = lean ? 0.55 : 0;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(2, 2, { ...o, samples, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }); this.full = this.main; this.blur = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.flat = new THREE.WebGLRenderTarget(2, 2, { ...o, type: THREE.UnsignedByteType, depthBuffer: false });
    this.wall = new THREE.WebGLRenderTarget(2, 2, { ...o }); this.haze = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false })); this.back = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.shade = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false })) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    const flat = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(2, 2, { ...o, type: THREE.UnsignedByteType, depthBuffer: false }); this.pic = flat(); this.pic2 = flat(); this.soft = [flat(), flat(), flat()];
    for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }));
  }
  /** The scene at three quarters of its size, and everything after it at full size. In motion nobody can tell, and it's nearly half the work. */
  ease(on: boolean): void {
    if (on && !this.light) { this.light = new THREE.WebGLRenderTarget(2, 2, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }); this.fitLight(); }
    this.main = on ? this.light! : this.full; shared.uRes.value.set(this.main.width, this.main.height);
  }
  get eased(): boolean { return this.main !== this.full; }
  private fitLight(): void { this.light?.setSize(Math.round(this.w * 0.75), Math.round(this.h * 0.75)); }
  size(w: number, h: number): void { this.main = this.full; this.w = w; this.h = h; this.fitLight(); { /* real smoothing at every level: what steps down is the size, and the fine colour a small chip can't afford */ const s = this.lean ? 0 : [this.samples, this.samples, this.samples, 2, 2][this.level], type = this.lean || this.level > 1 ? THREE.UnsignedInt101111Type : THREE.HalfFloatType; if (this.main.samples !== s || this.main.texture.type !== type) { this.main.dispose(); this.main.samples = s; this.main.texture.type = type; this.main.texture.format = type === THREE.HalfFloatType ? THREE.RGBAFormat : THREE.RGBFormat; } } this.main.setSize(w, h); this.blur.setSize(w, h); this.flat.setSize(w, h); { const q = this.lean ? 0.4 : 0.25; this.wall.setSize(Math.floor(w * q), Math.floor(h * q)); } this.haze.forEach((t, i) => t.setSize(Math.max(2, w >> (3 + i)), Math.max(2, h >> (3 + i)))); const glassy = this.liquid; this.pic.setSize(glassy ? w : 2, glassy ? h : 2); this.pic2.setSize(glassy ? w : 2, glassy ? h : 2); this.soft.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); { const no = this.lean || this.level > 0; for (const s of this.shade) s.setSize(no ? 2 : w >> 1, no ? 2 : h >> 1); } const g = this.level ? 0.5 : 0.75; this.back.setSize(Math.round(w * g), Math.round(h * g)); let a = w, b = h; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } }
  /** Is the page's glass really bent out of the picture? Without the heavy effects even a small chip has time for that. */
  get liquid(): boolean { return this.lean || this.level < 2; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true): void { this.quad.material = m; this.r.setRenderTarget(to); this.r.autoClear = clear; this.quad.render(this.r); this.r.autoClear = true; }
  /**
   * Behind the words the picture is only the land, so the building isn't drawn where they cover it completely. The strip kept
   * beside that is for the glow, which reaches past its own edge.
   */
  private clear(): void {
    const t = this.main, hid = this.lean ? Math.max(0, (this.final.uniforms.uEdge.value as number) - 0.05 - 0.05) : 0, a = this.now[0] === 1 ? hid : 0, b = this.now[1] === 1 ? hid : 0, w = t.width, h = t.height; t.scissorTest = a + b > 0;
    if (this.tall) { const y = Math.floor(a * h); t.scissor.set(0, y, w, h - y); } else { const x = Math.floor(a * w); t.scissor.set(x, 0, Math.max(1, Math.ceil(w * (1 - b)) - x), h); }
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, dt = 1 / 60): void {
    const { r } = this, f = this.final.uniforms;
    { const q = this.now, tall = this.tall; /* clears the way for the words faster than it gives the space back */ const go = (i: number, to: number): void => { q[i] += (to - q[i]) * (this.calm ? 1 : 1 - Math.exp(-dt * (to > q[i] ? 8 : 4.4))); if (to === 1 && q[i] > 0.997) q[i] = 1; }; go(0, tall ? Math.max(this.side, this.right) : this.side); go(1, tall ? 0 : this.right); f.uEdge.value += (this.edge - f.uEdge.value) * (this.calm ? 1 : 1 - Math.exp(-dt * 6.3)); }
    const flood = this.now[0] + this.now[1] > 0.01 || this.side + this.right > 0; this.clear();
    // the floor and the wall with no building on them
    if (flood || this.lean) { cam.layers.set(WALL); r.setRenderTarget(this.wall); r.render(scene, cam); (this.drop.material as THREE.ShaderMaterial).uniforms.tC.value = this.wall.texture; }
    if (flood) { const d = this.down.uniforms, u = this.up.uniforms, [a, b] = this.haze; d.uCut.value = 0; d.tC.value = this.wall.texture; d.uPx.value.set(1 / this.wall.width, 1 / this.wall.height); this.pass(this.down, a); d.tC.value = a.texture; d.uPx.value.set(1 / a.width, 1 / a.height); this.pass(this.down, b); u.tC.value = b.texture; u.uPx.value.set(1 / b.width, 1 / b.height); this.up.blending = THREE.NoBlending; this.pass(this.up, a); this.up.blending = THREE.AdditiveBlending; }
    // everything solid, then a copy of that for the glass to bend, then the glass on top. The scene is only drawn once
    cam.layers.set(0); if (this.lean) cam.layers.enable(DROP); if (!shared.uClear.value) cam.layers.enable(GLASS); r.setRenderTarget(this.main); r.render(scene, cam);
    if (shared.uClear.value) { this.copy.uniforms.tC.value = this.main.texture; this.pass(this.copy, this.back); cam.layers.set(GLASS); r.autoClear = false; r.setRenderTarget(this.main); r.render(scene, cam); r.autoClear = true; } cam.layers.set(0); let src = this.main.texture;
    if (this.level === 0 && !this.lean) {
      const t = this.touch.uniforms, [a, b] = this.shade; t.tD.value = this.main.depthTexture; t.uInv.value.copy(cam.projectionMatrixInverse); t.uPx.value.set(1 / this.w, 1 / this.h); t.uK.value = cam.projectionMatrix.elements[5] / 2; t.uAsp.value = this.w / this.h; this.pass(this.touch, a); const e = this.even.uniforms; e.tC.value = a.texture; e.uPx.value.set(1 / a.width, 1 / a.height); this.pass(this.even, b);
      const u = this.dof.uniforms; u.tA.value = b.texture; const k = this.h / 1000; u.tC.value = src; u.tD.value = this.main.depthTexture; u.uPx.value.set(k / this.w, k / this.h); u.uPx1.value.set(1 / this.w, 1 / this.h); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = this.focus; u.uAp.value = this.aperture; this.pass(this.dof, this.blur); src = this.blur.texture; }
    if (this.level < 3) {
      let s = src, w = this.w, h = this.h; const n = this.level < 2 && !this.lean ? 5 : 3;
      for (let i = 0; i < n; i++) { const d = this.down.uniforms; d.tC.value = s; d.uPx.value.set(1 / w, 1 / h); d.uCut.value = i ? 0 : /* sunlit marble is bright, but it isn't a light: by day it stays under this, or its glow turns the black lettering on it grey */ 2.6 - 1.25 * shared.uNight.value; this.pass(this.down, this.mips[i]); s = this.mips[i].texture; w = this.mips[i].width; h = this.mips[i].height; }
      for (let i = n - 1; i > 0; i--) { const d = this.up.uniforms; d.tC.value = this.mips[i].texture; d.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1], false); }
    }
    f.tC.value = src; f.tW.value = this.haze[0].texture; f.tD.value = this.main.depthTexture; f.uSize.value.set(this.w, this.h); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uWas.value.multiplyMatrices(this.was, this.inv.copy(this.vp).invert()); f.uShut.value = this.cut || this.lean || this.level > 1 ? 0 : 0.5; this.was.copy(this.vp); this.cut = false; f.tB.value = this.mips[0].texture; f.uBloom.value = this.level < 3 ? 0.1 + 0.12 * shared.uNight.value : 0; f.uSide.value = this.now[0]; f.uRight.value = this.now[1]; f.uTall.value = this.tall ? 1 : 0; f.uFade.value = this.fade; const W = shared.uW.value; f.uFlood.value.copy(shared.uRoom.value).multiplyScalar(W.x * 1.9 + W.y * 0.74 + W.z * 0.002); this.pass(this.final, this.flat); const e = this.smooth.uniforms; e.tC.value = this.flat.texture; e.uPx.value.set(1 / this.w, 1 / this.h); e.uTime.value = time;
    if (!this.panes.length) { this.pass(this.smooth, null); return; }
    // the page's own controls: smooth the picture, soften a copy for ground glass, then lay the panes on it
    this.pass(this.smooth, this.pic); { let s: THREE.WebGLRenderTarget = this.pic, w = this.w, h = this.h; const d = this.down.uniforms, u = this.up.uniforms; const near = this.level < 2 ? [{ x0: 0, y0: 0, x1: this.w / this.scale, y1: this.h / this.scale, panes: [] }] : this.lots(-1), soften = (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget): void => { /* only round the glass, and a little further, because a blur looks past its own edge */ for (const l of near) this.only(l, t, () => this.pass(m, t), 40); }; for (const t of this.soft) { d.tC.value = s.texture; d.uPx.value.set(1 / w, 1 / h); d.uCut.value = 0; soften(this.down, t); s = t; w = t.width; h = t.height; } for (const i of [1, 0]) { const f = this.soft[i + 1]; u.tC.value = f.texture; u.uPx.value.set(1.4 / f.width, 1.4 / f.height); soften(this.up, this.soft[i]); } }
    const top = this.panes.some((p) => p.layer), paste = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null): void => { this.copy.uniforms.tC.value = from.texture; this.pass(this.copy, to, false); }; if (!top) { paste(this.pic, null); this.glaze(0, this.pic, null); return; }
    /* the second picture only has to be right where there's glass */ const [low, high] = [this.lots(0), this.lots(1)]; for (const l of [...low, ...high]) this.only(l, this.pic2, () => paste(this.pic, this.pic2)); this.glaze(0, this.pic, this.pic2); paste(this.pic, null); for (const l of low) this.only(l, null, () => paste(this.pic2, null)); this.glaze(1, this.pic2, null);
  }
}

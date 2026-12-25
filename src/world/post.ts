import * as THREE from 'three';
import { OPEN, shared } from './light';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

/** The lens: shallow focus like a photo of something small, a little glow, and gentle film tone. */
export class Post {
  private main: THREE.WebGLRenderTarget; private blur: THREE.WebGLRenderTarget; private flat: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad();
  level = 0; aperture = 1; focus = 20; /** how much the words' side of the picture melts into the room, on the left and on the right */ side = 0; right = 0; tall = false; edge = 0.5; private now = [0, 0]; private w = 2; private h = 2;
  private dof = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tD; uniform vec2 uPx, uPx1; uniform float uNear, uFar, uFocus, uAp; ${OPEN}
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
      acc = mix(acc / tot, c, smoothstep(0.02, 0.06, (cd - near) / cd) * (1.0 - smoothstep(0.5, 2.5, coc(near)))); gl_FragColor = vec4(acc / (1.0 + max(acc.r, max(acc.g, acc.b))), 1.0);
    }`, { tC: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() }, uPx1: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 200 }, uFocus: { value: 20 }, uAp: { value: 1 } }, { defines: { MAXR: '11.0', STEP: '1.5' } });
  private down = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uCut; ${OPEN}
    vec3 g(vec2 o) { vec3 c = texture2D(tC, vUv + o * uPx).rgb; return min(uCut > 0.0 ? opened(c) : c, vec3(12.0)); }
    void main() { vec3 c = g(vec2(0.0)) * 0.25 + (g(vec2(1.0, 1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, -1.0))) * 0.125 + (g(vec2(2.0, 0.0)) + g(vec2(-2.0, 0.0)) + g(vec2(0.0, 2.0)) + g(vec2(0.0, -2.0))) * 0.0625;
      if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut + 0.9, l); } gl_FragColor = vec4(c, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  private up = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; void main() { vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(tC, vUv + vec2(x, y) * uPx).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  readonly final = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tB; uniform float uBloom, uVig, uSide, uRight, uTall, uEdge; uniform vec3 uFlood; ${OPEN}
    // Khronos PBR neutral: keeps the paint the colour it was mixed
    vec3 tone(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = 0.76; if (p < s) return c; float d = 1.0 - s; float np = 1.0 - d * d / (p + d - s); c *= np / p; float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g); }
    void main() {
      vec3 c = opened(texture2D(tC, vUv).rgb) + texture2D(tB, vUv).rgb * uBloom; float w = uTall > 0.5 ? 1.0 - smoothstep(uEdge - 0.02, uEdge + 0.1, vUv.y) : 1.0 - smoothstep(uEdge, uEdge + 0.1, vUv.x); float wr = 1.0 - smoothstep(uEdge, uEdge + 0.1, 1.0 - vUv.x); c = mix(c, uFlood * (0.93 + 0.12 * vUv.y), max(w * uSide, uTall > 0.5 ? 0.0 : wr * uRight)); vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig;
      c = tone(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); }`, { tC: { value: null }, tB: { value: null }, uBloom: { value: 0.5 }, uVig: { value: 0.28 }, uSide: { value: 0 }, uRight: { value: 0 }, uTall: { value: 0 }, uEdge: { value: 0.5 }, uFlood: { value: new THREE.Color() } });
  /**
   * The last look, on finished colours: find an edge, walk along it to see how long the step is, and slide the pixel by
   * its share. After Timothy Lottes' FXAA. Brightness waits in alpha. The film grain goes on afterwards, or it would count as edges.
   */
  private smooth = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uTime;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float L(vec2 u) { return texture2D(tC, u).a; }
    vec3 look() {
      vec4 m = texture2D(tC, vUv); float n = L(vUv + vec2(0.0, uPx.y)), s = L(vUv - vec2(0.0, uPx.y)), e = L(vUv + vec2(uPx.x, 0.0)), w = L(vUv - vec2(uPx.x, 0.0)), hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), range = hi - lo;
      if (range < max(0.035, hi * 0.11)) return m.rgb;
      float ne = L(vUv + uPx), sw = L(vUv - uPx), nw = L(vUv + vec2(-uPx.x, uPx.y)), se = L(vUv + vec2(uPx.x, -uPx.y));
      bool flat_ = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m.a) + abs(ne + se - 2.0 * e) >= abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m.a) + abs(sw + se - 2.0 * s);
      float a = flat_ ? s : w, b = flat_ ? n : e, ga = abs(a - m.a), gb = abs(b - m.a), side = ga >= gb ? -1.0 : 1.0, grad = max(ga, gb) * 0.25, mid = 0.5 * (m.a + (ga >= gb ? a : b));
      vec2 off = flat_ ? vec2(0.0, uPx.y) : vec2(uPx.x, 0.0), along = flat_ ? vec2(uPx.x, 0.0) : vec2(0.0, uPx.y), u = vUv + off * side * 0.5; float da = 0.0, db = 0.0, la = 0.0, lb = 0.0; bool ea = false, eb = false;
      for (int i = 0; i < 9; i++) { float k = i < 4 ? 1.0 : i < 7 ? 2.0 : 4.0; if (!ea) { da += k; la = L(u - along * da) - mid; ea = abs(la) >= grad; } if (!eb) { db += k; lb = L(u + along * db) - mid; eb = abs(lb) >= grad; } if (ea && eb) break; }
      bool nearA = da < db; float far = (nearA ? la : lb), slide = ((m.a - mid < 0.0) != (far < 0.0)) ? 0.5 - min(da, db) / (da + db) : 0.0;
      float soft = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m.a) / range, 0.0, 1.0); soft = smoothstep(0.0, 1.0, soft); return texture2D(tC, vUv + off * side * max(slide, soft * soft * 0.6)).rgb;
    }
    void main() { gl_FragColor = vec4(look() + (h(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 } });

  constructor(private r: THREE.WebGLRenderer, samples: number) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(2, 2, { ...o, samples, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }); this.blur = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.flat = new THREE.WebGLRenderTarget(2, 2, { ...o, type: THREE.UnsignedByteType, depthBuffer: false });
    for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }));
  }
  size(w: number, h: number): void { this.w = w; this.h = h; this.main.setSize(w, h); this.blur.setSize(w, h); this.flat.setSize(w, h); let a = w, b = h; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true): void { this.quad.material = m; this.r.setRenderTarget(to); this.r.autoClear = clear; this.quad.render(this.r); this.r.autoClear = true; }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, dt = 1 / 60): void {
    this.r.setRenderTarget(this.main); this.r.clear(); this.r.render(scene, cam); let src = this.main.texture;
    if (this.level === 0 && this.aperture > 0.02) { const u = this.dof.uniforms, k = this.h / 1000; u.tC.value = src; u.tD.value = this.main.depthTexture; u.uPx.value.set(k / this.w, k / this.h); u.uPx1.value.set(1 / this.w, 1 / this.h); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = this.focus; u.uAp.value = this.aperture; this.pass(this.dof, this.blur); src = this.blur.texture; }
    if (this.level < 3) {
      let s = src, w = this.w, h = this.h; const n = this.level < 2 ? 5 : 3;
      for (let i = 0; i < n; i++) { const d = this.down.uniforms; d.tC.value = s; d.uPx.value.set(1 / w, 1 / h); d.uCut.value = i ? 0 : 1.35; this.pass(this.down, this.mips[i]); s = this.mips[i].texture; w = this.mips[i].width; h = this.mips[i].height; }
      for (let i = n - 1; i > 0; i--) { const d = this.up.uniforms; d.tC.value = this.mips[i].texture; d.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1], false); }
    }
    const f = this.final.uniforms; f.tC.value = src; f.tB.value = this.mips[0].texture; f.uBloom.value = this.level < 3 ? 0.1 + 0.12 * shared.uNight.value : 0; const q = this.now, tall = this.tall; const ease = 1 - Math.exp(-dt * 4.4); q[0] += ((tall ? Math.max(this.side, this.right) : this.side) - q[0]) * ease; q[1] += ((tall ? 0 : this.right) - q[1]) * ease; f.uSide.value = q[0]; f.uRight.value = q[1]; f.uTall.value = this.tall ? 1 : 0; f.uEdge.value += (this.edge - f.uEdge.value) * (1 - Math.exp(-dt * 6.3)); const W = shared.uW.value; f.uFlood.value.copy(shared.uRoom.value).multiplyScalar(W.x * 1.9 + W.y * 0.74 + W.z * 0.002); this.pass(this.final, this.flat); const e = this.smooth.uniforms; e.tC.value = this.flat.texture; e.uPx.value.set(1 / this.w, 1 / this.h); e.uTime.value = time; this.pass(this.smooth, null);
  }
}

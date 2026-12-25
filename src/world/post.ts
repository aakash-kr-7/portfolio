import * as THREE from 'three';
import { GLASS, OPEN, shared, WALL } from './light';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

/** The lens: shallow focus like a photo of something small, a short shutter, a little glow, and gentle film tone. */
export class Post {
  private main: THREE.WebGLRenderTarget; private blur: THREE.WebGLRenderTarget; private flat: THREE.WebGLRenderTarget; /** the empty room, small */ private wall: THREE.WebGLRenderTarget; private shade: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]; readonly back: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad();
  level = 0; aperture = 1; focus = 20; /** how much the words' side of the picture melts into the room, on the left and on the right */ side = 0; right = 0; tall = false; edge = 0.5; private now = [0, 0]; private w = 2; private h = 2;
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
    varying vec2 vUv; uniform sampler2D tC, tB, tW, tD; uniform float uBloom, uVig, uSide, uRight, uTall, uEdge, uShut; uniform vec2 uSize; uniform vec3 uFlood, uStar; uniform mat4 uWas; ${OPEN}
    // Khronos PBR neutral: keeps the paint the colour it was mixed
    vec3 tone(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = 0.68; if (p < s) return c; float d = 1.0 - s; float np = 1.0 - d * d / (p + d - s); c *= np / p; float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g); }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb;
      // an open shutter: while the camera flies, each point smears along the way it moved since the last frame
      if (uShut > 0.0) { vec4 h = uWas * vec4(vec3(vUv, texture2D(tD, vUv).x) * 2.0 - 1.0, 1.0); vec2 go = (vUv - h.xy / h.w * 0.5 - 0.5) * uShut * smoothstep(uStar.z, uStar.z * 2.2 + 0.0001, length((vUv - uStar.xy) * vec2(uSize.x / uSize.y, 1.0)));   // the ball it's following stays sharp
         float l = length(go * uSize), most = uSize.y * 0.022;
        if (l > 0.8 && h.w > 0.0) { go *= min(1.0, most / l); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; for (float i = -3.0; i <= 3.0; i++) if (i != 0.0) c += texture2D(tC, vUv + go * (i + j) / 7.0).rgb; c /= 7.0; } }
      c = opened(c) + texture2D(tB, vUv).rgb * uBloom;
      // behind the words the machine fades away and leaves the real wall, which then evens out so the words read well
      float x = uTall > 0.5 ? vUv.y : vUv.x, w = (1.0 - smoothstep(uEdge - 0.05, uEdge + 0.12, x)) * uSide, wr = uTall > 0.5 ? 0.0 : (1.0 - smoothstep(uEdge - 0.05, uEdge + 0.12, 1.0 - vUv.x)) * uRight, far = max((1.0 - smoothstep(uEdge - 0.32, uEdge + 0.06, x)) * uSide, uTall > 0.5 ? 0.0 : (1.0 - smoothstep(uEdge - 0.32, uEdge + 0.06, 1.0 - vUv.x)) * uRight);
      c = mix(c, mix(opened(texture2D(tW, vUv).rgb), uFlood * (0.93 + 0.12 * vUv.y), uTall > 0.5 ? 0.6 + 0.38 * far : 0.12 + 0.68 * far), max(w, wr)); vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig;
      c = tone(c * 0.97); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.05), 0.0); c *= mix(vec3(0.97, 1.0, 1.035), vec3(1.012, 1.0, 0.982), smoothstep(0.0, 0.55, l));   // cool shade, warm light
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); }`, { tC: { value: null }, tB: { value: null }, tW: { value: null }, tD: { value: null }, uShut: { value: 0 }, uSize: { value: new THREE.Vector2() }, uStar: { value: new THREE.Vector3(0, 0, 0) }, uWas: { value: new THREE.Matrix4() }, uBloom: { value: 0.5 }, uVig: { value: 0.28 }, uSide: { value: 0 }, uRight: { value: 0 }, uTall: { value: 0 }, uEdge: { value: 0.5 }, uFlood: { value: new THREE.Color() } });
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
    this.wall = new THREE.WebGLRenderTarget(2, 2, { ...o }); this.back = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.shade = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false })) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }));
  }
  size(w: number, h: number): void { this.w = w; this.h = h; this.main.setSize(w, h); this.blur.setSize(w, h); this.flat.setSize(w, h); this.wall.setSize(w >> 2, h >> 2); for (const s of this.shade) s.setSize(this.level ? 2 : w >> 1, this.level ? 2 : h >> 1); const g = this.level ? 0.5 : 0.75; this.back.setSize(Math.round(w * g), Math.round(h * g)); let a = w, b = h; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true): void { this.quad.material = m; this.r.setRenderTarget(to); this.r.autoClear = clear; this.quad.render(this.r); this.r.autoClear = true; }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, dt = 1 / 60): void {
    const { r } = this, flood = this.now[0] + this.now[1] > 0.01 || this.side + this.right > 0, mirror = shared.uMirror.value;
    // the room with nothing in it
    if (flood) { shared.uMirror.value = 0; cam.layers.set(WALL); r.setRenderTarget(this.wall); r.render(scene, cam); shared.uMirror.value = mirror; }
    // everything solid, then a copy of that for the glass to bend, then the glass on top. The scene is only drawn once
    cam.layers.set(0); if (!shared.uClear.value) cam.layers.enable(GLASS); r.setRenderTarget(this.main); r.render(scene, cam);
    if (shared.uClear.value) { this.copy.uniforms.tC.value = this.main.texture; this.pass(this.copy, this.back); cam.layers.set(GLASS); r.autoClear = false; r.setRenderTarget(this.main); r.render(scene, cam); r.autoClear = true; } cam.layers.set(0); let src = this.main.texture;
    if (this.level === 0) {
      const t = this.touch.uniforms, [a, b] = this.shade; t.tD.value = this.main.depthTexture; t.uInv.value.copy(cam.projectionMatrixInverse); t.uPx.value.set(1 / this.w, 1 / this.h); t.uK.value = cam.projectionMatrix.elements[5] / 2; t.uAsp.value = this.w / this.h; this.pass(this.touch, a); const e = this.even.uniforms; e.tC.value = a.texture; e.uPx.value.set(1 / a.width, 1 / a.height); this.pass(this.even, b);
      const u = this.dof.uniforms; u.tA.value = b.texture; const k = this.h / 1000; u.tC.value = src; u.tD.value = this.main.depthTexture; u.uPx.value.set(k / this.w, k / this.h); u.uPx1.value.set(1 / this.w, 1 / this.h); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = this.focus; u.uAp.value = this.aperture; this.pass(this.dof, this.blur); src = this.blur.texture; }
    if (this.level < 3) {
      let s = src, w = this.w, h = this.h; const n = this.level < 2 ? 5 : 3;
      for (let i = 0; i < n; i++) { const d = this.down.uniforms; d.tC.value = s; d.uPx.value.set(1 / w, 1 / h); d.uCut.value = i ? 0 : 1.35; this.pass(this.down, this.mips[i]); s = this.mips[i].texture; w = this.mips[i].width; h = this.mips[i].height; }
      for (let i = n - 1; i > 0; i--) { const d = this.up.uniforms; d.tC.value = this.mips[i].texture; d.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1], false); }
    }
    const f = this.final.uniforms; f.tC.value = src; f.tW.value = this.wall.texture; f.tD.value = this.main.depthTexture; f.uSize.value.set(this.w, this.h); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uWas.value.multiplyMatrices(this.was, this.inv.copy(this.vp).invert()); f.uShut.value = this.cut || this.level > 1 ? 0 : 0.5; this.was.copy(this.vp); this.cut = false; f.tB.value = this.mips[0].texture; f.uBloom.value = this.level < 3 ? 0.1 + 0.12 * shared.uNight.value : 0; const q = this.now, tall = this.tall; /* clears the way for the words faster than it gives the space back */ const go = (i: number, to: number): void => { q[i] += (to - q[i]) * (1 - Math.exp(-dt * (to > q[i] ? 8 : 4.4))); }; go(0, tall ? Math.max(this.side, this.right) : this.side); go(1, tall ? 0 : this.right); f.uSide.value = q[0]; f.uRight.value = q[1]; f.uTall.value = this.tall ? 1 : 0; f.uEdge.value += (this.edge - f.uEdge.value) * (1 - Math.exp(-dt * 6.3)); const W = shared.uW.value; f.uFlood.value.copy(shared.uRoom.value).multiplyScalar(W.x * 1.9 + W.y * 0.74 + W.z * 0.002); this.pass(this.final, this.flat); const e = this.smooth.uniforms; e.tC.value = this.flat.texture; e.uPx.value.set(1 / this.w, 1 / this.h); e.uTime.value = time; this.pass(this.smooth, null);
  }
}

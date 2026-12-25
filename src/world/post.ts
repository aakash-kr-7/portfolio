import * as THREE from 'three';
import { shared } from './light';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

/** The lens: shallow focus like a photo of something small, a little glow, and gentle film tone. */
export class Post {
  private main: THREE.WebGLRenderTarget; private blur: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad();
  level = 0; aperture = 1; focus = 20; /** how much the words' side of the picture melts into the room, on the left and on the right */ side = 0; right = 0; tall = false; edge = 0.5; private now = [0, 0]; private w = 2; private h = 2;
  private dof = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tD; uniform vec2 uPx; uniform float uNear, uFar, uFocus, uAp;
    float z(vec2 u) { float d = texture2D(tD, u).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
    float coc(float d) { return clamp(abs(d - uFocus) / d * uAp, 0.0, 1.0) * MAXR; }
    void main() {
      float cd = z(vUv), cs = coc(cd); vec3 c = texture2D(tC, vUv).rgb; float tot = 1.0, r = 0.9;
      vec3 acc = c;
      for (float a = 0.0; r < MAXR; a += 2.39996323) {
        vec2 u = vUv + vec2(cos(a), sin(a)) * uPx * r; vec3 s = min(texture2D(tC, u).rgb, vec3(6.0)); float sd = z(u), ss = coc(sd);
        if (sd > cd) ss = clamp(ss, 0.0, cs * 2.0);
        acc += mix(acc / tot, s, smoothstep(r - 0.6, r + 0.6, ss)); tot += 1.0; r += 0.95 / r * STEP;
      }
      gl_FragColor = vec4(acc / tot, 1.0);
    }`, { tC: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 200 }, uFocus: { value: 20 }, uAp: { value: 1 } }, { defines: { MAXR: '11.0', STEP: '1.5' } });
  private down = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uCut;
    vec3 g(vec2 o) { return min(texture2D(tC, vUv + o * uPx).rgb, vec3(12.0)); }
    void main() { vec3 c = g(vec2(0.0)) * 0.25 + (g(vec2(1.0, 1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, -1.0))) * 0.125 + (g(vec2(2.0, 0.0)) + g(vec2(-2.0, 0.0)) + g(vec2(0.0, 2.0)) + g(vec2(0.0, -2.0))) * 0.0625;
      if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut + 0.9, l); } gl_FragColor = vec4(c, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  private up = mat(/* glsl */ `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; void main() { vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(tC, vUv + vec2(x, y) * uPx).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  readonly final = mat(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tC, tB; uniform float uBloom, uTime, uVig, uSide, uRight, uTall, uEdge; uniform vec3 uFlood;
    // Khronos PBR neutral: keeps the paint the colour it was mixed
    vec3 tone(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = 0.76; if (p < s) return c; float d = 1.0 - s; float np = 1.0 - d * d / (p + d - s); c *= np / p; float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g); }
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb + texture2D(tB, vUv).rgb * uBloom; float w = uTall > 0.5 ? 1.0 - smoothstep(uEdge - 0.02, uEdge + 0.1, vUv.y) : 1.0 - smoothstep(uEdge, uEdge + 0.16, vUv.x); float wr = 1.0 - smoothstep(uEdge, uEdge + 0.16, 1.0 - vUv.x); c = mix(c, uFlood * (0.93 + 0.12 * vUv.y), max(w * uSide, uTall > 0.5 ? 0.0 : wr * uRight)); vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig;
      c = tone(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      c += (h(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022; gl_FragColor = vec4(c, 1.0); }`, { tC: { value: null }, tB: { value: null }, uBloom: { value: 0.5 }, uTime: { value: 0 }, uVig: { value: 0.28 }, uSide: { value: 0 }, uRight: { value: 0 }, uTall: { value: 0 }, uEdge: { value: 0.5 }, uFlood: { value: new THREE.Color() } });

  constructor(private r: THREE.WebGLRenderer, samples: number) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(2, 2, { ...o, samples, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }); this.blur = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false });
    for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }));
  }
  size(w: number, h: number): void { this.w = w; this.h = h; this.main.setSize(w, h); this.blur.setSize(w, h); let a = w, b = h; for (const m of this.mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true): void { this.quad.material = m; this.r.setRenderTarget(to); this.r.autoClear = clear; this.quad.render(this.r); this.r.autoClear = true; }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number): void {
    this.r.setRenderTarget(this.main); this.r.clear(); this.r.render(scene, cam); let src = this.main.texture;
    if (this.level === 0 && this.aperture > 0.02) { const u = this.dof.uniforms, k = this.h / 1000; u.tC.value = src; u.tD.value = this.main.depthTexture; u.uPx.value.set(k / this.w, k / this.h); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = this.focus; u.uAp.value = this.aperture; this.pass(this.dof, this.blur); src = this.blur.texture; }
    if (this.level < 3) {
      let s = src, w = this.w, h = this.h; const n = this.level < 2 ? 5 : 3;
      for (let i = 0; i < n; i++) { const d = this.down.uniforms; d.tC.value = s; d.uPx.value.set(1 / w, 1 / h); d.uCut.value = i ? 0 : 1.35; this.pass(this.down, this.mips[i]); s = this.mips[i].texture; w = this.mips[i].width; h = this.mips[i].height; }
      for (let i = n - 1; i > 0; i--) { const d = this.up.uniforms; d.tC.value = this.mips[i].texture; d.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1], false); }
    }
    const f = this.final.uniforms; f.tC.value = src; f.tB.value = this.mips[0].texture; f.uBloom.value = this.level < 3 ? 0.1 + 0.12 * shared.uNight.value : 0; f.uTime.value = time; const q = this.now, tall = this.tall; q[0] += ((tall ? Math.max(this.side, this.right) : this.side) - q[0]) * 0.07; q[1] += ((tall ? 0 : this.right) - q[1]) * 0.07; f.uSide.value = q[0]; f.uRight.value = q[1]; f.uTall.value = this.tall ? 1 : 0; f.uEdge.value += (this.edge - f.uEdge.value) * 0.1; const W = shared.uW.value; f.uFlood.value.copy(shared.uRoom.value).multiplyScalar(W.x * 1.55 + W.y * 0.6 + W.z * 0.002); this.pass(this.final, null);
  }
}

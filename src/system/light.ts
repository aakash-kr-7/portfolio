import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** A tiny photo studio made of glowing boxes, blurred once into a reflection map. No image file to download. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene();
  const box = (color: string, power: number, pos: [number, number, number], size: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 16), new THREE.MeshBasicMaterial({ color: '#0b0b12', side: THREE.BackSide })));
  box('#ffffff', 4, [0, 9, 2], [9, 3, 0.1]);        // big soft light overhead
  box('#ff6a1f', 14, [-9, 1, 3], [1.2, 7, 0.1]);    // brand orange from the phone side
  box('#b9a8ff', 6, [9, 2, 1], [1.6, 8, 0.1]);      // lavender from the cloud side
  box('#5fe0b0', 3, [3, -5, 8], [6, 0.8, 0.1]);     // a little mint from below
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.03).texture;
  pmrem.dispose();
  return tex;
}

const finish = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.018 }, uShift: { value: 0.00025 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uShift; varying vec2 vUv;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec2 d = vUv - 0.5; float r = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv - d * r * uShift * 40.0).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * r * uShift * 40.0).b);
      c *= 1.0 - smoothstep(0.18, 0.62, r) * 0.55;
      c += (hash(gl_FragCoord.xy + fract(uTime) * 311.0) - 0.5) * uGrain * (0.4 + c);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

/** The passes draw into a half-float target. Without that, the scene draws straight to the screen, as on phones. */
export const canFinish = (r: THREE.WebGLRenderer): boolean => r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');

/** Bloom that only picks up what is brighter than white, then lens finish, then tone mapping. */
export class Finish {
  private composer: EffectComposer; private bloom: UnrealBloomPass; private lens: ShaderPass;
  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, w: number, h: number) {
    const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.3, 0.6, 1.0); // strength, radius, threshold
    this.lens = new ShaderPass(finish);
    this.composer.addPass(this.bloom); this.composer.addPass(this.lens); this.composer.addPass(new OutputPass());
  }
  /** The target the scene is drawn into, for compiling shaders against. */
  get input(): THREE.WebGLRenderTarget { return this.composer.readBuffer; }
  resize(w: number, h: number): void { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
/** Turns the bloom and lens passes on or off. */
  setRich(on: boolean): void { this.bloom.enabled = on; this.lens.enabled = on; }
  render(time: number): void { this.lens.uniforms.uTime.value = time; this.composer.render(); }
}

import { Renderer, Geometry, Program, Mesh } from 'ogl';
import { gsap } from 'gsap';

/**
 * The hero background: a field of people-dots. Dots near the pointer swell and turn
 * Asweare orange; a few are always orange. One draw call of GL points, paused when off screen.
 * Under reduced motion it draws one still frame.
 */
const vertex = /* glsl */ `
attribute vec2 position;
attribute float seed;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;
uniform float uPx;
uniform float uGrow;
varying float vNear;
varying float vSeed;
void main() {
  vec2 p = position;
  vec2 d = p - uMouse;
  float dist = length(d);
  float r = 190.0 * uPx;
  float infl = smoothstep(r, 0.0, dist);
  p += normalize(d + 0.0001) * infl * 34.0 * uPx;
  p.y += sin(uTime * 0.7 + position.x * 0.004 + seed * 6.2831) * 3.0 * uPx;
  vNear = infl;
  vSeed = seed;
  vec2 clip = (p / uRes) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  float special = step(0.982, seed);
  gl_PointSize = (2.6 + infl * 7.0 + special * 4.0) * uPx * uGrow;
}`;

const fragment = /* glsl */ `
precision highp float;
varying float vNear;
varying float vSeed;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  vec3 ink = vec3(0.098, 0.098, 0.122);
  vec3 orange = vec3(1.0, 0.416, 0.122);
  float o = max(vNear, step(0.982, vSeed));
  float edge = smoothstep(0.5, 0.42, d);
  gl_FragColor = vec4(mix(ink, orange, o), (0.26 + 0.72 * o) * edge);
}`;

export function initField(canvas: HTMLCanvasElement, still: boolean): { grow: () => void } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let renderer: Renderer;
  try {
    renderer = new Renderer({ canvas, dpr, alpha: true, antialias: false, premultipliedAlpha: false });
  } catch {
    canvas.remove(); // No WebGL: the hero reads fine on white.
    return { grow: () => {} };
  }
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);

  const uniforms = {
    uRes: { value: [1, 1] },
    uMouse: { value: [-9999, -9999] },
    uTime: { value: 0 },
    uPx: { value: dpr },
    uGrow: { value: still ? 1 : 0 },
  };
  const program = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthTest: false, depthWrite: false });
  let mesh: Mesh | null = null;

  const build = () => {
    // OGL's renderer writes an inline 300x150 size on creation, so measure the hero, not the canvas.
    const host = canvas.parentElement ?? canvas;
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h);
    uniforms.uRes.value = [w * dpr, h * dpr];
    const gap = w < 640 ? 26 : 22;
    const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
    const pos = new Float32Array(cols * rows * 2);
    const seed = new Float32Array(cols * rows);
    let i = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const jitter = (y % 2) * gap * 0.5;
      pos[i * 2] = (x * gap + jitter) * dpr;
      pos[i * 2 + 1] = (y * gap) * dpr;
      seed[i] = Math.random();
      i++;
    }
    const geometry = new Geometry(gl, { position: { size: 2, data: pos }, seed: { size: 1, data: seed } });
    mesh?.geometry.remove();
    mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program });
  };
  build();

  // Pointer, smoothed. Without a pointer the attractor drifts on its own so phones still see it move.
  const target = { x: -9999, y: -9999 }, cur = { x: -9999, y: -9999 };
  let lastMove = -1e9;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    target.x = (e.clientX - r.left) * dpr; target.y = (e.clientY - r.top) * dpr;
    if (cur.x < -9000) { cur.x = target.x; cur.y = target.y; }
    lastMove = performance.now();
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  let resizeTimer = 0;
  const ro = new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(() => { build(); if (still) draw(0); }, 120); });
  ro.observe(canvas.parentElement ?? canvas);

  const draw = (t: number) => {
    if (!mesh) return;
    uniforms.uTime.value = t;
    if (!still && performance.now() - lastMove > 2500) {
      const w = uniforms.uRes.value[0], h = uniforms.uRes.value[1];
      target.x = w * (0.62 + 0.25 * Math.sin(t * 0.35));
      target.y = h * (0.42 + 0.22 * Math.sin(t * 0.52));
    }
    if (cur.x < -9000) { cur.x = target.x; cur.y = target.y; }
    cur.x += (target.x - cur.x) * 0.09; cur.y += (target.y - cur.y) * 0.09;
    uniforms.uMouse.value = [cur.x, cur.y];
    renderer.render({ scene: mesh });
  };

  if (still) draw(0);
  else gsap.ticker.add((time) => { if (visible && !document.hidden) draw(time); });

  return { grow: () => { gsap.to(uniforms.uGrow, { value: 1, duration: 1.4, ease: 'expo.out' }); } };
}

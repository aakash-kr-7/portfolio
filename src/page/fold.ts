import { classes } from './words';

/**
 * A page that folds itself. The text printed on it is paper_fold.frag, a shader from the Asweare app, and the same
 * file, untouched, is what's running on the graphics card to fold it. Only Flutter's own header is swapped for a browser's.
 */
const VS = '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\nuniform vec2 uCanvas; uniform float uDpr;\nvec4 FlutterFragCoord() { return vec4(gl_FragCoord.x / uDpr, uCanvas.y - gl_FragCoord.y / uDpr, 0., 1.); }\n';
const COLOUR = ['#17312a', '#6d1420', '#b8430c', '#7f8b80'];

/** Prints a few lines at a time, so the page never stutters while it's being set. */
async function print(source: string, W: number, H: number, ox: number, oy: number, w: number, h: number): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'), s = Math.min(2.5, 2000 / w); c.width = Math.round(W * s); c.height = Math.round(H * s); const g = c.getContext('2d')!; g.scale(s, s); g.translate(ox, oy); const lines = source.trimEnd().split('\n').filter((l, i, a) => l || a[i - 1]), cols = 2, per = Math.ceil(lines.length / cols), m = w * 0.052, top = m, lh = (h - top - m * 0.9) / per, fs = Math.min(lh * 0.8, (w / cols - m * 1.5) / 56);
  g.font = `480 ${fs}px "Martian Mono Variable", monospace`; g.fontStretch = 'condensed'; g.textBaseline = 'middle'; const adv = g.measureText('0').width;
  for (const [i, l] of lines.entries()) { if (i % 12 === 11) await new Promise((r) => setTimeout(r)); const col = Math.floor(i / per), x = m + col * (w / cols - m * 0.25), y = top + (i % per + 0.5) * lh, k = classes(l); for (let a = 0; a < l.length;) { let b = a; while (b < l.length && k[b] === k[a]) b++; g.fillStyle = COLOUR[k[a]]; g.fillText(l.slice(a, b), x + a * adv, y); a = b; } } return c;
}

export async function fold(box: HTMLElement, base: string): Promise<{ to(p: number): void } | null> {
  const canvas = box.querySelector('canvas')!, gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const [source] = await Promise.all([fetch(`${base}world/paper_fold.frag`).then((r) => r.text()), document.fonts.load('480 12px "Martian Mono Variable"').catch(() => {})]);
  const sh = (t: number, s: string): WebGLShader => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, HEAD + source.replace('#include <flutter/runtime_effect.glsl>', ''))); gl.linkProgram(pr);
  // asking too early would freeze the page until the driver is done, so wait to be told
  const ext = gl.getExtension('KHR_parallel_shader_compile'); while (ext && !gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; } gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  const U = (n: string) => gl.getUniformLocation(pr, n); let want = 0, now = -1, W = 0, H = 0, raf = 0;
  const size = async (): Promise<void> => {
    const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; if (W < 2) return; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); gl.viewport(0, 0, canvas.width, canvas.height);
    // the page leaves a little room around it, because a lifted flap comes closer to the eye
    const w = Math.min(W * 0.86, H * 0.76 * 1.08), h = Math.min(H * 0.76, w * 1.35), x = (W - w) / 2, y = (H - h) / 2, sheet = await print(source, W, H, x, y, w, h);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    // the shader was made for a phone, so it's told this is one and the picture is simply shown bigger
    const z = Math.max(1, w / 400), lw = w * 0.5, lh = h / 3; gl.uniform2f(U('uCanvas'), W / z, H / z); gl.uniform1f(U('uDpr'), d * z); gl.uniform2f(U('uSize'), W / z, H / z); gl.uniform1f(U('uFlip'), 0); gl.uniform4f(U('uRegion'), x / z, y / z, w / z, h / z); gl.uniform4f(U('uLetter'), (W - lw) / 2 / z, (H - lh) / 2 / z, lw / z, lh / z); gl.uniform3f(U('uFront'), 0.985, 0.973, 0.94); gl.uniform3f(U('uBack'), 0.95, 0.925, 0.87); gl.uniform1f(U('uDark'), -0.3); now = -1; tick();
  };
  const tick = (): void => { cancelAnimationFrame(raf); if (now < 0) now = want; now += (want - now) * 0.16; if (Math.abs(want - now) < 0.0004) now = want; gl.uniform1f(U('uProgress'), now); gl.drawArrays(gl.TRIANGLES, 0, 3); if (now !== want) raf = requestAnimationFrame(tick); };
  let t = 0; new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => void size(), 80); }).observe(box); await size(); return { to: (p) => { if (p !== want) { want = p; tick(); } } };
}

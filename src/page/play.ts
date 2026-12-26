import { Spring1 } from '../world/liquid';

/**
 * V, to play with. It answers a touch the way it does in the app (v_figure.dart): a hop, then it's tickled, then it leaps,
 * and the fourth makes it dizzy. It can be picked up and thrown, it has something to say about heights, and left alone it
 * falls asleep. All of it is one springy body. Nothing here is a recorded animation.
 */
const NS = 'http://www.w3.org/2000/svg', clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x)), FLOOR = 0, SIDE = 132, TOP = -66;
type Mood = 'awake' | 'dizzy' | 'sat' | 'asleep';
export function play(root: HTMLElement, calm: boolean): { poke: () => void; shake: () => void } {
  const $ = <T extends Element = HTMLElement>(s: string): T => root.querySelector<T>(s)!, svg = $<SVGSVGElement>('svg'), fig = $<SVGGElement>('.v-fig'), eyes = $<SVGGElement>('.eyes'), lids = [...root.querySelectorAll<SVGRectElement>('.eye')], marks = $<SVGGElement>('.marks'), shade = $<SVGEllipseElement>('.shade'), zz = $<SVGGElement>('.zz'), says = $('.v-says'), fact = $('.v-fact');
  // where it is, how squashed, how far it leans
  let x = 0, y = 0, vx = 0, vy = 0, held = false, high = 0, taps = 0, lastTap = -9, mood: Mood = 'awake', until = 0, quiet = 0, blink = 2, t = 0, jolts = 0, lastWay = 0, talk = 0, raf = 0, last = 0, shown = false; const squash = new Spring1(0, 17, 0.26), lean = new Spring1(0, 13, 0.24), gx = new Spring1(0, 9, 0.8), gy = new Spring1(0, 9, 0.8), look = { x: 0, y: 0 }, hand = { x: 0, y: 0, dx: 0, dy: 0 };
  const say = (s: string): void => { says.textContent = s; says.classList.remove('new'); void says.offsetWidth; says.classList.add('new'); talk = t + 2.6; }, tell = (s: string): void => { fact.textContent = s; /* from now on the line changes, so it keeps its room */ root.classList.add('met'); };
  const mark = (d: string, cls: string, life: number): void => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); p.setAttribute('pathLength', '1'); marks.append(p); setTimeout(() => p.remove(), life); };
  /** Three dry strokes on each side: what the app draws when something's done. */
  const ink = (k = 1): void => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.2 + i * 0.5, c = Math.cos(a) * s, n = -Math.sin(a), r0 = 70 * k, r1 = (98 + i * 5) * k; mark(`M${x + c * r0} ${y - 52 + n * r0}L${x + c * r1} ${y - 52 + n * r1}`, 'ink', 620); } };
  /** It lands: a ring along the ground, and dust to both sides. */
  const land = (hard: number): void => { const w = 34 + hard * 0.09; for (const s of [-1, 1]) { mark(`M${x + s * 40} 4q${s * w * 0.5} ${-10 - hard * 0.012} ${s * w} 0`, 'puff', 560); if (hard > 260) mark(`M${x + s * 46} -4q${s * w * 0.7} ${-22 - hard * 0.02} ${s * w * 1.3} -6`, 'puff', 680); } squash.v += clamp(hard * 0.0125, 0.8, 9.5); };
  const wake = (): boolean => { quiet = 0; if (mood !== 'asleep') return false; mood = 'awake'; zz.classList.remove('on'); vy = -330; say('I’m up!'); tell('You woke it up. It really does that.'); return true; };
  const poke = (): void => {
    if (wake() || held || mood === 'dizzy' || mood === 'sat') return; taps = t - lastTap < 1.5 ? taps + 1 : 1; lastTap = t;
    if (taps === 1) { vy = -320; ink(0.9); tell('One tap: a little hop.'); } else if (taps === 2) { lean.v += 9; squash.v += 3; ink(1); tell('Two: it’s ticklish.'); } else if (taps === 3) { vy = -620; ink(1.25); say('Wheee!'); tell('Three: a proper leap.'); } else { mood = 'dizzy'; until = t + 2.5; taps = 0; say('Okay, okay.'); tell('Four or more and it gets dizzy. Then it shakes it off and the count starts again.'); }
  };
  const shake = (): void => { if (wake() || mood === 'sat') return; held = false; mood = 'sat'; until = t + 2.9; lean.v += 16; if (y > -2) vy = -190; tell('Shaken: it wobbles, sits down and gets back up. In the app it won’t say a word about it.'); };
  // --- hands
  const at = (e: PointerEvent): { x: number; y: number } => { const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
  let down = { x: 0, y: 0, t: 0 }, moved = false;
  fig.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const p = at(e); fig.setPointerCapture(e.pointerId); down = { ...p, t }; moved = false; hand.dx = x - p.x; hand.dy = y - p.y; hand.x = p.x; hand.y = p.y; jolts = 0; });
  fig.addEventListener('pointermove', (e) => { if (!fig.hasPointerCapture(e.pointerId)) return; const p = at(e); if (!moved && Math.hypot(p.x - down.x, p.y - down.y) < 7) return; if (!moved) { moved = true; if (!wake()) tell('Picked up. In the app it rides on your fingertip.'); held = true; high = 0; } const way = Math.sign(p.x - hand.x); if (Math.abs(p.x - hand.x) > 7 && way !== lastWay) { lastWay = way; if (++jolts > 5) { shake(); fig.releasePointerCapture(e.pointerId); moved = false; } } hand.x = p.x; hand.y = p.y; quiet = 0; });
  for (const n of ['pointerup', 'pointercancel'] as const) fig.addEventListener(n, () => { if (moved) { held = false; moved = false; vx = clamp(vx, -900, 900); vy = clamp(vy, -900, 700); } else if (t - down.t < 0.6) poke(); });
  addEventListener('pointermove', (e) => { if (!shown || e.pointerType !== 'mouse') return; const r = svg.getBoundingClientRect(); look.x = clamp((e.clientX - r.left - r.width / 2) / r.width * 1.6, -1, 1); look.y = clamp((e.clientY - r.top - r.height * 0.55) / r.height * 1.6, -1, 1); }, { passive: true });
  // a real shake, on a phone that lets the page feel it
  let jerk = 0; addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!shown || !a) return; const g = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0); jerk = g > 16 ? jerk + 1 : Math.max(0, jerk - 0.12); if (jerk > 3) { jerk = 0; shake(); } });

  function tick(dt: number): void {
    t += dt; const ground = y >= FLOOR - 0.5;
    if (held) { const tx = clamp(hand.x + hand.dx, -SIDE, SIDE), ty = clamp(hand.y + hand.dy, TOP, 0); vx = vx * 0.72 + (tx - x) / Math.max(dt, 0.004) * 0.28; vy = vy * 0.72 + (ty - y) / Math.max(dt, 0.004) * 0.28; x += (tx - x) * Math.min(1, dt * 24); y += (ty - y) * Math.min(1, dt * 24); high = Math.min(high, y); }
    else { if (!ground || vy < 0) { vy += 1900 * dt; y += vy * dt; } x += vx * dt; if (Math.abs(x) > SIDE) { x = Math.sign(x) * SIDE; lean.v += vx * 0.012; vx *= -0.5; } if (y > FLOOR && vy > 0) { const hard = vy; y = FLOOR; vy = hard > 330 ? -hard * 0.2 : 0; vx *= 0.45; if (hard > 90) land(hard); if (high < -48) { high = 0; say('Hey. That was high.'); lean.v -= 5; tell('Drop it from high up and it complains.'); } } if (ground) { vx *= Math.exp(-dt * 7); if (Math.abs(x) > 1 && Math.abs(vx) < 14 && mood === 'awake' && quiet > 1.2) { vx = -Math.sign(x) * 90; vy = -130; } } }
    quiet += dt; if (mood === 'awake' && quiet > 14 && ground && !held) { mood = 'asleep'; zz.classList.add('on'); tell('Leave it alone and it falls asleep.'); } if ((mood === 'dizzy' || mood === 'sat') && t > until) { if (mood === 'sat') { vy = -260; ink(0.9); } mood = 'awake'; taps = 0; } if (talk && t > talk) { talk = 0; says.textContent = ''; }
    const sit = mood === 'sat' && until - t < 2.1 ? 0.2 : mood === 'asleep' ? 0.075 + Math.sin(t * 1.7) * 0.018 : 0, s = squash.to(sit, dt), wob = mood === 'dizzy' ? Math.sin(t * 8) * 0.17 * Math.min(1, until - t) : mood === 'sat' && until - t > 2.1 ? Math.sin(t * 30) * 0.2 : 0, l = lean.to(held ? clamp(-vx * 0.0011, -0.55, 0.55) : clamp(vx * 0.0009, -0.3, 0.3) + wob, dt), air = held ? -0.06 : clamp(-Math.abs(vy) * 0.00022, -0.12, 0);
    const sx = 1 + s * 0.62 - air * -0.5, sy = 1 - s - air, idle = mood === 'awake' && ground ? Math.sin(t * 2.1) * 0.008 : 0; fig.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(l * 57.3).toFixed(2)} 0 ${held ? -90 : 0}) scale(${(sx - idle).toFixed(4)} ${(sy + idle).toFixed(4)})`);
    { const k = clamp(1 + y / 170, 0.25, 1); shade.setAttribute('cx', x.toFixed(1)); shade.setAttribute('rx', (46 * k * sx).toFixed(1)); shade.style.opacity = (0.2 * k).toFixed(3); }
    blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 3; const ex = mood === 'dizzy' ? Math.cos(t * 9) * 5 : gx.to(look.x * 6, dt), ey = mood === 'dizzy' ? Math.sin(t * 9) * 5 : gy.to(look.y * 5, dt), open = mood === 'asleep' ? 0.12 : mood === 'sat' ? 0.2 : blink < 0 ? 0.12 : held || vy < -200 ? 1.18 : 1; eyes.setAttribute('transform', `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`); for (const e of lids) { e.setAttribute('height', (24 * open).toFixed(2)); e.setAttribute('y', (-56 - 12 * open).toFixed(2)); }
  }
  const loop = (n: number): void => { if (!shown) return; raf = requestAnimationFrame(loop); let dt = Math.min(0.05, (n - last) / 1000); last = n; while (dt > 0) { const h = Math.min(dt, 1 / 120); tick(h); dt -= h; } };
  tick(0.001); new IntersectionObserver(([e]) => { const on = e.isIntersecting && !calm; if (on === shown) return; shown = on; cancelAnimationFrame(raf); if (on) { last = performance.now(); quiet = 0; raf = requestAnimationFrame(loop); } }, { rootMargin: '60px' }).observe(root);
  return { poke, shake };
}

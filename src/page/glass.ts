import { LiquidMotion, Spring1 } from '../world/liquid';
import type { Pane } from '../world/post';

/**
 * Every bar, switch and button on the page is liquid glass, and moves the way it does in Asweare: the same springs, ported
 * from the app (see world/liquid.ts). Over the 3D picture the glass is real: these classes only say where each piece is, and
 * world/post.ts bends the picture through it. Over a plain page, or on a slow machine, CSS draws a quieter version.
 */
type RGB = readonly [number, number, number];
const UNIT = 100, clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const INK: RGB = [0.082, 0.125, 0.114], MILK: RGB = [0.984, 0.973, 0.937], HOT: RGB = [1, 0.33, 0.086];

/** How faded something is, counting everything it's inside of. */
function faded(e: HTMLElement): number { let a = 1; for (let x: HTMLElement | null = e, i = 0; x && i < 9 && x.tagName !== 'BODY'; x = x.parentElement, i++) { const s = getComputedStyle(x); a *= Number(s.opacity); if (a < 0.01 || (!i && s.visibility === 'hidden')) return 0; } return a; }

/** A button. Under a finger it swells into a drop and can be pulled about; let go, it springs home. */
class Button {
  private swell = new Spring1(0, 21, 0.5); private px = new Spring1(0, 17, 0.42); private py = new Spring1(0, 17, 0.42); private light = new Spring1(0, 14, 1); private down = false; private over = false; private from = { x: 0, y: 0 }; private pull = { x: 0, y: 0 }; private at = { x: 0, y: 0 }; private moved = ''; private on: boolean;
  constructor(readonly el: HTMLElement) {
    this.on = !!el.closest('.plate');
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.over = true; this.see(e); }); el.addEventListener('pointerleave', () => { this.over = false; });
    el.addEventListener('pointerdown', (e) => { if (e.button) return; this.down = true; this.from = { x: e.clientX, y: e.clientY }; this.see(e); this.swell.v += 7; });
    addEventListener('pointermove', (e) => { if (this.down) { const d = (x: number): number => 13 * Math.tanh(x / 60); this.pull = { x: d(e.clientX - this.from.x), y: d(e.clientY - this.from.y) }; } if (this.down || this.over) this.see(e); }, { passive: true });
    for (const t of ['pointerup', 'pointercancel', 'blur'] as const) addEventListener(t, () => { this.down = false; this.pull = { x: 0, y: 0 }; });
  }
  private see(e: PointerEvent): void { this.at = { x: e.clientX, y: e.clientY }; }
  private g = 0; private s = 0; /** Moves it. Where it is gets read afterwards, once every button has moved, so the browser lays the page out once and not once for each. */
  move(dt: number): void {
    const s = this.swell.to(this.down ? 1 : 0, dt), x = this.px.to(this.pull.x, dt), y = this.py.to(this.pull.y, dt), g = this.light.to(this.down ? 1 : this.over ? 0.6 : 0, dt), slack = Math.min(1, Math.hypot(x, y) / 13) * 0.05, wide = Math.abs(x) > Math.abs(y) ? 1 : -1;
    const now = Math.abs(s) + Math.abs(x) + Math.abs(y) < 0.004 ? '' : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(1 + s * 0.045 + slack * wide).toFixed(4)}, ${(1 + s * 0.045 - slack * wide).toFixed(4)})`; if (now !== this.moved) { this.moved = now; this.el.style.transform = now; } this.g = g; this.s = s;
  }
  pane(dark: boolean): Pane | null {
    const { g, s } = this;    const r = this.el.getBoundingClientRect(); if (r.width < 2 || r.bottom < -30 || r.top > innerHeight + 30) return null; const alpha = faded(this.el); if (alpha < 0.02) return null;
    const main = this.el.classList.contains('pill'), hot = this.el.classList.contains('hot'), off = (this.el as HTMLButtonElement).disabled ? 0.45 : 1, lit = this.el.getAttribute('aria-pressed') === 'true';
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2, r: Math.min(r.height / 2, 26), tint: hot ? HOT : main || lit ? (dark ? MILK : INK) : dark ? INK : MILK, mix: hot ? 0.7 : main || lit ? 0.68 - 0.14 * clamp(s) : dark ? 0.16 : 0.1, lift: clamp(0.4 + 0.3 * g + 0.5 * s), frost: main || lit ? 0.35 : 0.5 - 0.35 * clamp(s), alpha: alpha * off, gx: this.at.x, gy: this.at.y, glow: g * (main ? 0.7 : 1), layer: this.on ? 1 : 0 };
  }
}

/**
 * A row of places with a thumb: the bar at the top, and every switch. At rest the thumb is a flat mark. Tapped or carried, it
 * lifts into a drop of glass that runs out long and gathers itself up when it lands.
 */
export class Track {
  readonly motion = new LiquidMotion(); private ghost = document.createElement('span'); private words = document.createElement('span'); private drop = document.createElement('i'); private place = -1; private held = false; private went = false; private start = { x: 0, y: 0 }; private mids: number[] = []; private spans: number[] = []; private cross: Array<[number, number]> = []; private size = { w: 0, h: 0 }; private light = new Spring1(0, 12, 1); private at = { x: -999, y: -999 }; private over = false; private drawn = '';
  /** the reader chose a place */ onPick: (i: number) => void = () => {}; /** being carried along */ get carried(): boolean { return this.held && this.went; }
  /** the places are stacked, not side by side */ private down = false; /* stacked ones lie on a plate that's drawn for them */
  constructor(readonly el: HTMLElement, readonly items: HTMLElement[]) {
    el.classList.add('track'); this.drop.className = 'drop'; this.ghost.className = 'ghost'; this.words.className = 'words'; // the names are drawn twice: outside the thumb, and through it, a little larger
    for (const l of [this.words, this.ghost]) { l.setAttribute('aria-hidden', 'true'); l.inert = true; for (const i of items) { const c = document.createElement('span'); c.textContent = i.textContent; l.append(c); } } el.prepend(this.drop, this.words); el.append(this.ghost); this.measure();
    new ResizeObserver(() => this.measure()).observe(el); void document.fonts.ready.then(() => this.measure());
    el.addEventListener('pointerenter', () => { this.over = true; }); el.addEventListener('pointerleave', () => { this.over = false; }); el.addEventListener('pointermove', (e) => { this.at = { x: e.clientX, y: e.clientY }; }, { passive: true });
    el.addEventListener('pointerdown', (e) => { if (e.button || (el.scrollWidth > el.clientWidth + 4 && !this.down)) return; this.held = true; this.went = false; this.start = { x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', (e) => { if (!this.held) return; const down = this.down, far = down ? Math.abs(e.clientY - this.start.y) : Math.abs(e.clientX - this.start.x); if (!this.went && far < 6) return; if (!this.went) { this.went = true; document.documentElement.classList.add('carrying'); } const b = el.getBoundingClientRect(), p = down ? e.clientY - b.top : e.clientX - b.left; this.motion.hold(clamp(p, this.mids[0], this.mids[this.mids.length - 1]) / UNIT); }, { passive: true });
    for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, () => { if (!this.held) return; this.held = false; if (!this.went) return; document.documentElement.classList.remove('carrying'); const i = this.nearest(this.motion.aim * UNIT); this.motion.release(this.mids[i] / UNIT); this.place = i; if (t === 'pointerup') this.onPick(i); });
    // a carry ends with a click on whatever is under the finger: that one isn't a choice
    el.addEventListener('click', (e) => { if (this.went) { this.went = false; e.preventDefault(); e.stopPropagation(); } }, true); el.addEventListener('dragstart', (e) => e.preventDefault());
  }
  private nearest(p: number): number { return this.mids.reduce((b, m, i) => (Math.abs(m - p) < Math.abs(this.mids[b] - p) ? i : b), 0); }
  measure(): void {
    const [p, q] = this.items, d = this.down = !!q && q.offsetTop - p.offsetTop > p.offsetHeight * 0.5; this.size = { w: this.el.scrollWidth, h: this.el.offsetHeight }; this.mids = this.items.map((i) => (d ? i.offsetTop + i.offsetHeight / 2 : i.offsetLeft + i.offsetWidth / 2)); this.spans = this.items.map((i) => (d ? i.offsetHeight : i.offsetWidth)); this.cross = this.items.map((i) => (d ? [i.offsetLeft + i.offsetWidth / 2, i.offsetWidth] : [i.offsetTop + i.offsetHeight / 2, i.offsetHeight]));
    for (const l of [this.words, this.ghost]) [...l.children].forEach((c, k) => { const i = this.items[k], s = (c as HTMLElement).style; s.left = `${i.offsetLeft}px`; s.top = `${i.offsetTop}px`; s.width = `${i.offsetWidth}px`; s.height = `${i.offsetHeight}px`; }); this.drawn = ''; if (this.place >= 0 && !this.held) this.motion.jump(this.mids[this.place] / UNIT);
  }
  /** Brings the thumb to a place: flying, unless it has never been anywhere. -1 takes it away. */
  go(i: number): void { if (i === this.place || this.held) return; const was = this.place; this.place = i; if (i < 0) return; if (was < 0) this.motion.jump(this.mids[i] / UNIT); else this.motion.fly(this.mids[i] / UNIT); const it = this.items[i]; if (this.el.scrollWidth > this.el.clientWidth + 4) this.el.scrollTo({ left: it.offsetLeft + it.offsetWidth / 2 - this.el.clientWidth / 2, behavior: 'smooth' }); }
  /** Where it is and how faded, asked before anything on the page is moved. */ private at_: DOMRect | null = null; private seen_ = 0;
  look(): void { const b = this.at_ = this.el.getBoundingClientRect(); this.seen_ = b.width < 2 || b.bottom < -40 || b.top > innerHeight + 40 ? 0 : faded(this.el); }
  step(dt: number, dark: boolean, real: boolean): Pane[] {
    const m = this.motion, b = this.at_, alpha = this.seen_; m.tick(dt); if (!b || alpha < 0.02) return [];
    const g = this.light.to(this.over ? 1 : 0, dt), out: Pane[] = [], /* in a stacked menu the thumb stays a solid mark while the page moves it: a clear drop would cut the words it passes in half */ flat = this.down && !this.held, l = flat ? 0 : clamp(m.lift, 0, 1.15); if (real && !this.down) out.push({ x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width / 2, h: b.height / 2, r: b.height / 2, tint: dark ? INK : MILK, mix: dark ? 0.2 : 0.12, lift: 0.42, frost: 0.5, alpha, gx: this.at.x, gy: this.at.y, glow: g * 0.7, layer: 0 });
    if (this.place < 0) { this.drop.style.opacity = this.ghost.style.opacity = '0'; return out; }
    // where it is between places decides how big it rests
    const p = (m.start + m.end) / 2 * UNIT; let i = 0; while (i < this.mids.length - 2 && p > this.mids[i + 1]) i++; const k = this.mids.length > 1 ? clamp((p - this.mids[i]) / (this.mids[i + 1] - this.mids[i])) : 0, j = Math.min(i + 1, this.mids.length - 1), rest = mix(this.spans[i], this.spans[j], k), c0 = mix(this.cross[i][0], this.cross[j][0], k), c1 = mix(this.cross[i][1], this.cross[j][1], k);
    const s = m.shape(rest / UNIT, c1 / UNIT, flat ? 0 : 0.14, flat ? 0 : 0.13, m.start, m.end), mid = s.mid * UNIT, len = s.w * UNIT, thick = s.h * UNIT, W = this.down ? thick : len, H = this.down ? len : thick, x = this.down ? c0 : mid, y = this.down ? mid : c0, sl = this.el.scrollLeft;
    const now = [x, y, W, H, l, sl].map((v) => v.toFixed(1)).join(); if (now !== this.drawn || !m.still) {
      this.drawn = now; const r = Math.min(W, H) / 2; this.ghost.style.opacity = this.drop.style.opacity = '1'; this.ghost.style.clipPath = `inset(${(y - H / 2).toFixed(1)}px ${(this.size.w - x - W / 2).toFixed(1)}px ${(this.size.h - y - H / 2).toFixed(1)}px ${(x - W / 2).toFixed(1)}px round ${r.toFixed(1)}px)`; { const X = x - W / 2, Y = y - H / 2; this.words.style.clipPath = `path(evenodd, "M-50 -50H${this.size.w + 50}V${this.size.h + 50}H-50ZM${(X + r).toFixed(1)} ${Y.toFixed(1)}h${(W - 2 * r).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${r.toFixed(1)} ${r.toFixed(1)}v${Math.max(0, H - 2 * r).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(-r).toFixed(1)} ${r.toFixed(1)}h${(2 * r - W).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(-r).toFixed(1)} ${(-r).toFixed(1)}v${(-Math.max(0, H - 2 * r)).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${r.toFixed(1)} ${(-r).toFixed(1)}Z")`; } this.ghost.style.setProperty('--l', clamp(l).toFixed(3)); this.ghost.style.setProperty('--zoom', (1 + clamp(l) * 0.09).toFixed(4)); this.ghost.style.width = `${this.size.w}px`;
      for (const [q, e] of ([...this.ghost.children] as HTMLElement[]).entries()) e.style.translate = this.down ? '0 0' : `${((this.mids[q] - x) * clamp(l) * 0.09).toFixed(2)}px 0`;
      Object.assign(this.drop.style, { width: `${W.toFixed(1)}px`, height: `${H.toFixed(1)}px`, transform: `translate(${(x - W / 2).toFixed(1)}px, ${(y - H / 2).toFixed(1)}px)`, borderRadius: `${r}px` }); this.drop.style.setProperty('--l', clamp(l).toFixed(3));
    }
    if (real) out.push({ x: b.left + x - sl, y: b.top + y, w: W / 2, h: H / 2, r: Math.min(W, H) / 2, tint: dark ? MILK : INK, mix: 0.74 * (1 - clamp(l * 1.25)), lift: clamp(0.4 + l), frost: 0.2 * (1 - clamp(l)), alpha, gx: this.at.x, gy: this.at.y, glow: g * 0.4, layer: 1 }); return out;
  }
}

export class Glass {
  private plates: HTMLElement[] = []; private buttons: Button[] = []; private tracks: Track[] = []; /** the 3D picture is up and can be bent */ real = false;
  /** is this piece over the picture, or over a plain page? */ over: (e: HTMLElement) => boolean = () => true; dark = false; private was = new WeakMap<HTMLElement, boolean>();
  /** glass that isn't a button or a switch: the island */ extra: (dt: number) => Pane[] = () => [];
  add(...els: HTMLElement[]): void { for (const e of els) { if (e.dataset.glassed) continue; e.dataset.glassed = ''; e.classList.add('glass'); this.buttons.push(new Button(e)); this.near.add(e); this.eye.observe(e); } }
  /** Something wide that other glass lies on, like a text field. */
  plate(...els: HTMLElement[]): void { for (const e of els) { e.classList.add('plate'); this.plates.push(e); } }
  track(el: HTMLElement, items: HTMLElement[]): Track { const t = new Track(el, items); this.tracks.push(t); return t; }
  /** First half of a frame: only reads the page. Do it before writing anything, or the browser has to lay the page out once more. */
  private looked = false; private plateAt: Array<[DOMRect, number]> = [];
  look(): void { this.looked = true; for (const t of this.tracks) t.look(); this.plateAt = this.plates.map((e) => { const r = e.getBoundingClientRect(); return [r, r.bottom < -30 || r.top > innerHeight + 30 || r.width < 2 ? 0 : faded(e)]; }); }
  /** which buttons are anywhere near the screen */ private near = new Set<Element>(); private eye = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) this.near.add(e.target); else this.near.delete(e.target); }, { rootMargin: '90px' });
  /** Moves everything on by dt and says where the glass is. */
  step(dt: number): Pane[] {
    if (!this.looked) this.look(); this.looked = false; const out: Pane[] = []; const show = (e: HTMLElement): boolean => { const r = this.real && this.over(e); if (this.was.get(e) !== r) { this.was.set(e, r); e.classList.toggle('real', r); } return r; };
    for (const [i, e] of this.plates.entries()) { const on = show(e), [r, alpha] = this.plateAt[i]; if (!on || alpha < 0.02) continue; const f = e.matches(':focus-within'); out.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2, r: Math.min(r.height / 2, 28), tint: this.dark ? INK : MILK, mix: f ? 0.6 : e.classList.contains('lift') ? 0.3 : 0.14, lift: 0.42, frost: e.classList.contains('lift') ? 0.85 : 0.55, alpha, gx: 0, gy: 0, glow: 0, layer: 0 }); }
    for (const t of this.tracks) out.push(...t.step(dt, this.dark, show(t.el))); const close = this.buttons.filter((b) => this.near.has(b.el)); for (const b of close) b.move(dt); const on = close.map((b) => show(b.el)); for (const [i, b] of close.entries()) { const p = b.pane(this.dark); if (p && on[i]) out.push(p); } const more = this.extra(dt); if (this.real) out.push(...more); return out;
  }
}

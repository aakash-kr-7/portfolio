/**
 * Four product decisions, each one undoable, acted out on a single phone. The people, the bill and the crowd are made up.
 * The levels are not: 400, 3,000, 9,000 and 18,000 points, 50 for an ordinary task and a title called The Finisher are
 * what was in the app's database until the end of November.
 */
type Call = 'levels' | 'counts' | 'cap' | 'door';
const SAYS: Record<Call, string> = {
  levels: 'Finish a lab record, get 50 points.',
  counts: 'Kabir just posted, but he has the fewest followers, so he’s last.',
  cap: 'The $3 is gone and the model calls keep going.',
  door: 'Anyone can walk in, and I can’t follow up with all of them.',
};
const SHIPPED = 'This is how I shipped it. Undo a decision and see what changes.', ALL = 'You’ve undone all four. This is exactly what I didn’t want to ship.';
const PEOPLE = 50, PAINT = ['#fbf8ef', '#f0a9b0', '#9fc6dd', '#f0bf3c', '#a9d3c0', '#7d2338'];

/** One person each. They fall, pile up and lean on the phone: no engine, just "don't overlap" asked a few times a frame. */
class Crowd {
  private x: number[] = []; private y: number[] = []; private px: number[] = []; private py: number[] = []; private r: number[] = []; private c: number[] = []; private gone: boolean[] = [];
  private g: CanvasRenderingContext2D; private w = 0; private h = 0; private floor = 0; private box = { l: 0, r: 0, t: 0 }; private art: HTMLCanvasElement[] = []; private raf = 0; private last = 0; private quiet = 0; private due = 0; private size = 9; private hand = { x: -999, y: -999 }; seen = false;
  constructor(private stage: HTMLElement, private phone: HTMLElement, private canvas: HTMLCanvasElement, private calm: boolean) {
    this.g = canvas.getContext('2d')!;
    stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = stage.getBoundingClientRect(); this.hand = { x: e.clientX - b.left, y: e.clientY - b.top }; this.wake(); }, { passive: true });
    stage.addEventListener('pointerleave', () => { this.hand = { x: -999, y: -999 }; });
  }
  measure(): void {
    const b = this.stage.getBoundingClientRect(), p = this.phone.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (b.width < 2) return; const was = this.w; this.w = b.width; this.h = b.height; this.canvas.width = Math.round(this.w * d); this.canvas.height = Math.round(this.h * d); this.g.setTransform(d, 0, 0, d, 0, 0);
    this.floor = p.bottom - b.top; this.box = { l: p.left - b.left, r: p.right - b.left, t: p.top - b.top }; this.size = Math.max(5.5, Math.min(11, this.w / 62));
    this.art = PAINT.map((c) => { const a = document.createElement('canvas'), s = Math.ceil(this.size * 2.4 * d), q = a.getContext('2d')!, m = s / 2; a.width = a.height = s; q.fillStyle = c; q.beginPath(); q.arc(m, m, m - 1, 0, 7); q.fill(); const l = q.createRadialGradient(m * 0.68, m * 0.56, 0, m, m, m); l.addColorStop(0, 'rgba(255,255,255,.6)'); l.addColorStop(0.26, 'rgba(255,255,255,.06)'); l.addColorStop(0.62, 'rgba(10,20,18,0)'); l.addColorStop(1, 'rgba(10,20,18,.36)'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = l; q.fillRect(0, 0, s, s); return a; });
    if (was && Math.abs(was - this.w) > 2) { const n = this.x.length; this.clear(); this.fill(n); }
  }
  private clear(): void { for (const a of [this.x, this.y, this.px, this.py, this.r, this.c, this.gone]) a.length = 0; }
  private add(i: number): void { const left = i % 2 === 0, l = this.box.l, r = this.size * (0.82 + Math.random() * 0.3), x = left ? r + Math.random() * Math.max(1, l - 2 * r) : this.box.r + r + Math.random() * Math.max(1, this.w - this.box.r - 2 * r), y = -r - Math.random() * 40; this.x.push(x); this.y.push(y); this.px.push(x + (Math.random() - 0.5)); this.py.push(y - 3); this.r.push(r); this.c.push(Math.floor(Math.random() * PAINT.length)); this.gone.push(false); }
  /** As many as it takes to bury the phone. */
  get everyone(): number { const side = (this.w - (this.box.r - this.box.l)) * (this.floor - this.box.t * 0.55); return Math.min(1100, PEOPLE + Math.round(side / (this.size * this.size * 3.05))); }
  fill(n: number): void { this.due = n; if (!this.w) return; if (this.calm) { let left = n - this.x.length; while (left > 0) { for (let k = 0; k < 24 && left > 0; k++, left--) this.add(this.x.length); for (let s = 0; s < 16; s++) this.step(); } for (let s = 0; s < 240; s++) this.step(); this.draw(); } else this.wake(); }
  /** Everyone past the first fifty goes back out through the floor. */
  thin(): void { this.due = PEOPLE; for (let i = PEOPLE; i < this.x.length; i++) this.gone[i] = true; if (this.calm) { for (let s = 0; s < 400; s++) this.step(); this.draw(); } else this.wake(); }
  wake(): void { this.quiet = 0; if (this.raf || !this.seen || this.calm) return; this.last = performance.now(); const loop = (t: number): void => { this.raf = 0; if (!this.seen) return; const n = Math.min(3, Math.max(1, Math.round((t - this.last) / 8.34))); this.last = t; const rush = this.due > 100 ? 9 : 2; for (let k = 0; k < rush && this.x.length < this.due; k++) this.add(this.x.length); let move = 0; for (let s = 0; s < n; s++) move = this.step(); this.draw(); this.quiet = move < 0.09 && this.x.length >= this.due ? this.quiet + 1 : 0; if (this.quiet < 40) this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  private step(): number {
    const { x, y, px, py, r, gone, box, w, floor } = this, n = x.length, cell = this.size * 2.4, cols = Math.ceil(w / cell) + 2; let fastest = 0;
    for (let i = 0; i < n; i++) { const vx = (x[i] - px[i]) * 0.985, vy = Math.min(this.size * 0.9, (y[i] - py[i]) * 0.992 + 0.11); px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy; }
    for (let pass = 0; pass < 3; pass++) {
      const grid = new Map<number, number[]>(); for (let i = 0; i < n; i++) { if (gone[i]) continue; const k = Math.floor(x[i] / cell) + 1 + (Math.floor(y[i] / cell) + 8) * cols, a = grid.get(k); if (a) a.push(i); else grid.set(k, [i]); }
      for (const [k, a] of grid) for (const o of [0, 1, cols - 1, cols, cols + 1]) { const b = grid.get(k + o); if (!b) continue; for (let p = 0; p < a.length; p++) for (let q = o ? 0 : p + 1; q < b.length; q++) { const i = a[p], j = b[q], dx = x[j] - x[i], dy = y[j] - y[i], need = r[i] + r[j], d2 = dx * dx + dy * dy; if (d2 >= need * need || d2 < 1e-6) continue; const d = Math.sqrt(d2), m = (need - d) / d * 0.5; x[i] -= dx * m; y[i] -= dy * m; x[j] += dx * m; y[j] += dy * m; } }
      for (let i = 0; i < n; i++) {
        const R = r[i]; if (gone[i]) continue; const hx = x[i] - this.hand.x, hy = y[i] - this.hand.y, hd = Math.hypot(hx, hy); if (hd < 30 + R && hd > 0.01) { const m = (30 + R - hd) / hd * 0.35; x[i] += hx * m; y[i] += hy * m; }
        // the phone: push out through whichever side is nearest
        const cx = Math.max(box.l + 26, Math.min(box.r - 26, x[i])), cy = Math.max(box.t + 26, y[i]), dx = x[i] - cx, dy = y[i] - cy, d = Math.hypot(dx, dy), need = 26 + R; if (d < need) { if (d > 0.01) { x[i] += dx / d * (need - d); y[i] += dy / d * (need - d); } else x[i] = x[i] < (box.l + box.r) / 2 ? box.l - R : box.r + R; }
        if (x[i] < R) x[i] = R; else if (x[i] > w - R) x[i] = w - R; if (y[i] > floor - R) { y[i] = floor - R; px[i] += (x[i] - px[i]) * 0.12; }
      }
    }
    for (let i = n - 1; i >= 0; i--) { if (gone[i] && y[i] > this.h + 20) { for (const a of [x, y, px, py, r, this.c, gone] as unknown[][]) a.splice(i, 1); continue; } fastest = Math.max(fastest, Math.abs(x[i] - px[i]) + Math.abs(y[i] - py[i])); }
    return fastest;
  }
  private draw(): void { const { g, x, y, r, c } = this; g.clearRect(0, 0, this.w, this.h); for (let i = 0; i < x.length; i++) g.drawImage(this.art[c[i]], x[i] - r[i], y[i] - r[i], r[i] * 2, r[i] * 2); }
}

export function calls(el: HTMLElement, calm: boolean): void {
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T => el.querySelector<T>(s)!, stage = $('.stage'), phone = $('.mock'), says = $('.stage-says'), people = $('.mock-people'), bill = $('[data-bill]'), tape = $('.tape'), undone = new Set<Call>(); stage.hidden = false;
  const crowd = new Crowd(stage, phone, $<HTMLCanvasElement>('.crowd'), calm); let spent = 3, spending = 0, from = 0;

  /** The list slides into its new order, so you see who drops to the bottom. */
  const reorder = (): void => { const rows = [...people.children] as HTMLElement[], was = rows.map((r) => r.getBoundingClientRect().top), key = undone.has('counts') ? 'rank' : 'recent'; people.append(...rows.slice().sort((a, b) => Number(a.dataset[key]) - Number(b.dataset[key]))); if (calm) return; rows.forEach((r, i) => { const d = was[i] - r.getBoundingClientRect().top; if (Math.abs(d) > 1) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.23, 1, .32, 1)' }); }); };
  /** What's been taken out comes off its hook and falls. */
  const drop = (s: string): void => { if (calm) return; const b = stage.getBoundingClientRect(); for (const e of el.querySelectorAll<HTMLElement>(s)) { const r = e.getBoundingClientRect(); if (!r.width) continue; const c = e.cloneNode(true) as HTMLElement; c.classList.add('falling'); c.style.fontSize = getComputedStyle(e).fontSize; Object.assign(c.style, { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px` }); stage.append(c); const tilt = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 30); c.animate([{ transform: 'none' }, { transform: `rotate(${tilt * 0.35}deg)`, offset: 0.22, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { transform: `translateY(${b.height}px) rotate(${tilt}deg)` }], { duration: 900 + Math.random() * 160 }).onfinish = () => c.remove(); } };
  const money = (v: number): void => { bill.textContent = `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; tape.style.setProperty('--spent', String(Math.min(1, (v - 3) / 260))); };
  const spend = (t: number): void => { spending = 0; if (!undone.has('cap')) return; const s = (t - from) / 1000; spent = Math.min(9999.99, 3 + s * 6 + s * s * 3.1); money(spent); if (crowd.seen && spent < 9999) spending = requestAnimationFrame(spend); };
  const say = (t: string): void => { says.textContent = t; if (calm) return; says.classList.remove('new'); void says.offsetWidth; says.classList.add('new'); };

  const set = (k: Call, on: boolean): void => {
    if (!on && k === 'levels') drop('.mock-level, .mock-xp'); if (!on && k === 'counts') drop('.mock-people i');
    if (on) undone.add(k); else undone.delete(k); stage.classList.toggle(k, on);
    if (k === 'counts') reorder(); if (k === 'door') { if (on) crowd.fill(crowd.everyone); else crowd.thin(); }
    if (k === 'cap') { cancelAnimationFrame(spending); from = performance.now(); spent = calm && on ? 412.6 : 3; money(spent); if (on && !calm) spending = requestAnimationFrame(spend); }
    say(undone.size === 4 ? ALL : on ? SAYS[k] : undone.size ? SAYS[[...undone].pop()!] : SHIPPED);
  };
  for (const b of el.querySelectorAll<HTMLButtonElement>('[data-call]')) b.addEventListener('click', () => { const on = !undone.has(b.dataset.call as Call); b.firstChild!.textContent = on ? 'Redo' : 'Undo'; b.closest('li')!.classList.toggle('undone', on); set(b.dataset.call as Call, on); });

  crowd.measure(); let first = true; new ResizeObserver(() => crowd.measure()).observe(stage);
  new IntersectionObserver(([e]) => { crowd.seen = e.isIntersecting; if (!e.isIntersecting) return; if (first) { first = false; crowd.fill(PEOPLE); } else crowd.wake(); if (undone.has('cap') && !spending && !calm) { from = performance.now() - (Math.sqrt(36 + 12.4 * (spent - 3)) - 6) / 6.2 * 1000; spending = requestAnimationFrame(spend); } }, { threshold: 0.15 }).observe(stage);
}

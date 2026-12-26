/**
 * The opening: one dark screen, five quick beats, then the building. His name types itself, and the orange full stop at
 * the end of it is the only thing that travels from one beat to the next. Scrolling picks the beat; the beat then plays
 * by itself, on transforms only, so it stays smooth while the 3D is still loading behind it. The last beat is empty: the
 * screen turns clear, and the building and its first words are already standing there.
 */
const DOT = 120, STEP = 0.75, EARLY = 0.35, KEY = 46;
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
export class Tale {
  /** which beat is on */ at = -1; readonly color = '#141b33';
  private scenes: HTMLElement[]; private stage: HTMLElement; private dot: HTMLElement; private films: HTMLVideoElement[]; private rz = 0; private turn = 0; /** his name is written: the heavy work can start */ readonly typed: Promise<void>;
  constructor(readonly el: HTMLElement, private calm: boolean) {
    const $ = (s: string): HTMLElement => el.querySelector<HTMLElement>(s)!; this.stage = $('.tale-in'); this.dot = $('.dot'); this.scenes = [...el.querySelectorAll<HTMLElement>('.scene')]; this.films = [...el.querySelectorAll('video')];
    // it ends exactly where the last beat starts, so the building's own words are in place at that moment
    el.style.setProperty('--screens', String((this.scenes.length - 1 - EARLY) * STEP + 1));
    for (const s of this.scenes) [...s.querySelectorAll<HTMLElement>('[data-in]')].forEach((k, i) => k.style.setProperty('--i', String(i)));
    addEventListener('resize', () => { clearTimeout(this.rz); this.rz = window.setTimeout(() => this.place(false), 80); });
    this.typed = document.fonts.ready.then(() => this.type($('h1')));
  }
  get last(): boolean { return this.at === this.scenes.length - 1; }
  step(y: number): void {
    const i = Math.min(this.scenes.length - 1, Math.max(0, Math.floor(y / (STEP * innerHeight) + EARLY + 1e-4))); if (i === this.at) return; const first = this.at < 0; this.at = i;
    this.scenes.forEach((s, j) => { s.classList.toggle('on', j === i); s.classList.toggle('past', j < i); s.inert = j !== i; }); this.el.dataset.at = String(i); document.documentElement.dataset.tale = String(i); const s = this.scenes[i], film = s.dataset.films !== undefined;
    for (const v of this.films) { if (film && !this.calm) { v.preload = 'auto'; void v.play().catch(() => {}); } else v.pause(); }
    this.place(!first); const c = s.querySelector<HTMLCanvasElement>('canvas'); if (c && !this.calm) void this.sharpen(c, ++this.turn); if (first) document.documentElement.style.backgroundColor = this.color;
  }
  /** The name types itself. The cursor that typed it shrinks into the full stop. */
  private async type(h: HTMLElement): Promise<void> {
    const done = (): void => { this.place(false); this.el.classList.add('begun'); }; if (this.calm) { done(); return; }
    const keys = [...h.querySelectorAll<HTMLElement>('b')], cursor = h.querySelector<HTMLElement>('.cursor')!, go = (k: HTMLElement, end: boolean): void => { cursor.style.transform = `translate(${k.offsetLeft + (end ? k.offsetWidth : 0)}px, ${k.offsetTop}px)`; };
    go(keys[0], false); this.el.classList.add('typing'); await wait(240); for (const k of keys) { k.style.visibility = 'visible'; go(k, true); await wait(KEY); } await wait(140); done();
  }
  /** His photo comes in the way a slow image used to: a few big squares, then more, then him. */
  private async sharpen(c: HTMLCanvasElement, turn: number): Promise<void> {
    const im = c.previousElementSibling as HTMLImageElement, g = c.getContext('2d')!; c.style.visibility = 'visible'; g.fillStyle = '#27304f'; g.fillRect(0, 0, c.width, c.height); await im.decode().catch(() => {}); await wait(160);
    const small = document.createElement('canvas'), sg = small.getContext('2d')!; for (const n of [5, 9, 16, 32, 64]) { if (turn !== this.turn) return; small.width = small.height = n; sg.drawImage(im, 0, 0, n, n); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, c.width, c.height); await wait(75); } c.style.visibility = 'hidden';
  }
  /** The dot goes to its place in this beat. Places are read from the layout, so a line that's still sliding in doesn't matter. */
  private place(fly: boolean): void {
    const spot = this.scenes[Math.max(0, this.at)].querySelector<HTMLElement>('[data-dot]')!; let x = spot.offsetWidth / 2, y = spot.offsetHeight / 2; for (let e: HTMLElement | null = spot; e && e !== this.stage; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
    if (!fly) this.dot.style.transition = 'none'; this.dot.style.transform = `translate(${x - DOT / 2}px, ${y - DOT / 2}px) scale(${spot.offsetWidth / DOT})`; if (!fly) { void this.dot.offsetWidth; this.dot.style.transition = ''; }
  }
}

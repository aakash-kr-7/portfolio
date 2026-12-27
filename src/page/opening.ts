import { LANDED, Name } from './name';

/**
 * The opening: his name, as big as the screen, with one line under it (name.ts). Then its letters turn into windows and the
 * page falls through the full stop. What's behind it is a still of the first view, and the live building takes its place as
 * soon as it stands. Anything the reader does skips to the end.
 */
/** how long the name stands still, in milliseconds */ const HOLD = 505, clamp = (x: number, most: number): number => Math.min(most, Math.max(0, x)), html = document.documentElement;
export class Opening {
  /** the letters have landed, so the page can be busy for a moment */ readonly moving: Promise<void>; /** it's over, or never ran */ readonly calm: Promise<void>;
  private cover = document.querySelector<HTMLCanvasElement>('.cover')!; private line = document.querySelector<HTMLElement>('.hello')!; private over = false; private raf = 0; private settle = (): void => {}; private roll = (): void => {};
  /** `since` is when the page was asked to start: later than the load when a note came first */
  constructor(play: boolean, base: string, since = 0) {
    this.calm = new Promise((r) => { this.settle = r; }); this.moving = new Promise((r) => { this.roll = r; });
    const behind = document.querySelector<HTMLElement>('.view')!, view = new Image(); let there = false; view.onload = () => { there = true; behind.style.backgroundImage = `url("${view.src}")`; }; view.src = `${base}media/still/${innerWidth < innerHeight ? 'tall/' : ''}top.webp`;
    if (!play) { this.end(); return; }
    const skip = (): void => this.end(); for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const) addEventListener(t, skip, { once: true, passive: true }); addEventListener('scroll', () => { if (scrollY > 24) skip(); }, { passive: true });
    const name = new Name(this.cover); /* on a slow connection the line has been up for a while already, so everything after it is shorter */ const late = performance.now() - since - 600, READ = LANDED + HOLD - clamp(late, HOLD), wait = 400 - clamp(late, 400), ahead = clamp(late - HOLD, 620); let /* its own clock: when the page is busy for a moment, the name waits and nothing is missed */ t = clamp(late - 900, 420), was = performance.now(), open: number | null = null;
    const tick = (): void => {
      if (this.over) return; this.raf = requestAnimationFrame(tick); const now = performance.now(); t += Math.min(34, now - was); was = now;
      if (t > LANDED) this.roll(); if (open === null && t > READ && (there || t > READ + wait)) { open = t - ahead; html.classList.add('inside'); }
      if (name.draw(t, open === null ? null : t - open)) this.end(); this.line.style.top = `${name.foot.toFixed(1)}px`;
    }; tick();
  }
  private end(): void { if (this.over) return; this.over = true; cancelAnimationFrame(this.raf); html.classList.add('titled'); html.classList.remove('rolling'); this.cover.remove(); this.line.remove(); this.roll(); this.settle(); }
}

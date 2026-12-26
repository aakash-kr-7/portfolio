import { LANDED, Name } from './name';

/**
 * The opening, in two parts. First his name, as big as the screen (name.ts): its letters turn into windows, and the page falls
 * through the full stop. What's on the other side is a film shot in this same building (tools/film.ts), so when it ends its
 * last frame is the first view of the live one, and the two swap without anybody noticing. The words are real text laid over
 * it: things that went wrong, and what he built about them. Anything the reader does skips to the end.
 */
const TITLE = 14.75, html = document.documentElement;
export class Opening {
  /** the film has stopped, or never ran */ readonly done: Promise<void>; /** the heavy work can start: the words are over */ readonly calm: Promise<void>; /** the film is running, and it doesn't mind if the page is busy for a moment */ readonly moving: Promise<void>;
  private film = document.querySelector<HTMLVideoElement>('.film')!; private cover = document.querySelector<HTMLCanvasElement>('.cover')!; private box = document.querySelector<HTMLElement>('.cards')!; private cards = [...document.querySelectorAll<HTMLElement>('.card')].map((el) => ({ el, from: Number(el.dataset.from), to: Number(el.dataset.to), on: false })); private over = false; private raf = 0; private finish = (): void => {}; private settle = (): void => {}; private roll = (): void => {};
  constructor(play: boolean, base: string) {
    this.done = new Promise((r) => { this.finish = r; }); this.calm = new Promise((r) => { this.settle = r; }); this.moving = new Promise((r) => { this.roll = r; }); if (!play) { this.film.remove(); this.end(); return; }
    this.start(); this.film.src = `${base}media/film/${innerWidth < innerHeight ? 'tall' : 'wide'}.mp4`; this.film.preload = 'auto';
    const skip = (): void => this.end(); for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const) addEventListener(t, skip, { once: true, passive: true }); addEventListener('scroll', () => { if (scrollY > 24) skip(); }, { passive: true });
  }
  private start(): void {
    const f = this.film, name = new Name(this.cover), t0 = performance.now(); let /* its own clock: when the page is busy for a moment, the name waits and nothing is missed */ t = 0, was = t0, open: number | null = null, asked = false, inside = false;
    const tick = (): void => {
      if (this.over) return; this.raf = requestAnimationFrame(tick); const now = performance.now(); t += Math.min(34, now - was); was = now;
      if (!asked && t > LANDED && f.readyState > 2) { asked = true; f.play().then(() => { open = t; }, () => this.end()); } else if (!asked && now - t0 > LANDED + 3000) { /* on a connection this slow a film would only be in the way */ this.end(); return; }
      if (!inside && name.draw(t, open === null ? null : t - open)) { inside = true; this.cover.remove(); html.classList.add('inside'); this.roll(); }
      if (open === null) return; /* a word takes a frame or two to reach the screen, so it leaves that much early */ const at = f.currentTime + 0.04; for (const k of this.cards) { const on = at >= k.from && at < k.to; if (on !== k.on) { k.on = on; k.el.classList.toggle('on', on); k.el.classList.toggle('gone', !on); } } if (at >= TITLE) { html.classList.add('titled'); this.settle(); } if (f.ended) this.end();
    }; tick();
  }
  end(): void {
    if (this.over) return; this.over = true; cancelAnimationFrame(this.raf); html.classList.add('titled'); html.classList.remove('rolling'); this.box.remove(); this.cover.remove(); const f = this.film; if (f.isConnected && !f.ended) { f.pause(); if (f.readyState > 0 && f.duration) f.currentTime = f.duration - 0.02; else f.remove(); } this.roll(); this.settle(); this.finish();
  }
  /** The live building is standing: take the picture away. */
  clear(): void { const f = this.film; if (!f.isConnected) return; f.classList.add('gone'); setTimeout(() => { f.removeAttribute('src'); f.load(); f.remove(); }, 900); }
}

/**
 * The opening film. It was shot inside this same building (tools/film.ts), so when it ends its last frame is the first
 * view of the live one, and the two swap without anybody noticing. The words are real text laid over it, one card to a
 * cut. Anything the reader does skips straight to the end.
 */
const TITLE = 6.12, html = document.documentElement;
export class Opening {
  /** the film has stopped, or never ran */ readonly done: Promise<void>; /** the heavy work can start: the cuts are over */ readonly calm: Promise<void>;
  /** the film is running: V is still asleep, a good moment to read the code in */ readonly moving: Promise<void>;
  private film = document.querySelector<HTMLVideoElement>('.film')!; private box = document.querySelector<HTMLElement>('.cards')!; private cards = [...document.querySelectorAll<HTMLElement>('.card')].map((el) => ({ el, from: Number(el.dataset.from), to: Number(el.dataset.to), on: false })); private over = false; private raf = 0; private finish = (): void => {}; private settle = (): void => {}; private roll = (): void => {};
  constructor(play: boolean, base: string) {
    this.done = new Promise((r) => { this.finish = r; }); this.calm = new Promise((r) => { this.settle = r; }); this.moving = new Promise((r) => { this.roll = r; }); if (!play) { this.film.remove(); this.end(); return; }
    this.film.src = `${base}media/film/${innerWidth < innerHeight ? 'tall' : 'wide'}.mp4`; this.film.preload = 'auto'; void this.start();
    const skip = (): void => this.end(); for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const) addEventListener(t, skip, { once: true, passive: true }); addEventListener('scroll', () => { if (scrollY > 24) skip(); }, { passive: true });
  }
  private async start(): Promise<void> {
    const f = this.film, late = (ms: number): Promise<false> => new Promise((r) => setTimeout(() => r(false), ms)), can = new Promise<true>((r) => { if (f.readyState > 2) r(true); else f.addEventListener('canplay', () => r(true), { once: true }); });
    await Promise.race([document.fonts.load('900 100px "Hubot Sans Variable"'), late(1500)]); this.fit(); addEventListener('resize', () => this.fit());
    // on a connection this slow a film would only be in the way
    if (!await Promise.race([can, late(3500)]) || this.over) { this.end(); return; } try { await f.play(); this.roll(); } catch { this.end(); return; }
    const tick = (): void => { if (this.over) return; /* a word takes a frame or two to reach the screen, so it leaves that much early */ const t = f.currentTime + 0.04; for (const c of this.cards) { const on = t >= c.from && t < c.to; if (on !== c.on) { c.on = on; c.el.classList.toggle('on', on); } } if (t >= TITLE) { html.classList.add('titled'); this.settle(); } if (f.ended) { this.end(); return; } this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick);
  }
  /** Every word fills the screen, whatever the screen is. */
  private fit(): void { for (const w of this.box.querySelectorAll<HTMLElement>('[data-fit]')) { w.style.fontSize = '100px'; const k = Math.min(innerWidth * (w.closest('.me') && innerWidth > innerHeight ? 0.45 : 0.95) / w.offsetWidth, innerHeight * 0.96 / (w.offsetHeight || 70)); w.style.fontSize = `${Math.floor(100 * k)}px`; } }
  end(): void {
    if (this.over) return; this.over = true; cancelAnimationFrame(this.raf); html.classList.add('titled'); html.classList.remove('rolling'); this.box.remove(); const f = this.film; if (f.isConnected && !f.ended) { f.pause(); if (f.readyState > 0 && f.duration) f.currentTime = f.duration - 0.02; else f.remove(); } this.roll(); this.settle(); this.finish();
  }
  /** The live building is standing: take the picture away. */
  clear(): void { const f = this.film; if (!f.isConnected) return; f.classList.add('gone'); setTimeout(() => { f.removeAttribute('src'); f.load(); f.remove(); }, 900); }
}

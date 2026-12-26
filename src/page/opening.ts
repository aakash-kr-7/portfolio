/**
 * The opening, in two parts. First his name, plastered across the screen, with him coming up behind it. Then the full stop
 * after it, which has been a hole into the building all along, opens and lets you through. What's on the other side is a
 * film shot in this same building (tools/film.ts), so when it ends its last frame is the first view of the live one, and the
 * two swap without anybody noticing. The words are real text laid over it. Anything the reader does skips to the end.
 */
const TITLE = 10.35, /** how long his name is up, in milliseconds */ NAME = 2550, html = document.documentElement;
const late = (ms: number): Promise<false> => new Promise((r) => setTimeout(() => r(false), ms));
export class Opening {
  /** the film has stopped, or never ran */ readonly done: Promise<void>; /** the heavy work can start: the words are over */ readonly calm: Promise<void>; /** the film is running, and it doesn't mind if the page is busy for a moment */ readonly moving: Promise<void>;
  private film = document.querySelector<HTMLVideoElement>('.film')!; private cover = document.querySelector<HTMLElement>('.cover')!; private box = document.querySelector<HTMLElement>('.cards')!; private cards = [...document.querySelectorAll<HTMLElement>('.card')].map((el) => ({ el, from: Number(el.dataset.from), to: Number(el.dataset.to), on: false })); private over = false; private raf = 0; private finish = (): void => {}; private settle = (): void => {}; private roll = (): void => {};
  constructor(play: boolean, base: string) {
    this.done = new Promise((r) => { this.finish = r; }); this.calm = new Promise((r) => { this.settle = r; }); this.moving = new Promise((r) => { this.roll = r; }); if (!play) { this.film.remove(); this.end(); return; }
    this.film.src = `${base}media/film/${innerWidth < innerHeight ? 'tall' : 'wide'}.mp4`; this.film.preload = 'auto'; void this.start();
    const skip = (): void => this.end(); for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const) addEventListener(t, skip, { once: true, passive: true }); addEventListener('scroll', () => { if (scrollY > 24) skip(); }, { passive: true });
  }
  private async start(): Promise<void> {
    const f = this.film, c = this.cover, can = new Promise<true>((r) => { if (f.readyState > 2) r(true); else f.addEventListener('canplay', () => r(true), { once: true }); });
    await Promise.race([Promise.all([document.fonts.load('900 100px "Hubot Sans Variable"'), c.querySelector('img')!.decode().catch(() => {})]), late(1800)]); if (this.over) return; c.classList.add('go');
    // the hole the full stop leaves: measured where it will land, not where it's coming from
    const dot = c.querySelector<HTMLElement>('i')!; let x = dot.offsetWidth / 2, y = dot.offsetHeight / 2; for (let e: HTMLElement | null = dot; e && e !== c; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } const r = dot.offsetWidth / 2, at = `at ${x}px ${y}px`; c.style.setProperty('--ox', `${x}px`); c.style.setProperty('--oy', `${y}px`);
    f.style.clipPath = `circle(0px ${at})`; void can.then(() => { if (!this.over) f.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${r}px ${at})` }], { duration: 360, easing: 'cubic-bezier(.3, 1.7, .5, 1)', fill: 'forwards', delay: 0 }); });
    await late(NAME); // on a connection this slow a film would only be in the way
    if (!await Promise.race([can, late(3000)]) || this.over) { this.end(); return; } try { await f.play(); this.roll(); } catch { this.end(); return; }
    c.classList.add('through'); f.animate([{ clipPath: `circle(${r}px ${at})` }, { clipPath: `circle(${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.1)}px ${at})` }], { duration: 720, easing: 'cubic-bezier(.7, 0, .25, 1)', fill: 'forwards' }).onfinish = () => { f.getAnimations().forEach((a) => a.cancel()); f.style.clipPath = ''; c.remove(); html.classList.add('inside'); };
    const tick = (): void => { if (this.over) return; /* a word takes a frame or two to reach the screen, so it leaves that much early */ const t = f.currentTime + 0.04; for (const k of this.cards) { const on = t >= k.from && t < k.to; if (on !== k.on) { k.on = on; k.el.classList.toggle('on', on); k.el.classList.toggle('gone', !on); } } if (t >= TITLE) { html.classList.add('titled'); this.settle(); } if (f.ended) { this.end(); return; } this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick);
  }
  end(): void {
    if (this.over) return; this.over = true; cancelAnimationFrame(this.raf); html.classList.add('titled'); html.classList.remove('rolling'); this.box.remove(); this.cover.remove(); const f = this.film; f.getAnimations().forEach((a) => a.cancel()); f.style.clipPath = ''; if (f.isConnected && !f.ended) { f.pause(); if (f.readyState > 0 && f.duration) f.currentTime = f.duration - 0.02; else f.remove(); } this.roll(); this.settle(); this.finish();
  }
  /** The live building is standing: take the picture away. */
  clear(): void { const f = this.film; if (!f.isConnected) return; f.classList.add('gone'); setTimeout(() => { f.removeAttribute('src'); f.load(); f.remove(); }, 900); }
}

/**
 * The opening: one short story, told by the orange dot. It starts as the full stop after his name, becomes the one in
 * Asweare's own wordmark, opens into the Dynamic Island, marks what's out, carries a note between coding agents, and
 * goes up as the sun over the building. Scrolling picks the scene; the scene then plays by itself, on transforms only,
 * so it stays smooth while the 3D is still loading behind it.
 */
const DOT = 120, STEP = 0.8;
export class Tale {
  /** which scene is on */ at = -1; /** its colour, for the browser's own bar */ color = '#141b33'; /** page height in screens */ readonly screens: number;
  private scenes: HTMLElement[]; private stage: HTMLElement; private dot: HTMLElement; private wipe: HTMLElement; private films: HTMLVideoElement[]; private flood: Animation | null = null; private rz = 0;
  constructor(readonly el: HTMLElement, private calm: boolean) {
    const $ = (s: string): HTMLElement => el.querySelector<HTMLElement>(s)!; this.stage = $('.tale-in'); this.dot = $('.dot'); this.wipe = $('.wipe'); this.scenes = [...el.querySelectorAll<HTMLElement>('.scene')]; this.films = [...el.querySelectorAll('video')];
    this.screens = (this.scenes.length - 1) * STEP + 1.6; el.style.setProperty('--screens', String(this.screens));
    for (const s of this.scenes) [...s.children].forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(i)));
    addEventListener('resize', () => { clearTimeout(this.rz); this.rz = window.setTimeout(() => this.place(false), 80); });
    void document.fonts.ready.then(() => { this.place(false); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('begun'))); });
  }
  get last(): boolean { return this.at === this.scenes.length - 1; }
  /** Where to scroll to for one scene. */
  topOf(i: number): number { return (i + 0.1) * STEP * innerHeight; }
  step(y: number): void {
    const i = Math.min(this.scenes.length - 1, Math.max(0, Math.floor(y / (STEP * innerHeight) + 0.35))); if (i === this.at) return; const first = this.at < 0; this.at = i;
    this.scenes.forEach((s, j) => { s.classList.toggle('on', j === i); s.inert = j !== i; }); this.el.dataset.at = String(i); document.documentElement.dataset.tale = String(i); const film = this.scenes[i].dataset.films !== undefined;
    for (const v of this.films) { if (film && !this.calm) { v.preload = 'auto'; void v.play().catch(() => {}); } else v.pause(); }
    this.place(!first); this.paint(this.scenes[i].dataset.color!, !first);
  }
  /** Off the screen altogether: nothing in it needs to run. */
  rest(): void { for (const v of this.films) if (!v.paused) v.pause(); }
  /** The dot goes to its place in this scene. Places are read from the layout, so a line that's still sliding in doesn't matter. */
  private place(fly: boolean): void {
    const spot = this.scenes[Math.max(0, this.at)].querySelector<HTMLElement>('[data-dot]')!; let x = spot.offsetWidth / 2, y = spot.offsetHeight / 2; for (let e: HTMLElement | null = spot; e && e !== this.stage; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
    if (!fly) this.dot.style.transition = 'none'; this.dot.style.transform = `translate(${x - DOT / 2}px, ${y - DOT / 2}px) scale(${spot.offsetWidth / DOT})`; this.wipe.style.left = `${x}px`; this.wipe.style.top = `${y}px`; if (!fly) { void this.dot.offsetWidth; this.dot.style.transition = ''; }
  }
  /** The next colour comes out of the dot and floods the screen. */
  private paint(c: string, flow: boolean): void {
    const was = this.color; this.color = c; document.documentElement.style.backgroundColor = c; if (this.flood) { this.flood.cancel(); this.flood = null; this.stage.style.backgroundColor = was; } this.wipe.style.visibility = 'hidden'; if (!flow || this.calm || c === was) { this.stage.style.backgroundColor = c; return; }
    this.wipe.style.backgroundColor = c; this.wipe.style.visibility = 'visible'; const a = this.flood = this.wipe.animate([{ transform: 'translate(-50%, -50%) scale(0)' }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: 760, delay: 90, easing: 'cubic-bezier(.6, 0, .25, 1)', fill: 'both' });
    a.onfinish = () => { this.stage.style.backgroundColor = c; this.wipe.style.visibility = 'hidden'; a.cancel(); this.flood = null; };
  }
}

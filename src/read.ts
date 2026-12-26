import { LINKS } from './config';
import { Glass } from './page/glass';
import { $$, mount } from './page/parts';

/** A story on a page of its own. All of it is already there without this: it only starts the demos and opens Gmail on a computer. */
document.documentElement.classList.add('js');
for (const a of $$<HTMLAnchorElement>('a[data-link]')) { a.href = LINKS[a.dataset.link!] ?? a.href; if (/^https?:/.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; } }
const glass = new Glass(); mount({ glass, isle: { say: () => {} }, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, world: () => null, grown: () => {}, set: { brain: 0, dark: false, room: null } }, document.querySelector<HTMLElement>('.sheet')!);
let last = performance.now(); const tick = (t: number): void => { glass.step(Math.min(0.03, (t - last) / 1000)); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);

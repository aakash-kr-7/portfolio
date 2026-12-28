import type * as THREE from 'three';
import type { World } from '../world/world';

/**
 * Arrows that say what can be pressed. In the page they're a line of text (class "tip") with an arrow drawn in front of it;
 * in the building they follow the thing they point at. Each one is done once its thing has been used, and one switch in
 * the Settings section turns them all off.
 */
type Side = 'up' | 'down' | 'left' | 'right' | 'up-right';
const LINE: Record<Side, [string, string]> = {
  up: ['M34 40C16 40 9 30 11 9', 'M3 17 11.500 7 19 17.500'], 'up-right': ['M6 36C26 40 44 32 48 11', 'M39 18 49 8 55 20'], down: ['M34 6C16 6 9 16 11 37', 'M3 29 11.500 39 19 28.500'], left: ['M46 12C38 30 24 33 8 27', 'M17 18 6 26 17 35'], right: ['M4 12C12 30 28 33 44 27', 'M35 18 46 26 35 35'],
};
const arrow = (side: Side): SVGSVGElement => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'); const thin = side === 'up' || side === 'down'; s.setAttribute('viewBox', thin ? '0 0 38 46' : '0 0 56 46'); if (thin) s.classList.add('thin'); s.setAttribute('aria-hidden', 'true'); for (const d of LINE[side]) { const p = document.createElementNS(N, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); s.append(p); } return s; };

export interface Pin { id: string; text: string; /** the features it shows in */ on: string[]; at: () => THREE.Vector3; side: Side; /** pressing the name does the same as pressing the thing */ press?: () => void }
export class Tips {
  constructor() { for (const t of document.querySelectorAll<HTMLElement>('.tip')) { const side = (t.dataset.arrow ?? 'up') as Side; t.classList.add(side); t.prepend(arrow(side)); } }
  /** An arrow points at what comes right before it. Use that, and the arrow steps back. */
  watch(): void { /* an arrow nobody can see stands still: moving it costs a little on every frame, and there are over twenty */ const seen = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('away', !e.isIntersecting); }, { rootMargin: '80px' }); for (const e of document.querySelectorAll('.tip, .stop')) seen.observe(e); for (const t of document.querySelectorAll<HTMLElement>('.tip')) { let at = t.dataset.arrow === 'down' ? t.nextElementSibling : t.previousElementSibling; if (at?.classList.contains('fine')) at = at.previousElementSibling; at?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button, a')) t.classList.add('used'); }); } }
  pins(list: Pin[], w: World): { step: (key: string) => void; used: (id: string) => void } {
    const box = document.createElement('div'); box.className = 'pins'; box.setAttribute('aria-hidden', 'true'); document.querySelector('main')!.append(box); const all = list.map((p) => { const e = document.createElement('p'); e.className = `pin ${p.side}`; e.append(arrow(p.side === 'left' ? 'right' : p.side === 'right' ? 'left' : p.side === 'up' ? 'down' : 'up'), Object.assign(document.createElement('b'), { textContent: p.text })); box.append(e); if (p.press) { e.classList.add('can'); e.addEventListener('click', p.press); } return { p, e, used: false, was: '' }; });
    return {
      step: (key) => { for (const x of all) { const on = !x.used && x.p.on.includes(key) && innerWidth > 860; x.e.classList.toggle('on', on); if (!on) continue; const q = w.toPage(x.p.at()), to = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`; if (to !== x.was) { x.was = to; x.e.style.transform = to; } } },
      used: (id) => { for (const x of all) if (x.p.id === id) x.used = true; },
    };
  }
}

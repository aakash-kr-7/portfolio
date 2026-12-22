import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

/**
 * "Let's build something." Each letter's weight and width follow the pointer's distance,
 * so the line swells around your cursor. On touch it breathes on its own as it scrolls in.
 */
export function initKinetic(): void {
  const el = document.querySelector<HTMLElement>('.kinetic');
  const zone = document.querySelector<HTMLElement>('.contact');
  if (!el || !zone) return;
  const split = SplitText.create(el, { type: 'chars,words' });
  const chars = split.chars as HTMLElement[];
  const state = chars.map(() => ({ wght: 800, wdth: 70 }));
  const apply = () => chars.forEach((c, i) => { c.style.fontVariationSettings = `'wdth' ${state[i].wdth.toFixed(1)}, 'wght' ${state[i].wght.toFixed(0)}`; });

  if (window.matchMedia('(pointer: fine)').matches) {
    let px = -9999, py = -9999;
    zone.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
    zone.addEventListener('pointerleave', () => { px = -9999; py = -9999; });
    let active = false;
    new IntersectionObserver(([e]) => { active = e.isIntersecting; }).observe(zone);
    gsap.ticker.add(() => {
      if (!active) return;
      chars.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
        const k = Math.max(0, 1 - d / 320);
        state[i].wght += (300 + 600 * (1 - k) - state[i].wght) * 0.15;
        state[i].wdth += (70 + 80 * k - state[i].wdth) * 0.15;
      });
      apply();
    });
  } else {
    gsap.fromTo(state, { wdth: 130, wght: 300 }, {
      wdth: 70, wght: 800, duration: 1.4, ease: 'expo.out', stagger: 0.03, onUpdate: apply,
      scrollTrigger: { trigger: zone, start: 'top 75%', once: true },
    });
  }
}

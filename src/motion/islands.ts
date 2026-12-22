import { gsap } from 'gsap';

/**
 * Decision pills open like Asweare's dynamic island: the pill stretches from its own width to the
 * width of its detail, the dot swells, then the text arrives. Closed, each pill is only as wide as its title.
 */
export function initIslands(reduced: boolean): void {
  document.querySelectorAll<HTMLButtonElement>('.island').forEach((btn) => {
    const body = btn.querySelector<HTMLElement>('.island-body');
    if (!body) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      const w0 = btn.offsetWidth;
      if (open) body.style.display = 'block';
      btn.setAttribute('aria-expanded', String(open));
      if (reduced) {
        body.style.display = open ? 'block' : 'none';
        gsap.set(body, { height: 'auto', opacity: 1 });
        return;
      }
      if (open) {
        const w1 = btn.offsetWidth;
        gsap.timeline()
          .fromTo(btn, { width: w0 }, { width: w1, duration: 0.55, ease: 'expo.out', clearProps: 'width' })
          .fromTo(body, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.6, ease: 'expo.out' }, 0.1);
      } else {
        gsap.to(body, {
          height: 0, opacity: 0, duration: 0.3, ease: 'power2.in',
          onComplete: () => {
            const wa = btn.offsetWidth;
            body.style.display = 'none';
            const wb = btn.offsetWidth;
            gsap.fromTo(btn, { width: wa }, { width: wb, duration: 0.45, ease: 'expo.out', clearProps: 'width' });
          },
        });
      }
    });
  });
}

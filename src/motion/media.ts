import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Phone recordings load only when they come near the screen, and pause when they leave it. */
export function initVideos(still: boolean): void {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) {
        if (v.dataset.src && !v.src) { v.src = v.dataset.src; if (v.dataset.poster) v.poster = v.dataset.poster; }
        if (!still) v.play().catch(() => {});
      } else v.pause();
    }
  }, { rootMargin: '200px 0px' });
  document.querySelectorAll<HTMLVideoElement>('video[data-src]').forEach((v) => io.observe(v));
}

/** Cards rise in as a group; the reel drifts sideways while it crosses the screen. */
export function initReveals(): void {
  ScrollTrigger.batch('.card', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 50, rotateX: -8, transformPerspective: 900 },
      { autoAlpha: 1, y: 0, rotateX: 0, duration: 1, ease: 'expo.out', stagger: 0.08, clearProps: 'transform' }),
  });
  gsap.set('.card', { autoAlpha: 0 });
  const row = document.querySelector<HTMLElement>('.reel-row');
  if (row && window.matchMedia('(min-width: 761px)').matches) {
    gsap.fromTo(row, { x: () => innerWidth * 0.12 }, {
      x: () => -Math.max(0, row.scrollWidth - innerWidth) - innerWidth * 0.04, ease: 'none',
      scrollTrigger: { trigger: '.reel', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
    });
  }
}

/** Opens a card from a tile in the scene: scroll to it and unfold its story. */
export function openCard(id: string, scrollTo: (el: HTMLElement) => void): void {
  const card = document.getElementById(`card-${id}`);
  if (!card) return;
  scrollTo(card);
  const d = card.querySelector('details');
  if (d) setTimeout(() => { d.open = true; }, 700);
}

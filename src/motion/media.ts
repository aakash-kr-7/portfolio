import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initDay } from './day';

/** Phone recordings load only when they come near the screen, and pause when they leave it. */
export function initVideos(still: boolean): void {
  // The day plays its own recordings: on wide screens they share one phone.
  initDay(still);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) {
        if (v.dataset.src && !v.src) { v.src = v.dataset.src; if (v.dataset.poster) v.poster = v.dataset.poster; }
        if (!still) v.play().catch(() => {});
      } else v.pause();
    }
  }, { rootMargin: '200px 0px' });
  document.querySelectorAll<HTMLVideoElement>('video[data-src]').forEach((v) => { if (!v.closest('.day')) io.observe(v); });
}

/** Cards rise in as a group. */
export function initReveals(): void {
  ScrollTrigger.batch('.card', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 50, rotateX: -8, transformPerspective: 900 },
      { autoAlpha: 1, y: 0, rotateX: 0, duration: 1, ease: 'expo.out', stagger: 0.08, clearProps: 'transform' }),
  });
  gsap.set('.card', { autoAlpha: 0 });
}

/** Opens a card from a tile in the scene: scroll to it and unfold its story. */
export function openCard(id: string, scrollTo: (el: HTMLElement) => void): void {
  const card = document.getElementById(`card-${id}`);
  if (!card) return;
  scrollTo(card);
  const d = card.querySelector('details');
  if (d) setTimeout(() => { d.open = true; }, 700);
}

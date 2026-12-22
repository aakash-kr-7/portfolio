import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initIntro } from './intro';
import { initCursor } from './cursor';
import { initKinetic } from './kinetic';
import { initNoise } from './noise';
import { initStage } from './stage';
import { initDecay } from './decay';

gsap.registerPlugin(ScrollTrigger, SplitText);
if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { ST: typeof ScrollTrigger }).ST = ScrollTrigger;

const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

export function initMotion(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  if (reduced) {
    // Same story, no movement: no intro, native scroll, captions stacked beside a still phone.
    root.classList.add('no-intro');
    initNoise(true);
    initStage(true);
    initDecay(true);
    return;
  }

  // Smooth scroll on GSAP's clock, so ScrollTrigger and Lenis never disagree about a frame.
  const lenis = new Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  initCursor();
  initKinetic();
  initNoise(false);

  // Fonts are fetched only once text uses them, so ask up front; measuring before they swap in
  // would put every scroll trigger in the wrong place.
  const fonts = Promise.all([
    document.fonts.load("800 64px 'Anybody Variable'"),
    document.fonts.load("400 17px 'Figtree Variable'"),
    document.fonts.load("700 26px 'Bricolage Grotesque Variable'"),
    document.fonts.load("400 14px 'IBM Plex Serif'"),
  ]).catch(() => undefined).then(() => document.fonts.ready);

  let refreshTimer = 0;
  new ResizeObserver(() => { clearTimeout(refreshTimer); refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 200); })
    .observe(document.querySelector('main') as Element);

  fonts.then(() => {
    initIntro(heroReveal());
    initStage(false);
    initDecay(false);
    headings();
    ScrollTrigger.refresh();
  });
}

/** Hero lines rise out of a mask while their width axis relaxes from stretched to set. */
function heroReveal(): () => void {
  const title = document.querySelector<HTMLElement>('.hero-title');
  if (!title) return () => {};
  const split = SplitText.create(title.querySelectorAll('.line'), { type: 'lines,chars', mask: 'lines' });
  const rest = ['.hero-sub', '.hero-actions', '.live'];
  gsap.set(split.chars, { yPercent: 110, fontVariationSettings: "'wdth' 150" });
  gsap.set(rest, { autoAlpha: 0, y: 18 });
  gsap.set('.noise', { opacity: 0 });
  return () => {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to('.noise', { opacity: 1, duration: 1.2, ease: 'power2.out' }, 0)
      .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.016 }, 0.05)
      .to(split.chars, { fontVariationSettings: "'wdth' 70", duration: 1.4, stagger: 0.01, ease: 'power3.out' }, 0.15)
      .to(rest, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.5);
  };
}

/** Section titles widen into place as they enter: one motif everywhere, so it reads as a system. */
function headings(): void {
  $$('main h2, .contact .kicker').forEach((h) => {
    const split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, {
      yPercent: 105, fontVariationSettings: "'wdth' 130", duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
    });
  });
}

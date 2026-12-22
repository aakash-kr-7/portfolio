import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initIntro } from './intro';
import { initCursor } from './cursor';
import { initKinetic } from './kinetic';
import { initFollow, renderStaticJourneys } from './follow';
import { initVideos, initReveals, openCard } from './media';
import type { SystemScene } from '../system/scene';

gsap.registerPlugin(ScrollTrigger, SplitText);
if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { ST: typeof ScrollTrigger }).ST = ScrollTrigger;

const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

export async function initMotion(): Promise<void> {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const root = document.documentElement;
  // Three.js loads in its own chunk, so the words are on screen before the 3D arrives.
  const sys = await import('../system/scene');
  const gl = sys.webglAvailable();
  if (!gl) root.classList.add('no-webgl');
  renderStaticJourneys();

  const canvas = document.querySelector<HTMLCanvasElement>('.sys-canvas');
  const labels = document.querySelector<HTMLElement>('.sys-labels');
  let lenis: Lenis | null = null;
  const scrollTo = (el: HTMLElement) => { if (lenis) lenis.scrollTo(el, { offset: -90, duration: 1.4 }); else el.scrollIntoView({ behavior: 'auto' }); };
  const scene: SystemScene | null = gl && canvas && labels
    ? new sys.SystemScene(canvas, labels, { mobile, still: reduced, onPick: (node) => { if (node.card) openCard(node.card, scrollTo); } })
    : null;

  if (reduced || !scene) {
    // Same content, no movement: a still frame of the system, the journeys as lists.
    root.classList.add('no-intro', 'static');
    scene?.renderOnce();
    initVideos(true);
    return;
  }

  // Smooth scroll on GSAP's clock, so ScrollTrigger and Lenis never disagree about a frame.
  const smooth = new Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
  lenis = smooth;
  smooth.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => smooth.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  initCursor();
  initKinetic();
  initVideos(false);

  const fonts = Promise.all([
    document.fonts.load("800 64px 'Anybody Variable'"),
    document.fonts.load("400 17px 'Figtree Variable'"),
  ]).catch(() => undefined).then(() => document.fonts.ready);

  let refreshTimer = 0;
  new ResizeObserver(() => { clearTimeout(refreshTimer); refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 200); })
    .observe(document.querySelector('main') as Element);

  fonts.then(() => {
    initIntro(heroReveal());
    // The hero's scroll turns the whole system a little before the journeys take over.
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => scene.setOrbit(-s.progress * 0.45) });
    initFollow(scene, mobile);
    initReveals();
    headings();
    ScrollTrigger.refresh();
  });
}

/** Hero lines rise out of a mask while their width axis relaxes from stretched to set. */
function heroReveal(): () => void {
  const title = document.querySelector<HTMLElement>('.hero-title');
  if (!title) return () => {};
  const split = SplitText.create(title.querySelectorAll('.line'), { type: 'lines,chars', mask: 'lines' });
  const rest = ['.hero-eyebrow', '.hero-sub', '.hero-actions', '.hero-hint', '.live'];
  gsap.set(split.chars, { yPercent: 110, fontVariationSettings: "'wdth' 150" });
  gsap.set(rest, { autoAlpha: 0, y: 18 });
  gsap.set('.sys-stage', { opacity: 0 });
  return () => {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to('.sys-stage', { opacity: 1, duration: 1.6, ease: 'power2.out' }, 0)
      .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.014 }, 0.1)
      .to(split.chars, { fontVariationSettings: "'wdth' 72", duration: 1.4, stagger: 0.008, ease: 'power3.out' }, 0.2)
      .to(rest, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.07 }, 0.55);
  };
}

/** Section titles widen into place as they enter: one motif everywhere, so it reads as a system. */
function headings(): void {
  $$('.learned h2, .reel h2, .meno h2, .contact .kicker').forEach((h) => {
    const split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, {
      yPercent: 105, fontVariationSettings: "'wdth' 130", duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
    });
  });
}

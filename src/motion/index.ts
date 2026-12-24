import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initCursor } from './cursor';
import { initKinetic } from './kinetic';
import { initFollow, renderStaticJourneys } from './follow';
import { initVideos, initReveals, openCard } from './media';
import { LazyStage } from './stage';
import type { Node } from '../system/graph';

gsap.registerPlugin(ScrollTrigger, SplitText);
if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { ST: typeof ScrollTrigger }).ST = ScrollTrigger;

const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

export function initMotion(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('.sys-canvas');
  const labels = document.querySelector<HTMLElement>('.sys-labels');
  // Someone saving data gets the picture of the map, not a 600 kB download.
  const map = !saveData && webglAvailable() && canvas && labels ? { canvas, labels } : null;
  const stage = new LazyStage();
  let lenis: Lenis | null = null;
  const scrollTo = (el: HTMLElement) => { if (lenis) lenis.scrollTo(el, { offset: -90, duration: 1.4 }); else el.scrollIntoView({ behavior: 'auto' }); };
  const opts = { mobile, still: reduced, onPick: (node: Node) => { if (node.card) openCard(node.card, scrollTo); } };
  if (!map) root.classList.add('no-webgl');

  if (reduced || !map) {
    // Same content, no movement: a still frame of the system, the journeys as lists.
    root.classList.add('static');
    renderStaticJourneys();
    initVideos(true);
    window.__opening?.ready(() => {});
    if (map) void stage.load(map.canvas, map.labels, opts, Promise.resolve());
    return;
  }

  // Smooth scroll on GSAP's clock, so ScrollTrigger and Lenis never disagree about a frame.
  const smooth = new Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
  lenis = smooth;
  smooth.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => smooth.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  initCursor();
  initVideos(false);

  let refreshTimer = 0;
  new ResizeObserver(() => { clearTimeout(refreshTimer); refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 200); })
    .observe(document.querySelector('main') as Element);

  // Splitting text into lines needs the real fonts. A font that never comes must not hold the page.
  const fonts = Promise.race([
    Promise.all([document.fonts.load("800 64px 'Anybody Variable'"), document.fonts.load("400 17px 'Figtree Variable'")]).catch(() => undefined),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  // Someone who has already moved on must not be pulled back to the section their link named.
  let moved = false;
  (['wheel', 'touchmove', 'keydown', 'pointerdown'] as const).forEach((e) => window.addEventListener(e, () => { moved = true; }, { once: true, passive: true }));

  const quiet = fonts.then(() => {
    initKinetic();
    // The hero's scroll turns the whole system a little before the journeys take over.
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => stage.setOrbit(-s.progress * 0.45) });
    initFollow(stage, mobile);
    initReveals();
    headings();
    ScrollTrigger.refresh();
    // Pinning the journeys made the page longer, so a link to a later section has to land again.
    const linked = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    if (linked && !moved) smooth.scrollTo(linked, { offset: -72, immediate: true, force: true });

    // The headline rises only from behind the opening. If the page is already showing it, it stays put.
    const opening = window.__opening;
    return new Promise<void>((done) => {
      if (!opening || opening.over) done();
      else { const reveal = heroReveal(); opening.ready(() => { reveal(); setTimeout(done, 1300); }); }
    });
  });
  void stage.load(map.canvas, map.labels, opts, quiet);
}

function webglAvailable(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') ?? c.getContext('webgl')); } catch { return false; }
}

/** Hero lines rise out of a mask while their width axis relaxes from stretched to set. */
function heroReveal(): () => void {
  const title = document.querySelector<HTMLElement>('.hero-title');
  if (!title) return () => {};
  const split = SplitText.create(title.querySelectorAll('.line'), { type: 'lines,words,chars', mask: 'lines' });
  const rest = ['.hero-eyebrow', '.hero-sub', '.hero-actions', '.hero-hint', '.live'];
  // The letters start wider than they end. Without this, a full line would wrap again on a phone.
  gsap.set(split.lines, { whiteSpace: 'nowrap' });
  gsap.set(split.chars, { yPercent: 110, fontVariationSettings: "'wdth' 110" });
  gsap.set(rest, { autoAlpha: 0, y: 18 });
  return () => {
    gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { split.revert(); gsap.set(rest, { clearProps: 'all' }); } })
      .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.012 }, 0)
      .to(split.chars, { fontVariationSettings: "'wdth' 72", duration: 1.2, stagger: 0.006, ease: 'power3.out' }, 0.05)
      .to(rest, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06 }, 0.3);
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

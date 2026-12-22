import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initField } from './field';
import { initIntro } from './intro';
import { initIslands } from './islands';
import { initCursor } from './cursor';
import { initKinetic } from './kinetic';

gsap.registerPlugin(ScrollTrigger, SplitText);
if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { ST: typeof ScrollTrigger }).ST = ScrollTrigger;

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

export function initMotion(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  const canvas = $<HTMLCanvasElement>('.field');
  const field = canvas ? initField(canvas, reduced) : { grow: () => {} };

  initIslands(reduced);

  if (reduced) {
    // Same content, no movement: no intro, native scroll, final numbers already in the HTML.
    root.classList.add('no-intro');
    $$('.decay li').forEach((li) => li.style.setProperty('--w', `${(Number(li.dataset.days) / 180) * 100}%`));
    return;
  }

  // Smooth scroll on GSAP's clock, so ScrollTrigger and Lenis never disagree about a frame.
  const lenis = new Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  initCursor();
  initKinetic();

  // Fonts are only fetched once text uses them, so ask for them up front; measuring before
  // they swap in would put every scroll trigger in the wrong place.
  const fonts = Promise.all([
    document.fonts.load("800 64px 'Anybody Variable'"),
    document.fonts.load("400 17px 'Figtree Variable'"),
    document.fonts.load("700 17px 'Figtree Variable'"),
  ]).catch(() => undefined).then(() => document.fonts.ready);

  // Anything that changes the page's height later (an island opening, a late image) re-measures.
  let refreshTimer = 0;
  new ResizeObserver(() => { clearTimeout(refreshTimer); refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 200); })
    .observe(document.querySelector('main') as Element);

  fonts.then(() => {
    const heroIn = heroReveal(field.grow);
    initIntro(heroIn);
    counters();
    headings();
    descent();
    timeline();
    meno();
    ScrollTrigger.refresh();
  });
}

/** Hero lines rise out of a mask while their width axis relaxes from stretched to set. */
function heroReveal(grow: () => void): () => void {
  const title = $('.hero-title');
  if (!title) return grow;
  const split = SplitText.create(title.querySelectorAll('.line'), { type: 'lines,chars', mask: 'lines' });
  gsap.set(split.chars, { yPercent: 110, fontVariationSettings: "'wdth' 150" });
  gsap.set(['.hero-role', '.hero-sub', '.hero-actions', '.live'], { autoAlpha: 0, y: 18 });
  return () => {
    grow();
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.018 })
      .to(split.chars, { fontVariationSettings: "'wdth' 72", duration: 1.4, stagger: 0.012, ease: 'power3.out' }, 0.1)
      .to(['.hero-role', '.hero-sub', '.hero-actions', '.live'], { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.45);
    // Scrolling away squeezes the title, as if the page is being compressed into the next section.
    gsap.to(title, {
      fontVariationSettings: "'wdth' 50", opacity: 0.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  };
}

function counters(): void {
  $$('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? '';
    const fmt = (v: number) => (el.dataset.format === 'comma' ? Math.round(v).toLocaleString('en-US') : String(Math.round(v))) + suffix;
    const state = { v: 0 };
    el.textContent = fmt(0);
    gsap.to(state, {
      v: end, duration: 1.8, ease: 'expo.out',
      onUpdate: () => { el.textContent = fmt(state.v); },
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    });
  });
}

/** Section titles widen into place as they enter. One motif, used everywhere, so it reads as a system. */
function headings(): void {
  $$('main h2, .contact .kicker').forEach((h) => {
    const split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, {
      yPercent: 105, fontVariationSettings: "'wdth' 130", duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
    });
  });
}

/** The dot falls down the rail as you read down the stack; each layer lights up as it passes. */
function descent(): void {
  const descentEl = $('.descent');
  const fill = $('.rail-fill');
  const dot = $('.rail-dot');
  const wrap = $('.rail-wrap');
  if (!descentEl || !fill || !dot || !wrap) return;
  dot.style.display = 'block';
  gsap.timeline({ scrollTrigger: { trigger: descentEl, start: 'top 15%', end: 'bottom 85%', scrub: 0.6 } })
    .to(fill, { scaleY: 1, ease: 'none' }, 0)
    .to(dot, { y: () => wrap.clientHeight, ease: 'none' }, 0);

  $$('.layer').forEach((layer) => {
    const chips = $$('.chips li', layer);
    gsap.set(layer, { opacity: 0.25 });
    ScrollTrigger.create({
      trigger: layer, start: 'top 60%', end: 'bottom 40%',
      onToggle: (self) => gsap.to(layer, { opacity: self.isActive ? 1 : 0.25, duration: 0.5 }),
    });
    gsap.from(chips, {
      scale: 0, transformOrigin: 'left center', duration: 0.6, ease: 'back.out(2)', stagger: 0.05,
      scrollTrigger: { trigger: layer, start: 'top 60%', once: true },
    });
  });
}

/** Desktop: the six months scroll sideways while the page is pinned. Phones keep a native swipe. */
function timeline(): void {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const section = $('.timeline');
    const list = $('.timeline-list');
    if (!section || !list) return;
    document.documentElement.classList.add('pin-timeline');
    const distance = () => Math.max(0, list.scrollWidth - window.innerWidth + 80);
    gsap.to(list, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });
    return () => document.documentElement.classList.remove('pin-timeline');
  });
}

function meno(): void {
  $$('.decay li').forEach((li) => {
    const w = (Number(li.dataset.days) / 180) * 100;
    gsap.fromTo(li, { '--w': '0%' }, {
      '--w': `${w}%`, ease: 'power2.out',
      scrollTrigger: { trigger: li, start: 'top 90%', end: 'top 55%', scrub: 0.6 },
    });
  });
  gsap.from('.tiers li', {
    x: -24, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.tiers', start: 'top 80%', once: true },
  });
}

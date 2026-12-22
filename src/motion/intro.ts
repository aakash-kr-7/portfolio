import { gsap } from 'gsap';

/**
 * The signature moment, borrowed from Asweare's own UI: one orange dot grows into an island
 * that says the name, then the island opens into the page. About 1.8 s the first time in a
 * session and a quick fade after that, so a recruiter reopening the link isn't made to wait.
 */
export function initIntro(onDone: () => void): void {
  const intro = document.querySelector<HTMLElement>('.intro');
  const island = intro?.querySelector<HTMLElement>('.intro-island');
  const name = intro?.querySelector<HTMLElement>('.intro-name');
  const dot = intro?.querySelector<HTMLElement>('.intro-dot');
  if (!intro || !island || !name || !dot) { onDone(); return; }

  let seen = false;
  try { seen = sessionStorage.getItem('intro-seen') === '1'; sessionStorage.setItem('intro-seen', '1'); } catch { /* private mode */ }

  if (seen) {
    gsap.to(intro, { autoAlpha: 0, duration: 0.35, onComplete: () => { intro.remove(); onDone(); } });
    return;
  }

  const fullW = island.offsetWidth;
  gsap.set(island, { width: 18, height: 18, padding: 0, backgroundColor: '#ff6a1f' });
  gsap.set([dot, name], { autoAlpha: 0 });
  gsap.set(name, { fontVariationSettings: "'wdth' 150", x: -10 });

  let done = false;
  const once = () => { if (!done) { done = true; onDone(); } };
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { once(); intro.remove(); } })
    .to(island, { scale: 1.6, duration: 0.35, ease: 'back.out(3)' })
    .to(island, { scale: 1, duration: 0.25, ease: 'power2.in' })
    .to(island, { width: fullW, height: 56, paddingLeft: 22, paddingRight: 22, backgroundColor: '#19191f', duration: 0.75 })
    .to(dot, { autoAlpha: 1, duration: 0.2 }, '<0.1')
    .to(name, { autoAlpha: 1, x: 0, fontVariationSettings: "'wdth' 100", duration: 0.8 }, '<')
    .to(island, { scale: 0.6, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, '+=0.35')
    .to(intro, { clipPath: 'circle(0% at 50% 50%)', duration: 0.7, ease: 'expo.inOut' }, '<0.15')
    .call(once, [], '<0.25');

  // Never trap anyone behind the intro: a click or a key jumps to the end.
  const skip = () => tl.progress(1);
  intro.addEventListener('click', skip, { once: true });
  window.addEventListener('keydown', skip, { once: true });
}

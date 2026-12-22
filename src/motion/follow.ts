import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JOURNEYS } from '../system/graph';
import type { SystemScene } from '../system/scene';

const STEPS = JOURNEYS.flatMap((j, ji) => j.steps.map((s, si) => ({ ...s, journey: j, ji, si })));

/** The same journeys as plain lists, for reduced motion and for browsers without WebGL. */
export function renderStaticJourneys(): void {
  const box = document.querySelector<HTMLElement>('.follow-static');
  if (!box) return;
  box.innerHTML = `<p class="kicker kicker-hot">Follow it through</p><h2>One tap touches half the system.</h2>` +
    JOURNEYS.map((j) => `<div class="fs-journey"><h3>${j.name}</h3><ol>${j.steps.map((s) => `<li><b>${s.title}.</b> ${s.text}</li>`).join('')}</ol></div>`).join('');
}

/**
 * Pins the journeys section and plays one step per stretch of scroll: the scene lights the step's
 * path and carries the packet along it, the card says what happened, and the phone shows the real
 * recording for that journey when there is one.
 */
export function initFollow(scene: SystemScene, mobile: boolean): void {
  const section = document.querySelector<HTMLElement>('.follow');
  const pin = section?.querySelector<HTMLElement>('.follow-pin');
  const tabs = section?.querySelector<HTMLOListElement>('.jtabs');
  const journeyEl = section?.querySelector<HTMLElement>('.follow-journey');
  const stepEl = section?.querySelector<HTMLElement>('.follow-step');
  const textEl = section?.querySelector<HTMLElement>('.follow-text');
  const bar = section?.querySelector<HTMLElement>('.follow-bar span');
  const phone = section?.querySelector<HTMLElement>('.follow-phone');
  const video = phone?.querySelector<HTMLVideoElement>('video');
  if (!section || !pin || !tabs || !journeyEl || !stepEl || !textEl || !bar || !phone || !video) return;

  tabs.innerHTML = JOURNEYS.map((j) => `<li><i></i><span>${j.name}</span></li>`).join('');
  const tabEls = Array.from(tabs.children) as HTMLElement[];
  const fills = tabEls.map((t) => t.querySelector('i') as HTMLElement);

  let shown = -1, journeyShown = -1; let clip: string | undefined;
  const show = (i: number) => {
    if (i === shown) return;
    const s = STEPS[i];
    scene.setPath(s.path, 0);
    const swap = () => {
      journeyEl.textContent = `${s.journey.name} · ${s.si + 1} of ${s.journey.steps.length}`;
      stepEl.textContent = s.title; textEl.textContent = s.text;
    };
    if (shown === -1) swap();
    else {
      gsap.killTweensOf([stepEl, textEl]);
      gsap.to([stepEl, textEl], { autoAlpha: 0, y: -8, duration: 0.18, ease: 'power2.in', onComplete: () => {
        swap(); gsap.fromTo([stepEl, textEl], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', stagger: 0.05 });
      } });
    }
    if (s.ji !== journeyShown) { journeyShown = s.ji; tabEls.forEach((t, k) => t.classList.toggle('on', k === s.ji)); }
    // The phone only shows a recording that shows this very step; otherwise it steps aside.
    if (s.video !== clip) {
      clip = s.video;
      if (clip) { video.poster = `media/app/${clip}.webp`; video.src = `media/app/${clip}.mp4`; video.play().catch(() => {}); phone.classList.add('on'); }
      else { phone.classList.remove('on'); video.pause(); }
    }
    shown = i;
  };

  const ease = gsap.parseEase('power2.inOut');
  ScrollTrigger.create({
    trigger: section, pin, start: 'top top', end: () => `+=${innerHeight * STEPS.length * (mobile ? 0.5 : 0.6)}`, scrub: true,
    onUpdate: (self) => {
      const f = Math.min(STEPS.length - 1e-4, self.progress * STEPS.length), i = Math.floor(f), local = f - i;
      show(i);
      // The packet travels in the first three quarters of each stretch and rests at the end of its path.
      scene.setProgress(ease(Math.min(1, local / 0.75)));
      bar.style.transform = `scaleX(${local.toFixed(3)})`;
      const s = STEPS[i];
      fills.forEach((el, k) => { el.style.transform = `scaleX(${k < s.ji ? 1 : k > s.ji ? 0 : ((s.si + local) / s.journey.steps.length).toFixed(3)})`; });
    },
    onEnter: () => show(Math.max(0, shown)),
    onLeaveBack: () => { scene.setPath(null); shown = -1; journeyShown = -1; clip = undefined; phone.classList.remove('on'); video.pause(); },
  });
}

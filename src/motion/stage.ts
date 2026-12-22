import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * The signature: one phone, one scroll.
 * Act 1: the phone's island says what just happened, the way Asweare's island does, and the
 * caption beside it says what the backend did to make that line true. The island lines are
 * the app's own strings.
 * Act 2: the phone comes apart into the layers underneath it, in CSS 3D (compositor only, no
 * WebGL), so it runs on a mid-range Android phone.
 */

// Where each act starts, as a share of the pinned scroll.
const STEP = [0, 0.13, 0.26, 0.39, 0.52, 0.65];

type Line = { text: string; fill?: number } | null;

/** What the island says at a given point of the scroll. */
function lineAt(p: number): Line {
  if (p < STEP[1]) {
    const local = p / STEP[1];
    return local < 0.5 ? { text: 'Sending your Post…', fill: Math.min(1, local / 0.45) } : { text: 'Posted to your people.' };
  }
  if (p < STEP[2]) return (p - STEP[1]) / (STEP[2] - STEP[1]) < 0.55 ? null : { text: 'Back online. Your Pulse went through.' };
  if (p < STEP[3]) return { text: 'In your Planner' };
  if (p < STEP[4]) return (p - STEP[3]) / (STEP[4] - STEP[3]) < 0.5 ? null : { text: 'Saved.' };
  if (p < STEP[5]) return (p - STEP[4]) / (STEP[5] - STEP[4]) < 0.45 ? null : { text: 'Taken back. Nobody sees it now.' };
  return null;
}

export function initStage(reduced: boolean): void {
  const stage = document.querySelector<HTMLElement>('.stage');
  const stack = document.querySelector<HTMLElement>('.stack');
  const island = document.querySelector<HTMLElement>('.island');
  const islandText = island?.querySelector<HTMLElement>('.island-text');
  const islandFill = island?.querySelector<HTMLElement>('.island-fill');
  const caps = Array.from(document.querySelectorAll<HTMLElement>('.cap'));
  const layerItems = Array.from(document.querySelectorAll<HTMLElement>('.layer-list li'));
  if (!stage || !stack || !island || !islandText || !islandFill) return;

  if (reduced) {
    document.documentElement.classList.add('static');
    islandText.textContent = 'Posted to your people.';
    return;
  }

  // The island: collapse to its dot, swap the words, grow to fit them.
  let current = '';
  const say = (line: Line) => {
    const text = line?.text ?? '';
    islandFill.style.width = `${(line?.fill ?? 0) * 100}%`;
    if (text === current) return;
    current = text;
    const w0 = island.offsetWidth;
    islandText.textContent = text;
    islandText.style.display = text ? 'block' : 'none';
    const w1 = island.offsetWidth;
    gsap.fromTo(island, { width: w0 }, { width: w1, duration: 0.5, ease: 'expo.out', clearProps: 'width' });
    if (text) gsap.fromTo(islandText, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.08 });
  };
  say(lineAt(0));

  let shown = 0;
  const showCap = (i: number) => {
    if (i === shown) return;
    const down = i > shown, next = caps[i];
    // Fast scrolling can skip steps mid-fade, so every other caption is sent out, not just the last one.
    gsap.killTweensOf(caps);
    caps.forEach((c, j) => {
      if (j !== i && Number(gsap.getProperty(c, 'opacity')) > 0) gsap.to(c, { autoAlpha: 0, y: down ? -18 : 18, duration: 0.3, ease: 'power2.in' });
    });
    if (next) gsap.fromTo(next, { autoAlpha: 0, y: down ? 22 : -22 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', delay: 0.12 });
    shown = i;
  };

  const mobile = window.matchMedia('(max-width: 900px)').matches;
  const gap = mobile ? 70 : 115;
  const plates = Array.from(stack.querySelectorAll<HTMLElement>('.plate:not(.phone)'));

  // One scrubbed timeline, duration 1, so positions read as shares of the scroll.
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
  tl.set({}, {}, 1);
  // Act 1, step 0: the new post drops into the feed.
  tl.fromTo('.post-new', { opacity: 0, y: -30, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.06 }, 0.01);
  // Step 1: offline, the Pulse waits, then goes.
  tl.to('.offline', { opacity: 1, y: 0, duration: 0.02 }, STEP[1])
    .fromTo('.pulse-sent', { backgroundColor: 'rgba(255,106,31,0)', color: '#62626c', borderStyle: 'dashed' },
      { backgroundColor: 'rgba(255,106,31,1)', color: '#19191f', borderStyle: 'solid', duration: 0.02 }, STEP[1] + 0.07)
    .to('.offline', { opacity: 0, y: -8, duration: 0.02 }, STEP[1] + 0.07);
  // Step 2: the Post becomes a private task.
  tl.to('.screen-feed', { autoAlpha: 0, x: -30, duration: 0.03 }, STEP[2])
    .fromTo('.screen-planner', { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.03 }, STEP[2] + 0.01)
    .fromTo('.task-borrowed', { opacity: 0, x: 40, scale: 0.9 }, { opacity: 1, x: 0, scale: 1, duration: 0.04 }, STEP[2] + 0.03);
  // Step 3: V drafts, nothing is saved until you say so.
  tl.fromTo('.task-v', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.03, stagger: 0.01 }, STEP[3] + 0.005)
    .fromTo('.v-row', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.03 }, STEP[3])
    .to('.task-v', { borderStyle: 'solid', borderColor: '#e4e4dc', duration: 0.01 }, STEP[3] + 0.07)
    .to('.v-row', { opacity: 0, y: 24, duration: 0.02 }, STEP[3] + 0.09);
  // Step 4: back to the feed; a Post is taken back.
  tl.to('.screen-planner', { autoAlpha: 0, x: 30, duration: 0.03 }, STEP[4])
    .to('.screen-feed', { autoAlpha: 1, x: 0, duration: 0.03 }, STEP[4] + 0.01)
    .to('.post-take', { opacity: 0, scale: 0.92, duration: 0.03 }, STEP[4] + 0.05)
    .to('.post-take', { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -12, duration: 0.03 }, STEP[4] + 0.08);
  // Act 2: the phone tilts and its layers come out underneath.
  tl.to(stack, { rotateX: 58, rotateZ: -26, scale: mobile ? 0.6 : 0.66, x: mobile ? -10 : -40, y: mobile ? -gap * 1.9 : -gap * 2.1, duration: 0.14, ease: 'power3.inOut' }, STEP[5])
    .to(plates, { opacity: 1, duration: 0.04, stagger: 0.01 }, STEP[5] + 0.03);
  plates.forEach((plate) => {
    const depth = Number(plate.dataset.plate);
    tl.fromTo(plate, { z: 0 }, { z: -depth * gap, duration: 0.16, ease: 'power3.out' }, STEP[5] + 0.04);
  });

  ScrollTrigger.create({
    trigger: stage,
    start: 'top top',
    end: () => `+=${window.innerHeight * (mobile ? 7 : 8)}`,
    pin: true,
    scrub: 0.7,
    animation: tl,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      const p = self.progress;
      say(lineAt(p));
      const step = STEP.reduce((acc, s, i) => (p >= s ? i : acc), 0);
      showCap(step);
      if (step === 5) {
        const k = Math.min(4, Math.max(0, Math.floor(((p - STEP[5]) / (1 - STEP[5])) * 6) - 1));
        layerItems.forEach((li, i) => li.classList.toggle('on', i <= k));
      }
    },
  });
}

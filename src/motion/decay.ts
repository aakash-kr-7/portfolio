import { gsap } from 'gsap';

/** MENO's ranking, shown: scroll moves the clock from day 0 to day 180 and each memory fades by its own half-life. */
export function initDecay(still: boolean): void {
  const stage = document.querySelector<HTMLElement>('.decay-stage');
  const dayEl = document.querySelector<HTMLElement>('.decay-day');
  const cards = Array.from(document.querySelectorAll<HTMLElement>('.strata .k'));
  if (!stage || !dayEl || !cards.length) return;
  const render = (day: number) => {
    dayEl.textContent = `Day ${Math.round(day)}`;
    cards.forEach((k) => {
      const left = Math.pow(0.5, day / Number(k.dataset.life));
      k.style.opacity = String(0.12 + 0.88 * left);
      const bar = k.querySelector<HTMLElement>('.bar');
      if (bar) bar.style.transform = `scaleX(${left})`;
    });
  };
  if (still) { render(60); return; }
  render(0);
  const state = { day: 0 };
  gsap.to(state, {
    day: 180, ease: 'none', onUpdate: () => render(state.day),
    scrollTrigger: { trigger: stage, start: 'top 55%', end: 'bottom 45%', scrub: 0.5 },
  });
}

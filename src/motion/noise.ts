import { gsap } from 'gsap';

/**
 * The hero's backdrop: the internet as most feeds serve it. Ads, bait, bots, strangers.
 * Columns drift on their own; scrolling tears the wall apart so the next act can start.
 * The card text is invented and names no real brand or person.
 */
const CARDS: { b: string; t: string; tag?: string; cls?: string; count?: string }[] = [
  { b: 'Sponsored', t: 'Glow up in 7 days. Doctors hate this one trick.', tag: 'Ad', cls: 'ad' },
  { b: '@growth.hacks.daily', t: 'Comment YES and I will DM you my free course.', tag: 'Bot', cls: 'bot', count: '48K' },
  { b: 'Suggested for you', t: 'A creator you never followed just went live.', tag: 'Suggested' },
  { b: 'Reel', t: 'POV: you are the main character.', count: '2.1M' },
  { b: '@user88472019', t: 'Great post! Check my profile for crypto tips.', tag: 'Bot', cls: 'bot' },
  { b: 'Sponsored', t: 'Last chance. Sale ends in 00:59.', tag: 'Ad', cls: 'ad' },
  { b: 'Trending', t: 'Everyone is talking about this. You should be too.', count: '890K' },
  { b: 'AI generated', t: 'A sunset that never happened, 40K likes.', tag: 'AI', cls: 'bot' },
  { b: 'Suggested reel', t: 'Wait for the end.', count: '5.6M' },
  { b: '@buy.followers.fast', t: '10K followers for ₹99. Real and active.', tag: 'Bot', cls: 'bot' },
  { b: 'Sponsored', t: 'Your friends are using this app. Are you?', tag: 'Ad', cls: 'ad' },
  { b: 'Because you watched', t: '47 more videos exactly like that one.', count: '12M' },
  { b: 'People you may know', t: '312 strangers with one mutual.', tag: 'Suggested' },
  { b: 'Live now', t: 'Gifts unlock a shoutout.', count: '7.4K' },
];

export function initNoise(still: boolean): void {
  const wall = document.querySelector<HTMLElement>('.noise');
  if (!wall) return;
  const cols = window.matchMedia('(max-width: 640px)').matches ? 3 : 5;
  const card = (i: number) => {
    const c = CARDS[i % CARDS.length];
    return `<div class="n"><b>${c.b}${c.count ? `<span class="count">${c.count}</span>` : ''}</b>${c.t}${c.tag ? `<br><span class="tag ${c.cls ?? ''}">${c.tag}</span>` : ''}</div>`;
  };
  wall.innerHTML = Array.from({ length: cols }, (_, ci) => {
    const set = Array.from({ length: 7 }, (_, k) => card(ci * 3 + k * 2)).join('');
    return `<div class="ncol">${set}${set}</div>`; // twice, so the loop is seamless
  }).join('');
  if (still) return;

  const columns = Array.from(wall.querySelectorAll<HTMLElement>('.ncol'));
  columns.forEach((col, i) => {
    const up = i % 2 === 0;
    gsap.fromTo(col, { yPercent: up ? 0 : -50 }, { yPercent: up ? -50 : 0, duration: 38 + i * 7, ease: 'none', repeat: -1 });
  });

  // Scrolling away: the wall splits from the middle and the cards scatter.
  const mid = (cols - 1) / 2;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
  columns.forEach((col, i) => {
    tl.to(col, { xPercent: (i - mid) * 60, rotate: (i - mid) * 4, opacity: 0, ease: 'power2.in' }, 0);
  });
  tl.to('.hero-title .line:first-child', { opacity: 0.25, ease: 'none' }, 0);
}

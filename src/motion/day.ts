import '../styles/day.css';

/**
 * One Tuesday in the app, 8:12 in the morning to 10:52 at night. The sky follows the clock, one phone
 * stays beside the words and changes recording with them, and the sun crosses the page until it comes
 * down as the full stop of "Done." (Asweare's own full stop is the sun in its film.)
 *
 * No animation library on purpose: everything here is read from the scroll position. Without JavaScript,
 * on narrow screens and with reduced motion, each moment simply keeps its own phone.
 */
type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const soft = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const blend = (a: Rgb, b: Rgb, t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(' ')})`;
/** A dropped ball: falls, then two small hops. */
const bounce = (t: number) => {
  const c = clamp(t);
  if (c < 0.6) return (c / 0.6) ** 2;
  if (c < 0.85) return 1 - 0.09 * (1 - ((c - 0.725) / 0.125) ** 2);
  return 1 - 0.025 * (1 - ((c - 0.925) / 0.075) ** 2);
};

export function initDay(still: boolean): void {
  initFilm(still);
  // A moment's "how" link opens the story it points at, not just the top of it.
  document.querySelectorAll<HTMLAnchorElement>('.under a[href^="#card-"]').forEach((a) => a.addEventListener('click', () => {
    const story = document.querySelector<HTMLDetailsElement>(`${a.hash} details`);
    if (story) story.open = true;
  }));
  const day = document.querySelector<HTMLElement>('.day');
  if (!day) return;
  // The recordings' first pictures wait too, so the top of the page never pays for them.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    day.querySelectorAll<HTMLVideoElement>('video[data-poster]').forEach((v) => { v.poster = v.dataset.poster ?? ''; });
  }, { rootMargin: '200% 0px' }).observe(day);
  if (still) return;
  const stops = Array.from(day.querySelectorAll<HTMLElement>('.stop'));
  const skies = stops.map((s) => (s.dataset.sky ?? '').split(' ').map(rgb));
  const sky = day.querySelector<HTMLElement>('.day-sky');
  const sun = day.querySelector<HTMLElement>('.day-sun');
  const end = day.querySelector<HTMLElement>('.day-stop');
  const screen = day.querySelector<HTMLElement>('.day-stage .device');
  if (!sky || !sun || !end || !screen || stops.length < 2) return;

  const homes = stops.map((s) => s.querySelector<HTMLElement>('.device') as HTMLElement);
  const videos = homes.map((d) => d.querySelector<HTMLVideoElement>('video') as HTMLVideoElement);
  const wide = window.matchMedia('(min-width: 901px)');
  let shown = -1, near = false, queued = false;

  const play = (v: HTMLVideoElement) => {
    if (!v.src && v.dataset.src) v.src = v.dataset.src;
    v.play().catch(() => {});
  };
  // On narrow screens each moment has its own phone, which plays while it is on screen.
  const own = new IntersectionObserver((entries) => {
    if (wide.matches) return;
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) play(v); else v.pause();
    }
  }, { rootMargin: '200px 0px' });

  /** The phones move into the one that stays, or back to their own moments when the window gets narrow. */
  const arrange = () => {
    day.classList.toggle('staged', wide.matches);
    videos.forEach((v, i) => {
      own.unobserve(v);
      v.pause();
      (wide.matches ? screen : homes[i]).append(v);
      v.classList.toggle('on', i === 0);
      if (!wide.matches) own.observe(v);
    });
    shown = -1;
    draw();
  };

  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    stops.forEach((s, k) => s.classList.toggle('on', k === i));
    if (!wide.matches) return;
    videos.forEach((v, k) => {
      v.classList.toggle('on', k === i);
      if (k !== i) { v.pause(); return; }
      v.currentTime = 0;
      play(v);
    });
  };

  const draw = () => {
    queued = false;
    const h = innerHeight;
    // Where the middle of the screen is between two moments: 2.5 is halfway from the third to the fourth.
    const mids = stops.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    let at = 0;
    if (mids[mids.length - 1] <= h / 2) at = mids.length - 1;
    else for (let i = 0; i < mids.length - 1; i++) if (mids[i] <= h / 2) at = i + clamp((h / 2 - mids[i]) / (mids[i + 1] - mids[i]));
    const i = Math.min(stops.length - 2, Math.floor(at)), t = soft((at - i - 0.25) / 0.5);
    day.style.setProperty('--sky-a', blend(skies[i][0], skies[i + 1][0], t));
    day.style.setProperty('--sky-b', blend(skies[i][1], skies[i + 1][1], t));
    if (near) show(Math.round(at));

    // The sun: up beside the words in the morning, over the top, down behind the phone by evening, and one last fall.
    const box = sky.getBoundingClientRect(), dot = end.getBoundingClientRect();
    const before = clamp((h - mids[0]) / (h / 2));
    const last = stops.length - 1, set = 4.7, size = 120;
    const landing = clamp((at - (last - 0.6)) / 0.5);
    let x: number, y: number, s: number;
    if (at < last - 0.6) {
      const p = clamp(at / set);
      // Narrow screens have no room beside the words, so a smaller sun keeps to the edge.
      x = wide.matches ? mix(box.width * 0.62, box.width * 0.88, p) : box.width * 0.93;
      y = h * (0.82 - 0.72 * Math.sin(Math.PI * (0.16 + 0.98 * p))) + (1 - before) * h * 0.4;
      s = wide.matches ? 1 : 0.6;
      if (at > set) y = h + size;
    } else {
      x = dot.left + dot.width / 2 - box.left;
      y = mix(-40, dot.top + dot.height / 2 - box.top, bounce(landing));
      s = dot.width / size;
    }
    sun.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
  };
  const queue = () => { if (near && !queued) { queued = true; requestAnimationFrame(draw); } };

  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) queue();
    else if (wide.matches) { videos.forEach((v) => v.pause()); shown = -1; }
  }, { rootMargin: '50% 0px' }).observe(day);
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  wide.addEventListener('change', arrange);
  day.classList.add('live-sky');
  arrange();
}

/** The film of the name plays once, when it is really on screen; otherwise its last frame stands. */
function initFilm(still: boolean): void {
  const film = document.querySelector<HTMLElement>('.film');
  const video = film?.querySelector<HTMLVideoElement>('video');
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!film || !video || still || saver) return;
  const tall = window.matchMedia('(max-aspect-ratio: 4/5)');
  let cut = tall.matches;
  const roll = () => { if (tall.matches === cut) video.play().catch(() => {}); };
  // Turned on its side, the finished picture takes over: it comes in both shapes.
  tall.addEventListener('change', () => { video.pause(); film.classList.remove('rolling'); });
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    video.preload = 'auto';
    cut = tall.matches;
    video.src = `media/film/${cut ? 'port' : 'land'}.mp4`;
  }, { rootMargin: '100% 0px' }).observe(film);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    // Shown only once it is moving, so a slow connection keeps the finished picture.
    video.addEventListener('playing', () => film.classList.add('rolling'), { once: true });
    // Landing straight here asks for the file and the play at once; the browser drops a play that comes that early.
    if (video.readyState >= 3) roll(); else video.addEventListener('canplay', roll, { once: true });
  }, { threshold: 0.45 }).observe(film);
}

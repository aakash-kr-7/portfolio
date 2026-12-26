/**
 * The way into MENO: the notes he used to keep by hand. About ten are there when the orange page arrives, and the rest drop in
 * as it's scrolled, until the corner is full. The writing on them is only lines. They come in the colours of MENO's own shelf.
 */
const COLOURS = ['#f3c04a', '#a6cfe6', '#f4b3b6', '#b2dcc6', '#c9bff0', '#fbf3df'], FIRST = 10;
/** The same heap every time: numbers that only look random. */
const roll = (seed: number): number => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export function pile(page: HTMLElement, calm: boolean): void {
  const box = page.querySelector<HTMLElement>('.pile')!, tall = matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)'); let notes: HTMLElement[] = [], shown = -1;
  const build = (): void => {
    const n = tall.matches ? 25 : 60; shown = -1; notes = Array.from({ length: n }, (_, i) => {
      const e = document.createElement('i'), a = roll(i), b = roll(i + 90), /* heaped up towards the corner: the further from it, the lower */ x = tall.matches ? i / n * 0.9 + a * 0.1 : a ** 1.25, top = tall.matches ? 1 : 1 - x * 0.82, y = b * top;
      e.style.cssText = `right:${(x * 88).toFixed(1)}%;bottom:${(y * 74 - 6).toFixed(1)}%;--turn:${((roll(i + 40) - 0.5) * 56).toFixed(1)}deg;--c:${COLOURS[i % COLOURS.length]};--w:${(46 + roll(i + 7) * 40).toFixed(0)}%`; return e;
    }); box.replaceChildren(...notes); draw();
  };
  const draw = (): void => {
    const r = page.getBoundingClientRect(), room = r.height - innerHeight, k = calm || room < 40 || document.documentElement.classList.contains('still') ? 1 : Math.min(1, Math.max(0, -r.top / (room * 0.85))), want = Math.round(FIRST + (notes.length - FIRST) * k);
    if (want === shown) return; const from = Math.min(shown, want); shown = want; notes.forEach((e, i) => { e.style.transitionDelay = i > from ? `${Math.min(i - from, 12) * 22}ms` : '0ms'; e.classList.toggle('down', i < want); });
  };
  build(); tall.addEventListener('change', build); addEventListener('scroll', () => { const r = page.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) draw(); }, { passive: true }); addEventListener('resize', draw);
}

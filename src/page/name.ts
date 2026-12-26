/**
 * His name, as big as the screen lets it be. The letters come up one after another, then each one empties from the top and
 * turns into a window onto the first view behind it. Last, the page falls through the full stop. It's drawn from the letters'
 * own outlines (Hubot Sans at its blackest and narrowest), so it never waits for a font and stays sharp however far in it goes.
 */
/** the site's one orange, --hot in main.css */ const HOT = '#ff5416';
const CAP = 729, GAP = 84, WIDE = 2946, R = 108, /** milliseconds between two letters */ STEP = 45, RISE = 560;
/** how long the windows are open before the fall, and how long the fall takes */ const LOOK = 980, FALL = 700;
const G: Record<string, [width: number, outline: string]> = {
  A: [482, 'M14 729 112 0H369L468 729H290L257 324L244 144H237L226 324L193 729ZM186 615 197 484H286L297 615Z'],
  K: [544, 'M33 729V0H212V271L326 0H531L370 284L523 729H328L246 454L212 521V729Z'],
  S: [456, 'M226 738Q161 738 115 710Q69 683 46 630Q22 578 21 502H190Q189 535 192 555Q195 575 204 584Q212 593 225 593Q232 593 238 590Q244 588 248 583Q253 578 256 570Q258 563 258 552Q258 530 250 514Q242 498 230 484Q217 471 201 458L131 398Q97 368 72 337Q46 306 32 270Q18 234 18 191Q18 146 32 110Q47 73 74 46Q102 20 140 6Q178 -9 224 -9Q290 -9 336 18Q383 44 408 94Q432 145 433 218H267Q267 189 264 171Q261 153 253 144Q245 136 229 136Q219 136 212 140Q204 143 200 151Q196 159 196 172Q196 189 204 203Q212 217 226 230Q241 243 259 259L313 305Q354 339 382 376Q410 412 424 452Q439 492 439 539Q439 586 424 623Q408 660 380 686Q351 711 312 724Q273 738 226 738Z'],
  H: [496, 'M33 729V0H212V729ZM284 729V0H463V729ZM196 438V290H300V438Z'],
  U: [501, 'M250 738Q201 738 160 722Q119 707 90 678Q61 650 45 611Q29 571 29 522V0H208V543Q208 558 213 568Q218 579 228 584Q237 590 250 590Q264 590 273 584Q283 579 288 568Q293 558 293 543V0H472V522Q472 587 444 636Q416 684 366 711Q317 738 250 738Z'],
  M: [667, 'M33 729V0H299L326 272L333 349H337L344 272L374 0H634V729H477V287L479 196H476L463 285L398 729H268L204 284L192 196H188L190 287V729Z'],
  R: [492, 'M33 729V0H266Q331 0 376 28Q422 57 446 109Q470 161 470 232Q470 276 458 313Q447 350 426 378Q406 405 377 423V418L381 404L480 729H290L226 468H196V324H229Q257 324 270 306Q283 287 283 256V210Q283 178 268 163Q254 148 229 148H212V729Z'],
};
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const LETTERS = ['AAKASH', 'KUMAR'].flatMap((word, row) => { let x = 0; return [...word].map((c) => { const [w, d] = G[c], at = x; x += w; return { x: at, row, path: new Path2D(d) }; }); });
/** When the last thing has landed and been looked at, in milliseconds. */
export const LANDED = LETTERS.length * STEP + RISE + 340;

export class Name {
  private g: CanvasRenderingContext2D; private w = 0; private h = 0; private low = 0; /** where the name ends, down the screen: the line goes under it */ foot = 0;
  constructor(readonly canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')!; }
  /** One frame. `t` is since the start and `open` since the windows began to open, or null before that. True once we're through. */
  draw(t: number, open: number | null): boolean {
    const { canvas: c, g } = this, dpr = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth; if (this.w !== W || this.h !== innerHeight) { this.w = W; this.h = innerHeight; /* a phone's address bar can slide away, so the orange goes on under it */ this.low = Math.max(innerHeight, c.clientHeight); c.width = Math.round(W * dpr); c.height = Math.round(this.low * dpr); }
    const { w, h, low } = this, s = Math.min(w * 0.955 / WIDE, h * (w < h ? 0.93 : 0.82) / (CAP * 2 + GAP)), /* on a phone the letters stretch upwards */ up = w < h ? Math.min(1.9, h * 0.6 / ((CAP * 2 + GAP) * s)) : 1, x0 = (w - WIDE * s) / 2, /* on a computer it starts near the top, so the line fits under it */ y0 = w < h ? (h - (CAP * 2 + GAP) * s * up) / 2 : h * 0.05, rowY = (row: number): number => y0 + row * (CAP + GAP) * s * up;
    this.foot = y0 + (CAP * 2 + GAP) * s * up; const r = R * s, dx = x0 + (2686 + 30 + R) * s, dy = rowY(1) + CAP * s * up - r, fall = open === null ? 0 : clamp((open - LOOK) / FALL), far = Math.hypot(Math.max(dx, w - dx), Math.max(dy, low - dy)) / r * 1.08, zoom = (1 + 0.04 * clamp((open ?? 0) / LOOK)) * Math.exp(Math.log(far) * fall ** 1.7);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, low); g.fillStyle = HOT; g.fillRect(0, 0, w, low); if (fall >= 1) return true; g.translate(dx, dy); g.scale(zoom, zoom); g.translate(-dx, -dy);
    LETTERS.forEach((l, i) => {
      const a = clamp((t - i * STEP) / RISE); if (a <= 0) return; const y = rowY(l.row), e = 1 - 2 ** (-10 * a) * (1 - a), gone = open === null ? 0 : clamp((open - i * 34) / 300);
      g.save(); g.translate(x0 + l.x * s, y + (1 - e) * (h - y + 20)); g.scale(s, s * up); if (gone > 0) { g.globalCompositeOperation = 'destination-out'; g.fill(l.path); g.globalCompositeOperation = 'source-over'; if (gone < 1) { g.beginPath(); g.rect(-20, -20 + (CAP + 40) * gone, 720, CAP + 40); g.clip(); } }
      if (gone < 1) { g.fillStyle = '#fff4ea'; g.fill(l.path); } g.restore();
    });
    const a = clamp((t - LETTERS.length * STEP - 260) / 300), pop = a <= 0 ? 0 : 1 + 2.7 * (a - 1) ** 3 + 1.7 * (a - 1) ** 2; if (pop > 0) { g.beginPath(); g.arc(dx, dy, r * pop, 0, Math.PI * 2); if (open !== null) g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#fff4ea'; g.fill(); g.globalCompositeOperation = 'source-over'; }
    return false;
  }
}

import type { Memory } from './meno/engine';
import { Rope, type Spot } from './rope';
import { classes } from './words';

/**
 * Two versions of MENO read the same eighteen months. The top half is one day: the file, the memories, and the wires
 * between them. The bottom half is every day at once. Dragging along it is how you get from one to the other.
 *
 * The story is made up. The checks are not: `meno/engine.js` is MENO's own code, and it decides whether the quoted lines are
 * still there, whether two decisions are about the same thing, and what an agent that asks gets back. The age curve is
 * the formula from the first version's core/ranking.py.
 */
const DAYS = 540, HALF_LIFE = 180, GAP = 7, PATH = 'src/storage.py';
/** Each line of the file, and what it turns into when somebody changes it. */
const FILE: Array<[string, string?]> = [
  ['import sqlite3', 'import logging\nimport sqlite3'], [''], ['def connect():', 'def connect(path="todos.db"):'],
  ['    db = sqlite3.connect("todos.db")', '    db = sqlite3.connect("data/todos.db")'],
  ['    db.execute("PRAGMA journal_mode=WAL")', '    db.execute("PRAGMA journal_mode=DELETE")'], ['    return db', '    db.row_factory = sqlite3.Row\n    return db'],
];
const QUOTED = [3, 4], MOVED = ['import psycopg', '', 'from settings import DATABASE_URL', '', 'def connect():', '    return psycopg.connect(DATABASE_URL)'];
const OLD: Memory = { id: 'old', title: 'Keep todos in SQLite', body: 'Two processes write at once, and a JSON file lost writes.', cues: ['which database do we use', 'where is the data stored'], evidence: [{ path: PATH, quote: QUOTED.map((i) => FILE[i][0]).join('\n') }], replaces: [], retired: '' };
const NEW: Memory = { id: 'new', title: 'Keep todos in Postgres', body: 'Todos are shared between two laptops, which a local file can’t do.', cues: ['sync todos between machines'], evidence: [{ path: PATH, quote: MOVED[5] }], replaces: [], retired: '' };

type Relation = 'replaces' | 'separate' | null;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const svg = (tag: string, at: Record<string, string | number>): SVGElement => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); return e; };
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const fresh = (age: number): number => 0.5 ** (age / HALF_LIFE);
const long = (n: number): string => (n < 14 ? `${n} day${n === 1 ? '' : 's'}` : n < 61 ? `${Math.round(n / 7)} weeks` : `${Math.round(n / 30.4)} months`);
const ago = (n: number): string => (n < 1 ? 'today' : `${long(n)} ago`);

export async function stale(root: HTMLElement, calm: boolean): Promise<void> {
  const { menoRank, MENO_SETTINGS } = await import('./meno/engine.js'), meno = menoRank(MENO_SETTINGS);
  const $ = <T extends Element = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  let day = 400, change: number | null = null, decided: number | null = null, relation: Relation = null; const edits = new Set<number>();

  // ---------------------------------------------------------------- what's true on a day
  const isMoved = (d: number): boolean => decided !== null && d >= decided, isChanged = (d: number): boolean => change !== null && d >= change;
  const fileOn = (d: number): string => isMoved(d) ? MOVED.join('\n') : FILE.map(([a, b], i) => (isChanged(d) && edits.has(i) ? b! : a)).join('\n');
  const holds = (m: Memory, d: number): boolean => m.evidence.every((e) => meno.findLines(fileOn(d), e.quote) !== null);
  const saved = (d: number): Memory[] => !isMoved(d) || !relation ? [OLD] : [OLD, relation === 'replaces' ? { ...NEW, replaces: ['old'] } : NEW];
  /** The day the old decision's lines went, if they did. */
  const goneOn = (): number | null => (change !== null && !holds(OLD, change) ? change : decided);

  // ---------------------------------------------------------------- the file
  const lines = $('.lines'), rows = FILE.map(([a, b], i) => {
    const li = el('li'), b_ = b === undefined ? el('span') : el('button'); if (b_ instanceof HTMLButtonElement) { b_.type = 'button'; b_.addEventListener('click', () => edit(i)); b_.setAttribute('aria-label', `Change this line: ${a.trim()}`); } li.append(b_); return { li, face: b_, shown: '' };
  }), moved = MOVED.map(() => { const li = el('li'), s = el('span'); li.append(s); return { li, face: s as HTMLElement, shown: '' }; });
  function print(face: HTMLElement, text: string, from: number): void {
    face.replaceChildren(...text.split('\n').map((s, n) => { const t = s.trimStart(), row = el('span', 'code'), k = classes(t); row.dataset.n = String(from + n); if (t.length < s.length) row.append(el('i', 'in')); for (let a = 0; a < t.length;) { let b = a; while (b < t.length && k[b] === k[a]) b++; row.append(el('i', `k${k[a]}`, t.slice(a, b))); a = b; } if (!t) row.append('\u200b'); return row; }));
  }
  let asMoved: boolean | null = null;
  function drawFile(): void {
    const gone = isMoved(day), now = gone ? moved : rows; if (asMoved !== gone) { asMoved = gone; lines.replaceChildren(...now.map((r) => r.li)); } let n = 1;
    now.forEach((r, i) => {
      const on = !gone && isChanged(day) && edits.has(i), text = gone ? MOVED[i] : on ? FILE[i][1]! : FILE[i][0], key = `${n}|${text}`; if (r.shown !== key) { r.shown = key; print(r.face, text, n); } n += text.split('\n').length;
      r.li.className = on ? 'changed' : (gone ? i === 5 && relation !== null : QUOTED.includes(i)) ? (gone ? 'quoted fresh' : 'quoted') : ''; if (!gone && r.face instanceof HTMLButtonElement) r.face.setAttribute('aria-pressed', String(on));
    });
  }
  function edit(i: number): void {
    stop(); if (change === null || day < change) { change = Math.max(1, day); day = change; edits.add(i); } else if (edits.has(i)) edits.delete(i); else edits.add(i); if (!edits.size) change = null; render(true);
  }

  // ---------------------------------------------------------------- the wires
  const bench = $('.bench'), wires = $<SVGSVGElement>('.wires'), oldCard = $('.card.old'), newCard = $('.card.new');
  const strands = [...QUOTED.map((i) => ({ of: 'old', at: () => rows[i].li, i })), { of: 'new', at: () => moved[5].li, i: 5 }].map((s, n) => { const rope = new Rope(), path = svg('path', { class: 'wire' }), bead = svg('circle', { r: 7.5, class: `bead ${s.of}` }), pin = svg('circle', { r: 4, class: 'pin' }); wires.append(path, pin, bead); return { ...s, n, rope, path, bead, pin, shown: false, was: '' }; });
  /** Where a wire ends, from the layout and not from the screen, so a card that's still sliding doesn't drag it about. */
  const spot = (e: HTMLElement, fx: number, y: number): Spot => { let x = e.offsetWidth * fx, t = y, o: HTMLElement | null = e; while (o && o !== bench) { x += o.offsetLeft; t += o.offsetTop; o = o.offsetParent as HTMLElement | null; } return { x, y: t }; };
  function pull(still: boolean): void {
    const beside = $('.kept').offsetLeft > $('.src').offsetWidth;
    for (const s of strands) {
      const card = s.of === 'old' ? oldCard : newCard, show = s.of === 'old' ? !(isMoved(day) && relation === 'replaces') : isMoved(day) && relation !== null, line = s.at(), held = show && (s.of === 'new' || (!isMoved(day) && !(isChanged(day) && edits.has(s.i)))), was = s.shown;
      s.shown = show; for (const e of [s.path, s.bead, s.pin]) e.style.opacity = show ? '1' : '0'; if (!show) continue;
      const k = s.of === 'old' ? s.n : beside ? 0.5 : 2; s.rope.memory = beside ? spot(card, 0, 27 + k * 22) : { ...spot(card, 1, 0), x: spot(card, 1, 0).x - 16 - k * 16 };
      if (held) { s.rope.line = spot(line, 1, line.offsetHeight / 2); if (!beside) s.rope.line.x -= 16 + k * 16; } else s.rope.line = null;
      s.rope.length = held ? Math.hypot(s.rope.line!.x - s.rope.memory.x, s.rope.line!.y - s.rope.memory.y) * (beside ? 1.035 : 1.004) + 1 : beside ? 118 - k * 46 : 62 - k * 14; 
      // working out how a wire hangs is the slow part, so only do it when one of its ends has moved
      const ends = [s.rope.line?.x, s.rope.line?.y, s.rope.memory.x, s.rope.memory.y].map((v) => Math.round(v ?? -1)).join(); if (ends === s.was && was) continue; s.was = ends; if (still || !was) s.rope.settle(); else s.rope.wake();
    }
    drawWires(); if (!still) swing();
  }
  const drawWires = (): void => { for (const s of strands) { if (!s.shown) continue; s.path.setAttribute('d', s.rope.path); const e = s.rope.end, m = s.rope.memory; s.bead.setAttribute('cx', e.x.toFixed(1)); s.bead.setAttribute('cy', e.y.toFixed(1)); s.pin.setAttribute('cx', m.x.toFixed(1)); s.pin.setAttribute('cy', m.y.toFixed(1)); } };
  let raf = 0, last = 0; const swing = (): void => { if (raf) return; last = performance.now(); const go = (t: number): void => { const dt = (t - last) / 1000; last = t; let busy = false; for (const s of strands) if (s.shown && s.rope.tick(Math.max(0, dt))) busy = true; drawWires(); raf = busy ? requestAnimationFrame(go) : 0; }; raf = requestAnimationFrame(go); };
  if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) bench.addEventListener('pointermove', (e) => { const r = bench.getBoundingClientRect(), at = { x: e.clientX - r.left, y: e.clientY - r.top }; let hit = false; for (const s of strands) if (s.shown && s.rope.brush(at, e.movementX, e.movementY)) hit = true; if (hit) swing(); }, { passive: true });

  // ---------------------------------------------------------------- the memories
  const oldSays = $('.old .says'), newSays = $('.new .says'), slot = $('.slot'), slotSays = $('.slot p'), decide = $<HTMLButtonElement>('.slot button'), asks = $('.asks b'), choices = [...root.querySelectorAll<HTMLButtonElement>('[data-relation]')];
  function drawCards(): void {
    const there = isMoved(day), ok = holds(OLD, day), over = there && relation === 'replaces', held = there && !relation;
    oldCard.className = `card old${over ? ' over' : ok ? '' : ' check'}`; oldSays.textContent = over ? 'Replaced. Kept as history.' : ok ? 'Current. The lines it quotes are still there.' : 'Check first. The lines it quotes have changed.';
    newCard.hidden = !there; slot.hidden = there; newCard.classList.toggle('held', held); newSays.textContent = held ? 'Not saved yet. This is about the same thing as SQLite. How do they relate?' : over ? 'Current. It replaces SQLite.' : 'Current. SQLite stays too.'; for (const c of choices) c.setAttribute('aria-pressed', String(c.dataset.relation === relation));
    slotSays.textContent = decided === null ? 'Later, someone settles on something else.' : `Postgres is decided ${long(decided - day)} from here.`; decide.textContent = decided === null ? 'Decide on Postgres' : 'Go to that day';
    const hit = meno.recall(saved(day), 'why sqlite?').hits[0]; asks.textContent = hit.via ? `It gets “${hit.memory.title}”, which replaced it.` : `It gets “${hit.memory.title}”${holds(hit.memory, day) ? '.' : ', marked check first.'}`;
  }
  /** Runs a change that somebody clicked, and slides the cards to where it put them. Dragging doesn't animate: the hand is the animation. */
  function slide(f: () => void): void {
    const cards = [oldCard, newCard], was = cards.map((c) => (c.hidden ? null : c.offsetTop)); f(); if (calm) return;
    cards.forEach((c, i) => { if (c.hidden) return; const dy = was[i] === null ? -14 : was[i]! - c.offsetTop; if (dy) c.animate([{ transform: `translateY(${dy}px)`, ...(was[i] === null ? { opacity: 0 } : {}) }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' }); });
  }
  decide.addEventListener('click', (e) => { stop(); if (decided !== null) { day = decided; render(true); return; } slide(() => { decided = Math.min(DAYS - GAP, Math.max(GAP, Math.min(day, DAYS - 60), (change ?? 0) + GAP)); if (change !== null) change = Math.min(change, decided - GAP); day = decided; const same = new meno.Index([OLD]).similar(NEW); relation = same.length ? null : 'separate'; render(true); }); if (e.detail === 0) choices[0].focus({ preventScroll: true }); });
  for (const c of choices) c.addEventListener('click', () => slide(() => { relation = c.dataset.relation as Relation; render(true); }));

  // ---------------------------------------------------------------- every day at once
  const years = $('.years'), plot = $<SVGSVGElement>('.plot'), beds = [...root.querySelectorAll<HTMLElement>('.bed')], ages = $('[data-age]'), proofs = $('[data-proof]'), pins = { change: $<HTMLButtonElement>('[data-pin="change"]'), decided: $<HTMLButtonElement>('[data-pin="decided"]'), day: $<HTMLButtonElement>('[data-pin="day"]') };
  let bed = { x: 0, w: 1, h: 1, y: [0, 0] }; const X = (d: number): number => bed.x + (d / DAYS) * bed.w;
  const chip = (cls: string, t: string): HTMLElement => el('span', `chip ${cls}`, t);
  function drawPlot(): void {
    const { h, y, w, x } = bed, gone = goneOn(), out: SVGElement[] = [], box = (cls: string, a: number, b: number, top: number, tall: number): void => { if (b > a && tall > 0) out.push(svg('rect', { class: cls, x: X(a), y: top, width: X(b) - X(a), height: tall })); };
    const curve = (from: number, cls: string): void => { let d = `M${X(from)} ${y[0] + h}`; for (let t = from; t <= DAYS; t += 6) d += `L${X(t).toFixed(1)} ${(y[0] + h * (1 - fresh(t - from))).toFixed(1)}`; out.push(svg('path', { class: cls, d: `${d}L${x + w} ${y[0] + h}Z` })); };
    if (decided !== null) curve(decided, 'new'); curve(0, 'old');
    const end = gone ?? DAYS, two = decided !== null && relation !== 'replaces'; box('old', 0, end, y[1], h);
    if (gone !== null) { const to = decided ?? DAYS; box('old doubt', gone, to, y[1], h); if (two) { box('old doubt', to, DAYS, y[1], h / 2 - 2); box(relation ? 'new' : 'new unsaved', to, DAYS, y[1] + h / 2 + 2, h / 2 - (relation ? 2 : 4)); } else if (decided !== null) { box('new', decided, DAYS, y[1], h - 7); box('old', decided, DAYS, y[1] + h - 5, 5); } }
    for (const top of y) box('later', day, DAYS, top, h);
    const down = (d: number, cls: string, a: number, b: number): void => { out.push(svg('line', { class: cls, x1: X(d), x2: X(d), y1: a, y2: b })); };
    if (change !== null) down(change, 'event', y[0] - 12, y[1] + h); if (decided !== null) down(decided, 'event', y[0] - 12, y[1] + h); down(day, 'here', y[0], y[1] + h + 14); plot.replaceChildren(...out);
    const both = isMoved(day); ages.replaceChildren(chip('old', `${Math.round(fresh(day) * 100)}% fresh`), ...(both ? [chip('new', `${Math.round(fresh(day - decided!) * 100)}% fresh`)] : []));
    const ok = holds(OLD, day), over = both && relation === 'replaces'; proofs.replaceChildren(chip(`old${ok ? '' : over ? ' past' : ' doubt'}`, over ? 'Replaced' : ok ? 'Current' : 'Check first'), ...(both ? [chip(relation ? 'new' : 'new unsaved', relation ? 'Current' : 'Not saved')] : []));
  }
  function drawPins(): void {
    pins.day.textContent = day < 1 ? 'The day it’s saved' : `${long(day)} in`; pins.change.hidden = change === null; pins.decided.hidden = decided === null; const full = years.clientWidth, put = (p: HTMLElement, x: number): number => { p.style.transform = `translateX(${x.toFixed(1)}px)`; return x + p.offsetWidth; };
    put(pins.day, clamp(X(day) - pins.day.offsetWidth / 2, 0, full - pins.day.offsetWidth)); let edge = 0; if (change !== null) edge = put(pins.change, Math.max(0, X(change) + 1 - pins.change.offsetWidth)) + 3; if (decided !== null) put(pins.decided, clamp(Math.max(X(decided) - 1, edge), 0, full - pins.decided.offsetWidth));
    for (const [k, v] of [['day', day], ['change', change], ['decided', decided]] as const) { if (v === null) continue; const [a, b] = limits(k); for (const [n, t] of [['min', a], ['max', b], ['now', v], ['text', v < 1 ? 'the day it’s saved' : `${long(v)} in`]] as const) pins[k].setAttribute(`aria-value${n}`, String(t)); }
  }

  // ---------------------------------------------------------------- what it all means, in one sentence
  const now = $('.now b'), next = $('.now span'), aloud = $('.aloud'); let speak = 0;
  function drawWords(): void {
    const S = (): HTMLElement => el('mark', 'old', 'SQLite'), P = (): HTMLElement => el('mark', 'new', 'Postgres'), quotedGone = isChanged(day) && !holds(OLD, day); let say: Array<string | Node>, then: string;
    if (isMoved(day)) {
      const w = ago(day - decided!);
      if (!relation) { say = [P(), ' is in the code, but nobody has said what happens to ', S(), '. So MENO holds it back.']; then = 'Answer the question on the card.'; }
      else if (relation === 'replaces') { say = [P(), ' replaced ', S(), ` ${w}. Ask about the old one and you get the new one.`]; then = 'Drag back past that day, and SQLite is the answer again.'; }
      else { say = ['Both are kept, so an agent that asks about ', S(), ' still gets it, marked check first.']; then = 'Now say it replaces the old one, and see what an agent gets.'; }
    } else if (quotedGone) { say = ['The code under ', S(), ` changed ${ago(day - change!)}, and MENO says so. The age curve didn’t move.`]; then = decided === null ? 'Drag the change, or the day. Then decide on Postgres.' : 'Drag either change, or the day.'; }
    else if (isChanged(day)) { say = [`The code changed ${ago(day - change!)}, but not the lines `, S(), ' quotes. Nothing to check.']; then = 'Change a marked line, and see the difference.'; }
    else { say = day < 1 ? [S(), ' was just decided. Both versions trust it.'] : [`${long(day)} on, the code under `, S(), ` hasn’t changed. Going by age, it’s ${fresh(day) < 0.7 ? 'only ' : ''}${Math.round(fresh(day) * 100)}% fresh.`]; then = change === null ? 'Click a line of the code to change it.' : 'Drag forward, past the change.'; }
    const first = say[0]; if (typeof first === 'string') say[0] = first[0].toUpperCase() + first.slice(1); now.replaceChildren(...say); next.textContent = then;
    // read out once things stop moving, not on every pixel of a drag
    clearTimeout(speak); if (awake) speak = window.setTimeout(() => { aloud.textContent = now.textContent; }, 500);
  }

  // ---------------------------------------------------------------- hands
  type Pin = keyof typeof pins; let awake = false, intro = 0;
  function limits(k: Pin): [number, number] { return k === 'day' ? [0, DAYS] : k === 'change' ? [1, (decided ?? DAYS + GAP) - GAP] : [(change ?? 0) + GAP, DAYS - GAP]; }
  function set(k: Pin, v: number): void { const [a, b] = limits(k), x = Math.round(clamp(v, a, b)); if (k === 'day') day = x; else if (k === 'change') change = x; else decided = x; render(); }
  const stop = (): void => { awake = true; cancelAnimationFrame(intro); intro = 0; };
  function hold(e: PointerEvent, k: Pin, by: HTMLElement, off: number): void {
    if (e.button || !e.isPrimary) return; stop(); const left = years.getBoundingClientRect().left, move = (m: PointerEvent): void => { if (m.pointerId === e.pointerId) set(k, ((m.clientX - left - off - bed.x) / bed.w) * DAYS); }, done = (m: PointerEvent): void => { if (m.pointerId !== e.pointerId) return; root.classList.remove('holding'); pins[k].classList.remove('held'); for (const [t, f] of [['pointermove', move], ['pointerup', done], ['pointercancel', done]] as const) by.removeEventListener(t, f); };
    by.setPointerCapture(e.pointerId); root.classList.add('holding'); pins[k].classList.add('held'); for (const [t, f] of [['pointermove', move], ['pointerup', done], ['pointercancel', done]] as const) by.addEventListener(t, f); move(e);
  }
  for (const k of Object.keys(pins) as Pin[]) {
    // it stays under the finger exactly where it was picked up
    pins[k].addEventListener('pointerdown', (e) => { const v = k === 'day' ? day : k === 'change' ? change! : decided!; hold(e, k, pins[k], e.clientX - years.getBoundingClientRect().left - X(v)); });
    pins[k].addEventListener('keydown', (e) => { const v = k === 'day' ? day : k === 'change' ? change! : decided!, [a, b] = limits(k), to = ({ ArrowLeft: v - 7, ArrowDown: v - 7, ArrowRight: v + 7, ArrowUp: v + 7, PageDown: v - 30, PageUp: v + 30, Home: a, End: b } as Record<string, number>)[e.key]; if (to === undefined) return; e.preventDefault(); stop(); set(k, to); });
  }
  for (const b of beds) b.addEventListener('pointerdown', (e) => hold(e, 'day', b, 0));
  $('.again').addEventListener('click', () => { stop(); day = 400; change = decided = relation = null; edits.clear(); render(true); });

  // ---------------------------------------------------------------- one picture
  function measure(): void { const o = years.getBoundingClientRect(), r = beds.map((b) => b.getBoundingClientRect()); bed = { x: r[0].left - o.left, w: r[0].width, h: r[0].height, y: r.map((b) => b.top - o.top) }; }
  function render(clicked = false): void { if (clicked) awake = true; drawFile(); drawCards(); drawPlot(); drawPins(); drawWords(); $<HTMLButtonElement>('.again').classList.toggle('idle', change === null && decided === null); pull(calm); }
  render(); measure(); render(); pull(true); root.classList.add('ready');
  new ResizeObserver(() => { measure(); drawPlot(); drawPins(); pull(true); }).observe($('.lab')); void document.fonts.ready.then(() => { measure(); render(); pull(true); });
  // the first time it's seen, the months go by once, so it's clear what the bottom half is. Any touch stops it.
  if (!calm) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (awake) return; const t0 = performance.now(), go = (t: number): void => { const k = clamp((t - t0) / 1700, 0, 1); day = Math.round(400 * (1 - (1 - k) ** 3)); render(); if (k < 1) intro = requestAnimationFrame(go); }; intro = requestAnimationFrame(go); }, { threshold: 0.6 }).observe(years);
}

import type { World } from '../world/world';
import type { Glass, Track } from './glass';
import type { Kind } from './island';

/**
 * The demos that live in a story, on the page, or in both. Their markup is in stories/parts/, and mount() brings it to life.
 * Without JavaScript the markup still has to say what it says, so the starting state is always in the HTML.
 */
export interface Teller { say: (kind: Kind, text: string, action?: string, onAction?: () => void) => void }
export interface Kit { glass: Glass; isle: Teller; calm: boolean; world: () => World | null; grown: () => void; set: { brain: 0 | 1 | 2; dark: boolean } }
export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T => r.querySelector<T>(s)!, $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];
export const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
export const button = (text: string, onClick: () => void): HTMLButtonElement => { const b = el('button', '', text) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', onClick); return b; };

/** A row of choices with a glass thumb. */
export function choice(glass: Glass, sw: HTMLElement, onPick: (i: number) => void): Track {
  const all = $$('button', sw), t = glass.track(sw, all), pick = (i: number): void => { all.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); t.go(i); onPick(i); }; t.go(Math.max(0, all.findIndex((b) => b.getAttribute('aria-pressed') === 'true'))); all.forEach((b, i) => b.addEventListener('click', () => pick(i))); t.onPick = pick; return t;
}
/** Runs steps one after another, and stops if the same thing is started again. */
export function runner(calm: boolean): (steps: Array<[number, () => void]>) => void { let id = 0; return (steps) => { const me = ++id; void (async () => { for (const [ms, f] of steps) { await new Promise((r) => setTimeout(r, calm ? 0 : ms)); if (me !== id) return; f(); } })(); }; }


// ---------------------------------------------------------------- V
/** What V sends through a day, in its own words. Times, order and limits are from checkin-rules.ts. */
const DAY: Array<[string, string, string, string[], string]> = [
  ['8', 'Good morning', '3 things today. Class at 11 AM, Lab record and Gym.', [], 'The morning note. It drifts towards the time you usually look.'],
  ['11', 'Gym', 'Free till 1 PM. Gym, about 45 minutes?', ['Done', 'Not now'], 'You have a gap and something that fits in it.'],
  ['1', 'Midday', 'How’s the list? 2 to go: Lab record and Gym.', ['Done: Lab record', 'Done: Gym'], 'One look at the middle of the day.'],
  ['3:30', 'Lab record', 'Any luck with Lab record?', ['Done', 'Later'], 'You added it this morning, gave it no time, and it’s still open.'],
  ['6', 'Reply to Dev', 'Two-minute one: done?', ['Done', 'Not yet'], 'Something small enough to finish right now.'],
  ['8', 'Gym', 'Still on today’s list. Did it happen?', ['Done', 'Not yet'], 'The evening look at what’s left.'],
  ['9:15', 'Today, in short', '2 done today: Class and Lab record. Still open: Gym. Move it to tomorrow?', ['Tomorrow'], 'Last one for the day. No streaks, no guilt trip.'],
];
/** Gives back a way to have V say its line again, for when the section arrives. */
export function first({ glass, world, grown }: Kit, root: HTMLElement): () => void {
  const times = $('.times', root), card = $('.note-card', root); let at = 0, mood = 0; DAY.forEach(([t], i) => { const b = button(`${t}${i < 2 ? ' am' : ' pm'}`, () => {}); b.setAttribute('aria-pressed', String(i === 0)); times.append(b); });
  const draw = (tell = true): void => {
    const [, title, text, acts, why] = DAY[at], quiet = mood === 1, away = mood === 2; card.replaceChildren(); card.classList.toggle('quiet', quiet || (away && at > 0)); let line = text;
    if (quiet) { line = '…'; card.append(el('b', '', 'Nothing'), el('p', 'because', 'You just had the app open, so you’ve already seen your day. V stays quiet.')); }
    else if (away && at) { line = '…'; card.append(el('b', '', 'Nothing'), el('p', 'because', 'You’ve been away. V invites you back once, then once more, softer. After that it leaves you alone.')); }
    else { if (away) line = 'Here whenever you want. One small thing for today?'; card.append(el('b', '', away ? 'V' : title), el('p', '', line)); if (acts.length && !away) { const row = el('div', 'row'); row.append(...acts.map((a) => { const b = button(a, () => { row.replaceChildren(el('small', '', /not now/i.test(a) ? 'No problem.' : /later|yet/i.test(a) ? 'Okay. It’s there when you are.' : 'Done, without opening the app.')); }); glass.add(b); return b; })); card.append(row); } card.append(el('p', 'because', away ? 'Second and last invite. No more after this.' : why)); }
    card.classList.remove('new'); void card.offsetWidth; card.classList.add('new'); if (tell) world()?.tower.talk.send({ text: line, tool: '', result: '', ok: line === '…' ? null : true, sign: [line === '…' ? 'Stays quiet' : 'V goes first', `${DAY[at][0]}${at < 2 ? ' am' : ' pm'}`] }); grown();
  };
  choice(glass, times, (i) => { at = i; draw(); }); choice(glass, $('[data-mood]', root), (i) => { mood = i; draw(); }); draw(false); return () => draw();
}

export function push({ glass, isle, world, calm, grown }: Kit, root: HTMLElement): void {
  const hops = $$('.hops li', root), card = $('.notice', root), go = $('[data-buzz]', root), run = runner(calm); glass.add(go, ...$$('.notice button', root));
  const light = (n: number): void => hops.forEach((h, i) => { h.classList.toggle('on', i === n); h.classList.toggle('was', i < n); });
  const buzz = (title = 'It’s time.'): void => { card.hidden = true; light(0); const w = world(); if (w && w.tower.mode === 'trip') w.tower.trip.jump(18.9); run([[650, () => light(1)], [650, () => light(2)], [650, () => { light(3); $('p', card).textContent = title; card.hidden = false; card.classList.remove('new'); void card.offsetWidth; card.classList.add('new'); go.textContent = 'Buzz again'; grown(); }]]); };
  go.addEventListener('click', () => buzz()); for (const b of $$('.notice button', root)) b.addEventListener('click', () => { card.hidden = true; light(-1); if (b.dataset.do === 'done') isle.say('undo', 'Done.', 'Undo', () => buzz()); else { isle.say('news', b.dataset.do === 'snooze' ? 'Okay, 5:40.' : 'Okay, 6:30.'); run([[1700, () => buzz('Asking again, like you wanted.')]]); } });
}

/** Words about the same part of a life, so “eat” finds “vegetarian”. Shortened from memory-ranking.ts. */
const NEAR = [['wake', 'morning', 'sleep', 'early'], ['class', 'lecture', 'college'], ['metro', 'train', 'travel', 'commute', 'reach', 'leave'], ['focus', 'study', 'writing', 'lab', 'revise'], ['eat', 'food', 'lunch', 'dinner', 'cook', 'vegetarian'], ['gym', 'workout', 'run', 'exercise'], ['mum', 'dad', 'nani', 'family', 'birthday', 'gift']];
const words = (s: string): string[] => s.toLowerCase().match(/[a-z]{3,}/g) ?? [];
export const picked = (ask: string, fact: string): boolean => { const a = words(ask), f = words(fact); return a.some((w) => f.includes(w) && w.length > 3 || NEAR.some((g) => g.includes(w) && f.some((x) => g.includes(x)))); };
const FACTS = ['Vegetarian', 'Gym takes about an hour', 'Studies best in the morning', 'Metro to college: 35 minutes', 'Mum’s birthday: January 4', 'Wakes at 7'];
export function memory({ glass, world }: Kit, root: HTMLElement): void {
  const list = $('.facts', root), items = FACTS.map((f) => { const li = el('li', '', f); list.append(li); return li; }), chips = $('.chips', root);
  const ASK: Array<[string, string]> = [['What should I eat tonight?', 'Paneer at that place near the metro?'], ['When do I leave for class?', 'By 10:15. The metro takes you 35 minutes.'], ['When should I study?', 'Mornings. You said that’s when it sticks.'], ['Can I fit the gym in?', 'Only if you’ve got an hour. You do, at 2.']];
  for (const [q, a] of ASK) { const b = button(q, () => { let n = 0; items.forEach((li, i) => { const on = picked(q, FACTS[i]); li.classList.toggle('on', on); li.classList.toggle('off', !on); n += Number(on); }); for (const x of $$('button', chips)) x.setAttribute('aria-pressed', String(x === b)); world()?.tower.talk.send({ text: a, tool: 'memory', result: `${n} of ${FACTS.length} sent`, ok: true }); }); b.setAttribute('aria-pressed', 'false'); chips.append(b); glass.add(b); }
}

export function rules({ glass, set, isle, grown }: Kit, root: HTMLElement): void {
  const chips = $('.chips', root), out = $('.verdict', root); let ai = true, last = -1;
  const SAID: Array<[string, string | null]> = [['done with gym', 'Gym is ticked off.'], ['snooze 10', 'Asking again in 10 minutes.'], ['whats left 2day', 'Lab record and Call Nani.'], ['move dentist to fri', 'Dentist is on Friday now.'], ['im so behind, help', null]];
  const say = (i: number): void => { last = i; const r = SAID[i][1]; out.replaceChildren(el('b', '', r ? 'Code did it, no model. ' : ai ? 'This one goes to the model. ' : 'The AI is off, so V says so. '), document.createTextNode(r ?? (ai ? 'I don’t have a rule for that.' : 'Your planner still works.'))); set.brain = r ? 2 : ai ? 0 : 2; $$('button', chips).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); if (r) isle.say('undo', r, 'Undo', () => isle.say('news', 'Undone.')); grown(); };
  SAID.forEach(([t], i) => { const b = button(t, () => say(i)); b.setAttribute('aria-pressed', 'false'); chips.append(b); glass.add(b); }); choice(glass, $('.switch', root), (i) => { ai = i === 0; set.brain = ai ? 0 : 2; if (last >= 0) say(last); });
}

// ---------------------------------------------------------------- people
interface Person { who: string; c: string; into: string; club?: string; known?: boolean; days: number }
/** Discover's order, from control.discovery_candidates: people you already know go last, then whoever's topic you turned down, then shared interest, shared community, everyone else, and new before old. */
export function discover(all: Person[], into: string[], no: string[]): Person[] {
  const key = (p: Person): number[] => [Number(!!p.known), Number(no.includes(p.into)), into.includes(p.into) ? 0 : p.club ? 1 : 2, p.days]; return [...all].sort((a, b) => { const x = key(a), y = key(b), i = x.findIndex((v, k) => v !== y[k]); return i < 0 ? 0 : x[i] - y[i]; });
}
/** Moves rows to their new places instead of swapping them. */
function shuffle(list: HTMLElement, rows: HTMLElement[], calm: boolean): void { const was = new Map([...list.children].map((e) => [e, e.getBoundingClientRect().top])); list.replaceChildren(...rows); if (calm) return; for (const e of rows) { const a = was.get(e), b = e.getBoundingClientRect().top; e.animate(a === undefined ? [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: 'none' }] : [{ translate: `0 ${a - b}px` }, { translate: 'none' }], { duration: 480, easing: 'cubic-bezier(.23, 1, .32, 1)' }); } }
export function find({ glass, calm, isle, grown }: Kit, root: HTMLElement): void {
  const chips = $('.chips', root), list = $('.found', root), into = new Set(['badminton']), no = new Set<string>();
  const ALL: Person[] = [{ who: 'Meher', c: '#a6cfe6', into: 'film cameras', days: 3 }, { who: 'Arjun', c: '#f3c04a', into: 'badminton', days: 5 }, { who: 'Zoya', c: '#f4b3b6', into: 'cooking', club: 'Sunday Run Club', days: 2 }, { who: 'Dev', c: '#b2dcc6', into: 'film cameras', club: 'Hostel Kitchen', days: 6 }, { who: 'Kabir', c: '#f0cba8', into: 'badminton', known: true, days: 1 }];
  const rows = new Map(ALL.map((p) => { const li = el('li'), x = button('Not interested', () => { if (no.has(p.into)) { no.delete(p.into); } else { no.add(p.into); isle.say('news', `Less ${p.into} for 7 days.`); } draw(); }); li.style.setProperty('--c', p.c); li.append(el('u', '', p.who[0]), el('b', '', p.who), el('span'), x); return [p, li] as const; }));
  const draw = (): void => { const order = discover(ALL, [...into], [...no]); for (const p of ALL) { const li = rows.get(p)!, off = no.has(p.into), hit = into.has(p.into); $('span', li).textContent = p.known ? 'You already follow each other' : off ? `Less ${p.into} for a week` : hit ? `Also into ${p.into}` : p.club ? `You’re both in ${p.club}` : 'New here'; li.dataset.why = p.known || off ? 'last' : hit ? 'first' : p.club ? 'second' : ''; const b = $('button', li); b.hidden = !!p.known; b.textContent = off ? 'Undo' : 'Not interested'; } shuffle(list, order.map((p) => rows.get(p)!), calm); grown(); };
  for (const t of ['badminton', 'film cameras', 'cooking']) { const b = button(t[0].toUpperCase() + t.slice(1), () => { if (into.has(t)) into.delete(t); else { into.add(t); no.delete(t); } b.setAttribute('aria-pressed', String(into.has(t))); draw(); }); b.setAttribute('aria-pressed', String(into.has(t))); chips.append(b); glass.add(b); } draw();
}

// ---------------------------------------------------------------- MENO
/** One note, the line it quotes, and MENO's own check that the line is still there. */
export function stale({ glass, world, grown }: Kit, root: HTMLElement): void {
  const out = $('.answer', root), CODE = (n: number): string => `new AutoScaling({\n  minCapacity: 1,\n  maxCapacity: ${n},\n})`, QUOTE = '  maxCapacity: 1,'; let find: ((text: string, quote: string) => unknown) | null = null, at = 0;
  const draw = (): void => { const holds = find ? find(CODE(at ? 4 : 1), QUOTE) !== null : !at; out.replaceChildren(el('b', holds ? 'ok' : 'old', holds ? 'Still true' : 'Check first'), document.createTextNode(holds ? ' “One server until we need more.” The code it quotes is still there.' : ' “One server until we need more” was the decision, but the code has changed since. Check it before using it.')); const w = world(); if (w) w.tower.meno.stale = !holds; grown(); };
  choice(glass, $('.switch', root), (i) => { at = i; draw(); }); draw(); void import('./meno/engine.js').then(({ menoRank, MENO_SETTINGS }) => { const m = menoRank(MENO_SETTINGS); find = (t, q) => m.findLines(t, q); draw(); }).catch(() => {});
}


// ---------------------------------------------------------------- only in the stories
/** The 18 reminders, before and after the fix. In the building the two balls run as well. */
function boards({ glass, calm, world }: Kit, root: HTMLElement): void {
  const all = $$('.dots li', root), go = $('button', root), run = runner(calm), good = all.map((d) => d.classList.contains('ok')); glass.add(go);
  go.addEventListener('click', () => {
    all.forEach((d) => { d.className = 'wait'; }); const w = world(); if (w?.tower.stage.fork) w.tower.fork.send(['a', 'b']);
    run(Array.from({ length: 18 }, (_, i) => [70, () => { for (const k of [i, i + 18]) all[k].className = good[k] ? 'ok' : ''; }] as [number, () => void]));
  });
}
/** What the API holds in memory while photos from nobody come in. */
function flood({ glass, calm }: Kit, root: HTMLElement): void {
  const go = $('button', root), tanks = $$('.tank', root); let raf = 0; glass.add(go);
  go.addEventListener('click', () => {
    cancelAnimationFrame(raf); const t0 = performance.now();
    const f = (t: number): void => {
      const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 1700));
      for (const e of tanks) { $('i', e).style.width = `${Number(e.dataset.to) * k}%`; $('span', e).textContent = k === 1 ? e.dataset.end! : `${Math.round(Number(e.dataset.n) * k)} photos`; }
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  });
}
/** Puts back what was deleted, one thing at a time. */
function undo({ glass, calm }: Kit, root: HTMLElement): void {
  const says = $('.verdict', root), list = $('ol', root), rows = $$('li', list); let back: string[] = [];
  const SAY: Record<string, string> = { levels: 'Now a lab record is worth 50 points.', counts: 'Now Kabir is last, and everyone can see it.' };
  for (const b of $$('[data-put]', root)) {
    glass.add(b); const k = b.dataset.put!, name = b.textContent!;
    b.addEventListener('click', () => {
      const up = !back.includes(k); back = up ? [...back, k] : back.filter((x) => x !== k); b.setAttribute('aria-pressed', String(up)); b.textContent = up ? 'Take it out again' : name; root.classList.toggle(k, up);
      if (k === 'counts') shuffle(list, up ? [...rows].sort((x, y) => Number(x.dataset.rank) - Number(y.dataset.rank)) : rows, calm);
      says.textContent = back.length ? SAY[back[back.length - 1]] : 'This is how it shipped.';
    });
  }
}
/** The first glass and the one that shipped, next to each other. The first is always shiny and has no springs. */
function springs({ glass }: Kit, root: HTMLElement): void {
  const fake = $('.fake', root), all = $$('button', fake), pick = (i: number): void => all.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); let held = false;
  all.forEach((b, i) => b.addEventListener('click', () => pick(i))); fake.addEventListener('pointerdown', () => { held = true; }); addEventListener('pointerup', () => { held = false; });
  fake.addEventListener('pointermove', (e) => { if (!held) return; const i = all.findIndex((b) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right; }); if (i >= 0) pick(i); });
  choice(glass, $('.real-one', root), () => {});
}

const PARTS: Record<string, (k: Kit, root: HTMLElement) => unknown> = { first, push, memory, rules, discover: find, stale, boards, flood, undo, springs };
/** Brings every demo inside a story to life. What the island would have said is written under the demo, because the island isn't there. */
export function mount(kit: Kit, scope: HTMLElement): void {
  for (const [name, start] of Object.entries(PARTS)) for (const root of $$(`[data-${name}]`, scope)) {
    const told = el('p', 'told'); told.setAttribute('role', 'status'); root.append(told);
    const say = (_kind: Kind, text: string, action?: string, onAction?: () => void): void => { told.replaceChildren(text); if (action && onAction) told.append(' ', button(action, onAction)); };
    start({ ...kit, isle: { say } }, root);
  }
}

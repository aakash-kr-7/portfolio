import type { World } from '../world/world';
import type { Glass, Track } from './glass';
import type { Island } from './island';
import { play } from './play';

/** The things to press in each section. Every one runs the app's own rule, written again here so it can run in a browser. */
export interface Kit { glass: Glass; isle: Island; calm: boolean; world: () => World | null; grown: () => void; set: { brain: 0 | 1 | 2; dark: boolean } }
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T => r.querySelector<T>(s)!, $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const button = (text: string, onClick: () => void): HTMLButtonElement => { const b = el('button', '', text) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', onClick); return b; };

/** A row of choices with a glass thumb. */
export function choice(glass: Glass, sw: HTMLElement, onPick: (i: number) => void): Track {
  const all = $$('button', sw), t = glass.track(sw, all), pick = (i: number): void => { all.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); t.go(i); onPick(i); }; t.go(Math.max(0, all.findIndex((b) => b.getAttribute('aria-pressed') === 'true'))); all.forEach((b, i) => b.addEventListener('click', () => pick(i))); t.onPick = pick; return t;
}
/** Runs steps one after another, and stops if the same thing is started again. */
function runner(calm: boolean): (steps: Array<[number, () => void]>) => void { let id = 0; return (steps) => { const me = ++id; void (async () => { for (const [ms, f] of steps) { await new Promise((r) => setTimeout(r, calm ? 0 : ms)); if (me !== id) return; f(); } })(); }; }

// ---------------------------------------------------------------- the app
function offline({ glass, isle, grown, calm }: Kit): void {
  const root = $('[data-offline]'), list = $('.queue', root), run = runner(calm); let on = true, n = 0; const who = ['Riya’s lab photo', 'Kabir’s badminton score', 'Ira’s new poster', 'Dev’s chai rating'];
  const settle = (li: HTMLElement): void => { li.classList.remove('waiting'); $('small', li).textContent = 'Sent'; };
  choice(glass, $('.switch', root), (i) => { const was = on; on = i === 0; if (on === was) return; if (!on) { isle.say('offline', 'You’re offline. It’ll send when you’re back.'); return; } const wait = $$('.waiting', root); run(wait.map((li, k) => [k ? 340 : 700, () => settle(li)] as [number, () => void]).concat([[200, () => isle.say('news', wait.length ? `Back online. ${wait.length} sent.` : 'Back online.')]])); });
  const add = (): void => { const li = el('li', 'waiting'); li.append(el('i'), el('span', '', `You felt ${who[n++ % who.length]}`), el('small', '', on ? 'Sending' : 'Waiting for signal')); list.prepend(li); while (list.children.length > 4) list.lastElementChild!.remove(); if (on) setTimeout(() => settle(li), calm ? 0 : 520); grown(); };
  $('[data-react]', root).addEventListener('click', add); add();
}

/** The island on the phone and the one by my name say the same thing. */
function island({ glass, isle, world }: Kit): void {
  const back = (): void => isle.say('news', 'Back where it was.'), LINES = { news: ['news', 'Posted to your people.'], undo: ['undo', 'Moved to Anytime.', 'Undo'], sending: ['sending', 'Sending your photo…'], error: ['error', 'Couldn’t send. Your words are kept.', 'Try again'], offline: ['offline', 'You’re offline. It’ll send when you’re back.'] } as const;
  const say = (k: keyof typeof LINES): void => { const [kind, text, act] = LINES[k] as readonly [typeof LINES[typeof k][0], string, string?]; isle.say(kind, text, act, act === 'Undo' ? back : act ? () => isle.say('news', 'Sent this time.') : undefined); world()?.tower.controls.tell({ kind, text, action: act }); };
  for (const b of $$('[data-isle] button')) { glass.add(b); b.addEventListener('click', () => { if (b.dataset.say === 'burst') for (const k of ['news', 'sending', 'undo', 'error'] as const) say(k); else { say(b.dataset.say as keyof typeof LINES); if (b.dataset.say === 'sending') setTimeout(() => say('news'), 1900); } }); }
}

function look({ glass, world, set }: Kit): void { choice(glass, $('[data-paint]'), (i) => world()?.tower.repaint(i ? 'app' : 'building')); choice(glass, $('[data-dark]'), (i) => { set.dark = i === 1; }); }

// ---------------------------------------------------------------- V
/** What V sends through a day, in its own words. Times, order and limits are from checkin-rules.ts. */
const DAY: Array<[string, string, string, string[], string]> = [
  ['8', 'Good morning', '3 things today. Class at 11 AM, Lab record and Gym.', [], 'The morning note. It drifts towards the time you usually look.'],
  ['11', 'Gym', 'Free till 1 PM. Gym, about 45 minutes?', ['Done', 'Not now'], 'You have a gap and something that fits in it.'],
  ['1', 'Midday', 'How’s the list? 2 to go: Lab record and Gym.', ['Done: Lab record', 'Done: Gym'], 'One look at the middle of the day.'],
  ['3:30', 'Lab record', 'Any luck with Lab record?', ['Done', 'Later'], 'You added it this morning, gave it no time, and it’s still open.'],
  ['6', 'Reply to Dev', 'Two-minute one: done?', ['Done', 'Not yet'], 'Something small enough to finish right now.'],
  ['8', 'Gym', 'Still on today’s list. Did it happen?', ['Done', 'Not yet'], 'The evening look at what’s left.'],
  ['9:15', 'Today, in short', '2 done today: Class and Lab record. Still open: Gym. Move it to tomorrow?', ['Tomorrow'], 'The last word of the day. No streaks and no guilt.'],
];
function first({ glass, world, grown }: Kit): void {
  const root = $('[data-first]'), times = $('.times', root), card = $('.note-card', root); let at = 0, mood = 0; DAY.forEach(([t], i) => { const b = button(`${t}${i < 2 ? ' am' : ' pm'}`, () => {}); b.setAttribute('aria-pressed', String(i === 0)); times.append(b); });
  const draw = (tell = true): void => {
    const [, title, text, acts, why] = DAY[at], quiet = mood === 1, away = mood === 2; card.replaceChildren(); card.classList.toggle('quiet', quiet || (away && at > 0)); let line = text;
    if (quiet) { line = '…'; card.append(el('b', '', 'Nothing'), el('p', 'because', 'You just had the app open, so you’ve already seen your day. V stays quiet.')); }
    else if (away && at) { line = '…'; card.append(el('b', '', 'Nothing'), el('p', 'because', 'You’ve been away. V invites you back once, then once more, softer. After that it leaves you alone.')); }
    else { if (away) line = 'Here whenever you want. One small thing for today?'; card.append(el('b', '', away ? 'V' : title), el('p', '', line)); if (acts.length && !away) { const row = el('div', 'row'); row.append(...acts.map((a) => { const b = button(a, () => { row.replaceChildren(el('small', '', /not now/i.test(a) ? 'No problem.' : /later|yet/i.test(a) ? 'Okay. It’s there when you are.' : 'Done, without opening the app.')); }); glass.add(b); return b; })); card.append(row); } card.append(el('p', 'because', away ? 'The second and last invitation. Then nothing.' : why)); }
    card.classList.remove('new'); void card.offsetWidth; card.classList.add('new'); if (tell) world()?.tower.talk.send({ text: line, tool: '', result: '', ok: line === '…' ? null : true, sign: [line === '…' ? 'Stays quiet' : 'V goes first', `${DAY[at][0]}${at < 2 ? ' am' : ' pm'}`] }); grown();
  };
  choice(glass, times, (i) => { at = i; draw(); }); choice(glass, $('[data-mood]', root), (i) => { mood = i; draw(); }); draw(false); firstAgain = () => draw();
}
/** V says its line in the tower when the section arrives. */
export let firstAgain = (): void => {};

function push({ glass, isle, world, calm, grown }: Kit): void {
  const root = $('[data-push]'), hops = $$('.hops li', root), card = $('.notice', root), go = $('[data-buzz]', root), run = runner(calm); glass.add(...$$('.notice button', root));
  const light = (n: number): void => hops.forEach((h, i) => { h.classList.toggle('on', i === n); h.classList.toggle('was', i < n); });
  const buzz = (title = 'It’s time.'): void => { card.hidden = true; light(0); const w = world(); if (w && w.tower.mode === 'trip') w.tower.trip.jump(18.9); run([[650, () => light(1)], [650, () => light(2)], [650, () => { light(3); $('p', card).textContent = title; card.hidden = false; card.classList.remove('new'); void card.offsetWidth; card.classList.add('new'); go.textContent = 'Buzz again'; grown(); }]]); };
  go.addEventListener('click', () => buzz()); for (const b of $$('.notice button', root)) b.addEventListener('click', () => { card.hidden = true; light(-1); if (b.dataset.do === 'done') isle.say('undo', 'Done.', 'Undo', () => buzz()); else { isle.say('news', b.dataset.do === 'snooze' ? 'Okay, 5:40.' : 'Okay, 6:30.'); run([[1700, () => buzz('Asking again, like you wanted.')]]); } });
}

interface Job { t: string; m: number; at?: number; lunch?: boolean; low?: boolean; c: string }
/** The planner's own arithmetic, from day-planner.ts: 10 minutes between things, 15 round an appointment, a break after 90, steps of 15. */
export function arrange(jobs: Job[], now: number, end = 21 * 60): Array<Job & { from: number }> {
  const fixed = jobs.filter((j) => j.at !== undefined).map((j) => ({ ...j, from: j.at! })), out = [...fixed], up = (x: number): number => Math.ceil(x / 15) * 15; let t = now, run = 0;
  for (const j of jobs.filter((x) => x.at === undefined)) { let s = up(t); for (let moved = true; moved;) { moved = false; for (const f of fixed) { const pad = f.lunch ? 0 : 15; if (s < f.from + f.m + pad && s + j.m > f.from - pad) { s = up(f.from + f.m + pad); run = 0; moved = true; } } } if (run + j.m > 90 && run > 0) { s = up(Math.max(s, t + 15)); run = 0; } if (s + j.m > end) continue; out.push({ ...j, from: s }); run += j.m; t = s + j.m + 10; }
  return out.sort((a, b) => a.from - b.from);
}
function plan({ glass, isle, grown }: Kit): void {
  const root = $('[data-plan]'), bar = $('.daybar', root), clock = (m: number): string => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}`, jobs: Job[] = [{ t: 'Class', m: 60, at: 660, c: '#1d5a49' }, { t: 'Lunch', m: 45, at: 780, lunch: true, c: '#d8d2c4' }, { t: 'Chai', m: 45, at: 1080, c: '#ff5416' }, { t: 'Lab', m: 60, c: '#f3c04a' }, { t: 'Gym', m: 45, c: '#a6cfe6' }, { t: 'Shop', m: 45, low: true, c: '#f4b3b6' }, { t: 'Nani', m: 45, c: '#b2dcc6' }]; const A = 575, B = 19 * 60; let now = 585, light = false, planned = false; const items = new Map<string, HTMLElement>();
  for (const j of jobs) { const e = el('div', 'job'); e.style.setProperty('--c', j.c); if (['#1d5a49'].includes(j.c)) e.style.color = '#fff'; e.append(el('b', '', j.t), el('small')); bar.append(e); items.set(j.t, e); } const tick = el('i', 'now'); bar.append(tick);
  const draw = (): void => { const got = planned ? arrange(jobs.filter((j) => !(light && j.low)), now) : arrange(jobs.filter((j) => j.at !== undefined), now); let k = 0; for (const j of jobs) { const e = items.get(j.t)!, g = got.find((x) => x.t === j.t); e.classList.toggle('loose', !g); if (g) { e.style.left = `${(g.from - A) / (B - A) * 100}%`; e.style.width = `${j.m / (B - A) * 100}%`; $('small', e).textContent = clock(g.from); e.title = `${j.t}, ${clock(g.from)}`; } else { e.style.left = `${2 + k++ * 25}%`; e.style.width = '23%'; $('small', e).textContent = light && j.low && planned ? 'Tomorrow' : 'No time yet'; } } tick.style.left = `${(now - A) / (B - A) * 100}%`; grown(); };
  for (const b of $$('[data-go]', root)) { glass.add(b); b.addEventListener('click', () => { const g = b.dataset.go; if (g === 'plan') { planned = true; light = false; now = 585; isle.say('undo', 'Day planned.', 'Undo', () => { planned = false; draw(); }); } else if (g === 'late') { if (!planned) planned = true; now = Math.min(now + 45, 870); isle.say('undo', 'Moved everything after now.', 'Undo', () => { now -= 45; draw(); }); } else { planned = true; light = true; isle.say('undo', 'Shopping can wait till tomorrow.', 'Undo', () => { light = false; draw(); }); } draw(); }); }
  draw();
}

/** Words about the same part of a life, so “eat” finds “vegetarian”. Shortened from memory-ranking.ts. */
const NEAR = [['wake', 'morning', 'sleep', 'early'], ['class', 'lecture', 'college'], ['metro', 'train', 'travel', 'commute', 'reach', 'leave'], ['focus', 'study', 'writing', 'lab', 'revise'], ['eat', 'food', 'lunch', 'dinner', 'cook', 'vegetarian'], ['gym', 'workout', 'run', 'exercise'], ['mum', 'dad', 'nani', 'family', 'birthday', 'gift']];
const words = (s: string): string[] => s.toLowerCase().match(/[a-z]{3,}/g) ?? [];
export const picked = (ask: string, fact: string): boolean => { const a = words(ask), f = words(fact); return a.some((w) => f.includes(w) && w.length > 3 || NEAR.some((g) => g.includes(w) && f.some((x) => g.includes(x)))); };
const FACTS = ['Vegetarian', 'Gym takes about an hour', 'Studies best in the morning', 'Metro to college: 35 minutes', 'Mum’s birthday: January 4', 'Wakes at 7'];
function memory({ glass, world }: Kit): void {
  const root = $('[data-memory]'), list = $('.facts', root), items = FACTS.map((f) => { const li = el('li', '', f); list.append(li); return li; }), chips = $('.chips', root);
  const ASK: Array<[string, string]> = [['What should I eat tonight?', 'Paneer at that place near the metro?'], ['When do I leave for class?', 'By 10:15. The metro takes you 35 minutes.'], ['When should I study?', 'Mornings. You said that’s when it sticks.'], ['Can I fit the gym in?', 'Only if you’ve got an hour. You do, at 2.']];
  for (const [q, a] of ASK) { const b = button(q, () => { let n = 0; items.forEach((li, i) => { const on = picked(q, FACTS[i]); li.classList.toggle('on', on); li.classList.toggle('off', !on); n += Number(on); }); for (const x of $$('button', chips)) x.setAttribute('aria-pressed', String(x === b)); world()?.tower.talk.send({ text: a, tool: 'memory', result: `${n} of ${FACTS.length} sent`, ok: true }); }); b.setAttribute('aria-pressed', 'false'); chips.append(b); glass.add(b); }
}

function rules({ glass, set, isle, grown }: Kit): void {
  const root = $('[data-rules]'), chips = $('.chips', root), out = $('.verdict', root); let ai = true, last = -1;
  const SAID: Array<[string, string | null]> = [['done with gym', 'Gym is ticked off.'], ['snooze 10', 'Asking again in 10 minutes.'], ['whats left 2day', 'Lab record and Call Nani.'], ['move dentist to fri', 'Dentist is on Friday now.'], ['im so behind, help', null]];
  const say = (i: number): void => { last = i; const r = SAID[i][1]; out.replaceChildren(el('b', '', r ? 'Code did it, no model. ' : ai ? 'This one goes to the model. ' : 'The AI is off, so V says so. '), document.createTextNode(r ?? (ai ? 'There’s no rule for how you feel.' : 'Your planner still works.'))); set.brain = r ? 2 : ai ? 0 : 2; $$('button', chips).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); if (r) isle.say('undo', r, 'Undo', () => isle.say('news', 'Undone.')); grown(); };
  SAID.forEach(([t], i) => { const b = button(t, () => say(i)); b.setAttribute('aria-pressed', 'false'); chips.append(b); glass.add(b); }); choice(glass, $('.switch', root), (i) => { ai = i === 0; set.brain = ai ? 0 : 2; if (last >= 0) say(last); });
}

// ---------------------------------------------------------------- people
interface Post { who: string; text: string; c: string }
/** The feed's rule, from control.feed_page: newest first, but a post waits while its author has had two in a row or three on the page and somebody else is ready. */
export function rank(posts: Post[], size: number): Post[] {
  const left = [...posts], out: Post[] = []; while (out.length < size && left.length) { const last = out[out.length - 1]?.who, run = last ? [...out].reverse().findIndex((p) => p.who !== last) : 0, row = run < 0 ? out.length : run, had = (w: string): number => out.filter((p) => p.who === w).length, tier = (p: Post): number => (had(p.who) < 3 ? (last !== p.who || row < 2 ? 0 : 1) : last !== p.who || row < 2 ? 2 : 3); let best = 0; left.forEach((p, i) => { if (tier(p) < tier(left[best])) best = i; }); out.push(...left.splice(best, 1)); } return out;
}
function feed({ glass, calm, grown }: Kit): void {
  const root = $('[data-feed]'), list = $('.posts', root), K = { who: 'Kabir', c: '#a6cfe6' }, posts: Post[] = [{ ...K, text: 'game 6. we lost again' }, { ...K, text: 'game 5, knees are gone' }, { ...K, text: 'samosa break' }, { ...K, text: 'game 4!!' }, { ...K, text: 'game 3' }, { who: 'Riya', c: '#f4b3b6', text: 'page 41. marigolds' }, { ...K, text: 'badminton day' }, { who: 'Ira', c: '#f3c04a', text: 'finished the poster' }, { who: 'Dev', c: '#b2dcc6', text: 'chai rating: 7/10' }, { who: 'Riya', c: '#f4b3b6', text: 'lab is finally over' }];
  const rows = new Map(posts.map((p) => { const li = el('li'); li.style.setProperty('--c', p.c); li.append(el('u', '', p.who[0]), el('b', '', p.who), el('span', '', p.text)); return [p, li] as const; }));
  const draw = (mine: boolean): void => { const was = new Map([...rows.values()].map((e) => [e, e.isConnected ? e.getBoundingClientRect().top : null])); list.replaceChildren(...(mine ? rank(posts, 6) : posts.slice(0, 6)).map((p) => rows.get(p)!)); if (!calm) for (const e of list.children as Iterable<HTMLElement>) { const a = was.get(e), b = e.getBoundingClientRect().top; e.animate(a === null ? [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: 'none' }] : [{ translate: `0 ${a! - b}px` }, { translate: 'none' }], { duration: 460, easing: 'cubic-bezier(.23, 1, .32, 1)' }); } grown(); };
  choice(glass, $('.switch', root), (i) => draw(i === 1)); draw(false);
}
interface Person { who: string; c: string; into: string; club?: string; known?: boolean; days: number }
/** Discover's order, from control.discovery_candidates: people you already know go last, then whoever's topic you turned down, then shared interest, shared community, everyone else, and new before old. */
export function discover(all: Person[], into: string[], no: string[]): Person[] {
  const key = (p: Person): number[] => [Number(!!p.known), Number(no.includes(p.into)), into.includes(p.into) ? 0 : p.club ? 1 : 2, p.days]; return [...all].sort((a, b) => { const x = key(a), y = key(b), i = x.findIndex((v, k) => v !== y[k]); return i < 0 ? 0 : x[i] - y[i]; });
}
/** Moves rows to their new places instead of swapping them. */
function shuffle(list: HTMLElement, rows: HTMLElement[], calm: boolean): void { const was = new Map([...list.children].map((e) => [e, e.getBoundingClientRect().top])); list.replaceChildren(...rows); if (calm) return; for (const e of rows) { const a = was.get(e), b = e.getBoundingClientRect().top; e.animate(a === undefined ? [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: 'none' }] : [{ translate: `0 ${a - b}px` }, { translate: 'none' }], { duration: 480, easing: 'cubic-bezier(.23, 1, .32, 1)' }); } }
function find({ glass, calm, isle, grown }: Kit): void {
  const root = $('[data-discover]'), chips = $('.chips', root), list = $('.found', root), into = new Set(['badminton']), no = new Set<string>();
  const ALL: Person[] = [{ who: 'Meher', c: '#a6cfe6', into: 'film cameras', days: 3 }, { who: 'Arjun', c: '#f3c04a', into: 'badminton', days: 5 }, { who: 'Zoya', c: '#f4b3b6', into: 'cooking', club: 'Sunday Run Club', days: 2 }, { who: 'Dev', c: '#b2dcc6', into: 'film cameras', club: 'Hostel Kitchen', days: 6 }, { who: 'Kabir', c: '#f0cba8', into: 'badminton', known: true, days: 1 }];
  const rows = new Map(ALL.map((p) => { const li = el('li'), x = button('Not interested', () => { if (no.has(p.into)) { no.delete(p.into); } else { no.add(p.into); isle.say('news', `Less ${p.into} for 7 days.`); } draw(); }); li.style.setProperty('--c', p.c); li.append(el('u', '', p.who[0]), el('b', '', p.who), el('span'), x); return [p, li] as const; }));
  const draw = (): void => { const order = discover(ALL, [...into], [...no]); for (const p of ALL) { const li = rows.get(p)!, off = no.has(p.into), hit = into.has(p.into); $('span', li).textContent = p.known ? 'You already follow each other' : off ? `Less ${p.into} for a week` : hit ? `Also into ${p.into}` : p.club ? `You’re both in ${p.club}` : 'New here'; li.dataset.why = p.known || off ? 'last' : hit ? 'first' : p.club ? 'second' : ''; const b = $('button', li); b.hidden = !!p.known; b.textContent = off ? 'Undo' : 'Not interested'; } shuffle(list, order.map((p) => rows.get(p)!), calm); grown(); };
  for (const t of ['badminton', 'film cameras', 'cooking']) { const b = button(t[0].toUpperCase() + t.slice(1), () => { if (into.has(t)) into.delete(t); else { into.add(t); no.delete(t); } b.setAttribute('aria-pressed', String(into.has(t))); draw(); }); b.setAttribute('aria-pressed', String(into.has(t))); chips.append(b); glass.add(b); } draw();
}
/** Two apps on the same slow connection. One waits for it, and one already has something to show. */
function race({ glass, calm, grown }: Kit): void {
  const root = $('[data-race]'), go = $('[data-open-both]', root), POSTS = [['R', '#f4b3b6', 'Riya', 'page 41. marigolds'], ['K', '#a6cfe6', 'Kabir', 'we lost again'], ['I', '#f3c04a', 'Ira', 'finished the poster']], NET = 1500; let id = 0;
  const post = ([a, c, who, text]: string[], late: boolean): HTMLElement => { const d = el('div', 'post'), b = button('Felt that', () => { if (!late) { b.setAttribute('aria-pressed', 'true'); return; } b.textContent = '…'; setTimeout(() => { b.textContent = 'Felt that'; b.setAttribute('aria-pressed', 'true'); }, calm ? 0 : 1100); }); d.style.setProperty('--c', c); const p = el('p'); p.append(el('b', '', who), text); d.append(el('u', '', a), p, b); return d; }, bones = (): HTMLElement[] => [0, 1, 2].map(() => el('div', 'bone')), lanes = $$('.lane', root);
  const open = (): void => { const me = ++id, [slow, mine] = lanes, t0 = performance.now(), clock = lanes.map((l) => { const e = el('small', 'took-ms'); return { l, e }; }); slow.replaceChildren(...bones(), clock[0].e); mine.replaceChildren(...POSTS.slice(1).map((p) => post(p, false)), el('div', 'bone thin'), clock[1].e); clock[1].e.textContent = 'There straight away'; const run = (): void => { if (me !== id) return; const t = performance.now() - t0; if (t < NET && !calm) { clock[0].e.textContent = `${(t / 1000).toFixed(1)} s and waiting`; requestAnimationFrame(run); return; } slow.replaceChildren(...POSTS.map((p) => post(p, true)), clock[0].e); clock[0].e.textContent = `${(NET / 1000).toFixed(1)} seconds later`; const more = button('1 new post', () => { more.replaceWith(post(POSTS[0], false)); mine.prepend(mine.children[2]); }); more.className = 'fresh'; mine.children[2].replaceWith(more); grown(); }; run(); grown(); };
  go.addEventListener('click', () => { open(); go.textContent = 'Open them again'; }); glass.add(go); const [slow, mine] = lanes; slow.append(...bones()); mine.append(...bones()); raceAgain = open;
}
export let raceAgain = (): void => {};
function block({ glass, world, calm }: Kit): void {
  const root = $('[data-block]'), hops = $$('.hops li', root), run = runner(calm); let blocked = false; choice(glass, $('.switch', root), (i) => { blocked = i === 1; hops.forEach((h) => h.classList.remove('on', 'was', 'no')); hops[3].textContent = ' '; });
  $('[data-alert]', root).addEventListener('click', () => { hops[3].textContent = ' '; const light = (n: number): void => hops.forEach((h, i) => { h.classList.toggle('on', i === n); h.classList.toggle('was', i < n); h.classList.remove('no'); }); light(0); world()?.tower.ring(1.1); run([[650, () => light(1)], [650, () => light(2)], [700, () => { hops[3].textContent = blocked ? 'Nothing to show you' : '“Chai at 6?”'; light(3); hops[3].classList.toggle('no', blocked); }]]); });
}

// ---------------------------------------------------------------- GitHub
function pulls({ glass, world, calm, isle, grown }: Kit): void {
  const root = $('[data-pr]'), checks = $$('.checks li', root), run = runner(calm), names = checks.map((c) => c.textContent!), BAD: Record<string, [number, string, 0 | 1 | 2]> = { key: [1, 'found a key in config.ts', 1], risky: [2, 'flagged a query built from user text', 1], test: [0, '1 test failed: retry keeps the first message', 0] };
  for (const b of $$('[data-try-pr]', root)) { glass.add(b); b.addEventListener('click', () => { const bad = BAD[b.dataset.tryPr!]; checks.forEach((c, i) => { c.className = 'run'; c.textContent = names[i]; }); const w = world(); if (w && bad) { w.tower.ship.caught = bad[2]; w.tower.spoil(); } run([...checks.map((c, i) => [i ? 260 : 500, () => { const no = bad?.[0] === i; c.className = no ? 'bad' : 'ok'; if (no) c.append(el('small', '', bad![1])); }] as [number, () => void]), [120, () => { if (bad) isle.say('error', 'Not merging that.'); else isle.say('news', 'All five passed. I read it, then merge.'); grown(); }]]); }); }
}

// ---------------------------------------------------------------- the extras
const SPELL: Array<[RegExp, string]> = [[/\b(?:tmrw|tmr|tmrrw|tmmrw|tomo|tomorow|tommorow|tommorrow|tomorro|tomorrw|2moro|2mrw)\b/gi, 'tomorrow'], [/\b(?:2day|tday)\b/gi, 'today'], [/\b(?:tonite|2nite)\b/gi, 'tonight'], [/\b(\d{1,3}) ?(?:minuts?|minuets?|mintues?|mins?)\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?m\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?h\b/gi, '$1 hours'], [/\b(?:wensday|wednsday)\b/gi, 'Wednesday'], [/\b(?:thurday|thrusday)\b/gi, 'Thursday'], [/\b(?:tusday|teusday)\b/gi, 'Tuesday'], [/\b(?:saterday|satruday)\b/gi, 'Saturday'], [/\bfirday\b/gi, 'Friday']];
export const tidy = (s: string): string => SPELL.reduce((x, [a, b]) => x.replace(a, b), s);
function extras({ glass, calm }: Kit): void {
  { const root = $('[data-bit="v"]'), v = play(root, calm); $('[data-shake]', root).addEventListener('click', () => { const ask = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent?.requestPermission; if (ask) void ask().catch(() => {}); v.shake(); }); }
  { const kept = new Map<string, HTMLAudioElement>(), bars = $$('.notes i'); for (const b of $$('[data-note]')) { glass.add(b); b.addEventListener('click', () => { const n = b.dataset.note!, first = kept.get(n) ?? new Audio(`${import.meta.env.BASE_URL}media/sounds/${n}.mp3`); kept.set(n, first); const a = first.paused ? first : first.cloneNode() as HTMLAudioElement; a.currentTime = 0; void a.play().catch(() => {}); /* D, A, D again and A again, as they come */ const UP: Record<string, number[]> = { done: [1, 2], reminder: [2, 3, 3], undo: [2, 1], v_pop: [3], proud: [2, 3], together: [2, 3, 0] }; UP[n].forEach((k, i) => setTimeout(() => { bars[k].classList.remove('hit'); void bars[k].offsetWidth; bars[k].classList.add('hit'); }, i * 130)); }); } }
  { const root = $('[data-bit="typos"]'), i = $<HTMLInputElement>('input', root), out = $('.says', root), draw = (): void => { out.textContent = i.value ? `V reads: ${tidy(i.value)}` : 'V reads: nothing yet'; }; $('form', root).addEventListener('submit', (e) => e.preventDefault()); i.addEventListener('input', draw); draw(); glass.plate($('form', root)); }
}

// ---------------------------------------------------------------- MENO
/** The same two days, with and without a memory. */
function days({ glass, world, grown }: Kit): void {
  const root = $('[data-talk]'), box = $('.days', root); const line = (who: string, text: string, cls: string): HTMLElement => { const p = el('p', cls); p.append(el('b', '', who), text); return p; };
  const draw = (on: boolean): void => { const day = (d: string, tool: string, ...l: HTMLElement[]): HTMLElement => { const e = el('div', 'day'); e.append(el('small', '', `${d}, ${tool}`), ...l); return e; }; box.replaceChildren(day('Monday', 'Claude Code', line('You', 'Let’s stay on one server. The load balancer is $17 a month.', 'me'), line('Claude', 'Makes sense. One server.', '')), day('Thursday', 'ChatGPT', line('You', 'What should I fix next?', 'me'), line('ChatGPT', on ? 'Not the servers. You’re on one on purpose, to save $17 a month. I’d look at the database.' : 'You only have one server! Add a load balancer first.', on ? 'knows' : 'lost'))); const w = world(); if (w) w.tower.meno.memory = on; grown(); };
  choice(glass, $('.switch', root), (i) => draw(i === 1)); draw(false);
}
/** One note, the line it quotes, and MENO's own check that the line is still there. */
function stale({ glass, world, grown }: Kit): void {
  const root = $('[data-stale]'), out = $('.answer', root), CODE = (n: number): string => `new AutoScaling({\n  minCapacity: 1,\n  maxCapacity: ${n},\n})`, QUOTE = '  maxCapacity: 1,'; let find: ((text: string, quote: string) => unknown) | null = null, at = 0;
  const draw = (): void => { const holds = find ? find(CODE(at ? 4 : 1), QUOTE) !== null : !at; out.replaceChildren(el('b', holds ? 'ok' : 'old', holds ? 'Still true' : 'Check first'), document.createTextNode(holds ? ' “One server until we need more.” The code it quotes is still there.' : ' “One server until we need more” was the decision, but the code has changed since. Look before you trust it.')); const w = world(); if (w) w.tower.meno.stale = !holds; grown(); };
  choice(glass, $('.switch', root), (i) => { at = i; draw(); }); draw(); void import('./meno/engine.js').then(({ menoRank, MENO_SETTINGS }) => { const m = menoRank(MENO_SETTINGS); find = (t, q) => m.findLines(t, q); draw(); }).catch(() => {});
}

export function demos(k: Kit): void { offline(k); island(k); look(k); first(k); push(k); plan(k); memory(k); rules(k); feed(k); find(k); race(k); block(k); pulls(k); extras(k); days(k); stale(k); }

import { $, $$, button, choice, el, first, runner, stale, type Kit } from './parts';
import { play } from './play';
import { now as live } from '../world/now';

/** The things to press on the page itself. Every one runs the app’s own rule, written again here so it can run in a browser. */

// ---------------------------------------------------------------- the app
function offline({ glass, isle, grown, calm }: Kit): void {
  const root = $('[data-offline]'), list = $('.queue', root), run = runner(calm), turn = (all: string[]): (() => string) => { let n = 0; return () => all[n++ % all.length]; }; let on = true;
  const task = turn(['Tick off Lab record', 'Tick off Gym', 'Tick off Call Nani']), post = turn(['You felt Riya’s lab photo', 'You felt Kabir’s badminton score', 'You felt Ira’s new poster', 'You felt Dev’s chai rating']);
  /* back online they go one by one, the oldest first */ const settle = (li: HTMLElement): void => { li.classList.remove('waiting'); $('small', li).textContent = 'Synced'; live.outbox = live.outbox.map((h) => (h.id === Number(li.dataset.id) ? { ...h, sent: true } : h)).slice(-8); };
  choice(glass, $('.switch', root), (i) => { const was = on; on = live.online = i === 0; if (on === was) return; if (!on) { isle.say('offline', 'Offline. Changes are queued.'); return; } const wait = $$('.waiting', root).reverse(); /* the list only shows the last few, but all of them go */ live.outbox = live.outbox.map((h) => (list.querySelector(`[data-id="${h.id}"]`) ? h : { ...h, sent: true })); run(wait.map((li, k) => [k ? 250 : 500, () => settle(li)] as [number, () => void]).concat([[200, () => isle.say('news', wait.length ? `Back online. ${wait.length} synced.` : 'Back online.')]])); });
  let n = 0; const add = (text: string): void => { const li = el('li', 'waiting'); li.dataset.id = String(++n); live.outbox = [...live.outbox, { id: n, text, sent: false }]; li.append(el('i'), el('span', '', text), el('small', '', on ? 'Syncing' : 'Queued')); list.prepend(li); while (list.children.length > 4) list.lastElementChild!.remove(); if (on) setTimeout(() => settle(li), calm ? 0 : 520); grown(); };
  $('[data-tick]', root).addEventListener('click', () => add(task())); $('[data-react]', root).addEventListener('click', () => add(post())); add('Your new post');
}
/** One privacy switch, and what somebody else's phone gets because of it. Their side only changes once the choice has been to the server and back. */
function suggest({ glass, grown, calm }: Kit): void {
  const root = $('[data-suggest]'), card = $('.seen', root), seen = $('p', card), dot = $('.trip', root), run = runner(calm);
  choice(glass, $('.switch', root), (i) => { dot.classList.remove('go'); void dot.offsetWidth; dot.classList.add('go'); run([[400, () => { seen.textContent = i ? 'Nothing. The server never sent it.' : 'You might know Aakash'; card.classList.toggle('none', i === 1); grown(); }]]); });
}

/** The island on the phone and the one by my name say the same thing. */
function island({ glass, isle, world }: Kit): void {
  const back = (): void => isle.say('news', 'Back where it was.'), LINES = { news: ['news', 'Posted to your people.'], undo: ['undo', 'Moved to Anytime.', 'Undo'], sending: ['sending', 'Sending your photo…'], error: ['error', 'Send failed. Draft kept.', 'Retry'], offline: ['offline', 'Offline. Changes are queued.'] } as const;
  const say = (k: keyof typeof LINES): void => { const [kind, text, act] = LINES[k] as readonly [typeof LINES[typeof k][0], string, string?]; isle.say(kind, text, act, act === 'Undo' ? back : act ? () => isle.say('news', 'Sent this time.') : undefined); world()?.tower.controls.tell({ kind, text, action: act }); };
  for (const b of $$('[data-isle] button')) { glass.add(b); b.addEventListener('click', () => { if (b.dataset.say === 'burst') for (const k of ['news', 'sending', 'undo', 'error'] as const) say(k); else { say(b.dataset.say as keyof typeof LINES); if (b.dataset.say === 'sending') setTimeout(() => say('news'), 1900); } }); }
}

/** Puts the building's own colours back, for when somebody scrolls on. */
export let unpaint = (): void => {};
function look({ glass, world, set }: Kit): void {
  const all = $$('[data-paint] button'), dark = $$('[data-dark] button'), dots = $$('.swatches button'), press = (on: HTMLElement | null): void => { for (const d of dots) d.setAttribute('aria-pressed', String(d === on)); }; let painted = false;
  /* the light behind the building changes with the paint, or the change is easy to miss */ const ROOMS: Record<string, string> = { Ember: '#ff9a66', Ink: '#19191f', Paper: '#f3f2ec', Lavender: '#c9bff0', Done: '#b4e6cd' };
  const paints = choice(glass, $('[data-paint]'), (i) => { painted = i === 1; if (dots[1].getAttribute('aria-pressed') === 'true') dark[0].click(); press(null); set.room = i ? ROOMS.Lavender : null; world()?.tower.repaint(i ? 'app' : 'building'); }), nights = choice(glass, $('[data-dark]'), (i) => { set.dark = i === 1; });
  const mark = (t: typeof paints, row: HTMLElement[], i: number): void => { t.go(i); row.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); };
  for (const d of dots) d.addEventListener('click', () => { const name = d.textContent!, ink = name === 'Ink'; painted = true; press(d); mark(paints, all, 1); mark(nights, dark, Number(ink)); set.dark = ink; set.room = ROOMS[name]; world()?.tower.repaint(d.style.getPropertyValue('--c')); });
  unpaint = () => { if (painted) all[0].click(); if (set.dark) dark[0].click(); };
}

// ---------------------------------------------------------------- V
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
  const draw = (): void => { const got = planned ? arrange(jobs.filter((j) => !(light && j.low)), now) : arrange(jobs.filter((j) => j.at !== undefined), now); live.plan = [...got.map((g) => ({ id: g.t, text: g.t, when: `${clock(g.from)} ${g.from < 720 ? 'AM' : 'PM'}`, c: g.c })), ...jobs.filter((j) => !got.some((g) => g.t === j.t)).map((j) => ({ id: j.t, text: j.t, when: light && j.low && planned ? 'Tomorrow' : '', c: j.c }))]; let k = 0; for (const j of jobs) { const e = items.get(j.t)!, g = got.find((x) => x.t === j.t); e.classList.toggle('loose', !g); if (g) { e.style.left = `${(g.from - A) / (B - A) * 100}%`; e.style.width = `${j.m / (B - A) * 100}%`; $('small', e).textContent = clock(g.from); e.title = `${j.t}, ${clock(g.from)}`; } else { e.style.left = `${2 + k++ * 25}%`; e.style.width = '23%'; $('small', e).textContent = light && j.low && planned ? 'Tomorrow' : 'No time yet'; } } tick.style.left = `${(now - A) / (B - A) * 100}%`; grown(); };
  for (const b of $$('[data-go]', root)) { glass.add(b); b.addEventListener('click', () => { const g = b.dataset.go; if (g === 'plan') { planned = true; light = false; now = 585; isle.say('undo', 'Day planned.', 'Undo', () => { planned = false; draw(); }); } else if (g === 'late') { if (!planned) planned = true; now = Math.min(now + 45, 870); isle.say('undo', 'Day rescheduled.', 'Undo', () => { now -= 45; draw(); }); } else { planned = true; light = true; isle.say('undo', 'Shop is tomorrow now.', 'Undo', () => { light = false; draw(); }); } draw(); }); }
  { const see = $('[data-prompt]', root), box = $('.prompt', root), show = (on: boolean): void => { box.hidden = !on; bar.classList.toggle('under', on); see.setAttribute('aria-pressed', String(on)); see.textContent = on ? 'See the plan' : 'See the prompt'; grown(); }; glass.add(see); see.addEventListener('click', () => show(box.hidden)); for (const b of $$('[data-go]', root)) b.addEventListener('click', () => show(false)); }
  draw();
}

// ---------------------------------------------------------------- people
interface Post { who: string; text: string; c: string }
/** The feed's rule, from control.feed_page: newest first, but a post waits while its author has had two in a row or three on the page and somebody else is ready. */
export function rank(posts: Post[], size: number): Post[] {
  const left = [...posts], out: Post[] = []; while (out.length < size && left.length) { const last = out[out.length - 1]?.who, run = last ? [...out].reverse().findIndex((p) => p.who !== last) : 0, row = run < 0 ? out.length : run, had = (w: string): number => out.filter((p) => p.who === w).length, tier = (p: Post): number => (had(p.who) < 3 ? (last !== p.who || row < 2 ? 0 : 1) : last !== p.who || row < 2 ? 2 : 3); let best = 0; left.forEach((p, i) => { if (tier(p) < tier(left[best])) best = i; }); out.push(...left.splice(best, 1)); } return out;
}
function feed({ glass, isle, calm, grown }: Kit): void {
  const root = $('[data-feed]'), list = $('.posts', root), K = { who: 'Kabir', c: '#a6cfe6' }, posts: Post[] = [{ ...K, text: 'game 6. we lost again' }, { ...K, text: 'game 5, knees are gone' }, { ...K, text: 'samosa break' }, { ...K, text: 'game 4!!' }, { ...K, text: 'game 3' }, { who: 'Riya', c: '#f4b3b6', text: 'page 41. marigolds' }, { ...K, text: 'badminton day' }, { who: 'Ira', c: '#f3c04a', text: 'finished the poster' }, { who: 'Dev', c: '#b2dcc6', text: 'chai rating: 7/10' }, { who: 'Riya', c: '#f4b3b6', text: 'lab is finally over' }];
  const hidden = new Set<Post>(); let mine = false; const rows = new Map(posts.map((p) => { const li = el('li'), x = button('Hide', () => { hidden.add(p); draw(); isle.say('undo', 'Post hidden.', 'Undo', () => { hidden.delete(p); draw(); }); }); x.setAttribute('aria-label', `Hide ${p.who}’s post`); li.style.setProperty('--c', p.c); li.append(el('u', '', p.who[0]), el('b', '', p.who), el('span', '', p.text), el('small'), x); return [p, li] as const; }));
  const draw = (): void => { const can = posts.filter((p) => !hidden.has(p)), seen = mine ? rank(can, 6) : can.slice(0, 6); live.feed = seen.map((p, i) => ({ id: `${p.who}${p.text}`, who: p.who, text: p.text, c: p.c, up: mine && can.indexOf(p) > i })); seen.forEach((p, i) => { $('small', rows.get(p)!).textContent = mine && can.indexOf(p) > i ? 'Moved up' : ''; }); const was = new Map([...rows.values()].map((e) => [e, e.isConnected ? e.getBoundingClientRect().top : null])); list.replaceChildren(...seen.map((p) => rows.get(p)!)); if (!calm) for (const e of list.children as Iterable<HTMLElement>) { const a = was.get(e), b = e.getBoundingClientRect().top; e.animate(a === null ? [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: 'none' }] : [{ translate: `0 ${a! - b}px` }, { translate: 'none' }], { duration: 460, easing: 'cubic-bezier(.23, 1, .32, 1)' }); } grown(); };
  choice(glass, $('.switch', root), (i) => { mine = i === 1; draw(); }); draw();
}
/** The same message, sent again and again. Every copy has the same key, so only the first one is saved. */
function retry({ world, grown }: Kit): void {
  const root = $('[data-retry]'), sent = $('.sent', root), says = $('[data-sends]', root), bub = $('.bub', root); let n = 0;
  const add = (): void => { n++; const li = el('li'); li.append(el('span', '', `Try ${n}, key 7f3a`), el('small', n === 1 ? 'new' : '', n === 1 ? 'Saved' : 'Already saved')); sent.prepend(li); while (sent.children.length > 3) sent.lastElementChild!.remove(); says.textContent = `${n} request${n === 1 ? '' : 's'}, 1 message`; if (n > 1) { bub.classList.remove('safe'); void bub.offsetWidth; bub.classList.add('safe'); } grown(); };
  add(); $('[data-again]', root).addEventListener('click', () => { add(); world()?.tower.repeat(); });
}
/** A friend's post goes into your day, and only one line goes back to them. Pressing it again takes it back. */
function addToPlan({ isle, world, grown, calm }: Kit): void {
  const root = $('[data-add]'), post = $('.friend p', root), [mine, hers] = $$('.both > div', root), go = $('button', root), run = runner(calm); let on = false;
  const set = (x: boolean): void => {
    on = live.added = x; go.setAttribute('aria-pressed', String(x)); if (!x) { run([]); mine.classList.remove('on'); hers.classList.remove('on'); grown(); return; }
    /* a copy of the post slides down into your plan, and then the line reaches the other phone */ if (!calm) { const a = post.getBoundingClientRect(), b = mine.getBoundingClientRect(), copy = post.cloneNode(true) as HTMLElement; copy.className = 'copy'; copy.setAttribute('aria-hidden', 'true'); copy.style.width = `${a.width}px`; const r = root.getBoundingClientRect(); copy.style.left = `${a.left - r.left}px`; copy.style.top = `${a.top - r.top}px`; root.append(copy); void copy.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left + 12}px, ${b.top - a.top + 18}px) scale(.86)`, opacity: 0.2 }], { duration: 420, easing: 'cubic-bezier(.23, 1, .32, 1)' }).finished.then(() => copy.remove(), () => copy.remove()); }
    run([[320, () => { mine.classList.add('on'); grown(); }], [520, () => { hers.classList.add('on'); world()?.tower.ring(0.8); }]]);
  };
  go.addEventListener('click', () => { set(!on); if (on) isle.say('undo', 'Added to your plan.', 'Undo', () => set(false)); });
}

// ---------------------------------------------------------------- GitHub
function pulls({ glass, world, calm, isle, grown }: Kit): void {
  const root = $('[data-pr]'), checks = $$('.checks li', root), run = runner(calm), names = checks.map((c) => c.textContent!), BAD: Record<string, [number, string, 0 | 1 | 2]> = { key: [1, 'found a key in config.ts', 1], risky: [2, 'flagged a query built from user text', 1], test: [0, '1 test failed: retry keeps the first message', 0] };
  for (const b of $$('[data-try-pr]', root)) { glass.add(b); b.addEventListener('click', () => { const bad = BAD[b.dataset.tryPr!]; live.change = b.dataset.tryPr as typeof live.change; checks.forEach((c, i) => { c.className = 'run'; c.textContent = names[i]; }); const w = world(); if (w && bad) { w.tower.ship.caught = bad[2]; w.tower.spoil(); } run([...checks.map((c, i) => [i ? 260 : 500, () => { const no = bad?.[0] === i; c.className = no ? 'bad' : 'ok'; if (no) c.append(el('small', '', bad![1])); }] as [number, () => void]), [120, () => { if (bad) isle.say('error', 'Not merging that.'); else isle.say('news', 'All passed. I read it, then I merge.'); grown(); }]]); }); }
}

// ---------------------------------------------------------------- the extras
function extras({ glass, calm }: Kit): void {
  { const root = $('[data-bit="v"]'), v = play(root, calm); $('[data-shake]', root).addEventListener('click', () => { const ask = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent?.requestPermission; if (ask) void ask().catch(() => {}); v.shake(); }); }
  { const kept = new Map<string, HTMLAudioElement>(), bars = $$('.notes i'); for (const b of $$('[data-note]')) { glass.add(b); b.addEventListener('click', () => { const n = b.dataset.note!, first = kept.get(n) ?? new Audio(`${import.meta.env.BASE_URL}media/sounds/${n}.mp3`); kept.set(n, first); const a = first.paused ? first : first.cloneNode() as HTMLAudioElement; a.currentTime = 0; void a.play().catch(() => {}); /* D, A, D again and A again, as they come */ const UP: Record<string, number[]> = { done: [1, 2], reminder: [2, 3, 3], undo: [2, 1], v_pop: [3], proud: [2, 3], together: [2, 3, 0] }; UP[n].forEach((k, i) => setTimeout(() => { bars[k].classList.remove('hit'); void bars[k].offsetWidth; bars[k].classList.add('hit'); }, i * 130)); }); } }
}

// ---------------------------------------------------------------- MENO
/** The same two days, with and without a memory. */
function days({ glass, world, grown }: Kit): void {
  const root = $('[data-talk]'), box = $('.days', root); const line = (who: string, text: string, cls: string): HTMLElement => { const p = el('p', cls); p.append(el('b', '', who), text); return p; };
  const draw = (on: boolean): void => { const day = (d: string, tool: string, ...l: HTMLElement[]): HTMLElement => { const e = el('div', 'day'); e.append(el('small', '', `${d}, ${tool}`), ...l); return e; }; box.replaceChildren(day('Monday', 'Claude Code', line('You', 'Let’s stay on one server. The load balancer is $17 a month.', 'me'), line('Claude', 'Makes sense. One server.', '')), day('Thursday', 'ChatGPT', line('You', 'What should I fix next?', 'me'), line('ChatGPT', on ? 'Not the servers. You’re on one on purpose, to save $17 a month. I’d look at the database.' : 'You only have one server! Add a load balancer first.', on ? 'knows' : 'lost'))); const w = world(); if (w) w.tower.meno.memory = on; grown(); };
  const sw = $$('.switch button', root), tip = root.nextElementSibling; let touched = false; root.addEventListener('pointerdown', () => { touched = true; }); root.addEventListener('keydown', () => { touched = true; }); choice(glass, $('.switch', root), (i) => draw(i === 1)); draw(false);
  /* once, so somebody who only scrolls sees it work */ remember = () => { if (touched) return; touched = true; sw[1].click(); tip?.classList.remove('used'); };
}
/** Turns MENO on by itself, unless the reader already has. */
export let remember = (): void => {};
/** V says its line in the tower when the section arrives. */
export let firstAgain = (): void => {};
export function demos(k: Kit): void { offline(k); suggest(k); island(k); look(k); firstAgain = first(k, $('[data-first]')); plan(k); feed(k); retry(k); addToPlan(k); pulls(k); extras(k); days(k); stale(k, $('[data-stale]')); }

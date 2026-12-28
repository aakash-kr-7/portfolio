import '@fontsource-variable/hubot-sans/wdth.css';
import '@fontsource-variable/geist-mono/wght.css';
import './styles/main.css';
import { Chat } from './page/chat';
import { demos, firstAgain, remember, unpaint } from './page/demos';
import { EMAIL_TEXT, LINKS, mailTo } from './config';
import { FLOORS_DOWN, RIDE, ROLES, SHADOWS, type Role } from './page/floors';
import { Glass } from './page/glass';
import { Island } from './page/island';
import { Opening } from './page/opening';
import type { Kit } from './page/parts';
import { pile } from './page/pile';
import { BOOKS, bookOf, placeIn, sheet, type Book } from './page/reader';
import { Tips } from './page/tips';
import { open, seal, tamper, type Sealed } from './page/seal';
import { CodeSlip, SLIPS, type Facts } from './page/slips';
import type { Attack, Focus, Stage } from './world/tower';
import type { Screen } from './world/shade';
import type { Cue, World } from './world/world';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];
const html = document.documentElement, q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, base = import.meta.env.BASE_URL;
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const choose = (all: HTMLElement[], on: HTMLElement): void => { for (const b of all) b.setAttribute('aria-pressed', String(b === on)); };

/** Every control on the page. Tracks are rows with a thumb; the rest are buttons. */
const glass = new Glass();
const isle = new Island($('.isle')), tips = new Tips(), DAY = '#a4cbe8', NIGHT = '#1a2440';
const FLOOR_ROOM: Record<string, string> = { phone: '#9dc0d8', door: '#eebfb6', api: '#a9d3c0', seal: '#9dc0d8', v: '#a9d3c0', evals: '#ecdaa8', queue: '#e8b9b4', db: '#ecdaa8', live: '#9dc0d8', cloud: '#c5d0d1', ship: '#a9d3c0', m2: '#b4c6e2' }; html.classList.add('js');

// ---------------------------------------------------------------- links and facts from the config
for (const a of $$<HTMLAnchorElement>('a[data-link]')) { const h = LINKS[a.dataset.link!]; if (!h) { a.hidden = true; continue; } a.href = h; if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } }
$('[data-email-text]').textContent = EMAIL_TEXT;
for (const b of $$('[data-copy]')) { let done = 0; b.addEventListener('click', async () => { const mail = b.dataset.copy === 'email', text = mail ? EMAIL_TEXT : b.dataset.copy!; try { await navigator.clipboard.writeText(text); } catch { getSelection()?.selectAllChildren(mail ? $('[data-email-text]') : b.previousElementSibling!); return; } b.classList.add('done'); $('[data-copied]').textContent = mail ? 'Email address copied' : 'Command copied'; isle.say('news', mail ? 'Email address copied.' : 'Command copied.'); clearTimeout(done); done = window.setTimeout(() => { b.classList.remove('done'); $('[data-copied]').textContent = ''; }, 1600); }); }

// ---------------------------------------------------------------- the visitor's message, really sealed
const DEFAULT = 'Chai at 6?'; let message = DEFAULT, sealed: Sealed | null = null, facts: Facts | null = null, world: World | null = null, slip: CodeSlip | null = null;
async function setMessage(m: string): Promise<void> {
  message = m; for (const e of $$('[data-msg]')) e.textContent = m; if (world) world.tower.message = m; if (!crypto.subtle) { for (const e of $$('.cipher, .tries')) e.hidden = true; return; }
  const operation = crypto.randomUUID(); sealed = await seal(m); $('[data-loot]').textContent = sealed.text; if (world) world.tower.cipher = sealed.text;
  const b64 = (x: Uint8Array): string => btoa(String.fromCharCode(...x)); facts = { message: m, operation, row: sealed.record, nonce: b64(sealed.nonce), body: b64(sealed.body.slice(0, -16)), tag: b64(sealed.body.slice(-16)) }; slip?.facts(facts);
}
for (const b of $$('[data-try]')) b.addEventListener('click', async () => {
  const out = $('.result'); if (!sealed) return; let r: string | null;
  if (b.dataset.try === 'bit') { const t = tamper(sealed); $('[data-loot]').textContent = t.text; r = await open(t); } else { $('[data-loot]').textContent = sealed.text; r = await open(sealed, b.dataset.try === 'row' ? crypto.randomUUID() : undefined); }
  out.classList.toggle('bad', r === null); out.textContent = r === null ? 'It won’t open, because something was changed.' : `Original message · “${r}”`;
});

// ---------------------------------------------------------------- the parts: their labels, and who they matter to
type Lens = Role | 'all'; let lens: Lens = (['ai', 'backend', 'mobile', 'cloud'] as const).find((r) => r === q.get('role')) ?? 'all', hover: Focus | null = null;
const list = $('.labels'), labels = FLOORS_DOWN.map((f) => { const li = el('li'), b = el('button') as HTMLButtonElement; b.type = 'button'; b.append(el('span', '', f.name)); if (BOOKS.some((x) => x.floor === f.id)) { const mark = el('i', 'book'); mark.title = 'There’s a story on this floor'; b.append(mark); } li.append(b); list.append(li); b.addEventListener('click', () => openSheet({ floor: f.id }, b)); for (const [on, id] of [['pointerenter', f.id], ['focus', f.id], ['pointerleave', null], ['blur', null]] as const) b.addEventListener(on, () => point(id)); return { f, li, b }; });
/** Lights one part and its name together, whichever of the two is pointed at. */
function point(id: Focus | null): void { if (id === hover) return; hover = id; for (const { f, li } of labels) li.classList.toggle('on', f.id === id); }
const roles = $$('[data-role]'), lensT = glass.track($('.lens .switch'), roles);
const wanted = (roles: Role[]): boolean => lens === 'all' || roles.includes(lens);
function setLens(l: Lens, tell = true): void {
  lens = l; lensT.go(roles.findIndex((b) => b.dataset.role === l)); for (const b of roles) b.setAttribute('aria-pressed', String(b.dataset.role === l)); for (const { f, li } of labels) li.classList.toggle('dim', !wanted(f.roles));
  { const R = ROLES[l], n = FLOORS_DOWN.filter((f) => f.roles.includes(l as Role)).length, line = $('.stackline'); line.replaceChildren(); if (l !== 'all') line.append(el('b', '', `${R.name}: ${n} of the 11 floors${l === 'ai' ? ', and MENO' : ''}. `)); line.append(R.stack); if (R.go) { const a = el('a', '', R.go[0]) as HTMLAnchorElement; a.href = `#${R.go[1]}`; a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', a.hash); goTo(R.go![1]); }); line.append(' ', a); } if (l === 'ai') { const a = el('a', '', 'Skip to MENO') as HTMLAnchorElement; a.href = '#meno-team'; a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', a.hash); goTo('meno-team'); }); line.append(' or ', a); } } if (!tell) return; const u = new URL(location.href); if (l === 'all') u.searchParams.delete('role'); else u.searchParams.set('role', l); history.replaceState(null, '', u); $<HTMLBaseElement>('base').href = u.href.split('#')[0];
}
for (const b of roles) b.addEventListener('click', () => setLens(b.dataset.role as Lens)); lensT.onPick = (i) => setLens(roles[i].dataset.role as Lens); setLens(lens, false);

// ---------------------------------------------------------------- what opens over the building: one floor, or a story
/** What's open is also a step in the browser's history, so Back closes it, and a story has its own address while it's open. */
interface Open { floor?: Focus; story?: string }
const spec = $('.spec'), paper = $('.spec-in'), narrow = matchMedia('(max-width: 860px), (max-aspect-ratio: 1/1)'), TITLE = document.title, rest_ = [$('main'), $('.top')];
let openId: Focus | null = null, story: Book | null = null, from: HTMLElement | null = null, slipAt = 0, place = { scene: '', part: 0, k: 0 }, after: (() => void) | null = null, /** where the page was when something opened over it */ spot = 0, /** starts or stops the machine, depending on what covers it */ rest = (): void => {};
const nowOpen = (): Open | null => (history.state as { sheet?: Open } | null)?.sheet ?? null, storyLink = (b: Book): HTMLAnchorElement => { const line = `${b.title}, ${b.minutes} min`, side = b.id === 'took-out', a = el('a', side ? 'aside' : 'more', side ? line : '') as HTMLAnchorElement; if (!side) a.append(el('span', '', 'Read the full story: '), el('b', '', line)); a.href = `read/${b.id}`; a.dataset.read = b.id; return a; };
function fillFloor(id: Focus): void {
  const f = FLOORS_DOWN.find((x) => x.id === id)!; openId = id; story = null; spec.classList.remove('reads', 'coding'); $('.leaf', spec).hidden = true; $('.floor', spec).hidden = false; spec.setAttribute('aria-labelledby', 'spec-h'); $('.floor .where b').textContent = `Floor ${f.no}`; $('.floor .where span').textContent = f.name; $('#spec-h').textContent = f.title;
  $('.shows', spec).replaceChildren(...f.shows.map(([name, note, to]) => { const li = el('li'), a = el('a') as HTMLAnchorElement; a.href = `#${to}`; a.append(el('b', '', name), el('span', '', note)); a.addEventListener('click', (e) => { e.preventDefault(); from = null; closeSheet(() => { history.replaceState(null, '', `#${to}`); goTo(to); }); }); li.append(a); return li; }));
  const books = BOOKS.filter((b) => b.floor === id), s = f.story; $('.shelf', spec).hidden = !books.length; $('.shelf', spec).replaceChildren(...books.map((b) => { const li = el('li'), a = storyLink(b); li.append(a); return li; }));
  $('.story h3').textContent = s?.title ?? 'Built with'; $('.story dl').replaceChildren(...(s ? [['The problem', s.problem], ['What I did', s.fix], ['The catch', s.cost], ['Now', s.result]] : []).map(([t, d]) => { const w = el('div'); w.append(el('dt', '', t), el('dd', '', d)); return w; }));
  $('.tools', spec).textContent = f.stack; const see = $('.see', spec), box = $('.slip-box', spec); box.replaceChildren(); slip = null; see.hidden = !f.code; see.setAttribute('aria-expanded', 'false'); see.textContent = f.code?.[1] ?? '';
  if (f.code) { const x = el('div', 'slip'); box.append(x); slip = new CodeSlip(x, SLIPS[f.code[0]]); if (facts) slip.facts(facts); slip.at(calm ? 1 : 0); } paper.scrollTop = 0; const tour = tourOf(); $<HTMLButtonElement>('[data-spec="up"]').disabled = tour[0] === id; $<HTMLButtonElement>('[data-spec="down"]').disabled = tour[tour.length - 1] === id;
}
/** The parts Up and Down walk through: the ones for the role that was picked, plus the one that's open. */
const tourOf = (): Focus[] => FLOORS_DOWN.filter((f) => wanted(f.roles) || f.id === openId).map((f) => f.id), read_ = (): void => { const p = placeIn(paper); if (p.scene) place = p; };
async function fillStory(b: Book): Promise<void> {
  openId = b.floor as Focus; story = b; slip = null; place = { scene: b.scene ?? b.floor, part: 0, k: 0 }; spec.classList.add('reads'); spec.setAttribute('aria-labelledby', 'read-h'); document.title = `${b.title} | Aakash Kumar`; $('.floor', spec).hidden = true; const box = $('.leaf', spec); box.hidden = false; box.replaceChildren();
  const page = await sheet(b.id, { ...kit, grown: read_ }, LINKS.email!); if (story !== b) return; box.replaceChildren(page); paper.scrollTop = 0; $('#read-h').focus({ preventScroll: true }); requestAnimationFrame(read_);
}
/** Puts it on the screen. What it is has already been written into the history. */
function show(o: Open): void {
  stopRide(); const b = o.story ? bookOf(o.story) : undefined, was = !!openId; document.title = TITLE; if (b) void fillStory(b); else if (o.floor) fillFloor(o.floor); else return;
  if (!was) { spot = scrollY; spec.hidden = false; paper.scrollTop = 0; void spec.offsetWidth; html.classList.add('open'); for (const e of rest_) e.inert = true; } if (!b) $('#spec-h').focus({ preventScroll: true }); rest();
}
function hide(): void { if (!openId) return; openId = null; story = null; document.title = TITLE; html.classList.remove('open'); for (const e of rest_) e.inert = false; setTimeout(() => { if (!openId) spec.hidden = true; }, calm ? 0 : 230); history.scrollRestoration = 'auto'; const f = after, by = from, back = (): void => { scrollTo({ top: spot, behavior: 'instant' }); turn(); rest(); by?.focus({ preventScroll: true }); }; after = null; back(); /* right after this the browser goes to the #part in the address, which isn't always where you were */ setTimeout(() => { if (openId) return; back(); f?.(); }); }
function openSheet(o: Open, by: HTMLElement | null = null): void { if (!openId) from = by; const to = o.story ? new URL(`read/${o.story}`, document.baseURI).href : undefined; if (nowOpen()) history.replaceState({ sheet: o }, '', to); else { history.scrollRestoration = 'manual'; history.pushState({ sheet: o }, '', to); } show(o); }
function closeSheet(then: (() => void) | null = null): void { if (!openId) { then?.(); return; } after = then; if (nowOpen()) history.back(); else hide(); }
addEventListener('popstate', () => { const o = nowOpen(); if (o) show(o); else hide(); }); /* a reload keeps the step but not what was open */ if (nowOpen()) history.replaceState(null, '');
const stepSpec = (d: number): void => { const t = tourOf(), i = t.indexOf(openId!) + d; if (!story && t[i]) { history.replaceState({ sheet: { floor: t[i] } }, ''); fillFloor(t[i]); } };
paper.addEventListener('scroll', () => { if (story) read_(); }, { passive: true });
for (const b of $$('[data-spec]')) { let done = 0; b.addEventListener('click', async () => { const k = b.dataset.spec; if (k === 'close') closeSheet(); else if (k === 'copy') { const said = $('.spec-bar [role="status"]'); try { await navigator.clipboard.writeText(location.href); b.textContent = said.textContent = 'Link copied'; } catch { b.textContent = said.textContent = 'Copy it from the address bar'; } clearTimeout(done); done = window.setTimeout(() => { b.textContent = 'Copy link'; said.textContent = ''; }, 1800); } else stepSpec(k === 'up' ? -1 : 1); }); }
$('.see', spec).addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement, on = spec.classList.toggle('coding'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Hide the code' : FLOORS_DOWN.find((f) => f.id === openId)?.code?.[1] ?? ''; slipAt = 0; if (on) $('.slip-box').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
// a link to a story is an ordinary link. It only opens here when there's a building to open it over
document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest?.('.sheet [data-spec="close"]')) { closeSheet(); return; } const a = (e.target as HTMLElement).closest?.<HTMLElement>('a[data-read]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || html.classList.contains('still')) return; e.preventDefault(); openSheet({ story: a.dataset.read! }, a); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSheet(); stopRide(); } if (!openId) return; if (!story && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); stepSpec(e.key === 'ArrowUp' ? -1 : 1); }
  if (e.key === 'Tab') { const all = $$('button, a', spec).filter((b) => b.offsetParent && !b.closest('[aria-hidden="true"]') && !(b as HTMLButtonElement).disabled), first = all[0], last = all[all.length - 1], now = document.activeElement; if (e.shiftKey && now === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); } }
});

// ---------------------------------------------------------------- where we are on the page
const chapters = $$('[data-ch]').map((e) => ({ el: e, id: e.dataset.ch!, top: 0, h: 1, words: 0.45, flows: $$('.flow', e), at: -1, lift: null as ReturnType<Glass['track']> | null })), solids = $$('.took, .author'), top_ = $('.top'), room_ = $('.room'); type Chapter = (typeof chapters)[number]; let vh = innerHeight, heroEnd = 0;
/** How much of the screen the words take up, from the bottom. On a phone the machine keeps clear of that. */
const wordsOf = (c: Chapter): void => { const b = c.flows[Math.max(0, c.at)] ?? c.el.querySelector<HTMLElement>('.panel, .map-words'); if (!b) return; const kids = [...b.children].filter((k) => (k as HTMLElement).offsetParent), last = c.id === 'tower' && innerWidth < innerHeight ? $('.meno-way') : kids[kids.length - 1]; if (!kids.length) return; const own = last.getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top; c.words = clamp((own + 14) / vh, 0.3, 0.86); };
/** A short window gets smaller words, never words that run off the bottom. Each one only shrinks until the window changes size. */
const fits = new Map<HTMLElement, number>(); let fitFor = '';
const fit = (): void => {
  const size = `${innerWidth}x${innerHeight}`; if (size !== fitFor) { fitFor = size; $('.notes-in').style.removeProperty('--fit'); for (const e of fits.keys()) { e.style.removeProperty('--fit'); e.style.fontSize = ''; } fits.clear(); } if (html.classList.contains('still')) return; const tall = innerWidth <= 860 || innerWidth <= innerHeight;
  /* the orange page: its story link has to stay on the screen, above the bar on a phone */ { const e = $('.notes-in'), foot = $('.foot', e), low = (): number => foot.getBoundingClientRect().bottom - e.getBoundingClientRect().top; let k = Number(e.style.getPropertyValue('--fit')) || 1; while (k > 0.5 && low() > innerHeight - (tall ? 84 : 22)) { k -= 0.04; e.style.setProperty('--fit', k.toFixed(2)); } }
  for (const e of $$('.flow, .act > .panel')) { const box = e.closest<HTMLElement>('.stick') ?? e, from = box.getBoundingClientRect().top, /* on a phone the words stand on the bar and grow upwards, to the menu at the top */ most = tall ? innerHeight - 78 - 70 : innerHeight - 12, low = (): number => { const all = [...e.children].filter((k) => (k as HTMLElement).offsetParent); return all.length ? all[all.length - 1].getBoundingClientRect().bottom - (tall ? all[0].getBoundingClientRect().top : from) : 0; }; let k = fits.get(e) ?? 1; const full = parseFloat(getComputedStyle(e).fontSize) / k; while (k > 0.72 && low() > most) { k -= 0.04; fits.set(e, k); e.style.setProperty('--fit', k.toFixed(2)); e.style.fontSize = `${(full * k).toFixed(2)}px`; } }
};
/** Where things are on the page, from the last time it was measured. Asking the browser while it scrolls makes it lay the page out again. */ const spots = new Map<HTMLElement, [top: number, bottom: number]>();
const measure = (): void => { clip(); fit(); vh = innerHeight; for (const e of [...solids, ...links.map((a) => document.getElementById(a.hash.slice(1))!)]) { const r = e.getBoundingClientRect(); spots.set(e, [r.top + scrollY, r.bottom + scrollY]); } heroEnd = ($('.hero-in').getBoundingClientRect().bottom - $('.hero').getBoundingClientRect().top) / vh; for (const c of chapters) { const r = c.el.getBoundingClientRect(); c.top = r.top + scrollY; c.h = r.height; wordsOf(c); } };
const chapterAt = (y: number): Chapter => { let c = chapters[0]; for (const x of chapters) if (y >= x.top - vh * 0.5) c = x; return c; };
/** How far through a section we are, from the moment it arrives to the moment it leaves. */
const through = (c: Chapter, y: number): number => clamp((y - c.top + vh * 0.5) / Math.max(1, c.h));
/** Which feature of a section is up, counted from 0. Each one gets a screen's worth of scrolling. */
const flowAt = (c: Chapter, y: number): number => clamp(Math.floor((y - c.top) / vh), 0, c.flows.length - 1);
/** The part of the page that's being read: a section, or one feature of it. */
const keyOf = (c: Chapter, y: number): string => (c.flows.length ? c.flows[flowAt(c, y)].id : c.id);
for (const c of chapters) if (c.flows.length) { c.el.style.setProperty('--n', String(c.flows.length)); for (const f of c.flows) [...f.children].forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(Math.min(i, 7)))); const stops = $$<HTMLAnchorElement>('.stops a', c.el), t = c.lift = glass.track($('.stops', c.el), stops); glass.plate($('.lift', c.el)); t.onPick = (i) => goTo(stops[i].hash.slice(1)); }
// on a phone the menu of a floor is a row of short bars under the name, and a long paragraph shows its first two lines until it's asked for the rest
for (const c of chapters) if (c.flows.length) { const box = el('nav', 'steps'); box.setAttribute('aria-label', $('.lift', c.el).getAttribute('aria-label')!); for (const a of $$<HTMLAnchorElement>('.stops a', c.el)) { const b = el('a') as HTMLAnchorElement; b.href = a.hash; b.setAttribute('aria-label', a.textContent!); b.append(el('i')); box.append(b); } $('.stick', c.el).append(box); }
for (const p of $$('.act .lead')) { const b = el('button', 'rest', 'More') as HTMLButtonElement, box = p.parentElement!, row = $('.stack', box); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', () => { const on = box.classList.toggle('whole'); b.textContent = on ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(on)); measure(); }); const line = el('div', 'under'); row.replaceWith(line); line.append(row, b); }
/** Only offers the rest where there is any. */
const clip = (): void => { for (const p of $$('.act .lead')) { const box = p.parentElement!; if (!box.classList.contains('whole')) $('.rest', box).hidden = p.scrollHeight < p.clientHeight + 4; } };
/** Brings up the right feature and marks it on the lift. */
function turn(): void { if (html.classList.contains('still')) return; const y = scrollY; for (const c of chapters) { if (!c.flows.length) continue; const i = flowAt(c, y); if (i === c.at) continue; c.at = i; c.flows.forEach((f, j) => { f.classList.toggle('on', j === i); f.inert = j !== i; }); const stops = $$<HTMLAnchorElement>('.stops a', c.el), n = stops.findIndex((a) => a.hash === `#${c.flows[i].id}`); c.lift!.go(n); for (const set of [stops, $$<HTMLAnchorElement>('.steps a', c.el)]) set.forEach((a, j) => { if (j === n) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); a.classList.toggle('past', j < n); }); /* also when it's off the screen: that's how it's found when someone scrolls back up */ wordsOf(c); } }
/** A side menu is only there while its section is the one on the screen. Two of them sliding past each other, and under the bar, is a mess. */
const sticks = chapters.filter((c) => c.flows.length).map((c) => ({ l: $('.lift', c.el), stick: $('.stick', c.el) }));
function lifts(): void { if (html.classList.contains('still')) return; const at = liftAt ?? sticks.map(({ stick }) => stick.getBoundingClientRect().top); liftAt = null; for (const [i, { l }] of sticks.entries()) { const o = clamp(1 - Math.abs(at[i]) / (vh * 0.14)), to = o > 0.99 ? '' : o.toFixed(2); if (l.style.opacity === to) continue; l.style.opacity = to; l.style.visibility = o ? '' : 'hidden'; } }
/** Is one of the solid pages covering the middle of the screen? */
const covering = (at: number): HTMLElement | null => { const y = scrollY + at; return solids.find((s) => { const p = spots.get(s); return !!p && p[0] < y && p[1] > y; }) ?? null; };

// ---------------------------------------------------------------- the bar at the top: the app's own tab bar, with this page's sections in it
/* the long name only where there's room for it */ if (innerWidth < 1600) $('.bar a[href="#v"]').textContent = 'V';
const links = $$<HTMLAnchorElement>('.bar a'), bar = glass.track($('.bar'), links); let bound = '', boundT = 0;
/** The thumb goes where the page is, or straight to where it's been sent. */
function follow(): void { const y = scrollY, tops = links.map((a) => spots.get(document.getElementById(a.hash.slice(1))!)?.[0] ?? 1e9); let i = 0; links.forEach((a, j) => { if (j && y >= tops[j] - vh * 0.5) i = j; }); /* the small resume button is for the sections without a big one */ top_.classList.toggle('mid', i > 1 && i < links.length - 1); if (bound) { if (links[i].hash === `#${bound}` || performance.now() - boundT > 1600) bound = ''; else return; } if (bar.carried) return; bar.go(i); links.forEach((a, j) => { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
/** The browser's own edges, the strip beside the page and the bar above it, take the colour of whatever is on the screen. */
const EDGE: Record<string, string> = { front: '#7fa9c8', v: '#d3a0ac', people: '#d4b57e', api: '#8dbcab', data: '#d4b57e', security: '#141b33', github: '#8dbcab', aws: '#7fa9c8', meno: '#9aaccb' }, PAPER: Record<string, string> = { contact: '#26301c', extras: '#e9e5fa', 'meno-why': '#ff5416' }, meta = $<HTMLMetaElement>('meta[name="theme-color"]'); let tint = '';
function paintEdge(behind = '#8db4d2'): void { const s = covering(vh / 2), c = s ? PAPER[s.id] ?? '#f3f1ea' : behind; if (c === tint) return; tint = c; meta.content = c; html.style.backgroundColor = c; }
/** Words that scroll up under the bar melt away before they reach it. */
const melting = $$('.hero-in, .panel, .map-words, .break-in'), masks = new Map<HTMLElement, string>();
let meltAt: DOMRect[] | null = null, liftAt: number[] | null = null;
/** Everything a frame wants to know about the page, asked in one go before it changes anything. */
function look(): void { meltAt = melting.map((e) => e.getBoundingClientRect()); liftAt = sticks.map(({ stick }) => stick.getBoundingClientRect().top); glass.look(); }
function melt(): void { if (html.classList.contains('still')) { for (const e of masks.keys()) e.style.maskImage = ''; masks.clear(); return; } const wide = innerWidth > 860, top = wide ? 66 : 50, soft = wide ? 46 : 22; const at = meltAt ?? melting.map((e) => e.getBoundingClientRect()); meltAt = null; for (const [i, e] of melting.entries()) { const r = at[i]; let m = ''; if (r.top < top - 20 && r.bottom > 0) m = `linear-gradient(transparent ${Math.round(top - r.top)}px, #000 ${Math.round(top + soft - r.top)}px)`; if (masks.get(e) === m || (!m && !masks.has(e))) continue; masks.set(e, m); e.style.maskImage = m; } }

// ---------------------------------------------------------------- the switches and buttons in each section
let grown = 1, awsPicked = false, pick = -1;
$('[data-ring]').addEventListener('click', () => world?.tower.ring(1.2));
const kit: Kit = { glass, isle, calm, world: () => world, grown: () => measure(), set: { brain: 0, dark: false, room: null } }; demos(kit);

const bills = $$<HTMLTableRowElement>('.receipt tr'), awsB = $$('[data-aws]'), awsT = glass.track($('#aws .switch'), awsB); let billRaf = 0; awsT.go(0); awsT.onPick = (i) => awsB[i].click();
/** The bill counts to its new amounts, and lines that are gone get crossed out. */
function bill(to: 0 | 1): void {
  choose(awsB, awsB[to]); awsT.go(to); cancelAnimationFrame(billRaf); const rows = bills.map((r) => ({ r, td: $('td', r), a: Number($('td', r).textContent!.slice(1)), b: Number(to ? r.dataset.now : r.dataset.was) })), t0 = performance.now(); for (const { r, b } of rows) r.classList.toggle('gone', b === 0);
  const f = (t: number): void => { const k = calm ? 1 : clamp((t - t0) / 800), e = 1 - (1 - k) ** 3; for (const { td, a, b } of rows) td.textContent = `$${Math.round(a + (b - a) * e)}`; if (k < 1) billRaf = requestAnimationFrame(f); }; billRaf = requestAnimationFrame(f);
}
awsB.forEach((b, i) => b.addEventListener('click', () => { awsPicked = true; grown = i ? 0 : 1; bill(i as 0 | 1); }));

void Promise.all([import('./data/schema.json')]).then(([s]) => { const C = ['#7c1f38', '#ff5416', '#1c6b52', '#c2407a', '#2f7fae', '#2b2f3a']; (s.default.groups as Array<[string, number]>).forEach(([name, n], i) => { const li = el('li'), b = el('button') as HTMLButtonElement; b.type = 'button'; b.style.setProperty('--c', C[i]); b.append(el('b', '', String(n)), ` ${name.toLowerCase().replace('ai agent', 'AI agent')}`); b.setAttribute('aria-pressed', 'false'); let stuck = false; b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick = i; }); b.addEventListener('pointerleave', () => { pick = $$('.groups button').findIndex((x) => x.getAttribute('aria-pressed') === 'true'); }); b.addEventListener('click', () => { stuck = b.getAttribute('aria-pressed') !== 'true'; for (const x of $$('.groups button')) x.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', String(stuck)); pick = stuck ? i : -1; }); li.append(b); $('.groups').append(li); }); measure(); });

// ---------------------------------------------------------------- parts of the page that don't need the machine
pile($('.notes-page'), calm);
const chat = new Chat($('.text-v'), glass, calm, () => measure());
tips.watch();
glass.plate($('.send > div'), $('.text-v .ask'), $('.name')); glass.extra = (dt) => { const p = isle.step(dt, glass.real && !top_.classList.contains('solid')); return p ? [p] : []; }; glass.add(...$$('.pill, .cv, .tries button, .copier, .spec-bar button, .see, .ride-skip'));
/* five films starting at once stop the page for a moment, so they start one after another, a little before they're seen */ const due = new Set<HTMLVideoElement>(); let starting = 0; const startNext = (): void => { starting = 0; const [v] = due; if (!v) return; due.delete(v); v.preload = 'auto'; void v.play().catch(() => {}); starting = window.setTimeout(startNext, 90); };
const films = new IntersectionObserver((es) => { for (const e of es) { const v = e.target as HTMLVideoElement; if (e.isIntersecting && !calm) due.add(v); else { due.delete(v); v.pause(); } } if (!starting) startNext(); }, { rootMargin: '500px' }); for (const v of $$('.phones video')) films.observe(v);

// ---------------------------------------------------------------- the machine
let chapter = chapters[0], riding = false, stopRide = (): void => {}, startRide = (): void => {};

async function startWorld(): Promise<void> {
  const [{ World }, THREE, S, { AT, io, lerp }, L, { TOUR }] = await Promise.all([import('./world/world'), import('three'), import('./page/shots'), import('./world/journey'), import('./world/light'), import('./world/shade')]);
  const low = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700, w = new World($<HTMLCanvasElement>('#room'), low, q.has('quality') ? Number(q.get('quality')) : null, low || weak, BOOKS.map((b) => b.id), maps, /* V's floor is matte and the screen effects are light. ?look=matte-all is every floor, and ?look=old is how it was before */ q.get('look') === 'old' ? [] : q.get('look') === 'matte-all' ? ['all'] : ['v']), m = w.tower;
  // the phone in the tower runs real recordings of the app, one for each tab
  const film = document.createElement('video'); Object.assign(film, { src: `${base}media/app/feed.mp4`, muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' }); const ft = new THREE.VideoTexture(film); ft.flipY = false; ft.colorSpace = THREE.SRGBColorSpace;
  await Promise.all(['700 40px "Hubot Sans Variable"', '640 40px "Geist Mono Variable"', '700 40px "Digits"'].map((f) => document.fonts.load(f, 'Aa09'))); await w.load(base, ft); world = w; m.message = message; m.cipher = sealed?.text ?? '';
  { const REEL = { planner: ['tell', 9.4, 11], people: ['feed', 0, 11.2], messages: ['letters', 0, 14.4], post: ['post', 4.2, 15] } as const; let reel: keyof typeof REEL = 'people';
    m.controls.onScene = (s) => { if (s === 'discover' || s === reel) return; reel = s; const [f, from] = REEL[s]; m.you.display.uniforms.uSwap.value = 1; setTimeout(() => { if (reel !== s) return; film.src = `${base}media/app/${f}.mp4`; film.currentTime = from; void film.play().catch(() => {}); }, 130); };
    film.addEventListener('playing', () => { m.you.display.uniforms.uSwap.value = 0; }); film.addEventListener('timeupdate', () => { const [, a, b] = REEL[reel]; if (film.currentTime > b || film.currentTime < a - 0.4) film.currentTime = a; m.you.display.uniforms.uClean.value = reel === 'planner' || reel === 'people' ? 1 : 0; }); }
  chat.onSay = (x) => { if (!m.stage.talk) return false; m.talk.send(x); return true; };
  // less motion: the camera cuts instead of flying, and one button stops everything that moves
  if (calm) {
    w.calm = w.post.calm = true; html.classList.add('calm'); const b = $('.hold'), name = (): void => { b.classList.toggle('off', w.paused); b.title = w.paused ? 'Play the building' : 'Pause the building'; b.setAttribute('aria-label', b.title); }; name(); glass.add(b); b.addEventListener('click', () => { w.paused = !w.paused; name(); });
    /* what somebody presses still answers while it's paused */ addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest?.('button, input'); if (t && !t.closest('.top, .spec-bar')) w.nudge(); }); addEventListener('input', () => w.nudge(1));
  }
  /** The floor a message is on at a moment of its trip. */
  const floorOf = (t: number): Focus => { const y = m.ahead(Math.min(t, AT.arrive + 0.5), spot).y; let i = 0; L.FLOOR_Y.forEach((q, k) => { if (y > q - 0.4) i = k; }); return L.FLOORS[i] as Focus; };
  const say = $('.say'); m.onSay = (t) => { say.textContent = !t || /[.?!”]$/.test(t) ? t : `${t}.`; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); };

  // --- the ride: one message, top to bottom and back up
  const ride = $('.ride'), rideName = $('.ride-name'), rideNote = $('.ride-note'); let rideStep = -1, rideEnd = 0, startY = 0;
  startRide = () => { riding = true; startY = scrollY; rideStep = -1; rideEnd = 0; m.setMode('idle'); m.stage = S.stage({ mode: 'trip', want: 0.01 }); m.setMode('trip'); m.trip.jump(0.01); html.classList.add('riding'); };
  stopRide = () => { if (!riding) return; riding = false; html.classList.remove('riding'); };
  $('.ride-skip').addEventListener('click', () => stopRide()); addEventListener('scroll', () => { if (riding && Math.abs(scrollY - startY) > 60) stopRide(); }, { passive: true });

  // --- the pointer: floors while the whole tower is in view, the glass on the phone, the bell and V
  const floorUnder = (e: PointerEvent | MouseEvent): Focus | null => { const p = w.under(e.clientX, e.clientY); if (!p || Math.abs(p.x) > 4.4) return null; const i = L.FLOOR_Y.findIndex((y, k) => p.y > y - 0.4 && p.y < (L.FLOOR_Y[k + 1] ?? 46) - 0.4); return i < 0 ? null : L.FLOORS[i] as Focus; };
  /** MENO, the small building on the right. */
  const nextDoor = (e: PointerEvent | MouseEvent): boolean => { const p = w.under(e.clientX, e.clientY); return !!p && Math.abs(p.x - L.MENO.x) < 3 && p.y > -0.5 && p.y < 13; };
  const bare = (t: EventTarget | null): boolean => !(t as HTMLElement).closest?.('a, button, input, p, h1, h2, h3, .took, .why, .receipt, .spec, .lens, .top');
  addEventListener('pointermove', (e) => {
    if (m.controls.held) { m.controls.move(w.sight(e.clientX, e.clientY)); return; } if (e.pointerType !== 'mouse') return; const free = bare(e.target) && !openId && !riding;
    if ((chapter.id === 'tower' || chapter.id === 'top') && !openId) { const f = free ? floorUnder(e) : null; if (!(e.target as HTMLElement).closest?.('.labels, .tech')) point(f); room_.classList.toggle('aim', free && (!!f || nextDoor(e))); } else { const on = free && !!m.stage.glass && !m.stage.only && m.controls.over(w.sight(e.clientX, e.clientY)); room_.classList.toggle('grab', on); room_.classList.toggle('aim', !on && free && !!w.pick(e.clientX, e.clientY)); }
  }, { passive: true });
  html.addEventListener('pointerleave', () => { point(null); room_.classList.remove('aim'); });
  addEventListener('pointerdown', (e) => { if (!m.stage.glass || m.stage.only || openId || riding || e.button || !bare(e.target)) return; if (!m.controls.down(w.sight(e.clientX, e.clientY))) return; pins.used('glass'); pins.used('bar'); html.classList.add('grabbing'); getSelection()?.removeAllRanges(); });
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, () => { if (m.controls.held) { m.controls.up(); html.classList.remove('grabbing'); } }); addEventListener('touchmove', (e) => { if (m.controls.held) e.preventDefault(); }, { passive: false });
  addEventListener('click', (e) => { if (!bare(e.target) || openId || riding || covering(e.clientY)) return; if (chapter.id === 'tower' || chapter.id === 'top') { if (nextDoor(e)) { goTo('meno-team'); return; } const f = floorUnder(e); if (f) openSheet({ floor: f }, labels.find((l) => l.f.id === f)?.b ?? null); return; } const hit = w.pick(e.clientX, e.clientY); if (hit?.startsWith('book:')) { const id = hit.slice(5); openSheet({ story: id }, $(`main a[data-read="${id}"]`)); } else if (hit) { m.poke(hit); pins.used(hit); } });

  const spot = new THREE.Vector3(); let attack: Attack | null = null, broke = false, since = 0; const showOf = (): number[] => L.FLOORS.map((id) => { const f = FLOORS_DOWN.find((x) => x.id === id), on = f ? wanted(f.roles) : lens === 'all' || lens === 'ai'; return hover ? (hover === id ? 1 : on ? 0.5 : 0.1) : on ? 1 : 0.14; });
  const labelY = L.FLOORS.slice(0, 11).map((_, i) => L.FLOOR_Y[i] + Math.min(L.FLOOR_H[i], 4.5) / 2);
  // --- arrows on the things in the building that can be pressed
  const pins = tips.pins([
    { id: 'glass', text: 'Grab this', on: ['front-glass'], at: () => m.you.point(1.06, 1.12, 0.8, spot), side: 'right' },
    { id: 'bar', text: 'Slide this', on: ['front-glass'], at: () => m.you.point(-1.1, -1.74, 0.7, spot), side: 'left' },
    { id: 'V', text: 'Poke V', on: ['v-first'], at: () => spot.set(-0.85, L.Y.v + 0.75, 1.2), side: 'right', press: () => { m.poke('V'); pins.used('V'); } },
    { id: 'bell', text: 'Ring it', on: ['people-chat'], at: () => spot.set(-0.5, L.Y.live + 2.55, 1.35), side: 'right', press: () => { m.poke('bell'); pins.used('bell'); } },
  ], w);
  /** What each floor is built with, next to it. Floors 4 to 1 are named on the left, because MENO stands on the right at that height. */
  const rows = $$('.tech > div').map((e) => ({ e, at: e.dataset.at!, i: (L.FLOORS as readonly string[]).indexOf(e.dataset.at!) })), tech = $('.tech'), hero = $('.hero');
  const placeRows = (): void => {
    const tall = innerWidth <= 860 || innerWidth <= innerHeight, on = tall || innerWidth >= 1180; tech.classList.toggle('pinned', on); /* it stands still on the screen while the page moves under it, so it can't be inside the words, which fade at the top */ const home = on ? hero : $('.hero-in'); if (tech.parentElement !== home) home.append(tech); if (!on) return;
    for (const { e, at, i } of rows) {
      const left = at !== 'web' && at !== 'meno' && (tall || i < 4), [x, y] = at === 'meno' ? (tall ? [-3.95, -1.7] : [15.7, 9.2]) : at === 'web' ? [tall ? -3.95 : 0, tall ? -5.2 : -3.4] : [left ? (at === 'cloud' && !tall ? -7.1 : -3.95) : 4.15, labelY[i]], p = w.toPage(spot.set(x, y, 1.6)); e.classList.toggle('left', left);
      e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(${left || tall ? '-100%' : at === 'web' ? '-50%' : '0'}, -50%)`;
    }
  };
  for (const { e, at } of rows) { const f = FLOORS_DOWN.find((x) => x.id === at); if (!f) continue; const a = $('a', e); a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); openSheet({ floor: f.id }, a); }, true); for (const [on, id] of [['pointerenter', f.id], ['pointerleave', null]] as const) e.addEventListener(on, () => point(id)); a.addEventListener('focus', () => point(f.id)); a.addEventListener('blur', () => point(null)); }
  /** What the shadow is showing, over it, and a mark by the floor that runs it. */
  const caption = $('.shadow-say'), told = (id: string): void => { caption.replaceChildren(el('span', '', 'On your phone: '), SHADOWS[id as keyof typeof SHADOWS]); caption.classList.remove('new'); void caption.offsetWidth; caption.classList.add('new'); for (const { f, li } of labels) li.classList.toggle('shown', f.id === id); }; m.land.shade.onTurn = told; told(m.land.shade.now);
  const way = $('.meno-way'), placeCaption = (): void => { { const wide = innerWidth >= 1180 && innerWidth > innerHeight, q = w.toPage(spot.set(15.7, 6.6, 1.6)); way.classList.toggle('pinned', wide); way.style.transform = wide ? `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(0, -50%)` : ''; way.style.maxWidth = wide ? `${Math.max(150, document.documentElement.clientWidth - q.x - 22).toFixed(0)}px` : ''; } const p = w.toPage(m.land.top(spot)); caption.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`; };
  const placeLabels = (): void => { const wide = innerWidth > 860 && innerWidth > innerHeight; list.classList.toggle('pinned', wide); if (!wide) return; for (const { f, li } of labels) { const p = w.toPage(spot.set(/* there's a tree beside the lowest one */ f.id === 'cloud' ? -7.1 : -3.95, labelY[L.FLOORS.indexOf(f.id)], 1.6)); li.style.transform = `translate(${(p.x - 14).toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-100%, -50%)`; } };

  /** The extra servers leave one after another, in their own time. */
  const strip = (load: 0 | 1, dt: number): Stage['cloud'] => { fold += (1 - load - fold) * Math.min(1, dt * 1.5); return { up: 1, load, gone: fold }; };
  /** The building acts out the part of the story that's being read. */
  let acted = ''; const LINES = { receipt: { text: 'Okay. I’ll remind you to leave today at 5:30 PM.', tool: 'change_tasks', result: 'Saved', ok: true } } as const;
  const perform = (b: Book, tall: boolean, dt: number): { shot: Cue['shot']; st: Stage; room: string; night: number } => {
    const x = S.SCENES[place.scene], f = place.scene as Focus, at = `${b.id}/${place.part}`, fresh = at !== acted; acted = at; if (!x) return { shot: S.FOCUS[f], st: S.stage({ focus: f, share: 15 / 18 }), room: FLOOR_ROOM[f] ?? DAY, night: 0 };
    const e = place.k * place.k * (3 - 2 * place.k), [a, z] = tall && x.tall ? x.tall : [x.a, x.b], st = S.stage(x.stage(place.k)), shot = x.chase && m.mode === 'trip' ? (calm ? S.FOCUS[floorOf(st.want)] : S.chase(m.hero, m.trip.t)) : S.between(a, z, calm ? 0.5 : e); if (x.load !== undefined) st.cloud = strip(x.load, dt); if (place.scene === 'rules') st.brain = kit.set.brain;
    if (fresh) { if (x.does) m.talk.send(LINES[x.does]); } return { shot: { ...shot, x: Math.max(shot.x ?? 0, 0.2) }, st, room: x.room, night: x.night ? 1 : 0 };
  };

  const pinBox = $('.pins'); let dark = false, wasAt = -1, stillFor = 0;
  const cue = (dt: number): void => {
    look(); const y = scrollY, asp = innerWidth / innerHeight, tall = asp < 1, was = chapter; chapter = chapterAt(y); turn(); const ch = chapter.id, key = keyOf(chapter, y), k = chapter.flows.length ? clamp((y - chapter.top) / vh - chapter.at) : through(chapter, y), act = S.ACTS[key]; if (key !== read) { if (read === 'front-look') unpaint(); read = key; since = 0; /* the dot sits after the planner's title, so that screen is up before the dot is */ if (key === 'front-island') m.controls.onScene('planner'); if (ch !== 'data') pick = -1; if (chapter !== was) kit.set.dark = kit.set.dark && ch === 'front'; } since += dt; follow();
    let shot: Cue['shot'] = S.MAP, st: Stage = S.stage({}), room = act?.room ?? DAY, night = 0, quick = 3.4, up = clamp(chapter.words * 0.46, 0.12, 0.34), side = 0, right = 0;
    if (ch === 'tower') side = tall ? 0 : 0.8; /* a tablet is wider than a phone, so the same building would be larger on it */ const squat = (Math.max(asp, 0.46) / 0.46) ** 0.52;
    if (ch === 'top') { shot = tall ? S.TOP_TALL : innerWidth < 1180 ? { ...S.MAP, x: 0.38 } : S.MAP; st = S.stage({ show: showOf() }); room = '#93c1ec'; quick = 2.6; side = tall ? 0 : 0.8; if (tall) { /* it stands in the space between the words and the bar, however much that is */ const from = clamp(heroEnd + 0.045 - (y - chapter.top) / vh, 0.1, 0.66), room_ = 0.9 - from; up = 0.53 - from - room_ / 2; shot = S.off(shot, clamp(0.45 / room_, 0.7, 2.6) * squat); } }
    if (ch === 'tower') { shot = tall ? S.MAP_TALL : S.MAP; st = S.stage({ show: showOf() }); /* dusk, so the floors that are lit are the ones you see */ room = '#3f66a0'; night = 0.62; quick = 2.6; if (tall) { const room_ = Math.max(0.2, 0.8 - chapter.words); up = 0.41 - room_ / 2; side = 1; shot = S.off(shot, clamp(0.47 / room_, 0.9, 2.3) * squat); } }
    if (act) { const [a, b] = tall && act.tall ? act.tall : [act.a, act.b], e = calm ? 0.5 : chapter.flows.length ? clamp(k) : clamp((k - 0.12) / 0.76); shot = S.between(a, b, e * e * (3 - 2 * e)); st = S.stage(act.stage(k)); st.pick = pick; side = 1; if (key === 'front-look' && kit.set.dark) { night = 1; room = NIGHT; } if (key === 'front-look' && kit.set.room) room = kit.set.room;
      if (key === 'v-talk' && since > 0.9) chat.hello(); if (key === 'meno-team' && since > 1.5) remember(); if (key === 'v-first' && since > 1.1 && spoke !== key) { spoke = key; firstAgain(); } if (key === 'front-island' && spoke !== key && since > 1.4) { spoke = key; $('[data-isle] button').click(); } if (key.startsWith('front-') && key !== 'front-island' && spoke === 'front-island') spoke = '';
      if (ch === 'aws') { if (!awsPicked) { const g = k < 0.52 ? 1 : 0; if (g !== grown) { grown = g; bill(g ? 0 : 1); } } st.cloud = strip(grown ? 1 : 0, dt); } }
    if (ch === 'security') { shot = attack ? S.ATTACKS[attack] : S.ATTACKS.server; st = S.stage({ mode: 'break' }); room = NIGHT; night = 1; side = 0.9; up = tall ? -0.03 : 0.02; }
    // between two sections: leave with the message, and ride down with it
    let away = 0; const hide = (c: Chapter | undefined, a: number): void => { const b = c?.el.querySelector<HTMLElement>('.panel'), o = a > 0.995 ? '' : a.toFixed(3); if (b && b.style.opacity !== o) { b.style.opacity = o; b.inert = a < 0.05; } }; { const n = chapters.indexOf(chapter); let left: Chapter | undefined, next: Chapter | undefined, gone = 1, here = 1; const pair = ([[chapters[n - 1], chapter], [chapter, chapters[n + 1]]] as const).find(([, b]) => b && y > b.top - vh && y < b.top); if (pair?.[0] && !openId && !riding && !calm) { const [A, B] = pair, u = (y - B.top + vh) / vh, leg = S.LEGS[`${A.id}>${B.id}`], a = S.ACTS[A.flows.length ? A.flows[A.flows.length - 1].id : A.id], b = S.ACTS[B.flows[0]?.id ?? B.id]; if (leg && a && b) { left = A; next = B; gone = 1 - clamp(u * 4.2); here = clamp((u - 0.74) * 3.9); away = io(clamp(u * 3.4)) * io(clamp((1 - u) * 3.4)); const t = lerp(leg[0], leg[1], io(u)), p = a.tall && tall ? a.tall[1] : a.b, q = b.tall && tall ? b.tall[0] : b.a; st = S.stage({ mode: 'trip', want: t, from: leg[0], loom: u > 0.7 ? st.loom : 0 }); if (m.mode === 'trip') { const c = S.chase(m.hero, m.trip.t); shot = S.between(S.between(p, q, io(u)), { ...c, x: 0 }, away); } quick = 3.4 + away * 3; side *= 1 - away; right *= 1 - away; since = 0; } } for (const c of chapters) if (c !== left && c !== next) hide(c, 1); hide(left, gone); hide(next, here); }
    if (!openId) acted = ''; else if (story) { ({ shot, st, room, night } = perform(story, tall, dt)); side = 1; right = 0; up = 0.24; quick = 3; }
    else { shot = S.FOCUS[openId]; st = S.stage({ focus: openId, share: 15 / 18 }); room = FLOOR_ROOM[openId]; night = 0; side = 1; right = 0; up = 0.24; quick = 3.4; slipAt += dt; slip?.at(clamp((slipAt % 9) / 7)); }
    if (riding) {
      const t = m.trip.t; if (!rideEnd) startY = y; st = S.stage({ mode: 'trip', want: Math.min(AT.end, t + 1.75) }); shot = S.chase(m.ahead(Math.min(t + 0.42, AT.arrive), spot), t); night = 0; side = 1; right = 0; quick = 6; up = 0.12; const i = RIDE.findIndex(([until]) => t < until); room = RIDE[i][3];
      if (calm) { shot = S.FOCUS[floorOf(RIDE[i][0] - 0.2)]; w.nudge(0.5); } if (i !== rideStep) { rideStep = i; ride.classList.remove('new'); void ride.offsetWidth; rideName.textContent = RIDE[i][1]; rideNote.textContent = RIDE[i][2]; ride.classList.add('new'); } if (t > AT.arrive + 0.6 && (rideEnd += dt) > 2.6) stopRide();
    }
    if (rounds !== lens) { rounds = lens; m.land.shade.round = lens === 'all' ? TOUR : FLOORS_DOWN.filter((f) => wanted(f.roles)).map((f) => f.id); }
    const lit = S.SHADE[ch] ?? S.SHADE.other, [x0, x1] = (tall && lit.tall) || lit.x, asked = openId ?? hover, screen = asked && !/^m\d$/.test(asked) ? asked as Screen : null; /* on a phone the machine gets the space between the bar and the words, however small that is: it stands further off and higher up, and keeps its feet */ if (tall && act && !openId && !riding && !away) { const head = 0.1, room_ = Math.max(0.16, 1 - chapter.words - 0.09 - head); up = 0.5 - head - room_ / 2; shot = S.off(shot, clamp(0.4 / room_, 1, 1.9)); }
    if (m.controls.held) w.nudge(1); w.cue = { stage: st, shot: S.fit(shot, asp, up), view: riding ? `ride ${floorOf(RIDE[Math.max(0, rideStep)][0] - 0.2)}` : openId ? `${openId} ${story ? place.scene : ''}` : `${key} ${attack ?? ''}`, room, night, quick, shade: { x: lerp(x0, x1, calm ? 0.5 : through(chapter, y)), screen, wake: openId && !story ? 1 : hover ? 1 : lit.wake, note: lit.note, phone: lit.phone } }; w.post.side = side; w.post.right = right; w.post.tall = tall; w.post.edge = tall ? (openId ? 0.64 : clamp(chapter.words + (act && chapter.words < 0.62 ? 0.02 : 0.05))) : ch === 'security' ? 0.27 : openId ? 0.4 : ch === 'tower' ? 0.465 : 0.36;
    m.books.show(story ? story.id : BOOKS.find((b) => b.back === key)?.id ?? '', story ? '' : ch);
    if (ch !== 'security') { broke = false; if (attack) stopAttack(); } else if (!broke && since > 0.7) { broke = true; startAttack('steal'); }
    { dark = night > 0.5 && !riding && !openId; if (y !== wasAt) { wasAt = y; stillFor = 0; } else stillFor += dt; /* only the scrollbar's colour hangs on this one, and it makes the browser go through the whole page: not while it's moving */ if (stillFor > 0.25) html.classList.toggle('night', dark); top_.classList.toggle('dusk', dark); pinBox.classList.toggle('dusk', dark); for (const c of chapters) c.el.classList.toggle('dusk', dark && y + vh * 1.6 > c.top && y < c.top + c.h + vh * 0.6); } html.classList.toggle('broken', ch === 'security' && !openId && !riding); html.classList.toggle('mapped', ch === 'tower' && !openId && !riding); if (ch === 'tower' && !openId) { placeLabels(); placeCaption(); } html.classList.toggle('named', ch === 'top' && !openId && !riding); if (ch === 'top' && !openId) placeRows(); pins.step(openId || riding || since < 0.7 || covering(vh * 0.5) || covering(vh * 0.8) ? '' : key);
    glass.dark = dark; /* not before the picture has faded in, or the glass has nothing behind it */ glass.real = w.liquid && litAt > 0 && performance.now() - litAt > 720; html.classList.toggle('lite', !w.liquid); melt(); lifts(); w.post.panes = glass.step(dt);
    const filming = st.glass || st.focus === 'phone' || (ch === 'front' && key !== 'front-look' && !openId); if ((filming && !w.paused) === film.paused) { if (filming && !w.paused) void film.play().catch(() => {}); else film.pause(); }
  }; let rounds: Lens | '' = '', fold = 0, read = '', spoke = '', litAt = 0;

  const buttons = $$('[data-attack]'), attacksT = glass.track($('.attacks'), buttons); attacksT.onPick = (i) => buttons[i].click();
  function startAttack(a: Attack): void { attack = a; attacksT.go(buttons.findIndex((b) => b.dataset.attack === a)); for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.attack === a)); for (const d of $$('[data-why]')) d.classList.toggle('on', d.dataset.why === a); $('.result').textContent = ''; m.attack(a); }
  function stopAttack(): void { attack = null; m.stop(); say.textContent = ''; for (const b of buttons) b.setAttribute('aria-pressed', 'false'); for (const d of $$('[data-why]')) d.classList.remove('on'); }
  for (const b of buttons) b.addEventListener('click', () => { broke = true; startAttack(b.dataset.attack as Attack); if (innerWidth < 861) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });

  w.onLost = () => { world = null; stopRide(); closeSheet(); for (const s of $$('.unread')) s.classList.remove('unread'); for (const e of $$('.dusk')) e.classList.remove('dusk'); html.classList.remove('lit', 'night', 'broken', 'mapped', 'named', 'calm'); tech.classList.remove('pinned'); $('.hero-in').append(tech); plain(); }; measure(); w.onFrame = cue; cue(1); /* pinned from the start, or they scroll in as a list and then jump to their floors */ placeLabels(); placeCaption(); addEventListener('resize', () => { placeLabels(); placeCaption(); }); setInterval(() => { if (!world) return; const act = S.ACTS[keyOf(chapter, scrollY)]; paintEdge(openId || riding ? w.cue.room : dark ? '#141b33' : (chapter.id === 'front' && kit.set.room) || (act?.edge ?? EDGE[chapter.id])); }, 250);
  // the machine rests while something solid is in front of it
  rest = (): void => { const y = scrollY, hid = solids.some((s) => { const p = spots.get(s); return !!p && p[0] <= y && p[1] >= y + innerHeight; }); if (document.hidden || (openId ? !!story && /* a phone reads on a whole page of paper */ narrow.matches : hid)) { pins.step(''); w.stop(); /* the names stand still on the screen, so they go when the building does */ html.classList.remove('named', 'mapped'); } else { if (!w.running) w.jump = true; w.start(); } html.classList.toggle('resting', !w.running); };
  addEventListener('scroll', () => rest(), { passive: true }); document.addEventListener('visibilitychange', () => rest());
  if (!w.tune()) { w.stop(); w.ready = false; w.onLost(); return; }
  // the words of a section wait until it's really on screen, then settle in one after another. Anything reached by keyboard shows at once
  { const boxes = '.panel, .break-head', seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.remove('unread'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -38% 0px' }); for (const s of $$('.act, .break')) { for (const box of $$(boxes, s)) [...box.children].forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(Math.min(i, 8)))); if (s.getBoundingClientRect().top > innerHeight * 0.62) { s.classList.add('unread'); s.addEventListener('focusin', () => s.classList.remove('unread'), { once: true }); seen.observe(s); } } }
  rest(); requestAnimationFrame(() => requestAnimationFrame(() => { html.classList.add('lit'); litAt = performance.now(); performance.mark('lit'); })); addEventListener('resize', () => w.size()); /* a phone can widen the page for a moment while the labels find their places, and doesn't say when it's back */ new ResizeObserver(() => { w.stale = true; }).observe(w.canvas);
  if (import.meta.env.DEV || q.has('debug')) Object.assign(window, { world: w, acts: S.ACTS, startAttack, openSheet, closeSheet, startRide: () => startRide(), chapters });
}

// ---------------------------------------------------------------- moving around
/** Where a section is best read: once it has arrived and pinned. */
const goTo = (id: string, now = false): void => { const own = chapters.find((x) => x.flows.some((f) => f.id === id)), c = own ?? chapters.find((x) => x.id === id), e = document.getElementById(id); if (!e) return; const n = own ? own.flows.findIndex((f) => f.id === id) : 0, top = c?.flows.length && !html.classList.contains('still') ? c.top + (n + 0.3) * vh : c && !own ? (c === chapters[0] ? 0 : c.top + Math.max(0, c.h - vh) * 0.42) : e.getBoundingClientRect().top + scrollY; scrollTo({ top, behavior: now || Math.abs(top - scrollY) > vh * 7 || calm ? 'auto' : 'smooth' }); };
for (const a of $$<HTMLAnchorElement>('a[href^="#"]')) if (!a.classList.contains('skip')) a.addEventListener('click', (e) => { e.preventDefault(); const id = a.getAttribute('href')!.slice(1), home = document.getElementById(id)?.closest('[data-ch]')?.id ?? id, i = links.findIndex((l) => l.hash === `#${home}`); history.replaceState(null, '', `#${id}`); if (i >= 0) { bound = home; boundT = performance.now(); bar.go(i); } goTo(id); }); bar.onPick = (i) => { bound = links[i].hash.slice(1); boundT = performance.now(); goTo(bound); };
/** The message goes on to the end of the page, where it can be sent to a person. */
const carry = (): void => { const p = $('.carry'); p.hidden = message === DEFAULT; $('b', p).textContent = message; $<HTMLAnchorElement>('a', p).href = mailTo('From your portfolio', message); };
$<HTMLFormElement>('.send').addEventListener('submit', (e) => { e.preventDefault(); void setMessage($<HTMLInputElement>('#msg').value.trim() || DEFAULT); $('#msg').blur(); carry(); isle.say('sending', 'On its way to Riya…'); if (world) startRide(); else goTo('tower'); });
$('#msg').addEventListener('input', (e) => { if (world) world.tower.message = (e.target as HTMLInputElement).value || DEFAULT; });
const header = (): void => { top_.classList.toggle('solid', !!covering(innerWidth > 860 ? 40 : vh - 40)); if (!world?.running) { follow(); turn(); melt(); lifts(); } }; addEventListener('scroll', header, { passive: true });
/** Over a plain page there's no picture to bend, so the glass is drawn the quiet way. */
const lies = new WeakMap<HTMLElement, 'page' | 'top' | 'picture'>(); glass.over = (e) => { let on = lies.get(e); if (!on) { on = e.closest('.took, .author, .spec, .report, .friend, .card') ? 'page' : e.closest('.top') ? 'top' : 'picture'; if (e.isConnected) lies.set(e, on); } return on === 'picture' || (on === 'top' && !top_.classList.contains('solid')); };
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(measure, 120); }); new ResizeObserver(() => measure()).observe(document.body); measure(); header();
// while the machine rests, the controls keep their own time
let last = performance.now(); const idle = (t: number): void => { const dt = Math.min(0.03, (t - last) / 1000); last = t; if (!world?.running) { follow(); glass.dark = false; glass.real = false; glass.step(dt); } requestAnimationFrame(idle); }; requestAnimationFrame(idle);

void setMessage(DEFAULT); if (q.has('perf')) void import('./page/perf').then((p) => p.perf(() => world));
/** Is there 3D here at all, and is it a small chip inside the processor? A processor pretending to be a graphics chip takes over a second for one frame, so that counts as no 3D. */
const [gl, weak] = ((): [boolean, boolean] => { try { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); if (!g) return [false, true]; const d = g.getExtension('WEBGL_debug_renderer_info'), name = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return [!/SwiftShader|Basic Render|llvmpipe|softpipe/i.test(name) || q.has('quality'), /U?HD Graphics/.test(name)]; } catch { return [false, true]; } })();
/** The size of the baked light: smaller on phones and small chips, smallest on a phone with little memory (Safari doesn't say, and iPhones manage). */
const maps = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700 ? (((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ? '_s' : '_m') : weak ? '_m' : '';
const plain = (): void => { html.classList.add('still'); measure(); const room = $('.room'), upright = matchMedia('(max-aspect-ratio: 1/1)'); /* the picture of AWS is the small setup, so the bill beside it is the small one */ grown = 0; awsPicked = true; bill(1); let shown = ''; const turn = (): void => { const n = chapterAt(scrollY).id, src = `${base}media/still/${upright.matches ? 'tall/' : ''}${n}.webp`; paintEdge(EDGE[n]); if (src === shown) return; shown = src; const i = new Image(); i.onload = () => { if (shown === src) room.style.backgroundPosition = n === 'top' && !upright.matches ? '67% 50%' : ''; if (shown === src) room.style.backgroundImage = `url("${src}")`; }; i.src = src; }; addEventListener('scroll', turn, { passive: true }); upright.addEventListener('change', turn); turn(); };
/** Asking for less motion isn't asking for less: it's the same building, standing still, with a button that stops the rest. */
/** Data saver or a 2G connection: the still pictures instead of the machine, which is several megabytes. */
const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection, thin = !!net?.saveData || /2g/.test(net?.effectiveType ?? '');
const flat = !gl || thin || q.has('still');
// the big files start now, next to the code that will ask for them, not after it (and while a phone is still reading its note)
if (!flat) {
  for (const [f, as] of [['machine.glb', 'fetch'], ...['set_key', 'set_sky', 'set_lamp', 'land_sky'].map((n) => [`${n}${n === 'land_sky' && maps === '_m' ? '' : maps}.webp`, 'image'])]) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as, href: `${base}world/${f}`, crossOrigin: 'anonymous' }));
}
const launch = (since: number): void => {
  const opening = new Opening(!flat && html.classList.contains('rolling'), base, since); if (flat) { plain(); return; }
  /* the code comes in right away, the heavy lifting waits until his name has landed */ void opening.moving.then(() => import('./world/world')); opening.calm.then(startWorld).then(() => { const id = location.hash.slice(1); if (!id) return; const go = (): void => { measure(); goTo(id, true); }; go(); /* things above can still grow while the page settles */ const y = scrollY; setTimeout(() => { if (Math.abs(scrollY - y) < 4) go(); }, 900); }).catch((e) => { console.error(e); plain(); });
};
// on a phone nothing starts until the note has been answered
if (html.classList.contains('noting')) {
  const ok = $('.phone-note button'), behind = [...rest_, $('.skip')]; for (const e of behind) e.inert = true; ok.focus({ preventScroll: true });
  ok.addEventListener('click', () => { try { sessionStorage.setItem('noted', '1'); } catch { /* it asks again next time */ } html.classList.remove('noting'); for (const e of behind) e.inert = false; launch(performance.now()); }, { once: true });
} else launch(0);

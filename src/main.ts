import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/martian-mono/wdth.css';
import './styles/main.css';
import { calls } from './page/calls';
import { EMAIL_TEXT, LINKS } from './config';
import { FLOORS_DOWN, RIDE, ROLES, type Role } from './page/floors';
import { memory } from './page/memory';
import { open, seal, tamper, type Sealed } from './page/seal';
import { CodeSlip, SLIPS, type Facts } from './page/slips';
import type { Attack, Focus, Stage } from './world/tower';
import type { Cue, World } from './world/world';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];
const html = document.documentElement, q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, base = import.meta.env.BASE_URL;
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const choose = (all: HTMLElement[], on: HTMLElement): void => { for (const b of all) b.setAttribute('aria-pressed', String(b === on)); };

const DAY = '#a3c4bc', NIGHT = '#1b2c33';
const FLOOR_ROOM: Record<string, string> = { phone: '#9dc0d8', door: '#eebfb6', api: '#a9d3c0', seal: '#9dc0d8', v: '#a9d3c0', evals: '#ecdaa8', queue: '#e8b9b4', db: '#ecdaa8', live: '#9dc0d8', cloud: '#c5d0d1', ship: '#a9d3c0' };

// ---------------------------------------------------------------- links and facts from the config
for (const a of $$<HTMLAnchorElement>('a[data-link]')) { const h = LINKS[a.dataset.link!]; if (!h) { a.hidden = true; continue; } a.href = h; if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } }
$('[data-email-text]').textContent = EMAIL_TEXT;
for (const b of $$('[data-copy]')) { let done = 0; b.addEventListener('click', async () => { const mail = b.dataset.copy === 'email', text = mail ? EMAIL_TEXT : b.dataset.copy!; try { await navigator.clipboard.writeText(text); } catch { getSelection()?.selectAllChildren(mail ? $('[data-email-text]') : b.previousElementSibling!); return; } b.classList.add('done'); $('[data-copied]').textContent = mail ? 'Email address copied' : 'Command copied'; clearTimeout(done); done = window.setTimeout(() => { b.classList.remove('done'); $('[data-copied]').textContent = ''; }, 1600); }); }

// ---------------------------------------------------------------- the visitor's message, really sealed
const DEFAULT = 'Chai at 6?'; let message = DEFAULT, sealed: Sealed | null = null, facts: Facts | null = null, world: World | null = null, slip: CodeSlip | null = null;
async function setMessage(m: string): Promise<void> {
  message = m; if (world) world.tower.message = m; if (!crypto.subtle) { for (const e of $$('.cipher, .tries')) e.hidden = true; return; }
  const operation = crypto.randomUUID(); sealed = await seal(m); $('[data-loot]').textContent = sealed.text; if (world) world.tower.cipher = sealed.text;
  const b64 = (x: Uint8Array): string => btoa(String.fromCharCode(...x)); facts = { message: m, operation, row: sealed.record, nonce: b64(sealed.nonce), body: b64(sealed.body.slice(0, -16)), tag: b64(sealed.body.slice(-16)) }; slip?.facts(facts);
}
for (const b of $$('[data-try]')) b.addEventListener('click', async () => {
  const out = $('.result'); if (!sealed) return; let r: string | null;
  if (b.dataset.try === 'bit') { const t = tamper(sealed); $('[data-loot]').textContent = t.text; r = await open(t); } else { $('[data-loot]').textContent = sealed.text; r = await open(sealed, b.dataset.try === 'row' ? crypto.randomUUID() : undefined); }
  out.classList.toggle('bad', r === null); out.textContent = r === null ? 'Verification failed. The text or row ID changed.' : `Original message · “${r}”`;
});

// ---------------------------------------------------------------- the parts: their labels, and who they matter to
type Lens = Role | 'all'; let lens: Lens = (['ai', 'backend', 'mobile', 'cloud'] as const).find((r) => r === q.get('role')) ?? 'all', hover: Focus | null = null;
const list = $('.labels'), labels = FLOORS_DOWN.map((f) => { const li = el('li'), b = el('button', '', f.name) as HTMLButtonElement; b.type = 'button'; li.append(b); list.append(li); b.addEventListener('click', () => openSpec(f.id, b)); for (const [on, id] of [['pointerenter', f.id], ['focus', f.id], ['pointerleave', null], ['blur', null]] as const) b.addEventListener(on, () => { hover = id; }); return { f, li, b }; });
const wanted = (roles: Role[]): boolean => lens === 'all' || roles.includes(lens);
function setLens(l: Lens, tell = true): void {
  lens = l; for (const b of $$('[data-role]')) b.setAttribute('aria-pressed', String(b.dataset.role === l)); for (const { f, li } of labels) li.classList.toggle('dim', !wanted(f.roles));
  $('[data-role-title]').textContent = ROLES[l].title; $('.stackline').textContent = ROLES[l].stack; if (!tell) return; const u = new URL(location.href); if (l === 'all') u.searchParams.delete('role'); else u.searchParams.set('role', l); history.replaceState(null, '', u);
}
for (const b of $$('[data-role]')) b.addEventListener('click', () => setLens(b.dataset.role as Lens)); setLens(lens, false);

// ---------------------------------------------------------------- the sheet for one part
const spec = $('.spec'); let openId: Focus | null = null, from: HTMLElement | null = null, slipAt = 0;
function fillSpec(id: Focus): void {
  const f = FLOORS_DOWN.find((x) => x.id === id)!; openId = id; $('#spec-h').textContent = f.title; const dl = $('dl', spec); dl.replaceChildren(...([['Problem', f.problem], ['My approach', f.decision], ['Trade-off', f.tradeoff], ['Result', f.result]] as const).flatMap(([t, d]) => { const w = el('div'); w.append(el('dt', '', t), el('dd', '', d)); return [w]; }));
  $('.tools', spec).textContent = f.stack; const see = $('.see', spec), box = $('.slip-box', spec); box.replaceChildren(); slip = null; see.hidden = !f.code; spec.classList.remove('coding'); see.setAttribute('aria-expanded', 'false'); see.textContent = 'See code excerpt';
  if (f.code) { const s = el('div', 'slip'); box.append(s); slip = new CodeSlip(s, SLIPS[f.code]); if (facts) slip.facts(facts); slip.at(calm ? 1 : 0); } $('.spec-in').scrollTop = 0; const tour = tourOf(); $<HTMLButtonElement>('[data-spec="up"]').disabled = tour[0] === id; $<HTMLButtonElement>('[data-spec="down"]').disabled = tour[tour.length - 1] === id;
}
/** The parts Up and Down walk through: the ones for the role that was picked, plus the one that's open. */
const tourOf = (): Focus[] => FLOORS_DOWN.filter((f) => wanted(f.roles) || f.id === openId).map((f) => f.id), rest_ = [$('main'), $('.top'), $('.thread')];
function openSpec(id: Focus, by: HTMLElement | null = null): void { from = by; stopRide(); fillSpec(id); spec.hidden = false; void spec.offsetWidth; html.classList.add('open'); for (const e of rest_) e.inert = true; $('#spec-h').focus({ preventScroll: true }); }
function closeSpec(): void { if (!openId) return; openId = null; html.classList.remove('open'); for (const e of rest_) e.inert = false; setTimeout(() => { if (!openId) spec.hidden = true; }, calm ? 0 : 230); from?.focus({ preventScroll: true }); }
const stepSpec = (d: number): void => { const t = tourOf(), i = t.indexOf(openId!) + d; if (t[i]) fillSpec(t[i]); };
for (const b of $$('[data-spec]')) b.addEventListener('click', () => { if (b.dataset.spec === 'close') closeSpec(); else stepSpec(b.dataset.spec === 'up' ? -1 : 1); });
$('.see', spec).addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement, on = spec.classList.toggle('coding'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Hide excerpt' : 'See code excerpt'; slipAt = 0; if (on) $('.slip-box').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
for (const b of $$('[data-open]')) b.addEventListener('click', () => openSpec(b.dataset.open as Focus, b));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSpec(); stopRide(); } if (!openId) return; if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); stepSpec(e.key === 'ArrowUp' ? -1 : 1); }
  if (e.key === 'Tab') { const all = $$('button', spec).filter((b) => b.offsetParent && !(b as HTMLButtonElement).disabled), first = all[0], last = all[all.length - 1], now = document.activeElement; if (e.shiftKey && (now === first || now === $('#spec-h'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); } }
});

// ---------------------------------------------------------------- where we are on the page
const chapters = $$('[data-ch]').map((e) => ({ el: e, id: e.dataset.ch!, top: 0, h: 1, words: 0.45 })), solids = $$('.took'), top_ = $('.top'); type Chapter = (typeof chapters)[number]; let vh = innerHeight, heroEnd = 0;
/** How much of the screen the words take up, from the bottom. On a phone the machine keeps clear of that. */
const wordsOf = (c: Chapter): void => { const b = c.el.querySelector<HTMLElement>('.panel, .map-words, .end-in'); if (!b) return; const kids = [...b.children].filter((k) => (k as HTMLElement).offsetParent), last = c.id === 'tower' ? $('.labels') : kids[kids.length - 1]; if (kids.length) c.words = clamp((last.getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top + 14) / vh, 0.3, 0.86); };
const measure = (): void => { vh = innerHeight; heroEnd = ($('.seek').getBoundingClientRect().bottom + scrollY) / vh; for (const c of chapters) { const r = c.el.getBoundingClientRect(); c.top = r.top + scrollY; c.h = r.height; wordsOf(c); } placeThread(); };
const chapterAt = (y: number): Chapter => { let c = chapters[0]; for (const x of chapters) if (y >= x.top - vh * 0.5) c = x; return c; };
/** How far through a section we are, from the moment it arrives to the moment it leaves. */
const through = (c: Chapter, y: number): number => clamp((y - c.top + vh * 0.5) / Math.max(1, c.h));
/** Is one of the solid pages covering the middle of the screen? */
const covering = (at: number): HTMLElement | null => solids.find((s) => { const r = s.getBoundingClientRect(); return r.top < at && r.bottom > at; }) ?? null;

// ---------------------------------------------------------------- the thread: the message, rolling down the side of the page
const STOPS: Array<[string, string]> = [['top', 'Start'], ['tower', 'Inside Asweare'], ['front', 'App design'], ['api', 'API'], ['agent', 'AI agent'], ['data', 'Database'], ['live', 'Live updates'], ['tests', 'Release checks'], ['security', 'Failure tests'], ['aws', 'AWS'], ['app', 'The app'], ['meno', 'MENO'], ['contact', 'Contact']];
const thread = $('.thread'), bead = $('.thread i'), stops = STOPS.map(([id, name]) => { const li = el('li'), a = el('a', '', name) as HTMLAnchorElement; a.href = `#${id}`; li.append(a); $('ol', thread).append(li); return { id, li, y: 0, at: 0 }; }); let rollY = 0, rollV = 0;
function placeThread(): void { for (const s of stops) { const e = document.getElementById(s.id)!; s.y = s.id === 'top' ? 0 : e.getBoundingClientRect().top + scrollY; s.at = s.li.offsetTop + s.li.offsetHeight / 2; } }
function roll(dt: number): void {
  const y = scrollY; let i = 0; while (i < stops.length - 1 && y >= stops[i + 1].y - vh * 0.5) i++; const a = stops[i], b = stops[i + 1], k = b ? clamp((y - (i ? a.y - vh * 0.5 : 0)) / Math.max(1, b.y - vh * 0.5 - (i ? a.y - vh * 0.5 : 0))) : 0, want = a.at + (b ? (b.at - a.at) * k ** 3 : 0);
  rollV += ((want - rollY) * 160 - rollV * 21) * dt; rollY += rollV * dt; bead.style.transform = `translateY(${rollY.toFixed(1)}px)`; stops.forEach((s, j) => { if (j === i) s.li.firstElementChild!.setAttribute('aria-current', 'true'); else s.li.firstElementChild!.removeAttribute('aria-current'); });
}

// ---------------------------------------------------------------- the switches and buttons in each section
let sends = 1, way: 'a' | 'b' = 'b', grown = 1, awsPicked = false, pick = -1, changed = 0;
$('[data-again]').addEventListener('click', () => { sends++; $('[data-sends]').textContent = `${sends} requests`; world?.tower.repeat(); });
$('[data-ring]').addEventListener('click', () => world?.tower.ring(1.2));
const ways = $$('[data-way]'), saved = $('[data-saved]'); for (const b of ways) b.addEventListener('click', () => { way = b.dataset.way as 'a' | 'b'; choose(ways, b); if (world) { saved.textContent = '…'; world.tower.fork.send([way]); } else saved.textContent = way === 'a' ? '4 of 18' : '15 of 18'; });
const spoilSay = $('[data-spoil-say] span'); let spoilT = 0; $('[data-spoil]').addEventListener('click', () => { clearTimeout(spoilT); spoilSay.textContent = world ? 'Checking the build…' : 'Check failed. Release blocked.'; world?.tower.spoil(); });

const bills = $$<HTMLTableRowElement>('.receipt tr'), awsB = $$('[data-aws]'); let billRaf = 0;
/** The bill counts to its new amounts, and lines that are gone get crossed out. */
function bill(to: 0 | 1): void {
  choose(awsB, awsB[to]); cancelAnimationFrame(billRaf); const rows = bills.map((r) => ({ r, td: $('td', r), a: Number($('td', r).textContent!.slice(1)), b: Number(to ? r.dataset.now : r.dataset.was) })), t0 = performance.now(); for (const { r, b } of rows) r.classList.toggle('gone', b === 0);
  const f = (t: number): void => { const k = calm ? 1 : clamp((t - t0) / 800), e = 1 - (1 - k) ** 3; for (const { td, a, b } of rows) td.textContent = `$${Math.round(a + (b - a) * e)}`; if (k < 1) billRaf = requestAnimationFrame(f); }; billRaf = requestAnimationFrame(f);
}
awsB.forEach((b, i) => b.addEventListener('click', () => { awsPicked = true; grown = i ? 0 : 1; bill(i as 0 | 1); }));

void Promise.all([import('./data/schema.json')]).then(([s]) => { const C = ['#7c1f38', '#ff5416', '#1c6b52', '#c2407a', '#2f7fae', '#2b2f3a']; (s.default.groups as Array<[string, number]>).forEach(([name, n], i) => { const li = el('li'), b = el('button') as HTMLButtonElement; b.type = 'button'; b.style.setProperty('--c', C[i]); b.append(el('b', '', String(n)), ` ${name.toLowerCase().replace('ai agent', 'AI agent')}`); b.setAttribute('aria-pressed', 'false'); let stuck = false; b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick = i; }); b.addEventListener('pointerleave', () => { pick = $$('.groups button').findIndex((x) => x.getAttribute('aria-pressed') === 'true'); }); b.addEventListener('click', () => { stuck = b.getAttribute('aria-pressed') !== 'true'; for (const x of $$('.groups button')) x.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', String(stuck)); pick = stuck ? i : -1; }); li.append(b); $('.groups').append(li); }); measure(); });

// ---------------------------------------------------------------- parts of the page that don't need the machine
const lab = $('#lab'); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); memory(lab, calm).catch((x) => { console.error(x); $('.bench', lab).hidden = true; }); }, { rootMargin: '900px' }).observe(lab);
calls($('#calls'), calm);
const films = new IntersectionObserver((es) => { for (const e of es) { const v = e.target as HTMLVideoElement; if (e.isIntersecting && !calm) { v.preload = 'auto'; void v.play().catch(() => {}); } else v.pause(); } }, { rootMargin: '120px' }); for (const v of $$('video')) films.observe(v);

// ---------------------------------------------------------------- the machine
let chapter = chapters[0], riding = false, stopRide = (): void => {}, startRide = (): void => {};

async function startWorld(): Promise<void> {
  const [{ World }, { Sounds }, THREE, S, { AT }, L, { NOTES }] = await Promise.all([import('./world/world'), import('./world/sound'), import('three'), import('./page/shots'), import('./world/journey'), import('./world/light'), import('./world/notes')]);
  const low = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700, w = new World($<HTMLCanvasElement>('#room'), low, q.has('quality') ? Number(q.get('quality')) : null), m = w.tower, snd = new Sounds();
  const film = document.createElement('video'); Object.assign(film, { src: `${base}media/app/feed.mp4`, muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' }); const ft = new THREE.VideoTexture(film); ft.flipY = false; ft.colorSpace = THREE.SRGBColorSpace;
  await document.fonts.load('700 40px "Mona Sans Variable"'); await w.load(base, ft); world = w; m.message = message; m.cipher = sealed?.text ?? '';
  m.onSound = (s, p) => snd.play(s, p); m.onRoll = (v) => snd.roll(v); const sb = $('.sound'); sb.addEventListener('click', () => { const on = snd.toggle(); sb.textContent = on ? 'Sound: on' : 'Sound: off'; });
  const say = $('.say'); m.onSay = (t) => { say.textContent = !t || /[.?!”]$/.test(t) ? t : `${t}.`; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); };

  // --- the agent: his first way, then the fix, unless the reader picks one
  m.fork.onSend = (x) => { choose(ways, ways[x === 'a' ? 0 : 1]); saved.textContent = '…'; }; m.fork.onDone = (x) => { saved.textContent = x === 'a' ? '4 of 18' : '15 of 18'; }; let forked = false; for (const b of ways) b.addEventListener('click', () => { forked = true; });
  m.ship.onRefuse = () => { spoilSay.textContent = 'Check failed. Release blocked.'; spoilT = window.setTimeout(() => { spoilSay.textContent = 'Release checks passing.'; }, 6000); };
  // --- MENO: each press changes the code under another decision, then starts over
  const order = [3, 1, 0, 2], cs = $('[data-change-say] span'), cb = $('[data-change]'); cb.addEventListener('click', () => { if (changed === order.length) { changed = 0; m.notes.change(-1); cs.textContent = 'Four Asweare decisions still match their code.'; cb.textContent = 'Change the code'; return; } const n = NOTES[order[changed++]]; m.notes.change(NOTES.indexOf(n)); snd.play('refuse'); cs.textContent = `You changed ${n.code}. MENO flags the note for review.`; cb.textContent = changed === order.length ? 'Start over' : 'Change another'; });

  // --- the ride: one message, top to bottom and back up
  const ride = $('.ride'), rideName = $('.ride-name'), rideNote = $('.ride-note'); let rideStep = -1, rideEnd = 0;
  startRide = () => { closeSpec(); riding = true; rideStep = -1; rideEnd = 0; m.setMode('idle'); m.stage = S.stage({ mode: 'trip', want: 0.01 }); m.setMode('trip'); m.trip.jump(0.01); html.classList.add('riding'); };
  stopRide = () => { if (!riding) return; riding = false; html.classList.remove('riding'); };
  $('.ride-skip').addEventListener('click', () => stopRide()); let startY = 0; addEventListener('scroll', () => { if (riding && Math.abs(scrollY - startY) > 60) stopRide(); }, { passive: true });

  // --- the pointer: floors while the whole tower is in view, the glass on the phone, the bell and V
  const floorUnder = (e: PointerEvent | MouseEvent): Focus | null => { const p = w.under(e.clientX, e.clientY); if (!p || Math.abs(p.x) > 4.4) return null; const i = L.FLOOR_Y.findIndex((y, k) => p.y > y - 0.4 && p.y < (L.FLOOR_Y[k + 1] ?? 46) - 0.4); return i < 0 ? null : L.FLOORS[i] as Focus; };
  const bare = (t: EventTarget | null): boolean => !(t as HTMLElement).closest?.('a, button, input, p, h1, h2, h3, .took, .why, .receipt, .spec, .lens, .top');
  addEventListener('pointermove', (e) => {
    if (m.drop.held) { const p = w.onPhone(e.clientX, e.clientY, 0.9); if (p) m.drop.hold(p); return; } if (e.pointerType !== 'mouse') return; const free = bare(e.target) && !openId && !riding;
    if (chapter.id === 'tower' && !openId) { const f = free ? floorUnder(e) : hover; if (free) hover = f; html.classList.toggle('aim', !!f && free); } else html.classList.toggle('aim', free && chapter.id !== 'top' && !!w.pick(e.clientX, e.clientY)); html.classList.toggle('grab', free && chapter.id === 'front' && !!w.onPhone(e.clientX, e.clientY));
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (chapter.id !== 'front' || openId || riding || e.button || !bare(e.target)) return; const p = w.onPhone(e.clientX, e.clientY); if (!p) return; m.drop.hold(p); html.classList.add('grabbing'); getSelection()?.removeAllRanges(); });
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, () => { if (m.drop.held) { m.drop.release(); html.classList.remove('grabbing'); } }); addEventListener('touchmove', (e) => { if (m.drop.held) e.preventDefault(); }, { passive: false });
  addEventListener('click', (e) => { if (!bare(e.target) || openId || riding || covering(e.clientY)) return; if (chapter.id === 'tower') { const f = floorUnder(e); if (f) openSpec(f, labels.find((l) => l.f.id === f)?.b ?? null); return; } const hit = w.pick(e.clientX, e.clientY); if (hit) m.poke(hit); });

  const spot = new THREE.Vector3(); let attack: Attack | null = null, broke = false, since = 0; const glowOf = (): number[] => L.FLOORS.map((id) => { const f = FLOORS_DOWN.find((x) => x.id === id); if (id === 'meno') return lens === 'all' || lens === 'ai' ? 0.9 : 0.12; return hover ? (hover === id ? 1.7 : wanted(f!.roles) ? 0.55 : 0.08) : wanted(f!.roles) ? 1.05 : 0.06; });
  const labelY = L.FLOORS.slice(0, 11).map((_, i) => L.FLOOR_Y[i] + Math.min(L.FLOOR_H[i], 4.5) / 2);
  const placeLabels = (): void => { const wide = innerWidth > 860 && innerWidth > innerHeight; list.classList.toggle('pinned', wide); if (!wide) return; for (const { f, li } of labels) { const p = w.toPage(spot.set(-3.95, labelY[L.FLOORS.indexOf(f.id)], 1.6)); li.style.transform = `translate(${(p.x - 14).toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-100%, -50%)`; } };

  const cue = (dt: number): void => {
    const y = scrollY, asp = innerWidth / innerHeight, tall = asp < 1, was = chapter; chapter = chapterAt(y); const ch = chapter.id, k = through(chapter, y), act = S.ACTS[ch]; if (chapter !== was) { since = 0; if (ch !== 'data') pick = -1; } since += dt; roll(dt);
    let shot: Cue['shot'] = S.HERO, st: Stage = S.stage({}), room = act?.room ?? DAY, night = 0, quick = 3.4, up = clamp(chapter.words * 0.46, 0.12, 0.34), side = 0, right = 0;
    if (ch === 'top') up = tall ? -0.25 - Math.max(0, heroEnd - 0.47) - Math.max(0, asp - 0.5) * 0.3 : -0.24;
    if (ch === 'tower') { shot = tall ? S.MAP_TALL : S.MAP; st = S.stage({ glow: glowOf() }); night = 1; if (tall) { up = clamp(chapter.words * 0.5, 0.16, 0.3); side = 1; } }
    if (act) { const [a, b] = tall && act.tall ? act.tall : [act.a, act.b], e = clamp((k - 0.12) / 0.76); shot = S.between(a, b, e * e * (3 - 2 * e)); st = S.stage(act.stage(k)); st.pick = pick; if (act.words === 'right') right = 1; else side = 1;
      if (ch === 'agent' && !forked && since > 0.9 && !m.fork.busy) { forked = true; m.fork.send(['a', 'b']); }
      if (ch === 'aws') { if (!awsPicked) { const g = k < 0.52 ? 1 : 0; if (g !== grown) { grown = g; bill(g ? 0 : 1); } } fold += ((grown ? 0 : 1) - fold) * Math.min(1, dt * 1.5); st.cloud = { up: 1, load: grown ? 1 : 0, gone: fold }; } }
    if (ch === 'security') { shot = attack ? S.ATTACKS[attack] : S.ATTACKS.server; st = S.stage({ mode: 'break' }); room = NIGHT; night = 1; side = 0.9; up = tall ? -0.03 : 0.02; }
    if (ch === 'tower') room = NIGHT; if (ch === 'contact') { shot = S.END; up = 0.3; if (tall) { up = 0.4; side = 1; } }
    if (openId) { shot = S.FOCUS[openId]; st = S.stage({ focus: openId, share: 15 / 18 }); room = FLOOR_ROOM[openId]; night = 0; side = 0; right = 0; up = 0.24; quick = 3.4; slipAt += dt; slip?.at(clamp((slipAt % 9) / 7)); }
    if (riding) {
      const t = m.trip.t; if (!rideEnd) startY = y; st = S.stage({ mode: 'trip', want: Math.min(AT.end, t + 1.75) }); shot = S.chase(m.ahead(Math.min(t + 0.42, AT.arrive), spot), t); night = 0; side = 1; right = 0; quick = 6; up = 0.12; const i = RIDE.findIndex(([until]) => t < until); room = RIDE[i][3];
      if (i !== rideStep) { rideStep = i; ride.classList.remove('new'); void ride.offsetWidth; rideName.textContent = RIDE[i][1]; rideNote.textContent = RIDE[i][2]; ride.classList.add('new'); } if (t > AT.arrive + 0.6 && (rideEnd += dt) > 2.6) stopRide();
    }
    w.cue = { stage: st, shot: S.fit(shot, asp, up), room, night, quick }; w.post.side = side; w.post.right = right; w.post.tall = tall; w.post.edge = tall ? clamp(chapter.words + 0.045) : ch === 'security' ? 0.27 : ch === 'agent' && !openId ? 0.36 : 0.4;
    if (ch !== 'security') { broke = false; if (attack) stopAttack(); } else if (!broke && since > 0.7) { broke = true; startAttack('flood'); }
    html.classList.toggle('night', night === 1 && !riding); html.classList.toggle('broken', ch === 'security' && !openId && !riding); html.classList.toggle('mapped', ch === 'tower' && !openId && !riding); if (ch === 'tower' && !openId) placeLabels();
    const filming = openId === 'phone' || (ch === 'front' && !openId); if (filming === film.paused) { if (filming) void film.play().catch(() => {}); else film.pause(); }
  }; let fold = 0;

  const buttons = $$('[data-attack]');
  function startAttack(a: Attack): void { attack = a; for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.attack === a)); for (const d of $$('[data-why]')) d.classList.toggle('on', d.dataset.why === a); $('.result').textContent = ''; m.attack(a); }
  function stopAttack(): void { attack = null; m.stop(); say.textContent = ''; for (const b of buttons) b.setAttribute('aria-pressed', 'false'); for (const d of $$('[data-why]')) d.classList.remove('on'); }
  for (const b of buttons) b.addEventListener('click', () => { broke = true; startAttack(b.dataset.attack as Attack); if (innerWidth < 861) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });

  w.onLost = () => { world = null; stopRide(); closeSpec(); for (const s of $$('.unread')) s.classList.remove('unread'); html.classList.remove('lit', 'night', 'broken', 'mapped'); plain(); }; measure(); w.onFrame = cue; cue(1); let tint = ''; const meta = $<HTMLMetaElement>('meta[name="theme-color"]');
  setInterval(() => { const s = covering(vh / 2), act = S.ACTS[chapter.id], c = s ? (s === lab ? '#efb9ba' : '#dfe4df') : openId || riding ? w.cue.room : html.classList.contains('night') ? '#000407' : act?.edge ?? '#92b5aa'; if (c !== tint) { tint = c; meta.content = c; html.style.backgroundColor = c; html.style.setProperty('--room', act?.room ?? DAY); } }, 250);
  // the machine rests while something solid is in front of it
  const rest = (): void => { const hid = solids.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; }); if (!openId && (hid || document.hidden)) w.stop(); else { if (!w.running) w.jump = true; w.start(); } };
  addEventListener('scroll', rest, { passive: true }); document.addEventListener('visibilitychange', rest);
  // the lights come on from the ground up, and the camera rises with them
  if (scrollY < 40 && html.classList.contains('waking')) { let t = 0; const c = w.onFrame; w.onFrame = (dt) => { t += dt; c(dt); /* the words turn dark as the room turns light */ if (t > 1.88) html.classList.remove('waking'); if (t > 2.5 || chapter !== chapters[0]) { w.onFrame = c; html.classList.remove('waking'); return; } const go = t >= 1.0; w.cue = { ...w.cue, night: t < 1.75 ? 1 : 0, room: t < 1.75 ? '#16262c' : DAY, quick: 2.5, shot: go ? w.cue.shot : S.fit(S.INTRO, innerWidth / innerHeight, -0.2) }; }; m.powerOn(); } else html.classList.remove('waking');
  // the words of a section wait until it's really on screen, then settle in one after another. Anything reached by keyboard shows at once
  { const boxes = '.panel, .map-words, .break-head, .end-in', seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.remove('unread'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -38% 0px' }); for (const s of $$('.act, .map, .break, .end')) { for (const box of $$(boxes, s)) [...box.children].forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(Math.min(i, 8)))); if (s.getBoundingClientRect().top > innerHeight * 0.62) { s.classList.add('unread'); s.addEventListener('focusin', () => s.classList.remove('unread'), { once: true }); seen.observe(s); } } }
  rest(); requestAnimationFrame(() => requestAnimationFrame(() => { html.classList.add('lit'); performance.mark('lit'); })); addEventListener('resize', () => w.size());
  if (import.meta.env.DEV || q.has('debug')) Object.assign(window, { world: w, acts: S.ACTS, startAttack, openSpec, closeSpec, startRide: () => startRide(), chapters });
}

// ---------------------------------------------------------------- moving around
/** Where a section is best read: once it has arrived and pinned. */
const goTo = (id: string): void => { const c = chapters.find((x) => x.id === id), e = document.getElementById(id); if (!e) return; const top = c ? (c === chapters[0] ? 0 : c.top + Math.max(0, c.h - vh) * 0.42) : e.getBoundingClientRect().top + scrollY; scrollTo({ top, behavior: Math.abs(top - scrollY) > vh * 5 || calm ? 'auto' : 'smooth' }); };
for (const a of $$<HTMLAnchorElement>('a[href^="#"]')) if (!a.classList.contains('skip')) a.addEventListener('click', (e) => { e.preventDefault(); goTo(a.getAttribute('href')!.slice(1)); });
/** The message goes on to the end of the page, where it can be sent to a person. */
const carry = (): void => { const p = $('.carry'); p.hidden = message === DEFAULT; $('b', p).textContent = message; $<HTMLAnchorElement>('a', p).href = `${LINKS.email}?subject=${encodeURIComponent('From your portfolio')}&body=${encodeURIComponent(message)}`; };
const menu = $('.menu'), openMenu = (on: boolean): void => { top_.classList.toggle('listed', on); menu.setAttribute('aria-expanded', String(on)); menu.textContent = on ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => openMenu(!top_.classList.contains('listed'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && top_.classList.contains('listed')) { openMenu(false); menu.focus(); } }); addEventListener('click', (e) => { const t = e.target as HTMLElement; if (!t.closest('.top') || t.closest('.secs a')) openMenu(false); });
$<HTMLFormElement>('.send').addEventListener('submit', (e) => { e.preventDefault(); void setMessage($<HTMLInputElement>('#msg').value.trim() || DEFAULT); $('#msg').blur(); carry(); if (world) { scrollTo({ top: 0 }); startRide(); } else goTo('tower'); });
$('#msg').addEventListener('input', (e) => { if (world) world.tower.message = (e.target as HTMLInputElement).value || DEFAULT; });
let lastY = 0; const header = (): void => { const y = scrollY, s = covering(40); top_.classList.toggle('solid', !!s); top_.style.setProperty('--under', s === lab ? 'var(--rose)' : 'var(--page)'); top_.classList.toggle('over', y > innerHeight * 0.9); if (Math.abs(y - lastY) > 40) openMenu(false); top_.classList.toggle('away', y > lastY && y > innerHeight * 0.5); lastY = y; thread.classList.toggle('paper', !!covering(vh / 2)); };
addEventListener('scroll', header, { passive: true }); header();
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(measure, 120); }); new ResizeObserver(() => measure()).observe(document.body); measure();
// while the machine rests, the thread keeps its own time
let last = performance.now(); const idle = (t: number): void => { const dt = Math.min(0.03, (t - last) / 1000); last = t; if (!world?.running) roll(dt); requestAnimationFrame(idle); }; requestAnimationFrame(idle);

void setMessage(DEFAULT);
const gl = ((): boolean => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const plain = (): void => { html.classList.remove('waking'); html.classList.add('still'); measure(); const room = $('.room'); let shown = ''; const turn = (): void => { const n = chapterAt(scrollY).id; if (n === shown) return; shown = n; const i = new Image(), src = `${base}media/still/${n}.webp`; i.onload = () => { if (shown === n) room.style.backgroundImage = `url("${src}")`; }; i.src = src; }; addEventListener('scroll', turn, { passive: true }); turn(); };
if (calm || !gl || q.has('still')) plain(); else startWorld().then(() => { if (location.hash.length > 1) goTo(location.hash.slice(1)); }).catch((e) => { console.error(e); plain(); });

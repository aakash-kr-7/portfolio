import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/martian-mono/wdth.css';
import './styles/main.css';
import { calls } from './page/calls';
import { EMAIL_TEXT, LINKS, RELEASE } from './config';
import { FLOORS_DOWN, RIDE, ROLES, type Role } from './page/floors';
import { fold } from './page/fold';
import { ForkPage } from './page/fork';
import { open, seal, tamper, type Sealed } from './page/seal';
import { CodeSlip, SLIPS, type Facts } from './page/slips';
import { stale } from './page/stale';
import type { Attack, Focus, Stage } from './world/tower';
import type { Cue, World } from './world/world';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];
const html = document.documentElement, q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, base = import.meta.env.BASE_URL;
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** The room's colour in each chapter: hero, the tower, four deep dives, the break-in, MENO, the end. */
/** What the machine's picture comes to at its right edge in each chapter, so the strip under the scrollbar carries on from it. */
const EDGES = ['#92b5aa', '#000407', '#657773', '#dcada5', '#567787', '#97c1ae', '#010508', '#b88e8d', '#7d9f95'];
const ROOMS = ['#a3c4bc', '#1b2c33', '#b9d3de', '#eebfb6', '#9dc0d8', '#a9d3c0', '#1b2c33', '#efb9ba', '#a3c4bc'];
const FLOOR_ROOM: Record<string, string> = { phone: '#a3c4bc', door: '#eebfb6', api: '#a9d3c0', seal: '#9dc0d8', v: '#a9d3c0', evals: '#ecdaa8', queue: '#e8b9b4', db: '#e8b9b4', live: '#9dc0d8', cloud: '#c5d0d1', ship: '#a9d3c0' };

// ---------------------------------------------------------------- links and facts from the config
for (const a of $$<HTMLAnchorElement>('a[data-link]')) { const h = LINKS[a.dataset.link!]; if (!h) { a.hidden = true; continue; } a.href = h; if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } }
$('[data-email-text]').textContent = EMAIL_TEXT; $('[data-version]').textContent = RELEASE;
/** For everybody whose browser has no mail app behind it. */
let copied = 0; $('.copier').addEventListener('click', async (e) => { const b = e.currentTarget as HTMLElement; try { await navigator.clipboard.writeText(EMAIL_TEXT); } catch { getSelection()?.selectAllChildren($('[data-email-text]')); return; } b.classList.add('done'); $('[data-copied]').textContent = 'Email address copied'; clearTimeout(copied); copied = window.setTimeout(() => { b.classList.remove('done'); $('[data-copied]').textContent = ''; }, 1600); });

// ---------------------------------------------------------------- the visitor's message, really sealed
const DEFAULT = 'hey, does this actually work?'; let message = DEFAULT, sealed: Sealed | null = null, facts: Facts | null = null, world: World | null = null, slip: CodeSlip | null = null;
async function setMessage(m: string): Promise<void> {
  message = m; if (world) world.tower.message = m; if (!crypto.subtle) { for (const e of $$('.cipher, .tries')) e.hidden = true; return; }
  const operation = crypto.randomUUID(); sealed = await seal(m); $('[data-loot]').textContent = sealed.text; if (world) world.tower.cipher = sealed.text;
  const b64 = (x: Uint8Array): string => btoa(String.fromCharCode(...x)); facts = { message: m, operation, row: sealed.record, nonce: b64(sealed.nonce), body: b64(sealed.body.slice(0, -16)), tag: b64(sealed.body.slice(-16)) }; slip?.facts(facts);
}
for (const b of $$('[data-try]')) b.addEventListener('click', async () => {
  const out = $('.result'); if (!sealed) return; let r: string | null;
  if (b.dataset.try === 'bit') { const t = tamper(sealed); $('[data-loot]').textContent = t.text; r = await open(t); } else { $('[data-loot]').textContent = sealed.text; r = await open(sealed, b.dataset.try === 'row' ? crypto.randomUUID() : undefined); }
  out.classList.toggle('bad', r === null); out.textContent = r === null ? 'It won’t open. The authentication tag no longer matches.' : `“${r}”`;
});

// ---------------------------------------------------------------- the floors: their labels, and who they matter to
type Lens = Role | 'all'; let lens: Lens = (['ai', 'backend', 'mobile', 'cloud'] as const).find((r) => r === q.get('role')) ?? 'all', hover: Focus | null = null;
const list = $('.labels'), labels = FLOORS_DOWN.map((f) => { const li = el('li'), b = el('button', '', f.name) as HTMLButtonElement; b.type = 'button'; li.append(b); list.append(li); b.addEventListener('click', () => openSpec(f.id, b)); for (const [on, id] of [['pointerenter', f.id], ['focus', f.id], ['pointerleave', null], ['blur', null]] as const) b.addEventListener(on, () => { hover = id; }); return { f, li, b }; });
const wanted = (roles: Role[]): boolean => lens === 'all' || roles.includes(lens);
function setLens(l: Lens, tell = true): void {
  lens = l; for (const b of $$('[data-role]')) b.setAttribute('aria-pressed', String(b.dataset.role === l)); for (const { f, li } of labels) li.classList.toggle('dim', !wanted(f.roles));
  $('[data-role-title]').textContent = ROLES[l].title; $('.stackline').textContent = ROLES[l].stack; if (!tell) return; const u = new URL(location.href); if (l === 'all') u.searchParams.delete('role'); else u.searchParams.set('role', l); history.replaceState(null, '', u);
}
for (const b of $$('[data-role]')) b.addEventListener('click', () => setLens(b.dataset.role as Lens)); setLens(lens, false);

// ---------------------------------------------------------------- the spec sheet for one floor
const spec = $('.spec'); let openId: Focus | null = null, from: HTMLElement | null = null, slipAt = 0;
function fillSpec(id: Focus): void {
  const f = FLOORS_DOWN.find((x) => x.id === id)!; openId = id; $('#spec-h').textContent = f.title; const dl = $('dl', spec); dl.replaceChildren(...([['Problem', f.problem], ['Decision', f.decision], ['Trade-off', f.tradeoff], ['Result', f.result]] as const).flatMap(([t, d]) => { const w = el('div'); w.append(el('dt', '', t), el('dd', '', d)); return [w]; }));
  $('.tools', spec).textContent = f.stack; const see = $('.see', spec), box = $('.slip-box', spec); box.replaceChildren(); slip = null; see.hidden = !f.code; spec.classList.remove('coding'); see.setAttribute('aria-expanded', 'false'); see.textContent = 'Read the code';
  if (f.code) { const s = el('div', 'slip'); box.append(s); slip = new CodeSlip(s, SLIPS[f.code]); if (facts) slip.facts(facts); slip.at(calm ? 1 : 0); } $('.spec-in').scrollTop = 0; const tour = tourOf(); $<HTMLButtonElement>('[data-spec="up"]').disabled = tour[0] === id; $<HTMLButtonElement>('[data-spec="down"]').disabled = tour[tour.length - 1] === id;
}
/** The floors Up and Down walk through: the ones for the role that was picked, plus the one that's open. */
const tourOf = (): Focus[] => FLOORS_DOWN.filter((f) => wanted(f.roles) || f.id === openId).map((f) => f.id);
function openSpec(id: Focus, by: HTMLElement | null = null): void { from = by; stopRide(); fillSpec(id); spec.hidden = false; void spec.offsetWidth; html.classList.add('open'); $('main').inert = true; $('.top').inert = true; $('#spec-h').focus({ preventScroll: true }); }
function closeSpec(): void { if (!openId) return; openId = null; html.classList.remove('open'); $('main').inert = false; $('.top').inert = false; setTimeout(() => { if (!openId) spec.hidden = true; }, calm ? 0 : 230); from?.focus({ preventScroll: true }); }
const stepSpec = (d: number): void => { const t = tourOf(), i = t.indexOf(openId!) + d; if (t[i]) fillSpec(t[i]); };
for (const b of $$('[data-spec]')) b.addEventListener('click', () => { if (b.dataset.spec === 'close') closeSpec(); else stepSpec(b.dataset.spec === 'up' ? -1 : 1); });
$('.see', spec).addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement, on = spec.classList.toggle('coding'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? 'Hide the code' : 'Read the code'; slipAt = 0; if (on) $('.slip-box').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
for (const b of $$('[data-open]')) b.addEventListener('click', () => openSpec(b.dataset.open as Focus, b));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSpec(); stopRide(); } if (!openId) return; if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); stepSpec(e.key === 'ArrowUp' ? -1 : 1); }
  if (e.key === 'Tab') { const all = $$('button', spec).filter((b) => b.offsetParent && !(b as HTMLButtonElement).disabled), first = all[0], last = all[all.length - 1], now = document.activeElement; if (e.shiftKey && (now === first || now === $('#spec-h'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); } }
});

// ---------------------------------------------------------------- where we are on the page
const chapters = $$('[data-ch]').map((e) => ({ el: e, n: Number(e.dataset.ch), top: 0, h: 1, steps: Number(e.dataset.steps ?? 1), beats: $$('.beats li', e), step: -1 })), took = $('.took'), top_ = $('.top'); let vh = innerHeight, heroEnd = 0; const words: Record<number, number> = {};
/** How much of the screen the words of a chapter take up, from the bottom. The machine keeps clear of that on a phone. */
const wordsOf = (c: (typeof chapters)[number]): void => { const a = c.el.querySelector('.panel h2, .meno-in h2, .end-in, .map-words'), b = c.el.querySelector('.panel .foot, .meno-in > .links, .labels') ?? a; if (a && b) words[c.n] = clamp((b.getBoundingClientRect().bottom - a.getBoundingClientRect().top + 14) / vh, 0.3, 0.86); if (c.n === 2 && innerWidth < innerHeight) words[2] = 0.45; };
const measure = (): void => { vh = innerHeight; heroEnd = ($('.seek').getBoundingClientRect().bottom + scrollY) / vh; for (const c of chapters) { const r = c.el.getBoundingClientRect(); c.top = r.top + scrollY; c.h = r.height; wordsOf(c); } };
// a step with more to say pushes its heading up, so the edge of the machine has to move with it
for (const c of chapters) { const b = c.el.querySelector('.beats, .floors4'); if (b) new ResizeObserver(() => wordsOf(c)).observe(b); }
const chapterAt = (y: number): (typeof chapters)[number] => { let c = chapters[0]; for (const x of chapters) if (y >= x.top - vh * 0.45) c = x; return c; };
/** Which step of a deep dive the reader is on. */
const stepAt = (c: (typeof chapters)[number], y: number): number => Math.min(c.steps - 1, Math.floor(clamp((y - c.top + vh * 0.12) / Math.max(1, c.h - vh), 0, 0.999) * c.steps));
function showStep(c: (typeof chapters)[number], n: number): void { if (c.step === n) return; c.step = n; c.beats.forEach((l, i) => l.classList.toggle('on', i === n)); viz(c.n, n); }
for (const c of chapters) c.beats.forEach((l, i) => { const h = $('h3', l), b = el('button', '', h.textContent!) as HTMLButtonElement; b.type = 'button'; h.replaceChildren(b); b.addEventListener('click', () => scrollTo({ top: c.top + (c.h - vh) * (i + 0.4) / c.steps, behavior: calm ? 'auto' : 'smooth' })); });

// ---------------------------------------------------------------- the small instruments under each story
let mem = 97, memWant = 97, sent = 0, sentWant = 0, sends = 1;
function viz(ch: number, n: number): void {
  if (ch === 3) { memWant = [560, 896, 97, 97][n]; sentWant = [40, 70, 70, 200][n]; if (n === 0) { mem = 97; sent = 0; } if (n === 3) sent = 0; $('.mem').classList.toggle('dead', n === 1); }
  if (ch === 4) { $('[data-tasks]').textContent = ['2 tasks', '4 tasks', '1 host', '2 to 4 tasks'][n]; $('[data-tasks-note]').textContent = ['behind a load balancer', 'under load', 'carrying today’s traffic', 'when traffic needs them'][n]; }
}
/** Quick at first, then steady, so a counter really gets to the number the words give. */
const near = (v: number, want: number, k: number, least: number): number => { const d = want - v, s = Math.max(Math.abs(d) * (1 - Math.exp(-k)), least); return Math.abs(d) <= s ? want : v + Math.sign(d) * s; };
const tickViz = (dt: number): void => { if (chapter.n !== 3) return; mem = near(mem, memWant, dt * 1.6, dt * 60); sent = near(sent, sentWant, dt * 1.4, dt * 14); $('[data-mem]').textContent = `${Math.round(mem)} MiB`; $('[data-sent]').textContent = `${Math.round(sent)} uploads`; $('.mem i').style.transform = `scaleX(${clamp(mem / 896)})`; };
$('[data-again]').addEventListener('click', () => { sends++; $('[data-sends]').textContent = `${sends} requests`; });

// ---------------------------------------------------------------- a decision he made, which the reader gets to make first
const fork = new ForkPage($('#agent'));

// ---------------------------------------------------------------- parts of the page that don't need the machine
const lab = $('#stale'); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); stale(lab, calm).catch((x) => { console.error(x); lab.hidden = true; }); }, { rootMargin: '900px' }).observe(lab);
calls($('#calls'), calm);
const sheet = $('.c-fold'); let folder: Awaited<ReturnType<typeof fold>> = null;
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); void fold($('.sheet'), base).then((f) => { folder = f; if (!f) { sheet.hidden = true; return; } folder!.to(calm ? 0.13 : 0); foldNow(); }); }, { rootMargin: '600px' }).observe(sheet);
const foldNow = (): void => { if (!folder || calm) return; const r = sheet.getBoundingClientRect(); folder.to(0.66 * clamp((vh * 0.82 - r.top) / (vh * 0.75))); }; addEventListener('scroll', foldNow, { passive: true });
const films = new IntersectionObserver((es) => { for (const e of es) { const v = e.target as HTMLVideoElement; if (e.isIntersecting && !calm) { v.preload = 'auto'; void v.play().catch(() => {}); } else v.pause(); } }, { rootMargin: '120px' }); for (const v of $$('video')) films.observe(v);
const PADS: Array<[string, string]> = [['done', 'Done'], ['stamp', 'Stamped'], ['v_pop', 'V says hi'], ['together', 'Together'], ['proud', 'Proud of you'], ['reminder', 'Reminder']], buffers: Record<string, Promise<AudioBuffer>> = {}; let ac: AudioContext | null = null;
for (const [f, n] of PADS) {
  const b = el('button', '', n) as HTMLButtonElement; b.type = 'button'; $('.pads').append(b);
  const hit = (): void => { ac ??= new AudioContext(); void ac.resume(); const c = ac; (buffers[f] ??= fetch(`${base}media/sounds/${f}.mp3`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a))).then((x) => { const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 3; s.buffer = x; s.connect(g).connect(c.destination); s.start(); b.classList.add('hit'); s.onended = () => b.classList.remove('hit'); }).catch(() => {}); };
  b.addEventListener('pointerdown', hit); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') hit(); });
}

// ---------------------------------------------------------------- the machine
let chapter = chapters[0], riding = false, stopRide = (): void => {}, startRide = (): void => {}, meno: Focus | null = null;
for (const b of $$('[data-meno]')) b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; meno = on ? b.dataset.meno as Focus : null; for (const x of $$('[data-meno]')) x.setAttribute('aria-pressed', String(on && x === b)); });

async function startWorld(): Promise<void> {
  const [{ World }, { Sounds }, THREE, S, { AT }, L] = await Promise.all([import('./world/world'), import('./world/sound'), import('three'), import('./page/shots'), import('./world/journey'), import('./world/light')]);
  const low = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700, w = new World($<HTMLCanvasElement>('#room'), low, q.has('quality') ? Number(q.get('quality')) : null), m = w.tower, snd = new Sounds();
  const film = document.createElement('video'); Object.assign(film, { src: `${base}media/app/feed.mp4`, muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' }); const ft = new THREE.VideoTexture(film); ft.flipY = false; ft.colorSpace = THREE.SRGBColorSpace;
  await w.load(base, ft); world = w; m.message = message; m.cipher = sealed?.text ?? ''; fork.attach(m.fork);
  m.onSound = (s, p) => snd.play(s, p); m.onRoll = (v) => snd.roll(v); const sb = $('.sound'); sb.addEventListener('click', () => { const on = snd.toggle(); sb.textContent = on ? 'Sound: on' : 'Sound: off'; });
  const say = $('.say'); m.onSay = (t) => { say.textContent = !t || /[.?!”]$/.test(t) ? t : `${t}.`; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); };

  // --- the ride: one message, top to bottom and back up
  const ride = $('.ride'), rideName = $('.ride-name'), rideNote = $('.ride-note'); let rideStep = -1, rideEnd = 0;
  startRide = () => { closeSpec(); riding = true; rideStep = -1; rideEnd = 0; m.setMode('idle'); m.stage = S.stage({ mode: 'trip', want: 0.01 }); m.setMode('trip'); m.trip.jump(0.01); html.classList.add('riding'); };
  stopRide = () => { if (!riding) return; riding = false; html.classList.remove('riding'); };
  $('.ride-skip').addEventListener('click', () => stopRide()); let startY = 0; addEventListener('scroll', () => { if (riding && Math.abs(scrollY - startY) > 60) stopRide(); }, { passive: true });

  // --- which floor the pointer is on, while the whole tower is in view
  const floorUnder = (e: PointerEvent | MouseEvent): Focus | null => { const p = w.under(e.clientX, e.clientY); if (!p || Math.abs(p.x) > 4.4) return null; const i = L.FLOOR_Y.findIndex((y, k) => p.y > y - 0.4 && p.y < (L.FLOOR_Y[k + 1] ?? 46) - 0.4); return i < 0 ? null : L.FLOORS[i] as Focus; };
  const bare = (t: EventTarget | null): boolean => !(t as HTMLElement).closest?.('a, button, input, p, h1, h2, h3, .took, .why, .panel, .spec, .lens, .top');
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || chapter.n !== 1 || openId) return; const f = bare(e.target) ? floorUnder(e) : hover; if (bare(e.target)) hover = f; html.classList.toggle('aim', !!f && bare(e.target)); }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && chapter.n === 2 && !openId) html.classList.toggle('aim', bare(e.target) && !!w.pick(e.clientX, e.clientY)); }, { passive: true });
  addEventListener('click', (e) => { if (!bare(e.target) || openId || riding) return; const hit = w.pick(e.clientX, e.clientY); if (hit === 'a' || hit === 'b') { fork.choose(hit); return; } if (hit && chapter.n !== 1) { m.poke(hit); return; } if (chapter.n === 1) { const f = floorUnder(e); if (f) openSpec(f, labels.find((l) => l.f.id === f)?.b ?? null); } });

  const spot = new THREE.Vector3(); let attack: Attack | null = null, broke = false, since = 0, ringAt = 0; const glowOf = (): number[] => L.FLOORS.map((id) => { const f = FLOORS_DOWN.find((x) => x.id === id); if (id === 'meno') return lens === 'all' || lens === 'ai' ? 0.9 : 0.12; return hover ? (hover === id ? 1.7 : wanted(f!.roles) ? 0.55 : 0.08) : wanted(f!.roles) ? 1.05 : 0.06; });
  const labelY = L.FLOORS.slice(0, 11).map((_, i) => L.FLOOR_Y[i] + Math.min(L.FLOOR_H[i], 4.5) / 2);
  const placeLabels = (): void => { const wide = innerWidth > 860 && innerWidth > innerHeight; list.classList.toggle('pinned', wide); if (!wide) return; for (const { f, li } of labels) { const p = w.toPage(spot.set(-3.95, labelY[L.FLOORS.indexOf(f.id)], 1.6)); li.style.transform = `translate(${(p.x - 14).toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-100%, -50%)`; } };

  const cue = (dt: number): void => {
    const y = scrollY, asp = innerWidth / innerHeight, was = chapter; chapter = chapterAt(y); const ch = chapter.n, n = stepAt(chapter, y); if (chapter !== was) { since = 0; showStep(chapter, n); } since += dt; showStep(chapter, n);
    let shot: Cue['shot'] = S.HERO, st: Stage = S.stage({}), room = ROOMS[ch], night = ch === 1 || ch === 6 ? 1 : 0, quick = 3.6, up = clamp((words[ch] ?? 0.45) * 0.46, 0.12, 0.34), side = 0, right = 0;
    if (ch === 0) up = asp < 1 ? -0.25 - Math.max(0, heroEnd - 0.47) - Math.max(0, asp - 0.5) * 0.3 : -0.24;
    if (ch === 1) { const tall = asp < 1; shot = tall ? S.MAP_TALL : S.MAP; st = S.stage({ glow: glowOf() }); if (tall) { up = clamp((words[1] ?? 0.45) * 0.5, 0.16, 0.3); side = 1; } }
    if (ch === 2) { shot = S.lean(m.fork.ball, m.fork.busy ? 0.05 : 0, asp < 1); st = S.stage({ fork: true }); side = 1; quick = 2.8; if (asp < 1) up = 0.28; fork.passing((y - chapter.top) / Math.max(1, chapter.h - vh)); }
    if (S.DIVES[ch]) { const d = S.DIVES[ch][n]; shot = d.shot; st = S.stage(d.stage); night = d.night ?? 0; if (night) room = '#22181c'; if (ch === 3 || ch === 5) right = 1; else side = 1;
      if (ch === 5 && n === 2 && m.trip.t > AT.ring && (ringAt += dt) > 2.8) { ringAt = 0; m.ring(0.8); }
      if (ch === 5 && n === 3 && m.trip.t > AT.launch && m.trip.t < AT.arrive - 0.5) { shot = { ...S.chase(m.ahead(m.trip.t + 0.3, spot), m.trip.t), x: -0.18 }; quick = 7; } }
    if (ch === 6) { shot = attack ? S.ATTACKS[attack] : S.ATTACKS.server; st = S.stage({ mode: 'break' }); side = 0.9; up = asp < 1 ? -0.03 : 0.02; }
    if (ch === 7) { shot = meno ? S.FOCUS[meno] : asp < 1 ? S.MENO_TALL : S.MENO; st = S.stage({ mode: 'meno', focus: meno }); side = 1; if (asp < 1 && !meno) up += 0.06; }
    if (ch === 8) { shot = S.END; up = 0.3; if (asp < 1) { up = 0.4; side = 1; } }
    if (openId) { shot = S.FOCUS[openId]; st = S.stage({ focus: openId, share: 15 / 18 }); room = FLOOR_ROOM[openId]; night = 0; side = 0; right = 0; up = 0.24; quick = 3.4; slipAt += dt; slip?.at(clamp((slipAt % 9) / 7)); }
    if (riding) {
      const t = m.trip.t; if (!rideEnd) startY = y; st = S.stage({ mode: 'trip', want: Math.min(AT.end, t + 1.75) }); shot = S.chase(m.ahead(Math.min(t + 0.42, AT.arrive), spot), t); night = 0; side = 1; right = 0; quick = 6; up = 0.12; const i = RIDE.findIndex(([until]) => t < until); room = RIDE[i][3];
      if (i !== rideStep) { rideStep = i; ride.classList.remove('new'); void ride.offsetWidth; rideName.textContent = RIDE[i][1]; rideNote.textContent = RIDE[i][2]; ride.classList.add('new'); } if (t > AT.arrive + 0.6 && (rideEnd += dt) > 2.6) stopRide();
    }
    w.cue = { stage: st, shot: S.fit(shot, asp, up), room, night, quick }; w.post.side = side; w.post.right = right; w.post.tall = asp < 1; w.post.edge = asp < 1 ? clamp((words[ch] ?? 0.45) + 0.045) : ch === 6 ? 0.27 : ch === 2 && !openId ? 0.36 : 0.4;
    if (ch !== 6) { broke = false; if (attack) stopAttack(); } else if (!broke && since > 0.7) { broke = true; startAttack('server'); }
    html.classList.toggle('night', night === 1 && !riding); html.classList.toggle('mapped', ch === 1 && !openId && !riding); if (ch === 1 && !openId) placeLabels(); if (openId === 'phone' ? film.paused : !film.paused) { if (openId === 'phone') void film.play().catch(() => {}); else film.pause(); } tickViz(dt);
  };

  const buttons = $$('[data-attack]');
  function startAttack(a: Attack): void { attack = a; for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.attack === a)); for (const d of $$('[data-why]')) d.classList.toggle('on', d.dataset.why === a); $('.result').textContent = ''; m.attack(a); }
  function stopAttack(): void { attack = null; m.stop(); say.textContent = ''; for (const b of buttons) b.setAttribute('aria-pressed', 'false'); for (const d of $$('[data-why]')) d.classList.remove('on'); }
  for (const b of buttons) b.addEventListener('click', () => { broke = true; startAttack(b.dataset.attack as Attack); if (innerWidth < 861) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });

  measure(); w.onFrame = cue; cue(1); let tint = ''; const meta = $<HTMLMetaElement>('meta[name="theme-color"]'); setInterval(() => { const r = took.getBoundingClientRect(), mid = vh / 2, c = r.top < mid && r.bottom > mid ? (lab.getBoundingClientRect().bottom > mid ? '#efb9ba' : '#dfe4df') : openId || riding ? w.cue.room : html.classList.contains('night') ? EDGES[1] : EDGES[chapter.n]; if (c !== tint) { tint = c; meta.content = c; html.style.backgroundColor = c; html.style.setProperty('--room', ROOMS[chapter.n]); } }, 250);
  // the machine rests while something solid is in front of it
  const rest = (): void => { const r = took.getBoundingClientRect(); if (!openId && ((r.top <= 0 && r.bottom >= innerHeight) || document.hidden)) w.stop(); else { if (!w.running) w.jump = true; w.start(); } };
  addEventListener('scroll', rest, { passive: true }); document.addEventListener('visibilitychange', rest);
  // the lights come on from the ground up, and the camera rises with them
  if (scrollY < 40 && html.classList.contains('waking')) { let t = 0; const c = w.onFrame; w.onFrame = (dt) => { t += dt; c(dt); if (t > 2.5 || chapter.n) { w.onFrame = c; html.classList.remove('waking'); return; } const k = t < 1.0 ? 0 : 1; w.cue = { ...w.cue, night: t < 1.75 ? 1 : 0, room: t < 1.75 ? '#16262c' : ROOMS[0], quick: 2.5, shot: k ? w.cue.shot : S.fit(S.INTRO, innerWidth / innerHeight, -0.2) }; }; m.powerOn(); } else html.classList.remove('waking');
  rest(); requestAnimationFrame(() => requestAnimationFrame(() => { html.classList.add('lit'); performance.mark('lit'); })); addEventListener('resize', () => w.size());
  if (import.meta.env.DEV || q.has('debug')) Object.assign(window, { world: w, startAttack, openSpec, closeSpec, startRide: () => startRide(), chapters });
}

// ---------------------------------------------------------------- moving around
const goTo = (id: string): void => { const c = chapters.find((x) => x.el.id === id), e = document.getElementById(id); if (!e) return; const top = c ? (c.n ? c.top + 2 : 0) : e.getBoundingClientRect().top + scrollY - 60; scrollTo({ top, behavior: Math.abs(top - scrollY) > vh * 5 || calm ? 'auto' : 'smooth' }); };
for (const a of $$<HTMLAnchorElement>('a[href^="#"]')) if (!a.classList.contains('skip')) a.addEventListener('click', (e) => { e.preventDefault(); goTo(a.getAttribute('href')!.slice(1)); });
/** The message goes on to the end of the page, where it can be sent to a person. */
const carry = (): void => { const p = $('.carry'); p.hidden = message === DEFAULT; $('b', p).textContent = message; $<HTMLAnchorElement>('a', p).href = `${LINKS.email}?subject=${encodeURIComponent('From your portfolio')}&body=${encodeURIComponent(message)}`; };
const menu = $('.menu'), openMenu = (on: boolean): void => { top_.classList.toggle('listed', on); menu.setAttribute('aria-expanded', String(on)); menu.textContent = on ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => openMenu(!top_.classList.contains('listed'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && top_.classList.contains('listed')) { openMenu(false); menu.focus(); } }); addEventListener('click', (e) => { const t = e.target as HTMLElement; if (!t.closest('.top') || t.closest('.secs a')) openMenu(false); });
$<HTMLFormElement>('.send').addEventListener('submit', (e) => { e.preventDefault(); void setMessage($<HTMLInputElement>('#msg').value.trim() || DEFAULT); $('#msg').blur(); carry(); const s = $('.hero .stop'); s.classList.add('gone'); setTimeout(() => s.classList.remove('gone'), 1800); if (world) { scrollTo({ top: 0 }); startRide(); } else goTo('tower'); });
$('#msg').addEventListener('input', (e) => { if (world) world.tower.message = (e.target as HTMLInputElement).value || DEFAULT; });
/** The part of the page you're in, marked in the header. The app and the contact section have no link there, so nothing is. */
const PARTS = ['', '#tower', '#agent', '#agent', '#agent', '#agent', '#break', '#meno', '']; let part = '';
const within = (e: HTMLElement): boolean => { const r = e.getBoundingClientRect(); return r.top < vh * 0.45 && r.bottom > vh * 0.45; };
const here = (): void => { const t = took.getBoundingClientRect(), p = t.top < vh * 0.45 && t.bottom > vh * 0.45 ? (lab.getBoundingClientRect().bottom > vh * 0.45 ? '#meno' : within($('#calls')) ? '#calls' : '') : PARTS[chapterAt(scrollY).n]; if (p === part) return; part = p; for (const a of $$('.top nav a[href^="#"]')) if (a.getAttribute('href') === p) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); };
let lastY = 0; addEventListener('scroll', () => { const y = scrollY, t = took.getBoundingClientRect(); top_.classList.toggle('solid', t.top < 40 && t.bottom > 40); top_.style.setProperty('--under', lab.getBoundingClientRect().bottom > 40 ? 'var(--rose)' : 'var(--page)'); top_.classList.toggle('over', y > innerHeight * 1.2); if (Math.abs(y - lastY) > 40) openMenu(false); top_.classList.toggle('away', y > lastY && y > innerHeight * 0.5); lastY = y; here(); }, { passive: true });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(measure, 120); }); new ResizeObserver(() => measure()).observe(document.body); measure();

void setMessage(DEFAULT); viz(4, 0);
const gl = ((): boolean => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const STILLS = ['top', 'tower', 'agent', 'incident', 'scale', 'realtime', 'incident', 'meno', 'top'];
const plain = (): void => { html.classList.remove('waking'); html.classList.add('still'); measure(); const room = $('.room'); let shown = ''; const turn = (): void => { const n = STILLS[chapterAt(scrollY).n]; if (n === shown) return; shown = n; const i = new Image(), src = `${base}media/still/${n}.webp`; i.onload = () => { if (shown === n) room.style.backgroundImage = `url("${src}")`; }; i.src = src; }; addEventListener('scroll', turn, { passive: true }); turn(); };
if (calm || !gl || q.has('still')) plain(); else startWorld().catch((e) => { console.error(e); plain(); });

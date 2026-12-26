// Remakes the pictures for people without 3D (public/media/still), the ones on top of the stories and in their link previews
// (public/media/read), and with "og" the page's own link preview (public/media/og.jpg).
// Run it after changing how a section looks, with `npm run dev` going:  node tooling/stills.mjs [top,front,...] [wide|tall]
// Each part is shot wide, and again upright for phones (public/media/still/tall).
// It takes a while in one go. Two or three at once, with different parts each, is fine.
import { spawn } from 'node:child_process'; import sharp from 'sharp'; import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const READ = { v: ['v-lied', 'quiet'], security: ['photos'], people: ['took-out'], end: ['building'], front: ['glass'], api: ['one-message'], github: ['missed'], aws: ['aws-bill'], meno: ['meno-twice'] };
const ALL = { top: 0, tower: 0.3, front: 0.1, v: 0.06, people: 0.08, api: 0.6, data: 0.85, security: 0.5, github: 0.2, aws: 0.85, meno: 0.2, end: 1 }, ids = process.argv[2]?.split(',') ?? Object.keys(ALL), wait = (ms) => new Promise((r) => setTimeout(r, ms)), port = 9300 + Math.floor(Math.random() * 600);
const shapes = process.argv[3] ? [process.argv[3]] : ['wide', 'tall'];
mkdirSync('public/media/still/tall', { recursive: true }); mkdirSync('public/media/read', { recursive: true }); const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'stills-'))}`, '--use-angle=d3d11', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
try {
  let page; for (let i = 0; i < 60 && !page; i++) { await wait(200); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ } }
  let n = 0; const calls = new Map(), ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); ws.onmessage = (e) => { const m = JSON.parse(e.data); calls.get(m.id)?.(m); }; const send = (method, params = {}) => new Promise((r) => { calls.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const size = (width, height, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false, screenWidth: width, screenHeight: height }), shot = async (format, quality) => Buffer.from((await send('Page.captureScreenshot', { format, quality })).result.data, 'base64');
  for (const shape of shapes) {
  const tall = shape === 'tall'; if (tall && ids[0] === 'og') continue; await (tall ? size(390, 844, 2) : size(1440, 900)); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }); await send('Page.navigate', { url: `${process.env.SITE ?? 'http://localhost:5173/'}?debug&fast&quality=0` }); for (let i = 0; i < 80 && !(await run('!!document.documentElement?.classList.contains("lit")')); i++) await wait(150);
  await run('world.watch=()=>{};world.setLevel(0)'); /* this one has the time for the best picture */
  for (const id of ids) {
    const og = id === 'og'; if (og) await size(1200, 630); await run(`(()=>{let s=document.getElementById('hide')??document.head.appendChild(Object.assign(document.createElement('style'),{id:'hide'}));s.textContent=${og}?'.index,.send,.seek,.bar,.ends,.tip{display:none!important}.hero-in{min-height:0;padding:0!important;width:52vw}html{scrollbar-gutter:auto!important}h1{font-size:122px!important}.what{font-size:34px!important}.role{display:none}':'html{scrollbar-gutter:auto!important}body>:not(.room),body>:not(.room) *{visibility:hidden!important}';const e=document.getElementById('${og ? 'top' : id}');scrollTo({top:${og}?0:e.offsetTop+Math.max(0,e.offsetHeight-innerHeight)*${ALL[id] ?? 0},behavior:'instant'})})()`); await wait(id === 'tower' ? 7000 : id === 'v' || id === 'end' ? 5200 : 3600);
    writeFileSync(og ? 'public/media/og.jpg' : `public/media/still/${tall ? 'tall/' : ''}${id}.webp`, await shot(og ? 'jpeg' : 'webp', og ? 88 : 82)); console.log(shape, id); if (tall) continue;
    for (const r of READ[id] ?? []) await sharp(await shot('png')).extract({ left: 240, top: /* MENO's sign is near the top */ id === 'meno' ? 92 : 135, width: 1200, height: 630 }).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/media/read/${r}.jpg`);
  }
  }
} finally { chrome.kill(); }

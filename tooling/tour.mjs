// Films the README's picture (docs/tour.webp): the camera flying from floor to floor. Run it after changing how the building looks,
// with a build being served by `npx vite preview --port 5200`:  node tooling/tour.mjs
// Every frame is drawn by hand, one at a time, so a slow computer makes the same film.
import { spawn } from 'node:child_process'; import sharp from 'sharp'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const W = 960, H = 540, FPS = 12, HOLD = 17, STOPS = [['top', 0], ['front-glass', 0.5], ['v-plan', 0.5], ['people-chat', 0.5], ['api', 0.6], ['data', 0.8], ['aws', 0.4], ['meno-team', 0.5], ['tower', 0.4], ['top', 0]];
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tour-'))}`, '--use-angle=d3d11', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
try {
  let page; for (let i = 0; i < 60 && !page; i++) { await wait(200); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ } }
  let n = 0; const calls = new Map(), ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); ws.onmessage = (e) => { const m = JSON.parse(e.data); calls.get(m.id)?.(m); };
  const send = (method, params = {}) => new Promise((r) => { calls.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 810, deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: `${process.env.SITE ?? 'http://localhost:5200/'}?debug&fast&quality=0` });
  for (let i = 0; i < 150 && !(await run('document.documentElement.classList.contains("lit")')); i++) await wait(150); await wait(1200);
  await run(`document.head.append(Object.assign(document.createElement('style'),{textContent:'body>:not(.room),body>:not(.room) *{visibility:hidden!important}'}));world.stop();world.start=()=>{};world.setLevel(0);window.T=performance.now()/1000`);
  const frames = []; for (const [id, k] of STOPS) {
    await run(`(()=>{const e=document.getElementById('${id}'),c=e.closest('[data-ch]'),f=[...c.querySelectorAll('.flow')].indexOf(e);scrollTo({top:c.getBoundingClientRect().top+scrollY+(f>=0?(f+${k})*innerHeight:${k}*(c.offsetHeight-innerHeight)),behavior:'instant'})})()`); await wait(60);
    for (let i = 0; i < HOLD; i++) { await run(`new Promise((r)=>requestAnimationFrame(()=>{for(let j=0;j<4;j++){T+=1/${FPS * 4};world.frame(1/${FPS * 4},T)}requestAnimationFrame(r)}))`); frames.push(await sharp(Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).result.data, 'base64')).resize(W, H).png().toBuffer()); }
  }
  const film = await sharp(frames, { join: { animated: true } }).webp({ quality: 62, effort: 4, loop: 0, delay: frames.map(() => Math.round(1000 / FPS)) }).toFile(process.argv[2] ?? 'docs/tour.webp'); console.log(frames.length, 'frames', film.size);
} finally { chrome.kill(); }

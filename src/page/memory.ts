import type { Memory } from './meno/engine';
import { Rope, type Spot } from './rope';
import { classes } from './words';

/**
 * One file, one decision that quotes two of its lines, and what the next agent is told. The story is made up. The check
 * isn't: meno/engine.js is MENO's own code, and it decides whether the quoted lines are still there and what gets found.
 */
const PATH = 'src/storage.py', QUOTED = [3, 4];
/** Each line of the file, and what it turns into when somebody changes it. */
const FILE: Array<[string, string?]> = [
  ['import sqlite3', 'import logging, sqlite3'], [''], ['def connect():', 'def connect(path="todos.db"):'],
  ['    db = sqlite3.connect("todos.db")', '    db = psycopg.connect(DATABASE_URL)'], ['    db.execute("PRAGMA journal_mode=WAL")', '    db.execute("SET timezone = \'UTC\'")'], ['    return db', '    return closing(db)'],
];
const OLD: Memory = { id: 'old', title: 'Keep todos in SQLite', body: 'Two processes write at once, and a JSON file lost writes.', cues: ['which database do we use', 'where is the data stored'], evidence: [{ path: PATH, quote: QUOTED.map((i) => FILE[i][0]).join('\n') }], replaces: [], retired: '' };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const svg = (tag: string, at: Record<string, string | number>): SVGElement => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); return e; };

export async function memory(root: HTMLElement, calm: boolean): Promise<void> {
  const { menoRank, MENO_SETTINGS } = await import('./meno/engine.js'), meno = menoRank(MENO_SETTINGS), $ = <T extends Element = HTMLElement>(s: string): T => root.querySelector<T>(s)!, edits = new Set<number>();
  const rows = FILE.map(([a, b], i) => { const li = el('li'), face = b === undefined ? el('span') : el('button'); if (face instanceof HTMLButtonElement) { face.type = 'button'; face.setAttribute('aria-label', `Change this line: ${a.trim()}`); face.addEventListener('click', () => { if (edits.has(i)) edits.delete(i); else edits.add(i); render(); }); } li.append(face); $('.lines').append(li); return { li, face }; });
  function print(face: HTMLElement, s: string, n: number): void {
    const t = s.trimStart(), row = el('span', 'code'), k = classes(t); row.dataset.n = String(n); if (t.length < s.length) row.append(el('i', 'in')); for (let a = 0; a < t.length;) { let b = a; while (b < t.length && k[b] === k[a]) b++; row.append(el('i', `k${k[a]}`, t.slice(a, b))); a = b; } if (!t) row.append('\u200b'); face.replaceChildren(row);
  }

  const bench = $('.bench'), wires = $<SVGSVGElement>('.wires'), card = $('.card');
  const strands = QUOTED.map((i, n) => { const rope = new Rope(), path = svg('path', { class: 'wire' }), bead = svg('circle', { r: 7.5, class: 'bead' }), knot = svg('circle', { r: 4, class: 'knot' }); wires.append(path, knot, bead); return { i, n, rope, path, bead, knot, was: '' }; });
  const spot = (e: HTMLElement, fx: number, y: number): Spot => { let x = e.offsetWidth * fx, t = y, o: HTMLElement | null = e; while (o && o !== bench) { x += o.offsetLeft; t += o.offsetTop; o = o.offsetParent as HTMLElement | null; } return { x, y: t }; };
  function pull(still: boolean): void {
    const beside = $('.kept').offsetLeft > $('.src').offsetWidth;
    for (const s of strands) {
      const line = rows[s.i].li; s.rope.memory = beside ? spot(card, 0, 40 + s.n * 26) : { ...spot(card, 1, 0), x: spot(card, 1, 0).x - 18 - s.n * 18 }; if (edits.has(s.i)) s.rope.line = null; else { s.rope.line = spot(line, 1, line.offsetHeight / 2); if (!beside) s.rope.line.x -= 18 + s.n * 18; }
      s.rope.length = s.rope.line ? Math.hypot(s.rope.line.x - s.rope.memory.x, s.rope.line.y - s.rope.memory.y) * (beside ? 1.035 : 1.004) + 1 : beside ? 124 - s.n * 40 : 54 - s.n * 14;
      const ends = [s.rope.line?.x, s.rope.line?.y, s.rope.memory.x, s.rope.memory.y].map((v) => Math.round(v ?? -1)).join(); if (ends === s.was) continue; const fresh = !s.was; s.was = ends; if (still || fresh) s.rope.settle(); else s.rope.wake();
    }
    draw(); if (!still) swing();
  }
  const draw = (): void => { for (const s of strands) { s.path.setAttribute('d', s.rope.path); const e = s.rope.end, m = s.rope.memory; s.bead.setAttribute('cx', e.x.toFixed(1)); s.bead.setAttribute('cy', e.y.toFixed(1)); s.knot.setAttribute('cx', m.x.toFixed(1)); s.knot.setAttribute('cy', m.y.toFixed(1)); } };
  let raf = 0, last = 0; const swing = (): void => { if (raf) return; last = performance.now(); const go = (t: number): void => { const dt = (t - last) / 1000; last = t; let busy = false; for (const s of strands) if (s.rope.tick(Math.max(0, dt))) busy = true; draw(); raf = busy ? requestAnimationFrame(go) : 0; }; raf = requestAnimationFrame(go); };
  if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) bench.addEventListener('pointermove', (e) => { const r = bench.getBoundingClientRect(), at = { x: e.clientX - r.left, y: e.clientY - r.top }; let hit = false; for (const s of strands) if (s.rope.brush(at, e.movementX, e.movementY)) hit = true; if (hit) swing(); }, { passive: true });

  function render(): void {
    const text = FILE.map(([a, b], i) => (edits.has(i) ? b! : a)).join('\n'); rows.forEach((r, i) => { const on = edits.has(i); print(r.face, on ? FILE[i][1]! : FILE[i][0], i + 1); r.li.className = on ? 'changed' : QUOTED.includes(i) ? 'quoted' : ''; if (r.face instanceof HTMLButtonElement) r.face.setAttribute('aria-pressed', String(on)); });
    const hit = meno.recall([OLD], 'why sqlite?').hits[0].memory, holds = hit.evidence.every((e) => meno.findLines(text, e.quote) !== null); card.classList.toggle('check', !holds);
    $('.says').textContent = holds ? (edits.size ? 'Still good. The lines it’s based on haven’t changed.' : 'Good. The lines it’s based on are still there.') : 'Check first. The lines it’s based on have changed.'; $('.reply').textContent = holds ? `“${hit.title}”` : `“${hit.title}”, but check first: the code under it changed.`; $('.again').classList.toggle('idle', !edits.size); pull(calm);
  }
  $('.again').addEventListener('click', () => { edits.clear(); render(); });
  render(); pull(true); root.classList.add('ready'); new ResizeObserver(() => pull(true)).observe(bench); void document.fonts.ready.then(() => pull(true));
}

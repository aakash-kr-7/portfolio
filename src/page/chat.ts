import type { Said } from '../world/talk';
import { now as live } from '../world/now';
import type { Now } from './clock';
import { label, tell, type Item, type Open } from './planner';
import type { Glass, Track } from './glass';

/** Texting V: what you say, the call that makes, what changes on your plan and what V may say back. The rules are planner.ts and clock.ts. */
const FIRST = 'lab record at 5, gym at 7 and remind me to call Nani in 20 mintues', TRY = ['im 30 min late', 'done with gym', 'buy milk and plan my day', 'delete chai', 'whats left today'], START = (): Item[] => [{ title: 'Chai', at: 1080 }, { title: 'Lab record', at: null }, { title: 'Gym', at: null }], NOW: Record<string, Now> = { '4:13 pm': { hour: 16, minute: 13 }, '5:00 am': { hour: 5, minute: 0 } };
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class Chat {
  private now = '4:13 pm'; private open: Open | null = null; private items = START(); private busy = 0; private last = FIRST; private plan: HTMLElement; private log: HTMLElement; private picks: HTMLElement; private field: HTMLInputElement; private used = false; private track: Track; /** the scene plays it too. Returns how long that takes, in ms */ onSay: (s: Said) => boolean = () => false;
  constructor(private root: HTMLElement, private glass: Glass, private calm: boolean, private grown: () => void) {
    const $ = <T extends HTMLElement>(s: string): T => root.querySelector<T>(s)!; this.log = $('.chat'); this.plan = $('.plan-now'); this.picks = $('.picks'); this.field = $<HTMLInputElement>('#ask'); const sw = $('.switch'), nows = [...sw.querySelectorAll<HTMLElement>('button')]; this.track = glass.track(sw, nows); this.track.go(0);
    const pick = (i: number): void => { this.now = nows[i].dataset.now!; nows.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); this.track.go(i); /* the same sentence, at another time of day, on a fresh plan */ this.open = null; this.items = START(); this.say(this.last); }; nows.forEach((b, i) => b.addEventListener('click', () => pick(i))); this.track.onPick = pick;
    $('form').addEventListener('submit', (e) => { e.preventDefault(); const t = this.field.value.trim(); if (!t) { this.field.focus(); return; } this.field.value = ''; this.say(t); }); this.offer(TRY.slice(0, 2)); this.draw();
  }
  /** The first message sends itself, once somebody's here to see it. */
  hello(): void { if (this.used) return; this.say(FIRST); }
  /** The plan itself, so a message visibly does something. */
  private draw(): void { const C = ['#f3c04a', '#a6cfe6', '#f4b3b6', '#b2dcc6', '#ff8a5c', '#c9bff0']; live.talk = this.items.slice(0, 7).map((i) => ({ id: i.title, text: i.title, when: label(i), done: i.done, c: C[[...i.title].reduce((a, c) => a + c.charCodeAt(0), 0) % C.length] })); this.plan.replaceChildren(...this.items.map((i) => { const li = el('li', `${i.done ? 'done' : ''}${i.hot ? ' hot' : ''}`); li.append(el('b', '', i.title), el('small', '', i.done ? 'Done' : label(i) || 'No time yet')); return li; })); if (!this.items.length) this.plan.append(el('li', 'none', 'Nothing on your plan.')); }
  private offer(list: string[]): void { this.picks.replaceChildren(...list.map((t) => { const b = el('button', 'pick', t) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', () => this.say(t)); this.glass.add(b); return b; })); }
  private turn = 0;
  /** Two more things to try, going round. */
  private next(text: string): string[] { const all = TRY.filter((t) => t !== text); this.turn += 2; return [all[this.turn % all.length], all[(this.turn + 1) % all.length]]; }
  say(text: string): void {
    this.used = true; live.said = text; live.saidN++; if (this.open === null) this.last = text; const r = tell(text, NOW[this.now], this.items, this.open), id = ++this.busy, wait = (ms: number): Promise<boolean> => new Promise((f) => setTimeout(() => f(id === this.busy), this.calm ? 0 : ms)); this.open = r.open; this.items = r.items; const good = !r.error, saved = r.changes ? `${r.changes} saved` : '';
    this.log.replaceChildren(); const add = (e: HTMLElement): void => { this.log.append(e); this.grown(); }; add(el('p', 'me', text)); this.picks.classList.add('away'); const seen = this.onSay({ text: r.says, tool: r.changes || r.error ? 'change_tasks' : '', result: [saved, r.error].filter(Boolean).join(', '), ok: good });
    void (async () => {
      if (!(await wait(seen ? 1050 : 260))) return;
      this.draw(); if (r.changes || r.error) { const c = el('div', `call${good ? ' ok' : ''}`), code = el('code'); code.append(el('b', '', 'change_tasks')); c.append(code, el('span', 'out', r.error ?? saved)); add(c); }
      add(el('p', 'v', r.says)); add(el('p', 'note', r.note)); if (!(await wait(240))) return; this.offer(r.answers ?? this.next(text)); this.picks.classList.remove('away'); this.grown();
    })();
  }
}

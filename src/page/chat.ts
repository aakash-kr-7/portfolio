import type { Said } from '../world/talk';
import { ask, type Now, type Turn } from './clock';
import type { Glass, Track } from './glass';

/** Texting V: what you say, the call that makes, what the code answers and what V may say back. The rules are clock.ts. */
const TRY = ['Remind me to leave at 5:30', 'remind me to call Nani in 20 mintues', 'Delete everything today'], NOW: Record<string, Now> = { '4:13 pm': { hour: 16, minute: 13 }, '5:00 am': { hour: 5, minute: 0 } };
const el = (tag: string, cls = '', text = ''): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class Chat {
  private now = '4:13 pm'; private open: string | null = null; private busy = 0; private last = TRY[0]; private log: HTMLElement; private picks: HTMLElement; private field: HTMLInputElement; private used = false; private track: Track; /** the scene plays it too. Returns how long that takes, in ms */ onSay: (s: Said) => boolean = () => false;
  constructor(private root: HTMLElement, private glass: Glass, private calm: boolean, private grown: () => void) {
    const $ = <T extends HTMLElement>(s: string): T => root.querySelector<T>(s)!; this.log = $('.chat'); this.picks = $('.picks'); this.field = $<HTMLInputElement>('#ask'); const sw = $('.switch'), nows = [...sw.querySelectorAll<HTMLElement>('button')]; this.track = glass.track(sw, nows); this.track.go(0);
    const pick = (i: number): void => { this.now = nows[i].dataset.now!; nows.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); this.track.go(i); /* the same sentence, at another time of day */ this.open = null; this.say(this.last); }; nows.forEach((b, i) => b.addEventListener('click', () => pick(i))); this.track.onPick = pick;
    $('form').addEventListener('submit', (e) => { e.preventDefault(); const t = this.field.value.trim(); if (!t) { this.field.focus(); return; } this.field.value = ''; this.say(t); }); this.offer(TRY);
  }
  /** The first message sends itself, once somebody's here to see it. */
  hello(): void { if (this.used) return; this.say(TRY[0]); }
  private offer(list: string[]): void { this.picks.replaceChildren(...list.map((t) => { const b = el('button', 'pick', t) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', () => this.say(t)); this.glass.add(b); return b; })); }
  say(text: string): void {
    this.used = true; if (this.open === null) this.last = text; const r: Turn & { open: string | null } = ask(text, NOW[this.now], this.open), id = ++this.busy, wait = (ms: number): Promise<boolean> => new Promise((f) => setTimeout(() => f(id === this.busy), this.calm ? 0 : ms)); this.open = r.open; const o = r.out, good = o.kind === 'done';
    this.log.replaceChildren(); const add = (e: HTMLElement): void => { this.log.append(e); this.grown(); }; add(el('p', 'me', text)); this.picks.classList.add('away'); const seen = this.onSay({ text: o.says, tool: r.call?.tool ?? '', result: good ? 'Saved' : 'error' in o ? o.error : '', ok: good });
    void (async () => {
      if (!(await wait(seen ? 1050 : 260))) return;
      if (r.call) { const c = el('div', `call${good ? ' ok' : ''}`), args = el('code'); args.append(el('b', '', r.call.tool), ...r.call.args.flatMap(([k, v]) => [document.createTextNode('  '), el('i', '', `${k}: `), document.createTextNode(`"${v}"`)])); c.append(args, el('span', 'out', good ? 'saved' : 'error' in o ? o.error : '')); add(c); if (!(await wait(450))) return; }
      add(el('p', 'v', o.says)); add(el('p', 'note', o.note)); if (!(await wait(240))) return; this.offer('answers' in o ? o.answers : TRY.filter((t) => t !== text).slice(-2)); this.picks.classList.remove('away'); this.grown();
    })();
  }
}

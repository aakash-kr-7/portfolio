import type { Fork, Way } from '../world/fork';

/**
 * The words of a fork. The page holds the question, the two choices and the answer as plain HTML, and it all works with
 * no machine at all. When the machine is there, it acts out whatever the page was told.
 */
const RESULT: Record<Way, [string, string]> = {
  a: ['4 of 18 reminders were real.', 'This is how I built it first. V said “I’ve set a reminder”, and most of the time nothing was saved.'],
  b: ['15 of 18 reminders were real.', 'This is what I changed it to. A plain request has to call the tool, and a claim with no tool behind it is sent back.'],
};

export class ForkPage {
  private answer: HTMLElement; private ways: HTMLButtonElement[]; private final: Node[]; private fork: Fork | null = null; private going: 'a' | 'b' | 'both' | null = null; private picked = false;
  constructor(private el: HTMLElement) {
    this.answer = el.querySelector('.answer')!; this.final = [...this.answer.childNodes]; this.ways = [...el.querySelectorAll<HTMLButtonElement>('[data-way]')];
    for (const b of this.ways) b.addEventListener('click', () => this.choose(b.dataset.way as 'a' | 'b' | 'both'));
    for (const t of el.querySelectorAll<HTMLElement>('.tests span')) { const n = Number(t.dataset.n); for (let i = 0; i < 18; i++) { const d = document.createElement('i'); if (i < n) d.className = 'in'; t.append(d); } }
  }
  /** From here on the machine shows the results, so the answer waits until somebody chooses. */
  attach(f: Fork): void { this.fork = f; this.answer.replaceChildren(); f.onDone = (w) => this.done(w); f.onSend = (w) => this.press(w); }
  choose(way: 'a' | 'b' | 'both'): void {
    this.picked = true; this.going = way; this.press(way); if (!this.fork) { if (way === 'both') this.answer.replaceChildren(...this.final); else this.write(way); return; }
    this.answer.classList.add('waiting'); this.fork.send(way === 'both' ? ['a', 'b'] : [way]);
  }
  private press(way: string): void { for (const b of this.ways) b.setAttribute('aria-pressed', String(b.dataset.way === way)); }
  /** Scrolling on without choosing is an answer too. k: how far through the section the reader is. */
  passing(k: number): void { if (!this.picked && k > 0.5) this.choose('both'); }
  private done(w: Way): void { if (this.going === 'both' && w === 'b') { this.show(this.final); } else this.write(w); }
  private write(w: Way): void { const [h, p] = RESULT[w], b = document.createElement('b'), t = document.createElement('p'); b.textContent = h; t.textContent = p; this.show([b, t]); }
  private show(n: Node[]): void { this.answer.replaceChildren(...n); this.answer.classList.remove('waiting', 'new'); void this.answer.offsetWidth; this.answer.classList.add('new'); }
}

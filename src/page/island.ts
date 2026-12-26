import { Spring1 } from '../world/liquid';
import type { Pane } from '../world/post';

/**
 * Asweare's Dynamic Island, on this page. It rests as the orange full stop after my name. When something happens the dot
 * opens into smoked glass, says it, and goes back. When several things happen at once the most pressing goes first, in
 * the app's own order, and two pieces of news become the newer one. Times are the app's too (island.dart).
 */
export type Kind = 'error' | 'undo' | 'offline' | 'sending' | 'news' | 'live';
export interface Line { kind: Kind; text: string; action?: string; onAction?: () => void }
export const ORDER: Kind[] = ['error', 'undo', 'offline', 'sending', 'news', 'live'];
const FOR: Record<Kind, number> = { error: 4.2, undo: 5, offline: 3.5, sending: 2.2, news: 2.4, live: 3.2 };

/** What waits, in the order it will be said. */
export class Queue {
  now: Line | null = null; private waiting: Line[] = []; private left = 0; onChange: () => void = () => {};
  say(l: Line): void { if (l.kind === 'news') this.waiting = this.waiting.filter((x) => x.kind !== 'news'); this.waiting.push(l); this.waiting.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)); if (!this.now) this.left = 0.06; else if (ORDER.indexOf(l.kind) < ORDER.indexOf(this.now.kind) || (l.kind === this.now.kind && l.kind === 'news')) { this.left = Math.min(this.left, 0.25); } }
  done(): void { this.left = 0; }
  step(dt: number): void { if (!this.now && !this.waiting.length) return; this.left -= dt; if (this.left > 0) return; this.now = this.waiting.shift() ?? null; this.left = this.now ? FOR[this.now.kind] * (this.waiting.length ? 0.6 : 1) : 0; this.onChange(); }
}

export class Island {
  readonly line = new Queue(); private say_: HTMLElement; private words: HTMLElement; private act: HTMLButtonElement; private wide = new Spring1(0, 15, 0.62); private size = new Spring1(0, 13, 0.6); private want = 0; private name: HTMLElement; dark = false; private was = '';
  constructor(private el: HTMLElement) {
    this.say_ = el.querySelector('.isle-say')!; this.words = this.say_.querySelector('span')!; this.act = this.say_.querySelector('button')!; this.name = el.querySelector('.name')!; this.line.onChange = () => this.draw();
    this.act.addEventListener('click', () => { this.line.now?.onAction?.(); this.line.done(); });
  }
  say(kind: Kind, text: string, action?: string, onAction?: () => void): void { this.line.say({ kind, text, action, onAction }); }
  private draw(): void { const l = this.line.now; this.el.dataset.kind = l?.kind ?? ''; this.el.classList.toggle('talks', !!l); if (!l) { this.want = 0; this.act.hidden = true; return; } this.words.textContent = l.text; this.act.hidden = !l.action; this.act.textContent = l.action ?? ''; this.say_.style.width = 'max-content'; this.want = this.say_.offsetWidth; this.say_.style.width = ''; }
  /** Where its glass is, or nothing while it's only a dot. */
  step(dt: number, real: boolean): Pane | null {
    this.line.step(dt); const o = this.wide.to(this.want ? 1 : 0, dt), w = this.size.to(this.want || 24, dt), r = this.name.getBoundingClientRect(); if (o < 0.015 && !this.want) { if (this.was !== '0') { this.was = '0'; this.el.style.setProperty('--open', '0'); this.say_.style.visibility = 'hidden'; } return null; }
    const h = r.height * (0.4 + 0.6 * Math.min(1, Math.max(0, o * 1.5))), W = Math.max(14, w * Math.max(0.02, o)), k = Math.min(1, Math.max(0, o)); this.was = '1'; this.say_.style.visibility = 'visible'; this.el.style.setProperty('--open', k.toFixed(3)); this.say_.style.clipPath = `inset(${((r.height - h) / 2).toFixed(1)}px calc(100% - ${W.toFixed(1)}px) ${((r.height - h) / 2).toFixed(1)}px 0 round ${(h / 2).toFixed(1)}px)`; this.el.classList.toggle('real', real);
    return { x: r.left + W / 2, y: r.top + r.height / 2, w: W / 2, h: h / 2, r: h / 2, tint: [0.07, 0.068, 0.085], mix: 0.66, lift: 0.4 + 0.4 * Math.min(1, Math.abs(this.wide.v) * 0.2), frost: 0.75, alpha: k, gx: 0, gy: 0, glow: 0, layer: 1 };
  }
}

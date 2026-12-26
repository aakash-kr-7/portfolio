import shelf from 'virtual:shelf';
import { $$, el, mount, type Kit } from './parts';

/** The stories, as they open over the building. Their words come from stories/, and arrive the first time one is opened. */
export type Book = (typeof shelf)[number];
export const BOOKS = shelf, bookOf = (id: string): Book | undefined => shelf.find((b) => b.id === id);

/** A story as a sheet of paper. It's only built once, so a demo stays the way it was left. */
const kept = new Map<string, HTMLElement>();
export async function sheet(id: string, kit: Kit, email: string): Promise<HTMLElement> {
  const had = kept.get(id); if (had) return had;
  const b = bookOf(id)!, n = bookOf(b.next)!, { default: texts } = await import('virtual:stories'), e = el('article', 'sheet');
  const link = (text: string, href: string): HTMLAnchorElement => { const a = el('a', '', text) as HTMLAnchorElement; a.href = href; return a; };
  const pic = el('img', 'still') as HTMLImageElement; Object.assign(pic, { src: `media/read/${id}.jpg`, width: 1200, height: 630, alt: b.alt });
  const h = el('h2', '', `${b.title}.`); h.id = 'read-h'; h.tabIndex = -1; const body = el('div', 'body'); body.innerHTML = texts[id];
  const on = el('p'), go = link(n.title, `read/${n.id}`), mail = el('p'), write = link('Email me', email), foot = el('footer', 'onward');
  go.dataset.read = n.id; if (/^https?:/.test(email)) { write.target = '_blank'; write.rel = 'noopener'; }
  const shut = el('button', 'pill', 'Close') as HTMLButtonElement; shut.type = 'button'; shut.dataset.spec = 'close'; kit.glass.add(shut);
  on.append('Next: ', go, `, ${n.minutes} min.`); mail.append('Or tell me what you’re building: ', write, '.'); foot.append(on); if (b.also) { const also = bookOf(b.also)!, p = el('p'), a = link(also.title, `read/${also.id}`); a.dataset.read = also.id; p.append(a, `, ${also.minutes} min`); foot.append(p); } foot.append(mail, shut);
  e.append(el('p', 'where', `${b.where}. A ${b.minutes} minute read.`), h, pic, body, foot); mount(kit, body); kept.set(id, e); return e;
}

/** What's being read: the last part whose top has come up past the middle of the paper, and how far down the paper we are. */
export function placeIn(box: HTMLElement): { scene: string; part: number; k: number } {
  const r = box.getBoundingClientRect(), line = r.top + r.height * 0.5, all = $$('[data-scene]', box); let i = 0;
  all.forEach((s, j) => { if (s.getBoundingClientRect().top < line) i = j; });
  return { scene: all[i]?.dataset.scene ?? '', part: i, k: Math.min(1, box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight)) };
}

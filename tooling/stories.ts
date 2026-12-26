import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { EMAIL_TEXT, SITE } from '../src/config.ts';

/**
 * Each file in stories/ becomes two things: the sheet that opens over the building, and a page of its own at /read/<name>
 * that needs no JavaScript. The page also gets the link to it (<!--read name--> in index.html) and how long it takes.
 *
 * The format is a small piece of Markdown. "## Heading {scene}" starts a part and says what the building does while it's
 * being read (SCENES in src/page/shots.ts). "[[name]]" puts in stories/parts/name.html. <!-- Notes --> are never published.
 */
export interface Story { id: string; no: number; title: string; where: string; floor: string; /** what the building does first, if it isn’t just that floor */ scene?: string; back: string; next: string; /** one more to offer at the end */ also?: string; about: string; alt: string; minutes: number; body: string }
const ROOT = resolve(import.meta.dirname, '..'), DIR = join(ROOT, 'stories'), PAGE = /[\\/]read[\\/]([a-z0-9-]+)\.html$/;
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const inline = (s: string): string => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const part = (name: string): string => readFileSync(join(DIR, 'parts', `${name}.html`), 'utf8').trim();

function parse(file: string): Story {
  const id = file.replace(/\.md$/, ''), [, head, text] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(join(DIR, file), 'utf8').replace(/\r\n/g, '\n'))!, meta = Object.fromEntries(head.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()])) as unknown as Story;
  const clean = text.replace(/<!--[\s\S]*?-->/g, ''), out: string[] = [`<section data-scene="${meta.scene ?? meta.floor}">`];
  for (const b of clean.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)) {
    const h = /^## (.+?)(?: \{([\w-]+)\})?$/.exec(b), p = /^\[\[([\w-]+)\]\]$/.exec(b);
    if (h) out.push(`</section>\n<section data-scene="${h[2] ?? meta.floor}">`, `<%H%>${inline(h[1])}</%H%>`); else if (p) out.push(part(p[1])); else if (b.startsWith('- ')) out.push(`<ul>${b.split('\n').map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`); else out.push(`<p>${inline(b.replace(/\n/g, ' '))}</p>`);
  }
  // 220 words a minute, and a quarter of a minute for each thing to play with
  const words = clean.split(/\s+/).filter((w) => /\w/.test(w)).length, parts = (clean.match(/^\[\[/gm) ?? []).length; return { ...meta, id, no: Number(meta.no), minutes: Math.round(words / 220 + parts / 4), body: [...out, '</section>'].join('\n') };
}
const all = (): Story[] => { const list = readdirSync(DIR).filter((f) => f.endsWith('.md')).map(parse).sort((a, b) => a.no - b.no); for (const s of list) if (!list.some((x) => x.id === s.next)) throw new Error(`stories/${s.id}.md: there's no story called "${s.next}" to go on to`); return list; };
const find = (id: string): Story => { const s = all().find((x) => x.id === id); if (!s) throw new Error(`There's no stories/${id}.md`); return s; };
const fill = (s: Story, base: string, level: string): string => s.body.replaceAll('%BASE%', base).replaceAll('%H%', level);
const link = (s: Story): string => `<p class="foot"><a class="more" href="read/${s.id}" data-read="${s.id}"><span>Read the full story: </span><b>${esc(s.title)}, ${s.minutes} min</b></a></p>`;

function page(id: string): string {
  const s = find(id), n = find(s.next), url = `${SITE}read/${s.id}`, mail = `mailto:${EMAIL_TEXT}?subject=${encodeURIComponent('Your portfolio')}`;
  const map: Record<string, string> = { TITLE: esc(s.title), ABOUT: esc(s.about), WHERE: esc(s.where), ALT: esc(s.alt), MIN: String(s.minutes), URL: url, PIC: `${SITE}media/read/${s.id}.jpg`, STILL: `/media/read/${s.id}.jpg`, BACK: `../#${s.back}`, NEXT: n.id, NEXT_TITLE: esc(n.title), NEXT_MIN: String(n.minutes), ALSO: s.also ? `<p><a href="${s.also}">${esc(find(s.also).title)}</a>, ${find(s.also).minutes} min</p>` : '', MAIL: mail, BODY: fill(s, '/', 'h2') };
  return readFileSync(join(DIR, 'page.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k: string) => { if (!(k in map)) throw new Error(`stories/page.html asks for ${k}`); return map[k]; });
}

/** Stories that aren't there any more, and where their old addresses go now. */
const MOVED: Record<string, string> = { 'v-lied': 'v-tools', photos: 'security', building: '../' };
const moved = (id: string): string => { const to = MOVED[id], url = to === '../' ? SITE : `${SITE}read/${to}`; return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Aakash Kumar</title><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p><a href="${to}">It’s here now</a></p></body></html>`; };

export default function stories(): Plugin {
  const SHELF = 'virtual:shelf', TEXTS = 'virtual:stories';
  return {
    name: 'stories', enforce: 'pre',
    config: () => ({ build: { rolldownOptions: { input: [join(ROOT, 'index.html'), ...all().map((s) => join(ROOT, 'read', `${s.id}.html`))] } } }),
    resolveId(id) { if (id === SHELF || id === TEXTS) return `\0${id}`; if (PAGE.test(id)) return id; },
    load(id) {
      if (id === `\0${SHELF}`) return `export default ${JSON.stringify(all().map(({ body: _, about: __, no: ___, ...s }) => s))}`; if (id === `\0${TEXTS}`) return `export default ${JSON.stringify(Object.fromEntries(all().map((s) => [s.id, fill(s, '', 'h3')])))}`;
      const m = PAGE.exec(id); if (m) return page(m[1]);
    },
    transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<!--read ([\w-]+)-->/g, (_, id: string) => link(find(id))).replace(/<!--part ([\w-]+)-->/g, (_, n: string) => part(n)) },
    generateBundle() { for (const id of Object.keys(MOVED)) this.emitFile({ type: 'asset', fileName: `read/${id}.html`, source: moved(id) }); },
    configureServer(server) {
      server.watcher.add(DIR); server.watcher.on('change', (f) => { if (!resolve(f).startsWith(DIR)) return; for (const v of [SHELF, TEXTS]) { const m = server.moduleGraph.getModuleById(`\0${v}`); if (m) server.moduleGraph.invalidateModule(m); } server.ws.send({ type: 'full-reload' }); });
      server.middlewares.use((req, res, next) => { const m = /^\/read\/([\w-]+)(?:\.html)?(?:\?.*)?$/.exec(req.url ?? ''); if (m && MOVED[m[1]]) { res.setHeader('Content-Type', 'text/html'); res.end(moved(m[1])); return; } if (!m || !all().some((s) => s.id === m[1])) { next(); return; } server.transformIndexHtml(`/read/${m[1]}.html`, page(m[1])).then((h) => { res.setHeader('Content-Type', 'text/html'); res.end(h); }, next); });
    },
  };
}

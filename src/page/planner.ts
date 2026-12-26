import { clockIn, DAY, DELAY, PART, spoken, tidy, when, type Now } from './clock';

/**
 * What V can do to a plan, without a model: add, move, finish, delete, run late, fill the gaps. One message can hold several
 * of them. These are the app's rules made small enough for a page, so a message they can't read is answered honestly.
 */
export interface Item { title: string; /** minutes into the day, or null while it has no time */ at: number | null; day?: string; done?: boolean; /** changed by the last message */ hot?: boolean }
/** Something V has asked and is waiting for. */
export type Open = { kind: 'time'; title: string } | { kind: 'delete'; titles: string[] };
export interface Reply { items: Item[]; says: string; note: string; changes: number; error?: string; answers?: string[]; open: Open | null }

const FILLER = /^(?:ok(?:ay)?|hey|hi|so|also|please|pls|can you|could you|i (?:need|have|want|got) to|i gotta|gotta|need to|have to|add|put|schedule|book|remind me(?: to| about)?|to)\b[\s,]*/i, SPLIT = /\s*(?:[,;\n]|\.\s|\band then\b|\bthen\b|\band\b|&)\s*/i;
const CHAT = /^(?:who|what|why|how|when|where|are you|do you|hi|hello|hey|thanks|thank you|lol|test)\b|\?$/i, SMALL = new Set(['the', 'and', 'with', 'for', 'my', 'that', 'thing', /* or “call mom” is taken for “call Nani” */ 'call', 'text', 'buy', 'get', 'meet', 'email', 'finish']);
const words = (s: string): string[] => (s.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !SMALL.has(w)), cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const list = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const naked = (s: string): string => { let t = s.trim(); for (let was = ''; was !== t;) { was = t; t = t.replace(FILLER, ''); } return t; };
/** The clause without its time. */
const titleOf = (s: string): string => { const t = naked(s).replace(DELAY, ' ').replace(DAY, ' ').replace(PART, ' '), c = clockIn(t); return cap((c ? t.replace(c[0], ' ') : t).replace(/\s+(?:to|at|by|for|on)\s*$/i, '').replace(/[.?!]+$/, '').replace(/\s+/g, ' ').trim()).slice(0, 34); };
const order = (a: Item, b: Item): number => (a.day ? 1 : 0) - (b.day ? 1 : 0) || (a.at ?? 9e3) - (b.at ?? 9e3);
export const label = (i: Item): string => [i.day ? cap(i.day) : '', i.at === null ? '' : spoken(i.at)].filter(Boolean).join(', ');

export function tell(said: string, now: Now, before: Item[], open: Open | null): Reply {
  const nowT = now.hour * 60 + now.minute, text = tidy(said.trim()), items: Item[] = before.map((i) => ({ ...i, hot: false })), /* what changed, by title: planning a thing that was only just added is still one line */ did = new Map<string, string>(), find = (s: string): Item | undefined => { const w = words(s); return items.find((i) => !i.done && words(i.title).some((x) => w.includes(x))); };
  const reply = (says: string, note: string, more: Partial<Reply> = {}): Reply => ({ items: [...items].sort(order), says, note, changes: did.size, open: null, ...more });
  let ask: { title: string; question: string; answers: string[]; error: string } | null = null, missing = '';
  /** Puts one thing at the time its words say. */
  const place = (title: string, clause: string, must: boolean): void => {
    const w = when(clause, now, `${title} ${clause}`), had = find(title);
    if (w.kind === 'ask' || w.kind === 'past' || (w.kind === 'none' && must)) { ask ??= { title: had?.title ?? title, ...(w.kind === 'ask' ? { question: w.question, answers: w.answers, error: 'ambiguous' } : w.kind === 'past' ? { question: 'That time has passed. When instead?', answers: ['in 20 minutes', 'tomorrow at 9 am'], error: 'time_in_past' } : { question: `What time for ${title}?`, answers: ['in 20 minutes', 'at 8 pm'], error: 'time_required' }) }; return; }
    const i = had ?? { title, at: null }; if (!had) items.push(i); i.hot = true; if (w.kind === 'at') { i.at = w.t; i.day = w.on === 'today' ? undefined : w.on; } did.set(i.title, w.kind === 'at' ? `${i.title} ${i.day ? `${i.day} ` : ''}at ${spoken(w.t)}` : `${i.title}, no time yet`);
  };

  if (open?.kind === 'delete') { if (/^(?:yes|yep|yeah|do it|sure)\b/i.test(text)) { for (const t of open.titles) { items.splice(items.findIndex((i) => i.title === t), 1); did.set(t, t); } return reply('Deleted.', 'Your yes did that, not the model.'); } if (/^(?:no|nope|keep|don)/i.test(text)) return reply('Okay, I left it alone.', 'Nothing changed.'); }
  if (open?.kind === 'time' && when(text, now, open.title).kind !== 'none' && !titleOf(text)) { place(open.title, text, true); }
  else {
    const late = /\b(?:late|behind|delayed)\b/i.test(text), wipe = /\b(?:delete|clear|remove|wipe|cancel)\b\s*(.*)/i.exec(text);
    if (late) { const n = /(\d{1,3})\s*(h)?/i.exec(text), by = n ? Number(n[1]) * (n[2] ? 60 : 1) : /half an hour/i.test(text) ? 30 : /hour/i.test(text) ? 60 : 30; for (const i of items) if (i.at !== null && !i.day && !i.done && i.at > nowT && i.at + by < 1440) { i.at += by; i.hot = true; did.set(i.title, i.title); } return did.size ? reply(`No stress. I moved ${list([...did.values()])} by ${by} minutes.`, 'That’s the scheduler, not the AI.') : reply('Nothing left with a time, so there’s nothing to move.', 'Nothing changed.'); }
    if (wipe) { const all = /\b(?:everything|all|day|today)\b/i.test(wipe[1]), hit = all ? items.filter((i) => !i.done) : [find(wipe[1])].filter((i): i is Item => !!i); if (!hit.length) return reply(`I can’t find ${wipe[1] || 'that'} on your plan.`, 'Nothing changed.'); return reply(all ? `Delete all ${hit.length} things?` : `Delete ${hit[0].title}?`, 'Deleting waits for your yes. Nothing has happened yet.', { error: 'needs_confirmation', answers: ['Yes, delete it', 'Keep it'], open: { kind: 'delete', titles: hit.map((i) => i.title) } }); }
    if (/\bwhat(?:['’]?s| is)?\b.*\b(?:left|next|today|plan)\b/i.test(text)) { const left = items.filter((i) => !i.done && !i.day); return reply(left.length ? `${left.length} to go: ${list(left.map((i) => (i.at === null ? i.title : `${i.title} at ${spoken(i.at)}`)))}.` : 'Nothing left. You’re done for today.', 'It read your plan. Nothing changed.'); }
    if (/\b(?:tired|lighten|too much|exhausted|easy day)\b/i.test(text)) { const i = [...items].reverse().find((x) => !x.done && !x.day); if (!i) return reply('Your day’s already empty. Go rest.', 'Nothing changed.'); i.day = 'tomorrow'; i.at = null; i.hot = true; did.set(i.title, i.title); return reply(`Okay, ${i.title} can wait till tomorrow.`, 'That’s the scheduler, not the AI.'); }
    let fill = false; if (CHAT.test(text) && !/\bremind me\b|\bplan\b/i.test(text)) return reply('That one needs the real V. Here I can add, move, finish, plan and delete.', 'This page runs my rules, with no model behind them.');
    for (const part of text.split(SPLIT).map((s) => s.trim()).filter(Boolean)) {
      if (/\bplan\b/i.test(part)) { fill = true; continue; }
      const done = /^(?:i(?:['’]?m|['’]?ve)?\s+)?(?:just\s+)?(?:done with|done|finished|completed|did|tick off)\s+(.+)/i.exec(part); if (done) { const i = find(done[1]); if (i) { i.done = i.hot = true; did.set(i.title, `${i.title} ticked off`); } else missing = done[1]; continue; }
      const move = /^(?:move|push|shift|reschedule|change|postpone)\s+(.+?)\s+(?:to|at|for|till|until)\s+(.+)/i.exec(naked(part)); if (move) { const i = find(move[1]); if (i) place(i.title, move[2], true); else missing = move[1]; continue; }
      const title = titleOf(part), last = items[items.length - 1]; if (!title) continue; /* "call mum and dad" is one thing */ if (did.size && last?.hot && last.at === null && !/\s/.test(title) && /^(?:call|text|meet|email)\b/i.test(last.title) && when(part, now).kind === 'none') { did.delete(last.title); last.title += ` and ${title.toLowerCase()}`; did.set(last.title, `${last.title}, no time yet`); continue; }
      place(title, part, /\bremind me\b/i.test(part));
    }
    /* the gaps get filled in order, an hour at a time, and nothing that has a time is touched */
    if (fill) { let t = Math.ceil((Math.max(nowT, 480) + 10) / 15) * 15; for (const i of items.filter((x) => x.at === null && !x.done && !x.day)) { for (let f; (f = items.find((x) => x.at !== null && !x.day && !x.done && Math.abs(x.at - t) < 60));) t = f.at! + 60; if (t > 1320) break; i.at = t; i.hot = true; did.set(i.title, `${i.title} at ${spoken(t)}`); t += 60; } if (!did.size) return reply('Everything already has a time.', 'Nothing changed.'); }
  }
  const saved = did.size ? `Done. ${list([...did.values()])}.` : '', two = items.find((i) => i.hot && i.at !== null && !i.done && items.some((x) => x !== i && !x.done && x.at === i.at && x.day === i.day)), other = two && items.find((x) => x !== two && !x.done && x.at === two.at && x.day === two.day); if (ask) { const { title, question, answers, error } = ask as { title: string; question: string; answers: string[]; error: string }; return reply([saved, `${saved ? `${title}: ` : ''}${question}`].filter(Boolean).join(' '), 'The model isn’t allowed to guess a time, so V has to ask.', { error, answers, open: { kind: 'time', title } }); }
  if (missing) return reply([saved, `I can’t find ${missing} on your plan.`].filter(Boolean).join(' '), 'V doesn’t pretend it did something.', { error: 'not_found' }); if (!did.size) return reply('I didn’t get that. Try “gym at 7 and call mom”.', 'Nothing changed.');
  return reply(two && other ? `${saved} Heads up, ${other.title} is at the same time.` : saved, 'V only says “done” after the planner confirms it was saved.');
}

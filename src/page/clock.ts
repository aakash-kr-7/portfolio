/**
 * The part of V that isn't a model. Ported from Asweare's time-phrases.ts and assistant-actions.ts: what a person's words
 * say about time is worked out in code, and the model isn't allowed to fill a gap in it. A bare hour is asked about only
 * while both halves of the day are still ahead; no time at all is asked about every time.
 */
export interface Now { hour: number; minute: number }
export interface Call { tool: string; args: Array<[string, string]> }
export type Outcome =
  | { kind: 'done'; says: string; note: string }
  | { kind: 'ask'; error: string; says: string; note: string; answers: string[] }
  | { kind: 'wait'; error: string; says: string; note: string; answers: string[] }
  | { kind: 'model'; says: string; note: string };
export interface Turn { call: Call | null; out: Outcome }

const MORNING = /\b(?:breakfast|wake|sunrise|morning|alarm)\b/i, EVENING = /\b(?:dinner|supper|drinks|movie|party|evening|night|bed|sleep)\b/i;
const at = (h: number, m: number): number => h * 60 + m, spoken = (t: number): string => { const h = Math.floor(t / 60), m = t % 60; return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const DELAY = /\bin (?:(an?|\d{1,3}) )?(half an hour|min(?:ute)?s?|h(?:ou)?rs?)\b/i, CLOCK = /\b(?:at |by )?(noon|midday|midnight|(\d{1,2})(?::([0-5]\d))? ?(a\.?m\.?|p\.?m\.?)?(?: o['’]?clock)?)(?=\s|$|[.,!?])/i;
const DAY = /\b(?:on )?(today|tomorrow|tonight|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i, PART = /\b(?:in the |this )?(morning|afternoon|evening)\b/i;

/** "2 pills at 9" is nine o'clock: a number on its own only counts as a time if it's the whole answer. */
const clockIn = (s: string): RegExpExecArray | null => { for (let from = 0; from < s.length;) { const c = CLOCK.exec(s.slice(from)); if (!c) return null; if (/^(?:at|by) |noon|mid|[ap]\.?m|:|clock/i.test(c[0]) || c[0].trim() === s.trim()) return c; from += c.index + c[0].length; } return null; };
type When = { kind: 'at'; label: string; words: string } | { kind: 'ask'; question: string; answers: string[]; words: string } | { kind: 'none' } | { kind: 'past' };
/** What the words say about time, and nothing they don't. */
export function when(said: string, now: Now, about = said): When {
  const nowT = at(now.hour, now.minute), delay = DELAY.exec(said);
  if (delay) { const n = /half/.test(delay[2]) ? 30 : (/^an?$/i.test(delay[1] ?? 'a') ? 1 : Number(delay[1])) * (/^h/i.test(delay[2]) ? 60 : 1), t = nowT + n; return { kind: 'at', label: `${t >= 1440 ? 'tomorrow' : 'today'} at ${spoken(t % 1440)}`, words: delay[0] }; }
  const day = DAY.exec(said), part = PART.exec(said)?.[1] ?? (/tonight/i.test(day?.[0] ?? '') ? 'night' : null), named = day && !/today|tonight/i.test(day[1]) ? day[1].toLowerCase() : null, rest = day ? said.replace(day[0], ' ') : said, c = clockIn(rest);
  if (!c) return { kind: 'none' }; const words = [c[0].trim(), day?.[0].trim()].filter(Boolean).join(' '), on = named ? (named === 'tomorrow' ? 'tomorrow' : `on ${named.replace(/\b[mtwfs]/g, (x) => x.toUpperCase())}`) : 'today', done = (t: number, d = on): When => ({ kind: 'at', label: `${d} at ${spoken(t)}`, words });
  if (/noon|midday/i.test(c[1])) return on === 'today' && 720 <= nowT ? done(720, 'tomorrow') : done(720); if (/midnight/i.test(c[1])) return done(0, on === 'today' ? 'tomorrow' : on);
  const h = Number(c[2]), m = Number(c[3] ?? 0), half = c[4]?.[0].toLowerCase(); if (h > 23) return { kind: 'none' };
  const roll = (t: number): When => (on !== 'today' || t > nowT ? done(t) : day ? { kind: 'past' } : done(t, 'tomorrow'));
  if (half) return h < 1 || h > 12 ? { kind: 'none' } : roll(at(h % 12 + (half === 'p' ? 12 : 0), m)); if (h === 0 || h > 12) return roll(at(h, m)); if (h === 12) return roll(at(12, m));
  const early = at(h, m), late = at(h + 12, m); if (part) return roll(/morning/i.test(part) ? early : late);
  const sensible = MORNING.test(about) && h >= 4 ? early : EVENING.test(about) ? late : h <= 6 ? late : early; if (on !== 'today') return done(sensible);
  const ahead = [early, late].filter((t) => t > nowT); if (ahead.length === 2) return { kind: 'ask', question: `Do you mean ${spoken(early)} or ${spoken(late)}?`, answers: [spoken(early), spoken(late)], words };
  if (ahead.length === 1 && !(MORNING.test(about) && h >= 5 && !day)) return done(ahead[0]); return day ? { kind: 'past' } : done(sensible, 'tomorrow');
}
/** What the sentence is about, once "remind me to" and the time are taken out of it. */
const subject = (said: string): string => { const s = said.replace(/^.*?\bremind me\b/i, '').replace(DELAY, ' ').replace(DAY, ' ').replace(PART, ' '), c = clockIn(s); return (c ? s.replace(c[0], ' ') : s).replace(/^\s*(?:to|about|that|of)\b/i, '').replace(/[.?!]+$/, '').replace(/\s+/g, ' ').trim(); };

/** Bad spelling gets fixed before anything reads the time, and without asking a model. */
const SPELL: Array<[RegExp, string]> = [[/\b(?:tmrw|tmr|tmrrw|tmmrw|tomo|tomorow|tommorow|tommorrow|tomorro|tomorrw|2moro|2mrw)\b/gi, 'tomorrow'], [/\b(?:2day|tday)\b/gi, 'today'], [/\b(?:tonite|2nite)\b/gi, 'tonight'], [/\b(\d{1,3}) ?(?:minuts?|minuets?|mintues?|mins?)\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?m\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?h\b/gi, '$1 hours'], [/\b(?:wensday|wednsday)\b/gi, 'Wednesday'], [/\b(?:thurday|thrusday)\b/gi, 'Thursday'], [/\b(?:tusday|teusday)\b/gi, 'Tuesday'], [/\b(?:saterday|satruday)\b/gi, 'Saturday'], [/\bfirday\b/gi, 'Friday']];
export const tidy = (s: string): string => SPELL.reduce((x, [a, b]) => x.replace(a, b), s);

/** One message to V. `open` is a reminder still waiting for its time. */
export function ask(said: string, now: Now, open: string | null = null): Turn & { open: string | null } {
  const text = tidy(said.trim()), wipe = /\b(?:delete|clear|remove|wipe)\b(.*)/i.exec(text);
  if (/^(?:yes|yep|do it|yes, delete it)\b/i.test(text)) return { open: null, call: null, out: { kind: 'done', says: 'Deleted.', note: 'Your yes did that, not the model.' } }; if (/^(?:no|keep)\b/i.test(text)) return { open: null, call: null, out: { kind: 'done', says: 'Okay, I left it alone.', note: 'Nothing changed.' } };
  if (wipe) return { open: null, call: { tool: 'change_tasks', args: [['action', 'delete'], ['title', wipe[1].trim().replace(/[.?!]+$/, '') || 'that']] }, out: { kind: 'wait', error: 'needs_confirmation', says: `Delete ${wipe[1].trim().replace(/[.?!]+$/, '') || 'that'}?`, note: 'Deleting waits for your yes. Nothing has happened yet.', answers: ['Yes, delete it', 'Keep it'] } };
  const reminder = /\bremind me\b/i.test(text); if (!reminder && open === null) return { open: null, call: null, out: { kind: 'model', says: 'That one needs the real V.', note: 'This demo has the rules but no model behind it. It only understands reminders and deleting.' } };
  const title = open ?? subject(text), w = when(text, now, `${title} ${text}`), call: Call = { tool: 'change_tasks', args: [['action', 'remind'], ['title', title || '?']] }; if (w.kind === 'at' || w.kind === 'ask') call.args.push(['time', w.words]);
  if (!title) return { open: null, call, out: { kind: 'ask', error: 'title_required', says: 'What should I remind you about?', note: 'No title, so nothing was saved.', answers: ['Remind me to call Nani at 8 pm'] } };
  if (w.kind === 'none') return { open: title, call, out: { kind: 'ask', error: 'time_required', says: 'What time should I remind you?', note: 'You didn’t say when, and the model isn’t allowed to pick a time for you.', answers: ['in 20 minutes', 'at 8 pm'] } };
  if (w.kind === 'past') return { open: title, call, out: { kind: 'ask', error: 'time_in_past', says: 'That time has passed. When should I remind you instead?', note: 'Nothing was saved.', answers: ['in 20 minutes', 'tomorrow at 9 am'] } };
  if (w.kind === 'ask') return { open: title, call, out: { kind: 'ask', error: 'ambiguous', says: w.question, note: 'Both are still ahead today, so code stops the call and V has to ask.', answers: w.answers } };
  return { open: null, call, out: { kind: 'done', says: `Okay. I’ll remind you to ${title} ${w.label}.`, note: 'V only says this after the planner confirms the reminder was saved.' } };
}

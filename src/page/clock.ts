/**
 * The part of V that isn't a model. Ported from Asweare's time-phrases.ts and assistant-actions.ts: what a person's words
 * say about time is worked out in code, and the model isn't allowed to fill a gap in it. A bare hour is asked about only
 * while both halves of the day are still ahead; no time at all is asked about every time.
 */
export interface Now { hour: number; minute: number }
const MORNING = /\b(?:breakfast|wake|sunrise|morning|alarm)\b/i, EVENING = /\b(?:dinner|supper|drinks|movie|party|evening|night|bed|sleep)\b/i;
const at = (h: number, m: number): number => h * 60 + m;
export const spoken = (t: number): string => { const h = Math.floor(t / 60), m = t % 60; return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; };
export const DELAY = /\bin (?:(an?|\d{1,3}) )?(half an hour|min(?:ute)?s?|h(?:ou)?rs?)\b/i, CLOCK = /\b(?:at |by )?(noon|midday|midnight|(\d{1,2})(?::([0-5]\d))? ?(a\.?m\.?|p\.?m\.?)?(?: o['’]?clock)?)(?=\s|$|[.,!?])/i;
export const DAY = /\b(?:on )?(today|tomorrow|tonight|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i, PART = /\b(?:in the |this )?(morning|afternoon|evening)\b/i;

/** "2 pills at 9" is nine o'clock: a number on its own only counts as a time if it's the whole answer. */
export const clockIn = (s: string): RegExpExecArray | null => { for (let from = 0; from < s.length;) { const c = CLOCK.exec(s.slice(from)); if (!c) return null; if (/^(?:at|by) |noon|mid|[ap]\.?m|:|clock/i.test(c[0]) || c[0].trim() === s.trim()) return c; from += c.index + c[0].length; } return null; };
type When = { kind: 'at'; /** minutes into the day */ t: number; /** today, tomorrow or a named day */ on: string; words: string } | { kind: 'ask'; question: string; answers: string[]; words: string } | { kind: 'none' } | { kind: 'past' };
/** What the words say about time, and nothing they don't. */
export function when(said: string, now: Now, about = said): When {
  const nowT = at(now.hour, now.minute), delay = DELAY.exec(said);
  if (delay) { const n = /half/.test(delay[2]) ? 30 : (/^an?$/i.test(delay[1] ?? 'a') ? 1 : Number(delay[1])) * (/^h/i.test(delay[2]) ? 60 : 1), t = nowT + n; return { kind: 'at', t: t % 1440, on: t >= 1440 ? 'tomorrow' : 'today', words: delay[0] }; }
  const day = DAY.exec(said), part = PART.exec(said)?.[1] ?? (/tonight/i.test(day?.[0] ?? '') ? 'night' : null), named = day && !/today|tonight/i.test(day[1]) ? day[1].toLowerCase() : null, rest = day ? said.replace(day[0], ' ') : said, c = clockIn(rest);
  if (!c) return { kind: 'none' }; const words = [c[0].trim(), day?.[0].trim()].filter(Boolean).join(' '), on = named ? (named === 'tomorrow' ? 'tomorrow' : `on ${named.replace(/\b[mtwfs]/g, (x) => x.toUpperCase())}`) : 'today', done = (t: number, d = on): When => ({ kind: 'at', t, on: d, words });
  if (/noon|midday/i.test(c[1])) return on === 'today' && 720 <= nowT ? done(720, 'tomorrow') : done(720); if (/midnight/i.test(c[1])) return done(0, on === 'today' ? 'tomorrow' : on);
  const h = Number(c[2]), m = Number(c[3] ?? 0), half = c[4]?.[0].toLowerCase(); if (h > 23) return { kind: 'none' };
  const roll = (t: number): When => (on !== 'today' || t > nowT ? done(t) : day ? { kind: 'past' } : done(t, 'tomorrow'));
  if (half) return h < 1 || h > 12 ? { kind: 'none' } : roll(at(h % 12 + (half === 'p' ? 12 : 0), m)); if (h === 0 || h > 12) return roll(at(h, m)); if (h === 12) return roll(at(12, m));
  const early = at(h, m), late = at(h + 12, m); if (part) return roll(/morning/i.test(part) ? early : late);
  const sensible = MORNING.test(about) && h >= 4 ? early : EVENING.test(about) ? late : h <= 6 ? late : early; if (on !== 'today') return done(sensible);
  const ahead = [early, late].filter((t) => t > nowT); if (ahead.length === 2) return { kind: 'ask', question: `Do you mean ${spoken(early)} or ${spoken(late)}?`, answers: [spoken(early), spoken(late)], words };
  if (ahead.length === 1 && !(MORNING.test(about) && h >= 5 && !day)) return done(ahead[0]); return day ? { kind: 'past' } : done(sensible, 'tomorrow');
}
/** Bad spelling gets fixed before anything reads the time, and without asking a model. */
const SPELL: Array<[RegExp, string]> = [[/\b(?:tmrw|tmr|tmrrw|tmmrw|tomo|tomorow|tommorow|tommorrow|tomorro|tomorrw|2moro|2mrw)\b/gi, 'tomorrow'], [/\b(?:2day|tday)\b/gi, 'today'], [/\b(?:tonite|2nite)\b/gi, 'tonight'], [/\b(\d{1,3}) ?(?:minuts?|minuets?|mintues?|mins?)\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?m\b/gi, '$1 minutes'], [/\b(in \d{1,3}) ?h\b/gi, '$1 hours'], [/\b(?:wensday|wednsday)\b/gi, 'Wednesday'], [/\b(?:thurday|thrusday)\b/gi, 'Thursday'], [/\b(?:tusday|teusday)\b/gi, 'Tuesday'], [/\b(?:saterday|satruday)\b/gi, 'Saturday'], [/\bfirday\b/gi, 'Friday']];
export const tidy = (s: string): string => SPELL.reduce((x, [a, b]) => x.replace(a, b), s);

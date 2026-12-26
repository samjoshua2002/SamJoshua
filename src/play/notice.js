// What a character notices about you while you play, said in their own words or not at all: your habits, your nerves, your last game against them. Facts come from the board and from games kept on this device.
import { WORTH } from './worth.js';
import { PEOPLE } from './people.js';
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const MOOD = { bigtook: 'mad', took: 'oops', check: 'scare', checks: 'mad', fast: 'smug', slow: 'bored', ahead: 'sad', behind: 'smug', hints: 'laugh', queen: 'wow', twice: 'giggle', castle: 'smug', odd: 'laugh', again: 'hello', lostlast: 'smug', wonlast: 'menace', many: 'laugh', quiet: 'think', push: 'wow', knight: 'laugh' };
/** Watches one game. `bot` is who you play, `you` your name, `past` your earlier games against them, newest last. */
export function watch(bot, you, past = []) {
  const { said, tic: TIC } = PEOPLE[bot] ?? { said: {} }, used = new Map(), once = new Set(); let checks = 0, since = 9, lastKey = '';
  /** Null when this one has nothing to say about it. */
  const line = (key, more = {}) => { const l = said[key]; if (!l) return null; const seen = used.get(key) ?? []; let left = l.map((_, i) => i).filter(i => !seen.includes(i)); if (!left.length) { left = l.map((_, i) => i); seen.length = 0; } const i = left[Math.floor(Math.random() * left.length)]; used.set(key, [...seen, i]); lastKey = key; const t = l[i].replace(/\{(\w)\}/g, (_, k) => ({ n: you, ...more })[k] ?? ''); return { text: TIC && !TIC.some(x => t.startsWith(x)) && !/^(\.\.\.|My )/.test(t) && Math.random() < .3 ? `${TIC[Math.floor(Math.random() * TIC.length)]} ${t}` : t, mood: MOOD[key] ?? 'nod' }; };
  return {
    /** Something to open with when you have met before, or null. */
    hello() { const h = new Date().getHours(), l = past.at(-1); if (h < 5 && Math.random() < .5) return line('late') ?? line('again'); if (!l) return null; const n = past.length + 1; if (n > 3 && Math.random() < .35) return line('many', { c: n }) ?? line('again'); return line(l.won === 1 ? 'wonlast' : l.won === -1 && said.lostlast ? 'lostlast' : 'again'); },
    /** Your move `i`, the position `before` it, the moves so far, seconds spent, points you are ahead by, and hints used. */
    move({ i, before, line: all, spent, lead, hints }) {
      since++; const ply = all.length, p = Math.abs(before.b[i.m.from]) || 0, q = i.m.rook >= 0 ? 0 : Math.abs(before.b[i.m.to]), mine = all[ply - 3], m = i.san.replace(/[+#]/g, ''), one = (k, more) => once.has(k) || !said[k] ? null : (once.add(k), line(k, { m, p: NAMES[p], q: NAMES[q], ...more })), say = (k, more) => line(k, { m, p: NAMES[p], q: NAMES[q], ...more }), some = (c, f) => Math.random() < c ? f() : null; let r = null;
      if (/\+/.test(i.san)) { checks++; r = checks > 1 ? say('checks', { c: checks }) : say('check'); } else if (q && WORTH[q] >= 5 && WORTH[q] > WORTH[p]) r = say('bigtook'); else if (q && WORTH[q] >= 3 && since > 1) r = say(WORTH[q] === WORTH[p] ? 'trade' : 'took'); else if (hints > 1 && !once.has('h' + hints)) { once.add('h' + hints); r = say('hints', { c: hints }); }
      r ??= ply <= 2 ? some(.8, () => say(m === 'e4' || m === 'e5' ? 'e4' : m === 'd4' || m === 'd5' ? 'd4' : /^(Nf3|c4|Nf6|c5|e6|c6|g3|g6)$/.test(m) ? 'quiet' : 'odd')) : null; r ??= /^O-O/.test(m) ? one('castle') : null; r ??= p === 5 && ply < 12 ? one('queen') : null; r ??= lead >= 6 ? one('ahead', { c: lead }) : lead <= -6 ? one('behind', { c: -lead }) : null; if (r) { since = 0; return r; }
      if (since < 2) return null; if (spent > 25) r = some(.7, () => say('slow')); else if (spent < 1.3 && ply > 8) r = some(.35, () => say('fast'));
      r ??= p === 2 && /^N[ah]/.test(m) ? one('knight') : null; r ??= mine && ply < 24 && mine.m && mine.m.to === i.m.from ? some(.6, () => say('twice')) : null; r ??= p === 1 && [2, 5].includes(Math.floor(i.m.to / 8)) && ply > 16 ? some(.5, () => one('push')) : null; r ??= i.pos.b.filter ? (i.pos.b.filter(x => x).length < 13 ? one('ends') : null) : null; r ??= lastKey === 'quiet' ? null : some(.5, () => say('quiet')); if (r) since = 0; return r;
    },
  };
}

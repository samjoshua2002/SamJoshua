// Adding up what was played: streaks, results, accuracy, openings and the best move. Plain sums over the log in store.js; nothing here touches the page.
import { ORDER } from './bots.js';
import { speed, Match } from './match.js';
import { openingOf } from './openings.js';
import { toFen } from './rules.js';
export const SPEEDS = ['Bullet', 'Blitz', 'Rapid', 'Classical', 'Daily', 'No clock'];
export const dayOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12)); };

/** One line of the log for a finished game. `won` is 1, 0 or -1 for you, and null when two people shared the screen. */
export function entry(g, match = Match.load(g.save)) {
  const r = match.result ?? { winner: 0, how: '' }, n = match.line; return { id: g.id, at: g.left ?? n.at(-1)?.at ?? Date.now(), me: g.me, won: g.me === 2 ? null : Math.sign(r.winner * g.me), how: r.how, kind: match.variant, speed: speed(match.time), foe: g.foe.kind, level: g.foe.level ?? 0, name: g.foe.kind === 'friend' ? g.names[g.me > 0 ? 1 : 0] : '', moves: g.me === 2 ? Math.ceil(n.length / 2) : n.filter((_, i) => (i % 2 === (match.first.turn > 0 ? 0 : 1)) === (g.me > 0)).length, opening: match.variant === 'standard' ? openingOf(n) : null, acc: null, kinds: null, best: null };
}
/** Special modes are left out of the accuracy numbers: only standard chess and Chess960 are judged by Stockfish. */
export const JUDGED = ['standard', 'chess960'];
/** How accurate one side was, 0 to 100. Moves made while the game was swinging count for more, and one terrible move is not hidden by many easy ones.
    `first` is who moved first, `side` whose moves to count. A mark holds acc for the move and w, White's winning chance after it, w0 before it. */
export function accuracy(marks, first, side) {
  const all = marks.map((m, i) => ({ m, i })).filter(x => x.m), wins = all.length ? [all[0].m.w0 ?? .5, ...all.map(x => x.m.w ?? .5)].map(x => x * 100) : [], size = Math.max(2, Math.min(8, Math.round(all.length / 10)));
  const list = all.map(({ m, i }, n) => { const from = Math.max(0, Math.min(n + 1 - size + 1, wins.length - size)), l = wins.slice(from, from + size), avg = l.reduce((a, b) => a + b, 0) / l.length; return { mine: (i % 2 ? first : -first) === side, acc: m.acc, k: Math.max(.5, Math.min(12, Math.sqrt(l.reduce((a, b) => a + (b - avg) ** 2, 0) / l.length))) }; }).filter(x => x.mine);
  if (!list.length) return null; const even = list.reduce((s, x) => s + x.acc * x.k, 0) / list.reduce((s, x) => s + x.k, 0), harsh = list.length / list.reduce((s, x) => s + 1 / Math.max(1, x.acc), 0); return Math.round((even + harsh) / 2);
}
const RANK = { brilliant: 2, great: 1 };
/** What a review adds to that line: how accurate you were, how many moves of each kind, and the finest one. */
export function digest(match, marks, me) {
  if (me === 2) return {}; const first = match.first.turn, mine = marks.map((m, i) => ({ m, i })).filter(({ m, i }) => m && (i % 2 === 1 ? first : -first) === me); if (!mine.length) return {}; const kinds = {}; let best = null;
  for (const { m, i } of mine) { kinds[m.kind] = (kinds[m.kind] ?? 0) + 1; if (RANK[m.kind] && (!best || RANK[m.kind] > RANK[best.kind] || (m.kind === best.kind && (m.gap ?? 0) > best.gap))) { const l = match.line[i - 1], after = l.pos; best = { ply: i, no: Math.ceil((i + (first > 0 ? 0 : 1)) / 2), side: me, san: l.san, kind: m.kind, gap: m.gap ?? 0, from: l.m.from, to: l.m.to, fen: toFen(after), variant: match.variant }; } }
  return { acc: accuracy(marks, first, me), kinds, best, v: 2 };
}

/** Days in a row with a finished game or a solved puzzle. A streak is alive until the end of the day after its last one. */
export function streak(days, today = dayOf(Date.now())) {
  const on = d => !!days[d] && (days[d].g > 0 || days[d].p > 0), all = Object.keys(days).filter(on).sort(); let best = 0, run = 0, last = ''; for (const d of all) { run = last && shift(last, 1) === d ? run + 1 : 1; best = Math.max(best, run); last = d; }
  let now = 0, d = on(today) ? today : shift(today, -1); while (on(d)) { now++; d = shift(d, -1); } return { now, best, today: on(today), days: all.length };
}
/** The last `weeks` weeks, Monday first, as columns of seven days. Days still to come are null. */
export function calendar(days, weeks, today = dayOf(Date.now())) {
  const [y, m, d] = today.split('-').map(Number), wd = (new Date(y, m - 1, d, 12).getDay() + 6) % 7, start = shift(today, -wd - (weeks - 1) * 7); return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, i) => { const day = shift(start, w * 7 + i); return day > today ? null : { day, g: days[day]?.g ?? 0, p: days[day]?.p ?? 0 }; }));
}
const tally = l => ({ n: l.length, won: l.filter(g => g.won > 0).length, drawn: l.filter(g => g.won === 0).length, lost: l.filter(g => g.won < 0).length }), mean = l => l.length ? Math.round(l.reduce((s, x) => s + x, 0) / l.length) : null;
export const score = t => t.n ? Math.round((t.won + t.drawn / 2) / t.n * 100) : 0;
const top = (l, by) => { const m = new Map(); for (const g of l) { const k = by(g); if (k) m.set(k, [...(m.get(k) ?? []), g]); } return [...m].map(([name, x]) => ({ name, ...tally(x) })).sort((a, b) => b.n - a.n || b.won - a.won || a.name.localeCompare(b.name)); };
/** Everything the page and the recap show, for one stretch of time. */
export function sum({ log, days, puzzles }, since = 0, until = Infinity) {
  const all = log.filter(g => g.at >= since && g.at < until).sort((a, b) => a.at - b.at), mine = all.filter(g => g.won !== null), graded = mine.filter(g => g.acc !== null && !g.unread && JUDGED.includes(g.kind)), kinds = {}, from = since ? dayOf(since) : '', to = until === Infinity ? '9' : dayOf(until), d = Object.fromEntries(Object.entries(days).filter(([k]) => k >= from && k < to));
  for (const g of graded) for (const k in g.kinds) kinds[k] = (kinds[k] ?? 0) + g.kinds[k];
  let best = null; for (const g of graded) if (g.best && (!best || RANK[g.best.kind] > RANK[best.kind] || (g.best.kind === best.kind && g.best.gap > best.gap))) best = { ...g.best, id: g.id, at: g.at, foe: g.foe, level: g.level, name: g.name };
  let run = 0, wins = 0; for (const g of mine) { run = g.won > 0 ? run + 1 : 0; wins = Math.max(wins, run); } const beaten = mine.filter(g => g.won > 0 && g.foe === 'computer'), hardest = beaten.reduce((a, g) => !a || ORDER.indexOf(g.level) > ORDER.indexOf(a.level) ? g : a, null), finest = graded.reduce((a, g) => !a || g.acc > a.acc ? g : a, null), p = Object.values(d);
  return { games: all.length, shared: all.length - mine.length, moves: all.reduce((s, g) => s + g.moves, 0), ...tally(mine), wins, speeds: SPEEDS.map(s => ({ name: s, ...tally(mine.filter(g => g.speed === s)) })).filter(s => s.n), white: tally(mine.filter(g => g.me > 0)), black: tally(mine.filter(g => g.me < 0)), openings: { white: top(mine.filter(g => g.me > 0), g => g.opening), black: top(mine.filter(g => g.me < 0), g => g.opening), all: top(mine, g => g.opening) }, kindsOf: top(all, g => g.kind), hardest, finest,
    acc: mean(graded.map(g => g.acc)), accWhite: mean(graded.filter(g => g.me > 0).map(g => g.acc)), accBlack: mean(graded.filter(g => g.me < 0).map(g => g.acc)), graded: graded.length, recent: graded.slice(-20).map(g => ({ id: g.id, acc: g.acc, won: g.won, at: g.at })), kinds, best, streak: streak(d), puzzles: { solved: p.reduce((s, x) => s + (x.p ?? 0), 0), tried: p.reduce((s, x) => s + (x.t ?? 0), 0), run: puzzles.run, best: puzzles.best }, active: p.filter(x => x.g || x.p).length };
}

// The computer players, one for each level. All of them read the board with the same engines; what differs is how far they look, what they like, what they overlook and what they say.
import { P, Q, K, inCheck, play, toUci } from './rules.js';
import { PEOPLE } from './people.js';
/* like: how many hundredths of a pawn a bot will give up for a kind of move. noise: how far off its judgement can be. slip: how often it is careless. pace: how long it takes over a move. */
export const BOTS = [null,
  { name: 'Koichi', like: { pawn: 45, castle: -30 }, noise: 320, slip: .2, pace: .8, book: ['a2a4', 'h2h4', 'e2e4 e7e5 a2a3', 'e2e4 a7a6', 'd2d4 h7h5'] },
  { name: 'Ermes', teach: true, like: { develop: 25, castle: 35, trade: 5 }, noise: 130, slip: .1, pace: 1, book: ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6', 'd2d4 d7d5 c2c4 e7e6', 'e2e4 c7c5 g1f3 d7d6'] },
  { name: 'Polnareff', like: { check: 60, near: 26, take: 12, trade: -35, storm: 14, castle: -8 }, noise: 60, slip: .1, pace: .45, book: ['e2e4 e7e5 f2f4 e5f4 g1f3', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4', 'e2e4 c7c5 d2d4 c5d4 c2c3', 'd2d4 g8f6 c2c4 c7c5 d4d5 b7b5', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5'] },
  { name: 'Joseph', like: { castle: 60, trade: 32, check: -10, storm: -25, near: -4, develop: 10 }, noise: 42, slip: .06, pace: 1.25, book: ['d2d4 d7d5 c1f4 g8f6 e2e3', 'd2d4 g8f6 c1f4 e7e6 e2e3', 'e2e4 c7c6 d2d4 d7d5', 'd2d4 d7d5 c2c4 c7c6', 'e2e4 e7e6 d2d4 d7d5'] },
  { name: 'Weather', like: { trade: -30, check: 14, near: 14, centre: 10, knight: 18, storm: 8 }, noise: 26, slip: .05, pace: .9, book: ['e2e4 e7e5 b1c3 g8f6 f2f4', 'd2d4 d7d5 c2c4 e7e5', 'd2d4 g8f6 c2c4 e7e5 d4e5 f6g4', 'c2c4 e7e5 b1c3 g8f6', 'e2e4 b8c6 d2d4 d7d5'] },
  { name: 'Pucci', like: { queens: 45, trade: 18, king: 12, storm: -8 }, noise: 13, slip: .02, pace: 1.35, book: ['c2c4 e7e5 g2g3', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6', 'g1f3 d7d5 g2g3'] },
  { name: 'Dio', like: { centre: 8, develop: 6, trade: -4 }, noise: 5, slip: 0, pace: 1.1, book: ['d2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'c2c4 g8f6 b1c3 e7e5', 'd2d4 g8f6 c2c4 g7g6'] },
  { name: 'Stockfish', like: {  }, noise: 0, slip: 0, pace: .7, book: [] },
  // saved games remember an opponent by number, so new ones go at the end; ORDER says how strong they are
  { name: 'Josuke', like: { take: 55, knight: 20, pawn: -10, castle: -25 }, noise: 230, slip: .17, pace: .6, book: ['b1c3 e7e5 g1f3', 'e2e4 b8c6', 'g1f3 d7d5'] },
  { name: 'Caesar', like: { castle: 70, king: 10, check: -8, trade: 10, storm: -18 }, noise: 105, slip: .1, pace: 1.3, book: ['d2d4 d7d5 g1f3 g8f6 e2e3', 'e2e4 e7e5 g1f3 b8c6 f1e2', 'e2e4 e7e6', 'd2d4 g8f6 g1f3 g7g6'] },
  { name: 'Fami', like: { take: 42, trade: 14, pawn: -8, develop: 4 }, noise: 78, slip: .09, pace: .7, book: ['d2d4 d7d5 c2c4 d5c4', 'e2e4 d7d5 e4d5 d8d5', 'e2e4 e7e5 f2f4 e5f4', 'e2e4 e7e5 g1f3 g8f6 f3e5'] },
  { name: 'Zen', like: { trade: 8, storm: -12, check: 22, develop: 12, castle: 25 }, noise: 34, slip: .05, pace: .55, book: ['g1f3 d7d5 g2g3 g8f6 f1g2', 'e2e4 g7g6 d2d4 f8g7', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7'] },
  { name: 'Jolyne', like: { check: 40, near: 24, storm: 12, take: 8, trade: -18, queens: -30 }, noise: 21, slip: .03, pace: .7, book: ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4'] },
  { name: 'Rohan', like: { centre: 18, develop: 14, trade: -10, near: 4, castle: 20 }, noise: 11, slip: .015, pace: 1.15, book: ['d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 g2g3', 'c2c4 e7e6 g1f3 d7d5 g2g3', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6'] },
  { name: 'Ayanokoji', like: { centre: 4, check: -14, trade: 4 }, noise: 4, slip: 0, pace: .9, book: ['e2e4 c7c6 d2d4 d7d5 b1c3 d5e4', 'g1f3 g8f6 c2c4 e7e6 b1c3', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6'] },
  { name: 'Mikasa', like: { castle: 45, near: 12, check: 16, trade: 6, develop: 12, queens: -14 }, noise: 17, slip: .025, pace: .85, book: ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5', 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5'] },
  { name: 'Jotaro', like: { trade: 16, storm: 10, castle: 20, take: 10, develop: 6, check: 6 }, noise: 30, slip: .045, pace: 1.05, book: ['d2d4 d7d5 c1f4 g8f6 e2e3 c7c5', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5'] },
  { name: 'Giorno', like: { check: 12, near: 14, develop: 14, centre: 8, trade: -6 }, noise: 14, slip: .02, pace: .85, book: ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6'] },
  { name: 'Ryuen', like: { check: 34, near: 18, storm: 20, take: 14, trade: -12, castle: -10 }, noise: 29, slip: .05, pace: .6, book: ['e2e4 e7e5 f2f4 e5f4 g1f3', 'e2e4 e7e5 d2d4 e5d4 c2c3', 'e2e4 c7c5 d2d4 c5d4 c2c3', 'd2d4 e7e5'] },
  { name: 'Kushida', like: { trade: -8, near: 10, centre: 10, queens: -16, check: 10, develop: 10 }, noise: 24, slip: .04, pace: .8, book: ['e2e4 e7e5 b1c3 g8f6 f1c4', 'd2d4 g8f6 c2c4 c7c5 d4d5', 'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6'] },
  { name: 'Katsuragi', like: { castle: 60, trade: 12, develop: 12, storm: -10, check: -4, pawn: 4 }, noise: 17, slip: .025, pace: 1.2, book: ['d2d4 d7d5 g1f3 g8f6 c1f4', 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5', 'd2d4 g8f6 g1f3 e7e6 c1g5'] },
  { name: 'Horikita', like: { centre: 16, develop: 16, castle: 18, trade: 4, near: 6 }, noise: 12, slip: .018, pace: 1, book: ['c2c4 e7e5 b1c3 g8f6 g2g3', 'd2d4 g8f6 c2c4 e7e6 g2g3 d7d5', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6'] },
  { name: 'Sakayanagi', like: { trade: -4, queens: 8, centre: 8, check: -6, near: 6 }, noise: 8, slip: .008, pace: .95, book: ['g1f3 d7d5 c2c4 e7e6 g2g3', 'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7'] },
].map(b => b && { ...b, about: PEOPLE[b.name].about, says: PEOPLE[b.name].says });
/** From the easiest to the strongest. */
export const ORDER = [1, 9, 2, 10, 11, 3, 4, 12, 17, 19, 5, 20, 13, 16, 21, 18, 6, 22, 14, 23, 7, 15, 8];
const file = s => s & 7, rank = s => s >> 3, steps = (a, b) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b))), WORTH = [0, 1, 3, 3, 5, 9, 0];
/** What a bot sees in a move besides how good it is, in hundredths of a pawn. */
export function taste(like, pos, m) {
  const p = m.drop || Math.abs(pos.b[m.from]), side = pos.turn, won = m.rook >= 0 || m.drop ? 0 : Math.abs(pos.b[m.to]), king = pos.kings[side > 0 ? 1 : 0]; let s = 0; const add = (k, n = 1) => { s += (like[k] ?? 0) * n; };
  if (inCheck(play(pos, m))) add('check'); if (m.rook >= 0) add('castle'); if (won) { add('take'); if (WORTH[won] === WORTH[p]) add('trade'); if (won === Q && p === Q) add('queens'); }
  if (p === P) { add('pawn'); if (king >= 0 && !m.drop && Math.abs(file(m.to) - file(king)) < 2) add('storm'); } else if (p !== K && king >= 0 && !m.drop) add('near', Math.max(-2, Math.min(2, steps(m.from, king) - steps(m.to, king))));
  if (p === K && m.rook < 0) add('king'); if (p === 2) add('knight'); if (p > 1 && p < 4 && !m.drop && rank(m.from) === (side > 0 ? 0 : 7)) add('develop'); if ([27, 28, 35, 36].includes(m.to)) add('centre'); return s;
}
/** Picks a move from a list of { m, v }, v being what the engine thinks of it. Never talks itself out of a mate, and never gives away much more than it could overlook. */
export function choose(bot, pos, list, rand = Math.random) {
  const all = [...list].sort((a, b) => b.v - a.v), best = all[0]; if (!best || all.length === 1 || (!bot.noise && !Object.keys(bot.like).length) || (best.v > 9000 && rand() > bot.noise / 400)) return best;
  const noise = rand() < bot.slip ? bot.noise * 2.6 : bot.noise, room = noise * 1.4 + 60; let pick = best, top = -Infinity; for (const x of all) { if (best.v - x.v > room) break; const r = x.v + (rand() + rand() - 1) * noise + taste(bot.like, pos, x.m); if (r > top) { top = r; pick = x; } } return pick;
}
/** A first move out of the openings this bot likes, or null once the game has left them. */
export function opening(bot, line, rand = Math.random) { const l = bot.book.map(b => b.split(' ')).filter(b => b.length > line.length && line.every((u, i) => b[i] === u)); return l.length ? l[Math.floor(rand() * l.length)][line.length] : null; }
/** One of the things a bot says at such a moment, not the one it said last. */
export function line(bot, when, last, rand = Math.random) { const l = bot.says[when] ?? [], o = l.filter(t => t !== last); return (o.length ? o : l)[Math.floor(rand() * (o.length || l.length))] ?? ''; }
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen'];
/** Ermes explains what your last move left open, when her best answer is to take something. */
export function lesson(pos, m) { const won = m.drop || m.rook >= 0 ? 0 : Math.abs(pos.b[m.to]); return won > 1 && won < 6 ? `Hey, look! I can take your ${NAMES[won]} on ${toUci(m, pos).slice(2, 4)}. Take the move back if you like.` : won === 1 ? 'You left a pawn all alone! You can take the move back.' : 'That move opens a door for me. Take it back and look again, go on.'; }
/** Five levels, weakest first. Each opponent's comes from their place in the order above, so the names and the order always agree. */
export const TIERS = ['Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert'];
export const tier = i => { const n = [3, 6, 13, 20].filter(x => ORDER.indexOf(i) >= x).length; return { n: n + 1, name: TIERS[n] }; };

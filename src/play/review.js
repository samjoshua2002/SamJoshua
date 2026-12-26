// Going through a finished game: every move gets a badge, by how much of the winning chance it kept or gave away.
import { P, N, B, R, Q, moves, play, fromUci, san } from './rules.js';
import { openings, openingOf } from './openings.js';
import { outcome } from './rules.js';
import { judge } from './engine.js';
import { accuracy, JUDGED } from './stats.js';

const bang = x => `<path d="M${x} 6.4v7.2M${x} 17.5h.01"/>`, ask = x => `<path d="M${x - 2.7} 8.9a2.8 2.8 0 1 1 4.1 2.5c-1 .55-1.4 1.1-1.4 2.3M${x} 17.5h.01"/>`;
/** From best to worst. `ink` is the colour of the drawing on the badge. */
export const KINDS = {
  brilliant: { name: 'Brilliant', color: '#17a398', art: bang(9) + bang(15) }, great: { name: 'Great', color: '#4a86c5', art: bang(12) },
  best: { name: 'Best', color: '#5f9e3f', art: '<path class="solid" d="m12 5.2 2.1 4.4 4.8.6-3.5 3.3.9 4.8-4.3-2.4-4.3 2.4.9-4.8-3.5-3.3 4.8-.6z"/>' }, excellent: { name: 'Excellent', color: '#7fae55', art: '<path class="solid" d="M7 11.2h2.2v6.6H7zM10.4 11l2.4-5.2c1.3 0 1.9.9 1.7 2l-.4 2.4h3.1c.9 0 1.5.8 1.3 1.7l-1 4.5c-.2.8-.8 1.4-1.6 1.4h-5.5z"/>' },
  good: { name: 'Good', color: '#93a866', art: '<path d="m7.4 12.4 3.1 3.1 6.2-6.6"/>' }, book: { name: 'Book', color: '#b07b4a', art: '<path d="M12 8.2c-1.6-1.2-3.4-1.5-5.6-1.4v9.6c2.2-.1 4 .2 5.6 1.4 1.6-1.2 3.4-1.5 5.6-1.4V6.8c-2.2-.1-4 .2-5.6 1.4zm0 0v9.4"/>' },
  inaccuracy: { name: 'Inaccuracy', color: '#e8b23a', art: ask(9.4) + bang(15.8) }, mistake: { name: 'Mistake', color: '#ec8a34', art: ask(12) }, miss: { name: 'Miss', color: '#e0675a', art: '<path d="m8.3 8.3 7.4 7.4m0-7.4-7.4 7.4"/>' }, blunder: { name: 'Blunder', color: '#c93f2b', art: ask(8.9) + ask(15.3) },
};
export const badge = (k, label = '') => `<svg class="badge-of" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><circle cx="12" cy="12" r="11" fill="${KINDS[k].color}"/><g>${KINDS[k].art}</g></svg>`;

/** Winning chance from -1 (Black) to 1 (White). */
export const chance = e => !e ? 0 : e.mate !== undefined ? (e.mate > 0 || (e.mate === 0 && e.won > 0) ? 1 : -1) : 2 / (1 + Math.exp(-.00368208 * Math.max(-1000, Math.min(1000, e.cp ?? 0)))) - 1;
const WORTH = [0, 1, 3, 3, 5, 9, 100];
/** What the side to move wins by taking on one square and seeing the exchange through. */
function gain(pos, s, depth = 0) { if (depth > 8 || !pos.b[s]) return 0; let best = null; for (const m of moves(pos)) if (m.to === s && m.rook < 0 && !m.drop && (!best || WORTH[Math.abs(pos.b[m.from])] < WORTH[Math.abs(pos.b[best.from])])) best = m; return best ? Math.max(0, WORTH[Math.abs(pos.b[s])] - gain(play(pos, best), s, depth + 1)) : 0; }
const offered = (after, side, won) => { let most = 0; for (let s = 0; s < 64; s++) { const p = after.b[s] * side; if (p === N || p === B || p === R || p === Q) most = Math.max(most, gain(after, s)); } return most - won; };

/** Grades move number `i` (1 is the first). `evals[i]` is the engine's view of the position after it. */
export function grade(match, evals, i, past) {
  const e0 = evals[i - 1], e1 = evals[i], l = match.line[i - 1]; if (!e0 || !e1 || !l) return null; let isTop = false; const before = i > 1 ? match.line[i - 2].pos : match.first, side = before.turn, win = e => (chance(e) * side + 1) / 2, loss = Math.max(0, win(e0) - win(e1)), acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-4.354 * loss) - 3.1669)), second = e0.second ? win(e0.second) : null, w = e => (chance(e) + 1) / 2, out = kind => ({ kind, loss, w0: w(e0), w: w(e1), acc: kind === 'book' || isTop ? 100 : acc, gap: second === null ? 0 : Math.max(0, win(e0) - second) });
  if (match.variant === 'standard' && match.line.slice(0, i).every(x => openings().has(x.key))) return out('book');
  const wanted = e0.best && fromUci(before, e0.best), top = !!wanted && wanted.from === l.m.from && wanted.to === l.m.to && wanted.promo === l.m.promo && wanted.drop === l.m.drop, won = l.m.drop ? 0 : WORTH[Math.abs(before.b[l.m.to])] || 0, choice = moves(before).length > 1; isTop = top;
  if (top || loss < .02) {
    if (choice && JUDGED.includes(match.variant) && win(e1) >= .5 && (second ?? 0) < .96 && !match.result?.how?.startsWith('x') && offered(l.pos, side, won) >= 2) return out('brilliant');
    if (top && choice && JUDGED.includes(match.variant) && second !== null && win(e0) - second >= .13 && win(e1) >= .4 && !(i > 1 && match.line[i - 2].m.to === l.m.to && won)) return out('great'); return out(top || loss === 0 ? 'best' : 'excellent');
  }
  if (loss < .05) return out('good'); if (loss >= .1 && past && past.loss >= .1 && win(e1) >= .38) return out('miss'); return out(loss < .1 ? 'inaccuracy' : loss < .2 ? 'mistake' : 'blunder');
}
const BY_RULE = ['checkmate', 'explosion', 'hill', 'checks', 'horde', 'empty', 'race'];
/** Goes through a whole game with the engine. `each(i, evals, marks)` hears about every position; the walk stops when `alive()` says so. */
export async function through(m, each, alive = () => true, { depth = 16, ms = 380, again = 12, long = 1000 } = {}) {
  const evals = Array(m.ply + 1).fill(null), marks = [], ucis = m.line.map(l => l.uci);
  for (let i = 0; i <= m.ply; i++) { const o = i === m.ply ? m.result && BY_RULE.includes(m.result.how) ? m.result : outcome(m.pos) : null; evals[i] = o ? (o.winner ? { mate: 0, won: o.winner } : { cp: 0 }) : await judge({ variant: m.variant, fen: m.fen, line: ucis.slice(0, i), depth, ms, lines: 2 }); if (!alive()) return null; if (i) marks[i] = grade(m, evals, i, marks[i - 1]); each?.(i, evals, marks); }
  // a move that looks bad is looked at again for longer, before and after it, so a short glance never decides a blunder
  if (JUDGED.includes(m.variant)) { const sure = new Set(), doubt = marks.map((k, i) => ({ k, i })).filter(x => x.k && x.k.loss >= .04 && x.k.acc < 100).sort((a, b) => b.k.loss - a.k.loss).slice(0, again).sort((a, b) => a.i - b.i);
    for (const { i } of doubt) { for (const n of [i - 1, i]) if (!sure.has(n) && evals[n]?.best) { sure.add(n); evals[n] = await judge({ variant: m.variant, fen: m.fen, line: ucis.slice(0, n), depth: 22, ms: long, lines: 2 }); if (!alive()) return null; } marks[i] = grade(m, evals, i, marks[i - 1]); each?.(i, evals, marks, true); }
    for (let i = 1; i <= m.ply; i++) marks[i] = grade(m, evals, i, marks[i - 1]); each?.(m.ply, evals, marks, true); }
  return { evals, marks };
}
const FINE = ['brilliant', 'great', 'best', 'excellent', 'book'];
/** A sentence about one graded move, and the better move if there was one. */
export function comment(match, evals, marks, i) {
  const g = marks[i], l = match.line[i - 1]; if (!g || !l) return { text: '', better: null }; const before = i > 1 ? match.line[i - 2].pos : match.first, want = FINE.includes(g.kind) || !evals[i - 1]?.best ? null : fromUci(before, evals[i - 1].best), other = want ? san(before, want) : ''; const name = g.kind === 'book' ? openingOf(match.line.slice(0, i)) : null;
  const say = { brilliant: `${l.san} is brilliant. It gives something up and comes out ahead.`, great: `${l.san} is a great move, the only one that keeps everything.`, best: `${l.san} is the best move.`, excellent: `${l.san} is excellent.`, book: `${l.san} is a book move${name ? `: ${name}` : ''}.`, good: `${l.san} is good.`, inaccuracy: `${l.san} is an inaccuracy.`, mistake: `${l.san} is a mistake.`, miss: `${l.san} misses a chance.`, blunder: `${l.san} is a blunder.` }[g.kind];
  return { text: say + (other && other !== l.san ? ` ${other} was better.` : ''), better: want };
}
/** The table at the end: how accurate each side was, and how many moves of each kind. */
export function summary(match, marks, names) {
  const start = match.first.turn > 0 ? 1 : 0, of = side => marks.filter((m, i) => m && (i % 2 === start ? 1 : -1) === side), exact = side => accuracy(marks, match.first.turn, side), w = of(1), b = of(-1), n = (l, k) => l.filter(m => m.kind === k).length, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), name = match.variant === 'standard' ? openingOf(match.line) : null;
  return `${name ? `<p class="named">${name}</p>` : ''}<div class="exact"><p><span>${esc(names[0])}</span><b class="pale">${exact(1) ?? '–'}</b></p><p>Accuracy</p><p><b class="deep">${exact(-1) ?? '–'}</b><span>${esc(names[1])}</span></p></div><table><thead class="aria"><tr><th>${esc(names[0])}</th><th>Kind of move</th><th>${esc(names[1])}</th></tr></thead><tbody>${Object.keys(KINDS).map(k => `<tr class="${n(w, k) + n(b, k) ? '' : 'none'}"><td>${n(w, k)}</td><th>${badge(k)}${KINDS[k].name}</th><td>${n(b, k)}</td></tr>`).join('')}</tbody></table>`;
}

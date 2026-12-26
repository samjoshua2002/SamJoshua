// What a move just did, as anyone at the board can see it: check, a fork, a big piece taken. It uses the rules only, never the engine, so it is fair in every game.
import { P, N, Q, R, K, attacked, inCheck } from './rules.js';
import { WORTH } from './worth.js';
/** The enemy pieces that the piece on `s` really threatens: the king, anything worth more, and anything left without help. */
export function threats(b, s) {
  b = [...b]; const p = b[s], side = Math.sign(p), only = b.map((x, i) => i !== s && x * side > 0 ? -side * P : x), w = WORTH[Math.abs(p)] || 0;
  return b.flatMap((x, i) => x * side < 0 && attacked(only, i, side) && (Math.abs(x) === K || WORTH[Math.abs(x)] > w || (Math.abs(x) !== P && !attacked(b, i, -side))) ? [i] : []);
}
/** { key, word, mood of who moved, mood of the other, big } or null for a quiet move. */
export function sign(before, i, result) {
  const { m, pos } = i, side = before.turn, v = pos.variant, took = m.rook >= 0 || m.drop ? 0 : Math.abs(before.b[m.to]), is = (key, word, mood, other, big = false) => ({ key, word, mood, other, big });
  if (result?.how === 'checkmate') return is('mate', 'Checkmate!', 'joy', 'sad', true); if (v === 'antichess' || result) return null;
  const check = inCheck(pos), still = v !== 'atomic' && pos.b[m.to] * side > 0 && m.rook < 0, p = still ? Math.abs(pos.b[m.to]) : 0, safe = still && (!attacked(pos.b, m.to, -side) || (p <= N && attacked(pos.b, m.to, side))), fork = safe && p !== K && threats(pos.b, m.to).length > 1;
  if (m.promo) return is('promo', m.promo === Q ? 'New queen!' : 'Promoted!', 'joy', 'wow', true); if (took === Q) return is('queen', 'Got the queen!', 'joy', 'mad', true); if (fork) return check ? is('fork', 'Check and fork!', 'menace', 'scare', true) : is('fork', 'Fork!', 'giggle', 'oops', true); if (check) return is('check', 'Check!', 'smug', 'scare');
  if (took === R) return is('rook', 'Got a rook!', 'laugh', 'oops'); if (m.rook >= 0) return is('castle', 'Castled', 'nod', 'nod'); return null;
}

// The rules of chess and of eight variants, written for this site. The board in the browser and the server that referees friend games both use this file.
// Squares are 0 (a1) to 63 (h8). Pieces are 1 to 6 (pawn, knight, bishop, rook, queen, king); Black's are negative.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, LETTERS = ' PNBRQK';
export const VARIANTS = {
  standard: { name: 'Standard', about: 'The game everyone knows.' },
  chess960: { name: 'Chess960', about: 'The back row is shuffled, so nobody knows the opening.' },
  crazyhouse: { name: 'Crazyhouse', about: 'Pieces you take become yours to drop back in.' },
  kingOfTheHill: { name: 'King of the Hill', about: 'Walk your king to the centre to win.' },
  threeCheck: { name: 'Three-check', about: 'Give check three times to win.' },
  antichess: { name: 'Antichess', about: 'Lose every piece to win. You must take when you can.' },
  atomic: { name: 'Atomic', about: 'Every capture blows up the squares around it.' },
  horde: { name: 'Horde', about: '36 white pawns against a full black army.' },
  racingKings: { name: 'Racing Kings', about: 'First king to the last row wins. No checks allowed.' },
};
const FENS = { horde: 'rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq - 0 1', racingKings: '8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1', threeCheck: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - +0+0 0 1' }, START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const file = s => s & 7, rank = s => s >> 3, HILL = [27, 28, 35, 36], sign = Math.sign;
export const name = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1), square = n => 'abcdefgh'.indexOf(n[0]) + (n[1] - 1) * 8;
// for each square, the squares a knight, a king and each of the eight directions reach
const step = (s, df, dr) => { const f = file(s) + df, r = rank(s) + dr; return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1; }, all = [...Array(64).keys()];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], HOPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const LEAPS = all.map(s => HOPS.map(d => step(s, ...d)).filter(t => t >= 0)), NEAR = all.map(s => DIRS.map(d => step(s, ...d)).filter(t => t >= 0)), RAYS = all.map(s => DIRS.map(d => { const o = []; let t = s; while ((t = step(t, ...d)) >= 0) o.push(t); return o; }));

/** The starting row for Chess960 number n (0 to 959). */
export function row960(n) { const r = Array(8).fill(0); r[(n % 4) * 2 + 1] = B; n = Math.floor(n / 4); r[(n % 4) * 2] = B; n = Math.floor(n / 4); const free = () => r.flatMap((p, i) => p ? [] : [i]); r[free()[n % 6]] = Q; n = Math.floor(n / 6); const [a, b] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][n], f = free(); r[f[a]] = r[f[b]] = N; [R, K, R].forEach(p => { r[free()[0]] = p; }); return r.map(p => LETTERS[p]).join(''); }
export const startFen = (variant = 'standard', n = Math.floor(Math.random() * 960)) => variant === 'chess960' ? (r => `${r.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${r} w KQkq - 0 1`)(row960(n)) : FENS[variant] ?? START;

export function parse(fen, variant = 'standard') {
  const parts = fen.trim().split(/\s+/), b = new Int8Array(64), pos = { variant, b, turn: parts[1] === 'b' ? -1 : 1, rooks: [], ep: -1, half: 0, full: 1, kings: [-1, -1], pocket: variant === 'crazyhouse' ? [new Uint8Array(6), new Uint8Array(6)] : null, made: 0n, checks: [0, 0], over: 0 };
  let [rows, hand] = parts[0].split('['); const lines = rows.split('/'); if (lines[8]) hand = lines[8]; let r = 7;
  for (const line of lines.slice(0, 8)) { let f = 0; for (const c of line) { if (c >= '1' && c <= '8') f += +c; else if (c === '~') pos.made |= 1n << BigInt(r * 8 + f - 1); else { const p = LETTERS.indexOf(c.toUpperCase()), w = c === c.toUpperCase(); b[r * 8 + f] = w ? p : -p; if (p === K) pos.kings[w ? 0 : 1] = r * 8 + f; f++; } } r--; }
  if (pos.pocket && hand) for (const c of hand.replace(']', '')) { const p = LETTERS.indexOf(c.toUpperCase()); if (p > 0) pos.pocket[c === c.toUpperCase() ? 0 : 1][p]++; }
  for (const c of parts[2] ?? '-') { if (c === '-') continue; const w = c === c.toUpperCase(), base = w ? 0 : 56, k = pos.kings[w ? 0 : 1], u = c.toUpperCase(); let s = -1; if (u === 'K' || u === 'Q') { const dir = u === 'K' ? -1 : 1; for (let f = u === 'K' ? 7 : 0; f >= 0 && f < 8; f += dir) if (b[base + f] === (w ? R : -R)) { s = base + f; break; } } else s = base + 'ABCDEFGH'.indexOf(u); if (s >= 0 && b[s] === (w ? R : -R) && k >= 0 && rank(k) === (w ? 0 : 7) && !pos.rooks.includes(s)) pos.rooks.push(s); }
  if (parts[3] && parts[3] !== '-') pos.ep = square(parts[3]); let i = 4; const three = parts.find((p, j) => j > 3 && p.includes('+')); if (three) { if (three[0] === '+') pos.checks = three.slice(1).split('+').map(Number); else pos.checks = three.split('+').map(n => 3 - n); if (parts[4] === three) i = 5; }
  pos.half = +(parts[i] ?? 0) || 0; pos.full = +(parts[i + 1] ?? 1) || 1; return pos;
}
export function toFen(pos) {
  let s = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const q = r * 8 + f, p = pos.b[q]; if (!p) { e++; continue; } if (e) s += e; e = 0; s += p > 0 ? LETTERS[p] : LETTERS[-p].toLowerCase(); if (pos.made >> BigInt(q) & 1n) s += '~'; } if (e) s += e; if (r) s += '/'; }
  if (pos.pocket) s += '[' + [Q, R, B, N, P].map(p => LETTERS[p].repeat(pos.pocket[0][p])).join('') + [Q, R, B, N, P].map(p => LETTERS[p].toLowerCase().repeat(pos.pocket[1][p])).join('') + ']';
  const c = rights(pos); return `${s} ${pos.turn > 0 ? 'w' : 'b'} ${c || '-'} ${pos.ep >= 0 ? name(pos.ep) : '-'}${pos.variant === 'threeCheck' ? ` +${pos.checks[0]}+${pos.checks[1]}` : ''} ${pos.half} ${pos.full}`;
}
/** Castling rights as letters: KQkq where that is clear, the rook's own column where it is not. */
function rights(pos) { return [0, 1].map(i => pos.rooks.filter(s => rank(s) === (i ? 7 : 0)).sort((a, b) => b - a).map(s => { const k = pos.kings[i], right = s > k, me = i ? -R : R; let outer = true; for (let t = right ? s + 1 : s - 1; rank(t) === rank(s) && t >= 0; t += right ? 1 : -1) if (pos.b[t] === me) outer = false; const l = outer ? (right ? 'K' : 'Q') : 'ABCDEFGH'[file(s)]; return i ? l.toLowerCase() : l; }).join('')).join(''); }

/** Is square s attacked by the side `by` (1 or -1)? */
export function attacked(b, s, by) {
  for (const t of LEAPS[s]) if (b[t] === N * by) return true; for (const t of NEAR[s]) if (b[t] === K * by) return true;
  const r = -by; let t = step(s, 1, r); if (t >= 0 && b[t] === P * by) return true; t = step(s, -1, r); if (t >= 0 && b[t] === P * by) return true;
  for (let d = 0; d < 8; d++) for (const q of RAYS[s][d]) { const p = b[q] * by; if (!b[q]) continue; if (p === Q || p === (d < 4 ? R : B)) return true; break; } return false;
}
const touching = (a, b) => a >= 0 && b >= 0 && Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b))) === 1;
/** Is the king of `side` in check? */
export function inCheck(pos, side = pos.turn) { const k = pos.kings[side > 0 ? 0 : 1]; if (k < 0 || pos.variant === 'antichess') return false; if (pos.variant === 'atomic' && touching(...pos.kings)) return false; return attacked(pos.b, k, -side); }

const copy = pos => ({ ...pos, b: pos.b.slice(), rooks: pos.rooks, kings: pos.kings.slice(), pocket: pos.pocket && [pos.pocket[0].slice(), pos.pocket[1].slice()], checks: pos.checks.slice() });
/** Makes a move and returns the new position. The move must come from `moves`. */
export function play(pos, m) {
  const q = copy(pos), { b } = q, me = pos.turn, i = me > 0 ? 0 : 1; let took = 0, tookAt = -1; q.turn = -me; q.ep = -1; q.half++; if (me < 0) q.full++;
  if (m.drop) { b[m.to] = m.drop * me; q.pocket[i][m.drop]--; if (m.drop === P) q.half = 0; }
  else {
    const p = b[m.from], kind = p * me; tookAt = m.to;
    if (m.rook >= 0) { b[m.from] = 0; b[m.rook] = 0; const right = m.rook > m.from, base = i * 56; b[base + (right ? 6 : 2)] = p; b[base + (right ? 5 : 3)] = R * me; q.kings[i] = base + (right ? 6 : 2); q.rooks = q.rooks.filter(s => rank(s) !== rank(m.from)); }
    else {
      took = b[m.to]; if (kind === P && m.to === pos.ep && !took && file(m.from) !== file(m.to)) { tookAt = m.to - 8 * me; took = b[tookAt]; b[tookAt] = 0; }
      b[m.to] = m.promo ? m.promo * me : p; b[m.from] = 0; if (kind === K) { q.kings[i] = m.to; if (q.rooks.length) q.rooks = q.rooks.filter(s => (s < 8) !== (me > 0)); } if (m.promo === K) q.kings[i] = m.to;
      if (q.rooks.length && (q.rooks.includes(m.from) || q.rooks.includes(m.to))) q.rooks = q.rooks.filter(s => s !== m.from && s !== m.to);
      if (kind === P) { q.half = 0; if (m.to - m.from === 16 * me && rank(m.from) === (me > 0 ? 1 : 6)) q.ep = m.from + 8 * me; }
      if (took) {
        q.half = 0; if (took * -me === K) { q.kings[1 - i] = -1; q.rooks = q.rooks.filter(r => (r < 8) === (me > 0)); }
        if (q.pocket) { const was = pos.made >> BigInt(tookAt) & 1n; q.pocket[i][was ? P : took * -me]++; }
        if (q.variant === 'atomic') { for (const s of [m.to, ...NEAR[m.to]]) { const x = b[s]; if (!x || (s !== m.to && Math.abs(x) === P)) continue; if (x === K) q.kings[0] = -1; if (x === -K) q.kings[1] = -1; if (Math.abs(x) === K) q.rooks = q.rooks.filter(r => (r < 8) !== (x > 0)); b[s] = 0; if (q.rooks.includes(s)) q.rooks = q.rooks.filter(r => r !== s); } }
      }
      if (q.pocket) { const f = 1n << BigInt(m.from), t = 1n << BigInt(m.to), on = pos.made & f; q.made &= ~f & ~t; if (on || m.promo) q.made |= t; }
    }
  }
  if (q.variant === 'threeCheck' && inCheck(q)) q.checks[i]++;
  return q;
}

/** Moves by how the pieces walk, before asking whether the king is safe. */
function rough(pos, out, onlyTakes) {
  const { b, turn: me, variant } = pos, anti = variant === 'antichess', add = (from, to) => out.push({ from, to, promo: 0, drop: 0, rook: -1 }), promo = (from, to) => { for (const p of anti ? [Q, R, B, N, K] : [Q, R, B, N]) out.push({ from, to, promo: p, drop: 0, rook: -1 }); };
  for (let s = 0; s < 64; s++) {
    const p = b[s] * me; if (p <= 0) continue;
    if (p === P) {
      const up = 8 * me, t = s + up, last = me > 0 ? 7 : 0, r = rank(s), to = rank(t) === last ? promo : add; if (t < 0 || t > 63) continue;
      if (!onlyTakes && !b[t]) { to(s, t); const home = me > 0 ? 1 : 6; if ((r === home || (variant === 'horde' && me > 0 && r === 0)) && !b[t + up]) add(s, t + up); }
      for (const d of [-1, 1]) { const c = step(s, d, me); if (c >= 0 && (b[c] * me < 0 || c === pos.ep)) to(s, c); }
    } else if (p === N || p === K) { for (const t of p === N ? LEAPS[s] : NEAR[s]) if (b[t] * me < 0 || (!onlyTakes && !b[t])) add(s, t); }
    else for (let d = p === B ? 4 : 0; d < (p === R ? 4 : 8); d++) for (const t of RAYS[s][d]) { if (!b[t]) { if (!onlyTakes) add(s, t); continue; } if (b[t] * me < 0) add(s, t); break; }
  }
}
function castles(pos, out) {
  const { b, turn: me } = pos, k = pos.kings[me > 0 ? 0 : 1]; if (k < 0 || !pos.rooks.length || inCheck(pos)) return;
  for (const r of pos.rooks) {
    if (b[r] !== R * me || rank(r) !== rank(k)) continue; const base = me > 0 ? 0 : 56, right = r > k, kt = base + (right ? 6 : 2), rt = base + (right ? 5 : 3), clear = (x, y) => { for (let s = Math.min(x, y); s <= Math.max(x, y); s++) if (b[s] && s !== k && s !== r) return false; return true; }; if (!clear(k, kt) || !clear(r, rt)) continue;
    let safe = true; b[k] = 0; for (let s = Math.min(k, kt); s <= Math.max(k, kt) && safe; s++) if (attacked(b, s, -me) && !(pos.variant === 'atomic' && touching(s, pos.kings[me > 0 ? 1 : 0]))) safe = false; b[k] = K * me; if (safe) out.push({ from: k, to: kt, promo: 0, drop: 0, rook: r });
  }
}
/** Every legal move in the position. */
export function moves(pos) {
  if (ended(pos)) return []; const { variant, turn: me } = pos, list = []; if (variant === 'antichess') { rough(pos, list, true); if (!list.length) rough(pos, list, false); return list; }
  rough(pos, list, false); if (variant !== 'racingKings') castles(pos, list);
  if (pos.pocket) { const hand = pos.pocket[me > 0 ? 0 : 1]; for (let p = P; p <= Q; p++) if (hand[p]) for (let s = 0; s < 64; s++) if (!pos.b[s] && (p !== P || (s > 7 && s < 56))) list.push({ from: -1, to: s, promo: 0, drop: p, rook: -1 }); }
  const i = me > 0 ? 0 : 1; return list.filter(m => {
    if (variant === 'atomic' && m.from >= 0 && m.rook < 0 && pos.b[m.from] === K * me && pos.b[m.to]) return false; const q = play(pos, m); if (variant === 'atomic') { if (q.kings[i] < 0) return false; if (q.kings[1 - i] < 0) return true; }
    if (inCheck(q, me)) return false; return variant !== 'racingKings' || !inCheck(q, -me);
  });
}

/** A win by the variant's own rule, before looking at whether anyone can move. Returns { winner: 1, -1 or 0, how } or null. */
export function ended(pos) {
  const { variant, b, kings } = pos;
  if (variant === 'kingOfTheHill') { for (const i of [0, 1]) if (HILL.includes(kings[i])) return { winner: i ? -1 : 1, how: 'hill' }; }
  else if (variant === 'threeCheck') { for (const i of [0, 1]) if (pos.checks[i] >= 3) return { winner: i ? -1 : 1, how: 'checks' }; }
  else if (variant === 'atomic') { for (const i of [0, 1]) if (kings[i] < 0) return { winner: i ? 1 : -1, how: 'explosion' }; }
  else if (variant === 'horde' && !b.some(p => p > 0)) return { winner: -1, how: 'horde' };
  else if (variant === 'antichess') { if (!b.some(p => p * pos.turn > 0)) return { winner: pos.turn, how: 'empty' }; }
  else if (variant === 'racingKings') { const w = rank(kings[0]) === 7, k = rank(kings[1]) === 7; if (w && k) return { winner: 0, how: 'race' }; if (k) return { winner: -1, how: 'race' }; if (w) { if (pos.turn > 0) return { winner: 1, how: 'race' }; const q = { ...pos, variant: 'racingKings', kings: [kings[0], kings[1]] }, near = NEAR[kings[1]].some(t => rank(t) === 7 && b[t] >= 0 && !attacked(without(b, kings[1], t), t, 1)); if (!near) return { winner: 1, how: 'race' }; void q; } }
  return null;
}
const without = (b, k, t) => { const c = b.slice(); c[t] = c[k]; c[k] = 0; return c; };
/** Can this side still win if it had all the time in the world? Decides whether running out of time is a loss or a draw. */
export function canWin(pos, side) {
  const { variant, b } = pos; if (variant === 'antichess') { // only bishops left, and they can never meet; or one knight each, which can only be lost on the right move
    const on = [...b].flatMap((p, i) => p ? [[p, (file(i) + rank(i)) & 1]] : []), us = on.filter(([p]) => p * side > 0), them = on.filter(([p]) => p * side < 0); if (on.length && on.every(([p]) => Math.abs(p) === B)) return !((us.some(x => x[1]) && them.every(x => !x[1])) || (us.some(x => !x[1]) && them.every(x => x[1]))); if (on.length === 2 && us.length === 1 && on.every(([p]) => Math.abs(p) === N)) return (us[0][1] !== them[0][1]) === (pos.turn === side); return us.length > 0; }
  if (['kingOfTheHill', 'racingKings', 'crazyhouse'].includes(variant) || (variant === 'horde' && side > 0)) return b.some(p => p * side > 0); const mine = [...b].filter(p => p * side > 0).map(Math.abs).filter(p => p !== K), theirs = [...b].filter(p => p * side < 0).map(Math.abs).filter(p => p !== K);
  if (!mine.length) return false; if (['atomic', 'threeCheck', 'horde'].includes(variant)) return true; if (mine.some(p => p === P || p === R || p === Q)) return true;
  if (mine.length === 1) return mine[0] === N ? theirs.some(p => p !== Q) : theirs.some(p => p === P || p === N || p === B && !sameShade(b)); return !(mine.every(p => p === B) && sameShade(b) && !theirs.some(p => p === P || p === N));
}
const sameShade = b => { const s = new Set(); b.forEach((p, i) => { if (Math.abs(p) === B) s.add((file(i) + rank(i)) & 1); }); return s.size < 2; };
/** What makes two positions the same, for counting repetitions. */
export function key(pos) { let ep = '-'; if (pos.ep >= 0 && moves(pos).some(m => m.to === pos.ep && m.from >= 0 && Math.abs(pos.b[m.from]) === P && file(m.from) !== file(m.to))) ep = name(pos.ep); return `${pos.b.join('')}${pos.turn}${pos.rooks.slice().sort().join()}${ep}${pos.pocket ? pos.pocket.join('|') : ''}${pos.checks.join()}`; }
/** The result of the game, or null while it goes on. `seen` is how often this position has stood on the board. */
export function outcome(pos, seen = 1) {
  const e = ended(pos); if (e) return e; const any = moves(pos).length;
  if (!any) { if (pos.variant === 'antichess') return { winner: pos.turn, how: 'stalemate' }; return inCheck(pos) ? { winner: -pos.turn, how: 'checkmate' } : { winner: 0, how: 'stalemate' }; }
  if (!canWin(pos, 1) && !canWin(pos, -1)) return { winner: 0, how: 'material' }; if (seen >= 5) return { winner: 0, how: 'repetition' }; if (pos.half >= 150) return { winner: 0, how: 'fifty' }; return null;
}
/** May the player to move claim a draw now? */
export const claim = (pos, seen) => seen >= 3 ? 'repetition' : pos.half >= 100 ? 'fifty' : null;

export const toUci = (m, pos) => m.drop ? `${LETTERS[m.drop]}@${name(m.to)}` : name(m.from) + (m.rook >= 0 && (pos?.variant === 'chess960' || !plain(m)) ? name(m.rook) : name(m.to)) + (m.promo ? LETTERS[m.promo].toLowerCase() : '');
const plain = m => file(m.from) === 4 && (file(m.rook) === 0 || file(m.rook) === 7);
/** Finds the legal move written as e2e4, e7e8q, N@f3, or king-takes-rook for castling. */
export function fromUci(pos, u, list = moves(pos)) { if (typeof u !== 'string' || u.length < 4 || u.length > 5) return null; if (u[1] === '@') { const p = LETTERS.indexOf(u[0]), t = square(u.slice(2)); return list.find(m => m.drop === p && m.to === t) ?? null; } const f = square(u), t = square(u.slice(2)), p = u[4] ? LETTERS.indexOf(u[4].toUpperCase()) : 0; return list.find(m => m.rook >= 0 && m.from === f && m.rook === t) ?? list.find(m => m.from === f && m.to === t && m.promo === p && (m.rook < 0 || pos.variant !== 'chess960' || Math.abs(f - t) > 1)) ?? null; }
/** The move as players write it: Nf3, exd5, O-O, e8=Q+. */
export function san(pos, m, list = moves(pos)) {
  let s; if (m.drop) s = (m.drop === P ? '' : LETTERS[m.drop]) + '@' + name(m.to); else if (m.rook >= 0) s = m.rook > m.from ? 'O-O' : 'O-O-O';
  else { const p = Math.abs(pos.b[m.from]), x = pos.b[m.to] || (p === P && file(m.from) !== file(m.to)); if (p === P) s = (x ? 'abcdefgh'[file(m.from)] + 'x' : '') + name(m.to) + (m.promo ? '=' + LETTERS[m.promo] : ''); else { const rivals = list.filter(o => o.from >= 0 && o.from !== m.from && o.to === m.to && o.rook < 0 && Math.abs(pos.b[o.from]) === p); let d = ''; if (rivals.length) d = !rivals.some(o => file(o.from) === file(m.from)) ? 'abcdefgh'[file(m.from)] : !rivals.some(o => rank(o.from) === rank(m.from)) ? String(rank(m.from) + 1) : name(m.from); s = LETTERS[p] + d + (x ? 'x' : '') + name(m.to); } }
  const q = play(pos, m), e = outcome(q); return s + (e?.winner ? '#' : inCheck(q) ? '+' : '');
}
/** What the pieces on the board are worth together, for the small material count. */
export const material = b => { let s = 0; for (const p of b) s += sign(p) * [0, 1, 3, 3, 5, 9, 0][Math.abs(p)]; return s; };
export const perft = (pos, d) => { const l = moves(pos); if (d === 1) return l.length; let n = 0; for (const m of l) n += perft(play(pos, m), d - 1); return n; };

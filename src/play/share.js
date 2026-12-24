// Pictures of a finished game to send to someone: a card that sums it up, and a GIF that plays it through.
import { face } from './faces.js';
import { pieceUrl } from './board.js';
import { openingOf } from './openings.js';
import { clockName, speed, ending } from './match.js';
import { VARIANTS, inCheck } from './rules.js';
import { KINDS } from './review.js';
import { BOTS } from './bots.js';
import { mono, skin } from '../theme.js';
import { tone } from '../tone.js';
import { Gif, palette } from './gif.js';

const FONT = '"Mona Sans Variable", "Helvetica Neue", Arial, sans-serif', pics = new Map();
const load = u => { if (!pics.has(u)) pics.set(u, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pics.delete(u); no(new Error('A picture did not load.')); }; i.src = u; })); return pics.get(u); };
/** A colour of the page, as grey when the page is black and white. */
const ink = h => { if (!mono()) return h; const n = parseInt(h.slice(1), 16), t = Math.round(tone(n >> 16, n >> 8 & 255, n & 255)); return `rgb(${t},${t},${t})`; };
const set = async () => new Map(await Promise.all([1, 2, 3, 4, 5, 6].flatMap(p => [p, -p]).map(async p => [p, await load(pieceUrl(p))])));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const type = (g, size, weight, wide = 100, tight = -.02) => { g.font = `${weight} ${size}px ${FONT}`; g.fontStretch = wide > 106 ? 'semi-expanded' : 'normal'; g.letterSpacing = `${size * tight}px`; };
/** Writes text no wider than `w`, making it smaller if it must be. */
function fit(g, t, x, y, w, size, weight, wide, tight) { do type(g, size, weight, wide, tight); while (g.measureText(t).width > w && (size -= 2) > 12); g.fillText(t, x, y); return size; }

/** Which way round the board goes, and who sits where. */
const seat = g => g.me === -1;
function board(g, art, pos, { x, y, s, flip, last, mark }) {
  const c = s / 8, at = q => { const f = q & 7, r = q >> 3; return [x + (flip ? 7 - f : f) * c, y + (flip ? r : 7 - r) * c]; }, lit = new Set(last ?? []), king = inCheck(pos) ? pos.kings[pos.turn > 0 ? 0 : 1] : -1;
  for (let q = 0; q < 64; q++) { const [a, b] = at(q), light = (q + (q >> 3)) & 1; g.fillStyle = ink(q === king ? '#d9603a' : lit.has(q) ? light ? '#f6cf7e' : '#d99a3e' : light ? '#efd3a7' : '#ab6b42'); g.fillRect(a, b, c, c); }
  for (let q = 0; q < 64; q++) if (pos.b[q]) { const [a, b] = at(q); g.drawImage(art.get(pos.b[q]), a, b, c, c); }
  if (mark) { const [a, b] = at(mark.to), r = c * .21; sign(g, mark.kind, Math.min(x + s - r, a + c * .93), Math.max(y + r, b + c * .07), r); }
}
/** The round badge a review gives to a move. */
function sign(g, kind, x, y, r) {
  const k = KINDS[kind], z = r / 11; g.save(); g.translate(x - 12 * z, y - 12 * z); g.scale(z, z); g.beginPath(); g.arc(12, 12, 11, 0, 7); g.fillStyle = ink(k.color); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
  for (const m of k.art.matchAll(/<path( class="solid")? d="([^"]+)"/g)) { const p = new Path2D(m[2]); m[1] ? g.fill(p) : g.stroke(p); } g.restore();
}
const squares = l => l ? [l.m.drop ? l.m.to : l.m.from, l.m.to] : null, turns = m => Math.ceil(m.ply / 2);
/** The game in one line, told by whoever shares it. */
export function headline(g) {
  const m = g.match, r = m.result, foe = g.me === 2 ? '' : g.names[g.me > 0 ? 1 : 0], n = turns(m), moves = `${n} ${n === 1 ? 'move' : 'moves'}`; if (g.me === 2) return [r.winner ? `${r.winner > 0 ? 'White' : 'Black'} won` : 'A draw', `in ${moves}`];
  return r.winner === 0 ? [`A draw with ${foe}`, `after ${moves}`] : r.winner === g.me ? [`I beat ${foe}`, `in ${moves}`] : [`${foe} beat me`, `in ${moves}`];
}
const mean = l => l.length ? Math.round(l.reduce((s, m) => s + m.acc, 0) / l.length) : null;
/** What a review found, for each side: White first. */
function found(m, marks) { const first = m.first.turn; return [1, -1].map(side => { const l = marks.filter((k, i) => k && (i % 2 === 1 ? first : -first) === side); return { acc: mean(l), n: k => l.filter(x => x.kind === k).length }; }); }

/** The card: 1080 by 1350, the size phones show best. The board shows the finest move of the game, or how it ended. */
export async function card(g, marks) {
  const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), m = g.match, side = g.me === 2 ? 1 : g.me; await Promise.all([document.fonts.load(`700 80px ${FONT}`), document.fonts.load(`500 30px ${FONT}`)]); const art = await set();
  const bot = g.foe.kind === 'computer' ? BOTS[g.foe.level] : null, hero = bot && g.names[g.me > 0 ? 1 : 0] === bot.name ? face(bot.name) : skin(`/pieces/king-${m.result.winner < 0 ? 'umber' : 'ivory'}.webp`), pic = await load(hero).catch(() => null);
  let best = 0; if (marks?.length) for (let i = 1; i <= m.ply; i++) if (['brilliant', 'great'].includes(marks[i]?.kind) && (g.me === 2 || (i % 2 === 1 ? m.first.turn : -m.first.turn) === g.me) && (!best || (marks[i].kind === 'brilliant') > (marks[best].kind === 'brilliant'))) best = i;
  // the ground, a low sun, and the piece you played against
  x.fillStyle = ink('#f2a654'); x.fillRect(0, 0, W, H); x.fillStyle = ink('#ffd28a'); x.beginPath(); x.arc(870, 300, 250, 0, 7); x.fill(); x.fillStyle = ink('#24120a'); x.fillRect(0, 440, W, H - 440);
  if (pic) { const h = 400, w = h * pic.width / pic.height; x.drawImage(pic, 870 - w / 2, 446 - h, w, h); }
  const [a, b] = headline(g); x.fillStyle = ink('#23140a'); x.textBaseline = 'alphabetic'; const words = a.split(' '), lines = words.length > 2 && a.length > 9 ? [words.slice(0, -1).join(' '), words.at(-1)] : [a]; let y = 150; for (const l of lines) { const s = fit(x, l, 64, y, 590, 116, 700, 112, -.045); y += Math.max(84, s * .95); } type(x, 46, 600, 100); x.fillText(b, 68, y - 18); type(x, 30, 550); x.fillText(`${ending(m.result)}.`, 68, y + 32);
  const S = 640, bx = 64, by = 508, i = best || m.ply, l = m.line[i - 1]; x.save(); x.beginPath(); x.roundRect(bx, by, S, S, 18); x.clip(); board(x, art, l?.pos ?? m.first, { x: bx, y: by, s: S, flip: seat(g), last: squares(l) }); x.restore(); if (marks?.[i]) sign(x, marks[i].kind, ...(q => [Math.min(bx + S - 14, bx + ((seat(g) ? 7 - (q & 7) : q & 7) + .93) * S / 8), Math.max(by + 14, by + ((seat(g) ? q >> 3 : 7 - (q >> 3)) + .07) * S / 8)])(l.m.to), 24);
  const rx = 752, rw = W - rx - 56, pale = ink('#fff1da'), soft = ink('#e2bd92'); x.fillStyle = pale; let ry = by + 24;
  if (marks?.length) {
    const f = found(m, marks), me = f[side > 0 ? 0 : 1], foe = f[side > 0 ? 1 : 0]; x.fillStyle = soft; type(x, 28, 550); x.fillText(g.me === 2 ? 'White, accuracy' : 'My accuracy', rx, ry); x.fillStyle = pale; type(x, 168, 700, 112, -.06); x.fillText(String(me.acc ?? '–'), rx - 8, ry + 148); x.fillStyle = soft; type(x, 28, 550); fit(x, `${g.names[side > 0 ? 1 : 0]}, ${foe.acc ?? '–'}`, rx, ry + 196, rw, 28, 550); ry += 262;
    const kinds = Object.keys(KINDS).filter(k => me.n(k)).slice(0, 6); for (const k of kinds) { sign(x, k, rx + 20, ry, 20); x.fillStyle = pale; type(x, 30, 600); x.fillText(KINDS[k].name, rx + 54, ry + 11); x.textAlign = 'right'; x.fillText(String(me.n(k)), rx + rw, ry + 11); x.textAlign = 'left'; ry += 62; }
  } else {
    const facts = [[String(turns(m)), turns(m) === 1 ? 'move' : 'moves'], [String(m.line.filter(z => /x/.test(z.san)).length), 'captures'], [String(m.line.filter(z => /[+#]/.test(z.san)).length), 'checks']]; for (const [n, t] of facts) { x.fillStyle = pale; type(x, 124, 700, 112, -.06); x.fillText(n, rx - 6, ry + 86); x.fillStyle = soft; type(x, 30, 550); x.fillText(t, rx, ry + 130); ry += 214; }
  }
  const name = m.variant === 'standard' ? openingOf(m.line) : null; x.fillStyle = pale; fit(x, best ? `${KINDS[marks[best].kind].name}: move ${Math.ceil(best / 2)}, ${l.san}` : name ?? VARIANTS[m.variant].name, 64, 1222, W - 128, 42, 640, 106, -.03); x.fillStyle = soft; const when = new Date(m.line.at(-1)?.at ?? Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), clock = m.time ? `${speed(m.time)} ${clockName(m.time)}` : 'No clock'; fit(x, `${best && name ? name + '. ' : ''}${clock}. ${when}.`, 64, 1272, 640, 28, 500); x.textAlign = 'right'; type(x, 28, 600); x.fillText(location.host.startsWith('localhost') ? 'Sam Joshua' : location.host, W - 56, 1272); x.textAlign = 'left';
  return new Promise((ok, no) => c.toBlob(o => o ? ok(o) : no(new Error('The picture could not be made.')), 'image/png'));
}

/** The whole game as a GIF, 480 wide. Long games play faster, so nobody waits more than about a minute. `alive` can stop the work. */
export async function film(g, marks, { each, alive = () => true } = {}) {
  const S = 480, bar = 44, W = S, H = S + bar * 2, c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }), art = await set(), m = g.match, flip = seat(g), step = Math.max(260, Math.min(850, 6e4 / Math.max(1, m.ply)));
  const name = (side, y) => { x.fillStyle = ink('#24120a'); x.fillRect(0, y, W, bar); x.fillStyle = ink(side > 0 ? '#fff3df' : '#140a05'); x.strokeStyle = ink('#b98659'); x.lineWidth = 2; x.beginPath(); x.arc(22, y + bar / 2, 7, 0, 7); x.fill(); x.stroke(); x.fillStyle = ink('#fff1da'); x.textBaseline = 'middle'; fit(x, g.names[side > 0 ? 0 : 1].replace(/^You$/, 'Me'), 40, y + bar / 2 + 1, 230, 19, 620); };
  const draw = i => { const l = m.line[i - 1]; name(flip ? 1 : -1, 0); name(flip ? -1 : 1, S + bar); x.textAlign = 'right'; x.fillStyle = ink('#e2bd92'); type(x, 18, 580); if (l) x.fillText(`${Math.ceil(i / 2)}. ${i % 2 ? '' : '… '}${l.san}`, W - 14, S + bar * 1.5 + 1); if (i === m.ply && m.result) { x.fillText(m.result.winner ? `${m.result.winner > 0 ? 'White' : 'Black'} won` : 'Draw', W - 14, bar / 2 + 1); } x.textAlign = 'left'; board(x, art, l?.pos ?? m.first, { x: 0, y: bar, s: S, flip, last: squares(l), mark: marks?.[i] && l ? { to: l.m.to, kind: marks[i].kind } : null }); return x.getImageData(0, 0, W, H).data; };
  await document.fonts.load(`620 19px ${FONT}`); const look = []; for (let k = 0; k <= 5; k++) look.push(draw(Math.round(m.ply * k / 5))); if (marks?.length) for (const kind of Object.keys(KINDS)) { const i = marks.findIndex(z => z?.kind === kind); if (i > 0) look.push(draw(i)); }
  const gif = new Gif(W, H, palette(look)); let rest = performance.now(); for (let i = 0; i <= m.ply; i++) { if (!alive()) return null; gif.add(draw(i), i === m.ply ? 3500 : i ? step : 900); each?.(i / (m.ply || 1)); if (performance.now() - rest > 12) { await new Promise(r => setTimeout(r)); rest = performance.now(); } }
  return new Blob(gif.end(), { type: 'image/gif' });
}

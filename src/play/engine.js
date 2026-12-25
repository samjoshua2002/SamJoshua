// The computer players. Stockfish runs standard chess and Chess960; my own small player covers the other kinds and the first two levels. Each works in its own thread, so the page never stutters.
import { parse, play, fromUci } from './rules.js';
import { BOTS, choose, opening } from './bots.js';
const FISH = '/engine/stockfish-19-lite-single.js', knows = v => v === 'standard' || v === 'chess960';
export const LEVELS = [null, { name: 'Just learning', depth: 1 }, { name: 'Beginner', depth: 2 }, { name: 'Casual', to: 4, ms: 120, depth: 2 }, { name: 'Club player', to: 6, ms: 200, depth: 3 }, { name: 'Strong club player', to: 9, ms: 300, depth: 4 }, { name: 'Expert', to: 12, ms: 450, depth: 9 }, { name: 'Master', to: 16, ms: 800, depth: 12 }, { name: 'Full strength', to: 24, ms: 1400, depth: 20 }, { name: 'Beginner with claws', depth: 1 }, { name: 'Casual', to: 3, ms: 100, depth: 2 }, { name: 'Casual, and hungry', to: 5, ms: 150, depth: 2 }, { name: 'Club player', to: 7, ms: 240, depth: 3 }, { name: 'Strong club player', to: 10, ms: 350, depth: 5 }, { name: 'Expert', to: 13, ms: 550, depth: 10 }, { name: 'Says he is average', to: 17, ms: 900, depth: 12 }, { name: 'Strong club player', to: 11, ms: 400, depth: 6 }, { name: 'Club player', to: 8, ms: 270, depth: 4 }];
let bot = null, count = 0; const waiting = new Map();
function small(q) { if (!bot) { bot = new Worker(new URL('./bot.worker.js', import.meta.url), { type: 'module' }); bot.onmessage = e => { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id); }; bot.onerror = () => { for (const f of waiting.values()) f({ uci: null, error: 'The small player stopped.' }); waiting.clear(); bot = null; }; } const id = ++count; return new Promise(r => { waiting.set(id, r); bot.postMessage({ id, ...q }); }); }

// ---- Stockfish, spoken to in plain text
let fish = null, queue = Promise.resolve(), hear = null;
function wake() {
  if (fish) return fish.ready; const w = new Worker(FISH); fish = { w, send: s => w.postMessage(s) }; w.onmessage = e => hear?.(String(e.data));
  fish.ready = new Promise((ok, no) => { const t = setTimeout(() => no(new Error('Stockfish did not start.')), 25e3); w.onerror = e => { clearTimeout(t); fish = null; hear?.('bestmove (none)'); no(new Error(e.message || 'Stockfish did not start.')); }; hear = l => { if (l.startsWith('uciok')) { fish.send('setoption name Hash value 32'); fish.send('isready'); } else if (l.startsWith('readyok')) { clearTimeout(t); hear = null; ok(); } }; fish.send('uci'); }); return fish.ready;
}
function big({ variant, fen, line, skill = 20, go, onInfo, lines = 1 }) {
  const run = async () => { await wake(); return new Promise(done => { const info = { uci: null }; hear = l => { if (l.startsWith('info ') && / pv /.test(l) && !/ (lower|upper)bound /.test(l)) { const n = k => +(l.match(new RegExp(` ${k} (-?\\d+)`))?.[1] ?? NaN); if (lines > 2) { info.all ??= []; info.all[n('multipv') - 1] = { uci: l.split(' pv ')[1].trim().split(' ')[0], ...(/ mate /.test(l) ? { mate: n('mate') } : { cp: n('cp') }) }; if (n('multipv') > 1) return; } if (n('multipv') === 2) { info.second = / mate /.test(l) ? { mate: n('mate') } : { cp: n('cp') }; return; } info.depth = n('depth'); info.pv = l.split(' pv ')[1].trim().split(' '); if (/ mate /.test(l)) { info.mate = n('mate'); delete info.cp; } else { info.cp = n('cp'); delete info.mate; } onInfo?.(info); } else if (l.startsWith('bestmove')) { hear = null; const m = l.split(' ')[1]; info.uci = !m || m === '(none)' ? null : m; info.best = info.uci; done(info); } }; fish.send(`setoption name UCI_Chess960 value ${variant === 'chess960'}`); fish.send(`setoption name Skill Level value ${skill}`); fish.send(`setoption name MultiPV value ${lines}`); fish.send(`position fen ${fen}${line.length ? ' moves ' + line.join(' ') : ''}`); fish.send(go); }); };
  const p = queue.then(run, run); queue = p.catch(() => {}); return p;
}
/** Loads the engine ahead of time, while someone is still choosing. */
export const warm = variant => { if (knows(variant)) wake().catch(() => {}); };
const worth = x => x.mate !== undefined ? Math.sign(x.mate || -1) * (1e4 - Math.abs(x.mate) * 10) : x.cp ?? 0;
/** The move of the bot at this level: { uci, best, v }. `v` is what it thinks of its own position. `left` is what remains on its clock, in milliseconds. */
export async function reply({ variant, fen, line, level, left = Infinity }) {
  const l = LEVELS[level], bot = BOTS[level], cap = Math.max(40, Math.min(l.ms ?? 400, left / 30)); let pos = parse(fen, variant); for (const u of line) { const m = fromUci(pos, u); if (!m) break; pos = play(pos, m); }
  if (variant === 'standard' && line.length < 12) { const u = opening(bot, line); if (u && fromUci(pos, u)) return { uci: u, known: true }; }
  let r = null; if (knows(variant) && l.to) try { r = await big({ variant, fen, line, lines: bot.noise ? 8 : 1, go: `go depth ${l.to} movetime ${Math.round(cap)}` }); if (!r.uci) r = null; } catch (e) { console.warn(e); }
  r ??= await small({ variant, fen, line, depth: l.depth, noise: bot.noise ? 1 : 0, all: bot.noise ? 1 : 0, ms: Math.round(Math.max(40, Math.min(l.depth > 8 ? l.ms * 1.6 : 900, left / 25))) }); if (!r.uci) return r;
  const list = (r.all ?? []).filter(Boolean).map(x => ({ m: fromUci(pos, x.uci), uci: x.uci, v: worth(x) })).filter(x => x.m), pick = list.length > 1 ? choose(bot, pos, list) : null; return { uci: pick?.uci ?? r.uci, best: r.best ?? r.uci, v: worth(r) };
}
/** What the position is worth: { cp } or { mate } from White's side, with the best move. */
export async function judge({ variant, fen, line, depth = 14, ms = 900, onInfo, lines = 1 }) {
  const side = (() => { let p = parse(fen, variant); for (const u of line) { const m = fromUci(p, u); if (!m) break; p = play(p, m); } return p.turn; })(), flip = r => ({ ...(r.cp !== undefined && { cp: r.cp * side }), ...(r.mate !== undefined && { mate: r.mate * side }) }), white = r => ({ ...r, ...(r.second && { second: flip(r.second) }), ...(r.cp !== undefined && { cp: r.cp * side }), ...(r.mate !== undefined && { mate: r.mate * side }) });
  if (knows(variant)) try { return white(await big({ variant, fen, line, lines, go: `go depth ${depth} movetime ${ms}`, onInfo: onInfo && (i => onInfo(white(i))) })); } catch (e) { console.warn(e); } return white(await small({ variant, fen, line, depth: 12, ms: Math.min(ms, 260) }));
}
export const quit = () => { if (fish) fish.send('stop'); };

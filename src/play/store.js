// What the browser remembers: your choices, the game you left, the games you finished and your puzzle score. For guests it stays here; with an account, sync.js also keeps it on the game server, so every device shows the same.
// `own` is what was counted on this device alone. The server adds the devices up, so nothing is ever counted twice. `todo` lists what it has not been told yet.
const KEY = 'sam-joshua-chess', EMPTY = { prefs: {}, now: null, seats: [], games: [], log: [], days: {}, puzzles: { solved: 0, tried: 0, run: 0, best: 0 }, own: null, owner: null, device: null, seen: 0, prefsAt: 0, todo: { log: [], games: [] } };
let data = null, told = () => {};
const uid = () => [...crypto.getRandomValues(new Uint8Array(9))].map(x => x.toString(16).padStart(2, '0')).join('');
/** Fills in what older visits did not store yet. */
function whole(d) { d = { ...structuredClone(EMPTY), ...d }; d.device ??= uid(); if (!d.own) { d.own = { days: structuredClone(d.days), puzzles: { ...d.puzzles, at: d.puzzles.tried ? Date.now() : 0 } }; d.todo = { log: d.log.map(x => x.id), games: d.games.map(x => x.id) }; } return d; }
function load(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; } }
const read = () => data ??= whole(load(KEY));
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private windows may refuse; the game goes on */ } };
/** Calls back whenever something changed that belongs to the account. */
export const watch = f => { told = f; };
const mark = (k, id) => { const t = read().todo; t[k] = [...t[k].filter(x => x !== id), id]; };
export const get = k => read()[k];
export const set = (k, v) => { read()[k] = v; write(); return v; };
export const prefs = (more = {}) => { read().prefsAt = Date.now(); const p = set('prefs', { ...read().prefs, ...more }); told(); return p; };
/** Keeps a finished game, newest first. */
export const keep = g => { mark('games', g.id); set('games', [g, ...read().games.filter(x => x.id !== g.id)].slice(0, 40)); };
/** A seat is your place in a friend game: the game's id and the secret that proves it is you. */
export const seat = id => read().seats.find(s => s.id === id) ?? null;
export const sit = s => set('seats', [s, ...read().seats.filter(x => x.id !== s.id)].slice(0, 30));
export const stand = id => set('seats', read().seats.filter(s => s.id !== id));
/** The log keeps one short line for every finished game, long after the game itself has made room for newer ones. */
export const record = e => { mark('log', e.id); set('log', [...read().log.filter(x => x.id !== e.id), e].sort((a, b) => a.at - b.at).slice(-2000)); told(); };
export const amend = (id, more) => { mark('log', id); set('log', read().log.map(x => x.id === id ? { ...x, ...more } : x)); told(); };
/** Counts something done today: g for a finished game, p for a solved puzzle, t for one tried. Says whether it was the first of the day. */
export function did(k) { const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, x = read().days[day] ?? {}, first = k !== 't' && !x.g && !x.p, up = days => ({ ...days, [day]: { ...days[day], [k]: (days[day]?.[k] ?? 0) + 1 } }); data.own.days = up(data.own.days); set('days', up(data.days)); told(); return first; }
/** Counts a puzzle, solved or not. */
export function puzzled(ok) { const s = read().puzzles, run = ok ? s.run + 1 : 0, best = Math.max(s.best, run), o = data.own.puzzles; data.own.puzzles = { solved: o.solved + ok, tried: o.tried + 1, run, best: Math.max(o.best, run), at: Date.now() }; set('puzzles', { solved: s.solved + ok, tried: s.tried + 1, run, best }); told(); }

// ------------------------------------------------ whose it is
const add = (a, b) => { const o = structuredClone(a); for (const day in b) { o[day] ??= {}; for (const k in b[day]) o[day][k] = (o[day][k] ?? 0) + b[day][k]; } return o; };
const both = (a, b) => ({ solved: a.solved + b.solved, tried: a.tried + b.tried, best: Math.max(a.best, b.best), run: (b.at ?? 0) > (a.at ?? 0) ? b.run : a.run, at: Math.max(a.at ?? 0, b.at ?? 0) });
/** Of two lines about the same game, the one with a review. */
const finer = (a, b) => !a ? b : !b ? a : a.acc === null && b.acc !== null ? b : a;
const joined = (a, b) => { const m = new Map(a.map(x => [x.id, x])); for (const x of b) m.set(x.id, finer(m.get(x.id), x)); return [...m.values()].sort((x, y) => x.at - y.at).slice(-2000); };
const shelf = (a, b) => { const m = new Map([...b, ...a].map(x => [x.id, x])); return [...m.values()].sort((x, y) => (y.left ?? 0) - (x.left ?? 0)).slice(0, 40); };
/** Someone signed in. What a guest did here becomes theirs; what belongs to somebody else on this device is put aside until they are back. */
export function claim(who) {
  const d = read(); if (d.owner === who) return; const mine = load(KEY + ':' + who); if (d.owner) { try { localStorage.setItem(KEY + ':' + d.owner, JSON.stringify(d)); } catch { /* the server has it */ } data = whole(mine ?? { prefs: d.prefs }); }
  else if (mine) { const m = whole(mine); data = { ...m, now: d.now ?? m.now, seats: [...d.seats, ...m.seats.filter(s => !d.seats.some(x => x.id === s.id))].slice(0, 30), games: shelf(d.games, m.games), log: joined(m.log, d.log), days: add(m.days, d.own.days), puzzles: both({ ...m.puzzles, at: m.own.puzzles.at }, d.own.puzzles), own: { days: add(m.own.days, d.own.days), puzzles: both(m.own.puzzles, d.own.puzzles) }, todo: { log: [...m.todo.log, ...d.log.map(x => x.id)], games: [...m.todo.games, ...d.games.map(x => x.id)] } }; delete data.puzzles.at; }
  else data.prefsAt = 0; data.owner = who; write(); try { localStorage.removeItem(KEY + ':' + who); } catch { /* nothing was kept */ }
}
/** Someone signed out: their games leave the screen, and wait on this device for when they are back. */
export function leave() { const d = read(); if (!d.owner) return; try { localStorage.setItem(KEY + ':' + d.owner, JSON.stringify(d)); } catch { /* the server has it */ } data = whole({ prefs: { ...d.prefs, look: undefined } }); write(); }
/** The account was deleted: this device forgets it too, and starts again. */
export function erase() { const { owner } = read(); data = whole({}); write(); if (owner) try { localStorage.removeItem(KEY + ':' + owner); } catch { /* nothing was kept */ } }

// ------------------------------------------------ for sync.js
const HERE = ['hush', 'guest'];
/** The next bundle for the server: a part of what is new, and everything that is small. */
export function parcel(lines = 100, saves = 8) { const d = read(), log = d.todo.log.slice(0, lines), games = d.todo.games.slice(0, saves); return { device: d.device, since: d.seen, own: d.own, prefs: { at: d.prefsAt, all: Object.fromEntries(Object.entries(d.prefs).filter(([k]) => !HERE.includes(k))) }, log: d.log.filter(x => log.includes(x.id)), games: d.games.filter(x => games.includes(x.id)) }; }
/** Takes in the answer to a bundle. Says whether there is more to send. */
export function unpack(sent, a) {
  const d = read(), was = new Map(sent.log.map(x => [x.id, JSON.stringify(x)])), now = new Map(d.log.map(x => [x.id, x])), have = new Set(d.games.map(x => x.id)); d.todo.log = d.todo.log.filter(id => now.has(id) && was.get(id) !== JSON.stringify(now.get(id))); d.todo.games = d.todo.games.filter(id => have.has(id) && !sent.games.some(g => g.id === id));
  d.log = joined(d.log, a.log); d.games = shelf(d.games, a.games); d.days = add(d.own.days, a.others.days); const p = both(a.others.puzzles, d.own.puzzles); delete p.at; d.puzzles = p; d.seen = a.seen;
  if (a.prefs && a.prefs.at > d.prefsAt) { d.prefs = { ...a.prefs.all, ...Object.fromEntries(HERE.filter(k => k in d.prefs).map(k => [k, d.prefs[k]])) }; d.prefsAt = a.prefs.at; } else if (!d.prefsAt) d.prefsAt = Date.now();
  write(); return a.more || d.todo.log.length > 0 || d.todo.games.length > 0;
}

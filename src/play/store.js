// What the browser remembers between visits: your choices, the game you left, the games you finished and your puzzle score. Nothing here leaves the browser.
const KEY = 'sam-joshua-chess', EMPTY = { prefs: {}, now: null, seats: [], games: [], log: [], days: {}, puzzles: { solved: 0, tried: 0, run: 0, best: 0 } };
let data = null;
function read() {
  if (data) return data;
  try { data = { ...structuredClone(EMPTY), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { data = structuredClone(EMPTY); }
  return data;
}
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private windows may refuse; the game goes on */ } };
export const get = k => read()[k];
export const set = (k, v) => { read()[k] = v; write(); return v; };
export const prefs = (more = {}) => set('prefs', { ...read().prefs, ...more });
/** Keeps a finished game, newest first. */
export const keep = g => set('games', [g, ...read().games.filter(x => x.id !== g.id)].slice(0, 40));
/** A seat is your place in a friend game: the game's id and the secret that proves it is you. */
export const seat = id => read().seats.find(s => s.id === id) ?? null;
export const sit = s => set('seats', [s, ...read().seats.filter(x => x.id !== s.id)].slice(0, 30));
export const stand = id => set('seats', read().seats.filter(s => s.id !== id));
/** The log keeps one short line for every finished game, long after the game itself has made room for newer ones. */
export const record = e => set('log', [...read().log.filter(x => x.id !== e.id), e].sort((a, b) => a.at - b.at).slice(-2000));
export const amend = (id, more) => set('log', read().log.map(x => x.id === id ? { ...x, ...more } : x));
/** Counts something done today: g for a finished game, p for a solved puzzle, t for one tried. Says whether it was the first of the day. */
export function did(k) { const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, x = read().days[day] ?? {}, first = k !== 't' && !x.g && !x.p; set('days', { ...read().days, [day]: { ...x, [k]: (x[k] ?? 0) + 1 } }); return first; }

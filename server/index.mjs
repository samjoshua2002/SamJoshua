// The referee for games between people, and the hall where they find each other. It keeps the board, both clocks and the rules, so neither player has to trust the other's browser.
// Settings come from the environment: PORT, ORIGINS (sites that may talk to it), DATA (where games are kept), SIGN_IN (the Keycloak address), SIGN_IN_CLIENT, SIGN_IN_SECRET (lets it move an account to another Google address), TRUST_PROXY, and AZURE_OPENAI_ENDPOINT, _API_KEY, _DEPLOYMENT and _API_VERSION for the coach.
import { createServer } from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WebSocketServer } from 'ws';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Match, goodTime } from '../src/play/match.js';
import { VARIANTS } from '../src/play/rules.js';
import { answer, azure } from './coach.mjs';
import { share } from './share.mjs';
import { accounts } from './accounts.mjs';

const HOUR = 36e5, DAY = 24 * HOUR, list = s => s.split(',').map(x => x.trim()).filter(Boolean);
export function start({ port = 5190, origins = ['http://localhost:5180'], data = ':memory:', signIn = '', client = 'chess-website', proxy = false, limits = {}, write = null, move = null, remove = null, log = console.log } = {}) {
  const LIMIT = { sockets: 12, made: 30, live: 4000, burst: 40, told: 120, toldAll: 3000, synced: 600, ...limits };
  if (data !== ':memory:') mkdirSync(dirname(data), { recursive: true });
  const db = new DatabaseSync(data);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, body TEXT NOT NULL, white TEXT, black TEXT, winner INTEGER, over INTEGER NOT NULL DEFAULT 0, touched INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS by_white ON games (white, touched); CREATE INDEX IF NOT EXISTS by_black ON games (black, touched); CREATE INDEX IF NOT EXISTS by_age ON games (over, touched);
    CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, name TEXT NOT NULL, puzzles TEXT) STRICT;
    CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, yes INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (a, b)) STRICT; CREATE INDEX IF NOT EXISTS by_friend ON friends (b);
    CREATE TABLE IF NOT EXISTS stars (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b)) STRICT;`); if (!db.prepare('PRAGMA table_info(people)').all().some(c => c.name === 'look')) db.exec('ALTER TABLE people ADD COLUMN look TEXT'); if (!db.prepare('PRAGMA table_info(people)').all().some(c => c.name === 'title')) db.exec('ALTER TABLE people ADD COLUMN title TEXT'); db.exec(`CREATE TABLE IF NOT EXISTS lines (who TEXT NOT NULL, id TEXT NOT NULL, at INTEGER NOT NULL, rev INTEGER NOT NULL, line TEXT, save TEXT, PRIMARY KEY (who, id)) STRICT; CREATE INDEX IF NOT EXISTS by_rev ON lines (who, rev); CREATE INDEX IF NOT EXISTS by_time ON lines (who, at);
    CREATE TABLE IF NOT EXISTS tallies (who TEXT NOT NULL, device TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (who, device)) STRICT; CREATE TABLE IF NOT EXISTS choices (who TEXT PRIMARY KEY, at INTEGER NOT NULL, body TEXT NOT NULL) STRICT;`);
  const sql = Object.fromEntries(Object.entries({
    put: 'INSERT INTO games (id, body, white, black, winner, over, touched) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body, white = excluded.white, black = excluded.black, winner = excluded.winner, over = excluded.over, touched = excluded.touched',
    get: 'SELECT body FROM games WHERE id = ?', live: 'SELECT id FROM games WHERE over = 0', count: 'SELECT count(*) AS n FROM games WHERE over = 0', mine: 'SELECT id, body FROM games WHERE over = 0 AND (white = ?1 OR black = ?1) ORDER BY touched DESC LIMIT 30',
    score: 'SELECT sum((white = ?1 AND winner = 1) OR (black = ?1 AND winner = -1)) AS won, sum((white = ?1 AND winner = -1) OR (black = ?1 AND winner = 1)) AS lost, sum(winner = 0) AS drawn FROM games WHERE over = 1 AND winner IS NOT NULL AND (white = ?1 OR black = ?1)',
    old: 'DELETE FROM games WHERE (over = 1 AND touched < ?1) OR (over = 0 AND touched < ?2)', meet: 'INSERT INTO people (id, name, title) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, title = excluded.title', dress: 'UPDATE people SET look = ? WHERE id = ?', person: 'SELECT name, puzzles, look FROM people WHERE id = ?',
    find: `SELECT id, name, title, look FROM people WHERE (name LIKE ?1 ESCAPE '\\' OR title LIKE ?1 ESCAPE '\\') AND id <> ?2 AND instr(name, '@') = 0 ORDER BY name LIKE ?3 ESCAPE '\\' DESC, length(name), name LIMIT 40`, named: 'SELECT id, name, look FROM people WHERE name = ? COLLATE NOCASE LIMIT 2', ask: 'INSERT OR IGNORE INTO friends (a, b, yes) VALUES (?, ?, 0)', agree: 'UPDATE friends SET yes = 1 WHERE a = ? AND b = ?', part: 'DELETE FROM friends WHERE (a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)',
    friends: 'SELECT p.id AS id, p.name AS name, p.title AS title, p.look AS look, f.yes AS yes, f.a = ?1 AS mine, EXISTS (SELECT 1 FROM stars s WHERE s.a = ?1 AND s.b = p.id) AS star FROM friends f JOIN people p ON p.id = CASE WHEN f.a = ?1 THEN f.b ELSE f.a END WHERE f.a = ?1 OR f.b = ?1 ORDER BY p.name COLLATE NOCASE LIMIT 200',
    rev: 'SELECT coalesce(max(rev), 0) AS n FROM lines WHERE who = ?', news: 'SELECT id, rev, line, save FROM lines WHERE who = ? AND rev > ? ORDER BY rev LIMIT 200', line: 'SELECT line, save FROM lines WHERE who = ? AND id = ?', write: 'INSERT INTO lines (who, id, at, rev, line, save) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (who, id) DO UPDATE SET at = excluded.at, rev = excluded.rev, line = excluded.line, save = excluded.save',
    trim: 'DELETE FROM lines WHERE who = ?1 AND id IN (SELECT id FROM lines WHERE who = ?1 ORDER BY at DESC LIMIT -1 OFFSET 2000)', light: 'UPDATE lines SET save = NULL WHERE who = ?1 AND save IS NOT NULL AND id IN (SELECT id FROM lines WHERE who = ?1 AND save IS NOT NULL ORDER BY at DESC LIMIT -1 OFFSET 40)',
    tally: 'INSERT INTO tallies (who, device, body) VALUES (?, ?, ?) ON CONFLICT (who, device) DO UPDATE SET body = excluded.body', devices: 'SELECT device, body FROM tallies WHERE who = ?', forget: 'DELETE FROM tallies WHERE who = ? AND device = ?', choices: 'SELECT at, body FROM choices WHERE who = ?', choose: 'INSERT INTO choices (who, at, body) VALUES (?, ?, ?) ON CONFLICT (who) DO UPDATE SET at = excluded.at, body = excluded.body',
    played: 'SELECT id FROM games WHERE white = ?1 OR black = ?1', drop: 'DELETE FROM games WHERE id = ?',
    star: 'INSERT OR IGNORE INTO stars (a, b) VALUES (?, ?)', unstar: 'DELETE FROM stars WHERE a = ? AND b = ?',
    met: 'SELECT p.id AS id, p.name AS name, p.title AS title, p.look AS look, max(g.touched) AS at FROM games g JOIN people p ON p.id = CASE WHEN g.white = ?1 THEN g.black ELSE g.white END WHERE (g.white = ?1 OR g.black = ?1) AND g.winner IS NOT NULL AND p.id <> ?1 GROUP BY p.id ORDER BY at DESC LIMIT 20',
  }).map(([k, v]) => [k, db.prepare(v)]));

  // ------------------------------------------------ who is asking
  let keys = null; const gone = new Map(); // accounts just deleted: their last pass is still valid for a few minutes, and must not bring them back
  async function who(token) {
    if (!signIn || typeof token !== 'string' || token.length > 6000) return null;
    try {
      if (!keys) { const r = await fetch(signIn + '/.well-known/openid-configuration', { signal: AbortSignal.timeout(5000) }); keys = createRemoteJWKSet(new URL((await r.json()).jwks_uri)); }
      const { payload: p } = await jwtVerify(token, keys, { issuer: signIn, algorithms: ['RS256', 'PS256', 'ES256'] });
      if ((p.azp ?? p.client_id) !== client || !p.sub || gone.has(p.sub) || (p.typ && p.typ !== 'Bearer')) return null;
      const me = { id: p.sub, name: tidy(p.preferred_username ?? p.name) }; sql.meet.run(me.id, me.name, typeof p.nickname === 'string' && p.nickname.trim() ? tidy(p.nickname, 24) : null); return me;
    } catch { return null; }
  }
  /** The name of one of the site's own characters. The site knows which ones exist; anything else shows as the usual chess piece. */
  const looks = l => typeof l === 'string' && /^[A-Z][a-z]{1,11}(-\d\d?)?$/.test(l) ? l : null, wears = l => l ? { look: l } : {};
  const tidy = (n, most = 20) => (typeof n === 'string' ? n : '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, most) || 'Guest';
  const secret = () => randomBytes(24).toString('base64url'), hash = k => createHash('sha256').update(k).digest('hex'), same = (k, h) => typeof k === 'string' && k.length < 100 && !!h && timingSafeEqual(Buffer.from(hash(k)), Buffer.from(h));

  // ------------------------------------------------ the games
  const tables = new Map();
  const put = g => { const r = g.match.result; sql.put.run(g.id, JSON.stringify({ match: g.match.save(), seats: g.seats, wants: g.wants, next: g.next ?? null, coach: g.coach ?? 0 }), g.seats[0]?.sub ?? null, g.seats[1]?.sub ?? null, r && r.how !== 'aborted' ? r.winner : null, r ? 1 : 0, Date.now()); };
  function find(id) {
    if (typeof id !== 'string' || !/^[\w-]{8,16}$/.test(id)) return null; if (tables.has(id)) return tables.get(id); const row = sql.get.get(id); if (!row) return null;
    const d = JSON.parse(row.body), g = { id, match: Match.load(d.match), seats: d.seats, wants: d.wants ?? 0, next: d.next, coach: d.coach ?? 0, sockets: new Set(), timer: 0, said: 0 }; tables.set(id, g); watch(g); return g;
  }
  function make({ variant, time, seats }) { const g = { id: randomBytes(8).toString('base64url'), match: new Match({ variant, time }), seats, wants: 0, sockets: new Set(), timer: 0, said: 0 }; tables.set(g.id, g); put(g); return g; }
  /** Rings when the player to move runs out of time. */
  function watch(g) { clearTimeout(g.timer); const m = g.match; if (!m.running || !g.seats.every(Boolean)) return; g.timer = setTimeout(() => { if (m.flag()) settle(g); else watch(g); }, Math.min(2 ** 31 - 1, m.left(m.turn) + 30)); g.timer.unref?.(); }
  const rest = g => { if (!g.sockets.size && (g.match.result || !g.match.running || g.match.time.days)) { clearTimeout(g.timer); if (g.match.time?.days && !g.match.result) watch(g); else tables.delete(g.id); } };
  const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, tell = (g, m) => { for (const ws of g.sockets) send(ws, m); };
  const here = (g, i) => [...g.sockets].some(ws => ws.side === (i ? -1 : 1));
  const state = (g, side, key) => ({ t: 'state', id: g.id, you: side, ...(key && { key }), game: g.match.save(), players: g.seats.map((s, i) => s && { name: s.name, ...wears(s.look), member: !!s.sub, here: here(g, i) }), wants: g.wants, coach: g.coach ?? 0, now: Date.now() });
  const settle = g => { put(g); watch(g); if (g.match.result) relate(...g.seats.map(s => s?.sub).filter(Boolean)); else news(); for (const ws of g.sockets) send(ws, state(g, ws.side)); };

  const DO = {
    sync: (g, ws) => send(ws, state(g, ws.side)),
    move(g, ws, m) {
      const k = g.match; if (!g.seats.every(Boolean) || k.result || k.turn !== ws.side || m.ply !== k.ply) return send(ws, state(g, ws.side)); const now = Date.now(), i = k.move(m.uci, now, Math.min(ws.lag ?? 0, 200)); if (!i) return settle(g);
      put(g); watch(g); tell(g, { t: 'move', uci: i.uci, ply: k.ply, left: i.left, since: k.since, now }); if (k.result) settle(g);
    },
    flag: g => { if (g.match.flag()) settle(g); },
    resign(g, ws) { const k = g.match; if (k.result) return; if (!g.seats.every(Boolean)) { k.end(0, 'aborted'); dares = dares.filter(d => d.game !== g.id); news(); } else k.resign(ws.side); settle(g); },
    draw(g, ws, m) { const k = g.match, me = ws.side; if (k.result || !g.seats.every(Boolean)) return; if (k.offer === -me) m.yes ? k.end(0, 'agreed') : k.offer = 0; else if (m.yes && !k.offer && g.asked !== `d${me}${k.ply}`) { k.offer = me; g.asked = `d${me}${k.ply}`; } settle(g); },
    back(g, ws, m) { const k = g.match, me = ws.side; if (k.result || !k.ply) return; if (k.ask === -me) { if (m.yes) k.back(k.turn === k.ask ? Math.min(2, k.ply) : 1); else k.ask = 0; } else if (m.yes && !k.ask && g.asked !== `b${me}${k.ply}`) { k.ask = me; g.asked = `b${me}${k.ply}`; } settle(g); },
    /** Coaches and live badges help a player, so in a friend game both have to want them, and either can end it. */
    coach(g, ws, m) { const k = g.match, me = ws.side; if (k.result) return; if (!m.yes) g.coach = 0; else if (g.coach === -me) g.coach = 2; else if (!g.coach && g.nudged !== `${me}${k.ply}`) { g.coach = me; g.nudged = `${me}${k.ply}`; } settle(g); },
    claim(g, ws) { if (g.match.turn === ws.side && g.match.claimDraw()) settle(g); },
    hello(g, ws, m) { if (Number.isInteger(m.i) && m.i >= 0 && m.i < 6 && Date.now() - (ws.spoke ?? 0) > 1500) { ws.spoke = Date.now(); tell(g, { t: 'hello', side: ws.side, i: m.i }); } },
    rematch(g, ws) {
      if (!g.match.result || g.next) return; if (g.wants !== -ws.side) { g.wants = ws.side; return settle(g); } const fresh = [secret(), secret()], [w, b] = g.seats, n = make({ variant: g.match.variant, time: g.match.time, seats: [{ ...b, key: hash(fresh[0]) }, { ...w, key: hash(fresh[1]) }] }); g.next = n.id; put(g); watch(n);
      for (const s of g.sockets) send(s, { t: 'next', id: n.id, key: fresh[s.side > 0 ? 1 : 0] });
    },
  };
  async function join(ws, m) {
    const me = await who(m.token), g = find(m.id); if (ws.readyState !== 1) return; if (!g) return refuse(ws, 'gone'); if (ws.game) return; let side = 0, key = null; g.seats.forEach((s, i) => { if (s && !side && ((me && s.sub === me.id) || same(m.key, s.key))) side = i ? -1 : 1; });
    if (!side) { const i = g.seats.findIndex(s => !s); if (i < 0 || g.match.result) return refuse(ws, 'full'); key = secret(); g.seats[i] = { name: me?.name ?? tidy(m.name), sub: me?.id ?? null, look: looks(m.look), key: hash(key) }; side = i ? -1 : 1; g.match.since = Date.now(); dares = dares.filter(d => d.game !== g.id); put(g); }
    else if (me) { const s = g.seats[side > 0 ? 0 : 1]; if (!s.sub && !g.seats.some(x => x?.sub === me.id)) { s.sub = me.id; s.name = me.name; put(g); } }
    if (typeof m.look === 'string') g.seats[side > 0 ? 0 : 1].look = looks(m.look);
    ws.me = me; ws.game = g; ws.side = side; news(); g.sockets.add(ws); watch(g); for (const s of g.sockets) send(s, state(g, s.side, s === ws ? key : null));
  }
  // ------------------------------------------------ the hall: who is here, which games are open, and friends
  const hall = new Set(); let seeks = [], dares = [], due = 0;
  /** Tells everyone in the hall how things stand, at most a few times a second. */
  function news() { due ||= setTimeout(() => { due = 0; const on = new Map(); let games = 0; for (const g of tables.values()) if (!g.match.result && g.seats.every(Boolean) && g.sockets.size) games++; for (const ws of wss.clients) if (ws.me && ws.readyState === 1) on.set(ws.me.id, Math.max(on.get(ws.me.id) ?? 1, ws.game && !ws.game.match.result && !ws.game.match.time?.days ? 2 : 1)); for (const ws of hall) greet(ws, on, games); }, 120); due.unref?.(); }
  function greet(ws, on, games) {
    const id = ws.me?.id, mine = dares.find(d => d.by === ws && !d.game);
    send(ws, { t: 'hall', you: ws.me?.name ?? null, people: hall.size, games, seeks: seeks.slice(-60).reverse().map(s => ({ id: s.id, name: s.by.called, ...wears(s.by.look), member: !!s.by.me, variant: s.variant, time: s.time, colour: s.colour, ...(s.by === ws && { mine: true }) })), dared: mine ? mine.name : null, invited: dares.filter(d => d.by === ws && d.game).map(d => d.name),
      friends: (ws.friends ?? []).filter(f => f.yes).map(f => ({ id: f.id, name: f.name, ...(f.title && { title: f.title }), ...wears(f.look), on: on.get(f.id) ?? 0, star: !!f.star })), met: (ws.met ?? []).map(f => ({ id: f.id, name: f.name, ...(f.title && { title: f.title }), ...wears(f.look), at: f.at, on: on.get(f.id) ?? 0 })), asks: (ws.friends ?? []).filter(f => !f.yes && !f.mine).map(f => ({ id: f.id, name: f.name, ...(f.title && { title: f.title }), ...wears(f.look) })), sent: (ws.friends ?? []).filter(f => !f.yes && f.mine).map(f => ({ id: f.id, name: f.name, ...(f.title && { title: f.title }), ...wears(f.look) })), dares: id ? dares.filter(d => d.to === id).map(d => ({ id: d.id, name: d.by.called, ...wears(d.by.look), variant: d.variant, time: d.time, you: d.colour === 'white' ? -1 : d.colour === 'black' ? 1 : 0 })) : [] });
  }
  const relate = (...ids) => { for (const ws of hall) if (ws.me && ids.includes(ws.me.id)) know(ws); news(); };
  /** Loads the friends of someone in the hall, and the people they played lately. */
  const know = ws => { ws.friends = ws.me ? sql.friends.all(ws.me.id).map(f => ({ ...f })) : []; ws.met = ws.me ? sql.met.all(ws.me.id).map(f => ({ ...f })) : []; };
  const free = ws => { seeks = seeks.filter(s => s.by !== ws); dares = dares.filter(d => d.by !== ws); };
  const wish = m => Object.hasOwn(VARIANTS, m.variant) && goodTime(m.time ?? null) ? { variant: m.variant, time: m.time ? m.time.days ? { days: m.time.days } : { base: m.time.base, inc: m.time.inc } : null, colour: ['white', 'black'].includes(m.colour) ? m.colour : 'either' } : null;
  /** Seats two people at a new table. The colour is the one the first of them asked for. */
  function pair(a, b, w) { const i = w.colour === 'white' ? 0 : w.colour === 'black' ? 1 : randomBytes(1)[0] & 1, keys = [secret(), secret()], seat = (ws, k) => ({ name: ws.called, sub: ws.me?.id ?? null, look: ws.look, key: hash(k) }), seats = []; seats[i] = seat(a, keys[i]); seats[1 - i] = seat(b, keys[1 - i]); const g = make({ variant: w.variant, time: w.time, seats }); watch(g); free(a); free(b); send(a, { t: 'start', id: g.id, key: keys[i], with: b.called }); send(b, { t: 'start', id: g.id, key: keys[1 - i], with: a.called }); news(); }
  const same2 = (a, b) => a === b || (a.me && a.me.id === b.me?.id), room = () => sql.count.get().n < LIMIT.live, sorry = (ws, why) => send(ws, { t: 'sorry', why });
  const HALL = {
    seek(ws, m) { const w = wish(m); if (!w) return sorry(ws, 'bad'); if (!room() || !bump('s' + (ws.me?.id ?? ws.ip), LIMIT.made * 4, HOUR)) return sorry(ws, 'busy'); free(ws); const s = seeks.find(s => !same2(s.by, ws) && s.variant === w.variant && JSON.stringify(s.time) === JSON.stringify(w.time) && (s.colour === 'either' || w.colour === 'either' || s.colour !== w.colour)); if (s) return s.colour === 'either' ? pair(ws, s.by, w) : pair(s.by, ws, s); seeks.push({ id: randomBytes(6).toString('base64url'), by: ws, ...w }); news(); },
    unseek(ws) { free(ws); news(); },
    take(ws, m) { const s = seeks.find(s => s.id === m.id); if (!s) return sorry(ws, 'taken'); if (same2(s.by, ws)) return sorry(ws, 'self'); if (!room()) return sorry(ws, 'busy'); pair(s.by, ws, s); },
    befriend(ws, m) { if (!ws.me) return sorry(ws, 'guest'); if (!bump('f' + ws.me.id, 30, HOUR)) return sorry(ws, 'busy'); const l = typeof m.name === 'string' ? sql.named.all(tidy(m.name)) : []; if (l.length !== 1) return sorry(ws, 'nobody'); if (l[0].id === ws.me.id) return sorry(ws, 'self'); const had = (ws.friends ?? []).find(f => f.id === l[0].id); if (had) { if (!had.yes && !had.mine) sql.agree.run(had.id, ws.me.id); } else if ((ws.friends ?? []).length < 200) sql.ask.run(ws.me.id, l[0].id); relate(ws.me.id, l[0].id); },
    yes(ws, m) { if (ws.me && typeof m.id === 'string') { sql.agree.run(m.id, ws.me.id); relate(ws.me.id, m.id); } },
    unfriend(ws, m) { if (ws.me && typeof m.id === 'string') { sql.part.run(ws.me.id, m.id); sql.unstar.run(ws.me.id, m.id); sql.unstar.run(m.id, ws.me.id); relate(ws.me.id, m.id); } },
    star(ws, m) { if (!ws.me || !(ws.friends ?? []).some(f => f.id === m.id && f.yes)) return; sql[m.on ? 'star' : 'unstar'].run(ws.me.id, m.id); relate(ws.me.id); },
    /** Friends can be challenged, and so can people you played lately. Someone who is no friend and said no is left alone for a day. */
    dare(ws, m) { const w = wish(m), f = (ws.friends ?? []).find(f => f.id === m.id && f.yes) ?? (ws.met ?? []).find(f => f.id === m.id); if (!w || !f) return sorry(ws, 'bad'); if ((counts.get(`n${f.id}${ws.me.id}`)?.until ?? 0) > Date.now()) return sorry(ws, 'declined'); if (!room() || !bump('d' + ws.me.id, 60, HOUR)) return sorry(ws, 'busy'); free(ws); dares.push({ id: randomBytes(6).toString('base64url'), by: ws, to: f.id, name: f.name, ...w }); news(); },
    /** Accounts whose name matches what is being typed: people you know first, then whoever is here. Only names and characters leave the server, and never a name that is an email address. */
    find(ws, m) {
      if (!ws.me) return sorry(ws, 'guest'); const text = typeof m.q === 'string' ? m.q.trim().slice(0, 20) : ''; if (!text) return; if (!bump('l' + ws.me.id, 600, HOUR)) return sorry(ws, 'busy'); const like = text.replace(/[\\%_]/g, '\\$&'), pals = new Map((ws.friends ?? []).map(f => [f.id, f.yes ? 'friend' : f.mine ? 'asked' : 'asks'])), met = new Set((ws.met ?? []).map(f => f.id)), busy = new Map(); for (const c of wss.clients) if (c.me && c.readyState === 1) busy.set(c.me.id, Math.max(busy.get(c.me.id) ?? 1, c.game && !c.game.match.result && !c.game.match.time?.days ? 2 : 1));
      const rank = f => (pals.has(f.id) ? 4 : met.has(f.id) ? 2 : 0) + (busy.has(f.id) ? 1 : 0); send(ws, { t: 'found', q: text, people: sql.find.all(`%${like}%`, ws.me.id, `${like}%`).sort((a, b) => rank(b) - rank(a)).slice(0, 8).map(f => ({ id: f.id, name: f.name, ...(f.title && { title: f.title }), ...wears(f.look), on: busy.get(f.id) ?? 0, ...(pals.has(f.id) && { is: pals.get(f.id) }) })) });
    },
    /** Asks a friend, someone you played, or anyone online by the exact name of their account, to take the free seat at your own game. The answer is the same for a wrong name and for someone who is away. */
    invite(ws, m) {
      if (!ws.me) return sorry(ws, 'guest'); const g = find(m.game), i = g ? g.seats.findIndex(s => s?.sub === ws.me.id) : -1; if (i < 0 || g.match.result || g.seats.every(Boolean)) return sorry(ws, 'taken'); if (!bump('i' + ws.me.id, 40, HOUR)) return sorry(ws, 'busy');
      const l = typeof m.name === 'string' ? sql.named.all(tidy(m.name)) : [], f = m.id ? (ws.friends ?? []).find(f => f.id === m.id && f.yes) ?? (ws.met ?? []).find(f => f.id === m.id) : l.length === 1 ? l[0] : null; if (f?.id === ws.me.id) return sorry(ws, 'self'); if (!f || ![...hall].some(o => o.me?.id === f.id)) return sorry(ws, 'away'); if ((counts.get(`n${f.id}${ws.me.id}`)?.until ?? 0) > Date.now()) return sorry(ws, 'away');
      const mine = dares.filter(d => d.by === ws && d.game === g.id); if (mine.some(d => d.to === f.id)) return; if (mine.length > 7) return sorry(ws, 'busy'); dares.push({ id: randomBytes(6).toString('base64url'), by: ws, to: f.id, name: f.name, game: g.id, variant: g.match.variant, time: g.match.time, colour: i ? 'black' : 'white' }); news();
    },
    accept(ws, m) { const d = dares.find(d => d.id === m.id && ws.me && d.to === ws.me.id); if (!d) return sorry(ws, 'taken'); if (d.game) { const g = find(d.game); dares = dares.filter(x => x !== d); news(); return !g || g.match.result || g.seats.every(Boolean) ? sorry(ws, 'taken') : send(ws, { t: 'start', id: g.id, with: d.by.called }); } if (!room()) return sorry(ws, 'busy'); pair(d.by, ws, d); },
    decline(ws, m) { const d = dares.find(d => d.id === m.id && ws.me && d.to === ws.me.id); if (d) { dares = dares.filter(x => x !== d); if (!(ws.friends ?? []).some(f => f.yes && f.id === d.by.me?.id)) counts.set(`n${ws.me.id}${d.by.me?.id}`, { n: 1, until: Date.now() + DAY }); sorry(d.by, 'declined'); news(); } },
  };
  async function enter(ws, m) { const me = await who(m.token); if (ws.readyState !== 1) return; if (ws.me?.id !== me?.id) free(ws); ws.me = me; ws.called = me?.name ?? tidy(m.name); ws.look = looks(m.look); if (me && typeof m.look === 'string' && sql.person.get(me.id)?.look !== ws.look) { sql.dress.run(ws.look, me.id); for (const o of hall) if (o !== ws && [...(o.friends ?? []), ...(o.met ?? [])].some(f => f.id === me.id)) know(o); } know(ws); hall.add(ws); news(); }
  /** Deletes everything kept about someone. Games against other people stay for them, without the name, the character or the way back in. */
  function erase(id) {
    const pals = sql.friends.all(id).map(f => f.id);
    for (const row of sql.played.all(id)) {
      const g = find(row.id), k = g.match, other = g.seats.find(s => s && s.sub !== id), side = g.seats[0]?.sub === id ? 1 : -1; if (!k.result) { if (other) k.resign(side); else k.end(0, 'aborted'); }
      dares = dares.filter(d => d.game !== g.id); g.seats = g.seats.map(s => s?.sub === id ? { name: 'Deleted player', sub: null, look: null, key: null } : s); if (g.wants === side) g.wants = 0; if (other) settle(g); for (const ws of [...g.sockets]) if (ws.me?.id === id) ws.close(1008); if (!other) { clearTimeout(g.timer); tables.delete(g.id); sql.drop.run(g.id); } else rest(g);
    }
    db.exec('BEGIN'); try { for (const [t, ...by] of [['friends', 'a', 'b'], ['stars', 'a', 'b'], ['lines', 'who'], ['tallies', 'who'], ['choices', 'who'], ['people', 'id']]) for (const c of by) db.prepare(`DELETE FROM ${t} WHERE ${c} = ?`).run(id); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    dares = dares.filter(d => d.to !== id); for (const ws of [...hall]) if (ws.me?.id === id) { free(ws); hall.delete(ws); ws.close(1008); } for (const k of [...counts.keys()]) if (k.includes(id)) counts.delete(k); for (const ws of hall) if (ws.me && (pals.includes(ws.me.id) || (ws.met ?? []).some(f => f.id === id))) know(ws); news();
  }
  const refuse = (ws, why) => { send(ws, { t: 'no', why }); ws.close(1008); };

  // ------------------------------------------------ plain web requests
  const said = new Map(), counts = new Map(), bump = (k, max, span) => { const now = Date.now(), c = counts.get(k); if (!c || c.until < now) { counts.set(k, { n: 1, until: now + span }); return true; } return ++c.n <= max; };
  const address = q => (proxy && String(q.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim()) || q.socket.remoteAddress || '?', fine = o => origins.includes(o);
  const read = (q, most = 2000) => new Promise((ok, no) => { let s = ''; q.setEncoding('utf8'); q.on('data', c => { s += c; if (s.length > most) { no(new Error('long')); q.destroy(); } }); q.on('end', () => { try { const d = JSON.parse(s || '{}'); d && typeof d === 'object' ? ok(d) : no(new Error('odd')); } catch (e) { no(e); } }); q.on('error', no); });
  const http = createServer(async (q, r) => {
    const o = q.headers.origin, head = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...(fine(o) && { 'access-control-allow-origin': o, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-max-age': '600' }) }, say = (code, d) => { r.writeHead(code, head); r.end(JSON.stringify(d)); };
    try {
      const path = new URL(q.url, 'http://x').pathname, pass = /^Bearer (.+)$/.exec(q.headers.authorization ?? '')?.[1]; if (q.method === 'OPTIONS') { r.writeHead(fine(o) ? 204 : 403, head); return r.end(); } if (path === '/health') return say(200, { ok: true }); if (o && !fine(o)) return say(403, { error: 'bad' }); if (!bump('q' + address(q), 240, 60e3)) return say(429, { error: 'busy' });
      if (path === '/games' && q.method === 'POST') {
        const d = await read(q), me = await who(pass); if (!Object.hasOwn(VARIANTS, d.variant) || !goodTime(d.time ?? null)) return say(400, { error: 'bad' }); if (!bump('m' + address(q), LIMIT.made, HOUR) || sql.count.get().n >= LIMIT.live) return say(429, { error: 'busy' });
        const key = secret(), i = d.colour === 'white' ? 0 : d.colour === 'black' ? 1 : randomBytes(1)[0] & 1, seats = [null, null]; seats[i] = { name: me?.name ?? tidy(d.name), sub: me?.id ?? null, look: looks(d.look), key: hash(key) }; const g = make({ variant: d.variant, time: d.time ?? null, seats }); return say(201, { id: g.id, key, you: i ? -1 : 1 });
      }
      const at = /^\/games\/([\w-]{8,16})$/.exec(path); if (at && q.method === 'GET') { const g = find(at[1]); if (!g) return say(404, { error: 'gone' }); const free = g.seats.findIndex(s => !s), d = { variant: g.match.variant, time: g.match.time, full: free < 0 || !!g.match.result, you: free < 0 ? 0 : free ? -1 : 1, host: g.seats.find(Boolean)?.name ?? 'Guest', ...wears(g.seats.find(Boolean)?.look) }; rest(g); return say(200, d); }
      if (path === '/me' || path === '/me/all' || path === '/me/email') {
        const me = await who(pass); if (!me) return say(401, { error: 'bad' });
        if (path === '/me' && q.method === 'GET') { const s = sql.score.get(me.id), p = sql.person.get(me.id); return say(200, { name: me.name, look: p?.look ?? null, won: s.won ?? 0, lost: s.lost ?? 0, drawn: s.drawn ?? 0, puzzles: p?.puzzles ? JSON.parse(p.puzzles) : null, playing: sql.mine.all(me.id).map(x => { const b = JSON.parse(x.body), foe = b.seats.find(s => s && s.sub !== me.id); return { id: x.id, with: foe?.name, days: !!b.match.time?.days }; }) }); }
        if (path === '/me' && q.method === 'DELETE') {
          if (!remove) return say(503, { error: 'off' }); if (!bump('x' + me.id, 10, HOUR)) return say(429, { error: 'busy' }); gone.set(me.id, Date.now() + HOUR);
          try { await remove(me.id); } catch (e) { gone.delete(me.id); log('An account could not be deleted:', e.message); return say(502, { error: 'kept' }); } // nothing has been touched yet
          try { erase(me.id); } catch (e) { log(`The sign-in account ${me.id} is deleted, but not all of its games and numbers:`, e.message); throw e; } return say(200, { gone: true });
        }
        if (path === '/me/email' && q.method === 'POST') { if (!move) return say(503, { error: 'off' }); if (!bump('e' + me.id, 10, HOUR)) return say(429, { error: 'busy' }); return say(200, { how: await move(me.id) }); }
        if (path === '/me/all' && q.method === 'POST') { if (!bump('a' + me.id, LIMIT.synced, HOUR)) return say(429, { error: 'busy' }); const d = await read(q, 9e5); if (gone.has(me.id)) return say(401, { error: 'bad' }); const a = share({ db, sql }, me.id, d); return a ? say(200, a) : say(400, { error: 'bad' }); }
      }
      if (['/coach', '/ask'].includes(path) && q.method === 'POST') return say(...await answer(path, write ? await read(q, 9000) : null, { write, said, log, allow: () => bump('c' + address(q), LIMIT.told, HOUR) && bump('coach', LIMIT.toldAll, DAY) }));
      say(404, { error: 'gone' });
    } catch (e) { if (!r.headersSent) say(e instanceof SyntaxError || ['long', 'odd'].includes(e.message) ? 400 : 500, { error: 'bad' }); }
  });

  // ------------------------------------------------ the open line to each player
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8192 }), open = new Map();
  http.on('upgrade', (q, socket, h) => {
    const ip = address(q); if (new URL(q.url, 'http://x').pathname !== '/play' || !fine(q.headers.origin) || (open.get(ip) ?? 0) >= LIMIT.sockets) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    wss.handleUpgrade(q, socket, h, ws => {
      open.set(ip, (open.get(ip) ?? 0) + 1); let n = 0, since = Date.now(); ws.alive = true; ws.ip = ip; const shy = setTimeout(() => { if (!ws.game && !hall.has(ws)) ws.close(1008); }, 12e3);
      ws.on('message', async raw => {
        const now = Date.now(); if (now - since > 5000) { n = 0; since = now; } if (++n > LIMIT.burst) return ws.close(1008); let m; try { m = JSON.parse(raw); } catch { return refuse(ws, 'bad'); } if (!m || typeof m !== 'object') return refuse(ws, 'bad'); if (m.t === 'ping') return send(ws, { t: 'pong' });
        try { if (m.t === 'join') { if (!ws.joining) { ws.joining = true; await join(ws, m); } } else if (m.t === 'lobby') { if (!ws.joining) await enter(ws, m); } else if (hall.has(ws)) { if (Object.hasOwn(HALL, m.t)) HALL[m.t](ws, m); } else if (ws.game && Object.hasOwn(DO, m.t)) DO[m.t](ws.game, ws, m); } catch (e) { log('A message could not be handled:', e.message); refuse(ws, 'bad'); }
      });
      ws.on('pong', () => { ws.alive = true; ws.lag = Date.now() - ws.asked >> 1; }); ws.on('error', () => {});
      ws.on('close', () => { clearTimeout(shy); const c = open.get(ip) - 1; c > 0 ? open.set(ip, c) : open.delete(ip); if (hall.delete(ws)) free(ws); news(); const g = ws.game; if (!g) return; g.sockets.delete(ws); for (const s of g.sockets) send(s, state(g, s.side)); rest(g); }); ws.asked = Date.now(); ws.ping();
    });
  });
  const pulse = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.asked = Date.now(); ws.ping(); } const now = Date.now(); for (const [k, c] of counts) if (c.until < now) counts.delete(k); for (const [k, t] of gone) if (t < now) gone.delete(k); }, 25e3);
  const sweep = () => { const n = sql.old.run(Date.now() - 180 * DAY, Date.now() - 30 * DAY).changes; if (n) log(`Cleared ${n} old games.`); }; sweep(); const broom = setInterval(sweep, 6 * HOUR); for (const { id } of sql.live.all()) { const g = find(id); if (g.match.flag()) put(g); rest(g); }
  return new Promise((ok, no) => { http.once('error', no); http.listen(port, () => ok({ port: http.address().port, tables, close: () => new Promise(done => { clearInterval(pulse); clearInterval(broom); clearTimeout(due); for (const g of tables.values()) clearTimeout(g.timer); for (const ws of wss.clients) ws.terminate(); http.close(() => { db.close(); done(); }); http.closeAllConnections(); }) })); });
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const e = process.env, s = await start({ port: +(e.PORT ?? 5190), origins: list(e.ORIGINS ?? 'http://localhost:5180'), data: e.DATA ?? new URL('./data/games.db', import.meta.url).pathname, signIn: (e.SIGN_IN ?? 'http://localhost:8080/realms/chess').replace(/\/$/, ''), client: e.SIGN_IN_CLIENT ?? 'chess-website', proxy: e.TRUST_PROXY === '1', write: azure(e), ...accounts({ signIn: (e.SIGN_IN ?? 'http://localhost:8080/realms/chess').replace(/\/$/, ''), secret: e.SIGN_IN_SECRET }) });
  console.log(`The game server is listening on port ${s.port}.`); for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => s.close().then(() => process.exit(0)));
}

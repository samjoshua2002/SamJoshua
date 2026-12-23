// Plays real games against the server over real connections, with a stand-in sign-in service that hands out proper signed passes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { start } from '../index.mjs';

const SITE = 'http://localhost:5180'; let s, base, issuer, idp, keys, other;
const pass = (sub, name, over = {}, key = keys.privateKey) => new SignJWT({ preferred_username: name, azp: 'chess-website', typ: 'Bearer', ...over }).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setIssuer(over.iss ?? issuer).setSubject(sub).setIssuedAt().setExpirationTime(over.exp ?? '5m').sign(key);
before(async () => {
  keys = await generateKeyPair('RS256', { extractable: true }); other = await generateKeyPair('RS256'); const jwk = { ...await exportJWK(keys.publicKey), kid: 'k', alg: 'RS256', use: 'sig' };
  idp = createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(q.url.endsWith('/keys') ? { keys: [jwk] } : { issuer, jwks_uri: issuer + '/keys' })); }); await new Promise(ok => idp.listen(0, ok)); issuer = `http://localhost:${idp.address().port}`;
  s = await start({ port: 0, origins: [SITE], signIn: issuer, limits: { sockets: 60, made: 200 }, log() {} }); base = `http://localhost:${s.port}`;
});
after(async () => { await s.close(); idp.close(); });
const call = async (path, { method = 'GET', body, token, origin = SITE } = {}) => { const r = await fetch(base + path, { method, headers: { origin, 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }); return { status: r.status, head: r.headers, d: await r.json().catch(() => null) }; };
/** A visitor's connection that can wait for a kind of message. */
function dial(first, origin = SITE) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/play', { origin }), seen = [], waits = []; let last = {};
  ws.on('message', m => { const d = JSON.parse(m); last[d.t] = d; seen.push(d); for (const w of [...waits]) if (w.f(d)) { waits.splice(waits.indexOf(w), 1); w.ok(d); } }); ws.on('error', () => {}); if (first) ws.on('open', () => ws.send(JSON.stringify(first)));
  return { ws, seen, last, send: (t, d = {}) => ws.send(JSON.stringify({ t, ...d })), until: (t, f = () => true, ms = 3000) => { const test = d => d.t === t && f(d), had = seen.findLast(test); if (had) return Promise.resolve(had); return new Promise((ok, no) => { waits.push({ f: test, ok }); setTimeout(() => no(new Error('waited too long for ' + t)), ms).unref(); }); }, fresh(t, f = () => true, ms = 3000) { seen.length = 0; return this.until(t, f, ms); }, closed: new Promise(ok => ws.on('close', ok)), end: () => ws.close() };
}
const newGame = async (over = {}, token) => (await call('/games', { method: 'POST', token, body: { variant: 'standard', time: { base: 300, inc: 2 }, colour: 'white', name: 'Ann', ...over } })).d;
async function twoAt(over) { const g = await newGame(over), a = dial({ t: 'join', id: g.id, key: g.key }); await a.until('state'); const b = dial({ t: 'join', id: g.id, name: 'Ben' }), sb = await b.until('state'); await a.until('state', m => m.players.every(Boolean)); return { g, a, b, keyB: sb.key }; }

test('a friend opens the link and both play to mate', async () => {
  const { g, a, b } = await twoAt(); assert.equal((await call('/games/' + g.id)).d.full, true); let ply = 0;
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) { (ply % 2 ? b : a).send('move', { uci: m, ply }); ply++; await Promise.all([a, b].map(x => x.until('move', d => d.ply === ply))); }
  const end = await a.until('state', m => m.game.result); assert.deepEqual([end.game.result.winner, end.game.result.how], [-1, 'checkmate']); a.end(); b.end();
});
test('the server refuses moves that are illegal, out of turn or late', async () => {
  const { a, b } = await twoAt(); b.send('move', { uci: 'e7e5', ply: 0 }); assert.equal((await b.fresh('state')).game.line.length, 0); a.send('move', { uci: 'e2e5', ply: 0 }); assert.equal((await a.fresh('state')).game.line.length, 0); a.send('move', { uci: 'e2e4', ply: 0 }); await b.until('move'); a.send('move', { uci: 'd2d4', ply: 0 }); assert.equal((await a.fresh('state')).game.line.length, 1); a.end(); b.end();
});
test('a third person cannot sit down, and a player who drops can come back', async () => {
  const { g, a, b, keyB } = await twoAt(), c = dial({ t: 'join', id: g.id, name: 'Cat' }); assert.equal((await c.until('no')).why, 'full'); b.end(); await a.until('state', m => m.players[1] && !m.players[1].here); const again = dial({ t: 'join', id: g.id, key: keyB }), st = await again.until('state'); assert.equal(st.you, -1); assert.equal(st.key, undefined); const thief = dial({ t: 'join', id: g.id, key: 'x'.repeat(32) }); assert.equal((await thief.until('no')).why, 'full'); a.end(); again.end();
});
test('the clock runs out on the server', async () => { const { a, b } = await twoAt({ time: { base: 15, inc: 0 } }); a.send('move', { uci: 'e2e4', ply: 0 }); await b.until('move'); b.send('move', { uci: 'e7e5', ply: 1 }); await a.until('move', m => m.ply === 2); const g = [...s.tables.values()].find(t => t.match.line.length === 2 && t.match.running && t.sockets.size === 2 && t.match.time.base === 15); g.match.since -= 16e3; b.send('flag'); const end = await a.until('state', m => m.game.result); assert.deepEqual([end.game.result.winner, end.game.result.how], [-1, 'time']); a.end(); b.end(); });
test('draws, take backs, resigning and playing again', async () => {
  const { a, b } = await twoAt(); a.send('move', { uci: 'e2e4', ply: 0 }); await b.until('move'); b.send('move', { uci: 'e7e5', ply: 1 }); await a.until('move', m => m.ply === 2);
  a.send('back', { yes: true }); await b.until('state', m => m.game.ask === 1); b.send('back', { yes: true }); const st = await a.until('state', m => m.game.line.length === 0); assert.equal(st.game.line.length, 0);
  a.send('move', { uci: 'd2d4', ply: 0 }); await b.until('move', m => m.uci === 'd2d4'); b.send('move', { uci: 'd7d5', ply: 1 }); await a.until('move', m => m.uci === 'd7d5'); a.send('draw', { yes: true }); await b.until('state', m => m.game.offer === 1); b.send('draw', { yes: false }); await a.fresh('state', m => !m.game.offer); b.send('resign'); const end = await a.until('state', m => m.game.result); assert.equal(end.game.result.winner, 1);
  a.send('rematch'); await b.until('state', m => m.wants === 1); b.send('rematch'); const [na, nb] = await Promise.all([a.until('next'), b.until('next')]); assert.equal(na.id, nb.id); assert.notEqual(na.key, nb.key); const a2 = dial({ t: 'join', id: na.id, key: na.key }); assert.equal((await a2.until('state')).you, -1); for (const x of [a, b, a2]) x.end();
});
test('bad requests are turned away', async () => {
  assert.equal((await call('/games', { method: 'POST', body: { variant: 'constructor', time: null } })).status, 400); assert.equal((await call('/games', { method: 'POST', body: { variant: 'standard', time: { base: 1, inc: 0 } } })).status, 400); assert.equal((await call('/games', { method: 'POST', body: '{' })).status, 400); assert.equal((await call('/games', { origin: 'https://evil.example', method: 'POST', body: {} })).status, 403); assert.equal((await call('/games/nothere1')).status, 404); assert.equal((await call('/me')).status, 401);
  const evil = dial({ t: 'join', id: 'whatever1' }, 'https://evil.example'); await evil.closed; assert.equal(evil.seen.length, 0); const odd = dial(); await new Promise(ok => odd.ws.on('open', ok)); odd.ws.send('not json'); await odd.closed; const pre = await fetch(base + '/games', { method: 'OPTIONS', headers: { origin: SITE } }); assert.equal(pre.headers.get('access-control-allow-origin'), SITE);
});
test('only passes from the right sign-in service count', async () => {
  assert.equal((await call('/me', { token: await pass('u1', 'Ann') })).status, 200); const bad = [await pass('u1', 'Ann', { azp: 'another-site' }), await pass('u1', 'Ann', { iss: 'https://elsewhere.example' }), await pass('u1', 'Ann', { exp: Math.floor(Date.now() / 1000) - 90 }), await pass('u1', 'Ann', {}, other.privateKey), await pass('u1', 'Ann', { typ: 'ID' }), 'nonsense']; for (const token of bad) assert.equal((await call('/me', { token })).status, 401);
});
test('two strangers who want the same game are paired at once', async () => {
  const a = dial({ t: 'lobby', name: 'Dee' }), b = dial({ t: 'lobby', name: 'Eli' }); await a.until('hall', m => m.people >= 2); a.send('seek', { variant: 'horde', time: { base: 180, inc: 2 }, colour: 'black' }); const h = await b.until('hall', m => m.seeks.length); assert.deepEqual([h.seeks[0].name, h.seeks[0].variant, h.seeks[0].mine], ['Dee', 'horde', undefined]); b.send('seek', { variant: 'horde', time: { base: 180, inc: 2 } }); const [x, y] = await Promise.all([a.until('start'), b.until('start')]); assert.equal(x.id, y.id); assert.deepEqual([x.with, y.with], ['Eli', 'Dee']);
  const ga = dial({ t: 'join', id: x.id, key: x.key }), gb = dial({ t: 'join', id: y.id, key: y.key }); assert.equal((await ga.until('state')).you, -1); assert.equal((await gb.until('state')).you, 1); await a.until('hall', m => m.seeks.length === 0 && m.games >= 1); for (const v of [a, b, ga, gb]) v.end();
});
test('an open game can be taken from the list, and leaves with its owner', async () => {
  const a = dial({ t: 'lobby', name: 'Fay' }), b = dial({ t: 'lobby', name: 'Gus' }); await b.until('hall'); a.ws.on('open', () => {}); await a.until('hall'); a.send('seek', { variant: 'atomic', time: null, colour: 'white' }); const id = (await b.until('hall', m => m.seeks.length)).seeks[0].id; a.send('take', { id }); assert.equal((await a.until('sorry')).why, 'self'); b.send('take', { id }); const [x, y] = await Promise.all([a.until('start'), b.until('start')]); assert.equal(x.id, y.id); b.send('take', { id }); assert.equal((await b.until('sorry')).why, 'taken');
  a.send('seek', { variant: 'standard', time: null, colour: 'white' }); await b.fresh('hall', m => m.seeks.length === 1); b.seen.length = 0; a.end(); await b.until('hall', m => m.seeks.length === 0); b.end();
});
test('friends: asking, agreeing, seeing who is here, challenging', async () => {
  const [ta, tb] = [await pass('m1', 'Hana'), await pass('m2', 'Ivan')], a = dial({ t: 'lobby', token: ta }), b = dial({ t: 'lobby', token: tb }), guest = dial({ t: 'lobby', name: 'Zed' }); await Promise.all([a.until('hall', m => m.you === 'Hana'), b.until('hall', m => m.you === 'Ivan'), guest.until('hall')]);
  guest.send('befriend', { name: 'Hana' }); assert.equal((await guest.until('sorry')).why, 'guest'); a.send('befriend', { name: 'Nobody at all' }); assert.equal((await a.until('sorry')).why, 'nobody'); a.send('befriend', { name: 'ivan' }); const ask = await b.until('hall', m => m.asks.length); assert.equal(ask.asks[0].name, 'Hana'); a.send('yes', { id: 'm2' }); await a.fresh('hall', () => true); assert.equal(a.last.hall.friends.length, 0, 'you cannot agree on behalf of the other');
  b.send('yes', { id: ask.asks[0].id }); const f = await a.until('hall', m => m.friends.length); assert.deepEqual([f.friends[0].name, f.friends[0].on], ['Ivan', 1]); a.send('dare', { id: 'm2', variant: 'standard', time: { base: 60, inc: 0 }, colour: 'white' }); const d = (await b.until('hall', m => m.dares.length)).dares[0]; assert.deepEqual([d.name, d.you], ['Hana', -1]); b.send('decline', { id: d.id }); assert.equal((await a.fresh('sorry')).why, 'declined'); a.send('dare', { id: 'm2', variant: 'standard', time: { base: 60, inc: 0 }, colour: 'white' }); const d2 = (await b.until('hall', m => m.dares.length && m.dares[0].id !== d.id)).dares[0]; guest.send('accept', { id: d2.id }); assert.equal((await guest.fresh('sorry')).why, 'taken'); b.send('accept', { id: d2.id }); const [x, y] = await Promise.all([a.until('start'), b.until('start')]);
  const ga = dial({ t: 'join', id: x.id, key: x.key, token: ta }), gb = dial({ t: 'join', id: y.id, key: y.key, token: tb }); await Promise.all([ga.until('state'), gb.until('state')]); await a.until('hall', m => m.friends[0]?.on === 2); ga.send('move', { uci: 'e2e4', ply: 0 }); await gb.until('move'); gb.send('move', { uci: 'e7e5', ply: 1 }); await ga.until('move', m => m.ply === 2); gb.send('resign'); await ga.until('state', m => m.game.result);
  const me = (await call('/me', { token: ta })).d; assert.deepEqual([me.won, me.lost, me.drawn], [1, 0, 0]); assert.equal((await call('/me', { token: tb })).d.lost, 1); b.end(); gb.end(); await a.until('hall', m => m.friends[0]?.on === 0); a.send('unfriend', { id: 'm2' }); await a.fresh('hall', m => m.friends.length === 0); for (const v of [a, guest, ga]) v.end();
});
test('puzzle scores are kept for members', async () => { const token = await pass('m3', 'Jo'); await call('/me', { token }); await call('/me/puzzles', { method: 'PUT', token, body: { solved: 4, tried: 6, run: 2, best: 3, extra: 'no' } }); assert.deepEqual((await call('/me', { token })).d.puzzles, { solved: 4, tried: 6, run: 2, best: 3 }); });
test('games outlive a restart', async () => {
  const { mkdtempSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path'), dir = mkdtempSync(join(tmpdir(), 'chess-')), opts = { port: 0, origins: [SITE], data: join(dir, 'g.db'), signIn: issuer, log() {} }, was = base; let t = await start(opts); base = `http://localhost:${t.port}`;
  const { g, a, b, keyB } = await twoAt({ time: { days: 3 } }); a.send('move', { uci: 'e2e4', ply: 0 }); await b.until('move'); await t.close(); t = await start(opts); base = `http://localhost:${t.port}`; const again = dial({ t: 'join', id: g.id, key: keyB }), st = await again.until('state'); assert.deepEqual([st.you, st.game.line.length], [-1, 1]); again.send('move', { uci: 'c7c5', ply: 1 }); await again.until('move'); again.end(); await t.close(); base = was; rmSync(dir, { recursive: true });
});

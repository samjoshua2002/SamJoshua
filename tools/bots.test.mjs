// The bots: their openings are real moves, and each one plays the way it is described.
import test from 'node:test'; import assert from 'node:assert/strict';
import { BOTS, choose, opening, taste, lesson } from '../src/play/bots.js';
import { parse, startFen, play, fromUci } from '../src/play/rules.js';
const at = l => l.reduce((p, u) => { const m = fromUci(p, u); assert.ok(m, `${u} in ${l.join(' ')}`); return play(p, m); }, parse(startFen('standard'), 'standard'));
test('every opening a bot knows can be played', () => { for (const b of BOTS.slice(1)) for (const l of b.book) at(l.split(' ')); });
test('openings are followed and then left', () => { const d = BOTS[3]; assert.equal(opening(d, []) !== null, true); assert.equal(opening(d, ['a2a3']), null); assert.equal(opening(BOTS[8], []), null); });
test('bots like different moves', () => { const p = at('e2e4 e7e5 d1h5 b8c6'.split(' ')), hit = fromUci(p, 'h5f7'), calm = fromUci(p, 'b1c3'); assert.ok(taste(BOTS[3].like, p, hit) > taste(BOTS[3].like, p, calm)); assert.ok(taste(BOTS[4].like, p, hit) < taste(BOTS[4].like, p, calm)); });
test('a bot stays near the best move, and full strength never strays', () => { const p = at([]), list = ['e2e4', 'd2d4', 'a2a3', 'g2g4'].map((u, i) => ({ m: fromUci(p, u), uci: u, v: [30, 28, -10, -900][i] })); for (let i = 0; i < 400; i++) { assert.equal(choose(BOTS[8], p, list).uci, 'e2e4'); for (const b of [3, 4, 5, 6, 7]) assert.notEqual(choose(BOTS[b], p, list).uci, 'g2g4'); } });
test('Mira names the piece that hangs', () => { const p = at('e2e4 e7e5 d1g4 d7d6 g4d7'.split(' ')); assert.match(lesson(p, fromUci(p, 'd8d7')), /your queen on d7/); });

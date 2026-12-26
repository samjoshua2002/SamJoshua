import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sign } from '../src/play/signs.js';
import { Match } from '../src/play/match.js';
const after = (fen, uci, variant = 'standard') => { const m = new Match({ variant, fen }), before = m.pos, i = m.move(uci); assert.ok(i, uci); return sign(before, i, m.result)?.key ?? null; };
test('the words over the board say what really happened', () => {
  assert.equal(after('4k3/7p/8/3N4/8/8/7P/4K3 w - - 0 1', 'd5c7'), 'check');
  assert.equal(after('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'd5c7'), 'fork');
  assert.equal(after('r3k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'), 'check');
  assert.equal(after('3q4/6k1/8/8/8/8/8/3RK3 w - - 0 1', 'd1d8'), 'queen');
  assert.equal(after('7k/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8q'), 'promo');
  assert.equal(after('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1'), 'castle');
  assert.equal(after('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'), 'mate');
  assert.equal(after('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4'), null);
});
test('a fork needs two real targets and a piece that cannot simply be taken', () => {
  assert.equal(after('4k3/2p5/r3r3/8/8/8/3N4/6K1 w - - 0 1', 'd2b3'), null);
  assert.equal(after('3rk3/8/8/2r1r3/8/8/3P4/6K1 w - - 0 1', 'd2d4'), null, 'the rook on d8 can take the pawn');
  assert.equal(after('4k3/8/8/2n1n3/8/2P5/3P4/6K1 w - - 0 1', 'd2d4'), 'fork');
});

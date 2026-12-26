import { test } from 'node:test';
import assert from 'node:assert/strict';
const { BOTS, ORDER } = await import('../src/play/bots.js');
const { Chess } = await import('chess.js').catch(() => ({}));

test('every opponent appears once in the order of strength', () => {
  const real = BOTS.map((b, i) => b && i).filter(i => i);
  assert.deepEqual([...ORDER].sort((a, b) => a - b), real);
  assert.equal(new Set(real.map(i => BOTS[i].name)).size, real.length);
});

test('every opening an opponent knows can be played', { skip: !Chess }, () => {
  for (const b of BOTS.filter(Boolean)) for (const line of b.book) { const g = new Chess(); for (const m of line.split(' ')) g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); }
});

test('every drawing is whole', async () => {
  const [A, E, P] = await Promise.all(['anime', 'elite', 'players'].map(f => import(`../src/play/${f}.js`))), FACES = { ...A.FACES, ...E.ELITE_FACES, ...P.PLAYER_FACES }, GROUND = { ...A.GROUND, ...E.ELITE_GROUND, ...P.PLAYER_GROUND };
  for (const [name, draw] of Object.entries(FACES)) {
    const open = []; assert.ok(GROUND[name], name);
    for (const [, shut, tag, self] of draw().matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (self) continue; if (shut) assert.equal(open.pop(), tag, name); else open.push(tag); }
    assert.equal(open.length, 0, name); assert.ok(!/NaN|undefined/.test(draw()), name);
  }
});

test('every character can talk, be touched and notice things', async () => {
  const [{ BOTS }, { CHAT, TOUCH }, { LEVELS }, { watch }, { Match }] = await Promise.all(['bots', 'lines', 'engine', 'notice', 'match'].map(f => import(`../src/play/${f}.js`)));
  const names = BOTS.filter(b => b?.says).map(b => b.name); assert.equal(names.length, 23); assert.equal(LEVELS.length, BOTS.length);
  for (const n of names) { for (const k of ['poke', 'idle', 'joke', 'nice', 'oops', 'scared', 'good', 'bad', 'take', 'hint']) assert.ok(CHAT[n]?.[k]?.length, `${n} has no ${k}`); for (const k of ['head', 'cheek', 'pat', 'many', 'cross']) assert.ok(TOUCH[n]?.[k], `${n} has no ${k}`); }
  for (let round = 0; round < 40; round++) { const m = new Match(), w = watch(names[round % 23], 'Rook', [{ won: 1 }]); assert.match(w.hello().text, /\S/); let said = 0; for (const [k, u] of ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5f7', 'e8f7', 'g1f3', 'g8f6'].entries()) { const before = m.pos, i = m.move(u); if (k % 2) continue; const r = w.move({ i, before, line: m.line, spent: 3, lead: k > 4 ? -8 : 0, hints: 0 }); if (r) { said++; assert.doesNotMatch(r.text, /[{}]|undefined|NaN/); } } assert.ok(said >= 2, `only ${said} remarks`); }
});

test('every opponent has something to say at every turn of the game', () => {
  for (const b of BOTS.filter(Boolean)) for (const k of ['start', 'gift', 'ouch', 'check', 'win', 'loss', 'draw']) assert.ok(b.says[k]?.length, `${b.name} has nothing for ${k}`);
});

test('everyone moves in their own way, and only one of them waves', async () => {
  const [{ PEOPLE }, { MOVES }, { POWER, place }] = await Promise.all(['people', 'moves', 'power'].map(f => import(`../src/play/${f}.js`))), waving = [];
  for (const [n, { do: d }] of Object.entries(PEOPLE)) { assert.ok(POWER[n], `${n} has no power`); assert.match(place(n), /svg/); for (const v of Object.values(POWER[n][1](5, 5, 75, 75).matchAll(/NaN|undefined/g))) assert.fail(`${n}: ${v}`); if (n === 'Stockfish') continue; if (d.hi === 'wave') waving.push(n); for (const [k, v] of Object.entries(d)) for (const x of [v].flat()) assert.ok(MOVES[x], `${n} cannot ${x} (${k})`); }
  assert.deepEqual(waving, ['Fami']); assert.equal(new Set(Object.values(POWER).map(p => p[0])).size, Object.keys(POWER).length);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/play/bots.js', import.meta.url), 'utf8');
const { BOTS, ORDER } = await import('data:text/javascript,' + encodeURIComponent(src.replace(/^import .*$/gm, '')));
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
  const { FACES, GROUND } = await import('../src/play/anime.js');
  for (const [name, draw] of Object.entries(FACES)) {
    const open = []; assert.ok(GROUND[name], name);
    for (const [, shut, tag, self] of draw().matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (self) continue; if (shut) assert.equal(open.pop(), tag, name); else open.push(tag); }
    assert.equal(open.length, 0, name); assert.ok(!/NaN|undefined/.test(draw()), name);
  }
});

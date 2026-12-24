// Waits for the pictures from tools/shoot.js and packs them for the page:  node tools/ending.mjs [folder for full-size copies]
import sharp from 'sharp'; import { createServer } from 'node:http'; import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = new URL('../public/ending', import.meta.url).pathname, KEEP = process.argv[2], SHAPES = { wide: { vx: 850, vy: 215, k: .15, tall: .62 }, tall: { vx: 640, vy: 470, k: .2, tall: 1.8 } }; mkdirSync(OUT, { recursive: true }); if (KEEP) mkdirSync(KEEP, { recursive: true });
/** The part of the picture that a shot changes, as shares of it: left, right, height from the bottom. The same sums as in src/ending.js. */
function part(shape, shot) {
  const { vx, vy, k, tall } = SHAPES[shape], s = t => 1 / (1 + k * t), x = (i, t) => (vx + (i * 125 - vx) * s(t)) / 1000, up = t => vy * (1 - s(t)) / 1000, q = t => s(t) / 8;
  if (shot[0] === 'g') { const i = +shot[1]; return [Math.max(0, Math.min(x(i - 1.3, .3), x(i - 1.3, 4))), Math.min(1, Math.max(x(i + 2.3, .3), x(i + 2.3, 4))), (up(4) + q(4) * 1.3) / tall]; }
  const i = +shot; return [Math.max(0, Math.min(x(i + .5, -.2), x(i + .5, 2.5)) - q(-.2) * .62), Math.min(1, Math.max(x(i + .5, -.2), x(i + .5, 2.5)) + q(-.2) * .62), (up(2.5) + q(2.5) * 1.5) / tall];
}
createServer(async (q, a) => {
  const head = { 'access-control-allow-origin': 'http://localhost:5180', 'access-control-allow-headers': '*' }, name = /^\/(mono|colour)-(wide|tall)-(base|g?[0-7])$/.exec(q.url); if (q.method === 'OPTIONS') return a.writeHead(204, head).end(); if (q.method !== 'POST' || !name) return a.writeHead(404, head).end();
  const bits = []; for await (const b of q) bits.push(b); const png = Buffer.concat(bits), [, theme, shape, shot] = name; if (KEEP) writeFileSync(`${KEEP}/${theme}-${shape}-${shot}.png`, png);
  let i = sharp(png); if (shot !== 'base') { const { width: W, height: H } = await i.metadata(), [l, r, h] = part(shape, shot), left = Math.round(l * W), top = Math.round((1 - Math.min(1, h)) * H); i = i.extract({ left, top, width: Math.round(r * W) - left, height: H - top }); }
  await i.webp({ quality: 82, effort: 5 }).toFile(`${OUT}/${theme}-${shape}${shot === 'base' ? '' : '-' + shot}.webp`); console.log(name[0]); a.writeHead(200, head).end();
}).listen(5199, '127.0.0.1', () => console.log('Ready for pictures.'));

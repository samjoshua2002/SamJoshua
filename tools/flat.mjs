// Paints the measured pieces in flat bands of the page's own colours. node tools/flat.mjs measured_dir turned_dir [names]
import sharp from 'sharp'; import { mkdirSync, existsSync } from 'node:fs';
const [, , FLAT, TURN, ONLY] = process.argv, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// dark to light: crease, shade, body, lit side, bright, glint
export const PAINT = {
  amber: ['#5a2509', '#8f4015', '#c4611f', '#ee8a38', '#ffc67f', '#fff3df'],
  ivory: ['#5b3216', '#9a5a2b', '#dd9d5b', '#ffd19a', '#ffe9cb', '#fffaf1'],
  umber: ['#1a0d06', '#38200f', '#6b3515', '#b05a22', '#f3a24e', '#ffe0b0'],
  jade: ['#0a2a27', '#14473f', '#2b7363', '#62a68e', '#b4dcc2', '#fff3df'],
};
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, SUN = norm([.66, .5, .52]), FILL = norm([-.95, .25, -.05]), WINDOW = norm([.36, .9, .22]);
/** Which band a point belongs to. nx: right, ny: toward us, nz: up. */
function band(nx, ny, nz, open) {
  const sun = nx * SUN[0] + ny * SUN[1] + nz * SUN[2], fill = nx * FILL[0] + ny * FILL[1] + nz * FILL[2], glint = nx * WINDOW[0] + ny * WINDOW[1] + nz * WINDOW[2];
  let b = sun < .16 ? 1 : sun < .60 ? 2 : sun < .90 ? 3 : 4; if (fill > .93 && b < 3) b = 2; if (glint > .985) b = 5; if (open < .52) b = Math.max(0, b - 2); else if (open < .72) b = Math.max(1, b - 1); return b;
}
async function paint(src, dst, color, height, q = 86) {
  const { data, info } = await sharp(src).toColourspace('rgb16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true }), px = new Uint16Array(data.buffer, data.byteOffset, data.length / 2), n = info.width * info.height, out = Buffer.alloc(n * 4), P = PAINT[color].map(hex);
  for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]; if (!a) continue; const nx = px[i * 4] / 32767.5 - 1, nz = px[i * 4 + 1] / 32767.5 - 1, ny = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)), c = P[band(nx, ny, nz, px[i * 4 + 2] / 65535)]; out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = a >> 8; }
  const r = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).median(5).resize({ height: height || Math.round(info.height / 2), kernel: 'lanczos3' }).webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(dst); return `${dst.split('/').pop()} ${r.width}x${r.height} ${(r.size / 1024).toFixed(0)}K`;
}
mkdirSync('public/pieces/turn', { recursive: true }); const jobs = [], want = n => !ONLY || ONLY.split(',').includes(n);
for (const k of ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king', 'king-down']) if (want(k)) for (const c of Object.keys(PAINT)) jobs.push(() => paint(`${FLAT}/${k}.png`, `public/pieces/${k}-${c}.webp`, c));
if (want('turn')) for (let i = 0; i < 21; i++) { const f = `turn_${String(i).padStart(2, '0')}.png`; if (existsSync(`${TURN}/${f}`)) jobs.push(() => paint(`${TURN}/${f}`, `public/pieces/turn/${i}.webp`, 'umber', 1180, 80)); }
const run = async () => { for (let j; j = jobs.shift();) console.log(await j()); }; await Promise.all([run(), run(), run(), run()]);

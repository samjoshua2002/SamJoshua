// Packs the measured pieces into one picture for the effects in src/fx.js: which way each point faces and how tucked away it is in the top half,
// how near it is and where the piece ends in the bottom half. node tools/relief.mjs measured_dir depth_dir
import sharp from 'sharp'; import { writeFileSync } from 'node:fs';
const [, , FLAT, DEPTH] = process.argv, KINDS = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'], W = 2048, H = 736, KING = 712, out = Buffer.alloc(W * H * 2 * 3), boxes = []; let x = 4, scale = 0;
for (let i = 0; i < W * H; i++) { out[i * 3] = out[i * 3 + 1] = 128; out[i * 3 + 2] = 255; }
const read = async (f, h) => { const { data, info } = await sharp(f).toColourspace('rgb16').resize({ height: h, kernel: 'lanczos3' }).raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true }); return { px: new Uint16Array(data.buffer, data.byteOffset, data.length / 2), w: info.width, h: info.height }; };
scale = KING / (await sharp(`${FLAT}/king.png`).metadata()).height;
for (const k of KINDS) {
  const h = Math.round((await sharp(`${FLAT}/${k}.png`).metadata()).height * scale), n = await read(`${FLAT}/${k}.png`, h), d = await read(`${DEPTH}/${k}.png`, h), y0 = H - 4 - h;
  for (let y = 0; y < h; y++) for (let i = 0; i < n.w; i++) { const s = (y * n.w + i) * 4, t = ((y + y0) * W + x + i) * 3, a = n.px[s + 3] >> 8; if (a > 8) { out[t] = n.px[s] >> 8; out[t + 1] = n.px[s + 1] >> 8; out[t + 2] = n.px[s + 2] >> 8; } const u = t + W * H * 3; out[u] = a > 8 ? d.px[s] >> 8 : 0; out[u + 1] = a; }
  boxes.push([x, y0, n.w, h]); x += n.w + 8;
}
if (x > W) throw new Error('too wide ' + x); const r = await sharp(out, { raw: { width: W, height: H * 2, channels: 3 } }).webp({ quality: 93, smartSubsample: true, effort: 6 }).toFile('public/pieces/relief.webp');
console.log(`${(r.size / 1024).toFixed(0)}K`, 'king', KING, JSON.stringify(boxes));

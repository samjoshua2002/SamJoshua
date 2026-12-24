// Packs the studio pictures for the web, at the same sizes as the coloured pieces they stand in for: node tools/studio.mjs still_dir turn_dir
import sharp from 'sharp'; import { mkdirSync } from 'node:fs';
const [, , STILL, TURN] = process.argv, OUT = 'public/pieces/mono'; mkdirSync(`${OUT}/turn`, { recursive: true });
const pack = async (src, like, dst, quality) => { const { width, height } = await sharp(like).metadata(), r = await sharp(src).resize({ width, height, fit: 'fill', kernel: 'lanczos3' }).webp({ quality, alphaQuality: 90, effort: 6 }).toFile(dst); console.log(dst.slice(OUT.length + 1), width, height, Math.round(r.size / 1024) + 'K'); }, jobs = [];
for (const k of ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king']) for (const c of ['white', 'black', 'wood']) jobs.push(() => pack(`${STILL}/${k}-${c}.png`, `public/pieces/${k}-amber.webp`, `${OUT}/${k}-${c}.webp`, 86));
for (let i = 0; i < 21; i++) jobs.push(() => pack(`${TURN}/turn_${String(i).padStart(2, '0')}.png`, `public/pieces/turn/${i}.webp`, `${OUT}/turn/${i}.webp`, 82));
const run = async () => { for (let j; j = jobs.shift();) await j(); }; await Promise.all([run(), run(), run(), run()]);

import { shade } from '../theme.js'; import { FACES as MORE, GROUND as MORE_GROUND } from './anime.js'; import { PLAYER_FACES, PLAYER_GROUND } from './players.js'; import { ELITE_FACES, ELITE_GROUND } from './elite.js';
// Everyone you play and learn from, in one place. The drawings are by hand; none of them is a real player.
const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`, line = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, dot = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
export const FACES = { ...MORE, ...PLAYER_FACES, ...ELITE_FACES,
  // the engine: a fish, of course
  Stockfish: () => p('M22 214c30-14 48 8 78-4s56-10 78 2 30 2 40-2v40H22z', '#2f7f8f') + '<!--h-->' + p('M36 128c-8-22-20-34-34-38 6 22 6 60 0 82 14-4 26-18 34-40z', '#d9622f') + p('M24 130c22-50 66-76 114-70 42 5 72 34 82 72-12 40-44 66-86 68-48 2-90-22-110-70z', '#f0813f') + p('M24 130c30 26 118 40 196 2-12 40-44 66-86 68-48 2-90-22-110-70z', '#ffd9a0') + p('M96 66c10-26 38-38 66-30-12 8-16 18-16 28z', '#d9622f') + p('M92 140c14 12 16 34 2 46-14-10-18-32-2-46z', '#d9622f') + line('M148 82c-14 28-14 64 2 92', '#c9531f', 4) + '<g class="ey">' + dot(180, 112, 17, 18, '#fffaf2') + dot(184, 113, 9, 10, '#1d1410') + dot(187, 109, 3, 3, '#fff') + '</g>' + line('M158 92c10-10 26-12 38-4', '#a63f12', 6) + '<g class="mo">' + line('M176 152c14 2 28-2 38-12', '#7a2c0a', 4.6) + '</g>' + line('M58 116c6 6 6 14 0 20M80 104c6 6 6 14 0 20M108 96c6 6 6 14 0 20', '#c9531f', 3.4),
};
/** The colour behind each of them. */
export const GROUND = { ...MORE_GROUND, ...PLAYER_GROUND, ...ELITE_GROUND, Stockfish: '#92d2da' };
export const ground = n => shade(GROUND[n]);
const tiles = new Map();
/** A character as a small picture, on their own colour unless `bare`. */
export const tile = (n, bare) => { if (bare) return face(n); if (!tiles.has(n)) tiles.set(n, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="${GROUND[n]}"/>${FACES[n]()}</svg>`)); return tiles.get(n); };
const made = new Map();
/** The picture as an address an image can use. */
export function face(name) { if (!made.has(name)) made.set(name, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 240 240">${FACES[name]()}</svg>`)); return made.get(name); }

// Where the camera goes, in every theme: a theme changes the room and the materials, never the board's place in the picture.
// Desktop, tablet and phone each have their own flight, made for that shape of screen. The game itself, and when each move is played, is the same on all three.
// Each opening in the page has its own slow, single move, from u = 0 (coming into view) to u = 1 (leaving).
// [u, camera x y z, looking at x y z, lens angle, shift]. `shift` slides the picture sideways to leave room for words.
const GAME = { top: { from: 0, self: 6, cues: [] }, game: { from: 8, cues: [[.16, 9], [.33, 10], [.5, 11], [.68, 12], [.75, 13], [.82, 14]] }, mate: { from: 36, cues: [[.16, 37], [.36, 38]], last: .88 } };
const flights = keys => Object.fromEntries(Object.entries(GAME).map(([id, g]) => [id, { ...g, keys: keys[id] }]));
export const SHOTS = {
  // a drone sweeping low from side to side
  desktop: { start: [-7.6, 1.9, 15.5, .8, 1.9, 2.2], ...flights({
    top: [[0, -19, 5.4, 34.5, 3.2, -1.1, 0, 36, .11], [.22, -14.4, 4.7, 25.6, 1.6, .9, 0, 35, .06], [.42, -9.6, 3.8, 17.4, 0, 1.9, 0, 34, 0], [1, -5.4, 3.6, 16, -.2, 1.8, 0, 34, 0]],
    game: [[0, -19, 6.8, 21, 0, 2.2, -1, 36, 0], [.35, -12.4, 5.2, 18.6, -.4, 2, -1, 35, 0], [.65, -2.4, 4.4, 18.8, 0, 2, -1, 35, 0], [1, 12, 6.4, 20, .4, 1.8, -1, 36, 0]],
    mate: [[0, 17, 6.8, -17, .8, 1.8, -2.2, 36, .08], [.35, 13, 4.8, -16.6, 1.9, 1.9, -4.2, 35, .13], [.6, 9.6, 3.2, -16.4, 2.6, 2, -5.6, 35, .16], [1, 7.6, 3, -17.4, 2.4, 1.9, -5.8, 35, .16]] }) },
  // a rounder arc from higher up: the squarer picture has room above and below the board
  tablet: { start: [-9, 3.2, 15, .6, 1.4, 1.4], ...flights({
    top: [[0, -17, 11, 30, 1, -.6, 0, 36, 0], [.22, -14, 9, 24, .8, .6, 0, 35, 0], [.42, -10.4, 7, 18.6, 0, 1.5, 0, 34, 0], [1, -4, 6.2, 17.4, 0, 1.5, 0, 34, 0]],
    game: [[0, -20, 11.5, 17, 0, .8, 0, 36, 0], [.35, -12.5, 10.5, 19, 0, .9, -.4, 35, 0], [.65, 1, 9.6, 21, 0, 1, -.4, 35, 0], [1, 15, 11.5, 18, 0, .8, 0, 36, 0]],
    mate: [[0, 17, 10.5, -17, .6, 1, -2, 36, 0], [.35, 13.4, 8, -17, 1.6, 1.4, -3.8, 35, 0], [.6, 10.4, 6, -16.8, 2.4, 1.7, -5, 35, 0], [1, 7.4, 5.4, -17.6, 2.3, 1.7, -5.2, 35, 0]] }) },
  // a crane: it hangs over the board and turns slowly, so every piece fits a tall, narrow picture
  phone: { start: [-6.5, 4.2, 14.5, .4, 1.2, 1.8], ...flights({
    top: [[0, -13.8, 18.7, 26.4, 0, 0.2, 0, 36, 0], [0.25, -11.0, 17.6, 23.7, 0, 0.4, 0, 35, 0], [0.5, -7.0, 14.2, 20.4, 0, 0.9, 0, 34, 0], [1, -2.6, 12.0, 19.2, 0, 1.1, 0, 34, 0]],
    game: [[0, -18.1, 22.2, 19.3, 0, 0, 0, 36, 0], [0.35, -11.1, 23.4, 21.1, 0, 0, 0, 35, 0], [0.65, 0.0, 22.2, 23.4, 0, 0.2, 0, 35, 0], [1, 12.3, 19.9, 22.8, 0, 0.2, 0, 36, 0]],
    mate: [[0, 12, 18, -19, 0, .2, -1, 36, 0], [.35, 9.4, 12, -17, 1.4, 1, -3.6, 35, 0], [.6, 7.4, 7.6, -15.6, 2.3, 1.6, -5.1, 35, 0], [1, 5.6, 7, -16.4, 2.3, 1.6, -5.3, 35, 0]] }) },
};
export const shape = (w = innerWidth, h = innerHeight) => { const a = w / h; return a < .9 && w < 620 ? 'phone' : a < 1.36 ? 'tablet' : 'desktop'; };
export const LAST = 39, N = 8;
export const plyAt = ({ from, cues }, u) => { let p = from; for (const [c, n] of cues) if (u >= c) p = n; return p; };
/** A smooth curve through every key, so the camera never stops dead. */
export function fly({ keys }, u, out) {
  let i = 0; while (i < keys.length - 2 && u >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], p = keys[i - 1], n = keys[i + 2], h = b[0] - a[0], t = Math.min(1, Math.max(0, (u - a[0]) / h)), t2 = t * t, t3 = t2 * t;
  for (let k = 1; k <= N; k++) { const d = (b[k] - a[k]) / h, d0 = p ? (a[k] - p[k]) / (a[0] - p[0]) : d, d1 = n ? (n[k] - b[k]) / (n[0] - b[0]) : d, m0 = d0 * d <= 0 ? 0 : 2 * d0 * d / (d0 + d), m1 = d1 * d <= 0 ? 0 : 2 * d1 * d / (d1 + d); out[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * m1; }
  return out;
}

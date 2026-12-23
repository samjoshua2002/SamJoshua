// Where the camera goes. Each opening in the page has its own slow, single move, from u = 0 (coming into view) to u = 1 (leaving).
// [u, camera x y z, looking at x y z, lens angle, shift]. `shift` slides the picture sideways to leave room for words.
export const SCENES = {
  top: { from: 0, self: 6, cues: [], keys: [[0, -21.5, 10.4, 34, 1.4, -1.5, 7.5, 35, .10], [.22, -17.2, 7.2, 24.5, .4, .2, 5, 34, .05], [.42, -11.6, 4.9, 16.6, -.4, 1.2, 1.6, 34, 0], [1, -6.2, 4.4, 15.8, -.2, 1.2, .8, 34, 0]] },
  game: { from: 8, cues: [[.16, 9], [.33, 10], [.5, 11], [.68, 12], [.75, 13], [.82, 14]], keys: [[0, -15.5, 9.8, 17.5, -.4, .2, .8, 34, 0], [.35, -10.2, 6.6, 15.8, -.6, .8, .6, 34, 0], [.65, -1.8, 5.8, 16.6, -.2, .9, .4, 34, 0], [1, 9.5, 8.2, 17.5, .2, .4, 0, 34, 0]] },
  mate: { from: 36, cues: [[.16, 37], [.36, 38]], last: .88, keys: [[0, 15.5, 9.6, -13.5, .8, .2, -2.2, 35, .08], [.35, 12.2, 6.2, -14.6, 1.9, .8, -4.2, 35, .13], [.6, 9.2, 3.8, -15.6, 2.6, 1.4, -5.6, 34, .16], [1, 7.2, 3.6, -16.8, 2.4, 1.2, -5.8, 34, .16]] },
};
export const LAST = 39, N = 8;
export const plyAt = ({ from, cues }, u) => { let p = from; for (const [c, n] of cues) if (u >= c) p = n; return p; };
/** A smooth curve through every key, so the camera never stops dead. */
export function fly({ keys }, u, out) {
  let i = 0; while (i < keys.length - 2 && u >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], p = keys[i - 1], n = keys[i + 2], h = b[0] - a[0], t = Math.min(1, Math.max(0, (u - a[0]) / h)), t2 = t * t, t3 = t2 * t;
  for (let k = 1; k <= N; k++) { const d = (b[k] - a[k]) / h, d0 = p ? (a[k] - p[k]) / (a[0] - p[0]) : d, d1 = n ? (n[k] - b[k]) / (n[0] - b[0]) : d, m0 = d0 * d <= 0 ? 0 : 2 * d0 * d / (d0 + d), m1 = d1 * d <= 0 ? 0 : 2 * d1 * d / (d1 + d); out[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * m1; }
  return out;
}

// A small QR code maker for links: bytes only, medium error correction, sizes 1 to 6 (up to 106 letters).
const SIZES = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]]], EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
/** The bytes that let a reader repair a smudged code. */
function repair(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((v, j) => { h[j + 1] ^= mul(v, EXP[i]); }); g = h; } const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((v, j) => { r[i + j] ^= mul(v, f); }); } return r.slice(data.length); }
/** The code as rows of true and false, or null when the text is too long. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(s => s && s[1].reduce((a, b) => a + b) >= bytes.length + 2); if (v < 0) return null;
  const [fix, sizes] = SIZES[v], room = sizes.reduce((a, b) => a + b), n = 17 + 4 * v, bits = [0, 1, 0, 0], put8 = b => { for (let i = 7; i >= 0; i--) bits.push(b >> i & 1); }; put8(bytes.length); bytes.forEach(put8); while (bits.length < room * 8 && (bits.length % 8 || bits.length < (bytes.length + 2) * 8)) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
  let at = 0; const blocks = sizes.map(s => data.slice(at, at += s)), fixes = blocks.map(b => repair(b, fix)), all = []; for (let i = 0; i < sizes[0]; i++) for (const b of blocks) all.push(b[i]); for (let i = 0; i < fix; i++) for (const b of fixes) all.push(b[i]);
  const m = Array.from({ length: n }, () => Array(n).fill(null)), eye = (r, c) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) if (m[r + y]?.[c + x] !== undefined) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); m[r + y][c + x] = d !== 2 && d < 4; } }; eye(0, 0); eye(0, n - 7); eye(n - 7, 0);
  if (v > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) m[n - 7 + y][n - 7 + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1; for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  const f = 21522, F = i => !!(f >> i & 1);
  for (let i = 0; i < 6; i++) { m[i][8] = F(i); m[8][5 - i] = F(9 + i); } m[7][8] = F(6); m[8][8] = F(7); m[8][7] = F(8); for (let i = 0; i < 8; i++) m[8][n - 1 - i] = F(i); for (let i = 8; i < 15; i++) m[n - 15 + i][8] = F(i); m[n - 8][8] = true;
  let k = 0, up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (m[r][x] === null) { m[r][x] = !!((all[k >> 3] ?? 0) >> (7 - k % 8) & 1) !== ((r + x) % 2 === 0); k++; } } up = !up; }
  return m;
}
/** The same as a picture, with the quiet edge readers need. */
export const qrPic = text => { const m = qr(text); return m && `<svg viewBox="-3 -3 ${m.length + 6} ${m.length + 6}" role="img" aria-label="QR code for the link" shape-rendering="crispEdges"><path d="${m.flatMap((r, y) => r.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '')).join('')}" fill="#1d120b"/></svg>`; };

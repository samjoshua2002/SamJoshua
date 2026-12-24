// Writes an animated GIF from pictures, without a library. Only the part of the picture that changed is stored, so a whole game stays small.
/** Finds up to `n` colours that stand in best for all the pixels given, by splitting the busiest box of colours in half again and again. */
export function palette(samples, n = 255) {
  const count = new Map(); for (const d of samples) for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 2 << 12) | (d[i + 1] >> 2 << 6) | (d[i + 2] >> 2); count.set(k, (count.get(k) ?? 0) + 1); }
  const box = l => { const lo = [255, 255, 255], hi = [0, 0, 0]; let w = 0; for (const c of l) { w += c.n; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c.p[a]); hi[a] = Math.max(hi[a], c.p[a]); } } const size = hi.map((h, a) => h - lo[a]), axis = size.indexOf(Math.max(...size)); return { l, w, axis, rank: size[axis] * Math.sqrt(w) }; };
  const boxes = [box([...count].map(([k, c]) => ({ p: [(k >> 12) << 2 | 2, (k >> 6 & 63) << 2 | 2, (k & 63) << 2 | 2], n: c })))];
  while (boxes.length < n) { let at = -1; boxes.forEach((b, i) => { if (b.l.length > 1 && (at < 0 || b.rank > boxes[at].rank)) at = i; }); if (at < 0) break; const b = boxes[at], l = b.l.sort((x, y) => x.p[b.axis] - y.p[b.axis]); let s = 0, cut = 1; for (let i = 0; i < l.length - 1; i++) { s += l[i].n; cut = i + 1; if (s >= b.w / 2) break; } boxes.splice(at, 1, box(l.slice(0, cut)), box(l.slice(cut))); }
  return boxes.map(b => [0, 1, 2].map(a => Math.round(b.l.reduce((s, c) => s + c.p[a] * c.n, 0) / b.w)));
}
/** Squeezes a list of colour numbers the way the format wants it (LZW, eight bits). */
export function lzw(px) {
  const out = []; let bits = 0, held = 0, size = 9, next = 258, dict = new Map(); const put = c => { held |= c << bits; bits += size; while (bits > 7) { out.push(held & 255); held >>>= 8; bits -= 8; } };
  put(256); let was = px[0]; for (let i = 1; i < px.length; i++) { const k = was << 8 | px[i], c = dict.get(k); if (c !== undefined) { was = c; continue; } put(was); if (next < 4096) { dict.set(k, next++); if (next > (1 << size) && size < 12) size++; } else { put(256); dict = new Map(); next = 258; size = 9; } was = px[i]; } put(was); put(257); if (bits) out.push(held & 255); return out;
}
export class Gif {
  constructor(w, h, colours) {
    this.w = w; this.h = h; this.colours = colours; this.near = new Map(); this.was = null; const t = new Uint8Array(768); colours.forEach((c, i) => t.set(c, i * 3));
    this.parts = [Uint8Array.from([...'GIF89a'].map(c => c.charCodeAt(0))), Uint8Array.from([w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0]), t, Uint8Array.from([0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0])];
  }
  pick(r, g, b) { const k = (r >> 2 << 12) | (g >> 2 << 6) | (b >> 2); let v = this.near.get(k); if (v === undefined) { let d = 1e9; this.colours.forEach((c, i) => { const e = 2 * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + 3 * (c[2] - b) ** 2; if (e < d) { d = e; v = i; } }); this.near.set(k, v); } return v; }
  /** Adds a picture that stays for `ms`. */
  add(d, ms) {
    const { w, h } = this, now = new Uint8Array(w * h); for (let i = 0; i < now.length; i++) now[i] = this.pick(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1; if (this.was) { x0 = w; y0 = h; x1 = y1 = -1; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (now[i] !== this.was[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) x0 = y0 = x1 = y1 = 0; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, px = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) px.set(now.subarray((y + y0) * w + x0, (y + y0) * w + x0 + cw), y * cw); this.was = now; const t = Math.round(ms / 10), z = lzw(px), body = []; for (let i = 0; i < z.length; i += 255) { const s = z.slice(i, i + 255); body.push(s.length, ...s); }
    this.parts.push(Uint8Array.from([0x21, 0xf9, 4, 4, t & 255, t >> 8, 0, 0, 0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, cw & 255, cw >> 8, ch & 255, ch >> 8, 0, 8]), Uint8Array.from(body), Uint8Array.from([0]));
  }
  end() { return [...this.parts, Uint8Array.from([0x3b])]; }
}

// The flat drawings: a sky, a sun and a skyline made of chess pieces, in layers that slide past each other as you scroll.
// Every drawing ends in one plain ground colour, and the words always stand on that ground or in empty sky.
import { SHAPES } from './shapes.js';
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, W = 1000, H = 700, f = n => +n.toFixed(1);
export const defs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(SHAPES).map(([k, p]) => `<path id="s-${k}" d="${p.map(r => `M${r.map(q => q.join(' ')).join('L')}Z`).join('')}"/>`).join('')}</defs></svg>`;
const layer = (inner, drift = 0, fit = 'xMidYMax slice') => `<svg class="ply" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${fit}" aria-hidden="true"${drift ? ` data-move="${[].concat(drift)[0]}"${drift[1] ? ` data-slide="${drift[1]}"` : ''}` : ''}>${inner}</svg>`;

/** A row of silhouettes standing at height `y`. `size` may change from left to right; where it is 0 nothing stands. */
function skyline(seed, color, y, size, drift, from = -190) {
  const r = rng(seed), order = ['pawn', 'rook', 'pawn', 'bishop', 'king', 'pawn', 'queen', 'rook', 'knight', 'bishop', 'pawn'], at = typeof size === 'function' ? size : () => size; let x = from - r() * 40, s = '', was = '';
  while (x < W + 190) { let k = order[Math.floor(r() * order.length)]; if (k === was) k = order[Math.floor(r() * order.length)]; was = k; const z = at(x) * (.85 + r() * .3), flip = k === 'knight' && r() < .5 ? -1 : 1; if (z > .05) s += `<use href="#s-${k}" transform="translate(${f(x)} ${y}) scale(${f(z * 100 * flip) / 100} ${f(z * 100) / 100})"/>`; x += Math.max(.25, z) * (165 + r() * 80); }
  return layer(`<g fill="${color}">${s}<rect x="-400" y="${y - 1}" width="${W + 800}" height="${H - y + 300}"/></g>`, drift);
}
const ground = (color, y = 672) => layer(`<rect x="-400" y="${y}" width="${W + 800}" height="${H - y + 300}" fill="${color}"/>`);
function water(colors, y, drift) { return layer(colors.map((c, i) => { const t = y + i * 30, n = 5 + i, w = W / n; let d = `M-20 ${t}`; for (let k = 0; k <= n + 1; k++) d += `q${f(w / 4)} ${i % 2 ? 8 : -8} ${f(w / 2)} 0t${f(w / 2)} 0`; return `<path fill="${c}" d="${d}V${H + 300}H-20Z"/>`; }).join(''), drift); }
/** A branch that grows from a top corner, forks, and carries a few blossoms. */
function branch(seed, color, bloom, flip, drift) {
  const r = rng(seed); let s = '', b = ''; const grow = (x, y, a, len, w, n) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, m = (r() - .5) * len * .3; s += `<path d="M${f(x)} ${f(y)}Q${f((x + x2) / 2 + m)} ${f((y + y2) / 2 - m)} ${f(x2)} ${f(y2)}" stroke-width="${f(w)}"/>`; if (!n) { if (r() < .8) b += `<circle cx="${f(x2)}" cy="${f(y2)}" r="${f(5 + r() * 6)}"/>`; return; } grow(x2, y2, a + (r() - .6) * .4, len * (.7 + r() * .14), w * .68, n - 1); if (r() < .82) grow(x2, y2, a + (r() < .5 ? -1 : 1) * (.45 + r() * .4), len * (.5 + r() * .2), w * .5, n - 1); };
  grow(W + 30, 20, Math.PI * .96, 150, 22, 5); return layer(`<g${flip ? ` transform="translate(${W} 0) scale(-1 1)"` : ''}><g fill="none" stroke="${color}" stroke-linecap="round">${s}</g><g fill="${bloom}">${b}</g></g>`, drift, `${flip ? 'xMin' : 'xMax'}YMin slice`);
}
const sun = (x, y, r, c, drift) => layer(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`, drift);
const moonGate = (x, y, r, c, bars, drift) => layer(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><g stroke="${bars}" stroke-width="6"><clipPath id="g${x}${r}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#g${x}${r})">${[-2, -1, 0, 1, 2].map(i => `<path d="M${x + i * r * .36} ${y - r}v${r * 2}M${x - r} ${y + i * r * .36}h${r * 2}"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="12"/></g>`, drift);
const koi = (x, y, z, a, c, c2) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})"><path fill="${c}" d="M0 0C28-26 92-28 138-4C150-22 172-34 196-36C184-18 182-6 184 2C186 14 194 24 204 34C176 32 154 20 140 6C96 30 30 26 0 0Z"/><path fill="${c}" d="M52-18C48-38 62-52 82-56C78-40 82-28 90-20ZM54 16C52 34 64 46 84 50C80 36 84 26 92 18Z"/><path fill="${c2}" d="M34-15C50-22 66-23 78-20C70-6 74 8 82 18C62 20 46 17 34 12C40 4 40-6 34-15ZM104-15C112-14 122-11 130-7C124 0 124 4 130 9C120 14 110 16 102 17C108 6 108-5 104-15Z"/></g>`;

// Each theme: sky from top to bottom, sun, far and near skyline, ground. Text on the ground is `on`.
export const THEME = {
  lamp: { sky: ['#ffd293', '#f7a852'], sun: '#ffe6bb', far: '#f2963f', near: '#d2702a', ground: '#a14b19' },
  paper: { sky: ['#fff2dc', '#ffd9a3'], sun: '#fffaf0', far: '#fbc885', near: '#eda156', ground: '#ffe2b4' },
  bronze: { sky: ['#a3561f', '#7a3a15'], sun: '#ea9a4e', far: '#5e2c10', near: '#50260e', ground: '#4a220d' },
  pond: { sky: ['#12463f', '#4c9681'], sun: '#ffd293', far: '#32796a', near: '#1f5a50', ground: '#103a35' },
  night: { sky: ['#40220f', '#8a441a'], sun: '#ffcf8f', far: '#6a3414', near: '#472310', ground: '#2b160b' },
};
const scene = (t, seed, { x = 640, y = 300, r = 190, from = -190, far = .85, near = 1.0, low = 672 } = {}) => sun(x, y, r, t.sun, -.15) + skyline(seed, t.far, 612, far, [-.06, .06], from) + skyline(seed + 7, t.near, 652, near, [.03, -.09], from) + ground(t.ground, low);
const EXTRA = {
  owl: (t, seed, o) => scene(t, seed, o) + branch(seed, '#1c0e06', '#ffb35e', false, .03),
  gate: (t, seed, o) => moonGate(o.x ?? 730, o.y ?? 330, o.r ?? 290, t.sun, t.near, -.12),
  koi: (t, seed, o) => sun(o.x ?? 700, 230, 150, t.sun, -.15) + skyline(seed, t.far, 470, .62, [-.05, .07]) + water([t.near, '#184b43', t.ground], 482, 0) + layer(koi(120, 600, .78, -10, '#ffb35e', '#fff3df') + koi(610, 640, .6, 12, '#fff3df', '#f08a35'), .03),
  sunset: (t, seed, o) => sun(o.x ?? 660, 440, 250, t.sun, -.16) + skyline(seed, t.far, 520, .5, [-.05, .05], o.from) + water(['#dd7c33', '#bf5f22', t.ground], 532, 0),
};
/** One drawing. `kind` is a theme, or one of the special scenes with the theme it uses. */
export function art(kind, seed = 11, opts = {}) { const [name, theme = name] = kind.split(':'), t = THEME[theme]; return `<div class="art" style="background:linear-gradient(${t.sky.join(',')})">${(EXTRA[name] ?? scene)(t, seed, opts)}</div>`; }
/** The end of the day: a sun going down behind three rows of pieces, each darker and nearer than the last, until the ground is the night of the next section. Every row zooms out at its own pace. */
export const dusk = night => { const row = (seed, color, y, size, from, to) => skyline(seed, color, y, size).replace('class="ply"', `class="ply" data-zoom="${from} ${to}"`); return `<div class="dusk" aria-hidden="true">${sun(560, 585, 150, '#ffe6bb', -.2)}${row(5, '#ea8a3c', 572, .4, .78, .625)}${row(12, '#a14b19', 618, .47, .88, .625)}${row(33, '#4a220d', 664, .56, 1, .625)}<i style="background:${night}"></i></div>`; };

const JADE = ['#0d342e', '#12463f', '#2b7363', '#5fa38c', '#b4dcc2', '#8cc4ab'], BANDS = [[-90, 1], [-52, 2], [-4, 3], [26, 4], [46, 3]];
/** Safegrey: the top of a rook, so close that it is a castle wall, with the king inside. He looks out over it, and scenes.js makes him duck whenever something passes. */
export function castle() {
  const t = THEME.pond, cx = 500, y0 = 436, R = 372, r = 296, e = .2, m = 98, D = Math.PI / 180, p = (a, h, q) => `${f(cx + q * Math.sin(a * D))} ${f(y0 + e * q * Math.cos(a * D) - h)}`;
  const arc = (a, b, h, q) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 4)); return Array.from({ length: n + 1 }, (_, i) => p(a + (b - a) * i / n, h, q)).join('L'); }, shape = (c, ...l) => `<path fill="${JADE[c]}" d="M${l.join('L')}Z"/>`;
  // a curved wall from a to b, in flat bands of light; each band is laid over the one before it, so there are no seams
  const wall = (a, b, top, low, q = R, q2 = q, dim = 0, lean = 0) => BANDS.map(([s, c], i) => s < b && !(BANDS[i + 1]?.[0] + lean <= a) ? shape(Math.max(0, c - dim), arc(Math.max(a, s), b, top, q), arc(b, Math.max(a, s === -90 ? s : s - lean), low, q2)) : '').join('');
  const lid = (a, b, h, c) => shape(c, arc(a, b, h, R), arc(b, a, h, r)), side = (a, c) => shape(c, p(a, m, R), p(a, m, r), p(a, 0, r), p(a, 0, R));
  const tooth = c => { const a = c - 21, b = c + 21, out = [a, b].map((x, i) => ({ x, on: (i ? -1 : 1) * Math.sin(x * D) > .02 })).filter(s => s.on).map(s => side(s.x, s.x > 0 && s.x < 180 ? 1 : 3)).join(''); return Math.abs(c) > 90 ? shape(c > 0 ? 1 : 2, arc(a, b, m, r), arc(b, a, 0, r)) + out + lid(a, b, m, 5) : out + (a < 90 && b > -90 ? wall(Math.max(a, -90), Math.min(b, 90), m, 0) : '') + lid(a, b, m, 5); };
  const back = `<ellipse cx="${cx}" cy="${y0}" rx="${r + 4}" ry="${e * r + 4}" fill="${JADE[0]}"/>` + lid(90, 270, 0, 3) + tooth(150) + tooth(-150), front = lid(-90, 90, 0, 5) + tooth(-90) + tooth(90) + wall(-90, 90, 0, -112, R, R, 0, 9) + tooth(-30) + tooth(30) + wall(-90, 90, -112, -168, R, 262, 1) + wall(-90, 90, -168, -420, 262, 262, 0, 5);
  return `<div class="art castle" style="background:linear-gradient(${t.sky.join(',')})">${sun(690, 250, 178, t.sun, -.15)}${skyline(37, t.far, 612, .74, [-.06, .05])}${layer(`<use href="#s-bishop" fill="${t.near}" transform="translate(500 706) scale(1.42)"/>`).replace('"ply"', '"ply foe"')}${layer(back)}${layer('<image href="/pieces/king-amber.webp" x="386" y="118" width="228" height="484"/>').replace('"ply"', '"ply lord"')}${layer(front)}</div>`;
}

/** Everyone in the ThreatOwls picture: piece, where it stands, its size. The three pawns take turns at being the one that does not belong. */
export const CROWD = [['pawn', 104, 1.12], ['rook', 238, 1.12], ['bishop', 372, 1.1], ['king', 520, 1.14], ['pawn', 662, 1.12], ['knight', 786, 1.06], ['pawn', 916, 1.12]];
const BAKED = { pawn: [509, 660], rook: [552, 740], knight: [618, 884], bishop: [552, 996], king: [594, 1260] };
/** ThreatOwls: a row of pieces in the dark, and two round eyes that show whatever they look at in full colour. */
export function watch() {
  const y = 622, t = THEME.lamp, lit = `<div class="lit" style="background:linear-gradient(${t.sky.join(',')})">${layer(`<circle cx="470" cy="330" r="230" fill="${t.sun}"/>`)}${skyline(9, t.far, 600, .8)}${layer(`<rect x="-400" y="${y - 14}" width="1800" height="500" fill="${t.ground}"/>` + CROWD.map(([k, x, z], i) => { const [w, h] = BAKED[k].map(n => n / 3.463 * z), at = `x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}"`; return `<image href="/pieces/${k}-umber.webp" ${at}${k === 'pawn' ? ` data-one="${i}"` : ''}/>${k === 'pawn' ? `<image href="/pieces/pawn-jade.webp" ${at} data-odd="${i}"/>` : ''}`; }).join(''))}</div>`;
  return `<div class="art watch" style="background:linear-gradient(#3b1c0c,#5c2a10)">${layer(`<g fill="#241107">${CROWD.map(([k, x, z]) => `<use href="#s-${k}" transform="translate(${x} ${y}) scale(${z})"/>`).join('')}</g><rect x="-400" y="${y - 14}" width="1800" height="500" fill="${THEME.night.ground}"/>`)}<div class="eye">${lit}</div><div class="eye">${lit}</div></div>`;
}

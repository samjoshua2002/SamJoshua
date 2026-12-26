// A name and a picture for anyone who plays. The picture comes from the name alone, so everybody sees the same one and nothing has to be uploaded or stored.
// The sign-in pages use this file too: tools/sign-in-theme.mjs copies it there, and a test checks that both are the same.
const FIRST = ['Swift', 'Quiet', 'Lucky', 'Clever', 'Brave', 'Sleepy', 'Cosmic', 'Gentle', 'Bold', 'Sunny', 'Sly', 'Royal', 'Hidden', 'Merry', 'Stormy', 'Tiny', 'Velvet', 'Wild', 'Calm', 'Curious'], PIECES = ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'];
const GROUNDS = ['#f3b659', '#94cbb9', '#bba4dc', '#93b4e2', '#ef9f7e', '#cfd487', '#f0b3c4', '#8fd0dc'], SKINS = [['#fff4df', '#e9cfa6', '#2a160b'], ['#4a2614', '#331809', '#fff1da'], ['#c5673a', '#a04c25', '#2a120a'], ['#2f6f63', '#1f5249', '#fff1da']];
const hash = s => { let h = 2166136261; for (const c of String(s).toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
/** A name nobody had to think of, such as SwiftBishop27. The number keeps it from being taken. */
export function suggest(random = Math.random) { const any = l => l[Math.floor(random() * l.length)]; return any(FIRST) + any(PIECES) + (10 + Math.floor(random() * 90)); }

// each piece as a bust: what is behind, the head, then where the face goes
const SHAPES = {
  Pawn: (a, b) => [`<path d="M20 100c2-17 13-25 30-25s28 8 30 25z" fill="${b}"/><circle cx="50" cy="48" r="25" fill="${a}"/><path d="M29 74c12-6 30-6 42 0l3 7H26z" fill="${a}"/>`, 47],
  Rook: (a, b) => [`<path d="M20 100c2-14 12-20 30-20s28 6 30 20z" fill="${b}"/><path d="M27 82l3-40h40l3 40z" fill="${a}"/><path d="M23 18h12v9h9v-9h12v9h9v-9h12v22q0 5-5 5H28q-5 0-5-5z" fill="${a}"/><path d="M28 45h44l.5 5h-45z" fill="${b}"/>`, 61],
  Bishop: (a, b) => [`<path d="M20 100c2-15 12-22 30-22s28 7 30 22z" fill="${b}"/><circle cx="50" cy="14" r="5.500" fill="${a}"/><path d="M50 17c15 11 25 24 25 38 0 15-11 24-25 24S25 70 25 55c0-14 10-27 25-38z" fill="${a}"/><path d="M59 25 49 42" stroke="${b}" stroke-width="5" stroke-linecap="round"/>`, 57],
  Queen: (a, b) => [`<path d="M20 100c2-15 12-22 30-22s28 7 30 22z" fill="${b}"/><path d="M21 27l13 15 5-22 11 20 11-20 5 22 13-15-7 33H28z" fill="${b}"/><circle cx="21" cy="25" r="4.500" fill="${a}"/><circle cx="39" cy="18" r="4.500" fill="${a}"/><circle cx="61" cy="18" r="4.500" fill="${a}"/><circle cx="79" cy="25" r="4.500" fill="${a}"/><path d="M27 46q23-9 46 0v12c0 14-9 23-23 23s-23-9-23-23z" fill="${a}"/>`, 58],
  King: (a, b) => [`<path d="M20 100c2-15 12-22 30-22s28 7 30 22z" fill="${b}"/><path d="M50 7v17M42.500 14.500h15" stroke="${a}" stroke-width="6" stroke-linecap="round"/><path d="M24 40c0-16 16-18 26-8 10-10 26-8 26 8l-4 12H28z" fill="${b}"/><path d="M27 46h46v12c0 14-9 23-23 23s-23-9-23-23z" fill="${a}"/>`, 58],
  Knight: (a, b) => [`<path d="M20 100c2-15 14-22 32-22s26 7 28 22z" fill="${b}"/><path d="M56 17c18 7 25 24 23 44-1 11-3 18-3 22H40c-1-9 4-14 10-20-8 1-13 3-18 7-6 4-14-1-14-8 0-8 11-13 15-27 2-7 6-11 11-13l1-10z" fill="${a}"/><path d="M58 17c18 7 24 24 22 44-1 11-3 18-3 22h-9c6-24 5-46-10-66z" fill="${b}"/>`, 0],
};
const EYES = [(x, y, c) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${c}"/>`, (x, y, c) => `<path d="M${x - 4.5} ${y + 1.5}q4.500-6 9 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`, (x, y, c) => `<path d="M${x - 4.6} ${y - 1}h9.200a4.600 4.600 0 0 1-9.200 0z" fill="${c}"/>`];
const MOUTHS = [(y, c) => `<path d="M43 ${y}q7 7 14 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`, (y, c) => `<path d="M42.500 ${y}h15q-1 8-7.500 8t-7.500-8z" fill="${c}"/>`, (y, c) => `<path d="M45 ${y + 2}q6 2 11-3" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`];
/** The picture for a name. A name with a piece in it gets that piece. */
export function draw(name, bare) {
  const h = hash(name), piece = PIECES.find(p => new RegExp(p, 'i').test(name)) ?? PIECES[h % 6], ground = GROUNDS[(h >>> 4) % 8]; let skin = SKINS[(h >>> 8) % 4]; const [body, y] = SHAPES[piece](skin[0], skin[1]), eye = EYES[(h >>> 12) % 3], wink = (h >>> 16) % 5 === 0;
  const one = (e, x, z) => `<g class="ey">${e(x, z, skin[2])}</g>`, mouth = (h >>> 20) % 3, face = piece === 'Knight' ? one(eye, 45, 42) + `<circle cx="24" cy="62" r="1.800" fill="${skin[2]}"/>` : one(eye, 41, y - 3) + one(wink ? EYES[1] : eye, 59, y - 3) + `<g class="mo">${MOUTHS[mouth](y + 6, skin[2])}</g>`; return { ground, body, face, ink: skin[2], y: piece === 'Knight' ? 0 : y, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${bare ? '' : `<rect width="100" height="100" fill="${ground}"/>`}${body}${face}</svg>` };
}
const kept = new Map();
export const avatar = (name, bare = false) => { const k = bare + name; if (!kept.has(k)) { if (kept.size > 300) kept.clear(); kept.set(k, 'data:image/svg+xml,' + encodeURIComponent(draw(name, bare).svg)); } return kept.get(k); }, avatarGround = name => draw(name).ground;

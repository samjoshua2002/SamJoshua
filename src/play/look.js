// What a player looks like: one of the characters, all of whom can also be played against, if they picked one, otherwise the chess piece that comes from their name, on a background they may choose. Nobody can send a picture, only the name of a character we drew and the number of a background: 'Jolyne', 'Jolyne-3' or 'Piece-3'.
import { shade } from '../theme.js';
import { avatarGround as drawnGround, draw } from './avatar.js';
import { FACES, GROUND } from './faces.js';
import { PLAYERS } from './players.js';
import { ELITE } from './elite.js';
/** What the characters used to be called, for looks saved before. */
const WAS = { Juno: 'Koichi', Orsola: 'Josuke', Cassia: 'Ermes', Ione: 'Caesar', Kasimir: 'Polnareff', Rocco: 'Joseph', Dorian: 'Weather', Vesper: 'Jolyne', Lux: 'Rohan', Bastian: 'Pucci', Nyx: 'Dio', Tetsu: 'Jotaro', Aurelio: 'Giorno', Ren: 'Ayanokoji', Jin: 'Ryuen', Noa: 'Kushida', Goro: 'Katsuragi', Amaya: 'Horikita', Soren: 'Sakayanagi', Sayo: 'Mikasa' };
const seen = new Map(), made = new Map(); let own = { name: null, look: '' };
export const LOOKS = [...ELITE, ...PLAYERS, 'Mikasa'], GROUNDS = ['#f3b659', '#ef9f7e', '#f0b3c4', '#bba4dc', '#93b4e2', '#8fd0dc', '#94cbb9', '#cfd487', '#e6ddcd', '#8a8f9c'];
/** Takes a look apart. `who` is empty for the piece, `on` is 0 for the background that belongs to the character. */
export const parts = l => { const m = /^([A-Z][a-z]{1,11})(?:-(\d\d?))?$/.exec(typeof l === 'string' ? l : ''); if (m && WAS[m[1]]) m[1] = WAS[m[1]]; const on = +(m?.[2] ?? 0); return m && (m[1] === 'Piece' || LOOKS.includes(m[1])) && on <= GROUNDS.length ? { who: m[1] === 'Piece' ? '' : m[1], on } : { who: '', on: 0 }; };
export const join = (who, on) => (who || (on ? 'Piece' : '')) + (on ? '-' + on : ''), valid = l => { const { who, on } = parts(l); return join(who, on); };
/** Remembers what someone else looks like, as the server tells it. */
export const learn = (name, look) => { if (seen.size > 500) seen.clear(); valid(look) ? seen.set(name, valid(look)) : seen.delete(name); };
export const mine = (name, look) => { own = { name, look: valid(look) }; };
export const lookOf = name => own.name === name ? own.look : seen.get(name) ?? '';
const plain = (name, l) => { const { who, on } = parts(l); return on ? GROUNDS[on - 1] : who ? GROUND[who] : drawnGround(name); };
/** The true colour behind a look, for choosing one. */
export const groundOf = plain;
/** The picture of `name` wearing `l`. */
export const wearing = (name, l, bare = false) => { const k = `${bare} ${l} ${parts(l).who ? '' : name}`; if (!made.has(k)) { if (made.size > 300) made.clear(); const { who } = parts(l), back = (n) => bare ? '' : `<rect width="${n}" height="${n}" fill="${plain(name, l)}"/>`, d = who ? null : draw(name, true); made.set(k, 'data:image/svg+xml,' + encodeURIComponent(who ? `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">${back(240)}${FACES[who]()}</svg>` : `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${back(100)}${d.body}${d.face}</svg>`)); } return made.get(k); };
export const avatar = (name, bare) => wearing(name, lookOf(name), bare);
export const avatarGround = name => { const l = lookOf(name), { who, on } = parts(l); return who || on ? shade(plain(name, l)) : drawnGround(name); };
/** The name to give to actor() for a person, so that their character moves. */
export const figure = name => parts(lookOf(name)).who || 'piece:' + name;

// What a player looks like: one of our own characters if they picked one, otherwise the chess piece that comes from their name. Nobody can send a picture, only the name of a character we drew.
import { avatar as drawn, avatarGround as drawnGround } from './avatar.js';
import { FACES, GROUND, ground, tile } from './faces.js';
const seen = new Map(); let own = { name: null, look: '' };
export const LOOKS = Object.keys(GROUND).filter(n => Object.hasOwn(FACES, n)), valid = l => typeof l === 'string' && LOOKS.includes(l) ? l : '';
/** Remembers what someone else looks like, as the server tells it. */
export const learn = (name, look) => { if (seen.size > 500) seen.clear(); valid(look) ? seen.set(name, look) : seen.delete(name); };
export const mine = (name, look) => { own = { name, look: valid(look) }; };
export const lookOf = name => own.name === name ? own.look : seen.get(name) ?? '';
export const avatar = (name, bare) => { const l = lookOf(name); return l ? tile(l, bare) : drawn(name, bare); };
export const avatarGround = name => { const l = lookOf(name); return l ? ground(l) : drawnGround(name); };
/** The name to give to actor() for a person, so that their character moves. */
export const figure = name => lookOf(name) || 'piece:' + name;

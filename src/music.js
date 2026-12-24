// The music bar: the song, and a button to stop it while keeping the sound of the pieces.
import * as sound from './sound.js';
const KEEP = 'sam-joshua-music', svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, PLAY = svg('<path d="M8 5.5v13L18.5 12z"/>'), PAUSE = svg('<path d="M8.5 6v12M15.5 6v12"/>');
let el = null, speaker = null; const q = s => el.querySelector(s);
/** Whether the song can be heard right now. */
export const playing = () => sound.on && sound.music;
/** Stops or starts the song. Starting it also turns the sound on if it was off. */
export function toggle() { const want = !playing(); sound.setMusic(want); try { localStorage.setItem(KEEP, want ? 'song' : 'none'); } catch { /* not kept */ } if (want && !sound.on) speaker(); paint(); document.dispatchEvent(new Event('soundchange')); }
function paint() { const on = playing(), b = q('button'), t = on ? 'Stop the music' : 'Play the music'; el.classList.toggle('on', sound.on); b.innerHTML = on ? PAUSE : PLAY; b.setAttribute('aria-label', t); b.title = t; }
/** Called when the site's sound is turned on or off. */
export const follow = () => el && paint();
export function build(turn) {
  speaker = turn; try { sound.setMusic(localStorage.getItem(KEEP) !== 'none'); } catch { /* plays */ } el = document.createElement('aside'); el.id = 'music'; el.setAttribute('aria-label', 'Music');
  el.innerHTML = `<div class="now"><p><b>${sound.SONG.name}</b><small>${sound.SONG.by}</small></p><button></button></div>`; document.body.append(el); q('button').onclick = toggle; el.addEventListener('keydown', e => { if (e.key !== 'Tab' && e.key !== 'Escape') e.stopPropagation(); }); paint();
}
export const reach = () => el ? [...el.querySelectorAll('button')].filter(x => x.offsetParent && getComputedStyle(x).visibility !== 'hidden') : [];

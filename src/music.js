// The music bar: what is playing, and buttons to change it. Everything comes from the site's own piano, so there is nothing to load from anywhere else.
import * as sound from './sound.js';
import { SONGS } from './songs.js';
const KEEP = 'sam-joshua-music', svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, ICON = { prev: svg('<path d="M18 6v12L9 12zM6.5 6v12"/>'), next: svg('<path d="M6 6v12l9-6zM17.5 6v12"/>'), list: svg('<path d="M4 7h16M4 12h16M4 17h10"/>'), shut: svg('<path d="m6.5 6.5 11 11m0-11-11 11"/>') }, clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let el = null, open = false, pick = SONGS[0].id, speaker = null; const q = s => el.querySelector(s), song = () => SONGS.find(s => s.id === pick);
try { const k = localStorage.getItem(KEEP); if (k === 'none' || SONGS.some(s => s.id === k)) pick = k; } catch { /* starts with the first */ }
/** Changes the music: the id of a piece, or 'none'. Turns the sound on if it was off. */
function choose(id) { pick = id; try { localStorage.setItem(KEEP, id); } catch { /* not kept */ } sound.setMusic(id !== 'none'); if (song()) { if (sound.on) sound.choose(id); else { sound.aim(id); speaker(); } } paint(); }
const step = n => choose(SONGS[((song() ? SONGS.indexOf(song()) : n > 0 ? -1 : 0) + n + SONGS.length) % SONGS.length].id);
function paint() { el.classList.toggle('on', sound.on || open); q('.now b').textContent = song()?.name ?? 'No music'; q('.now small').textContent = song()?.by ?? 'Only the pieces'; for (const b of el.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', b.dataset.pick === pick); }
/** Called when the site's sound is turned on or off. */
export const follow = () => el && paint();
export function list(on = !open) { if (!el) return; open = on; q('.songs').hidden = !open; q('[data-do=list]').setAttribute('aria-expanded', open); paint(); if (open) (q('[data-pick][aria-pressed=true]') ?? q('[data-pick]')).focus({ preventScroll: true }); }
export function build(turn) {
  speaker = turn; sound.setMusic(pick !== 'none'); if (song()) sound.aim(pick); el = document.createElement('aside'); el.id = 'music'; el.setAttribute('aria-label', 'Music');
  el.innerHTML = `<div class="songs" hidden><ul>${SONGS.map(s => `<li><button data-pick="${s.id}"><b>${s.name}</b><small>${s.by}</small><time>${clock(s.length)}</time></button></li>`).join('')}<li><button data-pick="none"><b>No music</b><small>Only the pieces</small></button></li></ul></div><div class="now"><button data-do="prev" aria-label="Piece before" title="Piece before">${ICON.prev}</button><p><b></b><small></small></p><button data-do="next" aria-label="Next piece" title="Next piece">${ICON.next}</button><button data-do="list" aria-label="All pieces" title="All pieces" aria-expanded="false">${ICON.list}</button></div>`;
  document.body.append(el); el.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if (d.pick) choose(d.pick); else if (d.do === 'next') step(1); else if (d.do === 'prev') step(-1); else list(); };
  el.addEventListener('keydown', e => { if (e.key !== 'Tab') e.stopPropagation(); if (e.key === 'Escape' && open) { list(false); (sound.on ? q('[data-do=list]') : document.querySelector('.sound'))?.focus({ preventScroll: true }); } }); addEventListener('pointerdown', e => { if (open && !el.contains(e.target) && !e.target.closest?.('[data-tool=music]')) list(false); }); sound.onSong(s => { if (pick !== 'none') { pick = s.id; paint(); } }); paint();
}
export const reach = () => el ? [...el.querySelectorAll('button:not([disabled])')].filter(x => x.offsetParent && getComputedStyle(x).visibility !== 'hidden') : [];

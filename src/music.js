// One sound button. It opens a small panel with a switch for the music and a switch for the sound effects.
import * as sound from './sound.js';
import './music.css';
const KEEP = { music: ['sam-joshua-music', 'song', 'none'], fx: ['sam-joshua-sound', 'on', 'off'] }, SET = { music: sound.setMusic, fx: sound.setFx };
/** The speaker: waves when something can be heard, a cross when nothing can. */
export const SPEAKER = '<svg class="speaker-of" viewBox="0 0 24 24" aria-hidden="true"><path class="cone" d="M2.800 10.300c0-1 .8-1.800 1.800-1.800h2.200l4-3.400c1-.9 2.600-.2 2.600 1.200v11.400c0 1.400-1.600 2.100-2.600 1.200l-4-3.400H4.600c-1 0-1.800-.8-1.800-1.800z"/><path class="wave" d="M16.500 9.200a4 4 0 0 1 0 5.600M19 6.500a7.800 7.800 0 0 1 0 11"/><path class="mute" d="m17 9.700 4.600 4.600m0-4.600L17 14.300"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.500V6.200l10-2.200v11.300"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.300" r="2.500"/></svg>', PAWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.300"/><path d="M9 11h6M10.300 11c0 3-1 5-3.300 7h10c-2.300-2-3.300-4-3.300-7M6 20.500h12"/></svg>';
let el = null, by = null; const kept = k => { try { return localStorage.getItem(KEEP[k][0]); } catch { return null; } };
/** Whether someone switched this off themselves. */
export const refused = k => kept(k) === KEEP[k][2];
/** Shows on every sound button, and on the panel, what is on. */
export function paint() {
  document.querySelectorAll('[data-sound]').forEach(b => { b.toggleAttribute('data-heard', sound.on); const t = `Sound: ${sound.music && sound.fx ? 'music and effects' : sound.music ? 'music only' : sound.fx ? 'effects only' : 'off'}`; b.setAttribute('aria-label', t); b.title = t; b.setAttribute('aria-expanded', !!el && !el.hidden && by === b); });
  el?.querySelectorAll('[role=switch]').forEach(b => b.setAttribute('aria-checked', sound[b.dataset.of]));
}
/** Switches 'music' or 'fx' on or off, and remembers it. */
export function toggle(k) { const v = !sound[k]; SET[k](v); try { localStorage.setItem(KEEP[k][0], KEEP[k][v ? 1 : 2]); } catch { /* not kept */ } paint(); if (k === 'fx' && v) setTimeout(() => sound.play('down'), 260); }
export const heard = k => sound[k];
function build() {
  el = document.createElement('div'); el.id = 'sounds'; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Sound');
  const row = (k, icon, name, more) => `<button role="switch" data-of="${k}" aria-checked="false">${icon}<span><b>${name}</b><small>${more}</small></span><i></i></button>`;
  el.innerHTML = row('music', NOTE, 'Music', `${sound.SONG.name}, ${sound.SONG.by}`) + row('fx', PAWN, 'Sound effects', 'Pieces, taps and wins'); document.body.append(el);
  el.onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.of); };
  addEventListener('pointerdown', e => { if (!el.hidden && !el.contains(e.target) && !by?.contains(e.target)) close(); }, true); addEventListener('resize', () => close());
  addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); const b = by; close(); b?.focus(); } else if (el.contains(e.target) && e.key !== 'Tab') e.stopImmediatePropagation(); }, true);
}
export function close() { if (!el || el.hidden) return; el.hidden = true; paint(); }
/** Opens the panel next to the button that was pressed, or closes it. */
export function open(button) {
  if (!el) build(); if (!el.hidden && by === button) return close(); by = button; el.hidden = false; const r = button.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.right - w + 6)), up = r.top > innerHeight / 2;
  el.style.left = `${x}px`; el.style.top = `${up ? r.top - h - 10 : r.bottom + 8}px`; el.style.transformOrigin = `${r.left + r.width / 2 - x}px ${up ? '100%' : '0'}`; paint();
}
export const reach = () => el && !el.hidden ? [...el.querySelectorAll('button')] : [];

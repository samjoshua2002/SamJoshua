// The room's piano. Turning the sound on starts a piece, played live from recorded piano notes, and every chess move adds a note from the chord that is
// sounding, so the moves always fit the music. The notes are the Salamander Grand Piano by Alexander Holm (see public/piano/LICENCE.txt).
import { SONGS, midi } from './songs.js';
export let on = false, music = true; let ac, out, felt, tune, touch, loading = null, timer = 0, song = SONGS[0], at = 0, began = 0, chord = [60, 64, 67, 72, 76], step = 0; const notes = new Map(), playing = new Set();
const RECORDED = 'A1 C2 D#2 F#2 A2 C3 D#3 F#3 A3 C4 D#4 F#4 A4 C5 D#5 F#5 A5 C6'.split(' ');
const heard = new Set();
/** Tells whoever is listening that the piece has changed. */
export const onSong = f => { heard.add(f); return () => heard.delete(f); };

function build() {
  ac = new (window.AudioContext ?? window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); felt = ac.createBiquadFilter(); felt.type = 'lowpass'; felt.frequency.value = 2600; felt.Q.value = .3; felt.connect(out);
  const n = Math.round(ac.sampleRate * 2.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * (.35 - .27 * i / n); d[i] = l * Math.exp(-i / n * 5.5) * Math.min(1, i / 400); } } const room = ac.createConvolver(), wet = ac.createGain(); room.buffer = ir; wet.gain.value = .5; felt.connect(room).connect(wet).connect(out);
  tune = ac.createGain(); tune.gain.value = .5; tune.connect(felt); touch = ac.createGain(); touch.gain.value = .75; touch.connect(felt);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else if (on) ac.resume(); });
  loading = Promise.all(RECORDED.map(async r => { const b = await (await fetch(`/piano/${r.replace('#', 's')}.mp3`)).arrayBuffer(); notes.set(midi(r), await ac.decodeAudioData(b)); })).catch(e => console.warn('The piano could not be loaded.', e));
}
/** One key pressed: n is the key, v how hard (0 to 1), t when, len how long it rings. */
function key(n, v, t, len, to) {
  let best = null; for (const k of notes.keys()) if (best === null || Math.abs(k - n) < Math.abs(best - n)) best = k; if (best === null) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = notes.get(best); s.playbackRate.value = 2 ** ((n - best) / 12); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len); g.gain.setTargetAtTime(0, t + len, .35); g.tune = to === tune; s.connect(g).connect(to); s.start(t); s.stop(t + len + 2.2); playing.add(g); s.onended = () => playing.delete(g);
}
/** Keeps the next moments of the music written down, a little ahead of the clock. */
function conduct() {
  if (!on || !music || !notes.size || ac.state !== 'running') return; if (!began) { began = ac.currentTime + .25 - (song.events[at]?.[0] ?? 0); } const now = ac.currentTime - began; if (song.events[at] && now > song.events[at][0] + .4) began += now - song.events[at][0] + .1; // the page was asleep: go on from where it stopped
  for (const [t, c] of song.marks) { if (t > ac.currentTime - began + .1) break; chord = c; } while (song.events[at] && song.events[at][0] < ac.currentTime - began + .5) { const [t, n, v, len] = song.events[at++]; key(n, v * (.94 + Math.random() * .12), Math.max(ac.currentTime, began + t + Math.random() * .012), len, tune); }
  if (!song.events[at] && ac.currentTime - began > song.length) choose(SONGS[(SONGS.indexOf(song) + 1) % SONGS.length].id);
}
/** Starts a piece from its beginning; the one before it dies away. */
export function choose(id) { song = SONGS.find(s => s.id === id) ?? SONGS[0]; at = 0; began = 0; hush(); for (const f of heard) f(song); return song; }
/** Says which piece will play once the sound is on. */
export const aim = id => { song = SONGS.find(s => s.id === id) ?? SONGS[0]; at = 0; began = 0; };
const hush = () => { for (const g of playing) if (g.tune) { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .22); } };
export function toggle(v = !on) { if (!ac) build(); on = v; if (on) { ac.resume(); began = 0; if (!timer) timer = setInterval(conduct, 120); loading.then(conduct); } else { clearInterval(timer); timer = 0; } out.gain.setTargetAtTime(on ? 1.6 : 0, ac.currentTime, on ? .1 : .25); return on; }
export function setMusic(v) { music = v; if (tune) tune.gain.setTargetAtTime(v ? .5 : 0, ac.currentTime, .3); if (v) began = 0; return music; }
/** A move on the board. 'down' is a piece being put down, 'aside' one being taken, 'check' a warning, 'low' something that did not work. */
export function play(name, volume = 1, _rate = 1, after = 0) {
  if (!on || !notes.size) return; const t = ac.currentTime + after, up = [...new Set(chord.map(n => n % 12))].sort((a, b) => a - b), at = i => up[((i % up.length) + up.length) % up.length] + 72; step += [1, 2, -1, 1, -2, 2][Math.floor(Math.random() * 6)];
  if (name === 'low') key(at(0) - 24, .4 * volume, t, .8, touch); else if (name === 'check') { key(at(step), .55 * volume, t, 1.2, touch); key(at(step + 2), .5 * volume, t + .11, 1.4, touch); } else if (name === 'aside') { key(at(step), .6 * volume, t, 1.3, touch); key(at(step) - 12, .42 * volume, t + .012, 1.2, touch); } else key(at(step), .55 * volume, t, 1.1, touch);
}
/** The end of a game: a slow, rolled chord. */
export const mate = () => { if (on && notes.size) [48, 55, 64, 67, 72, 76, 84].forEach((n, i) => key(n, .6 - i * .03, ac.currentTime + i * .12, 3.4, touch)); };

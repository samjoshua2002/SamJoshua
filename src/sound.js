// The site's sound: one song that loops, and a piano note for every chess move, taken from notes that fit the song.
// The piano is the Salamander Grand Piano by Alexander Holm (see public/piano/LICENCE.txt).
export const SONG = { name: 'La vaguelette', by: 'HOYO-MiX, Genshin Impact', src: '/music/la-vaguelette.mp3' };
export let on = false, music = true; let ac, out, felt, touch, song, level, rest = 0, step = 0; const notes = new Map();
const FITS = [0, 2, 4, 7, 9], LOUD = .3; // the song moves between C and G major, and these five notes belong to both
const KEYS = { A1: 33, C2: 36, 'D#2': 39, 'F#2': 42 }, RECORDED = Object.entries(KEYS).flatMap(([name, key]) => [0, 1, 2, 3, 4].map(o => [name.slice(0, -1) + (+name.at(-1) + o), key + 12 * o])).filter(([, key]) => key <= 84);

function build() {
  ac = new (window.AudioContext ?? window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); felt = ac.createBiquadFilter(); felt.type = 'lowpass'; felt.frequency.value = 2600; felt.Q.value = .3; felt.connect(out);
  const n = Math.round(ac.sampleRate * 2.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * (.35 - .27 * i / n); d[i] = l * Math.exp(-i / n * 5.5) * Math.min(1, i / 400); } } const room = ac.createConvolver(), wet = ac.createGain(); room.buffer = ir; wet.gain.value = .5; felt.connect(room).connect(wet).connect(out);
  touch = ac.createGain(); touch.gain.value = .75; touch.connect(felt);
  song = new Audio(SONG.src); song.loop = true; song.preload = 'auto'; level = ac.createGain(); level.gain.value = 0; ac.createMediaElementSource(song).connect(level).connect(out);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { song.pause(); ac.suspend(); } else if (on) { ac.resume(); follow(); } });
  Promise.all(RECORDED.map(async ([r, key]) => { const b = await (await fetch(`/piano/${r.replace('#', 's')}.mp3`)).arrayBuffer(); notes.set(key, await ac.decodeAudioData(b)); })).catch(e => console.warn('The piano could not be loaded.', e));
}
/** Starts the song where it stopped, or fades it out and then stops it. */
function follow() {
  if (!ac) return; clearTimeout(rest); const want = on && music; level.gain.setTargetAtTime(want ? LOUD : 0, ac.currentTime, want ? .5 : .2);
  if (want) song.play().catch(e => console.warn('The song could not be played.', e)); else rest = setTimeout(() => song.pause(), 900);
}
/** One key pressed: n is the key, v how hard (0 to 1), t when, len how long it rings. */
function key(n, v, t, len, to) {
  let best = null; for (const k of notes.keys()) if (best === null || Math.abs(k - n) < Math.abs(best - n)) best = k; if (best === null) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = notes.get(best); s.playbackRate.value = 2 ** ((n - best) / 12); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len); g.gain.setTargetAtTime(0, t + len, .35); s.connect(g).connect(to); s.start(t); s.stop(t + len + 2.2);
}
export function toggle(v = !on) { if (!ac) build(); on = v; if (on) ac.resume(); out.gain.setTargetAtTime(on ? 1.6 : 0, ac.currentTime, on ? .1 : .25); follow(); return on; }
export function setMusic(v) { music = v; follow(); return music; }
/** A move on the board. 'down' is a piece being put down, 'aside' one being taken, 'check' a warning, 'low' something that did not work. */
export function play(name, volume = 1, _rate = 1, after = 0) {
  if (!on || !notes.size) return; const t = ac.currentTime + after, at = i => FITS[((i % 5) + 5) % 5] + 72; step += [1, 2, -1, 1, -2, 2][Math.floor(Math.random() * 6)];
  if (name === 'low') key(at(0) - 24, .4 * volume, t, .8, touch); else if (name === 'check') { key(at(step), .55 * volume, t, 1.2, touch); key(at(step + 2), .5 * volume, t + .11, 1.4, touch); } else if (name === 'aside') { key(at(step), .6 * volume, t, 1.3, touch); key(at(step) - 12, .42 * volume, t + .012, 1.2, touch); } else key(at(step), .55 * volume, t, 1.1, touch);
}
/** The end of a game: a slow, rolled chord. */
export const mate = () => { if (on && notes.size) [48, 55, 64, 67, 72, 76, 84].forEach((n, i) => key(n, .6 - i * .03, ac.currentTime + i * .12, 3.4, touch)); };

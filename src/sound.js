// The site's sound: one song that loops, and the pieces. The pieces are real recordings of wood on wood by Kenney (CC0), loaded the first time the sound is turned on.
export const SONG = { name: 'La vaguelette', by: 'HOYO-MiX, Genshin Impact', src: '/music/la-vaguelette.mp3' };
/** What can be heard: the song, the effects, or neither. `on` is true when either one is. */
export let on = false, music = false, fx = false; let ac, out, song, level, rest = 0; const made = new Map(), LOUD = .3;

/** The recordings, and how many takes there are of each. No two moves in a row sound quite the same. */
const TAKES = { down: 4, theirs: 4, take: 4, castle: 1, check: 1, tap: 1, wrong: 1, low: 1, promote: 1, start: 1, win: 1, lose: 1, draw: 1 };
/** Reads one recording. An mp3 starts with a little silence, so it remembers where the sound itself begins. */
async function fetchOne(name, i) {
  const r = await fetch(`/sound/${name}-${i}.mp3`); if (!r.ok) throw new Error(`${name} answered ${r.status}`); const b = await ac.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < .01) k++;
  (made.get(name) ?? made.set(name, []).get(name)).push({ b, from: Math.max(0, k / b.sampleRate - .001) });
}

function build() {
  ac = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  for (const [name, n] of Object.entries(TAKES)) for (let i = 0; i < n; i++) fetchOne(name, i).catch(e => console.warn('A sound could not be loaded.', e));
  song = new Audio(SONG.src); song.loop = true; song.preload = 'none'; level = ac.createGain(); level.gain.value = 0; ac.createMediaElementSource(song).connect(level).connect(out);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { song.pause(); ac.suspend(); } else if (on) { ac.resume(); follow(); } });
}
/** Starts the song where it stopped, or fades it out and then stops it. */
function follow() {
  if (!ac) return; clearTimeout(rest); const want = music; level.gain.setTargetAtTime(want ? LOUD : 0, ac.currentTime, want ? .5 : .2);
  if (want) song.play().catch(e => console.warn('The song could not be played.', e)); else if (!song.paused) rest = setTimeout(() => song.pause(), 900);
}
function apply() { on = fx || music; if (on && !ac) build(); if (!ac) return; if (on) ac.resume(); out.gain.setTargetAtTime(on ? 1.5 : 0, ac.currentTime, on ? .02 : .3); follow(); }
export function setMusic(v) { music = v; apply(); }
export function setFx(v) { fx = v; apply(); }
let before = -1;
/** One of the sounds above: 'down' is your piece, 'theirs' the other side's, 'take' one being taken. */
export function play(name, volume = 1, rate = 1, after = 0) {
  if (!fx || !ac) return; const l = made.get(name) ?? made.get('down'); if (!l?.length) return; let k = Math.floor(Math.random() * l.length); if (l.length > 1 && k === before) k = (k + 1) % l.length; before = k;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = l[k].b; s.playbackRate.value = rate * (l.length > 1 ? .98 + Math.random() * .04 : 1); g.gain.value = volume * .62; s.connect(g).connect(out); s.start(ac.currentTime + after, l[k].from);
}
export const mate = () => play('win');

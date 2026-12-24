// The site's sound: one song that loops, and the pieces. Every piece sound is worked out here as soft wood on wood, so nothing has to be downloaded and it plays the moment a piece lands.
export const SONG = { name: 'La vaguelette', by: 'HOYO-MiX, Genshin Impact', src: '/music/la-vaguelette.mp3' };
export let on = false, music = true; let ac, out, taps, song, level, rest = 0; const made = new Map(), LOUD = .3, TAKES = 3;

/** Adds one struck thing to a sound: a few tones that die away, and the short breath of the touch itself. */
function strike(d, rate, { at = 0, f, v = 1, tones, breath = 0, soft = .0016 }) {
  const from = Math.round(at * rate); let low = 0; for (let i = 0; from + i < d.length; i++) {
    const t = i / rate, rise = t < soft ? .5 - .5 * Math.cos(Math.PI * t / soft) : 1; let x = 0; for (const [ratio, loud, fade] of tones) x += loud * Math.exp(-t / fade) * Math.sin(2 * Math.PI * f * ratio * t);
    if (breath && t < .03) { low += ((Math.random() * 2 - 1) - low) * .32; x += low * breath * Math.exp(-t / .0045); } d[from + i] += x * v * rise;
  }
}
const WOOD = k => [[.46, .55, .05 * k], [1, 1, .036 * k], [2.31, .34, .02 * k], [3.87, .13, .011 * k]], BAR = k => [[1, 1, .3 * k], [2, .1, .16 * k], [3.93, .2, .06 * k]];
const knock = (f, v, at = 0, k = 1, breath = .8) => ({ f, v, at, tones: WOOD(k), breath }), bar = (f, v, at, k = 1) => ({ f, v, at, tones: BAR(k), breath: .1, soft: .003 });
/** One hard piece set down on a hard board: over in a blink, bright at the first touch, with a small hollow body under it. */
const clack = (f, v, at = 0, body = 1) => ({ f, v, at, soft: .0004, sharp: true, tones: [[.2, .8 * body, .021], [.43, .5 * body, .013], [1, .85, .0085], [1.61, .5, .006], [2.74, .3, .004], [4.3, .16, .0025]], breath: 1.5 });
/** What each sound is made of: how long it lasts, and the strikes in it. */
const SOUNDS = {
  tap: [.06, [knock(820, .12, 0, .45, .3)]], down: [.16, [clack(1180, .62)]], theirs: [.16, [clack(980, .6, 0, 1.1)]], aside: [.2, [clack(1900, .5, 0, .5), clack(1240, .74, .034, 1.25)]], castle: [.26, [clack(1180, .56), clack(1010, .58, .105)]],
  check: [.34, [clack(1180, .6), clack(2050, .46, .07, .6), bar(880, .13, .072, .28)]], promote: [1.1, [clack(1180, .6), bar(523.25, .2, .07), bar(659.25, .2, .15), bar(783.99, .22, .23)]], wrong: [.42, [knock(262, .46, 0, 1.2, .3), knock(233, .46, .13, 1.3, .3)]], low: [.8, [bar(587.33, .24, 0, .8), bar(587.33, .2, .16, .8)]],
  start: [1, [bar(392, .24, 0), bar(523.25, .26, .13)]], mate: [2.2, [clack(1180, .66), bar(261.63, .2, .12, 1.8), bar(392, .18, .2, 1.8), bar(523.25, .18, .29, 1.8), bar(659.25, .18, .39, 1.8)]],
};
/** The samples of one sound. No two takes are quite the same, as with a real board. */
export function samples(name, rate) { const [len, l] = SOUNDS[name], d = new Float32Array(Math.round(len * rate)), off = l.some(s => s.tones.length === 3) ? 1 : 1 + (Math.random() - .5) * .05; for (const s of l) strike(d, rate, { ...s, f: s.f * off }); const n = Math.round(rate * .02); for (let i = 1; i <= n; i++) d[d.length - i] *= i / n; return d; }

function build() {
  ac = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  taps = ac.createBiquadFilter(); taps.type = 'lowpass'; taps.frequency.value = 9000; taps.Q.value = .2; taps.connect(out);
  for (const name of Object.keys(SOUNDS)) made.set(name, Array.from({ length: name === 'mate' || name === 'start' ? 1 : TAKES }, () => { const d = samples(name, ac.sampleRate), b = ac.createBuffer(1, d.length, ac.sampleRate); b.copyToChannel(d, 0); return b; }));
  song = new Audio(SONG.src); song.loop = true; song.preload = 'none'; level = ac.createGain(); level.gain.value = 0; ac.createMediaElementSource(song).connect(level).connect(out);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { song.pause(); ac.suspend(); } else if (on) { ac.resume(); follow(); } });
}
/** Starts the song where it stopped, or fades it out and then stops it. */
function follow() {
  if (!ac) return; clearTimeout(rest); const want = on && music; level.gain.setTargetAtTime(want ? LOUD : 0, ac.currentTime, want ? .5 : .2);
  if (want) song.play().catch(e => console.warn('The song could not be played.', e)); else if (!song.paused) rest = setTimeout(() => song.pause(), 900);
}
export function toggle(v = !on) { if (!ac) build(); on = v; if (on) ac.resume(); out.gain.setTargetAtTime(on ? 1.5 : 0, ac.currentTime, on ? .02 : .12); follow(); return on; }
export function setMusic(v) { music = v; follow(); return music; }
/** One of the sounds above: 'down' is your piece, 'theirs' the other side's, 'aside' one being taken. */
export function play(name, volume = 1, rate = 1, after = 0) {
  if (!on || !ac) return; const l = made.get(name) ?? made.get('down'), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = rate; g.gain.value = volume; s.connect(g).connect(taps); s.start(ac.currentTime + after);
}
export const mate = () => play('mate');

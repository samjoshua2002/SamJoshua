// The pieces the room's piano can play, written out as notes. All are old enough to belong to everyone; the left hands of the last four are my own.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; export const midi = n => (+n.at(-1) + 1) * 12 + SEMI[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
/** A tune: notes with a length in beats after a colon, or `step` beats if none is given. "+" sounds two together, "-" is a rest. Bar lines are only for reading. */
export function tune(text, step = 1) { const out = []; let t = 0; for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, l] = w.split(':'), len = l ? +l : step; if (n !== '-') for (const x of n.split('+')) out.push([t, midi(x), len]); t += len; } return { notes: out, beats: t }; }
/** The notes of a chord such as Am, G or E5 (root and fifth only), from a low root upwards. */
export function chordOf(name) { const m = name.match(/^([A-G][#b]?)(m|5)?$/), r = midi(m[1] + '2'), root = r < 40 ? r + 12 : r, third = m[2] === 'm' ? 3 : 4; return m[2] === '5' ? [root, root + 7, root + 12, root + 12, root + 19] : [root, root + 7, root + 12, root + 12 + third, root + 19]; }
/** Rolls the chords under the tune in even notes. Each chord lasts `per` beats, or half that when two share a bar ("Am,E"). */
function under(chords, per, order, gap) { const out = [], marks = []; let t = 0; for (const bar of chords.split(' ')) { const l = bar.split(','), d = per / l.length; for (const c of l) { const n = chordOf(c); marks.push([t, n]); for (let i = 0; i * gap < d - 1e-6; i++) out.push([t + i * gap, n[order[i % order.length]], i ? gap * 2.4 : d]); t += d; } } return { notes: out, beats: t, marks }; }
/** Puts tune and chords together as [seconds, key, how hard, how long]. `lead` is the pick-up before the first bar. */
function piece({ id, name, by, beat, parts, lead = 0, end }) {
  const ev = [], marks = []; let t = 0; for (const { top, low, soft = 1 } of parts) { const l = low.beats; for (const [b, n, d] of top.notes) ev.push([(t + b) * beat, n, (.52 + (b % 1 === 0 ? .08 : 0)) * soft, Math.max(.5, d * beat * 1.05)]); for (const [b, n, d] of low.notes) ev.push([(t + lead + b) * beat, n, (b % 2 === 0 ? .36 : .27) * soft, d * beat]); for (const [b, c] of low.marks) marks.push([(t + lead + b) * beat, c]); t += l; }
  t += lead; for (const n of end.split(' ')) ev.push([t * beat + ev.length % 3 * .03, midi(n), .42, 5]); ev.sort((a, b) => a[0] - b[0]); return { id, name, by, events: ev, marks, length: t * beat + 7, even: parts.every(p => Math.abs(p.top.beats - p.low.beats) < 1e-6) };
}

// J. S. Bach, 1722. One chord to a bar; each is played 1 2 3 4 5 3 4 5, twice. The last three bars are written out.
function prelude() {
  const bars = 'C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4|C3 G3 Bb3 C4 E4|F2 F3 A3 C4 E4|F#2 C3 A3 C4 Eb4|Ab2 F3 B3 C4 D4|G2 F3 G3 B3 D4|G2 E3 G3 C4 E4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|G2 Eb3 A3 C4 F#4|G2 E3 G3 C4 G4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|C2 C3 G3 Bb3 E4'.split('|').map(b => b.split(' ').map(midi)).map(b => [0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 2, 3, 4, 2, 3, 4].map(i => b[i]));
  bars.push(...['C2 C3 F3 A3 C4 F4 C4 A3 C4 A3 F3 A3 F3 D3 F3 D3', 'C2 B2 G3 B3 D4 F4 D4 B3 D4 B3 G3 B3 D3 F3 E3 D3', 'C2 C3 E4 G4 C5'].map(b => b.split(' ').map(midi))); const S = .30, ev = [], marks = []; let t = 0;
  bars.forEach((bar, b) => { marks.push([t, bar]); bar.forEach((n, i) => { const swell = .75 + .25 * Math.sin(b / 34 * Math.PI) + .06 * Math.sin(b * 1.7), v = (i % 8 === 0 ? .62 : i % 8 === 1 ? .5 : i % 8 === 4 || i % 8 === 7 ? .46 : .38) * swell; ev.push([t, n, v, i % 8 < 2 ? S * (8 - i % 8) * .98 : b === 34 ? 5 : .9]); t += S * (b > 31 ? 1.12 + (b - 32) * .2 : 1 + .04 * Math.sin(b * Math.PI)); }); }); return { id: 'prelude', name: 'Prelude in C', by: 'J. S. Bach', events: ev, marks, length: t + 8 };
}
const FOUR = [0, 1, 2, 3, 4, 3, 2, 1], SIX = [0, 1, 2, 3, 2, 1];
// Traditional, Japan
function sakura() { const A = 'A4 A4 B4:2 | A4 A4 B4:2', B = 'A4 B4 C5 B4 | A4 B4:.5 A4:.5 F4:2 | E4 C4 E4 F4 | E4 E4:.5 C4:.5 B3:2', top = tune(`${A} | ${B} | ${B} | ${A} | E4 F4 B4:.5 A4:.5 F4 | E4:4`), low = under('A5 A5 A5 F5 A5 E5 A5 F5 A5 E5 A5 A5 F5 E5', 4, FOUR, .5); return piece({ id: 'sakura', name: 'Sakura', by: 'Traditional, Japan', beat: .92, parts: [{ top, low }, { top, low, soft: 1.12 }], end: 'E2 B2 E3 B3 E4' }); }
// Traditional, China
function jasmine() { const a = 'B4 B4:.5 D5:.5 E5:.5 G5:.5 G5:.5 E5:.5 | D5 D5:.5 E5:.5 D5:2', top = tune(`${a} | ${a} | D5 D5 D5 B4:.5 D5:.5 | E5 E5 D5:2 | B4 A4:.5 B4:.5 D5 B4:.5 A4:.5 | G4 G4:.5 A4:.5 G4:2 | B4:.5 A4:.5 G4:.5 B4:.5 A4:1.5 B4:.5 | D5:.5 E5:.5 G5 D5:2 | A4 B4:.5 D5:.5 A4:.5 B4:.5 G4:.5 E4:.5 | D4:2 E4 G4 | A4:1.5 B4:.5 G4:.5 A4:.5 G4:.5 E4:.5 | D4:4`), low = under('G G G G G C,G G G,Em Em,D G D G,Em D G', 4, FOUR, .5); return piece({ id: 'jasmine', name: 'Jasmine Flower', by: 'Traditional, China', beat: .8, parts: [{ top, low }, { top, low, soft: 1.1 }], end: 'G2 D3 G3 B3 D4' }); }
// Johann Pachelbel, about 1690: eight chords that never change, and a tune that keeps finding something new over them.
function canon() {
  const low = under('D A Bm F#m G D G A', 2, [0, 1, 2, 3], .5), one = 'F#5 E5 D5 C#5 B4 A4 B4 C#5', parts = [tune(one, 2), tune('F#5+D5 E5+C#5 D5+B4 C#5+A4 B4+G4 A4+F#4 B4+G4 C#5+E4', 2), tune('D5 F#5 A5 G5 | F#5 D5 F#5 E5 | D5 B4 D5 A5 | G5 B5 A5 G5'), tune('D5 C#5 D5 D4 C#4 A4 E4 F#4 | D4 D5 C#5 B4 C#5 F#5 A5 B5 | G5 F#5 E5 G5 F#5 E5 D5 C#5 | B4 A4 G4 F#4 E4 G4 F#4 E4', .5),
    tune('A5:.5 F#5 G5 A5:.5 F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 | F#5:.5 D5 E5 F#5:.5 F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4 | G4:.5 B4 A4 G4:.5 F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4 | G4:.5 B4 A4 B4:.5 C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5', .25), tune('F#5+D5 E5+C#5 D5+B4 C#5+A4 B4+G4 A4+F#4 B4+G4 C#5+E4', 2)];
  return piece({ id: 'canon', name: 'Canon in D', by: 'Johann Pachelbel', beat: 1.02, parts: parts.map((top, i) => ({ top, low, soft: [.85, .95, 1, 1, 1.08, .9][i] })), end: 'D2 A2 D3 F#3 A3 D4' });
}
// Traditional, England, about 1580
function greensleeves() {
  const a = 'C5:2 D5 E5:1.5 F5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4', close = 'C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4', b = 'G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4', turn = 'C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4', top = tune(`A4 | ${a} | ${turn} E4:2 A4 | ${a} | ${close} | A4:6 | ${b} | ${turn} E4:3 | ${b} | ${close} | A4:5`), low = under('Am G Am E Am G Am,E Am C G Am E C G Am,E Am', 6, SIX, 1); return piece({ id: 'greensleeves', name: 'Greensleeves', by: 'Traditional, England', beat: .42, lead: 1, parts: [{ top, low }, { top, low, soft: 1.12 }], end: 'A2 E3 A3 C4 E4' });
}
export const SONGS = [prelude(), canon(), sakura(), jasmine(), greensleeves()];

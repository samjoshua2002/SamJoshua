// The end of the page is the near edge of a chessboard. A board has eight files and "Your move" has eight letters, so the words
// stand where a board prints a to h. The eight pawns above them are yours: push one and a game against the computer starts with that move.
const WORD = [...'Yourmove'], ROW = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'], f = n => +n.toFixed(2);
// how the board lies, in thousandths of the page's width: the files that are shown, where they run together, and how fast they do
const WIDE = { name: 'wide', files: [0, 1, 2, 3, 4, 5, 6, 7], vx: 850, vy: 294, k: .15, pawn: 108, far: .25 }, TALL = { name: 'tall', files: [2, 3, 4, 5], vx: 640, vy: 730, k: .2, pawn: 226, far: .48 };
const RANKS = 7, LIGHT = '#eb9c50', DARK = '#b85a22';
function board({ name, files, vx, vy, k, pawn, far }) {
  const w = 1000 / files.length, s = t => 1 / (1 + k * t), x = (i, t) => vx + (i * w - vx) * s(t), up = t => vy * (1 - s(t)), D = up(RANKS), p = (i, t) => `${f(x(i, t))} ${f(D - up(t))}`, quad = (a, b, t, u) => `M${p(a, t)}L${p(b, t)}L${p(b, u)}L${p(a, u)}Z`; let dark = '';
  files.forEach((file, i) => { for (let r = 0; r < RANKS; r++) if ((file + r) % 2) dark += quad(i, i + 1, r, r + 1); });
  const stand = (kind, i, t, z) => `<use href="#s-${kind}" transform="translate(${f(x(i + .5, t))} ${f(D - up(t))}) scale(${f(z * 100) / 100})"/>`, aim = (i, t) => `<ellipse cx="${f(x(i + .5, t))}" cy="${f(D - up(t))}" rx="${f(w * s(t) * .15)}" ry="${f((up(t + .5) - up(t - .5)) * .17)}"/>`;
  return `<div class="field ${name}" style="aspect-ratio:1000/${f(D)}"><svg viewBox="0 0 1000 ${f(D)}" aria-hidden="true"><rect x="-3" y="-.5" width="1006" height="${f(D + 1)}" fill="#cf7030"/><path fill="${LIGHT}" d="${quad(0, files.length, 0, RANKS)}"/><path fill="${DARK}" d="${dark}"/>
    <g fill="#5c2a10">${files.map((n, i) => stand(ROW[n], i, RANKS - .5, far)).join('')}</g><g fill="#7d3a16">${files.map((_, i) => stand('pawn', i, RANKS - 1.5, far * 1.08)).join('')}</g><g class="aims">${files.map((n, i) => `<g data-f="${n}">${aim(i, 1.5)}${aim(i, 2.5)}</g>`).join('')}</g></svg>
    ${files.map((n, i) => { const q = s(2.5) / s(.5), c = v => f(v / 10) + 'cqw'; return `<button class="push" data-f="${n}" aria-label="Start a game with ${'abcdefgh'[n]}4" style="--i:${i};left:${f(x(i + .5, .5) / 10)}%;bottom:${c(up(.5) - pawn * .05)};height:${c(pawn)};--x:${c(x(i + .5, 2.5) - x(i + .5, .5))};--y:${c(up(.5) - up(2.5))};--z:${f(q)}"><img src="/pieces/pawn-ivory.webp" width="509" height="660" alt="" decoding="async"></button>`; }).join('')}</div>`;
}
export const ending = () => `<div class="edge">${board(WIDE)}${board(TALL)}<h2 aria-label="Your move">${WORD.map((c, i) => `<span aria-hidden="true" data-c="${c}">${c}</span>`).join('')}</h2></div>`;

/** `start(from, move)` opens the game from that pawn with the move already made. */
export function pushes(el, { sound, still, start }) {
  const pawns = [...el.querySelectorAll('.push')], point = n => { for (const g of el.querySelectorAll('.aims g')) g.classList.toggle('on', g.dataset.f === n); }; let busy = false;
  for (const b of pawns) {
    const n = b.dataset.f; b.onpointerenter = e => { if (e.pointerType === 'mouse' && !busy) point(n); }; b.onpointerleave = () => { if (document.activeElement !== b) point(null); }; b.onfocus = () => { if (b.matches(':focus-visible')) point(n); }; b.onblur = () => point(null);
    b.onclick = () => { if (busy) return; busy = true; point(null); b.classList.add('gone'); sound.play('down', .9, 1, still ? 0 : .42); setTimeout(() => start(b, `${'abcdefgh'[n]}2${'abcdefgh'[n]}4`), still ? 0 : 520); setTimeout(() => { busy = false; b.classList.remove('gone'); }, 2200); };
  }
  if (still) return; el.classList.add('wait'); // the pawns are set down one after the other, the first time the board is seen
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); el.classList.remove('wait'); pawns.filter(p => p.offsetParent).forEach((_, i) => sound.play('down', .45, 1, .34 + i * .11)); }, { threshold: .45 }).observe(el);
}

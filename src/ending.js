// The end of the page is the near edge of a chessboard. A board has eight files and "Your move" has eight letters, so the words
// stand where a board prints a to h. The eight pawns above them are yours: push one and a game against the computer starts with that move.
// The board is a picture taken inside the theme's own 3D room by tools/shoot.js, and there are two more, cropped, for each pawn: the squares it can go to, glowing, and the pawn when it has been pushed.
import { skin } from './theme.js';
const WORD = [...'Yourmove'], FILES = [...'abcdefgh'], f = n => +n.toFixed(2);
// how the camera stands, in thousandths of the page's width: where the files run together, how fast they do, and the picture's height. The same numbers are in tools/shoot.js and tools/ending.mjs.
const WIDE = { name: 'wide', vx: 850, vy: 215, k: .15, high: 620 };
function board({ name, vx, vy, k, high }) {
  const s = t => 1 / (1 + k * t), x = (i, t) => vx + (i * 125 - vx) * s(t), up = t => vy * (1 - s(t)), c = v => f(v / 10) + 'cqw', q = t => 125 * s(t);
  // the part of the picture that a pushed pawn changes
  const part = i => { const l = Math.max(0, Math.min(x(i + .5, -.2), x(i + .5, 2.5)) - q(-.2) * .62), r = Math.min(1000, Math.max(x(i + .5, -.2), x(i + .5, 2.5)) + q(-.2) * .62); return `left:${c(l)};width:${c(r - l)};height:${c(up(2.5) + q(2.5) * 1.5)}`; };
  // and the part that catches the light when its two squares glow
  const lit = i => { const l = Math.max(0, Math.min(x(i - 1.3, .3), x(i - 1.3, 4))), r = Math.min(1000, Math.max(x(i + 2.3, .3), x(i + 2.3, 4))); return `left:${c(l)};width:${c(r - l)};height:${c(up(4) + q(4) * 1.3)};--l:${l ? 14 : 0}%;--r:${r < 1000 ? 14 : 0}%`; };
  return `<div class="field ${name}" style="height:${c(vy + 6)}"><img class="plate" src="${skin(`/ending/colour-${name}.webp`)}" width="1000" height="${high}" alt="" loading="lazy" decoding="async">${FILES.map((n, i) => `<img class="after" data-src="/ending/colour-${name}-${i}.webp" style="${part(i)}" alt="">`).join('')}
    ${FILES.map((n, i) => `<img class="glow" data-src="/ending/colour-${name}-g${i}.webp" style="${lit(i)}" alt="">`).join('')}
    ${FILES.map((n, i) => `<button class="push" data-f="${i}" aria-label="Start a game with ${n}4" style="left:${c(x(i + .5, .5))};bottom:${c(up(.5) - q(.5) * .32)};width:${c(q(.5) * .86)};height:${c(q(.5) * 1.42)}"></button>`).join('')}</div>`;
}
/** Phones get a real board, flat and as wide as the screen, with every piece where a game starts. */
const flat = () => { const at = (p, x, y) => `<img src="${skin(`/pieces/flat/${p}.svg`)}" alt="" style="left:${x * 12.5}%;top:${y * 12.5}%">`, row = [...'RNBQKBNR']; return `<div class="field tall">${row.map((p, x) => at('b' + p, x, 0) + at('bP', x, 1) + at('w' + p, x, 7)).join('')}${FILES.map((n, x) => `<button class="push" data-f="${x}" aria-label="Start a game with ${n}4" style="left:${x * 12.5}%"><img src="${skin('/pieces/flat/wP.svg')}" alt=""></button>`).join('')}</div>`; };
export const ending = () => `<div class="edge">${board(WIDE)}${flat()}<h2 aria-label="Your move">${WORD.map(c => `<span aria-hidden="true" data-c="${c}">${c}</span>`).join('')}</h2></div>`;

/** `start(from, move)` opens the game from that pawn with the move already made. */
export function pushes(el, { sound, still, start }) {
  let busy = false; const ready = m => { const u = skin(m.dataset.src); if (m.getAttribute('src') !== u) m.src = u; return m.decode().catch(() => {}); };
  for (const b of el.querySelectorAll('.tall .push')) b.onclick = () => { if (busy) return; busy = true; const n = FILES[+b.dataset.f]; b.classList.add('gone'); sound.play('down', .9, 1, still ? 0 : .16); setTimeout(() => start(b, `${n}2${n}4`), still ? 0 : 420); setTimeout(() => { busy = false; b.classList.remove('gone'); }, 2200); };
  for (const field of el.querySelectorAll('.wide.field')) {
    const glows = [...field.querySelectorAll('.glow')], after = [...field.querySelectorAll('.after')]; let aim = -1; const show = () => glows.forEach((g, i) => g.classList.toggle('on', i === aim)), point = n => { aim = n; if (n < 0) show(); else ready(glows[n]).then(show); };
    for (const b of field.querySelectorAll('.push')) {
      const n = +b.dataset.f; b.onpointerenter = e => { ready(after[n]); if (e.pointerType === 'mouse' && !busy) point(n); }; b.onpointerleave = () => { if (document.activeElement !== b) point(-1); }; b.onfocus = () => { ready(after[n]); if (b.matches(':focus-visible')) point(n); }; b.onblur = () => point(-1);
      b.onclick = async () => { if (busy) return; busy = true; point(-1); await Promise.race([ready(after[n]), new Promise(r => setTimeout(r, 700))]); after[n].classList.add('on'); sound.play('down', .9, 1, still ? 0 : .12); setTimeout(() => start(b, `${FILES[n]}2${FILES[n]}4`), still ? 0 : 560); setTimeout(() => { busy = false; after[n].classList.remove('on'); }, 2200); };
    }
  }
  if (still) return; el.classList.add('wait'); // the lamp over the board comes on the first time it is seen
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); el.classList.remove('wait'); setTimeout(() => el.querySelectorAll('.glow').forEach(g => { if (g.offsetParent) ready(g); }), 1200); }, { threshold: .3 }).observe(el);
}

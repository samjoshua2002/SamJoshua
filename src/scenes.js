// Two small stories inside the project pictures: a king who ducks behind his wall, and a pair of eyes that search a dark crowd.
import { CROWD } from './art.js';
const near = (a, b, k) => a + (b - a) * k, FOES = ['bishop', 'knight', 'rook', 'queen', 'pawn'];
export function scenes({ still }) {
  const all = [];
  const stage = (sel, make) => { const el = document.querySelector(sel); if (!el) return; const s = { el, seen: false, over: false, x: .5, y: .5, w: 1, h: 1 }, box = el.closest('.panel'); new IntersectionObserver(es => { s.seen = es.at(-1).isIntersecting; }, { rootMargin: '8% 0px' }).observe(el); new ResizeObserver(() => { s.w = el.clientWidth; s.h = el.clientHeight; s.fresh = true; }).observe(el);
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = el.getBoundingClientRect(); s.over = true; s.x = (e.clientX - r.left) / r.width; s.y = (e.clientY - r.top) / r.height; }, { passive: true }); box.addEventListener('pointerleave', () => { s.over = false; }); el.addEventListener('pointerleave', () => { s.over = false; }); s.step = make(s); all.push(s); };

  // the king looks out until a piece comes past his castle, or you come too close
  stage('.castle', s => { const king = s.el.querySelector('.lord'), foe = s.el.querySelector('.foe'), use = foe.querySelector('use'); let up = 0, clock = -1.6, n = 0; foe.style.visibility = 'hidden';
    return dt => { clock += dt; const q = (clock - 3) / 6.5, way = n % 2 ? -1 : 1, x = (q * 1.5 - .75) * way, here = q > 0 && q < 1; if (q > 1.1) { clock = 0; n++; const k = FOES[n % FOES.length]; use.setAttribute('href', `#s-${k}`); use.setAttribute('transform', `translate(500 706) scale(${1.42 * (n % 2 && k === 'knight' ? -1 : 1)} 1.42)`); }
      foe.style.visibility = here && !still ? 'visible' : 'hidden'; if (here) foe.style.transform = `translate3d(${(x * 100).toFixed(2)}%,0,0)`;
      const hide = !still && ((here && Math.abs(x) < .46 && x * way < .36) || (s.over && s.x > .22 && s.x < .78) || clock < 0); up = still ? 1 : near(up, hide ? 0 : 1, 1 - Math.exp(-dt * (hide ? 13 : 3.2))); king.style.transform = `translate3d(0,${((1 - up) * 47).toFixed(2)}%,0)`; }; });

  // two eyes, side by side, that jump from piece to piece the way eyes do, and stay on the one that does not belong
  stage('.watch', s => { const eyes = [...s.el.querySelectorAll('.eye')], lit = eyes.map(e => e.firstElementChild), pawns = CROWD.flatMap(([k], i) => k === 'pawn' ? [i] : []); let odd = pawns[1], plan = [], hold = 0, aim = odd, X = .5, Y = .6, wide = 1, blink = 0, shown = -1;
    const place = i => { const x = CROWD[i][1] / 1000, half = .151, left = x > .5; return [Math.min(.665, Math.max(.335, left ? x - half : x + half)), CROWD[i][0] === 'pawn' ? .66 : CROWD[i][0] === 'king' || CROWD[i][0] === 'bishop' ? .52 : .6]; };
    const mark = () => { shown = odd; for (const o of s.el.querySelectorAll('[data-odd]')) o.style.visibility = +o.dataset.odd === odd ? 'visible' : 'hidden'; for (const o of s.el.querySelectorAll('[data-one]')) o.style.visibility = +o.dataset.one === odd ? 'hidden' : 'visible'; }; mark();
    return dt => { hold -= dt; if (hold < 0) { if (!plan.length) { blink = 1; if (aim === odd) { const l = pawns.filter(i => i !== odd); odd = l[Math.floor(Math.random() * l.length)]; } const others = CROWD.map((_, i) => i).filter(i => i !== odd && i !== aim); plan = [...others.sort(() => Math.random() - .5).slice(0, 3), odd]; } aim = plan.shift(); hold = aim === odd ? 3.2 : .95; }
      let [x, y] = place(still ? odd : aim); if (s.over) { x = Math.min(.665, Math.max(.335, s.x)); y = Math.min(.74, Math.max(.3, s.y)); } const k = still ? 1 : 1 - Math.exp(-dt * (s.over ? 11 : 9)); X = near(X, x, k); Y = near(Y, y, k); wide = near(wide, aim === odd && !s.over && Math.abs(X - x) < .02 ? 1.1 : 1, 1 - Math.exp(-dt * 7)); blink = Math.max(0, blink - dt * 4.2); if (shown !== odd && blink < .55) mark();
      const d = s.w * .29, open = 1 - Math.sin(Math.PI * Math.min(1, blink)) ** 2 * .96; eyes.forEach((e, i) => { const px = X * s.w + (i ? 1 : -1) * d * .521 * wide - d / 2, py = Y * s.h - d / 2; e.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${wide.toFixed(3)})`; e.style.clipPath = open < .99 ? `ellipse(50% ${(50 * open).toFixed(1)}% at 50% 50%)` : ''; lit[i].style.transform = `translate3d(${(-px).toFixed(1)}px,${(-py).toFixed(1)}px,0)`; }); }; });
  return { draw(dt) { for (const s of all) if (s.seen && (!still || s.fresh)) { s.fresh = false; s.step(dt); } } };
}

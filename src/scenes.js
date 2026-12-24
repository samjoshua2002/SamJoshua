// A small story inside the Safegrey picture: a king who ducks behind his wall.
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
  return { draw(dt) { for (const s of all) if (s.seen && (!still || s.fresh)) { s.fresh = false; s.step(dt); } } };
}

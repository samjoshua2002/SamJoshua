// The checkered ground behind the opponents. It follows a swipe a little later than the finger, and leans towards the mouse, so it seems to lie further back. Only transforms change.
export function scene(board, still) {
  const square = board.querySelector('i'), stage = board.parentElement; let goal = 0, at = 0, gx = 0, gy = 0, px = 0, py = 0, raf = 0, last = 0;
  /** It goes by two squares for each opponent, so it can start over halfway without a seam. */
  const paint = () => { const n = Math.round(at); board.style.transform = `translate3d(${(px * -16).toFixed(2)}px, ${(py * -12).toFixed(2)}px, 0) rotate(-14deg) translateX(calc(var(--s) * ${(2 * (n - at)).toFixed(4)}))`; square.style.opacity = Math.max(0, 1 - 2 * Math.abs(n - at)).toFixed(2); };
  const step = t => { const dt = Math.min(50, t - last || 16), k = 1 - Math.exp(-dt / 85), m = 1 - Math.exp(-dt / 160); last = t; at += (goal - at) * k; px += (gx - px) * m; py += (gy - py) * m; const done = Math.abs(goal - at) < .0006 && Math.abs(gx - px) + Math.abs(gy - py) < .003; if (done) { at = goal; px = gx; py = gy; } paint(); raf = done ? 0 : requestAnimationFrame(step); };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }, mouse = e => { if (e.pointerType !== 'mouse') return; const b = stage.getBoundingClientRect(); gx = (e.clientX - b.left) / b.width * 2 - 1; gy = (e.clientY - b.top) / b.height * 2 - 1; go(); }, out = () => { gx = gy = 0; go(); };
  if (!still) { stage.addEventListener('pointermove', mouse); stage.addEventListener('pointerleave', out); }
  return { /** `x` is which opponent is in front, with fractions on the way to the next. */ to(x) { goal = x; if (!still) go(); }, settle() { at = goal; if (!still) paint(); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}

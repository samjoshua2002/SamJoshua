// Our own lists to choose from. The page keeps its plain <select>, out of sight, as the place where the answer is stored; people only ever see this.
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.500 12.500 4.300 4.300 8.700-9.300"/></svg>', DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
const label = s => s.options[s.selectedIndex]?.text ?? '';
/** Puts a button in front of every select in `view`, and keeps its text right. `open(select, button)` shows the list. */
export function dress(view, open) {
  const all = [...view.querySelectorAll('select:not(.own-kept)')].map(s => { s.classList.add('own-kept'); s.hidden = true; s.tabIndex = -1; const b = document.createElement('button'); b.type = 'button'; b.className = 'own-pick'; b.setAttribute('aria-haspopup', 'listbox'); s.before(b); b.onclick = e => { e.stopPropagation(); e.preventDefault(); open(s, b); }; return [s, b]; });
  const paint = () => all.forEach(([s, b]) => { const t = label(s); if (b.said !== t) { b.said = t; b.innerHTML = `<span>${t}</span>${DOWN}`; b.setAttribute('aria-label', `${s.getAttribute('aria-label') ?? ''}: ${t}`); } }); paint(); view.addEventListener('input', () => queueMicrotask(paint)); view.addEventListener('click', () => queueMicrotask(paint)); return paint;
}
/** Whether the screen is laid out for a phone. The same rule as in play.css. */
export const small = () => matchMedia('(max-aspect-ratio: 9/10), (max-width: 699px) and (min-height: 480px)').matches;
/** The list itself: a sheet from the bottom on a phone, a small panel by the button on a bigger screen. */
export function sheet(s, b, el, done) {
  const d = document.createElement('div'), r = b.getBoundingClientRect(), tall = small(), tiles = ![...s.options].some(o => o.dataset.about); d.className = `cover own-cover${tall ? ' from-below' : ' by-it'}${tall && tiles ? ' in-tiles' : ''}`; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); const name = s.getAttribute('aria-label') ?? 'Choose';
  d.innerHTML = `<div class="cover-in">${tall ? '<i class="grip" aria-hidden="true"></i>' : ''}<h2>${name}</h2><div class="own-list" role="listbox" aria-label="${name}">${[...s.options].map((o, i) => `<button role="option" data-i="${i}" aria-selected="${i === s.selectedIndex}"><span>${o.text}</span>${o.dataset.about ? `<small>${o.dataset.about}</small>` : ''}${TICK}</button>`).join('')}</div></div>`;
  d.shut = () => { d.classList.add('off'); setTimeout(() => d.remove(), 200); b.focus({ preventScroll: true }); done(); };
  d.onclick = e => { const o = e.target.closest('[data-i]'); if (e.target === d) return d.shut(); if (!o) return; for (const x of d.querySelectorAll('[data-i]')) x.setAttribute('aria-selected', x === o); s.selectedIndex = +o.dataset.i; s.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(d.shut, 120); };
  el.append(d); if (!tall) { const box = d.firstChild, w = Math.max(280, r.width), h = box.offsetHeight; box.style.width = w + 'px'; box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px'; box.style.top = Math.max(12, Math.min(innerHeight - h - 12, r.bottom + 8)) + 'px'; } const on = d.querySelector('[aria-selected=true]'); const box = d.firstChild; if (on) box.scrollTop = on.offsetTop - box.clientHeight / 2 + on.offsetHeight / 2; if (tall) pullable(d); on?.focus({ preventScroll: true }); return d;
}
/** A sheet from the bottom goes away when it is pulled down, the way it does in every phone app. `by` is the part that can be pulled. */
export function pullable(d, by = d.firstChild) {
  const box = d.firstChild; let y = 0, t = 0, dy = 0, id = null, on = false;
  by.addEventListener('touchstart', e => { id = e.touches.length === 1 && by.scrollTop <= 0 ? e.touches[0].identifier : null; y = e.touches[0].clientY; t = Date.now(); dy = 0; on = false; }, { passive: true });
  by.addEventListener('touchmove', e => { const f = [...e.touches].find(x => x.identifier === id); if (!f) return; dy = f.clientY - y; if (!on && dy < 6) { if (dy < -6) id = null; return; } on = true; e.preventDefault(); box.style.transition = 'none'; box.style.transform = `translateY(${Math.max(0, dy)}px)`; }, { passive: false });
  const end = () => { if (!on) return; on = false; id = null; box.style.transition = 'transform .22s cubic-bezier(.2, .8, .3, 1)'; if (dy > 90 || dy / Math.max(1, Date.now() - t) > .5) { box.style.transform = 'translateY(105%)'; d.shut(); } else box.style.transform = ''; }; by.addEventListener('touchend', end); by.addEventListener('touchcancel', end);
}

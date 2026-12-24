// Our own lists to choose from. The page keeps its plain <select>, out of sight, as the place where the answer is stored; people only ever see this.
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.500 12.500 4.300 4.300 8.700-9.300"/></svg>', DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
const label = s => s.options[s.selectedIndex]?.text ?? '';
/** Puts a button in front of every select in `view`, and keeps its text right. `open(select, button)` shows the list. */
export function dress(view, open) {
  const all = [...view.querySelectorAll('select:not(.own-kept)')].map(s => { s.classList.add('own-kept'); s.hidden = true; s.tabIndex = -1; const b = document.createElement('button'); b.type = 'button'; b.className = 'own-pick'; b.setAttribute('aria-haspopup', 'listbox'); s.before(b); b.onclick = e => { e.stopPropagation(); e.preventDefault(); open(s, b); }; return [s, b]; });
  const paint = () => all.forEach(([s, b]) => { const t = label(s); if (b.said !== t) { b.said = t; b.innerHTML = `<span>${t}</span>${DOWN}`; b.setAttribute('aria-label', `${s.getAttribute('aria-label') ?? ''}: ${t}`); } }); paint(); view.addEventListener('input', () => queueMicrotask(paint)); view.addEventListener('click', () => queueMicrotask(paint)); return paint;
}
/** The list itself: a sheet from the bottom on a phone, a small panel by the button on a bigger screen. */
export function sheet(s, b, el, done) {
  const d = document.createElement('div'), r = b.getBoundingClientRect(), tall = innerWidth <= innerHeight * .9; d.className = `cover own-cover${tall ? '' : ' by-it'}`; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); const name = s.getAttribute('aria-label') ?? 'Choose';
  d.innerHTML = `<div class="cover-in"><h2>${name}</h2><div class="own-list" role="listbox" aria-label="${name}">${[...s.options].map((o, i) => `<button role="option" data-i="${i}" aria-selected="${i === s.selectedIndex}"><span>${o.text}</span>${o.dataset.about ? `<small>${o.dataset.about}</small>` : ''}${TICK}</button>`).join('')}</div></div>`;
  d.shut = () => { d.classList.add('off'); setTimeout(() => d.remove(), 200); b.focus({ preventScroll: true }); done(); };
  d.onclick = e => { const o = e.target.closest('[data-i]'); if (e.target === d) return d.shut(); if (!o) return; for (const x of d.querySelectorAll('[data-i]')) x.setAttribute('aria-selected', x === o); s.selectedIndex = +o.dataset.i; s.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(d.shut, 120); };
  el.append(d); if (!tall) { const box = d.firstChild, w = Math.max(280, r.width), h = box.offsetHeight; box.style.width = w + 'px'; box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px'; box.style.top = Math.max(12, Math.min(innerHeight - h - 12, r.bottom + 8)) + 'px'; } const on = d.querySelector('[aria-selected=true]'); on?.scrollIntoView({ block: 'center' }); on?.focus({ preventScroll: true }); return d;
}

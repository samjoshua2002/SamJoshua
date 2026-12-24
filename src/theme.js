// The two looks of the site: the original colours, and black and white. index.html sets the saved one before anything is drawn.
import { tone } from './tone.js';
const root = globalThis.document?.documentElement, told = [];
export const mono = () => root?.dataset.theme === 'mono';
/** Runs `fn` after every change of theme. */
export const onTheme = fn => told.push(fn);
/** A colour as the theme that is on shows it. */
export const shade = h => { if (!mono() || !/^#[\da-f]{6}$/i.test(h ?? '')) return h; const t = tone(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return `rgb(${t} ${t} ${t})`; };
/** The address of a piece's picture in the theme that is on. The part after # remembers which paint it stands for, so it can be turned back. */
export const skin = u => !mono() ? u.replace('/ending/mono-', '/ending/colour-').replace(/\/mono\/(\w+)-(?:white|black|wood)\.webp#(\w+)/, '/$1-$2.webp').replace('/mono/turn/', '/turn/').replace(/\/mono\/(\w\w\.svg)/, '/flat/$1')
  : u.includes('/mono/') ? u : u.replace('/ending/colour-', '/ending/mono-').replace(/\/pieces\/(\w+)-(amber|ivory|jade|umber)\.webp/, (_, k, p) => `/pieces/mono/${k}-${p === 'umber' ? 'black' : p === 'amber' ? 'wood' : 'white'}.webp#${p}`).replace('/pieces/turn/', '/pieces/mono/turn/').replace('/pieces/flat/', '/pieces/mono/');
/** The same for every piece already on the page. */
function repaint() {
  for (const el of document.querySelectorAll('img, image')) { const at = el.tagName === 'IMG' ? 'src' : 'href', was = el.getAttribute(at) ?? '', now = skin(was); if (now !== was) el.setAttribute(at, now); }
  for (const el of document.querySelectorAll('[style*="/pieces/"]')) el.style.backgroundImage = skin(el.style.backgroundImage);
}
/** Turns a finished drawing to greys, if that is the theme. */
export function grey(canvas) { if (!mono()) return canvas; const g = canvas.getContext('2d'), p = g.getImageData(0, 0, canvas.width, canvas.height), d = p.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = tone(d[i], d[i + 1], d[i + 2]); g.putImageData(p, 0, 0); return canvas; }

const label = b => { const t = mono() ? 'Switch to colour' : 'Switch to black and white'; b.setAttribute('aria-label', t); b.title = t; };
/** The new theme opens as a circle from the button that was pressed. */
export function themeButton(b, still) {
  label(b); b.onclick = () => {
    const turn = () => { if (mono()) delete root.dataset.theme; else root.dataset.theme = 'mono'; try { localStorage.setItem('theme', mono() ? 'mono' : 'colour'); } catch { /* private window: it lasts until the page is closed */ } document.querySelector('meta[name=theme-color]').content = mono() ? '#ffffff' : '#130b07'; repaint(); label(b); told.forEach(f => f()); };
    if (still || !document.startViewTransition) return turn();
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.classList.add('turning');
    const v = document.startViewTransition(turn); v.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 850, easing: 'cubic-bezier(.5, 0, .1, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {}); v.finished.finally(() => root.classList.remove('turning'));
  };
}

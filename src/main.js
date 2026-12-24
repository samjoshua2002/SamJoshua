import '@fontsource-variable/mona-sans/wdth.css';
import './style.css';
import { page } from './page.js';
import { SHAPES, HEART } from './shapes.js';
import { effects } from './fx.js';
import { scenes as stories } from './scenes.js';
import { puzzlePanel } from './play/puzzle.js';
import { pushes } from './ending.js';
import * as sound from './sound.js';
import * as music from './music.js';
import { mono, onTheme, skin, themeButton } from './theme.js';
import './mono.css';

document.getElementById('app').innerHTML = page();
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const canvas = $('#world'), below = $('#under'), bar = $('.bar'), score = $('.score'), title = $('.title');

// ------------------------------------------------ what moves, measured once so scrolling never has to ask the page for sizes
let W = 1, H = 1, gap = 16, scenes = [], moving = [], rising = [], growing = [], heads = [], says = [];
const place = el => { let y = 0, e = el; while (e) { y += e.offsetTop; e = e.offsetParent; } return y; }, claim = $$('.claim h2 span'), skies = $$('.ply', below), stages = Object.fromEntries($$('.scene').map(s => [s.id, $('.view', s)]));
function measure() {
  W = innerWidth; H = innerHeight; gap = Math.max(12, W * .018); scenes = $$('.scene').map(el => ({ id: el.id, el, top: place(el), h: el.offsetHeight }));
  moving = $$('main [data-move]').map(el => { const at = el.parentElement, d = el.dataset; return { el, top: place(at), h: at.offsetHeight, k: +d.move, x: +(d.slide ?? 0), was: '' }; });
  // panels come up at different speeds, tilted away, and lie flat once they can be read
  rising = still ? [] : $$('main .bento > .panel, .files > .file').map(el => { return { el, top: place(el), h: el.offsetHeight, k: .16 + .5 * ((el.offsetLeft + el.offsetWidth / 2) / W), was: '' }; });
  hbox = [place(hue), hue.offsetHeight]; growing = still ? [] : $$('main [data-grow]').map(el => { const at = el.closest('.panel, .file, section'); return { el, top: place(at), h: at.offsetHeight, k: +el.dataset.grow, was: '' }; });
  heads = still ? [] : $$('main .kinetic').map(el => { const top = place(el); return { el, top, h: el.offsetHeight, was: '' }; });
  marks = ['projects', 'work', 'skills', 'contact'].map(id => place(document.getElementById(id))); parallax(scrollY);
  for (const el of $$('canvas[data-fx]')) fxAt.set(el, { top: place(el), h: el.offsetHeight });
  says = $$('[data-in]').map(el => ({ el, id: el.closest('.scene').id, a: +el.dataset.in, b: +el.dataset.out, o: null }));
}
// the menu marks the section you are in; on a phone a pawn hops there
const tabs = $$('nav a'), walker = $('.walker'); let marks = [], here = -2;
function follow(y) {
  document.documentElement.classList.toggle('home', y > marks[3] - H * .35); const n = marks.findLastIndex(t => y + H * .5 >= t); if (n === here) return; const from = here; here = n; tabs.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); walker.classList.toggle('on', n >= 0); if (n < 0) return;
  const to = `translateX(${n * 100}%)`; walker.style.transform = to; if (from >= 0 && !still) walker.animate([{ transform: `translateX(${from * 100}%)`, easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: `translate(${(from + n) * 50}%, -26px)`, easing: 'cubic-bezier(.5, 0, .8, .4)' }, { transform: to }], 420);
}
/** The page itself scrolls like any page. Only the layers inside the drawings slide against each other, each along one straight line. */
function parallax(y) {
  if (still) return;
  for (const d of moving) { const c = d.top + d.h / 2 - y - H / 2; if (Math.abs(c) > H * .6 + d.h) continue; const t = `translate3d(${(c * d.x).toFixed(2)}px,${(c * d.k).toFixed(2)}px,0)`; if (t !== d.was) { d.was = t; d.el.style.transform = t; } }
  for (const d of rising) { const c = (d.top - y) / H; if (c > 1.5 || c < -1.5) continue; const q = clamp((c - .5) / .6), e = q * q, t = e ? `perspective(1400px) translate3d(0,${(e * d.k * H * .55).toFixed(1)}px,0) rotateX(${(-e * 17).toFixed(2)}deg)` : 'none'; if (t !== d.was) { d.was = t; d.el.style.transform = t; } }
  // the pieces in front come towards you: they grow from where they stand, so their feet never leave the ground
  for (const d of growing) { const c = (d.top + d.h / 2 - y - H / 2) / H; if (Math.abs(c) > .6 + d.h / H) continue; const t = (1 - clamp(c, -1, 1) * d.k).toFixed(4); if (t !== d.was) { d.was = t; d.el.style.scale = t; } }
  // the big headings open from narrow to wide as they rise
  for (const d of heads) { const c = (d.top + d.h - y) / H; if (c < -.1 || c > 1.3) continue; const t = (75 + 50 * (1 - smooth(.5, 1.02, c))).toFixed(1) + '%'; if (t !== d.was) { d.was = t; d.el.style.fontStretch = t; } }
}
// HueFont: a line crosses the black pieces and finds the colour in them; the pointer can move it too
const hue = $('.huefont .ranks'), found = $('.huefont .hues'), line = $('.huefont .seam'); let hx = .1, hover = null, hbox = [0, 1], hwas = '';
hue.closest('.panel').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = hue.getBoundingClientRect(); hover = clamp((e.clientX - r.left) / r.width, 0, 1); }, { passive: true }); hue.closest('.panel').addEventListener('pointerleave', () => { hover = null; });
function scan(y, dt) { const c = (hbox[0] - y) / H; if (!still && (c > 1.1 || c < -1.4)) return; const to = still ? .5 : hover ?? smooth(.62, -.12, c); hx += (to - hx) * (still ? 1 : 1 - Math.exp(-dt * 8)); const p = (hx * 100).toFixed(2); if (p === hwas) return; hwas = p; found.style.clipPath = `inset(-20% ${(100 - p).toFixed(2)}% -5% -20%)`; line.style.left = p + '%'; line.style.opacity = smooth(0, .03, hx) * smooth(1, .97, hx); }
const offCentre = el => { const t = fxAt.get(el); return t ? clamp((t.top + t.h / 2 - Y - H / 2) / H, -1, 1) : 0; }, fxAt = new Map(); let Y = 0;

// ------------------------------------------------ the 3D room, and how it turns into flat drawing
let world = null; const show = { id: null, under: null }, KNIGHT = SHAPES.knight[0], [HX, HY, HR] = HEART;
/** Where the knight stands: `e` 0 is so large that it fills the screen, 1 is its place in the drawing. x, y is its foot and k its size. */
function knight(e) {
  const tall = W / H < .9, s0 = Math.hypot(W, H) / 2 / HR * 1.12, s1 = Math.min((tall ? .46 : .80) * H, (tall ? .9 : .52) * W) / 256, k = s0 ** (1 - e) * s1 ** e, w = (1 / k - 1 / s0) / (1 / s1 - 1 / s0), x1 = (tall ? .54 : .775) * W + HX * s1, y1 = (tall ? .985 : .965) * H + HY * s1;
  return { x: W / 2 + (x1 - W / 2) * w - HX * k, y: H / 2 + (y1 - H / 2) * w - HY * k, k };
}
const outline = ({ x, y, k }) => `path("M${KNIGHT.map(p => (x + p[0] * k).toFixed(1) + ' ' + (y + p[1] * k).toFixed(1)).join('L')}Z")`;

// The same knight, baked from the 3D set at 21 angles in the drawing's colours. It takes over from the room, then turns with the scroll and the pointer.
const TURNS = 21, FACE = 10, horse = $('#horse'), pen = horse.getContext('2d'), turned = Array.from({ length: TURNS }, () => null); let aim = 0, gaze = 0, drawn = '';
const fetchTurns = () => { const order = [...turned.keys()].sort((a, b) => Math.abs(a - FACE) - Math.abs(b - FACE)); order.forEach(i => { const m = new Image(); m.src = skin(`/pieces/turn/${i}.webp`); const now = mono(); m.decode().then(() => { if (now !== mono()) return; turned[i] = m; drawn = ''; }, () => {}); }); };
onTheme(() => { if (world || root.classList.contains('flat')) fetchTurns(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = e.clientX / W * 2 - 1.2; }, { passive: true });
function rider(at, show, turn, dt) {
  if (show <= 0 || !turned[FACE]) { if (drawn) { drawn = ''; horse.style.visibility = 'hidden'; } return; }
  gaze += (aim - gaze) * Math.min(1, dt * 4); let i = Math.round(clamp(FACE + (still ? 0 : (turn + gaze * 4) * smooth(.8, 1, show)), 0, TURNS - 1)); while (!turned[i]) i += i > FACE ? -1 : 1; const m = turned[i], h = at.k * 260, w = h * m.width / m.height, key = [i, at.x | 0, at.y | 0, h | 0, show.toFixed(2), W, H].join(); if (key === drawn) return;
  const d = Math.min(devicePixelRatio || 1, 2), bw = Math.round(W * d), bh = Math.round(H * d); if (horse.width !== bw || horse.height !== bh) { horse.width = bw; horse.height = bh; } if (!drawn) horse.style.visibility = 'visible'; drawn = key;
  pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, W, H); pen.globalAlpha = show; pen.imageSmoothingQuality = 'high'; pen.drawImage(m, at.x - w / 2 - at.k * 4.3, at.y - h, w, h);
}
/** Which opening is on screen, and how far through it we are. The room's canvas sits inside that opening, so it comes and goes with the page. `slow` is the scroll with its jolts taken out. */
function openings(y, slow, dt) {
  let s = null; for (const q of scenes) { const from = q.top - y, end = q.top + q.h - H; if (from < H && y < end + H) s = { ...q, from, cover: clamp((y - end) / H), u: q.id === 'top' ? clamp(slow / end) : clamp((slow - q.top + H * .5) / (q.h - H * .5)) }; }
  if (!s) { if (show.id) { show.id = null; canvas.style.visibility = 'hidden'; rider(null, 0); } bar.classList.remove('on'); return null; }
  if (show.id !== s.id) { show.id = s.id; s.id === 'top' ? horse.before(canvas) : stages[s.id].prepend(canvas); canvas.style.visibility = 'visible'; }
  const flat = s.id === 'top' && s.u > .3; if (flat !== show.under) { show.under = flat; below.style.visibility = flat ? 'visible' : 'hidden'; }
  if (flat) {
    const q = still ? 1 : clamp((s.u - .3) / .3), e = q * q * q * (q * (q * 6 - 15) + 10), at = knight(e), show = still ? 1 : smooth(.88, .985, e); canvas.style.clipPath = outline(at); s.flat = 1 + smooth(.62, .88, e); s.hidden = show === 1 && !!turned[FACE]; canvas.style.visibility = s.hidden ? 'hidden' : 'visible'; rider(at, show, smooth(.62, 1, s.u) * 4, dt); const on = clamp((s.u - .5) / .5); skies.forEach((p, i) => { p.style.transform = `translate3d(${(-on * [0, 1.2, 3.4, 0][i]).toFixed(2)}%,${((1 - e) * (i ? 22 + i * 16 : -14) - (i ? 0 : on * 5)).toFixed(2)}%,0)`; });
    const n = still ? 99 : clamp((s.u - .58) / .3) * (claim.length + 2); claim.forEach((c, i) => { const o = (.16 + .84 * smooth(0, 2, n - i)).toFixed(2); if (c.style.opacity !== o) c.style.opacity = o; });
  } else { rider(null, 0); if (canvas.style.visibility !== 'visible') canvas.style.visibility = 'visible'; const k = still || s.id === 'top' ? 1 : smooth(-.75, .02, -s.from / H), e = gap * (1 - k); canvas.style.clipPath = e > .05 ? `inset(${e.toFixed(1)}px round ${(30 * Math.min(1, (1 - k) * 4)).toFixed(1)}px)` : ''; s.flat = s.id === 'top' && !still ? smooth(.17, .29, s.u) : 1 - smooth(.35, .95, k); } // the room turns into flat colour before the knight is cut out of it
  if (s.id === 'top') { const o = 1 - smooth(.05, .17, s.u); title.style.opacity = o; title.style.visibility = o ? 'visible' : 'hidden'; if (!still) title.style.transform = `translate3d(0,${(-s.u * H * .9).toFixed(1)}px,0) scale(${(1 + s.u * 1.1).toFixed(3)})`; }
  s.dim = 1; bar.classList.toggle('on', !flat && s.from < (innerWidth / H < .9 ? 40 : H * .3) && s.cover < .1); return s;
}
function captions(s) { for (const w of says) { const q = w.id === s?.id ? s.u : -1, o = q < 0 ? 0 : still ? +(q >= w.a - .03 && q <= w.b) : smooth(w.a - .035, w.a + .015, q) * (1 - smooth(w.b - .02, w.b + .03, q)); if (o !== w.o) { w.o = o; w.el.style.opacity = o; w.el.style.transform = still ? '' : `translate3d(0,${((q < w.a + .1 ? 1 : -1) * (1 - o) * 34).toFixed(1)}px,0)`; w.el.classList.toggle('on', o > .5); } } }

let last = performance.now(), slow = scrollY, lit = false; const wake = () => { lit = true; root.classList.add('lit'); };
function frame(t) {
  requestAnimationFrame(frame); if (document.documentElement.classList.contains('playing')) { last = t; return; } const real = t - last, dt = Math.min(.05, real / 1000), y = Y = scrollY; last = t; slow = still || Math.abs(y - slow) > H * 1.5 ? y : slow + (y - slow) * (1 - Math.exp(-dt * 12)); parallax(y); follow(y); scan(y, dt); fx?.draw(t / 1000, dt, offCentre); tales.draw(dt); const s = openings(y, slow, dt); captions(s);
  if (!s || !world || s.hidden) return; world.step(s.id, s.u, dt, real, s.dim, s.flat); if (world.awake && !lit) wake(); if (score.textContent !== world.score) score.textContent = world.score;
  if (world.won !== root.classList.contains('won')) { root.classList.toggle('won', world.won); $('.turn').textContent = world.won ? 'Checkmate' : 'One move left'; $('.told').textContent = world.won ? 'Twenty moves. The last one was yours.' : 'The king has nowhere to go. You finish it.'; }
}

// ------------------------------------------------ getting around
const goTo = (y, jump) => scrollTo({ top: y, behavior: still || jump ? 'instant' : 'smooth' }), at = (id, u) => { const s = scenes.find(s => s.id === id); return id === 'top' ? u * (s.h - H) : s.top - H * .5 + u * (s.h - H * .5); };
document.addEventListener('click', e => { const l = e.target.closest('a[href^="#"]'); if (!l) return; e.preventDefault(); const id = l.getAttribute('href').slice(1), el = document.getElementById(id), h = $('h1, h2', el) ?? el; goTo(id === 'top' ? 0 : place(el) - (el.matches('.panel') ? 90 : 0)); history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id); h.tabIndex = -1; h.focus({ preventScroll: true }); });
const finish = () => { if (!world || world.played) return; world.played = true; goTo(Math.max(scrollY, at('mate', .8))); };
$('.play').onclick = finish; $('.play').addEventListener('focus', () => { const s = scenes.find(s => s.id === 'mate'), u = (scrollY - s.top + H * .5) / (s.h - H * .5); if (u < .54 || u > .9) goTo(at('mate', .62)); });
$('#mate').addEventListener('click', e => { if (world?.overQueen(e)) finish(); }); $('#mate').addEventListener('pointermove', e => { if (world) { world.hot = world.overQueen(e); $('#mate').style.cursor = world.hot ? 'pointer' : ''; } }, { passive: true });
themeButton($('.theme'), still);
let auto = false; const speaker = $('.sound'); speaker.onclick = () => { const on = sound.toggle(); auto = false; try { localStorage.setItem('sam-joshua-sound', on ? 'on' : 'off'); } catch { /* not kept */ } speaker.setAttribute('aria-pressed', on); speaker.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); speaker.title = on ? 'Turn sound off' : 'Turn sound on'; music.follow(); document.dispatchEvent(new Event('soundchange')); }; music.build(() => speaker.click());

// the joystick opens the game. It is fetched the first time it is wanted, or a moment earlier when the pointer comes near.
/** The pieces can be heard in the game from the first move, unless the sound was turned off before. The song waits until someone asks for it. */
const kept = k => { try { return localStorage.getItem(k); } catch { return null; } }, pieces = () => { if (sound.on || kept('sam-joshua-sound') === 'off') return; sound.setMusic(false); sound.toggle(true); auto = true; music.follow(); document.dispatchEvent(new Event('soundchange')); }, hushed = () => { if (auto && sound.on && !sound.music) { sound.toggle(false); sound.setMusic(kept('sam-joshua-music') !== 'none'); } auto = false; music.follow(); };
/** Phones start with the short version of each project. */
const upright = matchMedia('(max-aspect-ratio: 9/10)'), short = () => document.querySelectorAll('.what').forEach(d => { d.open = !upright.matches; }); short(); upright.addEventListener('change', short);
const stick = $('.joystick'), fetchGame = () => import('./play/app.js'), openGame = (from = stick, first) => fetchGame().then(m => { if (navigator.userActivation?.hasBeenActive ?? true) pieces(); else addEventListener('pointerdown', pieces, { once: true }); m.open({ sound, music, still, from, first, speaker: () => { const was = auto; speaker.click(); if (was) sound.setMusic(kept('sam-joshua-music') !== 'none' && sound.on); }, closed: hushed }); }).catch(e => console.warn('The game could not be opened.', e)); stick.onclick = () => openGame(); stick.addEventListener('pointerenter', fetchGame, { once: true });
addEventListener('popstate', () => { if (location.hash.startsWith('#play')) openGame(); else if ($('#play')) fetchGame().then(m => m.close(true)); });
{ const p = new URLSearchParams(location.search); if (location.hash.startsWith('#play') || p.has('game') || (p.has('state') && (p.has('code') || p.has('error')))) openGame(); }

// the end of the page: a pawn starts a game, and the address can be copied
pushes($('.edge'), { sound, still, start: openGame }); $('.edge').addEventListener('pointerenter', fetchGame, { once: true });
const copyIt = $('.copy-it'); copyIt.onclick = async () => { const t = copyIt.textContent; try { await navigator.clipboard.writeText(copyIt.dataset.text); copyIt.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('.mail')); copyIt.textContent = 'Press copy on your keyboard'; } setTimeout(() => { copyIt.textContent = t; }, 1800); };

// skills: one file of the board is open at a time
const files = $$('.file'), openFile = f => files.forEach(x => { const on = x === f; x.classList.toggle('open', on); $('button', x).setAttribute('aria-expanded', on); });
files.forEach(f => { f.onclick = () => openFile(f); f.onpointerenter = e => { if (e.pointerType === 'mouse') openFile(f); }; $('button', f).onfocus = () => openFile(f); });
const fx = effects($$('canvas[data-fx]'), { still }); if (!fx) root.classList.add('no-fx'); const tales = stories({ still }); puzzlePanel($('.puzzle'), { sound, still });
// the example conversation plays once, when it is first seen
const talk = $('.talk'); if (!still) { talk.classList.add('wait'); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { talk.classList.remove('wait'); o.disconnect(); } }, { threshold: .5 }).observe(talk); }

// ------------------------------------------------ start: the page first, then the room
measure(); let wait; const again = () => { clearTimeout(wait); wait = setTimeout(() => { measure(); world?.resize(); }, 120); }; addEventListener('resize', again); new ResizeObserver(again).observe($('main')); document.fonts?.ready.then(measure);
if (location.hash.length > 1 && !location.hash.startsWith('#play')) { const el = document.getElementById(location.hash.slice(1)); if (el) requestAnimationFrame(() => goTo(place(el), true)); }
requestAnimationFrame(t => { last = t; frame(t); }); setTimeout(() => { if (!world) wake(); }, 3500); // a slow connection still gets the name
import('./world.js').then(m => m.makeWorld(canvas, { still })).then(w => { world = w; root.classList.add('ready'); fetchTurns(); if (import.meta.env.DEV) window.dev = Object.assign(w.dev, { world, at, sound, go: async (y, ms = 900) => { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, ms)); return Math.round(scrollY) + ' ' + show.id + ' q' + w.dev.quality.toFixed(2); } }); }).catch(e => { console.warn('The 3D room could not be shown, so the page goes on without it.', e); root.classList.add('flat', 'ready'); fetchTurns(); wake(); measure(); });

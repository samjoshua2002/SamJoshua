// The table: one game on screen, whoever you are playing. It shows the board, both players, the clocks and the moves, and afterwards goes through the game with you.
import { makeBoard, pieceUrl } from './board.js';
import { P, N, B, R, Q, LETTERS, inCheck, material, outcome, toUci, fromUci, san } from './rules.js';
import { ending, clockName, speed } from './match.js';
import { reply, judge, quit, LEVELS } from './engine.js';
import { badge, chance, comment, summary, through, KINDS } from './review.js';

const WORDS = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen'], HOUR = 36e5, wait = ms => new Promise(r => setTimeout(r, ms));
const two = n => String(n).padStart(2, '0'), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/** 5:00, then tenths when it gets tight, or days for a slow game. */
export function clock(ms) {
  if (ms === Infinity) return '';
  if (ms >= 24 * HOUR) { const h = Math.floor(ms / HOUR), d = Math.floor(h / 24); return `${d} ${d > 1 ? 'days' : 'day'}${h % 24 ? ` ${h % 24} h` : ''}`; }
  if (ms < 1e4) { const t = Math.ceil(ms / 100); return `0:0${Math.floor(t / 10)}.${t % 10}`.replace('0:010.0', '0:10'); }
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
const score = e => { const who = (e.mate ?? e.cp) > 0 ? 'White' : 'Black', a = Math.abs(e.cp ?? 0); return e.mate !== undefined ? (e.mate ? `${who} can force mate in ${Math.abs(e.mate)}` : 'Checkmate') : a < 30 ? 'The game is level' : `${who} is ${a < 100 ? 'a little better' : a < 250 ? 'better' : 'winning'}, by ${(a / 100).toFixed(1)}`; };

/**
 * g: { match, me (1, -1, or 2 when both sit here), foe: { kind: 'computer' | 'friend' | 'local', level }, names: [white, black], net }
 * ui: { sound, leave(), rematch(), fresh(), saved(g), done(g), note(text) }
 */
export function makeTable(host, g, ui) {
  const strip = c => `<div class="strip ${c}"><i class="side"></i><div class="who"><b></b><span class="taken"></span></div><div class="pocket" hidden></div><time hidden></time></div>`;
  host.innerHTML = `<div class="table"><div class="spot"><div class="worth" hidden><i></i><b></b></div></div>${strip('far')}<div class="log"><p class="word-of" role="status"></p><svg class="curve" viewBox="0 0 100 24" preserveAspectRatio="none" hidden aria-hidden="true"></svg><div class="sum" hidden></div><div class="line" tabindex="-1"></div></div><div class="acts"></div>${strip('near')}</div>`;
  const q = s => host.querySelector(s), told = q('.word-of'), line = q('.line'), acts = q('.acts'), curve = q('.curve'), sum = q('.sum'), worth = q('.worth'), strips = { far: q('.far'), near: q('.near') };
  const board = makeBoard(q('.spot'), { label: 'Chess board. Arrow keys move the cursor, Enter picks up and puts down.', onMove: m => mine(m), onPocket: p => pockets(p), onPre: () => {} });
  let at = g.match.ply, turn = 0, flip = g.me === -1, asking = null, review = null, marks = [], whole = false, low = false, closed = false, news = '', bubble = {};
  board.flip(flip);

  const pos = () => at ? g.match.line[at - 1].pos : g.match.first, live = () => at === g.match.ply, sideOf = where => (where === 'near') !== flip ? 1 : -1;
  const other = () => g.me === 2 ? null : g.names[g.me > 0 ? 1 : 0], thinking = () => g.foe.kind === 'computer' && !g.match.result && g.match.turn !== g.me;

  // ------------------------------------------------ drawing
  function show(jump) {
    const m = at ? g.match.line[at - 1].m : null, mark = review && at ? marks[at] : null, best = mark ? comment(g.match, review, marks, at).better : null;
    board.set(pos(), { last: m ? [m.drop ? m.to : m.from, m.to] : null, side: live() && !g.match.result ? g.me : 0, premoves: live() && g.me !== 2, jump, arrows: best && !best.drop ? [[best.from, best.to]] : [], badge: mark ? { s: m.to, html: badge(mark.kind, KINDS[mark.kind].name) } : null });
    for (const b of line.querySelectorAll('button')) { const on = +b.dataset.at === at; b.classList.toggle('here', on); if (on) { const t = b.offsetTop - line.offsetTop; if (t < line.scrollTop || t > line.scrollTop + line.clientHeight - 34) line.scrollTop = t - line.clientHeight / 2; const l = b.offsetLeft - line.offsetLeft; if (line.scrollWidth > line.clientWidth + 4) line.scrollLeft = l - line.clientWidth / 2; } }
    people(); pockets(0); gauge(); words();
  }
  function people() {
    const b = pos().b, first = g.match.first.b, have = new Map(); for (const p of b) have.set(p, (have.get(p) ?? 0) + 1); const lost = side => [Q, R, B, N, P].flatMap(p => Array(Math.max(0, first.filter(x => x === p * side).length - (have.get(p * side) ?? 0))).fill(p * side)), plain = !pos().pocket && g.match.variant !== 'horde', up = material(b);
    for (const w of ['far', 'near']) {
      const s = sideOf(w), el = strips[w], ahead = up * s, now = !g.match.result && g.match.turn === s; el.querySelector('.side').className = `side ${s > 0 ? 'pale' : 'deep'}`; el.querySelector('b').textContent = g.names[s > 0 ? 0 : 1]; el.classList.toggle('now', now); el.classList.toggle('away', g.here ? !g.here[s > 0 ? 0 : 1] : false);
      const checks = pos().variant === 'threeCheck' ? `<em>${pos().checks[s > 0 ? 0 : 1]} of 3 checks</em>` : ''; el.querySelector('.taken').innerHTML = bubble[s] ? `<em>${esc(bubble[s])}</em>` : checks || (plain ? lost(-s).map(p => `<img src="${pieceUrl(p)}" alt="">`).join('') + (ahead > 0 && pos().variant !== 'antichess' ? `<em>+${ahead}</em>` : '') : '');
    }
    tick();
  }
  function pockets(held) {
    for (const w of ['far', 'near']) {
      const s = sideOf(w), el = strips[w].querySelector('.pocket'), mineToo = g.me === 2 ? g.match.turn === s : g.me === s; el.hidden = !pos().pocket; if (!pos().pocket) continue; const have = pos().pocket[s > 0 ? 0 : 1];
      el.innerHTML = [P, N, B, R, Q].map(p => `<button data-p="${p}"${have[p] && mineToo && live() && !g.match.result ? '' : ' disabled'} class="${held === p && mineToo ? 'held' : ''}" aria-label="Drop a ${WORDS[p]}, ${have[p]} left"><img src="${pieceUrl(p * s)}" alt=""><span>${have[p] || ''}</span></button>`).join('');
    }
  }
  function moves() {
    const l = g.match.line, black = g.match.first.turn < 0 ? 1 : 0, cell = i => { const x = l[i], k = review && marks[i + 1]?.kind; return x ? `<button data-at="${i + 1}">${esc(x.san)}${k ? badge(k, KINDS[k].name) : ''}</button>` : '<span></span>'; }; let h = '';
    for (let i = -black; i < l.length; i += 2) h += `<div><span>${(i + black) / 2 + 1}.</span>${i < 0 ? '<span></span>' : cell(i)}${cell(i + 1)}</div>`; line.innerHTML = h;
  }
  function gauge() {
    const full = !!review && whole && live(); sum.hidden = !full; line.hidden = full; host.firstChild.classList.toggle('whole', full);
    worth.hidden = !review; host.firstChild.classList.toggle('looking', !!review); if (!review) return; const e = review[at], w = chance(e); worth.firstChild.style.transform = `scaleY(${(.5 + w / 2).toFixed(3)})`; worth.classList.toggle('turned', flip); worth.lastChild.textContent = !e ? '' : e.mate !== undefined ? (e.mate ? 'M' + Math.abs(e.mate) : '#') : Math.abs(e.cp / 100).toFixed(1); worth.lastChild.className = (w >= 0) !== flip ? 'low' : 'high';
    const n = g.match.ply || 1, pts = review.map((x, i) => x && [i / n * 100, 12 - chance(x) * 11.4]).filter(Boolean); curve.hidden = false; curve.innerHTML = `<rect width="100" height="24"/><path class="fill" d="M0 24L${pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}L${pts.at(-1)?.[0] ?? 0} 24Z"/><path class="mid" d="M0 12H100"/><path class="at" d="M${(at / n * 100).toFixed(2)} 0V24"/>`;
  }
  /** One plain sentence about what is going on, and the buttons that make sense now. */
  function words() {
    const m = g.match, r = m.result, mover = m.turn > 0 ? 'White' : 'Black'; let t = '';
    if (review && !live()) { const e = review[at], c = comment(m, review, marks, at).text; t = e ? `${c ? c + ' ' : ''}${score(e)}.` : 'Thinking about this position.'; }
    else if (r) t = r.winner && g.me !== 2 ? `${r.winner === g.me ? 'You won' : 'You lost'}. ${ending(r)}.` : `${r.winner ? `${r.winner > 0 ? 'White' : 'Black'} won` : 'Draw'}. ${ending(r)}.`;
    else if (!live()) t = 'Looking back at an earlier move.'; else if (news) t = news;
    else if (m.offer && m.offer !== g.me && g.me !== 2) t = `${other()} offers a draw.`; else if (m.ask && m.ask !== g.me && g.me !== 2) t = `${other()} asks to take the last move back.`;
    else if (g.waiting) t = g.waiting; else if (g.me === 2) t = `${mover} to move${inCheck(m.pos) ? ', in check' : ''}.`; else if (m.turn === g.me) t = inCheck(m.pos) ? 'You are in check.' : m.ply < 2 && m.time && !m.time.days ? 'Your move. The clock starts after the first moves.' : 'Your move.'; else t = g.foe.kind === 'computer' ? 'The computer is thinking.' : `${other()} is thinking.`;
    if (told.textContent !== t) told.textContent = t; told.classList.toggle('big', !!r && live()); buttons();
  }
  function buttons() {
    const m = g.match, b = (k, t, main) => `<button data-do="${k}"${main ? ' class="main"' : ''}>${t}</button>`, mine_ = g.me !== 2, friend = g.foe.kind === 'friend'; let h;
    if (asking) h = b('yes', asking.yes, true) + b('no', 'No');
    else if (m.result) h = (g.old || (review && !live()) ? '' : b('rematch', friend ? (g.wants === g.me ? 'Waiting for a yes' : g.wants ? 'Accept the rematch' : 'Rematch') : 'Play again', !review)) + (review ? whole ? live() ? b('walk', 'Step through it', true) : b('last', 'Summary', true) : '' : b('review', 'Review the game', !!g.old)) + b('copy', 'Copy the moves') + b('fresh', 'New game');
    else if (!live()) h = b('live', 'Back to the game', true);
    else if (friend && m.offer === -g.me) h = b('draw', 'Accept', true) + b('nodraw', 'Play on'); else if (friend && m.ask === -g.me) h = b('back', 'Let them', true) + b('noback', 'No');
    else h = (friend ? (m.ply && m.ask !== g.me ? b('back', 'Ask to take back') : '') : m.ply ? b('back', 'Take back') : '') + (m.claimable && (!mine_ || m.turn === g.me) ? b('claim', 'Claim a draw') : m.ply > 1 ? (m.offer === g.me ? '' : b('draw', mine_ ? 'Offer a draw' : 'Agree a draw')) : '') + b('resign', m.ply < 2 ? 'Call it off' : 'Resign') + (friend ? b('hello', 'Say hello') : '');
    h += '<span class="steps">' + [['first', 'First position', 'm17 6-6 6 6 6M7 6v12'], ['prev', 'One move back', 'm15 6-6 6 6 6'], ['next', 'One move forward', 'm9 6 6 6-6 6'], ['last', 'Latest position', 'm7 6 6 6-6 6M17 6v12'], ['flip', 'Turn the board', 'M7 4v15m0 0-3-3m3 3 3-3M17 20V5m0 0-3 3m3-3 3 3']].map(([k, t, d]) => `<button data-do="${k}" aria-label="${t}" title="${t}"${(k === 'first' || k === 'prev') && !at || (k === 'next' || k === 'last') && live() ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join('') + '</span>';
    if (acts.was !== h) { const had = acts.contains(document.activeElement) ? document.activeElement.dataset.do : null; acts.was = h; acts.innerHTML = h; if (had) (acts.querySelector(`[data-do=${had}]:not([disabled])`) ?? acts.querySelector('button:not([disabled])'))?.focus({ preventScroll: true }); }
  }
  function tick() {
    const m = g.match, now = Date.now(); if (g.foe.kind !== 'friend') { if (m.flag(now)) return finish(); } else if (m.running && m.left(m.turn, now) <= 0 && !g.flagged) { g.flagged = true; g.net?.send('flag'); }
    for (const w of ['far', 'near']) { const s = sideOf(w), t = strips[w].querySelector('time'), past = !live() && at ? m.line[at - 1].left[s > 0 ? 0 : 1] : null; t.hidden = !m.time; if (!m.time) continue; const ms = past ?? m.left(s, now), x = clock(ms); if (t.textContent !== x) t.textContent = x; t.classList.toggle('short', ms < Math.min(3e4, m.full * .1)); if (s === g.me && m.turn === s && m.running && ms < 1e4 && !m.time.days && !low) { low = true; ui.sound.play('low'); } }
  }
  const timer = setInterval(tick, 100);

  // ------------------------------------------------ playing
  const hear = i => { const q = i.pos, was = i.m; if (g.match.result?.how === 'checkmate') ui.sound.mate(); else ui.sound.play(inCheck(q) ? 'check' : /x/.test(i.san) || was.promo ? 'aside' : 'down'); };
  function mine(m) { if (!live() || g.match.result) return; const uci = toUci(m, g.match.pos), i = g.match.move(uci); if (!i) { if (g.match.result) finish(); return show(); } if (g.foe.kind === 'friend') g.net.send('move', { uci, ply: g.match.ply - 1 }); after(i); }
  function after(i) { at = g.match.ply; asking = null; news = ''; review = null; whole = false; g.flagged = false; hear(i); moves(); show(); if (g.match.result) return finish(); ui.saved(g); if (thinking()) think(); else { const p = g.me === 2 ? null : board.takePre(); if (p) mine(p); } }
  async function think() {
    const my = ++turn, m = g.match, began = performance.now(); let r; try { r = await reply({ variant: m.variant, fen: m.fen, line: m.line.map(l => l.uci), level: g.foe.level, left: m.left(m.turn) }); } catch { r = {}; }
    const rest = Math.min(620, m.time && !m.time.days ? m.left(m.turn) / 40 : 620) - (performance.now() - began); if (rest > 0) await wait(rest); if (closed || my !== turn || g.match.result) return; const i = g.match.move(r.uci); if (i) after(i); else if (g.match.result) finish(); else { news = 'The computer stopped answering. Take a move back to wake it up.'; words(); }
  }
  function finish() { turn++; asking = null; news = ''; board.clearPre(); if (at >= g.match.ply - 1) at = g.match.ply; if (!g.counted) { g.counted = true; if (g.match.result.how !== 'checkmate') ui.sound.play('down'); ui.done(g); } moves(); show(); }
  async function look() {
    if (review) return; const my = ++turn, m = g.match; review = Array(m.ply + 1).fill(null); marks = []; whole = false; at = m.ply; gauge(); words();
    const r = await through(m, (i, e, k) => { review[i] = e[i]; marks[i] = k[i]; news = ''; if (i === at || i === m.ply || i % 4 === 0) { gauge(); moves(); } if (i < m.ply) told.textContent = `Looking at move ${Math.floor(i / 2) + 1} of ${Math.ceil(m.ply / 2)}.`; }, () => !closed && my === turn && !!review); if (!r) return; ui.reviewed?.(g, marks); if (g.at !== undefined) { at = g.at; g.at = undefined; }
    whole = true; sum.innerHTML = summary(m, marks, g.names); moves(); show();
  }
  const go = n => { const v = Math.max(0, Math.min(g.match.ply, n)); if (v === at) return; at = v; show(Math.abs(v - at) > 1); };
  const ask = (yes, then) => { asking = { yes, then }; words(); acts.querySelector('.main')?.focus({ preventScroll: true }); }, over = (w, how) => { g.match.end(w, how); finish(); };
  const DO = {
    first: () => go(0), prev: () => go(at - 1), next: () => go(at + 1), last: () => go(g.match.ply), live: () => go(g.match.ply), flip: () => { flip = !flip; board.flip(flip); show(true); }, yes: () => { const a = asking; asking = null; a?.then(); words(); }, no: () => { asking = null; words(); },
    resign: () => ask(g.match.ply < 2 ? 'Yes, call it off' : 'Yes, resign', () => { if (g.foe.kind === 'friend') return g.net.send('resign'); g.match.ply < 2 ? over(0, 'aborted') : over(-(g.me === 2 ? g.match.turn : g.me), 'resign'); }),
    back() { const m = g.match; if (g.foe.kind === 'friend') return g.net.send('back', { yes: true }); turn++; quit(); const n = g.me === 2 || m.turn !== g.me ? 1 : Math.min(2, m.ply); if (m.back(n)) { at = m.ply; news = ''; board.clearPre(); moves(); show(); ui.saved(g); if (thinking()) think(); } }, noback: () => g.net.send('back', { yes: false }),
    async draw() { const m = g.match; if (g.foe.kind === 'friend') return g.net.send('draw', { yes: true }); if (g.me === 2) return ask('Yes, a draw', () => over(0, 'agreed')); const my = turn; news = 'The computer is considering it.'; words(); const e = await judge({ variant: m.variant, fen: m.fen, line: m.line.map(l => l.uci), depth: 12, ms: 300 }); if (closed || my !== turn || m.result) return; if (m.ply >= 40 && e.cp !== undefined && Math.abs(e.cp) < 45) over(0, 'agreed'); else { news = 'The computer wants to play on.'; words(); } }, nodraw: () => g.net.send('draw', { yes: false }),
    claim: () => g.foe.kind === 'friend' ? g.net.send('claim') : g.match.claimDraw() && finish(), review: look, walk: () => go(1), rematch: () => g.foe.kind === 'friend' ? g.net.send('rematch') : ui.rematch(g), fresh: () => ui.fresh(g),
    async copy() { const t = g.match.pgn({ white: g.names[0], black: g.names[1], site: location.host }); try { await navigator.clipboard.writeText(t); ui.note('The moves are copied.'); } catch { ui.note('Your browser did not allow copying.'); } },
    hello() { acts.was = ''; acts.innerHTML = ['Hello!', 'Good luck.', 'Nice move.', 'Well played.', 'Thank you.', 'Back in a minute.'].map((t, i) => `<button data-say="${i}">${t}</button>`).join(''); acts.querySelector('button').focus({ preventScroll: true }); },
  };
  acts.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.say) { g.net.send('hello', { i: +b.dataset.say }); return buttons(); } DO[b.dataset.do]?.(); });
  line.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.at); }); curve.addEventListener('click', e => { const r = curve.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * g.match.ply)); });
  for (const w of ['far', 'near']) strips[w].addEventListener('click', e => { const b = e.target.closest('.pocket button'); if (b) board.pocket(+b.dataset.p); });

  g.counted = !!g.match.result; moves(); show(true); if (thinking()) think(); if (g.at !== undefined && g.match.result) look();
  return {
    board, game: g, do: k => DO[k]?.(), say: (side, text) => { bubble[side] = text; people(); setTimeout(() => { if (bubble[side] === text) { bubble[side] = null; if (!closed) people(); } }, 5000); },
    /** The server says how the game stands. */
    sync(kind, item) { const was = at === g.match.ply - (item ? 1 : 0) || at > g.match.ply; if (item) { g.flagged = false; if (was) return after(item); moves(); show(); return; } if (was || g.match.result) at = g.match.ply; asking = null; if (g.match.result) finish(); else { g.counted = false; review = null; moves(); show(); const p = g.match.turn === g.me ? board.takePre() : null; if (p) mine(p); } },
    refresh: () => { people(); words(); }, tell: t => { news = t; words(); }, focus: () => board.el.focus({ preventScroll: true }),
    close() { closed = true; turn++; clearInterval(timer); quit(); if (!g.match.result) ui.saved(g); },
  };
}
export { LEVELS, clockName, speed, LETTERS };

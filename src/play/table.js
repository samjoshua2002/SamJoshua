// The table: one game on screen, whoever you are playing. It shows the board, both players, the clocks and the moves, and afterwards goes through the game with you.
import { makeBoard, pieceUrl } from './board.js';
import { VARIANTS, P, N, B, R, Q, LETTERS, inCheck, material, outcome, toUci, fromUci, san } from './rules.js';
import { ending, clockName, speed } from './match.js';
import { reply, judge, quit, LEVELS } from './engine.js';
import { BOTS, line as words_, lesson } from './bots.js';
import { small as phone } from './pick.js';
import { openingOf } from './openings.js';
import { avatarGround, figure } from './look.js';
import { sign } from './signs.js';
import { actor, cutIn, touchable } from './alive.js';
import { watch } from './notice.js';
import { WORTH } from './worth.js';
import { place, strike, titleOf } from './power.js';
import { CHAT, SAY, TOUCH } from './lines.js';
import { face, ground } from './faces.js';
import { ask as askThem, coach as askCoach } from './net.js';
import { buzz, hold, soft } from '../touch.js';
import { badge, chance, comment, grade, summary, through, KINDS } from './review.js';

/** The pictures on the buttons under the board. */
const PIC = { coach: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.500 12 5l9 4.500-9 4.500zM7 11.800V16c2.800 2.300 7.200 2.300 10 0v-4.200M21 9.500V15"/></svg>', hint: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.500c0-2.500-3-3.700-3-7.500a6 6 0 0 1 12 0c0 3.800-3 5-3 7.500zM9.800 20.800h4.400"/></svg>', talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 5h13A1.800 1.800 0 0 1 20.300 6.800v8.400a1.800 1.800 0 0 1-1.800 1.800H11l-4.500 3.500V17h-1a1.800 1.800 0 0 1-1.800-1.800V6.800A1.800 1.800 0 0 1 5.500 5zM8.500 11h.01M12 11h.01M15.500 11h.01"/></svg>', back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5 5 0 0 1 0 10h-3.500"/></svg>', draw: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.500 7.500 4v7M17.500 5l-11 14.500M14 15.200a2.600 2.600 0 1 1 4.700 1.500L14 21h5.500"/></svg>', resign: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 .8c4.500-2.300 7.500 2.300 12.500 0v9c-5 2.300-8-2.300-12.500 0"/></svg>', hello: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 5h13A1.800 1.800 0 0 1 20.300 6.800v8.400a1.800 1.800 0 0 1-1.800 1.800H11l-4.500 3.500V17h-1a1.800 1.800 0 0 1-1.800-1.800V6.800A1.800 1.800 0 0 1 5.500 5zM8.500 11h.01M12 11h.01M15.500 11h.01"/></svg>' };

const WORDS = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], HOUR = 36e5, wait = ms => new Promise(r => setTimeout(r, ms));
const GOOD = ['brilliant', 'great'], BAD = ['mistake', 'miss', 'blunder'];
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
const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v15m0 0-3-3m3 3 3-3M17 20V5m0 0-3 3m3-3 3 3"/></svg>';
export function makeTable(host, g, ui) {
  const strip = c => `<div class="strip ${c}"><i class="mug" hidden><img alt=""></i><i class="side"></i><div class="who"><b></b><span class="taken"></span></div><div class="pocket" hidden></div><time hidden></time></div>`;
  host.innerHTML = `<div class="table"><div class="spot"><div class="worth" hidden><i></i><b></b></div></div>${strip('far')}<div class="log"><div class="tell"><button class="mug tutor" hidden aria-label="Who is talking"></button><p class="word-of" role="status"></p><button class="quiet" hidden aria-label="Stop the talking" title="Stop the talking"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h10.500A1.800 1.800 0 0 1 20.300 6.800v8.400c0 .5-.2 1-.6 1.300M15 17h-4l-4.500 3.500V17h-1a1.800 1.800 0 0 1-1.800-1.800V6.800M3.500 3.500l17 17"/></svg></button><button class="want" hidden></button></div><svg class="curve" viewBox="0 0 100 24" preserveAspectRatio="none" hidden aria-hidden="true"></svg><div class="sum" hidden></div><div class="line" tabindex="-1"></div></div><div class="acts"></div>${strip('near')}</div>`;
  const q = s => host.querySelector(s), told = q('.word-of'), tutor = q('.tutor'), want = q('.want'), quiet = q('.quiet'), line = q('.line'), acts = q('.acts'), curve = q('.curve'), sum = q('.sum'), worth = q('.worth'), strips = { far: q('.far'), near: q('.near') };
  const board = makeBoard(q('.spot'), { label: 'Chess board. Arrow keys move the cursor, Enter picks up and puts down.', onMove: m => mine(m), onPocket: p => pockets(p), onPre: () => {} });
  let at = g.match.ply, turn = 0, flip = g.me === -1, asking = null, review = null, marks = [], whole = false, low = false, closed = false, news = '', bubble = {}, mood = null, last = '', quietFor = 0, lev = [], got = [], remark = null, sinceTold = 0, typing = false, voice = 0, act = null, saying = false, tip = null, pokes = 0, lastAt = Date.now(), idled = 0, wasCoached = g.coached ?? 0; const duo = g.foe.kind === 'local' && g.me === 2, bot = g.foe.kind === 'computer' ? BOTS[g.foe.level] : null, botName = bot?.name ?? 'The computer'; const eyes = bot && watch(bot.name, String(g.names[g.me === 1 ? 0 : 1]).split(' ')[0], ui.past?.() ?? []);
  board.flip(flip);

  const friend = g.foe.kind === 'friend', pos = () => at ? g.match.line[at - 1].pos : g.match.first, live = () => at === g.match.ply, sideOf = where => (where === 'near') !== flip ? 1 : -1;
  const other = () => g.me === 2 ? null : g.names[g.me > 0 ? 1 : 0], thinking = () => g.foe.kind === 'computer' && !g.match.result && g.match.turn !== g.me;

  // ------------------------------------------------ the coach, and a badge on every move
  const pick = l => l?.[Math.floor(Math.random() * l.length)] ?? '';
  const paintFace = (el, name) => { const u = face(name); let im = el.firstChild; if (im?.tagName !== 'IMG') { el.innerHTML = '<img alt="">'; el.dataset.k = ''; im = el.firstChild; } if (im.getAttribute('src') !== u) im.src = u; el.style.background = ground(name); };
  /** The players themselves, moving. Mostly they breathe and blink; what happens on the board shows on their faces. */
  const figs = {}, sit = (w, name) => { const el = strips[w].querySelector('.mug'), k = figure(name); if (el.dataset.k === k && figs[w]) return; figs[w]?.stop(); el.dataset.k = k; el.style.background = avatarGround(name); figs[w] = actor(el, k); };
  const feels = (side, m, ms) => { if (g.me === 2) return; const w = sideOf('near') === side ? 'near' : 'far'; if (figs[w] && strips[w].querySelector('.mug').dataset.k) figs[w].mood(m, ms); if (friend && side === -g.me && !coach()) act?.mood(m, ms); };
  /** Without the coaches a friend game shows only the badges that praise, so nobody is told about a slip while it can still be used. */
  const PRAISE = ['brilliant', 'great', 'best', 'book'], praised = () => (friend && g.coached !== 2 || duo) && !g.old, seal = n => { const k = got[n]; return k && (!praised() || PRAISE.includes(k.kind)) ? k : null; }, judged = () => fair() || (praised() && !review);
  /** A word that jumps up from the square where it happened. */
  function pop(s, to) { const flat = board.state.flip, x = flat ? 7 - to % 8 : to % 8, y = flat ? to >> 3 : 7 - (to >> 3), d = document.createElement('div'); q('.pop-of')?.remove(); d.className = `pop-of is-${s.key}${s.big ? ' big' : ''}`; d.setAttribute('aria-hidden', 'true'); d.style.cssText = `--x:${Math.max(14, Math.min(86, x * 12.5 + 6.25))}%;--y:${y * 12.5}%;--sx:${x * 12.5}%`; d.classList.toggle('under', !y); d.innerHTML = `<i></i><b>${s.word}</b>`; q('.spot').append(d); setTimeout(() => d.remove(), s.big ? 1900 : 1500); }
  function feel(i) {
    const before = g.match.line[g.match.ply - 2]?.pos ?? g.match.first, s = sign(before, i, g.match.result), side = before.turn, won = i.m.rook >= 0 || i.m.drop ? 0 : Math.abs(before.b[i.m.to]); if ((s && s.key !== 'castle') || WORTH[won] > 2) strike(q('.spot'), figure(g.names[side > 0 ? 0 : 1]), i.m.drop ? -1 : i.m.from, i.m.to, board.state.flip, !!s?.big); if (!s) return; let told_ = false; feels(side, s.mood, s.key === 'mate' ? 5000 : 2200); feels(-side, s.other, s.key === 'mate' ? 5000 : 2200);
    // a strip across the board for the serious moves, but never in the way of a very fast game
    const fast = g.match.time && !g.match.time.days && g.match.time.base < 180; if (s.big && (friend ? !fast || s.key === 'mate' : bot && s.key === 'mate' && side === g.me)) { if (s.key === 'mate') cutAt = 0; told_ = cut(s.word, s.mood === 'menace' || (s.key === 'mate' && side !== g.me) ? 'menace' : 'joy', figure(g.names[side > 0 ? 0 : 1])); } if (!told_) pop(s, i.m.to);
  }
  /** Badges and coaching hint at how good a position is. Against a friend they are there only when both said yes, and two people at one screen play without anyone looking on. */
  const fair = () => !g.old && !duo && (g.foe.kind !== 'friend' || g.coached === 2), coach = () => !duo && (fair() || (review && whole)) ? ui.coach() : null, mineToo = n => g.me === 2 || g.match.line[n - 1]?.pos.turn === -g.me;
  /** The engine's view after move n, asked for once and kept. */
  const view = n => lev[n] ??= (async () => { const m = g.match, r = n === m.ply && m.result ? m.result : null; return r && !['resign', 'time', 'agreed', 'aborted'].includes(r.how) ? (r.winner ? { mate: 0, won: r.winner } : { cp: 0 }) : judge({ variant: m.variant, fen: m.fen, line: m.line.slice(0, n).map(l => l.uci), depth: 16, ms: mineToo(n) ? 300 : 600, lines: 2 }); })();
  /** Says something the way a person would: a pause to think, dots while they type, then the words. Small talk waits its turn or is dropped; what matters goes first. */
  function speak(text, { n, mood = '', urgent = false, lead = 800 } = {}) {
    if (!text || !ui.coach() || closed) return false; if (!urgent && (typing || (remark?.until ?? 0) - Date.now() > 1500)) return false; clearTimeout(voice); const held = urgent ? 0 : Math.max(0, (remark?.until ?? 0) - Date.now()), gone = () => closed || !coach();
    typing = false; voice = setTimeout(() => {
      if (gone()) return; typing = true; news = ''; words(); voice = setTimeout(() => { typing = false; if (gone()) return; const ms = Math.min(4200, text.length * 48); remark = { n: n ?? g.match.ply, text, until: Date.now() + ms + 1500 + text.length * 26, fresh: true }; act?.talk(ms * .92); if (mood === 'habit') act?.habit(); else if (mood) act?.mood(mood, Math.max(1700, ms * .7)); words(); }, 420 + Math.min(1900, text.length * 19) * (.8 + Math.random() * .4));
    }, held + lead); return true;
  }
  /** Judges a move that was just made, puts its badge on the board and lets the coach speak. */
  async function rate(n) {
    const item = g.match.line[n - 1]; let e; try { e = [await view(n - 1), await view(n)]; } catch { return; } if (closed || g.match.line[n - 1] !== item) return; const evals = Array(n + 1).fill(null); evals[n - 1] = e[0]; evals[n] = e[1]; const k = grade(g.match, evals, n, got[n - 2]); if (!k) return; got[n] = k; moves(); if (!review) show(); if (GOOD.includes(k.kind)) { buzz('take'); if (friend) feels(-item.pos.turn, 'joy', 2400); }
    const loud = !['best', 'excellent', 'good', 'book'].includes(k.kind); if (!coach() || !(loud || ++sinceTold > 1)) return; sinceTold = 0; explain(n, evals, k, loud);
  }
  /** One or two sentences about a move: Azure's when it answers, a plain one when it does not. */
  async function explain(n, evals, k, loud) {
    const m = g.match, item = m.line[n - 1], who = ui.coach(), a = evals[n - 1], b = evals[n], small = e => e && (e.mate !== undefined ? { mate: e.mate } : { cp: e.cp }), ks = []; ks[n] = k; let text;
    try { text = (await askCoach({ coach: who, ...(bot && { rival: true }), variant: m.variant, ...(m.variant === 'chess960' && { fen: m.fen }), line: m.line.slice(0, n).map(l => l.uci), kind: k.kind, best: a?.best ?? '', reply: b?.best ?? '', was: small(a), is: small(b) })).text; } catch { const c = CHAT[who], plain = comment(m, evals, ks, n).text; text = c && GOOD.includes(k.kind) ? pick(c.good) : c && BAD.includes(k.kind) ? `${pick(c.bad)} ${plain}` : plain; }
    if (closed || (g.match.result && !review) || m !== g.match && g.match.line[n - 1]?.uci !== item.uci || !g.match.line[n - 1] || (review ? at !== n : g.match.ply > n + 2) || ui.coach() !== who) return; speak(text, { n: review ? n : undefined, urgent: !!review || (loud && !typing), lead: review ? 150 : 700, mood: GOOD.includes(k.kind) ? 'wow' : BAD.includes(k.kind) ? bot ? 'laugh' : 'oops' : k.kind === 'inaccuracy' ? 'smug' : 'nod' });
  }

  // ------------------------------------------------ drawing
  let boomed = g.match.ply;
  function show(jump) {
    const m = at ? g.match.line[at - 1].m : null, kept = !review && judged() ? [at, at - 1].find(n => n > 0 && seal(n) && (n === at || g.match.line[n - 1].m.to !== m.to)) : 0, mark = review && at ? marks[at] : kept ? got[kept] : null, best = mark && review ? comment(g.match, review, marks, at).better : null;
    board.set(pos(), { last: m ? [m.drop ? m.to : m.from, m.to] : null, side: live() && !g.match.result ? g.me : 0, premoves: live() && g.me !== 2 && ui.premoves(), jump, boom: !jump && !review && live() && m && at !== boomed && g.match.variant === 'atomic' && /x/.test(g.match.line[at - 1].san) ? m.to : -1, arrows: best && !best.drop ? [[best.from, best.to]] : tip && tip.n === at && live() && !review ? tip.told > 1 ? [[tip.m.drop ? tip.m.to : tip.m.from, tip.m.to]] : [tip.m.drop ? [tip.m.to, tip.m.to] : [tip.m.from, tip.m.from]] : [], badge: mark ? { s: kept ? g.match.line[kept - 1].m.to : m.to, html: badge(mark.kind, KINDS[mark.kind].name) } : null });
    for (const b of line.querySelectorAll('button')) { const on = +b.dataset.at === at; b.classList.toggle('here', on); if (on) { const o = line.getBoundingClientRect(), i = b.getBoundingClientRect(); if (getComputedStyle(line).flexWrap === 'nowrap' && getComputedStyle(line).display === 'flex') { line.scrollTop = 0; line.scrollLeft += i.left + i.width / 2 - o.left - o.width / 2; } else if (i.top < o.top || i.bottom > o.bottom - 4) line.scrollTop += i.top - o.top - o.height / 2; } }
    boomed = at; people(); pockets(0); gauge(); words();
  }
  function people() {
    const b = pos().b, first = g.match.first.b, have = new Map(); for (const p of b) have.set(p, (have.get(p) ?? 0) + 1); const lost = side => [Q, R, B, N, P].flatMap(p => Array(Math.max(0, first.filter(x => x === p * side).length - (have.get(p * side) ?? 0))).fill(p * side)), plain = !pos().pocket && g.match.variant !== 'horde', up = material(b);
    for (const w of ['far', 'near']) {
      const s = sideOf(w), el = strips[w], ahead = up * s, now = !g.match.result && g.match.turn === s; el.querySelector('.side').className = `side ${s > 0 ? 'pale' : 'deep'}`; const mug = el.querySelector('.mug'), isBot = bot && s === -g.me; mug.hidden = g.foe.kind === 'local'; if (isBot) paintFace(mug, bot.name); else if (!mug.hidden) sit(w, g.names[s > 0 ? 0 : 1]); el.querySelector('b').textContent = g.names[s > 0 ? 0 : 1]; el.classList.toggle('now', now); el.classList.toggle('away', g.here ? !g.here[s > 0 ? 0 : 1] : false);
      const checks = pos().variant === 'threeCheck' ? `<em>${pos().checks[s > 0 ? 0 : 1]} of 3 checks</em>` : ''; const end = duo && !review && !g.old && live() && g.match.result, check = duo && !end && live() && now && inCheck(pos()); el.querySelector('.taken').innerHTML = end ? `<em>${end.winner === s ? 'You won' : end.winner ? 'You lost' : 'Draw'}. ${ending(end)}.</em>` : check ? '<em>Check</em>' : bubble[s] ? `<em>${esc(bubble[s])}</em>` : checks || (plain ? lost(-s).map(p => `<img src="${pieceUrl(p)}" alt="">`).join('') + (ahead > 0 && pos().variant !== 'antichess' ? `<em>+${ahead}</em>` : '') : '');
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
    const l = g.match.line, black = g.match.first.turn < 0 ? 1 : 0, cell = i => { const x = l[i], k = (review ? marks[i + 1] : judged() ? seal(i + 1) : null)?.kind; return x ? `<button data-at="${i + 1}">${esc(x.san)}${k ? badge(k, KINDS[k].name) : ''}</button>` : '<span></span>'; }; let h = '';
    for (let i = -black; i < l.length; i += 2) h += `<div><span>${(i + black) / 2 + 1}.</span>${i < 0 ? '<span></span>' : cell(i)}${cell(i + 1)}</div>`; line.innerHTML = h;
  }
  function gauge() {
    const full = !!review && whole && live(); sum.hidden = !full; line.hidden = full; host.firstChild.classList.toggle('whole', full);
    worth.hidden = !review; host.firstChild.classList.toggle('looking', !!review); if (!review) return; const e = review[at], w = chance(e); worth.firstChild.style.transform = `scaleY(${(.5 + w / 2).toFixed(3)})`; worth.classList.toggle('turned', flip); worth.lastChild.textContent = !e ? '' : e.mate !== undefined ? (e.mate ? 'M' + Math.abs(e.mate) : '#') : Math.abs(e.cp / 100).toFixed(1); worth.lastChild.className = (w >= 0) !== flip ? 'low' : 'high';
    const n = g.match.ply || 1, pts = review.map((x, i) => x && [i / n * 100, 12 - chance(x) * 11.4]).filter(Boolean); curve.hidden = false; curve.innerHTML = `<rect width="100" height="24"/><path class="fill" d="M0 24L${pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}L${pts.at(-1)?.[0] ?? 0} 24Z"/><path class="mid" d="M0 12H100"/><path class="at" d="M${(at / n * 100).toFixed(2)} 0V24"/>`;
  }
  /** One plain sentence about what is going on, and the buttons that make sense now. */
  function words() {
    const m = g.match, r = m.result, mover = m.turn > 0 ? 'White' : 'Black', who = coach(), said = who && remark && (review ? at === remark.n && !live() : live() && !r && !g.waiting && m.ply <= remark.n + 4) ? remark.text : '', dots = typing && who && (live() ? !r : !!review); let t = '', plain = false;
    if (said && !news && !(m.offer && m.offer !== g.me && g.me !== 2) && !(m.ask && m.ask !== g.me && g.me !== 2) && !(g.coached === -g.me)) { t = said; plain = true; }
    else if (review && !live()) { const e = review[at], c = comment(m, review, marks, at).text; t = e ? `${c ? c + ' ' : ''}${score(e)}.` : 'Thinking about this position.'; }
    else if (r) t = r.winner && g.me !== 2 ? `${r.winner === g.me ? 'You won' : 'You lost'}. ${ending(r)}.` : `${r.winner ? `${r.winner > 0 ? 'White' : 'Black'} won` : 'Draw'}. ${ending(r)}.`;
    else if (!live()) t = 'Looking back at an earlier move.'; else if (news) t = news;
    else if (m.offer && m.offer !== g.me && g.me !== 2) t = `${other()} offers a draw.`; else if (m.ask && m.ask !== g.me && g.me !== 2) t = `${other()} asks to take the last move back.`;
    else if (g.coached && g.coached === -g.me && !g.old) t = `${other()} would like coaches and move badges, for both of you.`;
    else if (g.waiting) t = g.waiting; else if (g.me === 2) t = `${mover} to move${inCheck(m.pos) ? ', in check' : ''}.`; else if (m.turn === g.me) t = inCheck(m.pos) ? 'You are in check.' : m.ply < 2 && m.time && !m.time.days ? 'Your move. The clock starts after the first moves.' : 'Your move.'; else t = bot ? `${botName} is thinking.` : `${other()} is thinking.`;
    const key = dots ? '...' : t; if (told.dataset.t !== key) { told.dataset.t = key; let d = 0; if (dots) told.innerHTML = '<span class="typing-of" role="img" aria-label="Typing"><i></i><i></i><i></i></span>'; else if (plain && remark.fresh) { remark.fresh = false; told.innerHTML = t.split(' ').map(w => { const x = `<span class="wd-of" style="--d:${d}ms">${esc(w)}</span>`; d += 46 * w.length + 30; return x; }).join(' '); } else told.textContent = t; fitted(); }
    told.classList.toggle('big', !!r && live()); told.classList.toggle('talk', plain || dots); const pal = friend && !who ? figure(other()) : null, sitter = who ?? pal; tutor.hidden = !sitter || (!!review && whole && live()); if (sitter && act?.name !== sitter) { act?.stop(); tutor.style.background = pal ? avatarGround(other()) : ground(who); tutor.setAttribute('aria-label', pal ? `Poke ${other()}` : bot ? `Poke ${who}` : `${who}, your coach`); act = actor(tutor, sitter); act.mood('hello', 2600); } host.querySelector('.table').classList.toggle('acted', !!(pal || (bot && who)) && !review && !tutor.hidden && !pos().pocket && sideOf('far') === -g.me); host.querySelector('.table').classList.toggle('pals', friend); host.querySelector('.table').classList.toggle('across', duo && !review && !g.old); turning(); act?.rest(r && (bot || pal) ? (r.winner === g.me ? 'sad' : r.winner ? 'smug' : '') : typing || thinking() || (pal && !r && live() && m.turn !== g.me && !g.waiting) ? 'think' : idled ? 'bored' : ''); quiet.hidden = !bot || !who || !!r || !!review; want.textContent = bot ? 'Let them talk' : 'Coach'; want.hidden = friend || duo || !!who || !!r || !!g.old || !!review || !!g.coached; buttons();
  }
  /** Two people at one phone. It lies between them and everything on it turns to whoever moves next; if they sit on the same side, the board changes ends instead. */
  function turning() { if (!duo) return; const on = !review && !g.old, t = host.querySelector('.table'), beside = ui.beside(), next = g.match.turn; if (on && live() && beside && !g.match.result && flip !== next < 0) { flip = next < 0; board.flip(flip); people(); } t.classList.toggle('turned', on && !beside && !g.match.result && live() && sideOf('far') === next); t.classList.toggle('ended', on && !beside && !!g.match.result); }
  function buttons() {
    const m = g.match, pic = (k, t) => `<button data-do="${k}" title="${t}">${PIC[k]}<span>${t}</span></button>`, b = (k, t, main) => `<button data-do="${k}"${main ? ' class="main"' : ''}>${t}</button>`, mine_ = g.me !== 2; let h;
    if (saying) h = `<div class="quick">${SAY.map(([k, t]) => `<button data-tell="${k}">${t}</button>`).join('')}</div><form class="type"><button type="button" data-do="hush" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button><input maxlength="200" placeholder="Ask ${botName} anything" aria-label="Your message to ${botName}" autocomplete="off" enterkeyhint="send"><button class="send-it" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6"/></svg></button></form>`; else if (asking) h = b('yes', asking.yes, true) + b('no', 'No');
    else if (m.result) h = (g.old || (review && !live()) ? '' : b('rematch', friend ? (g.wants === g.me ? 'Waiting for a yes' : g.wants ? 'Accept the rematch' : 'Rematch') : 'Play again', !review)) + (review ? whole ? live() ? b('walk', innerWidth < 420 ? 'Steps' : 'Step through it', true) : b('last', 'Summary', true) : '' : b('review', 'Review', !!g.old)) + b('share', 'Share') + b('fresh', 'New game');
    else if (!live()) h = b('live', 'Back to the game', true);
    else if (friend && g.coached === -g.me) h = b('coach', 'Turn them on', true) + b('nocoach', 'No thanks'); else if (friend && m.offer === -g.me) h = b('draw', 'Accept', true) + b('nodraw', 'Play on'); else if (friend && m.ask === -g.me) h = b('back', 'Let them', true) + b('noback', 'No');
    else h = (friend ? (m.ply && m.ask !== g.me ? pic('back', 'Take back') : '') : m.ply ? pic('back', 'Take back') : duo ? pic('back', 'Take back').replace('<button', '<button disabled') : '') + (duo && !m.result && live() ? pic('draw', 'Agree a draw') : '') + (m.claimable && (!mine_ || m.turn === g.me) ? b('claim', 'Claim a draw') : '') + (friend ? pic('hello', 'Hello') : ''); if (!friend && !duo && !saying && !asking && !m.result && live()) h = (m.turn === g.me || !mine_ ? pic('hint', tip?.n === m.ply ? 'Show the move' : 'Hint') : pic('hint', 'Hint').replace('<button', '<button disabled')) + (bot && coach() ? pic('talk', 'Talk') : '') + h; acts.classList.toggle('saying', saying); acts.classList.toggle('bare', !saying && !asking && !m.result && live() && !/class="main"/.test(h));
    if (!saying) h += '<span class="steps">' + [['first', 'First position', 'm17 6-6 6 6 6M7 6v12'], ['prev', 'One move back', 'm15 6-6 6 6 6'], ['next', 'One move forward', 'm9 6 6 6-6 6'], ['last', 'Latest position', 'm7 6 6 6-6 6M17 6v12'], ['menu', 'Game settings', 'M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM19 12c0-.5 0-.9-.1-1.300l2-1.500-2-3.400-2.300 1a7.300 7.300 0 0 0-2.300-1.300L14 3h-4l-.3 2.500a7.300 7.300 0 0 0-2.300 1.300l-2.300-1-2 3.400 2 1.500a7 7 0 0 0 0 2.600l-2 1.500 2 3.400 2.300-1c.7.6 1.500 1 2.300 1.300L10 21h4l.3-2.500c.8-.3 1.600-.7 2.300-1.300l2.300 1 2-3.400-2-1.500c.1-.4.1-.9.1-1.300z']].map(([k, t, d]) => `<button data-do="${k}" aria-label="${t}" title="${t}"${(k === 'first' || k === 'prev') && !at || (k === 'next' || k === 'last') && live() ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join('') + '</span>';
    if (acts.was !== h) { const had = acts.contains(document.activeElement) ? document.activeElement.dataset.do : null; acts.was = h; acts.innerHTML = h; if (had) (acts.querySelector(`[data-do=${had}]:not([disabled])`) ?? acts.querySelector('button:not([disabled])'))?.focus({ preventScroll: true }); }
  }
  function tick() {
    const m = g.match, now = Date.now(); if (g.foe.kind !== 'friend') { if (m.flag(now)) return finish(); } else if (m.running && m.left(m.turn, now) <= 0 && !g.flagged) { g.flagged = true; g.net?.send('flag'); }
    for (const w of ['far', 'near']) { const s = sideOf(w), t = strips[w].querySelector('time'), past = !live() && at ? m.line[at - 1].left[s > 0 ? 0 : 1] : null; t.hidden = !m.time; if (!m.time) continue; const ms = past ?? m.left(s, now), x = clock(ms); if (t.textContent !== x) t.textContent = x; t.classList.toggle('short', ms < Math.min(3e4, m.full * .1)); if (s === g.me && m.turn === s && m.running && ms < 1e4 && !m.time.days && !low) { low = true; ui.sound.play('low'); } }
  }
  const timer = setInterval(tick, 100);

  // ------------------------------------------------ playing
  const hear = i => { const q = i.pos, was = i.m; const took = /x/.test(i.san); if (g.match.result?.how === 'checkmate') { buzz('end'); return ui.sound.play(g.me !== 2 && g.match.result.winner !== g.me ? 'lose' : 'win'); } buzz(inCheck(q) ? 'check' : took ? 'take' : 'move'); ui.sound.play(took ? 'take' : was.rook >= 0 ? 'castle' : was.promo ? 'promote' : inCheck(q) ? 'check' : g.me !== 2 && q.turn === g.me ? 'theirs' : 'down'); if (took && inCheck(q)) ui.sound.play('check', .6, 1, .1); };
  function mine(m) { if (!live() || g.match.result) return; const uci = toUci(m, g.match.pos), i = g.match.move(uci); if (!i) { if (g.match.result) finish(); return show(); } if (g.foe.kind === 'friend') g.net.send('move', { uci, ply: g.match.ply - 1 }); after(i); }
  /** How many points you are ahead by, counting the pieces on the board. */
  const lead = p => p.b.reduce((n, x) => n + Math.sign(x) * WORTH[Math.abs(x)], 0) * g.me;
  /** Your move, seen by the one across the table: they say something about it, and the big moments get a strip of comic. */
  function noticed(i, spent) {
    if (!bot) return; const l = g.match.line, before = l[l.length - 2]?.pos ?? g.match.first, took = i.m.rook < 0 ? Math.abs(before.b[i.m.to]) : 0, end = g.match.result; if (coach() && !end) { if (took === 5) cut('My queen!', 'scare'); else if (/\+/.test(i.san) && !cutAt) cut('Check?!', 'wow'); } if (end || !coach()) return;
    const s = eyes?.move({ i, before, line: l, spent, lead: lead(i.pos), hints: g.hints ?? 0 }); if (s && speak(s.text, { mood: s.mood, lead: 550 })) { sinceTold = 0; quietFor = 1; }
  }
  let cutAt = 0; const cut = (word, m, who = bot?.name) => { if ((g.match.ply - cutAt < 6 && cutAt) || matchMedia('(prefers-reduced-motion: reduce)').matches) return false; cutAt = g.match.ply; cutIn(host.querySelector('.spot'), who, word, m); return true; };
  function after(i) { at = g.match.ply; asking = null; news = ''; review = null; whole = false; g.flagged = false; if (!acts.querySelector('.type input')?.value && !acts.contains(document.activeElement)) saying = false; tip = null; const spent = (Date.now() - lastAt) / 1000; lastAt = Date.now(); idled = 0; if (bot && mineToo(at)) noticed(i, spent); else if (bot && coach()) { const got = i.m.rook < 0 ? Math.abs((g.match.line[at - 2]?.pos ?? g.match.first).b[i.m.to]) : 0; if (g.match.result) { if (g.match.result.winner === -g.me) cut('Checkmate!', 'menace'); } else if (got === 5) cut('Got her!', 'joy'); else if (/\+/.test(i.san)) cut('Check!', 'menace'); } const lost = mineToo(at) && bot && /x/.test(i.san) ? WORTH[Math.abs((g.match.line[at - 2]?.pos ?? g.match.first).b[i.m.to])] ?? 1 : 0; if (lost > 2) act?.mood(lost > 4 || Math.random() < .5 ? 'mad' : 'oops', 1700); hear(i); moves(); show(); feel(i); if ((fair() && mineToo(at)) || (praised() && !g.match.result)) rate(at); if (g.match.result) return finish(); ui.saved(g); if (fair() && !mineToo(at)) view(at).catch(() => {}); if (thinking()) think(); else { const p = g.me === 2 ? null : board.takePre(); if (p) mine(p); } }
  const say = (side, text, ms = 5000) => { bubble[side] = text; people(); setTimeout(() => { if (bubble[side] === text) { bubble[side] = null; if (!closed) people(); } }, ms); };
  /** The bot says something now and then: at the start and the end, and when the game turns. */
  function chat(when) { if (!bot) return; const met = when === 'start' ? eyes?.hello() : null, odd = when === 'start' && g.match.variant !== 'standard' ? VARIANTS[g.match.variant] : null, t = odd ? `${odd.name}. ${odd.about}` : met?.text ?? words_(bot, when, last); if (!t && !g.match.result) return; last = t; quietFor = 3; const mood = met?.mood ?? { start: 'hello', gift: 'habit', ouch: 'oops', check: 'smug', win: 'joy', loss: 'sad', draw: 'nod' }[when]; if (g.match.result) { act?.mood(mood, 4200); if (t) say(-g.me, t, 9000); return; } if (when === 'start' && coach() && !matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => { if (!closed && !g.match.ply) cutIn(host.querySelector('.spot'), bot.name, titleOf(bot.name), 'menace'); }, 350); if (coach()) { if (speak(t, { mood, lead: when === 'start' ? 300 : 900 })) sinceTold = 0; } else say(-g.me, t); }
  function react(i, r, before) {
    if (!bot) return; const was = mood, m = g.match; mood = r.v ?? null; quietFor--; if (m.result) return; const gift = was !== null && mood !== null && Math.abs(was) < 900 && mood - was > 170, ouch = was !== null && mood !== null && was - mood > 170;
    const took = /x/.test(i.san); if (gift && ui.coach()) return took ? act?.habit() : act?.mood('smug'); if (gift && bot.teach) { const best = r.best && fromUci(before, r.best); news = best ? lesson(before, best) : ''; return; } if (gift) return chat('gift'); if (quietFor > 0) return; if (ouch) chat('ouch'); else if (inCheck(i.pos)) chat('check'); else if (took && Math.random() < .45 && coach()) { if (speak(pick(CHAT[bot.name]?.take), { mood: 'habit' })) quietFor = 4; } else if (bot.teach && m.ply > 5 && m.ply < 10 && !g.named) { const name = m.variant === 'standard' && openingOf(m.line); if (name) { g.named = true; quietFor = 6; say(-g.me, `This is the ${name}.`); } }
  }
  async function think() {
    const my = ++turn, m = g.match, began = performance.now(); let r; try { r = await reply({ variant: m.variant, fen: m.fen, line: m.line.map(l => l.uci), level: g.foe.level, left: m.left(m.turn) }); } catch { r = {}; }
    // a person answers a capture at once, knows the opening by heart and takes longer when there is a lot to choose from
    const before = m.pos, swap = m.line.at(-1) && r.uci && !r.uci.includes('@') && r.uci.slice(2, 4) === m.line.at(-1).uci.slice(2, 4), full = (r.known || swap || m.legal.length < 4 ? 760 : 980 + Math.min(40, m.legal.length) * 22 * Math.random()) * (bot?.pace ?? 1), rest = Math.min(Math.max(380, full), m.time && !m.time.days ? m.left(m.turn) / 40 : 2200) - (performance.now() - began); if (rest > 0) await wait(Math.max(0, rest - 260)); if (closed || my !== turn || g.match.result) return; if (rest > 300) { act?.mood('reach', 640); await wait(260); if (closed || my !== turn || g.match.result) return; } const i = g.match.move(r.uci); if (i) { after(i); react(i, r, before); if (news) words(); } else if (g.match.result) finish(); else { news = `${botName} stopped answering. Take a move back to try again.`; words(); }
  }
  function finish() { turn++; asking = null; saying = false; typing = false; clearTimeout(voice); news = ''; board.clearPre(); if (at >= g.match.ply - 1) at = g.match.ply; if (!g.counted) { g.counted = true; if (g.match.result.how !== 'checkmate') { buzz('end'); ui.sound.play(!g.match.result.winner ? 'draw' : g.me !== 2 && g.match.result.winner !== g.me ? 'lose' : 'win', .8); } if (bot && !g.old && g.match.result.how !== 'aborted') chat(g.match.result.winner === g.me ? 'loss' : g.match.result.winner ? 'win' : 'draw'); ui.done(g); } moves(); show(); }
  async function look() {
    if (review || ui.gate?.(g)) return; const my = ++turn, m = g.match; review = Array(m.ply + 1).fill(null); marks = []; whole = false; at = m.ply; gauge(); words();
    const r = await through(m, (i, e, k, twice) => { review[i] = e[i]; marks[i] = k[i]; news = ''; if (i === at || i === m.ply || i % 4 === 0) { gauge(); moves(); } if (i < m.ply) told.textContent = told.dataset.t = twice ? `Checking move ${Math.ceil(i / 2)} again, for longer.` : `Looking at move ${Math.floor(i / 2) + 1} of ${Math.ceil(m.ply / 2)}.`; }, () => !closed && my === turn && !!review); if (!r) return; ui.reviewed?.(g, marks); if (g.at !== undefined) { at = g.at; g.at = undefined; }
    whole = true; sum.innerHTML = summary(m, marks, g.names); moves(); show();
  }
  const talk = () => { const n = at; clearTimeout(talk.t); if (review && whole && n && !live() && coach() && marks[n] && remark?.n !== n) talk.t = setTimeout(() => { if (!closed && review && at === n) explain(n, review, marks[n]); }, 650); };
  const go = n => { const v = Math.max(0, Math.min(g.match.ply, n)), far = Math.abs(v - at) > 1; if (v === at) return; const x = g.match.line[Math.max(v, at) - 1]; if (!far) ui.sound.play(/x/.test(x?.san) ? 'take' : 'down', .55); at = v; show(far); talk(); };
  const ask = (yes, then) => { asking = { yes, then }; words(); acts.querySelector('.main')?.focus({ preventScroll: true }); }, over = (w, how) => { g.match.end(w, how); finish(); };
  /** Everything known about positions that no longer exist is thrown away. */
  /** Makes the words smaller until the whole message shows, so nobody has to scroll a speech bubble. */
  function fitted() { told.style.fontSize = told.style.lineHeight = ''; if (told.scrollHeight <= told.clientHeight + 1) return; let s = parseFloat(getComputedStyle(told).fontSize); told.style.lineHeight = 1.2; while (s > 11.5 && told.scrollHeight > told.clientHeight + 1) told.style.fontSize = (s -= .5) + 'px'; }
  new ResizeObserver(() => fitted()).observe(told);
  const trim = () => { const n = g.match.ply; lev.length = Math.min(lev.length, n + 1); got.length = Math.min(got.length, n + 1); if (remark?.n > n) remark = null; if (tip?.n !== n) tip = null; clearTimeout(voice); typing = false; saying = false; };
  /** Everything about the game that is not needed on every move. */
  function menu() {
    const m = g.match, friend = g.foe.kind === 'friend', on = !m.result && !g.old;
    ui.settings(() => ({
      does: [on && m.offer !== g.me && { do: 'draw', t: g.me === 2 ? 'Agree a draw' : 'Offer a draw', icon: PIC.draw }, on && { do: 'resign', t: 'Resign', icon: PIC.resign }, { do: 'flip', t: 'Turn the board', icon: TURN }].filter(Boolean),
      sets: [on && duo && phone() && { of: 'beside', t: 'We sit on the same side', small: 'The board changes ends each move' }, on && g.me !== 2 && { of: 'pre', t: 'Premoves', small: 'Set your next move while they think' }, bot && { of: 'talk', t: `${botName} talks`, small: 'Chat and reactions' }, friend && on && { do: 'coach', of: 'coach', on: g.coached === 2, t: 'Coaches', small: g.coached === g.me ? `Waiting for ${other()}` : 'For both of you, if both agree' }].filter(Boolean),
    }), k => { DO[k]?.(); show(); });
  }
  const DO = {
    menu,
    first: () => go(0), prev: () => go(at - 1), next: () => go(at + 1), last: () => go(g.match.ply), live: () => go(g.match.ply), flip: () => { flip = !flip; board.flip(flip); show(true); }, yes: () => { const a = asking; asking = null; a?.then(); words(); }, no: () => { asking = null; words(); },
    resign: () => ask('Yes, resign', () => { if (g.foe.kind === 'friend') return g.net.send('resign'); over(-(g.me === 2 ? g.match.turn : g.me), 'resign'); }),
    back() { const m = g.match; if (g.foe.kind === 'friend') return g.net.send('back', { yes: true }); turn++; quit(); const n = g.me === 2 || m.turn !== g.me ? 1 : Math.min(2, m.ply); if (m.back(n)) { mood = null; trim(); at = m.ply; news = ''; board.clearPre(); moves(); show(); ui.saved(g); if (bot) act?.mood('smug', 1800); if (thinking()) think(); } }, noback: () => g.net.send('back', { yes: false }),
    async draw() { const m = g.match; if (g.foe.kind === 'friend') return g.net.send('draw', { yes: true }); if (g.me === 2) return ask('Yes, a draw', () => over(0, 'agreed')); const my = turn; news = `${botName} is considering it.`; words(); const e = await judge({ variant: m.variant, fen: m.fen, line: m.line.map(l => l.uci), depth: 12, ms: 300 }); if (closed || my !== turn || m.result) return; if (m.ply >= 40 && e.cp !== undefined && Math.abs(e.cp) < 45) over(0, 'agreed'); else { news = `${botName} wants to play on.`; words(); } }, nodraw: () => g.net.send('draw', { yes: false }),
    claim: () => g.foe.kind === 'friend' ? g.net.send('claim') : g.match.claimDraw() && finish(), review: look, walk: () => go(1), rematch: () => g.foe.kind === 'friend' ? g.net.send('rematch') : ui.rematch(g), fresh: () => ui.fresh(g),
    coach() { if (g.foe.kind === 'friend' && g.coached !== 2) { if (g.coached === g.me) return; g.net.send('coach', { yes: true }); if (!g.coached) { news = `Asked ${other()}. Coaches help both of you or nobody.`; words(); } return; } ui.pickCoach(); }, nocoach: () => g.net.send('coach', { yes: false }),
    /** First the piece worth looking at, then, asked again, where it goes. */
    async hint() {
      const m = g.match, n = m.ply; if (!live() || m.result || g.foe.kind === 'friend' || duo) return; lastAt = Date.now(); if (tip?.n === n) { tip.told = 2; return show(); } if (!coach()) { news = 'Looking for a good move.'; words(); } let e; try { e = await view(n); } catch { e = null; } if (closed || g.match.ply !== n || !live()) return; const best = e?.best && fromUci(m.pos, e.best); if (!best) { news = 'There is no hint for this one.'; return words(); }
      tip = { n, m: best, told: 1 }; g.hints = (g.hints ?? 0) + 1; const p = WORDS[best.drop || Math.abs(m.pos.b[best.from])]; news = ''; show(); if (!(bot && speak(pick(CHAT[bot.name]?.hint).replace('{p}', p), { urgent: true, lead: 0, mood: 'smug' }))) { news = `Look at your ${p}. Tap again to see the move.`; words(); }
    },
    talk() { saying = true; words(); if (matchMedia('(hover: hover)').matches) acts.querySelector('.type input')?.focus({ preventScroll: true }); if (!talked) { talked = true; ui.note(`${botName}’s replies are written by AI. Keep private things out of the chat.`); } }, hush() { saying = false; words(); },
    share: () => ui.share({ ...g, reviewed: whole ? { review, marks } : null }),
    hello() { acts.was = ''; acts.innerHTML = ['Hello!', 'Good luck.', 'Nice move.', 'Well played.', 'Thank you.', 'Back in a minute.'].map((t, i) => `<button data-say="${i}">${t}</button>`).join(''); acts.querySelector('button').focus({ preventScroll: true }); },
  };
  /** Poke them and they answer. Every third time they have had enough. */
  touchable(tutor, where => {
    if (!bot) { if (friend && !coach()) { buzz('tap'); return act?.touch(where); } return where === 'pat' ? act?.touch('pat') : ui.pickCoach(); } lastAt = Date.now(); idled = 0; buzz('tap'); act?.touch(where); if (g.match.result || review) return;
    const t = TOUCH[bot.name], l = CHAT[bot.name]; speak(t[where] ?? pick(l.poke.filter(x => x !== remark?.text)), { urgent: true, lead: 0 });
  });
  quiet.onclick = () => ui.pickCoach(); const idle = setInterval(() => { if (!bot || !coach() || !live() || g.match.result || thinking() || document.hidden || saying || idled > 2 || Date.now() - lastAt < 20e3 * (idled + 1)) return; if (speak(pick(CHAT[bot.name]?.idle), { mood: 'bored' })) idled++; }, 4000);
  const gaze = e => { const b = tutor.getBoundingClientRect(); if (b.width) act?.gaze(Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / 420)), Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / 320))); }; host.addEventListener('pointermove', gaze, { passive: true }); host.addEventListener('pointerdown', gaze, { passive: true }); want.onclick = () => DO.coach();
  const free = hold(acts, t => { const k = t.closest('[data-do=prev],[data-do=next]')?.dataset.do; return k && (() => { const was = at; DO[k](); return at !== was; }); });
  /** You say something and they answer: Azure's words when it can be reached, one of their own lines for the ready-made phrases when it cannot. */
  /** Characters call you by your name. It is taken out before their earlier words go back to be answered. */
  const nameless = t => { const n = g.names[g.me < 0 ? 1 : 0]; return n && n !== 'You' ? t.replaceAll(n, 'friend') : t; };
  let talked = false, thread = []; async function converse(text, { mood = 'nod', spare = '' } = {}) {
    text = text.trim(); if (!text || !bot) return; const my = converse.n = (converse.n ?? 0) + 1, m = g.match, n = m.ply; saying = false; acts.contains(document.activeElement) && document.activeElement.blur(); lastAt = Date.now(); idled = 0; say(g.me, text, 9000); clearTimeout(voice); typing = true; news = ''; remark = null; words(); let r = null;
    try { const e = m.result || m.turn !== g.me ? null : await Promise.race([view(n).catch(() => null), new Promise(ok => setTimeout(ok, 900, null))]); r = (await askThem({ coach: bot.name, variant: m.variant, ...(m.variant === 'chess960' && { fen: m.fen }), me: g.me === 2 ? 1 : g.me, line: m.line.slice(0, n).map(l => l.uci), text, past: thread.slice(-8).map(x => ({ ...x, text: nameless(x.text) })), ...(e && { best: e.best ?? '', is: e.mate !== undefined ? { mate: e.mate } : { cp: e.cp } }) })).text; } catch {}
    if (closed || my !== converse.n) return; typing = false; if (r) thread.push({ me: true, text }, { me: false, text: r }); if (!r && !spare) { news = `${bot.name} cannot answer right now. Try again in a minute.`; return words(); }
    lastAt = Date.now(); speak(r ?? spare, { urgent: true, lead: 0, mood: r && mood === 'nod' ? /\b(ha+h?a*|lol|joke|funny)\b/i.test(r) ? 'laugh' : /\?$/.test(r) ? 'smug' : 'nod' : mood }); words();
  }
  acts.addEventListener('submit', e => { e.preventDefault(); converse(acts.querySelector('.type input').value); });
  acts.addEventListener('keydown', e => { if (!e.target.closest('.type input')) return; if (e.key === 'Escape') { e.preventDefault(); DO.hush(); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); converse(e.target.value); } });
  acts.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tell) { const [, t, key, mood] = SAY.find(x => x[0] === b.dataset.tell); return converse(t, { mood, spare: pick(key === 'start' ? bot.says.start ?? CHAT[bot.name].poke : CHAT[bot.name][key]) }); } if (b.dataset.say) { g.net.send('hello', { i: +b.dataset.say }); return buttons(); } DO[b.dataset.do]?.(); });
  line.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.at); }); curve.addEventListener('click', e => { const r = curve.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * g.match.ply)); });
  for (const w of ['far', 'near']) strips[w].addEventListener('click', e => { const b = e.target.closest('.pocket button'); if (b) board.pocket(+b.dataset.p); });

  g.counted = !!g.match.result; moves(); show(true); if (judged() && !g.match.result) view(g.match.ply).catch(() => {}); if (bot && !g.match.result && g.match.ply < 2) setTimeout(() => { if (!closed && !g.match.result) chat('start'); }, 1500); if (thinking()) think(); if (g.reviewed) { ({ review, marks } = g.reviewed); whole = true; g.reviewed = null; sum.innerHTML = summary(g.match, marks, g.names); moves(); show(); } else if (g.at !== undefined && g.match.result) look();
  return {
    board, game: g, do: k => DO[k]?.(), say,
    /** The server says how the game stands. */
    sync(kind, item) { trim(); if (g.coached !== wasCoached) { wasCoached = g.coached; news = g.coached === 2 ? 'Coaches and move badges are on for both of you.' : g.coached ? news : 'Coaches are off for this game.'; if (g.coached === 2 && !g.match.result) view(g.match.ply).catch(() => {}); } const was = at === g.match.ply - (item ? 1 : 0) || at > g.match.ply; if (item) { g.flagged = false; if (was) return after(item); moves(); show(); return; } if (was || g.match.result) at = g.match.ply; asking = null; if (g.match.result) finish(); else { g.counted = false; review = null; moves(); show(); const p = g.match.turn === g.me ? board.takePre() : null; if (p) mine(p); } },
    refresh: () => { people(); words(); }, /** Someone chose another coach, or none. */ coached(gone) { remark = null; if (gone && g.foe.kind === 'friend' && g.coached === 2 && !g.match.result) g.net.send('coach', { yes: false }); words(); talk(); }, tell: t => { news = t; words(); }, focus: () => board.el.focus({ preventScroll: true }),
    close() { closed = true; clearTimeout(talk.t); free(); turn++; clearInterval(timer); clearInterval(idle); clearTimeout(voice); act?.stop(); figs.near?.stop(); figs.far?.stop(); host.removeEventListener('pointermove', gaze); host.removeEventListener('pointerdown', gaze); quit(); if (!g.match.result) ui.saved(g); },
  };
}
export { LEVELS, clockName, speed, LETTERS };

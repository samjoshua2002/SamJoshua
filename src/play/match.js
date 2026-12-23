// One game of chess: the position, the moves so far, both clocks and how it ended. The browser and the game server both run on this, so they can never disagree.
import { parse, play, moves, startFen, toFen, toUci, fromUci, san, key, outcome, claim, canWin, VARIANTS } from './rules.js';
const DAY = 864e5;
/** Lichess's rule of thumb: the starting time plus forty increments says how fast a game feels. */
export const speed = t => !t ? 'No clock' : t.days ? 'Daily' : (s => s < 180 ? 'Bullet' : s < 480 ? 'Blitz' : s < 1500 ? 'Rapid' : 'Classical')(t.base + 40 * t.inc);
export const clockName = t => !t ? 'no clock' : t.days ? `${t.days} ${t.days > 1 ? 'days' : 'day'} a move` : `${t.base % 60 ? t.base / 60 % 1 === .5 ? Math.floor(t.base / 60) + '½' : t.base + 's' : t.base / 60}+${t.inc}`;
/** Is this something a clock can be set to? Anything a stranger sends goes through here. */
export const goodTime = t => t === null || (!!t && typeof t === 'object' && (t.days !== undefined ? [1, 2, 3, 5, 7, 14].includes(t.days) : Number.isInteger(t.base) && Number.isInteger(t.inc) && t.base >= 15 && t.base <= 10800 && t.inc >= 0 && t.inc <= 180));
export const tidyTime = t => !t ? null : t.days ? { days: t.days } : { base: t.base, inc: t.inc };

export class Match {
  constructor({ variant = 'standard', fen, time = null, now = Date.now() } = {}) {
    this.variant = Object.hasOwn(VARIANTS, variant) ? variant : 'standard'; this.fen = fen ?? startFen(this.variant); this.time = tidyTime(time); this.first = parse(this.fen, this.variant); this.line = []; this.result = null; this.offer = 0; this.ask = 0; this.since = now; const b = this.time ? (this.time.days ? this.time.days * DAY : this.time.base * 1000) : Infinity; this.full = b; this.start = [b, b]; this.list = null;
  }
  get pos() { return this.line.at(-1)?.pos ?? this.first; } get turn() { return this.pos.turn; } get ply() { return this.line.length; }
  get legal() { return this.list ??= moves(this.pos); }
  get seen() { const k = this.line.at(-1)?.key ?? key(this.first); return this.line.reduce((n, l) => n + (l.key === k), key(this.first) === k ? 1 : 0); }
  /** Both players get their first move for free; after that the clock of whoever is to move runs. */
  get running() { return !!this.time && !this.result && (this.ply > 1 || !!this.time.days); }
  banked(side) { return (this.line.at(-1)?.left ?? this.start)[side > 0 ? 0 : 1]; }
  left(side, now = Date.now()) { const b = this.banked(side); return this.running && side === this.turn ? Math.max(0, b - Math.max(0, now - this.since)) : b; }
  end(winner, how) { if (!this.result) { this.result = { winner, how }; this.offer = this.ask = 0; } return this.result; }
  /** Plays a move, given as text or as one of the legal moves. `lag` is time spent travelling, which is not charged to the player. */
  move(m, now = Date.now(), lag = 0) {
    if (this.result || this.flag(now - lag)) return null; if (typeof m === 'string') m = fromUci(this.pos, m, this.legal); if (!m || !this.legal.includes(m)) return null;
    const me = this.turn, i = me > 0 ? 0 : 1, before = this.pos, left = [...(this.line.at(-1)?.left ?? this.start)]; if (this.running) left[i] = this.time.days ? this.full : Math.max(1, this.left(me, now - lag)) + this.time.inc * 1000; const pos = play(before, m), item = { m, uci: toUci(m, before), san: san(before, m, this.legal), pos, key: key(pos), left, at: now };
    this.line.push(item); this.list = null; this.since = now; if (this.offer === -me) this.offer = 0; this.ask = 0; const e = outcome(pos, this.seen); if (e) this.end(e.winner, e.how); return item;
  }
  /** Has the player to move run out of time? */
  flag(now = Date.now()) { if (this.result || !this.running || this.left(this.turn, now) > 0) return null; const w = -this.turn; this.end(canWin(this.pos, w) ? w : 0, 'time'); return this.result; }
  get claimable() { return this.result ? null : claim(this.pos, this.seen); }
  claimDraw() { const c = this.claimable; return c ? this.end(0, c) : null; }
  resign(side) { return this.end(-side, 'resign'); }
  /** Takes back n moves and gives both clocks what they had then. */
  back(n = 1, now = Date.now()) { if (!n || n > this.ply) return false; this.line.length -= n; this.list = null; this.result = null; this.offer = this.ask = 0; this.since = now; return true; }
  save() { return { variant: this.variant, fen: this.fen, time: this.time, line: this.line.map(l => [l.uci, ...l.left.map(x => x === Infinity ? null : Math.round(x)), l.at]), since: this.since, result: this.result, offer: this.offer, ask: this.ask }; }
  static load(d) {
    const g = new Match({ variant: d.variant, fen: d.fen, time: d.time, now: d.since }), t = g.time; g.time = null; for (const [u, w, b, at] of d.line) { const i = g.move(u, at ?? d.since); if (!i) throw new Error('A saved game could not be read.'); i.left = [w ?? Infinity, b ?? Infinity]; }
    g.time = t; g.since = d.since; g.result = d.result ?? g.result; g.offer = d.offer ?? 0; g.ask = d.ask ?? 0; return g;
  }
  /** The whole game as text that any chess program can read. */
  pgn({ white = 'White', black = 'Black', site = '' } = {}) {
    const w = this.result?.winner, score = !this.result ? '*' : w > 0 ? '1-0' : w < 0 ? '0-1' : '1/2-1/2', tag = (k, v) => `[${k} "${String(v).replace(/["\\]/g, '')}"]`, d = new Date(this.line[0]?.at ?? this.since), start = this.first.turn > 0 ? 0 : 1;
    const head = [tag('Event', `${speed(this.time)} game`), tag('Site', site), tag('Date', d.toISOString().slice(0, 10).replaceAll('-', '.')), tag('White', white), tag('Black', black), tag('Result', score), tag('TimeControl', !this.time ? '-' : this.time.days ? `1/${this.time.days * 86400}` : `${this.time.base}+${this.time.inc}`)]; if (this.variant !== 'standard') head.push(tag('Variant', VARIANTS[this.variant].name)); if (this.variant !== 'standard') head.push(tag('SetUp', 1), tag('FEN', this.fen));
    return head.join('\n') + '\n\n' + this.line.map((l, i) => ((i + start) % 2 ? i ? '' : '1... ' : `${(i + start) / 2 + 1}. `) + l.san).concat(score).join(' ') + '\n';
  }
}
/** How a game ended, in words. */
export const ENDINGS = { checkmate: 'Checkmate', resign: w => `${w > 0 ? 'Black' : 'White'} resigned`, time: w => w ? `${w > 0 ? 'Black' : 'White'} ran out of time` : 'Out of time, but not enough pieces to win', left: w => `${w > 0 ? 'Black' : 'White'} left the game`, stalemate: 'Stalemate', repetition: 'The same position three times', fifty: 'Fifty moves without a capture or a pawn move', material: 'Not enough pieces to win', agreed: 'Draw agreed', hill: 'The king reached the centre', checks: 'The third check', explosion: 'The king blew up', horde: 'The last pawn fell', empty: 'Every piece is gone', race: 'The race is over', aborted: 'Called off before it started' };
export const ending = r => { const e = ENDINGS[r.how] ?? ''; return typeof e === 'function' ? e(r.winner) : e; };

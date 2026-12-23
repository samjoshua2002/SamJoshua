// Well-known openings, written out by hand. Used to say "this is still book" in a review and to name the opening of a game.
const LINES = `Italian Game|e4 e5 Nf3 Nc6 Bc4
Italian Game, Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+
Italian Game, Giuoco Pianissimo|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6
Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O
Two Knights Defence|e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6
Two Knights Defence, Fried Liver Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+
Two Knights Defence, main line|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6
Hungarian Defence|e4 e5 Nf3 Nc6 Bc4 Be7 d4
Ruy Lopez|e4 e5 Nf3 Nc6 Bb5
Ruy Lopez, Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3
Ruy Lopez, Marshall Attack|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5
Ruy Lopez, Open|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5
Ruy Lopez, Berlin Defence|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8
Ruy Lopez, Exchange|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4
Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3
Scotch Game, Mieses|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7
Scotch Gambit|e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5
Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3
Three Knights Game|e4 e5 Nf3 Nc6 Nc3 g6
Ponziani Opening|e4 e5 Nf3 Nc6 c3 Nf6 d4
Philidor Defence|e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7
Petrov's Defence|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3
Petrov's Defence, Steinitz Attack|e4 e5 Nf3 Nf6 d4 Nxe4 Bd3 d5 Nxe5
Damiano Defence|e4 e5 Nf3 f6
Latvian Gambit|e4 e5 Nf3 f5
Vienna Game|e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4
Vienna Game, Max Lange Defence|e4 e5 Nc3 Nc6 Bc4 Nf6 d3
Bishop's Opening|e4 e5 Bc4 Nf6 d3 c6
King's Gambit|e4 e5 f4
King's Gambit Accepted|e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5
King's Gambit Accepted, Bishop's Gambit|e4 e5 f4 exf4 Bc4 Qh4+ Kf1
King's Gambit Declined|e4 e5 f4 Bc5 Nf3 d6
Falkbeer Countergambit|e4 e5 f4 d5 exd5 e4
Centre Game|e4 e5 d4 exd4 Qxd4 Nc6 Qe3
Danish Gambit|e4 e5 d4 exd4 c3 dxc3 Bc4
Wayward Queen Attack|e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6
Sicilian Defence|e4 c5
Sicilian Defence, Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3
Sicilian Defence, Najdorf, Bg5|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3
Sicilian Defence, Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6
Sicilian Defence, Classical|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6 Qd2
Sicilian Defence, Scheveningen|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be2 Be7 O-O
Sicilian Defence, Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5
Sicilian Defence, Accelerated Dragon|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6 Bc4
Sicilian Defence, Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6
Sicilian Defence, Kan|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3
Sicilian Defence, Rossolimo|e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7
Sicilian Defence, Moscow|e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7
Sicilian Defence, Alapin|e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3
Sicilian Defence, Closed|e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6
Sicilian Defence, Smith-Morra Gambit|e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4
Sicilian Defence, Bowdler Attack|e4 c5 Bc4 e6
French Defence|e4 e6 d4 d5
French Defence, Winawer|e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7
French Defence, Classical|e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7
French Defence, Advance|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6
French Defence, Tarrasch|e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7
French Defence, Exchange|e4 e6 d4 d5 exd5 exd5 Nf3 Nf6
Caro-Kann Defence|e4 c6 d4 d5
Caro-Kann Defence, Classical|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3
Caro-Kann Defence, Advance|e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2
Caro-Kann Defence, Exchange|e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3
Caro-Kann Defence, Panov Attack|e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3
Caro-Kann Defence, Two Knights|e4 c6 Nc3 d5 Nf3 Bg4 h3
Scandinavian Defence|e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6
Scandinavian Defence, Modern|e4 d5 exd5 Nf6 d4 Nxd5
Pirc Defence|e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O
Modern Defence|e4 g6 d4 Bg7 Nc3 d6
Alekhine's Defence|e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4
Nimzowitsch Defence|e4 Nc6 d4 d5
Owen's Defence|e4 b6 d4 Bb7
Queen's Gambit|d4 d5 c4
Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3
Queen's Gambit Declined, Exchange|d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3
Queen's Gambit Declined, Tarrasch|d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6
Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O
Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5
Semi-Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5
Albin Countergambit|d4 d5 c4 e5 dxe5 d4
London System|d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2
London System|d4 Nf6 Bf4 e6 Nf3 c5 e3
London System|d4 d5 Nf3 Nf6 Bf4 c5 e3 Nc6
Colle System|d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3
Blackmar-Diemer Gambit|d4 d5 e4 dxe4 Nc3 Nf6 f3
Veresov Opening|d4 d5 Nc3 Nf6 Bg5
Trompowsky Attack|d4 Nf6 Bg5 Ne4 Bf4
King's Indian Defence|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6
King's Indian Defence, Sämisch|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3
Grünfeld Defence|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7
Nimzo-Indian Defence|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5
Nimzo-Indian Defence, Classical|d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3
Queen's Indian Defence|d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7
Bogo-Indian Defence|d4 Nf6 c4 e6 Nf3 Bb4+ Bd2
Catalan Opening|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4
Benoni Defence|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6
Benko Gambit|d4 Nf6 c4 c5 d5 b5 cxb5 a6
Budapest Gambit|d4 Nf6 c4 e5 dxe5 Ng4
Old Indian Defence|d4 Nf6 c4 d6 Nc3 e5
Dutch Defence|d4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O
Dutch Defence, Leningrad|d4 f5 c4 Nf6 g3 g6 Bg2 Bg7
Englund Gambit|d4 e5 dxe5 Nc6
English Opening|c4 e5 Nc3 Nf6 Nf3 Nc6 g3
English Opening, Symmetrical|c4 c5 Nf3 Nf6 Nc3 Nc6 g3
English Opening|c4 Nf6 Nc3 e6 e4
Réti Opening|Nf3 d5 c4 e6 g3 Nf6 Bg2
King's Indian Attack|Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3
Zukertort Opening|Nf3 Nf6 c4 g6
Bird's Opening|f4 d5 Nf3 Nf6 e3 g6
From's Gambit|f4 e5 fxe5 d6
Larsen's Opening|b3 e5 Bb2 Nc6 e3
Polish Opening|b4 e5 Bb2 Bxb4 Bxe5
King's Fianchetto Opening|g3 d5 Bg2 Nf6
Van't Kruijs Opening|e3 e5
Grob Opening|g4 d5 Bg2
Barnes Opening|f3 e5`;
import { parse, startFen, moves, play, san, key } from './rules.js';
let book = null; const bare = s => s.replace(/[+#]/g, '');
/** Every position in the lines above, with the name of the opening it belongs to. */
export function openings() {
  if (book) return book; const all_ = new Map();
  for (const l of LINES.split('\n')) { const [name, text] = l.split('|'); let pos = parse(startFen()); const list = text.split(' '); list.forEach((t, i) => { const all = moves(pos), m = all.find(x => bare(san(pos, x, all)) === bare(t)); if (!m) throw new Error(`${name}: ${t} is not a move`); pos = play(pos, m); const k = key(pos), had = all_.get(k) ?? { names: [], end: null }; had.names.push(name.split(', ')); if (i === list.length - 1) had.end ??= name; all_.set(k, had); }); }
  // a position is named after the line that ends there, or after whatever all the lines through it have in common
  book = new Map([...all_].map(([k, { names, end }]) => { let n = 0; while (names.every(x => x[n] && x[n] === names[0][n])) n++; return [k, { name: end ?? (names[0].slice(0, n).join(', ') || null) }]; })); return book;
}
/** The last named opening a game went through. */
export function openingOf(line) { const b = openings(); let n = null; for (const l of line) { const x = b.get(l.key); if (!x) break; if (x.name) n = x.name; } return n; }

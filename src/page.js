// The page itself: flat drawn sections, with three openings into the 3D room where the game is played.
import { projects as P, more, iit, skills, contact } from './content.js';
import { art, castle, defs } from './art.js';
import { ending } from './ending.js';
import { skin } from './theme.js';

const link = ([t, u]) => `<a href="${u}"${/^http|pdf$/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`, links = l => `<p class="links">${l.map(link).join('')}</p>`, list = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const SIZE = { pawn: [509, 660], rook: [552, 740], knight: [618, 884], bishop: [552, 996], queen: [573, 1099], king: [594, 1260] };
/** A piece baked from the 3D set in the colours of the drawing it stands in. */
const piece = (kind, paint, cls = '', grow = .1) => { const [w, h] = SIZE[kind]; return `<img class="piece ${cls}"${grow ? ` data-grow="${grow}"` : ''} src="${skin(`/pieces/${kind}-${paint}.webp`)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`; };
const copy = p => `<h3>${p.name}</h3><p class="lead">${p.text}</p>`, built = p => `<p class="built">Built with ${p.built}.</p>`;
/** What a project does, point by point. Always open on wide screens; phones show it when asked. */
const what = p => `<details class="what" open><summary>What it does</summary>${list(p.points)}${built(p)}</details>`;
const say = (a, b, t) => `<p class="say" data-in="${a}" data-out="${b}">${t}</p>`;
const panel = (cls, inside, id) => `<article class="panel ${cls}"${id ? ` id="${id}" tabindex="-1"` : ''}>${inside}</article>`;
/** A live picture, drawn by fx.js. */
const live = (name, cls = '') => `<div class="picture ${cls}"><canvas data-fx="${name}" aria-hidden="true"></canvas></div>`;
/** The picture half of a panel. */
const view = (...parts) => `<div class="picture">${parts.join('')}</div>`;

/** Tall pieces standing far behind a section: [piece, paint, left in %, height in vh, speed]. */
const far = (...l) => `<div class="behind" aria-hidden="true">${l.map(([k, p, x, h, v]) => `<div data-move="${v}" style="left:${x}%;height:${h}vh">${piece(k, p, '', 0)}</div>`).join('')}</div>`;

/** A row of pieces in one paint. */
const rank = paint => [['pawn', 40], ['knight', 62], ['king', 96], ['bishop', 74], ['rook', 50]].map(([k, h]) => `<span>${piece(k, paint, '', 0).replace('<img ', `<img style="height:${h}%" `).replace('loading="lazy"', '')}</span>`).join('');

const under = () => art('lamp', 23, { x: 755, y: 330, r: 250, far: x => x < 560 ? .28 : .62, near: x => x < 540 ? .32 : x > 900 ? .9 : .5 });
export const page = () => `${defs()}
<a class="skip" href="#projects">Skip to the projects</a>
<header><a class="name" href="#top">Sam Joshua</a><nav aria-label="Main"><a href="#projects"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="9" rx="1.6"/><rect x="13.5" y="4" width="6.500" height="5" rx="1.6"/><rect x="13.5" y="11.500" width="6.500" height="8.500" rx="1.6"/><rect x="4" y="15.500" width="7" height="4.500" rx="1.6"/></svg><span>Projects</span></a><a href="#work"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="7.500" width="17" height="12" rx="2.400"/><path d="M9 7.500V6a1.800 1.800 0 0 1 1.800-1.800h2.400A1.800 1.800 0 0 1 15 6v1.500M3.500 12.500h17"/></svg><span>Work</span></a><a href="#skills"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.500 7-5 5 5 5m7-10 5 5-5 5"/></svg><span>Skills</span></a><a href="#contact"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="5.500" width="17" height="13" rx="2.400"/><path d="m4.500 7.500 7.500 6 7.500-6"/></svg><span>Contact</span></a></nav><button class="joystick"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.800" r="3.600"/><path d="M8.300 11.200h7.400M10 11.200c.2 3-1 5-3 6.800h10c-2-1.800-3.200-3.800-3-6.800M6 20.800h12"/></svg><span>Play chess</span></button><div class="tools"><button class="theme"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path class="half" d="M12 3.4a8.6 8.6 0 0 1 0 17.2z"/></svg></button><button class="sound" aria-pressed="false" aria-label="Turn sound on" title="Turn sound on"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path class="wave" d="M15.4 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="mute" d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/></svg></button></div></header>
<main>
  <section id="top" class="scene" style="--h:370"><div class="view"><div id="under" aria-hidden="true">${under()}</div><canvas id="horse" aria-hidden="true"></canvas>
    <div class="title"><h1 aria-label="Sam Joshua">${['Sam', 'Joshua'].map((w, k) => `<b>${[...w].map((c, i) => `<span style="--i:${i + k * 4}">${c}</span>`).join('')}</b>`).join(' ')}</h1><p class="lead">Full-stack developer in Chennai.</p></div>
    <div class="claim" data-in=".56" data-out="2"><h2>${'I build websites, and the machines that run them.'.split(' ').map(w => `<span>${w}</span>`).join(' ')}</h2><p class="lead">So far that includes three department websites at IIT Madras, an assistant that answers Instagram messages, and a server platform that repairs itself.</p></div></div></section>

  <section id="projects">${far(["queen", "ivory", 45, 80, -.34])}<div class="wrap"><div class="head"><h2 class="kinetic">Projects</h2><p class="lead">Tools, websites and servers I have built. Try the live ones, or read the code.</p></div><div class="bento">
    ${panel('huefont on-light paper', `${art('paper', 17, { from: 470, x: 740, y: 330, r: 250, far: .7, near: .55 })}<div class="copy">${copy(P.huefont)}${what(P.huefont)}${links(P.huefont.links)}</div><div class="picture"><div class="ranks" aria-hidden="true"><div>${rank('umber')}</div><div class="hues">${rank('amber')}</div><i class="seam"></i></div></div>`)}
    ${panel('grey pond', `${view(castle())}<div class="copy">${copy(P.safegrey)}${built(P.safegrey)}${links(P.safegrey.links)}</div>`, 'safegrey')}
    ${panel('chat on-light paper', `${art('paper', 5, { x: 735, y: 300, r: 235, from: 470, far: .5, near: .42 })}<div class="copy">${copy(P.chatter)}${what(P.chatter)}${links(P.chatter.links)}</div>
      <div class="picture">${piece('pawn', 'amber', 'asks', .12)}${piece('queen', 'umber', 'answers', .12)}<figure class="talk"><p class="them">Hi! What does a wedding shoot cost?</p><p class="us">Here is our price list. Would you like a quote for your date?</p><p class="them">Yes please. You can call me on this number.</p><p class="us">Thank you. Someone from the team will call you today.</p><figcaption>Lead saved: phone number, quote request</figcaption></figure></div>`, 'chatter')}
    ${panel('host night', `${live('towers')}<div class="copy">${copy(P.hosting)}${what(P.hosting)}${links(P.hosting.links)}</div>`, 'hosting')}
    ${panel('puzzle on-light lamp2', `<div class="board-here"></div><div class="copy"><h3>Your turn</h3><p class="lead" role="status">Finding a puzzle.</p><p class="from"></p><p class="links"><button class="next">Another puzzle</button><button class="show">Show the move</button></p></div>`)}
    ${more.map(([n, d, u], i) => panel(`poster ${['lamp', 'on-light paper'][i]}`, `${live(['stems', 'shelf'][i])}<div class="copy"><h3><a href="${u}" target="_blank" rel="noopener">${n}</a></h3><p>${d}</p></div>`, n.toLowerCase().replace(' ', '-'))).join('')}
    ${panel('git bronze', `${live('squares')}<div class="copy"><h3>Everything else is on GitHub</h3>${links([['Open GitHub', contact.github]])}</div>`)}
  </div></div></section>

  <section id="game" class="scene" style="--h:360"><div class="view">${say(.17, .31, 'White offers a pawn.')}${say(.38, .5, 'Black takes it.')}${say(.56, .7, 'White takes it back.')}${say(.77, .97, 'This game is about 400 years old. It still works.')}</div></section>

  <section id="work" class="on-light">${far(["queen", "umber", 29, 82, -.34])}<div class="wrap"><div class="head"><h2 class="kinetic">Work</h2><p class="lead">I build and look after department websites at IIT Madras, and the servers they run on.</p></div><div class="bento">
    ${panel('iit on-light paper', `${art('paper', 29, { from: 470, x: 740, y: 330, r: 250, far: .7, near: .55 })}<div class="copy"><h3>IIT Madras</h3><p class="lead">Websites for the Aerospace, Chemical and Civil Engineering departments, built with PHP, MySQL and JavaScript.</p>${list(iit)}</div>${view(...['p1', 'p2', 'p3'].map((c, i) => piece(['bishop', 'king', 'rook'][i], i === 1 ? 'umber' : 'amber', c, i === 1 ? .14 : .07)))}`)}
    ${panel('safe pond dark', `${view(art('koi:pond', 37, { x: 330 }), piece('rook', 'jade'))}<div class="copy"><h3>Their servers too</h3><p>I run the Ubuntu machines behind those sites. I found and removed unauthorised files, applied the PHP security patches and hardened the setup.</p></div>`)}
    ${panel('study lamp dark', `<div class="copy"><h3>Education</h3><dl><dt>B.E. in Computer Science and Engineering</dt><dd>Panimalar Institute of Technology, 2024. CGPA 8.55.</dd><dt>Java full-stack development</dt><dd>Greens Technologies, 2025.</dd></dl></div>`)}
  </div></div></section>

  <section id="skills">${far(["king", "amber", 66, 92, -.36], ["rook", "umber", 40, 52, -.2])}<div class="wrap"><h2 class="kinetic">Skills</h2><div class="files">${skills.map(([k, n, l, t], i) => { const [th, paint, light] = [['lamp', 'umber', 1], ['pond', 'jade'], ['paper', 'amber', 1], ['bronze', 'amber'], ['night', 'ivory']][i]; return `<div class="file ${light ? 'on-light' : ''}${i ? '' : ' open'}">${art(th, 8 + i * 9, { x: 560, y: 470, r: 200, far: .26, near: .32, low: 655 })}<h3><button aria-expanded="${!i}" aria-controls="skill-${i}">${n}</button></h3><div class="more" id="skill-${i}"><p>${t}</p><ul${l.length > 6 ? ' class="two"' : ''}>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>${piece(k, paint, '', 0)}</div>`; }).join('')}</div></div></section>

  <section id="mate" class="scene" style="--h:330"><div class="view"><div class="words" data-in=".5" data-out="2"><h2 class="turn">One move left</h2><p class="lead told">The king has nowhere to go. You finish it.</p><button class="play">Move the queen</button></div></div></section>

  <section id="contact"><div class="wrap"><p class="lead">If you have something to build, write to me. If you came to play, push a pawn.</p><p class="mail">${link([contact.email, 'mailto:' + contact.email])}</p>${links(contact.links).replace('</p>', '<button class="copy-it" data-text="' + contact.email + '">Copy the address</button></p>')}</div>${ending()}
    <ul class="note" aria-label="Credits"><li>Game by Gioachino Greco, 1620</li><li>Computer player by <a href="/engine/README.txt">Stockfish</a></li><li>Puzzles from <a href="https://lichess.org/training" target="_blank" rel="noopener">Lichess</a></li><li>Music by HOYO-MiX</li></ul></section>
</main>
<footer class="bar"><span class="score" aria-hidden="true"></span></footer>`;

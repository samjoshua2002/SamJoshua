// The page itself: flat drawn sections, with three openings into the 3D room where the game is played.
import { projects as P, more, iit, skills, contact } from './content.js';
import { art, castle, defs, dusk, watch } from './art.js';
import { ending } from './ending.js';

const link = ([t, u]) => `<a href="${u}"${/^http|pdf$/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`, links = l => `<p class="links">${l.map(link).join('')}</p>`, list = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const SIZE = { pawn: [509, 660], rook: [552, 740], knight: [618, 884], bishop: [552, 996], queen: [573, 1099], king: [594, 1260] };
/** A piece baked from the 3D set in the colours of the drawing it stands in. */
const piece = (kind, paint, cls = '', grow = .1) => { const [w, h] = SIZE[kind]; return `<img class="piece ${cls}"${grow ? ` data-grow="${grow}"` : ''} src="/pieces/${kind}-${paint}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`; };
const copy = p => `<h3>${p.name}</h3><p class="lead">${p.text}</p>`, built = p => `<p class="built">Built with ${p.built}.</p>`;
const say = (a, b, t) => `<p class="say" data-in="${a}" data-out="${b}">${t}</p>`;
const panel = (cls, inside) => `<article class="panel ${cls}">${inside}</article>`;
/** A live picture, drawn by fx.js. */
const live = (name, cls = '') => `<div class="picture ${cls}"><canvas data-fx="${name}" aria-hidden="true"></canvas></div>`;
/** The picture half of a panel. */
const view = (...parts) => `<div class="picture">${parts.join('')}</div>`;

const under = () => art('lamp', 23, { x: 755, y: 330, r: 250, far: x => x < 560 ? .28 : .62, near: x => x < 540 ? .32 : x > 900 ? .9 : .5 });
export const page = () => `${defs()}
<a class="skip" href="#projects">Skip to the projects</a>
<header><a class="name" href="#top">Sam Joshua</a><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav><div class="tools"><button class="joystick" aria-label="Play chess" title="Play chess"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.6" r="3.6"/><path d="M12 9.2v6.3"/><path d="M4 20.5v-1.4a3.6 3.6 0 0 1 3.6-3.6h8.8a3.6 3.6 0 0 1 3.6 3.6v1.4z"/><path d="M16.2 18.1h.01"/></svg></button><button class="sound" aria-pressed="false" aria-label="Turn sound on" title="Turn sound on"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path class="wave" d="M15.4 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="mute" d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/></svg></button></div></header>
<main>
  <section id="top" class="scene" style="--h:370"><div class="view"><div id="under" aria-hidden="true">${under()}</div><canvas id="horse" aria-hidden="true"></canvas>
    <div class="title"><h1 aria-label="Sam Joshua">${['Sam', 'Joshua'].map((w, k) => `<b>${[...w].map((c, i) => `<span style="--i:${i + k * 4}">${c}</span>`).join('')}</b>`).join(' ')}</h1><p class="lead">Full-stack developer in Chennai.</p></div>
    <div class="claim" data-in=".56" data-out="2"><h2>${'I build websites, and the machines that run them.'.split(' ').map(w => `<span>${w}</span>`).join(' ')}</h2><p class="lead">So far that includes three department websites at IIT Madras, an assistant that answers Instagram messages, and a server platform that repairs itself.</p></div></div></section>

  <section id="projects"><div class="hue on-light"><div class="stage"><div class="beside"><h2>Projects</h2><div class="copy">${copy(P.huefont)}${list(P.huefont.points)}${built(P.huefont)}${links(P.huefont.links)}</div></div><a class="shot" href="${P.huefont.links[0][1]}" target="_blank" rel="noopener"><img src="/sites/huefont.webp" width="2000" height="1250" alt="The HueFont website: See how any website is made."></a></div>${dusk('#130b07')}</div><div class="wrap"><div class="bento">
    ${panel('owls night', `${view(watch())}<div class="copy">${copy(P.threatowls)}${built(P.threatowls)}${links(P.threatowls.links)}</div>`)}
    ${panel('grey pond', `${view(castle())}<div class="copy">${copy(P.safegrey)}${built(P.safegrey)}${links(P.safegrey.links)}</div>`)}
    ${panel('chat on-light paper', `${art('paper', 5, { x: 735, y: 300, r: 235, from: 470, far: .5, near: .42 })}<div class="copy">${copy(P.chatter)}${list(P.chatter.points)}${built(P.chatter)}${links(P.chatter.links)}</div>
      <div class="picture">${piece('pawn', 'amber', 'asks', .12)}${piece('queen', 'umber', 'answers', .12)}<figure class="talk"><p class="them">Hi! What does a wedding shoot cost?</p><p class="us">Here is our price list. Would you like a quote for your date?</p><p class="them">Yes please. You can call me on this number.</p><p class="us">Thank you. Someone from the team will call you today.</p><figcaption>Lead saved: phone number, quote request</figcaption></figure></div>`)}
    ${panel('git bronze', `${live('squares')}<div class="copy"><h3>Everything else is on GitHub</h3>${links([['Open GitHub', contact.github]])}</div>`)}
    ${panel('host night', `${live('towers')}<div class="copy">${copy(P.hosting)}${list(P.hosting.points)}${built(P.hosting)}${links(P.hosting.links)}</div>`)}
    ${panel('puzzle on-light lamp2', `<div class="board-here"></div><div class="copy"><h3>Your turn</h3><p class="lead" role="status">Finding a puzzle.</p><p class="from"></p><p class="links"><button class="next">Another puzzle</button><button class="show">Show the move</button></p></div>`)}
    ${more.map(([n, d, u], i) => panel(`poster ${['night', 'lamp', 'pond', 'on-light paper'][i]}`, `${live(['letters', 'stems', 'dots', 'shelf'][i])}<div class="copy"><h3><a href="${u}" target="_blank" rel="noopener">${n}</a></h3><p>${d}</p></div>`)).join('')}
  </div></div></section>

  <section id="game" class="scene" style="--h:360"><div class="view">${say(.17, .31, 'White offers a pawn.')}${say(.38, .5, 'Black takes it.')}${say(.56, .7, 'White takes it back.')}${say(.77, .97, 'This game is about 400 years old. It still works.')}</div></section>

  <section id="work" class="on-light"><div class="wrap"><div class="head"><h2 class="kinetic">Work</h2><p class="lead">I build and look after department websites at IIT Madras, and the servers they run on.</p></div><div class="bento">
    ${panel('iit on-light paper', `${art('paper', 29, { from: 470, x: 740, y: 330, r: 250, far: .7, near: .55 })}<div class="copy"><h3>IIT Madras</h3><p class="lead">Websites for the Aerospace, Chemical and Civil Engineering departments, built with PHP, MySQL and JavaScript.</p>${list(iit)}</div>${view(...['p1', 'p2', 'p3'].map((c, i) => piece(['bishop', 'king', 'rook'][i], i === 1 ? 'umber' : 'amber', c, i === 1 ? .14 : .07)))}`)}
    ${panel('safe pond dark', `${view(art('koi:pond', 37, { x: 330 }), piece('rook', 'jade'))}<div class="copy"><h3>Their servers too</h3><p>I run the Ubuntu machines behind those sites. I found and removed unauthorised files, applied the PHP security patches and hardened the setup.</p></div>`)}
    ${panel('study lamp dark', `<div class="copy"><h3>Education</h3><dl><dt>B.E. in Computer Science and Engineering</dt><dd>Panimalar Institute of Technology, 2024. CGPA 8.55.</dd><dt>Java full-stack development</dt><dd>Greens Technologies, 2025.</dd></dl></div>`)}
  </div></div></section>

  <section id="skills"><div class="wrap"><h2 class="kinetic">Skills</h2><div class="files">${skills.map(([k, n, l, t], i) => { const [th, paint, light] = [['lamp', 'umber', 1], ['pond', 'jade'], ['paper', 'amber', 1], ['bronze', 'amber'], ['night', 'ivory']][i]; return `<div class="file ${light ? 'on-light' : ''}${i ? '' : ' open'}">${art(th, 8 + i * 9, { x: 560, y: 470, r: 200, far: .26, near: .32, low: 655 })}<h3><button aria-expanded="${!i}" aria-controls="skill-${i}">${n}</button></h3><div class="more" id="skill-${i}"><p>${t}</p><ul${l.length > 6 ? ' class="two"' : ''}>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>${piece(k, paint, '', 0)}</div>`; }).join('')}</div></div></section>

  <section id="mate" class="scene" style="--h:330"><div class="view"><div class="words" data-in=".5" data-out="2"><h2 class="turn">One move left</h2><p class="lead told">The king has nowhere to go. You finish it.</p><button class="play">Move the queen</button></div></div></section>

  <section id="contact" class="on-light"><div class="dawn" aria-hidden="true"><i data-move="-.12"></i></div><div class="wrap"><p class="lead">If you have something to build, write to me. If you came to play, push a pawn.</p><p class="mail">${link([contact.email, 'mailto:' + contact.email])}</p>${links(contact.links).replace('</p>', '<button class="copy-it" data-text="' + contact.email + '">Copy the address</button></p>')}</div>${ending()}
    <p class="note">The game on this page was written down by Gioachino Greco around 1620. The computer player is <a href="/engine/README.txt">Stockfish</a>, the puzzles are from <a href="https://lichess.org/training" target="_blank" rel="noopener">Lichess</a>, and the piano is <a href="/piano/LICENCE.txt">Alexander Holm’s Salamander Grand</a>.</p></section>
</main>
<footer class="bar"><span class="score" aria-hidden="true"></span></footer>`;

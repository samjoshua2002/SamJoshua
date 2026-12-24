// The room behind the page: the board, its lamp and the garden, seen through whichever opening is on screen.
import * as THREE from 'three';
import { PLAYS, SCORE, endOf } from './game.js';
import { SHOTS, shape, LAST, N, fly, plyAt } from './flight.js';
import { makeStage } from './stage.js';
import { makeFilm } from './film.js';
import { mono } from './theme.js';
import { LANTERNS } from './garden.js';
import * as sound from './sound.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * x * (x * (x * 6 - 15) + 10), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// The room wakes up once: dark, then the lanterns one by one, the paper windows, and last the lamp over the board. Seconds from the start.
const DAWN = { order: [5, 8, 3, 9, 7, 11, 4, 10, 1, 14, 0, 12, 2, 13, 6, 15], first: .55, windows: [1.9, 2.9], lamp: 3.2, move: 3.8, name: 5, end: 10 };
const LIT = LANTERNS.map((_, i) => { const n = DAWN.order.indexOf(i); return DAWN.first + n * .22 - n * n * .0045; });
/** A flame catching: a first flicker, a dip, then steady. */
const flare = s => s <= 0 ? 0 : s < .07 ? s / .07 * .7 : s < .15 ? .7 - (s - .07) / .08 * .5 : s < .4 ? .2 + smooth(.15, .4, s) * .95 : 1.15 - smooth(.4, 1.1, s) * .15;
export async function makeWorld(canvas, { still }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' }), phone = () => innerWidth / innerHeight < .9, lite = phone() || matchMedia('(pointer: coarse)').matches;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
  const stage = await makeStage(renderer, { lite }), film = makeFilm(renderer, { taps: lite ? 22 : 36, samples: lite ? 2 : 4, lite }), { cam } = stage, queen = PLAYS[LAST - 1].before.indexOf('f6'), king = PLAYS[LAST - 1].victim;
  // the moments something is put down
  const HEARD = PLAYS.flatMap(p => p.mate ? [[p.t0 + p.land - .12, 'down', 1], [p.t0 + p.down - .5, 'mate', 1]] : [[p.t0 + p.land - .14, 'down', .85], ...(p.tray ? [[p.t0 + p.down - .16, 'aside', .8]] : []), ...(p.movers.length > 1 ? [[p.t0 + p.dur - .14, 'down', .85]] : [])]).sort((a, b) => a[0] - b[0]);

  let W = 1, H = 1, quality = 1, refit = true, time = 0, pace = 0, now = null, clock = 0, flown = null, roll = 0, focus = 30, slow = 0, n = 0, easy = 0, raises = 2, drops = 0, base = 0, locked = false, hold = null, dawn = still ? DAWN.end : 0, shot = still ? 1 : 0, haste = 1; const lit = new Float32Array(LANTERNS.length);
  const F = new Float64Array(N), P = new THREE.Vector3(), L = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3(), foc = new THREE.Vector3(), ptr = { x: 0, y: 0, tx: 0, ty: 0 }, ray = new THREE.Raycaster(), at = new THREE.Vector2();
  function fit() { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.6, Math.sqrt((lite ? 1.2e6 : 2.3e6) / (W * H))) * quality, w = Math.round(W * d) & ~1, h = Math.round(H * d) & ~1; renderer.setPixelRatio(1); renderer.setSize(w, h, false); film.size(w, h); stage.size(w, h); }
  addEventListener('pointermove', e => { ptr.tx = e.clientX / W * 2 - 1; ptr.ty = 1 - e.clientY / H * 2; }, { passive: true });

  const world = {
    score: '', awake: still, won: false, played: false, hot: false,
    resize() { refit = true; },
    overQueen(e) { if (now !== 'mate' || world.played) return false; ray.setFromCamera(at.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); return ray.intersectObject(stage.men[queen], false).length > 0; },
    /** Draws one frame of scene `id` at `u`. Only called while an opening is on screen. */
    step(id, u, dt, real, dim = 1, flat = 0) {
      stage.studio = mono(); if (refit) { refit = false; fit(); } clock += dt; const kind = shape(), shot0 = SHOTS[kind], S = shot0[id]; dawn += dt * haste; world.awake = dawn > DAWN.name; for (let i = 0; i < lit.length; i++) lit[i] = flare(dawn - LIT[i]); stage.lights = lit; stage.garden.light(lit, smooth(...DAWN.windows, dawn));
      if (id === 'mate') { if (u > S.last) world.played = true; if (u < .42) world.played = false; }
      const ply = id === 'mate' && world.played ? LAST : S.self ? (still ? S.self : clamp(Math.floor((dawn - DAWN.move - 2.6) / 1.5) + 1, 0, S.self)) : plyAt(S, u), goal = endOf(ply);
      if (id !== now) { time = endOf(u > .5 ? ply : S.from); pace = 0; flown = null; now = id; }
      // the game follows the scroll at a walking pace, and speeds up or slows down gently
      const was = time, gap = goal - time; if (hold !== null) time = hold; else if (still) time = goal; else { const want = Math.sign(gap) * Math.min(1 + Math.max(0, Math.abs(gap) - 3) * .9, Math.abs(gap) * 60); pace += (want - pace) * Math.min(1, dt * 5); const next = time + dt * pace; time = gap > 0 ? Math.min(goal, Math.max(next, time)) : gap < 0 ? Math.max(goal, Math.min(next, time)) : goal; }
      const info = stage.pose(time); if (sound.on && time > was && time - was < .4) for (const [t, name, k] of HEARD) if (t > was && t <= time) name === 'mate' ? sound.mate() : sound.play(name, k, .97 + (t * 7 % 1) * .06);
      const shown = info.s >= (info.play.land ?? 0) * .6 ? info.play.ply : info.ply; world.score = shown ? SCORE[shown - 1] : ''; world.won = info.won;

      fly(S, u, F); P.set(F[0], F[1], F[2]); L.set(F[3], F[4], F[5]);
      // the grand opening: it starts down among the pieces and pulls back until the whole room is in view
      haste += ((id === 'top' ? 1 + 1.8 * smooth(.01, .12, u) : 4) - haste) * Math.min(1, dt * 1.6); shot = Math.min(1, shot + dt * haste / 9.5); // one unbroken shot of about nine seconds; scrolling hurries it gently, never at once
      const intro = still || id !== 'top' ? 0 : 1 - ease(shot); if (intro > 0) { P.lerp(v.set(...shot0.start), intro); P.y -= Math.sin(intro * Math.PI) * .7; L.lerp(v.set(...shot0.start.slice(3)), intro); }
      if (!still) { const k = P.distanceTo(L) * .008; P.x += Math.sin(clock * .27) * k; P.y += Math.sin(clock * .36 + 1) * k * .5; P.z += Math.cos(clock * .23) * k; const e = Math.min(1, dt * 1.8), free = 1 - Math.min(1, intro * 3); ptr.vx = (ptr.vx ?? 0) + (ptr.tx * free - (ptr.vx ?? 0)) * e * 2; ptr.vy = (ptr.vy ?? 0) + (ptr.ty * free - (ptr.vy ?? 0)) * e * 2; ptr.x += (ptr.vx - ptr.x) * e; ptr.y += (ptr.vy - ptr.y) * e; v.subVectors(P, L).applyAxisAngle(side.set(0, 1, 0), ptr.x * -.11); P.copy(L).add(v); P.y = Math.max(.75, P.y + ptr.y * -.35); }
      if (!flown) flown = P.clone(); side.subVectors(L, P).normalize().cross(v.set(0, 1, 0)); const slide = v.subVectors(P, flown).dot(side) / Math.max(dt, .001); flown.copy(P); roll += (clamp(-slide * .0026, -.05, .05) - roll) * Math.min(1, dt * 1.8);
      cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(L); if (!still) cam.rotateZ(roll); cam.aspect = W / H; const tall = clamp(1.35 / cam.aspect, 1, 2.1), tan = Math.tan(F[6] * Math.PI / 360) * (phone() ? tall * .86 : Math.max(1, 1.5 / cam.aspect)); cam.fov = Math.atan(tan) * 360 / Math.PI;
      phone() ? cam.setViewOffset(W, H, 0, (id === 'game' ? kind === 'tablet' ? .09 : .04 : .17) * H, W, H) : kind === 'tablet' ? cam.setViewOffset(W, H, id === 'mate' ? -.12 * W : id === 'top' ? -.06 * W : 0, (id === 'top' ? .13 * (1 - smooth(.2, .5, u)) : id === 'mate' ? .05 : .03) * H, W, H) : cam.setViewOffset(W, H, -F[7] * W, 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (id === 'top') foc.set(-1.5, 2, 5).lerp(L, Math.max(intro, smooth(.1, .4, u))); else foc.copy(L); const fd = Math.max(1.5, v.subVectors(foc, cam.position).dot(cam.getWorldDirection(side))); focus += (fd - focus) * (pace === 0 && clock < .1 ? 1 : Math.min(1, dt * 3));

      stage.power = smooth(DAWN.lamp - .6, DAWN.lamp + 2.6, dawn); const ready = id === 'mate' && u > .42 && !world.played; stage.spot.k += ((id === 'mate' && u > .4 ? .55 : 0) - stage.spot.k) * Math.min(1, dt * 1.6); stage.spot.at.copy(stage.men[king].position).lerp(stage.men[queen].position, .4).setY(0);
      stage.men[queen].material = ready ? stage.lit : stage.silver; stage.lit.userData.glow.value.set('#ff9d3d').multiplyScalar((.5 + .35 * Math.sin(clock * 2.2)) * (world.hot ? 1.7 : 1));
      stage.draw(film.target, clock, dt); film.u.uDim.value = dim; film.u.uFlat.value = flat; film.u.uMono.value = mono() ? 1 : 0; film.u.uGlow.value = .075; film.develop(cam, focus, clamp((id === 'top' ? .42 : .27) / focus, .004, .034) * (phone() ? .8 : 1), still ? 0 : clock, { sun: stage.studio ? stage.sun : null, dt: still ? 0 : dt, men: stage.men });

      // sharpness follows the machine: single hiccups are ignored, it climbs back when there is room, and it stays full if lowering it changed nothing
      if (!document.hidden && real < 70 && clock > 4 && !locked) { slow += real; if (++n === 90) { const f = slow / 90; easy = f < 17.5 ? easy + 1 : 0; if (f > 21) { if (!drops) base = f; if (drops === 3 && f > base * .85) { quality = 1; locked = refit = true; } else if (quality > .58) { drops++; quality *= .86; refit = true; } } else if (easy > 3 && quality < 1 && raises > 0) { raises--; easy = 0; quality = Math.min(1, quality / .86); refit = true; } n = slow = 0; } }
    },
    dev: { stage, film, renderer, get dawn() { return dawn; }, set dawn(t) { dawn = t; if (t > 10) shot = 1; }, get time() { return time; }, set time(t) { time = t; }, get quality() { return quality; }, set quality(q) { quality = q; refit = true; }, set hold(t) { hold = t; } },
  };
  fit(); stage.pose(0); renderer.compile(stage.scene, cam); return world;
}

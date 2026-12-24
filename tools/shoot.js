// Takes the pictures at the end of the page inside the 3D room itself, so every theme gets its own room, pieces and light there. Runs in the browser:
//   1. node tools/ending.mjs            waits for the pictures and packs them into public/ending
//   2. npm run dev, open the site, and in the console:  (await import('/tools/shoot.js')).shoot()
// The camera uses the same numbers as src/ending.js (vx, vy, k), so the buttons lie exactly on the pawns.
import * as THREE from 'three';
import { SQ, PIECES } from '../src/game.js';
const SHAPES = { wide: { vx: 850, vy: 215, k: .15, tall: .62, w: 2400, blur: .02 }, tall: { vx: 640, vy: 470, k: .2, tall: 1.8, w: 1500, blur: .011 } }, sleep = ms => new Promise(r => setTimeout(r, ms));
/** themes: 'mono', 'colour'. shots: 'base', a pawn 0-7 pushed, or g0-g7 for the two squares it can go to, glowing. */
export async function shoot({ themes = ['colour', 'mono'], shapes = ['wide', 'tall'], shots = ['base', 0, 1, 2, 3, 4, 5, 6, 7, 'g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7'], to = 'http://localhost:5199/', turn = 1.2 } = {}) {
  const { stage, film, renderer } = window.dev, root = document.documentElement, cam = stage.cam, canvas = renderer.domElement, sent = []; root.classList.add('playing'); await sleep(100); // the page stops drawing while we work
  const board = await new THREE.TextureLoader().loadAsync('/set/board.webp'); board.colorSpace = THREE.SRGBColorSpace; board.anisotropy = 12;
  const lights = [0, 1].map(() => { const l = new THREE.PointLight('#ff8a2a', 0, 9, 1.6); stage.scene.add(l); return l; }), rim = .058, squares = [0, 1].map(() => { const g = new THREE.PlaneGeometry(SQ * .985, SQ * .985).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: board, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; stage.scene.add(m); return m; });
  const fill = new THREE.PointLight('#ffc48a', 0, 40, 1.4); fill.position.set(-7, 9, -3); stage.scene.add(fill); // so the bronze pieces at the back stand out from the night
  for (const theme of themes) for (const shape of shapes) {
    const { vx, vy, k, tall, w, blur } = SHAPES[shape], D = 1 / k, ex = vx / 125, ey = vy / 125, h = Math.round(w * tall / 2) * 2, n = cam.near / D; stage.studio = theme === 'mono'; stage.photo = true; stage.power = 1; stage.lights = stage.lights.map(() => 1); stage.garden.light(stage.lights, 1); stage.spot.k = 0; stage.garden.group.rotation.y = shape === 'wide' ? turn : 0; /* the lanterns to the right, clear of the words */ fill.intensity = theme === 'colour' ? 95 : 0;
    renderer.setSize(w, h, false); film.size(w, h); stage.size(w, h);
    const aim = () => { cam.clearViewOffset(); cam.position.set((ex - 4) * SQ, ey * SQ, (3 + D) * SQ); cam.up.set(0, 1, 0); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective(-ex * n, (8 - ex) * n, (tall * 8 - ey) * n, -ey * n, cam.near, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
    for (const shot of shots) {
      stage.pose(0); PIECES.forEach((p, i) => { stage.men[i].visible = !(p.side === 'w' && p.kind !== 'pawn'); }); const lit = String(shot)[0] === 'g' ? +shot[1] : -1;
      if (typeof shot === 'number') stage.men[PIECES.findIndex(p => p.side === 'w' && p.kind === 'pawn' && p.at[0] === 'abcdefgh'[shot])].position.z -= 2 * SQ;
      squares.forEach((m, i) => { m.visible = lit >= 0; if (lit < 0) { lights[i].intensity = 0; return; } const x = (lit - 3.5) * SQ, z = (1.5 - i) * SQ; m.position.set(x, .012, z); lights[i].position.set(x, .55, z); lights[i].intensity = 18; m.material.color.set('#ff9a35').multiplyScalar(3.4);
        const uv = m.geometry.attributes.uv, s = (1 - 2 * rim) / 8; for (let q = 0; q < 4; q++) uv.setXY(q, rim + (lit + q % 2) * s, rim + ((q < 2 ? 1 : 0) + 2 + i) * s); uv.needsUpdate = true; });
      const U = film.u; U.uDim.value = 1; U.uFlat.value = 0; U.uMono.value = +stage.studio; U.uLens.value = 0; U.uGlow.value = .075;
      for (let i = 0; i < (shot === shots[0] ? 40 : 2); i++) { aim(); stage.draw(film.target, 7, .1); } film.develop(cam, (D + 2.4) * SQ, blur, 7, { sun: stage.studio ? stage.sun : null }); // the lanterns need a moment to warm up
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); const name = `${theme}-${shape}-${shot}`; await fetch(to + name, { method: 'POST', body: blob }); sent.push(name); await sleep(10);
    }
  }
  squares.forEach(m => stage.scene.remove(m)); [...lights, fill].forEach(l => stage.scene.remove(l)); stage.men.forEach(m => { m.visible = true; }); stage.photo = false; stage.garden.group.rotation.y = 0; film.u.uLens.value = 1; stage.studio = root.dataset.theme === 'mono'; window.dev.quality = window.dev.quality; root.classList.remove('playing'); return sent.length;
}

/** One picture of the room for the sign-in page, from any camera. men: which pieces stay, as [index in PIECES, x, z] in squares from the middle of the board. Gives back the picture as a blob. */
export async function still({ P, L, fov = 30, w = 2000, h = 1250, men, focus, blur = .03, turn = 1.2, warm = 95, type = 'image/png' }) {
  const { stage, film, renderer } = window.dev, root = document.documentElement, cam = stage.cam, canvas = renderer.domElement; root.classList.add('playing'); await sleep(60); const fill = new THREE.PointLight('#ffc48a', warm, 40, 1.4); fill.position.set(-7, 9, -3); stage.scene.add(fill);
  stage.studio = false; stage.photo = true; stage.power = 1; stage.lights = stage.lights.map(() => 1); stage.garden.light(stage.lights, 1); stage.garden.group.rotation.y = turn; stage.spot.k = 0; renderer.setSize(w, h, false); film.size(w, h); stage.size(w, h); stage.pose(0);
  stage.men.forEach((m, i) => { const at = men.find(x => x[0] === i); m.visible = !!at; if (at) { m.position.x = at[1] * SQ; m.position.z = at[2] * SQ; } });
  const U = film.u; U.uDim.value = 1; U.uFlat.value = 0; U.uMono.value = 0; U.uLens.value = 0; U.uGlow.value = .085; const was = cam.fov;
  for (let i = 0; i < 40; i++) { cam.clearViewOffset(); cam.fov = fov; cam.aspect = w / h; cam.position.set(...P); cam.up.set(0, 1, 0); cam.lookAt(...L); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); stage.draw(film.target, 7, .1); }
  film.develop(cam, focus, blur, 7, { sun: null }); const blob = await new Promise(r => canvas.toBlob(r, type));
  stage.scene.remove(fill); cam.fov = was; stage.men.forEach(m => { m.visible = true; }); stage.photo = false; stage.garden.group.rotation.y = 0; U.uLens.value = 1; stage.studio = root.dataset.theme === 'mono'; root.classList.remove('playing'); return blob;
}

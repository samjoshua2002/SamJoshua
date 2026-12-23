// An Italian Game from the manuscripts of Gioachino Greco, about 1620. White mates in twenty.
// This file works out where every piece is at any second of it, including the ones already taken.
import * as THREE from 'three';

export const SQ = 2.1, TABLE = -1.02;
const LINE = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1 h1f1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1', 'c4f7', 'e8f8', 'c1g5', 'c6e7', 'f3e5', 'a1d4', 'f7g6', 'd7d5', 'b3f3', 'c8f5', 'g6f5', 'd4e5', 'f5e6', 'e5f6', 'g5f6', 'g7f6', 'f3f6', 'f8e8', 'f6f7'];
export const SCORE = ['1. e4', '1… e5', '2. Nf3', '2… Nc6', '3. Bc4', '3… Bc5', '4. c3', '4… Nf6', '5. d4', '5… exd4', '6. cxd4', '6… Bb4+', '7. Nc3', '7… Nxe4', '8. O-O', '8… Nxc3', '9. bxc3', '9… Bxc3', '10. Qb3', '10… Bxa1', '11. Bxf7+', '11… Kf8', '12. Bg5', '12… Ne7', '13. Ne5', '13… Bxd4', '14. Bg6', '14… d5', '15. Qf3+', '15… Bf5', '16. Bxf5', '16… Bxe5', '17. Be6+', '17… Bf6', '18. Bxf6', '18… gxf6', '19. Qxf6+', '19… Ke8', '20. Qf7#'];
const back = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
export const PIECES = [...'abcdefgh'].flatMap((f, i) => [{ kind: back[i], side: 'w', at: f + 1 }, { kind: 'pawn', side: 'w', at: f + 2 }, { kind: 'pawn', side: 'k', at: f + 7 }, { kind: back[i], side: 'k', at: f + 8 }]);
export const at = s => new THREE.Vector3(('abcdefgh'.indexOf(s[0]) - 3.5) * SQ, 0, (4.5 - s[1]) * SQ);

// Captured pieces are set down in two neat rows beside the board: White's on the left, Black's on the right.
const tray = (side, n) => new THREE.Vector3(side === 'w' ? -11.25 : 11.25, TABLE, 7.35 - n * 2.1);

// ------------------------------------------------ the whole game on one clock, in seconds
export const PLAYS = []; let clock = 0; const seat = PIECES.map(p => p.at), rest = PIECES.map(() => null), taken = { w: 0, k: 0 };
LINE.forEach((mv, i) => {
  const ply = i + 1, movers = mv.split(' ').map(m => ({ i: seat.indexOf(m.slice(0, 2)), a: at(m.slice(0, 2)), b: at(m.slice(2)), to: m.slice(2) })), j = seat.indexOf(movers[0].to), kind = PIECES[movers[0].i].kind, dist = movers[0].a.distanceTo(movers[0].b);
  const play = { ply, movers, kind, dist, t0: clock, before: [...seat], aside: [...rest] };
  if (j >= 0) { const { side } = PIECES[j]; play.victim = j; play.tray = tray(side, taken[side]++); play.go = .5; play.land = 1.75; play.down = 2.75; play.dur = 2.95; seat[j] = null; rest[j] = play.tray; }
  else if (ply === LINE.length) { play.go = .1; play.land = 1.5; play.bow = 1.9; play.down = 4.1; play.dur = 4.6; play.victim = PIECES.findIndex((q, k) => q.side === 'k' && q.kind === 'king' && seat[k]); play.mate = true; }
  else { play.go = 0; play.land = 1.15 + dist * .025; play.dur = movers.length > 1 ? 2.2 : play.land; }
  movers.forEach(m => { seat[m.i] = m.to; }); clock += play.dur; play.t1 = clock; PLAYS.push(play);
});
export const endOf = ply => ply ? PLAYS[ply - 1].t1 : 0;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Starts and stops without a jolt: speed and acceleration are both zero at each end. */
const glide = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const Y = new THREE.Vector3(0, 1, 0), qb = new THREE.Quaternion(), ax = new THREE.Vector3(), dir = new THREE.Vector3();
export const facing = p => p.side === 'k' ? -Math.PI / 2 : Math.PI / 2;
function lean(m, d, angle) { ax.set(d.z, 0, -d.x); if (ax.lengthSq() > 1e-6) m.quaternion.premultiply(qb.setFromAxisAngle(ax.normalize(), angle)); }

/** Puts every piece where it stands at second t. Returns what is happening, for the camera and the sound. */
export function pose(meshes, t) {
  let k = 0; while (k < PLAYS.length - 1 && t >= PLAYS[k].t1) k++; const p = PLAYS[k], s = clamp(t - p.t0, 0, p.dur);
  meshes.forEach((m, i) => { m.position.copy(p.before[i] ? at(p.before[i]) : p.aside[i]); m.quaternion.setFromAxisAngle(Y, facing(PIECES[i])); });
  p.movers.forEach((v, n) => {
    const m = meshes[v.i], castle = n === 1, high = castle ? 6.2 : p.kind === 'knight' ? 2.7 : .22, e = castle ? glide(.75, p.dur, s) : glide(p.go, p.land, s); dir.subVectors(v.b, v.a).normalize();
    m.position.lerpVectors(v.a, v.b, e); m.position.y = Math.sin(e * Math.PI) ** 2 * high; lean(m, dir, Math.sin(e * Math.PI * 2) * (high > 1 ? -.09 : -.035));
  });
  if (p.tray) { // lifted off its square, carried across, set down: nobody is struck
    const m = meshes[p.victim], from = p.movers[0].b, e = glide(.3, 2.35, s), up = glide(0, 1.15, s), down = glide(1.55, p.down, s); dir.subVectors(p.tray, from).setY(0).normalize();
    m.position.lerpVectors(from, p.tray, e); m.position.y = 4.3 * up * (1 - down) + TABLE * down; lean(m, dir, Math.sin(e * Math.PI * 2) * -.1);
  }
  if (p.mate) { const m = meshes[p.victim], f = glide(p.bow, p.down, s), an = f * 1.42; dir.set(1, 0, -.12).normalize(); lean(m, dir, an); m.position.y += Math.sin(an) * .8 * (1 - .18 * f); m.position.addScaledVector(dir, f * .25); }
  return { ply: s >= p.dur ? k + 1 : k, play: p, s, won: !!p.mate && s > p.down };
}

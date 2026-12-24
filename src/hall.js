// The black and white theme's room: a round modern hall. Tall white fins stand in front of panels of light, giant pieces stand between them, and a polished black floor mirrors it all.
import * as THREE from 'three';
import { TABLE } from './game.js';

const PI = Math.PI, FINS = 44, R = 62, TALL = 52;
/** Where the giants stand: piece, colour, x, z, size, turn. Kept clear of every camera path. */
const GIANTS = [['king', 1, 25, -47, 5.6, .3], ['queen', 0, -4, -52, 5.6, 0], ['knight', 1, -27, -45, 6, 2.2], ['bishop', 0, 50, -20, 5.4, 0], ['rook', 1, 47, 31, 5.4, .4], ['rook', 0, -46, -26, 5.4, .4], ['pawn', 1, -52, -4, 5.6, 0], ['bishop', 1, -42, 33, 5.4, 0], ['king', 0, -15, 51, 5.6, 0], ['queen', 1, 10, 51, 5.4, 0], ['knight', 0, 36, 38, 5.8, 4.2], ['pawn', 0, 12, -46, 3.6, 0], ['pawn', 1, -31, 43, 3.4, 0]];

// Sunlight does not come from a point: a shadow is sharp where it starts and softens the further it falls. For the sun (marked by a radius of SOFT) the shader first
// feels out how far away the thing in the way is, by asking the shadow map at five depths, and then opens the blur to match.
export const SOFT = 999, SPAN = 140, NEAR = 1, FAR = 190; const AT = 'if ( frustumTest ) {', chunk = THREE.ShaderChunk.shadowmap_pars_fragment, i0 = chunk.indexOf(AT, chunk.indexOf('float getShadow( sampler2DShadow'));
if (!chunk.includes('sunPhi')) THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, i0) + `if ( frustumTest && shadowRadius > ${SOFT - 1}. ) {
  float sunPhi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, est = 0., top = 0., was = 0.; float deep[5]; deep[0] = .5; deep[1] = 2.5; deep[2] = 8.; deep[3] = 22.; deep[4] = 48.;
  for ( int k = 0; k < 5; k ++ ) { float s = 0., r = ( deep[k] * .042 + .05 ) / ${SPAN}.; for ( int j = 0; j < 4; j ++ ) s += ( 1. - 1. * texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( j, 4, sunPhi + float( k ) * 1.7 ) * r, shadowCoord.z - deep[k] / ${FAR - NEAR}. ) ) ) / 4.; est += s * ( deep[k] - was ); was = deep[k]; top = max( top, s ); }
  if ( top > .004 || texture( shadowMap, shadowCoord.xyz ) < 1. ) { float d = est / max( top, .05 ), w = d * .042 + .035; shadow = 0.; for ( int j = 0; j < SUN_TAPS; j ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( j, SUN_TAPS, sunPhi ) * w / ${SPAN}., shadowCoord.z - w * .35 / ${FAR - NEAR}. ) ); shadow /= float( SUN_TAPS ); }
} else `.replaceAll('SUN_TAPS', '22') + chunk.slice(i0);

export function makeHall({ GEO, white, black, lite, half }) {
  const group = new THREE.Group(), above = new THREE.Group(), m = new THREE.Object3D(), c = new THREE.Color(), step = 2 * PI / FINS; group.visible = false;
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, TALL, 6.5).translate(0, TALL / 2 + TABLE, 0), new THREE.MeshStandardMaterial({ color: '#d9d9d9', roughness: .82 }), FINS); fins.castShadow = true;
  // the panels are brightest near the ground, so the hall has a horizon
  const pg = new THREE.PlaneGeometry(2 * (R + 4) * Math.tan(step / 2) + .1, TALL, 1, 12).translate(0, TALL / 2 + TABLE, 0), shade = new Float32Array(pg.attributes.position.count * 3); for (let i = 0; i < shade.length / 3; i++) shade.fill(.16 + .84 * (1 - (pg.attributes.position.getY(i) - TABLE) / TALL) ** 1.7, i * 3, i * 3 + 3); pg.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const side = new Float32Array(FINS); // the hall is bright where the sun stands and falls away from it
  const panels = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true }), FINS);
  for (let i = 0; i < FINS; i++) {
    const a = i * step; m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); m.rotation.set(0, a, 0); m.updateMatrix(); fins.setMatrixAt(i, m.matrix);
    const b = a + step / 2; m.position.set(Math.sin(b) * (R + 4), 0, Math.cos(b) * (R + 4)); m.rotation.set(0, b + PI, 0); m.updateMatrix(); panels.setMatrixAt(i, m.matrix); panels.setColorAt(i, c.setScalar(0)); side[i] = .16 + .86 * (.5 + .5 * (Math.sin(b) * .977 + Math.cos(b) * .213)) ** 1.6;
  }
  fins.frustumCulled = panels.frustumCulled = false; above.add(fins, panels);
  for (const [kind, w, x, z, s, turn] of GIANTS) { const g = new THREE.Mesh(GEO[kind], w ? white : black); g.position.set(x, TABLE, z); g.scale.setScalar(s); g.rotation.y = turn; g.castShadow = g.receiveShadow = true; above.add(g); }
  // the primary colour: a thin strip of light around the foot of the board, and the light it throws on the polished floor
  const edge = new THREE.Group(), glowM = new THREE.MeshBasicMaterial({ color: '#000' }); for (let i = 0; i < 4; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + .1, .07, .07).translate(0, TABLE + .09, half), glowM); strip.rotation.y = i * PI / 2; edge.add(strip); }
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(half * 5, half * 5).rotateX(-PI / 2).translate(0, TABLE + .012, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, half_: { value: half } }, vertexShader: 'varying vec3 w; void main() { w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 w; uniform float k, half_; void main() { vec2 q = abs(w.xz) - half_; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); float g = (.9 * exp(-d * 2.6) + .2 * exp(-d * .62)) * step(0., d); gl_FragColor = vec4(vec3(1., .34, .035) * g * k, 1.); }' }));
  // a small warm lamp at the foot of every other fin: out of focus they open into soft discs
  const lampM = new THREE.InstancedMesh(new THREE.SphereGeometry(.36, 12, 8), new THREE.MeshBasicMaterial(), FINS / 2); for (let i = 0; i < FINS / 2; i++) { const a = i * 2 * step; m.position.set(Math.sin(a) * (R - 4.6), TABLE + .9 + (i % 3) * .5, Math.cos(a) * (R - 4.6)); m.rotation.set(0, 0, 0); m.updateMatrix(); lampM.setMatrixAt(i, m.matrix); lampM.setColorAt(i, c.setScalar(0)); } lampM.frustumCulled = false; above.add(lampM);
  // the floor is a dark sheet over a copy of the hall hanging upside down below it: that is its reflection
  const below = above.clone(); below.scale.y = -1; below.position.y = 2 * TABLE; below.traverse(o => { o.castShadow = o.receiveShadow = false; if (o.isInstancedMesh && o.instanceColor) o.instanceColor = o.count === FINS ? panels.instanceColor : lampM.instanceColor; });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 5, 96).rotateX(-PI / 2).translate(0, TABLE, 0), new THREE.MeshStandardMaterial({ color: '#0d0d0d', roughness: .5, transparent: true })); floor.receiveShadow = true; floor.renderOrder = -1;
  floor.material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }')
      // large slabs of black marble with pale veins and a hairline joint, every other one a little lighter
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 sl = vAt / 12.6 + .5, fw = fwidth(sl), ln = smoothstep(fw * 1.5 + .004, vec2(.0), min(fract(sl), 1. - fract(sl))); diffuseColor.rgb *= mix(.55, 1.5, mod(floor(sl.x) + floor(sl.y), 2.)); vec2 vm = vAt * .16 + hs(floor(sl)) * 40.; float wb = ns(vm * 1.1) * 1.5 + ns(vm * 5.) * .35, vein = pow(1. - abs(sin((vm.x + vm.y * .6 + wb) * 2.3)), 60.) * smoothstep(.35, .8, ns(vm * 1.1 + 9.)); diffuseColor.rgb += vec3(.1) * vein * smoothstep(90., 20., length(vViewPosition)); diffuseColor.rgb *= 1. - .7 * max(ln.x, ln.y);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); gl_FragColor.a = mix(.992, .88, fr);');
  };
  const sun = new THREE.DirectionalLight('#fff', 0); sun.position.set(68.4, 38, 14.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1536 : 2048); Object.assign(sun.shadow.camera, { left: -SPAN / 2, right: SPAN / 2, top: SPAN / 2, bottom: -SPAN / 2, near: NEAR, far: FAR }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .07; sun.shadow.radius = SOFT; sun.visible = false;
  group.add(above, below, floor, spill, edge); let was = -1;
  return {
    group, below, floor, spill, edge, sun,
    /** Panels come on one after another, from the lamps' own clock; then the light around the board, which breathes slowly with `t`. */
    update(lit, p, t) {
      let sum = 0; for (let i = 0; i < FINS; i++) { const k = lit[(i * 7) % lit.length] ?? 1; sum += k; panels.setColorAt(i, c.setScalar(.012 + 1.25 * k * side[i])); } const mean = sum / FINS; if (mean !== was) { panels.instanceColor.needsUpdate = lampM.instanceColor.needsUpdate = true; for (let i = 0; i < FINS / 2; i++) lampM.setColorAt(i, c.set('#ffa44a').multiplyScalar(14 * (lit[(i * 5) % lit.length] ?? 1))); was = mean; }
const glow = p * (1 + .12 * Math.sin(t * .8)); glowM.color.set('#ff9d2e').multiplyScalar(.02 + 6 * glow); spill.material.uniforms.k.value = 1.1 * glow; return mean * .3;
    },
  };
}

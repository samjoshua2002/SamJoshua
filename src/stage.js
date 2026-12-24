// The board under its lamp: metal pieces, wood, glass and light.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeGarden, DECK, WAVES } from './garden.js';
import { makeHall } from './hall.js';
import { SQ, TABLE, PIECES, pose } from './game.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HALF = 4 * SQ, RIM = HALF / (1 - 2 * .058);
export const WARM = '#ffe2bf';
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export async function makeStage(renderer, { lite = false } = {}) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .25, 260); scene.background = new THREE.Color(0, 0, 0);
  const tl = new THREE.TextureLoader(), tex = async (n, srgb, rep) => { const t = await tl.loadAsync(`/set/${n}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lite ? 4 : 12; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const load = f => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/set/${f}.glb`), [glb, lowGlb, board, boardD, table, tableD, metal, metalN, stone, stoneD] = await Promise.all([load('pieces'), load('pieces_low'), tex('board', 1), tex('board_d'), tex('table', 1, 1), tex('table_d', 0, 1), tex('metal', 0, 1), tex('metal_n', 0, 1), tex('stone', 1, 1), tex('stone_d', 0, 1)]), garden = makeGarden({ table, stone, stoneD, lite }); scene.add(garden.group);

  // ---------------------------------------------------------------- what the metal reflects: a lamp, two warm strips and a soft white panel
  const env = new THREE.Scene(), glow = (geo, col, k, x, y, z, tx = 0, ty = 1, tz = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(tx, ty, tz); env.add(m); return m; };
  glow(new THREE.CircleGeometry(2.3, 40), WARM, 34, -1.5, 15, 2); glow(new THREE.PlaneGeometry(13, 13), '#fff1e0', .22, 0, 16.5, 0); glow(new THREE.PlaneGeometry(.9, 11), '#ff9d47', 7, -15, 5, -7); glow(new THREE.PlaneGeometry(.7, 9), '#ffae62', 6, 14, 5, -9.5); glow(new THREE.PlaneGeometry(11, 9), '#e2e8fb', 2.5, -11, 7.5, 13); glow(new THREE.PlaneGeometry(9, 7), '#e8ecfa', 1.9, 9, 7, -14); glow(new THREE.PlaneGeometry(3.4, 8), '#eef0ff', 3.4, 15, 5.5, 8); glow(new THREE.PlaneGeometry(6, 3), '#e4ebff', 2.2, 4, 9, 15);
  const er = rng(4); for (let i = 0; i < 22; i++) { const a = er() * 2 * PI; glow(new THREE.CircleGeometry(.16 + er() * .2, 12), '#ffa14d', 16, Math.cos(a) * 16, .3 + er() * 3.4, Math.sin(a) * 16); } glow(new THREE.PlaneGeometry(40, 40), '#5a3218', .09, 0, -3.5, 0, 0, 0, 0);
  const pm = new THREE.PMREMGenerator(renderer), evening = pm.fromScene(env, .012).texture; scene.environment = evening;
  // the second theme's room: a white studio with large soft panels, and nothing in it but the board
  env.clear(); glow(new THREE.PlaneGeometry(60, 60), '#fff', .07, 0, 17, 0); glow(new THREE.PlaneGeometry(12, 9), '#fff', 7, -9, 13, 8); glow(new THREE.PlaneGeometry(3, 13), '#fff', 5, 16, 6, 5); glow(new THREE.PlaneGeometry(16, 3), '#fff', 3, 2, 8, -16); glow(new THREE.PlaneGeometry(2, 12), '#fff', 3, -16, 5, -5); glow(new THREE.PlaneGeometry(50, 50), '#ffffff', .05, 0, -4, 0, 0, 0, 0); glow(new THREE.PlaneGeometry(1.2, 14), '#fff', 9, 9, 6, 13); glow(new THREE.PlaneGeometry(9, .8), '#ffb566', 5, -8, 1, 14); const day = pm.fromScene(env, .02).texture; pm.dispose(); let studio = false;

  // ---------------------------------------------------------------- metal
  const star = { value: new THREE.Vector3() }; // the piece in the light: x, z, and how far the others step back into the dark
  const alloy = (color, rough, { warm = '#c98f4a', wear = 0, grade = .5 } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough }); m.userData.glow = { value: new THREE.Color(0, 0, 0) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tM: { value: metal }, tN: { value: metalN }, uWarm: { value: new THREE.Color(warm) }, uW: { value: new THREE.Vector2(wear, grade) }, uGlow: m.userData.glow, uStar: star });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 open; varying float vOpen; varying vec3 vP, vO; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen = open.r; vP = position; vO = normal; vAt = modelMatrix[3].xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vOpen; varying vec3 vP, vO; varying vec2 vAt; uniform vec3 uStar; uniform sampler2D tM, tN; uniform vec3 uWarm, uGlow; uniform vec2 uW; uniform mat3 normalMatrix;`)
        .replace('#include <map_fragment>', `vec3 wt = pow(abs(normalize(vO)), vec3(4.)); wt /= wt.x + wt.y + wt.z; vec3 mt = texture2D(tM, vP.zy * .31).rgb * wt.x + texture2D(tM, vP.xz * .31 + .4).rgb * wt.y + texture2D(tM, vP.xy * .31 + .7).rgb * wt.z;
          float lathe = texture2D(tM, vec2(.37, mix(vP.y, length(vP.xz), step(.72, wt.y)) * .55)).b; float hid = 1. - vOpen; diffuseColor.rgb *= mix(1., .32, smoothstep(.15, .85, hid)) * (1. - .22 * mt.r); diffuseColor.rgb = mix(diffuseColor.rgb, uWarm, uW.x * smoothstep(.45, .95, mt.r) * (1. - hid));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (mt.r - .42) * .26 + mt.g * .2 + (lathe - .5) * .1 + smoothstep(.3, .9, hid) * .2, .09, .85);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 on = normalize(vO), a = texture2D(tN, vP.zy * .31).rgb - .5, b = texture2D(tN, vP.xz * .31 + .4).rgb - .5, c = texture2D(tN, vP.xy * .31 + .7).rgb - .5; float lg = texture2D(tN, vec2(.37, vP.y * .55)).b - .5; vec3 g = wt.x * vec3(0., a.g, a.r) + wt.y * vec3(b.r, 0., b.g) + wt.z * vec3(c.r, c.g, 0.); g = g * .42 + vec3(0., lg * uW.y * (1. - wt.y), 0.); normal = normalize(normalMatrix * normalize(on - (g - on * dot(g, on)))) * faceDirection; }')
        .replace('#include <aomap_fragment>', 'float oc = mix(.12, 1., vOpen * vOpen); reflectedLight.indirectSpecular *= oc; reflectedLight.indirectDiffuse *= oc; reflectedLight.directSpecular *= mix(.35, 1., vOpen);')
        .replace('#include <opaque_fragment>', 'outgoingLight += uGlow * (pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.) * 1.6 + .06); outgoingLight *= 1. - .84 * uStar.z * smoothstep(.5, 1.7, distance(vAt, uStar.xy));\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'alloy'; return m;
  };
  const silver = alloy('#e4e4e6', .19, { warm: '#b9b0a2', wear: .2 }), bronze = alloy('#4a3323', .33, { warm: '#a8713a', wear: .55 }), lit = alloy('#e9c07c', .18, { warm: '#f0c98a', wear: .3 }), GEO = {};
  // lacquer for the studio: plain white, plain black, and the primary colour for the queen that is waiting
  const lacquer = (color, roughness, clearcoat) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: .12 }); m.userData.glow = { value: m.emissive }; return m; }, white = lacquer('#efece8', .38, .5), black = lacquer('#0b0b0c', .3, .9), amber = lacquer('#ffab45', .34, .6);
  // the pieces on the board get the same worked metal as in the other theme: brushed silver, and black steel rubbed bright at the edges
  const steel = alloy('#f4f3f1', .2, { warm: '#c9c4ba', wear: .22 }), jet = alloy('#3b3b41', .22, { warm: '#b4b4bc', wear: .6 });
  // the files store positions as small whole numbers; turn them back into real ones before scaling, or they are cut off
  const real = a => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i); } return new THREE.BufferAttribute(o, 3); }, LOW = {};
  for (const [file, into] of [[glb, GEO], [lowGlb, LOW]]) file.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry; o.updateWorldMatrix(true, false); g.setAttribute('position', real(g.attributes.position)); g.setAttribute('normal', real(g.attributes.normal)); g.applyMatrix4(o.matrixWorld); g.setAttribute('open', g.attributes.color); g.deleteAttribute('color'); g.computeBoundingSphere(); into[o.name] = g; });
  const men = PIECES.map(p => { const m = new THREE.Mesh(GEO[p.kind], p.side === 'w' ? silver : bronze); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; scene.add(m); return m; });

  // ---------------------------------------------------------------- board and table
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), mirrorM = { value: new THREE.Matrix4() };
  const stoneU = { value: 0 }; stone.repeat.set(1, 1);
  const wood = (map, data, rep, reflect) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: .4 }); m.color.setScalar(reflect ? 1.5 : 1.2); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tD2: { value: data }, tMirror: { value: mirror.texture }, uMirror: mirrorM, tS: { value: stone }, uStone: stoneU, tE: garden.U.tE, uT: garden.U.uT, uD: garden.U.uD });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vR; uniform mat4 uMirror;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp = modelMatrix * vec4(transformed, 1.); vW = wp.xyz; vR = uMirror * wp;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec4 vR; uniform sampler2D tD2, tMirror, tE; uniform sampler2D tS; uniform float uT, uD, uStone; ${reflect ? '' : WAVES}`)
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 dt = texture2D(tD2, vMapUv).rgb;' + (reflect ? `
          if (uStone > .5) { vec2 q = (vMapUv - .058) / .884 * 8., f = fwidth(q); vec2 e = abs(fract(q - .5) - .5) / f; float par = mod(floor(q.x) + floor(q.y), 2.), edge = max(abs(q.x - 4.), abs(q.y - 4.)), id = floor(q.x) * 3.1 + floor(q.y) * 7.7;
            vec3 lum = vec3(.3, .5, .2); float vein = texture2D(tS, vMapUv * 1.7 + fract(id * .37)).g, grain = dot(texture2D(map, vMapUv).rgb, lum) / max(.004, dot(textureLod(map, vMapUv, 6.).rgb, lum)); // the grain of the real wood, without its colour: pale ash and ebony
            grain = clamp(grain, .25, 1.9); vec3 sq = mix(vec3(.013) * grain * grain, vec3(.50) * mix(1., grain, .85) * (.82 + .3 * vein), par); sq *= .4 + .6 * smoothstep(.0, 1.6, min(e.x, e.y));
            float fe = abs(q.x - 4.) > abs(q.y - 4.) ? f.x : f.y, line = smoothstep(fe * 1.5, 0., abs(edge - 4.16) - .025) * min(1., .55 + .03 / fe); diffuseColor.rgb = mix(edge > 4. ? vec3(.010) * grain * grain : sq, vec3(1., .43, .08), line); dt.r = clamp(dt.r * .8, .14, .8); dt.b = 0.; }` : '')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(dt.r * 1.05, .12, .9);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = dt.b;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vW.y > ' + (reflect ? '-.5' : (TABLE - .05).toFixed(2)) + ') { vec2 e = vec2(1. / float(textureSize(tD2, 0).x), 0.); vec2 g = vec2(texture2D(tD2, vMapUv + e.xy).g - texture2D(tD2, vMapUv - e.xy).g, texture2D(tD2, vMapUv + e.yx).g - texture2D(tD2, vMapUv - e.yx).g) * .34; normal = normalize((viewMatrix * vec4(-g.x, 1., ' + (reflect ? '' : '-') + 'g.y, 0.)).xyz); }')
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse += diffuseColor.rgb * (vec3(1., .56, .235) * texture2D(tE, vW.xz / 124. + .5).g * 1.5 * step(-1.2, vW.y)) * uD; ${reflect ? '' : 'if (vW.y < -1.1) reflectedLight.indirectDiffuse += (diffuseColor.rgb + .012) * vec3(1., .56, .235) * caustic(vec2(vW.x + vW.z, vW.y * 1.8) * .5, uT) * (.35 + texture2D(tE, vW.xz * 1.12 / 124. + .5).r * 9.) * exp((-2.75 - vW.y) * .55);'}`)
        .replace('#include <opaque_fragment>', `${reflect ? 'vec2 mu = vR.xy / vR.w + normal.xz * .0; float nv = saturate(dot(normal, normalize(vViewPosition))), fr = .045 + .955 * pow(1. - nv, 5.); vec2 wob = (inverseTransformDirection(normal, viewMatrix)).xz * .05; vec3 mr = textureLod(tMirror, mu + wob, dt.r * 6.5).rgb; outgoingLight = mix(outgoingLight, outgoingLight * .35 + mr, clamp(fr * 2.4, 0., .82) * (1. - dt.r * .7));' : ''}\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'wood' + reflect; return m;
  };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(RIM * 2, RIM * 2).rotateX(-PI / 2), wood(board, boardD, 1, true)); top.receiveShadow = true;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(RIM * 2 + .12, -TABLE - .02, RIM * 2 + .12, 3, .09).translate(0, TABLE / 2 - .012, 0), new THREE.MeshStandardMaterial({ color: '#0d0907', roughness: .34 })); slab.castShadow = slab.receiveShadow = true;
  table.repeat.set(1.3, 1.3); const tg = new RoundedBoxGeometry(DECK.x * 2, 5, DECK.z * 2, 4, .16).translate(0, TABLE - 2.5, 0); { const p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 30, p.getZ(i) / 30); } const desk = new THREE.Mesh(tg, wood(table, tableD, 1, false)); desk.receiveShadow = true;
  const hall = makeHall({ GEO: { ...LOW, knight: GEO.knight }, white, black, lite, half: RIM + .06 }); scene.add(hall.group, hall.sun, hall.sun.target); const haze = new THREE.Fog(0, 30, 300), air = new THREE.Color(0, 0, 0);
  const ground = [top, slab, desk]; scene.add(...ground);

  // ---------------------------------------------------------------- light
  const key = new THREE.SpotLight(WARM, 9000, 90, .47, .62, 2); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); key.shadow.camera.near = 8; key.shadow.camera.far = 60; key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 5; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffb46b', .55); rim.position.set(-12, 7, -20); scene.add(rim);
  const lampY = 27, lamp = new THREE.Group(); { const shade = new THREE.Mesh(new THREE.LatheGeometry([[.5, 2.4], [.7, 2.2], [1.1, 1.7], [2.3, .5], [2.6, 0], [2.52, 0], [2.2, .5], [1, 1.6]].map(p => new THREE.Vector2(...p)), 64), new THREE.MeshStandardMaterial({ color: '#15100c', metalness: .8, roughness: .4, side: THREE.DoubleSide })); const bulb = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(WARM).multiplyScalar(14) })); bulb.position.y = .35; const cord = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 40, 8).translate(0, 22, 0), new THREE.MeshStandardMaterial({ color: '#000' })); lamp.add(shade, bulb, cord); lamp.position.set(-1.5, lampY, 2); lamp.userData.bulb = bulb; scene.add(lamp); }
  const beamU = { uK: { value: 1 }, uT: { value: 0 } }, beam = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 13.4, 28, 96, 1, true).translate(0, -14, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: beamU, vertexShader: 'varying vec3 vN, vE, vL; void main(){ vL = position; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vE = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float uK, uT; varying vec3 vN, vE, vL; float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float e = pow(abs(dot(normalize(vN), normalize(vE))), 2.6), y = -vL.y / 28.; float s = n(vL * vec3(.16, .1, .16) + vec3(uT * .12, uT * .05, 0.)) * .6 + n(vL * .5 - uT * .1) * .4; gl_FragColor = vec4(vec3(1., .80, .56) * e * (.3 + s) * mix(.20, .022, sqrt(max(0., y))) * smoothstep(1., .7, y) * uK, 1.); }` })); beam.position.copy(lamp.position); scene.add(beam);

  // small far lights, there to turn into soft discs when the camera focuses close
  const fr = rng(12), far = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial(), 46), o3 = new THREE.Object3D(), c3 = new THREE.Color(), farBase = []; for (let i = 0; i < 46; i++) { const a = fr() * PI * 2, d = 58 + fr() * 40; o3.position.set(Math.cos(a) * d, -4 + fr() ** 1.5 * 26, Math.sin(a) * d); o3.scale.setScalar(.10 + fr() * .16); o3.updateMatrix(); far.setMatrixAt(i, o3.matrix); c3.set(fr() < .7 ? '#ff9a3d' : '#ffd6a0').multiplyScalar(7 + fr() * 12); farBase.push(c3.clone()); far.setColorAt(i, c3); } far.frustumCulled = false; scene.add(far);

  const N = lite ? 260 : 620, dr = rng(8), dp = new Float32Array(N * 3), ds = new Float32Array(N); for (let i = 0; i < N; i++) { const y = dr() * 24, r = Math.sqrt(dr()) * (12.6 - y * .4), a = dr() * 2 * PI; dp.set([Math.cos(a) * r - 1.5 * y / 24, y, Math.sin(a) * r], i * 3); ds[i] = dr(); }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dustG.setAttribute('s', new THREE.BufferAttribute(ds, 1)); const dustU = { uT: { value: 0 }, uK: { value: 1 }, uH: { value: 900 } }, dust = new THREE.Points(dustG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: dustU, vertexShader: 'attribute float s; uniform float uT, uH; varying float vA; void main(){ vec3 p = position + vec3(sin(uT * .13 + s * 40.) * 1.2, mod(uT * (.05 + s * .12) + s * 9., 2.) - 1., cos(uT * .11 + s * 70.) * 1.2); vec4 m = modelViewMatrix * vec4(p, 1.); vA = (.35 + .65 * sin(uT * (.4 + s) + s * 90.)) * smoothstep(1.5, 5., -m.z); gl_Position = projectionMatrix * m; gl_PointSize = clamp(uH * .035 * (.5 + s) / -m.z, 1., 7.); }', fragmentShader: 'uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .8, .55) * smoothstep(.5, .1, d) * max(0., vA) * .5 * uK, 1.); }' })); dust.frustumCulled = false; scene.add(dust);

  // the dark ring where a piece meets the wood
  const strength = new Float32Array(32), shadeG = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2); shadeG.setAttribute('k', new THREE.InstancedBufferAttribute(strength, 1)); const shade = new THREE.InstancedMesh(shadeG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float k; varying float vK; varying vec2 vU; void main(){ vK = k; vU = position.xz; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vK; varying vec2 vU; void main(){ float r = length(vU); gl_FragColor = vec4(vec3(1. - vK * smoothstep(1., .42, r)), 1.); }' }), 32); shade.frustumCulled = false; scene.add(shade); const sm = new THREE.Matrix4();

  // ---------------------------------------------------------------- drawing
  const vc = new THREE.PerspectiveCamera(), tmp = V(), skipMirror = [...ground, hall.floor, hall.below, hall.spill, hall.edge, beam, dust, shade, ...garden.onlyDirect]; const lookAt = V(), UP = V(0, 1, 0);
  const api = {
    scene, cam, men, key, lamp, garden, sun: hall.sun, get silver() { return studio ? steel : silver; }, get lit() { return lit; }, power: 0, lights: [1],
    get studio() { return studio; },
    /** The evening garden, or the white studio. */
    set studio(on) {
      if (on === studio) return; studio = on; men.forEach((m, i) => { m.material = PIECES[i].side === 'w' ? api.silver : on ? jet : bronze; }); scene.environment = on ? day : evening; scene.background = on ? air : new THREE.Color(0, 0, 0);
      hall.group.visible = hall.sun.visible = on; scene.fog = on ? haze : null; stoneU.value = on ? 1 : 0; garden.group.visible = desk.visible = far.visible = !on; key.color.set(on ? '#fffaf5' : WARM); rim.color.set(on ? '#ffffff' : '#ffb46b'); slab.material.color.set(on ? '#060606' : '#0d0907');
    }, spot: { k: 0, at: V() }, /** For the pictures at the end of the page: every piece in full detail, and no lamp in view. */ photo: false,
    size(w, h) { mirror.setSize(Math.max(2, Math.round(w * (lite ? .35 : .5))), Math.max(2, Math.round(h * (lite ? .35 : .5)))); dustU.uH.value = h; },
    pose: time => pose(men, time),
    // pieces are drawn in full detail only up close
    draw(target, t, dt) {
      const p = api.power;
      key.position.set(-1.5, lampY, 2); const k = api.spot.k, mixed = (a, b) => a + (b - a) * k; star.value.set(api.spot.at.x, api.spot.at.z, k); key.target.position.copy(api.spot.at).multiplyScalar(k); key.angle = mixed(.47, .13); key.penumbra = mixed(.62, .8); key.intensity = p * mixed(8600, 13500); beam.scale.set(mixed(1, .36), 1, mixed(1, .36)); beam.quaternion.setFromUnitVectors(UP, tmp.subVectors(key.position, key.target.position).normalize()); garden.U.uD.value = mixed(1, .42); const low = studio || api.photo ? 0 : Math.min(1, Math.max(0, (24 - cam.position.y) / 8)); lamp.visible = low > .02; beamU.uK.value = p * low; beam.visible = low > .02; if (studio) scene.fog.color.copy(air.setScalar(.95 * hall.update(api.lights, p, t))); garden.update(t, dt, p); beamU.uT.value = dustU.uT.value = t; dustU.uK.value = p * low; lamp.userData.bulb.material.color.set(WARM).multiplyScalar(14 * p + .02);
      const e = garden.U.uE.value; scene.environmentIntensity = .012 + .15 * e * (1 - p) + (.028 + mixed(1.12, .62)) * p; rim.intensity = .5 * p + .16 * e * (1 - p); far.count = Math.round(46 * garden.U.uWin.value);
      if (studio) { garden.U.uD.value = 0; key.angle = mixed(.5, .16); key.penumbra = 1; dustU.uK.value = p * .8; key.intensity = p * mixed(2400, 6200); rim.intensity = .25 * p; hall.sun.intensity = 5.6 * p; scene.environmentIntensity = .02 + mixed(1.15, .8) * p; }
      men.forEach((m, i) => { const on = Math.max(Math.abs(m.position.x), Math.abs(m.position.z)) < 9.4, y = on ? 0 : TABLE, h = Math.max(0, m.position.y - y), r = 1.32 + h * .4, flat = Math.min(1, Math.max(0, m.matrixWorld.elements[5])); strength[i] = .8 * Math.exp(-h * 1.1) * (.25 + .75 * flat); shade.setMatrixAt(i, sm.makeScale(r, 1, r).setPosition(m.position.x, y + .004, m.position.z)); }); shade.instanceMatrix.needsUpdate = shadeG.attributes.k.needsUpdate = true;
      // the room again, seen from under the board, for its polish
      if (cam.position.y > .1) {
        cam.updateMatrixWorld(); vc.copy(cam); cam.getWorldDirection(tmp); lookAt.copy(cam.position).add(tmp); vc.position.set(cam.position.x, -cam.position.y, cam.position.z); vc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); vc.up.y *= -1; lookAt.y *= -1; vc.lookAt(lookAt); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
        mirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse); skipMirror.forEach(m => { m.userData.s = m.visible; m.visible = false; }); men.forEach(m => { m.userData.v = m.visible; if (m.position.y < -.15) m.visible = false; }); men.forEach((m, i) => { m.geometry = LOW[PIECES[i].kind]; }); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, vc); men.forEach((m, i) => { m.geometry = (api.photo || m.position.distanceTo(cam.position) < (lite ? 6 : 11) ? GEO : LOW)[PIECES[i].kind]; }); skipMirror.forEach(m => { m.visible = m.userData.s; }); lamp.visible = beam.visible = low > .02; men.forEach(m => { m.visible = m.userData.v; });
      } else renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam);
    },
  };
  return api;
}

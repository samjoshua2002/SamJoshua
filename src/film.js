// The camera's film stock: depth of field, glow, grain and grading, done after the 3D is drawn.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function makeFilm(renderer, { taps = 48, samples = 4 } = {}) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false }, scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const a = new THREE.WebGLRenderTarget(4, 4, half), b = new THREE.WebGLRenderTarget(4, 4, half), f = new THREE.WebGLRenderTarget(4, 4, half), g = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, half));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
  const u = { tC: { value: scene.texture }, tD: { value: scene.depthTexture }, uN: { value: .1 }, uF: { value: 100 }, uFocus: { value: 10 }, uAp: { value: .2 }, uPx: { value: new THREE.Vector2() }, uPI: { value: new THREE.Matrix4() }, uS: { value: 1 }, tO: { value: null } }, o = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, format: THREE.RedFormat }); u.tO.value = o.texture;
  const mk = (frag, more = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...u, ...more }, vertexShader: VERT, fragmentShader: `varying vec2 vU; uniform sampler2D tC, tD; uniform float uN, uF, uFocus, uAp; uniform vec2 uPx;
    float dist(vec2 p){ float z = texture2D(tD, p).x; return uN * uF / (uF - z * (uF - uN)); }
    float coc(float d){ return clamp(uAp * (d - uFocus) / d, -1., 1.); } ${frag}` });
  // ambient occlusion: how much of the space around each point is filled by something close
  const crevice = mk(`uniform mat4 uPI; uniform float uS; vec3 at(vec2 p){ vec4 q = uPI * vec4(vec3(p, texture2D(tD, p).x) * 2. - 1., 1.); return q.xyz / q.w; }
    void main(){ vec3 p = at(vU), n = normalize(cross(dFdx(p), dFdy(p))); float R = .95, px = min(R * uS / -p.z, .16), k = 0., a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831; if (-p.z > 70.) { gl_FragColor = vec4(1.); return; }
      for (int i = 0; i < 8; i++) { a += 2.39996; vec2 q = vU + vec2(cos(a) * uPx.x / uPx.y, sin(a)) * px * sqrt((float(i) + .5) / 8.); vec3 d = at(q) - p; float l = dot(d, d); k += max(0., dot(d, n) - .012 * -p.z * .12 - .015) / (l + .05) * smoothstep(R * R * 1.6, 0., l); } gl_FragColor = vec4(max(.16, pow(max(0., 1. - k * .172), 1.35))); }`);
  const OPEN = 'uniform sampler2D tO; float open(vec2 p, vec3 c){ float s = 0.; for (int i = 0; i < 4; i++) s += texture2D(tO, p + (vec2(float(i % 2), float(i / 2)) - .5) * uPx * 4.).r; return mix(s * .25, 1., smoothstep(.5, 2.2, max(c.r, c.g))); }';
  // half size, with how blurred each pixel should be kept in alpha
  const prep = mk(OPEN + 'void main(){ vec3 c = vec3(0.); float w = 0., k = 0., near = 0.; for (int i = 0; i < 4; i++) { vec2 p = vU + (vec2(float(i % 2), float(i / 2)) - .5) * uPx; vec3 s = min(texture2D(tC, p).rgb, vec3(18.)); float q = 1. / (1. + max(s.r, max(s.g, s.b)) * .15), e = coc(dist(p)); c += s * q; w += q; k += e * .25; near = min(near, e); } c /= w; gl_FragColor = vec4(c * open(vU, c), near < -.1 ? near : k); }');
  // one pass that gathers in a golden-angle spiral, so bright points open into round discs
  const blur = mk(`uniform sampler2D tA; uniform vec2 uR; void main(){ vec4 m = texture2D(tA, vU); float self = abs(m.a), tot = 1., cover = self, a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831; vec3 col = m.rgb;
    for (int i = 1; i <= TAPS; i++) { a += 2.39996; float r = sqrt(float(i) / float(TAPS)); vec4 s = texture2D(tA, vU + vec2(cos(a), sin(a)) * r * uR); float size = abs(s.a); if (s.a > m.a && s.a > 0.) size = min(size, self * 1.6); float k = smoothstep(r - .12, r + .12, size); col += mix(col / tot, s.rgb, k); cover += mix(cover / tot, size, k); tot += 1.; }
    gl_FragColor = vec4(col / tot, cover / tot); }`.replaceAll('TAPS', taps), { tA: { value: a.texture }, uR: { value: new THREE.Vector2() } });
  // closes the gaps between those samples
  const fill = mk('uniform sampler2D tA; uniform vec2 uR; void main(){ vec4 m = texture2D(tA, vU), s = m; float t = 1.; for (int i = 0; i < 12; i++) { float a = float(i) * .5236, q = i % 2 == 0 ? 1. : .55; vec4 c = texture2D(tA, vU + vec2(cos(a), sin(a)) * uR * m.a * q); float k = smoothstep(.0, .5, c.a / max(m.a, .02)); s += c * k; t += k; } gl_FragColor = s / t; }', { tA: { value: b.texture }, uR: { value: new THREE.Vector2() } });
  const down = mk('uniform sampler2D tA; uniform vec2 uR; uniform float uCut; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3), float(i / 3)) - 1.; float w = (2. - abs(o.x)) * (2. - abs(o.y)) / 16.; c += texture2D(tA, vU + o * uR).rgb * w; } float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(uCut, uCut + 1.2, l + step(uCut, .001) * 9.), 1.); }', { tA: { value: null }, uR: { value: new THREE.Vector2() }, uCut: { value: 1 } });
  // the glow is added back up from the smallest copy to the largest through a soft filter, so it stays round
  const TENT = 'vec3 tent(sampler2D t, vec2 p, vec2 r){ vec3 c = vec3(0.); for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3), float(i / 3)) - 1.; c += texture2D(t, p + o * r).rgb * (2. - abs(o.x)) * (2. - abs(o.y)) / 16.; } return c; }';
  const up = mk(TENT + ' uniform sampler2D tA; uniform vec2 uR; uniform float uW; void main(){ gl_FragColor = vec4(tent(tA, vU, uR) * uW, 1.); }', { tA: { value: null }, uR: { value: new THREE.Vector2() }, uW: { value: 1 } }); up.blending = THREE.CustomBlending; up.blendSrc = up.blendDst = THREE.OneFactor; up.transparent = true;
  const lens = mk(TENT + OPEN + `uniform sampler2D tB, g0; uniform vec2 uG; uniform float uT, uGlow, uDim, uFlat; uniform vec2 uFull;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 aces(vec3 v){ v = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777) * v; vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * (a / b), 0., 1.); }
    void main(){ vec2 c = vU - .5; float r2 = dot(c, c); vec2 sh = c * r2 * .006; vec4 bl = texture2D(tB, vU); float k = smoothstep(.05, .22, max(bl.a, abs(coc(dist(vU)))));
      vec3 s = vec3(texture2D(tC, vU + sh).r, texture2D(tC, vU).g, texture2D(tC, vU - sh).b); s *= open(vU, s); vec3 col = mix(s, bl.rgb, k);
      col += tent(g0, vU, uG) * .5 * uGlow;
      col *= mix(1., smoothstep(.62, .06, r2), .72); col = aces(col * 1.05 * uDim); float l = dot(col, vec3(.3, .6, .1)); col = mix(col, col * vec3(1.03, .995, .95), smoothstep(.1, .7, l)); col = mix(col + vec3(.0025, .0025, .0035), col, smoothstep(0., .2, l));
      col = pow(col, vec3(1. / 2.2)); if (uFlat > 0.) { float q = pow(dot(col, vec3(.35, .5, .15)), .8) * 1.12, e = fwidth(q) * .8 + .004; const vec3 A = vec3(.102, .051, .024), B = vec3(.220, .125, .059), C = vec3(.420, .208, .082), D = vec3(.690, .353, .133), E = vec3(.953, .635, .306), F = vec3(1., .878, .690);
        vec3 p = mix(A, B, smoothstep(.10 - e, .10 + e, q)); p = mix(p, C, smoothstep(.22 - e, .22 + e, q)); p = mix(p, D, smoothstep(.38 - e, .38 + e, q)); p = mix(p, E, smoothstep(.56 - e, .56 + e, q)); p = mix(p, F, smoothstep(.78 - e, .78 + e, q)); col = mix(mix(col, p, min(uFlat, 1.)), B, max(0., uFlat - 1.)); } col += (h(gl_FragCoord.xy + fract(uT) * 417.) - .5) * .034 * (1. - l * .6) * (1. - uFlat); gl_FragColor = vec4(col, 1.); }`, { tB: { value: b.texture }, g0: { value: g[0].texture }, uG: { value: new THREE.Vector2() }, uT: { value: 0 }, uGlow: { value: .1 }, uDim: { value: 1 }, uFlat: { value: 0 }, uFull: { value: new THREE.Vector2() } });
  let W = 4, H = 4; const run = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, cam); };
  return {
    target: scene, u: lens.uniforms,
    size(w, h) { W = w; H = h; scene.setSize(w, h); o.setSize(w >> 1, h >> 1); a.setSize(w >> 1, h >> 1); b.setSize(w >> 1, h >> 1); f.setSize(w >> 1, h >> 1); g.forEach((t, i) => t.setSize(Math.max(2, w >> (2 + i)), Math.max(2, h >> (2 + i)))); u.uPx.value.set(1 / w, 1 / h); },
    /** focus: distance that is sharp. blurMax: blur radius of something infinitely far, as a share of the picture's height. */
    develop(camera, focus, blurMax, t) {
      const R = .042; u.uN.value = camera.near; u.uF.value = camera.far; u.uFocus.value = focus; u.uAp.value = blurMax / R; u.uPI.value.copy(camera.projectionMatrixInverse); u.uS.value = camera.projectionMatrix.elements[5] * .5; run(crevice, o); run(prep, a); blur.uniforms.uR.value.set(R * H / W, R); run(blur, b); fill.uniforms.uR.value.set(R * H / W, R).multiplyScalar(2.6 / Math.sqrt(taps)); run(fill, f); fill.uniforms.tA.value = f.texture; fill.uniforms.uR.value.multiplyScalar(.45); run(fill, b); fill.uniforms.tA.value = b.texture;
      let src = b.texture, sw = W >> 1, sh = H >> 1; g.forEach((q, i) => { down.uniforms.tA.value = src; down.uniforms.uR.value.set(1.4 / sw, 1.4 / sh); down.uniforms.uCut.value = i ? 0 : .8; run(down, q); src = q.texture; sw = q.width; sh = q.height; });
      for (let i = 4; i > 0; i--) { up.uniforms.tA.value = g[i].texture; up.uniforms.uR.value.set(1.1 / g[i].width, 1.1 / g[i].height); up.uniforms.uW.value = [0, 1.6, 1.375, 1.18, .6][i]; run(up, g[i - 1]); } lens.uniforms.uG.value.set(1 / g[0].width, 1 / g[0].height);
      lens.uniforms.uT.value = t; run(lens, null);
    },
  };
}

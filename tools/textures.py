# Paints the wood and metal textures (numpy only). Writes raw files that tools/textures.mjs turns into webp.
#   Blender --background --factory-startup --python tools/textures.py -- outdir
import numpy as np, sys, os
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(1858)
def noise(w, h, fx, fy, seed):
    """Smooth noise that tiles: fx by fy cells across a w by h picture."""
    r = np.random.default_rng(seed).random((fy, fx)); y, x = np.mgrid[0:h, 0:w]; u, v = x / w * fx, y / h * fy; i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; a, b = a * a * a * (a * (a * 6 - 15) + 10), b * b * b * (b * (b * 6 - 15) + 10); i1, j1 = (i + 1) % fx, (j + 1) % fy
    return (r[j % fy, i % fx] * (1 - a) + r[j % fy, i1] * a) * (1 - b) + (r[j1, i % fx] * (1 - a) + r[j1, i1] * a) * b
def fbm(w, h, fx, fy, seed, n=5): return sum(noise(w, h, fx * 2 ** k, fy * 2 ** k, seed + k) * .5 ** (k + 1) for k in range(n)) / (1 - .5 ** n)
def ramp(t, stops): t = np.clip(t, 0, 1); xs = [s[0] for s in stops]; return np.stack([np.interp(t, xs, [s[1][c] for s in stops]) for c in range(3)], -1)
def wood(w, h, seed, stops, rings=9):
    """A plank with its grain along x: growth rings, long fibres and small dark pores. Returns colour, height."""
    y = np.mgrid[0:h, 0:w][0] / h; warp = fbm(w, h, 1, 3, seed, 3) * .26 + noise(w, h, 3, 11, seed + 20) * .035; r = (y + warp) * rings; ring = r % 1; ring = np.where(ring < .82, ring / .82, (1 - ring) / .18) ** 1.6
    fibre = fbm(w, h, 6, 190, seed + 31, 3); pore = noise(w, h, 90, min(h // 2, 500), seed + 41) * noise(w, h, 30, 260, seed + 43); pore = np.clip((pore - .5) * 5, 0, 1); broad = fbm(w, h, 2, 6, seed + 51, 3)
    t = ring * .40 + fibre * .62 + broad * .30 - .20; c = ramp(t, stops) * (1 - .55 * pore[..., None]); return c, np.clip(.62 + fibre * .3 - ring * .12 - pore * .6, 0, 1)
def save(name, a): a = np.clip(a * 255 + rng.random(a.shape) - .5, 0, 255).astype(np.uint8); a.tofile(f'{OUT}/{name}_{a.shape[1]}x{a.shape[0]}x{a.shape[2]}.raw')

# ---- the board: 64 squares cut from two planks, a black frame and a thin brass inlay
N = 2048; F = int(N * .058); S = (N - 2 * F) / 8
light = [(0, (.24, .135, .075)), (.45, (.42, .255, .145)), (.75, (.54, .345, .205)), (1, (.64, .435, .275))]; dark = [(0, (.050, .038, .033)), (.5, (.105, .072, .056)), (1, (.185, .125, .092))]
W = [[wood(1024, 1024, 100 + 60 * k, light, 11) for k in range(3)], [wood(1024, 1024, 700 + 60 * k, dark, 12) for k in range(3)]]
col = np.zeros((N, N, 3)); rough = np.full((N, N), .3); height = np.full((N, N), .6); metal = np.zeros((N, N))
fc, fh = wood(N, F, 1500, dark, 2); ring = np.zeros((N, N, 3)); rh = np.zeros((N, N)); ring[:F] = fc; rh[:F] = fh; ring[-F:] = fc[::-1, ::-1]; rh[-F:] = fh[::-1]
yy, xx = np.mgrid[0:N, 0:N]; fcT, fhT = np.transpose(fc, (1, 0, 2)), fh.T; L = (xx < F) & (xx <= yy) & (xx <= N - 1 - yy); ring[:, :F][L[:, :F]] = fcT[L[:, :F]]; rh[:, :F][L[:, :F]] = fhT[L[:, :F]]; Rr = L[:, ::-1]; ring[:, -F:][Rr[:, -F:]] = fcT[:, ::-1][Rr[:, -F:]]; rh[:, -F:][Rr[:, -F:]] = fhT[:, ::-1][Rr[:, -F:]]
col[:] = ring * .8; height[:] = rh
for i in range(8):
    for j in range(8):
        x0, y0, x1, y1 = [int(round(F + S * q)) for q in (i, j, i + 1, j + 1)]; c, h = W[(i + j) % 2][rng.integers(3)]; w, hh = x1 - x0, y1 - y0; a, b = rng.integers(0, 1024 - w), rng.integers(0, 1024 - hh); c, h = c[b:b + hh, a:a + w], h[b:b + hh, a:a + w]
        if rng.random() < .5: c, h = c[:, ::-1], h[:, ::-1]
        col[y0:y1, x0:x1] = c * (.86 + rng.random() * .28); height[y0:y1, x0:x1] = h
        for q in (slice(y0, y0 + 2), slice(y1 - 1, y1)): height[q, x0:x1] = .1; col[q, x0:x1] *= .35
        for q in (slice(x0, x0 + 2), slice(x1 - 1, x1)): height[y0:y1, q] = .1; col[y0:y1, q] *= .35
edge = np.minimum(np.minimum(xx, N - 1 - xx), np.minimum(yy, N - 1 - yy)); inlay = (edge > F - 15) & (edge < F - 8); metal[inlay] = 1; col[inlay] = (.72, .50, .24); height[inlay] = .7
def scratches(n, w, h, seed, long=(.03, .25), curve=.3):
    r = np.random.default_rng(seed); a = np.zeros((h, w))
    for _ in range(n):
        m = int(r.uniform(*long) * w); t = np.arange(m) * .8; an = r.uniform(0, 2 * np.pi); bend = r.normal(0, curve) / max(m, 1); th = an + bend * t; x = (r.uniform(0, w) + np.cumsum(np.cos(th)) * .8).astype(int) % w; y = (r.uniform(0, h) + np.cumsum(np.sin(th)) * .8).astype(int) % h; a[y, x] = np.maximum(a[y, x], r.uniform(.2, 1) * np.sin(np.linspace(0, np.pi, m)) ** .5)
    return a
smudge = fbm(N, N, 5, 5, 2000, 5); scr = scratches(520, N, N, 2100); rough = .20 + .22 * smudge + (1 - height) * .16 + scr * .22; rough[inlay] = .28 + .1 * smudge[inlay]; height = height - scr * .10
save('board', col); save('board_d', np.stack([rough, height, metal], -1))

# ---- the table: long dark planks
T = 1536; tc = np.zeros((T, T, 3)); th = np.zeros((T, T)); stops = [(0, (.055, .037, .028)), (.5, (.135, .085, .058)), (1, (.235, .150, .100))]
for k in range(5):
    y0, y1 = k * T // 5, (k + 1) * T // 5; c, h = wood(T, y1 - y0, 3000 + k * 70, stops, 5); s = rng.integers(T); tc[y0:y1] = np.roll(c, s, 1) * (.75 + rng.random() * .5); th[y0:y1] = np.roll(h, s, 1); th[y0:y0 + 3] = 0; tc[y0:y0 + 3] *= .2
sc = scratches(300, T, T, 3600); save('table', tc); save('table_d', np.stack([.30 + .30 * fbm(T, T, 4, 4, 3700, 5) + (1 - th) * .2 + sc * .2, th - sc * .12, np.zeros((T, T))], -1))

# ---- metal: smudges and wear (red), fine scratches (green), the marks a lathe leaves (blue)
M = 1024; turned = np.repeat(np.random.default_rng(5).random((M, 1)), M, 1); turned = turned * .5 + noise(M, M, 3, M // 3, 4001) * .3 + noise(M, M, 2, 90, 4002) * .35; sm = fbm(M, M, 4, 4, 4100, 6); spots = np.clip((noise(M, M, 90, 90, 4200) * noise(M, M, 31, 31, 4300) - .5) * 5, 0, 1); hair = np.maximum(scratches(700, M, M, 4400, (.02, .22), .25), scratches(26, M, M, 4500, (.1, .5), .5))
save('metal', np.stack([np.clip((sm - .25) * 1.7, 0, 1) * .85 + spots * .3, np.clip(hair + spots * .35, 0, 1), np.clip(turned, 0, 1)], -1)); 
def soft(a): return (a * 2 + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 6
hh = soft(np.clip(hair + spots * .35, 0, 1)); gx, gy = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) / 2, (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) / 2; gl = (np.roll(turned, -1, 0) - np.roll(turned, 1, 0)) / 2
save('metal_n', np.stack([.5 + gx, .5 + gy, .5 + gl], -1)); 
# ---- pond floor: rounded pebbles (nearest and second-nearest stone at each point)
Q = 1024; C = 30; r2 = np.random.default_rng(31); ox, oy, tone, warm = [r2.random((C, C)) for _ in range(4)]; gy2, gx2 = np.mgrid[0:Q, 0:Q] / Q * C; ci, cj = gx2.astype(int), gy2.astype(int); d1 = np.full((Q, Q), 9.); d2 = d1.copy(); who = np.zeros((Q, Q), int)
for a in (-1, 0, 1):
    for b in (-1, 0, 1):
        i, j = (ci + a) % C, (cj + b) % C; d = np.hypot(ci + a + .15 + ox[j, i] * .7 - gx2, (cj + b + .15 + oy[j, i] * .7 - gy2) * 1.12); new = d < d1; d2 = np.where(new, d1, np.minimum(d2, d)); who = np.where(new, j * C + i, who); d1 = np.where(new, d, d1)
dome = np.clip((d2 - d1) * 2.1, 0, 1) ** .55; tn, wm = tone.ravel()[who], warm.ravel()[who]; grain = fbm(Q, Q, 24, 24, 5000, 4); shade = (.16 + .46 * tn ** 1.6) * (.7 + .6 * grain); base = np.stack([shade * (1 + .22 * wm), shade * (1 + .06 * wm), shade * (.94 - .16 * wm)], -1); save('stone', base * (.12 + .88 * dome[..., None])); save('stone_d', np.stack([.35 + .3 * grain, dome * .85 + grain * .15, dome * 0], -1)); print('textures done')

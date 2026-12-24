# Draws the two woods of the second theme: (needs numpy, which Blender has: Blender --background --python tools/wood.py -- out_dir; tools/studio.mjs packs them)
import numpy as np, sys, struct, zlib
rng = np.random.default_rng(7); W, H = 1024, 512
def noise(cx, cy, seed):
    g = np.random.default_rng(seed).random((cy, cx)); x = np.arange(W) * cx / W; y = np.arange(H) * cy / H; i, j = x.astype(int), y.astype(int); f = lambda t: t * t * (3 - 2 * t); u, v = f(x - i)[None], f(y - j)[:, None]
    a = lambda dj, di: g[(j + dj) % cy][:, (i + di) % cx]; return (a(0, 0) * (1 - u) + a(0, 1) * u) * (1 - v) + (a(1, 0) * (1 - u) + a(1, 1) * u) * v
def wood(dark, light, seed):
    warp = noise(3, 5, seed) * 1.1 + noise(6, 14, seed + 1) * .35; Y = np.arange(H)[:, None] / H; ring = .5 + .5 * np.sin((Y * 13 + warp * .7) * 2 * np.pi); fibre = noise(10, 256, seed + 2) * .6 + noise(26, 500, seed + 3) * .4; pore = noise(40, 400, seed + 4) > .93
    k = np.clip(.52 * ring ** 1.6 + .55 * fibre + .22 * noise(4, 3, seed + 5) - .12 - pore * .22, 0, 1)[..., None]; return np.clip(np.array(dark) * (1 - k) + np.array(light) * k, 0, 255).astype(np.uint8)
def png(path, a): h, w, _ = a.shape; raw = b''.join(b'\0' + r.tobytes() for r in a); c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d)); open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw)) + c(b'IEND', b''))
png(sys.argv[-1] + '/maple.png', wood((196, 143, 88), (232, 190, 138), 3)); png(sys.argv[-1] + '/walnut.png', wood((62, 34, 18), (124, 74, 42), 21))

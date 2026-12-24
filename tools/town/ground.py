"""Paints the town floor: grass, cobbled paths, square, pitch, beds and contact shade."""
import numpy as np, math
from scipy.ndimage import gaussian_filter, zoom, distance_transform_edt
from PIL import Image
import town
X0, X1, Z0, Z1, PPM = -36, 36, -58, 62, 34
def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def paint(path, verts):
    W, H = (X1 - X0) * PPM, (Z1 - Z0) * PPM; rs = np.random.RandomState(3)
    zz, xx = np.mgrid[0:H, 0:W]; X = X0 + (xx + .5) / PPM; Z = Z0 + (zz + .5) / PPM
    def noise(cell):
        a = rs.rand(int(H / cell) + 3, int(W / cell) + 3); return zoom(a, (H / (a.shape[0] - 1), W / (a.shape[1] - 1)), order=1 if cell < 6 else 3)[:H, :W]
    n1, n2, n3 = noise(260), noise(70), noise(3)
    g = np.clip(n1 * .6 + n2 * .4, 0, 1)[..., None]
    img = srgb('#79BE48') * (1 - g) + srgb('#9AD45E') * g
    img *= (.955 + .09 * n3)[..., None]
    # sprinkle clover and daisies as painted dots
    for col, n, r in (('#6DB03F', 9000, 2.6), ('#B7E27A', 7000, 2), ('#FFFFFF', 900, 1.7), ('#FFE27A', 600, 1.7)):
        m = np.zeros((H, W), 'f4'); m[rs.randint(0, H, n), rs.randint(0, W, n)] = 1; m = np.clip(gaussian_filter(m, r) * r * r * 7, 0, 1)[..., None]; img = img * (1 - m) + srgb(col) * m
    # distance to every path
    dist = np.full((H, W), 99., 'f4')
    for a, b, w in town.SEGS:
        x0, x1 = sorted((a[0], b[0])); z0, z1 = sorted((a[1], b[1])); m = 4
        i0, i1, j0, j1 = [int(np.clip(v, 0, lim)) for v, lim in (((z0 - m - Z0) * PPM, H), ((z1 + m - Z0) * PPM, H), ((x0 - m - X0) * PPM, W), ((x1 + m - X0) * PPM, W))]
        if i1 <= i0 or j1 <= j0: continue
        sx, sz = X[i0:i1, j0:j1], Z[i0:i1, j0:j1]; ab = b - a; L = max(ab @ ab, 1e-6); t = np.clip(((sx - a[0]) * ab[0] + (sz - a[1]) * ab[1]) / L, 0, 1)
        d = np.hypot(sx - a[0] - ab[0] * t, sz - a[1] - ab[1] * t) - w; dist[i0:i1, j0:j1] = np.minimum(dist[i0:i1, j0:j1], d)
    wob = (n2 - .5) * .25; dist = dist + wob
    def over(mask, col): nonlocal img; img = img * (1 - mask[..., None]) + col * mask[..., None]
    def soft(d, e=.05): return np.clip(.5 - d / e, 0, 1)
    # cobbles: voronoi stones on sand
    def cobbles(size, cols, grout):
        gx, gz = X / size, Z / size; best = np.full((H, W), 9., 'f4'); sec = best.copy(); idc = np.zeros((H, W), 'f4'); ix, iz = np.floor(gx), np.floor(gz)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                cx, cz = ix + a, iz + b; h = np.abs(np.sin(cx * 127.1 + cz * 311.7) * 43758.5453) % 1; h2 = np.abs(np.sin(cx * 269.5 + cz * 183.3) * 43758.5453) % 1
                d = np.hypot(gx - cx - .2 - .6 * h, gz - cz - .2 - .6 * h2); m = d < best; sec = np.where(m, best, np.minimum(sec, d)); idc = np.where(m, h * .7 + h2 * .3, idc); best = np.where(m, d, best)
        edge = np.clip((sec - best - .07) / .09, 0, 1)[..., None]; c = srgb(cols[0]) * (1 - idc[..., None]) + srgb(cols[1]) * idc[..., None]
        return srgb(grout) * (1 - edge) + c * (1.07 - .16 * best[..., None]) * edge
    cob = cobbles(.62, ('#E3D6BC', '#CDBB9A'), '#B79F78')
    over(np.clip(1 - dist / .55, 0, 1) * .5, srgb('#5F9A3A')); over(soft(dist, .1), cob); rim = soft(np.abs(dist + .14) - .1, .05); over(rim, srgb('#F0E6D0') * (1 - .06 * n3[..., None]))
    # town square: rings and a compass star
    cx, cz, r = town.SQUARE; R = np.hypot(X - cx, Z - cz); A = np.arctan2(Z - cz, X - cx)
    ring = np.floor(R / .62); seg = np.floor((A / (2 * np.pi) + .5) * np.maximum(6, np.round(ring * 6.2)) + ring * .5); hh = np.abs(np.sin(ring * 91.7 + seg * 47.3) * 43758.5) % 1
    fr = np.minimum((R / .62) % 1, 1 - (R / .62) % 1) * .62; fa = ((A / (2 * np.pi) + .5) * np.maximum(6, np.round(ring * 6.2)) + ring * .5) % 1; fa = np.minimum(fa, 1 - fa) * 2 * np.pi * R / np.maximum(6, np.round(ring * 6.2))
    tile = (srgb('#F2E3C6') * (1 - hh[..., None]) + srgb('#DCC49B') * hh[..., None]); k = np.isin(ring, (6, 10)); tile = np.where(k[..., None], srgb('#5F83E8') * (.92 + .12 * hh[..., None]), tile)
    star = R < 5.9 * (.42 + .58 * np.abs(((A / (2 * np.pi) * 5 + .25) % 1) - .5) * 2) ; tile = np.where((star & (R < 5.6) & ~k)[..., None], srgb('#F5BE4F') * (.94 + .1 * hh[..., None]), tile)
    gm = np.clip(np.minimum(fr, fa) / .035, 0, 1)[..., None]; tile = tile * gm + srgb('#BCA277') * (1 - gm); over(soft(R - r, .08), tile); over(soft(np.abs(R - r) - .14), srgb('#F7EEDB'))
    # pitch
    px, pz, a, b = town.PITCH; ix, iz = X - px, Z - pz; inside = soft(np.maximum(np.abs(ix) - a, np.abs(iz) - b)); stripe = (np.floor(ix / 1.58) % 2)[..., None]; over(inside, srgb('#5FAE43') * stripe + srgb('#70BF50') * (1 - stripe))
    line = lambda d: soft(np.abs(d) - .05, .03); box = np.maximum(np.abs(ix) - a + .4, np.abs(iz) - b + .4); m = np.maximum.reduce([line(box), line(ix) * (np.abs(iz) < b - .4), line(np.hypot(ix, iz) - 1.7), line(np.maximum(np.abs(np.abs(ix) - a + .4) - 1.8, np.abs(iz) - 2.6)) * (np.abs(ix) < a - .4)]); over(m * .92, srgb('#FFFFFF'))
    # soft play surface
    qx, qz = town.PLAY; e = np.hypot((X - qx) / 7.6, (Z - qz) / 7.4) - 1 + wob * .06; sp = srgb('#F4B9A0') * (.96 + .06 * n3[..., None]); over(soft(e * 7, .1), sp); over(soft((np.hypot(X - qx - 1.2, Z - qz - 2.6)) - 2.1, .08), srgb('#8FC8F0')); over(soft((np.hypot(X - qx - 2.4, Z - qz + 2)) - 2.4, .08), srgb('#FFD98A')); over(soft((np.hypot(X - qx + 3.2, Z - qz + .2)) - 1.9, .08), srgb('#C9B2F0')); over(soft(np.abs(e * 7) - .13), srgb('#FFF3DC'))
    # pond bank, camp ground, garden earth
    ox, oz, rx, rz = town.POND; e = (np.hypot((X - ox) / rx, (Z - oz) / rz) - 1) * rz; over(np.clip(1 - e / 1.2, 0, 1), srgb('#E9D29C') * (.95 + .08 * n3[..., None])); over(soft(e + .1, .3), srgb('#3F8FB8'))
    over(np.clip(1.3 - np.hypot(X - 27, Z + 5) / 3.6, 0, 1), srgb('#D9BE8B') * (.95 + .08 * n3[..., None])); e = np.maximum(np.abs(X + 24.4) - 5, np.abs(Z - 31.8) - 4.4) + wob; over(np.clip(1 - e / .5, 0, 1) * .92, srgb('#C79C69') * (.93 + .12 * n3[..., None]))
    # contact shade from whatever stands on the floor
    v = verts[(verts[:, 1] < 1.0) & (verts[:, 1] > -.3)]; occ = np.zeros((H // 2, W // 2), 'f4'); i = ((v[:, 2] - Z0) * PPM / 2).astype(int); j = ((v[:, 0] - X0) * PPM / 2).astype(int); ok = (i >= 0) & (i < H // 2) & (j >= 0) & (j < W // 2); occ[i[ok], j[ok]] = 1
    for sx, sz, hx, hz, ry, h in town.acc().solids:
        if h < 1.2: continue
        c, s = math.cos(ry), math.sin(ry); dx, dz = X[::2, ::2] - sx, Z[::2, ::2] - sz; occ[(np.abs(dx * c - dz * s) < hx) & (np.abs(dx * s + dz * c) < hz)] = 1
    sh = np.clip(gaussian_filter(occ, 5) * 1.3, 0, 1) * .38 + np.clip(gaussian_filter(occ, 20) * 1.1, 0, 1) * .3; sh = np.repeat(np.repeat(sh, 2, 0), 2, 1)[:H, :W]; img = img * (1 - sh[..., None] * np.array([1, .92, .72]))
    Image.fromarray((np.clip(img, 0, 1) * 255).astype('u1')).save(path); return W, H

"""Surface detail for the rooms, made from maths: wood grain, stitches, weave, plaster.

usage: python textures.py <work folder>
One tall picture, a square per surface, all of them repeating without a seam.
Mid grey means "leave the model's colour alone". Order matters: it is the layer
number in film.py and in src/features/kids/town3d/film.ts.
"""
import sys
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(5); y, x = np.mgrid[0:N, 0:N] / N; TAU = 2 * np.pi
def noise(fx, fy, soft=1.0, seed=None):
    """Repeating smooth noise, about fx by fy blobs across the square, between -1 and 1."""
    r = np.random.default_rng(seed) if seed is not None else rng; k = np.fft.fft2(r.normal(size=(N, N))); u = np.fft.fftfreq(N) * N
    a = np.real(np.fft.ifft2(k * np.exp(-.5 * ((u[None] / fx) ** 2 + (u[:, None] / fy) ** 2) / soft))); a -= a.mean(); return np.clip(a / (a.std() * 2.2), -1, 1)
def cells(n, jit=.8):
    """Distance to the nearest and second nearest of n*n scattered points, plus which one."""
    gx, gy = np.meshgrid(np.arange(n), np.arange(n)); px = (gx + .5 + rng.uniform(-.5, .5, gx.shape) * jit) / n; py = (gy + .5 + rng.uniform(-.5, .5, gx.shape) * jit) / n
    ix, iy = (x * n).astype(int), (y * n).astype(int); D = []; I = []
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            jx, jy = ix + dx, iy + dy; X = px[jy % n, jx % n] + jx // n; Y = py[jy % n, jx % n] + jy // n; D.append(np.hypot(x - X, y - Y) * n); I.append((jy % n) * n + jx % n)
    D = np.stack(D); o = np.argsort(D, 0); return np.take_along_axis(D, o[:1], 0)[0], np.take_along_axis(D, o[1:2], 0)[0], np.take_along_axis(np.stack(I), o[:1], 0)[0]
def lit(h, k):
    """Turn a height field into shade, light from the top left."""
    return 1 + k * ((np.roll(h, 1, 0) - np.roll(h, -1, 0)) * -.6 + (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * -.4)
def paint(): h = noise(5, 40) * .5 + noise(46, 6) * .5 + noise(4, 4) * .6; return 1 + h * .035
def wood():
    w = noise(3, 1.2) * .5 + noise(7, 2) * .16; ring = np.sin(TAU * (x * 9 + w * 2.4)); fine = noise(170, 3); return 1 + ring * .055 + np.clip(ring, .55, 1) * -.13 + fine * .045 + noise(5, 1) * .06
def oak():
    w = noise(2.4, 1) * .8 + noise(9, 2) * .1; ring = np.abs(np.sin(TAU * (x * 5 + w * 2))) ** .6; pores = np.clip(noise(220, 9) - .35, 0, 1); return 1.03 + (ring - .7) * .22 - pores * .28 + noise(4, 1) * .07
def linen():
    n = 56; u, v = x * n, y * n; over = (np.floor(u) + np.floor(v)) % 2; a = np.abs(np.sin(np.pi * u)) ** .5; b = np.abs(np.sin(np.pi * v)) ** .5
    return .82 + .26 * np.where(over > .5, a * (.75 + .25 * b), b * (.75 + .25 * a)) + noise(150, 5) * .04 + noise(5, 150) * .04
def knit():
    n, m = 16, 22; u = x * n; v = y * m; s = u % 1 - .5; vv = (v - np.abs(s) * 1.35) % 1 - .5; leg = np.abs(np.abs(s) - .25) / .25
    h = np.sqrt(np.clip(1 - leg ** 2, 0, 1)) * np.sqrt(np.clip(1 - (vv / .56) ** 2, 0, 1)); return (.68 + .42 * h) * (1 + noise(120, 120) * .05)
def velvet(): return 1 + noise(6, 9) * .1 + noise(30, 40) * .04 + noise(200, 200) * .05
def cord(): r = np.abs(np.sin(np.pi * x * 26)); return (.72 + .36 * r ** .7) * (1 + noise(8, 120) * .05 + noise(5, 5) * .05)
def rug(): d, e, i = cells(30); k = rng.uniform(.9, 1.08, 900)[i]; return (1.12 - .42 * d ** 1.6) * k + noise(200, 200) * .05
def stone(): h = noise(9, 9) * .6 + noise(26, 26) * .35 + noise(80, 80) * .2; return lit(h, 1.1) + noise(3, 3) * .07 + noise(60, 60) * .03
def leather(): d, e, i = cells(38, 1); g = np.clip((e - d) / .22, 0, 1); return .9 + .12 * g + noise(5, 5) * .06
def felt(): return 1 + noise(120, 16) * .05 + noise(16, 120) * .05 + noise(220, 220) * .06 + noise(6, 6) * .04
def bark(): h = noise(22, 4) * .8 + noise(60, 9) * .4; return lit(np.abs(h), 1.6) * (.86 + .3 * np.abs(h)) + noise(3, 3) * .08
SETS = [paint, wood, oak, linen, knit, velvet, cord, rug, stone, leather, felt, bark]
def main(work):
    out = []
    for f in SETS: a = f(); a = a / a.mean(); out.append(np.clip(a * 127.5, 0, 255)); print(f.__name__, round(float(a.std()), 3))
    Image.fromarray(np.concatenate(out).astype('u1')).save(work + '/surfaces.png')
if __name__ == '__main__': main(sys.argv[1])

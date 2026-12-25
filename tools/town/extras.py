"""Things that come and go outside: what everyone builds together, the news board, and the seasons.
python extras.py  ->  extras.glb"""
import sys, math, random
import things as X
from things import *
import kit
pi = math.pi
OAK, BARK = '#B98452', '#6B4A2E'
def wedge_cone(r, y, h, cols, seg=12, lip=.16, c0=None):
    """A striped tent roof."""
    for i in range(seg):
        a0, a1 = 2 * pi * i / seg, 2 * pi * (i + 1) / seg; V = []; n, m = 6, 7
        for j in range(m + 1):
            t = j / m; q = r * t; yy = y + h * (1 - t) ** 1.35
            for k in range(n + 1): a = a0 + (a1 - a0) * k / n; V.append((q * math.sin(a), yy, q * math.cos(a)))
        F = [[j * (n + 1) + k, (j + 1) * (n + 1) + k, (j + 1) * (n + 1) + k + 1, j * (n + 1) + k + 1] for j in range(m) for k in range(n)]; c = cols[i % len(cols)]
        kit.emit(V, F, c, T(), 'solid', True, 0); kit.emit(V, [f[::-1] for f in F], shade(c, .7), T(), 'solid', True, 0)
        W = []; [W.extend([(r * math.sin(a), y, r * math.cos(a)), (r * 1.01 * math.sin(a), y - lip * (.45 + .55 * math.sin(pi * k / n)), r * 1.01 * math.cos(a))]) for k in range(n + 1) for a in [a0 + (a1 - a0) * k / n]]
        G = [[k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2] for k in range(n)]; kit.emit(W, G + [g[::-1] for g in G], c, T(), 'solid', False, 0)
# ------------------------------------------------------------------ the treehouse, a stage at a time
DECK = 2.35
def th1():
    with surf('wood', .6):
        lathe([(1.15, 0), (.78, .22), (.6, .7), (.52, 1.6), (.5, 2.2), (.0, 2.24)], c=BARK, seg=18)
        for i in range(6): a = i * 1.05 + .3; tube([(math.cos(a) * .4, .55, math.sin(a) * .4), (math.cos(a) * .95, .16, math.sin(a) * .95), (math.cos(a) * 1.55, .0, math.sin(a) * 1.55)], .17, BARK, 9)
        for a, h in ((.12, 5.5), (2.75, 5.7), (4.72, 5.6), (3.6, 5.9), (-.75, 5.8)): tube([(math.cos(a) * .3, 1.5, math.sin(a) * .3), (math.cos(a) * 1.5, 2.0, math.sin(a) * 1.5), (math.cos(a) * 2.42, 2.9, math.sin(a) * 2.42), (math.cos(a) * 2.2, 4.4, math.sin(a) * 2.2), (math.cos(a) * 1.3, h, math.sin(a) * 1.3)], .15, BARK, 9)
    for i, (x, y, z, r) in enumerate(((1.7, 6.1, .7, 1.4), (-1.5, 6.3, 1.0, 1.45), (-.4, 6.1, -1.7, 1.4), (0, 7.1, 0, 1.5))): leafy(r, x, y, z, (('#3F7A33', '#5F9F45'), ('#4E8E3C', '#6DAB4C'), ('#4E8E3C', '#7AB653'), ('#5F9F45', '#8CC25E'))[i], n=62, size=.42, seed=i + 3)
def th2():
    with surf('wood', 1.0):
        for i in range(15):
            x = -2.1 + i * .3; w = math.sqrt(max(.05, 2.25 ** 2 - x * x)) * 2; k = shade(OAK, rnd(.88, 1.1))
            if abs(x) < .62: [rb(.28, .08, w / 2 - .56, x, DECK - .08, s * (w / 4 + .28), k, .012) for s in (-1, 1)]
            else: rb(.28, .08, w, x, DECK - .08, 0, k, .012)
        for i in range(6): a = i * pi / 3 + .5; rod((math.cos(a) * .5, 1.1, math.sin(a) * .5), (math.cos(a) * 1.9, DECK - .1, math.sin(a) * 1.9), .075, '#8A5F3A', 9)
        P = [(2.2 * math.sin(a), 2.2 * math.cos(a)) for a in np.linspace(.32, 1.18, 4).tolist() + np.linspace(1.95, 2 * pi - .32, 13).tolist()]
        for x, z in P: rod((x, DECK - .05, z), (x, DECK + .74, z), .04, '#8A5F3A', 8)
        for (x, z), (u, v) in zip(P, P[1:]):
            if math.hypot(x - u, z - v) < 1.2: [rod((x, DECK + h, z), (u, DECK + h, v), .032, OAK, 7) for h in (.38, .74)]
        for s in (-1, 1): rod((s * .3, 0, 3.15), (s * .3, DECK + .5, 2.1), .05, '#8A5F3A', 9)
        for i in range(8): t = (i + .5) / 9; rod((-.3, t * (DECK + .5), 3.15 - 1.05 * t), (.3, t * (DECK + .5), 3.15 - 1.05 * t), .034, OAK, 8)
def th3():
    with at(0, DECK, -.55), surf('wood', 1.1):
        def wall(w, h, x, z, ry, holes=()):
            with at(x, 0, z, ry=ry):
                n = int(w / .22)
                for i in range(n):
                    u = -w / 2 + (i + .5) * w / n; c = shade('#D9A76A', rnd(.88, 1.08)); cut = [q for q in holes if q[0] < u < q[1]]
                    if not cut: rb(w / n * .97, h, .07, u, 0, 0, c, .01); continue
                    lo, hi = cut[0][2:]; lo > .02 and rb(w / n * .97, lo, .07, u, 0, 0, c, .01); rb(w / n * .97, h - hi, .07, u, hi, 0, c, .01)
        wall(2.5, 1.55, 0, 1.0, 0, [(-.42, .42, 0, 1.22)]); wall(2.5, 1.55, 0, -1.0, 0); wall(2.0, 1.55, -1.25, 0, pi / 2, [(-.4, .4, .55, 1.15)]); wall(2.0, 1.55, 1.25, 0, pi / 2, [(-.4, .4, .55, 1.15)])
        for s in (-1, 1):
            rb(.1, .06, .95, s * 1.27, .5, 0, IVORY, .01); rb(.1, .06, .95, s * 1.27, 1.15, 0, IVORY, .01); [rb(.1, .7, .06, s * 1.27, .5, k * .45, IVORY, .01) for k in (-1, 1)]; rb(.05, .6, .03, s * 1.27, .55, 0, IVORY, .004); rb(.05, .03, .8, s * 1.27, .84, 0, IVORY, .004)
            rb(.08, 1.3, .1, s * .47, 0, 1.0, TERRA, .01)
        rb(1.04, .1, .1, 0, 1.24, 1.0, TERRA, .01)
def th4():
    with at(0, DECK, -.55):
        with surf('wood', 1.0):
            for s in (-1, 1):
                for i in range(7): t = i / 6; rb(.29, .05, 2.6, s * (.14 + t * 1.42), 2.42 - t * .98 - .04, 0, shade(TERRA, .86 + .06 * (i % 3)), .012, rz=-s * .6)
            rb(.2, .1, 2.7, 0, 2.5, 0, shade(TERRA, .8), .03); [poly([(-1.25, 1.5), (1.25, 1.5), (0, 2.42)], .06, 0, 0, z, '#D9A76A', b=.004) for z in (-.98, .98)]
            poly(star_pts(), .05, 0, 1.92, 1.04, MUST, b=.01, s=.2)
    with surf('gloss', 1):
        L = [(2.0, DECK), (2.35, DECK - .06), (3.0, 1.6), (3.7, .75), (4.3, .3), (4.9, .22)]; f = lambda t: [float(np.interp(t, np.linspace(0, 1, 6), [q[k] for q in L])) for k in (0, 1)]
        V = [(f(u)[0], f(u)[1] + .2 * abs(w) ** 4, w * .36) for u in np.linspace(0, 1, 25) for w in np.linspace(-1, 1, 9)]; F = [[i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9] for i in range(24) for j in range(8)]; kit.emit(V, F, MUST, T(), 'gloss', True, 0); kit.emit(V, [q[::-1] for q in F], shade(MUST, .8), T(), 'gloss', True, 0)
        [tube([(f(u)[0], f(u)[1] + .2, s * .36) for u in np.linspace(0, 1, 13)], .035, TERRA, 8) for s in (-1, 1)]; [rod((x, 0, s * .3), (x, y, s * .3), .035, TERRA, 8) for x, y in ((3.7, .72), (4.75, .24)) for s in (-1, 1)]
def th5():
    cols = (TERRA, MUST, TEAL, ROSE, SKY); P = [(2.2 * math.sin(a), DECK + .74, 2.2 * math.cos(a)) for a in np.linspace(.4, 2 * pi - .4, 9)]
    with surf('linen', 1.4):
        for (a, b, c), (d, e, f_) in zip(P, P[1:]):
            for i in range(5): t = (i + .5) / 5; x, z = a + (d - a) * t, c + (f_ - c) * t; y = b - .14 * math.sin(pi * t); poly([(-.09, 0), (.09, 0), (0, -.2)], .006, x, y, z, cols[i % 5], ry=math.atan2(x, z), b=0)
    with surf('metal'):
        for x, z in ((.75, .7), (-.75, .7), (2.0, .7), (-2.0, -.6)): rod((x, DECK + 1.5, z), (x, DECK + 1.28, z), .006, '#5A4634', 5); rb(.13, .02, .13, x, DECK + 1.26, z, '#5A4634', .004); rb(.13, .02, .13, x, DECK + 1.04, z, '#5A4634', .004); rb(.1, .2, .1, x, DECK + 1.06, z, '#FFDF9A', .02, mat='glow')
        rod((0, DECK + 1.9, -.55), (0, DECK + 3.1, -.55), .025, IVORY, 8)
    with surf('linen', 1.4): sheet(lambda u, v: (.02 + u * .62, DECK + 2.72 + v * .36 + .04 * math.sin(u * 7), -.55 + .05 * math.sin(u * 6)), 10, 4, TEAL); sheet(lambda u, v: (.02 + u * .62, DECK + 2.72 + v * .36 + .04 * math.sin(u * 7), -.55 + .05 * math.sin(u * 6)), 10, 4, TEAL, flip=True)
    with surf('cord'): [rod((-1.75 + s * .22, DECK - .05, .4), (-1.75 + s * .22, .55, .4), .016, '#D9C39A', 6) for s in (-1, 1)]
    with surf('wood'): rb(.56, .05, .24, -1.75, .5, .4, TERRA, .02)
# ------------------------------------------------------------------ the carousel
def ca1():
    with surf('wood', 1.2): cyl(2.75, 2.85, .16, 0, 0, 0, TERRA, 48, .03); cyl(2.55, 2.55, .12, 0, .16, 0, IVORY, 48, .02); [cyl(2.0 - i * .5, 2.0 - i * .5, .012 + i * .002, 0, .275, 0, c, 48, .0) for i, c in enumerate((MUST, IVORY, TEAL))]
    [sph(.06, 2.8 * math.cos(a), .1, 2.8 * math.sin(a), '#FFE08A', sub=2, mat='glow') for a in np.linspace(0, 2 * pi, 20, endpoint=False)]
def ca2():
    with surf('wood', 1): cyl(.55, .6, 2.7, 0, .28, 0, TEAL, 12, .02); [rb(.24, 2.1, .03, .57 * math.sin(a), .55, .57 * math.cos(a), (IVORY, MUST)[i % 2], .02, ry=a) for i, a in enumerate(np.linspace(0, 2 * pi, 12, endpoint=False))]; cyl(.72, .6, .22, 0, 2.85, 0, MUST, 24, .02); cyl(.68, .72, .2, 0, .28, 0, MUST, 24, .02)
def ca3():
    for i in range(6):
        a = i * pi / 3; x, z = 1.75 * math.sin(a), 1.75 * math.cos(a); y = .62 + .16 * (i % 2)
        with surf('metal'): rod((x, .28, z), (x, 2.95, z), .028, '#E8C46A', 10); sph(.05, x, 2.92, z, '#E8C46A', sub=2)
        with at(x, y - .28, z, ry=a, s=3.0):
            with surf('gloss', 1): (I.giraffe if i % 2 else I.elephant)(0, .1, 0); rb(.13, .025, .13, 0, .1 + (.27 if i % 2 else .3), 0, (TERRA, ROSE, TEAL)[i % 3], .01)
def ca4(): wedge_cone(2.85, 3.0, 1.35, (TERRA, IVORY)); lathe([(0, 0), (.1, .02), (.13, .12), (.05, .22), (0, .24)], 0, 4.3, 0, MUST, 16)
def ca5():
    [sph(.055, 2.86 * math.cos(a), 3.0, 2.86 * math.sin(a), '#FFE9A8', sub=2, mat='glow') for a in np.linspace(0, 2 * pi, 26, endpoint=False)]
    with surf('metal'): rod((0, 4.5, 0), (0, 5.3, 0), .025, IVORY, 8)
    with surf('linen'): [sheet(lambda u, v: (.02 + u * .7, 4.95 + v * .34 * (1 - u * .6) + .04 * math.sin(u * 7), .05 * math.sin(u * 6)), 10, 4, ROSE, flip=k) for k in (False, True)]
# ------------------------------------------------------------------ round the square
def timber():
    with surf('wood', 1): [rb(1.9, .09, .24, rnd(-.05, .05), .1 * j + .0, -.4 + i * .27 + .06 * (j % 2), shade('#D0A06A', rnd(.86, 1.1)), .012, ry=rnd(-.03, .03)) for j in range(3) for i in range(4 - j)]; I_ = [rb(.1, .12, 1.2, s * .7, -.1, 0, '#8A5F3A', .01) for s in (-1, 1)]
    with at(1.5, 0, .1): 
        with surf('metal'): lathe([(.0, .01), (.2, .01), (.23, .34), (.24, .35), (.215, .345), (.19, .03)], c='#8FA3AD', seg=22)
        with surf('gloss'): [cyl(.014, .014, .2, rnd(-.12, .12), .2, rnd(-.12, .12), '#C9D2D6', 6, rx=rnd(-.4, .4), rz=rnd(-.4, .4)) for _ in range(14)]
def newsboard():
    with surf('wood', 1):
        for s in (-1, 1): rb(.13, 2.35, .13, s * 1.06, 0, 0, '#8A5F3A', .02); cyl(.17, .2, .1, s * 1.06, 0, 0, '#8E8478', 14, .02)
        rb(2.0, .1, .1, 0, .72, 0, OAK, .015); rb(2.0, .1, .1, 0, 1.98, 0, OAK, .015); [rb(2.7, .05, .34, 0, 2.42, s * .15, shade(TERRA, 1 - .07 * (s > 0)), .015, rx=s * .5) for s in (-1, 1)]; rb(2.75, .07, .1, 0, 2.5, 0, shade(TERRA, .8), .02)
    with surf('felt', 1.4): rb(2.0, 1.18, .05, 0, .81, 0, '#C99B62', .005)
    with surf('gloss'): [sph(.03, x, y, .05, c, sub=2, sz=.6) for x, y, c in ((-.86, 1.88, TERRA), (.86, 1.88, TEAL), (-.86, .92, MUST), (.86, .92, ROSE))]
def letterbox():
    with surf('wood'): rb(.1, 1.0, .1, 0, 0, 0, '#8A5F3A', .015)
    with surf('gloss', 1): rb(.34, .26, .5, 0, 1.0, 0, TEAL, .05); cyl(.17, .17, .5, 0, 1.26, -.25, TEAL, 22, .02, rx=pi / 2); rb(.24, .035, .012, 0, 1.2, .25, '#16323A', .004); rb(.05, .05, .02, 0, 1.08, .255, MUST, .008)
def flag():
    with surf('gloss'): rb(.025, .3, .03, 0, 0, 0, TERRA, .006); rb(.025, .11, .17, 0, .2, .07, TERRA, .01)
def cushion():
    with surf('velvet', 1.2): sph(.3, 0, .08, 0, MUST, sy=.28, sub=3); torus(.27, .018, 0, .08, 0, IVORY, 30, 7)
def lantern():
    with surf('wood'): cyl(.025, .03, .85, 0, 0, 0, '#8A5F3A', 9); rod((0, .84, 0), (0, .84, .26), .018, '#8A5F3A', 7)
    with at(0, .42, .26), surf('metal'): rod((0, .42, 0), (0, .34, 0), .006, '#5A4634', 5); cyl(.03, .1, .06, 0, .29, 0, '#5A4634', 10, .008); cyl(.09, .09, .02, 0, .03, 0, '#5A4634', 10, .004); [rod((.075 * math.cos(a), .04, .075 * math.sin(a)), (.075 * math.cos(a), .3, .075 * math.sin(a)), .006, '#5A4634', 5) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
def flame():
    cyl(.068, .068, .22, 0, .47, .26, '#FFD98A', 14, .02, mat='glow')
def kite():
    with surf('linen', 1): [poly([(0, 0), (a[0], a[1]), (b[0], b[1])], .012, 0, 0, 0, c, b=0) for a, b, c in (((0, .62), (-.4, .1), TERRA), ((.4, .1), (0, .62), MUST), ((-.4, .1), (0, -.62), TEAL), ((0, -.62), (.4, .1), SKY))]; [poly([(-.1, .05), (-.1, -.05), (.1, .05), (.1, -.05)][:0] or [(-.1, .05), (-.1, -.05), (0, 0)], .008, .03 * math.sin(i), -.8 - i * .2, 0, (TERRA, MUST, ROSE)[i % 3], b=0) for i in range(4)]; [poly([(.1, -.05), (.1, .05), (0, 0)], .008, .03 * math.sin(i), -.8 - i * .2, 0, (TERRA, MUST, ROSE)[i % 3], b=0) for i in range(4)]
    with surf('cord'): tube([(0, -.6, 0), (.03, -.9, 0), (0, -1.2, 0), (.03, -1.5, 0)], .006, '#EFE5D2', 5); rod((0, .62, -.01), (0, -.62, -.01), .012, '#8A5F3A', 6); rod((-.4, .1, -.01), (.4, .1, -.01), .012, '#8A5F3A', 6)
def star():
    poly(star_pts(), .1, 0, 0, 0, '#FFD45E', b=.03, s=.3, mat='glow')
def basketf():
    with surf('cord'): lathe([(.0, .02), (.3, .02), (.36, .2), (.38, .34), (.36, .35), (.34, .22), (.0, .2)], c='#C99A5A', seg=26); torus(.34, .022, 0, .34, 0, '#8A5F3A', 26, 7, arc=.5, rx=0)
def fruits(cs, r=.1):
    def f():
        with surf('gloss'): [sph(r, x, y, z, cs[i % len(cs)], sub=3) for i, (x, y, z) in enumerate(((0, .1, 0), (.17, .09, .04), (-.08, .1, .15), (.05, .24, .06)))]
        with surf('leaf'): [leaf(Vector((x, y, z)), a, .9, .12, .06, '#5F9F45') for x, y, z, a in ((0, .2, 0, .5), (.17, .19, .04, 2.0), (.05, .34, .06, 4))]
    return f
# ------------------------------------------------------------------ the seasons
def xtree():
    with surf('wood'): cyl(.22, .28, .7, 0, 0, 0, BARK, 14); 
    with surf('cord'): lathe([(.0, .0), (.62, .0), (.7, .42), (.72, .46), (.66, .47), (.0, .4)], c='#B5653A', seg=26)
    q = random.Random(4)
    for j in range(7):
        y0 = .75 + j * .62; r = 1.75 * (1 - j / 7.6)
        for i in range(int(18 * (1 - j / 9)) + 4):
            a = i * 2 * pi / (int(18 * (1 - j / 9)) + 4) + j * .37; c = ('#2F6B3F', '#377A47', '#29603A')[(i + j) % 3]; d = q.uniform(.9, 1.06) * r
            tube([(math.cos(a) * .1, y0 + .62, math.sin(a) * .1), (math.cos(a) * d * .6, y0 + .28, math.sin(a) * d * .6), (math.cos(a) * d, y0 + .06, math.sin(a) * d)], .12 * (1 - j / 14), c, 7)
        for i in range(int(9 - j)): a = i * 2 * pi / max(1, int(9 - j)) + j * .8; d = r * .97; sph(.085, math.cos(a) * d, y0 + .02, math.sin(a) * d, (TERRA, MUST, TEAL, ROSE, IVORY)[(i + j) % 5], sub=3, mat='gloss')
        for i in range(int(14 - j * 1.4)): a = i * 2 * pi / max(1, int(14 - j * 1.4)) + j * .5 + .2; d = r * .9; sph(.035, math.cos(a) * d, y0 + .16, math.sin(a) * d, '#FFE6A0', sub=2, mat='glow')
    poly(star_pts(), .12, 0, 5.3, 0, '#FFD45E', b=.03, s=.36, mat='glow')
def gift(c, k):
    def f():
        with surf('linen', 1.2): rb(.5, .4, .5, 0, 0, 0, c, .02); rb(.54, .09, .54, 0, .38, 0, c, .02)
        with surf('velvet'): rb(.09, .5, .56, 0, 0, 0, k, .006); rb(.56, .5, .09, 0, 0, 0, k, .006); [torus(.09, .026, s * .09, .54, 0, k, 18, 7, rz=s * .5) for s in (-1, 1)]
    return f
def wreath():
    q = random.Random(2)
    with surf('leaf'): [leaf(Vector((math.cos(a) * .34, math.sin(a) * .34, .03)), a + q.uniform(-.6, .9), q.uniform(-.3, .5), .2, .09, ('#2F6B3F', '#4E8E3C')[i % 2]) for i, a in enumerate(np.linspace(0, 2 * pi, 40, endpoint=False))]
    with surf('leaf'): torus(.34, .06, 0, 0, 0, '#2F6B3F', 32, 9, rx=pi / 2)
    with surf('gloss'): [sph(.04, math.cos(a) * .34, math.sin(a) * .34, .08, TERRA, sub=2) for a in np.linspace(0, 2 * pi, 9, endpoint=False)]
    with surf('velvet'): [poly(heart_pts(), .03, s * .1, -.32, .1, TERRA, rz=s * 1.4, b=.01, s=.12) for s in (-1, 1)]
def bulbs():
    """Two metres of lights on a string."""
    with surf('cord'): tube([(-1 + i * .125, -.34 * math.sin(pi * i / 16), 0) for i in range(17)], .009, '#3A3A35', 5)
    [sph(.05, -1 + i * .25, -.34 * math.sin(pi * i / 8) - .05, 0, ('#FFD45E', '#FF8A6B', '#8FE3C0', '#8FC8FF')[i % 4], sub=2, mat='glow') for i in range(1, 8)]
def lilies():
    with surf('stone', 1): lathe([(.0, .0), (.26, .0), (.34, .3), (.37, .34), (.3, .35), (.0, .3)], c=TERRA, seg=24)
    q = random.Random(7)
    for i in range(9):
        a = i * 2.4; r = .06 + .02 * i; h = .75 + .08 * (i % 4); x, z = math.cos(a) * r, math.sin(a) * r
        with surf('leaf'): rod((x * .6, .3, z * .6), (x * 1.5, h, z * 1.5), .013, '#5F9F45', 6); leaf(Vector((x, .4, z)), a, .9, .34, .07, '#6DAB4C')
        with surf('linen', .6): [leaf(Vector((x * 1.5, h, z * 1.5)), k * pi / 3, .95, .17, .085, '#FFFBF0') for k in range(6)]; sph(.026, x * 1.5, h + .04, z * 1.5, MUST, sub=2)
def haystack():
    with surf('cord', .7): cyl(.62, .62, 1.1, -.55, .62, 0, '#E3BE62', 26, .04, rz=-pi / 2); [torus(.625, .018, x, .62, 0, '#B98A3A', 30, 6, rz=pi / 2) for x in (-.3, .3)]
    with at(1.0, 0, .35): Y.crate_of(0, 0, 'corn')
    with at(-.95, 0, .75): Y.crate_of(0, 0, 'apples')
EXTRAS = dict(th1=th1, th2=th2, th3=th3, th4=th4, th5=th5, ca1=ca1, ca2=ca2, ca3=ca3, ca4=ca4, ca5=ca5, timber=timber, newsboard=newsboard, letterbox=letterbox, flag=flag, cushion=cushion, lantern=lantern, flame=flame, kite=kite, star=star, harvest=basketf,
    fruit0=fruits(('#E8953A', '#F2B33D')), fruit1=fruits(('#D8453A', '#E46A4A')), fruit2=fruits(('#7AB653', '#9CC95E')), xtree=xtree, gift0=gift(TERRA, IVORY), gift1=gift(TEAL, MUST), gift2=gift(IVORY, ROSE), wreath=wreath, bulbs=bulbs, lilies=lilies, haystack=haystack)
if __name__ == '__main__': X.make('extras', EXTRAS)

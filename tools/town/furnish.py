"""Furniture and room parts for the film-lit rooms. Same axes as kit.py: y up, z towards you."""
from kit import *
import kit
from film import surf
pi = math.pi
# a warmer, deeper palette than the town's flat colours
TEAL, MUST, TERRA, IVORY, WALNUT, HONEY, SAGE, NAVY, ROSE, SKY, PLUM = '#2E7C83', '#E3A33B', '#D9603F', '#F1E4CC', '#6B4027', '#BF8648', '#86A06F', '#2A3D66', '#D98A92', '#8FBAD3', '#6C4A78'

def rb(w, h, d, x=0, y=0, z=0, c=IVORY, r=.03, **k): box(w, h, d, x, y, z, c, b=r, seg=3, **k)
def pillow(w, h, d, x=0, y=0, z=0, c=IVORY, ry=0, rx=0, rz=0, n=12, pinch=.75, seam=None):
    """A stuffed cushion lying flat: w wide, d deep, h thick, centred on (x, y, z)."""
    V, F, u = [], [], np.linspace(-1, 1, n + 1); sd = R.random() * 9
    for s in (1, -1):
        k = len(V)
        for j in u:
            for i in u:
                e = max(0, 1 - i ** 4) ** .42 * max(0, 1 - j ** 4) ** .42; pin = 1 - .09 * pinch * (1 - abs(i) ** 2) * abs(j) ** 6; pin2 = 1 - .09 * pinch * (1 - abs(j) ** 2) * abs(i) ** 6
                wr = .05 * math.sin(i * 7 + sd + j * 3) * math.sin(j * 6 - sd) * e; V.append((i * w / 2 * pin2, s * h / 2 * (e + wr), j * d / 2 * pin))
        for b in range(n):
            for a in range(n): q = [k + b * (n + 1) + a, k + (b + 1) * (n + 1) + a, k + (b + 1) * (n + 1) + a + 1, k + b * (n + 1) + a + 1]; F.append(q if s > 0 else q[::-1])
    kit.emit(V, F, c, T(x, y, z, rx, ry, rz), 'solid', True)
    if seam is not None:
        with at(x, y, z, ry=ry, rx=rx, rz=rz):
            e = [(i * w / 2 * (1 - .09 * pinch * (1 - abs(j) ** 2) * abs(i) ** 6), 0, j * d / 2 * (1 - .09 * pinch * (1 - abs(i) ** 2) * abs(j) ** 6)) for i, j in [(t, -1) for t in u[:-1]] + [(1, t) for t in u[:-1]] + [(-t, 1) for t in u[:-1]] + [(-1, -t) for t in u[:-1]]]; e.append(e[0])
            for p, q in zip(e, e[1:]): rod(p, q, .012, seam, 5)
def sheet(f, nu, nv, c, thick=0, both=True, flip=False):
    """Cloth: f(u, v) gives a point, u and v run 0 to 1."""
    V = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; F = [[j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i] for j in range(nv) for i in range(nu)]
    if flip: F = [q[::-1] for q in F]
    kit.emit(V, F, c, T(), 'solid', True)
    if both:  # the back sits a hair behind, or the two sides would shadow each other
        P = np.array(V, float); N = np.zeros_like(P); Q = P[np.array(F)]; m = np.cross(Q[:, 2] - Q[:, 0], Q[:, 3] - Q[:, 1]); [np.add.at(N, np.array(F)[:, k], m) for k in range(4)]; kit.emit(P - N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None] * .007, [q[::-1] for q in F], c, T(), 'solid', True)
def drape(w, d, x, y, z, c, drop=.3, ry=0, sides='lrf', amp=.025, stripe=None, n=26):
    """A blanket over something w by d with its top at y, hanging down on the chosen sides (l r f b)."""
    ph = R.random() * 9
    def f(u, v):
        ww = w / 2 + (drop if 'l' in sides or 'r' in sides else 0); px = (u * 2 - 1) * ww; zb = -d / 2 - (drop if 'b' in sides else 0); zf = d / 2 + (drop if 'f' in sides else 0); pz = zb + v * (zf - zb); py = 0; hang = 0
        if px < -w / 2: k = -w / 2 - px; py -= k * .97 if 'l' in sides else 0; hang = k; px = -w / 2 - .02 - .035 * min(1, k / .1) + (0 if 'l' in sides else k)
        if px > w / 2: k = px - w / 2; py -= k * .97 if 'r' in sides else 0; hang = k; px = w / 2 + .02 + .035 * min(1, k / .1)
        if pz > d / 2: k = pz - d / 2; py = min(py, -k * .97); hang = max(hang, k); pz = d / 2 + .02 + .035 * min(1, k / .1)
        if pz < -d / 2: k = -d / 2 - pz; py = min(py, -k * .97); hang = max(hang, k); pz = -d / 2 - .02
        fold = math.sin((px * 9 + pz * 11) + ph) * amp * (.35 + min(1, hang / .15)); puff = .02 * math.sin(px * 5 + ph) * math.sin(pz * 4 + 1) + .008 * math.sin(px * 17 + pz * 9)
        s = 1 if px > 0 else -1
        return (px + (s * fold if abs(px) >= w / 2 else 0), py + puff + .02, pz + (fold if pz >= d / 2 else 0))
    with at(x, y, z, ry=ry):
        if not stripe: sheet(f, n, n, c)
        else:
            k = len(stripe)
            for i in range(k): sheet(lambda u, v, i=i: f(u, (i + v) / k), n, max(3, n // k), stripe[i])
def curtain(w, h, x, y, z, c, ry=0, tie=True, folds=5):
    """One curtain hanging from (x, y) down h. Gathered towards its outer side when tied."""
    ph = R.random() * 6
    def f(u, v):
        g = 1
        if tie: k = math.exp(-((v - .62) / .2) ** 2); g = 1 - .52 * k - .18 * v
        return ((u - .5) * w * g - (1 - g) * w * .42 * (1 if tie != 'r' else -1), -v * h, .05 * math.sin(u * folds * 2 * pi + ph) * (.6 + .4 * v) * (1 if g > .7 else .8))
    with surf('linen'):
        with at(x, y, z, ry=ry): sheet(f, folds * 7, 16, c); (torus(.09 + w * .1, .022, -w * .24 * (1 if tie != 'r' else -1), -h * .62, 0, MUST, 18, 6, rx=pi / 2) if tie else None)
def wall(w, h, holes, c, x=0, z=0, ry=0, thick=.22, grp=None, step=.5, trim=IVORY):
    """A wall facing +z with real holes in it: (x, y, w, h). You see the thickness of the wall inside each hole."""
    old = kit.STATE['group']; kit.STATE['group'] = grp or old
    with at(x, 0, z, ry=ry):
        xs = sorted({-w / 2, w / 2, *[a - b / 2 for a, _, b, _ in holes], *[a + b / 2 for a, _, b, _ in holes]}); ys = sorted({0, h, *[b for _, b, _, _ in holes], *[b + d for _, b, _, d in holes]})
        with surf('paint'):
            for x0, x1 in zip(xs, xs[1:]):
                for y0, y1 in zip(ys, ys[1:]):
                    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
                    if any(abs(mx - a) < b / 2 and e < my < e + d for a, e, b, d in holes): continue
                    plane(x1 - x0, y1 - y0, mx, my, 0, c)
    kit.STATE['group'] = old
    with at(x, 0, z, ry=ry), surf('paint'):
        for a, b, ww, hh in holes: plane(thick, hh, a - ww / 2, b + hh / 2, -thick / 2, trim, ry=pi / 2); plane(thick, hh, a + ww / 2, b + hh / 2, -thick / 2, trim, ry=-pi / 2); plane(ww, thick, a, b + hh, -thick / 2, trim, rx=pi / 2); plane(ww, thick, a, b, -thick / 2, trim, rx=-pi / 2)
def frame(x, y, z, w, h, ry=0, c=IVORY, bars=(2, 2), sill=True, arch=False, view='garden'):
    """Window joinery for a hole made by wall(), with a view painted outside."""
    with at(x, y, z, ry=ry):
        with surf('wood'):
            t = .07
            for s in (-1, 1): rb(t, h + .16, .1, s * (w / 2 + t / 2), -.08, .02, c, .015); rb(.05, h, .06, s * (w / 2 - .025), 0, -.12, c, .012)
            rb(w + .3, .1, .13, 0, h, .025, c, .02); rb(w, .05, .06, 0, h - .05, -.12, c, .012); rb(w, .05, .06, 0, 0, -.12, c, .012)
            for i in range(1, bars[0]): rb(.032, h, .045, -w / 2 + w * i / bars[0], 0, -.12, c, .008)
            for i in range(1, bars[1]): rb(w, .032, .045, 0, h * i / bars[1], -.12, c, .008)
            if sill: rb(w + .36, .06, .34, 0, -.06, .02, c, .02)
        outside(w, h, view)
def outside(w, h, view='garden'):
    """The garden seen through a window. Uses the glow surface, so the game can turn it to night."""
    W, H = w * 2.4 + 2.4, h * 2.2 + .8; z = -.85; old = kit.STATE['group']; kit.STATE['group'] = 'sky'
    plane(W, H, 0, h * .5, z, ('#E4F1F4', '#86BEE6'), mat='glow', ny=6); g = [('#A9CDA0', .34, .0), ('#7FB56B', .22, .35), ('#5D9A4C', .08, .7)]
    for i, (c, yy, ph) in enumerate(g): plane_poly([(-W / 2, -H)] + [(-W / 2 + W * k / 16, h * (yy + .07 * math.sin(k * .7 + ph * 5) + .04 * math.sin(k * 1.9 + ph)) ) for k in range(17)] + [(W / 2, -H)], z + .06 + i * .06, c)
    for i in range(5): sph(rnd(.16, .3), rnd(-W * .4, W * .4), h * rnd(.1, .22), z + .3, ['#4F8F45', '#6FAE54', '#E79AB0'][i % 3], sz=.25, noise=.1, seed=i, mat='glow')
    kit.STATE['group'] = old
def plane_poly(p, z, c): kit.emit([(a, b, z) for a, b in p], [[i for i in range(len(p))][::-1]] if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) < 0 else [list(range(len(p)))], c, T(), 'glow', False, 0)
def boards(w, d, c, x=0, z=0, y=0, bw=.17, along='z', surf_='wood', gap=0):
    """Floorboards, each a real plank with a soft edge."""
    if along == 'x': w, d = d, w
    with at(x, y, z, ry=0 if along == 'z' else pi / 2), surf(surf_, merge=('floor', x, y, z)):
        n = round(w / bw); bw = w / n
        for i in range(n):
            a = -d / 2 - rnd(0, 1.2)
            while a < d / 2:
                b = a + rnd(1.1, 2.1); p, q = max(a, -d / 2), min(b, d / 2); a = b
                if q - p > .03: plank(bw - gap, q - p, -w / 2 + (i + .5) * bw, (p + q) / 2, shade(c, rnd(.8, 1.14)))
    with at(x, y, z, ry=0 if along == 'z' else pi / 2), surf('paint', .1, False): plane(w, d, 0, -.012, 0, shade(c, .25), rx=-pi / 2)
def plank(w, l, x, z, c, e=.005):
    a, b = w / 2, l / 2; V = [(-a, -.008, -b), (a, -.008, -b), (a, -.008, b), (-a, -.008, b), (-a + e, 0, -b + e), (a - e, 0, -b + e), (a - e, 0, b - e), (-a + e, 0, b - e)]
    kit.emit(V, [[4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], c, T(x, 0, z), 'solid', True, 0)
def tiles(w, d, a, b, x=0, z=0, y=0, n=.4, ry=0, pat='check', rx=0):
    with at(x, y, z, ry=ry, rx=rx), surf('gloss', merge=('floor' if not rx else 'tiles', x, y, z, float(kit.STATE['M'][0][3]), float(kit.STATE['M'][2][3]))):
        p, q = round(w / n), round(d / n); sx, sz = w / p, d / q
        for i in range(p):
            for j in range(q): plank(sx - .008, sz - .008, -w / 2 + (i + .5) * sx, -d / 2 + (j + .5) * sz, shade(a if (i + j) % 2 or pat == 'plain' else b, rnd(.93, 1.05)), .008)
    with at(x, y, z, ry=ry, rx=rx), surf('paint'): plane(w, d, 0, -.007, 0, '#B9AE9C', rx=-pi / 2)
def skirting(w, x, z, ry=0, c=IVORY, h=.16):
    with at(x, 0, z, ry=ry), surf('wood'): rb(w, h, .035, 0, 0, .018, c, .01); rb(w, .03, .05, 0, h - .02, .02, c, .01)
def wainscot(w, x, z, ry=0, c=SAGE, h=1.0, n=.22):
    """Tongue and groove boarding with a rail on top."""
    k = max(1, round(w / n)); q = w / k
    with at(x, 0, z, ry=ry), surf('wood'):
        with surf('wood', merge=('wains', x, z, w)):
            for i in range(k): poly([(-q / 2 + .004, 0), (q / 2 - .004, 0), (q / 2 - .004, h), (-q / 2 + .004, h)], .03, -w / 2 + (i + .5) * q, 0, .015, shade(c, rnd(.95, 1.04)), b=.006)
        rb(w, .05, .08, 0, h, .03, c, .015); rb(w, .14, .05, 0, 0, .025, shade(c, .94), .012)
def beam(p, q, r=.09, c=WALNUT):
    p, q = Vector(p), Vector(q); d = q - p; m = (p + q) / 2
    with surf('oak'):
        with at(m.x, m.y - r, m.z, ry=math.atan2(-d.z, d.x)): rb(d.length, r * 2, r * 1.7, 0, 0, 0, c, .025)
def legs(w, d, h, r=.03, c=WALNUT, splay=.04, y=0):
    with surf('wood'):
        for a in (-1, 1):
            for b in (-1, 1): rod((a * (w / 2 + splay), y, b * (d / 2 + splay)), (a * w / 2, y + h, b * d / 2), r * .62, c, 9, r2=r)
def couch(x, z, ry=0, c=TEAL, w=2.0, seats=2, s='cord', throw=None, cush=(MUST, TERRA)):
    with at(x, 0, z, ry=ry):
        with surf(s, 1.2):
            rb(w - .1, .2, .8, 0, .15, .02, shade(c, .9), .07); 
            for a in (-1, 1): rb(.24, .46, .92, a * (w / 2 - .1), .14, .02, c, .1); cyl(.13, .13, .9, a * (w / 2 - .1), .58, -.43, c, 18, b=.05, rx=pi / 2)
            cw = (w - .46) / seats
            for i in range(seats): pillow(cw + .02, .22, .74, -w / 2 + .23 + (i + .5) * cw, .44, .1, shade(c, 1.08)); pillow(cw + .02, .24, .56, -w / 2 + .23 + (i + .5) * cw, .74, -.26, shade(c, 1.04), rx=pi / 2 - .2)
            rb(w - .2, .66, .2, 0, .16, -.4, c, .09)
        legs(w - .3, .6, .16, .032)
        with surf('knit', 1.2): pillow(.42, .17, .42, -w / 2 + .42, .74, .0, cush[0], rx=pi / 2 - .5, ry=.25, seam=shade(cush[0], .8))
        with surf('linen', 1.2): pillow(.4, .16, .4, w / 2 - .44, .73, .0, cush[1], rx=pi / 2 - .45, ry=-.3, seam=IVORY)
        if throw:
            with surf('knit', 1.2), at(w / 2 - .1, .73, .06): drape(.3, .62, 0, 0, 0, throw, .36, sides='lr', n=18)
        solid(w, .92, h=.55); cw = (w - .46) / seats
        for i in range(seats): spot('act:sit', -w / 2 + .23 + (i + .5) * cw, .14, .5, 0, 1.0)
def easychair(x, z, ry=0, c=TERRA, s='velvet', hit=True):
    with at(x, 0, z, ry=ry):
        with surf(s, 1.2):
            rb(.66, .2, .66, 0, .18, .02, shade(c, .92), .07); pillow(.58, .2, .62, 0, .45, .06, shade(c, 1.06)); rb(.72, .74, .18, 0, .22, -.32, c, .085, rx=-.12); pillow(.54, .18, .5, 0, .76, -.2, shade(c, 1.03), rx=pi / 2 - .22)
            for a in (-1, 1): rb(.17, .36, .68, a * .38, .24, .0, c, .08)
        legs(.56, .5, .19, .03); solid(.9, .8, h=.5); spot('act:sit', 0, .12, .5, 0, 1.0) if hit else None
def track(x, z, a=.62, b=.42):
    """A wooden railway. The game runs the train round it."""
    n = 34; p = [(x + a * math.cos(i * 2 * pi / n), z + b * math.sin(i * 2 * pi / n), math.atan2(b * math.cos(i * 2 * pi / n), -a * math.sin(i * 2 * pi / n))) for i in range(n)]
    with surf('wood', 1.3):
        for px, pz, r in p: rb(.03, .012, .15, px, 0, pz, WALNUT, .003, ry=-r)
        for i in range(n):
            q = p[(i + 1) % n]
            for o in (-.045, .045): u = lambda k: (k[0] - math.sin(k[2]) * o, .02, k[1] + math.cos(k[2]) * o); rod(u(p[i]), u(q), .009, HONEY, 6)
def pouf(x, z, c=MUST, r=.3, h=.36):
    with surf('knit', 1.3): lathe([(0, 0), (r * .8, .0), (r, h * .25), (r * 1.04, h * .5), (r, h * .78), (r * .7, h * .98), (0, h)], x, 0, z, c, 28)
    solid(r * 1.5, r * 1.5, x, z, h)
def table(x, z, w=1.0, d=.6, h=.42, c=HONEY, leg=WALNUT, y=0, ry=0, s='oak'):
    with at(x, y, z, ry=ry):
        with surf(s, 1.2): rb(w, .05, d, 0, h - .05, 0, c, .02)
        with surf('wood'): rb(w - .16, .06, .03, 0, h - .11, d / 2 - .09, leg, .01); rb(w - .16, .06, .03, 0, h - .11, -d / 2 + .09, leg, .01)
        legs(w - .16, d - .16, h - .05, .032, leg); solid(w, d, h=h)
def roundtable(x, z, r=.5, h=.62, c=HONEY):
    with at(x, 0, z):
        with surf('oak', 1.2): cyl(r, r, .05, 0, h - .05, 0, c, 40, b=.018)
        with surf('wood'): lathe([(.05, h - .05), (.045, h * .7), (.07, h * .5), (.05, h * .3), (.075, .12), (.05, .06)][::-1], c=WALNUT, seg=16); [rod((0, .1, 0), (math.cos(a) * r * .72, .02, math.sin(a) * r * .72), .035, WALNUT, 8, r2=.022) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
        solid(r * 1.5, r * 1.5, h=h)
def woodchair(x, z, ry=0, c=HONEY, cush=None, s=.86, hit=True):
    """Spindle-back chair, sized for kids."""
    with at(x, 0, z, ry=ry, s=s):
        with surf('wood', 1.3):
            poly(round_pts(.44, .42, .13, 5), .045, 0, .44, 0, c, b=.014, rx=-pi / 2); legs(.3, .28, .42, .024, c, .045)
            for i in range(5): a = -.75 + i * .375; rod((math.sin(a) * .19, .45, -.12 - .07 * math.cos(a)), (math.sin(a) * .23, .86, -.2 - .08 * math.cos(a)), .011, c, 7)
            for i in range(8): a, b = -.95 + i * .2375, -.95 + (i + 1) * .2375; rod((math.sin(a) * .235, .87, -.2 - .08 * math.cos(a)), (math.sin(b) * .235, .87, -.2 - .08 * math.cos(b)), .025, c, 8)
        if cush:
            with surf('linen', 1.3): pillow(.36, .08, .34, 0, .5, .01, cush, n=8)
    if hit: solid(.36, .36, x, z, .45)
def shelf(x, y, z, w, ry=0, c=HONEY, d=.22):
    with at(x, y, z, ry=ry), surf('wood', 1.2):
        rb(w, .035, d, 0, 0, d / 2, c, .01)
        for a in (-1, 1): poly([(0, 0), (d * .8, 0), (0, -.16)], .025, a * w * .36, 0, .0, WALNUT, b=.004, ry=-pi / 2)
def spines(x, y, z, w, ry=0, h=.24, cols=(TEAL, TERRA, MUST, NAVY, SAGE, PLUM, '#C9B28C', ROSE)):
    """Books with rounded backs and gold bands, some leaning."""
    with at(x, y, z, ry=ry), surf('linen', 1.4):
        cx = -w / 2
        while cx < w / 2 - .03:
            t = rnd(.022, .05); hh = h * rnd(.7, 1); c = R.choice(cols); d = rnd(.13, .17); lean = -.16 if R.random() < .06 else 0
            box(t, hh, d, cx + t / 2 + (.02 if lean else 0), 0, d / 2 - .08, c, b=.006, rz=lean)
            if R.random() < .6 and not lean:
                with surf('metal'): box(t + .001, .008, .004, cx + t / 2, hh * .82, d - .078, MUST, b=0); box(t + .001, .008, .004, cx + t / 2, hh * .16, d - .078, MUST, b=0)
            cx += t + .003 + (.035 if lean else 0)
def bookstack(x, y, z, n=3, ry=0):
    with at(x, y, z, ry=ry), surf('linen', 1.4):
        yy = 0
        for i in range(n): t = rnd(.025, .045); w = rnd(.17, .22); a = rnd(-.3, .3); c = R.choice((TEAL, TERRA, MUST, NAVY, SAGE, ROSE)); box(w * 1.3, t, w, 0, yy, 0, c, b=.005, ry=a); box(w * 1.27, t * .7, w * .97, .006, yy + t * .15, .006, '#F4ECD8', b=0, ry=a); yy += t
def pic(x, y, z, w, h, ry=0, art='sun', fr=WALNUT, rz=0):
    """A painting: thick frame, mount and an original little picture."""
    with at(x, y, z, ry=ry, rz=rz):
        with surf('wood', 1.3):
            t = .035
            for s in (-1, 1): rb(t, h, .035, s * (w / 2 - t / 2), -h / 2, .018, fr, .008); rb(w, t, .035, 0, s * (h / 2 - t / 2) - t / 2, .018, fr, .008)
        with surf('linen', 2):
            q = lambda c, ww, hh, xx, yy, zz: plane(ww, hh, xx, yy, zz, c); W, H = w - .13, h - .13; q('#F6EEDC', w - .05, h - .05, 0, 0, .012)
            if art == 'sun': q('#F4C38A', W, H, 0, 0, .014); disc(H * .2, 0, H * .02, .016, '#E8623C'); q('#3F6F8F', W, H * .36, 0, -H * .32, .018); [q('#8FC0D4', W * k, .012, 0, -H * (.2 + i * .08), .02) for i, k in enumerate((.5, .34, .2))]
            elif art == 'hills': q('#CFE4E6', W, H, 0, 0, .014); disc(H * .11, W * .25, H * .25, .016, '#F2C14E'); [hill(W, H, k, c, .018 + i * .002, i) for i, (k, c) in enumerate(((.05, '#9CC29A'), (-.1, '#6FA36A'), (-.25, '#437A4C')))]
            elif art == 'boat': q('#BFDDE6', W, H, 0, 0, .014); q('#2F6E8C', W, H * .34, 0, -H * .33, .016); tri_([(-.22, -.14), (.22, -.14), (.14, -.27), (-.14, -.27)], H, .019, '#9A5A34'); tri_([(.015, -.12), (.2, -.12), (.015, .3)], H, .019, '#F7EFE0'); tri_([(-.015, -.12), (-.13, -.12), (-.015, .2)], H, .019, '#E0644A')
            elif art == 'heart': q('#F2D5D0', W, H, 0, 0, .014); poly(heart_pts(), .006, 0, 0, .018, TERRA, b=0, s=H * .34)
            elif art == 'star': q(NAVY, W, H, 0, 0, .014); [poly(star_pts(), .004, W * a, H * b, .018, '#F6D77A', b=0, s=H * k) for a, b, k in ((0, .02, .24), (-.32, .3, .06), (.33, .26, .07), (.3, -.32, .05), (-.3, -.28, .07))]
            elif art == 'dog': q('#A9CFC4', W, H, 0, 0, .014); disc(H * .27, 0, -H * .05, .016, '#C98B50'); [disc(H * .1, s * H * .25, H * .1, .018, '#8A5430') for s in (-1, 1)]; disc(H * .13, 0, -H * .13, .02, '#F1DDBE'); disc(H * .045, 0, -H * .07, .022, '#2A1D18'); [disc(H * .03, s * H * .11, H * .03, .022, '#2A1D18') for s in (-1, 1)]
            elif art == 'flower': q('#F3E3C4', W, H, 0, 0, .014); q('#5B8A4C', .018, H * .5, 0, -H * .22, .016); [disc(H * .09, math.cos(i * pi / 3) * H * .14, H * .12 + math.sin(i * pi / 3) * H * .14, .018, ROSE) for i in range(6)]; disc(H * .075, 0, H * .12, .021, MUST)
def disc(r, x, y, z, c): kit.emit([(x + r * math.cos(i * pi / 14), y + r * math.sin(i * pi / 14), z) for i in range(28)], [list(range(28))], c, T(), 'solid', False, 0)
def tri_(p, s, z, c): p = [(a * s, b * s, z) for a, b in p]; f = list(range(len(p))); a = sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])); kit.emit(p, [f if a > 0 else f[::-1]], c, T(), 'solid', False, 0)
def hill(W, H, k, c, z, i): p = [(-W / 2, -H / 2, z), (W / 2, -H / 2, z)] + [(W / 2 - W * j / 14, H * (k + .07 * math.sin(j * .55 + i * 2.1)), z) for j in range(15)]; kit.emit(p, [list(range(len(p)))], c, T(), 'solid', False, 0)
def plant(x, z, y=0, s=1, pot=TERRA, kind='monstera'):
    with at(x, y, z, s=s):
        with surf('stone', 1.3): lathe([(.13, 0), (.19, .02), (.23, .26), (.25, .27), (.25, .32), (.21, .32), (.2, .27)], c=pot, seg=24)
        with surf('rug'): cyl(.2, .2, .02, 0, .26, 0, '#4A3122', 16)
        with surf('leaf', 1.4):
            n = dict(monstera=11, fern=22, rubber=12, trail=16)[kind]
            for i in range(n):
                a = i * 2.4 + rnd(-.3, .3); 
                if kind == 'monstera': l, w, lift, up = rnd(.3, .42), rnd(.24, .32), rnd(.25, .62), rnd(.35, .75)
                elif kind == 'fern': l, w, lift, up = rnd(.3, .5), .09, .06, rnd(.1, .7)
                elif kind == 'rubber': l, w, lift, up = rnd(.2, .28), .13, .1 + i * .055, rnd(.3, .7)
                else: l, w, lift, up = .11, .09, .05, .4
                bx, bz = math.cos(a) * .05, math.sin(a) * .05; tip = Vector((bx + math.cos(a) * lift * .45, .3 + lift, bz + math.sin(a) * lift * .45))
                if kind == 'trail': k = i % 4; aa = k * 1.6; tip = Vector((math.cos(aa) * (.2 + .02 * i), .3 - (i // 4) * .13, math.sin(aa) * (.2 + .02 * i))); a = aa + rnd(-.8, .8)
                if kind != 'fern': rod((bx, .27, bz), tip, .008, '#5E8A45', 5)
                leaf(tip, a, up, l, w, shade(R.choice(('#4F8B43', '#3F7A3E', '#6BA24E')), rnd(.9, 1.12)))
def leaf(p, a, up, l, w, c):
    """One leaf, folded down the middle and curling over."""
    n = 6; V = []; dx, dz = math.cos(a), math.sin(a)
    for i in range(n + 1):
        t = i / n; r = math.sin(pi * min(1, t * 1.02) ** .75) * w / 2; f = l * t; h = l * (math.sin(up) * t - .75 * t * t)
        for s in (-1, 0, 1): V.append((p.x + dx * f - dz * s * r, p.y + h + abs(s) * r * .35, p.z + dz * f + dx * s * r))
    F = [[i * 3 + k, i * 3 + k + 1, i * 3 + k + 4, i * 3 + k + 3] for i in range(n) for k in (0, 1)]; kit.emit(V, F, c, T(), 'solid', True); kit.emit([(a, b - .006, d) for a, b, d in V], [q[::-1] for q in F], shade(c, .85), T(), 'solid', True)
def lamp_table(x, y, z, c=TEAL, sh='#FBE3B4', s=1):
    with at(x, y, z, s=s):
        with surf('gloss', 1.3): lathe([(.08, 0), (.085, .02), (.05, .04), (.09, .12), (.1, .18), (.05, .26), (.02, .29)], c=c, seg=22)
        with surf('metal'): cyl(.01, .01, .1, 0, .28, 0, MUST, 8)
        lathe([(.17, .33), (.11, .54)], c=(shade(sh, 1.1), sh), seg=26, mat='glow'); lathe([(.105, .54), (.165, .33)], c=sh, seg=26, mat='glow')
def lamp_floor(x, z, c=WALNUT, sh='#FBE3B4', h=1.45):
    with at(x, 0, z):
        with surf('wood'): cyl(.16, .15, .03, 0, 0, 0, c, 24, b=.01); cyl(.016, .014, h - .25, 0, .03, 0, c, 10)
        lathe([(.23, h - .32), (.15, h)], c=sh, seg=28, mat='glow'); lathe([(.145, h), (.225, h - .32)], c=sh, seg=28, mat='glow'); solid(.25, .25, h=1.4)
def pendant(x, y, z, drop=.6, c=TERRA, r=.24):
    with surf('metal'): rod((x, y, z), (x, y - drop, z), .008, '#3A2B22', 6)
    with surf('gloss', 1.3): lathe([(r, 0), (r * .92, .08), (r * .5, .2), (.05, .25), (.04, .3)], x, y - drop - .3, z, c, 30); lathe([(.03, .24), (r * .48, .19), (r * .9, .075), (r * .985, 0)], x, y - drop - .3, z, '#F7E7C4', 30)
    sph(.065, x, y - drop - .22, z, '#FFF0C2', mat='glow')
def fairy(p, q, n=14, sag=.18):
    p, q = Vector(p), Vector(q); pt = lambda t: p.lerp(q, t) - Vector((0, sag * 4 * t * (1 - t), 0))
    with surf('paint'): [rod(pt(i / n), pt((i + 1) / n), .005, '#5A4634', 4) for i in range(n)]
    for i in range(n): m = pt((i + .5) / n); sph(.024, m.x, m.y - .03, m.z, ('#FFE3A0', '#FFD27A')[i % 2], sub=1, mat='glow')
def mug(x, y, z, c=TERRA, fill='#5B3420', s=1):
    with at(x, y, z, s=s), surf('gloss', 1.5): lathe([(.036, 0), (.042, .01), (.044, .09), (.04, .09), (.037, .02), (0, .018)], c=c, seg=18); torus(.026, .007, .058, .05, 0, c, 14, 6); cyl(.038, .038, .004, 0, .072, 0, fill, 16)
def jar(x, y, z, c='#E8C07A', h=.16, r=.05, lid=WALNUT):
    with surf('gloss', 1.4): cyl(r, r, h, x, y, z, c, 16, b=.012)
    with surf('wood', 1.4): cyl(r * .9, r * .9, .025, x, y + h, z, lid, 16, b=.006)
def bowl(x, y, z, r=.13, c=SKY, fruit=True):
    with at(x, y, z):
        with surf('gloss', 1.4): lathe([(r * .45, 0), (r * .8, r * .25), (r, r * .62), (r * .93, r * .62), (r * .7, r * .3), (0, r * .14)], c=c, seg=26)
        if fruit:
            with surf('gloss', 1.4): [sph(r * .33, math.cos(a) * r * .42, r * .6, math.sin(a) * r * .42, k) for a, k in ((0, '#D8432F'), (1.6, '#F0A02E'), (3.1, '#8DB346'), (4.6, '#E6B93C'))]; sph(r * .33, 0, r * .92, 0, '#D8432F')
def basket(x, z, r=.24, h=.3, c='#C39A5F', y=0):
    with surf('rug', 1.3):
        for i in range(7): torus(r * (.86 + .03 * i), .026, x, y + .025 + i * h / 7, z, shade(c, 1 - (i % 2) * .12), 28, 7, rx=pi / 2)
        cyl(r * .86, r * .86, .02, x, y, z, shade(c, .7), 24)
def bear(x, y, z, ry=0, s=1, c='#A9713F', bow=TERRA, rx=0):
    """A plush teddy."""
    with at(x, y, z, ry=ry, s=s, rx=rx):
        with surf('rug', 1.5):
            sph(.15, 0, .15, 0, c, sy=1.1, sz=.9); sph(.125, 0, .38, .01, c, sx=1.06); sph(.1, 0, .14, .06, shade(c, 1.5), sz=.75)
            for a in (-1, 1): sph(.048, a * .1, .48, 0, c, sz=.6); sph(.028, a * .1, .48, .022, shade(c, 1.5), sz=.5); sph(.065, a * .15, .2, .06, c, sy=.75, sz=1.5); sph(.075, a * .1, .055, .15, c, sz=1.45); sph(.05, a * .1, .06, .24, shade(c, 1.5), sz=.35)
            sph(.056, 0, .35, .11, shade(c, 1.5), sy=.85)
        with surf('gloss', 2): sph(.018, 0, .37, .165, '#2A1B16'); [sph(.016, a * .048, .405, .118, '#1E1410') for a in (-1, 1)]
        with surf('linen', 1.5): [sph(.04, a * .042, .262, .125, bow, sy=.7, sz=.5) for a in (-1, 1)]; sph(.018, 0, .262, .14, shade(bow, .8))
def blocks(x, z, y=0):
    with surf('wood', 1.5):
        for i, (a, b, yy, c, r) in enumerate(((-.1, 0, 0, TERRA, .1), (.03, .03, 0, MUST, -.2), (-.03, .01, .1, TEAL, .3), (.2, .12, 0, SAGE, .5), (-.24, .14, 0, NAVY, .9))): rb(.1, .1, .1, x + a, y + yy, z + b, c, .012, ry=r)
def runner(x, z, w, d, c, edge=IVORY, ry=0, s='rug', y=0, bands=()):
    with at(x, y, z, ry=ry), surf(s):
        rb(w, .022, d, 0, 0, 0, edge, .01); rb(w - .16, .006, d - .16, 0, .022, 0, c, .002)
        for k, cc in bands: rb(w - .16, .003, .07, 0, .028, k * d, cc, .001)
        with surf('linen', 1.3): [rb(.05, .008, .016, sx * (w / 2 + .02), .004, -d / 2 + .03 + i * .05, edge, .003) for sx in (-1, 1) for i in range(int(d / .05))]
def roundrug(x, z, r, cols, s='rug'):
    with surf(s):
        for i, c in enumerate(cols): k = r * (1 - i / len(cols)); cyl(k, k - .008, .02, x, i * .004, z, c, 48, smooth=False)
def doorway(d, w=1.0, h=2.05, c=TERRA, fr=IVORY):
    """The way out, on the +z wall, with a welcome mat."""
    with at(0, 0, d / 2 - .02, ry=pi):
        with surf('wood'):
            poly(arch_pts(w + .24, h + .13, 14), .08, 0, 0, .0, fr, b=.02); poly(arch_pts(w, h, 14), .07, 0, 0, .045, c, b=.015); [rb(.012, h - .55, .02, -w / 2 + w * i / 5, .04, .075, shade(c, .72), .003) for i in range(1, 5)]
        poly(circle_pts(.17, 22), .03, 0, h - .5, .08, '#FFE6B0', b=.0, mat='glow')
        with surf('metal'): torus(.17, .02, 0, h - .5, .095, MUST, 26, 7); sph(.04, w * .36, h * .45, .11, MUST); [rb(.3, .04, .02, -w * .3, yy, .085, '#4A3A30', .006) for yy in (.35, h - .85)]
    with surf('rug'): rb(1.05, .025, .6, 0, 0, d / 2 - .55, '#9C6B43', .01)
    with surf('felt'): text('HOME' if c == TERRA else 'WELCOME', .2, 0, .028, d / 2 - .55, IVORY, .008, rx=-pi / 2, ry=0)
    spot('exit', 0, d / 2 - .5, 1.5, r=1.05)
def shell(w, d, h, c, holes, floor=HONEY, ceil='#F7EFDF', paint=False, wains=None, beams=4, skirt=IVORY, dw=1.0, bw=.17, floor_kind='boards', door_c=TERRA, tile=None, along='z'):
    """Room box. holes: dict of back, left, right, front lists of (x, y, w, h) measured along each wall."""
    g = 'paint' if paint else None; wc = '#FFFFFF' if paint else c
    for k, ww, x, z, ry in (('back', w, 0, -d / 2, 0), ('left', d, -w / 2, 0, pi / 2), ('right', d, w / 2, 0, -pi / 2), ('front', w, 0, d / 2, pi)):
        wall(ww, h, holes.get(k, []), wc, x, z, ry, grp=g)
        cut = [(a - b / 2 - .06, a + b / 2 + .06) for a, y, b, _ in holes.get(k, []) if y < .9] + ([(-dw / 2 - .14, dw / 2 + .14)] if k == 'front' else []); e = -ww / 2
        for a, b in sorted(cut) + [(ww / 2, ww / 2)]:
            if a - e > .05:
                m = (a + e) / 2; px, pz = (x + m, z) if k == 'back' else (x, z - m) if k == 'left' else (x, z + m) if k == 'right' else (x - m, z)
                wainscot(a - e, px, pz, ry, wains) if wains else skirting(a - e, px, pz, ry, skirt)
            e = b
        with surf('wood'):
            with at(x, 0, z, ry=ry): rb(ww, .1, .07, 0, h - .1, .035, skirt, .025)
    if floor_kind == 'boards': boards(w, d, floor, bw=bw, along=along)
    elif floor_kind == 'tiles': tiles(w, d, *tile, n=.5)
    with surf('paint', .5): plane(w, d, 0, h, 0, ceil, rx=pi / 2)
    for i in range(beams): zz = -d / 2 + d * (i + .5) / beams; beam((-w / 2, h - .02, zz), (w / 2, h - .02, zz), .1)
    t = .4; solid(w + 2 * t, t, 0, -d / 2 - t / 2); solid(w + 2 * t, t, 0, d / 2 + t / 2); solid(t, d, -w / 2 - t / 2, 0); solid(t, d, w / 2 + t / 2, 0); doorway(d, dw, c=door_c)
def trophy(x, y, z, s=1, c=GOLD):
    with at(x, y, z, s=s):
        box(.36, .12, .36, 0, 0, 0, INK, b=.02); lathe([(.13, 0), (.12, .03), (.04, .08), (.035, .2), (.12, .27), (.2, .4), (.23, .6), (.21, .6), (.14, .38), (0, .33)], 0, .12, 0, (shade(c, .8), c), 18); [torus(.1, .02, sx * .24, .6, 0, c, 12, 6) for sx in (-1, 1)]; poly(star_pts(), .03, 0, .64, .225, CREAM, b=0, s=.09)
def guitar(x, y, z, ry=0, rx=-.18, c='#D98A3D'):
    with at(x, y, z, ry=ry, rx=rx):
        poly([(a[0] * .9, a[1]) for a in [(.17 * math.cos(t) * (1.25 if math.sin(t) < 0 else .95), .27 * math.sin(t) * (1 if math.sin(t) < 0 else .9)) for t in [i * math.pi / 12 for i in range(24)]]], .1, 0, .3, 0, c, b=.02)
        poly(circle_pts(.055, 14), .01, 0, .36, .055, INK, b=0); box(.05, .56, .035, 0, .5, .04, WOODD, b=.008); box(.09, .14, .035, 0, 1.05, .03, WOODD, b=.01); box(.12, .02, .02, 0, .2, .06, WOODD, b=0)
        for i in range(4): box(.004, .84, .004, -.015 + i * .01, .22, .065, '#F2E3B8', b=0)
def globe(x, y, z, s=1):
    with at(x, y, z, s=s):
        cyl(.2, .1, .08, 0, 0, 0, WOODD, 16); torus(.3, .018, 0, .42, 0, GOLD, 20, 6, arc=.6, a0=-1.9, ry=.3); sph(.25, 0, .42, 0, '#3F8FE0', sub=3)
        for i, (a, e, r) in enumerate([(0, .3, .13), (.5, -.25, .1), (2, .4, .15), (2.6, -.1, .09), (4, .1, .14), (5, .6, .1), (4.6, -.5, .08), (1.2, .7, .08)]): sph(r, .165 * math.cos(a) * math.cos(e), .42 + .165 * math.sin(e), .165 * math.sin(a) * math.cos(e), '#6CBF5A', sub=1, noise=.05, seed=i, sx=.9, sy=.9, sz=.9)

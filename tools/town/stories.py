"""Film sets for the Bible stories: places a kid walks into. Same rules as interiors.py: y up, z towards you.
python film.py <set> [--quick | --view out.png x y z tx ty tz [fov]]
"day" is the story's first light and "night" its second: sunshine and storm for Noah."""
from kit import *
import kit, math
from film import surf
from furnish import *
from interiors import WARM, MOON
pi = math.pi
GRASS, GRASS2, SAND, EARTH, PITCH = '#6FA04C', '#8CB85A', '#E2C48E', '#B98E5A', '#3C2A20'
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def wob(x, z, k=1): return math.sin(x * .7 * k + 1.7 * math.sin(z * .31 * k)) * .5 + math.sin(z * .9 * k + 1.1 * math.sin(x * .53 * k)) * .5
def ground(W, D, col, high, step=1.0, over=26, sf='felt'):
    """One piece of land. Flat where the kid walks, rolling beyond it. col(x, z) paints it, high(x, z) lifts it."""
    xs = list(np.arange(-W / 2, W / 2 + .01, step)); zs = list(np.arange(-D / 2, D / 2 + .01, step)); far = [1.2, 2.5, 4, 5.8, 7.8, 10, 12.5, 15.2, 18.2, 21.5, over]
    xs = [xs[0] - f for f in far[::-1]] + xs + [xs[-1] + f for f in far]; zs = [zs[0] - f for f in far[::-1]] + zs + [zs[-1] + f for f in far]; n = len(xs)
    V = [(x, high(x, z), z) for z in zs for x in xs]; C = np.array([col(x, z) for z in zs for x in xs]); F = [[j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1] for j in range(len(zs) - 1) for i in range(n - 1)]
    with surf(sf, 1, ('floor', 'land')): kit.emit(V, F, C, T(), 'solid', True, 0)
def sky(top, low, sun=None, R=70):
    """A painted sky all round. The game darkens it for the second light."""
    V, C, F = [], [], []; n, m = 40, 12
    for j in range(m + 1):
        e = -.12 + (pi / 2 + .12) * (j / m) ** 1.25
        for i in range(n + 1):
            a = 2 * pi * i / n; V.append((R * math.cos(e) * math.sin(a), R * math.sin(e), R * math.cos(e) * math.cos(a))); c = lin(low) * (1 - smooth(0, .75, e)) + lin(top) * smooth(0, .75, e)
            if sun: d = max(0, math.cos(a - sun[0]) * math.cos(e - sun[1])); c = c + lin('#FFE3A8') * (d ** 14 * .55)
            C.append(np.clip(c, 0, 1))
    for j in range(m):
        for i in range(n): q = j * (n + 1) + i; F.append([q, q + 1, q + n + 2, q + n + 1][::-1])
    old = kit.STATE['group']; kit.STATE['group'] = 'sky'; kit.emit(V, F, np.array(C), T(), 'glow', True, 0); kit.STATE['group'] = old
def tufts(n, W, D, ok, cols, seed=4, h=.2):
    q = random.Random(seed)
    for _ in range(n):
        x, z = q.uniform(-W / 2, W / 2), q.uniform(-D / 2, D / 2)
        if not ok(x, z): continue
        V, F = [], []
        for b in range(6):
            a = q.uniform(0, 6.28); r = q.uniform(.01, .06); k = h * q.uniform(.6, 1.25); px, pz = math.cos(a) * r, math.sin(a) * r; dx, dz = -math.sin(a) * .013, math.cos(a) * .013; o = len(V); lx, lz = math.cos(a) * k * .35, math.sin(a) * k * .35
            V += [(px - dx, 0, pz - dz), (px + dx, 0, pz + dz), (px + lx * .4 + dx * .7, k * .6, pz + lz * .4 + dz * .7), (px + lx * .4 - dx * .7, k * .6, pz + lz * .4 - dz * .7), (px + lx, k, pz + lz)]; F += [[o, o + 1, o + 2, o + 3], [o + 3, o + 2, o + 1, o], [o + 3, o + 2, o + 4], [o + 4, o + 2, o + 3]]
        with surf('leaf', .6): kit.emit(V, F, q.choice(cols), T(x, 0, z), 'solid', True, .05)
def olive(x, z, s=1, seed=1, y=0):
    q = random.Random(seed); c = ('#6E8A4E', '#B4C586')
    with at(x, y, z, s=s, ry=q.uniform(0, 6)):
        with surf('bark'): tube([(0, -.1, 0), (.06, .5, .02), (-.05, 1.0, .06), (.05, 1.5, 0)], .17, '#8A7358', 10); [tube([(.03, 1.2, .02), (math.cos(a) * .35, 1.75, math.sin(a) * .35), (math.cos(a) * .75, 2.15, math.sin(a) * .75)], .075, '#8A7358', 8) for a in (.4, 2.4, 4.4)]
        with surf('leaf', .7): [leafy(r, a, b, d, k, n=150, size=.2, seed=seed * 7 + i) for i, (r, a, b, d, k) in enumerate(((.72, 0, 2.55, 0, c), (.55, .7, 2.2, .3, ('#62804A', '#A3B878')), (.55, -.55, 2.25, .45, c), (.52, -.2, 2.25, -.65, ('#789556', '#C0CF92'))))]
def cypress(x, z, h=4, y=0, seed=1):
    with surf('bark'): cyl(.12, .1, .7, x, y - .1, z, '#7A5E44', 10)
    with surf('leaf', .6): [leafy(.62 * (1 - i / 6.2) + .08, x, y + .75 + i * h / 6.4, z, (('#3F6A3C', '#74A05A'), ('#4A7743', '#82AC62'))[i % 2], n=80, size=.19, sy=1.25, seed=seed + i) for i in range(6)]
def rock(x, z, r, y=0, c='#B9AC98', seed=0):
    with surf('stone'): sph(r, x, y + r * .3, z, c, sy=.65, noise=.2, seed=seed, sub=3)
def tent(x, z, ry, c, trim, s=1):
    with at(x, 0, z, ry=ry, s=s):
        with surf('linen', 1): sheet(lambda u, v: ((u - .5) * 3.4, .02 + 2.05 * (1 - abs(v * 2 - 1) ** .9) - .1 * math.sin(u * pi) * math.sin(v * pi * 2) ** 2, (v - .5) * 3.6), 14, 14, c, flip=False); [sheet(lambda u, v, k=k: ((u - .5) * 3.42, .035 + 2.05 * (1 - abs((k + v * .05) * 2 - 1) ** .9), ((k + v * .05) - .5) * 3.62), 12, 2, trim) for k in (.12, .24, .72, .84)]
        with surf('oak'): [rod((s_ * 1.72, 0, 0), (s_ * 1.72, 2.25, 0), .05, WALNUT, 9) for s_ in (-1, 1)]; [rod((a * 1.7, .35, b * 1.45), (a * 2.3, .02, b * 2.1), .014, '#D9C49A', 5) for a in (-1, 1) for b in (-1, 1)]
        with surf('rug'): rb(2.6, .04, 2.2, 0, 0, 0, TERRA, .015); [pillow(.5, .2, .4, -.8 + i * .7, .06, -.4, (MUST, TEAL, ROSE)[i], ry=i) for i in range(3)]
    solid(3.4 * s, 2.7 * s, x, z, 1.8, ry)
def logs(x, z, ry, n=3, l=2.6):
    with at(x, 0, z, ry=ry):
        for j in range(n):
            for i in range(n - j):
                with surf('bark'): cyl(.16, .16, l, -l / 2, .16 + j * .28, (i - (n - j - 1) / 2) * .33, '#9A7350', 14, rz=-pi / 2)
                with surf('oak', 1.4): [cyl(.145, .145, .012, s * l / 2 - (.006 if s > 0 else .006), .16 + j * .28, (i - (n - j - 1) / 2) * .33, '#D9B27C', 14, rz=-pi / 2) for s in (-1, 1)]
        solid(l, .34 * n, h=.3 + .26 * (n - 1))
def crate_of(x, z, kind, ry=0, y=0):
    """Food for the journey."""
    with at(x, y, z, ry=ry):
        with surf('cord'): lathe([(.0, .02), (.24, .02), (.3, .16), (.32, .32), (.335, .36), (.31, .37), (.29, .3), (.0, .28)], c='#C99A5A', seg=24)
        q = random.Random(len(kind) + int(x * 10))
        for i in range(15 if kind != 'hay' else 0): a = i * 2.4; r = .235 * math.sqrt(i / 15); c = dict(apples=('#D8452F', '#E0762F'), figs=('#6C4A78', '#83588C'), corn=('#F2C14E', '#E3A33B'))[kind]; sph(.062, math.cos(a) * r, .36 + .03 * (1 - r / .25), math.sin(a) * r, c[i % 2], sub=2)
        if kind == 'hay': hay(0, .3, 0, .27)
        solid(.55, .55, h=.36)
def hay(x, y, z, r, n=60, seed=2):
    q = random.Random(seed)
    with surf('linen'): sph(r, x, y, z, '#D9B14F', sy=.55, noise=.12, sub=3)
    with surf('leaf', .5):
        for i in range(n): a = i * 2.4; k = math.sqrt((i + .5) / n); p = Vector((x + math.cos(a) * r * k, y + r * .55 * math.sqrt(max(0, 1 - k * k)), z + math.sin(a) * r * k)); d = Vector((q.uniform(-1, 1), q.uniform(-.1, .5), q.uniform(-1, 1))).normalized() * r * .5; rod(tuple(p - d * .5), tuple(p + d), .006, q.choice(('#E8C766', '#D9AE46', '#F2DB8C')), 3)

# ------------------------------------------------------------------ the ark
AX0, AZ, HALF, BEAM = 0, -9.2, 10.5, 3.3   # middle, half length and half width
KEEL, RAIL = .35, 6.0
def hull(x, y, side):
    """Where the hull's skin is: u along the length, v up the side."""
    u = min(1, abs(x) / HALF); v = (y - KEEL) / (RAIL - KEEL); w = BEAM * (1 - u ** 3.2) ** .62 * (.62 + .38 * min(1, v * 1.5) ** .6); return AZ + side * w
def sheer(x): return 1.5 * (abs(x) / HALF) ** 2.6   # the ends curl up
def in_door(x, y): return abs(x) < 1.72 and 1.0 < y < 4.55 - .5 * (x / 1.72) ** 2
def ark():
    q = random.Random(5); rows = 17; H = (RAIL - KEEL) / rows
    for side in (1, -1):
        for j in range(rows):
            y0 = KEEL + j * H; cuts = [-HALF, -6.6 + q.uniform(-1, 1), -2.9 + q.uniform(-.9, .9), .6 + q.uniform(-1, 1), 4.1 + q.uniform(-.9, .9), 7.6 + q.uniform(-.8, .8), HALF]
            for a, b in zip(cuts, cuts[1:]):
                n = max(3, round((b - a) / .42)); c = shade(mix('#A9713F', '#8A5530', q.random()), q.uniform(.9, 1.12)); V, F = [], []
                for i in range(n + 1):
                    x = a + .012 + (b - a - .024) * i / n; lift = sheer(x); zz = lambda y: hull(x, y, side); o = .065
                    V += [(x, y0 + lift + .02, zz(y0) + side * o), (x, y0 + H * .96 + lift, zz(y0 + H) + side * o * .75), (x, y0 + lift + .005, zz(y0) - side * .02), (x, y0 + H * .97 + lift, zz(y0 + H) - side * .04)]
                for i in range(n):
                    k = i * 4; xm = a + (b - a) * (i + .5) / n
                    if side > 0 and in_door(xm, y0 + H / 2): continue
                    F += [[k, k + 4, k + 5, k + 1], [k + 2, k + 6, k + 4, k], [k + 1, k + 5, k + 7, k + 3]] if side > 0 else [[k + 1, k + 5, k + 4, k], [k, k + 4, k + 6, k + 2], [k + 3, k + 7, k + 5, k + 1]]
                if F:
                    with surf('oak', 1): kit.emit(V, F, c, T(), 'solid', False, .02)
        with surf('wood'):   # a rail along the top and a wale half way up
            for yy, r in ((RAIL, .13), (KEEL + H * 6, .085)):
                pts = [(x, yy + sheer(x), hull(x, yy, side) + side * .08) for x in np.linspace(-HALF, HALF, 41)]; pts = [pts] if side < 0 or yy == RAIL else [[p for p in pts if p[0] < -1.8], [p for p in pts if p[0] > 1.8]]; [tube(p, r, '#6B4027', 8) for p in pts]
        with surf('paint', .1):
            V, F = [], []; xs = np.linspace(-HALF, HALF, 49); ys = np.linspace(KEEL, RAIL, 12); V = [(x, y + sheer(x), hull(x, y, side) - side * .09) for y in ys for x in xs]
            for j in range(11):
                for i in range(48):
                    if side > 0 and in_door((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2): continue
                    k = j * 49 + i; F.append([k, k + 1, k + 50, k + 49] if side > 0 else [k + 49, k + 50, k + 1, k])
            kit.emit(V, F, '#2B1B14', T(), 'solid', False, 0)
    with surf('oak'):
        for s in (-1, 1): tube([(s * (HALF - .05), KEEL + 1.2, AZ), (s * (HALF + .05), RAIL * .6 + 1.4, AZ), (s * (HALF + .12), RAIL + 1.55, AZ), (s * (HALF + .5), RAIL + 2.3, AZ), (s * (HALF + .2), RAIL + 2.75, AZ), (s * (HALF - .15), RAIL + 2.5, AZ)], .2, '#7A4A2A', 12)
        # the frame round the door
        for s in (-1, 1): z = hull(1.7, 2, 1); [rb(.28, 3.5, .3, s * 1.8, .95, z + .02, '#5E3821', .04)]
        pts = [(1.8 * math.cos(a), 4.2 + .55 * math.sin(a), hull(1.8 * math.cos(a), 4.4, 1) + .12) for a in np.linspace(0, pi, 13)]; tube(pts, .13, '#5E3821', 9)
        # deck and house
        V, F = [], []; xs = np.linspace(-HALF, HALF, 31)
        for x in xs: V += [(x, RAIL - .15 + sheer(x), hull(x, RAIL, 1) - .05), (x, RAIL - .15 + sheer(x), hull(x, RAIL, -1) + .05)]
        F = [[i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1] for i in range(30)]; kit.emit(V, F, '#B98652', T(), 'solid', False, 0)
    with at(0, RAIL - .1, AZ):
        with surf('wood'):
            for j in range(9): [rb(11.5, .235, .1, 0, j * .24, s * 1.95, shade('#C08A52', q.uniform(.88, 1.1)), .02) for s in (-1, 1)]; [rb(.1, .235, 3.9, s * 5.75, j * .24, 0, shade('#C08A52', q.uniform(.88, 1.1)), .02) for s in (-1, 1)]
            [rb(.2, 2.3, .2, sx * x, 0, sz * 1.98, '#6B4027', .03) for x in (1.95, 3.9, 5.78) for sx in (-1, 1) for sz in (-1, 1)]
            [poly([(-1.95, 0), (1.95, 0), (0, 1.35)], .1, s * 5.72, 2.15, 0, '#B57E48', ry=pi / 2, b=.01) for s in (-1, 1)]
        for i in range(6):
            x = -4.85 + i * 1.94
            with surf('paint'): rb(.8, .85, .06, x, .95, 1.98, '#2B1B14', .02)
            with surf('oak'): [rb(.95, .1, .14, x, .9 + k * .9, 2.02, '#5E3821', .02) for k in (0, 1)]; [rb(.1, .95, .14, x + s * .45, .92, 2.02, '#5E3821', .02) for s in (-1, 1)]; rb(.86, .8, .05, x, 1.02, 2.3, '#A9713F', .015, rx=-.75)
            glow_ = kit.STATE['group']; rb(.72, .78, .02, x, .98, 2.012, '#FFC870', .005, mat='glow')
        for s in (-1, 1):
            for j in range(9):
                t0 = j / 9; y, z = 3.72 - t0 * 1.75, s * (.05 + t0 * 2.6); k = 30
                for i in range(k): w = 12.6 / k; 
                with surf('wood', .9, ('roof', s, j)):
                    for i in range(k): rb(12.6 / k - .015, .045, .42, -6.3 + (i + .5) * 12.6 / k + (j % 2) * .08, y, z, shade('#8A5A36', q.uniform(.75, 1.2)), .008, rx=s * .59)
        with surf('oak'): beam((-6.35, 3.86, 0), (6.35, 3.86, 0), .1, '#6B4027')
    # inside the doorway: dark timber and a warm lamp
    with surf('oak'):
        rb(4.2, .1, 4.2, 0, 1.0, hull(0, 2, 1) - 2.1, '#7A4F2E', .01); [rb(.1, 3.9, 4.2, s * 2.05, 1.0, hull(0, 2, 1) - 2.15, '#6B4027', .01) for s in (-1, 1)]; rb(4.2, 3.9, .1, 0, 1.0, hull(0, 2, 1) - 4.2, '#5E3821', .01); rb(4.2, .1, 4.2, 0, 4.8, hull(0, 2, 1) - 2.1, '#5E3821', .01); [beam((-2, 4.72, hull(0, 2, 1) - k), (2, 4.72, hull(0, 2, 1) - k), .11, '#4A2C1A') for k in (1, 2.4, 3.8)]
        hay(-1.3, 1.1, hull(0, 2, 1) - 3.2, .5); lantern(0, 4.55, hull(0, 2, 1) - 1.7)
def lantern(x, y, z, drop=.55):
    with surf('metal'): rod((x, y, z), (x, y - drop, z), .012, MUST, 6); lathe([(.02, .34), (.1, .3), (.13, .28), (.13, .26)], x, y - drop - .34, z, '#8A5A2E', 16); lathe([(.12, .0), (.13, .02), (.13, .04), (.0, .04)], x, y - drop - .34, z, '#8A5A2E', 16); [rod((x + math.cos(a) * .115, y - drop - .31, z + math.sin(a) * .115), (x + math.cos(a) * .115, y - drop - .07, z + math.sin(a) * .115), .009, '#8A5A2E', 5) for a in (0, 1.57, 3.14, 4.71)]
    sph(.062, x, y - drop - .2, z, '#FFD27A', sub=3, sy=1.35, mat='glow')
def ramp():
    z0 = hull(0, 1.1, 1) - .1; z1 = z0 + 5.0; n = 16
    with group('ramp'):
        with surf('oak', 1):
            for i in range(n):
                t = (i + .5) / n; rb(3.0, .09, 5.1 / n - .02, 0, 1.0 * (1 - t), z0 + (z1 - z0) * t, shade('#B98652', rnd(.86, 1.12)), .015, rx=.197)
            [tube([(s * 1.42, 1.06, z0), (s * 1.42, .06, z1)], .075, '#6B4027', 8) for s in (-1, 1)]; [rod((s * 1.42, 0, z0 + k), (s * 1.42, 1.0 - k * .2, z0 + k), .07, '#6B4027', 8) for s in (-1, 1) for k in (1.2, 2.6)]
    for i in range(9): t = (i + .5) / 9; solid(2.9, 5 / 9 + .05, 0, z0 + (z1 - z0) * t, max(.02, 1.06 * (1 - t)))
    solid(2.9, 3.4, 0, z0 - 1.6, 1.08)
def rainbow():
    cols = ('#E8504A', '#F08B3C', '#F6D04D', '#6CC06A', '#4D9BE0', '#8568C8'); old = kit.STATE['group']; kit.STATE['group'] = 'rainbow'
    for i, c in enumerate(cols):
        r = 30 - i * 1.25; V, F = [], []
        for k in range(49): a = pi * k / 48; V += [(4 + r * math.cos(a), -4 + r * math.sin(a), -44), (4 + (r - 1.27) * math.cos(a), -4 + (r - 1.27) * math.sin(a), -44)]
        kit.emit(V, [[k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1] for k in range(48)], c, T(), 'glow', False, 0)
    kit.STATE['group'] = old
def noah():
    W, D = 30, 22; kit.R.seed(11)
    path = lambda x, z: smooth(1.7, .9, abs(x - .5 * math.sin(z * .5))) * smooth(-7, -4, z) + smooth(6.6, 4.6, math.hypot(x * .8, z + 1.5)) * .85
    def col(x, z): g = mix(GRASS, GRASS2, .5 + .5 * wob(x, z)); k = min(1, path(x, z) + .12 * wob(x, z, 3) * path(x, z)); return g * (1 - k) + mix(SAND, EARTH, .4 + .3 * wob(x, z, 2)) * k
    def high(x, z): d = max(0, abs(x) - 15, z - 11, -z - 15); return 0 if d == 0 else d * .1 + d * d * .011 + max(0, wob(x * .35, z * .35)) * min(6, d * .4)
    ground(W, D, col, high); sky('#4E9BDD', '#FBE9C6', (-2.2, .5)); ark(); ramp(); rainbow()
    solid(21, 5.0, AX0, AZ - .9, 6); solid(8.2, 1.4, -6.2, AZ + 1.7, 6); solid(8.2, 1.4, 6.2, AZ + 1.7, 6)
    # scaffolding, ladder and the builders' things
    with surf('oak'):
        for s in (-1, 1):
            for x in (4.2, 6.6): rod((s * x, 0, -4.7), (s * x, 4.3, -4.9), .06, '#9A7350', 8); rod((s * x, 0, -5.6), (s * x, 4.3, -5.7), .06, '#9A7350', 8); rod((s * x, 2.55, -4.7), (s * x, 2.55, -5.75), .05, '#9A7350', 8)
            [rb(3.0, .06, .28, s * 5.4, 2.6, -4.85 - k * .3, shade('#C99A62', rnd(.9, 1.1)), .012) for k in range(3)]
            rod((s * 4.0, .6, -4.72), (s * 6.8, 4, -4.85), .04, '#9A7350', 7)
        for a in (-.24, .24): rod((-7.4 + a, 0, -3.9), (-7.4 + a, 3.0, -4.75), .045, '#8A6240', 8)
        [rod((-7.64, .35 + i * .42, -3.99 - i * .118), (-7.16, .35 + i * .42, -3.99 - i * .118), .032, '#8A6240', 7) for i in range(7)]
    for s in (-1, 1): solid(3.0, 1.3, s * 5.4, -5.1, 4)
    logs(8.6, -2.2, .25); logs(-10.2, -2.6, -.2, 2)
    with at(9.6, 0, 1.4, ry=-.5):  # carpenter's bench
        with surf('oak'): rb(2.2, .1, .8, 0, .78, 0, '#B98652', .02); [rb(.12, .8, .12, a * .95, 0, b * .3, '#8A5A36', .02) for a in (-1, 1) for b in (-1, 1)]; rb(1.9, .07, .3, 0, .885, .1, '#D9B27C', .012)
        with surf('metal'): rb(.16, .08, .08, -.7, .98, -.2, '#8A8F98', .015); rb(.55, .16, .012, .5, .9, -.22, '#A8AEB8', .003, rx=.2)
        with surf('wood'): rod((-.7, .92, -.2), (-.4, .92, -.05), .022, '#8A5A36', 8)
        with surf('leaf', .6): [torus(.045, .008, rnd(-1, 1), .02, rnd(-.6, .7), '#E8CFA0', 10, 4, rx=rnd(0, 3)) for _ in range(16)]
        solid(2.2, .8, h=.9)
    with at(-8.8, 0, 1.0):  # the pot of pitch
        [rock(math.cos(a) * .5, math.sin(a) * .5, .16, seed=int(a * 9)) for a in (0, 1.05, 2.1, 3.14, 4.2, 5.2)]; [rod((math.cos(a) * .4, .05, math.sin(a) * .4), (-math.cos(a) * .25, .16, -math.sin(a) * .25), .05, '#5E3821', 7) for a in (.4, 1.6, 2.7)]
        with surf('metal'): lathe([(0, .22), (.3, .24), (.42, .42), (.4, .66), (.44, .7), (.4, .71), (.35, .6), (0, .58)], c='#4A4A50', seg=26)
        with surf('gloss'): cyl(.36, .36, .02, 0, .6, 0, PITCH, 24)
        [sph(.07, math.cos(a) * .2, .14, math.sin(a) * .2, '#FF9A3C', sy=1.7, sub=2, mat='glow') for a in (.3, 2, 3.9, 5.2)]; solid(1.1, 1.1, h=.7)
    tent(-11.6, 6.4, .5, '#D9B98C', TERRA); tent(11.8, 6.8, -.45, '#C9705A', MUST, .92)
    [crate_of(x, z, k, r) for x, z, k, r in ((3.4, -2.6, 'apples', 0), (4.2, -2.2, 'corn', 1), (3.7, -1.7, 'figs', 2), (-3.5, -2.6, 'hay', 0), (-4.3, -2.3, 'hay', 1.4))]
    with surf('stone'): [lathe([(0, 0), (.16, .02), (.24, .2), (.2, .42), (.1, .52), (.12, .58), (.1, .58)], x, 0, z, c, 20) for x, z, c in ((-9.4, 4.4, '#C8743F'), (-9.0, 4.9, '#D98C5A'), (10.0, 4.8, '#B5633A'))]
    [olive(x, z, s, i + 3) for i, (x, z, s) in enumerate(((-13.6, 1.0, 1.25), (13.8, 2.4, 1.2), (-6.8, 9.6, 1.05), (7.4, 9.7, 1.1), (14.2, -4.2, 1.35), (-14.4, -4.4, 1.3)))]; [solid(.5, .5, x, z, 2) for x, z in ((-13.6, 1.0), (13.8, 2.4), (-6.8, 9.6), (7.4, 9.7), (14.2, -4.2), (-14.4, -4.4))]
    [cypress(x, z, h, high(x, z) - .1, i * 9) for i, (x, z, h) in enumerate(((-19, -9, 5), (-21, 3, 4.4), (19.5, -7, 5), (21, 6, 4.6), (-17.5, 10, 4), (17.5, 12.5, 4.2), (24, -2, 5), (-25, -4, 5)))]
    [rock(x, z, r, seed=i) for i, (x, z, r) in enumerate(((-12.6, -1.2, .5), (12.2, -.6, .42), (5.2, 9.2, .35), (-4.6, 10.0, .3), (13.0, 9.6, .5), (-13.6, 9.0, .45)))]
    tufts(1500, W + 8, D + 4, lambda x, z: path(x, z) < .12 and z > -5.5 and high(x, z) < .1, ('#7FB04F', '#96C25E', '#6A9C46'))
    q = random.Random(8)
    for _ in range(46):
        x, z = q.uniform(-14, 14), q.uniform(-1, 10.5)
        if path(x, z) < .05:
            with surf('leaf', .5): rod((x, 0, z), (x + .02, .2, z), .008, '#6A9C46', 4); [sph(.028, x + .02 + math.cos(a) * .036, .21, z + math.sin(a) * .036, q.choice(('#FFF8EC', '#F2B33D', '#E8707A', '#9A86D8')), sy=.5, sub=1) for a in (0, 1.26, 2.5, 3.77, 5.03)]; sph(.02, x + .02, .218, z, '#F2C14E', sub=1)
    # where the game stands people, animals and pegs
    for i, (x, y) in enumerate(((-3.1, 1.35), (3.0, 1.15), (4.4, 1.6))): spot(f'peg:{i}', x, hull(x, y, 1) + .1, y, 0, 1.5)
    dz = hull(0, 1.1, 1)
    return dict(size=(W, D, 40), more=dict(door=[0, 1.06, round(dz, 2)], foot=[0, 0, round(dz + 5.2, 2)]), bright=.62,
                day=[('dome', 1.0, (.62, .8, 1.0)), ('sun', (-.62, .62, .52), 5.5, (1, .86, .62)), ('bulb', 0, 3.6, dz - 1.7, 60, WARM)],
                night=[('dome', .32, (.5, .62, .85)), ('sun', (.3, .85, .4), .35, (.6, .75, 1)), ('bulb', 0, 3.6, dz - 1.7, 260, WARM), ('bulb', -8.8, .9, 1.0, 40, (1, .55, .2))])
SETS = {'noah': noah}

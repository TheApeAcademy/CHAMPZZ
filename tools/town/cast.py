"""The grown-ups in the Bible stories, made from the same parts as the neighbours.
python build.py cast [--preview cast,x,y,z,tx,ty,tz,fov]"""
from kit import *
import kit
import people as P
from people import person, face, dress, sleeves, trousers, beard, scalp, line, ring, lock, limb, front, skull, _ring, W1
pi = math.pi
group = lambda n: P.group(n)  # person() swaps this in people.py
SKIN = dict(noah='#9A6440', nwife='#8D5A36', daniel='#A9714A', darius='#8D5A36', moses='#8A5633', miriam='#9A6440')
LONG = [(-.43, .175), (-.2, .155), (0, .134), (.1, .13), (.2, .13), (.29, .12), (.33, .08), (.355, .05)]
SLIM = [(-.43, .165), (-.2, .142), (0, .12), (.1, .113), (.2, .123), (.29, .113), (.33, .074), (.355, .05)]
def neck(): cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
def stripes(rad, ys, c, w=.011):
    r = lambda y: float(np.interp(y, *zip(*rad)))
    [ring(r(y) + .0015, w, y, c, 'solid') for y in ys]
def sash(rad, c, y=.03):
    r = float(np.interp(y, *zip(*rad))); [ring(r + .004, .012, y + k * .016, shade(c, 1 - .08 * (k % 2)), 'solid') for k in (-1, 0, 1)]
    [lock([(.05 + i * .02, y, front(.05, y, r) + .012), (.06 + i * .024, y - .1, front(.06, y - .1, r + .012) + .014), (.058 + i * .028, y - .2 - i * .03, front(.06, y - .2, r + .022) + .016)], .016, .012, c, 7, 'solid', .4) for i in range(2)]
def mantle(rad, c, trim):
    """A long open coat over the robe."""
    V, F, C = [], [], []; n, m = 36, 18
    for j in range(m + 1):
        t = j / m; y = -.4 + .725 * t; g = .5 + .22 * max(0, t - .5); a0 = pi / 2 + g; span = 2 * pi - 2 * g; r = float(np.interp(y, *zip(*rad))) + .016 + .004 * math.sin(t * 9)
        for i in range(n + 1): a = a0 + span * i / n; q = r + .004 * math.sin(a * 7 + t * 4) * (1 - t); V.append((q * math.cos(a), y, q * math.sin(a) * .8 + .004)); C.append(lin(trim if i in (0, n) or j == 0 else c))
    for j in range(m):
        for i in range(n): q = j * (n + 1) + i; F += [[q + 1, q, q + n + 1, q + n + 2], [q, q + 1, q + n + 2, q + n + 1]]
    emit(V, F, np.array(C), T(), 'solid', True, 0)
def long_beard(c):
    """The part that rests on the chest: one soft shape with a few strands on top."""
    V, F = [], []; n, m = 20, 12
    for j in range(m + 1):
        t = j / m; w = .098 * (1 - t ** 2.2) ** .5 * (1 - .25 * t) + .004; y = .035 - .23 * t; z = .105 + .035 * math.sin(t * 2.2)
        for i in range(n): a = 2 * pi * i / n; k = 1 + .06 * math.sin(a * 7 + t * 5); V.append((math.sin(a) * w * k, y, z + math.cos(a) * w * .55 * k))
    F = [[j * n + (i + 1) % n, j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n] for j in range(m) for i in range(n)]; emit(V, F, c, T(), 'solid', True, 0)
def headcloth(c, band, long=.3, low=(1.05, 1.5, 2.15), trim=None):
    """A cloth over the head, falling behind the shoulders."""
    scalp(line(*low), .02, 'solid', c=c, n=(72, 14), ridge=lambda a, t: .003 * math.sin(a * 9 + t * 5)); V, F, C = [], [], []; n, m = 26, 10
    for j in range(m + 1):
        t = j / m
        for i in range(n + 1):
            u = i / n * 2 - 1; a = u * 1.95; r = .2 + .02 * t + .006 * math.sin(u * 13) * t; V.append((math.sin(a) * r * (1 + .06 * t), .14 - t * (long + .05 * math.cos(a)), -math.cos(a) * r * .92 - .008 - .03 * t)); C.append(lin(trim if trim and j >= m - 1 else c))
    for j in range(m):
        for i in range(n): q = j * (n + 1) + i; F += [[q, q + 1, q + n + 2, q + n + 1], [q + 1, q, q + n + 1, q + n + 2]]
    emit(V, F, np.array(C), T(), 'solid', True, 0)
    if band: emit(*_ring(.198, .013, .97, 8, 44), band, T(0, .285, -.012, -.12), 'solid', True)
def cast():
    with person('noah'):
        face(iris='#5A3A1C', lash=.003, age=1)
        with group('torso'): dress('#EAD9B8', rad=LONG); stripes(LONG, (-.36, -.3, -.1), '#B5653A'); sash(LONG, '#7A3E22'); mantle(LONG, '#A9582F', '#E3B25A'); neck()
        sleeves('#EAD9B8', '#B5653A', .28, r=.057); trousers('#EAD9B8', '#7A4A2A', '#5A3520')
        with group('hair'): scalp(line(1.1, 1.42, 2.1), .009, 'solid', c='#ECE8E0', ridge=lambda a, t: .003 * math.sin(a * 21 + t * 9)); beard('#ECE8E0', 1.25); long_beard('#ECE8E0'); emit(*_ring(.193, .012, .97, 8, 44), '#B5653A', T(0, .3, -.01, -.1), 'solid', True)
    with person('nwife'):
        face(iris='#4A2A14', age=1)
        with group('torso'): dress('#7E9A6A', rad=SLIM); stripes(SLIM, (-.38, -.34), '#F0DDAA'); sash(SLIM, '#D98C3A'); neck(); [sph(.011, .07 * math.sin(a), .312 - .04 * math.cos(a), front(.07 * math.sin(a), .31, .116) + .004, ('#D98C3A', '#F0DDAA')[i % 2], sub=2) for i, a in enumerate(np.linspace(-1.2, 1.2, 9))]
        sleeves('#7E9A6A', '#F0DDAA', .27, r=.05); trousers('#7E9A6A', '#8A5530', '#5A3520')
        with group('hair'): scalp(line(.96, 1.3, 1.9), .007, 'solid', c='#CFC8BC', ridge=lambda a, t: .003 * math.sin(a * 23)); headcloth('#E9C98A', '#B5653A', .3, (.86, 1.42, 2.15), '#B5653A')
    with person('daniel'):
        face(iris='#4A2A14', lash=.0035)
        with group('torso'): dress('#F2E8D2', rad=SLIM); stripes(SLIM, (-.38, -.33), '#2F6F96'); sash(SLIM, '#D9A441'); mantle(SLIM, '#2F6F96', '#E8C46A'); neck()
        sleeves('#F2E8D2', '#2F6F96', .28, r=.052); trousers('#F2E8D2', '#8A5530', '#5A3520')
        with group('hair'):
            scalp(line(1.02, 1.36, 2.0), .014, c='#241812', ridge=lambda a, t: .006 * math.sin(a * 13 + t * 11), n=(72, 16)); beard('#241812', .32)
            for i in range(24): a = i * 2.4; e = .25 + .85 * (i / 24); d = (math.sin(e) * math.sin(a), math.cos(e), math.sin(e) * math.cos(a)); lock([skull(d, .012), skull((d[0] + .2, d[1], d[2] + .1), .035), skull((d[0] + .35, d[1] - .12, d[2] + .14), .014)], .024, .004, '#2E1F17', 7, 'solid')
    with person('darius'):
        face(iris='#3E2412', lash=.003, age=1)
        with group('torso'): dress('#6A3D7C', rad=LONG); stripes(LONG, (-.39, -.35, -.12), '#E8B84A', .014); sash(LONG, '#E8B84A'); mantle(LONG, '#8E2F3F', '#E8B84A'); neck(); torus(.082, .012, 0, .312, .012, '#E8B84A', 30, 8, rx=1.15); [sph(.013, .08 * math.sin(a), .285 - .035 * math.cos(a), front(.08 * math.sin(a), .285, .135) + .008, ('#D8452F', '#2E9C9C')[i % 2], sub=2) for i, a in enumerate(np.linspace(-1, 1, 5))]
        sleeves('#6A3D7C', '#E8B84A', .28, r=.058); trousers('#6A3D7C', '#E8B84A', '#8E2F3F')
        with group('hair'):
            scalp(line(1.05, 1.4, 2.12), .012, c='#1C1310', ridge=lambda a, t: .006 * math.sin(a * 17 + t * 14), n=(72, 16)); beard('#1C1310', 1.1); [sph(.024, *skull((math.sin(a) * .5, -.72 - .12 * j, math.cos(a) * .72), .022 + .008 * j), '#1C1310', sub=2) for j in range(3) for a in np.linspace(-.7, .7, 6)]
            lathe([(.186, 0), (.19, .06), (.197, .085), (.19, .09), (.178, .03)], 0, .262, -.006, '#E8B84A', 48, rx=-.06)
            for i in range(9): a = i * 2 * pi / 9; poly([(-.034, 0), (.034, 0), (0, .075)], .012, math.sin(a) * .191, .338 - .012 * math.cos(a), math.cos(a) * .191 - .01, '#E8B84A', ry=a, b=.002); sph(.012, math.sin(a) * .2, .305 - .012 * math.cos(a), math.cos(a) * .2 - .006, ('#D8452F', '#2E9C9C', '#FFF3D6')[i % 3], sub=2)
    with person('moses'):
        face(iris='#5A3A1C', lash=.003, age=1)
        with group('torso'): dress('#DDC9A2', rad=LONG); stripes(LONG, (-.38, -.33, -.28), '#8A3B2B'); sash(LONG, '#5A3520'); mantle(LONG, '#8A3B2B', '#DDB765'); neck()
        sleeves('#DDC9A2', '#8A3B2B', .28, r=.057); trousers('#DDC9A2', '#7A4A2A', '#5A3520')
        with group('hair'): scalp(line(1.05, 1.36, 2.0), .008, 'solid', c='#A79C8E', ridge=lambda a, t: .003 * math.sin(a * 21)); headcloth('#E9DDBE', '#8A3B2B', .3, (.9, 1.45, 2.15), '#8A3B2B'); beard('#B8AEA0', 1.2); long_beard('#B8AEA0')
    with person('miriam'):
        face(iris='#4A2A14')
        with group('torso'): dress('#C8553D', rad=SLIM); stripes(SLIM, (-.38, -.33), '#F2C869'); sash(SLIM, '#2E7C83'); neck(); [sph(.011, .07 * math.sin(a), .312 - .04 * math.cos(a), front(.07 * math.sin(a), .31, .116) + .004, ('#2E7C83', '#F2C869')[i % 2], sub=2) for i, a in enumerate(np.linspace(-1.2, 1.2, 9))]
        sleeves('#C8553D', '#F2C869', .27, r=.05); trousers('#C8553D', '#8A5530', '#5A3520')
        with group('hair'): scalp(line(.95, 1.3, 1.9), .009, c='#2A1A12', ridge=lambda a, t: .003 * math.sin(a * 25)); headcloth('#2E7C83', None, .33, (.8, 1.4, 2.15), '#F2C869'); emit(*_ring(.2, .006, .97, 8, 44), '#F2C869', T(0, .3, -.012, -.12), 'solid', True); [torus(.015, .004, s * .19, .11, .005, GOLD, 16, 6, ry=pi / 2) for s in (-1, 1)]

"""The people of Champ Town: Champ, the neighbours and the puppy.

Every group is modelled around its own joint and named after it; the game
(src/features/kids/town3d/champ3d.ts) joins the ones a person needs into one
skinned mesh. Materials: 'skin', 'outfit' and 'hair' are tinted by the kid's
My Champ choices, 'eye' is wet and shiny, 'solid' keeps its own colour.
hair_0..5 and x_* match HAIRS and EXTRAS in src/features/kids/avatar.ts.
"""
from kit import *
import kit
W1 = '#FFFFFF'; pi = math.pi; DENIM, DENIMD, SOLE = '#3C5C8C', '#2C4570', '#F7F2E8'
# joint positions for a child, standing. An adult uses the same joints on a bigger frame.
JOINTS = dict(torso=(0, .5, 0), head=(0, .865, .005), arm_l=(-.112, .782, 0), arm_r=(.112, .782, 0), leg_l=(-.066, .5, 0), leg_r=(.066, .5, 0))
ELBOW, KNEE, EYE = -.165, -.235, (.079, .187, .121)
def bump(d, c, s): return math.exp(-((d[0] - c[0]) ** 2 + (d[1] - c[1]) ** 2 + (d[2] - c[2]) ** 2) / (s * s))
def skull(d, off=0, full=1):
    """Point on the head in direction d. A soft egg with cheeks, chin, button nose and eye sockets."""
    x, y, z = d; n = math.sqrt(x * x + y * y + z * z); x, y, z = x / n, y / n, z / n; r = 1
    px, py, pz = x * .186, y * .202, z * .184; k = max(0, -y); px *= 1 - .2 * k * k; pz *= 1 - .1 * k * k; pz += .012 * max(0, -z) * -1 * max(0, y + .3)
    q = (x, y, z)
    if full:
        for s in (-1, 1): r += .085 * bump(q, (s * .56, -.36, .74), .36); r -= .085 * bump(q, (s * .42, .02, .9), .2)
        r += .04 * bump(q, (0, -.86, .5), .3); r += .03 * bump(q, (0, .42, .9), .4); r += .15 * bump(q, (0, -.2, .98), .125) + .045 * bump(q, (0, -.06, 1), .12); r -= .028 * bump(q, (0, -.47, .88), .16)
    r += off / .19; return (px * r, py * r + .2, pz * r)
def scalp(low, off=.012, mat='hair', n=(44, 14), ridge=None, c=W1, thick=.02, z0=0):
    """Hair hugging the head from the crown down to low(az), az 0 = front. ridge(az, t) pushes strands in and out."""
    V, F = [], []; na, nt = n
    for i in range(na):
        a = 2 * pi * i / na; lo = low(a)
        for j in range(nt + 1):
            t = j / nt; th = t * lo; d = (math.sin(th) * math.sin(a), math.cos(th), math.sin(th) * math.cos(a)); o = off + (ridge(a, t) if ridge else 0); o = o * min(1, (1 - t) * 6 + .12); V.append(skull(d, o, 0))
    for i in range(na):
        k = (i + 1) % na
        for j in range(nt): F.append([i * (nt + 1) + j, i * (nt + 1) + j + 1, k * (nt + 1) + j + 1, k * (nt + 1) + j])
    emit(V, F, c, T(), mat, True, 0)
def line(front=1.02, side=1.35, back=2.05, temple=0):
    """Hairline as an angle from the crown: front, over the ears, down the neck."""
    def f(a):
        a = abs((a + pi) % (2 * pi) - pi); 
        if a < pi / 2: t = a / (pi / 2); t = t * t * (3 - 2 * t); return front + (side - front) * t - temple * math.sin(t * pi)
        t = (a - pi / 2) / (pi / 2); t = t * t * (3 - 2 * t); return side + (back - side) * t
    return f
def lock(p, r0, r1=.004, c=W1, seg=7, mat='hair', flat=1):
    """A tapered strand along points p."""
    V, F = [], []; n = len(p)
    for i, q in enumerate(p):
        a = Vector(p[min(i + 1, n - 1)]) - Vector(p[max(i - 1, 0)]); a.normalize(); u = a.cross(Vector((0, 1, .01))); u.normalize(); w = a.cross(u); r = r0 + (r1 - r0) * (i / (n - 1)) ** 1.6; r *= .55 + .45 * min(1, i / (n * .25))
        for k in range(seg): b = -2 * pi * k / seg; o = u * math.cos(b) * r + w * math.sin(b) * r * flat; V.append(tuple(Vector(q) + o))
    for i in range(n - 1):
        for k in range(seg): k2 = (k + 1) % seg; F.append([i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k])
    F.append(list(range(seg))[::-1]); F.append([(n - 1) * seg + k for k in range(seg)]); emit(V, F, c, T(), mat, True, .02)
def curls(c, r, n, s, seed=0, col=W1, sq=(1, 1, 1), skip=None):
    """A soft cloud of ringlets."""
    rr = random.Random(seed)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - y * y); a = i * 2.39996; d = (math.cos(a) * q, y, math.sin(a) * q)
        if skip and skip(d): continue
        x, yy, z = (c[k] + d[k] * r * sq[k] for k in range(3)); k = s * rr.uniform(.82, 1.15); sph(k, x, yy, z, col, sub=1, mat='hair'); torus(k * .74, k * .3, x + d[0] * k * .5, yy + d[1] * k * .5, z + d[2] * k * .5, col, 9, 5, rx=rr.uniform(0, 3), ry=rr.uniform(0, 3), mat='hair')
def tone(V, base, f): return np.array([lin(base) * f(v) for v in V])
def face(skin=W1, lash=.0045, iris='#5A3418', age=0, mat='skin', smile=1):
    with group('head'):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); V, F = kit._bm(bm); P = [skull(v) for v in V]
        def sh(i): d = V[i]; b = sum(bump(d, (s * .6, -.36, .7), .27) for s in (-1, 1)); n = bump(d, (0, -.2, .98), .16); u = max(0, -d[1] - .45); return np.array([1 + .05 * b, 1 - .2 * b - .06 * n - .18 * u, 1 - .2 * b - .07 * n - .2 * u])
        emit(P, F, np.clip(np.array([lin(skin) * sh(i) for i in range(len(P))]), 0, 1), T(), mat, True, 0)
        for s in (-1, 1):  # ears
            sph(.043, s * .183, .185, -.008, skin, sx=.42, sy=1.12, sz=.82, sub=3, mat=mat, ry=s * -.35); torus(.026, .008, s * .199, .19, .002, shade(skin, .9), 16, 6, ry=pi / 2 - s * .35, mat=mat)
        cyl(.05, .056, .1, 0, -.045, -.012, shade(skin, .86), 16, mat=mat)
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('eye_' + n):  # centred on the eyeball
            sph(.056, 0, 0, 0, '#FBF8F2', sub=3, mat='eye')
            def cap(r, a0, a1, c, m='eye'):
                V, F = [], []; k = 24
                for i in range(k):
                    b = 2 * pi * i / k
                    for a in (a0, (a0 + a1) / 2, a1): V.append((r * math.sin(a) * math.cos(b), r * math.sin(a) * math.sin(b), r * math.cos(a)))
                for i in range(k): j = (i + 1) % k; [F.append([i * 3 + q, i * 3 + q + 1, j * 3 + q + 1, j * 3 + q]) for q in (0, 1)]
                emit(V, F, c, T(0, 0, 0, 0, s * .1), m, True, 0)
            cap(.0568, .5, .585, shade(iris, .35)); cap(.0572, .3, .52, iris); cap(.0575, .2, .36, shade(iris, 1.9)); cap(.0580, 0.001, .27, '#0C0A10')
            sph(.0105, .013 , .018, .0515, W1, sub=2, mat='glint'); sph(.0052, -.011, -.012, .054, W1, sub=1, mat='glint')
        with group('lid_' + n):  # turns down over the eye to blink
            V, F = [], []; k, m = 20, 8; r = .0605
            for i in range(m + 1):
                a = -.1 + 1.75 * i / m
                for j in range(k + 1): b = pi * j / k; V.append((-r * math.cos(b), r * math.sin(b) * math.sin(a), r * math.sin(b) * math.cos(a)))
            for i in range(m):
                for j in range(k): q = i * (k + 1) + j; F.append([q, q + 1, q + k + 2, q + k + 1])
            emit(V, F, shade(skin, .93), T(), mat, True, 0); e = [(-r * 1.01 * math.cos(pi * j / 14), r * 1.03 * math.sin(pi * j / 14) * math.sin(-.1), r * 1.03 * math.sin(pi * j / 14) * math.cos(-.1)) for j in range(1, 14)]
            for j, (p, q) in enumerate(zip(e, e[1:])): rod(p, q, lash, '#1D1412', 6)
            if lash > .004: [lock([(s * .05, -.002, .034), (s * .061, .004, .035 - .004 * i), (s * .067, .013 + .005 * i, .03 - .005 * i)], .0035, .001, '#1D1412', 5, 'solid') for i in (0, 1)]
    with group('brow'):  # both, in head space around eye height
        for s in (-1, 1): p = [skull((s * (.2 + .46 * t), .405 + .06 * math.sin(pi * min(1, t * 1.05)) - .05 * t , .93 - .3 * t), .004) for t in np.linspace(0, 1, 7)]; lock([(x, y - EYE[1], z) for x, y, z in p], .0125, .003, W1 if mat == 'skin' and not age else '#D8D4CC', 7, 'hair', .6)
    with group('smile'):
        P = [skull((x, -.46 - .10 * smile * (1 - (x / .34) ** 2), .9), .0015) for x in np.linspace(-.3, .3, 13)]; [rod(p, q, .0042, '#6B2A22', 6) for p, q in zip(P, P[1:])]; [sph(.0075, *skull((s * .31, -.455, .9), -.001), shade(skin, .82), sub=2, mat=mat) for s in (-1, 1)]
    with group('mouth'):  # the open laugh, scaled up from nothing
        def patch(f, n, m, c, m_='solid'):
            V = [f(i / n, j / m) for j in range(m + 1) for i in range(n + 1)]; F = [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)]; emit(V, F, c, T(), m_, True, 0)
        o = skull((0, -.46, .9), 0); top = lambda x: -.43 - .03 * (1 - (x / .3) ** 2); low = lambda x: -.43 - .36 * math.sqrt(max(0, 1 - (x / .3) ** 2)); r = lambda x, y, k: tuple(a - b for a, b in zip(skull((x, y, .9), k), o))
        patch(lambda u, v: (lambda x: r(x, top(x) + (low(x) - top(x)) * v, .0015))((u - .5) * .6), 16, 6, '#57161A'); patch(lambda u, v: (lambda x: r(x, top(x) + (low(x) - top(x)) * .3 * v, .003))((u - .5) * .54), 14, 3, '#FFFDF8'); patch(lambda u, v: (lambda x: r(x, low(x) + (top(x) - low(x)) * .42 * (1 - v), .0028))((u - .5) * .4), 12, 3, '#E5717A')
def hand(s, skin=W1, mat='skin'):
    """Palm and fingers at the wrist (origin), hanging down. s: -1 left, 1 right."""
    sph(.027, 0, -.022, 0, skin, sx=.62, sy=1.1, sz=1.0, sub=3, mat=mat)
    for i in range(4): z = (.0195 - .013 * i); a = (0, -.04, z * .95); b = (-s * .004, -.062 - .004 * (i in (1, 2)), z * 1.08); d = (-s * .013, -.076 - .005 * (i in (1, 2)), z * 1.08); rod(a, b, .0078, skin, 8, mat, .0075); sph(.0078, *b, skin, sub=1, mat=mat); rod(b, d, .0075, skin, 8, mat, .0066); sph(.0066, *d, skin, sub=1, mat=mat)
    rod((-s * .004, -.014, .02), (-s * .012, -.036, .036), .0095, skin, 8, mat, .008); sph(.008, -s * .012, -.036, .036, skin, sub=1, mat=mat)
def limb(rad, L, c, mat='outfit', seg=18, folds=(), n=22, bend=None, wob=.0025, seed=0):
    """A sleeve or trouser leg hanging from the origin; folds: (where, how deep) creases."""
    V, F = [], []; xs, rs = zip(*rad)
    for j in range(n + 1):
        t = j / n; r = float(np.interp(t, xs, rs)); f = sum(d * math.exp(-((t - w) / .035) ** 2) for w, d in folds)
        for i in range(seg): a = 2 * pi * i / seg; q = r + f * (1 + .5 * math.sin(a * 2 + w_(j))) + wob * math.sin(a * 3 + t * 13 + seed); V.append((q * math.cos(a), -t * L, -q * math.sin(a)))
    for j in range(n):
        for i in range(seg): k = (i + 1) % seg; F.append([(j + 1) * seg + i, (j + 1) * seg + k, j * seg + k, j * seg + i])
    F.append([i for i in range(seg)]); F.append([n * seg + i for i in range(seg)][::-1]); emit(V, F, c, T(), mat, True, 0)
def w_(j): return j * .4
def shoe(s, c=W1, trim=CORAL, y=-.468):
    """Trainer: heel under the ankle, toe forward."""
    V, F = [], []; n, m = 24, 8; prof = [(1.0, 0), (1.04, .012), (1.04, .024), (1.0, .03), (.99, .045), (.9, .062), (.68, .078), (.4, .088), (.1, .09)]; cols = []
    for (k, h) in prof:
        for i in range(n):
            a = 2 * pi * i / n; ca, sa = math.cos(a), math.sin(a); z = .022 + .068 * ca * k; w = (.036 + .008 * max(0, ca)) * k; lift = .012 * max(0, ca) ** 2 * (h < .02); hh = h * (1 - .28 * max(0, ca) * (h > .03)); V.append((w * sa + s * .004 * ca, y + hh + lift, z)); cols.append(lin(SOLE) if h < .029 else lin(c))
    for j in range(len(prof) - 1):
        for i in range(n): k = (i + 1) % n; F.append([j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i])
    F.append([(len(prof) - 1) * n + i for i in range(n)]); F.append([i for i in range(n)][::-1]); emit(V, F, np.array(cols), T(), 'solid', True, 0)
    for i in range(3): rod((-.017, y + .074 - i * .010, .044 + i * .013), (.017, y + .074 - i * .010, .044 + i * .013), .0034, trim, 6)
    [poly([(-.03, .0), (.012, .0), (.026, .012), (-.016, .012)], .002, q * .0385, y + .036, .02, trim, b=0, ry=q * pi / 2, mat='solid') for q in (-1, 1)]; torus(.03, .0065, 0, y + .083, .004, shade(trim, 1), 18, 6, rx=pi / 2)
def torso_shape(rad, c, mat='outfit', seg=30, dz=.76, folds=.0022, seed=1):
    V, F = [], []; n = 24; ys, rs = zip(*rad)
    for j in range(n + 1):
        y = ys[0] + (ys[-1] - ys[0]) * j / n; r = float(np.interp(y, ys, rs))
        for i in range(seg): a = 2 * pi * i / seg; q = r + folds * math.sin(a * 5 + seed + y * 24) * (1 - j / n) * 2; V.append((q * math.cos(a), y, -q * math.sin(a) * dz + .004))
    for j in range(n):
        for i in range(seg): k = (i + 1) % seg; F.append([j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i])
    F.append([i for i in range(seg)][::-1]); F.append([n * seg + i for i in range(seg)]); emit(V, F, c, T(), mat, True, 0)
def ring(r, w, y, c, mat='outfit', dz=.76, side=8, seg=32, z=.004, rx=0): emit(*_ring(r, w, dz, side, seg), c, T(0, y, z, rx), mat, True, 0)
def _ring(r, w, dz, side, seg):
    V, F = [], []
    for i in range(seg):
        a = 2 * pi * i / seg
        for k in range(side): b = 2 * pi * k / side; q = r + w * math.cos(b); V.append((q * math.cos(a), w * math.sin(b), -q * math.sin(a) * dz))
    for i in range(seg):
        for k in range(side): i2, k2 = (i + 1) % seg, (k + 1) % side; F.append([i * side + k, i2 * side + k, i2 * side + k2, i * side + k2])
    return V, F
def front(x, y, r, dz=.76): return .004 + dz * math.sqrt(max(0, r * r - x * x))
def champ():
    face()
    with group('torso'):  # hoodie: hem, body, kangaroo pocket, hood lying on the back, cords and a gold star
        torso_shape([(-.062, .118), (-.04, .134), (.02, .134), (.12, .125), (.21, .126), (.265, .122), (.3, .106), (.325, .078), (.345, .055), (.36, .045)], W1); ring(.127, .013, -.06, shade(W1, .84), side=8); torso_shape([(-.075, .085), (-.05, .108), (-.01, .114)], DENIM, 'solid')
        V = []; F = []; n = 10
        for j in range(6):
            for i in range(n + 1): u = i / n * 2 - 1; t = j / 5; w = .083 - .03 * t; x = u * w; y = .012 + .085 * t; V.append((x, y, front(x, y, .129) + .006 * (1 - u ** 6) * (1 if 0 < j < 5 else .2)))
        for j in range(5):
            for i in range(n): q = j * (n + 1) + i; F.append([q, q + 1, q + n + 2, q + n + 1])
        emit(V, F, shade(W1, .94), T(), 'outfit', True, 0)
        torus(.062, .024, 0, .325, -.03, W1, 26, 10, rx=pi / 2 + .5, mat='outfit'); sph(.088, 0, .275, -.088, shade(W1, .96), sx=1.0, sy=.82, sz=.42, sub=3, mat='outfit'); sph(.062, 0, .322, -.062, shade(W1, .55), sx=1, sy=.35, sz=.6, sub=3, mat='outfit')
        for s in (-1, 1): lock([(s * .028, .315, .056), (s * .032, .27, .088), (s * .03, .22, .1), (s * .034, .185, .102)], .0042, .004, '#FFF8EC', 6, 'solid'); sph(.006, s * .034, .182, .103, GOLD, sub=1)
        poly(star_pts(), .012, 0, .165, front(0, 0, .1235) + .003, GOLD, b=.004, s=.036); cyl(.044, .05, .06, 0, .33, .0, shade(W1, .84), 14, mat='skin')
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('arm_' + n):
            sph(.047, 0, -.006, 0, W1, sx=.98, sy=.92, sz=1, sub=3, mat='outfit'); limb([(0, .046), (.2, .05), (.5, .0445), (.86, .045), (.93, .047), (1, .032)], .305, W1, folds=((.52, -.003), (.58, .003), (.83, .005), (.88, -.003)), seed=s); torus(.029, .009, 0, -.305, 0, shade(W1, .84), 18, 8, rx=pi / 2, mat='outfit')
            with at(0, -.315, 0): hand(s)
        with group('leg_' + n):
            sph(.06, 0, -.005, 0, DENIM, sub=3); limb([(0, .06), (.15, .064), (.5, .054), (.9, .056), (1, .057)], .385, DENIM, 'solid', folds=((.55, .0035), (.6, -.002), (.86, .005), (.92, .004)), seed=s + 2); torus(.0525, .0095, 0, -.38, 0, '#8FA9CF', 20, 8, rx=pi / 2); cyl(.03, .032, .05, 0, -.425, .002, '#FFFDF6', 12); shoe(s)
    hairs(); extras()
def hairs():
    grain = lambda a, t: .0022 * math.sin(a * 21 + t * 6) + .002 * math.sin(a * 9 + t * 14)
    with group('hair_0'):  # short, neat hairline, soft texture on top
        scalp(line(1.0, 1.34, 1.95, .1), .013, ridge=lambda a, t: .008 * (1 - t) + .002 * math.sin(a * 17 + t * 11) * math.cos(t * 23), n=(64, 18)); curls((0, .235, -.012), .163, 120, .021, 3, sq=(1.02, 1, 1.05), skip=lambda d: d[1] < .48 or (d[2] > .45 and d[1] < .62))
    with group('hair_1'):  # two puffs
        scalp(line(1.0, 1.36, 2.0, .06), .009, ridge=grain, n=(72, 14))
        for s in (-1, 1): curls((s * .172, .385, -.03), .068, 46, .027, s + 9); torus(.036, .012, s * .128, .345, -.022, GOLD, 18, 8, rz=s * -.85, ry=pi / 2); sph(.05, s * .17, .384, -.03, W1, sub=2, mat='hair')
    with group('hair_2'):  # cornrows into braids with beads
        scalp(line(1.0, 1.38, 2.0, .05), .009, ridge=lambda a, t: .008 * abs(math.sin(a * 7)) ** .5 * min(1, t * 3), n=(112, 14))
        for k in range(11):
            a = pi * (.42 + 1.16 * k / 10); th = 1.45 if k in (0, 10) else 1.75; b = skull((math.sin(th) * math.sin(a), math.cos(th), math.sin(th) * math.cos(a)), .006, 0); L = .15 + .03 * (k % 2)
            for i in range(9): t = i / 9; o = .0065 * (1 if i % 2 else -1); sph(.0165 - .0035 * t, b[0] * (1 + .22 * t) + o * math.cos(a), b[1] - L * t, b[2] * (1 + .12 * t) + o * math.sin(a), W1, sub=2, mat='hair', sy=1.05)
            sph(.0145, b[0] * 1.22, b[1] - L - .004, b[2] * 1.12, [GOLD, CORAL, '#3FB8C6'][k % 3], sub=2); sph(.012, b[0] * 1.23, b[1] - L - .028, b[2] * 1.12, W1, sub=2, mat='hair')
    with group('hair_3'):  # bun with a ribbon and loose strands
        scalp(line(.98, 1.36, 2.0, .06), .012, ridge=lambda a, t: .0032 * math.sin(a * 26) * t, n=(104, 14)); sph(.07, 0, .43, -.055, W1, sub=3, mat='hair', sy=.86)
        for i in range(7): p = [(math.cos(q + i * .9) * (.03 + .042 * math.sin(pi * k / 9)), .39 + .012 * k, -.055 + math.sin(q + i * .9) * (.03 + .042 * math.sin(pi * k / 9))) for k, q in enumerate(np.linspace(0, 2.2, 10))]; lock(p, .017, .012)
        torus(.05, .013, 0, .392, -.045, CORAL, 22, 8, rx=pi / 2 - .2); [sph(.026, s * .038, .398, .012, CORAL, sx=1.3, sy=.8, sz=.5, sub=2) for s in (-1, 1)]; sph(.012, 0, .398, .02, shade(CORAL, .8), sub=2); [lock([skull((s * .72, .52, .6), .006, 0), skull((s * .86, .2, .55), .012, 0), skull((s * .9, -.15, .5), .016, 0), skull((s * .84, -.38, .5), .02, 0)], .0085, .002) for s in (-1, 1)]
    with group('hair_4'):  # big soft curls
        scalp(line(.98, 1.34, 2.05, .05), .016, n=(48, 12)); curls((0, .245, -.026), .196, 190, .037, 5, sq=(1.06, 1, .98), skip=lambda d: (d[1] < -.5) or (d[2] > .3 and d[1] < .4) or (d[2] > .0 and d[1] < -.12))
    with group('hair_5'):  # cap, with hair showing underneath
        scalp(line(1.1, 1.42, 2.05), .008, ridge=grain, n=(60, 12)); hat = lambda a, t: .003 * abs(math.sin(a * 3)) ** .25
        V, F = [], []; na, nt = 60, 12
        for i in range(na):
            a = 2 * pi * i / na
            for j in range(nt + 1): th = 1.2 * j / nt; V.append(tuple(np.array(skull((math.sin(th) * math.sin(a), math.cos(th), math.sin(th) * math.cos(a)), .026 + hat(a, 1), 0)) + (0, .004, 0)))
        for i in range(na): k = (i + 1) % na; F += [[i * (nt + 1) + j, i * (nt + 1) + j + 1, k * (nt + 1) + j + 1, k * (nt + 1) + j] for j in range(nt)]
        emit(V, F, BLUE, T(), 'solid', True, 0); sph(.013, 0, .432, -.002, GOLD, sub=2, sy=.6); V, F = [], []; n = 18
        for sd in (0, 1):
            for j in range(6):
                for i in range(n + 1): b = (i / n - .5) * 2.1; t = j / 5; rr = .198 + .1 * t * math.cos(b * .9) ** .6; V.append((rr * math.sin(b), .287 - .03 * t - .035 * abs(b) ** 2 * t * .5 - sd * .007, rr * math.cos(b) * .98))
        k = (n + 1) * 6
        for j in range(5):
            for i in range(n): q = j * (n + 1) + i; F += [[q, q + n + 1, q + n + 2, q + 1], [q + k, q + k + 1, q + k + n + 2, q + k + n + 1]]
        emit(V, F, shade(BLUE, .9), T(), 'solid', True, 0); poly(star_pts(), .012, 0, .345, .19, GOLD, b=.003, s=.034, rx=-.32)
def extras():
    with group('x_headband'): emit(*_ring(.186, .014, .97, 8, 40), CORAL, T(0, .318, -.012, .2), 'solid', True); poly(star_pts(), .014, 0, .288, .184, GOLD, b=.004, s=.03, rx=-.2)
    with group('x_crown'):
        lathe([(.118, 0), (.126, .012), (.128, .045), (.118, .045), (.114, .004)], 0, .372, -.012, GOLD, 32)
        for i in range(7): a = i * 2 * pi / 7 + pi / 2; poly([(-.05, 0), (.05, 0), (0, .075)], .012, math.cos(a) * .121, .412, -.012 + math.sin(a) * .121, GOLD, b=.003, ry=pi / 2 - a); sph(.012, math.cos(a) * .121, .49, -.012 + math.sin(a) * .121, [CORAL, '#3FB8C6'][i % 2], sub=2, mat='eye')
    with group('x_medal'): [lock([(s * .05, .33, .03), (s * .045, .25, .098), (0, .115, .108)], .009, .009, CORAL, 6, 'solid', .3) for s in (-1, 1)]; cyl(.036, .036, .011, 0, .09, .105, GOLD, 26, rx=pi / 2, b=.003); poly(star_pts(), .007, 0, .09, .118, '#FFF3C9', b=0, s=.02)
    with group('x_cape'):
        V, F = [], []; n, m = 16, 14
        for sd in (0, 1):
            for j in range(m + 1):
                for i in range(n + 1): u = i / n - .5; t = j / m; V.append((u * (.2 + .24 * t), .325 - t * .56, -.095 - .11 * t - .02 * math.cos(u * 22) * t - (.12 * (.25 - u * u)) - sd * .006))
        k = (n + 1) * (m + 1)
        for j in range(m):
            for i in range(n): a = j * (n + 1) + i; q = [a, a + 1, a + n + 2, a + n + 1]; F += [q[::-1], [x + k for x in q]]
        emit(V, F, CORAL, T(), 'solid', True); torus(.066, .012, 0, .33, -.008, GOLD, 26, 8, rx=pi / 2 + .2)

# ------------------------------------------------------------------ neighbours
def dress(c, mat='solid', length=.3, flare=.2, seed=1, rad=None):
    torso_shape(rad or [(-length, flare), (-length * .5, flare * .82), (0, .125), (.09, .108), (.2, .124), (.29, .112), (.33, .07), (.355, .05)], c, mat, folds=.006, seed=seed, seg=40)
def sleeves(c, cuff=None, L=.305, mat='solid', skin=W1, r=.047, bare=0):
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('arm_' + n):
            sph(r, 0, -.006, 0, c, sy=.92, sub=3, mat=mat)
            if bare: limb([(0, .034), (.5, .029), (1, .023)], .315, skin, 'skin', wob=0)
            limb([(0, r), (.3, r * 1.04), (.6, r * .93), (1, r * (.85 if not bare else 1.15))], L, c, mat, folds=((.5, .003), (.85, .004)), seed=s); torus(r * (.78 if not bare else 1.12), .007, 0, -L, 0, cuff or shade(c, .8), 20, 6, rx=pi / 2, mat=mat)
            with at(0, -.315, 0): hand(s, skin)
def trousers(c, shoe_c=W1, trim=CORAL, r=.059, boots=None, skin=W1):
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('leg_' + n):
            if c: sph(r, 0, -.005, 0, c, sub=3); limb([(0, r), (.5, r * .86), (1, r * .82)], .39 if not boots else .3, c, 'solid', folds=((.55, .003), (.95, .004)), seed=s + 3)
            else: limb([(0, .046), (.45, .036), (.7, .037), (1, .026)], .43, skin, 'skin', wob=0)
            if boots: limb([(0, .05), (.2, .047), (1, .044)], .2, boots, 'solid', wob=0) if False else [lathe([(.052, -.27), (.047, -.29), (.043, -.4), (.043, -.43)][::-1], c=boots, seg=18), torus(.05, .006, 0, -.27, 0, shade(boots, 1.3), 18, 6, rx=pi / 2)]
            shoe(s, boots or shoe_c, trim)
def person(name):
    """Everything inside belongs to one neighbour: groups come out as <name>.<joint>."""
    @contextmanager
    def ctx():
        old = kit.STATE['group']; g = kit.group
        @contextmanager
        def pre(n):
            o = kit.STATE['group']; kit.STATE['group'] = f'{name}.{n}'
            try: yield
            finally: kit.STATE['group'] = o
        globals()['group'] = pre
        try: yield
        finally: globals()['group'] = g; kit.STATE['group'] = old
    return ctx()
def glasses(c='#4A3226', r=.052, round_=True):
    [torus(r, .0055, s * EYE[0], EYE[1] - .002, .182, c, 26, 7, ry=s * .28) for s in (-1, 1)]; rod((-.03, .19, .2), (.03, .19, .2), .0045, c, 6); [rod((s * .128, .19, .165), (s * .19, .195, .0), .0045, c, 6) for s in (-1, 1)]
def neighbours():
    with person('bisi'):  # the baker: headwrap, apron, rolled sleeves
        face(iris='#4A2A14')
        with group('torso'):
            dress('#D9603F', length=.33, flare=.185); ring(.112, .012, .085, MINT if False else '#2E7C83', 'solid'); 
            V, F = [], []; n, m = 14, 14
            for j in range(m + 1):
                for i in range(n + 1): t = j / m; y = .27 - .52 * t; w = (.07 if t < .34 else .115 + .02 * t); u = i / n * 2 - 1; rr = float(np.interp(y, [-.33, -.165, 0, .09, .2, .29], [.196, .165, .137, .12, .134, .122])); x = u * w; V.append((x, y, front(x, y, rr) + .004))
            for j in range(m):
                for i in range(n): q = j * (n + 1) + i; F.append([q + n + 1, q + n + 2, q + 1, q])
            emit(V, F, '#FBF3E2', T(), 'solid', True, 0); [lock([(s * .068, .27, .085), (s * .06, .32, .04), (s * .045, .345, -.02)], .006, .006, '#FBF3E2', 6, 'solid') for s in (-1, 1)]; poly(heart_pts(), .006, 0, .17, .105, '#D9603F', b=0, s=.026); cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#D9603F', '#E3A33B', .15, bare=1, r=.052); trousers(None, '#6B4027', '#E3A33B')
        with group('hair'):
            scalp(line(1.05, 1.4, 2.0), .006); V, F = [], []; na, nt = 64, 14
            for i in range(na):
                a = 2 * pi * i / na
                for j in range(nt + 1): t = j / nt; th = 1.22 * t; o = .022 + .05 * (1 - t) + .007 * math.sin(a * 5 + t * 9) + .004 * math.sin(a * 11 - t * 7); V.append(tuple(np.array(skull((math.sin(th) * math.sin(a), math.cos(th), math.sin(th) * math.cos(a)), o, 0))))
            for i in range(na): k = (i + 1) % na; F += [[i * (nt + 1) + j, i * (nt + 1) + j + 1, k * (nt + 1) + j + 1, k * (nt + 1) + j] for j in range(nt)]
            emit(V, F, '#E3A33B', T(), 'solid', True, 0); emit(*_ring(.191, .021, .98, 8, 40), '#D98C2B', T(0, .268, -.004, .1), 'solid', True); [sph(.05, s * .035, .43 + .012 * s, .06, '#E3A33B', sx=1.2, sy=.75, sz=.6, sub=3, rz=s * .5) for s in (-1, 1)]; sph(.024, 0, .428, .085, '#D98C2B', sub=2); [torus(.017, .004, s * .19, .115, .005, GOLD, 16, 6, ry=pi / 2) for s in (-1, 1)]
    with person('okoro'):  # the gardener: straw hat, dungarees, grey beard
        face(iris='#5A3A1C', lash=.003, age=1)
        with group('torso'):
            torso_shape([(-.03, .12), (.03, .132), (.12, .13), (.22, .128), (.29, .118), (.325, .085), (.355, .05)], '#E9D7AE', 'solid'); [ring(.129 if y < .2 else .124, .0035, y, '#C8743F', 'solid') for y in (.05, .1, .15, .2, .25)]
            torso_shape([(-.075, .09), (-.04, .118), (.02, .138), (.08, .136)], '#4F7A4A', 'solid', folds=.001); V, F = [], []; n = 10
            for j in range(9):
                for i in range(n + 1): x = (i / n * 2 - 1) * .072; y = .07 + .15 * j / 8; V.append((x, y, front(x, y, .1355) + .004))
            for j in range(8):
                for i in range(n): q = j * (n + 1) + i; F.append([q, q + 1, q + n + 2, q + n + 1])
            emit(V, F, '#4F7A4A', T(), 'solid', True, 0); [(lock([(s * .06, .215, .1), (s * .066, .3, .068), (s * .06, .345, 0), (s * .045, .25, -.092), (s * .03, .08, -.105)], .011, .011, '#456E41', 6, 'solid', .35), sph(.009, s * .06, .213, .108, GOLD, sub=2)) for s in (-1, 1)]; cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#E9D7AE', '#C8743F', .2, bare=1); trousers('#4F7A4A', boots='#7A4A2A', trim='#3A2418')
        with group('hair'):
            scalp(line(1.15, 1.42, 2.05), .008, c='#D8D4CC', ridge=lambda a, t: .002 * math.sin(a * 23)); beard('#DAD6CE'); lathe([(.29, -.012), (.3, 0), (.21, .01), (.192, .03), (.182, .1), (.12, .125), (0, .13)], 0, .29, -.006, '#D9B25C', 44, rx=.05); lathe([(.2, .03), (.198, .055), (.186, .056)], 0, .29, -.006, '#A5482F', 44, rx=.05); [torus(r, .0025, 0, .292, -.006, '#C29A45', 44, 5, rx=pi / 2 + .05) for r in (.225, .25, .275)]
    with person('femi'):  # the postman: cap, satchel
        face(iris='#4A2A14', lash=.003)
        with group('torso'):
            torso_shape([(-.04, .115), (.03, .128), (.12, .124), (.22, .128), (.29, .12), (.325, .088), (.355, .05)], '#2F6FB5', 'solid'); torso_shape([(-.075, .088), (-.045, .11), (-.02, .113)], '#22324F', 'solid'); [sph(.007, 0, y, front(0, y, .1255) + .001, GOLD, sub=2) for y in (.03, .09, .15, .21)]; [poly([(0, 0), (s * .04, .035), (s * .012, .06), (0, .03)], .006, 0, .275, .088, '#285F9C', b=.001) for s in (-1, 1)]
            lock([(-.075, .335, .02), (-.03, .22, .108), (.05, .08, .112), (.125, -.02, .05)], .012, .012, '#8A5530', 6, 'solid', .3); lock([(-.075, .335, .02), (-.05, .25, -.09), (.05, .08, -.11), (.125, -.02, -.04)], .012, .012, '#8A5530', 6, 'solid', .3)
            with at(.155, -.09, .005, ry=pi / 2): box(.15, .11, .05, 0, 0, 0, '#A5683C', b=.014, seg=3); box(.154, .06, .056, 0, .056, 0, '#8A5530', b=.014, seg=3); box(.02, .03, .01, 0, .045, .027, GOLD, b=.003); [box(.07, .05, .004, -.02 + i * .03, .09, -.01 + i * .008, '#FFF8EC', b=.001, rz=.1 - i * .15) for i in range(3)]
            cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#2F6FB5', '#E3A33B', .305); trousers('#22324F', '#3A2418', '#6B4027')
        with group('hair'): scalp(line(1.1, 1.38, 1.95), .009, c='#17120F', ridge=lambda a, t: .002 * math.sin(a * 23 + t * 9)); peak('#2F6FB5', '#22324F')
    with person('musa'):  # grandpa, fishing by the pond: kufi, glasses, long robe
        face(iris='#5A3A1C', lash=.003, age=1)
        with group('torso'): dress('#EFE6D2', length=.42, flare=.165, rad=[(-.42, .17), (-.2, .152), (0, .134), (.1, .13), (.2, .13), (.29, .12), (.33, .08), (.355, .05)]); [lock([(s * .02, .33, .055), (s * .018, .25, .1), (s * .012, .14, .104)], .005, .004, '#B98A3A', 6, 'solid') for s in (-1, 1)]; [ring(.15, .004, y, '#B98A3A', 'solid') for y in ()]; [torus(.018, .003, 0, .2 - i * .03, .104, '#B98A3A', 14, 5) for i in range(3)]; cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#EFE6D2', '#B98A3A', .29, r=.056); trousers('#EFE6D2', '#8A5530', '#6B4027')
        with group('hair'): scalp(line(1.12, 1.42, 2.05), .007, c='#E4E1DA'); beard('#E9E6DF', .55); lathe([(.178, 0), (.182, .075), (.165, .092), (0, .098)], 0, .305, -.012, '#2E7C83', 40, rx=-.06); [torus(.182, .004, 0, .305 + y, -.012, '#E3A33B', 40, 6, rx=pi / 2 - .06) for y in (.012, .062)]; glasses('#6B4A2A')
    with person('ada'):  # the coach: tracksuit, ponytail, whistle
        face(iris='#5A3418')
        with group('torso'):
            torso_shape([(-.035, .108), (0, .125), (.1, .116), (.2, .126), (.29, .115), (.325, .08), (.36, .05)], '#F2B33D', 'solid'); ring(.114, .011, -.03, '#22324F', 'solid'); torso_shape([(-.075, .086), (-.05, .108), (-.02, .11)], '#22324F', 'solid'); rod((0, -.02, front(0, 0, .125)), (0, .3, .083), .0035, '#FFF8EC', 6); ring(.062, .016, .335, '#22324F', 'solid', 1); [lock([(s * .05, .335, .02), (s * .035, .25, .102), (0, .17, .104)], .003, .003, CORAL, 5, 'solid') for s in (-1, 1)]; cyl(.011, .011, .026, -.013, .155, .106, '#C9CDD2', 12, rz=-pi / 2); cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#F2B33D', '#22324F', .305); trousers('#22324F', '#FFFDF6', '#F2B33D')
        with group('hair'):
            scalp(line(.97, 1.36, 2.0, .05), .011, c='#2A1A12', ridge=lambda a, t: .003 * math.sin(a * 28) * t, n=(112, 14)); torus(.03, .012, 0, .32, -.185, CORAL, 18, 8, rx=.6)
            for i in range(9): a = i * .7; lock([(math.cos(a) * .012, .32 + math.sin(a) * .012, -.19), (math.cos(a) * .035, .32 + math.sin(a) * .03, -.245), (math.cos(a) * .04, .24 + math.sin(a) * .02, -.275), (math.cos(a) * .028, .14, -.265), (math.cos(a) * .008, .07, -.24)], .02, .004, '#2A1A12')
            emit(*_ring(.189, .011, .97, 8, 40), CORAL, T(0, .29, -.008, .18), 'solid', True)
    with person('teju'):  # the toymaker: cardigan, beads, round glasses, two big puffs
        face(iris='#6A4A22')
        with group('torso'):
            torso_shape([(-.03, .105), (.03, .118), (.12, .118), (.22, .122), (.29, .113), (.325, .082), (.355, .05)], '#FBF3E2', 'solid'); torso_shape([(-.075, .088), (-.045, .11), (-.02, .112)], '#5A4632', 'solid'); V, F = [], []; n, m = 34, 14
            for j in range(m + 1):
                for i in range(n + 1): t = j / m; y = -.06 + .38 * t; g = .32 + .28 * max(0, t - .45); a = pi / 2 + g + (2 * pi - 2 * g) * i / n; rr = float(np.interp(y, [-.06, .03, .12, .22, .29, .325], [.142, .146, .142, .14, .132, .097])); V.append((rr * math.cos(a), y, rr * math.sin(a) * .78 + .004))
            for j in range(m):
                for i in range(n): q = j * (n + 1) + i; F += [[q + 1, q, q + n + 1, q + n + 2], [q, q + 1, q + n + 2, q + n + 1]]
            emit(V, F, '#7A9A5E', T(), 'solid', True, 0); [sph(.0125, .078 * math.sin(a), .318 - .045 * math.cos(a), front(.078 * math.sin(a), .318 - .045 * math.cos(a), .118) + .002, (CORAL, GOLD, '#2E7C83')[i % 3], sub=2) for i, a in enumerate(np.linspace(-1.25, 1.25, 11))]; [sph(.007, .05, y, front(.05, y, .134) + .002, '#5A3A22', sub=1) for y in (0, .06, .12)]; cyl(.044, .05, .06, 0, .33, 0, shade(W1, .84), 14, mat='skin')
        sleeves('#7A9A5E', '#5F7C48', .305); trousers('#5A4632', '#3A2418', '#A5683C')
        with group('hair'): scalp(line(1.0, 1.34, 1.95, .1), .02, c='#1B1512', ridge=lambda a, t: .012 * (1 - t) + .003 * math.sin(a * 19 + t * 17), n=(72, 16)); glasses('#8A5530'); emit(*_ring(.196, .013, .97, 8, 40), CORAL, T(0, .285, -.008, .2), 'solid', True); [torus(.02, .0045, s * .19, .108, .005, GOLD, 16, 6, ry=pi / 2) for s in (-1, 1)]
        with group('hair'):
            for s in (-1, 1):
                sph(.082, s * .135, .385, -.05, '#1B1512', sub=3, mat='hair'); [sph(.024, s * .135 + .076 * q * math.cos(a), .385 + .076 * yy, -.05 + .076 * q * math.sin(a), '#1B1512', sub=1, mat='hair') for i in range(46) for yy in (1 - 2 * (i + .5) / 46,) for q in (math.sqrt(1 - yy * yy),) for a in (i * 2.4,)]
def beard(c, k=1):
    V, F = [], []; na, nt = 30, 10
    for i in range(na + 1):
        a = -1.45 + 2.9 * i / na
        for j in range(nt + 1): t = j / nt; top = 1.92 - .32 * abs(a / 1.45) ** 2 ; th = top + (2.75 - top) * t; o = (.004 + .034 * k * math.sin(pi * min(1, t * 1.1)) ** .7 * (1 - .5 * abs(a / 1.45))) + .003 * math.sin(a * 16 + t * 8); V.append(skull((math.sin(th) * math.sin(a), math.cos(th), math.sin(th) * math.cos(a)), o, 0))
    for i in range(na): F += [[i * (nt + 1) + j, i * (nt + 1) + j + 1, (i + 1) * (nt + 1) + j + 1, (i + 1) * (nt + 1) + j] for j in range(nt)]
    emit(V, F, c, T(), 'solid', True, 0); [lock([skull((s * .02, -.33, .95), .006), skull((s * .16, -.34, .93), .012), skull((s * .3, -.42, .88), .009), skull((s * .36, -.5, .84), .004)], .0125, .004, c, 7, 'solid') for s in (-1, 1)]
def peak(c, d):
    lathe([(.19, 0), (.193, .03), (.205, .06), (.2, .085), (.13, .1), (0, .104)], 0, .275, -.008, c, 40, rx=-.06); lathe([(.194, .002), (.197, .03), (.19, .032)], 0, .275, -.008, d, 40, rx=-.06); poly([(-.15, 0), (.15, 0)] + [(.15 * math.cos(pi * i / 12), .1 * math.sin(pi * i / 12)) for i in range(1, 12)], .012, 0, .285, .165, d, b=.004, rx=pi / 2 + .25); poly(star_pts(), .008, 0, .325, .194, GOLD, b=.002, s=.024, rx=-.1)
def dog():
    """The puppy. Fluffy ears, big eyes and a collar with a star."""
    tan, cream, dark = '#D9964F', '#F8E8CC', '#8A5228'
    def fluff(x, y, z, r, c, n, s, sq=(1, 1, 1), seed=0, keep=None):
        for i in range(n):
            yy = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - yy * yy); a = i * 2.4; d = Vector((math.cos(a) * q, yy, math.sin(a) * q))
            if keep and not keep(d): continue
            p = Vector((x + d.x * r * sq[0], y + d.y * r * sq[1], z + d.z * r * sq[2])); t = (d + Vector((0, -.5, -.6))).normalized(); lock([tuple(p - d * r * .12), tuple(p + d * s * .4 + t * s * .3), tuple(p + d * s * .5 + t * s * 1.1)], s * .42, .002, c, 5, 'solid')
    with group('dog_body'):
        sph(.105, 0, .235, .0, tan, sub=3, sx=.95, sz=1.6); sph(.08, 0, .215, .1, cream, sub=3, sy=1.05); sph(.075, .02, .28, -.07, dark, sub=3, sx=1.05, sy=.7, sz=1.2); fluff(0, .23, .12, .075, cream, 34, .05, (1, 1.1, 1), keep=lambda d: d.z > 0 and d.y < .5); fluff(0, .24, -.02, .1, tan, 60, .042, (.95, 1, 1.55), 2, keep=lambda d: d.y > -.3)
        emit(*_ring(.074, .012, 1, 8, 26), '#2E7C83', T(0, .315, .135, .8), 'solid', True); poly(star_pts(), .01, 0, .255, .205, GOLD, b=.003, s=.024)
    with group('dog_head'):
        sph(.112, 0, .06, .03, tan, sub=4, sx=1.06, sy=.97); sph(.062, 0, .025, .115, cream, sub=3, sx=1.1, sy=.78, sz=1.05); sph(.05, 0, .09, .1, cream, sub=3, sx=.42, sy=1.3, sz=.55); sph(.021, 0, .053, .178, '#231815', sub=3, sx=1.35, mat='eye'); rod((0, .035, .178), (0, .012, .173), .003, '#3A231A', 5); [lock([(0, .012, .174), (s * .02, .002, .168), (s * .038, .012, .15)], .0035, .002, '#3A231A', 5, 'solid') for s in (-1, 1)]; sph(.018, 0, -.008, .155, '#EC7F86', sub=2, sy=.45, sz=1.2)
        for s in (-1, 1): sph(.0265, s * .05, .082, .108, '#1C1210', sub=3, sz=.6, mat='eye', ry=s * .4); sph(.0075, s * .05 + .007, .092, .127, W1, sub=2, mat='glint'); sph(.004, s * .05 - .006, .074, .126, W1, sub=1, mat='glint'); lock([(s * .03, .122, .108), (s * .048, .13, .1), (s * .066, .122, .09)], .007, .003, dark, 5, 'solid')
        fluff(0, .06, .03, .108, tan, 46, .035, seed=1, keep=lambda d: d.z < .35 and d.y > -.5); fluff(0, .165, .045, .02, tan, 9, .045, keep=lambda d: d.y > -.2)
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('dog_ear_' + n): sph(.045, s * .018, -.045, .004, dark, sub=3, sx=.5, sy=1.5, sz=1.0, rz=s * .22); fluff(s * .02, -.05, .004, .042, dark, 24, .035, (.5, 1.4, .95), keep=lambda d: d.y < .3)
    with group('dog_leg'): lathe([(.03, -.165), (.031, -.12), (.027, -.08), (.036, -.02), (.034, .01)], c=tan, seg=14); sph(.036, 0, -.158, .01, cream, sub=3, sy=.62, sz=1.2); [sph(.012, a, -.163, .043, cream, sub=2) for a in (-.016, 0, .016)]
    with group('dog_tail'): [lock([(0, 0, 0), (math.cos(i) * .012, .06, -.055), (math.cos(i) * .028, .13, -.07 + math.sin(i) * .02), (math.cos(i) * .02, .19 - .008 * i, -.045 + math.sin(i) * .02)], .026, .004, (tan, cream)[i % 3 == 0], 6, 'solid') for i in range(7)]

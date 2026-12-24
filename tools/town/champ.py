"""The kid's own Champ, in separate parts so the game can walk, wave and sit it.
Every part is modelled around its own joint. Materials 'skin', 'outfit' and
'hair' are tinted live from the My Champ choices; hair_0..5 and x_* match
HAIRS and EXTRAS in src/features/kids/avatar.ts.
"""
from kit import *
W1 = '#FFFFFF'
JOINTS = dict(torso=(0, .34, 0), head=(0, .74, 0), arm_l=(-.205, .68, 0), arm_r=(.205, .68, 0), leg_l=(-.095, .36, 0), leg_r=(.095, .36, 0))
def dog():
    """A puppy from the kennel by My House. It follows whoever lives there."""
    tan, dark = '#E0A45C', '#8A5A32'
    with group('dog_body'):
        sph(.17, 0, .26, 0, tan, sub=3, sz=1.45, sy=.95); sph(.13, 0, .24, .1, CREAM, sub=2, sy=.9); sph(.12, .06, .33, -.1, dark, sub=2, sy=.6); torus(.115, .022, 0, .36, .17, CORAL, 18, 6, rx=.7); sph(.03, 0, .27, .27, GOLD, sub=1)
    with group('dog_head'):
        sph(.16, 0, .08, .05, tan, sub=3); sph(.085, 0, .04, .18, CREAM, sub=2, sy=.8); sph(.03, 0, .085, .255, INK, sub=2, sx=1.3); [sph(.024, s * .07, .12, .17, INK, sub=2, sy=1.3) for s in (-1, 1)]; [sph(.075, s * .15, .07, .02, dark, sub=2, sx=.42, sy=1.4) for s in (-1, 1)]; sph(.03, .0, -.02, .215, '#F0705A', sub=1, sy=.5)
    with group('dog_leg'): cyl(.045, .042, .17, 0, -.17, 0, tan, 10); sph(.055, 0, -.155, .015, CREAM, sub=2, sy=.6, sz=1.2)
    with group('dog_tail'): rod((0, 0, 0), (0, .13, -.09), .032, tan, 8, r2=.02); sph(.034, 0, .14, -.095, CREAM, sub=1)
def champ():
    for s, n in ((-1, 'l'), (1, 'r')):
        with group('leg_' + n):
            cyl(.088, .1, .2, 0, -.17, 0, '#2A3358', 14, b=.02); cyl(.062, .066, .14, 0, -.28, 0, W1, 12, mat='skin'); cyl(.075, .075, .05, 0, -.29, 0, W1, 12, b=.01)
            sph(.1, 0, -.3, .035, W1, sx=.86, sy=.62, sz=1.35, sub=3); sph(.092, 0, -.343, .035, CORAL, sx=.95, sy=.2, sz=1.5, sub=3)
        with group('arm_' + n):
            lathe([(0, .055), (.05, .045), (.075, 0), (.078, -.1), (.07, -.13)][::-1], c=W1, seg=14, mat='outfit', rz=s * .12); rod((s * .012, -.1, 0), (s * .035, -.27, .01), .046, W1, 12, mat='skin', r2=.042); sph(.062, s * .038, -.3, .012, W1, sub=3, mat='skin', sy=1.05)
    with group('torso'):
        lathe([(0, -.02), (.15, -.01), (.175, .05), (.18, .16), (.168, .3), (.12, .39), (.06, .415), (0, .42)], c=W1, seg=24, mat='outfit'); lathe([(.152, -.03), (.18, .03), (.181, .07), (.15, .075)], c='#2A3358', seg=24)
        poly(star_pts(), .03, 0, .2, .172, GOLD, b=.008, s=.085); torus(.085, .018, 0, .395, .0, W1, 20, 6, rx=math.pi / 2); cyl(.055, .055, .08, 0, .38, 0, W1, 12, mat='skin')
    with group('head'):
        sph(.29, 0, .27, 0, W1, sub=4, mat='skin', sy=.97, sz=.95); [sph(.06, s * .285, .245, -.01, W1, sub=2, mat='skin', sx=.6) for s in (-1, 1)]; sph(.028, 0, .225, .28, shade(W1, .86), sub=2, mat='skin', sy=.8)
        torus(.062, .0105, 0, .185, .262, '#5A1F1A', 14, 6, arc=.44, a0=math.pi * 1.06, rx=.18); [sph(.043, s * .165, .185, .213, '#F0705A', sub=2, sz=.3, ry=s * .62) for s in (-1, 1)]
        [rod((s * .075, .368, .252), (s * .138, .374, .228), .0105, '#2A1A14', 6) for s in (-1, 1)]
    with group('eyes'):
        for s in (-1, 1): sph(.036, s * .1, 0, .257, '#14162B', sub=3, sy=1.4, sz=.5, ry=s * .34); sph(.012, s * .1 + .012, .02, .277, W1, sub=1)
    # hair, all in head space
    def cap(r=.303, low=.62, z=-.014, lift=.012):
        lathe([(r * math.sin(a), r * math.cos(a)) for a in [low * math.pi * (1 - i / 9) for i in range(10)]], 0, .27 + lift, z, W1, 26, mat='hair', rx=-.36)
    with group('hair_0'): cap(low=.5); [sph(.055, math.sin(a) * .23, .43 + math.cos(a * 1.2) * .045, .15 - abs(a) * .02, W1, sub=2, mat='hair', noise=.05, seed=i) for i, a in enumerate((-.7, -.35, 0, .35, .7))]
    with group('hair_1'): cap(low=.52); [(sph(.145, s * .245, .5, -.03, W1, sub=3, mat='hair', noise=.05, seed=s + 4), torus(.07, .018, s * .19, .435, -.02, GOLD, 14, 6, rz=s * -.8, ry=math.pi / 2)) for s in (-1, 1)]
    with group('hair_2'):
        cap(low=.53)
        for s in (-1, 1):
            for k in range(3): [sph(.042 - i * .002, s * (.262 + k * .006 + i * .004), .27 - i * .058, .08 - k * .085, W1, sub=1, mat='hair', sy=.95) for i in range(5)]; sph(.03, s * (.282 + k * .006), -.02, .08 - k * .085, [GOLD, CORAL, BLUE][k], sub=2)
    with group('hair_3'): cap(low=.52); sph(.13, 0, .6, -.07, W1, sub=3, mat='hair', noise=.03); torus(.085, .02, 0, .53, -.055, CORAL, 16, 6, rx=math.pi / 2 - .2)
    with group('hair_4'):
        cap(low=.5); rr = random.Random(4)
        for i in range(46):
            t = i / 46; e = math.pi * .5 * (1 - t * 1.12); a = i * 2.4; y = math.sin(e); q = math.cos(e)
            if math.sin(a) * q > .55 and y < .55: continue
            sph(.082, math.cos(a) * q * .272, .29 + y * .27, math.sin(a) * q * .262 - .015, W1, sub=2, mat='hair', noise=.04, seed=i)
    with group('hair_5'):
        sph(.24, 0, .2, -.07, W1, sub=3, mat='hair', sx=1.12, sy=.8); lathe([(.312 * math.sin(a), .3 * math.cos(a)) for a in [.47 * math.pi * (1 - i / 7) for i in range(8)]], 0, .315, -.006, BLUE, 26, rx=-.12); sph(.03, 0, .615, -.04, GOLD, sub=2)
        poly([(-.2, 0), (.2, 0)] + [(.2 * math.cos(math.pi * i / 10), .17 * math.sin(math.pi * i / 10)) for i in range(1, 10)], .028, 0, .365, .25, BLUE, b=.01, rx=math.pi / 2 + .12); poly(star_pts(), .02, 0, .47, .272, GOLD, b=.004, s=.06, rx=-.42)
    with group('x_headband'): torus(.298, .026, 0, .405, -.012, CORAL, 30, 8, rx=math.pi / 2 - .1); poly(star_pts(), .02, 0, .43, .285, GOLD, b=.004, s=.05)
    with group('x_crown'):
        lathe([(.2, 0), (.215, .07), (.2, .07), (.19, 0)], 0, .53, -.02, GOLD, 24)
        for i in range(8): a = i * math.pi / 4; poly([(-.07, 0), (.07, 0), (0, .12)], .02, math.cos(a) * .205, .59, -.02 + math.sin(a) * .205, GOLD, b=0, ry=math.pi / 2 - a); sph(.02, math.cos(a) * .205, .715, -.02 + math.sin(a) * .205, [CORAL, BLUE][i % 2], sub=1)
    with group('x_medal'): [rod((s * .07, .38, .09), (0, .165, .195), .013, CORAL, 6) for s in (-1, 1)]; cyl(.062, .062, .02, 0, .14, .19, GOLD, 20, rx=math.pi / 2); poly(star_pts(), .012, 0, .14, .215, CREAM, b=0, s=.036)
    with group('x_cape'):
        V, F = [], []; n, m = 10, 7
        for sd in (0, 1):
            for j in range(m + 1):
                for i in range(n + 1): u = i / n - .5; t = j / m; V.append((u * (.3 + .3 * t), .39 - t * .52, -.1 - .14 * t - .05 * math.cos(u * 14) * t - (.1 * (.25 - u * u)) - sd * .006))
        k = (n + 1) * (m + 1)
        for j in range(m):
            for i in range(n): a = j * (n + 1) + i; q = [a, a + 1, a + n + 2, a + n + 1]; F += [q[::-1], [x + k for x in q]]
        emit(V, F, CORAL, T(), smooth=True); torus(.1, .02, 0, .385, 0, GOLD, 18, 6, rx=math.pi / 2)

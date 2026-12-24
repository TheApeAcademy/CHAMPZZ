"""Our own Bible story pictures and the teacher, from the same kit as the town.
python scenes.py noah|moses|david|daniel|jonah|esther|jacob|teacher ...   writes PNGs to $TOWN_WORK/scenes (pack.mjs turns them into webp)."""
import bpy, sys, os
from build import *
from kit import *
import kit, champ, art
from art import kid, flush, light, SKIN
OUT_ = WORK + '/scenes'; os.makedirs(OUT_, exist_ok=True)

def person(x, z, ry=0, s=1, y=0, skin=3, robe=0, hair=0, hc=0, sash=GOLD, cloth=None, beard=None, **kw):
    """A Champ in a long robe. cloth: head covering colour. beard: beard colour."""
    kid(x, z, ry, skin, 9 if cloth else hair, hc, robe, y=y, s=s, **kw); c = art.FIT[robe]
    with at(x, y, z, ry=ry, s=s):
        lathe([(.235, .03), (.24, .06), (.2, .3), (.186, .45), (.18, .5)], c=c, seg=24); torus(.192, .02, 0, .42, 0, sash, 24, 6, rx=math.pi / 2); rod((.06, .42, .19), (.08, .22, .225), .018, sash, 6)
        if cloth is not None: sph(.318, 0, 1.075, -.07, cloth, sub=4); sph(.2, 0, .86, -.15, cloth, sub=3, sx=1.2, sy=1.35, sz=.5); torus(.29, .024, 0, 1.17, -.035, sash, 30, 8, rx=math.pi / 2 - .3)
        if beard is not None: sph(.15, 0, .845, .2, beard, sub=3, sx=1.05, sy=.85, sz=.6, noise=.04, seed=2)
    flush()
def hills(z, r, c, n=5, w=10, seed=1, y=-.6):
    q = random.Random(seed); [sph(r * q.uniform(.8, 1.25), -w + 2 * w * i / (n - 1), y - r * .35, z + q.uniform(-.6, .6), c, sub=4, sy=.62) for i in range(n)]
def cloud(x, y, z, s=1): [sph(r * s, x + a * s, y + b * s, z, '#FFFFFF', sub=3, sy=.8) for r, a, b in ((.5, 0, 0), (.38, -.5, -.08), (.4, .52, -.05), (.32, .2, .28))]
def quad(x, z, ry, c, s=1, mane=None, horns=False, wool=False, y=0, lie=False, stripe=None):
    """A small four-legged friend."""
    with at(x, y - (.15 if lie else 0), z, ry=ry, s=s):
        sph(.27, 0, .42, 0, c, sub=3, sz=1.4, noise=.08 if wool else 0, seed=4)
        if wool: [sph(.13, math.cos(a) * .2, .48 + (i % 3) * .06, math.sin(a) * .3, c, sub=2, noise=.05, seed=i) for i, a in enumerate(np.linspace(0, 6.28, 11))]
        [cyl(.06, .065, .28, a * .14, 0, b * .22, INK if wool else shade(c, .85), 10) for a in (-1, 1) for b in (-1, 1)]
        if mane: sph(.3, 0, .66, .3, mane, sub=3, sz=.7, noise=.12, seed=7)
        f = '#3B3340' if wool else c; sph(.2, 0, .68, .42, f, sub=3); sph(.1, 0, .62, .58, shade(c, 1.12) if not wool else '#5A4E5E', sub=2, sy=.8); sph(.032, 0, .67, .665, INK, sub=2)
        [(sph(.027, a * .085, .74, .585, INK if not wool else CREAM, sub=2), sph(.06, a * .17, .83 if not wool else .72, .38, shade(f, .9), sub=2, sz=.5)) for a in (-1, 1)]
        if horns: [rod((a * .06, .85, .4), (a * .16, 1.02, .32), .03, '#EADFC9', 8, r2=.012) for a in (-1, 1)]
        if stripe: [torus(.262, .018, 0, .42, zz, stripe, 24, 6) for zz in (-.2, -.06, .08)]
        rod((0, .5, -.36), (0, .62, -.54), .025, shade(c, .8), 6); sph(.05, 0, .64, -.55, mane or shade(c, .8), sub=2)
def giraffe(x, y, z, ry=0, s=1):
    c = '#F2C35B'
    with at(x, y, z, ry=ry, s=s): rod((0, 0, 0), (.1, 1.3, .1), .12, c, 12, r2=.09); sph(.15, .12, 1.38, .16, c, sub=3, sz=1.3); sph(.09, .13, 1.33, .33, '#EADFC9', sub=2); [(rod((.12 + a * .06, 1.48, .1), (.12 + a * .07, 1.62, .08), .015, '#8A5A32', 6), sph(.03, .12 + a * .07, 1.63, .08, '#8A5A32', sub=1), sph(.025, .12 + a * .1, 1.43, .25, INK, sub=1)) for a in (-1, 1)]; [sph(.045, .08 + a * .06, .25 + i * .2, .11, '#B9772F', sub=2, sz=.4) for i in range(5) for a in ((-1,) if i % 2 else (1,))]
def waves(z0, z1, w, c, y=0, step=.5, amp=.13):
    n, m = 60, max(2, int((z1 - z0) / .18)); V = [(-w + 2 * w * i / n, y + amp * math.sin(i * .55 + j * .5) * math.cos(j * .4), z0 + (z1 - z0) * j / m) for j in range(m + 1) for i in range(n + 1)]
    emit(V, [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)], c, T(), smooth=True)

def noah():
    waves(-9, 7, 11, '#3F8FE0'); lathe([(0, -.9), (1.3, -.7), (1.9, .3), (2.05, .75), (1.95, .8), (1.7, .4), (0, .3)], 0, .45, 0, '#B5763C', 40, rx=0)
    for i in range(4): torus(1.55 + i * .15, .05, 0, .1 + i * .3, 0, '#8A5528', 48, 6, rx=math.pi / 2)
    cyl(1.6, 1.6, .06, 0, .98, 0, '#D9A066', 36); box(1.7, 1.0, 1.2, 0, 1.0, -.35, '#E8B97A', b=.05); gable_roof(1.8, 1.4, 0, 2.0, -.35, .7, CORAL); door(0, 1.0, .27, .5, .8, BLUE); [window(a * .58, 1.55, .27, .3, .34) for a in (-1, 1)]
    giraffe(-1.25, 1.0, .1, .35, 1.15); quad(1.25, .55, -.35, '#E0A03C', .8, mane='#A8622A', y=1.0); quad(-.75, 1.05, .2, '#F4F1EA', .7, wool=True, y=1.0)
    for i, c in enumerate(('#FF5A3C', '#F2913D', '#F2C33D', '#3FB56B', '#2F5BFF', '#8A4FFF')): torus(6.2 - i * .3, .16, 0, -.4, -6.5, c, 60, 8, arc=.5)
    cloud(-3.0, 4.6, -4, 1.2); cloud(3.1, 5.0, -4, 1.0); sph(.12, 1.5, 3.3, .5, '#FFFFFF', sub=3, sx=1.5); [poly([(0, 0), (.38, .22), (.2, -.02)], .03, 1.5 + a * .02, 3.36, .5, '#FFFFFF', b=0, ry=0 if a > 0 else math.pi) for a in (-1, 1)]; sph(.075, 1.68, 3.4, .5, '#FFFFFF', sub=2); rod((1.74, 3.38, .5), (1.95, 3.3, .5), .015, '#1E8F5A', 5); sph(.06, 1.95, 3.31, .5, '#1E8F5A', sub=1, sx=1.5)
    flush(); person(.25, 1.0, 0, 1.0, y=1.0, skin=2, robe=2, hc=0, beard='#E9E4DA', cloth='#EADFC9', arm_r=120); return (1.2, 3.1, 11.5), (0, 1.9, 0), 33
def moses():
    box(3.2, .1, 26, 0, -.06, -5, '#F0D9A0', b=0)
    for s in (-1, 1):
        n, m = 40, 12; V = []
        for j in range(m + 1):
            for i in range(n + 1): t = j / m; z = 6 - 24 * i / n; V.append((s * (1.5 + .5 * math.sin(i * .7) * .3 + 1.25 * (1 - math.cos(t * 1.7)) * .55 - .85 * max(0, t - .72) * 2.4), t * 4.3 + .22 * math.sin(i * 1.1 + j), z))
        F = [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i] for j in range(m) for i in range(n)]; emit(V, [f[::-1] if s > 0 else f for f in F], '#2F86DE', T(), smooth=True)
        q = random.Random(s + 5); [sph(q.uniform(.16, .34), s * (1.72 + q.uniform(-.2, .5)), 4.3 + q.uniform(-.15, .25), 6 - 24 * i / 46, '#FFFFFF', sub=2, noise=.06, seed=i) for i in range(46)]; [sph(q.uniform(.06, .16), s * (1.45 + q.uniform(0, .2)), q.uniform(0, .12), 5.5 - i * .5, '#FFFFFF', sub=2) for i in range(34)]
        for (y, z, c) in ((1.3, 2.4, GOLD), (2.3, .4, CORAL), (1.0, -1.2, '#FF7AB6')): sph(.17, s * 1.62, y, z, c, sub=3, sx=.5, sz=1.5); poly([(0, 0), (.2, .14), (.2, -.14)], .04, s * 1.6, y, z + (.22), c, b=0, ry=-math.pi / 2)
    [sph(.08, a, .0, z, '#FF9E8A', sub=2, sy=.5) for a, z in ((-.9, 3.4), (1.0, 2.2), (-1.1, .8))]; sph(1.3, 0, 4.4, -15, '#FFE9A8', sub=4, mat='glow')
    rod((.62, 0, 2.5), (.62, 1.75, 2.5), .04, '#8A5A32', 10); torus(.1, .035, .54, 1.78, 2.5, '#8A5A32', 16, 8, arc=.6)
    quad(-.75, 2.2, .15, '#F4F1EA', .72, wool=True); quad(.85, .4, -.3, '#E8C38A', .72, horns=True)
    flush(); person(.12, 2.3, 0, 1.25, skin=2, robe=2, hc=0, beard='#CFC8BC', cloth='#EADFC9', arm_r=100, arm_l=20); person(-.75, .6, .15, .95, skin=3, robe=1, cloth='#C3DAFF'); person(.2, -.6, 0, .95, skin=4, robe=4, hair=1); person(-.6, -1.9, .1, .9, skin=1, robe=5, cloth='#FFE08A'); person(.75, -2.2, -.1, .9, skin=5, robe=7); person(0, -3.4, 0, .85, skin=2, robe=6, cloth='#EADFC9'); return (0, 2.7, 9.2), (0, 1.75, 0), 36
def david():
    sph(20, 0, -20, 0, '#8CCB5E', sub=5); hills(-6, 2.6, '#6FB550', 5, 9, 2); hills(-9, 4, '#A7CFA0', 5, 13, 4)
    q = random.Random(3); [bush(x, z, r, seed=i) for i, (x, z, r) in enumerate(((-2.7, -1.5, .5), (2.9, -2.2, .6), (-3.2, 1.0, .35)))]; [sph(.1, q.uniform(-2.4, 2.4), .02, q.uniform(.8, 3), '#B9B4A6', sub=2, sy=.6, noise=.05, seed=i) for i in range(12)]
    # the harp and the sling: David the shepherd
    with at(.62, .0, 1.0, ry=-.3, s=1.1): tube([(0, 0, 0), (-.08, .5, 0), (.05, 1.0, 0), (.4, 1.12, 0), (.62, .95, 0)], .055, GOLD, 10); rod((0, 0, 0), (.62, .95, 0), .06, '#C98A2E', 10); [rod((.12 + i * .085, .19 + i * .13, 0), (.02 + i * .085 + .03, .95 + i * .035, 0), .009, CREAM, 5) for i in range(5)]
    [quad(x, z, r, '#FBF8F0', s, wool=True) for x, z, r, s in ((-1.45, .55, .5, .95), (-2.0, -1.2, .9, .85), (1.75, -1.0, -.7, .9), (.15, -2.3, .2, .8))]; quad(-.75, 1.75, .7, '#FBF8F0', .55, wool=True)
    rod((-.62, 0, .55), (-.62, 1.65, .55), .04, '#8A5A32', 10); torus(.12, .035, -.5, 1.65, .55, '#8A5A32', 18, 8, arc=.55)
    sph(.75, 2.0, 5.2, -9, '#FFE08A', sub=4, mat='glow'); cloud(-2.4, 4.7, -7, 1.0)
    flush(); person(0, .55, 0, 1.35, skin=3, robe=0, hair=4, hc=1, sash='#C98A2E', arm_l=70); return (.3, 2.0, 7.6), (0, 1.15, 0), 36
def daniel():
    box(9, .1, 9, 0, -.1, 0, '#C9A57A', b=0); box(10, 6, .1, 0, 0, -3.15, '#6E4F36', b=0); [box(.1, 6, 8, q * 3.75, 0, 0, '#6E4F36', b=0) for q in (-1, 1)]; [box(1.0 + (i * 37 % 5) * .1, .56, .4, -4.4 + (i % 9) * 1.1 + (.5 if (i // 9) % 2 else 0), (i // 9) * .6, -3.0, shade('#A9805A', .85 + (i * 53 % 7) * .04), b=.06) for i in range(81)]
    for s in (-1, 1): [box(.4, .56, 1.1, s * 3.6, j * .6, -2.6 + i * 1.12 + (.5 if j % 2 else 0), shade('#A9805A', .8 + ((i + j) * 53 % 7) * .04), b=.06) for i in range(5) for j in range(9)]
    poly(circle_pts(.62), .06, 0, 4.1, -2.76, '#FFF3C4', b=0, mat='glow'); torus(.64, .1, 0, 4.1, -2.75, '#8A6444', 30, 8)
    for x, z, r, s in ((-1.55, .5, .5, 1.35), (1.6, .35, -.5, 1.35), (-1.0, -1.35, .3, 1.15), (1.05, -1.4, -.3, 1.15)): quad(x, z, r, '#E9A94A', s, mane='#B4662A')
    quad(-.75, 2.0, 1.0, '#F0B65C', .8, lie=False); rug_round(0, .5, .95, ['#E8C38A', '#D9A066', '#E8C38A'])
    flush(); person(0, .45, 0, 1.4, skin=3, robe=5, hc=0, beard='#2A1A14', cloth='#EADFC9', arm_l=125, arm_r=125); return (0, 2.3, 8.0), (0, 1.55, 0), 36
def jonah():
    waves(-10, 6, 12, '#2B7BD0', amp=.2); b = '#4A6FE0'
    sph(1.75, 0, .5, -.4, b, sub=5, sy=.8); sph(1.55, 0, .02, -.02, '#DCE8FF', sub=5, sy=.72, sz=1.05)
    [(sph(.17, s * .8, 1.1, .93, '#FFFFFF', sub=3), sph(.1, s * .82, 1.11, 1.05, INK, sub=3), sph(.035, s * .79, 1.16, 1.14, '#FFFFFF', sub=2), sph(.17, s * 1.0, .72, .98, '#FF9EB0', sub=3, sz=.4)) for s in (-1, 1)]; tube([(.62 * math.sin(t), .74 - .16 * math.cos(t * 1.5), -.4 + 1.75 * math.sqrt(max(0, 1 - (.62 * math.sin(t) / 1.75) ** 2 - ((.24 - .16 * math.cos(t * 1.5)) / 1.4) ** 2)) + .015) for t in np.linspace(-1.05, 1.05, 15)], .045, '#24377F', 8)
    with at(-2.0, .5, -1.9, rz=.35, ry=.4): rod((0, -.6, 0), (0, .9, 0), .3, b, 14, r2=.16); [sph(.5, s * .42, 1.12, 0, b, sub=3, sy=.34, sz=.5, rz=s * .5) for s in (-1, 1)]
    [rod((0, 1.95, -.4), (s * .35, 2.65, -.4), .06, '#9ED8FF', 8, r2=.05) for s in (-1, 1)]; [sph(r, x, y, -.4, '#BFE6FF', sub=2) for x, y, r in ((-.55, 2.75, .15), (.55, 2.75, .15), (-.2, 2.95, .12), (.25, 3.0, .13), (0, 3.1, .1))]
    with at(2.7, .35, -4.8, ry=-.4): lathe([(0, 0), (.8, .1), (1.1, .6), (1.0, .62), (0, .4)], c='#B5763C', seg=26); rod((0, .3, 0), (0, 2.6, 0), .06, '#8A5528', 8); poly([(0, 0), (1.2, .1), (0, 1.8)], .04, .06, .75, 0, CREAM, b=0)
    cloud(-2.7, 4.3, -6, 1.2); cloud(2.4, 4.9, -7, 1.1); sph(.7, .5, 5.0, -9, '#FFE08A', sub=4, mat='glow')
    flush(); person(0, .55, 0, .95, y=1.72, skin=1, robe=4, hc=1, beard='#6B3E1E', arm_l=128, arm_r=128); return (.8, 2.5, 9.2), (0, 1.75, 0), 34
def esther():
    [box(6 - i * .9, .22, 5 - i * .9, 0, i * .22, -1.2 - i * .3, [CREAM, '#F6E7C8', CREAM][i], b=.03) for i in range(3)]; box(12, .1, 12, 0, -.1, 0, '#E9D3A2', b=0); box(1.3, .03, 3.6, 0, .66, -2.0, '#B3263E', b=0); [(box(1.3, .03, .79, 0, .22 * (i + 1), 1.3 - .75 * i - .375, '#B3263E', b=0), box(1.3, .25, .03, 0, .22 * i, 1.315 - .75 * i, '#B3263E', b=0)) for i in range(3)]; box(1.3, .03, 3.5, 0, .0, 3.05, '#B3263E', b=0)
    for s in (-1, 1):
        for z in (-.4, -2.9): cyl(.28, .24, 3.6, s * 2.15, .3, z, '#FFF6E6', 24); cyl(.42, .42, .22, s * 2.15, .3, z, GOLD, 24, b=.04); cyl(.42, .42, .22, s * 2.15, 3.8, z, GOLD, 24, b=.04)
        potplant(s * 1.6, 1.0, .1, 1.1, pot=BLUE); lathe([(.1, 0), (.03, .1), (.03, 1.1), (.22, 1.2), (.25, 1.3)], s * 1.45, .66, -1.4, GOLD, 18); sph(.12, s * 1.45, 2.1, -1.4, '#FFD36B', sub=2, sy=1.6, mat='glow')
    box(6.6, 4.6, .2, 0, 0, -4.0, '#7A4FB8', b=0); [poly(star_pts(), .04, x, y, -3.86, GOLD, b=0, s=.14) for x, y in ((-1.4, 3.6), (1.4, 3.6), (-.9, 2.5), (.9, 2.5), (0, 4.0))]; box(1.3, 2.2, .2, 0, .66, -3.0, GOLD, b=.08); box(1.05, 1.9, .1, 0, .76, -2.87, '#B3263E', b=.05); box(1.2, .5, .8, 0, .66, -2.6, GOLD, b=.06); [box(.16, .7, .8, s * .6, .8, -2.6, GOLD, b=.05) for s in (-1, 1)]; box(8, .3, .5, 0, 4.0, -.4, GOLD, b=.05)
    flush(); person(0, .2, 0, 1.6, y=.66, skin=3, robe=5, hair=2, hc=0, extra='crown', sash=GOLD, arm_r=60, arm_l=14); return (0, 2.8, 8.6), (0, 2.3, 0), 34
def jacob():
    sph(20, 0, -20, 0, '#3E5C8A', sub=5); hills(-6, 2.6, '#31497A', 5, 9, 2); q = random.Random(6)
    for i in range(17): t = i / 16; box(1.5 - t * .5, .12, .34, .15 + math.sin(t * 2) * .35, .15 + i * .3, -1.0 - i * .33, mix('#FFD36B', '#FFF6DC', t), b=.03, mat='glow')
    [sph(.05 + .05 * q.random(), q.uniform(-4.5, 4.5), q.uniform(2.6, 7), -8, '#FFF3C4', sub=1, mat='glow') for _ in range(60)]; [poly(star_pts(), .05, x, y, -7.5, '#FFE9A8', b=0, s=s, mat='glow') for x, y, s in ((-2.2, 5.0, .22), (2.5, 4.2, .2), (-2.9, 3.2, .16))]
    [bush(x, z, r, c='#3C7F5E', seed=i) for i, (x, z, r) in enumerate(((-2.4, -1.5, .5), (2.4, -1.2, .55)))]; sph(.4, -.95, .1, 1.3, '#A7A79A', sub=3, sx=1.3, sy=.65, noise=.06, seed=2); quad(1.75, .9, -.7, '#FBF8F0', .75, wool=True)
    flush(); objs = kid(0, 0, 0, 2, 0, 1, 1); 
    with at(0, 0, 0): lathe([(.235, .03), (.24, .06), (.2, .3), (.186, .45)], c=art.FIT[1], seg=24); sph(.13, 0, .845, .2, '#4A2C1A', sub=3, sx=1.05, sy=.8, sz=.6, noise=.04, seed=2)
    objs += flush(); M = Matrix.Translation(b2((.55, .32, 1.35))) @ Matrix.Scale(1.35, 4) @ Matrix.Rotation(math.radians(-82), 4, 'Y')
    for o in objs: o.matrix_world = M @ o.matrix_world
    with at(.75, .28, 1.42, rz=0): sph(.52, 0, 0, 0, '#B3263E', sub=3, sx=1.25, sy=.5, sz=.62)
    flush(); return (0, 2.3, 8.4), (0, 2.0, 0), 36
def teacher():
    """Our own teacher: tall, mustard cardigan, open book, waving. Built from the Champ's head on a grown-up body."""
    kid(0, 0, 0, 4, 4, 0, 1); keep = [o for o in bpy.data.objects if o['grp'] in ('head', 'eyes', 'hair_4')]
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o)
    for o in keep: o.matrix_world = Matrix.Translation(b2((0, 1.32, 0))) @ Matrix.Scale(.86, 4) @ Matrix.Translation(b2((0, -.74, 0))) @ o.matrix_world
    navy, sk, card = '#22305E', SKIN[4], '#F2B33D'
    for s in (-1, 1):
        lathe([(.085, .06), (.09, .1), (.095, .4), (.118, .74), (0, .76)], s * .1, 0, 0, navy, 18); sph(.1, s * .105, .05, .05, '#FFFFFF', sub=3, sx=.85, sy=.6, sz=1.45); sph(.1, s * .105, .018, .05, CORAL, sub=3, sx=.9, sy=.2, sz=1.55)
    lathe([(0, .68), (.19, .69), (.2, .75), (.185, .95), (.2, 1.12), (.165, 1.23), (.07, 1.28), (0, 1.28)], c=CREAM, seg=28)
    [lathe([(.205, .62), (.226, .66), (.21, .95), (.218, 1.13), (.182, 1.235), (.1, 1.275)], c=card, seg=14, arc=.42, ry=a) for a in (-math.pi * .42, math.pi * 1.0)]
    torus(.09, .02, 0, 1.27, 0, card, 20, 6, rx=math.pi / 2); cyl(.06, .062, .12, 0, 1.24, 0, sk, 14)
    [rod((s * .07, 1.26, .07), (0, .98, .215), .011, BLUE, 6) for s in (-1, 1)]; poly(round_pts(.13, .16, .025), .02, 0, .9, .222, BLUE, b=.004); poly(star_pts(), .012, 0, .9, .238, GOLD, b=0, s=.045)
    # waving arm, and the arm holding a book against the side
    rod((.2, 1.17, 0), (.42, 1.2, .04), .078, card, 14, r2=.07); sph(.072, .42, 1.2, .04, card, sub=3); rod((.42, 1.2, .04), (.5, 1.5, .08), .066, card, 14, r2=.055); torus(.055, .016, .5, 1.5, .08, CREAM, 14, 6, rx=math.pi / 2 - .2); sph(.068, .515, 1.58, .09, sk, sub=3, sy=1.15); [rod((.515 + (i - 1.5) * .03, 1.62, .09), (.525 + (i - 1.5) * .052, 1.73 - abs(i - 1.5) * .012, .1), .019, sk, 8) for i in range(4)]; rod((.47, 1.57, .1), (.42, 1.63, .11), .02, sk, 8)
    rod((-.2, 1.17, 0), (-.34, .96, .03), .078, card, 14, r2=.07); sph(.072, -.34, .96, .03, card, sub=3); rod((-.34, .96, .03), (-.16, .87, .24), .066, card, 14, r2=.055); sph(.066, -.13, .86, .27, sk, sub=3)
    with at(-.27, .96, .25, ry=.3, rz=.12): box(.3, .4, .035, 0, -.2, 0, '#2D4470', b=.01); box(.28, .37, .07, .01, -.185, -.045, '#FFF6DF', b=0); box(.3, .4, .02, 0, -.2, -.09, '#2D4470', b=.01); box(.035, .2, .012, 0, -.09, .022, GOLD, b=0); box(.12, .035, .012, 0, .03, .022, GOLD, b=0)
    # glasses and a neat beard
    [torus(.062, .009, s * .086, 1.565, .235, '#22305E', 24, 6) for s in (-1, 1)]; rod((-.026, 1.575, .243), (.026, 1.575, .243), .008, '#22305E', 6); [rod((s * .147, 1.575, .225), (s * .235, 1.58, .02), .007, '#22305E', 6) for s in (-1, 1)]
    flush(); return None
SKY = dict(jacob=(.045, .07, .2), daniel=(.55, .5, .62), esther=(.9, .88, 1))
def scene(name):
    kit.reset(); view = globals()[name](); bpy.context.view_layer.update(); s = bpy.context.scene
    if view is None:
        s.render.film_transparent = True; light(.95); P = art.corners(); d = b2((-.12, .1, 1)).normalized(); q = d.to_track_quat('Z', 'Y'); X, Y = np.array(q @ Vector((1, 0, 0))), np.array(q @ Vector((0, 1, 0))); u, v = P @ X, P @ Y; w, h = np.ptp(u) * 1.02, np.ptp(v) * 1.02; k = 1200 / h
        mid = Vector(X * (u.max() + u.min()) / 2 + Y * (v.max() + v.min()) / 2); art.ortho(mid + d * 50, mid, max(w, h), (round(w * k), 1200), f'{OUT_}/{name}.png', 96); return
    cam, tgt, fov = view; light(1.2 if name == 'jacob' else 1.0); bg = s.world.node_tree.nodes['Background']
    if name in SKY: bg.inputs[0].default_value = (*SKY[name], 1)
    else: bg.inputs[0].default_value = (.42, .72, 1, 1)
    if name == 'jacob': bpy.data.lights['sun'].energy = 1.1; bpy.data.lights['sun'].color = (.72, .8, 1)
    if name in ('daniel', 'esther'): bpy.data.objects['sun'].rotation_euler = (.5, .15, 0)
    cycles(80); c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); a, b = b2(cam), b2(tgt); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    q = int(os.environ.get('DRAFT', '1')); s.render.resolution_x, s.render.resolution_y = 768 // q, 1024 // q; s.render.filepath = f'{OUT_}/{name}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    for n in sys.argv[1:]: bpy.ops.wm.read_factory_settings(use_empty=True); scene(n); print('done', n, flush=True)

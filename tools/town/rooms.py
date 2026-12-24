"""The eight interiors of Champ Town, furnished. Same axes as the town: the
door is on the +z wall, you walk in facing -z.

spot() ids:  exit | go:<screen> (opens a real Champ Town screen) | act:<thing>
Parts in the 'faith' / 'plain' groups swap with the club's mode, and the
'paint' group is the wall colour a kid can change at home.
"""
from kit import *
import kit

def shell(w, d, h, wall, floor='#C98F5A', kind='planks', skirt=CREAM, wains=None, ceil='#FFFDF6', dw=1.6, paint=False, door_c=BLUE):
    """Floor, ceiling and four inward-facing walls, cut fine enough to hold baked light."""
    n = lambda v: max(1, round(v / .4))
    if kind == 'planks':
        k = round(w / .42); pw = w / k
        for i in range(k):
            z = -d / 2
            while z < d / 2 - .01:
                l = min(rnd(1.6, 3.2), d / 2 - z); l = d / 2 - z if d / 2 - z - l < .5 else l
                plane(pw - .012, l - .012, -w / 2 + (i + .5) * pw, 0, z + l / 2, shade(floor, rnd(.88, 1.08)), rx=-math.pi / 2, nx=1, ny=n(l)); z += l
        plane(w, d, 0, -.012, 0, shade(floor, .45), rx=-math.pi / 2, nx=n(w), ny=n(d))
    elif kind == 'tiles':
        a, b = floor; k, m = round(w / .8), round(d / .8); sx, sz = w / k, d / m
        for i in range(k):
            for j in range(m): plane(sx - .015, sz - .015, -w / 2 + (i + .5) * sx, 0, -d / 2 + (j + .5) * sz, a if (i + j) % 2 else b, rx=-math.pi / 2, nx=2, ny=2)
        plane(w, d, 0, -.012, 0, shade(a, .6), rx=-math.pi / 2, nx=n(w), ny=n(d))
    else: plane(w, d, 0, 0, 0, floor, rx=-math.pi / 2, nx=n(w), ny=n(d))
    old = STATE['group']; STATE['group'] = 'paint' if paint else old
    wc = '#FFFFFF' if paint else wall
    plane(w, h, 0, h / 2, -d / 2, wc, nx=n(w), ny=n(h)); plane(d, h, -w / 2, h / 2, 0, wc, ry=math.pi / 2, nx=n(d), ny=n(h)); plane(d, h, w / 2, h / 2, 0, wc, ry=-math.pi / 2, nx=n(d), ny=n(h)); plane(w, h, 0, h / 2, d / 2, wc, ry=math.pi, nx=n(w), ny=n(h))
    STATE['group'] = old
    plane(w, d, 0, h, 0, ceil, rx=math.pi / 2, nx=n(w), ny=n(d))
    def rail(hh, t, y, c, L, cx, cz, ry):
        k = max(1, round(L / .9))
        with at(cx, 0, cz, ry=ry): plane(L, hh, 0, y + hh / 2, t, c, nx=k); plane(L, t, 0, y + hh, t / 2, c, rx=-math.pi / 2, nx=k); plane(L, t, 0, y, t / 2, c, rx=math.pi / 2, nx=k)
    for hh, y, t, c in [(.2, .0, .05, skirt), (.16, h - .165, .09, skirt)] + ([(.07, 1.12, .05, skirt)] if wains else []):
        rail(hh, t, y, c, w, 0, -d / 2, 0); [rail(hh, t, y, c, d, sx * w / 2, 0, -sx * math.pi / 2) for sx in (-1, 1)]
        if y > 1.5: rail(hh, t, y, c, w, 0, d / 2, math.pi)
        else: l = (w - dw - .5) / 2; [rail(hh, t, y, c, l, sx * (w / 2 - l / 2), d / 2, math.pi) for sx in (-1, 1)]
    if wains:
        for (ww, x, z, ry) in [(w, 0, -d / 2 + .012, 0), (d, -w / 2 + .012, 0, math.pi / 2), (d, w / 2 - .012, 0, -math.pi / 2), (w, 0, d / 2 - .012, math.pi)]:
            k = round(ww / .8); plane(ww, 1.0, x, .62, z, wains, ry=ry, nx=k, ny=3)
            with at(x, 0, z, ry=ry):
                for i in range(k): box(.035, .92, .02, -ww / 2 + (i + .5) * ww / k, .2, .01, shade(wains, .82), b=0)
    door(0, 0, d / 2 - .06, dw, 2.5, door_c, skirt, ry=math.pi); box(1.7, .02, 1, 0, .005, d / 2 - .8, shade(door_c, .8), b=.005); text('WELCOME', .24, 0, .03, d / 2 - .8, CREAM, .01, rx=-math.pi / 2, ry=math.pi)
    t = .4
    solid(w + 2 * t, t, 0, -d / 2 - t / 2); solid(w + 2 * t, t, 0, d / 2 + t / 2); solid(t, d, -w / 2 - t / 2, 0); solid(t, d, w / 2 + t / 2, 0)
    spot('exit', 0, d / 2 - .7, 1.5, r=1.25)
    LIGHTS.clear(); LIGHTS.extend([(0, h - .25, 0, w * .75, d * .75, 13)])
LIGHTS = []
def glowlight(x, y, z, c='#FFE2A8', e=40): LIGHTS.append((x, y, z, c, e))

def bigwindow(x, y, z, w, h, ry=0, curtain=None, arch=False):
    window(x, y, z, w, h, CREAM, arch, ry); 
    if curtain:
        with at(x, y, z, ry=ry):
            rod((-w / 2 - .85, h + .28, .18), (w / 2 + .85, h + .28, .18), .035, GOLD); [sph(.07, s * (w / 2 + .85), h + .28, .18, GOLD, sub=1) for s in (-1, 1)]
            for s in (-1, 1):
                for i in range(5): cyl(.085, .07, h + .75, s * (w / 2 + .74 - i * .11), -.5, .18 + (i % 2) * .05, shade(curtain, 1 - (i % 2) * .12), 8)
def chair(x, z, ry=0, c=BLUE, s=1, hit=True):
    with at(x, 0, z, ry=ry, s=s):
        box(.46, .06, .44, 0, .44, 0, c, b=.025); poly(round_pts(.44, .34, .08, 3), .05, 0, .82, -.21, c, b=.015, rx=-.12)
        for a in (-1, 1): rod((a * .19, .44, .18), (a * .21, 0, .21), .022, '#C9CFDA', 6); rod((a * .19, .44, -.18), (a * .21, 0, -.21), .022, '#C9CFDA', 6); rod((a * .17, .46, -.2), (a * .17, .84, -.24), .02, '#C9CFDA', 6)
    if hit: solid(.4, .4, x, z, .5)
def table_round(x, z, r=.7, h=.72, c=WOODL, leg=WOODD):
    with at(x, 0, z): cyl(r, r, .07, 0, h - .07, 0, c, 28, b=.02); cyl(.08, .08, h - .1, 0, 0, 0, leg, 10); cyl(r * .5, r * .3, .07, 0, 0, 0, leg, 16)
    solid(r * 1.6, r * 1.6, x, z, h)
def sofa(x, z, ry=0, c=BLUE, w=2.3):
    with at(x, 0, z, ry=ry):
        box(w, .34, .95, 0, .12, 0, shade(c, .85), b=.08, seg=2); box(w, .62, .28, 0, .36, -.38, c, b=.1, seg=2)
        for s in (-1, 1): box(.26, .56, .95, s * (w / 2 - .1), .12, .02, c, b=.1, seg=2); [cyl(.04, .03, .13, s * (w / 2 - .2), 0, z2, WOODD, 6) for z2 in (-.35, .38)]
        k = 2 if w < 2.6 else 3; cw = (w - .5) / k
        for i in range(k): box(cw - .03, .18, .68, -w / 2 + .25 + (i + .5) * cw, .42, .1, shade(c, 1.12), b=.07, seg=2)
        box(.42, .42, .16, -w / 2 + .42, .6, -.1, GOLD, b=.07, seg=2, rx=-.25, rz=.1); box(.4, .4, .16, w / 2 - .42, .6, -.1, CORAL, b=.07, seg=2, rx=-.25, rz=-.12)
        solid(w, .95, h=.6); [spot('act:sit', -w / 2 + .25 + (i + .5) * cw, .2, .5, 0, 1.2) for i in range(k)]
def armchair(x, z, ry=0, c=CORAL):
    with at(x, 0, z, ry=ry):
        box(.95, .34, .85, 0, .1, 0, shade(c, .85), b=.08, seg=2); box(.95, .8, .26, 0, .3, -.32, c, b=.11, seg=2); [box(.2, .5, .8, s * .4, .14, .02, c, b=.08, seg=2) for s in (-1, 1)]; box(.58, .16, .6, 0, .4, .1, shade(c, 1.15), b=.06, seg=2)
        solid(.95, .85, h=.6); spot('act:sit', 0, .15, .5, 0, 1.2)
def trophy(x, y, z, s=1, c=GOLD):
    with at(x, y, z, s=s):
        box(.36, .12, .36, 0, 0, 0, INK, b=.02); lathe([(.13, 0), (.12, .03), (.04, .08), (.035, .2), (.12, .27), (.2, .4), (.23, .6), (.21, .6), (.14, .38), (0, .33)], 0, .12, 0, (shade(c, .8), c), 18); [torus(.1, .02, sx * .24, .6, 0, c, 12, 6) for sx in (-1, 1)]; poly(star_pts(), .03, 0, .64, .225, CREAM, b=0, s=.09)
def star_string(x0, x1, y, z, n=8):
    for i in range(n): x = x0 + (x1 - x0) * (i + .5) / n; l = rnd(.25, .7); rod((x, y, z), (x, y - l, z), .008, CREAM, 4); poly(star_pts(), .03, x, y - l - .1, z, '#FFE07A', b=0, s=.13, mat='glow')
def guitar(x, y, z, ry=0, rx=-.18, c='#D98A3D'):
    with at(x, y, z, ry=ry, rx=rx):
        poly([(a[0] * .9, a[1]) for a in [(.17 * math.cos(t) * (1.25 if math.sin(t) < 0 else .95), .27 * math.sin(t) * (1 if math.sin(t) < 0 else .9)) for t in [i * math.pi / 12 for i in range(24)]]], .1, 0, .3, 0, c, b=.02)
        poly(circle_pts(.055, 14), .01, 0, .36, .055, INK, b=0); box(.05, .56, .035, 0, .5, .04, WOODD, b=.008); box(.09, .14, .035, 0, 1.05, .03, WOODD, b=.01); box(.12, .02, .02, 0, .2, .06, WOODD, b=0)
        for i in range(4): box(.004, .84, .004, -.015 + i * .01, .22, .065, '#F2E3B8', b=0)
def globe(x, y, z, s=1):
    with at(x, y, z, s=s):
        cyl(.2, .1, .08, 0, 0, 0, WOODD, 16); torus(.3, .018, 0, .42, 0, GOLD, 20, 6, arc=.6, a0=-1.9, ry=.3); sph(.25, 0, .42, 0, '#3F8FE0', sub=3)
        for i, (a, e, r) in enumerate([(0, .3, .13), (.5, -.25, .1), (2, .4, .15), (2.6, -.1, .09), (4, .1, .14), (5, .6, .1), (4.6, -.5, .08), (1.2, .7, .08)]): sph(r, .165 * math.cos(a) * math.cos(e), .42 + .165 * math.sin(e), .165 * math.sin(a) * math.cos(e), '#6CBF5A', sub=1, noise=.05, seed=i, sx=.9, sy=.9, sz=.9)
def lunchtray(x, y, z): box(.5, .03, .34, x, y, z, CORAL, b=.01); cyl(.1, .13, .05, x - .1, y + .03, z, CREAM, 12); cyl(.04, .045, .12, x + .15, y + .03, z - .05, '#8EC5F0', 10); prop('apple', x + .13, y + .03, z + .08)

# ------------------------------------------------------------------ rooms
def home():
    W, D = 15, 12; shell(W, D, 4.2, '#BFE0F5', '#D09A62', paint=True, door_c=CORAL)
    # bedroom corner
    rug_round(-4.6, -3, 1.9, ['#F2B33D', '#FFF8EC', '#2F5BFF', '#FFF8EC'])
    with at(-5.9, 0, -4.3):
        for s in (-1, 1): [cyl(.09, .09, 1.7 if z < 0 else .95, s * .85, 0, z, WOOD, 10) for z in (-1.35, 1.35)]; [sph(.12, s * .85, 1.75 if z < 0 else 1, z, GOLD, sub=1) for z in (-1.35, 1.35)]; box(.08, .28, 2.6, s * .85, .3, 0, WOODL, b=.03)
        poly(arch_pts(1.6, 1.25), .1, 0, .3, -1.35, BLUE, b=.03); poly(star_pts(), .05, 0, 1.12, -1.27, GOLD, s=.26); box(1.6, .5, .1, 0, .3, 1.35, BLUE, b=.03)
        box(1.6, .3, 2.6, 0, .38, 0, CREAM, b=.09, seg=2); box(1.72, .18, 1.75, 0, .58, .42, '#3F74FF', b=.08, seg=2); box(1.74, .06, .4, 0, .74, -.4, CREAM, b=.02, seg=2); [poly(star_pts(), .03, sx, .775, sz, GOLD, b=0, s=.13, rx=-math.pi / 2) for sx, sz in ((-.5, .1), (.45, .3), (0, .7), (-.45, 1), (.5, 1.05))]
        box(1, .22, .5, 0, .66, -.98, '#FFFFFF', b=.1, seg=2, rx=.2); solid(1.9, 2.9, h=.7); spot('act:sleep', 0, .1, .8, 0, 1.9)
    with at(-4.4, 0, -5.4): box(.6, .55, .5, 0, 0, 0, WOODL, b=.04); [box(.5, .2, .03, 0, .06 + i * .25, .25, WOOD, b=.01) for i in (0, 1)]; cyl(.12, .1, .05, 0, .55, 0, GOLD, 12); cyl(.02, .02, .3, 0, .55, 0, GOLD, 6); cyl(.2, .11, .22, 0, .8, 0, '#FFE9A8', 14, mat='glow'); solid(.6, .5, h=.6); spot('act:lamp', 0, .3, .7, 0, 1)
    glowlight(-4.4, 1, -5.2, e=14)
    bigwindow(-5.9, 1.75, -5.95, 1.7, 1.4, 0, CORAL)
    prop('penguin', -6.9, 0, -2.2, .5, h=.8); solid(.6, .6, -6.9, -2.2, .8); star_string(-7.2, -3.6, 4.1, -5.3, 9)
    # wardrobe → My Champ
    with at(-7.05, 0, .1, ry=math.pi / 2):
        box(1.9, 2.4, .8, 0, 0, 0, '#F7E3C0', b=.05); [box(.86, 2.1, .06, s * .45, .16, .42, '#FFF3DB', b=.03) for s in (-1, 1)]; [sph(.05, s * .08, 1.2, .48, GOLD, sub=1) for s in (-1, 1)]; box(2.05, .14, .95, 0, 2.4, 0, GOLD, b=.04); poly(star_pts(), .05, -.45, 1.7, .46, BLUE, s=.2); poly(star_pts(), .05, .45, 1.7, .46, CORAL, s=.2); solid(1.9, .9); spot('go:my-champ', 0, .6, 1.8, 0, 1.4, label='Change my look')
    # desk with tablet
    with at(-1.5, 0, -5.45):
        box(2.2, .07, .85, 0, .74, 0, WOODL, b=.02); [box(.07, .74, .75, s * 1.02, 0, 0, WOOD, b=.02) for s in (-1, 1)]; box(.5, .5, .7, .75, .2, 0, WOOD, b=.02); [box(.42, .19, .03, .75, .26 + i * .22, .36, WOODL, b=.01) for i in (0, 1)]
        box(.72, .5, .04, -.15, .84, -.1, INK, b=.02, rx=-.28); box(.64, .42, .02, -.15, .875, -.075, '#6FA8FF', b=0, rx=-.28, mat='glow'); prop('penholder', .55, .81, .05, .4, s=.8); [box(.3, .04, .22, -.8, .81 + i * .04, .05, c, b=.005, ry=i * .2) for i, c in enumerate((CORAL, BLUE, GOLD))]; solid(2.2, .85, h=.8); spot('house:desk', -.1, .5, 1.1, 0, 1.1)
    chair(-1.6, -4.55, math.pi, CORAL); framed(-2.1, 2.3, -5.93, 1, .8, art='star'); framed(-.8, 2.45, -5.93, .8, 1, art='hills', frame=CORAL)
    bookcase(1, -5.75, 1.7, 2.5, 0, WOOD); spot('house:books', 1, -5.1, 1.6, 0, 1.1)
    # an open book on the desk
    with at(-2.28, .815, -5.3, ry=.18): box(.44, .025, .3, 0, 0, 0, '#5B3B8C', b=.008); [box(.2, .035, .27, sx * .103, .02, 0, '#FFFDF5', b=.012, rz=-sx * .1) for sx in (-1, 1)]; [box(.14, .002, .012, sx * .103, .064, -.09 + i * .04, '#A9A6B8', b=0, rz=-sx * .1) for sx in (-1, 1) for i in range(5)]; box(.03, .004, .33, .0, .058, .02, CORAL, b=0)
    # noticeboard: teacher's news, homework, reminders
    with at(-3.38, 1.75, -5.95):
        box(1.42, 1.12, .07, 0, -.56, 0, WOOD, b=.025); box(1.28, .98, .03, 0, -.49, .035, '#D9A86C', b=0)
        for x, y, w, h, c, r, pin in ((-.38, .2, .42, .36, '#FFE08A', .07, CORAL), (.12, .24, .38, .3, '#C3DAFF', -.06, GOLD), (-.36, -.24, .36, .34, '#FFFDF5', -.05, BLUE), (.1, -.2, .44, .4, '#B9F0D2', .05, CORAL), (.47, .02, .24, .52, '#FFCFE0', .02, BLUE)):
            with at(x, y, .056, rz=r): box(w, h, .008, 0, -h / 2, 0, c, b=0); [box(w * (.62 if k % 2 else .74), .02, .004, 0, h * .18 - k * .07, .006, '#6B6F86', b=0) for k in range(3)]; sph(.026, 0, h / 2 - .03, .02, pin, sub=1)
        text('NEWS', .13, 0, .64, .03, CORAL, .03); spot('house:notices', 0, .85, -.1, 0, .95)
    # calendar: this month, with a ring round a day
    with at(2.43, 1.8, -5.95):
        box(.84, 1.06, .03, 0, -.53, 0, '#FFFDF5', b=.008); box(.84, .24, .036, 0, .29, .002, BLUE, b=.008); text('MY DAYS', .11, 0, .41, .022, CREAM, .012); [cyl(.022, .022, .09, sx * .24, .5, .0, INK, 8) for sx in (-1, 1)]
        for r in range(5):
            for c in range(7): box(.082, .1, .006, -.33 + c * .11, .13 - r * .13, .016, '#FFE08A' if c == 6 else '#E9E4D4', b=0)
        poly(star_pts(), .012, .0, -.1 + .02, .028, GOLD, b=0, s=.055); poly(star_pts(), .012, -.22, -.21, .028, CORAL, b=0, s=.055); spot('house:calendar', 0, .85, -.15, 0, .75)
    # kitchen
    with at(5.2, 0, -5.55):
        for i in range(5):
            x = -1.7 + i * .85
            if i == 1: continue
            box(.83, .82, .75, x, .08, 0, '#3FA79A', b=.02); box(.71, .62, .03, x, .16, .385, '#58C2B3', b=.02); sph(.035, x + .26, .66, .42, GOLD, sub=1)
        box(4.35, .08, .82, 0, .9, .01, '#FFF6E3', b=.02); box(.83, .9, .75, -.85, 0, 0, '#E9EDF2', b=.02); box(.65, .42, .03, -.85, .16, .385, INK, b=.02); box(.6, .04, .05, -.85, .64, .42, '#AAB3C2', b=.01); [cyl(.03, .03, .03, -1.1 + i * .17, .78, .39, CORAL, 8, rx=math.pi / 2) for i in range(4)]
        [cyl(.15, .15, .015, -.85 + a, .98, b, INK, 16) for a in (-.19, .19) for b in (-.16, .18)]; lathe([(.15, 0), (.17, .16), (.15, .16), (.13, .02), (0, .02)], -.66, .995, .18, CORAL, 14); rod((-.5, 1.1, .18), (-.25, 1.13, .18), .02, INK, 6)
        box(.62, .02, .48, .85, .985, .03, '#B9C4D1', b=0); tube([(.85, .98, -.24), (.85, 1.3, -.24), (.85, 1.34, -.05), (.85, 1.24, 0)], .022, '#AAB3C2', 6)
        prop('microwave', 1.75, .98, -.05, 0, s=.62); [prop('apple', .2 + i * .08, 1.05, .1 + (i % 2) * .08, i) for i in range(4)]; lathe([(.08, 0), (.24, .1), (.22, .1), (.06, .02), (0, .02)], .32, .98, .12, BLUE, 14)
        for x in (-1.7, .0, .85, 1.7): box(.81, .8, .38, x, 1.95, -.2, '#58C2B3', b=.02); box(.69, .62, .03, x, 2.04, 0, '#6FD3C4', b=.02)
        poly([(-.42, 0), (.42, 0), (.25, .5), (.25, 1.6), (-.25, 1.6), (-.25, .5)], .5, -.85, 1.95, -.14, '#E9EDF2', b=.02); plane(4.3, .95, 0, 1.45, -.385, '#FFF1D0', nx=10, ny=3); solid(4.4, .85, h=1.2); spot('act:cook', -.85, .7, 1.4, 0, 1.2)
    with at(6.95, 0, -4): box(.95, 2.1, .8, 0, 0, 0, CORAL, b=.09, seg=2, ry=-math.pi / 2); box(.02, .02, .9, -.41, 1.35, 0, INK, b=0); [rod((-.47, y0, -.33), (-.47, y1, -.33), .025, CREAM, 6) for y0, y1 in ((.6, 1.2), (1.5, 1.85))]; framed(-.42, 1.75, .12, .3, .34, -math.pi / 2, 'sun', CREAM); solid(.8, .95); spot('act:snack', -.7, 0, 1.4, -math.pi / 2, 1.1)
    table_round(4.3, -2.4, .85); [chair(4.3 + math.cos(a) * 1.15, -2.4 + math.sin(a) * 1.15, -a - math.pi / 2, c) for a, c in ((0, BLUE), (1.6, GOLD), (3.14, MINT), (4.7, CORAL))]; lunchtray(4.3, .72, -2.05); lathe([(.06, 0), (.1, .1), (.05, .22), (.07, .26)], 4.3, .72, -2.6, LAV, 12); [sph(.06, 4.3 + math.cos(i) * .09, 1.08 + .03 * (i % 3), -2.6 + math.sin(i) * .09, [PINK, GOLD, CREAM][i % 3], sub=1) for i in range(6)]
    lamp_hang(4.3, 4.2, -2.4, CORAL, 1.2); glowlight(4.3, 2.3, -2.4, e=22)
    # living corner
    rug(3.9, 2.4, 3.9, 2.8, '#5B7FE8', CREAM); sofa(3.9, 3.9, math.pi, CORAL, 2.9)
    with at(3.9, 0, 1.9): box(1.3, .06, .7, 0, .36, 0, WOODL, b=.03); [cyl(.04, .03, .36, a * .52, 0, b * .24, WOODD, 6) for a in (-1, 1) for b in (-1, 1)]; prop('gamepad', .25, .42, 0, .4, s=.7); [box(.28, .035, .2, -.3, .42 + i * .035, 0, c, b=.004, ry=.2 * i) for i, c in enumerate((MINT, GOLD))]; solid(1.3, .7, h=.45)
    with at(7.15, 0, 2.2, ry=-math.pi / 2): box(2, .5, .45, 0, 0, 0, WOOD, b=.03); [box(.6, .32, .02, s * .62, .09, .235, WOODL, b=.01) for s in (-1, 0, 1)]; box(1.75, 1.05, .08, 0, .62, -.02, INK, b=.03); box(1.62, .92, .02, 0, .685, .035, '#7FB6FF', b=0, mat='glow'); poly(star_pts(), .012, 0, 1.15, .05, GOLD, b=0, s=.26, mat='glow'); solid(2, .5, h=1.7); spot('act:tv', 0, .9, 1.4, 0, 1.4)
    potplant(6.9, 5.3, s=1.25); potplant(-3.4, -5.62, s=.72, pot=BLUE, kind=1); solid(.6, .6, 6.9, 5.3, 1)
    # play corner
    rug(-4.6, 3.4, 4, 3, '#7EDDB4', GOLD); 
    with at(-6.9, 0, 2.6, ry=math.pi / 2): box(1.1, .55, .6, 0, 0, 0, GOLD, b=.05); box(1.16, .1, .66, 0, .52, -.12, CORAL, b=.04, rx=-.5); [sph(.13, -.35 + i * .23, .58, .08, c, sub=1) for i, c in enumerate((BLUE, PINK, MINT, LAV))]; text('TOYS', .26, 0, .28, .31, BLUE, .02); solid(1.1, .6, h=.6); spot('act:toys', 0, .7, .8, 0, 1.1)
    for i, (x, z, c) in enumerate([(-4.4, 3, CORAL), (-4.05, 3.1, BLUE), (-4.22, 3.02, GOLD), (-5.3, 4.3, LAV), (-3.6, 4.2, MINT)]): box(.3, .3, .3, x, .035 + (.3 if i == 2 else 0), z, c, b=.03, ry=i * .3); poly(star_pts(), .01, x, .19 + (.3 if i == 2 else 0), z + .155, CREAM, b=0, s=.09)
    prop('train', -4.9, .04, 2.6, 1.2, h=.34); prop('robot', -6.6, 0, 4.9, 2.4, h=.85); solid(.5, .5, -6.6, 4.9, .8); beanbag(-3.1, 4.9, LAV, 2.6); spot('act:sit', -3.1, 4.8, .42, 2.6, 1); prop('basketball', -5.6, .02, 3.6)
    for i in range(3): box(1.5, .06, .26, -7.35, 1.7 + i * .55, 4.1, WOODL, b=.015, ry=math.pi / 2)
    [trophy(-7.33, 1.76, 3.6 + i * .5, .62, [GOLD, '#C9D3E0', '#D98A4D'][i]) for i in range(3)]; books(-7.35, 2.31, 4.1, 1.2, math.pi / 2); [sph(.12, -7.33, 2.99, 3.7 + i * .35, c, sub=2) for i, c in enumerate((CORAL, BLUE, MINT))]; spot('go:trophies', -6.6, 3.9, 2, math.pi / 2, .9, label='My trophies')
    # wall art, basin and mirror for the morning routine
    with at(7.15, 0, -.6, ry=-math.pi / 2): cyl(.12, .16, .7, 0, 0, 0, CREAM, 12); lathe([(.12, 0), (.36, .16), (.38, .24), (.32, .24), (.2, .1), (0, .1)], 0, .62, .05, '#FFFFFF', 20); tube([(0, .8, -.2), (0, 1.04, -.2), (0, 1.04, .0)], .025, '#AAB3C2', 6); poly(arch_pts(.8, 1.1), .06, 0, 1.3, -.28, GOLD, b=.02); poly(arch_pts(.68, .98), .02, 0, 1.36, -.24, ('#A9D3F0', '#E8F6FF'), b=0); lathe([(.05, 0), (.06, .12)], .26, .86, .0, CORAL, 8); solid(.7, .6, h=1); spot('act:brush', 0, .6, 1.3, 0, 1)
    framed(3.1, 2.5, 5.93, 1.3, .9, math.pi, 'boat'); framed(4.8, 2.5, 5.93, .9, .9, math.pi, 'heart', CORAL); framed(-3.6, 2.4, 5.93, 1.2, .9, math.pi, 'flower', BLUE); bigwindow(7.44, 1.5, 4.1, 1.5, 1.5, -math.pi / 2, BLUE); bigwindow(-7.44, 1.5, -2.6, 1.3, 1.3, math.pi / 2, CORAL)
    lamp_hang(-3.9, 4.2, 1.6, BLUE, .7); glowlight(-3.9, 3, 1.6, e=18)
    with at(-2.4, 0, 5.75, ry=math.pi): box(1.4, .08, .08, 0, 1.75, .05, WOOD, b=.02); [sph(.05, -.5 + i * .33, 1.72, .14, GOLD, sub=1) for i in range(4)]; box(.4, .5, .2, -.5, 1.16, .16, BLUE, b=.07, seg=2); box(.26, .2, .05, -.5, 1.22, .28, GOLD, b=.03)
    spot('act:paint', 2, 5.2, 1.4, math.pi, 1); 
    with at(2, 0, 5.7, ry=math.pi): [cyl(.16, .15, .26, -.4 + i * .4, 0, 0, '#D5DAE3', 14) or cyl(.145, .145, .01, -.4 + i * .4, .255, 0, c, 14) for i, c in enumerate((PINK, MINT, GOLD))]; rod((.42, .2, .1), (.62, .7, -.05), .025, WOODL, 6); solid(1.2, .4, h=.3)

def class_():
    W, D = 16, 13; shell(W, D, 4.6, '#FFF1CC', '#CF9E68', wains='#8FC7E8', door_c=BLUE)
    # board wall
    with at(0, 0, -6.45):
        box(5.6, 2.3, .1, 0, 1.15, 0, WOOD, b=.04); box(5.3, 2, .03, 0, 1.3, .06, '#2C6B55', b=0); box(5.5, .06, .22, 0, 1.12, .12, WOODL, b=.02); [box(.12, .035, .035, -1.6 + i * .3, 1.18, .16, c, b=.005) for i, c in enumerate((CREAM, GOLD, PINK, CREAM))]; box(.3, .09, .12, 1.8, 1.18, .16, INK, b=.02)
        text('GOOD MORNING, CHAMPS!', .34, 0, 2.95, .08, CREAM, .008); text('A  B  C  D  E', .3, -1.2, 2.4, .08, '#FFE9A8', .008); text('2 + 3 = 5', .32, 1.5, 2.4, .08, '#BFE6FF', .008); poly(star_pts(), .01, -2, 1.8, .08, GOLD, b=0, s=.24); poly(heart_pts(), .01, -1.2, 1.8, .08, PINK, b=0, s=.22); [torus(.2 + i * .07, .014, 1.6, 1.6, .08, c, 14, 4, arc=.5) for i, c in enumerate((BLUE, GOLD, CORAL, MINT))]
        spot('go:class', 0, 1.2, 2, 0, 1.9, label='My Class')
    [box(.62, .62, .03, -3.92 + i * .87, 3.78, -6.44, c, b=.01) or text('ABCDEFGHIJ'[i], .4, -3.92 + i * .87, 4.09, -6.41, CREAM, .02) for i, c in enumerate([CORAL, BLUE, GOLD, '#1E8F5A', LAV] * 2)]
    with at(4.2, 0, -5): box(2.1, .08, .95, 0, .76, 0, WOODL, b=.02); [box(.08, .76, .85, s * .95, 0, 0, WOOD, b=.02) for s in (-1, 1)]; box(1.8, .5, .05, 0, .2, .35, WOOD, b=.01); globe(-.7, .84, -.1); prop('apple', .1, .84, .2, s=1.4); [box(.34, .05, .26, .7, .84 + i * .05, 0, c, b=.006, ry=.15 * i) for i, c in enumerate((BLUE, CORAL, GOLD, MINT))]; solid(2.1, .95, h=.9); spot('act:globe', -.7, .9, 1.3, 0, 1.1)
    chair(4.2, -5.85, 0, INK, 1.15)
    for r in range(3):
        for i in range(4):
            x = -4.5 + i * 2.4; z = -2.1 + r * 1.9; c = [CORAL, BLUE, GOLD, '#4FBF8B'][(i + r) % 4]
            with at(x, 0, z):
                box(1.15, .05, .62, 0, .68, 0, '#F3DDB4', b=.025); box(1, .12, .5, 0, .56, 0, '#C9CFDA', b=.02); [rod((a * .48, .58, b * .22), (a * .52, 0, b * .26), .022, '#AAB3C2', 6) for a in (-1, 1) for b in (-1, 1)]
                k = (i + r) % 3
                if k == 0: box(.36, .02, .26, -.2, .73, 0, '#FFFFFF', b=0, ry=.1); rod((.15, .745, .1), (.32, .745, -.05), .01, GOLD, 5)
                elif k == 1: box(.3, .04, .22, .2, .73, 0, c, b=.005, ry=-.2); box(.28, .035, .2, .2, .77, 0, BLUE, b=.005, ry=.1)
                else: prop('penholder', -.25, .73, -.08, i, s=.6); box(.3, .02, .22, .15, .73, .05, '#FFF6D8', b=0)
                solid(1.1, .6, h=.75)
            chair(x, z + .62, math.pi, c, .95, False); spot('act:desk', x, z + .55, .45, math.pi, .85)
    # reading corner
    rug_round(-5.7, -4.3, 1.75, [MINT, CREAM, CORAL, GOLD]); bookcase(-7.7, -4.6, 2.6, 1.5, math.pi / 2, WOODL, shelves=3); beanbag(-5.2, -5.2, BLUE, .3); beanbag(-6.3, -3.4, CORAL, 1.8); spot('act:sit', -5.2, -5.1, .42, .3, 1); spot('go:reading', -6.9, -4.9, 1.5, math.pi / 2, 1.2, label='My reading')
    # easel, aquarium, lockers
    with at(6.2, 0, -2.6, ry=-1): prop('blackboard', 0, 0, 0, 0, h=1.7); box(.75, .9, .03, 0, .62, .3, '#FFFFFF', b=.01, rx=-.16); poly(circle_pts(.12, 14), .01, -.15, 1.2, .245, GOLD, b=0, rx=-.16); poly([(-.3, 0), (.3, 0), (0, .3)], .01, .03, .8, .31, LEAF, b=0, rx=-.16); solid(.9, .7, h=1.6); spot('act:draw', 0, .8, 1.4, 0, 1.1)
    with at(7.45, 0, .4, ry=-math.pi / 2): box(1.9, .8, .6, 0, 0, 0, WOOD, b=.03); box(1.7, .9, .5, 0, .8, 0, '#8FD3F2', b=.03, mat='glow'); box(1.76, .08, .56, 0, 1.7, 0, INK, b=.02); box(1.76, .06, .56, 0, .79, 0, INK, b=.01); [(sph(.09, -.6 + i * .3, 1.05 + (i % 3) * .2, .27, c, sx=1.4, sz=.4, sub=1), poly([(0, 0), (.11, .08), (.11, -.08)], .02, -.6 + i * .3 + .1, 1.05 + (i % 3) * .2, .27, c, b=0)) for i, c in enumerate((CORAL, GOLD, PINK, CORAL, GOLD))]; [rod((-.7 + i * .35, .86, .26), (-.68 + i * .35, 1.2, .26), .02, LEAF, 5) for i in range(5)]; solid(1.9, .6, h=1.7); spot('act:fish', 0, .8, 1.4, 0, 1.2)
    with at(7.6, 0, 3.6, ry=-math.pi / 2):
        for i in range(5): c = [CORAL, GOLD, '#4FBF8B', BLUE, LAV][i]; box(.62, 2, .6, -1.28 + i * .64, 0, 0, c, b=.02); [box(.4, .03, .02, -1.28 + i * .64, 1.6 + j * .08, .3, shade(c, .6), b=0) for j in range(3)]; box(.05, .16, .04, -1.08 + i * .64, .95, .31, CREAM, b=.01)
        solid(3.2, .6); spot('go:trophies', 0, .8, 1.5, 0, 1.4, label='My trophies and certificates')
    bigwindow(-7.94, 1.5, -1.2, 2, 1.8, math.pi / 2, None); bigwindow(-7.94, 1.5, 1.8, 2, 1.8, math.pi / 2); bigwindow(-7.94, 1.5, 4.6, 1.6, 1.8, math.pi / 2)
    with at(7.94, 2.6, -4.6, ry=-math.pi / 2): box(2.6, 1.7, .06, 0, -.85, 0, WOODL, b=.03); [framed(x, y, .05, .62, .52, 0, a, c, t) for x, y, a, c, t in ((-.8, .35, 'sun', CORAL, .05), (0, .42, 'heart', BLUE, -.04), (.8, .33, 'flower', GOLD, .06), (-.75, -.36, 'boat', MINT, -.05), (.02, -.32, 'star', CORAL, .03), (.8, -.36, 'hills', LAV, -.03))]
    with at(3.6, 3.2, -6.42): cyl(.36, .36, .07, 0, 0, .0, BLUE, 28, rx=math.pi / 2); cyl(.31, .31, .02, 0, 0, .07, '#FFFFFF', 28, rx=math.pi / 2); box(.03, .22, .02, 0, 0, .1, INK, b=0); box(.03, .16, .02, 0, 0, .1, CORAL, b=0, rz=-1.9)
    # piano and cubbies at the back
    with at(-6.9, 0, 5.2, ry=math.pi / 2): xylophone()
    with at(4.2, 0, 6.15, ry=math.pi): box(2.6, .9, .45, 0, 0, 0, WOODL, b=.03); [box(.55, .34, .02, -.96 + i * .64, .08 + j * .4, .225, shade(WOODD, .6), b=0) for i in range(4) for j in range(2)]; [sph(.12, -.96 + i * .64, .2 + j * .4, .22, c, sub=1) for i, j, c in ((0, 0, BLUE), (1, 1, CORAL), (2, 0, GOLD), (3, 1, MINT))]; globe(.9, .9, 0, .6); potplant(-.9, 0, .9, .7, GOLD, 1); solid(2.6, .45, h=1)
    [lamp_hang(x, 4.6, z, c, .5) for x, z, c in ((-3.2, -.4, BLUE), (3.2, -.4, CORAL), (0, 2.6, GOLD))]; bunting((-7.8, 4.3, -6.2), (-7.8, 4.3, 6.2), 22, .3); bunting((7.8, 4.3, -6.2), (7.8, 4.3, 6.2), 22, .3); potplant(7.3, -6, s=1.2, kind=2); solid(.6, .6, 7.3, -6, 1)
def xylophone():
    [box(.14, .05, .95 - i * .07, -.65 + i * .19, .72, 0, c, b=.02) for i, c in enumerate((CORAL, '#FF9A3C', GOLD, '#8CCB55', MINT, '#5BB8F0', BLUE, LAV))]; [box(1.7, .07, .08, 0, .64, s * .28, WOOD, b=.02) for s in (-1, 1)]; [rod((a * .78, .66, b * .28), (a * .82, 0, b * .34), .035, WOOD, 6) for a in (-1, 1) for b in (-1, 1)]; [rod((.1, .8, .1 + i * .12), (.5, .82, .3 + i * .12), .012, WOODL, 5) or sph(.045, .1, .8, .1 + i * .12, CORAL, sub=1) for i in (0, 1)]; solid(1.7, .9, h=.8); spot('act:xylo', 0, .8, 1, 0, 1.2)

def messages():
    W, D = 13, 11; shell(W, D, 4, '#E8C89A', '#A9713F', wains='#B97F4C', skirt='#8A5A34', door_c='#2E8C6E', ceil='#D9B384')
    for y in range(4): [box(W, .05, .02, 0, 1.5 + y * .62, z, '#C99A63', b=0) for z in (-5.48,)]
    for x in (-4, 0, 4): box(.28, .3, D, x, 3.7, 0, WOODD, b=.05)
    # stone fireplace
    with at(-4.2, 0, -5.1):
        box(2.7, 2, .8, 0, 0, 0, '#B9B2A5', b=.05); stones(2.5, 1.9, 0, 0, .41, '#C9C2B4', n=26, size=.4); box(1.3, 1, .1, 0, .1, .4, '#2A1F1C', b=.02); box(3, .16, 1.05, 0, 2, 0, WOODD, b=.04); box(1.7, 1.9, .55, 0, 2.1, -.1, '#A9A294', b=.04); stones(1.5, 1.7, 0, 2.2, .18, '#C0B9AB', n=14, size=.36); [rod((-.4, .2 + i * .12, .55), (.4, .2 + i * .12, .5 + i * .06), .08, WOOD, 8) for i in (0, 1)]; [sph(.17 - i * .03, -.25 + i * .17, .48 + (i % 2) * .15, .52, c, sy=1.8, sub=1, mat='glow') for i, c in enumerate(('#FF7A2C', '#FFC23D', '#FF9A3C', '#FFD86B'))]; box(2, .1, .7, 0, 0, .7, '#8F887B', b=.03)
        prop('candle', -1.1, 2.16, .2); prop('candle', 1.1, 2.16, .2); framed(0, 3, .22, 1, .75, 0, 'hills', WOODD); solid(2.8, 1.4); spot('act:fire', 0, 1.2, .9, 0, 1.2)
    glowlight(-4.2, .8, -4.2, '#FF9A4A', 40)
    rug(-3.9, -2.3, 3.2, 2.4, '#C5483D', GOLD); armchair(-5.4, -2.5, 1.15, '#2E8C6E'); armchair(-2.6, -2.3, -1.15, '#D98A3D'); table_round(-4, -1.6, .4, .5); [cyl(.06, .07, .12, -4.1 + i * .22, .5, -1.6, [BLUE, CORAL][i], 10) for i in (0, 1)]
    # writing desk → messages
    with at(3.2, 0, -5):
        box(2.6, .09, .95, 0, .76, 0, WOOD, b=.03); [box(.6, .74, .85, s * .95, 0, 0, WOODD, b=.03) for s in (-1, 1)]; [box(.48, .19, .03, s * .95, .07 + i * .23, .43, WOOD, b=.01) for s in (-1, 1) for i in range(3)]
        prop('laptop', -.1, .85, .05, 0, s=1.35); [box(.3, .01, .2, .65, .855 + i * .012, .12, '#FFF6E3', b=0, ry=i * .25) for i in range(4)]; prop('tablelamp', -.95, .85, -.1, .4, s=1.3); prop('penholder', 1, .85, -.12, 0, s=.8); solid(2.6, .95, h=.9); spot('go:messages', -.1, .9, 1.3, 0, 1.4, label='My messages')
    glowlight(2.4, 1.3, -4.7, e=10); chair(3.1, -4.05, math.pi, '#2E8C6E', 1.1)
    with at(3.2, 2.45, -5.44): box(2.4, 1.4, .06, 0, -.7, 0, WOODL, b=.03); [box(.42, .32, .02, x, y, .05, c, b=0, rz=r) or sph(.03, x, y + .3, .07, CORAL, sub=1) for x, y, c, r in ((-.85, .15, '#FFF6D8', .08), (-.3, .2, '#CDEBFF', -.06), (.3, .12, '#FFE3EC', .05), (.85, .2, '#DFF3DC', -.08), (-.6, -.45, '#FFE9A8', -.05), (.05, -.5, '#FFFFFF', .06), (.7, -.45, '#E8DDFB', .03))]
    # pigeon-hole letter wall
    with at(6.2, 0, -1.6, ry=-math.pi / 2):
        box(2.8, 2.1, .42, 0, .5, 0, WOOD, b=.03)
        for i in range(5):
            for j in range(4):
                box(.44, .4, .02, -1.08 + i * .54, .6 + j * .49, .205, shade(WOODD, .55), b=0)
                if (i * 3 + j) % 4: [box(.3, .02, .02, -1.08 + i * .54, .63 + j * .49 + k * .05, .22, [CREAM, '#CDEBFF', '#FFE3EC'][(i + k) % 3], b=0) for k in range((i + j) % 3 + 1)]
        box(2.7, .5, .4, 0, 0, 0, WOODD, b=.02); solid(2.8, .5); spot('go:alerts', 0, .9, 1.4, 0, 1.4, label='My news')
    with at(5.6, 0, 1.8): lathe([(.3, 0), (.3, 1.1), (.33, 1.12), (.33, 1.2), (.25, 1.4), (0, 1.5)], c=CORAL, seg=20); box(.36, .05, .04, 0, .95, .3, INK, b=0); text('POST', .16, 0, .7, .3, CREAM, .02); solid(.7, .7, h=1.4); spot('act:post', 0, .8, 1, 0, 1)
    with at(-5.9, 0, 1.6, ry=math.pi / 2): box(1.9, .85, .6, 0, 0, 0, '#2E8C6E', b=.03); [box(.55, .6, .03, -.62 + i * .62, .1, .3, '#3FA584', b=.02) for i in range(3)]; box(2, .07, .7, 0, .85, 0, WOODL, b=.02); lathe([(.14, 0), (.19, .12), (.12, .25), (.05, .28)], -.5, .92, 0, BLUE, 14); torus(.11, .018, -.5, 1.2, 0, INK, 12, 5, arc=.5); [cyl(.05, .06, .11, .1 + i * .18, .92, .05, c, 10) for i, c in enumerate((CORAL, GOLD, MINT))]; box(1.8, .05, .28, 0, 1.75, -.15, WOODL, b=.01); [lathe([(.09, 0), (.09, .2), (.07, .24)], -.7 + i * .28, 1.8, -.15, [CORAL, GOLD, '#8A5A32', LEAF, CREAM, LAV][i], 10) for i in range(6)]; solid(1.9, .65, h=1); spot('act:cocoa', 0, .8, 1.2, 0, 1.1)
    guitar(-1.5, .03, -5.15, 0, -.16); spot('act:guitar', -1.5, -4.6, 1, 0, .9); solid(.5, .4, -1.5, -5.2, 1); bookcase(.55, -5.25, 1.6, 2.5, 0, WOODD)
    table_round(2.6, 2.2, .75, .7, WOOD); [chair(2.6 + math.cos(a) * 1.05, 2.2 + math.sin(a) * 1.05, -a - math.pi / 2, c) for a, c in ((.5, '#D98A3D'), (2.6, '#2E8C6E'), (4.7, CORAL))]
    for i in range(10): box(.16, .02, .16, 2.35 + (i % 4) * .17, .705, 1.98 + (i // 4) * .17, [CORAL, BLUE, GOLD, MINT, PINK][i % 5], b=.01, ry=i * .1)
    spot('go:arena/jigsaw', 2.6, 2.3, 1.1, 0, 1.3, label='Do a jigsaw')
    bigwindow(-6.44, 1.4, -.9, 1.5, 1.5, math.pi / 2, '#C5483D'); bigwindow(-6.44, 1.4, 3.9, 1.4, 1.5, math.pi / 2, '#C5483D'); bigwindow(6.44, 1.4, 3.6, 1.6, 1.5, -math.pi / 2, '#C5483D')
    framed(-3.4, 2.3, 5.43, 1.2, .9, math.pi, 'boat', WOODD); framed(3.4, 2.3, 5.43, 1.2, .9, math.pi, 'sun', WOODD); potplant(-5.8, 4.8, s=1.2, pot='#2E8C6E'); potplant(5.8, -4.9, s=1.1, kind=1); lamp_hang(0, 3.7, .3, '#2E8C6E', .7); glowlight(0, 2.6, .3, e=26)
    beanbag(-3.6, 4.3, '#D98A3D', 2.4); spot('act:sit', -3.6, 4.2, .42, 2.4, 1); solid(.5, .5, -5.8, 4.8, 1)

def ears():
    W, D = 12, 11; shell(W, D, 4.2, '#F6D9C8', '#C48F5E', skirt='#A8693A', door_c='#D9647A', ceil='#E9C6A8')
    # inside a big old tree: soft roots and a leafy ceiling
    for i in range(18): a = i * .349; sph(rnd(.6, .95), math.cos(a) * 5.4, 4.1, math.sin(a) * 4.9, [LEAF, '#F07FA5', LEAFL][i % 3], sy=.6, noise=.08, seed=i)
    for x, z in ((-5.7, -5.2), (5.7, -5.2), (-5.7, 5.2), (5.7, 5.2)): lathe([(.75, 0), (.42, .6), (.36, 2.2), (.6, 4.2)], x, 0, z, (WOODD, WOOD), 12); solid(.9, .9, x, z)
    rug_round(0, -.9, 2.9, ['#F2A7B8', '#FFE9E2', '#F6C1A8', '#FFF6EE']); 
    for a, c in ((-2.5, '#D9647A'), (-1.57, '#7FB3E6'), (-.64, '#F2B33D'), (.35, '#8FCFAE'), (2.8, '#B08CE8')): x, z = math.cos(a) * 2.35, -.9 + math.sin(a) * 2.35; beanbag(x, z, c, math.atan2(-x, -.9 - z)); spot('act:sit', x, z, .42, math.atan2(-x, -.9 - z), 1)
    with at(0, 0, -.9): cyl(.62, .62, .08, 0, .36, 0, WOODL, 26, b=.02); cyl(.3, .4, .36, 0, 0, 0, WOOD, 14); lathe([(.1, 0), (.15, .2), (.1, .25)], 0, .44, 0, CREAM, 14); sph(.09, 0, .74, 0, '#FFD27A', sy=1.6, mat='glow', sub=1); solid(1.1, 1.1, h=.5)
    glowlight(0, 1, -.9, '#FFD9A0', 16)
    # the listening nook: the quiet place to reach a grown-up
    with at(0, 0, -4.7):
        poly(heart_pts(), .16, 0, 2.55, -.6, '#E4738B', s=1.15, b=.04); poly(heart_pts(), .1, 0, 2.58, -.5, '#FFB3C2', s=.86, b=.03, mat='glow'); sofa(0, 0, 0, '#D9647A', 2.6)
    spot('go:talk', 0, -3.5, 1.6, 0, 1.4, label='Talk to someone'); glowlight(0, 2.5, -4.6, '#FFC2CC', 16)
    bookcase(-4, -5.25, 1.5, 1.9, 0, WOODL, shelves=4); bookcase(4, -5.25, 1.5, 1.9, 0, WOODL, shelves=4)
    with at(-5.5, 0, -1, ry=math.pi / 2): box(1.7, .7, .55, 0, 0, 0, WOODL, b=.04); [box(.46, .46, .02, -.52 + i * .52, .1, .28, '#F6C1A8', b=.02) for i in range(3)]; lathe([(.16, 0), (.26, .2), (.2, .42), (.12, .46)], -.4, .7, 0, '#7FB3E6', 16); [sph(.08, -.4 + math.cos(i) * .12, 1.24 + (i % 3) * .07, math.sin(i) * .12, [PINK, CREAM, GOLD][i % 3], sub=1) for i in range(8)]; prop('duck', .4, .7, 0, 0, h=.32); solid(1.7, .55, h=.8)
    # breathing light and rain jar
    with at(5.3, 0, -1, ry=-math.pi / 2): cyl(.45, .5, .6, 0, 0, 0, WOOD, 18); lathe([(.3, 0), (.46, .3), (.46, .6), (.3, .85), (0, .95)], 0, .6, 0, ('#8EC5F0', '#E8DDFB'), 22, mat='glow'); solid(.9, .9, h=1.4); spot('act:breathe', 0, .8, 1.3, 0, 1.2)
    glowlight(4.9, 1.4, -1, '#B9D8FF', 14)
    with at(5.2, 0, 2.3, ry=-math.pi / 2): xylophone()
    with at(-5.2, 0, 2.6, ry=math.pi / 2): box(1.5, .06, .7, 0, .66, 0, WOODL, b=.02); [cyl(.04, .035, .66, a * .65, 0, b * .27, WOOD, 8) for a in (-1, 1) for b in (-1, 1)]; [box(.36, .01, .26, -.3 + i * .4, .72, .02, c, b=0, ry=.2 - i * .3) for i, c in enumerate(('#FFFFFF', '#FFF6D8'))]; prop('penholder', .5, .72, -.15, s=.8); solid(1.5, .7, h=.7); spot('go:journal', 0, .8, 1, 0, 1.1, label='Write how I feel')
    framed(-3.2, 2.4, 5.43, 1.1, .9, math.pi, 'sun', WOOD); framed(3.2, 2.4, 5.43, 1.1, .9, math.pi, 'flower', WOOD); framed(-4, 2.75, -5.44, .9, .7, 0, 'heart', WOOD); framed(4, 2.75, -5.44, .9, .7, 0, 'hills', WOOD)
    bigwindow(-5.94, 1.6, .9, 1.2, 1.4, math.pi / 2, None, True); bigwindow(5.94, 1.6, .7, 1.2, 1.4, -math.pi / 2, None, True); star_string(-4.6, 4.6, 4, -3, 13); star_string(-4.6, 4.6, 4, 2.4, 13); potplant(4.2, 4.6, s=1.2, pot='#D9647A'); potplant(-4, 4.7, s=1.1, kind=1, pot='#7FB3E6')

def cabinet(x, z, ry, c, name, game, label, art):
    with at(x, 0, z, ry=ry):
        side = [(-.45, 0), (.45, 0), (.45, .82), (.62, .92), (.28, 1.12), (.12, 1.75), (.42, 1.9), (.42, 2.25), (-.45, 2.25)]
        for s in (-1, 1): poly([(p[0], p[1]) for p in side], .07, s * .47, 0, 0, c, b=.015, ry=-math.pi / 2)
        box(.9, .86, .78, 0, 0, -.04, shade(c, .55), b=.02); box(.9, 1.4, .3, 0, .85, -.3, INK, b=.01); box(.9, .06, .5, 0, .89, .32, INK, b=.01, rx=.12); box(.9, .34, .84, 0, 1.91, -.02, shade(c, .6), b=.02)
        box(.86, .3, .03, 0, 1.93, .41, '#FFF3C4', b=.01, mat='glow'); text(name, .2, 0, 2.08, .43, INK, .02, width=.78)
        with at(0, 1.13, .2, rx=-.26):
            box(.86, .66, .03, 0, 0, 0, INK, b=.02); box(.74, .54, .02, 0, .06, .02, art[0], b=0, mat='glow'); art[1]()
        rod((-.25, .94, .34), (-.25, 1.08, .36), .018, '#C9CFDA', 6); sph(.045, -.25, 1.1, .36, CORAL, sub=1); [cyl(.04, .04, .03, .02 + (i % 3) * .13, .95, .4 - (i // 3) * .11, k, 10) for i, k in enumerate((GOLD, MINT, CORAL, BLUE, PINK, CREAM))]
        box(.34, .3, .03, 0, .3, .36, '#2A2F45', b=.01); [box(.03, .1, .02, s * .07, .4, .38, GOLD, b=0) for s in (-1, 1)]; poly(star_pts(), .02, 0, .7, .37, GOLD, b=0, s=.09)
        solid(1, 1, 0, .0); spot('go:arena/' + game, 0, 1.15, 1.5, 0, 1, label=label)
def game():
    W, D = 17, 14; shell(W, D, 4.8, '#26306B', ('#313C82', '#26306B'), 'tiles', skirt=GOLD, ceil='#141A40', door_c=CORAL)
    g = lambda c, w, h, x, y, z=.045: box(w, h, .012, x, y, z, c, b=0, mat='glow')
    def scr1(): [text(ch, .13, -.24 + i * .16, .33, .05, CREAM, .01, mat='glow') or g('#5AA0FF', .13, .02, -.24 + i * .16, .2) for i, ch in enumerate('CMAP')]
    def scr2(): [g([CORAL, GOLD, MINT, LAV][(i * 3 + j) % 4], .13, .13, -.24 + i * .16, .1 + j * .16) for i in range(4) for j in range(3)]
    def scr3(): poly(circle_pts(.13, 18), .012, 0, .38, .05, '#FFD9A0', b=0, mat='glow'); g('#FFD9A0', .34, .13, 0, .1); text('?', .2, 0, .38, .06, INK, .01, mat='glow')
    def scr4(): [text('WORDSTARFUNJOY'[(i * 4 + j) % 14], .09, -.27 + i * .11, .14 + j * .12, .05, INK if (i + j) % 5 else CORAL, .008, mat='glow') for i in range(6) for j in range(4)]
    def scr5(): g('#7CC26A', .32, .22, -.16, .1); g('#FF8FB3', .32, .22, .17, .1); g(GOLD, .32, .22, -.16, .34); g('#5AA0FF', .28, .2, .2, .37); [poly(circle_pts(.04, 10), .012, x, y, .055, c, b=0, mat='glow') for x, y, c in ((0, .2, '#7CC26A'), (-.16, .33, GOLD), (.17, .33, '#FF8FB3'))]
    def scr6(): g('#2C7FB8', .74, .12, 0, .06); poly([(-.16, .08), (.16, .08), (.1, -.03), (-.1, -.03)], .012, -.05, .2, .055, WOOD, b=0, mat='glow'); [poly(star_pts(), .012, x, y, .05, GOLD, b=0, s=.06, mat='glow') for x, y in ((-.2, .5), (.1, .42), (.25, .52))]
    A6 = [('SCRAMBLE', 'scramble', 'Word Scramble', '#2C49A8', scr1, BLUE), ('MEMORY', 'memory', 'Memory Match', '#1D2450', scr2, CORAL), ('WHO AM I?', 'whoami', 'Who Am I?', '#7A4FD0', scr3, '#8A4FFF'), ('WORD HUNT', 'wordsearch', 'Word Search', '#FFF3C4', scr4, '#1E8F5A'), ('JIGSAW', 'jigsaw', 'Jigsaw', '#1D2450', scr5, GOLD), ('CATCH', 'catch', 'Catch', '#8FD3F2', scr6, '#00A3C4')]
    for i, (nm, id, lb, bg, fn, c) in enumerate(A6):
        s = -1 if i < 3 else 1; cabinet(s * 7.9, -4 + (i % 3) * 2, -s * math.pi / 2, c, nm, id, lb, (bg, fn)); glowlight(s * 7, 1.6, -4 + (i % 3) * 2, c, 9)
    # neon
    text('PLAY', 1.15, -3.9, 3.35, -6.92, '#FF7AB6', .06, mat='glow'); text('TOGETHER', .62, 3.9, 3.35, -6.92, '#7EE0FF', .06, mat='glow'); [torus(.0 + 1.35, .035, -3.9, 3.35, -6.9, '#FFD86B', 30, 6, mat='glow') for _ in (0,)]
    # quiz stage → Champ Road
    with at(0, 0, -5.4):
        cyl(2.7, 2.7, .25, 0, 0, 0, '#5B3B8C', 40, b=.04); torus(2.7, .05, 0, .2, 0, '#FFD86B', 44, 6, rx=math.pi / 2, mat='glow'); [(box(.8, 1.05, .5, x, .25, .3, c, b=.05), box(.86, .08, .56, x, 1.28, .3, CREAM, b=.03), cyl(.11, .1, .07, x, 1.36, .3, CORAL, 14), poly(star_pts(), .03, x, .8, .56, GOLD, b=0, s=.17)) for x, c in ((-1.2, BLUE), (0, GOLD), (1.2, '#1E8F5A'))]
        box(3.6, 1.9, .1, 0, 1.9, -1.4, INK, b=.04); box(3.4, 1.7, .03, 0, 2, -1.33, '#3557D6', b=0, mat='glow'); text('CHAMP QUIZ', .48, 0, 3.05, -1.3, '#FFE07A', .02, mat='glow'); text('? ? ?', .5, 0, 2.45, -1.3, CREAM, .02, mat='glow'); solid(4.9, 3.4, h=.25); solid(3.4, 4.9, h=.25); solid(3.6, .7, 0, .3, 1.4); solid(3.6, .3, 0, -1.4); spot('go:road', 0, 1.6, 1.8, 0, 1.6, label='Champ Road quiz')
    glowlight(0, 3, -5, '#BFD0FF', 24)
    # air hockey, hoop
    with at(-2.7, 0, .2): box(1.5, .3, 2.7, 0, .55, 0, BLUE, b=.06); box(1.3, .03, 2.5, 0, .84, 0, '#E9F4FF', b=0); box(1.3, .012, .04, 0, .865, 0, CORAL, b=0); cyl(.25, .25, .008, 0, .866, 0, CORAL, 20); cyl(.2, .2, .012, 0, .868, 0, '#E9F4FF', 20); [box(.5, .02, .06, 0, .86, s * 1.22, INK, b=0) for s in (-1, 1)]; [(cyl(.1, .1, .05, x, .87, z, c, 14), cyl(.04, .05, .07, x, .92, z, c, 10)) for x, z, c in ((.2, .8, CORAL), (-.25, -.85, GOLD))]; [cyl(.1, .13, .55, a * .5, 0, b * 1, INK, 10) for a in (-1, 1) for b in (-1, 1)]; solid(1.5, 2.7, h=.9); spot('act:hockey', 0, 1.7, 1.1, 0, 1.3)
    with at(3, 0, 5.9, ry=math.pi): box(2, .1, 2.6, 0, .25, .7, '#D98A3D', b=.03, rx=.1); [box(.08, 2.7, .1, s * 1, 0, -.6, '#5B3B8C', b=.02) for s in (-1, 1)]; box(1.7, 1.1, .08, 0, 2.2, -.55, CREAM, b=.03); box(.6, .42, .02, 0, 2.4, -.5, CORAL, b=0); box(.52, .34, .025, 0, 2.44, -.5, CREAM, b=0); torus(.24, .025, 0, 2.38, -.22, CORAL, 22, 6, rx=math.pi / 2); [rod((math.cos(a) * .24, 2.38, -.22 + math.sin(a) * .24), (math.cos(a + .3) * .13, 1.95, -.22 + math.sin(a + .3) * .13), .008, CREAM, 3) for a in [i * .628 for i in range(10)]]; [prop('basketball', -.5 + i * .5, .42, 1.2, i, s=1) for i in range(3)]; solid(2, 2.2, 0, .5, 1); spot('act:hoop', 0, 2.3, 1.3, 0, 1.3)
    # snack bar
    with at(-5.9, 0, 5.3, ry=math.pi * .75):
        box(3.2, 1, .7, 0, 0, 0, CORAL, b=.05); [box(.26, .86, .02, -1.4 + i * .56, .06, .36, CREAM, b=0) for i in range(6)]; box(3.4, .09, .9, 0, 1, 0, CREAM, b=.03)
        box(.7, 1, .5, -1, 1.09, -.05, '#FF5A3C', b=.03); box(.6, .56, .42, -1, 1.35, .06, '#FFF3C4', b=.02, mat='glow'); [sph(.07, -1.22 + (i % 5) * .11, 1.4 + (i // 5) * .08, .28, '#FFE9A8', sub=1) for i in range(12)]; text('POPCORN', .13, -1, 1.98, .21, CREAM, .02)
        [(cyl(.08, .06, .22, .1 + i * .25, 1.09, .1, c, 12), sph(.09, .1 + i * .25, 1.34, .1, c2, sub=1)) for i, (c, c2) in enumerate(((BLUE, PINK), (GOLD, CREAM), (MINT, '#FF9A3C')))]; [prop('barstool', -1 + i, 0, .95, 0, h=.85, tint=[GOLD, BLUE, MINT][i], k=.8) for i in range(3)]; solid(3.4, 1, h=1.2); spot('act:popcorn', -.5, .95, 1.4, 0, 1.4)
        [rod((s * 1.6, 1, -.3), (s * 1.6, 2.7, -.3), .04, CREAM, 8) for s in (-1, 1)]; [box(.4, .06, 1.1, -1.6 + i * .4 + .2, 2.7, .1, [CORAL, CREAM][i % 2], b=.01, rx=.25) for i in range(8)]
    # prize counter → collection
    with at(6.6, 0, 3.9, ry=-math.pi / 2):
        box(3.2, 1, .7, 0, 0, 0, '#5B3B8C', b=.05); box(2.9, .5, .02, 0, .35, .36, '#8EC5F0', b=0, mat='glow'); box(3.4, .08, .86, 0, 1, 0, GOLD, b=.03); [box(.5, .7, .04, -1 + i * .66, 1.08, 0, c, b=.02, rx=-.12) or poly(star_pts(), .02, -1 + i * .66, 1.45, .04, CREAM, b=0, s=.15, rx=-.12) for i, c in enumerate((CORAL, BLUE, '#1E8F5A', '#8A4FFF'))]
        box(3.2, .07, .35, 0, 1.75, -1.1, WOODL, b=.02); box(3.2, .07, .35, 0, 2.45, -1.1, WOODL, b=.02); prop('penguin', -1.1, 1.82, -1.1, 0, h=.55); prop('robot', -.3, 1.82, -1.1, 0, h=.55); prop('duck', .5, 1.82, -1.1, 0, h=.45); prop('train', 1.1, 1.82, -1.1, .9, h=.3); [trophy(-1 + i, 2.52, -1.1, .7) for i in range(3)]; solid(3.4, .9, h=1.2); spot('go:collection', 0, 1, 1.5, 0, 1.4, label='My cards')
    rug_round(1.6, 1.4, 1.7, ['#FF7AB6', '#26306B', '#7EE0FF', '#26306B', GOLD]); beanbag(1.1, .9, '#FF5A3C', .5); beanbag(2.3, 1.2, GOLD, -.6); beanbag(1.7, 2.3, '#00A3C4', math.pi); [spot('act:sit', x, z, .42, r, 1) for x, z, r in ((1.1, .9, .5), (2.3, 1.2, -.6), (1.7, 2.3, math.pi))]
    [box(.1, .05, D - 1, x, 4.7, 0, c, b=.01, mat='glow') for x, c in ((-5.4, '#FF7AB6'), (-1.8, '#7EE0FF'), (1.8, '#FFD86B'), (5.4, '#7EDDB4'))]; [poly(star_pts(), .06, s * 8.4, 3.5, z, c, s=.42, b=.02, ry=-s * math.pi / 2, mat='glow') for s in (-1, 1) for z, c in ((-4, '#FFD86B'), (-2, '#FF7AB6'), (0, '#7EE0FF'))]
    glowlight(-4, 4, 2, '#FF9ACB', 26); glowlight(4, 4, 2, '#9ADFFF', 26); glowlight(-5.5, 2.4, 4.4, '#FFE2A8', 14)

def profile():
    W, D = 14, 11.5; shell(W, D, 4.8, '#F3EFE6', ('#F7F2E8', '#CFD9EE'), 'tiles', skirt='#FFFFFF', wains='#2F5BFF', door_c=GOLD)
    # the giant card is filled in live, from the kid's own card
    with at(0, 0, -4.9):
        cyl(1.9, 1.9, .28, 0, 0, 0, BLUE, 40, b=.04); cyl(1.5, 1.5, .16, 0, .28, 0, GOLD, 40, b=.03); box(2.3, 3.2, .16, 0, .44, 0, GOLD, b=.08, seg=2); box(2.1, 3, .03, 0, .54, .085, INK, b=.03); solid(3, 2.4); spot('card', 0, .11, 2.04, 0, .1); spot('go:card', 0, 1.8, 2, 0, 1.7, label='My Champ Card')
    [torus(2.1 + i * .16, .05, 0, 2.05, -5.68, c, 40, 6) for i, c in enumerate((GOLD, CORAL, '#8EC5F0'))]; glowlight(0, 4, -3.4, '#FFE9B8', 36)
    for i, (x, z) in enumerate(((-4.6, -2.6), (4.6, -2.6), (-4.6, .6), (4.6, .6))):
        with at(x, 0, z):
            box(.95, .95, .95, 0, 0, 0, '#FFFFFF', b=.05); box(1.05, .1, 1.05, 0, .95, 0, GOLD, b=.03); box(.8, .22, .02, 0, .5, .48, BLUE, b=0); [poly(star_pts(), .02, -.24 + k * .24, .61, .5, GOLD, b=0, s=.08) for k in range(3)]
            if i == 0: trophy(0, 1.05, 0, 1.5)
            elif i == 1: globe(0, 1.05, 0, 1.1)
            elif i == 2: prop('robot', 0, 1.05, 0, .3, h=.85)
            else: lathe([(.05, 0), (.28, .3), (.2, .55), (0, .6)], 0, 1.12, 0, ('#8A4FFF', '#D7B8FF'), 6, smooth=False)
            solid(1, 1, h=2)
            [rod((sx * .75, 0, .75), (sx * .75, .7, .75), .03, GOLD, 8) or sph(.06, sx * .75, .74, .75, GOLD, sub=1) for sx in (-1, 1)]; tube([(-.75, .66, .75), (-.4, .54, .75), (0, .49, .75), (.4, .54, .75), (.75, .66, .75)], .025, CORAL, 6)
    arts = ['sun', 'boat', 'star', 'flower', 'hills', 'heart']
    for i, a in enumerate(arts): s = -1 if i < 3 else 1; framed(s * 6.93, 2.7, -3.6 + (i % 3) * 2.8, 1.7, 1.25, -s * math.pi / 2, a)
    spot('go:extras', -6.1, 3.2, 1.8, math.pi / 2, 1.1, label='My extras'); [framed(x, 2.7, 5.68, 1.3, 1, math.pi, a, c) for x, a, c in ((-3.8, 'heart', CORAL), (3.8, 'sun', BLUE))]
    with at(-6.1, 0, 3.2, ry=math.pi / 2): box(1.5, 1, .55, 0, 0, -.45, WOODL, b=.03); [box(.34, .44, .03, -.48 + i * .48, 1.02, -.45, c, b=.01, rx=-.2) for i, c in enumerate((CORAL, BLUE, GOLD))]; solid(1.5, .6, 0, -.45, 1.2)
    with at(5.7, 0, 3.6, ry=-math.pi / 2): box(1.8, 1, .7, 0, 0, 0, BLUE, b=.05); box(1.95, .08, .82, 0, 1, 0, CREAM, b=.03); prop('laptop', 0, 1.08, 0, 0, s=1.2); solid(1.9, .8, h=1.1); spot('go:my-champ', 0, .95, 1.5, 0, 1.2, label='Change my look')
    for sx in (-1, 1):
        with at(sx * 3.1, 0, 3.3, s=.72): lathe([(1.3, 0), (1.3, .4), (1.2, .48), (.6, .48)], c=CORAL, seg=30); lathe([(.62, 0), (.55, .5), (.62, .62), (.5, .62), (.45, .5), (0, .5)], 0, .4, 0, CREAM, 20); [sph(rnd(.22, .3), math.cos(a) * .28, 1.2 + rnd(0, .35), math.sin(a) * .28, (LEAFD, LEAFL), noise=.08, seed=i) for i, a in enumerate((0, 1.2, 2.5, 3.8, 5))]; solid(2.4, 2.4, h=.6); [spot('act:sit', math.sin(a) * 1.05, math.cos(a) * 1.05, .52, a, 1) for a in (0, math.pi / 2, math.pi, -math.pi / 2)]
    rug(0, 4, 1.7, 2.6, '#C5283D', GOLD); [lathe([(.35, 0), (.35, .1), (.25, .25), (.22, 4.2), (.35, 4.5), (.4, 4.8)], x, 0, z, '#FFFFFF', 16) or solid(.7, .7, x, z) for x in (-6.4, 6.4) for z in (-5.2, 5.2)]
    potplant(-2.7, -5.1, s=1.4, pot=BLUE); potplant(2.7, -5.1, s=1.4, pot=BLUE)

def bible():
    W, D = 14, 14; shell(W, D, 5.4, '#FFF4DC', '#B97F4C', skirt='#8A5A34', wains='#C9975F', door_c='#5B3B8C')
    for z in (-4.5, 0, 4.5): [box(.3, 5.3, .3, s * 6.8, 0, z, WOOD, b=.04) for s in (-1, 1)]; box(W, .3, .32, 0, 5, z, WOOD, b=.05); [box(2.4, .22, .24, s * 5.9, 4.3, z, WOOD, b=.04, rz=s * -.75) for s in (-1, 1)]
    plane(1.8, 11, 0, .012, 1.2, '#6C4BB0', rx=-math.pi / 2, nx=4, ny=24); [plane(.1, 11, s * .84, .016, 1.2, GOLD, rx=-math.pi / 2, ny=20) for s in (-1, 1)]
    # platform
    box(9, .22, 3.2, 0, 0, -5.4, WOODL, b=.04); box(9.4, .11, 3.6, 0, 0, -5.3, WOOD, b=.03); 
    solid(9, 3.2, 0, -5.4, .22); solid(9.4, 3.6, 0, -5.3, .11)
    # story window, abstract coloured glass
    cols = [CORAL, GOLD, '#4F8DFF', '#3FBF8A', '#A46BFF', '#FF8FB3', '#58C7F2']
    poly(arch_pts(3.6, 3.9, 16), .12, 0, 1.15, -6.95, WOODD, b=.03)
    for i in range(9):
        for j in range(10):
            x, y = -1.56 + i * .39, .2 + j * .37
            if y > 2.1 and math.hypot(x, y - 2.0) > 1.62: continue
            r = math.hypot(x, y - 2.0); c = GOLD if r < .55 else '#FFE07A' if r < .85 else cols[(i * 2 + j * 3 + int(r * 3)) % 7]
            box(.35, .33, .03, x, 1.15 + y, -6.86, c, b=.01, mat='glow')
    glowlight(0, 3.4, -6, '#FFE2B0', 30)
    with group('faith'): box(.2, 1.9, .12, 0, 2.3, -6.8, CREAM, b=.02); box(1.2, .2, .12, 0, 3.35, -6.8, CREAM, b=.02)
    with group('plain'): poly(star_pts(), .12, 0, 3.15, -6.8, CREAM, s=.75, b=.03)
    # big storybook stand
    with at(0, .22, -4.9):
        lathe([(.42, 0), (.38, .1), (.12, .22), (.1, .8), (.26, .95)], c=WOODD, seg=16); box(1.5, .08, 1, 0, .95, 0, WOODD, b=.03, rx=.35); 
        for s in (-1, 1): box(.68, .1, .84, s * .345, 1.05, .0, '#FFFDF2', b=.03, rx=.35, rz=s * .06); [box(.5, .006, .025, s * .345, 1.165 + (.24 - k * .11) * .36, -.24 + k * .11, '#9A8F7C', b=0, rx=.35) for k in range(5)]
        solid(1.5, 1, h=1.2)
    with group('faith'): spot('go:reading', 0, -3.6, 1.8, 0, 1.4, label='Read the Bible')
    # pews
    for r in range(4):
        for s in (-1, 1):
            z = -1.9 + r * 1.7
            with at(s * 3.4, 0, z, ry=math.pi): box(4, .08, .55, 0, .44, 0, WOODL, b=.02); box(4, .55, .08, 0, .5, -.27, WOOD, b=.02, rx=-.1); [box(.09, .95, .66, k * 1.98, 0, -.03, WOODD, b=.03) for k in (-1, 1)]; [box(.24, .05, .17, -1.3 + k * 1.1, .52, .05, [CORAL, BLUE, '#1E8F5A'][(k + r) % 3], b=.006) for k in range(2)]; solid(4.1, .65, h=.8); [spot('act:sit', k * 1.1, .02, .5, 0, 1) for k in (-1, 0, 1)]
    # piano
    with at(-4.9, .22, -5.6, ry=.5): box(1.8, 1.15, .6, 0, 0, -.1, WOODD, b=.04); box(1.8, .1, .42, 0, .66, .3, WOODD, b=.02); box(1.6, .03, .22, 0, .76, .36, '#FFFFFF', b=0); [box(.045, .035, .13, -.72 + i * .11, .78, .31, INK, b=.005) for i in range(14) if i % 7 not in (2, 6)]; [box(.1, .66, .1, s * .82, 0, .42, WOODD, b=.02) for s in (-1, 1)]; box(.8, .4, .35, 0, 0, 1, '#6C4BB0', b=.05); solid(1.8, 1, h=1.2); solid(.8, .35, 0, 1, .4); spot('act:piano', 0, 1, .55, math.pi, 1.3)
    with at(4.9, .22, -5.6, ry=-.5): [(cyl(.3 + i * .08, .3 + i * .08, .34 + i * .1, -.7 + i * .75, 0, 0, c, 18, b=.02), cyl(.3 + i * .08, .3 + i * .08, .02, -.7 + i * .75, .34 + i * .1, 0, CREAM, 18)) for i, c in enumerate((CORAL, BLUE, GOLD))]; solid(2.2, .9, h=.6); spot('act:drums', 0, .9, 1, 0, 1.2)
    # story corner with the ark
    with at(5.2, 0, 5.6): rug_round(0, 0, 1.35, ['#58C7F2', '#BFE6FF', '#58C7F2']); poly([(-.75, .35), (.75, .35), (.5, -.1), (-.5, -.1)], .55, 0, .12, 0, WOOD, b=.05); box(.75, .34, .4, 0, .46, 0, WOODL, b=.03); [box(.95, .05, .34, 0, .8, s * .13, CORAL, b=.01, rx=s * .5) for s in (-1, 1)]; [sph(.09, -.55 + i * .22, .55, .2, c, sub=1) for i, c in enumerate((GOLD, '#C9CFDA', '#D98A3D', CREAM, MINT, PINK))]; prop('duck', .8, .02, .7, -.5, h=.25); solid(1.4, .7, h=.8)
    with group('faith'): spot('go:sunday', 5.2, 4.7, 1.1, 0, 1.3, label='Sunday School'); spot('go:quest', -5.6, 5.2, 1.4, math.pi / 2, 1.2, label='My quest')
    with group('plain'): spot('go:class', 5.2, 4.7, 1.1, 0, 1.3, label='My lessons'); spot('go:road', -5.6, 5.2, 1.4, math.pi / 2, 1.2, label='Champ Road quiz')
    bookcase(-6.55, 5.4, 2.4, 1.8, math.pi / 2, WOODD, shelves=4)
    for s in (-1, 1):
        for i, z in enumerate((-2.2, 2.2)):
            with at(s * 6.94, 1.7, z, ry=-s * math.pi / 2):
                poly(arch_pts(1.3, 2.5, 12), .1, 0, 0, -.03, WOODD, b=.03)
                for a in range(3):
                    for b in range(6):
                        x, y = -.36 + a * .36, .12 + b * .37
                        if y > 1.7 and abs(x) > .2 and b == 5: continue
                        box(.32, .33, .03, x, y, .04, cols[(a * 2 + b * 3 + i * 2 + (s > 0)) % 7], b=.01, mat='glow')
            glowlight(s * 6.2, 2.6, z, [GOLD, '#8EC5F0'][i], 10)
    [(torus(.7, .04, 0, 3.6, z, GOLD, 26, 6, rx=math.pi / 2), rod((0, 3.6, z), (0, 5, z), .02, GOLD, 6), [(cyl(.05, .05, .16, math.cos(a) * .7, 3.62, z + math.sin(a) * .7, CREAM, 8), sph(.07, math.cos(a) * .7, 3.86, z + math.sin(a) * .7, '#FFD98A', sy=1.5, sub=1, mat='glow')) for a in [i * 1.047 for i in range(6)]], [rod((math.cos(a) * .7, 3.6, z + math.sin(a) * .7), (0, 4.3, z), .012, GOLD, 4) for a in (0, 2.09, 4.19)]) for z in (-1.5, 3)]; glowlight(0, 3.6, -1.5, e=24); glowlight(0, 3.6, 3, e=24)
    with group('faith'): text('GOD LOVES YOU', .42, 0, 4.35, 6.93, '#6C4BB0', .04, ry=math.pi)
    with group('plain'): text('YOU ARE LOVED', .42, 0, 4.35, 6.93, '#6C4BB0', .04, ry=math.pi)
    [lathe([(.1, 0), (.17, .25), (.11, .42), (.15, .5)], x, .22, -4.6, c, 14) or [sph(.12, x + math.cos(i * 1.3) * .13, .85 + (i % 3) * .1, -4.6 + math.sin(i * 1.3) * .13, [PINK, CREAM, GOLD][i % 3], sub=1) for i in range(7)] for x, c in ((-1.9, BLUE), (1.9, BLUE))]

def leaderboard():
    W, D = 16, 13; shell(W, D, 5.4, '#2A3F9E', ('#F4EEE2', '#E3D3B0'), 'tiles', skirt=GOLD, ceil='#1D2B73', door_c=CORAL)
    plane(2.2, 9.5, 0, .012, 1.6, '#C5283D', rx=-math.pi / 2, nx=4, ny=20); [plane(.1, 9.5, s * 1.02, .016, 1.6, GOLD, rx=-math.pi / 2, ny=18) for s in (-1, 1)]
    for x in (-6.8, 6.8):
        for z in (-5.4, -1.8, 1.8, 5.4): lathe([(.45, 0), (.45, .18), (.32, .3), (.28, 4.4), (.42, 4.7), (.48, 5.4)], x, 0, z, '#F4EEE2', 18); solid(.9, .9, x, z)
    with at(0, 0, -4.4):
        [(box(1.7, h, 1.5, x, 0, 0, c, b=.05), box(1.74, .08, 1.54, x, h - .04, 0, CREAM, b=.02), text(n, .62, x, h * .52, .77, CREAM, .05)) for x, h, c, n in ((0, 1.2, GOLD, '1'), (-1.75, .85, '#AEB9C9', '2'), (1.75, .6, '#D98A4D', '3'))]
        [solid(1.7, 1.5, x, 0, h) for x, h in ((0, 1.2), (-1.75, .85), (1.75, .6))]; trophy(0, 3.55, -1.6, 2.6); box(1.6, .2, .6, 0, 3.35, -1.65, GOLD, b=.04); spot('act:podium', 0, .1, 1.22, 0, 2.3); [poly(star_pts(), .08, x, y, -2, GOLD, s=s, mat='glow') for x, y, s in ((-2.4, 4.4, .36), (2.4, 4.4, .36), (-3.7, 3.7, .26), (3.7, 3.7, .26))]
    glowlight(0, 4.6, -3, '#FFE2A8', 44)
    # the wall of champs → leaderboard
    with at(-4.7, 0, -6.35): box(3, 2.6, .1, 0, 1, 0, GOLD, b=.05); box(2.76, 2.36, .03, 0, 1.12, .06, INK, b=0); text('TOP CHAMPS', .3, 0, 3.2, .09, GOLD, .015); [(box(2.4, .26, .015, 0, 2.62 - i * .34, .085, '#22306E', b=0), poly(star_pts(), .015, -1.02, 2.75 - i * .34, .1, [GOLD, '#C9D3E0', '#D98A4D', BLUE, BLUE][i], b=0, s=.1), box(1.2 - i * .14, .07, .012, -.15 - i * .07, 2.71 - i * .34, .1, '#6FA8FF', b=0, mat='glow')) for i in range(5)]; spot('go:hall', 0, 1.2, 2, 0, 1.6, label='Hall of Champs')
    with at(4.7, 0, -6.35): box(3, 2.8, .4, 0, .4, .1, WOODD, b=.04); [box(2.8, .05, .36, 0, .55 + i * .85, .14, WOODL, b=.01) for i in range(4)]; box(2.8, 2.55, .02, 0, .55, .0, '#4A3420', b=0); [trophy(-1 + (i % 3), .6 + (i // 3) * .85, .16, .85, [GOLD, '#C9D3E0', '#D98A4D'][(i + i // 3) % 3]) for i in range(9)]; box(3, .4, .5, 0, 0, .1, WOODD, b=.03); solid(3, .7); spot('go:trophies', 0, 1.2, 2, 0, 1.5, label='My trophies')
    for s in (-1, 1):
        for i, z in enumerate((-3.6, 0, 3.6)): c = [CORAL, '#1E8F5A', '#8A4FFF'][i]; box(1.3, 2.7, .05, s * 7.9, 1.9, z, c, b=0, ry=-s * math.pi / 2); poly([(-.65, 0), (.65, 0), (0, -.45)], .05, s * 7.9, 1.9, z, c, b=0, ry=-s * math.pi / 2); poly(star_pts(), .05, s * 7.86, 3.5, z, GOLD, s=.4, b=.01, ry=-s * math.pi / 2); rod((s * 7.9, 4.62, z - .8), (s * 7.9, 4.62, z + .8), .04, GOLD, 8)
    with at(-4.9, 0, 3.2, ry=math.pi / 2): [(box(3.2, .4 + i * .4, .7, 0, 0, -.7 * i, [BLUE, CORAL, GOLD][i], b=.03), solid(3.2, .7, 0, -.7 * i, .4 + i * .4), [spot('act:sit', x, -.7 * i, .42 + i * .4, 0, .9) for x in (-1, 0, 1)]) for i in range(2)]
    with at(4.9, 0, 3.4, ry=-math.pi / 2): torus(.75, .05, 0, 1.25, 0, GOLD, 30, 8); cyl(.68, .7, .05, 0, 1.25, -.02, '#C9853A', 30, rx=math.pi / 2); cyl(.2, .22, .07, 0, 1.25, .01, GOLD, 20, rx=math.pi / 2); [rod((s * .95, 0, 0), (s * .95, 2.2, 0), .06, WOODD, 8) for s in (-1, 1)]; rod((-1.05, 2.2, 0), (1.05, 2.2, 0), .06, WOODD, 8); [box(.12, .1, .9, s * .95, 0, 0, WOODD, b=.02) for s in (-1, 1)]; solid(2.1, .5, h=2.2); spot('act:gong', 0, .9, 1.4, 0, 1.3)
    [lathe([(.3, 0), (.34, .08), (.1, .22), (.09, .9), (.34, 1.1), (.38, 1.22)], x, 0, -2.6, GOLD, 16) or sph(.24, x, 1.45, -2.6, '#FF9A3C', sy=1.5, sub=1, mat='glow') or solid(.6, .6, x, -2.6, 1.4) or glowlight(x, 1.7, -2.6, '#FFB060', 10) for x in (-3.6, 3.6)]
    bunting((-7.7, 5, 6.2), (0, 5, 0), 16, .5); bunting((7.7, 5, 6.2), (0, 5, 0), 16, .5); bunting((-7.7, 5, -6), (0, 5, 0), 16, .5); bunting((7.7, 5, -6), (0, 5, 0), 16, .5)

ROOMS = {'home': home, 'class': class_, 'messages': messages, 'ears': ears, 'game': game, 'profile': profile, 'bible': bible, 'leaderboard': leaderboard}

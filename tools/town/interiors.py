"""The rooms of Champ Town, furnished and lit like a film.

The door is on the +z wall and you walk in facing -z. spot() ids: exit |
go:<screen> | act:<thing> | house:<thing>. 'paint' is the wall colour a child
can change; 'faith' / 'plain' swap with the club's mode.
"""
from furnish import *
import furnish
WARM, SUNNY, COOL, MOON = (1, .72, .42), (1, .86, .62), (.72, .86, 1), (.42, .56, 1)
def windows(holes, w, d, e, c, inset=.12):
    """Daylight (or moonlight) coming in at every window."""
    out = []
    for k, L in holes.items():
        for a, y, ww, hh in L:
            ry = dict(back=0, left=pi / 2, right=-pi / 2, front=pi)[k]; q = Matrix.Rotation(ry, 4, 'Y') @ Vector((a, y + hh / 2, inset)); b = dict(back=(0, -d / 2), left=(-w / 2, 0), right=(w / 2, 0), front=(0, d / 2))[k]
            out.append(('sky', q.x + b[0], q.y, q.z + b[1], ww * .92, hh * .92, ry, e, c))
    return out

def home():
    W, D, H = 9.6, 8.0, 3.1
    holes = dict(back=[(-.35, .72, 2.5, 1.65), (3.25, 1.18, 1.3, 1.05)], left=[(2.0, 1.3, 1.05, 1.15)], right=[(1.9, 1.05, 1.2, 1.3)])
    shell(W, D, H, '#EAD9BC', holes, paint=True)
    frame(-.35, .72, -D / 2, 2.5, 1.65, bars=(4, 2), sill=False); frame(3.25, 1.18, -D / 2, 1.3, 1.05); frame(-W / 2, 1.3, -2.0, 1.05, 1.15, pi / 2); frame(W / 2, 1.05, 1.9, 1.2, 1.3, -pi / 2)
    # ---- window seat, where the sun lands
    with at(-.35, 0, -D / 2 + .32):
        with surf('wood'): rb(2.75, .4, .62, 0, 0, 0, IVORY, .02); [rb(.82, .28, .03, -.9 + i * .9, .06, .315, shade(IVORY, .95), .012) for i in range(3)]; [sph(.022, -.9 + i * .9, .24, .34, MUST, sub=2, mat='metal') for i in range(3)]
        with surf('linen', 1.2): pillow(2.7, .16, .6, 0, .47, 0, TEAL, n=22, pinch=.2, seam=shade(TEAL, .8))
        with surf('knit', 1.3): pillow(.44, .17, .42, -1.08, .72, -.12, MUST, rx=pi / 2 - .35, ry=.35)
        with surf('linen', 1.3): pillow(.4, .15, .4, -.72, .7, -.14, ROSE, rx=pi / 2 - .3, ry=.1); pillow(.44, .16, .42, 1.1, .72, -.12, TERRA, rx=pi / 2 - .35, ry=-.35)
        bear(.68, .55, -.06, -.3, .95); solid(2.75, .64, h=.5); [spot('act:sit', a, .12, .52, 0, 1.0) for a in (-.45, .3)]
        curtain(.62, 2.15, -1.5, 2.55, -.14, TERRA); curtain(.62, 2.15, 1.5, 2.55, -.14, TERRA, tie='r')
        with surf('wood'): rod((-1.95, 2.57, -.14), (1.95, 2.57, -.14), .02, WALNUT, 10); [sph(.045, s * 1.95, 2.57, -.14, WALNUT) for s in (-1, 1)]
        bookstack(.32, .55, .08, 3)
    fairy((-1.7, 2.72, -D / 2 + .08), (1.1, 2.72, -D / 2 + .08), 18)
    # ---- bed nook, back left
    with at(-3.72, 0, -2.72):
        with surf('wood'):
            poly(arch_pts(1.42, 1.18, 14), .08, 0, .12, -1.12, HONEY, b=.025); poly(arch_pts(1.16, .86, 14), .03, 0, .32, -1.07, shade(HONEY, .82), b=.012); rb(1.42, .56, .08, 0, .12, 1.02, HONEY, .025); [rb(.07, .26, 2.1, s * .67, .2, -.05, HONEY, .02) for s in (-1, 1)]; [cyl(.045, .035, .14, a * .64, 0, b, WALNUT, 12) for a in (-1, 1) for b in (-1.08, 1)]
            poly(star_pts(), .03, 0, .98, -1.05, MUST, s=.15, b=.01)
        with surf('linen', 1.2): rb(1.28, .22, 2.04, 0, .3, -.05, '#F8F1E2', .08); pillow(.98, .22, .5, 0, .63, -.76, '#FBF6EA', rx=.32)
        with surf('knit', 1.3): pillow(.4, .15, .36, .1, .76, -.52, MUST, rx=.85)
        quilt = [NAVY, '#3E6B95', IVORY, '#3E6B95', NAVY, MUST, NAVY, '#3E6B95', IVORY]
        with surf('velvet', 1.2): drape(1.3, 1.36, 0, .535, .26, None, .27, sides='lr', stripe=quilt, n=34)
        with surf('linen', 1.2): drape(1.32, .3, 0, .56, -.5, '#FBF6EA', .22, sides='lr', amp=.012, n=20)
        bear(-.4, .585, -.32, .5, .72, '#C9A27A', TEAL); solid(1.42, 2.3, h=.55); spot('act:sleep', 0, .06, .57, 0, 1.45)
    with surf('linen', 1.1):  # canopy
        for s in (-1, 1): sheet(lambda u, v, s=s: (-3.72 + s * (.05 + .68 * v ** .55 + .03 * math.sin(u * 22)), 2.95 - 2.05 * v, -3.93 + .04 + u * (.35 + .55 * v) + .02 * math.sin(v * 9 + u * 14)), 16, 18, '#F6E7D0')
    fairy((-4.35, 2.2, -3.8), (-3.1, 2.2, -3.8), 9, .3); pic(-4.76, 1.72, -2.98, .5, .4, pi / 2, 'star', MUST)
    with at(-2.66, 0, -3.62):
        with surf('wood', 1.2): rb(.46, .42, .4, 0, .08, 0, IVORY, .02); rb(.5, .03, .44, 0, .5, 0, HONEY, .01); [rb(.36, .15, .02, 0, .13 + i * .18, .205, shade(IVORY, .94), .01) for i in (0, 1)]; legs(.38, .3, .09, .02)
        with surf('metal'): [sph(.017, 0, .205 + i * .18, .225, MUST, sub=2) for i in (0, 1)]
        lamp_table(.02, .53, -.04, TEAL, s=.85); mug(-.15, .53, .1, SKY, '#F3EAD8', .8); solid(.46, .42, h=.5); spot('act:lamp', 0, .32, .6, 0, .75)
    roundrug(-3.35, -1.05, .95, [IVORY, SAGE, IVORY, '#B7C7A4', IVORY])
    with surf('felt', 1.3): [(sph(.075, -3.12 + s * .1, .07, -1.35 + s * .05, ROSE, sx=.75, sz=1.5, sy=.7), sph(.04, -3.12 + s * .1, .115, -1.27 + s * .05, IVORY, sy=.6)) for s in (-1, 1)]
    # ---- wardrobe and mirror, left wall
    with at(-4.42, 0, .35, ry=pi / 2):
        with surf('wood'):
            rb(1.3, 2.0, .56, 0, .08, 0, TEAL, .03); rb(1.4, .09, .64, 0, 2.06, 0, shade(TEAL, .85), .03); rb(1.36, .1, .6, 0, .0, 0, WALNUT, .02)
            for s in (-1, 1): rb(.6, 1.42, .03, s * .315, .56, .29, shade(TEAL, 1.12), .012); rb(.46, 1.24, .02, s * .315, .65, .305, shade(TEAL, .97), .015); rb(.6, .34, .03, s * .315, .15, .29, shade(TEAL, 1.12), .012)
        with surf('metal'): [sph(.028, s * .06, 1.2, .33, MUST) for s in (-1, 1)]; [sph(.024, s * .315, .32, .32, MUST) for s in (-1, 1)]
        with surf('rug'): basket(-.3, 0, .2, .2, y=2.15)
        with surf('felt', 1.3): rb(.5, .16, .36, .32, 2.15, 0, TERRA, .04); 
        solid(1.3, .58); spot('go:my-champ', 0, .4, 1.5, 0, 1.0, label='Change my look')
    # ---- desk, noticeboard, calendar: left front corner
    with at(-4.32, 0, 2.35, ry=pi / 2):
        with surf('oak', 1.3): rb(1.7, .045, .66, 0, .62, 0, HONEY, .015)
        with surf('wood', 1.2): rb(.44, .5, .56, .58, .1, 0, IVORY, .02); [rb(.36, .13, .02, .58, .14 + i * .16, .285, shade(IVORY, .94), .01) for i in range(3)]; [rod((-.78, 0, s * .27), (-.76, .62, s * .25), .022, WALNUT, 9, r2=.03) for s in (-1, 1)]; [rod((a, 0, b), (a, .12, b), .02, WALNUT, 8) for a in (.4, .76) for b in (-.22, .22)]
        with surf('metal'): [sph(.017, .58, .205 + i * .16, .305, MUST, sub=2) for i in range(3)]
        # open Bible, tablet, pencils, lamp
        with at(-.2, .665, .1, ry=.1), surf('linen', 1.8): rb(.42, .02, .29, 0, 0, 0, '#5A2F28', .006); [sheet(lambda u, v, s=s: (s * (.004 + u * .195), .022 + .03 * math.sin(u * pi * .9) ** .8 * (1 - u * .4), -.133 + v * .266), 8, 2, '#FBF5E6', flip=s > 0) for s in (-1, 1)]; [plane(.13 if k % 4 else .09, .006, s * .1, .0545 - .0018 * abs(k - 4) * 0, -.1 + k * .024, '#9C8F80', rx=-pi / 2) for s in (-1, 1) for k in range(9)]; rb(.018, .002, .3, .0, .05, .02, TERRA, .0005)
        with at(.22, .665, -.12): 
            with surf('gloss', 1.5): rb(.34, .24, .014, 0, .02, 0, '#2C2F3A', .01, rx=-.3)
            plane(.3, .2, 0, .135, .016, '#7FC1DE', rx=-.3, mat='glow')
        with surf('gloss', 1.5): lathe([(.045, 0), (.05, .1), (.043, .1), (.04, .01), (0, .01)], -.62, .665, -.16, TEAL, 16)
        with surf('wood', 1.5): [rod((-.62 + math.cos(i) * .012, .68, -.16 + math.sin(i) * .012), (-.62 + math.cos(i * 1.3) * .045, .86 + (i % 3) * .015, -.16 + math.sin(i * 1.3) * .04), .005, c, 6) for i, c in enumerate((TERRA, MUST, SAGE, NAVY, ROSE, SKY))]
        lamp_table(.66, .665, -.14, MUST, s=.72); bookstack(.62, .665, .14, 2); solid(1.7, .66, h=.66); spot('house:desk', -.2, .42, .9, 0, .85)
        # corkboard
        with at(-.28, 1.62, -.44):
            with surf('wood', 1.3): rb(1.22, .86, .03, 0, -.43, .0, WALNUT, .012)
            with surf('rug', 1.3): plane(1.12, .76, 0, 0, .032, '#C99A62')
            with surf('linen', 2):
                for x, y, w, h, c, r in ((-.36, .16, .3, .24, '#F6D78E', .07), (0, .18, .26, .2, '#BFD9E6', -.05), (-.34, -.16, .24, .26, '#FBF6EA', -.06), (-.02, -.15, .3, .24, '#C9DDB6', .05), (.36, .02, .26, .42, '#F2C6C2', .03)):
                    with at(x, y, .036, rz=r): rb(w, h, .004, 0, -h / 2, 0, c, .001); [plane(w * (.66 if k % 2 else .78), .012, 0, h * .22 - k * .045, .0065, '#8A7F78') for k in range(4)]; sph(.014, 0, h / 2 - .02, .012, R.choice((TERRA, TEAL, NAVY)), sub=2, mat='gloss')
            spot('house:notices', 0, .85, 0, 0, .8)
        with at(.72, 1.62, -.43), surf('linen', 2):
            rb(.5, .62, .012, 0, -.31, 0, '#FBF6EA', .003); rb(.5, .15, .014, 0, .16, .001, TERRA, .003); [rb(.05, .055, .003, -.2 + c * .067, .07 - r * .08, .012, MUST if (r, c) == (2, 4) else '#E4DAC4', .001) for r in range(5) for c in range(7)]; spot('house:calendar', 0, .85, 0, 0, .7)
        pic(-1.15, 1.75, -.45, .36, .44, 0, 'dog', TEAL)
    woodchair(-3.72, 2.42, -pi / 2 + .25, HONEY, TERRA)
    # ---- bookshelf and trophies, front wall left of the door
    with at(-2.5, 0, D / 2 - .2, ry=pi):
        with surf('wood'):
            rb(1.7, 2.02, .03, 0, .04, -.13, shade(HONEY, .7), .0); [rb(.05, 2.06, .32, s * .85, 0, 0, HONEY, .012) for s in (-1, 1)]; [rb(1.68, .035, .31, 0, .06 + i * .39, 0, HONEY, .008) for i in range(6)]; rb(1.82, .06, .36, 0, 2.05, 0, HONEY, .02)
        spines(-.35, .1, 0, .9, h=.3); basket(.52, 0, .16, .2, y=.1); spines(.3, .49, 0, 1.0, h=.3); bookstack(-.52, .49, 0, 4); spines(-.42, .88, 0, .74, h=.29); bear(.3, .88, 0, .2, .62, '#8C6A52', MUST)
        with surf('gloss', 1.4): globe(.6, .87, 0, .42)
        with surf('metal', 1.4):  # trophy shelf
            for i, (x, s) in enumerate(((-.6, .62), (-.2, .78), (.22, .62), (.6, .5))): trophy(x, 1.27, 0, s, (MUST, MUST, '#C9CDD2', '#C07A45')[i])
        spines(-.3, 1.665, 0, .5, h=.26); jar(.2, 1.665, 0, SAGE); jar(.36, 1.665, 0, ROSE); plant(.62, 0, 1.655, .52, TEAL, 'trail'); solid(1.75, .4); spot('house:books', -.4, .55, 1.4, 0, .75); spot('go:trophies', .5, .55, 1.4, 0, .75)
    # ---- living corner, middle right
    runner(1.35, .75, 2.9, 2.3, '#B4533A', IVORY, bands=((-.36, MUST), (-.27, NAVY), (.27, NAVY), (.36, MUST)))
    couch(.95, 1.72, pi, TEAL, 1.95, 2, throw='#EAD9BC'); easychair(-.35, .55, pi / 2 - .1, MUST)
    table(1.0, .62, .92, .52, .36); mug(.75, .36, .56, TERRA); mug(1.02, .36, .72, SKY); bookstack(1.28, .36, .55, 3, .2)
    with at(.98, .36, .5): bowl(0, 0, 0, .11, IVORY)
    lamp_floor(2.25, 1.95); pouf(2.55, .72, ROSE)
    with at(1.5, 0, 0): blocks(-.2, -.15, .02)
    prop('train', .55, .025, -.12, .5, h=.16, mat='gloss')
    # a television on a low cabinet, back to the kitchen
    with at(1.05, 0, -1.25):
        with surf('wood'): rb(1.35, .36, .4, 0, .1, 0, WALNUT, .02); [rb(.4, .28, .02, -.43 + i * .43, .14, .205, shade(WALNUT, 1.3), .01) for i in range(3)]; legs(1.2, .3, .11, .022)
        with surf('gloss', 1.3): rb(.98, .6, .07, 0, .49, -.02, '#33363F', .03); rb(.5, .03, .22, 0, .46, 0, '#33363F', .01)
        plane(.88, .5, 0, .79, .02, '#20242E', mat='gloss'); plant(-.52, 0, .46, .5, TERRA, 'fern'); solid(1.35, .45, h=1.1); spot('act:tv', 0, .5, .8, 0, .9, tv=[1.05, .79, -1.22, 0, .88])
    # ---- kitchen, back right
    with at(3.2, 0, -D / 2 + .32):
        with surf('wood'):
            for i, x in enumerate((-1.02, -.42, .78, 1.28)): rb(.58, .62, .56, x, .08, 0, SAGE, .012); rb(.48, .5, .02, x, .14, .29, shade(SAGE, 1.1), .012); sph(.02, x + .17, .52, .315, MUST, sub=2, mat='metal')
            rb(1.2, .1, .5, -.7, 0, 0, WALNUT, .01); rb(1.1, .1, .5, 1.05, 0, 0, WALNUT, .01)
        with surf('oak', 1.3): rb(1.22, .05, .62, -.72, .7, 0, HONEY, .015); rb(1.12, .05, .62, 1.05, .7, 0, HONEY, .015)
        # stove
        with surf('gloss', 1.2): rb(.6, .74, .6, .18, .02, 0, '#EFE3CB', .035); rb(.46, .34, .02, .18, .16, .3, '#3A3431', .02); rb(.56, .1, .03, .18, .6, .3, '#EFE3CB', .012)
        with surf('metal', 1.4): rod((-.03, .54, .345), (.39, .54, .345), .012, '#C9CDD2', 8); [cyl(.022, .022, .03, -.02 + i * .1, .65, .315, TERRA, 12, rx=pi / 2) for i in range(5)]; [cyl(.095, .1, .012, .18 + a * .14, .76, b * .13, '#4A4542', 18) for a in (-1, 1) for b in (-1, 1)]; cyl(.11, .1, .03, .04, .775, .12, '#4A4542', 22); rod((.1, .79, .2), (.24, .81, .38), .012, WALNUT, 8)
        with surf('gloss', 1.5): lathe([(.1, 0), (.125, .03), (.12, .12), (.07, .17), (.02, .18)], .32, .775, -.12, TERRA, 22); sph(.018, .32, .965, -.12, IVORY); torus(.08, .01, .32, .94, -.12, WALNUT, 16, 6, arc=.5); rod((.42, .84, -.12), (.5, .92, -.12), .014, TERRA, 8)
        spot('act:cook', .18, .5, .95, 0, .8); solid(3.0, .66, .15, 0, .8)
        with surf('gloss', 1.4): rb(.5, .04, .4, 1.0, .72, 0, '#F4F1EA', .02); rb(.42, .02, .32, 1.0, .745, 0, '#CFCBC2', .02); tube([(1.0, .75, -.2), (1.0, .98, -.2), (1.0, 1.02, -.12), (1.0, .96, -.04)], .014, '#C9CDD2', 10, 'metal')
        with at(0, .76, -.31): tiles(3.1, .4, '#F4EDDE', '#DCE4DC', .1, 0, .2, .1, rx=pi / 2)
        bowl(-.42, .75, .02, .15, SKY); jar(-1.12, .75, -.14, '#E8C07A'); jar(-.98, .75, -.16, '#B9693F', .13); jar(-.85, .75, -.15, '#EDE0C4', .11)
        with surf('oak', 1.4): rb(.3, .4, .02, -.62, .75, -.24, WALNUT, .02, rx=-.12)
        shelf(-1.02, 1.66, -.32, .92); [mug(-1.36 + i * .14, 1.695, -.2, c, s=1.05) for i, c in enumerate((TERRA, MUST, TEAL, IVORY))]; jar(-.74, 1.695, -.2, SAGE, .13); plant(-.62, -.2, 1.69, .36, IVORY, 'trail')
    with at(4.42, 0, -2.75, ry=-pi / 2):  # fridge
        with surf('gloss', 1.1): rb(.72, 1.62, .6, 0, .04, 0, '#E7B7A6', .07); rb(.7, .02, .02, 0, 1.12, .3, shade('#E7B7A6', .6), .004)
        with surf('metal'): [rod((-.27, a, .335), (-.27, b, .335), .014, '#D9DCE0', 9) for a, b in ((.7, 1.02), (1.22, 1.42))]
        with surf('linen', 2): pic(.08, .85, .295, .2, .18, 0, 'sun', IVORY, .06); pic(.16, 1.33, .295, .16, .15, 0, 'heart', IVORY, -.08)
        plant(0, 0, 1.65, .55, MUST, 'fern'); solid(.74, .62); spot('act:snack', 0, .45, 1, 0, .8)
    roundtable(3.45, -1.55, .5, .56); woodchair(2.82, -1.6, pi / 2, HONEY, SAGE); woodchair(4.0, -1.35, -pi / 2 - .2, HONEY, SAGE); pendant(3.45, H - .1, -1.55, .72)
    with at(1.47, .46, -1.12):  # flowers by the television; the kitchen table stays clear for baking
        with surf('gloss', 1.5): lathe([(.05, 0), (.06, .08), (.035, .15), (.045, .19)], .16, 0, -.1, SKY, 18)
        with surf('leaf', 1.5): [(rod((.16, .15, -.1), (.16 + math.cos(i * 1.3) * .08, .34 + .02 * i, -.1 + math.sin(i * 1.3) * .08), .005, '#5E8A45', 5), sph(.04, .16 + math.cos(i * 1.3) * .08, .35 + .02 * i, -.1 + math.sin(i * 1.3) * .08, (ROSE, MUST, IVORY, TERRA, ROSE)[i], sy=.7)) for i in range(5)]
    spot('act:table', 3.0, -1.1, .62, 0, .01)
    # ---- wash corner, front right, behind a half wall
    with at(3.55, 0, 2.95):
        tiles(2.3, 2.0, '#F4EDDE', '#A9C7C4', 0, .05, .004, .25)
        with at(.25, 0, .55):  # bath
            with surf('gloss', 1.1): 
                sheet(lambda u, v: ((.72 + .1 * v) * math.cos(u * 2 * pi) * (1 + .06 * math.cos(u * 4 * pi)), .1 + .5 * v, (.33 + .06 * v) * math.sin(u * 2 * pi)), 36, 8, '#FBF8F1', both=False, flip=True); sheet(lambda u, v: ((.79 - .08 * v) * math.cos(u * 2 * pi) * (1 + .06 * math.cos(u * 4 * pi)), .6 - .26 * v, (.365 - .04 * v) * math.sin(u * 2 * pi)), 36, 5, '#FBF8F1', both=False)
                [rod((.81 * math.cos(a) * (1 + .06 * math.cos(2 * a)), .605, .385 * math.sin(a)), (.81 * math.cos(b) * (1 + .06 * math.cos(2 * b)), .605, .385 * math.sin(b)), .03, '#FBF8F1', 9) for a, b in [(i * pi / 18, (i + 1) * pi / 18) for i in range(36)]]
            with surf('gloss', 1.3): sheet(lambda u, v: (.74 * v * math.cos(u * 2 * pi), .49, .34 * v * math.sin(u * 2 * pi)), 30, 2, '#BFE3EA', both=False, flip=True); [sph(rnd(.04, .1), rnd(-.6, .1), .5, rnd(-.2, .2), '#FFFFFF', sy=.7) for _ in range(26)]
            with surf('metal'): [sph(.05, a * .5, .06, b * .24, MUST) for a in (-1, 1) for b in (-1, 1)]; tube([(.88, .0, 0), (.88, .78, 0), (.74, .82, 0), (.7, .74, 0)], .018, MUST, 9)
            prop('duck', .3, .5, .05, 1, h=.13, mat='gloss'); solid(1.6, .8, h=.6); spot('act:bath', -.2, -.62, .6, 0, .85)
        with at(1.02, 0, -.55, ry=-pi / 2):  # basin
            with surf('wood'): rb(.66, .56, .42, 0, .04, 0, TEAL, .015); rb(.52, .42, .02, 0, .1, .215, shade(TEAL, 1.12), .012)
            with surf('gloss', 1.3): rb(.72, .06, .48, 0, .6, 0, '#FBF8F1', .025); lathe([(.15, .04), (.17, .055), (.12, .0), (0, -.01)][::-1], 0, .625, .02, '#E9E5DB', 26); lathe([(.028, 0), (.03, .09), (.024, .09), (.02, .01)], .26, .66, .06, ROSE, 14)
            with surf('metal'): tube([(0, .66, -.17), (0, .84, -.17), (0, .86, -.08), (0, .82, -.03)], .014, '#D9DCE0', 9)
            with surf('gloss', 1.5): [rod((.255 + i * .012, .67, .06), (.24 + i * .035, .82, .055), .005, c, 6) for i, c in enumerate((TERRA, SKY))]
            with surf('wood', 1.3): torus(.27, .028, 0, 1.28, -.2, MUST, 34, 9)
            disc(.265, 0, 1.28, -.19, '#CFE0E2'); solid(.7, .5, h=.7); spot('act:brush', 0, .42, .8, 0, .75)
        with surf('cord', 1.3): drape(.05, .3, -1.02, .98, .5, '#F1E4CC', .34, sides='lr', n=12)
    wainscot(1.7, 2.42, 3.05, -pi / 2, IVORY, .92); wainscot(1.7, 2.38, 3.05, pi / 2, IVORY, .92); solid(.14, 1.7, 2.4, 3.05, .95)
    # ---- play corner: toy chest and easel by the door
    with at(-4.3, 0, -.98 + .22, ry=pi / 2): pass
    with at(1.55, 0, D / 2 - .36, ry=pi):
        with surf('oak', 1.2): rb(.9, .4, .5, 0, .02, 0, HONEY, .025); 
        with surf('oak', 1.2), at(0, .42, -.24, rx=-1.15): rb(.92, .06, .52, 0, 0, .26, HONEY, .02)
        with surf('metal'): [rb(.05, .4, .52, s * .3, .025, 0, WALNUT, .01) for s in (-1, 1)]
        prop('robot', -.22, .3, .02, .3, h=.34, mat='gloss'); bear(.2, .3, .0, -.2, .75, '#D8C3A5'); sph(.12, .02, .42, .12, TERRA, mat='gloss'); solid(.92, .55, h=.7); spot('act:toys', 0, .55, .8, 0, .85)
    track(-1.75, 1.3); track_at = [-1.75, 1.3, .62, .42]; spot('act:train', -1.75, 1.3, .3, 0, 1.0); plant(-1.75, 1.3, 0, .42, TEAL, 'fern')
    # ---- puppy's bed and bowl by the kitchen
    with at(-1.95, 0, -1.9):
        with surf('velvet', 1.3): torus(.3, .1, 0, .1, 0, TERRA, 34, 12, rx=pi / 2); pillow(.56, .12, .56, 0, .07, 0, IVORY)
        solid(.55, .55, h=.15); spot('pup:bed', 0, .15, .3, 0, .85)
    with at(2.05, 0, -2.75):
        with surf('gloss', 1.5): [lathe([(.12, 0), (.1, .06), (.085, .06), (.07, .015), (0, .01)], a, 0, 0, c, 24) for a, c in ((-.15, TEAL), (.15, TERRA))]
        with surf('rug', 1.5): cyl(.066, .072, .03, .15, .02, 0, '#8A5B35', 16)
        spot('pup:bowl', 0, .4, .3, 0, .85)
    plant(-1.0 - .95, -3.55, 0, .0001); plant(2.45, -3.62 + .05, 0, .0001)
    plant(-4.3, 3.55, 0, 1.15, IVORY, 'monstera'); solid(.4, .4, -4.3, 3.55, .5)
    pic(4.76, 1.6, .55, .62, .5, -pi / 2, 'hills'); pic(4.76, 1.72, -.15, .38, .46, -pi / 2, 'flower', MUST); pic(4.77, 1.2, -.12, .32, .28, -pi / 2, 'boat', TEAL)
    with at(-4.79, 0, -1.02, ry=pi / 2), surf('wood'): rb(.12, 1.5, .02, 0, .3, 0, IVORY, .004); [rb(.05 if i % 5 else .09, .008, .006, 0, .36 + i * .09, .02, TERRA if i % 5 == 0 else WALNUT, 0) for i in range(16)]
    spot('act:paint', -4.3, -.98, 1.2, pi / 2, .6)
    warm = lambda k=1: [('bulb', -2.64, .92, -3.66, 5 * k, WARM), ('bulb', 2.25, 1.28, 1.95, 16 * k, WARM), ('bulb', 3.45, H - .98, -1.55, 12 * k, WARM), ('bulb', -4.2, .98, 3.0, 5 * k, WARM), ('bulb', -3.72, 1.7, -3.4, 4 * k, WARM)]
    return dict(size=(W, D, H), decor=[], more=dict(track=track_at), day=[('sun', (-.38, .62, -.68), 9, (1, .88, .68)), *windows(holes, W, D, 34, (.86, .93, 1)), ('fill', 0, H - .25, 0, 6, 5, 1.6, (1, .93, .84)), *warm(.5)], night=[*windows(holes, W, D, 3.2, MOON), *warm(1.6), ('fill', 0, H - .25, 0, 6, 5, .35, (.8, .8, 1))])

def joinery(holes, W, D, c=IVORY, **kw):
    for k, L in holes.items():
        for a, y, w, h in L:
            x, z, ry = dict(back=(a, -D / 2, 0), left=(-W / 2, -a, pi / 2), right=(W / 2, a, -pi / 2), front=(-a, D / 2, pi))[k]; frame(x, y, z, w, h, ry, c, bars=(max(2, round(w / .6)), max(2, round(h / .7))), **kw)
def drapes(x, y, z, w, h, c, ry=0, pole=WALNUT):
    """A pair of tied curtains and their pole, round a window w wide whose top is at y."""
    with at(x, 0, z, ry=ry):
        q = .28 + w * .13; curtain(q, h, -w / 2 - .02, y, .13, c); curtain(q, h, w / 2 + .02, y, .13, c, tie='r')
        with surf('wood'): rod((-w / 2 - .35, y + .02, .13), (w / 2 + .35, y + .02, .13), .018, pole, 10); [sph(.04, s * (w / 2 + .35), y + .02, .13, pole) for s in (-1, 1)]
def ledger(x, z, ry, w, h, c, rows=3, shelves=None):
    """Open cubby shelving, w by h."""
    with at(x, 0, z, ry=ry):
        with surf('wood'): rb(w, h, .03, 0, 0, -.16, shade(c, .72), 0); [rb(.04, h, .34, s * (w / 2 - .02), 0, 0, c, .01) for s in (-1, 1)]; [rb(w - .04, .035, .33, 0, h * i / rows - (.035 if i == rows else 0), 0, c, .008) for i in range(rows + 1)]
        solid(w, .36, h=h)
def bunt(p, q, n=9, sag=.35, cols=(TERRA, MUST, TEAL, SAGE, ROSE)):
    with surf('linen', .8): kit.bunting(p, q, n, sag, cols)
def picture_row(items, z, ry=0):
    for x, y, w, h, a, f in items: pic(x, y, z, w, h, ry, a, f)
def poster(w, h, x, y, z, bg, ry=0):
    with surf('linen', 1.4): rb(w, h, .012, x, y, z, bg, .002, ry=ry)
def hanging_star(x, y, z, r=.16, drop=.6, c='#FFE1A0'): 
    with surf('metal'): rod((x, y, z), (x, y - drop, z), .004, '#5A4634', 4)
    poly(star_pts(), .05, x, y - drop - r, z, c, b=.012, s=r, mat='glow')

def class_():
    W, D, H = 11.0, 8.8, 3.3; holes = dict(left=[(-2.3, .95, 1.7, 1.6), (.35, .95, 1.7, 1.6), (3.0, .95, 1.3, 1.6)], right=[(2.6, 1.0, 1.6, 1.5)])
    shell(W, D, H, '#F0E3C8', holes, wains=SAGE, floor='#C49A66', door_c=TEAL, beams=3); joinery(holes, W, D)
    # ---- the board and the teacher's desk
    with at(-.6, 0, -D / 2):
        with surf('wood'): rb(4.3, .1, .06, 0, .98, .05, HONEY, .015); rb(4.3, .1, .06, 0, 2.42, .05, HONEY, .015); [rb(.1, 1.5, .06, s * 2.1, 1.0, .05, HONEY, .015) for s in (-1, 1)]; rb(3.9, .05, .12, 0, 1.03, .1, HONEY, .01)
        with surf('felt', 1.3): plane(4.15, 1.4, 0, 1.76, .045, '#2F5B50')
        with surf('felt', 2): text('Good morning, Champs!', .27, 0, 2.05, .05, '#F6F1E4', .004); [text(t, .14, -1.35 + i * 1.35, 1.72, .05, c, .004) for i, (t, c) in enumerate((('Read', '#F6D78E'), ('Make', '#F2B8B0'), ('Play', '#BFE0E8')))]
        with surf('linen', 2): [disc(.17, -1.35 + i * 1.35, 1.42, .053, c) for i, c in enumerate(('#F6D78E', '#F2B8B0', '#BFE0E8'))]; [poly(star_pts(), .003, -1.35, 1.42, .056, '#2F5B50', b=0, s=.09), poly(heart_pts(), .003, 0, 1.42, .056, '#2F5B50', b=0, s=.085), tri_([(.72, .7), (.72, .9), (.83, .8)], 1.7, .056, '#2F5B50')]
        with surf('gloss', 1.5): [cyl(.012, .012, .09, -1 + i * .22, 1.085, .12, c, 8, rz=pi / 2) for i, c in enumerate((IVORY, ROSE, MUST, SKY))]; rb(.16, .045, .06, 1.3, 1.08, .12, TERRA, .01)
        spot('go:class', 0, .75, 1.4, 0, 1.3, label='My Class')
    with at(2.75, 0, -3.35):
        with surf('oak', 1.2): rb(1.6, .05, .7, 0, .66, 0, HONEY, .015)
        with surf('wood', 1.1): rb(1.44, .56, .04, 0, .1, .28, WALNUT, .01); [rb(.4, .56, .56, s * .54, .08, 0, WALNUT, .015) for s in (-1, 1)]; [rb(.32, .15, .02, s * .54, .13 + i * .17, -.29, shade(WALNUT, 1.25), .008) for s in (-1, 1) for i in range(3)]
        bookstack(-.52, .71, .05, 4); bowl(.5, .71, .1, .1, TEAL); lamp_table(.62, .71, -.16, TERRA, s=.75)
        with surf('gloss', 1.4): globe(-.12, .71, -.05, .9)
        solid(1.6, .7, h=.72); spot('act:globe', -.12, .62, 1.0, 0, .8)
    with at(4.35, 0, -D / 2 + .22):
        ledger(0, 0, 0, 1.7, 1.95, HONEY, 5); [spines(-.32 + (i % 2) * .5, .035 + i * .39, 0, .95 - (i % 2) * .2, h=.29) for i in range(4)]; bookstack(.55, .035, 0, 3); basket(.55, 0, .14, .18, y=.82); trophy(.3, 1.6, 0, .6, MUST); trophy(.6, 1.6, 0, .5, '#C9CDD2'); plant(-.45, 0, 1.6, .45, TERRA, 'fern'); spot('go:trophies', 0, .7, 1.4, 0, .9, label='My trophies and certificates')
    # ---- desks for two
    n = 0
    for r in range(3):
        for c in range(3):
            x, z = -3.1 + c * 1.95, -1.55 + r * 1.35; col = (TEAL, TERRA, MUST, SAGE, NAVY, ROSE)[(r + c * 2) % 6]
            with at(x, 0, z):
                with surf('oak', 1.2): rb(1.15, .04, .48, 0, .52, 0, HONEY, .014)
                with surf('wood', 1.2): rb(1.05, .12, .36, 0, .4, -.03, shade(HONEY, .8), .01); [rod((sx * .5, 0, sz * .2), (sx * .47, .5, sz * .17), .02, col, 8) for sx in (-1, 1) for sz in (-1, 1)]
                with surf('linen', 1.8):
                    for sx in (-1, 1):
                        a = rnd(-.15, .15); rb(.24, .008, .18, sx * .28, .56, .02, IVORY, .002, ry=a); [rb(.15, .001, .005, sx * .28, .5685, -.03 + k * .03, '#A89B88', 0, ry=a) for k in range(4)]
                        if R.random() < .7: rod((sx * .42, .566, .1), (sx * .38 - .02, .566, -.04), .005, R.choice((TERRA, MUST, TEAL)), 6)
                if (r + c) % 2: bookstack(0, .56, -.1, 2)
                else: jar(0, .56, -.12, TEAL, .09, .035, TEAL); [rod((0, .6, -.12), (math.cos(i * 2) * .03, .74, -.12 + math.sin(i * 2) * .03), .0045, k, 5) for i, k in enumerate((TERRA, MUST, NAVY, SAGE))]
                solid(1.15, .46, h=.56)
            for sx in (-1, 1): woodchair(x + sx * .28, z + .44, 0, HONEY, None, .72, False); n += 1
            [spot('act:desk', x + sx * .28, z + .42, .33, pi, .75) for sx in (-1, 1)]; [solid(.3, .3, x + sx * .28, z + .46, .4) for sx in (-1, 1)]
    # ---- reading corner: a tent, cushions and a low shelf
    with at(4.15, 0, -.75):
        roundrug(0, 0, 1.25, [IVORY, TERRA, IVORY, '#E9A35B', IVORY])
        with surf('linen', 1.1):
            for i in range(5):
                a, b = pi * .62 + i * pi * 2 * .85 / 5, pi * .62 + (i + 1) * pi * 2 * .85 / 5; sheet(lambda u, v, a=a, b=b: (math.cos(a + (b - a) * u) * (.95 * (1 - v) + .05), 1.95 * v, math.sin(a + (b - a) * u) * (.95 * (1 - v) + .05) - .02 * math.sin(u * pi) * (1 - v)), 8, 10, (IVORY, '#F3D9B4')[i % 2], flip=True)
        with surf('wood'): [rod((math.cos(a) * 1.0, 0, math.sin(a) * 1.0), (-math.cos(a) * .13, 2.2, -math.sin(a) * .13), .018, WALNUT, 8) for a in [pi * .62 + i * pi * 2 * .85 / 5 for i in range(6)]]
        with surf('knit', 1.3): pillow(.6, .2, .6, .1, .12, -.2, MUST); pillow(.42, .16, .42, -.3, .22, -.45, TEAL, rx=1.1, ry=.4); pillow(.42, .16, .42, .42, .22, -.38, ROSE, rx=1.1, ry=-.6)
        bear(-.42, .03, .1, .6, .9); bookstack(.52, .03, .25, 3); fairy((-.55, 1.0, .72), (.6, 1.0, .62), 8, .1)
        [solid(.12, .9, math.cos(a) * .82, math.sin(a) * .82, 1.2, ry=-a) for a in (pi * 1.0, pi * 1.35, pi * 1.7, pi * 2.0)]; spot('go:reading', 0, .45, .8, 0, .85, label='My reading'); spot('act:sit', .1, -.1, .2, .3, .7)
    pouf(3.0, .4, TEAL, .26, .3); pouf(4.9, .75, MUST, .26, .3)
    # ---- art corner
    for i, (x, z, r, art) in enumerate(((3.1, 3.55, pi - .25, 'sun'), (4.15, 3.6, pi + .1, 'dog'))):
        with at(x, 0, z, ry=r):
            with surf('wood', 1.2): [rod((s * .34, 0, .16), (s * .08, 1.35, -.06), .017, HONEY, 8) for s in (-1, 1)]; rod((0, 0, -.42), (0, 1.3, -.06), .017, HONEY, 8); rb(.72, .03, .12, 0, .55, .12, HONEY, .008, rx=.1)
            with at(0, .86, .1, rx=-.16): pic(0, 0, 0, .62, .52, 0, art, IVORY)
            [jar(-.22 + k * .11, .58, .12, c, .06, .032, c) for k, c in enumerate((TERRA, MUST, TEAL, NAVY, SAGE))]; solid(.7, .4, h=1.3)
    spot('act:draw', 3.65, 2.95, 1.2, 0, 1.0)
    with surf('gloss', 1.2): [disc_flat(rnd(.03, .09), 3.4 + rnd(-.6, 1), 3.0 + rnd(-.4, .3), .004, c) for c in (TERRA, MUST, TEAL, ROSE, SAGE, NAVY)]
    # ---- science table: fish, a plant in a jar, magnets
    with at(5.02, 0, 1.75, ry=-pi / 2):
        ledger(0, 0, 0, 1.9, .72, HONEY, 2); [basket(-.62 + i * .62, .02, .17, .2, y=.04, c=(TERRA, '#C39A5F', TEAL)[i]) for i in range(3)]; spines(0, .4, 0, 1.6, h=.24)
        with at(-.42, .72, 0): fishtank(.85, .46, .32)
        plant(.42, 0, .7, .5, TEAL, 'trail'); jar(.72, .72, .02, '#BFD9A8', .2, .06); spot('act:fish', -.42, .55, 1, 0, .85)
    # ---- music and coats
    with at(-4.75, 0, 3.3, ry=pi / 2):
        with surf('wood', 1.2): [rb(.9, .03, .05, 0, .5, s * .13, WALNUT, .008) for s in (-1, 1)]; [rod((a * .4, 0, b * .15), (a * .4, .5, b * .12), .018, WALNUT, 8) for a in (-1, 1) for b in (-1, 1)]
        with surf('gloss', 1.5): [rb(.085, .018, .42 - i * .024, -.38 + i * .108, .53, 0, c, .006) for i, c in enumerate((TERRA, '#E9853F', MUST, SAGE, TEAL, SKY, NAVY, PLUM))]
        [(rod((-.1 + s * .06, .58, .1), (.12 + s * .1, .6, .28), .006, HONEY, 6), sph(.02, -.1 + s * .06, .58, .1, TERRA)) for s in (0, 1)]; solid(.95, .4, h=.55); spot('act:xylo', 0, .5, .8, 0, .8)
    with at(-2.7, 0, D / 2 - .04, ry=pi):
        with surf('wood'): rb(2.5, .14, .03, 0, 1.28, .0, HONEY, .01); rb(2.5, .3, .34, 0, 0, .16, HONEY, .015)
        for i in range(6):
            x = -1.05 + i * .42; c = (TERRA, TEAL, MUST, NAVY, SAGE, ROSE)[i]; rod((x, 1.33, 0), (x, 1.36, -.0 + .09), .012, WALNUT, 6)
            with surf('linen', 1.2): rb(.28, .34, .13, x, .88, .09, c, .05); rb(.2, .14, .05, x, .9, .17, shade(c, 1.15), .025); torus(.05, .012, x, 1.24, .07, shade(c, .8), 14, 5)
            [sph(.05, x + s * .055, .335, .2, shade(R.choice((TERRA, NAVY, TEAL)), 1), sx=.7, sy=.7, sz=1.6) for s in (-1, 1)]
        solid(2.5, .4, h=.35)
    # ---- walls
    with at(-3.95, 1.75, -D / 2 + .02): 
        poster(1.3, 1.1, 0, -.5, 0, '#CFE4EA'); [poly(b_, .012, x, y, .016, c, b=.002, s=s) for b_, x, y, c, s in ((blob(1), -.36, .1, SAGE, .2), (blob(2), .02, -.06, MUST, .24), (blob(3), .34, .16, TERRA, .23), (blob(4), .4, -.26, TEAL, .11), (blob(5), -.3, -.26, ROSE, .13))]
    with at(W / 2 - .02, 1.95, .75, ry=-pi / 2), surf('linen', 1.5): [ (rb(.3, .3, .01, -.62 + i * .42, -.15 + (i % 2) * .04, 0, c, .002, rz=(.06, -.05, .03, -.04)[i]), text('ABCD'[i], .22, -.62 + i * .42, -.07 + (i % 2) * .04, .008, IVORY, .004)) for i, c in enumerate((TERRA, TEAL, MUST, SAGE))]
    bunt((-W / 2 + .1, 3.05, -4.28), (W / 2 - .1, 3.05, -4.28), 22, .28); [pendant(x, H - .1, z, .55, c, .26) for x, z, c in ((-2.9, .2, TERRA), (.9, .2, TEAL))]
    [curtain(.4, 2.0, -W / 2 + .13, 2.72, z, MUST, ry=pi / 2, tie=False, folds=4) for z in (3.35, 1.0, -1.65, -3.9)]
    plant(-5.05, -3.95, 0, 1.2, TEAL, 'rubber'); solid(.4, .4, -5.05, -3.95, .5); plant(5.0, 4.0, 0, 1.1, MUST); solid(.4, .4, 5.0, 4.0, .5)
    runner(-.05, 3.35, 2.2, 1.2, SAGE, IVORY, bands=((-.3, MUST), (.3, MUST)))
    day = [('sun', (-.78, .5, -.2), 9, (1, .9, .72)), *windows(holes, W, D, 30, (.88, .94, 1)), ('fill', 0, H - .25, 0, 7, 5, 1.8, (1, .95, .88)), ('bulb', -2.9, H - .8, .2, 5, WARM), ('bulb', .9, H - .8, .2, 5, WARM)]
    return dict(size=(W, D, H), day=day, night=[*windows(holes, W, D, 3, MOON), ('bulb', -2.9, H - .82, .2, 20, WARM), ('bulb', .9, H - .82, .2, 20, WARM), ('bulb', 3.37, 1.3, -3.5, 5, WARM), ('bulb', 4.2, 1.1, -.6, 6, WARM), ('fill', 0, H - .25, 0, 7, 5, .3, (.8, .8, 1))])
def disc_flat(r, x, z, y, c): kit.emit([(x + r * (1 + .12 * math.sin(i * 1.7)) * math.cos(i * pi / 9), y, z + r * math.sin(i * pi / 9)) for i in range(18)], [list(range(18))[::-1]], c, T(), 'solid', False, 0)
def blob(s): return [((1 + .22 * math.sin(i * 1.3 + s * 2) + .16 * math.sin(i * 2.9 + s)) * math.cos(i * pi / 9), (1 + .2 * math.sin(i * 1.1 + s)) * math.sin(i * pi / 9)) for i in range(18)]
def fishtank(w, h, d):
    with surf('wood', 1.2): rb(w + .04, .04, d + .04, 0, 0, 0, WALNUT, .01); rb(w + .04, .05, d + .04, 0, h, 0, WALNUT, .015)
    plane(w, h - .04, 0, h / 2 + .02, -d / 2 + .01, ('#2C86A8', '#8FD3E6'), mat='glow', ny=3); [plane(d, h - .04, s * w / 2, h / 2 + .02, 0, ('#2C86A8', '#8FD3E6'), ry=-s * pi / 2, mat='glow', ny=3) for s in (-1, 1)]
    with surf('rug', 1.5): rb(w - .02, .06, d - .02, 0, .04, 0, '#E7CE9A', .02)
    with surf('leaf', 1.5): [lock_(x, z, hh, c) for x, z, hh, c in ((-.3, -.06, .3, '#4F9A50'), (-.24, .02, .22, '#6FB55A'), (.3, -.05, .27, '#4F9A50'), (.24, .05, .18, '#6FB55A'))]
    with surf('gloss', 1.6):
        for x, y, z, c, r in ((-.12, .24, .05, TERRA, 0), (.14, .32, -.03, MUST, pi), (.06, .15, .08, '#F2F2EC', 0)): sph(.035, x, y, z, c, sx=1.5, sz=.6); poly([(-.05, .032), (-.05, -.032), (.0, 0)], .012, x + (-.05 if r == 0 else .05), y, z, c, b=0, ry=r); sph(.007, x + (.035 if r == 0 else -.035), y + .01, z + .018, '#1D1512', sub=1)
def lock_(x, z, h, c): [leaf(Vector((x, .08, z)), i * 1.6, 1.35, h * (1 - .12 * i), .035, c) for i in range(4)]

def messages():
    W, D, H = 8.4, 7.0, 3.0; holes = dict(left=[(-1.1, 1.0, 1.2, 1.35), (2.0, 1.0, 1.2, 1.35)], right=[(1.6, 1.0, 1.4, 1.35)])
    shell(W, D, H, '#D9B98C', holes, wains='#7C4E30', skirt='#6B4027', floor='#9A6238', door_c=TEAL, beams=4, ceil='#EBD5B0'); joinery(holes, W, D, '#EFE0C4')
    # ---- stone fireplace with a real ledge
    with at(-1.9, 0, -D / 2):
        with surf('stone', 1.1):
            for j in range(11):
                x = -1.15 if j < 5 else -.85; e = -x; y = j * .27
                while x < e - .05:
                    w = min(rnd(.22, .44), e - x); w = w if e - x - w > .1 else e - x
                    if not (j < 4 and abs(x + w / 2) < .62): rb(w - .012, .258, (.62 if j < 5 else .46) + rnd(-.03, .03), x + w / 2, y, (.3 if j < 5 else .22), shade('#BFB2A0', rnd(.78, 1.12)), .045)
                    x += w
            rb(2.5, .09, .62, 0, 0, .75, '#A79A88', .03); rb(1.24, 1.1, .05, 0, 0, .06, '#3A2C26', 0)
            for s in (-1, 1): rb(.06, 1.08, .5, s * .62, 0, .3, '#54443A', .01)
        with surf('oak', 1.2): rb(2.6, .11, .75, 0, 1.36, .33, WALNUT, .025)
        with surf('bark', 1.3): [rod((-.36, .13 + i * .1, .3 + (i % 2) * .08), (.36, .13 + i * .1 + .03, .36 - (i % 2) * .08), .055, '#7A5232', 10) for i in range(3)]
        for i, (x, h, c) in enumerate(((-.2, .3, '#FF7A2A'), (-.06, .46, '#FFA53A'), (.1, .38, '#FF8A2E'), (.23, .26, '#FFC257'), (.02, .3, '#FFE08A'))): lathe([(.05, 0), (.085, h * .25), (.05, h * .65), (.004, h)], x, .24, .34 + .02 * (i % 2), c, 12, mat='glow')
        [candle(x, 1.47, .4, h, c) for x, h, c in ((-1.05, .16, IVORY), (-.92, .11, ROSE), (1.05, .17, IVORY))]; pic(0, 2.12, .46, .95, .7, 0, 'boat', MUST); [spines(.62, 1.47, .36, .42, h=.22)]; plant(-.62, .38, 1.46, .36, TEAL, 'trail')
        with surf('metal', 1.3): [rod((1.35, .02, .5 + i * .06), (1.32, .72, .44 + i * .06), .009, '#4A403A', 6) for i in range(3)]
        basket(-1.5, .55, .22, .3); 
        with surf('bark', 1.3): [rod((-1.66, .3 + i * .06, .5 + (i % 2) * .1), (-1.34, .34 + i * .06, .5 + (i % 2) * .1), .045, '#8A5F3A', 8) for i in range(3)]
        solid(2.4, 1.0, 0, .3); spot('act:fire', 0, 1.2, .8, 0, .9)
    runner(-1.9, -1.15, 2.7, 2.0, '#9C3B2E', '#E9CFA0', bands=((-.4, MUST), (-.32, NAVY), (.32, NAVY), (.4, MUST)))
    easychair(-2.95, -1.0, pi - .9 + .2, '#3E6B4B'); easychair(-.85, -1.05, pi + .75, MUST, 'cord'); roundtable(-1.9, -.55, .3, .42); mug(-1.98, .42, -.5, TERRA); mug(-1.78, .42, -.62, SKY); pouf(-1.9, -1.55, TERRA, .24, .26)
    # ---- the teacher's writing desk
    with at(1.35, 0, -D / 2 + .42):
        with surf('oak', 1.3): rb(1.75, .05, .72, 0, .64, 0, WALNUT, .015); rb(1.75, .3, .2, 0, .69, -.24, WALNUT, .012)
        with surf('wood', 1.2): [rb(.42, .54, .62, s * .62, .1, 0, shade(WALNUT, 1.15), .015) for s in (-1, 1)]; [rb(.34, .14, .02, s * .62, .14 + i * .165, .315, shade(WALNUT, 1.4), .008) for s in (-1, 1) for i in range(3)]
        with surf('metal'): [sph(.016, s * .62, .21 + i * .165, .335, MUST, sub=2) for s in (-1, 1) for i in range(3)]
        with surf('linen', 1.8): [rb(.26, .006, .18, -.1 + i * .02, .69 + i * .007, .12, c, .001, ry=-.1 + i * .13) for i, c in enumerate((IVORY, '#F3DDC0', IVORY))]; [envelope(.38 + (i % 3) * .06, .69 + i * .012, .14, c, i * .4) for i, c in enumerate((IVORY, '#F3C9BF', '#CFE0E8', IVORY))]
        rod((-.02, .72, .16), (.1, .73, .03), .006, NAVY, 6); jar(-.42, .69, .12, NAVY, .07, .035, MUST); lamp_table(-.66, .99, -.24, TEAL, s=.7); spines(.2, .99, -.22, .8, h=.23); solid(1.75, .72, h=1); spot('go:messages', 0, .7, 1.2, 0, 1.0, label='My messages')
    woodchair(1.35, -2.45, pi, HONEY, TEAL, .95)
    with at(1.35, 1.85, -D / 2 + .02):
        with surf('wood', 1.2): rb(1.8, .95, .025, 0, -.45, 0, WALNUT, .01)
        with surf('rug', 1.2): plane(1.68, .83, 0, .02, .028, '#C99A62')
        with surf('linen', 2): [ (rb(.3, .23, .004, x, y, .033, c, .001, rz=r), sph(.013, x, y + .2, .042, k, sub=2)) for x, y, c, r, k in ((-.6, .06, '#F6D78E', .07, TERRA), (-.2, .1, '#CFE0E8', -.05, NAVY), (.22, .05, IVORY, .04, TEAL), (.6, .1, '#F3C9BF', -.07, MUST), (-.45, -.34, IVORY, -.04, TEAL), (0, -.32, '#CFE0BE', .06, TERRA), (.46, -.34, '#F6D78E', .02, NAVY))]
    # ---- the letter wall
    with at(W / 2 - .2, 0, -1.55, ry=-pi / 2):
        with surf('wood'):
            rb(2.3, 1.85, .03, 0, .5, -.16, shade(HONEY, .6), 0); [rb(.035, 1.85, .34, -1.15 + i * .46, .5, 0, HONEY, .008) for i in range(6)]; [rb(2.34, .035, .34, 0, .5 + i * .37, 0, HONEY, .008) for i in range(6)]; rb(2.4, .07, .4, 0, 2.33, 0, WALNUT, .02); rb(2.34, .46, .36, 0, 0, 0, shade(HONEY, .85), .015); [rb(.7, .34, .02, -.76 + i * .76, .06, .185, HONEY, .01) for i in range(3)]
        for i in range(5):
            for j in range(5):
                k = (i * 3 + j * 2) % 5; x, y = -.92 + i * .46, .54 + j * .37
                for q in range((0, 2, 4, 1, 3)[k]): envelope(x + rnd(-.03, .03), y + q * .014, .0, R.choice((IVORY, '#F3C9BF', '#CFE0E8', '#F6D78E', '#CFE0BE')), rnd(-.2, .2), 1.2)
                if k == 0 and (i + j) % 2: basket(x, 0, .13, .16, y=y)
        solid(2.4, .42); spot('go:alerts', 0, .75, 1.3, 0, 1.0, label='My news')
    # ---- post box, cocoa bar, jigsaw, guitar
    with at(3.6, 0, 2.75):
        with surf('gloss', 1.1): lathe([(.25, 0), (.25, .06), (.22, .09), (.22, 1.02), (.26, 1.06), (.26, 1.13), (.2, 1.27), (0, 1.34)], c='#C93F31', seg=32); 
        with at(0, 0, 0, ry=-pi * .75): rb(.26, .035, .03, 0, .9, .205, '#2A1A16', .008); rb(.32, .11, .02, 0, .62, .215, IVORY, .01); text('POST', .09, 0, .675, .232, '#C93F31', .004)
        solid(.5, .5, h=1.3); spot('act:post', -.35, -.35, 1, 0, .9)
    with at(-W / 2 + .32, 0, .45, ry=pi / 2):
        with surf('wood'): rb(1.5, .66, .52, 0, .06, 0, TEAL, .015); [rb(.44, .52, .02, -.48 + i * .48, .13, .27, shade(TEAL, 1.12), .012) for i in range(3)]
        with surf('oak', 1.3): rb(1.6, .045, .6, 0, .72, 0, HONEY, .015)
        with surf('gloss', 1.5): lathe([(.1, 0), (.13, .03), (.125, .13), (.07, .18), (.02, .19)], -.48, .765, -.05, MUST, 22); torus(.085, .01, -.48, .95, -.05, WALNUT, 16, 6, arc=.5); rod((-.38, .83, -.05), (-.29, .92, -.05), .014, MUST, 8)
        [mug(-.12 + i * .16, .765, .06, c, '#5B3420') for i, c in enumerate((TERRA, IVORY, NAVY))]; jar(.45, .765, -.1, '#8A5A32', .17); jar(.6, .765, -.1, '#F6EEDC', .13); shelf(0, 1.5, -.3, 1.4); [jar(-.55 + i * .2, 1.535, -.18, c, .13 + .03 * (i % 2)) for i, c in enumerate((TERRA, MUST, SAGE, IVORY, ROSE, SKY))]; solid(1.5, .55, h=.8); spot('act:cocoa', 0, .7, 1.2, 0, .9)
    with surf('gloss', 1.3): guitar(.02, .0, -D / 2 + .14 + .5, 0, -.16, '#C97F3A') if False else guitar(-3.75, 0, -D / 2 + .35, .5, -.16, '#C97F3A')
    solid(.4, .4, -3.75, -3.1, 1); spot('act:guitar', -3.45, -2.75, 1, 0, .8)
    roundtable(1.5, 1.35, .58, .56, WALNUT); [woodchair(1.5 + math.cos(a) * .85, 1.35 + math.sin(a) * .85, -a - pi / 2, HONEY, c, .8) for a, c in ((.4, SAGE), (2.5, TERRA), (4.6, MUST))]
    with surf('linen', 1.6): [rb(.1, .012, .1, 1.24 + (i % 5) * .105, .56, 1.12 + (i // 5) * .105, c, .003, ry=0 if i < 17 else rnd(-.5, .5)) for i, c in enumerate([R.choice((SKY, SAGE, MUST, TERRA, IVORY)) for _ in range(21)])]
    spot('go:arena/jigsaw', 1.5, 1.9, .9, 0, 1.1, label='Do a jigsaw')
    pendant(1.5, H - .12, 1.35, .75, TEAL, .28); pendant(-1.9, H - .12, .9, .5, TERRA, .24)
    [curtain(.38, 1.75, -W / 2 + .13, 2.55, z, '#A9482F', ry=pi / 2, tie=False, folds=4) for z in (1.85, .35, -1.25, -2.75)]; drapes(W / 2, 2.55, 1.6, 1.4, 1.75, '#A9482F', -pi / 2)
    pic(-2.2, 1.75, D / 2 - .01, .8, .6, pi, 'hills', MUST); pic(-3.05, 1.6, D / 2 - .01, .42, .5, pi, 'flower', WALNUT); pic(2.1, 1.75, D / 2 - .01, .7, .55, pi, 'sun', WALNUT)
    with at(-2.6, 0, D / 2 - .28, ry=pi): couch(0, 0, 0, '#A5623C', 1.7, 2, 'leather', '#EAD9BC', (TEAL, MUST))
    plant(3.75, -3.0, 0, 1.15, TERRA, 'rubber'); solid(.4, .4, 3.75, -3.0, .5); plant(-3.75, 2.0, 0, 1.0, TEAL); solid(.4, .4, -3.75, 2.0, .5)
    prop('crt', 3.7, 0, .9, -pi / 2 - .2, h=.42, k=0) if False else None
    fire = ('bulb', -1.9, .5, -2.95, 24, (1, .5, .2))
    return dict(size=(W, D, H), day=[('sun', (-.8, .45, .15), 8, (1, .84, .62)), *windows(holes, W, D, 30, (.88, .93, 1)), ('fill', 0, H - .2, 0, 5, 4, 1.7, (1, .9, .78)), fire, ('bulb', .69, 1.45, -3.35, 4, WARM), ('bulb', 1.5, 1.85, 1.35, 6, WARM)], night=[*windows(holes, W, D, 2.6, MOON), ('bulb', -1.9, .5, -2.95, 40, (1, .5, .2)), ('bulb', .69, 1.45, -3.35, 7, WARM), ('bulb', 1.5, 1.82, 1.35, 14, WARM), ('bulb', -1.9, 2.05, .9, 8, WARM), ('fill', 0, H - .2, 0, 5, 4, .25, (.8, .75, 1))])
def candle(x, y, z, h=.14, c=IVORY):
    with surf('gloss', 1.4): cyl(.05, .055, .012, x, y, z, MUST, 18); cyl(.024, .023, h, x, y + .01, z, c, 14, b=.004)
    sph(.013, x, y + h + .03, z, '#FFD27A', sy=1.9, sub=2, mat='glow')
def envelope(x, y, z, c, ry=0, s=1):
    with at(x, y, z, ry=ry, s=s), surf('linen', 1.8): rb(.2, .009, .13, 0, 0, 0, c, .002); kit.emit([(-.1, .0095, -.065), (.1, .0095, -.065), (0, .0105, .012)], [[0, 2, 1]], shade(c, .86), T(), 'solid', False, 0); sph(.013, 0, .011, .005, '#C93F31', sy=.35, sub=2)

def ears():
    W, D, H = 8.6, 7.8, 3.2; holes = dict(back=[(0, .55, 3.4, 2.1)], left=[(-1.6, .9, 1.3, 1.6), (1.6, .9, 1.3, 1.6)], right=[(1.5, .9, 1.3, 1.6)])
    shell(W, D, H, '#C9D8C2', holes, floor='#CDA878', skirt='#EFE8D6', ceil='#F4F1E4', beams=3, door_c=SAGE); joinery(holes, W, D, '#F6F1E2', view='garden')
    with surf('wood'): [rb(.16, H, .14, s * 1.85, 0, -D / 2 + .08, '#E9DEC4', .03) for s in (-1, 1)]
    # ---- the tree that grows indoors
    with at(2.55, 0, -2.35):
        with surf('bark', 1.1):
            tr = [Vector(p) for p in ((0, 0, 0), (.05, .5, .02), (-.03, 1.05, .05), (.06, 1.6, 0), (.0, 2.1, .04))]; [rod(a, b, .2 - i * .03, '#8A6242', 14, r2=.17 - i * .03) for i, (a, b) in enumerate(zip(tr, tr[1:]))]; [rod((0, .1, 0), (math.cos(a) * .42, -.02, math.sin(a) * .42), .1, '#8A6242', 9, r2=.03) for a in (0, 1.3, 2.4, 3.7, 5)]
            br = [((.02, 1.45, .02), (-.75, 2.25, .35)), ((.03, 1.6, 0), (.7, 2.4, .3)), ((0, 1.8, 0), (-.25, 2.65, -.4)), ((0, 1.5, 0), (.2, 2.2, .8))]; [rod(a, b, .075, '#8A6242', 9, r2=.03) for a, b in br]
        with surf('leaf', 1.0):
            for c in [Vector(b) for _, b in br] + [Vector((0, 2.5, .1))]:
                for i in range(46): d = Vector((R.gauss(0, 1), R.gauss(0, .7), R.gauss(0, 1))).normalized() * rnd(.25, .52); leaf(c + d, rnd(0, 6.28), rnd(-.4, .7), rnd(.13, .2), .085, shade(R.choice(('#6E9E54', '#87B566', '#5A8A4A', '#A3C878')), rnd(.9, 1.1)))
        [hanging_star(x, y, z, .06, d) for x, y, z, d in ((-.7, 2.2, .4, .45), (-.35, 2.4, .6, .75), (.45, 2.3, .7, .5), (.72, 2.3, .2, .8), (.1, 2.2, .9, 1.0))]
        with surf('rug', 1.1): torus(.62, .09, 0, .06, 0, '#A98D62', 34, 9, rx=pi / 2); disc_flat(.6, 0, 0, .03, '#6E9A55')
        [plant(math.cos(a) * .42, math.sin(a) * .42, -.2, .5, SAGE, 'fern') for a in (.4, 1.6, 2.8)]; solid(1.1, 1.1, h=3)
    # ---- a soft circle to sit in
    roundrug(-.35, -.35, 1.75, ['#E8DFC8', '#B9CBB0', '#E8DFC8', '#D7C3A3', '#E8DFC8', '#B9CBB0'])
    for i, c in enumerate((TEAL, ROSE, MUST, SAGE, SKY, PLUM)):
        a = pi * .75 + i * pi * 1.5 / 5; x, z = -.35 + math.cos(a) * 1.25, -.35 - math.sin(a) * 1.25 * -1
        with surf(('velvet', 'knit')[i % 2], 1.3): pillow(.62, .22, .62, x, .13, z, c, ry=-a, pinch=.4)
        spot('act:sit', x, z, .2, math.atan2(-.35 - x, -.35 - z), .7)
    with at(-.35, 0, -.35):  # the breathing lantern
        with surf('wood', 1.3): cyl(.24, .26, .05, 0, .02, 0, HONEY, 28, b=.015)
        sph(.13, 0, .24, 0, '#FFE7B8', sub=3, sy=1.05, mat='glow')
        with surf('linen', 1.4): [leafpetal(a, .27) for a in [i * pi / 4 for i in range(8)]]
        solid(.45, .45, h=.35); spot('act:breathe', 0, .1, .6, 0, 1.0)
    # ---- talk nook: two chairs, a little table, tissues and water
    with at(-3.05, 0, -2.55): easychair(-.35, 0, .55, SAGE, 'velvet'); easychair(1.05, -.2, -.35, '#D7A98C', 'velvet'); roundtable(.38, -.55, .27, .46); 
    with at(-2.67, .46, -3.1):
        lamp_table(-.07, 0, -.06, IVORY, s=.72)
        with surf('gloss', 1.5): cyl(.035, .03, .11, .14, 0, .06, SKY, 14); rb(.13, .08, .1, .08, 0, .17, ROSE, .015)
        with surf('linen', 1.8): sheet(lambda u, v: (.08 + (u - .5) * .07 * (1 - v * .4), .08 + v * .07, .17 + .02 * math.sin(u * 7)), 6, 4, IVORY)
    spot('go:talk', -2.6, -1.85, .9, 0, 1.0, label='Talk to someone')
    # ---- journal desk under the window
    with at(-W / 2 + .4, 0, 1.6, ry=pi / 2):
        table(0, 0, 1.25, .58, .62, '#E3CFA4', '#C39A6B'); bookstack(-.42, .62, -.1, 3); jar(.45, .62, -.12, SAGE, .09, .035); [rod((.45, .66, -.12), (.45 + math.cos(i * 2) * .035, .8, -.12 + math.sin(i * 2) * .03), .0045, c, 5) for i, c in enumerate((TEAL, ROSE, MUST))]
        with surf('linen', 1.8): [sheet(lambda u, v, s=s: (s * (.004 + u * .15), .64 + .02 * math.sin(u * pi * .9) ** .8 * (1 - u * .4), -.05 + v * .22), 6, 2, '#FBF5E6', flip=s > 0) for s in (-1, 1)]; rb(.33, .015, .24, 0, .62, .06, TEAL, .004)
        spot('go:journal', 0, .6, .9, 0, .9, label='Write how I feel')
    pouf(-3.2, 1.6, ROSE, .27, .38)
    # ---- hanging chair
    with at(2.75, 0, 1.2, ry=-pi / 2 - .5):
        with surf('metal'): rod((0, H - .1, 0), (0, 1.95, 0), .012, '#6B5A48', 6)
        with surf('rug', 1.1):
            for i in range(9): a = -1.9 + i * 3.8 / 8; tube([(math.sin(a) * .62 * math.sin(q), 1.2 + .78 * math.cos(q), -.62 * math.cos(a) * math.sin(q)) for q in np.linspace(.05, 2.5, 12)], .014, '#C9A06A', 6)
            for y in (1.75, 1.45, 1.15, .85): r = .62 * math.sin(math.acos(max(-1, min(1, (y - 1.2) / .78)))); tube([(math.sin(a) * r, y, -math.cos(a) * r) for a in np.linspace(-1.9, 1.9, 18)], .011, '#C9A06A', 6)
            lathe([(0, .5), (.3, .52), (.42, .6)], c='#C9A06A', seg=26)
        with surf('velvet', 1.3): pillow(.78, .24, .74, 0, .68, .02, TEAL, pinch=.3)
        with surf('knit', 1.3): pillow(.4, .16, .4, .12, .95, -.34, IVORY, rx=1.25)
        solid(.8, .8, h=.8); spot('act:sit', 0, .06, .76, 0, 1.1)
    with at(1.05, 0, 2.95, ry=pi):  # chimes
        with surf('wood', 1.2): rod((-.55, 1.5, 0), (.55, 1.5, 0), .03, HONEY, 10); [rod((s * .5, 0, s2 * .2), (s * .5, 1.5, 0), .02, HONEY, 8) for s in (-1, 1) for s2 in (-1, 1)]
        with surf('metal', 1.4): [cyl(.022, .022, .85 - i * .075, -.38 + i * .108, .5 + i * .075, 0, '#D8C48A', 12) for i in range(8)]
        solid(1.1, .35, h=1.5); spot('act:xylo', 0, .55, 1.2, 0, .85, label='Play the chimes')
    [curtain(.42, 2.2, -W / 2 + .13, 2.7, z, '#F3ECDA', ry=pi / 2, tie=False, folds=4) for z in (2.45, .75, -.75, -2.45)]; curtain(.6, 2.55, -1.62, 2.85, -D / 2 + .16, '#F3ECDA', folds=5); curtain(.6, 2.55, 1.62, 2.85, -D / 2 + .16, '#F3ECDA', folds=5, tie='r')
    ledger(3.7 + .35, -.35, -pi / 2, 1.3, .9, '#E3CFA4', 2); 
    with at(4.05, 0, -.35, ry=-pi / 2): spines(0, .04, 0, 1.0, h=.28, cols=(SAGE, SKY, ROSE, MUST, '#D8CDB4')); bear(-.35, .49, 0, .1, .8, '#C9A27A', SAGE); basket(.3, 0, .16, .24, y=.48); plant(.0, 0, .87, .5, IVORY, 'trail')
    with at(W / 2 - .02, 2.0, -.35, ry=-pi / 2), surf('linen', 1.4): text('You matter', .26, 0, 0, 0, '#6E8A66', .01)
    [plant(x, z, 0, s, c, k) for x, z, s, c, k in ((-3.9, -3.5, 1.2, IVORY, 'rubber'), (3.85, 3.4, 1.15, TEAL, 'monstera'), (-3.9, 3.4, 1.05, TERRA, 'fern'), (-1.55, -3.6, .7, SAGE, 'fern'), (1.2, -3.62, .7, SKY, 'fern'))]; [solid(.4, .4, x, z, .5) for x, z in ((-3.9, -3.5), (3.85, 3.4), (-3.9, 3.4))]
    pic(-2.4, 1.7, D / 2 - .01, .7, .55, pi, 'hills', '#D7B98C'); pic(2.6, 1.7, D / 2 - .01, .6, .5, pi, 'heart', '#D7B98C'); fairy((-W / 2 + .1, 2.9, 3.7), (W / 2 - .1, 2.9, 3.7), 26, .25)
    return dict(size=(W, D, H), day=[('sun', (-.42, .6, -.68), 8, (1, .9, .72)), *windows(holes, W, D, 26, (.9, .96, 1)), ('fill', 0, H - .2, 0, 5, 4, 1.7, (1, .96, .88)), ('bulb', -.35, .5, -.35, 3, WARM)], night=[*windows(holes, W, D, 3, MOON), ('bulb', -.35, .62, -.35, 12, WARM), ('bulb', -2.74, .85, -3.14, 7, WARM), ('bulb', 2.3, 1.7, -1.7, 9, WARM), ('bulb', 0, 2.5, 3.4, 5, WARM), ('fill', 0, H - .2, 0, 5, 4, .3, (.8, .8, 1))])
def leafpetal(a, l):
    sheet(lambda u, v: (math.cos(a) * (.1 + l * v) - math.sin(a) * (u - .5) * .17 * math.sin(pi * min(1, v * .9 + .1)), .08 + .16 * v * v, math.sin(a) * (.1 + l * v) + math.cos(a) * (u - .5) * .17 * math.sin(pi * min(1, v * .9 + .1))), 5, 6, (ROSE, '#F0C6C2')[round(a / (pi / 4)) % 2])

def game():
    W, D, H = 11.4, 9.4, 3.7; NIGHT, NEONP, NEONB, NEONY = '#2B2A5E', '#FF6FB5', '#69DDFF', '#FFD257'
    shell(W, D, H, '#39387A', {}, floor='#3A3F78', skirt='#E3A33B', ceil='#23224C', beams=0, door_c=TERRA, floor_kind='tiles', tile=('#3E4286', '#555AA6'))
    with surf('velvet'): [rb(.12, H, .06, x, 0, -D / 2 + .03, '#2B2A5E', .02) for x in np.linspace(-W / 2 + .3, W / 2 - .3, 9)]
    # ---- cabinets, three a side, each with its own screen
    for i, (nm, gid, lb, c) in enumerate((('SCRAMBLE', 'scramble', 'Word Scramble', TEAL), ('MEMORY', 'memory', 'Memory Match', TERRA), ('WHO AM I?', 'whoami', 'Who Am I?', PLUM), ('WORD HUNT', 'wordsearch', 'Word Search', '#4F8A55'), ('JIGSAW', 'jigsaw', 'Jigsaw', MUST), ('CATCH', 'catch', 'Catch', '#3E7FB8'))):
        s = -1 if i < 3 else 1; z = -2.95 + (i % 3) * 1.35; arcade(s * (W / 2 - .45), z, -s * pi / 2, c, nm, i); spot('go:arena/' + gid, s * (W / 2 - 1.15), z, 1.4, 0, .75, label=lb)
    # ---- quiz stage
    with at(0, 0, -D / 2 + 1.25):
        with surf('velvet'): cyl(2.1, 2.1, .2, 0, 0, 0, '#5A3E86', 52, b=.04)
        torus(2.1, .03, 0, .19, 0, NEONY, 60, 7, rx=pi / 2, mat='glow'); solid(3.9, 2.4, 0, 0, .2); solid(2.8, 3.8, 0, 0, .2)
        for x, c in ((-1.05, TEAL), (0, MUST), (1.05, TERRA)):
            with surf('gloss'): rb(.6, .78, .4, x, .2, .35, c, .06); rb(.68, .06, .46, x, .98, .35, IVORY, .02); cyl(.075, .07, .05, x, 1.04, .35, '#D8432F', 22, b=.012); 
            poly(star_pts(), .025, x, .62, .56, NEONY, b=.004, s=.13, mat='glow')
        solid(2.8, .45, 0, .35, 1.05)
        with surf('wood'): rb(3.1, 1.45, .1, 0, 1.55, -1.12, '#1E1D40', .05)
        plane(2.9, 1.25, 0, 2.27, -1.06, ('#3D56C8', '#6C8BFF'), mat='glow', ny=3); [poly(star_pts(), .012, x, y, -1.05, '#FFFFFF', b=0, s=s, mat='glow') for x, y, s in ((-1.2, 2.65, .07), (1.25, 2.6, .09), (-1.1, 1.85, .06), (1.15, 1.9, .05))]; text('CHAMP QUIZ', .32, 0, 2.36, -1.045, '#FFE9A6', .012, mat='glow'); text('Ready?', .22, 0, 1.98, -1.045, '#FFFFFF', .012, mat='glow')
        [bulbs((-1.55 * s, 1.55, -1.05), (-1.55 * s, 3.0, -1.05), 8) for s in (-1, 1)]; bulbs((-1.55, 3.0, -1.05), (1.55, 3.0, -1.05), 16)
        [curtain(.95, 2.95, s * 2.15, 3.3, -1.0, '#A8323A', tie=True if s < 0 else 'r', folds=6) for s in (-1, 1)]; spot('go:road', 0, 1.35, 1.4, 0, 1.2, label='Champ Road quiz')
    text('PLAY TOGETHER', .5, 0, 3.02, -D / 2 + .1, NEONP, .04, mat='glow') if False else None
    for s, t, c in ((-1, 'PLAY', NEONP), (1, 'SHARE', NEONB)): text(t, .52, s * 4.05, 2.55, -D / 2 + .1, c, .04, mat='glow'); [torus(.75, .02, s * 4.05, 2.72, -D / 2 + .08, NEONY, 40, 6, mat='glow')]
    # ---- air hockey
    with at(-1.75, 0, .75):
        with surf('gloss'): rb(1.2, .26, 2.1, 0, .44, 0, TERRA, .06); [rb(.09, .12, 2.1, s * .56, .64, 0, NAVY, .03) for s in (-1, 1)]; [rb(1.2, .12, .09, 0, .64, s * 1.01, NAVY, .03) for s in (-1, 1)]; rb(1.04, .015, 1.94, 0, .695, 0, '#E9F2F4', .003); [cyl(.07, .1, .46, a * .42, 0, b * .82, NAVY, 16) for a in (-1, 1) for b in (-1, 1)]
        with surf('linen', 1.4): rb(1.04, .002, .03, 0, .71, 0, TERRA, 0); torus(.2, .01, 0, .711, 0, TEAL, 40, 4, rx=pi / 2); [rb(.36, .003, .05, 0, .711, s * .93, '#1C1B34', 0) for s in (-1, 1)]
        solid(1.2, 2.1, h=.75); spot('act:hockey', 0, 1.38, .9, 0, .9, board=[-1.75, .72, .75, .98, 1.84])
    pendant(-1.75, H, .75, .95, TERRA, .3)
    # ---- basketball hoop
    with at(3.35, 0, D / 2 - .5, ry=pi):
        with surf('wood'): rb(1.5, .5, 1.6, 0, 0, .85, HONEY, .03); [rb(.07, 2.5, .07, s * .75, 0, .05, '#4A4390', .02) for s in (-1, 1)]; rb(1.3, .85, .05, 0, 1.75, .05, IVORY, .02)
        with surf('linen', 1.4): [rb(.44, .02, .004, 0, y, .08, TERRA, 0) for y in (1.9, 2.2)]; [rb(.02, .32, .004, s * .22, 1.9, .08, TERRA, 0) for s in (-1, 1)]
        with surf('metal'): torus(.2, .016, 0, 1.9, .3, TERRA, 30, 8, rx=pi / 2)
        with surf('linen'): [rod((math.cos(a) * .2, 1.89, .3 + math.sin(a) * .2), (math.cos(a + .35) * .11, 1.56, .3 + math.sin(a + .35) * .11), .006, IVORY, 4) for a in [i * pi / 7 for i in range(14)]]
        [ball3(-.45 + i * .42, .62, .5 + (i % 2) * .4) for i in range(3)]; solid(1.5, 1.7, 0, .8, .95); spot('act:hoop', 0, 2.1, 1.3, 0, 1.0, hoop=[3.35, 1.9, D / 2 - .8])
    # ---- snack bar
    with at(-4.35, 0, 3.55, ry=pi * .75):
        with surf('gloss'): rb(2.3, .82, .55, 0, .04, 0, TERRA, .05); [rb(.2, .7, .02, -1.0 + i * .4, .09, .285, IVORY, .01) for i in range(6)]
        with surf('oak', 1.2): rb(2.45, .06, .7, 0, .86, 0, HONEY, .02)
        with surf('gloss', 1.2): rb(.5, .72, .4, -.72, .92, -.04, '#C93F31', .03); rb(.56, .08, .46, -.72, 1.64, -.04, MUST, .03)
        plane(.4, .42, -.72, 1.32, .165, '#FFEBB5', mat='glow'); 
        with surf('gloss', 1.6): [sph(.035, -.88 + rnd(0, .32), 1.13 + rnd(0, .16), .16, '#FFF6D8', sub=1, noise=.08, seed=i) for i in range(26)]; [(lathe([(.045, 0), (.06, .14)], .0 + i * .19, .92, .12, c, 14), [sph(.024, i * .19 + rnd(-.04, .04), 1.07 + rnd(0, .03), .12 + rnd(-.04, .04), '#FFF6D8', sub=1) for _ in range(7)]) for i, c in enumerate((TERRA, SKY, MUST))]; [(cyl(.042, .034, .15, .65 + i * .17, .92, -.05, c, 14), cyl(.004, .004, .1, .65 + i * .17, 1.06, -.05, TERRA, 5, rx=.2)) for i, c in enumerate((ROSE, SKY, SAGE))]
        for i in range(3):
            with surf('metal'): cyl(.16, .15, .02, -.75 + i * .75, 0, .82, MUST, 24); cyl(.022, .022, .5, -.75 + i * .75, .02, .82, '#C9CDD2', 10)
            with surf('leather', 1.3): cyl(.17, .17, .09, -.75 + i * .75, .5, .82, (TEAL, MUST, ROSE)[i], 26, b=.035)
            solid(.3, .3, -.75 + i * .75, .82, .55)
        with surf('linen'): [sheet(lambda u, v, i=i: (-1.2 + (i + u) * .3, 2.35 - .22 * v - .05 * math.sin(u * pi) * v, .05 + .75 * v), 4, 6, (TERRA, IVORY)[i % 2]) for i in range(8)]
        with surf('wood'): [rod((s * 1.15, .9, -.2), (s * 1.15, 2.35, .05), .025, HONEY, 9) for s in (-1, 1)]
        solid(2.4, .6, h=1); spot('act:popcorn', -.3, .5, 1.2, 0, 1.1)
    # ---- prize shelf
    with at(W / 2 - .3, 0, 1.65, ry=-pi / 2):
        with surf('gloss'): rb(2.2, .8, .5, 0, 0, .25, '#4A4390', .04); rb(2.3, .05, .58, 0, .8, .25, MUST, .02); [rb(.46, .62, .03, -.75 + i * .5, .1, .5, c, .015) for i, c in enumerate((TERRA, TEAL, '#4F8A55', PLUM))]
        [poly(star_pts(), .02, -.75 + i * .5, .42, .53, NEONY, b=.004, s=.11, mat='glow') for i in range(4)]
        for j in range(3): shelf(0, 1.35 + j * .52, -.27, 2.2, c=HONEY, d=.3)
        [bear(-.85 + i * .57, 1.385, -.1, 0, .72, c, b) for i, (c, b) in enumerate((('#B77A45', TERRA), ('#E5C9A0', TEAL), ('#8A6C5A', MUST), ('#D7B3A5', PLUM)))]; prop('robot', -.75, 1.905, -.1, 0, h=.34, mat='gloss'); prop('penguin', -.2, 1.905, -.1, 0, h=.34, mat='gloss'); prop('duck', .3, 1.905, -.1, 0, h=.26, mat='gloss'); prop('train', .8, 1.905, -.1, .7, h=.2, mat='gloss'); [trophy(-.75 + i * .5, 2.425, -.1, .55, (MUST, '#C9CDD2')[i % 2]) for i in range(4)]
        solid(2.3, .8, 0, .15); spot('go:collection', 0, 1.0, 1.3, 0, 1.0, label='My cards')
    # ---- lounge
    roundrug(1.35, 1.7, 1.35, [NEONP, '#2B2A5E', '#4FB8D8', '#2B2A5E', MUST])
    for x, z, c, r in ((.75, 1.25, TERRA, .6), (2.0, 1.35, MUST, -.7), (1.4, 2.45, TEAL, pi)): beanie(x, z, c, r)
    [strip((x, H - .06, -D / 2 + .3), (x, H - .06, D / 2 - .3), c) for x, c in ((-3.6, NEONP), (-1.2, NEONB), (1.2, NEONY), (3.6, '#8BE8B0'))]; [hanging_star(x, H, z, .2, d, c) for x, z, d, c in ((1.0, 1.3, .5, NEONY), (1.7, 2.1, .85, NEONP), (.5, 2.3, .7, NEONB), (-3.4, 1.9, .5, NEONY))]
    bulbs((-W / 2 + .06, 2.95, -D / 2 + .5), (-W / 2 + .06, 2.95, D / 2 - .5), 34, .06); bulbs((W / 2 - .06, 2.95, -D / 2 + .5), (W / 2 - .06, 2.95, D / 2 - .5), 34, .06)
    L = [('fill', 0, H - .2, .3, 8, 6, 2.2, (.86, .84, 1)), ('bulb', -3.6, H - .3, -2, 14, (1, .45, .75)), ('bulb', 3.6, H - .3, -2, 14, (.45, .85, 1)), ('bulb', -1.75, H - 1.2, .75, 16, WARM), ('bulb', 0, 2.6, -2.4, 16, (.8, .85, 1)), ('bulb', -3.6, 2.0, 2.6, 13, WARM), ('bulb', 1.4, 2.4, 1.8, 12, WARM), ('bulb', 4.6, 1.9, 1.6, 9, WARM), *[('bulb', s * (W / 2 - 1.0), 1.25, -2.95 + i * 1.35, 3.2, c) for s, cs in ((-1, ((.4, .9, .9), (1, .5, .35), (.75, .5, 1))), (1, ((.5, 1, .6), (1, .8, .4), (.45, .75, 1)))) for i, c in enumerate(cs)]]
    return dict(size=(W, D, H), day=L, night=[(l[0], *l[1:-2], l[-2] * (.25 if l[0] == 'fill' else 1), l[-1]) for l in L], bright=.5)
def strip(p, q, c): rod(p, q, .022, c, 8, 'glow')
def bulbs(p, q, n, sag=0):
    p, q = Vector(p), Vector(q)
    for i in range(n): t = i / (n - 1); m = p.lerp(q, t); sph(.032, m.x, m.y - sag * math.sin(t * pi * 5) ** 2, m.z, ('#FFE3A0', '#FFC36A')[i % 2], sub=1, mat='glow')
def ball3(x, y, z, r=.115):
    with surf('leather', 1.4): sph(r, x, y, z, '#D9742F', sub=3); [torus(r * 1.002, .004, x, y, z, '#2A1A16', 26, 4, rx=a, ry=b) for a, b in ((0, 0), (0, pi / 2), (pi / 2, 0))]
def beanie(x, z, c, ry=0):
    with at(x, 0, z, ry=ry):
        with surf('cord', 1.3): lathe([(0, 0), (.36, .02), (.44, .14), (.4, .3), (.26, .42), (.1, .5), (0, .52)], c=c, seg=30, rx=-.12); sph(.3, 0, .36, .1, shade(c, 1.07), sy=.34, sub=3)
        solid(.75, .75, h=.42); spot('act:sit', 0, .1, .36, 0, 1.0)
def arcade(x, z, ry, c, name, k):
    """A full-size cabinet with a curved side, a lit marquee, a stick and buttons."""
    with at(x, 0, z, ry=ry):
        side = [(-.36, 0), (.34, 0), (.34, .72), (.42, .8), (.42, .9), (.2, .98), (.08, 1.5), (.24, 1.62), (.24, 1.95), (-.36, 1.95)]
        with surf('gloss', 1.1): [poly(side, .05, s * .38, 0, 0, shade(c, .9), b=.012, ry=-pi / 2) for s in (-1, 1)]; rb(.72, .74, .6, 0, .02, 0, shade(c, .7), .01); rb(.72, 1.0, .3, 0, .9, -.2, '#23224C', .01); rb(.72, .06, .5, 0, 1.9, -.06, shade(c, .8), .01)
        with surf('metal'): rb(.5, .34, .02, 0, .2, .31, '#4A4466', .01); rb(.09, .06, .02, .1, .4, .325, MUST, .005)
        with at(0, .87, .28, rx=.2):
            with surf('gloss', 1.4): rb(.72, .05, .3, 0, -.03, 0, '#2A294F', .01); rod((-.17, 0, 0), (-.17, .11, 0), .012, '#C9CDD2', 8); sph(.032, -.17, .13, 0, '#E23B2E', sub=3); [cyl(.026, .026, .02, .05 + (i % 3) * .085, .02, -.05 + (i // 3) * .085, q, 16, b=.006) for i, q in enumerate((MUST, TEAL, ROSE, SAGE, IVORY, TERRA))]
        with at(0, 1.27, .115, rx=-.23): 
            plane(.66, .5, 0, 0, .0, (('#2C49A8', '#5B8BEE'), ('#7A2F4A', '#D9607A'), ('#5A3E9C', '#9C7BE0'), ('#2F7A4A', '#7CCB8A'), ('#A86A1C', '#F2C257'), ('#2C7FB8', '#A6E0F5'))[k], mat='glow', ny=3); g = lambda w, h, xx, yy, cc: plane(w, h, xx, yy, .004, cc, mat='glow')
            if k == 0: [(g(.11, .11, -.21 + i * .14, .0, '#F6EEDC'), text('CMAP'[i], .1, -.21 + i * .14, -.035, .006, '#2C3A78', .002, mat='glow')) for i in range(4)]; g(.4, .03, 0, -.15, '#FFD257')
            elif k == 1: [g(.09, .11, -.21 + i * .14, -.13 + j * .14, ('#F6EEDC', '#FFD257', '#69DDFF')[(i * 2 + j) % 3]) for i in range(4) for j in range(3)]
            elif k == 2: poly(circle_pts(.1, 22), .003, 0, .06, .005, '#FFD9A0', b=0, mat='glow'); g(.28, .1, 0, -.1, '#FFD9A0'); text('?', .16, 0, 0, .009, '#3A2470', .002, mat='glow')
            elif k == 3: [text('FAITHJOYSTARLOVEHOPE'[(i * 5 + j) % 20], .065, -.24 + j * .098, .15 - i * .095, .005, ('#FFFFFF', '#FFE07A')[(i + j) % 4 == 0], .002, mat='glow') for i in range(4) for j in range(6)]
            elif k == 4: [g(.19, .15, x_, y_, q) for x_, y_, q in ((-.11, -.09, '#7CC26A'), (.1, -.09, '#FF8FB3'), (-.11, .08, '#69B8E8'), (.13, .1, '#F6EEDC'))]
            else: g(.66, .13, 0, -.185, '#1F5F96'); poly([(-.1, .05), (.1, .05), (.06, -.03), (-.06, -.03)], .003, -.05, -.11, .006, '#A5683C', b=0, mat='glow'); [poly(star_pts(), .003, x_, y_, .006, '#FFD257', b=0, s=.045, mat='glow') for x_, y_ in ((-.16, .14), (.06, .07), (.2, .16))]
        plane(.7, .27, 0, 1.785, .246, '#FFE9A6', mat='glow'); text(name, .105, 0, 1.745, .25, '#33285E', .004, mat='glow'); solid(.82, .8)

def profile():
    W, D, H = 10.0, 8.6, 3.8; holes = dict(left=[(0, 1.5, 2.6, 1.5)], right=[(0, 1.5, 2.6, 1.5)])
    shell(W, D, H, '#EDE2CC', holes, floor='#D2B48A', skirt='#FBF6EA', wains=TEAL, ceil='#FBF6EA', beams=0, door_c=MUST, floor_kind='tiles', tile=('#EDE3D0', '#D5C3A2')); joinery(holes, W, D, '#FBF6EA')
    # ---- the giant card, on its own stage
    with at(0, 0, -D / 2 + 1.25):
        with surf('velvet'): cyl(1.6, 1.62, .16, 0, 0, 0, TEAL, 52, b=.03); cyl(1.25, 1.27, .14, 0, .15, 0, '#1F5F66', 52, b=.03)
        with surf('metal'): [torus(r, .02, 0, y, 0, MUST, 60, 7, rx=pi / 2) for r, y in ((1.6, .14), (1.25, .27))]
        with surf('gloss'): rb(1.62, 2.24, .1, 0, .29, -.5, MUST, .05); rb(1.5, 2.12, .02, 0, .35, -.44, '#2A2147', .01)
        solid(2.8, 2.0, h=.3); solid(1.6, .2, 0, -.5); spot('card', 0, -.425, 1.41, 0, .1); spot('go:card', 0, 1.35, 1.6, 0, 1.2, label='My Champ Card')
        [curtain(.9, 3.2, s * 1.55, 3.45, -.95, '#8E2F3A', tie=True if s < 0 else 'r', folds=6) for s in (-1, 1)]
        with surf('linen'): sheet(lambda u, v: ((u - .5) * 3.9, 3.62 - .3 * v - .16 * v * abs(math.sin(u * pi * 5)), -.85 + .06 * math.sin(u * 40)), 60, 5, '#8E2F3A')
        bulbs((-1.2, .2, 1.0), (1.2, .2, 1.0), 2) if False else None
    # ---- treasures under glass domes
    for i, (x, z) in enumerate(((-3.1, -2.3), (3.1, -2.3), (-3.1, .95), (3.1, .95))):
        with at(x, 0, z):
            with surf('gloss'): cyl(.36, .34, .06, 0, 0, 0, WALNUT, 32, b=.015); lathe([(.3, .06), (.25, .14), (.25, .68), (.31, .74), (.33, .78), (.33, .82)], c=IVORY, seg=32); cyl(.34, .34, .035, 0, .81, 0, WALNUT, 32, b=.01)
            with surf('metal'): rb(.22, .09, .012, 0, .38, .252, MUST, .004)
            if i == 0: trophy(0, .845, 0, 1.1, MUST)
            elif i == 1:
                with surf('gloss', 1.4): globe(0, .845, 0, 1.0)
            elif i == 2: prop('robot', 0, .845, 0, .3, h=.52, mat='gloss')
            else:
                with surf('gloss', 1.4): [lathe([(.03, 0), (.075, .18 * k), (.06, .34 * k), (0, .44 * k)], a, .845, b, c, 6, smooth=False, rz=t) for a, b, k, c, t in ((0, 0, 1, '#8A6BC8', 0), (.09, .04, .7, '#A98BE0', -.3), (-.09, .03, .75, '#7A5AB8', .3))]
            solid(.7, .7, h=1.5)
    # ---- the gallery
    for s in (-1, 1):
        ry = -s * pi / 2; x = s * (W / 2 - .01)
        [pic(x, y, z, w, h, ry, a, f) for y, z, w, h, a, f in ((2.05, -2.95, 1.05, .8, ('sun', 'hills')[s > 0], MUST), (2.05, 2.55, 1.05, .8, ('boat', 'flower')[s > 0], MUST), (1.95, 3.55, .55, .7, ('star', 'heart')[s > 0], WALNUT))]
        with surf('metal'): [(rod((x - s * .02, 2.62, z), (x - s * .25, 2.68, z), .01, MUST, 6), cyl(.028, .028, .5, x - s * .25, 2.66, z - .25, MUST, 10, rx=pi / 2)) for z in (-2.95, 2.55)]
    with at(-2.75, 0, D / 2 - .3, ry=pi):
        with surf('wood'): rb(1.7, .85, .5, 0, 0, 0, WALNUT, .02); rb(1.8, .05, .58, 0, .85, 0, HONEY, .015); [rb(.74, .66, .02, s * .4, .1, .255, shade(WALNUT, 1.3), .012) for s in (-1, 1)]
        for i, (k, c) in enumerate((('band', TERRA), ('cape', TEAL), ('medal', MUST), ('crown', PLUM))):
            with at(-.6 + i * .4, .9, 0):
                with surf('velvet', 1.4): pillow(.3, .1, .3, 0, .04, 0, c)
                with surf('metal', 1.5):
                    if k == 'crown': lathe([(.08, 0), (.088, .045), (.08, .045), (.075, 0)], 0, .1, 0, MUST, 24); [sph(.014, math.cos(a) * .084, .165, math.sin(a) * .084, MUST, sub=2) for a in [j * pi / 3 for j in range(6)]]
                    elif k == 'medal': cyl(.06, .06, .012, 0, .12, .02, MUST, 24, rx=.3)
                    elif k == 'band': torus(.08, .016, 0, .12, 0, TERRA, 26, 8, rx=pi / 2, mat='felt')
                    else: rb(.16, .035, .12, 0, .095, 0, TERRA, .012, mat='velvet')
        solid(1.7, .55, h=1); spot('go:extras', 0, .75, 1.3, 0, 1.0, label='My extras')
    with at(2.75, 0, D / 2 - .3, ry=pi):  # dressing table with a big round mirror
        with surf('wood'): rb(1.5, .06, .5, 0, .6, 0, IVORY, .015); [rb(.34, .5, .44, s * .54, .1, 0, IVORY, .02) for s in (-1, 1)]; legs(1.3, .36, .1, .02, HONEY); torus(.46, .045, 0, 1.28, -.16, MUST, 44, 10)
        disc(.44, 0, 1.28, -.15, '#D3E1E2'); [sph(.034, math.cos(a) * .46, 1.28 + math.sin(a) * .46, -.11, '#FFE9B8', sub=2, mat='glow') for a in [i * pi / 5 for i in range(10)]]; jar(-.5, .66, 0, ROSE, .1); jar(-.36, .66, .05, TEAL, .07); mug(.45, .66, 0, MUST)
        solid(1.5, .5, h=1.6); spot('go:my-champ', 0, .7, 1.3, 0, 1.0, label='Change my look')
    # ---- round velvet seats with a palm in the middle
    for s in (-1, 1):
        with at(s * 1.55, 0, 1.35):
            with surf('velvet', 1.2): lathe([(.6, .04), (.66, .08), (.69, .14), (.7, .2), (.69, .27), (.66, .33), (.61, .37), (.54, .39), (.3, .395)], c=('#8E2F3A', TEAL)[s > 0], seg=36); lathe([(.3, .3), (.285, .5), (.27, .68), (.25, .74), (.2, .775), (.12, .78), (0, .78)], c=shade(('#8E2F3A', TEAL)[s > 0], .9), seg=30)
            with surf('wood'): cyl(.6, .6, .05, 0, 0, 0, WALNUT, 30)
            plant(0, 0, .68, .75, MUST, 'fern'); solid(1.1, 1.1, h=.5); [spot('act:sit', math.sin(a) * .5, math.cos(a) * .5, .38, a, .75) for a in (0, pi / 2, pi, -pi / 2)]
    runner(0, 1.2, 1.5, 5.0, '#8E2F3A', MUST, 0, 'velvet', bands=((-.42, MUST), (.42, MUST)))
    with surf('metal'): [(cyl(.1, .09, .02, x, 0, z, MUST, 20), cyl(.015, .015, .72, x, 0, z, MUST, 10), sph(.035, x, .75, z, MUST)) for x, z in ((-1.35, -1.0), (1.35, -1.0), (-.55, -1.0), (.55, -1.0))]
    with surf('velvet', 1.3): [tube([(s * (.55 + .8 * t), .68 - .16 * math.sin(pi * t), -1.0) for t in np.linspace(0, 1, 8)], .02, '#8E2F3A', 8) for s in (-1, 1)]
    with at(0, H - .02, 1.2):  # chandelier
        with surf('metal'): rod((0, 0, 0), (0, -.7, 0), .014, MUST, 8); torus(.5, .018, 0, -.8, 0, MUST, 44, 8, rx=pi / 2); [rod((0, -.65, 0), (math.cos(a) * .5, -.8, math.sin(a) * .5), .01, MUST, 6) for a in [i * pi / 4 for i in range(8)]]
        [sph(.05, math.cos(a) * .5, -.74, math.sin(a) * .5, '#FFE9B8', sub=2, sy=1.3, mat='glow') for a in [i * pi / 4 for i in range(8)]]
    [plant(x, z, 0, 1.25, IVORY, k) for x, z, k in ((-4.5, -3.8, 'rubber'), (4.5, -3.8, 'rubber'), (-4.5, 3.8, 'monstera'), (4.5, 3.8, 'monstera'))]; [solid(.4, .4, x, z, .5) for x in (-4.5, 4.5) for z in (-3.8, 3.8)]
    return dict(size=(W, D, H), day=[('sun', (-.72, .62, .1), 7, (1, .9, .74)), *windows(holes, W, D, 24, (.92, .96, 1)), ('fill', 0, H - .2, 0, 6, 5, 2.0, (1, .95, .87)), ('bulb', 0, 2.75, 1.2, 14, WARM), ('bulb', 0, 3.2, -1.7, 16, WARM)], night=[*windows(holes, W, D, 2.6, MOON), ('bulb', 0, 2.75, 1.2, 30, WARM), ('bulb', 0, 3.2, -1.7, 30, WARM), *[('bulb', s * 4.6, 2.55, z, 5, WARM) for s in (-1, 1) for z in (-2.95, 2.55)], ('bulb', 2.75, 1.4, 3.6, 4, WARM), ('fill', 0, H - .2, 0, 6, 5, .3, (.8, .8, 1))])

GLASS = (TERRA, MUST, '#3E7FB8', '#4F9A6B', '#8A6BC8', ROSE, SKY)
def stained(w, h, x, y, z, ry=0, kind='sun', seed=0):
    """A leaded picture window, lit from behind. Pieces fan out from a bright centre."""
    with at(x, y, z, ry=ry):
        with surf('wood'): poly(arch_pts(w + .22, h + .12, 20), .12, 0, -.06, -.01, WALNUT, b=.02)
        poly(arch_pts(w, h, 20), .02, 0, 0, .05, '#2A2147', b=0, mat='glow'); cx, cy = 0, h * .56; rr = random.Random(seed)
        inside_ = lambda px, py: abs(px) < w / 2 - .02 and .02 < py and (py < h - w / 2 or math.hypot(px, py - (h - w / 2)) < w / 2 - .02); n = 14
        for i, (r0, r1) in enumerate(((w * .15, w * .27), (w * .28, w * .42), (w * .43, w * .62), (w * .63, w * .9), (w * .91, w * 1.3))):
            for k in range(n):
                a0, a1 = 2 * pi * (k + .035 + i * .5) / n, 2 * pi * (k + .965 + i * .5) / n; p = [(cx + r * math.cos(a), cy + r * math.sin(a)) for r, a in ((r0, a0), (r1, a0), (r1, (a0 + a1) / 2), (r1, a1), (r0, a1), (r0, (a0 + a1) / 2))]
                mid = (sum(q[0] for q in p) / 6, sum(q[1] for q in p) / 6)
                if not inside_(*mid): continue
                p = [(q if inside_(*q) else tuple(mid[j] + (q[j] - mid[j]) * next((t for t in np.linspace(1, 0, 24) if inside_(mid[0] + (q[0] - mid[0]) * t, mid[1] + (q[1] - mid[1]) * t)), 0) for j in (0, 1))) for q in p]; c = ('#FFE07A', '#FFC257')[k % 2] if i == 0 else GLASS[(k * (2 + i) + i * 3 + seed) % 7]; a = sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1])); f = list(range(6)); kit.emit([(u, v, .064) for u, v in p], [f if a > 0 else f[::-1]], shade(c, rr.uniform(.8, 1.2)), T(), 'glow', False, 0)
        disc_ = [(cx + w * .14 * math.cos(i * pi / 14), cy + w * .14 * math.sin(i * pi / 14), .064) for i in range(28)]; kit.emit(disc_, [list(range(28))], '#FFF0B8', T(), 'glow', False, 0)
def pew(x, z, w, ry=0):
    with at(x, 0, z, ry=ry):
        with surf('oak', 1.2): rb(w, .05, .4, 0, .42, .03, HONEY, .015); rb(w, .5, .05, 0, .45, -.2, HONEY, .015, rx=-.12); rb(w, .06, .09, 0, .93, -.25, WALNUT, .02); [poly([(-.26, 0), (.24, 0), (.24, .5), (.1, .62), (-.2, .98), (-.3, .98)], .05, s * (w / 2 - .02), 0, 0, WALNUT, b=.012, ry=-pi / 2) for s in (-1, 1)]
        with surf('velvet', 1.2): rb(w - .12, .06, .36, 0, .46, .04, '#8E2F3A', .025)
        for i in range(2): 
            with surf('linen', 1.5): rb(.15, .035, .21, -w * .28 + i * w * .5, .52, .05, (TEAL, NAVY, TERRA)[i], .006, ry=rnd(-.3, .3))
        solid(w, .55, h=.8); k = max(2, round(w / .85)); [spot('act:sit', -w / 2 + w * (i + .5) / k, .04, .5, 0, .7) for i in range(k)]

def bible():
    W, D, H = 10.4, 10.6, 4.3; holes = {}
    shell(W, D, H, '#EFE0C2', holes, floor='#A97547', skirt=WALNUT, wains='#9A6238', ceil='#F3E5C8', beams=0, door_c=PLUM)
    # ---- timber arches holding the roof
    for z in (-3.6, -.6, 2.4):
        with surf('oak'):
            [rb(.2, H, .2, s * (W / 2 - .1), 0, z, WALNUT, .03) for s in (-1, 1)]; p = [(-(W / 2 - .15) * math.cos(a), 2.35 + 1.75 * math.sin(a), z) for a in np.linspace(0, pi, 21)]; [plankrod(a, b, .17, .2, WALNUT) for a, b in zip(p, p[1:])]; rb(W, .18, .2, 0, H - .19, z, WALNUT, .03)
    # ---- stage, great window, story stand
    with surf('oak'): rb(7.2, .2, 2.4, 0, 0, -D / 2 + 1.2, '#8E5A34', .03); rb(7.7, .1, 2.75, 0, 0, -D / 2 + 1.35, '#7A4A2A', .03)
    solid(7.2, 2.4, 0, -D / 2 + 1.2, .2); solid(7.7, 2.75, 0, -D / 2 + 1.35, .1); stained(2.5, 2.75, 0, 1.1, -D / 2 + .1, 0, seed=1)
    with group('faith'): box(.11, 1.25, .05, 0, 1.95, -D / 2 + .25, '#6B3F22', b=.012, mat='glow'); box(.74, .11, .05, 0, 2.72, -D / 2 + .25, '#6B3F22', b=.012, mat='glow')
    with group('plain'), surf('gloss'): poly(star_pts(), .05, 0, 2.64, -D / 2 + .25, '#6B3F22', s=.3, b=.01, mat='glow')
    with at(0, .2, -D / 2 + 1.75):
        with surf('wood', 1.2): lathe([(.3, 0), (.27, .06), (.09, .15), (.075, .55), (.17, .68), (.2, .7)], c=WALNUT, seg=26); rb(.86, .05, .62, 0, .72, 0, WALNUT, .015, rx=.32)
        with at(0, .79, .01, rx=.32), surf('linen', 1.7): rb(.72, .025, .48, 0, 0, 0, '#5A2F28', .008); [sheet(lambda u, v, s=s: (s * (.004 + u * .335), .027 + .045 * math.sin(u * pi * .9) ** .8 * (1 - u * .4), -.22 + v * .44), 10, 2, '#FBF5E6', flip=s > 0) for s in (-1, 1)]; [plane(.24 if k % 5 else .16, .009, s * .17, .0755, -.17 + k * .042, '#9C8F80', rx=-pi / 2) for s in (-1, 1) for k in range(9)]; rb(.03, .003, .52, 0, .068, .03, TERRA, .001)
        solid(.8, .55, h=1)
    with group('faith'): spot('go:reading', 0, -D / 2 + 2.45, 1.6, 0, 1.0, label='Read the Bible')
    with group('plain'): spot('go:reading', 0, -D / 2 + 2.45, 1.6, 0, 1.0, label='My reading')
    # ---- piano and drums
    with at(-2.75, .2, -D / 2 + .95, ry=.35):
        with surf('gloss'): rb(1.3, .95, .42, 0, 0, -.1, '#4A2A1C', .03); rb(1.36, .05, .5, 0, .95, -.08, '#4A2A1C', .015); rb(1.3, .09, .3, 0, .5, .22, '#4A2A1C', .015); [rb(.07, .5, .07, s * .58, 0, .31, '#4A2A1C', .015) for s in (-1, 1)]; rb(1.16, .02, .17, 0, .59, .26, '#FBF8F0', .004)
        with surf('gloss', 1.5): [rb(.02, .018, .1, -.55 + i * .058, .608, .225, '#1C1618', .003) for i in range(20) if i % 7 not in (2, 6)]; [rb(.0015, .001, .16, -.56 + i * .041, .6105, .26, '#B9B2A4', 0) for i in range(28)]
        with surf('linen', 1.6): rb(.4, .28, .01, 0, .72, .135, IVORY, .002, rx=-.15)
        [candle(s * .52, 1.0, -.05, .12) for s in (-1, 1)]
        with surf('velvet', 1.2): rb(.62, .09, .3, 0, .36, .72, '#8E2F3A', .035)
        legs(.5, .2, .36, .02, WALNUT) if False else [rod((a * .26, 0, .72 + b * .1), (a * .26, .37, .72 + b * .1), .02, WALNUT, 8) for a in (-1, 1) for b in (-1, 1)]; solid(1.3, .8, h=1); solid(.6, .3, 0, .72, .4); spot('act:piano', 0, .7, .46, pi, 1.0)
    with at(2.75, .2, -D / 2 + .95, ry=-.35):
        for x, z, r, h, c in ((-.5, .1, .19, .5, TERRA), (0, -.05, .23, .62, TEAL), (.52, .1, .27, .44, MUST)):
            with surf('wood', 1.2): lathe([(r * .78, 0), (r * .82, h * .3), (r, h * .72), (r, h)], x, 0, z, c, 26); [torus(r * 1.02, .014, x, y, z, MUST if c != MUST else TERRA, 28, 7, rx=pi / 2) for y in (h * .72, h - .01)]
            with surf('leather', 1.4): cyl(r * .98, r * .95, .015, x, h - .002, z, '#F3E4C4', 26, b=.006)
            [rod((x + math.cos(a) * r * 1.02, h * .74, z + math.sin(a) * r * 1.02), (x + math.cos(a + .35) * r * 1.02, h - .02, z + math.sin(a + .35) * r * 1.02), .006, IVORY, 5) for a in [i * pi / 4 for i in range(8)]]
        solid(1.6, .6, h=.6); spot('act:drums', 0, .65, .8, 0, .95)
    # ---- pews
    runner(0, .9, 1.35, 6.0, '#6A4A8E', MUST, 0, 'velvet', bands=((-.44, MUST), (.44, MUST)))
    [pew(s * 2.4, -.75 + r * 1.3, 2.7, pi) for r in range(3) for s in (-1, 1)]
    # ---- side windows
    for s in (-1, 1): [stained(1.05, 1.85, s * (W / 2 - .03), 1.25, z, -s * pi / 2, seed=i * 3 + (s > 0) + 2) for i, z in enumerate((-2.1, .9))]
    # ---- the ark corner
    with at(3.75, 0, 3.75):
        roundrug(0, 0, 1.05, [SKY, '#D8EAF0', SKY, '#D8EAF0'])
        with surf('wood', 1.2): sheet(lambda u, v: ((u - .5) * 1.35 * (.72 + .28 * v) + 0, .05 + .33 * v + .1 * abs(u * 2 - 1) ** 3 * v, .28 * math.sin(max(.02, v) * pi / 2) * math.cos((u - .5) * pi) ** .5), 20, 6, '#A5683C'); sheet(lambda u, v: ((u - .5) * 1.35 * (.72 + .28 * v), .05 + .33 * v + .1 * abs(u * 2 - 1) ** 3 * v, -.28 * math.sin(max(.02, v) * pi / 2) * math.cos((u - .5) * pi) ** .5), 20, 6, '#A5683C', flip=True); rb(1.0, .03, .4, 0, .33, 0, HONEY, .008); rb(.55, .26, .3, 0, .36, 0, HONEY, .012); [rb(.68, .025, .24, 0, .66, s * .09, TERRA, .006, rx=s * .55) for s in (-1, 1)]
        with surf('gloss', 1.5): giraffe(-.42, .35, .05); elephant(.42, .36, .04); [sph(.035, -.12 + i * .12, .42, .2, IVORY, noise=.06, seed=i) for i in range(3)]
        prop('duck', .75, .02, .45, -.6, h=.18, mat='gloss'); solid(1.3, .6, h=.7)
    with group('faith'): spot('go:sunday', 3.55, 2.95, .9, 0, .95, label='Sunday School'); spot('go:quest', -4.3, 3.6, 1.2, pi / 2, .9, label='My quest')
    with group('plain'): spot('go:class', 3.55, 2.95, .9, 0, .95, label='My lessons'); spot('go:road', -4.3, 3.6, 1.2, pi / 2, .9, label='Champ Road quiz')
    with at(-W / 2 + .22, 0, 3.6, ry=pi / 2): ledger(0, 0, 0, 2.2, 1.9, HONEY, 5); [spines(-.2 + (i % 2) * .35, .035 + i * .38, 0, 1.6, h=.28) for i in range(4)]; bookstack(-.75, .795, 0, 3); basket(-.7, 0, .15, .2, y=.415); bear(.8, 1.175, 0, 0, .7); plant(-.7, 0, 1.55, .45, TEAL, 'trail'); globe(.3, 1.55, 0, .6)
    for z in (-2.1, .9):  # lamps like rings of candles
        with surf('metal'): rod((0, H, z), (0, 3.0, z), .012, MUST, 6); torus(.5, .022, 0, 2.95, z, MUST, 44, 8, rx=pi / 2); [rod((math.cos(a) * .5, 2.96, z + math.sin(a) * .5), (0, 3.35, z), .007, MUST, 5) for a in (0, 2.09, 4.19)]
        [candle(math.cos(a) * .5, 2.96, z + math.sin(a) * .5, .1) for a in [i * pi / 4 for i in range(8)]]
    with group('faith'):
        with surf('oak'): rb(3.5, .62, .05, 0, 2.86, D / 2 - .04, WALNUT, .05)
        text('GOD LOVES YOU', .34, 0, 3.17, D / 2 - .08, '#F6E3B4', .02, ry=pi, mat='glow')
    with group('plain'), surf('gloss'): text('YOU ARE LOVED', .34, 0, 3.15, D / 2 - .03, WALNUT, .03, ry=pi)
    for s in (-1, 1): vase(s * 1.35, .2, -D / 2 + 1.7); plant(s * 4.75, -4.8, 0, 1.2, MUST, 'rubber'); solid(.4, .4, s * 4.75, -4.8, .5)
    sun = [('bulb', 0, 2.8, -D / 2 + .7, 26, (1, .78, .5))]; side = [('sky', s * (W / 2 - .25), 2.2, z, 1.0, 1.7, -s * pi / 2, 20, c) for s, z, c in ((-1, -2.1, (1, .8, .55)), (-1, .9, (.7, .85, 1)), (1, -2.1, (1, .7, .6)), (1, .9, (.8, 1, .8)))]
    return dict(size=(W, D, H), day=[('sky', 0, 2.5, -D / 2 + .3, 2.3, 2.5, 0, 34, (1, .88, .68)), *side, ('fill', 0, H - .25, .5, 6, 7, 2.0, (1, .92, .8)), *[('bulb', 0, 2.8, z, 14, WARM) for z in (-2.1, .9)]], night=[*sun, *[(l[0], *l[1:-2], l[-2] * .12, l[-1]) for l in side], *[('bulb', 0, 2.8, z, 34, WARM) for z in (-2.1, .9)], ('bulb', -2.75, 1.4, -4.2, 4, WARM), ('fill', 0, H - .25, .5, 6, 7, .3, (.8, .75, 1))])
def plankrod(a, b, h, d, c):
    a, b = Vector(a), Vector(b); v = b - a; m = (a + b) / 2; rb(v.length + .02, h, d, m.x, m.y - h / 2, m.z, c, .02, rz=math.atan2(v.y, v.x))
def vase(x, y, z):
    with surf('gloss', 1.4): lathe([(.09, 0), (.14, .18), (.09, .34), (.12, .4)], x, y, z, TEAL, 24)
    with surf('leaf', 1.4):
        for i in range(11): a = i * 2.4; r = .07 + .012 * i; t = Vector((x + math.cos(a) * r, y + .62 + .06 * (i % 4), z + math.sin(a) * r)); rod((x, y + .38, z), t, .005, '#5E8A45', 5); [sph(.032, t.x + math.cos(q) * .03, t.y, t.z + math.sin(q) * .03, (ROSE, IVORY, MUST, TERRA)[i % 4], sy=.6, sub=1) for q in (0, 1.6, 3.1, 4.7)]; sph(.02, t.x, t.y + .012, t.z, MUST, sub=1)
def giraffe(x, y, z): c = '#E0A548'; sph(.09, x, y + .2, z, c, sx=1.2); [cyl(.016, .016, .16, x + a, y, z + b, c, 8) for a in (-.05, .05) for b in (-.03, .03)]; rod((x + .07, y + .24, z), (x + .13, y + .5, z), .026, c, 9); sph(.045, x + .155, y + .52, z, c, sx=1.35); [sph(.018, x + dx, y + dy, z + .075, '#9A6228', sz=.3, sub=1) for dx, dy in ((-.05, .22), (.02, .25), (.04, .17), (-.02, .16))]; [sph(.007, x + .165, y + .535, z + s * .035, '#1D1512', sub=1) for s in (-1, 1)]
def elephant(x, y, z): c = '#8FA0AE'; sph(.12, x, y + .19, z, c, sx=1.15); [cyl(.03, .032, .12, x + a, y, z + b, c, 10) for a in (-.07, .07) for b in (-.05, .05)]; sph(.075, x - .14, y + .24, z, c); [sph(.065, x - .11, y + .25, z + s * .075, shade(c, .9), sz=.3) for s in (-1, 1)]; tube([(x - .2, y + .22, z), (x - .24, y + .14, z), (x - .23, y + .06, z)], .02, c, 8); [sph(.009, x - .19, y + .27, z + s * .045, '#1D1512', sub=1) for s in (-1, 1)]

def leaderboard():
    W, D, H = 10.6, 9.0, 4.2; holes = dict(left=[(-2.4, 1.9, 1.1, 1.7), (0, 1.9, 1.1, 1.7), (2.4, 1.9, 1.1, 1.7)], right=[(-2.4, 1.9, 1.1, 1.7), (0, 1.9, 1.1, 1.7), (2.4, 1.9, 1.1, 1.7)])
    shell(W, D, H, '#2F5E70', holes, skirt=MUST, wains='#1F4552', ceil='#24414F', beams=0, door_c=TERRA, floor_kind='tiles', tile=('#EFE5D2', '#C9A972')); joinery(holes, W, D, MUST)
    runner(0, 1.0, 1.7, 6.6, '#A8323A', MUST, 0, 'velvet', bands=((-.45, MUST), (.45, MUST)))
    # ---- columns
    for s in (-1, 1):
        for z in (-3.75, -1.2, 1.2, 3.75):
            with surf('stone', 1.0): lathe([(.27, 0), (.27, .1), (.22, .16), (.2, .24)], s * (W / 2 - .35), 0, z, '#EDE3D0', 28); fluted(s * (W / 2 - .35), .22, z, .175, 3.3); lathe([(.18, 0), (.24, .12), (.29, .18), (.29, .3)], s * (W / 2 - .35), 3.5, z, '#EDE3D0', 28)
            with surf('metal'): [torus(.19, .016, s * (W / 2 - .35), y, z, MUST, 30, 7, rx=pi / 2) for y in (.27, 3.46)]
            solid(.5, .5, s * (W / 2 - .35), z)
    # ---- podium
    with at(0, 0, -D / 2 + 1.55):
        for x, h, c, n in ((0, .92, MUST, '1'), (-1.3, .64, '#B9C0C6', '2'), (1.3, .44, '#C27F48', '3')):
            with surf('gloss'): rb(1.24, h, 1.15, x, 0, 0, c, .04); rb(1.3, .07, 1.2, x, h - .035, 0, IVORY, .025); text(n, .42, x, h * .32, .585, IVORY, .03)
            solid(1.25, 1.15, x, 0, h + .03)
        with surf('metal'): poly(star_pts(), .1, 0, 2.95, -1.2, MUST, s=.62, b=.03); [torus(r, .02, 0, 2.95, -1.35, MUST, 60, 7) for r in (.85, .95)]; [rod((math.cos(a) * 1.02, 2.95 + math.sin(a) * 1.02, -1.36), (math.cos(a) * (1.35 + .2 * (i % 2)), 2.95 + math.sin(a) * (1.35 + .2 * (i % 2)), -1.36), .022, MUST, 7, r2=.006) for i, a in enumerate([k * pi / 12 for k in range(24)])]
        [curtain(.95, 3.6, s * 2.35, 3.95, -1.25, '#A8323A', tie=True if s < 0 else 'r', folds=6) for s in (-1, 1)]; spot('act:podium', 0, .08, .95, 0, 1.75)
    # ---- the board and the trophy case
    with at(-3.5, 0, -D / 2 + .06):
        with surf('metal'): rb(1.75, 2.0, .06, 0, .95, 0, MUST, .03)
        with surf('velvet'): rb(1.6, 1.85, .02, 0, 1.025, .025, '#24243F', .005)
        text('TOP CHAMPS', .17, 0, 2.6, .04, '#FFE07A', .008, mat='glow')
        with surf('gloss', 1.3): [(rb(1.4, .22, .015, 0, 2.2 - i * .28, .04, '#3A3C68', .006), poly(star_pts(), .012, -.56, 2.31 - i * .28, .056, (MUST, '#C9CDD2', '#C27F48', TEAL, TEAL)[i], b=.002, s=.075), rb(.72 - i * .08, .045, .008, -.06 - i * .04, 2.29 - i * .28, .056, '#8FB6D8', .003)) for i in range(5)]
        spot('go:hall', 0, .85, 1.6, 0, 1.0, label='Hall of Champs')
    with at(3.5, 0, -D / 2 + .25):
        ledger(0, 0, 0, 1.9, 2.4, WALNUT, 4); [trophy(-.6 + (i % 3) * .6, .035 + (i // 3) * .6, 0, .78 - .12 * ((i * 2) % 3 == 1), (MUST, '#C9CDD2', '#C27F48')[(i + i // 3) % 3]) for i in range(12)]; strip((-.9, 2.33, .1), (.9, 2.33, .1), '#FFE9B8'); spot('go:trophies', 0, .75, 1.6, 0, 1.0, label='My trophies')
    # ---- stands, gong, torches, flags
    with at(-3.1, 0, 2.5, ry=pi / 2):
        for i in range(2):
            with surf('oak'): rb(2.5, .36 + i * .34, .55, 0, 0, -.56 * i, (TERRA, TEAL)[i], .02); rb(2.55, .05, .58, 0, .36 + i * .34, -.56 * i, HONEY, .015)
            solid(2.5, .55, 0, -.56 * i, .41 + i * .34); [spot('act:sit', x, -.56 * i, .41 + i * .34, 0, .7) for x in (-.8, 0, .8)]
    with at(3.3, 0, 2.6, ry=-pi / 2):
        with surf('wood'): [rb(.1, 1.75, .1, s * .72, 0, 0, '#8E2F3A', .025) for s in (-1, 1)]; rb(1.9, .12, .12, 0, 1.72, 0, '#8E2F3A', .03); [rb(.12, .08, .7, s * .72, 0, 0, '#6E232C', .02) for s in (-1, 1)]
        with surf('metal', 1.2): lathe([(0, .05), (.1, .05), (.13, .02), (.42, .0), (.5, -.04), (.52, -.06)][::-1], 0, 1.02, 0, '#D9A23C', 44, rx=pi / 2); [rod((s * .3, 1.42, 0), (s * .36, 1.72, 0), .008, '#5A4634', 5) for s in (-1, 1)]
        solid(1.6, .35, h=1.8); spot('act:gong', 0, .75, 1.1, 0, 1.0)
    for s in (-1, 1):
        with at(s * 2.35, 0, -1.35):
            with surf('metal'): lathe([(.2, 0), (.22, .05), (.07, .14), (.06, .68), (.2, .8), (.24, .9), (.2, .9), (.17, .82)], c=MUST, seg=26)
            [lathe([(.06, 0), (.1, h * .28), (.05, h * .65), (.004, h)], a, .82, b, c, 10, mat='glow') for a, b, h, c in ((0, 0, .42, '#FFB04A'), (.06, .03, .28, '#FF8030'), (-.06, .02, .3, '#FF8A36'), (.01, .06, .22, '#FFE08A'))]; solid(.4, .4, h=1)
        for i, z in enumerate((-2.45, 0, 2.45)): pass
        [flag(s * 1.9 , H - .15, z, c) for z, c in ((.4, TERRA), (2.6, TEAL))]
    [plant(s * 2.45, 3.9, 0, 1.1, MUST, 'fern') for s in (-1, 1)]; [solid(.4, .4, s * 2.45, 3.9, .5) for s in (-1, 1)]
    with at(0, H - .02, 1.2):
        with surf('metal'): rod((0, 0, 0), (0, -.6, 0), .016, MUST, 8); [torus(r, .02, 0, y, 0, MUST, 50, 8, rx=pi / 2) for r, y in ((.7, -.85), (.4, -.6))]; [rod((0, -.45, 0), (math.cos(a) * .7, -.85, math.sin(a) * .7), .01, MUST, 6) for a in [i * pi / 3 for i in range(6)]]
        [sph(.055, math.cos(a) * r, y, math.sin(a) * r, '#FFE9B8', sub=2, sy=1.3, mat='glow') for r, y, n in ((.7, -.78, 12), (.4, -.53, 6)) for a in [i * 2 * pi / n for i in range(n)]]
    return dict(size=(W, D, H), day=[('sun', (-.7, .68, -.12), 8, (1, .88, .68)), *windows(holes, W, D, 24, (.92, .95, 1)), ('fill', 0, H - .2, 0, 6, 5, 2.0, (1, .94, .85)), ('bulb', 0, 3.1, 1.2, 20, WARM), ('bulb', 0, 3.5, -2.2, 18, WARM), *[('bulb', s * 2.35, 1.3, -1.35, 7, (1, .6, .3)) for s in (-1, 1)]], night=[*windows(holes, W, D, 2.6, MOON), ('bulb', 0, 3.1, 1.2, 34, WARM), ('bulb', 0, 3.5, -2.2, 30, WARM), *[('bulb', s * 2.35, 1.3, -1.35, 16, (1, .6, .3)) for s in (-1, 1)], ('bulb', 3.5, 2.3, -3.9, 5, WARM), ('fill', 0, H - .2, 0, 6, 5, .3, (.8, .8, 1))])
def fluted(x, y, z, r, h, n=48):
    V, F = [], []
    for j, hh in enumerate((0, h)):
        for i in range(n): a = 2 * pi * i / n; q = r * (1 - .06 * (i % 4 == 0)) * (1 - .1 * j); V.append((q * math.cos(a), hh, -q * math.sin(a)))
    for i in range(n): k = (i + 1) % n; F.append([i, k, n + k, n + i])
    kit.emit(V, F, '#EDE3D0', T(x, y, z), 'solid', False, 0)
def flag(x, y, z, c):
    with surf('metal'): rod((x - .45, y, z), (x + .45, y, z), .016, MUST, 7)
    with surf('velvet'): sheet(lambda u, v: (x + (u - .5) * .8, y - 1.05 * v * (1 - .22 * abs(u * 2 - 1)) , z + .02 * math.sin(u * 9 + v * 3)), 12, 10, c)
    with surf('metal'): poly(star_pts(), .012, x, y - .42, z + .035, MUST, s=.17, b=.003); poly(star_pts(), .012, x, y - .42, z - .035, MUST, s=.17, b=.003)
ROOMS = {'home': home, 'class': class_, 'messages': messages, 'ears': ears, 'game': game, 'profile': profile, 'bible': bible, 'leaderboard': leaderboard}

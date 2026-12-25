"""Things a kid holds, makes, grows and buys.  python things.py  ->  things.glb (used all over town) and decor.glb (for the house)"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
import kit; PLAIN = kit.emit
import film, build
def emit(V, F, c, local, mat='solid', smooth=False, jitter=.02):
    s = mat if mat != 'solid' else film.S['surf']; PLAIN(V, F, c, local, 'glow' if s == 'glow' else 'gloss' if s in ('gloss', 'metal') else 'solid', smooth, jitter)
kit.emit = emit
from furnish import *
import interiors as I, build
kit.emit = emit
pi = math.pi

# ------------------------------------------------------------------ in the hand, on the table, in the ground
def flour():
    with surf('linen'): rb(.14, .19, .09, 0, 0, 0, '#F1E6CF', .025); rb(.13, .03, .07, 0, .18, 0, '#E3D3B2', .012); rb(.1, .07, .004, 0, .06, .046, SKY, .002); 
    poly(star_pts(), .004, 0, .095, .049, IVORY, s=.025, b=0)
def egg(): 
    with surf('gloss'): sph(.034, 0, .04, 0, '#F3D9BD', sy=1.28, sub=3)
def milk():
    with surf('gloss'): lathe([(.045, 0), (.048, .01), (.048, .11), (.022, .16), (.022, .19)], c='#F7F9FA', seg=22); cyl(.026, .026, .022, 0, .185, 0, SKY, 18, b=.005); torus(.0485, .004, 0, .07, 0, SKY, 24, 5, rx=pi / 2)
def butter():
    with surf('gloss'): rb(.17, .012, .1, 0, 0, 0, IVORY, .005); rb(.12, .05, .06, 0, .012, 0, '#F6D66B', .01)
def sugar():
    with surf('gloss'): cyl(.05, .046, .1, 0, 0, 0, '#CFE6EC', 22, b=.01); cyl(.052, .052, .025, 0, .1, 0, HONEY, 22, b=.006); [rb(.022, .022, .022, x, .102 + y, z, '#FFFFFF', .004, ry=r) for x, y, z, r in ((0, .022, 0, .3),)]
def banana():
    with surf('gloss'): [tube([(math.cos(a) * .1 - .1, .02 + math.sin(a) * .1, z) for a in np.linspace(-.5, 1.1, 8)], .019, '#F4CF45', 9) for z in (-.02, .02)]; sph(.014, -.055, .108, 0, '#6B4A22')
def berries():
    with surf('gloss'): bowl(0, 0, 0, .07, IVORY); [sph(.018, math.cos(i * 2.4) * .012 * math.sqrt(i), .05 + .012 * (i % 3), math.sin(i * 2.4) * .012 * math.sqrt(i), (TERRA, '#5B6FB5')[i % 2], sub=2) for i in range(13)]
def mixbowl():
    with surf('gloss'): lathe([(.09, 0), (.1, .01), (.17, .08), (.2, .15), (.21, .155), (.195, .15), (.16, .085), (.08, .02), (0, .018)], c=SKY, seg=36)
def batter():
    with surf('gloss'): lathe([(.172, 0), (.1, .006), (0, .01)], c='#F2DBA2', seg=30)
def spoon():
    with surf('wood'): rod((0, .05, 0), (0, .38, 0), .009, HONEY, 9); sph(.034, 0, .03, 0, HONEY, sz=.35, sy=1.35)
def pan():
    with surf('gloss'): lathe([(.13, 0), (.15, .035), (.143, .035), (.125, .008), (0, .007)], c='#4B4744', seg=34)
    with surf('wood'): rod((.15, .03, 0), (.34, .05, 0), .014, WALNUT, 9)
def pancake():
    with surf('linen'): lathe([(0, 0), (.09, 0), (.102, .008), (.1, .018), (.085, .022), (0, .023)], c='#E0A24E', seg=26)
def stack():
    with surf('gloss'): cyl(.15, .14, .012, 0, 0, 0, IVORY, 34, b=.004)
    with surf('linen'): [lathe([(0, 0), (.09, 0), (.102, .008), (.1, .018), (.085, .022), (0, .023)], .004 * math.sin(i * 2), .012 + i * .022, .004 * math.cos(i * 3), shade('#E0A24E', 1 - .04 * (i % 2)), 26) for i in range(4)]
    with surf('gloss'): rb(.035, .014, .035, 0, .1, 0, '#F8DD7C', .005, ry=.4); lathe([(.07, 0), (.05, .004), (0, .006)], 0, .098, 0, '#A8581E', 22)
def cup():
    with surf('linen'): lathe([(.028, 0), (.042, .05), (.045, .055), (.03, .062), (0, .066)], c=('#C98F55', '#E7B877'), seg=24); lathe([(.0285, 0), (.043, .046)], 0, -.001, 0, ROSE, 24)
def icing():
    with surf('gloss'): lathe([(.044, 0), (.047, .012), (.036, .022), (.038, .03), (.024, .042), (.024, .048), (.006, .064), (0, .068)], c='#FFFFFF', seg=26)
def tray():
    with surf('metal'): rb(.42, .012, .28, 0, 0, 0, '#B9BEC4', .005); [torus(.047, .006, x * .13, .018, z * .13 - .065, '#C9CED4', 22, 6, rx=pi / 2) for x in (-1, 0, 1) for z in (0, 1)]
def cherry():
    with surf('gloss'): sph(.014, 0, .012, 0, '#C9302C', sub=2); rod((0, .024, 0), (.006, .05, 0), .0018, '#5E8A45', 5)
def puffs():
    with surf('gloss'): lathe([(.1, 0), (.15, .05), (.145, .05), (.095, .012), (0, .01)], c=TEAL, seg=30)
    with surf('linen'): [sph(.043, math.cos(i * 1.05) * (.07 if i < 6 else .03), .055 + (.045 if i > 5 else 0), math.sin(i * 1.05) * (.07 if i < 6 else .03), shade('#B8702E', rnd(.88, 1.12)), sub=3, noise=.03, seed=i) for i in range(9)]
def rodp():
    with surf('wood'): rod((0, 0, 0), (0, .28, 0), .016, TERRA, 10); rod((0, .28, 0), (0, 1.45, .12), .011, HONEY, 8, r2=.004)
    with surf('metal'): cyl(.035, .035, .03, .02, .22, 0, '#C9CDD2', 16, rz=pi / 2)
def bobber():
    with surf('gloss'): sph(.055, 0, .0, 0, IVORY, sub=3); lathe([(.0555, 0), (.045, .035), (.02, .053), (0, .056)], c='#E2412F', seg=24); cyl(.006, .006, .06, 0, .05, 0, INK, 8)
def fish_(c, fin, l=1.0, spots=None, belly=IVORY):
    with surf('gloss'):
        sph(.09, 0, 0, 0, c, sx=1.7 * l, sy=.95, sz=.5, sub=3); sph(.078, .012, -.022, 0, belly, sx=1.65 * l, sy=.8, sz=.5, sub=3); poly([(-.13 * l, 0), (-.25 * l, .085), (-.215 * l, 0), (-.25 * l, -.085)], .014, 0, 0, 0, fin, b=.004); poly([(-.06, .07), (.05, .078), (-.01, .135), (-.07, .125)], .012, 0, 0, 0, fin, b=.003)
        [poly([(0, 0), (-.07, .03), (-.07, -.04)], .008, .05, -.015, s * .045, fin, b=.002, ry=s * .5) for s in (-1, 1)]; [(sph(.017, .1 * l, .018, s * .033, '#FFFFFF', sub=2), sph(.0105, .108 * l, .019, s * .043, '#17110E', sub=2)) for s in (-1, 1)]
        for i in range(spots or 0): sph(.016, -.08 * l + i * .038, .03 - (i % 2) * .03, 0, shade(fin, .9), sz=2.9, sub=1)
def boot():
    with surf('leather'): cyl(.055, .06, .17, 0, .03, 0, '#7C5A3C', 20, b=.01); sph(.062, .055, .05, 0, '#7C5A3C', sx=1.5, sy=.75, sub=3); rb(.2, .022, .11, .03, 0, 0, '#3A2C22', .01); torus(.057, .01, 0, .2, 0, '#5E422B', 22, 6, rx=pi / 2)
def can():
    with surf('metal'): lathe([(.09, 0), (.095, .01), (.085, .17), (.075, .18), (.07, .17), (0, .165)], c=TEAL, seg=28); rod((.08, .05, 0), (.2, .17, 0), .014, TEAL, 10); lathe([(.012, 0), (.034, .035), (.034, .04), (0, .042)], .2, .165, 0, MUST, 18, rz=-.8); torus(.085, .009, -.06, .14, 0, MUST, 24, 7, arc=.62, rz=.9)
def sprout():
    with surf('leaf'): rod((0, 0, 0), (0, .07, 0), .006, '#7FB24A', 6); [leaf(Vector((0, .06, 0)), a, .5, .07, .03, '#8CC653') for a in (0, pi)]
def young():
    with surf('leaf'): rod((0, 0, 0), (0, .2, 0), .009, '#6FA644', 7); [leaf(Vector((0, .05 + i * .035, 0)), i * 2.4, .6, .13, .055, ('#6FA644', '#8CC653')[i % 2]) for i in range(6)]
def carrots():
    for i, (x, z) in enumerate(((-.13, .06), (.12, .1), (0, -.1))):
        with surf('gloss'): lathe([(0, -.02), (.045, 0), (.05, .03), (.02, .045), (0, .046)], x, 0, z, '#F08A32', 16)
        with surf('leaf'): [leaf(Vector((x, .04, z)), k * 1.26 + i, 1.15, .24, .035, ('#5E9E3E', '#86BE4E')[k % 2]) for k in range(5)]
def tomatoes():
    with surf('leaf'): rod((0, 0, 0), (0, .62, 0), .013, '#6FA644', 7); [leaf(Vector((0, .1 + i * .045, 0)), i * 2.4, .45, .19, .08, ('#4F9140', '#78B24A')[i % 2]) for i in range(11)]
    with surf('gloss'): [sph(.05, math.cos(a) * .11, y, math.sin(a) * .11, '#E0402C', sy=.88, sub=3) for a, y in ((.3, .26), (2.3, .36), (4.2, .3), (5.4, .46), (1.5, .5))]
def sunflowers():
    for x, z, h, r in ((-.12, .04, .82, .3), (.14, -.03, 1.0, -.2)):
        with surf('leaf'): rod((x, 0, z), (x, h, z), .014, '#6FA644', 7); [leaf(Vector((x, .15 + i * .15, z)), i * 2.6 + x, .5, .2, .1, '#6FA644') for i in range(4)]
        with at(x, h, z + .02, ry=r, rx=.25):
            with surf('leaf'): [(poly([(0, .06), (.034, .12), (0, .2), (-.034, .12)], .008, 0, 0, .0 if i % 2 else -.012, ('#F6C23C', '#EFA92E')[i % 2], rz=i * pi / 8, b=0)) for i in range(16)]
            with surf('felt'): sph(.082, 0, 0, 0, '#5A3820', sz=.35, sub=3)
def strawberries():
    with surf('leaf'): [leaf(Vector((0, .03, 0)), i * .9, .7, .2, .1, ('#4F9140', '#78B24A')[i % 2]) for i in range(7)]
    with surf('gloss'): [lathe([(0, 0), (.028, .025), (.036, .055), (.02, .072), (0, .072)], math.cos(a) * .17, .02, math.sin(a) * .17, '#D9303A', 14) for a in (.2, 1.5, 2.9, 4.1, 5.3)]
def crate():
    with surf('wood'): [rb(.44, .045, .02, 0, .02 + i * .06, s * .15, HONEY, .005) for i in range(3) for s in (-1, 1)]; [rb(.02, .045, .3, s * .22, .02 + i * .06, 0, HONEY, .005) for i in range(3) for s in (-1, 1)]; rb(.44, .015, .3, 0, 0, 0, WALNUT, .004)
def letter(): I.envelope(0, 0, 0, IVORY, 0, 1.4)
def parcel():
    with surf('linen'): rb(.26, .18, .2, 0, 0, 0, '#C99B62', .012)
    with surf('velvet'): rb(.265, .184, .03, 0, 0, 0, TERRA, .004); rb(.03, .184, .205, 0, 0, 0, TERRA, .004); [sph(.035, s * .035, .195, 0, TERRA, sx=1.3, sy=.6, sz=.6) for s in (-1, 1)]
def football():
    with surf('gloss'):
        sph(.17, 0, 0, 0, '#FAFAF7', sub=3); q = (1 + 5 ** .5) / 2
        for v in [Vector(p).normalized() for p in ((0, 1, q), (0, -1, q), (0, 1, -q), (0, -1, -q), (1, q, 0), (-1, q, 0), (1, -q, 0), (-1, -q, 0), (q, 0, 1), (q, 0, -1), (-q, 0, 1), (-q, 0, -1))]:
            u = v.cross(Vector((.3, .9, .2))).normalized(); w = v.cross(u); P = [v * .1722 + (u * math.cos(i * 2 * pi / 5) + w * math.sin(i * 2 * pi / 5)) * .062 for i in range(5)]; P = [p.normalized() * .1712 for p in P]; kit.emit([tuple(v * .1735)] + [tuple(p) for p in P], [[0, i + 1, (i + 1) % 5 + 1] for i in range(5)], '#22242C', T(), 'solid', False, 0)
def ballb(): I.ball3(0, 0, 0, .13)
def puck():
    with surf('gloss'): cyl(.055, .055, .018, 0, 0, 0, '#E2412F', 30, b=.005)
def mallet():
    with surf('gloss'): cyl(.075, .075, .022, 0, 0, 0, '#FFFFFF', 32, b=.007); lathe([(.05, .02), (.03, .035), (.024, .06), (.03, .08), (.022, .094), (0, .098)], c='#FFFFFF', seg=24)
def treat():
    with surf('linen'): rod((-.03, 0, 0), (.03, 0, 0), .013, '#C98F55', 9); [sph(.017, s * .034, 0, k * .012, '#C98F55', sub=2) for s in (-1, 1) for k in (-1, 1)]
def pupball():
    with surf('felt'): sph(.06, 0, 0, 0, '#C6DB4A', sub=3); [torus(.0605, .003, x, 0, 0, IVORY, 24, 4, ry=pi / 2 + x * 9) for x in (-.012, .012)]
def sponge():
    with surf('felt'): rb(.13, .06, .085, 0, 0, 0, '#F4D24F', .02)
def coin():
    with surf('metal'): cyl(.12, .12, .026, 0, 0, -.013, '#F0B73A', 30, b=.008, rx=pi / 2); poly(star_pts(), .036, 0, 0, 0, '#FFE08A', s=.062, b=.004)
def key():
    with surf('metal'): torus(.06, .016, 0, .12, 0, '#F0B73A', 26, 9); rod((0, .06, 0), (0, -.12, 0), .013, '#F0B73A', 10); rb(.045, .02, .016, .025, -.115, 0, '#F0B73A', .004); rb(.035, .02, .016, .02, -.075, 0, '#F0B73A', .004)
def arrow():
    poly([(-.13, .12), (.13, .12), (0, -.12)], .07, 0, 0, 0, '#FFC83D', b=.02, mat='glow')
def heart(): poly(heart_pts(), .06, 0, 0, 0, '#FF5C7A', b=.02, s=.12, mat='glow')
def cones(): 
    with surf('gloss'): lathe([(.1, .015), (.03, .24), (.018, .25), (0, .25)], c='#EE7B30', seg=22); rb(.24, .018, .24, 0, 0, 0, '#EE7B30', .008); lathe([(.071, 0), (.052, .05)], 0, .1, 0, IVORY, 22)
def basketb(): basket(0, 0, .13, .13)
def signp():
    with surf('wood'): rb(.03, .34, .03, 0, -.1, 0, WALNUT, .006); rb(.3, .16, .025, 0, .16, 0, HONEY, .015)
THINGS = dict(flour=flour, egg=egg, milk=milk, butter=butter, sugar=sugar, banana=banana, berries=berries, bowl=mixbowl, batter=batter, spoon=spoon, pan=pan, pancake=pancake, stack=stack, cup=cup, icing=icing, tray=tray, cherry=cherry, puffs=puffs, rod=rodp, bobber=bobber,
    fish_sun=lambda: fish_('#F2A03A', '#E2622F', 1, 3), fish_blue=lambda: fish_('#4C8FC4', '#2F5F9A', 1.12), fish_pink=lambda: fish_('#EE93A8', '#C75A7C', .85, 4), fish_green=lambda: fish_('#6FA85A', '#3E7440', 1.2, 5), fish_gold=lambda: fish_('#FFCF4A', '#F2A21E', 1.05, belly='#FFE9A0'), boot=boot, can=can, sprout=sprout, young=young, carrot=carrots, tomato=tomatoes, sunflower=sunflowers, strawberry=strawberries, crate=crate, letter=letter, parcel=parcel, football=football, ball=ballb, puck=puck, mallet=mallet, treat=treat, pupball=pupball, sponge=sponge, coin=coin, key=key, arrow=arrow, heart=heart, cone=cones, basket=basketb)

# ------------------------------------------------------------------ for the house
def vaseflowers(): 
    with surf('wood'): cyl(.17, .17, .03, 0, .38, 0, HONEY, 26, b=.01); [rod((math.cos(a) * .15, 0, math.sin(a) * .15), (math.cos(a) * .1, .38, math.sin(a) * .1), .015, HONEY, 8) for a in (.5, 2.6, 4.7)]
    with at(0, .41, 0, s=.8): I.vase(0, 0, 0)
def nightstar():
    with surf('wood'): cyl(.12, .13, .04, 0, 0, 0, WALNUT, 28, b=.012); rod((0, .04, 0), (0, .5, 0), .014, MUST, 9)
    poly(star_pts(), .14, 0, .78, 0, '#FFDD85', b=.05, s=.3, mat='glow')
def rainbow():
    with surf('rug'):
        for i, c in enumerate(('#E2604A', '#EE9A3C', '#F3CF55', '#6FAE62', '#4C8FC4', '#8A6BC8')): r = .9 - i * .12; poly([(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, pi, 26)] + [((r - .12) * math.cos(a), (r - .12) * math.sin(a)) for a in np.linspace(pi, 0, 26)], .02, 0, .01, .45, c, b=0, rx=-pi / 2)
def shelfy(): I.ledger(0, 0, 0, .95, 1.15, HONEY, 3); spines(-.12, .035, 0, .6, h=.26); spines(.1, .42, 0, .55, h=.26); bookstack(-.25, .42, 0, 3); bear(-.24, .8, 0, .1, .6); globe(.22, .8, 0, .5); plant(0, 0, 1.15, .5, TEAL, 'trail')
def bigbear(): bear(0, 0, 0, 0, 2.7, '#C58A52', TERRA)
def globestand(): 
    with surf('wood'): [rod((math.cos(a) * .2, 0, math.sin(a) * .2), (math.cos(a) * .06, .42, math.sin(a) * .06), .018, WALNUT, 8) for a in (.5, 2.6, 4.7)]
    with surf('gloss'): globe(0, .38, 0, 1.7)
def telescope():
    with surf('wood'): [rod((math.cos(a) * .32, 0, math.sin(a) * .32), (0, .78, 0), .018, WALNUT, 8) for a in (.5, 2.6, 4.7)]
    with surf('metal'), at(0, .84, 0, rx=-.55): cyl(.075, .075, .5, 0, 0, -.2, TEAL, 24, rx=pi / 2, b=.01); cyl(.095, .095, .14, 0, 0, .28, MUST, 24, rx=pi / 2, b=.015); cyl(.045, .045, .2, 0, 0, -.38, MUST, 20, rx=pi / 2, b=.008); sph(.05, 0, -.06, 0, MUST)
def tank():
    with surf('wood'): rb(1.0, .5, .4, 0, 0, 0, WALNUT, .02); [rb(.45, .38, .02, s * .235, .06, .2, shade(WALNUT, 1.3), .01) for s in (-1, 1)]
    with at(0, .5, 0): I.fishtank(.92, .5, .34)
def tent():
    with surf('linen'): [sheet(lambda u, v, s=s: (s * (.75 * (1 - v)), 1.35 * v, (u - .5) * 1.5), 8, 8, (TEAL, '#3D7F86')[s > 0]) for s in (-1, 1)]; sheet(lambda u, v: ((u - .5) * 1.5 * (1 - v), 1.35 * v, -.74), 8, 8, shade(TEAL, .8))
    with surf('wood'): [rod((s * .78, 0, z), (-s * .06, 1.45, z), .016, HONEY, 8) for s in (-1, 1) for z in (-.76, .76)]; rod((0, 1.36, -.78), (0, 1.36, .78), .016, HONEY, 8)
    with surf('velvet'): pillow(1.2, .12, 1.3, 0, .07, 0, ROSE, pinch=.2); pillow(.4, .15, .3, .2, .18, -.4, MUST)
    fairy((0, 1.33, .74), (0, 1.33, -.7), 7, .05)
def easel():
    with surf('wood'): [rod((s * .34, 0, .16), (s * .08, 1.35, -.06), .017, HONEY, 8) for s in (-1, 1)]; rod((0, 0, -.42), (0, 1.3, -.06), .017, HONEY, 8); rb(.72, .03, .12, 0, .55, .12, HONEY, .008)
    with at(0, .86, .1, rx=-.16): pic(0, 0, 0, .62, .52, 0, 'boat', IVORY)
    [jar(-.22 + k * .15, .58, .12, c, .06, .032, c) for k, c in enumerate((TERRA, MUST, TEAL, NAVY))]
def drumset():
    for x, z, r, h, c in ((-.3, .05, .19, .4, TERRA), (.26, .08, .22, .46, TEAL), (0, -.22, .16, .56, MUST)):
        with surf('gloss'): cyl(r, r, h, x, 0, z, c, 28, b=.01); [torus(r * 1.02, .013, x, y, z, '#D8DCE0', 28, 7, rx=pi / 2) for y in (.03, h - .01)]
        with surf('linen'): cyl(r * .97, r * .97, .012, x, h - .002, z, '#F7F1E2', 28)
    with surf('metal'): rod((.55, 0, -.2), (.55, .85, -.2), .012, '#C9CDD2', 8); lathe([(0, .02), (.2, 0), (.2, .006), (0, .03)], .55, .85, -.2, '#E3B03E', 28, rz=.15)
def guitarstand():
    with surf('gloss'): guitar(0, .02, .1, 0, -.16, '#C97F3A')
    with surf('wood'): [rod((s * .16, 0, .2), (0, .5, -.08), .014, WALNUT, 8) for s in (-1, 1)]; rod((0, 0, -.3), (0, .5, -.08), .014, WALNUT, 8)
def castle():
    with surf('stone'): 
        st = '#D9CDB8'; rb(1.0, .5, .8, 0, 0, 0, st, .02); [(cyl(.17, .17, .85, a * .5, 0, b * .4, shade(st, .95), 20, b=.01), cyl(.2, .2, .07, a * .5, .84, b * .4, st, 20, b=.01)) for a in (-1, 1) for b in (-1, 1)]; [rb(.1, .09, .1, -.36 + i * .18, .49, z, st, .015) for i in range(5) for z in (.36, -.36)]
    with surf('gloss'): [lathe([(.22, 0), (.1, .22), (0, .42)], a * .5, .9, b * .4, TERRA if a * b > 0 else TEAL, 22) for a in (-1, 1) for b in (-1, 1)]
    with surf('wood'): poly(arch_pts(.3, .34), .03, 0, .01, .4, WALNUT, b=.01)
    poly(star_pts(), .03, 0, .42, .41, MUST, s=.06, b=.004)
def rocket():
    with surf('gloss'):
        lathe([(.12, .18), (.2, .35), (.25, .7), (.2, 1.05), (.1, 1.28), (0, 1.38)], c=IVORY, seg=32); lathe([(.205, 0), (.1, .24), (0, .35)], 0, 1.035, 0, TERRA, 32); cyl(.13, .09, .1, 0, .1, 0, '#8A8F98', 24, b=.01); torus(.09, .02, 0, .78, .235, MUST, 28, 8); disc(.085, 0, .78, .238, SKY)
        [poly([(0, 0), (.24, -.22), (.24, .02), (0, .3)], .04, math.cos(a) * .19, .3, -math.sin(a) * .19, TERRA, ry=a, b=.012) for a in (.5, 2.6, 4.7)]; torus(.243, .016, 0, .55, 0, TEAL, 32, 7, rx=pi / 2)
def robot(): prop('robot', 0, 0, 0, 0, h=.95, mat='gloss')
def bounce():
    with surf('gloss'): torus(.55, .035, 0, .3, 0, TEAL, 44, 10, rx=pi / 2); [rod((math.cos(a) * .55, 0, math.sin(a) * .55), (math.cos(a) * .55, .3, math.sin(a) * .55), .022, '#C9CDD2', 9) for a in [i * pi / 3 for i in range(6)]]
    with surf('linen'): cyl(.47, .47, .012, 0, .285, 0, '#2B2A5E', 40); poly(star_pts(), .004, 0, .299, 0, MUST, s=.24, b=0, rx=-pi / 2); torus(.51, .045, 0, .305, 0, MUST, 44, 8, rx=pi / 2)
def goal():
    with surf('gloss'): [rod(a, b, .025, '#FBFBF8', 10) for a, b in (((-.6, 0, .2), (-.6, .8, .2)), ((.6, 0, .2), (.6, .8, .2)), ((-.6, .8, .2), (.6, .8, .2)), ((-.6, .8, .2), (-.6, 0, -.25)), ((.6, .8, .2), (.6, 0, -.25)), ((-.6, 0, -.25), (.6, 0, -.25)))]
    with surf('linen'): [rod((-.6 + i * .15, .8, .2), (-.6 + i * .15, 0, -.25), .004, IVORY, 4) for i in range(1, 8)]; [rod((-.6, .8 - i * .13, .2 - i * .075), (.6, .8 - i * .13, .2 - i * .075), .004, IVORY, 4) for i in range(1, 6)]
    with at(.25, .17, .4): football()
def cabinet(): I.arcade(0, 0, 0, PLUM, 'CHAMP', 5)
def cakestand():
    with surf('gloss'): lathe([(.13, 0), (.12, .02), (.03, .05), (.025, .42), (.05, .45), (.26, .46), (.26, .48), (0, .48)], c=IVORY, seg=36)
    with surf('linen'): cyl(.2, .2, .13, 0, .48, 0, '#C98F55', 34, b=.015)
    with surf('gloss'): cyl(.205, .205, .04, 0, .59, 0, ROSE, 34, b=.018); [sph(.02, math.cos(i * pi / 4) * .15, .645, math.sin(i * pi / 4) * .15, '#C9302C', sub=2) for i in range(8)]
def sunpot():
    with surf('gloss'): lathe([(.13, 0), (.19, .26), (.205, .27), (.205, .31), (.17, .31), (.16, .28), (0, .27)], c=TERRA, seg=30)
    with at(0, .27, 0): sunflowers()
def postbox():
    with surf('gloss'): lathe([(.19, 0), (.19, .05), (.165, .07), (.165, .78), (.2, .81), (.2, .86), (.15, .97), (0, 1.02)], c='#C93F31', seg=30); rb(.2, .028, .03, 0, .68, .152, '#2A1A16', .006); rb(.24, .085, .02, 0, .47, .16, IVORY, .008)
    text('POST', .068, 0, .512, .173, '#C93F31', .004)
def mounted():
    with surf('wood'): poly([(.38 * math.cos(a), .25 * math.sin(a)) for a in np.linspace(0, 2 * pi, 36)[:-1]], .05, 0, 1.0, 0, WALNUT, b=.015); rod((0, .02, -.02), (0, .85, -.02), .025, WALNUT, 10); cyl(.2, .2, .04, 0, 0, -.02, WALNUT, 28, b=.012)
    with at(0, 1.0, .07, s=1.6): fish_('#FFCF4A', '#F2A21E', 1.05, belly='#FFE9A0')
def ballstand():
    with surf('metal'): cyl(.16, .17, .04, 0, 0, 0, NAVY, 30, b=.012); lathe([(.05, .04), (.03, .1), (.03, .42), (.09, .5), (.1, .52)], c=MUST, seg=24)
    with at(0, .66, 0): football()
def keyboard():
    with surf('gloss'): rb(1.1, .09, .32, 0, .6, 0, '#2F3140', .025); rb(1.0, .015, .17, 0, .69, .06, '#FBF8F0', .004); [rb(.024, .014, .1, -.46 + i * .066, .702, .025, '#17181F', .003) for i in range(15) if i % 7 not in (2, 6)]; [cyl(.016, .016, .012, -.4 + i * .1, .69, -.09, c, 12) for i, c in enumerate((TERRA, MUST, TEAL, SKY))]
    with surf('metal'): [rod((s * .4, 0, -s2 * .14), (s * .4, .6, s2 * .14), .014, '#8A8F98', 8) for s in (-1, 1) for s2 in (-1, 1)]
DECOR = dict(beanred=lambda: I.beanie(0, 0, TERRA), beanblue=lambda: I.beanie(0, 0, TEAL), fern=lambda: plant(0, 0, 0, 1.0, MUST, 'fern'), monstera=lambda: plant(0, 0, 0, 1.1, IVORY, 'monstera'), flowers=vaseflowers, lamp=lambda: lamp_floor(0, 0), star=nightstar, rug=lambda: roundrug(0, 0, .95, [TERRA, IVORY, TERRA, MUST, TERRA]), rainbow=rainbow, shelf=shelfy, chair=lambda: easychair(0, 0, 0, SAGE, 'velvet'), bigbear=bigbear, globe=globestand, telescope=telescope, tank=tank, tent=tent, easel=easel, drums=drumset, guitar=guitarstand, castle=castle, rocket=rocket, robot=robot, bounce=bounce, goal=goal, arcade=cabinet, cake=cakestand, sunpot=sunpot, postbox=postbox, bigfish=mounted, football=ballstand, keyboard=keyboard)

# ------------------------------------------------------------------ for the Bible stories
import stories as Y
def hammer():
    with surf('wood'): cyl(.018, .022, .34, 0, -.1, 0, HONEY, 12, .004)
    with surf('metal'): rb(.2, .075, .075, 0, .2, 0, '#7F8894', .014)
def board():
    with surf('oak'): rb(1.5, .28, .06, 0, -.14, 0, '#C08A52', .015)
    with surf('metal'): [cyl(.016, .02, .05, s * .62, y, .03, '#8A8F98', 10, rx=pi / 2) for s in (-1, 1) for y in (-.07, .07)]
def peg():
    with surf('wood'): cyl(.045, .03, .3, 0, 0, 0, '#E3A33B', 14, .008, rx=pi / 2); cyl(.065, .065, .05, 0, 0, .28, '#F2C14E', 16, .01, rx=pi / 2)
def basketof(kind): return lambda: Y.crate_of(0, 0, kind)
def staff():
    with surf('bark'): tube([(0, -1.0, 0), (.012, -.4, 0), (-.01, .2, 0), (.01, .75, 0), (0, .98, 0)], .026, '#8A5F3A', 10); tube([(0, .97, 0), (.02, 1.1, 0), (.1, 1.16, 0), (.17, 1.09, 0), (.15, 1.0, 0)], .024, '#8A5F3A', 10)
def tambourine():
    with surf('wood', 1.3): torus(.19, .022, 0, 0, 0, '#C8553D', 44, 9, rx=0); torus(.19, .022, 0, 0, .035, '#C8553D', 44, 9, rx=0)
    with surf('leather'): cyl(.185, .185, .006, 0, 0, .045, '#F6E8CB', 36, rx=pi / 2)
    with surf('metal'): [cyl(.034, .034, .008, math.sin(a) * .215, math.cos(a) * .215, .012 + k * .014, '#F0B73A', 14, .002, rx=pi / 2) for a in [i * pi / 4 for i in range(8)] for k in (0, 1)]
    with surf('gloss'): poly(star_pts(), .004, 0, 0, .052, MUST, s=.09, b=.001)
def bigbook():
    """The way in: a great open book on a stand, taller than a kid."""
    with surf('oak'): [rod((s * .62, 0, .28), (s * .4, 1.02, -.02), .045, WALNUT, 10) for s in (-1, 1)]; rod((0, 0, -.5), (0, 1.1, -.12), .045, WALNUT, 10); rb(1.5, .07, .16, 0, .56, .2, WALNUT, .02)
    with at(0, .62, .14, rx=-.3):
        with surf('leather'): rb(1.86, 1.26, .05, 0, 0, -.05, '#7A2E2A', .025); [poly(star_pts(), .01, s * .86, y, .0, MUST, s=.05, b=.002) for s in (-1, 1) for y in (.06, 1.2)]
        with surf('linen'):
            for s in (-1, 1): sheet(lambda u, v, s=s: (s * (.012 + u * .88), .04 + v * 1.18, .012 + .1 * math.sin(min(1, u * 1.1) * pi) ** .7 * (1 - u * .45)), 14, 2, '#FFF6E0', flip=s < 0)
        for s in (-1, 1):
            hh = lambda u: .012 + .1 * math.sin(min(1, u * 1.1) * pi) ** .7 * (1 - u * .45) + .006
            if s > 0: [plane(.62 if k % 4 else .4, .02, .46 - (0 if k % 4 else .11), .24 + k * .085, .098, '#B9A98F') for k in range(11)]
            else:  # a little ark on the water, with a rainbow
                c = -.46; z = .1; [torus(.3 - i * .035, .017, c, .62, z, k, 26, 6, arc=.5, mat='glow') for i, k in enumerate(('#E8504A', '#F6D04D', '#6CC06A', '#4D9BE0'))]
                poly([(-.24, .16), (-.17, 0), (.17, 0), (.24, .16)], .03, c, .5, z, '#8A5530', b=.006); poly([(-.14, 0), (.14, 0), (.14, .1), (0, .19), (-.14, .1)], .025, c, .65, z, '#C08A52', b=.005); [poly([(-.36, 0), (.36, 0)] + [(.36 - .72 * i / 12, .07 + .018 * math.sin(i * 1.7 + j)) for i in range(13)], .03, c, .42 - j * .06, z + .01 + j * .012, k, b=.004) for j, k in enumerate(('#6FB8D8', '#4C93C4'))]
        with surf('velvet'): rb(.07, .5, .012, 0, -.26, .05, TERRA, .004)
def toyark():
    with at(0, 0, 0):
        with surf('wood', 1.3):
            for s in (-1, 1): sheet(lambda u, v: ((u - .5) * 1.0 * (.72 + .28 * v), .06 + .28 * v + .1 * abs(u * 2 - 1) ** 3 * v, s * .22 * math.sin(max(.02, v) * pi / 2) * max(0, math.cos((u - .5) * pi)) ** .5), 22, 7, '#A5683C', flip=s < 0)
            rb(.78, .03, .32, 0, .32, 0, HONEY, .008); rb(.46, .2, .24, 0, .35, 0, '#D9A860', .012); [rb(.54, .02, .2, 0, .6, s * .08, TERRA, .006, rx=s * .62) for s in (-1, 1)]; rb(.6, .06, .3, 0, 0, 0, WALNUT, .02)
        with surf('gloss', 1.5): I.giraffe(-.33, .35, .04); I.elephant(.33, .35, .03)
        [rb(.07, .07, .01, x, .42, .12, '#FFE08A', .004, mat='glow') for x in (-.13, 0, .13)]
def plushlion():
    with at(0, .02, 0, s=.62):
        c = '#E2A44E'
        with surf('knit'): sph(.34, 0, .36, 0, c, sy=1.05, sub=3); sph(.2, 0, .34, .2, '#F8E4B8', sub=3, sz=.7); sph(.3, 0, .88, .06, c, sub=4); [sph(.11, s * .24, .1, .3, c, sub=3, sz=1.25) for s in (-1, 1)]; [sph(.1, s * .33, .42, .14, c, sub=3, sy=1.4) for s in (-1, 1)]; sph(.12, 0, .8, .3, '#F8E4B8', sub=3, sy=.8, sz=.7); [sph(.075, s * .22, 1.13, .06, c, sub=3) for s in (-1, 1)]
        with surf('felt'): [sph(.105, math.sin(a) * .31, .88 + math.cos(a) * .31, -.02, ('#9A5226', '#B5652F')[i % 2], sub=2, sz=.8) for i, a in enumerate(np.linspace(0, 2 * pi, 15, endpoint=False))]
        with surf('gloss'): [sph(.03, s * .1, .94, .325, '#231815', sub=2) for s in (-1, 1)]; sph(.036, 0, .86, .385, '#7A3E34', sub=2, sx=1.4, sy=.8); poly(heart_pts(), .012, 0, .42, .335, TERRA, s=.07, b=.003)
def songstand():
    with surf('oak'): cyl(.2, .22, .05, 0, 0, 0, WALNUT, 28, .012); rod((0, .04, 0), (0, .46, 0), .02, WALNUT, 9)
    with at(0, .66, 0): tambourine()
    with surf('linen', 1.3): [tube([(s * .18, .52, .05), (s * .24, .36, .08), (s * .2, .2, .1)], .012, k, 6) for s, k in ((-1, TEAL), (1, MUST), (-.8, ROSE))]
TALES = dict(hammer=hammer, board=board, peg=peg, apples=basketof('apples'), corn=basketof('corn'), hay=basketof('hay'), staff=staff, tambourine=tambourine, bigbook=bigbook)
DECOR.update(toyark=toyark, plushlion=plushlion, songstand=songstand)

def make(name, table):
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.reset(); keys = list(table)
    for k in keys:
        with group(k): table[k]()
    A = kit.acc(); size = {}
    for (g, m), ps in A.g.items():
        v = np.concatenate([p[0] for p in ps]); lo, hi = v.min(0), v.max(0); s = size.get(g); size[g] = [np.minimum(lo, s[0]), np.maximum(hi, s[1])] if s else [lo, hi]
    objs = kit.build(); build.assign(objs)
    for o in objs: i = keys.index(o['grp']); o.location = ((i % 8) * 4, (i // 8) * 4, 0)
    w = bpy.data.worlds.new('ao'); bpy.context.scene.world = w; w.light_settings.distance = .5 if name == 'decor' else .12
    fl = bpy.data.meshes.new('f'); fl.from_pydata([(-3, -3, 0), (40, -3, 0), (40, 40, 0), (-3, 40, 0)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('f', fl)
    if name == 'decor': bpy.context.collection.objects.link(fo)
    build.bake(objs, 'AO', 48); tone = lambda L: .5 + .5 * np.clip(L * 1.15, 0, 1)
    build.glb(f'{build.WORK}/{name}.glb', {o.name: build.pull(o, tone) for o in objs}, True); by = {}
    for o in objs: by[o['grp']] = by.get(o['grp'], 0) + build.tris([o])
    print(name, sum(by.values()), by); print({k: [round(float(x), 2) for x in (max(-a[0], b[0]), b[1], max(-a[2], b[2]))] for k, (a, b) in size.items()})
if __name__ == '__main__':
    for n, t in (('things', THINGS), ('decor', DECOR), ('props', TALES)):
        if len(sys.argv) < 2 or n in sys.argv: make(n, t)

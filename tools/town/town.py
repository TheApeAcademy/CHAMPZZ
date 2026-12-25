"""The outside of Champ Town: every building, park and prop, at walking scale."""
from kit import *
import kit
# the town's colours: the brand's, with the sun on them
BLUE, GOLD, CORAL, POST = '#2C62CF', '#EBAE40', '#EB6242', '#2D4A4C'
MW, MD = 66, 110
def W(x, y): return ((x / 100 - .5) * MW, (y / 100 - .5) * MD)
PLACES = dict(**{'class': (34, 18), 'messages': (75, 16), 'ears': (14, 22), 'game': (73, 33), 'profile': (36, 47), 'bible': (80, 58), 'home': (32, 76), 'leaderboard': (78, 85)})
PATH = [(57, -2), (53, 7), (47, 17), (44, 25), (47, 31), (55, 37), (59, 43), (58, 50), (50, 56), (45, 62), (47, 70), (55, 76), (57, 83), (54, 90), (51, 97), (50, 106)]
SQUARE = (5.3, -1.0, 7.2)
SPURS = [((44, 25), (34, 26)), ((34, 26), (17, 28)), ((50, 21), (75, 24)), ((55, 37), (73, 42)), ((50, 52), (36, 54.5)), ((58, 52), (80, 65)), ((47, 70), (40, 80)), ((40, 80), (32, 85)), ((57, 83), (68, 93)), ((68, 93), (78, 93)), ((45, 62), (22, 61)), ((55, 76), (68, 74)), ((40, 80), (16, 80)), ((36, 54.5), (24, 50))]
POND = (-22.5, -5.5, 8.2, 6.2)
PITCH = (22, 24.5, 9.5, 6.2)
PLAY = (-22.5, 13.5)

# ------------------------------------------------------------------ buildings
def schoolhouse():
    solid(11.4, 7.4, h=.35); [solid(3.4 + i * .5, 0.6, 0, 4.55 + i * 0.5, 0.39 - i * .13) for i in range(3)]
    brick = '#C9573B'; roof = '#2C4C8C'
    box(11.4, .35, 7.4, 0, 0, 0, STONE, b=.08); box(10.4, 5.2, 6.4, 0, .3, 0, (shade(brick, .85), brick), b=.05)
    for s in (1, -1): stones(9.8, 4.8, 0, .5, s * 3.2, brick, ry=0 if s > 0 else math.pi, n=46, size=.5)
    for s in (1, -1): stones(6, 4.8, s * 5.2, .5, 0, brick, ry=s * math.pi / 2, n=26, size=.5)
    box(10.7, .22, 6.7, 0, 2.95, 0, CREAM, b=.05); box(10.8, .3, 6.8, 0, 5.35, 0, CREAM, b=.08)
    gable_roof(10.4, 6.4, 0, 5.6, 0, 2.7, roof, end=(brick, shade(brick, 1.1)))
    for x in (-4, -2.5, 2.5, 4):
        window(x, .95, 3.2, .95, 1.5, arch=True); window(x, 3.5, 3.2, .95, 1.35, box_c=[CORAL, GOLD, '#FFFFFF'] if abs(x) > 3 else None)
    for z in (-1.6, 1.6):
        for s in (1, -1): window(s * 5.2, 1, z, 1, 1.5, ry=s * math.pi / 2, arch=True); window(s * 5.2, 3.5, z, 1, 1.3, ry=s * math.pi / 2)
    # clock tower
    box(3.2, 8.6, 2.2, 0, .3, 2.7, (shade(brick, .9), shade(brick, 1.08)), b=.05); stones(2.9, 7.6, 0, 3, 3.81, brick, n=16, size=.45)
    for y in (3.1, 6.2, 8.8): box(3.5, .25, 2.5, 0, y, 2.7, CREAM, b=.06)
    cyl(.95, .95, .16, 0, 7.55, 3.75, GOLD, 28, b=.03, rx=math.pi / 2); cyl(.8, .8, .2, 0, 7.55, 3.76, '#FFFDF7', 28, rx=math.pi / 2, mat='glow')
    for i in range(12): a = i * math.pi / 6; box(.05, .14, .03, math.sin(a) * .66, 7.48 + math.cos(a) * .66, 3.98, INK, b=0, rz=-a)
    box(.07, .5, .04, .0, 7.55, 3.99, INK, b=0); box(.42, .07, .04, .18, 7.5, 3.99, INK, b=0)
    for sx in (-1, 1):
        for sz in (-1, 1): box(.28, 1.5, .28, sx * 1.2, 9.05, 2.7 + sz * .8, CREAM, b=.04)
    lathe([(.62, 0), (.5, .2), (.38, .6), (.2, .75), (0, .78)], 0, 9.25, 2.7, GOLD, 18); sph(.12, 0, 9.2, 2.7, GOLD)
    cyl(2.5, .06, 2.2, 0, 10.5, 2.7, roof, 4, ry=math.pi / 4, smooth=False); sph(.2, 0, 12.75, 2.7, GOLD); poly(star_pts(), .1, 0, 13.25, 2.7, GOLD, s=.42)
    door(0, .35, 3.85, 1.8, 2.5, BLUE)
    # giant pencils hold up the porch
    for sx, c in ((-1, GOLD), (1, CORAL)):
        with at(sx * 1.95, 0, 4.9):
            cyl(.32, .32, 3.1, 0, .5, 0, c, 6, smooth=False); cyl(.34, .34, .22, 0, .36, 0, '#C9CDD8', 12); cyl(.32, .32, .3, 0, .1, 0, PINK, 12, b=.06)
            cyl(.32, .08, .55, 0, 3.6, 0, WOODL, 6, smooth=False); cyl(.09, 0, .2, 0, 4.12, 0, INK, 6)
    box(4.6, .7, .25, 0, 2.95, 4.9, INK, b=.08); text('MY CLASS', .58, 0, 3.3, 5.05, GOLD, .06, width=4.1)
    for i in range(3): box(3.4 + i * .5, .13, .6, 0, .26 - i * .13, 4.55 + i * .5, STONE, b=.03)
    # flag, benches, bike rack
    rod((-6.4, 0, 4.2), (-6.4, 6, 4.2), .06, CREAM); sph(.12, -6.4, 6.05, 4.2, GOLD); box(1.5, .9, .04, -5.6, 4.95, 4.2, BLUE, b=0, mat='leaf'); poly(star_pts(), .06, -5.6, 5.4, 4.2, GOLD, s=.3, b=0, mat='leaf')
    for x in (-4, 4): bush(x, 3.9, .55, seed=int(x)); bush(x * 1.2, 3.8, .45, flowers=GOLD, seed=3)
    solid(10.6, 6.6); solid(3.4, 1.4, 0, 3.2); solid(.7, .7, -1.95, 4.9, 4); solid(.7, .7, 1.95, 4.9, 4); solid(.3, .3, -6.4, 4.2)
    spot('door:class', 0, 5.3, 1.4, r=1.7)
def cabin():
    solid(8.6, 7, 0, .3, .4); [solid(2.6 + i * .5, 0.5, 0, 5.25 + i * 0.42, 0.38 - i * .13) for i in range(3)]
    log = '#A5693C'; roof = '#3F7D55'
    box(8.6, .4, 7, 0, 0, .3, STONE, b=.08)
    for i in range(9):
        y = .62 + i * .4
        for z in (-2.7, 2.7): rod((-4.1, y, z), (4.1, y, z), .225, shade(log, rnd(.86, 1.12)), 8)
        for x in (-3.7, 3.7): rod((x, y + .2, -3.1), (x, y + .2, 3.1), .225, shade(log, rnd(.86, 1.12)), 8)
        for z in (-2.7, 2.7):
            for x in (-4.12, 4.12): cyl(.18, .18, .03, x, y, z, WOODL, 8, rz=math.pi / 2)
    box(7.2, 3.8, 5.2, 0, .4, 0, WOODD, b=0)
    gable_roof(7.6, 6, 0, 4.1, 0, 2.6, roof, eave=.7, end=(log, WOODL))
    with at(-2.4, 0, -1.2):
        for i in range(17): box(1.25 + rnd(-.08, .08), .44, 1.1 + rnd(-.08, .08), 0, i * .42, 0, shade('#9C948A', rnd(.85, 1.12)), b=.08)
        box(1.5, .2, 1.35, 0, 7.1, 0, STONED, b=.05)
    # porch
    planks(7.8, .16, 2.2, 0, .32, 3.9, WOODL)
    for x in (-3.6, -1.3, 1.3, 3.6): box(.24, 2.7, .24, x, .4, 4.8, WOOD, b=.04)
    box(7.8, .24, .3, 0, 3.05, 4.8, WOOD, b=.05); shingles(8.2, 2.5, 0, 3.75, 2.75, .27, roof)
    for a, b in ((-3.6, -1.3), (1.3, 3.6)):
        box(b - a, .1, .12, (a + b) / 2, 1.2, 4.8, WOODL, b=.02)
        for i in range(7): box(.07, .75, .07, a + (i + .5) * (b - a) / 7, .45, 4.8, WOODL, b=.01)
    door(0, .45, 2.86, 1.5, 2.3, CORAL, arch=False)
    window(-2.4, 1.3, 2.86, 1.2, 1.2, shutters=roof); window(2.4, 1.3, 2.86, 1.2, 1.2, shutters=roof)
    window(0, 4.55, 2.95, 1, 1, arch=True, sill=False); window(3.85, 1.4, 0, 1.4, 1.2, ry=math.pi / 2); window(-3.85, 1.4, .9, 1.2, 1.2, ry=-math.pi / 2)
    box(3.4, .6, .16, 0, 2.86, 5.02, INK, b=.06); text('MY TEACHER', .44, 0, 3.16, 5.12, GOLD, .05, width=3)
    prop('lounge', 2.5, .48, 3.9, ry=-.3, h=1.1); potplant(-2.9, 4.2, .48, 1.1, CORAL)
    for x in (-3.2, 3.2): sph(.17, x, 2.75, 4.8, '#FFE9A8', mat='glow')
    # giant letterbox
    with at(5.6, 0, 3.6, ry=-.35):
        box(.18, 1.2, .18, 0, 0, 0, WOOD, b=.03); box(1.1, .55, .7, 0, 1.15, 0, BLUE, b=.05); cyl(.35, .35, 1.1, -.55, 1.7, 0, BLUE, 18, rz=-math.pi / 2); poly(round_pts(.72, .5, .04, 2), .04, 0, 1.5, .37, CREAM, b=.01); poly([(-.36, .25), (.36, .25), (0, -.02)], .05, 0, 1.5, .38, CORAL, b=0); box(.06, .5, .1, .6, 1.5, .2, CORAL, b=.01)
    for i in range(3): rod((-5.3, .25 + (i == 2) * .4, 1.2 + i * .45 - (i == 2) * .7), (-4.4, .25 + (i == 2) * .4, 1.2 + i * .45 - (i == 2) * .7), .22, WOODL, 10)
    for i in range(3): box(2.6, .13, .5, 0, .25 - i * .12, 5.25 + i * .42, STONE, b=.03)
    solid(8, 6.1); solid(2.3, .3, -2.45, 4.8, 1.3); solid(2.3, .3, 2.45, 4.8, 1.3); solid(.8, .9, 2.5, 3.9, 1.2); solid(1.2, .8, 5.6, 3.6, 2); spot('door:messages', 0, 3.6, 1.4, r=1.5)
def heart_tree():
    bark = '#A9704A'
    lathe([(2.9, 0), (2.2, .5), (1.75, 1.4), (1.5, 2.8), (1.45, 4), (1.7, 5.2), (1.2, 5.6)], c=(shade(bark, .8), bark), seg=14)
    for i in range(9):
        a = i * .698 + .35
        if abs(math.sin(a) - 1) < .12: continue
        tube([(math.cos(a) * 1.7, 1, math.sin(a) * 1.7), (math.cos(a) * 2.7, .35, math.sin(a) * 2.7), (math.cos(a) * 3.8, -.1, math.sin(a) * 3.6)], .34, bark, 8)
    for a, l in ((.4, 3.2), (2.6, 3.1), (4.2, 2.6), (5.4, 2.7), (1.5, 2)): tube([(0, 4.6, 0), (math.cos(a) * l * .5, 6, math.sin(a) * l * .4), (math.cos(a) * l, 7.4, math.sin(a) * l * .5)], .42, bark, 8)
    # heart-shaped canopy built of leaf clouds
    for i, (px, py) in enumerate([(p[0] * k, p[1] * k) for k in (1, .62, .25) for p in heart_pts(int(18 * k) + 3)]):
        r = 1.25 + rnd(-.2, .25); leafy(r, px * 4.5, 8.6 + py * 3.9, rnd(-1, 1) + (1 if i % 2 else -.6), ('#C9446C', '#FFB3CB') if i % 3 else ('#B93A62', '#FF96B6'), 130, .36)
    door(0, .1, 1.72, 1.35, 2.1, '#8B5CF6', '#F4D7B0')
    window(0, 3.35, 1.5, .8, .8, '#F4D7B0', arch=True, sill=False); window(1.35, 2.5, .6, .6, .7, '#F4D7B0', arch=True, sill=False, ry=1.15)
    for i in range(12):
        a = i * .55; x, z, y = math.cos(a) * rnd(2, 4), math.sin(a) * rnd(1.4, 2.6), rnd(4.2, 5.4); rod((x, y, z), (x, y + 1.6, z), .012, CREAM, 4); poly(heart_pts(16), .12, x, y, z, '#FFE1A0', s=.2, mat='glow', b=0)
    for i in range(7): cyl(.42, .42, .06, rnd(-.25, .25), .02, 3 + i * .72, STONE, 10, b=.02)
    for x, z in ((-3.6, 2.6), (3.6, 2.4), (-2.8, 3.8), (4.5, .6)): prop('mushroom', x, 0, z, rnd(0, 6), h=rnd(.5, 1.0))
    with at(2.9, 0, 4.2, ry=-.3): box(.14, 1.5, .14, -1, 0, 0, WOOD); box(.14, 1.5, .14, 1, 0, 0, WOOD); box(2.8, .75, .12, 0, 1.15, .08, CREAM, b=.05); text('TALK TO SOMEONE', .3, 0, 1.52, .17, '#B3264F', .04, width=2.5)
    solid(3.6, 3.4); solid(2.4, .3, 2.9, 4.2, 2); solid(1.4, 1.2, -3, 1.7, 1); solid(1.4, 1.2, 3, 1.7, 1); spot('door:ears', 0, 2.4, 1.4, r=1.6)
def arena():
    solid(8.7, 8.7, h=.5); solid(8.7, 8.7, h=.5, ry=math.pi / 4); solid(8.6, 8.6, h=5); solid(8.6, 8.6, h=5, ry=math.pi / 4); [solid(4.4 + i * .5, 0.5, 0, 6.55 + i * 0.45, 0.39 - i * .13) for i in range(3)]
    navy = '#1B2456'; 
    cyl(6.1, 6.3, .5, 0, 0, 0, STONED, 36, b=.06); cyl(5.6, 5.6, 4.2, 0, .5, 0, (navy, '#2B3A8C'), 36)
    for i in range(18):
        a = i * math.pi / 9 + math.pi / 18
        if math.sin(a) > .82: continue
        x, z = math.cos(a) * 5.62, math.sin(a) * 5.62
        box(.5, 4.3, .5, x, .5, z, shade(BLUE, 1), b=.08, ry=-a); box(.1, 3, .1, x * 1.05, 1.1, z * 1.05, [CORAL, GOLD, MINT, LAV][i % 4], b=0, ry=-a, mat='glow')
    cyl(6, 6, .5, 0, 4.6, 0, GOLD, 36, b=.1); torus(5.75, .12, 0, 5.2, 0, '#FFE28A', 48, 6, rx=math.pi / 2, mat='glow')
    lathe([(5.5, 0), (5.3, 1.1), (4.5, 2.3), (3.1, 3.2), (1.6, 3.65), (0, 3.8)], 0, 5.1, 0, (shade(BLUE, .75), shade(BLUE, 1.35)), 32)
    for i in range(8): a = i * math.pi / 4; tube([(math.cos(a) * r, 5.1 + h, math.sin(a) * r) for r, h in ((5.56, 0), (5.36, 1.1), (4.56, 2.3), (3.16, 3.24), (1.65, 3.7))], .09, CREAM, 6)
    # rocket on the roof
    with at(0, 8.5, 0, rz=-.12, s=1.15):
        lathe([(.35, 0), (.95, .8), (1.15, 2), (1.0, 3.3), (.55, 4.4), (0, 5.1)], c=('#FFFDF7', '#FFFFFF'), seg=22); lathe([(1.02, 0), (.57, 1.12), (0, 1.86)], 0, 3.3, 0, CORAL, 22); cyl(.65, .4, .4, 0, -.3, 0, STONED, 16)
        for i in range(3): poly([(0, 0), (1.05, -.5), (1.0, .5), (0, 1.5)], .16, *(math.cos(i * 2.094 + .5) * .75, .3, -math.sin(i * 2.094 + .5) * .75), c=CORAL, ry=i * 2.094 + .5, b=.04)
        cyl(.5, .5, .14, 0, 2.5, 1.08, GOLD, 20, rx=math.pi / 2, b=.03); cyl(.38, .38, .18, 0, 2.5, 1.09, '#8EC5F0', 20, rx=math.pi / 2, mat='glow'); torus(1.1, .07, 0, 1.35, 0, BLUE, 24, 6, rx=math.pi / 2)
    # entrance block with marquee
    box(6.2, 4.6, 2, 0, .3, 5, (shade(navy, .8), navy), b=.1); door(0, .4, 6.02, 2.4, 2.8, CORAL, GOLD)
    box(7, 1.7, .7, 0, 3.5, 5.9, INK, b=.14); box(7.3, .16, .8, 0, 5.2, 5.9, GOLD, b=.05); box(7.3, .16, .8, 0, 3.38, 5.9, GOLD, b=.05); text('THE ARENA', 1.35, 0, 4.36, 6.28, '#FFF1C4', .1, width=6.2, mat='glow')
    for i in range(15):
        for y in (3.62, 5.08): sph(.075, -3.3 + i * .47, y, 6.3, [GOLD, CORAL, '#FFFFFF'][i % 3], sub=1, mat='glow')
    prop('robot', -4.3, .1, 6.4, .25, h=2.5, tint=BLUE, k=.55); prop('robot', 4.3, .1, 6.4, -.25, h=2.5, tint=CORAL, k=.55)
    for i in range(3): box(4.4 + i * .5, .13, .5, 0, .26 - i * .13, 6.55 + i * .45, STONE, b=.03)
    for k in range(4): solid(11.2, 4.6, 0, 0, ry=k * math.pi / 4)
    solid(6.2, 2, 0, 5); solid(1.6, 1.4, -4.3, 6.4, 2.4); solid(1.6, 1.4, 4.3, 6.4, 2.4); spot('door:game', 0, 7.1, 1.4, r=1.8)
def card_museum():
    solid(9.8, 7.2, h=.5); [solid(3.4 + i * .5, .5, 0, 4.35 + i * .45, .5 - i * .15) for i in range(3)]
    wall = '#EAF0FF'; roof = '#5B79D6'
    box(9.8, .5, 7.2, 0, 0, 0, STONE, b=.08); box(8.8, 4.2, 6, 0, .5, 0, (shade(wall, .85), wall), b=.06)
    box(9.3, .4, 6.5, 0, 4.7, 0, CREAM, b=.1); box(8.4, .5, 5.6, 0, 5.1, 0, roof, b=.1)
    lathe([(2.3, 0), (2.25, .5), (1.8, 1.3), (1, 1.85), (0, 2.05)], 0, 5.5, -.4, (shade('#8EC5F0', .9), '#D6EEFF'), 24, mat='glow'); 
    for i in range(6): a = i * math.pi / 3; tube([(math.cos(a) * r, 5.5 + h, -.4 + math.sin(a) * r) for r, h in ((2.32, 0), (2.27, .5), (1.83, 1.32), (1.03, 1.88), (.05, 2.1))], .05, CREAM, 6)
    for x in (-3.4, -1.7, 1.7, 3.4): cyl(.26, .22, 3.3, x, .65, 3.7, CREAM, 14); box(.75, .2, .75, x, .5, 3.7, CREAM, b=.04); box(.72, .24, .72, x, 3.9, 3.7, GOLD, b=.05)
    box(8.4, .55, 1.6, 0, 4.12, 3.4, CREAM, b=.08); poly([(-4.3, 0), (4.3, 0), (0, 1.7)], 1.3, 0, 4.66, 3.4, (shade(roof, .9), roof), b=.05); poly(star_pts(), .16, 0, 5.3, 4.1, GOLD, s=.45)
    text('CHAMP CARD', .42, 0, 4.4, 4.22, BLUE, .06, width=4.4); door(0, .55, 3.02, 1.7, 2.6, GOLD)
    for x in (-2.6, 2.6): window(x, 1.4, 3.02, 1, 1.7, arch=True)
    for z in (-1.6, .8):
        for s in (1, -1): window(s * 4.42, 1.4, z, 1.1, 1.8, ry=s * math.pi / 2, arch=True)
    # the giant card
    with at(-5.9, 0, 3.6, ry=.4):
        for sx in (-.9, .9): rod((sx, 0, 0), (sx, 1.2, 0), .08, INK)
        poly(round_pts(3, 4, .3), .24, 0, 2.9, 0, GOLD, b=.05); poly(round_pts(2.7, 3.7, .22), .1, 0, 2.9, .12, (shade(BLUE, .8), BLUE), b=0); poly(round_pts(2.2, 1.9, .15), .05, 0, 3.4, .18, '#CFE0FF', b=0)
        sph(.45, 0, 3.55, .2, '#8D5524', sz=.35); sph(.48, 0, 3.75, .17, INK, sz=.3, sy=.7); poly(arch_pts(1.3, .65), .12, 0, 2.48, .22, CORAL, b=.02); poly(star_pts(), .08, -.8, 2.0, .2, GOLD, s=.26); poly(star_pts(), .08, 0, 2.0, .2, GOLD, s=.26); poly(star_pts(), .08, .8, 2.0, .2, GOLD, s=.26); text('CHAMP', .42, 0, 1.45, .2, CREAM, .05)
    for i in range(3): box(3.4 + i * .5, .15, .5, 0, .35 - i * .15, 4.35 + i * .45, STONE, b=.03)
    for x in (-3.9, 3.9): potplant(x, 4.6, 0, 1.5, BLUE, 1)
    solid(9, 6.1); [solid(.6, .6, x, 3.7, 4) for x in (-3.4, -1.7, 1.7, 3.4)]; solid(3, .5, -5.9, 3.6, 5, .4); solid(.9, .9, -3.9, 4.6, 1.5); solid(.9, .9, 3.9, 4.6, 1.5); spot('door:profile', 0, 3.7, 1.4, r=1.5)
def chapel():
    solid(7.6, 10.4, 0, -.6, .4); [solid(3 + i * .5, 0.5, 0, 5.95 + i * 0.45, 0.42 - i * .13) for i in range(3)]
    wall = '#FFF3DC'; roof = '#7A52C7'
    box(7.6, .4, 10.4, 0, 0, -.6, STONE, b=.08); box(6.6, 4.6, 9, 0, .4, -.8, (shade(wall, .86), wall), b=.05)
    for s in (1, -1): stones(8.4, 1.4, s * 3.3, .4, -.8, STONE, ry=s * math.pi / 2, n=22)
    with at(0, 0, -.8, ry=math.pi / 2): gable_roof(9, 6.6, 0, 5, 0, 3.3, roof, end=(wall, wall))
    cols = [CORAL, GOLD, BLUE, '#2FA36B', '#B08CE8', PINK]
    def stained(x, y, z, w, h, ry):
        with at(x, y, z, ry=ry):
            poly(arch_pts(w + .24, h + .14), .16, 0, -.08, 0, CREAM, b=.03)
            n = 5; m = 3
            for j in range(n):
                for i in range(m): box(w / m - .04, h * .72 / n - .04, .05, (i - 1) * w / m, j * h * .72 / n + .03, .09, cols[(i * 2 + j * 3) % 6], b=0, mat='glow')
            poly([p for p in arch_pts(w - .05, h - .05) if p[1] >= h * .7] or circle_pts(.3), .05, 0, 0, .09, GOLD, b=0, mat='glow')
    for z in (-3.8, -1.8, .2, 2.2):
        for s in (1, -1): stained(s * 3.32, 1.4, z, 1, 2.4, s * math.pi / 2)
    for z in (-2.8, -.8, 1.2, 3.2):
        for s in (1, -1): box(.4, 3.6, .5, s * 3.45, .4, z, CREAM, b=.06)
    # steeple
    box(3, 8.4, 2.6, 0, .4, 4.2, (shade(wall, .9), wall), b=.06); box(3.3, .25, 2.9, 0, 5.4, 4.2, CREAM, b=.06); box(3.4, .3, 3, 0, 8.7, 4.2, CREAM, b=.08)
    poly(arch_pts(1.3, 2), .1, 0, 6, 5.52, INK, b=0); lathe([(.5, 0), (.4, .18), (.3, .5), (.15, .62), (0, .65)], 0, 6.6, 5.6, GOLD, 16)
    cyl(2.3, .05, 4, 0, 9, 4.2, roof, 4, ry=math.pi / 4, smooth=False)
    with group('faith'): box(.16, 1.3, .16, 0, 12.8, 4.2, GOLD, b=.03); box(.8, .16, .16, 0, 13.55, 4.2, GOLD, b=.03)
    door(0, .45, 5.52, 1.7, 2.6, '#8A4B2A'); cyl(.62, .62, .12, 0, 4.4, 5.52, CREAM, 24, rx=math.pi / 2, b=.02)
    for i in range(8): a = i * math.pi / 4; poly([(0, .1), (.17, .48), (-.17, .48)], .05, 0, 4.4, 5.66, cols[i % 6], rz=a, b=0, mat='glow')
    # open book sign
    with at(4.4, 0, 6.2, ry=-.3):
        box(.2, 1.1, .2, 0, 0, 0, WOOD); 
        for s in (-1, 1): poly([(0, 0), (1.5, .22), (1.5, 1.6), (0, 1.35)] if s > 0 else [(0, 0), (-1.5, .22), (-1.5, 1.6), (0, 1.35)], .16, 0, 1.05, 0, '#FFFDF7', b=.03, ry=-s * .18)
        poly([(-1.6, .1), (0, -.14), (1.6, .1), (1.6, 1.72), (0, 1.45), (-1.6, 1.72)], .08, 0, 1.03, -.14, roof, b=.02)
        
        for g, a, b in (('faith', 'SUNDAY', 'SCHOOL'), ('plain', 'STORY', 'HALL')):
            with group(g): text(a, .42, -.76, 1.95, .22, roof, .04, ry=.18, width=1.2); text(b, .42, .76, 1.95, .22, roof, .04, ry=-.18, width=1.2)
    for i in range(3): box(3 + i * .5, .14, .5, 0, .28 - i * .14, 5.95 + i * .45, STONE, b=.03)
    for x in (-2.4, 2.4): bush(x, 5, .6, flowers='#FFFFFF', seed=int(x * 3))
    solid(7, 9.4, 0, -.8); solid(3.1, 2.7, 0, 4.2); solid(2.6, .5, 4.4, 6.2, 2.6, -.3); spot('door:bible', 0, 6.3, 1.4, r=1.6)
def my_house():
    solid(10.8, 7.4, h=.4); [solid(2.4, .5, -1.3, 5.1 + i * .45, .34 - i * .14) for i in range(2)]
    wall = '#FFD877'; roof = CORAL
    box(10.8, .4, 7.4, 0, 0, 0, STONE, b=.08); box(9.6, 3.4, 6.2, 0, .4, 0, (shade(wall, .88), wall), b=.05); stones(9.4, .9, 0, .4, 3.1, STONE, n=26)
    gable_roof(9.6, 6.2, 0, 3.8, 0, 3, roof, end=wall)
    # front gable bay
    box(4, 5.4, 1.6, 2.2, .4, 3.4, (shade(wall, .9), shade(wall, 1.08)), b=.05)
    with at(2.2, 0, 3, ry=math.pi / 2): gable_roof(2.6, 4, 0, 5.8, 0, 2, roof, eave=.35, end=wall)
    window(2.2, 1.3, 4.22, 1.9, 1.5, shutters=BLUE, box_c=[PINK, '#FFFFFF', CORAL]); window(2.2, 4, 4.22, 1.3, 1.3, arch=True, box_c=[LAV, GOLD])
    window(-3.6, 1.35, 3.1, 1.2, 1.4, shutters=BLUE, box_c=[CORAL, GOLD]); door(-1.3, .45, 3.12, 1.5, 2.4, BLUE)
    for s in (1, -1): window(s * 4.82, 1.4, -1, 1.3, 1.4, ry=s * math.pi / 2); window(s * 4.7, 4.5, 0, 1, 1, ry=s * math.pi / 2, arch=True, sill=False)
    # dormer, chimney, porch
    with at(-2.6, 4.95, 1.75): box(1.5, 1.5, 1.6, 0, 0, 0, wall, b=.04); window(0, .3, .8, .8, .85, arch=True, sill=False); [box(1.25, .12, 2.1, sx * .47, 1.55, .1, shade(roof, .9), b=.03, rz=-sx * .72) for sx in (-1, 1)]
    box(1, 3.4, 1, -3.4, 5, -1.2, '#B9583D', b=.05); stones(.9, 3, -3.4, 5.4, -.7, '#D06A4B', n=9, size=.3); box(1.2, .2, 1.2, -3.4, 8.3, -1.2, CREAM, b=.04)
    for x in (-2.6, 0): box(.2, 2.5, .2, x, .4, 4.7, CREAM, b=.03)
    shingles(3.4, 1.9, -1.3, 3.35, 3.05, .26, roof); planks(3.4, .14, 1.7, -1.3, .32, 4.05, WOODL)
    box(2.6, .5, .14, -1.3, 2.62, 4.95, INK, b=.05); text('MY HOUSE', .4, -1.3, 2.87, 5.04, GOLD, .05, width=2.3)
    for i in range(2): box(2.4, .14, .5, -1.3, .2 - i * .14, 5.1 + i * .45, STONE, b=.03)
    # picket fence and garden
    for a, b in ((-6.4, -2.6), (.2, 6.4)):
        n = int((b - a) / .34)
        for i in range(n + 1): poly([(-.09, 0), (.09, 0), (.09, .75), (0, .9), (-.09, .75)], .06, a + i * (b - a) / n, 0, 7, '#FFFFFF', b=.01)
        for y in (.28, .6): box(b - a, .08, .05, (a + b) / 2, y, 6.95, '#FFFFFF', b=.01)
        solid(b - a, .2, (a + b) / 2, 7, 1)
    for i in range(16): x = -6 + i * .8; (abs(x + 1.3) > 1.5) and bush(x, 6.35, rnd(.22, .34), flowers=[PINK, GOLD, '#FFFFFF', LAV][i % 4], seed=i)
    with at(5.6, 0, 1.6): box(1.5, .95, 1.4, 0, 0, 0, BLUE, b=.04); poly([(-.95, 0), (.95, 0), (0, .8)], 1.7, 0, .93, 0, CORAL, b=.03); poly(arch_pts(.7, .75), .05, 0, .02, .71, INK, b=0); text('REX', .26, 0, 1.2, .88, CREAM, .04)
    prop('gnome', -5.4, 0, 5.2, .4, h=.75); potplant(-2.9, 4.4, .46, .9, BLUE, 1)
    solid(9.8, 6.4); solid(4.1, 1.7, 2.2, 3.4); solid(1.6, 1.5, 5.6, 1.6, 1.6); spot('door:home', -1.3, 3.9, 1.4, r=1.5)
def hall():
    [solid(12.4 - i * .5, 9 - i * .5, 0, 0, .18 * (i + 1)) for i in range(5)]; [solid(1.9, .28, 0, 4.4 + i * .25, .9 - i * .18) for i in range(5)]
    marble = '#F4EEE2'
    for i in range(5): box(12.4 - i * .5, .18, 9 - i * .5, 0, i * .18, 0, shade(marble, .95 + i * .02), b=.04)
    box(9, 4.8, 5.4, 0, .9, -.6, (shade(marble, .82), marble), b=.05)
    for x in (-4.6, -2.8, 2.8, 4.6):
        lathe([(.42, 0), (.42, .16), (.32, .26), (.27, 3.9), (.36, 4.1), (.42, 4.2), (.42, 4.4)], x, .9, 3.1, marble, 16)
        for k in range(8): a = k * math.pi / 4; box(.05, 3.4, .05, x + math.cos(a) * .3, 1.3, 3.1 + math.sin(a) * .3, shade(marble, .85), b=0)
    for s in (1, -1):
        for z in (-2.8, -.8, 1.2): lathe([(.42, 0), (.42, .16), (.3, .26), (.26, 3.9), (.42, 4.2), (.42, 4.4)], s * 5.2, .9, z, marble, 14)
    box(11.4, .7, 7.6, 0, 5.3, 0, marble, b=.08); box(11.7, .2, 7.9, 0, 5.95, 0, GOLD, b=.05)
    for sd in (1, -1): shingles(4.2 * 2 - .5, 6.35, sd * .02, 8.2, 0, .37, BLUE, 1, ry=sd * math.pi / 2)
    for z in (3.7, -3.7): poly([(-5.75, 0), (5.75, 0), (0, 2.15)], .3, 0, 6.12, z, marble, b=.05)
    poly(star_pts(), .2, 0, 6.95, 3.95, GOLD, s=.6); [poly(star_pts(), .12, sx * 1.7, 6.65, 3.92, GOLD, s=.32) for sx in (-1, 1)]
    text('HALL OF CHAMPS', .6, 0, 5.62, 3.85, BLUE, .07, width=8.4)
    # trophy
    with at(0, 8.1, 0, s=1.35):
        box(1.5, .3, 1.5, 0, 0, 0, INK, b=.05); lathe([(.55, 0), (.5, .15), (.16, .35), (.14, .8), (.5, 1.1), (.85, 1.6), (.98, 2.4), (.9, 2.42), (.6, 1.5), (0, 1.3)], 0, .3, 0, (shade(GOLD, .8), '#FFD364'), 24)
        for s in (1, -1): torus(.42, .08, s * 1, 1.95, 0, GOLD, 18, 8)
        poly(star_pts(), .1, 0, 2.05, .86, CREAM, s=.32)
    door(0, .95, 2.15, 2.2, 3, CORAL, GOLD)
    for sx, c in ((-3.7, BLUE), (3.7, CORAL)): box(1.1, 3, .06, sx, 1.9, 2.2, c, b=0, mat='leaf'); poly(star_pts(), .08, sx, 3.7, 2.24, GOLD, s=.35, b=0, mat='leaf'); poly([(-.55, 0), (.55, 0), (0, -.4)], .06, sx, 1.9, 2.2, c, b=0, mat='leaf')
    box(1.9, .03, 5.2, 0, .9, 4.3, '#C5283D', b=0); 
    for i in range(5): box(1.9, .2, .28, 0, .72 - i * .18, 4.5 - 0 + i * .25 - .1, '#C5283D', b=.01)
    for x in (-5.2, 5.2): lathe([(.4, 0), (.45, .1), (.16, .3), (.14, 1), (.5, 1.25), (.55, 1.4)], x, 0, 5.4, GOLD, 16); sph(.34, x, 1.7, 5.4, '#FF9A3C', sy=1.5, mat='glow', noise=.1)
    solid(9.2, 5.6, 0, -.6); [solid(.8, .8, x, 3.1) for x in (-4.6, -2.8, 2.8, 4.6)]; [solid(.8, 5, x, -.8) for x in (-5.2, 5.2)]; solid(.9, .9, -5.2, 5.4, 2); solid(.9, .9, 5.2, 5.4, 2); spot('door:leaderboard', 0, 3.1, 2.2, r=1.7)

# ------------------------------------------------------------------ parks
def gate():
    pur = '#8C5A38'
    for s in (1, -1):
        box(1.3, .5, 1.3, s * 4.2, 0, 0, STONE, b=.08); box(1, 5.6, 1, s * 4.2, .4, 0, (shade(pur, .8), pur), b=.08); box(1.3, .3, 1.3, s * 4.2, 5.9, 0, GOLD, b=.08); poly(star_pts(), .25, s * 4.2, 6.9, 0, GOLD, s=.6, b=.05); solid(1.3, 1.3, s * 4.2, 0)
        for y in (1.6, 3.4): poly(star_pts(), .06, s * 4.2, y, .52, GOLD, s=.3)
    pts = [(4.2 * math.cos(math.pi * i / 16), 5.4 + 2.6 * math.sin(math.pi * i / 16), 0) for i in range(17)]; tube(pts, .22, pur, 10)
    poly([(-4, 0), (4, 0), (4, .7)] + [(4 * math.cos(math.pi * i / 14), .7 + 1.5 * math.sin(math.pi * i / 14)) for i in range(1, 14)] + [(-4, .7)], .3, 0, 5.2, 0, INK, b=.05)
    for ry in (0, math.pi):
        with at(0, 5.2, 0, ry=ry): text('WELCOME TO', .48, 0, 1.55, .19, GOLD, .06); text('CHAMPZZ TOWN', 1.0, 0, .72, .19, CREAM, .08, width=6.8)
    for i in range(13): a = math.pi * (i + 1) / 14; sph(.1, 4.2 * math.cos(a), 5.4 + 2.6 * math.sin(a), .24, '#FFE9A8', sub=1, mat='glow')
    bunting((-4.2, 5.4, .6), (-11, 3.6, 2)); bunting((4.2, 5.4, .6), (11, 3.6, 2)); [rod((x, 0, 2), (x, 3.7, 2), .06, CREAM) for x in (-11, 11)]
def square():
    x, z, r = SQUARE
    with at(x, 0, z):
        cyl(2.5, 2.5, .55, 0, 0, 0, STONE, 28, b=.08); cyl(2.2, 2.2, .04, 0, .47, 0, '#6EC4EA', 28, mat='water'); lathe([(.5, 0), (.3, .4), (.26, 1.5), (.4, 1.7), (1.3, 2), (1.35, 2.15), (.3, 2.05)], 0, .3, 0, STONE, 20); cyl(1.2, 1.2, .03, 0, 2.38, 0, '#6EC4EA', 20, mat='water')
        poly(star_pts(), .3, 0, 3.3, 0, GOLD, s=.75, b=.05); cyl(.12, .1, .7, 0, 2.3, 0, GOLD, 10); solid(4.6, 4.6, ry=0, h=1); solid(4.6, 4.6, ry=math.pi / 4, h=1); spot('fountain', 0, 0, 1.5, r=3.6)
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4; inst('lamp', math.cos(a) * 6.4, math.sin(a) * 6.4)
        for i, a in enumerate((0, math.pi)): bench(math.cos(a) * 4.9, math.sin(a) * 4.9, -a - math.pi / 2)
def bench(x, z, ry=0):
    with at(x, 0, z, ry=ry):
        for i in range(4): box(1.9, .07, .13, 0, .46, -.21 + i * .15, shade(WOODL, rnd(.9, 1.1)), b=.02)
        for i in range(3): box(1.9, .13, .06, 0, .62 + i * .17, -.31 - i * .04, shade(WOODL, rnd(.9, 1.1)), b=.02, rx=-.15)
        for sx in (-.75, .75): box(.09, .46, .5, sx, 0, 0, POST, b=.02); box(.09, .62, .07, sx, .45, -.36, POST, b=.02, rx=-.15); box(.1, .06, .5, sx, .7, 0, POST, b=.02)
        solid(1.9, .6, h=1); spot('sit', 0, .0, .52, 0, 1.3)
def pond():
    x, z, rx, rz = POND
    with at(x, 0, z):
        n = 44
        for i in range(n):
            a = 2 * math.pi * i / n
            if .15 < a < .62: continue
            sph(rnd(.38, .62), math.cos(a) * (rx + .15), .1, math.sin(a) * (rz + .15), shade('#B9B3A6', rnd(.85, 1.1)), sy=.65, noise=.1, seed=i, sub=1)
        cyl(1, 1, .02, 0, .02, 0, '#58B7E0', 48, mat='water', smooth=False) if False else None
        with at(0, .09, 0, s=(rx, 1, rz)): lathe([(1, 0), (.55, .001), (0, .002)], c='#58B7E0', seg=48, mat='water')
        with at(-3.1, -.35, -1.4, ry=.7): prop('boat', 0, 0, 0, 0, s=1.0, tint='#D99A5B', k=.75)
        # dock and canoe
        with at(rx * .92, 0, rz * .42, ry=-.42):
            planks(3.6, .1, 1.5, -.9, .38, 0, WOODL, 11); [cyl(.1, .1, .75, sx, 0, sz, WOODD, 8) for sx in (-2.4, -.6, .8) for sz in (-.75, .75)]
            prop('canoe', -1.4, .06, -1.6, .1, s=.8, tint=CORAL, k=.6); spot('fish', .55, 0, .6, -math.pi / 2, 1.5)
        for i in range(12):
            a = rnd(0, 6.28); k = rnd(.45, .85); px, pz = math.cos(a) * rx * k, math.sin(a) * rz * k; cyl(.32, .32, .03, px, .11, pz, '#5FB84F', 9); i % 3 == 0 and sph(.13, px, .2, pz, PINK, sub=1)
        for i in range(26):
            a = rnd(1.6, 4.6); px, pz = math.cos(a) * (rx + rnd(-.6, .3)), math.sin(a) * (rz + rnd(-.6, .3)); h = rnd(.8, 1.5); rod((px, 0, pz), (px + rnd(-.1, .1), h, pz), .025, '#5C9A3E', 4); i % 2 and cyl(.06, .06, .28, px, h - .1, pz, WOODD, 6)
        for k in range(6): solid(rx * 1.86 * abs(math.cos(k * math.pi / 12)) + .01, rz * 1.86 * abs(math.sin(k * math.pi / 12 + .13)) + .01, 0, 0, 1.3)
        spot('ducks', -1.5, rz + 1.0, .6, math.pi, 1.7)
def playground():
    with at(PLAY[0], 0, PLAY[1]):
        # tower with slide
        with at(-3.4, 0, -1.6):
            for sx in (-1, 1):
                for sz in (-1, 1): box(.18, 3.6, .18, sx, 0, sz, BLUE, b=.03)
            planks(2.2, .12, 2.2, 0, 1.75, 0, WOODL); cyl(1.85, .05, 1.3, 0, 3.55, 0, CORAL, 4, ry=math.pi / 4, smooth=False); sph(.16, 0, 4.9, 0, GOLD)
            for s in (-1, 1): box(.08, .5, 2, s, 2, 0, GOLD, b=.02)
            box(2, .5, .08, 0, 2, -1, GOLD, b=.02)
            for i in range(6): rod((-1, .3 + i * .29, 1.02), (-.1, .3 + i * .29, 1.02), .035, CREAM, 6)
            tube([(.5, 1.95, .9), (.5, 1.7, 1.5), (.5, .75, 3.1), (.5, .4, 3.7), (.5, .34, 4.4)], .02, GOLD, 4)
            for a, b in zip([(1.93, .9), (1.68, 1.5), (.73, 3.1), (.36, 3.7)], [(1.68, 1.5), (.73, 3.1), (.36, 3.7), (.32, 4.5)]):
                L = math.hypot(b[0] - a[0], b[1] - a[1]) + .05; an = math.atan2(a[0] - b[0], b[1] - a[1]); box(.8, .06, L, .5, (a[0] + b[0]) / 2 - .03, (a[1] + b[1]) / 2, GOLD, b=.01, rx=an); [box(.07, .24, L, .5 + s * .42, (a[0] + b[0]) / 2 - .05, (a[1] + b[1]) / 2, '#FFD364', b=.01, rx=an) for s in (-1, 1)]
            solid(2.2, 2.2, 0, 0, 5); solid(1, 3.2, .5, 2.6, 1.2); spot('slide', -.55, 1.7, 1.2, 0, 1.3)
        # swing frame (the seats are separate so they can move)
        with at(2.4, 0, -2):
            for s in (-1, 1):
                for sz in (-1, 1): rod((s * 2.1, 0, sz * .9), (s * 2.1, 3, 0), .08, CORAL)
                solid(.3, 2, s * 2.1, 0, 3)
            rod((-2.3, 3, 0), (2.3, 3, 0), .08, CORAL)
            for s in (-1, 1): spot('swing', s * .95, 0, 1, 0, 1.3)
        # seesaw, roundabout, trampoline, sandpit
        with at(-3, 0, 5.1): cyl(.35, .12, .6, 0, 0, 0, MINT, 10); box(3.4, .1, .4, 0, .55, 0, LAV, b=.03, rz=.16); [box(.06, .35, .06, s * 1.2, .6 + s * .2, 0, INK, b=.01) for s in (-1, 1)]; solid(3.2, .4, h=.8)
        with at(1.2, 0, 2.6): torus(1.35, .12, 0, .5, 0, BLUE, 28, 8, rx=math.pi / 2); cyl(1.3, 1.3, .05, 0, .46, 0, INK, 28); [cyl(.05, .05, .5, math.cos(a) * 1.3, 0, math.sin(a) * 1.3, CREAM, 6) for a in [i * math.pi / 3 for i in range(6)]]; spot('trampoline', 0, 0, .6, 0, 1.9)
        with at(4.6, 0, 3.4): [box(3 if i % 2 == 0 else .2, .26, .2 if i % 2 == 0 else 2.6, [0, 1.4, 0, -1.4][i], 0, [1.3, 0, -1.3, 0][i], WOODL, b=.05) for i in range(4)]; box(2.8, .1, 2.4, 0, .02, 0, '#EBCF94', b=0); lathe([(.4, 0), (.3, .4), (.28, .4), (.28, .5), (.18, .5), (.18, .4), (0, .4)], .4, .1, -.3, '#DDBB78', 10, smooth=False); cyl(.2, .26, .3, -.7, .1, .4, CORAL, 10); spot('sandpit', 0, 0, .5, 0, 1.7)
def pitch():
    x, z, a, b = PITCH
    with at(x, 0, z):
        for s in (-1, 1):
            with at(s * (a - .4), 0, 0, ry=-s * math.pi / 2):
                [rod((sx * 1.6, 0, 0), (sx * 1.6, 1.8, 0), .06, '#FFFFFF') for sx in (-1, 1)]; rod((-1.6, 1.8, 0), (1.6, 1.8, 0), .06, '#FFFFFF'); [rod((sx * 1.6, 1.8, 0), (sx * 1.6, 0, -1), .03, '#FFFFFF', 4) for sx in (-1, 1)]
                for i in range(9): rod((-1.6 + i * .4, 1.8, 0), (-1.6 + i * .4, 0, -1), .01, '#FFFFFF', 3)
                for i in range(5): rod((-1.6, 1.8 - i * .4, -i * .22), (1.6, 1.8 - i * .4, -i * .22), .01, '#FFFFFF', 3)
        for i in range(3): box(6, .22, .6, 0, i * .4, -b - 1 - i * .6, [BLUE, GOLD, CORAL][i], b=.04); box(6, .4 * i + .01, .5, 0, 0, -b - 1.05 - i * .6, STONED, b=0)
        solid(6.2, 2, 0, -b - 1.6, 1.4)
def garden():
    with at(-25, 0, 31.5):
        prop('windmill', -4, 0, -6, .5, h=9, tint=CORAL, k=.35); solid(2.6, 2.6, -4, -6)
        for j, (kind) in enumerate(('carrot', 'cabbage', 'tomato', 'sun')):
            with at(-1.6 + (j % 2) * 4.4, 0, -1.6 + (j // 2) * 3.6):
                box(3.6, .32, 2.2, 0, 0, 0, WOOD, b=.05); box(3.3, .05, 1.9, 0, .31, 0, '#5A3B26', b=0); solid(3.6, 2.2, h=.6)
                if j > 1: [spot(f'plot:{(j - 2) * 3 + q}', -1.12 + q * 1.12, .35, .36, 0, 1.55) for q in range(3)]; [box(.05, .03, 1.85, -.56 + q * 1.12, .35, 0, WOODL, b=0) for q in range(2)]; continue
                for i in range(12):
                    px, pz = -1.35 + (i % 6) * .54, -.5 + (i // 6) * 1
                    if kind == 'carrot': cyl(.03, .1, .16, px, .32, pz, '#F07F2E', 7); [rod((px, .46, pz), (px + math.cos(a) * .14, .75, pz + math.sin(a) * .14), .02, LEAF, 4) for a in (0, 2, 4)]
                    elif kind == 'cabbage': sph(.24, px, .46, pz, ('#6FAE4A', '#B9E08A'), noise=.12, seed=i, sub=1)
                    elif kind == 'tomato': rod((px, .3, pz), (px, 1.1, pz), .02, WOODL, 4); sph(.2, px, .8, pz, LEAFD, noise=.12, seed=i, sub=1); [sph(.07, px + rnd(-.2, .2), .7 + rnd(0, .3), pz + .18, '#E23B2E', sub=1) for _ in range(3)]
                    elif i % 2 == 0: prop('sunflower', px, .3, pz, rnd(0, 6), h=1.7)
        prop('barrel', 5.2, 0, -.5); lathe([(.24, 0), (.24, .4), (.2, .42)], 5, 0, .8, BLUE, 12); solid(.7, .7, 5.2, -.5, 1)
        # scarecrow
        with at(.6, 0, -4.2): rod((0, 0, 0), (0, 1.9, 0), .05, WOOD); rod((-.8, 1.4, 0), (.8, 1.4, 0), .045, WOOD); box(.6, .75, .3, 0, .9, 0, CORAL, b=.08); sph(.24, 0, 1.95, 0, '#EBCF94'); cyl(.45, .45, .04, 0, 2.1, 0, WOODL, 14); cyl(.24, .16, .3, 0, 2.12, 0, WOODL, 12)
def market():
    for i, (x, z, ry, c, goods) in enumerate([(-6.2, 13.2, .5, CORAL, 'fruit'), (9.4, 13.4, -.45, BLUE, 'toys'), (11.6, -9.8, -.7, '#2FA36B', 'books')]):
        with at(x, 0, z, ry=ry):
            for sx in (-1.3, 1.3):
                for sz in (-.7, .7): box(.1, 2.3 + (sz < 0) * .3, .1, sx, 0, sz, WOOD, b=.02)
            for k in range(8): box(.38, .06, 2.1, -1.33 + k * .38, 2.42, .05, c if k % 2 else CREAM, b=.01, rx=.2); poly([(-.19, 0), (.19, 0), (.13, -.22), (0, -.28), (-.13, -.22)], .04, -1.33 + k * .38, 2.3, 1.08, c if k % 2 else CREAM, b=0)
            box(2.8, .9, .9, 0, 0, .3, WOODL, b=.04); box(3, .08, 1.1, 0, .9, .3, WOOD, b=.03)
            for k in range(4):
                with at(-1.05 + k * .7, .98, .35):
                    box(.6, .16, .7, 0, 0, 0, WOODD, b=.02)
                    if goods == 'fruit': [sph(.09, rnd(-.2, .2), .2, rnd(-.25, .25), ['#E23B2E', '#F29A2E', '#F2D23D', '#6FAE4A'][k], sub=1) for _ in range(9)]
                    elif goods == 'toys': prop(['penguin', 'duck', 'train', 'basketball'][k], 0, .14, 0, 0, h=.42)
                    else: books(0, .14, 0, .5, h=.3)
            solid(3, 1.3, 0, .2, 2); spot('market:' + goods, 0, 1.3, 1, 0, 1.4)
def campfire():
    with at(27, 0, -5):
        for i in range(10): a = i * .628; sph(.26, math.cos(a) * .85, .1, math.sin(a) * .85, STONED, sy=.7, noise=.1, seed=i, sub=1)
        for i in range(5): a = i * 1.257; rod((math.cos(a) * .55, .05, math.sin(a) * .55), (0, .7, 0), .09, WOODD, 7)
        for i in range(4): sph(.24 - i * .04, rnd(-.12, .12), .35 + i * .2, rnd(-.12, .12), ['#FF7A2E', '#FFA63C', '#FFD15C', '#FFF0A8'][i], sy=1.5, mat='glow', sub=1)
        for i in range(4):
            a = i * math.pi / 2 + .5; x, z = math.cos(a) * 2.6, math.sin(a) * 2.6
            with at(x, 0, z, ry=-a - math.pi / 2): rod((-.9, .26, 0), (.9, .26, 0), .26, WOOD, 10); [cyl(.2, .2, .02, s * .91, .26, 0, WOODL, 10, rz=math.pi / 2) for s in (-1, 1)]; solid(1.9, .5, h=.5); spot('sit', 0, 0, .52, math.pi, 1.2)
        solid(1.6, 1.6, h=.6)
        with at(-3.2, 0, -3.6, ry=.6): poly([(-1.5, 0), (1.5, 0), (0, 2.1)], 3, 0, 0, 0, ('#2FA36B', MINT), b=.03); poly([(-.6, 0), (.6, 0), (0, 1.5)], .05, 0, .01, 1.51, INK, b=0); solid(2.6, 3, h=2)
def cottage(x, z, ry, wall, roof, s=1, k=0):
    with at(x, 0, z, ry=ry, s=s):
        box(5.4, .3, 4.6, 0, 0, 0, STONE, b=.06); box(4.8, 2.9, 4, 0, .3, 0, (shade(wall, .86), wall), b=.05); gable_roof(4.8, 4, 0, 3.2, 0, 2.2 + k * .5, roof, end=wall)
        door(-1.1, .3, 2.02, 1.1, 2, shade(roof, .9)); window(1.1, 1.1, 2.02, 1.2, 1.1, box_c=[PINK, GOLD, '#FFFFFF'], shutters=roof)
        [window(sx * 2.42, 1.1, 0, 1.1, 1.1, ry=sx * math.pi / 2) for sx in (-1, 1)]; box(.7, 2, .7, 1.5, 4.2, -.9, '#B9583D', b=.04); box(.85, .14, .85, 1.5, 6.15, -.9, CREAM, b=.03)
        bush(2.2, 2.5, .4, flowers=PINK); bush(.3, 2.5, .35, flowers=GOLD); solid(5, 4.2)
def storybook(x, z, ry, h):
    with at(x, 0, z, ry=ry): prop('cartoonhouse', 0, -.15, 0, 0, h=h); solid(h * .8, h * .8, 0, 0)

# ------------------------------------------------------------------ prototypes that repeat
def protos():
    with group('proto_tree'):
        lathe([(.34, 0), (.22, .5), (.17, 1.6), (.14, 2.5)], c=(WOODD, WOOD), seg=8); rod((0, 1.6, 0), (.7, 2.5, .2), .08, WOOD, 6); rod((0, 1.8, 0), (-.6, 2.6, -.3), .08, WOOD, 6)
        for i, (x, y, z, r) in enumerate([(0, 3.5, 0, 1.25), (.9, 2.9, .3, .85), (-.85, 3, -.3, .9), (.1, 2.9, -.9, .8), (-.2, 2.8, .9, .8), (.35, 4.3, .1, .8)]): leafy(r, x, y, z, (LEAFD, LEAFL), int(185 * r), .27)
    with group('proto_far'):
        cyl(.24, .15, 2.4, 0, 0, 0, WOODD, 6); [leafy(r, x, y, z, (LEAFD, LEAFL), int(62 * r), .46) for x, y, z, r in ((0, 3.6, 0, 1.4), (.8, 2.9, .3, .95), (-.8, 3, -.2, 1))]
    with group('proto_blossom'):
        lathe([(.3, 0), (.18, .5), (.15, 2.2)], c=(WOODD, WOOD), seg=8); rod((0, 1.4, 0), (.8, 2.3, .1), .07, WOOD, 6); rod((0, 1.5, 0), (-.8, 2.4, 0), .07, WOOD, 6)
        for i, (x, y, z, r) in enumerate([(0, 3, 0, 1.05), (.95, 2.6, .1, .75), (-.95, 2.7, 0, .78), (0, 2.6, .85, .7), (0, 2.7, -.85, .7)]): leafy(r, x, y, z, ('#D9668E', '#FFD3E0'), int(190 * r), .22)
    with group('proto_pine'):
        cyl(.2, .14, 1.2, 0, 0, 0, WOODD, 8)
        for i in range(5):
            r, y = 1.45 - i * .27, .75 + i * .72; cyl(r * .72, .08, 1.15, 0, y, 0, ('#1F4F35', '#2F6B42'), 9, smooth=False, mat='leaf', ry=i * .4); m = 15 - i * 2; V, F, C = [], [], []
            for ring, (rr, yy) in enumerate(((1, 0), (.7, .32), (.42, .66))):
                for q in range(m):
                    a = 2 * math.pi * (q + ring * .5 + rnd(-.15, .15)) / m; d = Vector((math.cos(a), 0, math.sin(a))); t = Vector((-math.sin(a), 0, math.cos(a))); p = d * r * (rr - .42) + Vector((0, y + yy + .34, 0)); tip = d * r * (rr + rnd(-.05, .07)) + Vector((0, y + yy - .1, 0)); w = .2 * r; o = len(V); mid = (p + tip) / 2 + Vector((0, .07, 0))
                    V += [tuple(v) for v in (p, mid + t * w, tip, mid - t * w)]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]; c = mix('#2C6B45', '#6FAE5E', min(1, .2 + i * .14 + rnd(0, .3))); C += [c * .7, c, np.clip(c * 1.25, 0, 1), c]
            emit(V, F, np.array(C), T(), 'leaf', False, 0)
    with group('proto_palm'):
        pts = [(0, 0, 0), (.12, 1.3, 0), (.34, 2.6, 0), (.7, 3.9, 0)]; tube(pts, .15, '#B98A5A', 8); [torus(.15, .03, p[0], p[1], 0, WOOD, 8, 4, rx=math.pi / 2) for p in pts[1:]]
        for i in range(11):
            a = i * .571 + rnd(-.1, .1); up = rnd(.25, .6); d = Vector((math.cos(a), 0, math.sin(a))); t = Vector((-math.sin(a), 0, math.cos(a))); pt = lambda k: Vector((.7, 3.95, 0)) + d * 2.1 * k + Vector((0, up * math.sin(k * 2.4) * 1.1 - 1.25 * k * k, 0)); V, F, C = [], [], []
            for q in range(11):
                k = (q + 1) / 12; p, p2 = pt(k), pt(k + .1); l = .62 * math.sin(min(1, k * 1.5 + .12) * math.pi * .75)
                for sd in (-1, 1):
                    tip = p2 + t * sd * l - Vector((0, .3 * l + .05, 0)); o = len(V); V += [tuple(v) for v in (p, p2, tip)]; F += [[o, o + 1, o + 2] if sd < 0 else [o + 1, o, o + 2], [o + 1, o, o + 2] if sd < 0 else [o, o + 1, o + 2]]; c = mix(LEAFD, LEAFL, min(1, k * .9 + rnd(0, .25))); C += [c * .8, c, np.clip(c * 1.15, 0, 1)]
            emit(V, F, np.array(C), T(), 'leaf', False, 0); tube([tuple(pt(k / 5)) for k in range(6)], .025, '#8DA84A', 4)
        [sph(.13, .7 + math.cos(a) * .2, 3.75, math.sin(a) * .2, '#8A5A32', sub=1) for a in (0, 2, 4)]
    with group('proto_bush'):
        for i in range(4): leafy(.52, [-.4, .4, 0, .1][i], .4 + (i == 3) * .25, [0, .1, .35, -.25][i], (LEAFD, LEAFL), 92, .18, .85)
    for nm, c in (('flower_a', CORAL), ('flower_b', GOLD), ('flower_c', '#FFFFFF'), ('flower_d', LAV)):
        with group('proto_' + nm):
            for i in range(4):
                x, z, h, a = rnd(-.3, .3), rnd(-.3, .3), rnd(.22, .42), rnd(0, 1.2); poly([(-.012, 0), (.012, 0), (0, h)], .012, x, 0, z, LEAF, b=0, mat='leaf'); V, F, C = [], [], []
                for k in range(5):
                    q = a + k * 1.2566; o = len(V); V += [(0, 0, 0)] + [(math.cos(q + e) * r, up, math.sin(q + e) * r) for e, r, up in ((.5, .065, .012), (.22, .1, .02), (-.22, .1, .02), (-.5, .065, .012))]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3], [o, o + 3, o + 4]]; C += [shade(c, .72)] + [lin(c)] * 4
                with at(x, h, z, rx=.35): emit(V, F, np.array(C), T(), 'leaf', False, 0); cyl(.036, .022, .022, 0, .004, 0, GOLD if c != GOLD else CORAL, 6, mat='leaf')
    with group('proto_grass'):
        for i in range(7): a = rnd(0, 6.28); poly([(-.025, 0), (.025, 0), (.0, rnd(.18, .34))], .006, rnd(-.18, .18), 0, rnd(-.18, .18), shade(LEAFL, rnd(.8, 1.1)), b=0, ry=a, rx=rnd(-.3, .3), mat='leaf')
    with group('proto_lamp'):
        pur = POST; lathe([(.24, 0), (.24, .12), (.1, .3), (.065, .5), (.055, 2.7), (.12, 2.8)], c=pur, seg=10); cyl(.15, .25, .42, 0, 2.8, 0, '#FFE9A8', 8, mat='glow'); cyl(.34, .05, .3, 0, 3.2, 0, pur, 8); sph(.07, 0, 3.54, 0, GOLD, sub=1)
    with group('proto_fence'):
        for x in (-1, 1): box(.14, 1, .14, x, 0, 0, POST, b=0); cyl(.1, .0, .16, x, 1, 0, GOLD, 6, smooth=False)
        for i in range(5): poly([(-.1, 0), (.1, 0), (.1, .7), (0, .84), (-.1, .7)], .05, -.67 + i * .335, 0, 0, WOODL, b=0)
        for y in (.24, .55): box(2, .08, .05, 0, y, -.05, WOOD, b=0)
    with group('proto_rock'):
        sph(.5, 0, .2, 0, '#B9B3A6', sy=.7, noise=.12, seed=2); sph(.28, .45, .1, .2, '#A8A193', sy=.7, noise=.12, seed=5, sub=1)
    # moving things, each around its own origin
    with group('move_swing'):
        [rod((s * .3, 0, 0), (s * .3, -2.35, 0), .02, INK, 4) for s in (-1, 1)]; box(.75, .07, .32, 0, -2.42, 0, BLUE, b=.02)
    with group('move_duck'): prop('duck', 0, -.08, 0, 0, h=.55)
    with group('move_ball'):
        sph(.24, c='#FFFFFF', sub=2); [cyl(.075, .075, .02, *(np.array(v) * .228), c=INK, seg=5, rx=0) for v in []]
        for v in [(0, 1, 0), (.89, .45, 0), (.28, .45, .85), (-.72, .45, .53), (-.72, .45, -.53), (.28, .45, -.85), (0, -1, 0), (.72, -.45, .53), (-.28, -.45, .85), (-.89, -.45, 0), (-.28, -.45, -.85), (.72, -.45, -.53)]: sph(.085, v[0] * .172, v[1] * .172, v[2] * .172, INK, sub=1)
    with group('move_balloon'):
        lathe([(.5, 0), (1.2, 1), (2.4, 2.8), (2.7, 4.4), (2.1, 6), (1, 6.8), (0, 7)], 0, 2.6, 0, CORAL, 16)
        for i in range(8): lathe([(.52, 0), (1.22, 1), (2.43, 2.8), (2.73, 4.4), (2.13, 6), (1.02, 6.82), (0, 7.03)], 0, 2.6, 0, [GOLD, CREAM][i // 4 if False else i % 2], 16, arc=1 / 16, ry=i * math.pi / 4)
        box(1.4, 1, 1.4, 0, 0, 0, WOODL, b=.08); torus(.72, .07, 0, 1, 0, WOOD, 16, 6, rx=math.pi / 2); [rod((sx * .6, 1, sz * .6), (sx * .5, 2.75, sz * .5), .02, INK, 4) for sx in (-1, 1) for sz in (-1, 1)]; poly(star_pts(), .1, 0, 7, 2.75, GOLD, s=.9)
    with group('move_cloud'):
        for i in range(6): sph(rnd(1.2, 2.1), -3.6 + i * 1.45, rnd(-.2, .5), rnd(-.7, .7), ('#DCEBFA', '#FFFFFF'), sy=.72, noise=.05, seed=i)

def wordy(w, size, x, y, z, g=None):
    with group(g or STATE['group']): text(w, size, x, y, z, CREAM, .03, width=1.45)

def free(x, z, r=1.2):
    """True when nothing is built or paved here."""
    import numpy as np
    for sx, sz, hx, hz, ry, h in acc().solids:
        c, s = math.cos(ry), math.sin(ry); dx, dz = x - sx, z - sz; lx, lz = dx * c - dz * s, dx * s + dz * c
        if abs(lx) < hx + r and abs(lz) < hz + r: return False
    if pathdist(x, z) < r * .7 + 1.7: return False
    for cx, cz, rr in [(*SQUARE[:2], SQUARE[2]), (*PLAY, 7.4), (27, -5, 4.6), (-24, 31, 7.6), (-8, 14.6, 1.4), (-20, 33.6, 1.4), (1.4, 5, 1.4), (-13.2, -1.2, 1.6), (11.6, 21, 1.4), (14.8, 13.2, 1.4)]:
        if math.hypot(x - cx, z - cz) < rr + r: return False
    if abs(x - PITCH[0]) < PITCH[2] + r and abs(z - PITCH[1]) < PITCH[3] + r: return False
    if ((x - POND[0]) / (POND[2] + r + .6)) ** 2 + ((z - POND[1]) / (POND[3] + r + .6)) ** 2 < 1: return False
    return True
def catmull(P, n=14):
    out = []; Q = [P[0]] + P + [P[-1]]
    for i in range(1, len(Q) - 2):
        a, b, c, d = map(np.array, Q[i - 1:i + 3])
        for k in range(n): t = k / n; out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [P[-1]]
MAIN = catmull([W(*p) for p in PATH])
SEGS = [(np.array(a, float), np.array(b, float), 1.75) for a, b in zip(MAIN, MAIN[1:])] + [(np.array(W(*a)), np.array(W(*b)), 1.15) for a, b in SPURS]
def pathdist(x, z):
    p = np.array((x, z)); best = 99
    for a, b, w in SEGS: ab = b - a; t = np.clip(np.dot(p - a, ab) / max(np.dot(ab, ab), 1e-6), 0, 1); best = min(best, np.linalg.norm(p - a - ab * t) - w + 1.7)
    return best

def outside():
    BUILD = {'class': schoolhouse, 'messages': cabin, 'ears': heart_tree, 'game': arena, 'profile': card_museum, 'bible': chapel, 'home': my_house, 'leaderboard': hall}
    TURN = {'class': .08, 'messages': -.12, 'ears': .3, 'game': -.12, 'profile': .16, 'bible': -.2, 'home': .12, 'leaderboard': -.14}
    for id, fn in BUILD.items():
        x, z = W(*PLACES[id])
        with group('b_' + id), at(x, 0, z, ry=TURN[id]): fn()
    with group('park_s'):
        with at(.2, 0, 52.5): gate()
        garden(); playground(); pitch()
        cottage(-29, 45, .7, '#BFE3F7', '#3B6FB5', .95); cottage(-12, 45.5, .25, '#FFE0EA', '#D9647A', .9, 1); cottage(12, 47.5, -.35, '#DFF3DC', '#2F8F5B', .85); storybook(29.5, 14, -1.1, 6.2)
    with group('park_n'):
        square(); pond(); market(); campfire(); cottage(-29.5, -18.5, .9, '#FFE9B8', '#E07B2C', .95); storybook(29, -26, -.9, 6.8); cottage(29.5, -43, -.7, '#E8DDFB', '#7A52C7', .95, 1); cottage(-28, -46, .6, '#D7F0E6', '#2E8C8C', 1)
        for x, z, ry in ((-3.4, -21, 1.2), (-7.4, 11.4, 2.2), (9.6, 32, -1.4), (-15.4, -11.8, -.4), (6, -39, -1.2)): bench(x, z, ry)
        for x, z, ry, words in ((-2.6, 42, .25, ('MY HOUSE', 'HALL OF CHAMPS')), (-1.8, -27.5, .2, ('MY CLASS', 'MY TEACHER')), (-1.2, 9, .3, ('PLAYGROUND', 'SUNDAY SCHOOL'))):
            with at(x, 0, z, ry=ry):
                cyl(.09, .07, 2.7, 0, 0, 0, POST, 8); sph(.14, 0, 2.75, 0, GOLD); solid(.4, .4, h=2)
                for i, w in enumerate(words): sg = 1 if i else -1; poly([(-.95, -.2), (.75, -.2), (1.05, 0), (.75, .2), (-.95, .2)] if sg > 0 else [(.95, -.2), (-.75, -.2), (-1.05, 0), (-.75, .2), (.95, .2)], .08, sg * .35, 2.35 - i * .5, .06, [BLUE, CORAL][i], b=.02); [wordy(q, .23, sg * .32, 2.35 - i * .5, .12, g) for g, q in ((('faith', w), ('plain', 'STORY HALL')) if w == 'SUNDAY SCHOOL' else ((None, w),))]
    # the neighbours, each by the thing they do
    for n, x, z, ry in (('bisi', -8.0, 14.6, .9), ('okoro', -20.0, 33.6, -.7), ('femi', 1.4, 5.0, .2), ('musa', -17.5, 1.1, -2.49), ('ada', 11.6, 21.0, .7), ('teju', 14.8, 13.2, -.7)): spot('who:' + n, x, z, .8, ry, 1.9); solid(.5, .5, x, z, 1.5)
    # planting
    r = random.Random(11); kinds = ['tree'] * 5 + ['blossom'] * 2 + ['palm'] * 2 + ['pine']
    placed = []
    def put(kind, n, rad, x0, x1, z0, z1, gap, s0=.85, s1=1.25):
        c = 0; tries = 0
        while c < n and tries < n * 60:
            tries += 1; x, z = r.uniform(x0, x1), r.uniform(z0, z1)
            if not free(x, z, rad) or any(math.hypot(x - a, z - b) < gap + g for a, b, g in placed): continue
            k = r.choice(kinds) if kind == 'any' else kind; s = r.uniform(s0, s1); inst(k, x, z, 0, r.uniform(0, 6.28), s); c += 1
            if kind in ('any', 'pine'): placed.append((x, z, 1.4)); solid(.6, .6, x, z, 2.4)
            elif gap: placed.append((x, z, .3)); solid(1.1 * s, 1.1 * s, x, z, .7 * s)
    put('any', 46, 1.7, -32, 32, -52, 54, 1.6); put('bush', 60, .9, -32, 32, -52, 54, .5, .7, 1.2)
    for k in 'abcd': put('flower_' + k, 85, .35, -32, 32, -52, 54, 0, .9, 1.5)
    put('grass', 260, .15, -33, 33, -53, 56, 0, .8, 1.5); put('rock', 16, .8, -32, 32, -52, 54, .5, .6, 1.2)
    # forest edge
    for i in range(120):
        side = i % 4; t = r.random()
        x, z = [(-36 - r.random() * 11, -58 + t * 122), (36 + r.random() * 11, -58 + t * 122), (-44 + t * 88, -57 - r.random() * 9), (-44 + t * 88, 61 + r.random() * 8)][side]
        if abs(x) < 4 and z > 50: continue
        inst(r.choice(['pine', 'pine', 'far', 'far'] if side != 3 else ['far', 'palm']), x, z, 0, r.random() * 6, r.uniform(1, 1.7))
    # lamps along the path, fences round the edge
    for i in range(6, len(MAIN) - 6, 12):
        a, b = np.array(MAIN[i]), np.array(MAIN[i + 1]); d = (b - a) / np.linalg.norm(b - a); s = 1 if (i // 12) % 2 else -1; p = a + np.array((-d[1], d[0])) * 2.35 * s
        if math.hypot(p[0] - SQUARE[0], p[1] - SQUARE[1]) > 7: inst('lamp', p[0], p[1]); solid(.3, .3, p[0], p[1], 3)
    for i in range(54):
        z = -53 + i * 2.02
        for s in (-1, 1): inst('fence', s * 33.6, z, 0, math.pi / 2)
    for i in range(33):
        x = -32.4 + i * 2.02; inst('fence', x, -54); abs(x) > 5 and inst('fence', x, 56.2)
    protos()
if __name__ == '__main__':
    import runpy

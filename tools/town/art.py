"""Flat pictures of the town, rendered from the same models the 3D town uses.
python art.py map|ground|<sprite> ...   writes PNGs to $TOWN_WORK/art (pack.mjs turns them into public/art/*.webp)."""
import bpy, sys, os, json
from build import *
from kit import *
import kit, town, champ, rooms
OUT_ = WORK + '/art'; os.makedirs(OUT_, exist_ok=True)
SKIN = ['#F6D3B3', '#E0AC69', '#C68642', '#8D5524', '#6B4226', '#4A2C1A']; HAIR = ['#1B1B1B', '#4A2C1A', '#8B5A2B', '#D9A441', '#B23A2E']; FIT = ['#2F5BFF', '#F2B33D', '#FF5A3C', '#0B1026', '#1E8F5A', '#8A4FFF', '#FF7AB6', '#00A3C4']
C_ = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

def flush(hide='plain'):
    [kit.acc().g.pop(k) for k in list(kit.acc().g) if k[0] == hide]; objs = kit.build(); assign(objs); kit.reset(); return objs
def kid(x, z, ry=0, skin=3, hair=1, hc=0, fit=0, extra=None, arm_l=0, arm_r=0, sit=False, y=0, s=1):
    """One posed Champ. arm_*: degrees raised out to the side."""
    kit.reset(); champ.champ(); objs = kit.build(); keep = []
    for o in objs:
        g, m = o['grp'], o['mat']
        if (g.startswith('hair_') and g != f'hair_{hair}') or (g.startswith('x_') and g != f'x_{extra}'): bpy.data.objects.remove(o); continue
        if m in ('skin', 'outfit', 'hair'):
            a = o.data.color_attributes['Col']; n = len(o.data.vertices); c = np.zeros(n * 4, 'f4'); a.data.foreach_get('color', c); c = c.reshape(-1, 4); c[:, :3] *= lin({'skin': SKIN[skin], 'outfit': FIT[fit], 'hair': HAIR[hc]}[m]); a.data.foreach_set('color', c.ravel()); o['mat'] = 'solid'
        j = 'head' if g == 'eyes' or g.startswith('hair_') or g in ('x_headband', 'x_crown') else 'torso' if g.startswith('x_') else g; p = champ.JOINTS[j]
        M = Matrix.Translation(p if g != 'eyes' else (p[0], p[1] + .27, p[2]))
        if g == 'arm_l': M = M @ Matrix.Rotation(math.radians(-arm_l), 4, 'Z')
        if g == 'arm_r': M = M @ Matrix.Rotation(math.radians(arm_r), 4, 'Z')
        if g.startswith('leg') and sit: M = M @ Matrix.Rotation(math.radians(-82), 4, 'X')
        o.matrix_world = C_ @ Matrix.Translation((x, y - (.24 * s if sit else 0), z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Scale(s, 4) @ M @ C_.inverted(); keep.append(o)
    assign(keep); kit.reset(); return keep
def cardface(x, y, z, s=1, ry=0):
    with at(x, y, z, ry=ry, s=s):
        poly(round_pts(1.7, 2.3, .16), .12, 0, 0, 0, GOLD, b=.03); poly(round_pts(1.52, 2.12, .1), .04, 0, 0, .07, BLUE, b=.01); poly(star_pts(), .03, 0, .78, .1, GOLD, b=0, s=.17); poly(round_pts(1.1, .2, .1), .03, 0, -.74, .1, CREAM, b=0); poly(round_pts(.7, .12, .06), .03, 0, -.94, .1, GOLD, b=0)
def book(x, y, z, s, c, mark):
    with at(x, y, z, ry=-.5, rx=-.28, s=s):
        box(1.5, 2, .1, 0, 0, .24, c, b=.05); box(1.5, 2, .1, 0, 0, -.24, c, b=.05); box(.12, 2, .5, -.74, 0, 0, shade(c, .8), b=.05); box(1.38, 1.86, .4, .02, 0, 0, '#FFF6DF', b=.02)
        if mark == 'cross': box(.17, 1.0, .06, 0, .55, .31, GOLD, b=.02); box(.62, .17, .07, 0, 1.12, .31, GOLD, b=.02)
        else: poly(star_pts(), .06, 0, 1.05, .31, GOLD, b=.01, s=.44)
        box(.2, .5, .03, .4, -.3, .02, CORAL, b=0)
def coins(n, x=0, z=0, seed=0):
    r = random.Random(seed)
    for i in range(n): cyl(.5, .5, .15, x + r.uniform(-.05, .05), i * .16, z + r.uniform(-.05, .05), GOLD if i % 2 else '#FFC85A', 32, b=.03)
    poly(star_pts(), .05, x, n * .16, z, CREAM, b=.01, s=.3, rx=-math.pi / 2)
def flame(s=1):
    prof = lambda r, h: [(0, 0)] + [(r * 1.12 * math.sin(math.pi * t ** .62) ** .8 * (1 - t) ** .55, h * t) for t in np.linspace(.02, .98, 22)] + [(0, h)]
    lathe(prof(.62, 1.7), 0, 0, 0, CORAL, 28); lathe(prof(.34, .95), .3, .05, .12, CORAL, 24, rz=-.2); lathe(prof(.36, 1.0), -.32, .05, .1, CORAL, 24, rz=.22); lathe(prof(.4, 1.05), 0, .02, .36, GOLD, 24); lathe(prof(.26, .62), 0, .02, .56, '#FFF0B8', 20)
def rocket():
    with at(0, 1.1, 0, rz=-.5):
        lathe([(.3, -.9), (.5, -.55), (.58, .1), (.5, .65), (.36, 1)], 0, 0, 0, CREAM, 32); lathe([(.37, .98), (.24, 1.3), (0, 1.62)], 0, 0, 0, CORAL, 32); torus(.21, .05, 0, .35, .54, GOLD, 24, 8); sph(.2, 0, .35, .5, '#8FD3F2', sub=3, sz=.4); torus(.535, .04, 0, -.42, 0, BLUE, 32, 8, rx=math.pi / 2)
        for i in range(3): a = i * 2.094 + .5; poly([(0, 0), (.55, -.45), (.5, -.75), (0, -.45)], .09, math.sin(a) * .42, -.35, math.cos(a) * .42, BLUE, b=.02, ry=a - math.pi / 2)
        lathe([(0, -1.95), (.16, -1.45), (.26, -1.1), (.2, -.9)], 0, 0, 0, GOLD, 24, mat='glow'); lathe([(0, -1.6), (.1, -1.25), (.15, -1)], 0, 0, .12, CORAL, 20, mat='glow')
def crew(): kid(-.92, -.25, .18, 2, 2, 0, 5, 'headband'); kid(.95, -.25, -.18, 0, 0, 4, 4, arm_r=128); kid(-.42, .25, .1, 5, 4, 0, 1, arm_l=128); kid(.45, .25, -.1, 1, 5, 2, 7); kid(0, .62, 0, 3, 1, 0, 0, 'cape', arm_l=0, arm_r=128)
def story():
    kid(0, 0, 0, 3, 3, 0, 2, sit=True, y=.62, s=1.25); kit.reset(); lathe([(.42, 0), (.45, .1), (.4, .36), (0, .38)], 0, 0, 0, BLUE, 24); rug_round(0, .5, 1.75, [CREAM, GOLD, CORAL]); 
    with at(0, .72, .42, rx=-.5): box(.3, .02, .36, -.15, 0, 0, '#FFF6DF', b=0, rz=-.12); box(.3, .02, .36, .15, 0, 0, '#FFF6DF', b=0, rz=.12); box(.64, .02, .4, 0, -.035, 0, CORAL, b=0)
    flush(); kid(-1.02, .85, 2.0, 5, 4, 0, 1, sit=True, s=.9); kid(1.02, .85, -2.0, 1, 5, 2, 4, sit=True, s=.9); kid(-.45, 1.5, 2.8, 0, 0, 4, 5, sit=True, s=.9); kid(.5, 1.5, -2.8, 2, 1, 0, 0, sit=True, s=.9)
def pup():
    champ.dog(); objs = kit.build(); kit.reset()
    for o in objs:
        g = o['grp']; ps = {'dog_head': [(0, .4, .24)], 'dog_tail': [(0, .32, -.24)], 'dog_leg': [(s * .085, .2, z) for s in (-1, 1) for z in (.15, -.15)]}.get(g, [(0, 0, 0)])
        for i, p in enumerate(ps):
            q = o if i == 0 else bpy.data.objects.new('leg', o.data); 
            if i: q['mat'] = o['mat']; q['grp'] = g; bpy.context.collection.objects.link(q)
            q.location = b2(p)
    assign(objs)
def quiz(): [text('?', s, x, y, z, c, depth=s * .16, ry=r) for s, x, y, z, c, r in ((2.4, 0, 1.0, 0, BLUE, 0), (1.3, -1.15, 1.0, -.1, CORAL, .25), (1.3, 1.15, .8, .1, GOLD, -.25))]
def stone(): sph(.8, 0, .3, 0, '#B9B4A6', sub=3, sy=.42, noise=.09, seed=3); [bush(x, z, r, seed=i) for i, (x, z, r) in enumerate(((-.8, .25, .2), (.78, .3, .24), (.55, -.5, .22)))]
def wrap(fn):
    def f(): fn(); flush()
    return f
# name: (scene, camera direction (x, y, z), pixels)
S_ = dict(school=(wrap(town.schoolhouse), (.45, .42, 1)), cabin=(wrap(town.cabin), (-.5, .45, 1)), heart_tree=(wrap(town.heart_tree), (.35, .35, 1)), arena=(wrap(town.arena), (.3, .4, 1)), museum=(wrap(town.card_museum), (.4, .42, 1)), chapel=(wrap(town.chapel), (-.5, .4, 1)), house=(wrap(town.my_house), (.5, .45, 1)), hall=(wrap(town.hall), (-.4, .42, 1)),
    trophy=(wrap(lambda: rooms.trophy(0, 0, 0, 2)), (.35, .3, 1)), flame=(wrap(flame), (.2, .22, 1)), rocket=(wrap(rocket), (.2, .15, 1)), coins=(wrap(lambda: (coins(7), coins(4, 1.0, .35, 1), coins(2, -.85, .55, 2))), (.3, .5, 1)), quiz=(wrap(quiz), (.25, .18, 1)), book=(wrap(lambda: book(0, 0, 0, 1, '#7A52C7', 'star')), (0, .1, 1)), bible=(wrap(lambda: book(0, 0, 0, 1, '#2D4470', 'cross')), (0, .1, 1)), stone=(wrap(stone), (.3, .5, 1)),
    card=(lambda: (cardface(0, 1.2, 0), flush(), kid(0, .2, 0, 3, 1, 0, 0, 'cape', arm_r=128, y=.62, s=1.12)), (-.42, .12, 1)), crew=(crew, (0, .16, 1)), storytime=(story, (.5, .62, 1)), puppy=(pup, (.7, .35, 1)), champ=(lambda: kid(0, 0, 0, 3, 1, 0, 0, 'cape', arm_r=128), (.2, .14, 1)))

def light(sky=.85):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .87, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = sky
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 2.9; l.angle = .09; l.color = (1, .94, .83); o = bpy.data.objects.new('sun', l); o.rotation_euler = SUN; s.collection.objects.link(o)
def ortho(cam, tgt, scale, res, out, samples):
    s = cycles(samples); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = scale; c.clip_end = 500; o = bpy.data.objects.new('c', c); o.location = cam; o.rotation_euler = (tgt - cam).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = out; bpy.ops.render.render(write_still=True); return o
def corners():
    P = []
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.hide_render: v = np.zeros(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', v); M = np.array(o.matrix_world); P.append(v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    return np.concatenate(P)
def sprite(name):
    fn, d = S_[name]; kit.reset(); fn(); bpy.context.view_layer.update(); s = bpy.context.scene; s.render.film_transparent = True; light(); P = corners(); d = b2(d).normalized(); q = d.to_track_quat('Z', 'Y'); X, Y = np.array(q @ Vector((1, 0, 0))), np.array(q @ Vector((0, 1, 0))); u, v = P @ X, P @ Y
    w, h = np.ptp(u) * 1.03, np.ptp(v) * 1.03; mid = Vector(X * (u.max() + u.min()) / 2 + Y * (v.max() + v.min()) / 2); k = 720 / max(w, h); ortho(mid + d * 100, mid, max(w, h), (round(w * k), round(h * k)), f'{OUT_}/{name}.png', 72)
EL, WIDE, MID = math.radians(55), 68, (0, 2.2, 2.5)
def townmap(name):
    full = name != 'meadow'; A = make_town(); [A.g.pop(k) for k in list(A.g) if k[0] in {'town': ('plain',), 'town_plain': ('faith',), 'meadow': ('faith', 'plain')}[name]]; keep = json.loads(json.dumps(A.spots)); objs = kit.build(); assign(objs); made = realize(objs, A); from PIL import Image
    base = np.asarray(Image.open(WORK + '/ground.png').convert('RGB'), 'f4'); H, W = base.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; e = np.clip(np.minimum(yy, H - yy) / 90, 0, 1)[..., None]; Image.fromarray((base * e + np.array([116, 196, 84]) * (1 - e)).astype('u1')).save(OUT_ + '/base.png')
    f = ground_mesh(); [setattr(n, 'image', bpy.data.images.load(OUT_ + '/base.png')) for n in f.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE']
    kit.reset(); box(400, .02, 400, 0, -.04, 0, '#74C454', b=0); flush()
    protos = {o['grp'][6:]: [q for q in objs if q['grp'] == o['grp']] for o in objs if o['grp'].startswith('proto_')}; r = random.Random(5); pts = []
    for i in range(900):
        x, z = r.uniform(-37, 37), r.choice([r.uniform(-82, -57), r.uniform(60, 84)])
        if (z > 0 and abs(x) < 3.5) or any((x - a) ** 2 + (z - b) ** 2 < 11 for a, b in pts): continue
        pts.append((x, z)); k = r.choice(['tree', 'tree', 'pine', 'pine', 'blossom', 'bush']); s = r.uniform(.9, 1.5)
        for o in protos[k]: n = bpy.data.objects.new('i', o.data); n.location = (x, -z, 0); n.rotation_euler = (0, 0, r.uniform(0, 6)); n.scale = (s,) * 3; bpy.context.collection.objects.link(n)
    d = Vector((0, -math.cos(EL), math.sin(EL))); tall = WIDE * 43 / 24; mid = b2(MID); bpy.context.view_layer.update()
    X, Y = np.array((1, 0, 0)), np.array((0, math.sin(EL), math.cos(EL))); m = np.array(mid); out = {}
    for p in town.PLACES:
        for o in objs:
            if o['grp'] == 'b_' + p and not full: o.hide_render = True
        P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in objs if o['grp'] == 'b_' + p]) - m; u = 50 + P @ X / WIDE * 100; v = 50 - P @ Y / tall * 100; s = next(q for q in keep if q['id'] == 'door:' + p); D = np.array(b2((s['x'], 0, s['z']))) - m
        out[p] = dict(x0=round(float(u.min()), 1), x1=round(float(u.max()), 1), y0=round(float(v.min()), 1), y1=round(float(v.max()), 1), door=[round(float(50 + D @ X / WIDE * 100), 1), round(float(50 - D @ Y / tall * 100), 1)])
    print(json.dumps(out)); light(.7); ortho(mid + d * 150, mid, tall, (1344, 2408), f'{OUT_}/{name}.png', 40)
if __name__ == '__main__':
    for n in sys.argv[1:]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        if n in ('town', 'town_plain', 'meadow'): townmap(n)
        else: sprite(n)
        print('done', n, flush=True)

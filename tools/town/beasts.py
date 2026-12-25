"""The animals of the Bible stories, modelled like clay: soft shapes pressed together, smoothed, then coloured by hand.
python build.py beasts   Groups are <animal>.<part>; part pivots go to the game in beasts.json."""
import bpy, math, random
import numpy as np
from mathutils import Matrix, Vector
import kit
from kit import *
from people import lock, W1
pi = math.pi
PIVOT = {}   # animal -> part -> [x, y, z]

def clay(parts, color, vox=.03, soft=5, keep=1.0, origin=(0, 0, 0), mat='solid'):
    """parts: ('s', x, y, z, r, sx, sy, sz) balls and ('c', p, q, r1, r2) limbs. color(x, y, z) in the animal's own space."""
    objs = []
    for p in parts:
        me = bpy.data.meshes.new('p'); bm = bmesh.new()
        if p[0] == 's':
            _, x, y, z, r, sx, sy, sz = (list(p) + [1, 1, 1])[:8]; bmesh.ops.create_icosphere(bm, subdivisions=4, radius=r)
            for v in bm.verts: v.co = (v.co.x * sx + x, v.co.y * sy + y, v.co.z * sz + z)
        else:
            _, a, b, r1, r2 = p; a, b = Vector(a), Vector(b); d = b - a; bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=r1, radius2=r2, depth=d.length)
            M = Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4(); bm.transform(M)
            for c, r in ((a, r1), (b, r2)):
                q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=3, radius=r); q.transform(Matrix.Translation(c)); t = bpy.data.meshes.new('t'); q.to_mesh(t); q.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); objs.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; o = objs[0]; bpy.context.view_layer.objects.active = o
    if len(objs) > 1: bpy.ops.object.join()
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = soft
    if keep < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); V = np.array([v.co[:] for v in me.vertices]); F = [list(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); C = np.array([lin(color(*v)) if isinstance(color(*v), str) else color(*v) for v in V]) if callable(color) else np.tile(lin(color), (len(V), 1))
    kit.emit(V - np.array(origin), F, C, T(), mat, True, 0)
def eyes(x, y, z, r, turn=.5, o=(0, 0, 0), lid=None):
    for s in (-1, 1):
        sph(r, s * x - o[0], y - o[1], z - o[2], '#1C1210', sub=3, sz=.7, mat='eye', ry=s * turn); d = Vector((s * math.sin(turn), .35, math.cos(turn))).normalized() * r * .82
        sph(r * .3, s * x + d.x - o[0], y + d.y - o[1], z + d.z - o[2], W1, sub=2, mat='glint'); sph(r * .15, s * x + d.x * .9 - s * r * .3 - o[0], y - r * .35 - o[1], z + d.z * .98 - o[2], W1, sub=1, mat='glint')
        if lid: lock([(s * x - s * r * .75 - o[0], y + r * 1.5 - o[1], z + r * .3 - o[2]), (s * x + s * r * .1 - o[0], y + r * 1.6 - o[1], z + r * .15 - o[2]), (s * x + s * r * .95 - o[0], y + r * 1.0 - o[1], z - r * .3 - o[2])], r * .17, r * .08, lid, 6, 'solid')
def smile(y, z, w, c, o, r=.006, up=.4):
    [lock([(0, y - o[1], z - o[2]), (s * w * .55, y - w * .22 - o[1], z - w * .12 - o[2]), (s * w, y + w * up * .3 - o[1], z - w * .5 - o[2])], r, r * .5, c, 6, 'solid') for s in (-1, 1)]
@contextmanager
def part(beast, name, at_=(0, 0, 0)):
    PIVOT.setdefault(beast, {})[name] = [round(float(v), 3) for v in at_]
    with group(f'{beast}.{name}'): yield at_
def legs(beast, places, shape):
    """Four legs, front pair first. shape(front) draws one leg with its hip at the origin."""
    for i, (x, y, z) in enumerate(places):
        for s in (-1, 1):
            with part(beast, f'leg{i}{"l" if s < 0 else "r"}', (s * x, y, z)): shape(i == 0, s)
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def noise(x, y, z, k=1): return math.sin(x * 7 * k + 1.3 * math.sin(z * 5 * k)) * math.cos(y * 6 * k + 1.1 * math.sin(x * 4 * k))

def elephant():
    g, d, pk = '#9FA6B2', '#7E8593', '#E7A9A6'; b = 'elephant'
    skin = lambda x, y, z: mix(d, g, smooth(.4, 1.5, y) * .8 + .1 * noise(x, y, z) + .1)
    with part(b, 'body'): clay([('s', 0, 1.32, -.1, .66, .98, .98, 1.32), ('s', 0, 1.42, .45, .52), ('s', 0, 1.2, -.62, .56), ('c', (0, 1.45, .5), (0, 1.62, .85), .42, .36)], skin, .05)
    o = (0, 1.72, .86)
    with part(b, 'head', o):
        clay([('s', 0, 1.8, 1.02, .46, 1, 1.02, .95), ('s', 0, 1.62, 1.22, .33), ('s', -.17, 2.02, 1.02, .28), ('s', .17, 2.02, 1.02, .28)] + [('c', (s * .18, 1.52, 1.3), (s * .2, 1.44, 1.4), .13, .1) for s in (-1, 1)], skin, .04, origin=o)
        eyes(.3, 1.84, 1.38, .068, .6, o, d); [lock([(s * .2 - o[0], 1.44 - o[1], 1.4 - o[2]), (s * .24, 1.3 - o[1], 1.56 - o[2]), (s * .22, 1.34 - o[1], 1.75 - o[2])], .055, .022, '#FBF3DF', 12, 'solid') for s in (-1, 1)]
    t = (0, 1.62, 1.42)
    with part(b, 'trunk', t):
        P = [(0, 1.62, 1.4), (0, 1.4, 1.62), (0, 1.1, 1.72), (0, .8, 1.74), (0, .55, 1.82), (0, .46, 1.98)]; r = [.2, .17, .14, .115, .1, .085]
        clay([('c', P[i], P[i + 1], r[i], r[i + 1]) for i in range(5)], lambda x, y, z: mix(d, g, .75 + .25 * math.sin(y * 48)), .034, 4, origin=t)
    for s in (-1, 1):
        q = (s * .38, 1.95, .95)
        with part(b, 'earl' if s < 0 else 'earr', q): clay([('s', s * .75, 1.72, .84, .42, 1, 1.2, .16), ('s', s * .6, 1.92, .88, .33, 1, 1, .2), ('s', s * .8, 1.42, .82, .24, 1, 1.1, .2)], lambda x, y, z: mix(g, pk, .75 * smooth(.86, .9, z) * smooth(.95, .5, abs(x - s * .72) * 2.4 + abs(y - 1.7) * .9)), .04, 6, origin=q)
    def leg(f, s): clay([('c', (0, .1, 0), (0, -.72, 0), .27, .215), ('s', 0, -.8, .02, .24, 1, .7, 1.05)], lambda x, y, z: mix(d, g, .3 + .5 * smooth(-.9, 0, y)), .045); [sph(.05, a, -.88, .2 - abs(a) * .5, '#F4E7D0', sz=.6, sub=2) for a in (-.12, 0, .12)]
    legs(b, [(.33, .95, .42), (.33, .95, -.62)], leg)
    with part(b, 'tail', (0, 1.5, -.98)): lock([(0, 0, 0), (0, -.2, -.12), (0, -.55, -.12)], .045, .025, g, 8, 'solid'); [lock([(0, -.54, -.12), (.03 * math.cos(i), -.64, -.12 + .03 * math.sin(i)), (.05 * math.cos(i), -.76, -.12 + .05 * math.sin(i))], .02, .004, '#4A4650', 5, 'solid') for i in range(6)]
def patches(seed, n, box):
    q = random.Random(seed); return np.array([[q.uniform(*box[i]) for i in range(3)] for _ in range(n)])
def giraffe():
    b = 'giraffe'; hide, spot, cream = '#F3CE84', '#B5702F', '#FBEBC8'; S = patches(4, 210, ((-.45, .45), (.6, 3.2), (-.95, 1.2)))
    def coat(x, y, z):
        e = np.sort(np.linalg.norm(S - np.array([x, y, z]), axis=1))[:2]; k = smooth(.02, .05, e[1] - e[0]); under = smooth(1.05, 1.25, y); return mix(cream, hide, under) * (1 - k * under * .96) + lin(spot) * (k * under * .96)
    with part(b, 'body'): clay([('s', 0, 1.42, -.2, .42, .92, .95, 1.4), ('s', 0, 1.52, .28, .38), ('s', 0, 1.4, -.55, .38), ('c', (0, 1.62, .35), (0, 2.2, .68), .27, .17), ('c', (0, 2.2, .68), (0, 2.82, .92), .17, .135)], coat, .03, 5)
    with group('giraffe.body'): [lock([(0, 1.85 + i * .1, .34 + i * .043), (0, 1.94 + i * .1, .24 + i * .04), (.02 * (-1) ** i, 1.98 + i * .1, .2 + i * .04)], .036, .01, '#8A5228', 6, 'solid', .5) for i in range(11)]
    o = (0, 2.84, .92)
    with part(b, 'head', o):
        clay([('s', 0, 2.95, .98, .205, 1, .95, 1.1), ('c', (0, 2.92, 1.08), (0, 2.8, 1.36), .155, .13), ('s', 0, 2.78, 1.42, .145, 1.08, .85, .95)], lambda x, y, z: mix(hide, cream, smooth(1.2, 1.36, z)), .026, 5, origin=o)
        eyes(.155, 3.0, 1.1, .052, .85, o, '#8A5228'); smile(2.76, 1.555, .09, '#8A5A3A', o); [sph(.014, s * .05, 2.83 - o[1], 1.55 - o[2], '#8A5A3A', sub=2) for s in (-1, 1)]
        for s in (-1, 1): rod((s * .075, 3.1 - o[1], .95 - o[2]), (s * .09, 3.27 - o[1], .92 - o[2]), .026, hide, 10); sph(.043, s * .09, 3.29 - o[1], .92 - o[2], '#8A5228', sub=3); lock([(s * .15, 3.05 - o[1], .9 - o[2]), (s * .27, 3.1 - o[1], .87 - o[2]), (s * .37, 3.07 - o[1], .87 - o[2])], .055, .012, hide, 9, 'solid', .45)
    def leg(f, s): clay([('c', (0, .08, 0), (0, -.58, 0), .125, .075), ('c', (0, -.58, 0), (0, -1.08, 0), .078, .062), ('s', 0, -.58, 0, .088)], lambda x, y, z: coat(x + s * .2, y + 1.2, z + (.35 if f else -.5)), .028, 4); cyl(.085, .068, .11, 0, -1.2, .01, '#6B4027', 16, .02)
    legs(b, [(.19, 1.2, .32), (.19, 1.2, -.58)], leg)
    with part(b, 'tail', (0, 1.6, -.88)): lock([(0, 0, 0), (0, -.25, -.12), (0, -.6, -.1)], .03, .014, hide, 7, 'solid'); [lock([(0, -.58, -.1), (.02 * math.cos(i), -.7, -.1), (.04 * math.cos(i), -.82, -.1 + .04 * math.sin(i))], .018, .004, '#6B3E20', 5, 'solid') for i in range(6)]
def horsey(b, coat, mane, muzzle, k=1.0, ear=.12, leg_c=None, hoof='#4A4038'):
    with part(b, 'body'): clay([('s', 0, .98, -.1, .34, .92, .95, 1.5), ('s', 0, 1.02, .28, .31), ('s', 0, 1.0, -.45, .32), ('c', (0, 1.1, .36), (0, 1.52, .64), .24, .165)], coat, .026, 5)
    with group(b + '.body'): [lock([(0, 1.28 + i * .05, .36 + i * .035), (0, 1.38 + i * .052, .28 + i * .034), (.015 * (-1) ** i, 1.4 + i * .052, .23 + i * .034)], .034, .012, mane(i), 6, 'solid', .5) for i in range(9)]
    o = (0, 1.52, .62)
    with part(b, 'head', o):
        clay([('s', 0, 1.64, .68, .2, .95, 1, 1.05), ('c', (0, 1.6, .78), (0, 1.44, 1.04), .155, .12), ('s', 0, 1.42, 1.08, .13, 1.02, .9, .95)], lambda x, y, z: lin(muzzle) * smooth(1.0, 1.08, z) + lin(coat(x, y, z)) * (1 - smooth(1.0, 1.08, z)) if not isinstance(coat(x, y, z), str) else mix(coat(x, y, z), muzzle, smooth(1.0, 1.08, z)), .022, 5, origin=o)
        eyes(.148, 1.68, .8, .046, .85, o, '#3A2A22'); smile(1.4, 1.2, .075, '#2A2220', o); [sph(.013, s * .045, 1.47 - o[1], 1.185 - o[2], '#2A2220', sub=2) for s in (-1, 1)]
        for s in (-1, 1): lock([(s * .1, 1.78 - o[1], .62 - o[2]), (s * .13, 1.78 + ear * .7 - o[1], .6 - o[2]), (s * .12, 1.78 + ear * 1.5 - o[1], .61 - o[2])], .05, .008, mane(0) if ear < .15 else coat(0, 1.3, 0), 9, 'solid', .6)
        [lock([(.01 * (-1) ** i, 1.83 - o[1], .62 + .03 * i - o[2]), (.02 * (-1) ** i, 1.86 - o[1], .72 + .02 * i - o[2]), (.03 * (-1) ** i, 1.78 - o[1], .83 + .01 * i - o[2])], .026, .006, mane(i), 6, 'solid') for i in range(4)]
    lc = leg_c or (lambda y, f, s: coat(s * .2, y + .82, 0))
    def leg(f, s): clay([('c', (0, .08, 0), (0, -.38, 0), .125, .068), ('c', (0, -.38, 0), (0, -.72, 0), .07, .055), ('s', 0, -.38, 0, .076)], lambda x, y, z: lc(y, f, s), .024, 4); cyl(.075, .058, .1, 0, -.82, .01, hoof, 14, .02)
    legs(b, [(.17, .82, .28), (.17, .82, -.46)], leg)
    with part(b, 'tail', (0, 1.14, -.56)): [lock([(0, 0, 0), (.02 * math.cos(i), -.1, -.12), (.05 * math.cos(i * 2), -.3 - .02 * i, -.13 + .04 * math.sin(i * 2)), (.04 * math.cos(i * 2), -.5 - .015 * i, -.1)], .03, .006, mane(i), 6, 'solid') for i in range(8)]
def zebra():
    W, K = lin('#FBF7EE'), lin('#2B2A30')
    def coat(x, y, z):
        a = (z * 9.5 + .9 * math.sin(y * 5) + abs(x) * 1.6) if y < 1.32 else (y * 15 + z * 9); s = math.sin(a * 1.75); k = smooth(-.12, .12, s - (.18 if y < 1.32 else .45)) * smooth(.62, .74, y + .1 * math.sin(z * 9)); return W * (1 - k) + K * k
    horsey('zebra', coat, lambda i: ('#2B2A30', '#FBF7EE')[i % 2], '#6E666C', leg_c=lambda y, f, s: W if math.sin(y * 34) < .1 else K)
def donkey(): horsey('donkey', lambda x, y, z: mix('#D8CCBC', '#8C8078', smooth(.68, .86, y) * .9 + .05 * noise(x, y, z)), lambda i: '#4A403C', '#EFE6D8', ear=.24)
def camel():
    b = 'camel'; tan, dark, cr = '#D9A860', '#A87438', '#F0D9A8'; coat = lambda x, y, z: mix(tan, dark, smooth(1.5, 2.0, y) * .55 + .08 * noise(x, y, z)) if y > 1.0 else mix(cr, tan, smooth(.8, 1.0, y))
    with part(b, 'body'):
        clay([('s', 0, 1.3, -.1, .4, .95, .95, 1.5), ('s', 0, 1.32, .38, .34), ('s', 0, 1.3, -.55, .36), ('s', 0, 1.72, -.12, .28, .85, 1.1, 1.0), ('c', (0, 1.25, .55), (0, 1.32, .95), .24, .17), ('c', (0, 1.32, .95), (0, 1.82, 1.12), .165, .13)], coat, .032, 5)
        sheetlike('#B5453A', '#F2B33D')
    o = (0, 1.86, 1.1)
    with part(b, 'head', o):
        clay([('s', 0, 1.95, 1.14, .185, .95, .95, 1.1), ('c', (0, 1.92, 1.24), (0, 1.84, 1.5), .13, .115), ('s', 0, 1.82, 1.52, .125, 1.05, .9, 1)], lambda x, y, z: mix(tan, cr, smooth(1.4, 1.52, z)), .024, 5, origin=o)
        eyes(.14, 1.99, 1.24, .044, .85, o, '#6B4420'); smile(1.79, 1.63, .085, '#6B4420', o); [lock([(s * .11, 2.06 - o[1], 1.08 - o[2]), (s * .17, 2.12 - o[1], 1.05 - o[2]), (s * .2, 2.13 - o[1], 1.05 - o[2])], .04, .01, dark, 8, 'solid', .6) for s in (-1, 1)]; [lock([(.02 * math.cos(i * 2), 2.1 - o[1], 1.1 - o[2]), (.05 * math.cos(i * 2), 2.17 - o[1], 1.12 - o[2]), (.08 * math.cos(i * 2), 2.16 - o[1], 1.17 - o[2] + .03 * math.sin(i))], .03, .006, dark, 6, 'solid') for i in range(6)]
    def leg(f, s): clay([('c', (0, .08, 0), (0, -.55, 0), .13, .072), ('c', (0, -.55, 0), (0, -1.02, 0), .075, .06), ('s', 0, -.55, 0, .092), ('s', 0, -1.04, .03, .1, 1, .5, 1.2)], lambda x, y, z: mix(cr, tan, smooth(-1, -.3, y)), .026, 4)
    legs(b, [(.19, 1.08, .36), (.19, 1.08, -.56)], leg)
    with part(b, 'tail', (0, 1.45, -.9)): lock([(0, 0, 0), (0, -.2, -.08), (0, -.45, -.06)], .028, .014, tan, 7, 'solid'); [lock([(0, -.43, -.06), (.02 * math.cos(i), -.52, -.06), (.03 * math.cos(i), -.62, -.06)], .018, .004, dark, 5, 'solid') for i in range(5)]
def sheetlike(c, trim):
    """A blanket over the camel's back."""
    V, F, C = [], [], []; n, m = 24, 10
    for j in range(m + 1):
        z = -.55 + .85 * j / m
        for i in range(n + 1): a = -1.75 + 3.5 * i / n; r = .44 + (.36 * math.exp(-((z + .12) / .3) ** 2) * math.exp(-(a / .62) ** 2)); V.append((math.sin(a) * r * .98, 1.3 + math.cos(a) * r, z)); C.append(lin(trim if i in (0, 1, n - 1, n) or j in (0, m) or (i % 6 == 3) else c))
    for j in range(m):
        for i in range(n): q = j * (n + 1) + i; F.append([q, q + n + 1, q + n + 2, q + 1])
    kit.emit(V, F, np.array(C), T(), 'solid', True, 0)
def fluffy(b, wool, face_c, k=1):
    """Sheep: a cloud on four legs."""
    q = random.Random(3); P = []
    for i in range(46):
        y = 1 - 2 * (i + .5) / 46; r = math.sqrt(1 - y * y); a = i * 2.4; P.append(('s', math.cos(a) * r * .235, .56 + y * .2, math.sin(a) * r * .36, q.uniform(.085, .115)))
    with part(b, 'body'): clay([('s', 0, .56, 0, .27, .95, .85, 1.35)] + P, lambda x, y, z: mix(shade(wool, .82), wool, smooth(.36, .6, y)), .021, 2)
    o = (0, .72, .36)
    with part(b, 'head', o):
        clay([('s', 0, .76, .44, .13, .92, 1, 1), ('c', (0, .74, .5), (0, .69, .6), .1, .078)], face_c, .017, 5, origin=o); clay([('s', math.cos(i * 1.05) * .07, .87, .42 + math.sin(i * 1.05) * .06, .062) for i in range(6)] + [('s', 0, .9, .42, .08)], wool, .017, 2, origin=o)
        eyes(.082, .785, .53, .032, .6, o); smile(.675, .665, .045, '#6B4A3A', o, .004); sph(.02, 0, .71 - o[1], .672 - o[2], '#D98C84', sub=2, sx=1.3, sy=.8, sz=.6)
        [lock([(s * .1, .81 - o[1], .42 - o[2]), (s * .18, .8 - o[1], .42 - o[2]), (s * .235, .745 - o[1], .43 - o[2])], .034, .012, face_c, 8, 'solid', .55) for s in (-1, 1)]
    legs(b, [(.12, .4, .2), (.12, .4, -.2)], lambda f, s: (cyl(.034, .04, .34, 0, -.33, 0, face_c, 12, .01), cyl(.044, .038, .07, 0, -.4, .006, '#4A3A32', 12, .012)))
    with part(b, 'tail', (0, .62, -.42)): sph(.07, 0, 0, 0, wool, sub=3, noise=.08)
def sheep(): fluffy('sheep', '#FBF6EA', '#E9CFB4')
def cat_body(b, coat, vox=.024):
    with part(b, 'body'): clay([('s', 0, .72, 0, .27, .95, .95, 1.75), ('s', 0, .78, .32, .27), ('s', 0, .72, -.36, .255), ('c', (0, .84, .38), (0, 1.0, .56), .21, .185)], coat, vox, 5)
    def leg(f, s): clay([('c', (0, .1, 0), (0, -.44, 0), .13, .08), ('s', 0, -.53, .045, .1, 1.05, .68, 1.35)], lambda x, y, z: coat(x, .62 + y, .9), vox, 4); [rod((a, -.555, .16), (a, -.52, .172), .006, '#A8763E', 5) for a in (-.032, .032)]
    legs(b, [(.16, .62, .34), (.16, .62, -.4)], leg)
    with part(b, 'tail', (0, .84, -.76)): lock([(0, 0, 0), (0, -.1, -.22), (0, -.05, -.45), (0, .16, -.58)], .042, .026, coat(0, .9, 0), 9, 'solid'); [lock([(0, .14, -.57), (.03 * math.cos(i), .22, -.6 + .03 * math.sin(i)), (.045 * math.cos(i), .31, -.61 + .045 * math.sin(i))], .035, .005, '#8A4A22', 6, 'solid') for i in range(8)]
def cat_head(b, coat, cream, mane=False):
    o = (0, 1.0, .56)
    with part(b, 'head', o):
        clay([('s', 0, 1.08, .68, .225, 1.04, .96, .92), ('s', -.07, 1.0, .87, .092, 1.05, .85, 1), ('s', .07, 1.0, .87, .092, 1.05, .85, 1), ('c', (0, 1.13, .76), (0, 1.06, .93), .075, .058), ('s', 0, .93, .84, .08, 1.1, .8, .9)], lambda x, y, z: mix(coat(0, .9, 0), cream, smooth(.82, .9, z) * smooth(1.09, 1.03, y)), .02, 5, origin=o)
        eyes(.108, 1.14, .84, .044, .42, o, '#7A4A22'); sph(.038, 0, 1.065 - o[1], .975 - o[2], '#7A3E34', sub=3, sx=1.35, sy=.8, sz=.65); rod((0, 1.045 - o[1], .985 - o[2]), (0, .985 - o[1], .965 - o[2]), .005, '#6B3A28', 6); [lock([(0, .985 - o[1], .965 - o[2]), (s * .05, .962 - o[1], .955 - o[2]), (s * .1, .985 - o[1], .92 - o[2])], .006, .003, '#6B3A28', 6, 'solid') for s in (-1, 1)]
        [sph(.006, s * (.075 + .025 * i), 1.0 - .016 * (i % 2) - o[1], .955 - .012 * i - o[2], '#8A5A3A', sub=1) for s in (-1, 1) for i in range(3)]; [(sph(.075, s * .17, 1.27 - o[1], .63 - o[2], coat(0, .9, 0), sub=3, sz=.55), sph(.045, s * .168, 1.265 - o[1], .665 - o[2], '#E9B49A', sub=3, sz=.4)) for s in (-1, 1)]
        if mane:
            q = random.Random(9); cols = ('#8A4A22', '#A85F2A', '#7A3E1C', '#C07A34')
            for ring_, (rr, n, ln, zb) in enumerate(((.215, 26, .2, .7), (.25, 30, .25, .6), (.25, 30, .28, .48))):
                for i in range(n):
                    a = 2 * pi * (i + ring_ * .5) / n; L = ln * q.uniform(.85, 1.2) * (1 + .25 * max(0, -math.sin(a))); cx, cy = math.cos(a), math.sin(a); p = (cx * rr, 1.07 - o[1] + cy * rr, zb - o[2]); lock([p, (cx * (rr + L * .5), p[1] + cy * L * .5, p[2] - .02), (cx * (rr + L * .85), p[1] + cy * L * .85 - .05, p[2] - .1), (cx * (rr + L), p[1] + cy * L - .1, p[2] - .17)], .06, .008, cols[(i + ring_) % 4], 7, 'solid', .6)
def lion():
    c = lambda x, y, z: mix('#F5DDA8', '#DFA04A', smooth(.45, .72, y)); cat_body('lion', c); cat_head('lion', c, '#FBEBCB', True)
def lioness():
    c = lambda x, y, z: mix('#F8E4B8', '#E2AC5C', smooth(.45, .72, y)); cat_body('lioness', c); cat_head('lioness', c, '#FDF0D4')
def rabbit():
    b = 'rabbit'; f, w = '#B98A62', '#FBF1E0'; coat = lambda x, y, z: mix(w, f, smooth(.12, .2, y))
    with part(b, 'body'): clay([('s', 0, .2, -.04, .135, 1, .95, 1.25), ('s', 0, .2, .1, .1)], coat, .014, 5); sph(.052, 0, .2, -.215, w, sub=3, noise=.09)
    o = (0, .29, .14)
    with part(b, 'head', o):
        clay([('s', 0, .34, .18, .1, 1, .95, 1.02), ('s', 0, .305, .255, .052, 1.15, .85, .9)], lambda x, y, z: mix(f, w, smooth(.24, .28, z)), .011, 4, origin=o); eyes(.066, .355, .242, .026, .65, o); sph(.014, 0, .325 - o[1], .3 - o[2], '#E58A8A', sub=2, sx=1.3, sy=.8)
        [(lock([(s * .04, .42 - o[1], .15 - o[2]), (s * .062, .52 - o[1], .13 - o[2]), (s * .066, .64 - o[1], .1 - o[2])], .036, .014, f, 9, 'solid', .5), lock([(s * .042, .44 - o[1], .166 - o[2]), (s * .063, .53 - o[1], .148 - o[2]), (s * .066, .61 - o[1], .122 - o[2])], .02, .006, '#EDB6A8', 7, 'solid', .4)) for s in (-1, 1)]
    legs(b, [(.055, .12, .11), (.08, .13, -.1)], lambda fr, s: clay([('s', 0, -.01, 0, .045 if fr else .075), ('s', 0, -.085, .03, .034, 1, .75, 1.3 if fr else 2)], lambda x, y, z: mix(w, f, smooth(-.08, 0, y)), .011, 3))
    with part(b, 'tail', (0, .2, -.21)): sph(.03, 0, 0, 0, w, sub=2)
def tortoise():
    b = 'tortoise'; g, sh, hi = '#93AE5A', '#8A6234', '#CFA25C'; S = patches(2, 26, ((-.3, .3), (.18, .5), (-.36, .36)))
    def shell(x, y, z): e = np.sort(np.linalg.norm(S - np.array([x, y, z]), axis=1))[:2]; k = smooth(.012, .035, e[1] - e[0]); return mix(hi, sh, k)
    with part(b, 'body'): clay([('s', 0, .2, 0, .3, 1, .82, 1.15)], lambda x, y, z: shell(x, y, z) if y > .15 else lin('#E8CF94'), .018, 3); torus(.3, .032, 0, .17, 0, '#B98848', 36, 9, rx=pi / 2)
    o = (0, .2, .32)
    with part(b, 'head', o): clay([('c', (0, .18, .28), (0, .29, .44), .062, .066), ('s', 0, .32, .49, .092, 1, .95, 1.1)], g, .013, 4, origin=o); eyes(.066, .355, .54, .025, .65, o); smile(.292, .592, .04, '#5A6E30', o, .004)
    legs(b, [(.2, .15, .22), (.2, .15, -.22)], lambda f, s: clay([('c', (0, .02, 0), (s * .05, -.1, .02), .068, .062)], g, .014, 3))
    with part(b, 'tail', (0, .14, -.33)): lock([(0, 0, 0), (0, -.02, -.06), (0, -.04, -.1)], .03, .008, g, 7, 'solid')
def dove():
    b = 'dove'; w, g = '#FFFDF6', '#E3E6EE'
    with part(b, 'body'): clay([('s', 0, 0, 0, .1, .9, .85, 1.45), ('s', 0, .05, .11, .075), ('c', (0, .07, .12), (0, .13, .17), .056, .05), ('s', 0, .15, .185, .06)], w, .011, 4); eyes(.042, .165, .218, .012, .8); lock([(0, .145, .24), (0, .14, .268), (0, .128, .285)], .013, .003, '#E59A4A', 7, 'solid')
    for s in (-1, 1):
        with part(b, 'wingl' if s < 0 else 'wingr', (s * .07, .04, .02)): [lock([(0, 0, .05 - i * .028), (s * (.14 - i * .004), .02, .06 - i * .04), (s * (.34 - i * .03), .0, .0 - i * .05)], .034, .012, (w, g)[i % 2], 7, 'solid', .3) for i in range(6)]
    with part(b, 'tail', (0, .0, -.13)): [lock([(0, 0, 0), (i * .018, 0, -.08), (i * .036, -.005, -.17)], .026, .012, (w, g)[abs(i) % 2], 7, 'solid', .25) for i in range(-2, 3)]
    with part(b, 'leaf', (0, .13, .28)): rod((-.05, 0, .005), (.055, .008, .005), .004, '#6B5A2A', 6); [lock([(x, .004, .005), (x + .012 * s, .02 * s, .012), (x + .03 * s, .045 * s, .01)], .011, .002, '#6E8F3C', 6, 'solid', .4) for x in (-.03, .0, .03) for s in (-1, 1)]
ALL = [elephant, giraffe, zebra, donkey, camel, sheep, lion, lioness, rabbit, tortoise, dove]

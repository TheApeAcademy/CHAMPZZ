"""Champ Town modelling kit (Blender / bpy).

Everything is authored in the game's own axes: x right, y up, z towards the
viewer. Parts are collected into numpy-friendly lists and become one mesh per
material at the end, so a whole building is a handful of draw calls on a phone.
Colour lives in vertex colours (no textures), which is also what lets CC0
BlenderKit props and hand-built parts look like one world.
"""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Matrix, Vector
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
R = random.Random(7)
def rnd(a=0.0, b=1.0): return a + (b - a) * R.random()

def lin(c):
    """'#rrggbb' to linear rgb."""
    if not isinstance(c, str): return np.array(c, float)
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v])
def mix(a, b, t): return lin(a) * (1 - t) + lin(b) * t
def shade(c, k): return np.clip(lin(c) * k, 0, 1)

# brand + town palette
BLUE, GOLD, CORAL, INK, CREAM = '#2F5BFF', '#F2B33D', '#FF5A3C', '#0B1026', '#FFF8EC'
WOOD, WOODD, WOODL = '#A8693A', '#7A4A28', '#D3A06A'
STONE, STONED, PINK, MINT, LAV = '#D8CFBF', '#A89F90', '#FF8FB3', '#7EDDB4', '#B08CE8'
LEAF, LEAFL, LEAFD = '#5E9E3E', '#A2C855', '#3B7434'

class Acc:
    """Accumulates geometry per (group, material)."""
    def __init__(self): self.g = {}; self.solids = []; self.spots = []; self.inst = {}
    def add(self, group, mat, V, F, C, smooth):
        self.g.setdefault((group, mat), []).append((V, F, C, smooth))
A = Acc()
STATE = dict(group='main', M=Matrix.Identity(4))

def reset():
    global A
    A = Acc(); STATE['group'] = 'main'; STATE['M'] = Matrix.Identity(4); return A
def acc(): return A

def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    sc = Matrix.Diagonal((s, s, s, 1)) if not isinstance(s, tuple) else Matrix.Diagonal((*s, 1))
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ sc
@contextmanager
def at(x=0, y=0, z=0, ry=0, s=1, rx=0, rz=0):
    old = STATE['M']; STATE['M'] = old @ T(x, y, z, rx, ry, rz, s)
    try: yield
    finally: STATE['M'] = old
@contextmanager
def group(name):
    old = STATE['group']; STATE['group'] = name
    try: yield
    finally: STATE['group'] = old

def emit(V, F, c, local, mat='solid', smooth=False, jitter=.035):
    V = np.asarray(V, float); M = np.array(STATE['M'] @ local)
    W = V @ M[:3, :3].T + M[:3, 3]
    if np.linalg.det(M[:3, :3]) < 0: F = [f[::-1] for f in F]
    j = 1 + R.uniform(-jitter, jitter)
    if isinstance(c, tuple) and len(c) == 2:  # vertical gradient (bottom, top)
        lo, hi = V[:, 1].min(), V[:, 1].max(); t = ((V[:, 1] - lo) / max(hi - lo, 1e-6))[:, None]
        vc = lin(c[0]) * (1 - t) + lin(c[1]) * t
    elif isinstance(c, np.ndarray) and c.ndim == 2: vc = c
    else: vc = np.tile(lin(c), (len(V), 1))
    A.add(STATE['group'], mat, W, F, np.clip(vc * j, 0, 1), smooth)

def _bm(bm):
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return V, F

_cache = {}
def box(w, h, d, x=0, y=0, z=0, c=CREAM, b=.03, rx=0, ry=0, rz=0, mat='solid', seg=1):
    """Box standing on y. b = bevel."""
    b = min(b, w * .45, h * .45, d * .45); k = ('b', round(w, 3), round(h, 3), round(d, 3), round(b, 3), seg)
    if k not in _cache:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = (v.co.x * w, v.co.y * h, v.co.z * d)
        if b > .004: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.6, affect='EDGES')
        _cache[k] = _bm(bm)
    V, F = _cache[k]; emit(V, F, c, T(x, y + h / 2, z, rx, ry, rz), mat, seg > 1)

def lathe(prof, x=0, y=0, z=0, c=CREAM, seg=16, mat='solid', smooth=True, rx=0, rz=0, ry=0, arc=1.0):
    """Revolve [(radius, height)...] around y. Colour may be a gradient tuple."""
    V, F = [], []; n = len(prof); full = arc >= .999; cols = seg if full else seg + 1
    for i in range(cols):
        a = 2 * math.pi * arc * i / seg
        for r, h in prof: V.append((max(r, 1e-4) * math.cos(a), h, -max(r, 1e-4) * math.sin(a)))
    for i in range(seg if full else seg):
        i2 = (i + 1) % cols
        for k in range(n - 1):
            q = [i * n + k, i2 * n + k, i2 * n + k + 1, i * n + k + 1]
            if prof[k][0] <= 1e-4: q = [q[0], q[2], q[3]]
            elif prof[k + 1][0] <= 1e-4: q = [q[0], q[1], q[2]]
            F.append(q)
    if full:
        if prof[0][0] > 1e-4: F.append([i * n for i in range(cols)][::-1])
        if prof[-1][0] > 1e-4: F.append([i * n + n - 1 for i in range(cols)])
    emit(V, F, c, T(x, y, z, rx, ry, rz), mat, smooth)

def cyl(r1, r2, h, x=0, y=0, z=0, c=CREAM, seg=16, b=.0, mat='solid', rx=0, rz=0, ry=0, smooth=True):
    """Cylinder/cone, r1 at the bottom, standing on y."""
    b = min(b, h * .4, max(r1, .001) * .6)
    p = [(r1, 0), (r2, h)] if b <= 0 else [(max(r1 - b, 0), 0), (r1, b), (r2, h - b), (max(r2 - b, 0), h)]
    lathe(p, x, y, z, c, seg, mat, smooth, rx, rz, ry)

def rod(p, q, r, c=WOOD, seg=8, mat='solid', r2=None):
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    V, F = [], []; r2 = r if r2 is None else r2
    for i in range(seg):
        a = -2 * math.pi * i / seg; V += [(r * math.cos(a), 0, r * math.sin(a)), (r2 * math.cos(a), L, r2 * math.sin(a))]
    for i in range(seg): j = (i + 1) % seg; F.append([i * 2, j * 2, j * 2 + 1, i * 2 + 1])
    F.append([i * 2 for i in range(seg)][::-1]); F.append([i * 2 + 1 for i in range(seg)])
    emit(V, F, c, Matrix.Translation(p) @ Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(), mat, True)

def tube(pts, r, c=WOOD, seg=8, mat='solid'):
    for a, b in zip(pts, pts[1:]): rod(a, b, r, c, seg, mat)
    for p in pts[1:-1]: sph(r, *p, c=c, sub=1, mat=mat)

def sph(r, x=0, y=0, z=0, c=CREAM, sx=1, sy=1, sz=1, sub=2, mat='solid', noise=0, seed=0, ry=0, rz=0):
    """Sphere centred on (x, y, z); noise makes foliage and rock."""
    k = ('s', sub)
    if k not in _cache:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); _cache[k] = _bm(bm)
    V, F = _cache[k]; V = V.copy()
    if noise:
        n = np.sin(V[:, 0] * 3.1 + seed * 1.7) * np.cos(V[:, 1] * 2.7 + seed) + np.sin(V[:, 2] * 3.7 + seed * 2.3) * .7 + np.sin(V[:, 0] * 6.3 + V[:, 2] * 5.1 + seed) * .5
        V = V * (1 + noise * n)[:, None]
    emit(V * r, F, c, T(x, y, z, 0, ry, rz, (sx, sy, sz)), mat, noise < .12)

def torus(RR, r, x=0, y=0, z=0, c=GOLD, seg=28, side=8, arc=1.0, rx=0, ry=0, rz=0, mat='solid', a0=0):
    """Ring in the xy plane (stands up). rx=pi/2 lays it flat."""
    V, F = [], []; full = arc >= .999; cols = seg if full else seg + 1
    for i in range(cols):
        a = a0 + 2 * math.pi * arc * i / seg
        for k in range(side): b = 2 * math.pi * k / side; V.append(((RR + r * math.cos(b)) * math.cos(a), (RR + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
    for i in range(seg):
        i2 = (i + 1) % cols
        for k in range(side): k2 = (k + 1) % side; F.append([i * side + k, i2 * side + k, i2 * side + k2, i * side + k2])
    if not full: F.append(list(range(side))[::-1]); F.append([(cols - 1) * side + k for k in range(side)])
    emit(V, F, c, T(x, y, z, rx, ry, rz), mat, True)

def poly(pts, depth, x=0, y=0, z=0, c=CREAM, b=.02, rx=0, ry=0, rz=0, mat='solid', s=1):
    """Extruded 2D outline in the xy plane, centred on z."""
    pts = [(p[0] * s, p[1] * s) for p in pts]
    if sum(a[0] * q[1] - q[0] * a[1] for a, q in zip(pts, pts[1:] + pts[:1])) < 0: pts = pts[::-1]
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((px, py, -depth / 2)) for px, py in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, depth), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if b > .004:
        e = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=e, offset=b, segments=1, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    V, F = _bm(bm); emit(V, F, c, T(x, y, z, rx, ry, rz), mat, False)

def plane(w, h, x=0, y=0, z=0, c=CREAM, rx=0, ry=0, rz=0, mat='solid', nx=1, ny=1):
    """One-sided quad facing +z, centred. Seen from behind it disappears (doll's-house walls)."""
    V = [(w * (i / nx - .5), h * (j / ny - .5), 0) for j in range(ny + 1) for i in range(nx + 1)]
    F = [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(ny) for i in range(nx)]
    emit(V, F, c, T(x, y, z, rx, ry, rz), mat, False, 0)

def star_pts(n=5, r=1, k=.48, rot=math.pi / 2): return [((r if i % 2 == 0 else r * k) * math.cos(rot + math.pi * i / n), (r if i % 2 == 0 else r * k) * math.sin(rot + math.pi * i / n)) for i in range(2 * n)]
def heart_pts(n=28): return [(16 * math.sin(t) ** 3 / 17, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in [2 * math.pi * i / n for i in range(n)]]
def round_pts(w, h, r, n=5): return [(sx * (w / 2 - r) + r * math.cos(a0 + math.pi / 2 * i / n), sy * (h / 2 - r) + r * math.sin(a0 + math.pi / 2 * i / n)) for sx, sy, a0 in [(1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)] for i in range(n + 1)]
def arch_pts(w, h, n=10): return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * i / n), h - w / 2 + w / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
def circle_pts(r, n=24): return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]

_font = None
def text(s, size, x=0, y=0, z=0, c=CREAM, depth=.05, ry=0, rx=0, mat='solid', width=None):
    """Raised lettering, centred, facing +z."""
    global _font
    try: ok = _font.name in bpy.data.fonts
    except (AttributeError, ReferenceError): ok = False
    if not ok: _font = bpy.data.fonts.load(os.path.join(HERE, 'fonts/archivo-black.ttf'))
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = _font; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth / 2; cu.resolution_u = 2
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); V = np.array([v.co[:] for v in me.vertices]); F = [list(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    if not len(V): return
    if width: k = min(1, width / np.ptp(V[:, 0])); V[:, :2] *= k
    emit(V, F, c, T(x, y, z, rx, ry), mat, False, 0)

# ---- CC0 BlenderKit props, pre-converted by props.py ----
_props = None
def prop(key, x=0, y=0, z=0, ry=0, h=None, s=1, tint=None, rx=0, rz=0, k=.5, mat='solid', flat=False):
    """A converted prop standing on y. h = height in metres."""
    global _props
    if _props is None: _props = np.load(os.path.join(HERE, 'props.npz'))
    V, F, C = _props[key + '_v'], _props[key + '_f'], _props[key + '_c']
    if h: s = h / np.ptp(V[:, 1])
    if tint is not None: C = C * (1 - k) + (C.mean(1, keepdims=True) * 1.6 + .15) * lin(tint) * k
    # per-face colours need split verts
    VV = V[F].reshape(-1, 3); CC = np.repeat(C, 3, 0); FF = [[i, i + 1, i + 2] for i in range(0, len(VV), 3)]
    M = T(x, y, z, rx, ry, rz, s); emit(VV, FF, CC, M, mat, False, 0)

# ---- things the game needs to know about ----
def solid(w, d, x=0, z=0, h=9, ry=0):
    """Collision box (footprint w by d, height h)."""
    M = STATE['M'] @ T(x, 0, z, 0, ry); p = M.translation; e = M.to_euler('YXZ'); sc = M.to_scale()
    A.solids.append([round(v, 3) for v in (p.x, p.z, w / 2 * sc.x, d / 2 * sc.z, e.y, p.y + h * sc.y)])
def spot(id, x, z, y=1, ry=0, r=1.6, **kw):
    """Something a kid can use: ids are wired up in the game."""
    M = STATE['M'] @ T(x, y, z, 0, ry); p = M.translation
    if STATE['group'] in ('faith', 'plain'): kw['only'] = STATE['group']
    A.spots.append(dict(id=id, x=round(p.x, 3), y=round(p.y, 3), z=round(p.z, 3), ry=round(M.to_euler('YXZ').y, 3), r=r, **kw))
def inst(kind, x, z, y=0, ry=0, s=1):
    M = STATE['M'] @ T(x, y, z, 0, ry); p = M.translation
    A.inst.setdefault(kind, []).append([round(v, 3) for v in (p.x, p.y, p.z, M.to_euler('YXZ').y, s)])

# ---- building blocks ----
def shingles(w, l, x, y, z, pitch, c, side=1, rows=None, ry=0, over=.0):
    """A pitched roof slab of overlapping tiles. Slopes down towards +z (side=1) or -z."""
    rows = rows or max(4, round(l / .62)); step = l / rows; cols = max(3, round(w / .62)); cw = w / cols
    with at(x, y, z, ry=ry + (0 if side == 1 else math.pi), rx=0):
        with at(rx=pitch):
            box(w, .1, l, 0, -.1, l / 2, shade(c, .7), b=0)
            for r in range(rows):
                off = (r % 2) * cw / 2; n = cols + (1 if r % 2 else 0)
                for i in range(n):
                    x0 = max(-w / 2, -w / 2 + i * cw - off); x1 = min(w / 2, -w / 2 + (i + 1) * cw - off)
                    if x1 - x0 < .1: continue
                    box(x1 - x0 - .02, .09, step * 1.18, (x0 + x1) / 2, .0, r * step + step * .55, shade(c, 1 + R.uniform(-.09, .09)), b=.03, rx=.07)

def gable_roof(w, d, x, y, z, rise, c, eave=.45, end=None):
    """Ridge runs along x; w wide, d deep, sits on wall top y."""
    half = d / 2 + eave; a = math.atan2(rise, d / 2); L = half / math.cos(a); top = y + rise
    for sd in (1, -1): shingles(w + eave * 2, L, x, top, z, a, c, sd)
    box(w + eave * 2 + .1, .18, .3, x, top - .06, z, shade(c, .8), b=.06)
    if end:
        for sx in (-1, 1): poly([(-d / 2, 0), (d / 2, 0), (0, rise)], .16, x + sx * (w / 2 - .08), y, z, end, b=0, ry=math.pi / 2)

def window(x, y, z, w=1, h=1.3, frame=CREAM, arch=False, ry=0, sill=True, box_c=None, glass='#8EC5F0', bars=True, shutters=None):
    """Glass uses the 'glow' material so it lights up after dark."""
    with at(x, y, z, ry=ry):
        pts = arch_pts(w + .22, h + .22) if arch else round_pts(w + .22, h + .22, .07, 2)
        poly(pts, .14, 0, -.11 if arch else h / 2, 0, frame, b=.03)
        poly(arch_pts(w, h) if arch else round_pts(w, h, .03, 1), .06, 0, 0 if arch else h / 2, .06, (glass, '#D6EEFF'), b=0, mat='glow')
        if bars: box(.06, h, .05, 0, 0, .1, frame, b=.01); box(w, .06, .05, 0, h * .52, .1, frame, b=.01)
        if sill: box(w + .4, .1, .26, 0, -.16, .1, frame, b=.03)
        if shutters:
            for sx in (-1, 1):
                box(w * .5, h + .1, .08, sx * (w * .78 + .1), -.05, .05, shutters, b=.03)
                for i in range(4): box(w * .36, .05, .04, sx * (w * .78 + .1), .15 + i * h * .25, .1, shade(shutters, .75), b=.01)
        if box_c:
            box(w + .2, .26, .34, 0, -.42, .22, WOOD, b=.04)
            for i in range(int((w + .2) / .17)): sph(.12, -w / 2 + i * .17, -.1 + rnd(-.03, .05), .24 + rnd(-.06, .06), box_c[i % len(box_c)] if i % 3 else LEAF, sub=1, noise=.05, seed=i)

def door(x, y, z, w=1.5, h=2.5, c=BLUE, frame=CREAM, arch=True, ry=0, glass=True):
    with at(x, y, z, ry=ry):
        poly(arch_pts(w + .4, h + .25) if arch else round_pts(w + .4, h + .2, .05, 1), .22, 0, 0 if arch else h / 2, 0, frame, b=.04)
        poly(arch_pts(w, h) if arch else round_pts(w, h, .03, 1), .14, 0, 0 if arch else h / 2, .09, (shade(c, .85), c), b=.02)
        for sx in (-1, 1): box(w * .34, h * .28, .05, sx * w * .22, .25, .17, shade(c, .8), b=.03)
        box(.03, h * .8, .02, 0, .02, .17, shade(c, .5), b=0)
        if glass: poly(arch_pts(w * .62, h * .36), .05, 0, h * .54, .16, ('#FFE9A8', '#FFF6D8'), b=0, mat='glow')
        sph(.07, w * .12, h * .42, .22, GOLD, sub=1); sph(.07, -w * .12, h * .42, .22, GOLD, sub=1)
        box(w + 1, .16, .8, 0, -.02, .5, STONE, b=.05); box(w + .4, .05, .5, 0, .14, .5, shade(c, .7), b=.02)

def stones(w, h, x, y, z, c=STONE, ry=0, n=None, size=.42):
    """Scatter raised stones or bricks on a wall face so it isn't flat."""
    with at(x, y, z, ry=ry):
        for i in range(n or int(w * h * 1.1)): box(size * rnd(.7, 1.25), size * rnd(.4, .6), .07, rnd(-w / 2 + .25, w / 2 - .25), rnd(.05, h - .3), 0, shade(c, rnd(.85, 1.12)), b=.025)

def planks(w, h, d, x, y, z, c, n=None, ry=0):
    n = n or round(w / .32); pw = w / n
    with at(x, y, z, ry=ry):
        for i in range(n): box(pw - .015, h, d, -w / 2 + (i + .5) * pw, 0, 0, shade(c, rnd(.88, 1.1)), b=.02)

def bunting(p, q, n=10, sag=.6, cols=(CORAL, GOLD, BLUE, MINT, PINK)):
    p, q = Vector(p), Vector(q); pt = lambda t: p.lerp(q, t) - Vector((0, sag * 4 * t * (1 - t), 0))
    for i in range(n): rod(pt(i / n), pt((i + 1) / n), .015, CREAM, 4)
    ang = math.atan2(-(q.z - p.z), q.x - p.x)
    for i in range(n):
        m = pt((i + .5) / n); poly([(-.17, 0), (.17, 0), (0, -.36)], .02, m.x, m.y, m.z, cols[i % len(cols)], b=0, ry=ang)

def leafy(r, x, y, z, c, n=70, size=.34, sy=.9, core=True, lift=.35, seed=None):
    """A cloud of real leaves round a dark heart. c = (shade colour, sun colour)."""
    lo, hi = lin(c[0]), lin(c[1])
    if core: sph(r * .87, x, y, z, (shade(c[0], .7), mix(c[0], c[1], .3)), sy=sy, sub=1, noise=.05, mat='leaf')
    V, F, C = [], [], []
    for i in range(n):  # spread evenly over the ball
        t = math.acos(1 - 2 * (i + .5) / n); p = i * 2.39996 + rnd(-.25, .25); d = Vector((math.sin(t) * math.cos(p), math.cos(t), math.sin(t) * math.sin(p)))
        if d.y < -.72: continue
        m = d * r * rnd(.8, 1.04); m.y *= sy; a = Vector((rnd(-1, 1), rnd(-1, .35), rnd(-1, 1))); a = (a - d * a.dot(d)).normalized(); nn = (d + Vector((rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1))) * lift).normalized(); b = nn.cross(a).normalized(); a = b.cross(nn); s = size * rnd(.75, 1.25); w = s * .3
        q = [m - a * s * .5, m - b * w - a * s * .1 + nn * w * .3, m + a * s * .62, m + b * w - a * s * .1 + nn * w * .3]; o = len(V); V += [(v.x + x, v.y + y, v.z + z) for v in q]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
        k = min(1, max(0, .5 + d.y * .55 + rnd(-.14, .14))); cc = (lo * (1 - k) + hi * k) * rnd(.93, 1.06); C += [np.clip(cc * .9, 0, 1), np.clip(cc, 0, 1), np.clip(cc * 1.06, 0, 1), np.clip(cc, 0, 1)]
    # every leaf faces outwards
    for f in F:
        a, b, e = (Vector(V[q]) for q in f); nn = (b - a).cross(e - a); m = (a + b + e) / 3 - Vector((x, y, z))
        if nn.dot(m) < 0: f.reverse()
    emit(V, F, np.array(C), T(), 'leaf', False, 0)
def bush(x, z, r=.7, y=0, c=None, flowers=None, seed=0):
    g = c or (LEAFD, LEAFL)
    for i in range(3): leafy(r * rnd(.75, 1), x + rnd(-.5, .5) * r, y + r * .5, z + rnd(-.4, .4) * r, g, 80, .2 * (r / .7) ** .5, .85)
    if flowers:
        for i in range(12): a = rnd(0, 6.28); e = rnd(.25, 1.3); sph(.065, x + math.cos(a) * r * 1.2 * math.cos(e), y + r * .55 + r * .95 * math.sin(e), z + math.sin(a) * r * 1.1 * math.cos(e), flowers, sub=1)

def potplant(x, z, y=0, s=1, pot=CORAL, kind=0):
    with at(x, y, z, s=s):
        lathe([(.2, 0), (.3, .42), (.34, .42), (.34, .52), (.27, .52), (.25, .45)], c=pot, seg=14); cyl(.25, .25, .02, 0, .44, 0, WOODD, 12)
        if kind == 0:
            for i in range(9): a = i * 2.4; l = rnd(.5, .95); sph(.24, math.cos(a) * .24, .5 + l * .75, math.sin(a) * .24, (LEAFD, LEAFL), sx=.45, sz=.9, sy=1.5, sub=1, ry=-a, rz=.4)
        elif kind == 1:
            for i in range(4): sph(.27, rnd(-.12, .12), .7 + i * .16, rnd(-.12, .12), (LEAFD, LEAFL), noise=.08, seed=i)
        else:
            rod((0, .4, 0), (0, 1.1, 0), .035, WOODD, 6)
            for i in range(5): sph(.26, rnd(-.2, .2), 1.15 + rnd(0, .35), rnd(-.2, .2), (LEAFD, LEAFL), noise=.08, seed=i)

def books(x, y, z, w, ry=0, h=.26):
    """A row of spines, no titles."""
    cols = [CORAL, BLUE, GOLD, '#1E8F5A', LAV, '#E9DFCB', '#3B4A8C', '#D9647A']
    with at(x, y, z, ry=ry):
        cx = -w / 2
        while cx < w / 2 - .05:
            t = rnd(.035, .075); hh = h * rnd(.72, 1); c = R.choice(cols)
            if R.random() > .06: box(t, hh, .19, cx + t / 2, 0, 0, c, b=.008); box(t + .002, .02, .192, cx + t / 2, hh * .75, 0, shade(c, 1.5), b=0)
            cx += t + .004

def bookcase(x, z, w=1.6, h=2.3, ry=0, c=WOOD, y=0, shelves=5, decor=True):
    with at(x, y, z, ry=ry):
        box(w, h, .04, 0, 0, -.15, shade(c, .7), b=0)
        for sx in (-1, 1): box(.07, h, .36, sx * (w / 2 - .035), 0, 0, c, b=.015)
        for i in range(shelves + 1): box(w, .06, .36, 0, i * (h - .06) / shelves, 0, c, b=.015)
        gap = (h - .06) / shelves
        for i in range(shelves):
            yy = i * gap + .06
            if decor and i % 2 == 1:
                books(-w * .22, yy, 0, w * .45, h=gap * .78); kind = R.randrange(4)
                if kind == 0: sph(.12, w * .28, yy + .12, 0, GOLD, sub=2)
                elif kind == 1: lathe([(.05, 0), (.11, .08), (.07, .2), (.09, .24)], w * .28, yy, 0, MINT, 10)
                elif kind == 2: box(.24, .2, .03, w * .26, yy, .03, WOODL, b=.01, rx=-.15); box(.19, .15, .02, w * .26, yy + .025, .05, BLUE, b=0, rx=-.15)
                else: poly(star_pts(), .05, w * .27, yy + .14, 0, CORAL, s=.13)
            else: books(0, yy, 0, w - .2, h=gap * .8)
        solid(w, .5)

def framed(x, y, z, w=1, h=.8, ry=0, art='sun', frame=GOLD, tilt=0):
    """A little original painting in a frame."""
    with at(x, y, z, ry=ry, rz=tilt):
        box(w, h, .06, 0, -h / 2, 0, frame, b=.025); w2, h2 = w - .16, h - .16
        def q(c, ww, hh, xx, yy, zz=.035, rz=0): box(ww, hh, .012, xx, yy - hh / 2, zz, c, b=0, rz=rz)
        if art == 'sun':
            q('#FFD9A0', w2, h2, 0, 0); poly(circle_pts(h2 * .22, 16), .012, 0, 0, .042, CORAL, b=0); q('#3B6FB5', w2, h2 * .4, 0, -h2 * .3, .05); q('#7FB3E6', w2 * .5, .03, 0, -h2 * .22, .058)
        elif art == 'hills':
            q('#BFE6FF', w2, h2, 0, 0)
            for i, (c, r, xx) in enumerate([('#7CC26A', .5, -.2), ('#4FA050', .42, .22)]): poly([(p[0], max(p[1], -.0)) for p in circle_pts(1, 20) if p[1] >= -.01], .01, xx * w2, -h2 / 2, .042 + i * .008, c, b=0, s=(r - .2 + abs(xx) * 0) * w2)
            poly(circle_pts(.07 * w, 12), .01, w2 * .3, h2 * .27, .045, GOLD, b=0)
        elif art == 'heart': q('#FFE3EC', w2, h2, 0, 0); poly(heart_pts(), .015, 0, 0, .045, CORAL, b=0, s=h2 * .36)
        elif art == 'star': q(INK, w2, h2, 0, 0); poly(star_pts(), .015, 0, 0, .045, GOLD, b=0, s=h2 * .4)
        elif art == 'boat':
            q('#CDEBFF', w2, h2, 0, 0); q('#2C7FB8', w2, h2 * .35, 0, -h2 * .325, .045); poly([(-.3, .12), (.3, .12), (.2, -.12), (-.2, -.12)], .012, 0, -h2 * .15, .055, WOOD, b=0, s=h2); poly([(0, 0), (.24, 0), (0, .42)], .012, .02 * h2, -h2 * .02, .055, CREAM, b=0, s=h2)
        elif art == 'flower':
            q('#FFF3D6', w2, h2, 0, 0); q(LEAF, .03, h2 * .5, 0, -h2 * .2, .042)
            for i in range(6): a = i * math.pi / 3; poly(circle_pts(h2 * .1, 10), .01, math.cos(a) * h2 * .14, h2 * .12 + math.sin(a) * h2 * .14, .05, PINK, b=0)
            poly(circle_pts(h2 * .08, 10), .012, 0, h2 * .12, .058, GOLD, b=0)

def rug_round(x, z, r, cols, y=.012):
    for i, c in enumerate(cols): cyl(r * (1 - i / len(cols)), r * (1 - i / len(cols)) - .015, .012, x, y + i * .006, z, c, 40, smooth=False)
def rug(x, z, w, d, c, stripe=None, y=.01, ry=0):
    with at(x, y, z, ry=ry):
        box(w, .025, d, 0, 0, 0, c, b=.01)
        if stripe:
            box(w * .86, .006, d * .8, 0, .025, 0, stripe, b=0); box(w * .74, .006, d * .66, 0, .03, 0, c, b=0)
        for sx in (-1, 1):
            for i in range(int(d / .14)): box(.12, .015, .035, sx * (w / 2 + .05), 0, -d / 2 + .08 + i * .14, CREAM, b=0)

def beanbag(x, z, c, ry=0, s=1):
    with at(x, 0, z, ry=ry, s=s):
        sph(.55, 0, .3, 0, c, sy=.62, noise=.03, sub=3); sph(.42, 0, .55, -.22, c, sy=.8, sz=.7, noise=.03, sub=3)
    solid(.8, .8, x, z, .6)

def lamp_hang(x, y, z, c=GOLD, drop=.9, r=.42):
    rod((x, y, z), (x, y - drop, z), .015, INK, 6); lathe([(r, 0), (r * .85, .12), (r * .3, .34), (.05, .4)], x, y - drop - .3, z, c, 20)
    sph(.13, x, y - drop - .24, z, '#FFF3C4', mat='glow')

# ---- output ----
def collision(): return A.solids
def build(suffix=''):
    """Turn collected parts into Blender objects, one per group and material."""
    out = []
    for (grp, mat), parts in A.g.items():
        n = 0; Vs, Fs, Cs, Sm = [], [], [], []
        for V, F, C, s in parts:
            Vs.append(V); Fs += [[i + n for i in f] for f in F]; Cs.append(C); Sm += [s] * len(F); n += len(V)
        V = np.concatenate(Vs); C = np.concatenate(Cs); B = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
        me = bpy.data.meshes.new(f'{grp}__{mat}{suffix}'); me.from_pydata(B.tolist(), [], Fs); me.polygons.foreach_set('use_smooth', Sm)
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel())
        me.update(); me.set_sharp_from_angle(angle=math.radians(62 if mat == 'leaf' else 38))
        o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o); o['grp'] = grp; o['mat'] = mat; out.append(o)
    return out

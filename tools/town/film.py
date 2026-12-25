"""Film light for the rooms.  python film.py <room> [--quick] [--view out.png x y z tx ty tz [fov]]

Every room becomes one mesh with real surfaces (textures.py) and two light
pictures worked out by Cycles, day and night. The game only has to show them,
so a room costs a phone one draw and no lights at all.
"""
import bpy, sys, os, math, json, time, struct
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
WORK = os.environ.get('TOWN_WORK', '/tmp/champ-town'); os.makedirs(WORK, exist_ok=True)
# layer number, metres one square covers
LAYERS = dict(glow=(0, 1), paint=(1, 2.2), wood=(2, 1.1), oak=(3, 1.5), linen=(4, .55), knit=(5, .62), velvet=(6, .9), cord=(7, .6), rug=(8, .95), stone=(9, 1.3), leather=(10, .7), felt=(11, .8), bark=(12, .8), gloss=(13, 1), metal=(14, 1), leaf=(15, 1))
RANGE = 5.0  # brightest light the pictures can hold
NR = np.random.default_rng(3)
S = dict(surf='paint', dens=1.0, merge=False)
from contextlib import contextmanager
@contextmanager
def surf(name, dens=None, merge=None):
    """Everything made inside is covered in this surface. dens: more or fewer light pixels."""
    old = dict(S); S['surf'] = name; S['dens'] = dens or S['dens']; S['merge'] = S['merge'] if merge is None else merge
    try: yield
    finally: S.update(old)
PARTS = []
def emit(V, F, c, local, mat='solid', smooth=False, jitter=.02):
    V = np.asarray(V, float); M = np.array(kit.STATE['M'] @ local); W = V @ M[:3, :3].T + M[:3, 3]; sc = np.linalg.norm(M[:3, :3], axis=0)
    if np.linalg.det(M[:3, :3]) < 0: F = [f[::-1] for f in F]
    j = 1 + kit.R.uniform(-jitter, jitter)
    if isinstance(c, tuple) and len(c) == 2: lo, hi = V[:, 1].min(), V[:, 1].max(); t = ((V[:, 1] - lo) / max(hi - lo, 1e-6))[:, None]; vc = kit.lin(c[0]) * (1 - t) + kit.lin(c[1]) * t
    elif isinstance(c, np.ndarray) and c.ndim == 2: vc = c
    else: vc = np.tile(kit.lin(c), (len(V), 1))
    m = mat if mat != 'solid' else S['surf']; m = m if m in LAYERS else 'paint'
    PARTS.append(dict(W=W, F=[list(f) for f in F], C=np.clip(vc * j, 0, 1), L=V * sc, smooth=smooth, mat=m, grp=kit.STATE['group'], dens=S['dens'], merge=S['merge']))
kit.emit = emit
def reset(): PARTS.clear(); kit.reset(); kit.STATE['group'] = 'main'

# ------------------------------------------------------------------ unwrap
AX = [((2, -1), (1, 1)), ((2, 1), (1, 1)), ((0, 1), (2, -1)), ((0, 1), (2, 1)), ((0, 1), (1, 1)), ((0, -1), (1, 1))]
def charts(p):
    """Cut a part into flat pieces by which way each face looks. Returns per-corner uv in metres and a piece number per face."""
    L, F = p['L'], p['F']; nf = len(F); ln = np.array([len(f) for f in F]); st = np.r_[0, np.cumsum(ln)]; flat = np.concatenate(F); P = L[flat]; nxt = np.arange(len(flat)) + 1; nxt[st[1:] - 1] = st[:-1]
    cr = np.cross(P, P[nxt]); n = np.add.reduceat(cr, st[:-1], axis=0); a = np.abs(n).argmax(1); cls = a * 2 + (n[np.arange(nf), a] < 0)
    par = list(range(nf))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    edge = {}; face = np.repeat(np.arange(nf), ln); e0 = flat; e1 = flat[nxt]
    for f, u, v in zip(face.tolist(), e0.tolist(), e1.tolist()):
        k = (u, v) if u < v else (v, u); g = edge.get(k)
        if g is None: edge[k] = f
        elif cls[g] == cls[f]:
            x, y = find(g), find(f)
            if x != y: par[x] = y
    root = np.array([find(i) for i in range(nf)]); _, idx = np.unique(root, return_inverse=True); uv = np.zeros((len(flat), 2)); c = np.repeat(cls, ln)
    for k in range(6): m = c == k; (u, su), (v, sv) = AX[k]; uv[m, 0] = P[m, u] * su; uv[m, 1] = P[m, v] * sv
    return uv, idx, cls, ln
def pack(w, h, size):
    """Skyline packing: each piece goes where it sits lowest. Returns positions, or None when it does not fit."""
    from scipy.ndimage import maximum_filter1d
    if (w * h).sum() > size * size * .985 or w.max() > size: return None
    sky = np.zeros(size, int); pos = np.zeros((len(w), 2), int); at_ = {}
    for i in np.lexsort((-w, -h)):
        ww, hh = int(w[i]), int(h[i])
        if not ww: continue
        # small pieces go in rows: a strip for each height, looked up again only when full
        k = at_.get(hh) if ww <= 40 else None
        if k is None or k[0] + ww > k[2]:
            n = max(ww, 128) if ww <= 40 else ww; m = maximum_filter1d(sky, n, origin=-(n // 2) if n % 2 else -(n // 2) + 0, mode='constant', cval=1 << 30)[:size - n + 1]; m = m if n % 2 else np.maximum(m, 0); x = int(m.argmin()); y = int(sky[x:x + n].max())
            if y + hh > size: return None
            sky[x:x + n] = y + hh
            if ww <= 40: at_[hh] = k = [x, y, x + n]
            else: pos[i] = (x, y); continue
        pos[i] = (k[0], k[1]); k[0] += ww
    return pos
def joined():
    """Parts made under merge=True and touching the same plane share their light, like the planks of one floor."""
    out, box = [], {}
    for p in PARTS:
        k = p['merge']
        if not k: out.append(p); continue
        q = box.get(k)
        if q is None: box[k] = q = dict(p, W1=p['W'], W=[], F=[], C=[], L=[], piece=[], n=0); out.append(q)
        q['F'] += [[i + q['n'] for i in f] for f in p['F']]; q['n'] += len(p['W']); q['piece'] += [len(q['W'])] * len(p['F']); q['W'].append(p['W']); q['C'].append(p['C']); q['L'].append(p['W'])
    for q in box.values(): q['W'], q['C'], q['L'] = map(np.concatenate, (q['W'], q['C'], q['L'])); q['piece'] = np.array(q['piece'])
    return out
def assemble(size):
    """One mesh worth of arrays, with tile and light uvs."""
    W, C, F, tile, bx, cid, lay, sm, grp, off, base = [], [], [], [], [], [], [], [], [], 0, 0; boxes = []
    for p in joined():
        uv, ci, cls, ln = charts(p); pc = None
        if p['merge'] and p['merge'][0] == 'floor': cls = np.full(len(cls), 2); uv = np.stack([p['L'][np.concatenate(p['F'])][:, 0], -p['L'][np.concatenate(p['F'])][:, 2]], 1)  # a plank's soft edges belong to its top
        if p['merge']: _, pc = np.unique(p['piece'] * 6 + cls, return_inverse=True); _, ci = np.unique(cls, return_inverse=True)
        elif p['mat'] == 'leaf' or np.ptp(p['L'], 0).max() < .3: _, ci = np.unique(cls, return_inverse=True)  # little things: one patch a side is plenty
        fc = np.repeat(ci, ln); k = ci.max() + 1; lo = np.full((k, 2), 1e9); hi = -lo.copy(); np.minimum.at(lo, fc, uv); np.maximum.at(hi, fc, uv); L = p['L']; long = np.ptp(L if not p['merge'] else p['W1'], 0).argmax(); number, metres = LAYERS[p['mat']]
        t = uv.copy()
        if p['mat'] in ('wood', 'oak', 'bark', 'cord'):  # grain runs the long way
            c = np.repeat(cls, ln); swap = np.array([AX[q][0][0] == long for q in range(6)])[c]; t[swap] = t[swap][:, ::-1]
        t = t / metres + kit.R.random(); tc = fc if pc is None else np.repeat(pc, ln); m = tc.max() + 1; t = t + NR.random((m, 2))[tc]; tl = np.full((m, 2), 1e9); np.minimum.at(tl, tc, t); t = t - np.floor(tl)[tc]
        boxes.append(np.c_[hi - lo, np.full(k, p['dens'] if p['mat'] != 'glow' else 0)]); tile.append(t); bx.append(uv - lo[fc]); cid.append(fc + base); base += k
        W.append(p['W']); C.append(p['C']); F += [[i + off for i in f] for f in p['F']]; off += len(p['W']); lay += [number] * len(p['F']); sm += [p['smooth']] * len(p['F']); grp += [p['grp']] * len(p['F'])
    B = np.concatenate(boxes); lo, hi = 5, 260
    for _ in range(9):
        mid = (lo + hi) / 2; wh = np.maximum(np.ceil(B[:, :2] * mid * B[:, 2:]).astype(int), 2) + 3; wh[B[:, 2] == 0] = 0
        pos = pack(wh[:, 0], wh[:, 1], size - 1); lo, hi = (mid, hi) if pos is not None else (lo, mid)
    px = lo; wh = np.maximum(np.ceil(B[:, :2] * px * B[:, 2:]).astype(int), 2) + 3; wh[B[:, 2] == 0] = 0; pos = pack(wh[:, 0], wh[:, 1], size - 1); cid = np.concatenate(cid)
    lm = (np.concatenate(bx) * np.maximum(px * B[:, 2:], 1.2 / np.maximum(B[:, :2], 1e-5))[cid] + pos[cid] + 1.5) / size; print(f'  {len(F)} faces, {len(B)} pieces, {px:.0f} light pixels a metre')
    return dict(W=np.concatenate(W), C=np.concatenate(C), F=F, tile=np.concatenate(tile), lm=lm, lay=np.array(lay), sm=np.array(sm), grp=np.array(grp))

# ------------------------------------------------------------------ light
def b2(p): return Vector((p[0], -p[2], p[1]))
def mesh(a, faces, name):
    idx = np.nonzero(faces)[0]; F = [a['F'][i] for i in idx]; used, inv = np.unique(np.concatenate(F), return_inverse=True); ln = [len(f) for f in F]; st = np.r_[0, np.cumsum(ln)]; V = a['W'][used]
    me = bpy.data.meshes.new(name); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], [inv[st[i]:st[i + 1]].tolist() for i in range(len(F))]); me.polygons.foreach_set('use_smooth', a['sm'][idx])
    fl = np.array([len(f) for f in a['F']]); mask = np.repeat(faces, fl)
    for n in ('tile', 'lm'): me.uv_layers.new(name=n).data.foreach_set('uv', a[n][mask].astype('f4').ravel())
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[a['C'][used], np.ones(len(used))].astype('f4').ravel())
    la = me.attributes.new('lay', 'INT', 'FACE'); la.data.foreach_set('value', a['lay'][idx].astype('i4')); me.update(); me.set_sharp_from_angle(angle=math.radians(40)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def material(glow=0, img=None):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; b.inputs['Specular IOR Level'].default_value = .2
    if glow: nt.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    if img: t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
    return m
def lamps(L):
    """sky: a window. bulb: a lamp. sun / fill: what they say."""
    out = []; w = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background'].inputs; bg[1].default_value = 0
    for l in L:
        k = l[0]
        if k == 'dome': bg[0].default_value = (*l[2], 1); bg[1].default_value = l[1]; continue  # the open sky, for sets out of doors
        if k == 'sun': d = bpy.data.lights.new('l', 'SUN'); d.energy = l[2]; d.angle = .018; d.color = l[3]; o = bpy.data.objects.new('l', d); o.rotation_euler = (-Vector(b2(l[1]))).to_track_quat('-Z', 'Y').to_euler()
        elif k == 'sky': _, x, y, z, w, h, ry, e, c = l; d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = w, h; d.energy = e * w * h; d.color = c; o = bpy.data.objects.new('l', d); o.location = b2((x, y, z)); o.rotation_euler = b2((math.sin(ry), -.12, math.cos(ry))).to_track_quat('-Z', 'Y').to_euler()
        elif k == 'fill': _, x, y, z, w, h, e, c = l; d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = w, h; d.energy = e * w * h; d.color = c; o = bpy.data.objects.new('l', d); o.location = b2((x, y, z))
        else: _, x, y, z, e, c = l; d = bpy.data.lights.new('l', 'POINT'); d.energy = e; d.shadow_soft_size = .11; d.color = c; o = bpy.data.objects.new('l', d); o.location = b2((x, y, z))
        bpy.context.collection.objects.link(o); out.append(o)
    return out
def denoise(a):
    import pyoidn as q
    a = np.ascontiguousarray(a, 'f4'); out = np.zeros_like(a)
    with q.Device() as d:
        d.commit()
        with q.Filter(d, q.OIDN_FILTER_TYPE_RT_LIGHTMAP) as f: f.set_image('color', a, q.OIDN_FORMAT_FLOAT3); f.set_image('output', out, q.OIDN_FORMAT_FLOAT3); f.commit(); f.execute()
        e = d.get_error()
        if e: raise RuntimeError(e)
    return out
def bake(o, L, size, samples, path):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 6; s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 4; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    ls = lamps(L); img = bpy.data.images.new('lm', size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; o.data.materials.clear(); o.data.materials.append(material(img=img)); o.data.uv_layers.active = o.data.uv_layers['lm']; o.data.uv_layers['lm'].active_render = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; s.render.bake.use_pass_color = False; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, margin_type='EXTEND', use_clear=True); a = np.zeros(size * size * 4, 'f4'); img.pixels.foreach_get(a); a = a.reshape(size, size, 4)[:, :, :3]
    for l in ls: bpy.data.objects.remove(l)
    a = denoise(a); np.save(path, a.astype('f2')); bpy.data.images.remove(img); return a

# ------------------------------------------------------------------ out
def export(name, a, objs, A, more):
    """Vertices are shared where position, normal, uvs and colour agree."""
    B = b''; views, accs, ms, nodes = [], [], [], []
    def put(d, comp, typ, target, norm=False, mm=False):
        nonlocal B; raw = d.tobytes(); views.append(dict(buffer=0, byteOffset=len(B), byteLength=len(raw), target=target)); B += raw + b'\0' * (-len(raw) % 4); q = dict(bufferView=len(views) - 1, componentType=comp, count=d.size if typ == 'SCALAR' else len(d), type=typ)
        if norm: q['normalized'] = True
        if mm: q['min'] = d.min(0).tolist(); q['max'] = d.max(0).tolist()
        accs.append(q); return len(accs) - 1
    total = 0
    for o in objs:
        me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda src, k, n, t='f4': (lambda q: (src.foreach_get(k, q), q)[1])(np.zeros(n, t)); vi = g(me.loops, 'vertex_index', nl, 'i4')
        P = g(me.vertices, 'co', len(me.vertices) * 3).reshape(-1, 3)[vi]; N = g(me.corner_normals, 'vector', nl * 3).reshape(-1, 3); C = g(me.color_attributes['Col'].data, 'color', len(me.vertices) * 4).reshape(-1, 4)[vi, :3]; T = g(me.uv_layers['tile'].data, 'uv', nl * 2).reshape(-1, 2); M = g(me.uv_layers['lm'].data, 'uv', nl * 2).reshape(-1, 2)
        ly = np.repeat(g(me.attributes['lay'].data, 'value', len(me.polygons), 'i4'), g(me.polygons, 'loop_total', len(me.polygons), 'i4')); tri = g(me.loop_triangles, 'loops', len(me.loop_triangles) * 3, 'i4')
        key = np.c_[vi, np.round(N * 7).astype('i4'), np.round(M * 8192).astype('i4'), ly]; _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); ax = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
        at = dict(POSITION=put(ax(P[f]).astype('<f4'), 5126, 'VEC3', 34962, mm=True), NORMAL=put(ax(N[f]).astype('<f4'), 5126, 'VEC3', 34962), COLOR_0=put(np.c_[np.round(np.sqrt(np.clip(C[f], 0, 1)) * 255), ly[f] * 16].astype('u1'), 5121, 'VEC4', 34962, norm=True))
        at['TEXCOORD_0'] = put(np.round(np.clip(T[f] / 32, 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', 34962, norm=True); at['TEXCOORD_1'] = put(np.round(np.clip(M[f], 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', 34962, norm=True)
        ms.append(dict(name=o.name, primitives=[dict(attributes=at, indices=put(inv[tri].astype('<u4'), 5125, 'SCALAR', 34963))])); nodes.append(dict(name=o.name, mesh=len(ms) - 1)); total += len(tri) // 3
    j = json.dumps(dict(asset=dict(version='2.0', generator='champ-town'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=ms, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(B))])).encode(); j += b' ' * (-len(j) % 4)
    open(f'{WORK}/{name}.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
    json.dump(dict(solids=[list(s) for s in A.solids], spots=A.spots, **more), open(f'{WORK}/{name}.json', 'w'), separators=(',', ':')); print('  triangles', total)
def grid(a, img, size, k, n=24):
    """The light a character stands in: floor brightness on an n by n grid, row by row from the back left."""
    fl = np.array([len(f) for f in a['F']]); flat = np.concatenate(a['F']); st = np.r_[0, np.cumsum(fl)]; W, D = size; cell = {}; h = img.shape[0]
    P = a['W'][flat]; up = np.logical_and.reduceat(P[:, 1] < .06, st[:-1]) & (a['lay'] != 0); 
    for f in np.nonzero(up)[0]:
        q = P[st[f]:st[f + 1]]; l = a['lm'][st[f]:st[f + 1]]
        if len(q) != 4: continue
        for u in np.linspace(.05, .95, 6):
            for v in np.linspace(.05, .95, 6):
                w = np.array([(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v]); x, _, z = w @ q; s, t = w @ l; i, j = int((x / W + .5) * n), int((z / D + .5) * n)
                if 0 <= i < n and 0 <= j < n: cell.setdefault((j, i), []).append(img[min(h - 1, int(t * h)), min(h - 1, int(s * h))])
    m = np.zeros((n, n, 3)); bad = np.ones((n, n), bool)
    for q, v in cell.items():  # the brighter part of each cell: what lies under a rug is dark, and nobody stands there
        v = np.array(v); v = v[np.argsort(v.sum(1))][len(v) // 2:].mean(0)
        if v.sum() > .02: m[q] = v; bad[q] = False
    mean = m[~bad].mean(0); m[~bad] = np.maximum(m[~bad], mean * .3)
    for _ in range(3): m[bad] = ((np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 4)[bad]; m[bad] = m[bad] * .5 + mean * .5
    return [round(float(x), 2) for x in (m * k).ravel()]
def expose(a, name, kind, k):
    from PIL import Image
    v = np.sqrt(np.clip(a.astype('f4') * k / RANGE, 0, 1)); Image.fromarray(np.round(v * 255).astype('u1')).save(f'{WORK}/{name}-{kind}.png')

def main():
    import interiors
    name = sys.argv[1]; quick = '--quick' in sys.argv; t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); reset(); room = (interiors.ROOMS.get(name) or __import__('stories').SETS[name])(); A = kit.acc(); size = 1024 if quick else 2048; a = assemble(size)
    solid = a['lay'] != 0; objs = [mesh(a, solid & (a['grp'] == g), f'{g}__room') for g in dict.fromkeys(a['grp'].tolist()) if (solid & (a['grp'] == g)).any()]; glows = [mesh(a, ~solid & (a['grp'] == g), f'{g}__glow') for g in dict.fromkeys(a['grp'].tolist()) if (~solid & (a['grp'] == g)).any()]
    export(name, a, objs + glows, A, dict(size=room['size'], decor=room.get('decor', []), more=room.get('more', {})))
    for o in glows: o.data.materials.append(material(glow=1)); o.visible_shadow = False; o.hide_render = '--view' not in sys.argv
    # every group shares one picture, so they are baked as one object
    whole = mesh(a, solid, 'whole'); 
    for o in objs: o.hide_render = True
    if '--view' in sys.argv:
        v = sys.argv[sys.argv.index('--view') + 1:]; lamps(room['day']); whole.data.materials.append(material()); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = int(os.environ.get('LOOK', 32)); s.cycles.max_bounces = 4; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; n = list(map(float, v[1:])); c = bpy.data.cameras.new('c'); c.angle = math.radians(n[6] if len(n) > 6 else 62); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = b2(n[:3]); o.rotation_euler = (b2(n[3:6]) - b2(n[:3])).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = 900, 573; s.render.filepath = v[0]; bpy.ops.render.render(write_still=True); print('view', round(time.time() - t0)); return
    n = 20 if quick else int(os.environ.get('SAMPLES', 40)); again = '--expose' in sys.argv; d = np.load(f'{WORK}/{name}-day.npy') if again else bake(whole, room['day'], size, n, f'{WORK}/{name}-day.npy'); print('  day', round(time.time() - t0)); lit = d[d.max(2) > 1e-4].mean(1); k = room['top'][0] / np.percentile(lit, 88) if 'top' in room else room.get('bright', .6) / np.percentile(lit, 55)
    e = np.load(f'{WORK}/{name}-night.npy') if again else bake(whole, room['night'], size, n, f'{WORK}/{name}-night.npy'); expose(d, name, 'day', k); lit = e[e.max(2) > 1e-4].mean(1); kn = room['top'][1] / np.percentile(lit, 88) if 'top' in room else room.get('dark', .3) / np.percentile(lit, 55); expose(e, name, 'night', kn); wd = (room['size'][0], room['size'][1]); J = json.load(open(f'{WORK}/{name}.json')); J['light'] = [grid(a, d, wd, k), grid(a, e, wd, kn)]; json.dump(J, open(f'{WORK}/{name}.json', 'w'), separators=(',', ':')); print(name, 'done', round(time.time() - t0))
if __name__ == '__main__': import film; film.main()  # one copy of the module, shared with furnish.py

"""Build Champ Town.  python build.py town|<room>|champ  [--preview out.png [x y z tx ty tz [fov]]]"""
import bpy, sys, os, math, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('TOWN_WORK', '/tmp/champ-town'); os.makedirs(WORK, exist_ok=True)
OUT = os.path.join(HERE, '../../public/town')

def material(name, unlit=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .15
    if name == 'glow': nt.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .5
    if name == 'water': b.inputs['Roughness'].default_value = .1
    m.use_backface_culling = True; return m
def assign(objs):
    M = {}
    for o in objs: k = o['mat']; M[k] = M.get(k) or material(k); o.data.materials.clear(); o.data.materials.append(M[k])
def cycles(samples=16):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2; s.render.threads_mode = 'AUTO'; s.view_settings.view_transform = 'Standard'; return s
def b2(p): return Vector((p[0], -p[2], p[1]))
def shoot(out, cam, tgt, fov=50, res=(1280, 800), samples=16, sun=True):
    s = cycles(samples); c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = b2(cam); o.rotation_euler = (b2(tgt) - b2(cam)).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 400
    if sun:
        w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .8, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3; l.angle = .03; l.color = (1, .93, .8); lo = bpy.data.objects.new('sun', l); lo.rotation_euler = SUN; s.collection.objects.link(lo)
    s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = out; bpy.ops.render.render(write_still=True)

def make_town():
    import town, ground
    kit.reset(); town.outside(); A = kit.acc(); parts = [p for (g, m), ps in A.g.items() if not g.startswith(('proto_', 'move_')) for p in ps]
    verts = np.concatenate([p[0] for p in parts]); extra = []
    for k, r in (('tree', .35), ('blossom', .3), ('pine', 1), ('palm', .25), ('bush', .8), ('lamp', .2), ('fence', .1)):
        for x, y, z, ry, s in A.inst.get(k, []): extra += [(x + math.cos(a) * r * q * s, 0, z + math.sin(a) * r * q * s) for a in np.linspace(0, 6.28, 20) for q in (.3, .6, 1)]
    ground.paint(WORK + '/ground.png', np.concatenate([verts, np.array(extra)])); return A
def realize(objs, A):
    pr = [o for o in objs if o['grp'].startswith('proto_')]; made = []
    for o in pr:
        for x, y, z, ry, s in A.inst.get(o['grp'][6:], []):
            n = bpy.data.objects.new('i', o.data); n.location = (x, -z, y); n.rotation_euler = (0, 0, ry); n.scale = (s,) * 3; bpy.context.collection.objects.link(n); made.append(n)
        o.hide_render = True
    for o in objs:
        if o['grp'].startswith('move_'): o.hide_render = True
    return made
def ground_mesh():
    import ground as g
    me = bpy.data.meshes.new('floor'); me.from_pydata([(g.X0, -g.Z1, 0), (g.X1, -g.Z1, 0), (g.X1, -g.Z0, 0), (g.X0, -g.Z0, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    m = bpy.data.materials.new('floor'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(WORK + '/ground.png'); m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
    o = bpy.data.objects.new('floor', me); me.materials.append(m); bpy.context.collection.objects.link(o); return o
def tris(objs): return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


SUN = (.75, .15, -.6)
def sun_shadows(objs, made, floor):
    """Look straight down at a white floor and keep only the shade the town casts on it."""
    import ground as G
    from PIL import Image
    s = cycles(24); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; s.view_settings.view_transform = 'Raw'
    for o in objs + made: o.visible_camera = False
    m = bpy.data.materials.new('white'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.8, .8, .8, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; floor.data.materials.clear(); floor.data.materials.append(m)
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3; l.angle = .05; lo = bpy.data.objects.new('sun', l); lo.rotation_euler = SUN; s.collection.objects.link(lo); s.cycles.max_bounces = 0
    w, h = G.X1 - G.X0, G.Z1 - G.Z0; c = bpy.data.cameras.new('top'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 200; co = bpy.data.objects.new('top', c); co.location = ((G.X0 + G.X1) / 2, -(G.Z0 + G.Z1) / 2, 90); s.collection.objects.link(co); s.camera = co
    s.render.resolution_x, s.render.resolution_y = round(w * 17), round(h * 17); s.render.filepath = WORK + '/shade.png'; bpy.ops.render.render(write_still=True)
    base = Image.open(WORK + '/ground.png').convert('RGB'); sh = np.asarray(Image.open(WORK + '/shade.png').convert('L').resize(base.size, Image.BICUBIC), 'f4') / 255; sh = np.clip(sh / np.percentile(sh, 90), 0, 1)[..., None]
    a = np.asarray(base, 'f4'); a = a * (np.array([.56, .63, .74]) * (1 - sh) + sh); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; e = np.clip(np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy)) / 70, 0, 1)[..., None]
    a = a * e + np.array([131, 182, 73]) * (1 - e); Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(WORK + '/ground_lit.png')

# ------------------------------------------------------------------ light, baked into the vertices
def lights(L):
    for l in L:
        if len(l) == 6:
            x, y, z, w, d, e = l; k = bpy.data.lights.new('a', 'AREA'); k.shape = 'RECTANGLE'; k.size, k.size_y = w, d; k.energy = e * w * d * .55; k.color = (1, .97, .91)
        else:
            x, y, z, c, e = l; k = bpy.data.lights.new('p', 'POINT'); k.energy = e * 6; k.shadow_soft_size = .35; k.color = np.clip(kit.lin(c), 0, 1)
        o = bpy.data.objects.new('l', k); o.location = b2((x, y, z)); bpy.context.collection.objects.link(o)
def bake(objs, kind, samples):
    """Bake into a per-corner attribute called Light. kind: 'DIFFUSE' (lamps and bounce) or 'AO'."""
    s = cycles(samples); s.render.bake.target = 'VERTEX_COLORS'; s.render.bake.use_pass_color = False; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; s.cycles.max_bounces = 4; s.cycles.diffuse_bounces = 4; s.cycles.use_denoising = False
    s.render.bake.margin = 0; m = bpy.data.materials.new('probe'); pairs = []; bpy.ops.object.select_all(action='DESELECT')
    # Light is sampled a little inside every face and just above it, so a corner
    # buried in a wall or another plank does not turn the whole face black.
    for o in objs:
        if o['mat'] == 'glow': continue
        me = o.data; nl = len(me.loops); np_ = len(me.polygons); vi = np.zeros(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); P = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[vi]
        c, nr, tot = np.zeros(np_ * 3, 'f4'), np.zeros(np_ * 3, 'f4'), np.zeros(np_, 'i4'); me.polygons.foreach_get('center', c); me.polygons.foreach_get('normal', nr); me.polygons.foreach_get('loop_total', tot); c, nr = (np.repeat(q.reshape(-1, 3), tot, 0) for q in (c, nr)); d = c - P; l = np.linalg.norm(d, axis=1, keepdims=True)
        N = np.zeros(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', N); Q = P + d * np.minimum(.2, .16 / np.maximum(l, 1e-6)) + nr * .003; st = np.r_[0, np.cumsum(tot)]
        k = bpy.data.meshes.new('probe'); k.from_pydata(Q.tolist(), [], [list(range(st[i], st[i + 1])) for i in range(np_)]); k.polygons.foreach_set('use_smooth', np.ones(np_, bool)); k.normals_split_custom_set_from_vertices(N.reshape(-1, 3).tolist()); k.materials.append(m)
        a = k.color_attributes.new('Light', 'FLOAT_COLOR', 'CORNER'); k.color_attributes.active_color = a; q = bpy.data.objects.new('probe', k); q.location = o.location; bpy.context.collection.objects.link(q); q.visible_diffuse = q.visible_shadow = q.visible_glossy = q.visible_transmission = False; q.select_set(True); pairs.append((o, q))
    bpy.context.view_layer.objects.active = pairs[0][1]; bpy.ops.object.bake(type=kind)
    for o, q in pairs:
        n = len(o.data.loops) * 4; v = np.zeros(n, 'f4'); q.data.color_attributes['Light'].data.foreach_get('color', v); o.data.color_attributes.new('Light', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', v); me = q.data; bpy.data.objects.remove(q); bpy.data.meshes.remove(me)
def pull(o, tone):
    """Mesh as flat arrays: position, normal, colour with baked light, triangles."""
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda src, name, n, t='f4': (lambda a: (src.foreach_get(name, a), a)[1])(np.zeros(n, t))
    vi = g(me.loops, 'vertex_index', nl, 'i4'); P = g(me.vertices, 'co', len(me.vertices) * 3).reshape(-1, 3); N = g(me.corner_normals, 'vector', nl * 3).reshape(-1, 3); C = g(me.color_attributes['Col'].data, 'color', len(me.vertices) * 4).reshape(-1, 4)[:, :3]
    T = g(me.loop_triangles, 'loops', len(me.loop_triangles) * 3, 'i4').reshape(-1, 3)
    key = np.c_[vi, np.round(N * 6).astype('i4')]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); col = C[vi[first]]
    if 'Light' in me.color_attributes:
        L = g(me.color_attributes['Light'].data, 'color', nl * 4).reshape(-1, 4)[:, :3]; cnt = np.bincount(inv); L = np.stack([np.bincount(inv, L[:, k]) / cnt for k in range(3)], 1); col = col * tone(L)
    ax = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1); return ax(P[vi[first]]), ax(N[first]), np.clip(col, 0, 1), inv[T]
def glb(path, meshes, normals):
    """Smallest possible .glb writer. Colours are stored gamma-2 so 8 bits are enough."""
    B = b''; views, accs, ms, nodes = [], [], [], []
    def put(a, comp, typ, target, norm=False, mm=False):
        nonlocal B; raw = a.tobytes(); raw += b'\0' * (-len(raw) % 4); views.append(dict(buffer=0, byteOffset=len(B), byteLength=len(a.tobytes()), target=target)); B += raw
        d = dict(bufferView=len(views) - 1, componentType=comp, count=a.size if typ == 'SCALAR' else len(a), type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        accs.append(d); return len(accs) - 1
    for name, (P, N, C, T) in meshes.items():
        at = dict(POSITION=put(P.astype('<f4'), 5126, 'VEC3', 34962, mm=True))
        if normals: at['NORMAL'] = put(N.astype('<f4'), 5126, 'VEC3', 34962)
        at['COLOR_0'] = put(np.c_[np.round(np.sqrt(C) * 255), np.full(len(C), 255)].astype('u1'), 5121, 'VEC4', 34962, norm=True)
        ms.append(dict(name=name, primitives=[dict(attributes=at, indices=put(T.astype('<u4').ravel(), 5125, 'SCALAR', 34963))])); nodes.append(dict(name=name, mesh=len(ms) - 1))
    j = json.dumps(dict(asset=dict(version='2.0', generator='champ-town'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=ms, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(B))])).encode(); j += b' ' * (-len(j) % 4)
    import struct
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
def show_baked(objs, tone):
    """Swap in unlit materials so a preview shows exactly what the game will show."""
    m = bpy.data.materials.new('baked'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Final'; e = nt.nodes.new('ShaderNodeEmission'); o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o_.inputs[0])
    for o in objs:
        me = o.data; f = me.color_attributes.new('Final', 'FLOAT_COLOR', 'CORNER'); nl = len(me.loops); vi = np.zeros(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); C = np.zeros(len(me.vertices) * 4, 'f4'); me.color_attributes['Col'].data.foreach_get('color', C); c = C.reshape(-1, 4)[vi]
        if 'Light' in me.color_attributes: L = np.zeros(nl * 4, 'f4'); me.color_attributes['Light'].data.foreach_get('color', L); c[:, :3] *= tone(L.reshape(-1, 4)[:, :3])
        f.data.foreach_set('color', np.clip(c, 0, 1).ravel()); me.materials.clear(); me.materials.append(m)
    for l in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l)
def shots(A=None, **kw):
    if '--preview' in sys.argv:
        for shot in sys.argv[sys.argv.index('--preview') + 1:]: name, *v = shot.split(','); v = list(map(float, v)); shoot(f'{WORK}/{name}.png', v[:3], v[3:6], v[6] if len(v) > 6 else 50, **kw)
def info(name, A, **more):
    """Everything the game needs that is not a mesh."""
    r = lambda k: [list(x) for x in k]; json.dump(dict(solids=r(A.solids), spots=A.spots, **more), open(f'{WORK}/{name}.json', 'w'), separators=(',', ':'))

JB = ('torso', 'arm_l', 'arm_r', 'leg_l', 'leg_r')
if __name__ == '__main__':
    what = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); t0 = time.time()
    if what == 'town':
        A = make_town(); objs = kit.build(); assign(objs); print('town tris', tris([o for o in objs if not o['grp'].startswith(('proto', 'move'))]), 'objects', len(objs)); [print('  ', o.name, tris([o])) for o in objs if o['grp'].startswith(('proto', 'move')) or tris([o]) > 9000]; print({k: len(v) for k, v in A.inst.items()}, 'solids', len(A.solids))
        if '--preview' in sys.argv: realize(objs, A); ground_mesh(); shots()
        else:
            # repeated and moving pieces sit off to one side while light is baked
            loose = [o for o in objs if o['grp'].startswith(('proto_', 'move_'))]; k = sorted({o['grp'] for o in loose})
            for o in loose: o.location = (300 + k.index(o['grp']) * 25, 0, 0 if o['grp'].startswith('proto_') else 6)
            g = ground_mesh(); g2 = bpy.data.objects.new('g2', g.data.copy()); bpy.context.collection.objects.link(g2); g2.location = (300, 0, 0); g2.scale = (30, 30, 1)
            w = bpy.data.worlds.new('ao'); bpy.context.scene.world = w; w.light_settings.distance = 3.5
            bake(objs, 'AO', int(os.environ.get('SAMPLES', 64))); tone = lambda L: .42 + .58 * np.clip(L * 1.12, 0, 1)
            glb(f'{WORK}/town.glb', {o.name: pull(o, tone) for o in objs}, True); import town; info('town', A, inst=A.inst, marks=dict(pond=list(town.POND), pitch=list(town.PITCH)), path=[[round(float(v), 2) for v in p] for p in town.MAIN[::4]]); bpy.data.objects.remove(g2)
            for o in loose: o.location = (0, 0, 0)
            sun_shadows(objs, realize(objs, A), g)
    elif what in ('champ', 'cast'):
        import people as P
        kit.reset()
        if what == 'cast': import cast as Q; Q.cast()
        else: P.champ(); P.neighbours(); P.dog()
        objs = kit.build(); assign(objs)
        glb(f'{WORK}/{what}.glb', {o.name: pull(o, lambda L: 1) for o in objs}, True); print('people tris', tris(objs)); by = {}
        for o in objs: k = o['grp'].split('.')[0] if '.' in o['grp'] else o['grp']; by[k] = by.get(k, 0) + tris([o])
        print(by)
        if '--preview' in sys.argv:
            tint = [dict(skin='#8D5524', outfit='#2F5BFF', hair='#1B1B1B'), dict(skin='#F6D3B3', outfit='#FF5A3C', hair='#D9A441'), dict(skin='#4A2C1A', outfit='#F2B33D', hair='#1B1B1B'), dict(skin='#C68642', outfit='#1E8F5A', hair='#4A2C1A'), dict(skin='#6B4226', outfit='#8A4FFF', hair='#1B1B1B'), dict(skin='#E0AC69', outfit='#FF7AB6', hair='#8B5A2B')]
            who = [('', i, t) for i, t in enumerate(tint)] + [(n, 0, dict(skin=c, hair='#1B1512')) for n, c in (('bisi', '#7A4A28'), ('okoro', '#5A3520'), ('femi', '#8D5524'), ('musa', '#6B4226'), ('ada', '#A86A3A'), ('teju', '#4A2C1A'))]
            if what == 'cast': who = [(n, 0, dict(skin=c, hair='#241812')) for n, c in Q.SKIN.items()]
            for i, (n, h, t) in enumerate(who):
                sc = 1 if not n else 1.42; X = (i % 6 - 2.5) * .62 * (1 if not n else 1.15); Z = 0 if not n else -1.3; turn = [0, .45, -.5, .2, -.3, .5][i % 6]
                for o in objs:
                    g = o['grp']; own = '.' in g
                    if g.startswith('dog') or own != bool(n) or (own and not g.startswith(n + '.')): continue
                    g = g.split('.')[-1]
                    if g.startswith('hair_') and g != f'hair_{h}' or g.startswith('x_') and g != [0, 'x_headband', 'x_cape', 'x_medal', 'x_crown', 0][h] or g == 'mouth' and i % 3 != 1 or g == 'smile' and i % 3 == 1: continue
                    hd = P.JOINTS['head']; j = P.JOINTS.get(g) or (P.JOINTS['torso'] if g in ('x_medal', 'x_cape') else hd)
                    if g[:4] in ('eye_', 'lid_'): s = -1 if g[-1] == 'l' else 1; j = (s * P.EYE[0], hd[1] + P.EYE[1], hd[2] + P.EYE[2])
                    if g == 'brow': j = (0, hd[1] + P.EYE[1], hd[2])
                    if g == 'mouth': q = P.skull((0, -.46, .9)); j = (q[0], hd[1] + q[1], hd[2] + q[2])
                    q = bpy.data.objects.new('c', o.data.copy()); hs = 1 if not n else (.8 if g not in JB else 1); rz = Matrix.Rotation(turn, 4, 'Z'); jj = Vector(b2(j)); 
                    if n and g not in JB: jj = Vector(b2(hd)) + (jj - Vector(b2(hd))) * hs
                    ax = Matrix.Rotation((-.16 if g == 'arm_r' else .16), 4, 'Y') if g.startswith('arm') else Matrix.Rotation(-.78, 4, 'X') if g.startswith('lid') else Matrix.Identity(4)
                    q.matrix_world = Matrix.Translation(b2((X, 0, Z))) @ rz @ Matrix.Scale(sc, 4) @ Matrix.Translation(jj) @ Matrix.Scale(hs, 4) @ ax; bpy.context.collection.objects.link(q)
                    if o['mat'] in t: m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mx.inputs[1].default_value = tuple(kit.lin(t[o['mat']])); nt.links.new(a.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6; q.data.materials.clear(); q.data.materials.append(m)
                    elif o['mat'] in ('eye', 'glint'): q.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .12
            for o in objs:
                if not o['grp'].startswith('dog'): o.hide_render = True; continue
                o.location = b2((1.9 + (0 if 'ear' not in o['grp'] else (-.09 if o['grp'][-1] == 'l' else .09)), dict(dog_head=.36, dog_tail=.29, dog_leg=.17).get(o['grp'], 0) + (.45 if 'ear' in o['grp'] else 0), .4 + dict(dog_head=.17, dog_tail=-.16, dog_leg=.1).get(o['grp'], 0) + (.19 if 'ear' in o['grp'] else 0)))
            shots()
    elif what == 'beasts':
        import beasts as X
        kit.reset(); names = [a for a in sys.argv[2:] if not a.startswith('--') and ',' not in a]; [f() for f in X.ALL if not names or f.__name__ in names]; objs = kit.build(); assign(objs); by = {}
        for o in objs: k = o['grp'].split('.')[0]; by[k] = by.get(k, 0) + tris([o])
        print(by)
        if not names: glb(f'{WORK}/beasts.glb', {o.name: pull(o, lambda L: 1) for o in objs}, True); json.dump(dict(solids=[], spots=[], pivots=X.PIVOT), open(f'{WORK}/beasts.json', 'w'), separators=(',', ':'))
        if '--preview' in sys.argv:
            order = list(by); wide = dict(elephant=2.3, giraffe=1.7, camel=1.7, zebra=1.4, donkey=1.4, lion=1.3, lioness=1.2, sheep=1, rabbit=.6, tortoise=.8, dove=.9); x = 0; X0 = {}
            for n in order: X0[n] = x + wide[n] / 2; x += wide[n]
            for o in objs:
                n, g = o['grp'].split('.', 1); p = X.PIVOT[n][g]; o.location = b2((X0[n] - x / 2 + p[0] * .8 + p[2] * .6, p[1] + (1 if n == 'dove' else 0), p[2] * .8 - p[0] * .6)); o.rotation_euler = (0, 0, .6435)
                if o['mat'] in ('eye', 'glint'): o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .12
            shots(samples=24)
    else:
        import rooms
        kit.reset(); rooms.ROOMS[what](); A = kit.acc(); objs = kit.build(); assign(objs); lights(rooms.LIGHTS); q = int(os.environ.get('SAMPLES', 96)); bake(objs, 'DIFFUSE', q)
        lum = []; [lum.append(np.array([d.color[:3] for d in o.data.color_attributes['Light'].data]).mean(1)) for o in objs if 'Light' in o.data.color_attributes and o['grp'] == 'main']; k = .72 / np.percentile(np.concatenate(lum), 60)
        tone = lambda L: .16 + 1.12 * (1 - np.exp(-1.35 * k * L))
        glb(f'{WORK}/{what}.glb', {o.name: pull(o, tone) for o in objs}, False); info(what, A); print(what, 'tris', tris(objs), 'objects', len(objs), 'spots', len(A.spots))
        if '--preview' in sys.argv: show_baked(objs, tone); shots(samples=8, sun=False)
    print('done', round(time.time() - t0, 1))

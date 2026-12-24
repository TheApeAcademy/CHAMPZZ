"""Convert downloaded CC0 BlenderKit models into light, texture-free props.

usage: python props.py <folder of decoded .glb>
Each model is joined, decimated to a triangle budget, and its textures are
sampled into one colour per face. Output: props.npz (used by kit.prop).
Sources and authors: CREDITS.md.
"""
import bpy, sys, os, math
import numpy as np
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
WANT = dict(duck=500, robot=1500, penguin=1400, train=1800, guitar=1400, tablelamp=700, basketball=420, chair29=700, chair5=650, bed=900, bedside=300,
            modsofa=700, redarmchair=1100, lounge=1200, stool=900, barstool=600, desk=500, diningtable=500, vase=500, wallclock=400, candle=350,
            stovechimney=1400, microwave=500, gnome=1300, mushroom=158, sunflower=346, windmill=1200, canoe=800, boat=5200, barrel=420, penholder=700,
            wastebasket=240, kettle=900, apple=160, gamepad=600, backlesbench=700, carved=700, oak=300, coffeetable=250, chest=900, crt=600, blackboard=200,
            cartoonhouse=9000, miamichair=600, woodbench=500, laptop=400)
def factor(m):
    c = np.array([.8, .8, .8]); img = None
    if not m: return c, img
    if m.use_nodes:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b:
            s = b.inputs['Base Color']; c = np.array(s.default_value[:3]); todo = [l.from_node for l in s.links]; seen = 0
            while todo and seen < 12:
                n = todo.pop(0); seen += 1
                if n.type == 'TEX_IMAGE' and n.image: img = n.image; c = np.ones(3); break
                if n.type == 'MIX':
                    for i in n.inputs:
                        if i.type == 'RGBA' and not i.is_linked: c = np.array(i.default_value[:3])
                for i in n.inputs: todo += [l.from_node for l in i.links]
    return c, img
out = {}
for key, budget in WANT.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.gltf(filepath=f'{SRC}/{key}.glb')
    except Exception as e: print('skip', key, str(e)[:80]); continue
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; dg = bpy.context.evaluated_depsgraph_get(); total = sum(len(o.data.polygons) for o in ms)
    VV, FF, CC, n = [], [], [], 0
    for o in ms:
        if len(o.data.polygons) < 2 and key != 'drawing': continue
        ratio = min(1, budget / total)
        if ratio < 1 and len(o.data.polygons) > 24:
            w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4
            d = o.modifiers.new('d', 'DECIMATE'); d.ratio = max(ratio, 12 / len(o.data.polygons)); d.use_collapse_triangulate = True
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles()
        if not len(me.loop_triangles): continue
        V = np.array([(o.matrix_world @ v.co)[:] for v in me.vertices]); F = np.array([t.vertices[:] for t in me.loop_triangles]); mi = np.array([t.material_index for t in me.loop_triangles])
        C = np.full((len(F), 3), .7); uvl = me.uv_layers.active
        L = np.array([t.loops[:] for t in me.loop_triangles]); uv = None
        if uvl: u = np.zeros(len(me.loops) * 2, 'f4'); uvl.data.foreach_get('uv', u); uv = u.reshape(-1, 2)
        for k, slot in enumerate(o.material_slots):
            f = mi == k; col, img = factor(slot.material); C[f] = col
            if img is not None and uv is not None and img.size[0]:
                W, H = img.size; px = np.array(img.pixels[:], 'f4').reshape(H, W, -1)[:, :, :3]; acc = 0
                if img.colorspace_settings.name == 'sRGB': px = np.where(px <= .04045, px / 12.92, ((px + .055) / 1.055) ** 2.4)
                q = uv[L[f]]; pts = [q.mean(1), (q[:, 0] + q.mean(1)) / 2, (q[:, 1] + q.mean(1)) / 2, (q[:, 2] + q.mean(1)) / 2]
                for p in pts: p = p % 1; acc = acc + px[(p[:, 1] * (H - 1)).astype(int), (p[:, 0] * (W - 1)).astype(int)]
                C[f] = acc / 4 * col
        VV.append(V); FF.append(F + n); CC.append(C); n += len(V)
    V = np.concatenate(VV); F = np.concatenate(FF); C = np.concatenate(CC)
    V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); lo, hi = V.min(0), V.max(0); V -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
    if key == 'cartoonhouse':  # its display base is not wanted in the town
        m = np.hypot(V[F][:, :, 0], V[F][:, :, 2]).max(1) < 1.25; F, C = F[m], C[m]
    out[key + '_v'] = V.astype('f4'); out[key + '_f'] = F.astype('i4'); out[key + '_c'] = C.astype('f4'); print('ok', key, len(F), np.round(np.ptp(V, 0), 2))
np.savez_compressed(HERE + '/props.npz', **out)

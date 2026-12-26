"""The stack: Asweare as an eleven-floor building of working machines, one floor for each part of the system, and MENO as a second one beside it.
The floors are in the order the page tells them, so going down the page is going down the building. White marble and brass are the building,
colour and steel are the machines, and orange is the message.

It stands on a polished floor that curves up into a wall, where its shadow is a phone. The page draws both by itself: see src/world/land.ts.
All that's made here is how much of the sky reaches the floor round its feet.

Models every part, bakes three light maps in colour (key light, sky, night lamps), bakes the soft shade on the stone, renders
what each floor looks like from the inside so steel and glass have something true to reflect, and writes the ball's path as data.
Python 3.11, `pip install bpy==4.5.4 pillow numpy fonttools brotli skia-pathops`. An NVIDIA card helps a lot.

    python build.py look full     # one path-traced picture, to judge the shapes: full, or a floor's name
    python build.py build         # model and unwrap it, once for each change to this file. The rest reads that
    python build.py export        # raw.glb + path.json
    python build.py bake key 3072 200    # one light map: key, sky or lamp (same geometry, same UVs as export)
    python build.py land 1024 256 # the soft shade on the stone floor. The page works out the moving shadow itself
    python build.py probe day     # reflections, day or night

Blender is z-up with the viewer at -y. One unit is about ten centimetres. The ball's radius is 0.2, or 0.26 once it's sealed.
"""
import bpy, bmesh, math, json, os, re, sys, random, hashlib, pickle
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
R, RS = .2, .26             # the ball, and the ball inside its steel shell
SET, MOVERS = [], []        # painted parts that stand still, painted parts that move (both get baked light)
STEEL, LABELS, OTHER, PROXY = [], [], [], []   # metal, lettering, glass and lamps, and stand-ins that only cast shadows
mats = {}; ROOM = '#9fb9b4'
PALETTE = {'cream': '#f4f0e8', 'butter': '#f3c04a', 'sky': '#a6cfe6', 'green': '#1d5a49', 'pink': '#f4b3b6', 'wine': '#6a1830', 'black': '#17181d', 'orange': '#ff5416', 'slate': '#2f434e', 'mint': '#b2dcc6'}
#            the floor each thing stands on, from the ground up
Z = {'cloud': .5, 'ship': 4.0, 'db': 7.7, 'queue': 13.1, 'seal': 17.3, 'api': 21.3, 'door': 25.0, 'live': 28.7, 'evals': 32.7, 'v': 36.4, 'phone': 40.1}
WALL = {'ship': 'green', 'db': 'wine', 'queue': 'green', 'seal': 'sky', 'api': 'mint', 'door': 'butter', 'live': 'sky', 'evals': 'butter', 'v': 'pink'}   # one colour to a room
H = {'ship': 3.24, 'cloud': 3.04, 'live': 3.54, 'db': 4.94, 'queue': 3.74, 'evals': 3.24, 'v': 3.24, 'seal': 3.54, 'api': 3.24, 'door': 3.24}
W, D, LANE = 7.4, 4.3, -.95  # the tower's width and depth, and how far forward the ball runs

def lin(h):
    h = h.lstrip('#'); return tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2], 16)/255 for i in (0, 2, 4)))

def material(name, color, metal=0., rough=.5, emit=0., trans=0., coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF'].inputs; c = lin(color)
    b['Base Color'].default_value = (*c, 1); b['Metallic'].default_value = metal; b['Roughness'].default_value = rough
    b['Transmission Weight'].default_value = trans; b['Coat Weight'].default_value = coat
    if emit: b['Emission Color'].default_value = (*c, 1); b['Emission Strength'].default_value = emit
    mats[name] = m; return m

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; device(s)
    for n, c in PALETTE.items(): material(n, c, rough=.4, coat=.5)
    material('room', ROOM, rough=.7); material('steel', '#d8dadf', metal=1, rough=.14); material('brass', '#e2a24a', metal=1, rough=.2); material('glass', '#ffffff', rough=.02, trans=1)
    material('label', '#ffffff', rough=.6); material('screen', '#e9ecf2', rough=.2); material('lamp', '#ffb55a', emit=3); material('led', '#ffbe72', emit=9)
    return s

def device(s):
    s.render.engine = 'CYCLES'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
        for d in p.devices: d.use = d.type == 'OPTIX'
        s.cycles.device = 'GPU'
    except Exception as e: print('no gpu', e)
    s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5

def add(me_or_bm, name, mat, bucket, loc=(0, 0, 0), smooth=True):
    if isinstance(me_or_bm, bmesh.types.BMesh):
        me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(me_or_bm, faces=me_or_bm.faces); me_or_bm.to_mesh(me); me_or_bm.free()
    else: me = me_or_bm
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc
    o.data.materials.append(mats[mat]); bucket.append(o); return o

def finish(o, bevel=.07, seg=3, angle=35):
    """Rounded edges, applied, with clean shading."""
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle); b.harden_normals = False
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
    bpy.context.view_layer.objects.active = o
    for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
    return o

def box(name, c, size, mat='cream', bucket=None, bevel=.07, rot=(0, 0, 0), seg=3):
    """c is the middle of the bottom face."""
    bucket = SET if bucket is None else bucket
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); w, d, h = size
    bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, h/2), verts=bm.verts)
    o = add(bm, name, mat, bucket, c); o.rotation_euler = rot; return finish(o, bevel, seg)

def tower(name, c, size, joints=(), bevel=.07, plinth=.3):
    """A column of stacked blocks on a coloured foot. joints: heights where one block meets the next."""
    w, d, h = size; x, y, z = c; edges = [plinth, *joints, h]
    if plinth: box(name+'_foot', (x, y, z), (w+.09, d+.09, plinth), 'pale', bevel=.045)
    for i, (a, b) in enumerate(zip(edges, edges[1:])): box(f'{name}_{i}', (x, y, z+a), (w, d, b-a), bevel=bevel if b-a > .5 else .04)

def screw(x, y, z, r=.05, turn=.6):
    """A slotted screw head facing the viewer."""
    a = cyl('screw', (x, y, z), r, .035, 'steel', [], .01, 'y', 20); cut(a, [raw_box((x, y-.018, z), (r*2.4, .02, .016))]); a.rotation_euler = (0, turn, 0); STEEL.append(a)

def cyl(name, c, r, h, mat='cream', bucket=None, bevel=.05, axis='z', seg=64, r2=None):
    bucket = SET if bucket is None else bucket
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if axis == 'z': bmesh.ops.translate(bm, vec=(0, 0, h/2), verts=bm.verts)
    if axis == 'y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'X'), verts=bm.verts)
    if axis == 'x': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'Y'), verts=bm.verts)
    return finish(add(bm, name, mat, bucket, c), bevel)

def cut(o, tools):
    bpy.context.view_layer.update()
    for t in tools:
        m = o.modifiers.new('c', 'BOOLEAN'); m.object = t; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(t, do_unlink=True)
    return o

def raw_box(c, size):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return add(bm, 'cut', 'cream', [], c, False)
def raw_cyl(c, r, h, axis='x', seg=64):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    if axis == 'y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'X'), verts=bm.verts)
    if axis == 'x': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'Y'), verts=bm.verts)
    return add(bm, 'cut', 'cream', [], c, False)

def prism(name, pts, depth, mat, bucket, loc, bevel=.05, seg=3):
    """A flat outline in x/z, given depth along y (front at -depth/2)."""
    bm = bmesh.new(); a = [bm.verts.new((x, -depth/2, z)) for x, z in pts]; b = [bm.verts.new((x, depth/2, z)) for x, z in pts]; n = len(pts)
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for i in range(n): bm.faces.new((a[i], b[i], b[(i+1) % n], a[(i+1) % n]))
    return finish(add(bm, name, mat, bucket, loc), bevel, seg)

def rrect(w, h, r, seg=10):
    pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(seg+1):
            a = math.radians(a0+90*i/seg); pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return pts

def smooth_path(pts, step=.08):
    """Centripetal Catmull-Rom through the points, then even spacing."""
    P = [Vector(p) for p in pts]; P = [P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out = []
    for i in range(1, len(P)-2):
        p0, p1, p2, p3 = P[i-1:i+3]
        t0 = 0; t1 = t0+max((p1-p0).length, 1e-4)**.5; t2 = t1+max((p2-p1).length, 1e-4)**.5; t3 = t2+max((p3-p2).length, 1e-4)**.5
        for k in range(40):
            t = t1+(t2-t1)*k/40
            a1 = p0*((t1-t)/(t1-t0))+p1*((t-t0)/(t1-t0)); a2 = p1*((t2-t)/(t2-t1))+p2*((t-t1)/(t2-t1)); a3 = p2*((t3-t)/(t3-t2))+p3*((t-t2)/(t3-t2))
            b1 = a1*((t2-t)/(t2-t0))+a2*((t-t0)/(t2-t0)); b2 = a2*((t3-t)/(t3-t1))+a3*((t-t1)/(t3-t1))
            out.append(b1*((t2-t)/(t2-t1))+b2*((t-t1)/(t2-t1)))
    out.append(P[-2]); even = [out[0]]; acc = 0
    total = sum((b-a).length for a, b in zip(out, out[1:])); n = max(2, round(total/step)); want = total/n; run = 0; j = 1
    for a, b in zip(out, out[1:]):
        L = (b-a).length
        while run+L >= want*j-1e-6 and j <= n:
            even.append(a.lerp(b, (want*j-run)/L if L else 0)); j += 1
        run += L
    if len(even) < n+1: even.append(out[-1])
    return even

def tube(name, pts, r, mat, bucket, seg=8, caps=True):
    bm = bmesh.new(); rings = []; up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(pts):
        t = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized()
        u = prev-t*prev.dot(t) if prev else t.cross(up if abs(t.z) < .95 else Vector((0, 1, 0)))
        u.normalize(); prev = u; v = t.cross(u)
        rings.append([bm.verts.new(p+(u*math.cos(a)+v*math.sin(a))*r) for a in (math.tau*k/seg for k in range(seg))])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k+1) % seg], b[(k+1) % seg], b[k]))
    if caps: bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    return add(bm, name, mat, bucket)

FONT = None
def label(text, loc, size=.3, rot=(math.pi/2, 0, 0), align='CENTER', depth=.012, bucket=None, ink=False):
    global FONT
    if FONT is None: FONT = bpy.data.fonts.load(os.path.join(HERE, 'out', 'label.ttf'))
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.font = FONT; c.size = size; c.extrude = depth; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 3
    o = bpy.data.objects.new('label_'+text, c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    o.data.materials.clear(); o.data.materials.append(mats['black' if ink else 'label']); (LABELS if bucket is None else bucket).append(o); return o

def origin(o, at):
    d = Vector(at)-o.location; o.data.transform(Matrix.Translation(-d)); o.location = at

def join(a, b, keep_mats=False):
    """b's mesh becomes part of a (world positions)."""
    bpy.context.view_layer.update(); bm = bmesh.new(); bm.from_mesh(a.data); n = len(a.data.materials)
    me = b.data.copy(); me.transform(a.matrix_world.inverted()@b.matrix_world); idx = 0
    if keep_mats or (b.data.materials and b.data.materials[0] != a.data.materials[0]):
        m = b.data.materials[0]; names = [x.name for x in a.data.materials]
        if m.name in names: idx = names.index(m.name)
        else: a.data.materials.append(m); idx = n
    k = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for f in bm.faces[k:]: f.material_index = idx
    bm.to_mesh(a.data); bm.free(); bpy.data.objects.remove(b, do_unlink=True)

def ring(name, p, t, r, thick):
    bm = bmesh.new(); u = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((0, 1, 0))).normalized(); v = t.cross(u); N, M = 28, 6; g = []
    for i in range(N):
        a = math.tau*i/N; d = u*math.cos(a)+v*math.sin(a); g.append([bm.verts.new(p+d*(r+thick*math.cos(b))+t*(thick*1.6*math.sin(b))) for b in (math.tau*j/M for j in range(M))])
    for i in range(N):
        for j in range(M): bm.faces.new((g[i][j], g[(i+1) % N][j], g[(i+1) % N][(j+1) % M], g[i][(j+1) % M]))
    add(bm, name, 'steel', STEEL)

# ------------------------------------------------------------------------------------------------ pieces the floors are made of

def plate(name, c, size, r, mat, bevel=.08, holes=(), hole_r=.36, seg=3):
    """A slab with round corners seen from above. c is the middle of its top."""
    w, d, h = size; bm = bmesh.new(); pts = rrect(w, d, r, 12); a = [bm.verts.new((x, y, 0)) for x, y in pts]; b = [bm.verts.new((x, y, -h)) for x, y in pts]; n = len(pts)
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    o = add(bm, name, mat, SET, c); cut(o, [raw_cyl((x, y, c[2]-h/2), hole_r, h*3, 'z', 48) for x, y in holes]); return finish(o, bevel, seg, 40)

def torus(name, c, r, t, mat, bucket=None, axis='z', N=48, M=10, squash=1.):
    bm = bmesh.new(); g = [[bm.verts.new(((r+t*math.cos(b))*math.cos(a), (r+t*math.cos(b))*math.sin(a), t*math.sin(b)*squash)) for b in (math.tau*j/M for j in range(M))] for a in (math.tau*i/N for i in range(N))]
    for i in range(N):
        for j in range(M): bm.faces.new((g[i][j], g[(i+1) % N][j], g[(i+1) % N][(j+1) % M], g[i][(j+1) % M]))
    if axis == 'y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'X'), verts=bm.verts)
    if axis == 'x': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi/2, 3, 'Y'), verts=bm.verts)
    return add(bm, name, mat, STEEL if bucket is None else bucket, c)

def lathe(name, c, prof, mat, bucket, N=64):
    """A turned part: (radius, height) pairs from the bottom up."""
    bm = bmesh.new(); g = [[bm.verts.new((r*math.cos(a), r*math.sin(a), h)) for r, h in prof] for a in (math.tau*i/N for i in range(N))]
    for i in range(N):
        for j in range(len(prof)-1): bm.faces.new((g[i][j], g[(i+1) % N][j], g[(i+1) % N][j+1], g[i][j+1]))
    for k in (0, -1):
        if prof[k][0] > 1e-3: bm.faces.new([g[i][k] for i in range(N)])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); o = add(bm, name, mat, bucket, c); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42)); return o

def gear(name, c, r, teeth, th, mat, bucket, hub=True, spokes=0, tooth=.13):
    """A gear facing the viewer, its middle at c."""
    pts = []
    for k in range(teeth):
        for f, rr in ((-.36, r-tooth), (-.2, r), (.2, r), (.36, r-tooth)):
            a = math.tau*(k+f)/teeth; pts.append((rr*math.cos(a), rr*math.sin(a)))
    o = prism(name, pts, th, mat, bucket, c, .012, 1); rim = r-tooth-.16
    if spokes:
        tools = []
        for k in range(spokes): a = math.tau*(k+.5)/spokes; q = rim*.62; tools.append(raw_cyl((c[0]+q*math.cos(a), c[1], c[2]+q*math.sin(a)), rim*.27, th*3, 'y', 32))
        cut(o, tools)
    if hub: h = cyl('hub', c, r*.2, th*1.9, 'steel' if mat == 'brass' else 'cream', [], .015, 'y', 32); join(o, h, True)
    return o

def spring(name, x, y, z0, z1, r, turns=6, t=.022):
    n = turns*16; return tube(name, [Vector((x+r*math.cos(math.tau*i/16), y+r*math.sin(math.tau*i/16), z0+(z1-z0)*i/n)) for i in range(n+1)], t, 'brass', OTHER, 6)

def sphere(name, c, r, mat, bucket, N=32):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=N, v_segments=N//2, radius=r); return add(bm, name, mat, bucket, c)

def fluted(name, c, r, h, flutes=18):
    """A marble column: a turned foot and head, and a shaft with shallow grooves cut down it."""
    x, y, z = c; lathe(name+'_f', c, [(r*1.34, 0), (r*1.34, .07), (r*1.26, .1), (r*1.18, .13), (r*1.22, .17), (r*1.14, .22), (r*1.0, .25)], 'cream', SET, 48)
    lathe(name+'_h', (x, y, z+h-.27), [(r*1.0, 0), (r*1.06, .03), (r*1.02, .06), (r*1.2, .14), (r*1.36, .19), (r*1.36, .27)], 'cream', SET, 48)
    n = flutes*8; bm = bmesh.new(); ring_ = lambda q: [bm.verts.new((*((r*(1-.075*max(0, math.sin(flutes*math.tau*i/n))**.7))*f(math.tau*i/n) for f in (math.cos, math.sin)), q)) for i in range(n)]
    a, b = ring_(0), ring_(h-.46)
    for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    add(bm, name, 'cream', SET, (x, y, z+.23))
    for q in (.255, h-.285): torus(f'{name}_r{q}', (x, y, z+q), r*1.03, .026, 'brass')

def bracket(name, x, y, z, w, side, t=.13):
    """The quarter arch between a post and the slab over it. z is the underside of the slab."""
    pts = [(0, 0), (side*w, 0)]+[(side*(w-w*math.sin(a)), -(w-w*math.cos(a))) for a in (math.pi/2*i/12 for i in range(1, 12))]+[(0, -w)]
    pts = [(side*w, 0), (side*w, -.05)]+[(side*(w-(w-.05)*math.sin(math.pi/2*i/14)), -.05-(w-.05)*(1-math.cos(math.pi/2*i/14))) for i in range(1, 15)]+[(0, -w), (0, 0)]
    prism(name, pts if side < 0 else list(reversed(pts)), t, 'cream', SET, (x, y, z), .018, 2)

def inlay(name, w, d, r, z, t=.042, cx=0.):
    """A line of brass let into the edge of a slab, all the way round."""
    pts = rrect(w, d, r, 10); P = [Vector((cx+x, y, z)) for x, y in pts]; tube(name, P+[P[0], P[1]], t, 'brass', STEEL, 6, False)

def pendant(name, x, y, top, drop, shade='wine'):
    """A small lamp on a brass rod. top is the ceiling it hangs from."""
    cyl(name+'_rod', (x, y, top-drop), .016, drop, 'brass', STEEL, 0, seg=8); lathe(name+'_shade', (x, y, top-drop-.2), [(.235, 0), (.225, .012), (.09, .19), (.045, .215), (.0, .215)], shade, SET, 36); torus(name+'_lip', (x, y, top-drop-.2), .232, .018, 'brass', N=36, M=8); sphere('lamp_globe_'+name, (x, y, top-drop-.19), .088, 'led', OTHER, 20)

def tree(name, x, y, z, s=1., pot='wine', seed=1):
    """A clipped tree in a pot, for beside a front door."""
    lathe(name+'_pot', (x, y, z), [(.0, 0), (.42*s, 0), (.46*s, .05*s), (.52*s, .72*s), (.58*s, .74*s), (.58*s, .86*s), (.48*s, .86*s), (.46*s, .74*s), (.0, .74*s)], pot, SET, 48); torus(name+'_ring', (x, y, z+.1*s), .475*s, .03*s, 'brass'); cyl(name+'_trunk', (x, y, z+.7*s), .055*s, 1.0*s, 'wine', bevel=0, seg=12); q = random.Random(seed)
    for k, (h, rr) in enumerate(((1.72, .62), (2.62, .43), (3.24, .27))):      # three balls, each made of leaves
        sphere(f'{name}_core{k}', (x, y, z+h*s), rr*.86*s, 'green', SET, 24); n = int(150*rr)
        for i in range(n):
            u = 1-2*(i+.5)/n; a = i*2.39996; d = Vector((math.sqrt(1-u*u)*math.cos(a), math.sqrt(1-u*u)*math.sin(a), u)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=1); bmesh.ops.scale(bm, vec=(.085*s, .03*s, .13*s), verts=bm.verts)
            o = add(bm, f'{name}_l{k}{i}', 'mint' if q.random() < .13 else 'green', SET, Vector((x, y, z+h*s))+d*rr*.92*s); o.rotation_euler = (d+Vector((q.random()-.5, q.random()-.5, q.random()-.5))*.9).to_track_quat('Y', 'Z').to_euler()

def bollard(name, x, y, z):
    """A brass post with a light on it, along the way in."""
    lathe(name, (x, y, z), [(.0, 0), (.17, 0), (.17, .05), (.06, .11), (.045, .16), (.045, .86), (.11, .93), (.13, .97), (.0, .97)], 'brass', STEEL, 28); sphere('lamp_globe_'+name, (x, y, z+1.13), .17, 'led', OTHER, 24)

def rail_side(key, s, z, w=W, d=1.72, back=1.02, cx=0.):
    """A low brass rail down the open side of a room."""
    x = cx+s*(w/2-.4)
    for zz, t in ((.86, .034), (.2, .02)): tube(f'{key}_hand{s}{zz}', [Vector((x, -d, z+zz)), Vector((x, back, z+zz))], t, 'brass', STEEL, 10)
    for k in range(1, 9): y = -d+(back+d)*k/9; cyl(f'{key}_bal{s}{k}', (x, y, z+.2), .017, .66, 'brass', STEEL, 0, seg=8)

def outline(shape, w, h, r=.3, grow=0.):
    """What a niche looks like from the front, round its own middle: 'round' (w across), 'arch' or 'box' with soft corners."""
    w += grow*2; h += grow*2
    if shape == 'round': return [(w/2*math.cos(math.tau*i/72), w/2*math.sin(math.tau*i/72)) for i in range(72)]
    if shape == 'box': return rrect(w, h, max(.02, r+grow), 8)
    a = w/2; return [(a, -h/2), *((a*math.cos(math.pi*i/36), h/2-a+a*math.sin(math.pi*i/36)) for i in range(37)), (-a, -h/2)]

def niche(o, name, shape, x, y, z, w, h, deep=.3, r=.3, led=True):
    """Cuts an alcove in a wall whose face is at y, trims it with brass, and hides a strip of light round the back of it. x and z are its middle."""
    bpy.context.view_layer.update(); cut(o, [prism('cut', outline(shape, w, h, r), deep*2, 'cream', [], (x, y, z), 0)])
    loop = lambda g, yy: [Vector((x+a, yy, z+b)) for a, b in outline(shape, w, h, r, g)]; P = loop(.0, y-.004); tube(name+'_trim', P+[P[0], P[1]], .032, 'brass', STEEL, 8, False)
    if led: P = loop(-.07, y+deep-.06); tube('lamp_led_'+name, P+[P[0], P[1]], .017, 'led', OTHER, 6, False)

def plant(name, x, y, z, s=1., pot='cream', n=11, seed=1):
    """Something alive in the corner."""
    q = random.Random(seed); lathe(name+'_pot', (x, y, z), [(.0, 0), (.15*s, 0), (.21*s, .3*s), (.23*s, .32*s), (.23*s, .37*s), (.19*s, .37*s), (.18*s, .32*s), (.0, .32*s)], pot, SET, 32)
    for k in range(n):
        a = math.tau*k/n+q.random()*.5; lean = .25+.75*(k % 3)/2+q.random()*.2; L = (.62+.3*q.random())*s*(1.15-.2*(k % 3)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=1); bmesh.ops.scale(bm, vec=(.085*s, .016*s, L/2), verts=bm.verts)
        for v in bm.verts: v.co.z += L/2; v.co.y -= (v.co.z/L)**2*.16*s
        o = add(bm, f'{name}_leaf{k}', 'green' if k % 4 else 'mint', SET, (x, y, z+.32*s)); o.rotation_euler = Euler((-lean*.0, lean*.72, a), 'XYZ')

RUG = {'ship': 'slate', 'db': 'slate', 'queue': 'wine', 'seal': 'slate', 'api': 'green', 'door': 'wine', 'live': 'slate', 'evals': 'green', 'v': 'green'}      # the floor inside a room: dark, so what stands on it is seen
def floor(key, slab, trim, wall, h, holes=(), ribs=0, col=None):
    """One storey: a marble slab with a brass line round it, a ceiling in the colour of the room below, a back wall, four supports."""
    z = Z[key]; order = sorted(Z, key=Z.get); below = order[order.index(key)-1] if order.index(key) else None; wall = WALL.get(key) if h else None
    plate(key, (0, 0, z), (W, D, .3), .55, 'cream', .06, holes, seg=4); inlay(key+'_line', W+.012, D+.012, .55, z-.255)
    plate(key+'_mould', (0, 0, z-.3), (W-.17, D-.17, .075), .5, 'cream', .03, holes, .4, 3)      # the slab steps in once before the room starts
    if below: plate(key+'_trim', (0, 0, z-.375), (W-.40, D-.40, .11), .45, WALL.get(below, 'slate'), .025, holes, .4)
    for x, y in holes: torus(f'collar{key}{x}', (x, y, z+.0), .4, .05, 'brass')
    if not h: return
    back = box(key+'_wall', (0, 1.79, z), (W-1.5, .58, h), wall, bevel=.03)
    # a laid floor with a brass line round it, set just proud of the marble
    plate(key+'_rug', (0, .0, z+.014), (5.5, 2.75, .03), .2, RUG[key], .008, [(x, y) for x, y in holes if abs(x) < 2.7], .4, 2); inlay(key+'_rugl', 5.5, 2.75, .2, z+.008, .02)
    for s in (-1, 1):       # the sides of the room come forward a little, so it has corners, and each ends in a lamp
        box(f'{key}_wing{s}', (s*2.87, 1.02, z), (.16, 1.1, h), wall, bevel=.02, seg=2); box(f'{key}_pil{s}', (s*2.87, .47, z), (.27, .2, h), 'cream', bevel=.035, seg=2)
        cyl(f'{key}_arm{s}', (s*2.87, .3, z+h*.64), .024, .2, 'brass', STEEL, 0, 'y', 10); lathe(f'{key}_cup{s}', (s*2.87, .19, z+h*.64-.15), [(.0, 0), (.06, .01), (.09, .06), (.05, .08)], 'brass', STEEL, 24); sphere(f'lamp_globe_{key}{s}', (s*2.87, .19, z+h*.64), .115, 'led', OTHER, 24)
    box(key+'_skirt', (0, 1.47, z), (W-1.7, .1, .2), 'cream', bevel=.03, seg=2); box(key+'_corn', (0, 1.46, z+h-.16), (W-1.7, .14, .16), 'cream', bevel=.045, seg=2)
    for k in range(ribs): x = -(W-1.9)/2+(W-1.9)*(k+.5)/ribs; box(f'{key}_rib{k}', (x, 1.48, z+.2), ((W-1.9)/ribs*.55, .1, h-.36), wall, bevel=.035, seg=2)
    for s in (-1, 1):
        fluted(f'{key}_col{s}', (s*(W/2-.46), 1.42, z), .31, h)
        x = s*(W/2-.4); cyl(f'{key}_post{s}', (x, -1.72, z), .062, h, 'brass', STEEL, .0, seg=20); cyl(f'{key}_shoe{s}', (x, -1.72, z), .15, .1, 'cream', bevel=.025, seg=32); torus(f'{key}_shoer{s}', (x, -1.72, z+.115), .085, .024, 'brass')
        bracket(f'{key}_arch{s}', x-s*.03, -1.72, z+h, .62, -s); rail_side(key, s, z)
    box(f'lamp_{key}', (0, -1.5, z+h-.07), (W-2.2, .12, .06), 'lamp', OTHER, .02); return back

def pedestal(name, cx, w, d, r, steps=((.55, .22), (1.25, .34), (2.1, .5))):
    """What it all stands on: three broad steps down to the court."""
    z = .2
    for i, (g, h) in enumerate(steps): plate(f'{name}{i}', (cx, 0, z), (w+g, d+g, h), r+g*.28, 'cream', .07, seg=4); inlay(f'{name}_l{i}', w+g+.012, d+g+.012, r+g*.28, z-h+.06, .03, cx); z -= h

def screw(x, y, z, r=.05, turn=.6):
    a = cyl('screw', (x, y, z), r, .035, 'steel', [], .01, 'y', 18); cut(a, [raw_box((x, y-.018, z), (r*2.4, .02, .016))]); a.rotation_euler = (0, turn, 0); STEEL.append(a)

RAILS = {}
def rail(name, pts, r=R, posts=(), ties=True, lo=0., hi=1.):
    """Two steel rods a ball can roll on. The points are where the ball's middle goes."""
    P = smooth_path(pts); RAILS[name] = P; n = len(P); gauge, rr = .15, .045; drop = math.sqrt((r+rr)**2-gauge**2); up = Vector((0, 0, 1)); A, B = [], []
    for i in range(int(lo*(n-1)), int(hi*(n-1))+1):
        p = P[i]; t = (P[min(i+1, n-1)]-P[max(i-1, 0)]).normalized(); s = t.cross(up); s = s.normalized() if s.length > .05 else Vector((0, 1, 0)); d = s.cross(t).normalized()
        A.append(p+s*gauge-d*drop); B.append(p-s*gauge-d*drop)
    tube(name+'_l', A, rr, 'steel', STEEL, 12); tube(name+'_r', B, rr, 'steel', STEEL, 12)
    for q in (A[0], B[0], A[-1], B[-1]): sphere('end', q, rr*1.35, 'brass', STEEL, 12)
    if ties:
        for j in range(5, len(A)-3, 8):
            a, b = A[j], B[j]; m = (a+b)/2-Vector((0, 0, .09)); tube(f'{name}_t{j}', smooth_path([a, m+(a-b)*.22, m-(a-b)*.22, b], .04), .024, 'steel', STEEL, 6)
    for f, foot in posts:
        p = P[int(f*(n-1))]-Vector((0, 0, drop+.1)); tube(f'{name}_p{f}', [p, Vector((p.x, p.y, foot))], .045, 'steel', STEEL, 12); cyl(f'{name}_f{f}', (p.x, p.y, foot), .15, .07, 'brass', STEEL, .02, seg=28)
    return P

def v_body(x, y, z, s=2.1):
    pts = [(-.33, .98), (.10, 1.02), (.23, .86), (.43, 1.0), (.41, .45), (.52, .27), (.5, .17), (.42, .14), (.36, .2), (.33, .12), (.25, .1), (.25, -.0), (.09, .0), (.09, .1), (-.10, .1), (-.10, .0), (-.26, .0), (-.26, .1), (-.35, .13), (-.38, .2), (-.45, .15), (-.52, .19), (-.52, .29), (-.40, .46)]
    prism('v_body', [(a*s, b*s) for a, b in pts], .8, 'black', OTHER, (x, y, z), .12, 6)
    prism('v_fold', [(a*s, b*s) for a, b in ((.12, .985), (.23, .865), (.405, .98), (.26, .66))], .03, 'orange', OTHER, (x, y-.41, z), .008, 2)
    for i, dx in enumerate((-.13, .08)): prism(f'v_eye{i}', [(a, b) for a, b in rrect(.1*s, .24*s, .05*s, 8)], .05, 'label', OTHER, (x+dx*s, y-.4, z+.56*s), .012, 2)
    for i in range(3): cyl(f'v_dot{i}', (x+(-.27+i*.06)*s, y-.41, z+.93*s), .034, .03, 'orange', OTHER, 0, 'y', 16)
    k = cyl('v_key', (x+.55, y+.62, z+1.1), .05, .7, 'brass', OTHER, .005, 'y', 16)
    for dz in (-.24, .24): r = torus('r', (x+.55, y+.98, z+1.1+dz), .2, .05, 'brass', [], 'y', 28, 10); join(k, r)

# ------------------------------------------------------------------------------------------------ the tower, from the top down

def dial(name, c, r, needle, face='cream'):
    """A round gauge facing the viewer. The needle is its own part, so the page can move it."""
    cyl(name, c, r, .12, face, axis='y', bevel=.02, seg=72); torus(name+'_rim', (c[0], c[1]-.05, c[2]), r, .05, 'brass', axis='y', N=64)
    for k in range(9):
        a = math.radians(210-30*k); q = r*.8; b = box(f'{name}_t{k}', (0, 0, 0), (.022 if k % 4 else .035, .012, r*.16), 'black', LABELS, 0); b.data.transform(Matrix.Translation((c[0]+q*math.cos(a), c[1]-.066, c[2]+q*math.sin(a)))@Matrix.Rotation(-(a-math.pi/2), 4, 'Y')@Matrix.Translation((0, 0, -r*.08)))
    n = prism(needle, [(-.028, -r*.16), (.028, -r*.16), (.008, r*.7), (-.008, r*.7)], .03, 'wine', OTHER, (c[0], c[1]-.1, c[2]), .004, 1); join(n, cyl('nub', (c[0], c[1]-.12, c[2]), .06, .05, 'brass', [], .01, 'y', 24), True)

def wire(name, pts, t=.022, mat='steel'):
    """A bent rod a signal runs along. No ball rolls on it, but the page knows its shape."""
    P = smooth_path(pts); RAILS[name] = P; tube(name+'_rod', P, t, mat, STEEL, 8); return P

def handset(name, c, turn, s=1.):
    o = prism(name, rrect(.56*s, 1.12*s, .09*s), .07, 'black', OTHER, c, .02, 2); o.rotation_euler = (0, 0, turn); return o

SPOT = {}   # places the page needs to know about
def build():
    HL, HR = 2.75, -2.75
    # --- the phones
    z = Z['phone']; floor('phone', 'cream', 'butter', None, 0, [(HL, LANE)])
    for tag, x, turn in (('a', -1.75, .16), ('b', 1.55, -.14)):
        plate(f'foot_{tag}', (x, .45, z+.12), (2.5, 1.5, .12), .3, 'wine' if tag == 'a' else 'green', .04); st = box(f'stand_{tag}', (x, .45, z+.12), (1.5, .62, .2), 'cream', bevel=.05); st.rotation_euler = (0, 0, turn)
        o = prism(f'proxy_{tag}', rrect(2.0, 4.3, .3), .22, 'black', PROXY, (x, .45, z+2.42), .05, 3); o.rotation_euler = (0, 0, turn)
    rail('deck', [(-1.0, -1.12, z+.95), (-.3, -1.35, z+.82), (.7, -1.4, z+.72), (1.7, -1.25, z+.62), (2.3, -1.02, z+.55), (2.62, LANE, z+.5)], posts=((.08, z), (.62, z)))

    # --- edge and authentication: a lock with three pins, open to the front so you can see it work
    z = Z['door']; back = floor('door', 'cream', 'wine', 'butter', H['door'], [(HR, LANE)], 0, 'green'); niche(back, 'door', 'arch', .35, 1.5, z+1.52, 3.3, 2.7, .34)
    cyl('vault', (.35, 1.74, z+1.42), 1.12, .16, 'slate', axis='y', bevel=.05, seg=96); torus('vault_r', (.35, 1.64, z+1.42), 1.0, .05, 'brass', axis='y', N=80); torus('vault_r2', (.35, 1.62, z+1.42), .42, .04, 'brass', axis='y', N=48)      # the safe behind it all
    vw = cyl('vaultw', (.35, 1.6, z+1.42), .13, .1, 'brass', OTHER, .02, 'y', 24)       # its wheel is its own part: it turns when somebody's let in
    for k in range(5): a = math.tau*k/5+.3; join(vw, tube('q', [Vector((.35+.1*math.cos(a), 1.6, z+1.42+.1*math.sin(a))), Vector((.35+.6*math.cos(a), 1.6, z+1.42+.6*math.sin(a)))], .035, 'brass', [], 10)); join(vw, sphere('q', (.35+.62*math.cos(a), 1.6, z+1.42+.62*math.sin(a)), .07, 'brass', [], 16))
    for k in range(16): a = math.tau*k/16; cyl(f'vault_n{k}', (.35+.84*math.cos(a), 1.645, z+1.42+.84*math.sin(a)), .035, .05, 'brass', STEEL, .008, 'y', 12)
    plant('pl_door', -2.42, 1.0, z, 1.15, 'pink', seed=3); plant('pl_door2', 2.42, 1.0, z, .95, 'sky', seed=5)
    pz = z+1.55; box('sill', (0, -.95, z), (4.5, .95, .62), 'green', bevel=.08); box('sill2', (0, -.78, z+.62), (4.2, .5, .34), 'cream', bevel=.05)
    rail('door', [(HL, LANE, pz+.32), (2.2, LANE, pz+.2), (1.3, LANE, pz+.12), (0, LANE, pz), (-1.3, LANE, pz-.12), (-2.2, LANE, pz-.22), (HR+.12, LANE, pz-.34)], posts=((.13, z), (.88, z)))
    bx = box('beam', (0, LANE, z+2.28), (4.4, .82, .62), 'green', bevel=.12, seg=4); cut(bx, [raw_cyl((x, LANE, z+2.6), .16, 2, 'z', 32) for x in (1.3, 0, -1.3)])
    for x in (-1.75, 1.75): box(f'beam_leg{x}', (x, .3, z), (.5, .5, 2.9), 'wine', bevel=.08); box(f'beam_arm{x}', (x, -.2, z+2.35), (.5, 1.4, .48), 'wine', bevel=.08)
    for i, x in enumerate((1.3, 0, -1.3)):
        torus(f'pin_ring{i}', (x, LANE, z+2.28), .17, .04, 'brass')
        p = cyl(f'pin{i}', (x, LANE, pz-.12*(1-i)*-1-.02), .105, 1.75, 'steel', OTHER, .03, 'z', 32); k = lathe('knob', (x, LANE, p.location.z+1.62), [(.0, 0), (.14, .0), (.2, .07), (.2, .16), (.12, .24), (0, .26)], 'orange', []); join(p, k, True)
        cyl(f'lamp_pin{i}', (x, LANE-.43, z+2.47), .075, .07, 'lamp', OTHER, .02, 'y', 24); torus(f'pin_bez{i}', (x, LANE-.42, z+2.47), .1, .025, 'brass', axis='y')
        label(('Signature', 'Expiry', 'Session')[i], (x, LANE-.414, z+2.71), .16)
        cyl(f'pin_foot{i}', (x, -.78, z+.96), .19, .12, 'brass', STEEL, .03, seg=32)

    # --- the API: a turntable stamps every request with its number, and a repeat goes back up with its first answer
    z = Z['api']; back = floor('api', 'cream', 'sky', 'mint', H['api'], [(HR, LANE)], 0, 'wine'); niche(back, 'api', 'box', 0, 1.5, z+1.64, 5.3, 2.6, .34, .16); cx, cy, tr, zt = .3, -.35, .95, z+1.45
    cyl('table_foot', (cx, cy, z), .62, .16, 'wine', bevel=.05, seg=72); cyl('table_post', (cx, cy, z+.16), .3, 1.06, 'butter', bevel=.03); torus('table_ring', (cx, cy, z+1.18), .34, .05, 'brass')
    tb = cyl('table', (cx, cy, zt-.2), tr+.38, .2, 'cream', MOVERS, .05, 'z', 128); cut(tb, [raw_cyl((cx+tr*math.cos(a), cy+tr*math.sin(a), zt), .2, .14, 'z', 32) for a in (0, math.pi/2, math.pi, math.pi*1.5)]); finish(tb, .01, 1, 50)
    join(tb, cyl('cap', (cx, cy, zt), .3, .09, 'wine', [], .03, 'z', 48), True)
    for k in range(24): a = math.tau*(k+.5)/24; join(tb, cyl('tick', (cx+(tr+.27)*math.cos(a), cy+(tr+.27)*math.sin(a), zt-.01), .028, .03, 'brass', [], 0, 'z', 10), True)
    rail('ain', [(HR, LANE, z+2.42), (-2.3, LANE, z+2.27), (-1.8, -.85, z+2.1), (-1.25, -.52, z+1.84), (cx-tr-.16, cy-.02, zt+.24)], posts=((.36, z),))
    rail('aout', [(cx+tr+.12, cy-.25, z+.98), (1.42, -.95, z+.9), (.9, -1.38, z+.82), (0, -1.46, z+.72), (-1.2, -1.3, z+.6), (-2.1, -1.05, z+.49), (HR+.1, LANE, z+.42)], posts=((.4, z), (.82, z)))
    box('stamp_arm', (cx, -1.1, z+2.66), (.5, .9, .58), 'wine', bevel=.09, seg=4); torus('stamp_ring', (cx, cy-tr, z+2.66), .16, .04, 'brass')
    s = cyl('stamp', (cx, cy-tr, z+2.22), .1, .95, 'steel', OTHER, .01, 'z', 32); join(s, lathe('pad', (cx, cy-tr, z+2.22), [(0, 0), (.2, 0), (.24, .05), (.24, .14), (.12, .22), (0, .22)], 'wine', []), True)
    tube('glass_ret', [Vector((2.3, .35, z+1.2+(H['api']-1.24)*q/12)) for q in range(13)], .3, 'glass', OTHER, 32, False); torus('ret_a', (2.3, .35, z+1.24), .31, .045, 'brass'); torus('ret_b', (2.3, .35, z+H['api']-.12), .31, .045, 'brass'); cyl('ret_foot', (2.3, .35, z), .4, 1.18, 'pink', bevel=.06)
    label('Repeats', (2.3, -.062, z+.72), .14, ink=True); SPOT['table'] = (cx, cy, zt+.13, tr); SPOT['ret'] = (2.3, .35, z+1.5); SPOT['stampface'] = (cx, -1.562, z+2.86)

    # --- the press that seals every message
    z = Z['seal']; bz = z+1.62; back = floor('seal', 'cream', 'butter', 'sky', H['seal'], [(HL, LANE)], 0, 'pink'); niche(back, 'seal', 'arch', .35, 1.5, z+1.62, 2.1, 2.9, .34); plant('pl_seal', 2.36, .95, z, .9, 'butter', seed=8)
    rail('sin', [(HR, LANE, bz+.95), (-2.3, LANE, bz+.78), (-1.6, LANE, bz+.6), (-.95, LANE, bz+.46), (-.42, LANE, bz+.38)], posts=((.3, z),))
    rail('sout', [(.36, LANE, bz+.36), (.95, LANE, bz+.26), (1.7, LANE, bz+.06), (2.3, LANE, bz-.12), (HL-.1, LANE, bz-.24)], r=RS, posts=((.55, z),))
    lathe('anvil', (0, LANE, z), [(.95, 0), (.95, .16), (.62, .24), (.5, .5), (.5, .95), (.62, 1.18), (.66, 1.3), (.66, bz-z-.02), (.60, bz-z+.0), (.33, bz-z+.0), (.33, bz-z-.4), (.0, bz-z-.4)], 'wine', SET)
    torus('anvil_ring', (0, LANE, bz-.12), .665, .035, 'brass'); torus('anvil_ring2', (0, LANE, z+.62), .51, .035, 'brass')
    for x in (-1.05, 1.05): cyl(f'press_col{x}', (x, .1, z), .2, 3.3, 'steel', STEEL, .02, seg=32); cyl(f'press_nut{x}', (x, .1, z+2.0), .32, .14, 'brass', STEEL, .03, seg=6); cyl(f'press_shoe{x}', (x, .1, z), .34, .18, 'wine', bevel=.04)
    box('press_head', (0, -.5, z+2.42), (2.7, 2.2, .98), 'wine', bevel=.16, seg=5); label('AES-256', (-.55, -1.607, z+2.92), .3)
    torus('ram_ring', (0, LANE, z+2.42), .3, .06, 'brass')
    ram = cyl('ram', (0, LANE, bz+.3), .19, 1.3, 'steel', OTHER, .01, 'z', 40)   # origin: where it touches the shell
    cup = lathe('cup', (0, LANE, bz+.3), [(.0, -.24), (.2, -.24)]+[(.2+.12*math.sin(a), -.12-.12*math.cos(a)) for a in (math.pi/2*i/8 for i in range(1, 9))]+[(.32, .04)]+[(.2+.12*math.cos(a), .04+.16*math.sin(a)) for a in (math.pi/2*i/8 for i in range(1, 9))]+[(.0, .2)], 'brass', []); join(ram, cup, True)
    gear('gear0', (.72, -1.7, z+2.92), .34, 14, .12, 'brass', OTHER); gear('gear1', (1.19, -1.7, z+2.62), .24, 9, .12, 'steel', OTHER)
    for r in range(3):       # a key for every person
        for c in range(6):
            x, kz = -2.55+c*.28 if c < 3 else 1.7+(c-3)*.32, z+2.7-r*.66; torus(f'key{r}{c}', (x, 1.42, kz), .075, .024, 'brass', axis='y', N=20, M=8); cyl(f'key_s{r}{c}', (x, 1.42, kz-.36), .022, .3, 'brass', STEEL, 0, seg=10)
            for q in (0, .07): box(f'key_t{r}{c}{q}', (x+.045, 1.42, kz-.35+q+.01*((r*c) % 3)), (.08, .03, .035), 'brass', STEEL, 0)
            cyl(f'peg{r}{c}', (x, 1.45, kz+.06), .02, .16, 'steel', STEEL, 0, 'y', 10)

    # --- the agent: V, its tools on a rack, two models, a scripted fallback and the budget fuse
    z = Z['v']; back = floor('v', 'cream', 'sky', 'pink', H['v'], [(HL, LANE)], 0, 'wine'); niche(back, 'v', 'round', -1.35, 1.5, z+1.62, 2.5, 2.5, .34)
    for i, x in enumerate((.72, 2.0)):       # shelves, with a few things a planner would keep
        niche(back, f'vs{i}', 'arch', x, 1.5, z+1.62, 1.06, 2.3, .34)
        for j, zz in enumerate((1.02, 1.72)): box(f'vsh{i}{j}', (x, 1.67, z+zz), (1.04, .3, .05), 'cream', bevel=.012, seg=2)
        q = random.Random(i+4)
        for j, zz in enumerate((1.07, 1.77)):
            bx = x-.4
            while bx < x+.18: bw = .06+q.random()*.05; bh = .3+q.random()*.16; box(f'bk{i}{j}{bx:.2f}', (bx+bw/2, 1.66, z+zz), (bw, .2, bh), q.choice(['wine', 'butter', 'green', 'sky', 'orange', 'cream', 'slate']), bevel=.008, seg=1); bx += bw+.008
            (sphere(f'orb{i}{j}', (x+.33, 1.64, z+zz+.11), .11, 'brass', STEEL, 20) if (i+j) % 2 else plant(f'vp{i}{j}', x+.32, 1.64, z+zz, .42, 'orange', 7, i+j))
    cyl('stage0', (-1.95, -.6, z), 1.15, .22, 'wine', bevel=.05, seg=96); cyl('stage1', (-1.95, -.6, z+.22), .95, .14, 'butter', bevel=.04, seg=96); v_body(-1.95, -.55, z+.36)
    box('bench', (1.0, -.1, z), (2.6, 1.1, .92), 'black', bevel=.09)
    for i, x in enumerate((.15, 1.0, 1.85)):
        lathe(f'valve_base{i}', (x, -.15, z+.92), [(.36, 0), (.38, .05), (.38, .16), (.31, .22), (.0, .22)], 'cream', SET); torus(f'valve_ring{i}', (x, -.15, z+1.1), .33, .035, 'brass')
        lathe(f'glass_valve{i}', (x, -.15, z+1.12), [(.27, 0), (.31, .12), (.33, .5), (.31, .95), (.2, 1.18), (.07, 1.27), (.05, 1.36), (.0, 1.38)], 'glass', OTHER, 40)
        cyl(f'plate{i}', (x, -.15, z+1.28), .17, .62, 'steel', STEEL, .01, seg=20); cyl(f'mica{i}', (x, -.15, z+1.94), .24, .025, 'cream', bevel=0, seg=32)
        tube(f'lamp_valve{i}', [Vector((x+.225*math.cos(a/7*math.tau), -.15+.225*math.sin(a/7*math.tau), z+1.32+a*.0125)) for a in range(43)], .022, 'lamp', OTHER, 6)
        label(('Model A', 'Model B', 'Scripted')[i], (x, -.655, z+.76), .15)
    box('fuse_base', (1.0, -1.35, z), (2.3, .55, .22), 'cream', bevel=.05); label('$3 a day', (1.0, -1.63, z+.1), .12, ink=True)
    for x in (.2, 1.8): cyl(f'fuse_cap{x}', (x, -1.35, z+.44), .19, .34, 'brass', STEEL, .03, 'x', 32); box(f'fuse_clip{x}', (x, -1.35, z+.2), (.12, .34, .14), 'brass', STEEL, .02)
    cyl('glass_fuse', (1.0, -1.35, z+.44), .155, 1.4, 'glass', OTHER, .0, 'x', 32); tube('lamp_fuse', smooth_path([(.32, -1.35, z+.44), (.6, -1.35, z+.5), (.8, -1.35, z+.4), (1.0, -1.35, z+.5), (1.2, -1.35, z+.4), (1.4, -1.35, z+.5), (1.68, -1.35, z+.44)], .04), .018, 'lamp', OTHER, 8)
    for i, x in enumerate((.15, 1.0, 1.85)): RAILS[f'c{i}'] = smooth_path([(-1.95, .3, z+.3), (-1.3+i*.2, .8, z+.12+i*.05), (-.3+i*.3, .85, z+.14+i*.05), (x, .6, z+.2), (x, .42, z+.8)], .06); tube(f'cable{i}', RAILS[f'c{i}'], .05, 'steel', STEEL, 10)
    tube('rack', [Vector((-2.76, 1.3, z+2.86)), Vector((-.35, 1.3, z+2.86))], .04, 'steel', STEEL, 10)   # the tools it may pick up
    for i, x in enumerate((-2.72, -2.2, -1.68, -1.16, -.64)):
        t = cyl(f'tool{i}', (x, 1.25, z+2.8), .03, .5, 'steel', OTHER, 0, 'z', 12); t.data.transform(Matrix.Translation((0, 0, -.5))); hd = (('box', 'pink'), ('ring', 'brass'), ('box', 'sky'), ('ball', 'butter'), ('box', 'orange'))[i]; at = (x, 1.25, z+2.2)
        h = box('h', (at[0], at[1], at[2]-.1), (.3, .12, .2), hd[1], [], .03) if hd[0] == 'box' else torus('h', at, .12, .04, hd[1], [], 'y', 24, 8) if hd[0] == 'ring' else sphere('h', at, .13, hd[1], [], 20); join(t, h, True)

    # --- evals: test cards run past a lens, a gauge scores each one, and a false claim drops into the tray
    z = Z['evals']; back = floor('evals', 'cream', 'green', 'butter', H['evals'], [(HL, LANE)], 0, 'sky'); niche(back, 'evals', 'round', .85, 1.5, z+1.95, 2.24, 2.24, .3); niche(back, 'evals2', 'arch', -1.35, 1.5, z+1.6, 1.7, 2.5, .34); plant('pl_ev', 2.4, 1.0, z, 1.1, 'wine', seed=11); plant('pl_ev2', -1.35, 1.6, z+.36, .8, 'cream', seed=12)
    box('ebelt', (-.55, -.6, z+.5), (5.1, .62, .16), 'black', bevel=.07); box('ebelt_base', (-.55, -.6, z), (4.7, .44, .5), 'pink', bevel=.06)
    for k in range(11): cyl(f'eroll{k}', (-2.95+k*.48, -.6, z+.58), .06, .66, 'steel', STEEL, .01, 'y', 16)
    lx = -1.15; torus('lens_rim', (lx, -1.42, z+1.32), .62, .07, 'brass', axis='y', N=72, M=14); o = cyl('glass_lens', (lx, -1.42, z+1.32), .58, .06, 'glass', OTHER, .02, 'y', 64)
    cyl('lens_foot', (lx, -1.42, z), .34, .12, 'wine', bevel=.04); cyl('lens_stem', (lx, -1.42, z+.12), .05, .56, 'brass', STEEL, 0, seg=20)
    dial('dial', (.85, 1.36, z+1.95), .86, 'needle'); label('Score', (.85, 1.29, z+1.55), .17, ink=True)
    tr = box('badtray', (.75, -1.62, z), (1.5, .8, .42), 'wine', bevel=.06); cut(tr, [raw_box((.75, -1.62, z+.4), (1.3, .6, .56))]); label('False claims', (.75, -2.024, z+.22), .15)
    box('goodrack', (2.0, -.15, z), (.72, .9, .34), 'green', bevel=.06); cyl('lamp_eval', (lx, -1.0, z+2.55), .1, .1, 'lamp', OTHER, .02, 'z', 24); tube('lamp_arm', smooth_path([(lx, 1.45, z+2.9), (lx, .4, z+2.98), (lx, -.7, z+2.9), (lx, -1.0, z+2.66)], .06), .035, 'steel', STEEL, 10)
    SPOT['lens'] = (lx, -1.42, z+1.32); SPOT['belt'] = (-.6, z+.66)

    # --- queues and workers: three queues, a sandboxed worker for photos, and a tray for what can't be delivered
    z = Z['queue']; back = floor('queue', 'cream', 'pink', 'green', H['queue'], [(HL, LANE)], 0, 'butter'); niche(back, 'queue', 'box', -1.0, 1.5, z+1.86, 2.9, 2.8, .34, .2); niche(back, 'queue2', 'box', 1.62, 1.5, z+1.86, 1.9, 2.8, .34, .2)
    box('belt', (-1.2, -.75, z+.42), (4.3, .7, .16), 'black', bevel=.07); box('belt_base', (-1.2, -.75, z), (3.9, .5, .42), 'butter', bevel=.06)
    for k in range(9): cyl(f'roll{k}', (-3.2+k*.5, -.75, z+.5), .06, .74, 'steel', STEEL, .01, 'y', 16)
    cx = -1.1
    for x in (cx-.98, cx+.98):
        for y in (-1.5, .1): cyl(f'room{x}{y}', (x, y, z), .07, 2.56, 'brass', STEEL, .01, seg=20)
    plate('room_top', (cx, -.7, z+2.72), (2.3, 1.9, .2), .22, 'butter', .05); plate('room_base', (cx, -.7, z+.1), (2.3, 1.9, .1), .22, 'butter', .03)
    box('glass_room', (cx, -.7, z+.12), (1.86, 1.52, 2.38), 'glass', OTHER, .03); label('Sandboxed worker', (cx, -1.655, z+2.62), .12, ink=True)
    box('lamp_scan', (cx, -.98, z+.66), (.05, .05, 1.7), 'lamp', OTHER, .012); tube('scan_bar', [Vector((cx-.9, -.98, z+2.42)), Vector((cx+.9, -.98, z+2.42))], .03, 'steel', STEEL, 10)
    for i, (x, h) in enumerate(((.82, .34), (1.62, .72), (2.16, 1.05))): box(f'step{i}', (x, .35, z), ((.98, .6, .42)[i], .7, h), ('pink', 'butter', 'cream')[i], bevel=.05)
    box('tray', (-1.1, -1.82, z), (1.1, .46, .16), 'wine', bevel=.04); SPOT['queues'] = []
    for i, x in enumerate((.55, 1.25, 1.95)):   # what's waiting, first in at the bottom
        tube(f'glass_q{i}', [Vector((x, .95, z+1.72+1.72*q/10)) for q in range(11)], .25, 'glass', OTHER, 32, False); torus(f'q_a{i}', (x, .95, z+1.74), .26, .045, 'brass'); torus(f'q_b{i}', (x, .95, z+3.42), .26, .045, 'brass'); cyl(f'q_cap{i}', (x, .95, z+1.6), .22, .1, 'wine', bevel=.02, seg=32); SPOT['queues'].append((x, .95, z+1.98))
    dl = box('dead', (1.35, -1.62, z), (1.5, .8, .46), 'wine', bevel=.06); cut(dl, [raw_box((1.35, -1.62, z+.42), (1.3, .6, .56))]); label('Dead letters', (1.35, -2.024, z+.24), .15); SPOT['dead'] = (1.35, -1.62, z+.3)

    # --- the database: a wheel of numbered pockets, with a gate that checks whose row it is
    z = Z['db']; back = floor('db', 'cream', 'green', 'wine', H['db'], [], 0, 'sky'); niche(back, 'db', 'round', .4, 1.5, z+2.5, 4.62, 4.62, .34); plant('pl_db', 2.42, .95, z, 1.2, 'cream', seed=14); wx, wy, wz = -.7, -.35, z+2.5; rr = 2.02
    box('cradle_back', (wx, .75, z), (2.6, .7, 2.3), 'sky', bevel=.1); cyl('axle', (wx, .3, wz), .5, .9, 'butter', axis='y', bevel=.05)
    cr = box('cradle', (wx, -.35, z), (4.7, 1.2, 1.15), 'sky', bevel=.12, seg=4); cut(cr, [raw_cyl((wx, -.35, wz), rr+.14, 3, 'y', 128)])
    gear('wheel', (wx, wy+.14, wz), rr+.08, 60, .2, 'brass', OTHER, False, 0, .11)
    disc = cyl('disc', (wx, wy-.1, wz), rr-.06, .42, 'cream', MOVERS, .05, 'y', 128); holes = []
    for rad, count, off in ((1.62, 14, math.pi/2), (.98, 8, math.pi/2+.2)):
        for k in range(count): a = off-math.tau*k/count; holes.append((rad*math.cos(a), rad*math.sin(a)))
    tools = [raw_cyl((wx+x, wy-.31, wz+y), .3, .5, 'y', 32) for x, y in holes]
    for t in tools[1:]: join(tools[0], t)
    cut(disc, tools[:1]); finish(disc, .018, 1, 50); join(disc, cyl('hub', (wx, wy-.36, wz), .36, .16, 'butter', [], .04, 'y', 48), True); join(disc, cyl('hub2', (wx, wy-.46, wz), .14, .1, 'wine', [], .02, 'y', 32), True)
    RAILS['_holes'] = holes; RAILS['_wheel'] = (wx, wy-.36, wz)
    gear('pinion', (wx+rr+.36, wy+.14, wz-1.0), .52, 13, .2, 'steel', OTHER, True, 0, .11); box('pinion_post', (wx+rr+.36, .35, z), (.5, .5, 2.0), 'butter', bevel=.07)
    a0 = holes[1]; rail('din', [(HL+.05, LANE, z+4.95), (2.45, LANE, z+4.72), (1.9, LANE, z+4.52), (1.2, LANE-.02, z+4.4), (wx+a0[0]+.55, LANE-.03, wz+a0[1]+.36)], r=RS, posts=())
    tube('din_hang', [Vector((1.75, LANE, z+4.94)), Vector((1.75, LANE, z+4.62))], .045, 'steel', STEEL, 12)
    box('rls_post', (1.62, -.2, z+3.2), (.22, .22, 1.1), 'butter', bevel=.04); tube('rls_hang', [Vector((1.62, -.2, z+4.2)), Vector((1.62, -.2, z+4.94))], .05, 'steel', STEEL, 12)
    g = box('rls', (1.62, -.2, z+4.12), (.09, 1.05, .16), 'pink', OTHER, .03); g.data.transform(Matrix.Translation((0, -.52, 0))); join(g, cyl('rk', (1.62, -.2, z+4.2), .13, .3, 'brass', [], .02, 'x', 24), True)
    sh = box('shred', (2.45, -1.15, z), (1.3, 1.0, .85), 'black', bevel=.1); cut(sh, [raw_box((2.45, -1.15, z+.8), (.9, .6, .6))]); label('Erased', (2.45, -1.654, z+.36), .19)
    for i, dy in enumerate((-.17, .17)):
        r = cyl(f'shred{i}', (2.45, -1.15+dy, z+.68), .15, .86, 'steel', OTHER, .02, 'x', 20)
        for k in range(7): b = box('t', (0, 0, 0), (.05, .06, .07), 'steel', [], 0); b.data.transform(Matrix.Translation((2.09+k*.12, -1.15+dy, z+.68))@Matrix.Rotation(k*1.1, 4, 'X')@Matrix.Translation((0, 0, .13))); join(r, b)
    box('pgplate', (wx, -1.2, z), (2.7, .42, .5), 'cream', bevel=.06); inlay_ = tube('pgline', [Vector((wx-1.2, -1.418, z+.09)), Vector((wx+1.2, -1.418, z+.09))], .018, 'brass', STEEL, 6); label('PostgreSQL', (wx, -1.414, z+.28), .27, ink=True)

    # --- real time: Postgres calls out, the bell rings, and every open connection hears it
    y0 = Z['live']; z = y0; back = floor('live', 'cream', 'butter', 'sky', H['live'], [(HL, LANE)], 0, 'pink'); LX = -.5; niche(back, 'live', 'round', -.15, 1.5, z+1.74, 3.1, 3.1, .34); torus('live_ring', (-.15, 1.82, z+1.74), 1.0, .025, 'brass', axis='y', N=72); torus('live_ring2', (-.15, 1.82, z+1.74), .5, .025, 'brass', axis='y', N=48); plant('pl_live', -2.45, 1.02, z, 1.1, 'orange', seed=17); hub = Vector((LX, -.35, z+3.2))
    torus('nsock', (1.75, 1.47, Z['db']+2.2), .13, .04, 'brass', axis='y', N=32); wire('notify', [(1.75, 1.46, Z['db']+2.2), (1.85, 1.1, Z['db']+2.24), (2.6, .75, Z['db']+2.5), (W/2+.1, .55, Z['db']+3.0), (W/2+.3, .5, Z['db']+4.4), (W/2+.3, .5, Z['queue']+2), (W/2+.3, .5, Z['seal']+2), (W/2+.3, .5, Z['api']+2), (W/2+.3, .5, Z['door']+2), (W/2+.3, .5, z+1.6), (W/2+.05, .4, z+2.8), (2.3, .1, z+3.22), (.9, -.2, z+3.28), tuple(hub)], .04, 'brass')
    for k in ('queue', 'seal', 'api', 'door', 'live'): box(f'ncl{k}', (W/2+.14, .5, Z[k]-.24), (.4, .16, .14), 'brass', STEEL, .02); torus('hub', hub, .2, .05, 'brass'); sphere('hub_ball', hub, .14, 'steel', STEEL, 24)
    lathe('bell', (LX, -.95, z+2.24), [(.5, 0), (.52, .03), (.5, .08), (.38, .26), (.32, .5), (.27, .68), (.12, .78), (.05, .8), (.05, .9), (0, .9)], 'brass', OTHER); sphere('clapper', (LX, -.95, z+2.22), .1, 'steel', OTHER, 16); tube('bell_hang', [Vector((LX, -.95, z+3.12)), Vector((LX, -.95, z+3.5))], .06, 'steel', STEEL, 12)
    SPOT['sockets'] = []
    for i in range(7):
        u = -2.46+i*.82; x = LX+u; k = abs(u)/2.46; y = .85-1.25*k*k; zc = z+1.52-.28*k; turn = u*.13
        st = cyl(f'stand{i}', (x, y+.05, z), .05, zc-z-.5, 'steel', OTHER, 0, seg=16); join(st, cyl(f'sfoot{i}', (x, y+.05, z), .26, .12, ('wine', 'butter')[i % 2], [], .03, seg=40), True); handset(f'sock{i}', (x, y, zc), turn)
        wire(f'w{i}', [tuple(hub), (LX+u*.35, -.35+(y+.35)*.3, z+3.24-.1*k), (LX+u*.8, y*.8-.05, z+2.9-.3*k), (x, y+.02, zc+.6)], .018); cyl(f'lamp_sock{i}', (x, y+.02, zc+.6), .05, .06, 'lamp', OTHER, .01, 'z', 16); SPOT['sockets'].append((x, y, zc, turn))

    # --- cloud: one host in a drawer, all of it written as code
    z = Z['cloud']; plate('cloud', (0, 0, z), (W, D, .3), .55, 'cream', .06, seg=4); inlay('cloud_line', W+.012, D+.012, .55, z-.255); pedestal('ped', 0, W, D, .55)
    bz = z; sb = box('case', (0, 0, bz), (W-.3, D-.3, H['cloud']), 'slate', bevel=.2, seg=5); cut(sb, [raw_box((-.35, -1.4, bz+.9), (5.0, 3.2, 1.0))]); inlay('case_l0', W-.29, D-.29, .2, bz+.16, .03); inlay('case_l1', W-.29, D-.29, .2, bz+H['cloud']-.16, .03)
    dr = box('drawer', (-.35, -2.75, bz+.44), (4.86, 3.1, .16), 'cream', MOVERS, .04)
    for q in (box('d', (-.35, -4.24, bz+.42), (5.06, .16, .86), 'butter', [], .06), *(box('d', (x, -2.75, bz+.44), (.12, 3.0, .5), 'cream', [], .03) for x in (-2.72, 2.02)), box('d', (-.35, -2.7, bz+.6), (4.3, 2.6, .08), 'green', [], .02)): join(dr, q, True)
    MOD = [('api', -1.55, -2.15, 1.3, 1.1, .5, 'sky'), ('caddy', -1.55, -3.42, 1.3, .9, .36, 'pink'), ('outbox', .0, -1.95, .9, .75, .34, 'butter'), ('reminders', 1.1, -1.95, .9, .75, .34, 'butter'), ('photos', .0, -3.55, .9, .75, .34, 'butter'), ('checks', 1.1, -3.55, .9, .75, .34, 'butter')]
    for n, x, y, w_, d_, h_, m in MOD: join(dr, box('m', (x, y, bz+.68), (w_, d_, h_), m, [], .06), True)
    join(dr, box('m', (.55, -2.75, bz+.68), (1.9, .5, .14), 'black', [], .03), True)
    kn = cyl('handle', (-.35, -4.5, bz+.72), .07, 1.3, 'brass', OTHER, .02, 'x', 20)
    for x in (-.85, .15): join(kn, cyl('q', (x, -4.4, bz+.72), .05, .24, 'brass', [], 0, 'y', 14))
    for n, x, y, w_, d_, h_, m in MOD: label(n, (x, y, bz+.68+h_+.004), .17 if len(n) > 7 else .2, (0, 0, 0), bucket=OTHER, depth=.006, ink=True).name = f'dl_{n}'
    label('Graviton', (.55, -2.75, bz+.825), .17, (0, 0, 0), bucket=OTHER, depth=.006).name = 'dl_chip'
    label('One server', (-.35, -4.326, bz+1.05), .21, bucket=OTHER, ink=True).name = 'dl_front'
    cyl('lamp_server', (2.75, -2.05, bz+2.1), .1, .08, 'lamp', OTHER, .02, 'y', 24); torus('server_bez', (2.75, -2.03, bz+2.1), .13, .03, 'brass', axis='y')
    for k in range(6): box(f'vent{k}', (2.45+k*.12, -2.02, bz+.6), (.055, .06, .9), 'black', bevel=.0)
    label('AWS', (-2.45, -2.004, bz+2.3), .56)
    for k in range(13): box(f'grille{k}', (-1.27+k*.265, -2.02, bz+1.95), (.09, .06, .7), 'black', bevel=0)
    for x in (-3.3, 3.3):
        for zz in (.35, 2.7): screw(x, -2.01, bz+zz, .07, x*zz)

    # --- the ground floor: a release gate, three gauges and their alarms
    z = Z['ship']; back = floor('ship', 'cream', 'butter', 'green', H['ship'], [], 0, 'butter'); niche(back, 'ship', 'box', -1.2, 1.5, z+1.98, 3.2, 1.5, .3, .74); niche(back, 'ship2', 'arch', 1.72, 1.5, z+1.6, 1.4, 2.5, .34); plant('pl_ship', 1.72, 1.62, z+.36, 1.1, 'butter', seed=21)
    box('sbelt', (0, -.95, z+.42), (6.1, .84, .16), 'black', bevel=.07); box('sbelt_base', (0, -.95, z), (5.7, .6, .42), 'sky', bevel=.06)
    for k in range(13): cyl(f'sroll{k}', (-2.9+k*.483, -.95, z+.5), .06, .88, 'steel', STEEL, .01, 'y', 16)
    for y in (-1.56, -.34): box(f'gate_post{y}', (.6, y, z), (.3, .18, 2.45), 'wine', bevel=.05)
    box('gate_head', (.6, -.95, z+2.4), (.5, 1.6, .3), 'wine', bevel=.08); box('gate_sign', (.6, -1.72, z+2.34), (1.9, .12, .44), 'cream', bevel=.05); label('Merge to main', (.6, -1.788, z+2.56), .2, ink=True)
    bl = box('blade', (.6, -.95, z+.62), (.1, 1.0, 1.2), 'butter', OTHER, .03)
    for k in range(3): join(bl, box('st', (.6, -.95, z+.78+k*.36), (.112, 1.004, .15), 'black', [], 0), True)
    cyl('lamp_gate', (.6, -1.72, z+2.8), .1, .12, 'lamp', OTHER, .02, 'z', 24)
    for i, (x, n) in enumerate(((-2.3, 'Actions'), (-1.25, 'Scanners'), (-.2, 'Reviewers'))): dial(f'g{i}', (x, 1.36, z+1.85), .46, f'gn{i}'); label(n, (x, 1.29, z+1.62), .125, ink=True); cyl(f'lamp_alarm{i}', (x, 1.4, z+2.62), .11, .14, 'lamp', OTHER, .03, 'y', 24); torus(f'alarm_bez{i}', (x, 1.38, z+2.62), .14, .03, 'brass', axis='y')

    # --- the clear tubes: down past the floors a message doesn't need, and back up to a friend
    for i, (a, b) in enumerate(((Z['live']+.02, Z['evals']-.47), (Z['evals']+.02, Z['v']-.47), (Z['v']+.02, Z['phone']-.47), (Z['queue']+.02, Z['seal']-.47))):
        tube(f'glass_drop{i}', [Vector((HL, LANE, a+(b-a)*q/12)) for q in range(13)], .36, 'glass', OTHER, 32, False)
        for q in (a+.12, b-.12): torus(f'drop_ring{i}{q}', (HL, LANE, q), .37, .045, 'brass')
    ux, uy, zt = W/2+.72, -.55, Z['phone']; lo = Z['live']
    push = smooth_path([(ux, uy, lo+.55)]+[(ux, uy, lo+.55+(zt+3.2-lo-.55)*q/6) for q in range(1, 7)]+[(ux-.25, uy+.15, zt+4.6), (ux-1.1, .2, zt+5.45), (ux-2.1, .42, zt+5.35), (ux-2.62, .45, zt+4.95)], .12)
    RAILS['push'] = push; tube('glass_push', push, .33, 'glass', OTHER, 28, False)
    lathe('launcher', (ux, uy, lo-.55), [(.42, 0), (.5, .08), (.5, .8), (.42, .9), (.42, 1.06), (.36, 1.1), (.0, 1.1)], 'wine', SET); box('launch_arm', (W/2+.1, uy, lo-.36), (1.1, .5, .26), 'wine', bevel=.05); torus('launch_ring', (ux, uy, lo+.5), .43, .05, 'brass')
    for k in ('evals', 'v', 'phone'): torus(f'clip{k}', (ux, uy, Z[k]-.15), .36, .05, 'brass'); box(f'arm{k}', (W/2+.12, uy, Z[k]-.22), (.5, .22, .14), 'brass', STEEL, .02)
    for i in range(int(len(push)*.915), len(push), 7): t = (push[min(i+1, len(push)-1)]-push[i-1]).normalized(); ring(f'tring{i}', push[i], t, .34, .035)
    for i, (k, t) in enumerate((('cloud', 'AWS'), ('ship', 'GitHub'), ('db', 'Database'), ('queue', 'Photos'), ('seal', 'Encryption'), ('api', 'API'), ('door', 'Sign-in'), ('live', 'People, live'), ('evals', 'V’s tests'), ('v', 'V, the planner'), ('phone', 'The app'))):
        label(t, (-W/2+.62, -D/2-.004, Z[k]-.13), .235, align='LEFT', ink=True); label(str(i+1), (W/2-.62, -D/2-.004, Z[k]-.13), .235, align='RIGHT', ink=True)
    for x in (-W/2+.4, W/2-.4):      # the terrace has a rail at the back
        lathe(f'fin{x}', (x, 1.72, Z['phone']), [(.13, 0), (.13, .06), (.05, .12), (.05, .86), (.1, .92), (.0, 1.02)], 'brass', STEEL, 24)
    for zz, t in ((.82, .034), (.2, .02)): tube(f'top{zz}', [Vector((-W/2+.4, 1.72, Z['phone']+zz)), Vector((W/2-.4, 1.72, Z['phone']+zz))], t, 'brass', STEEL, 10)
    for i, x in enumerate((-2.9, -.35, 2.95)): plant(f'pl_top{i}', x, 1.2, Z['phone'], 1.35-.2*(i == 1), ('pink', 'butter', 'sky')[i], 13, 30+i)
    for k in range(1, 20): cyl(f'topb{k}', (-W/2+.4+(W-.8)*k/20, 1.72, Z['phone']+.2), .017, .62, 'brass', STEEL, 0, seg=8)
    # its name on the roof, in letters on a frame behind the phones, like the one next door
    zr = Z['phone']; label('Asweare', (-.72, 1.32, zr+5.30), 1.28, depth=.11, bucket=OTHER).name = 'lamp_name'
    for x in (-2.95, 1.5): cyl(f'nm_post{x}', (x, 1.5, zr), .05, 5.78, 'brass', STEEL, .01, seg=16); tube(f'nm_prop{x}', [Vector((x, 1.5, zr+4.4)), Vector((x, 2.02, zr+.05))], .03, 'brass', STEEL, 8)
    for zz in (4.8, 5.74): tube(f'nm_bar{zz}', [Vector((-3.15, 1.5, zr+zz)), Vector((1.7, 1.5, zr+zz))], .034, 'brass', STEEL, 10)
    # the way in: clipped trees, and lights along the front
    for i, (x, y, s_, p) in enumerate(((-6.1, -2.5, 1.12, 'wine'), (6.35, -2.7, 1.0, 'butter'), (17.75, -2.0, .9, 'green'))): tree(f'tree{i}', x, y, GROUND, s_, p, 40+i)
    for i, (x, y) in enumerate(((-4.4, -5.0), (4.4, -5.0), (9.9, -4.0), (16.1, -4.0))): bollard(f'way{i}', x, y, GROUND)
    meno()
    # every floor's strips and globes are one part, so they cost one draw and go out together
    groups = {}
    for o in [o for o in OTHER if o.name.startswith(('lamp_led_', 'lamp_globe_'))]: n = o.name.split('_')[2]; n = 'way' if n.startswith('way') else 'v' if n.startswith('vs') else n[:2] if re.match('m[012]', n) else re.sub(r'-?[12]$', '', n); groups.setdefault(n, []).append(o)
    for n, obs in groups.items():
        for o in obs[1:]: OTHER.remove(o); join(obs[0], o)
        obs[0].name = f'lamp_glow_{n}'
    print('glow', sorted(groups))

MX, MP, MW, MD = 13.0, 3.5, 5.0, 3.5   # MENO's own building: where it stands, how far apart its floors are, how big they are
def meno():
    """The second building: one memory for every coding agent. Agents on top, the notes in the middle, on a level with GitHub because they
    live in the repo, and at the bottom each note is held up against the code it quotes."""
    zs = [.5+MP*i for i in range(4)]; pedestal('mped', MX, MW, MD, .5, ((.5, .22), (1.1, .34), (1.8, .5))); walls = ('butter', 'wine', 'mint')
    for i, t in enumerate(('Still true?', 'Notes in the repo', 'Any agent', 'One memory')):
        z = zs[i]; plate(f'm{i}', (MX, 0, z), (MW, MD, .28), .5, 'cream', .055, seg=4); inlay(f'm{i}_line', MW+.012, MD+.012, .5, z-.24, .028, MX); label(t, (MX-MW/2+.52, -MD/2-.004, z-.12), .21, align='LEFT', ink=True)
        if i: plate(f'm{i}t', (MX, 0, z-.28), (MW-.32, MD-.32, .13), .4, walls[i-1], .03)
        if i == 3: continue
        h = MP-.41; mb = box(f'm{i}w', (MX, 1.42, z), (MW-1.3, .52, h), walls[i], bevel=.03); plate(f'm{i}rug', (MX, 0, z+.014), (3.9, 2.2, .03), .18, ('slate', 'slate', 'green')[i], .008, seg=2); inlay(f'm{i}rugl', 3.9, 2.2, .18, z+.008, .02, MX)
        if i == 2: niche(mb, 'm2', 'round', MX+.2, 1.16, z+1.62, 2.4, 2.4, .32)
        if i == 0: niche(mb, 'm0', 'arch', MX+.15, 1.16, z+1.58, 2.9, 2.6, .32)
        box(f'm{i}sk', (MX, 1.13, z), (MW-1.5, .09, .18), 'cream', bevel=.03, seg=2); box(f'm{i}co', (MX, 1.12, z+h-.15), (MW-1.5, .12, .15), 'cream', bevel=.04, seg=2)
        for s in (-1, 1):
            x = MX+s*(MW/2-.36); fluted(f'm{i}c{s}', (MX+s*(MW/2-.42), 1.06, z), .25, h, 16); cyl(f'm{i}p{s}', (x, -1.4, z), .055, h, 'brass', STEEL, 0, seg=18); cyl(f'm{i}s{s}', (x, -1.4, z), .13, .09, 'cream', bevel=.02, seg=28); bracket(f'm{i}a{s}', x-s*.03, -1.4, z+h, .52, -s, .11); rail_side(f'm{i}', s, z, MW-.0+.08, 1.4, .72, MX)
        box(f'lamp_m{i}', (MX, -1.2, z+h-.06), (MW-1.8, .1, .05), 'lamp', OTHER, .02)
        for s in (-1, 1):       # the same corners the big rooms have: sides that come forward, and a lamp at the end of each
            box(f'm{i}wing{s}', (MX+s*1.93, .72, z), (.13, .92, h), walls[i], bevel=.018, seg=2); box(f'm{i}pil{s}', (MX+s*1.93, .27, z), (.22, .17, h), 'cream', bevel=.03, seg=2)
            cyl(f'm{i}arm{s}', (MX+s*1.93, .12, z+h*.68), .02, .17, 'brass', STEEL, 0, 'y', 10); lathe(f'm{i}cup{s}', (MX+s*1.93, .03, z+h*.68-.13), [(.0, 0), (.05, .01), (.078, .05), (.045, .07)], 'brass', STEEL, 24); sphere(f'lamp_globe_m{i}{s}', (MX+s*1.93, .03, z+h*.68), .098, 'led', OTHER, 24)
    for i, (x, y, dr, c) in enumerate(((-1.35, -.35, .5, 'green'), (0, -.75, .38, 'butter'), (1.35, -.35, .5, 'pink'))): pendant(f'm2p{i}', MX+x, y, zs[2]+MP-.41, dr, c)
    plant('pl_m2', MX-1.42, .82, zs[2], .95, 'butter', seed=51); plant('pl_m2b', MX+1.5, .82, zs[2], 1.1, 'wine', seed=52)
    z = zs[2]; SPOT['agents'] = []; hub = Vector((MX, .35, z+.62)); cyl('mhub0', (MX, .35, z), .4, .16, 'wine', bevel=.04, seg=48); cyl('mhub1', (MX, .35, z+.16), .1, .36, 'brass', STEEL, .02, seg=24); sphere('mhub2', hub, .2, 'brass', STEEL, 28); SPOT['hub'] = tuple(hub)
    for i, (x, y, t) in enumerate(((-1.45, -.45, .22), (0, -.95, 0), (1.45, -.45, -.22))):     # three agents at three desks
        y0 = y; box(f'desk{i}', (MX+x, y0, z), (1.12, .62, .74), ('green', 'butter', 'pink')[i], bevel=.06).rotation_euler = (0, 0, t); box(f'dtop{i}', (MX+x, y0, z+.74), (1.22, .72, .08), 'cream', bevel=.03).rotation_euler = (0, 0, t)
        o = prism(f'agent{i}', rrect(1.06, .8, .12), .12, 'cream', OTHER, (MX+x, y0, z+1.42), .03, 3); o.rotation_euler = (0, 0, t); st = cyl(f'stem{i}', (MX+x, y0+.04, z+.82), .05, .24, 'brass', STEEL, 0, seg=16); SPOT['agents'].append((MX+x, y0, z+1.42, t))
        cyl(f'lamp_mcp{i}', (MX+x+.44*math.cos(t), y0-.33+.44*math.sin(t), z+.62), .045, .05, 'lamp', OTHER, .01, 'y', 16); wire(f'mw{i}', [(MX+x, y0+.12, z+.9), (MX+x*.8, y0+.45, z+.94), (MX+x*.35, .3, z+.86), tuple(hub)], .022)
    z = zs[1]; box('cab', (MX, .55, z), (3.5, .9, 2.62), 'cream', bevel=.07); SPOT['slots'] = []          # pigeonholes: one note, one file
    cb = bpy.data.objects['cab']; C, R_ = 5, 3; tools = [raw_box((MX-1.36+c*.68, .1, z+.42+r*.76), (.56, .9, .56)) for c in range(C) for r in range(R_)]
    for t in tools[1:]: join(tools[0], t)
    cut(cb, tools[:1]); finish(cb, .012, 1, 50)
    for r in range(R_):
        for c in range(C): SPOT['slots'].append((MX-1.36+c*.68, .02, z+.42+r*.76))
    tube('cabl', [Vector((MX-1.7, .09, z+2.52)), Vector((MX+1.7, .09, z+2.52))], .02, 'brass', STEEL, 6); label('.meno/memory', (MX, .086, z+2.37), .15, ink=True)     # above the holes, not across them
    # a strip of light under every shelf, a ladder that rolls along the front of it, and what didn't fit on top
    for r in range(R_): tube(f'lamp_led_m1{r}', [Vector((MX-1.62, .5, z+.42+r*.76+.255)), Vector((MX+1.62, .5, z+.42+r*.76+.255))], .016, 'led', OTHER, 6, False)
    for r in range(R_):
        for c in range(C): box(f'tag{r}{c}', (MX-1.36+c*.68, .092, z+.42+r*.76-.36), (.24, .02, .07), 'brass', STEEL, .006, seg=1)
    L0, L1 = Vector((0, -.86, z+.05)), Vector((0, .06, z+2.66)); off = lambda s: Vector((MX+s*.2, 0, 0)); ld = tube('ladder', [L0+off(-1), L1+off(-1)], .034, 'brass', OTHER, 10); join(ld, tube('q', [L0+off(1), L1+off(1)], .034, 'brass', [], 10))
    for k in range(8): p = L0.lerp(L1, (k+.7)/8.4); join(ld, tube('q', [p+off(-1), p+off(1)], .022, 'brass', [], 8))
    for s in (-1, 1): join(ld, torus('q', L0+off(s)+Vector((0, 0, .02)), .055, .028, 'brass', [], 'x', 20, 8)); join(ld, sphere('q', L1+off(s), .05, 'brass', [], 14))
    q = random.Random(9); bx = MX-1.5
    while bx < MX-.55: w = .07+q.random()*.06; box(f'mbk{bx:.2f}', (bx+w/2, .55, z+2.62), (w, .4, .26+q.random()*.13), q.choice(['wine', 'green', 'sky', 'orange', 'slate', 'butter']), bevel=.01, seg=1); bx += w+.008
    for k in range(3): box(f'mpile{k}', (MX+.75, .5, z+2.62+k*.09), (.62-.06*k, .42, .085), ('green', 'pink', 'butter')[k], bevel=.012, seg=1).rotation_euler = (0, 0, .12*(k-1))
    sphere('mglobe', (MX+1.4, .5, z+2.62+.17), .17, 'brass', STEEL, 24)
    z = zs[0]
    for i, (x, zz, c) in enumerate(((-.82, 2.02, 'cream'), (-.42, 2.42, 'pink'), (.12, 2.5, 'cream'), (.66, 2.4, 'mint'), (1.06, 2.0, 'cream'), (-.4, 1.86, 'butter'), (.68, 1.84, 'sky'))): box(f'old{i}', (MX+x, 1.455, z+zz-.17), (.34, .025, .34), c, bevel=.008, rot=(0, .09*((i*7) % 5-2)/2, 0), seg=1); sphere(f'oldp{i}', (MX+x, 1.43, z+zz+.11), .024, 'brass', STEEL, 10)      # last year's notes, pinned up behind the lens
    plant('pl_m0', MX-1.52, .55, z, .85, 'sky', seed=53); plant('pl_m0b', MX+1.55, .5, z, 1.0, 'cream', seed=54); pendant('m0p0', MX-1.24, -.45, z+MP-.41, .34, 'wine'); pendant('m0p1', MX+1.24, -.45, z+MP-.41, .34, 'wine'); tube('chkl', [Vector((MX-1.9, -.862, z+.21)), Vector((MX+1.9, -.862, z+.21))], .02, 'brass', STEEL, 6)
    z = zs[0]; box('chk', (MX, -.35, z), (4.0, 1.0, .42), 'wine', bevel=.08); box('chkt', (MX, -.35, z+.42), (4.14, 1.12, .09), 'cream', bevel=.03)     # a note and its code, and a lens between them
    for i, x in enumerate((-1.24, 1.24)): box(f'easel{i}', (MX+x, -.2, z+.51), (1.3, .16, .1), 'brass', STEEL, .02)
    torus('mlens', (MX, -.62, z+1.42), .4, .05, 'brass', axis='y', N=60, M=12); cyl('glass_mlens', (MX, -.62, z+1.42), .37, .05, 'glass', OTHER, .015, 'y', 56); cyl('mlens_s', (MX, -.62, z+.51), .04, .5, 'brass', STEEL, 0, seg=16); cyl('mlens_f', (MX, -.62, z+.51), .2, .06, 'brass', STEEL, .02, seg=28)
    cyl('lamp_check', (MX, -.62, z+2.12), .1, .1, 'lamp', OTHER, .025, 'z', 24); torus('check_b', (MX, -.62, z+2.12), .12, .025, 'brass'); tube('check_h', [Vector((MX, -.62, z+2.22)), Vector((MX, -.62, z+3.08))], .03, 'brass', STEEL, 10); SPOT['check'] = [(MX-1.24, -.28, z+1.42), (MX+1.24, -.28, z+1.42)]
    zb = zs[1]; x0, x1 = W/2-.05, MX-MW/2+.05; plate('bridge', ((x0+x1)/2, .6, zb), (x1-x0, 1.1, .2), .06, 'cream', .04); inlay('bridge_l', x1-x0-.02, 1.11, .06, zb-.16, .022, (x0+x1)/2); bpy.data.objects['bridge_l'].location.y += .6
    for y in (.11, 1.09):
        for zz in (.2, .74): tube(f'br{y}{zz}', [Vector((x0, y, zb+zz)), Vector((x1, y, zb+zz))], .03 if zz > .5 else .018, 'brass', STEEL, 10)
        for k in range(14): cyl(f'bp{y}{k}', (x0+.14+(x1-x0-.28)*k/13, y, zb), .017, .74, 'brass', STEEL, 0, seg=8)
    bpts = [(x0+(x1-x0)*i/24, -.2-.95*(2*i/24-1)**2) for i in range(25)]; arch = [(a, b+zb) for a, b in bpts]; prism('barch', list(reversed([(x0, zb-.18)]+arch+[(x1, zb-.18)])), .34, 'cream', SET, (0, .6, 0), .02, 2)
    label('MENO', (MX, -.2, zs[3]+.80), 1.5, depth=.12, bucket=OTHER).name = 'lamp_sign'
    for zz in (.24, 1.34): tube(f'sg_bar{zz}', [Vector((MX-2.1, -.02, zs[3]+zz)), Vector((MX+2.1, -.02, zs[3]+zz))], .034, 'brass', STEEL, 10)      # a frame for the name, and something green up there too
    for x in (-1.75, 0, 1.75): cyl(f'sg_post{x}', (MX+x, -.02, zs[3]), .042, 1.42, 'brass', STEEL, .01, seg=14); tube(f'sg_prop{x}', [Vector((MX+x, -.02, zs[3]+1.1)), Vector((MX+x, .7, zs[3]+.03))], .026, 'brass', STEEL, 8)
    plant('pl_mt', MX-1.75, 1.0, zs[3], 1.0, 'butter', 13, 55); plant('pl_mt2', MX+1.8, .95, zs[3], .85, 'pink', 13, 56)

    for x in (-MW/2+.36, MW/2-.36): lathe(f'mfin{x}', (MX+x, 1.36, zs[3]), [(.12, 0), (.12, .05), (.045, .1), (.045, .8), (.09, .86), (.0, .95)], 'brass', STEEL, 24)
    for zz, t in ((.76, .03), (.18, .018)): tube(f'mtop{zz}', [Vector((MX-MW/2+.36, 1.36, zs[3]+zz)), Vector((MX+MW/2-.36, 1.36, zs[3]+zz))], t, 'brass', STEEL, 10)
    for k in range(1, 14): cyl(f'mtopb{k}', (MX-MW/2+.36+(MW-.72)*k/14, 1.36, zs[3]+.18), .016, .58, 'brass', STEEL, 0, seg=8)


# ------------------------------------------------------------------------------------------------ the floor it stands on

GROUND, WIDE = -.86, 62.        # how high the floor is, and how much of it is worth baking
REACH = 30.                     # how the floor is laid out on its picture: what's near the building gets most of it. land.ts undoes this
def land_uv(x, y): r = math.hypot(x, y); q = r/(r+REACH)*.5/(WIDE/(WIDE+REACH))*.99; return (.5+x/max(r, 1e-6)*q, .5+y/max(r, 1e-6)*q)

def ground():
    N, radii = 160, [0]
    while radii[-1] < WIDE: radii.append(min(WIDE, radii[-1]+(1.2 if radii[-1] < 24 else 3.)))
    verts = [(0, 0, GROUND)]+[(r*math.cos(math.tau*i/N), r*math.sin(math.tau*i/N), GROUND) for r in radii[1:] for i in range(N)]; ix = lambda j, i: 0 if j == 0 else 1+(j-1)*N+i % N
    me = bpy.data.meshes.new('LAND'); me.from_pydata(verts, [], [(0, ix(1, i), ix(1, i+1)) for i in range(N)]+[(ix(j, i), ix(j+1, i), ix(j+1, i+1), ix(j, i+1)) for j in range(1, len(radii)-1) for i in range(N)]); me.materials.append(mats['cream'])
    uv = me.uv_layers.new(name='UVMap'); U = [land_uv(*v[:2]) for v in verts]
    for l in me.loops: uv.data[l.index].uv = U[l.vertex_index]
    land = bpy.data.objects.new('LAND', me); bpy.context.collection.objects.link(land); return land

# ------------------------------------------------------------------------------------------------ light

FLOORS = list(H.items())
SUN = Vector((-21, -28, 41)).normalized()
def lights(which):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o, do_unlink=True)
    w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
    bg.inputs[1].default_value = {'key': 0, 'sky': 1, 'lamp': 0, 'look': .42, 'sun': 0}[which]
    if which in ('sun', 'look'): l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.14159 if which == 'sun' else .9; l.angle = .05; o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = (-SUN).to_track_quat('-Z', 'Y').to_euler()
    def area(loc, to, size, power, col=(1, 1, 1), sy=None):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
        o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    # the key comes in over the terrace: high enough that every ceiling draws a shadow down its back wall, and tall enough to treat all the floors alike
    if which in ('key', 'look'): area((-21, -28, 41), (0, 0, 22), 4, 112000 if which == 'key' else 46000, sy=26)
    if which == 'lamp':
        for k, h in FLOORS:
            if k == 'cloud': area((0, -3.6, Z[k]+3.4), (-.3, -2.8, Z[k]), 3.6, 60, sy=.6)
            else: area((0, -1.45, Z[k]+h-.12), (0, .1, Z[k]), W-2.2, 95 if k != 'db' else 150, sy=.25)
        for i in range(3): area((MX, -1.15, .5+MP*(i+1)-.55), (MX, .1, .5+MP*i), MW-1.8, 64, sy=.2)
        area((-1.7, -2.4, Z['phone']+3), (-1.7, .4, Z['phone']+1), 1.6, 45); area((1.6, -2.4, Z['phone']+3), (1.6, .4, Z['phone']+1), 1.6, 45)

def denoise(a):
    """Blender's own denoiser over a baked map. Baking doesn't run it by itself, and what's left is speckle in every shadow."""
    import numpy as np
    h, w = a.shape[:2]; s = bpy.data.scenes.new('dn'); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.use_sequencer = False; s.use_nodes = True; t = s.node_tree; t.nodes.clear()
    src = bpy.data.images.new('dn_in', w, h, float_buffer=True, is_data=True); src.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)])[::-1].astype(np.float32).ravel()); src.update(); src.pack()
    i, d, o = t.nodes.new('CompositorNodeImage'), t.nodes.new('CompositorNodeDenoise'), t.nodes.new('CompositorNodeOutputFile'); i.image = src; d.use_hdr = True; o.base_path = OUT; o.format.file_format = 'OPEN_EXR'; o.format.color_depth = '32'; o.file_slots[0].path = 'dn_'; t.links.new(i.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], o.inputs[0]); c = t.nodes.new('CompositorNodeComposite'); t.links.new(d.outputs[0], c.inputs[0])
    cam = bpy.data.objects.new('dn_c', bpy.data.cameras.new('dn_c')); s.collection.objects.link(cam); s.camera = cam; s.render.engine = 'BLENDER_WORKBENCH'; bpy.ops.render.render(scene=s.name)
    f = bpy.data.images.load(os.path.join(OUT, 'dn_0001.exr')); f.colorspace_settings.name = 'Non-Color'; b = np.empty(w*h*4, np.float32); f.pixels.foreach_get(b); b = b.reshape(h, w, 4)[::-1, :, :3]; assert b.shape == a.shape and abs(b.mean()/max(a.mean(), 1e-6)-1) < .05, (b.mean(), a.mean()); return np.where(a.max(2, keepdims=True) > 0, b, a)

def unwrap():
    obs = SET+MOVERS
    for o in obs:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.0, area_weight=.4, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0014, rotate=True, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')

def merge(bucket, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in bucket: o.select_set(True)
    bpy.context.view_layer.objects.active = bucket[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

CODE = {n: i for i, n in enumerate([*PALETTE, 'room', 'steel', 'brass', 'label', 'lamp', 'glass', 'screen'])}
def tones(o):
    """Which paint each face wears, kept as a number in the vertex colour."""
    a = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    for p in o.data.polygons:
        c = (CODE[o.data.materials[p.material_index].name]+.5)/32
        for i in p.loop_indices: a.data[i].color = (c, c, c, 1)
    for p in o.data.polygons: p.material_index = 0
    while len(o.data.materials) > 1: o.data.materials.pop()

def camera(name, x=1600, y=1000):
    s = bpy.context.scene; d = bpy.data.cameras.new('c'); k = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(k); s.camera = k
    if name == 'full': pos, to, f = (-20, -92, 34), (4.5, 0, 22), 62
    elif name == 'meno': pos, to, f = (6, -21, 11), (MX-.3, 0, 5.6), 44
    elif name.startswith('m') and name[1:].isdigit(): h = .5+MP*int(name[1:]); pos, to, f = (MX-2.6, -9, h+2.4), (MX, 0, h+1.1), 42
    elif name == 'hero': pos, to, f = (-11, -24, 43.4), (0, 0, 40.6), 48
    elif name == 'land': pos, to, f = (-21, -99, 26), (4, 0, 16), 34
    elif name == 'court': pos, to, f = (-26, -46, 30), (12, 30, 6), 32
    elif name == 'top': pos, to, f = (-2, -7, 45.6), (2.2, -.8, 40.1), 60
    elif name == 'wheel': pos, to, f = (-2.5, -8, 15.7), (-.7, -.4, 14.2), 50
    elif name == 'drawer': pos, to, f = (-3, -12, 7.0), (-.2, -2.6, 1.6), 50
    else: h = Z[name]; pos, to, f = (-3.6, -13, h+3.4), (0, 0, h+1.75), 42
    k.location = pos; k.rotation_euler = (Vector(to)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); d.lens = f; d.clip_end = 1500
    s.render.resolution_x, s.render.resolution_y = x, y; s.view_settings.view_transform = 'Standard'

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'look'; s = setup()
    if not os.path.exists(os.path.join(OUT, 'label.ttf')):
        from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont, OverlapMode
        f = TTFont(os.path.join(HERE, '../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2')); ax = {a.axisTag: a.defaultValue for a in f['fvar'].axes}; ax.update(wght=680, wdth=100)
        f = instantiateVariableFont(f, ax, overlap=OverlapMode.REMOVE); f.flavor = None; f.save(os.path.join(OUT, 'label.ttf'))
    src = open(__file__, encoding='utf-8').read(); mark = hashlib.md5(src.encode()).hexdigest(); keep, extra = os.path.join(OUT, f'model_{"look" if mode == "look" else "flat"}.blend'), os.path.join(OUT, 'model.pkl')
    # building it is most of the wait, so it's only done once for each version of this file: `build` first, then the rest can run side by side
    old = pickle.load(open(extra, 'rb')) if os.path.exists(extra) and os.path.exists(keep) else None
    if old and old['mark'] == mark:
        bpy.ops.wm.open_mainfile(filepath=keep); s = bpy.context.scene; device(s); O_ = bpy.data.objects; mats.clear(); mats.update({m.name: m for m in bpy.data.materials}); RAILS.update({k: [Vector(q) for q in v] if k[0] != '_' else v for k, v in old['rails'].items()}); SPOT.update(old['spot'])
        for b, n in ((SET, 'set'), (MOVERS, 'movers'), (STEEL, 'steel'), (LABELS, 'labels'), (OTHER, 'other'), (PROXY, 'proxy')): b[:] = [O_[x] for x in old[n if mode == 'look' else 'flat_'+n]]
        land = O_['LAND']
    else:
        build(); land = ground(); names = lambda b: [o.name for o in b]; data = {'mark': mark, 'rails': {k: [tuple(q) for q in v] if k[0] != '_' else v for k, v in RAILS.items()}, 'spot': {k: v for k, v in SPOT.items()}, **{n: names(b) for b, n in ((SET, 'set'), (MOVERS, 'movers'), (STEEL, 'steel'), (LABELS, 'labels'), (OTHER, 'other'), (PROXY, 'proxy'))}}
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'model_look.blend')); unwrap(); SET[:], STEEL[:], LABELS[:] = [merge(SET, 'SET')], [merge(STEEL, 'STEEL')], [merge(LABELS, 'LABELS')]; data.update({'flat_'+n: names(b) for b, n in ((SET, 'set'), (MOVERS, 'movers'), (STEEL, 'steel'), (LABELS, 'labels'), (OTHER, 'other'), (PROXY, 'proxy'))})
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'model_flat.blend')); blob = pickle.dumps(data); open(extra, 'wb').write(blob); print('built')
        if mode not in ('build', 'export', 'bake', 'land'): sys.stdout.flush(); os.execv(sys.executable, [sys.executable, *sys.argv])
    if mode == 'build': return
    if mode == 'look':
        lights('look'); s.cycles.samples = 24; s.render.use_persistent_data = True
        for name, i in (('deck', .5), ('door', .3), ('ain', .5), ('aout', .6), ('sout', .5), ('din', .4)):
            P = RAILS[name]; sphere('ball', P[int(i*(len(P)-1))], R, 'orange', OTHER)
        for v in sys.argv[2:] or ['full']:
            camera(v, *((900, 1500) if v == 'full' else (1600, 1000))); s.render.filepath = os.path.join(OUT, f'look_{v}.png'); bpy.ops.render.render(write_still=True)
        print('tris', sum(len(p.vertices)-2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)); return
    if mode == 'probe':
        night = sys.argv[2] == 'night'; lights('lamp' if night else 'look'); s.cycles.samples = 128; s.render.film_transparent = True; land.is_holdout = True; s.view_settings.view_transform = 'Raw'
        s.render.resolution_x, s.render.resolution_y = 512, 256; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'
        d = bpy.data.cameras.new('p'); k = bpy.data.objects.new('p', d); bpy.context.collection.objects.link(k); s.camera = k; d.type = 'PANO'; d.panorama_type = 'EQUIRECTANGULAR'; k.rotation_euler = (math.pi/2, 0, 0)
        for g in OTHER:
            if g.name.startswith('glass'): g.hide_render = True
        for i, (n, h, y) in enumerate((('cloud', 1.6, -3.4), ('ship', 1.6, -1.6), ('db', 2.6, -1.5), ('queue', 1.8, -1.2), ('seal', 1.9, -1.1), ('api', 1.9, -1.2), ('door', 1.6, -1.1), ('live', 1.7, -1.6), ('evals', 1.6, -1.2), ('v', 1.5, -1.0), ('phone', 1.4, -1.3), ('meno', 1.5, -1.0))):
            hide = [bpy.data.objects[q] for q in {'seal': ['ram'], 'door': ['pin1'], 'live': ['bell', 'clapper'], 'api': ['stamp']}.get(n, [])]
            for q in hide: q.hide_render = True
            k.location = (MX, y, .5+MP+h) if n == 'meno' else (0, y, Z[n]+h); s.render.filepath = os.path.join(OUT, f'probe_{sys.argv[2]}_{i}.exr'); bpy.ops.render.render(write_still=True)
            for q in hide: q.hide_render = False
        return
    st, steel, lab = SET[0], STEEL[0], LABELS[0]
    if mode == 'export':
        for o in [st, steel, lab, *MOVERS, *(o for o in OTHER if len(o.data.materials) > 1 or o.data.materials[0].name in ('steel', 'brass') or o.name.startswith('dl_'))]: tones(o)
        for o in [st, *MOVERS]: o.data.materials[0] = mats['cream']
        flip = lambda p: (p[0], p[2], -p[1]); data = {}
        for n, P in RAILS.items():
            if n[0] == '_': continue
            data[n] = {'p': [round(v, 3) for p in P for v in flip(p)]}
        data['holes'] = [[round(x, 3), round(z, 3)] for x, z in RAILS['_holes']]; data['wheel'] = [round(v, 3) for v in flip(RAILS['_wheel'])]; data['z'] = Z
        fix = lambda v: [round(v[0], 3), round(v[2], 3), round(-v[1], 3), *[round(q, 3) for q in v[3:]]]
        data['spots'] = {**{k: fix(v) for k, v in SPOT.items() if k in ('table', 'ret', 'stampface', 'lens', 'dead')}, 'belt': SPOT['belt'], **{k: [fix(v) for v in SPOT[k]] for k in ('queues', 'sockets', 'agents', 'slots', 'check')}, 'hub': fix(SPOT['hub'])}
        data['pivots'] = {o.name: [round(v, 3) for v in flip(o.location)] for o in MOVERS+OTHER}
        json.dump(data, open(os.path.join(OUT, 'path.json'), 'w'), separators=(',', ':'))
        for o in (steel, lab):
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        for o in PROXY: bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.objects.remove(land, do_unlink=True)
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'raw.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_cameras=False, export_lights=False)
        print('exported', sum(len(p.vertices)-2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), 'tris'); return
    if mode == 'land':
        import numpy as np
        from PIL import Image
        size, spp = int(sys.argv[2]), int(sys.argv[3]); s.render.bake.use_pass_direct = True; s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; s.cycles.samples = spp; s.render.bake.margin = 4
        for m in (q for q in (*PALETTE, 'room') if q in mats): b = mats[m].node_tree.nodes['Principled BSDF'].inputs; b['Coat Weight'].default_value = 0; b['Roughness'].default_value = 1; b['Specular IOR Level'].default_value = 0
        for g in OTHER: g.hide_render = g.name.startswith('glass') or g.name.startswith('lamp_')
        for m in set(land.data.materials): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        for which in ('sky',):
            lights(which); img = bpy.data.images.new(f'land_{which}', size, size, float_buffer=True, is_data=True)
            for m in land.data.materials: nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
            bpy.ops.object.select_all(action='DESELECT'); land.select_set(True); bpy.context.view_layer.objects.active = land; bpy.ops.object.bake(type='DIFFUSE')
            a = np.empty(size*size*4, dtype=np.float32); img.pixels.foreach_get(a); a = a.reshape(size, size, 4)[::-1, :, :3].mean(2); np.save(os.path.join(OUT, f'land_{which}.npy'), a.astype(np.float16)); print('baked land', which, float(a.max()), float(np.median(a)))
        return
    if mode == 'bake':
        import numpy as np
        which = sys.argv[2]; size = int(sys.argv[3]); spp = int(sys.argv[4])
        s.render.bake.use_pass_direct = True; s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; s.cycles.samples = spp; s.render.bake.margin = 6; s.render.bake.margin_type = 'EXTEND'
        for m in (q for q in (*PALETTE, 'room') if q in mats): b = mats[m].node_tree.nodes['Principled BSDF'].inputs; b['Coat Weight'].default_value = 0; b['Roughness'].default_value = 1; b['Specular IOR Level'].default_value = 0
        mats['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0; mats['led'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 26 if which == 'lamp' else 0; mats['led'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
        for g in OTHER: g.hide_render = g.name.startswith('glass') or g.name == 'lamp_scan'
        lights(which)
        for tag, obs, dim in (('set', [st]+MOVERS, size),):
            img = bpy.data.images.new(f'{tag}_{which}', dim, dim, float_buffer=True, is_data=True)
            for m in {m for o in obs for m in o.data.materials}: nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
            bpy.ops.object.select_all(action='DESELECT')
            for o in obs: o.select_set(True)
            bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.bake(type='DIFFUSE')
            a = np.empty(dim*dim*4, dtype=np.float32); img.pixels.foreach_get(a); a = denoise(a.reshape(dim, dim, 4)[::-1, :, :3].copy()); np.save(os.path.join(OUT, f'{tag}_{which}.npy'), a.astype(np.float16)); print('baked', tag, which, float(a.max()), float(np.percentile(a, 99)))
main()

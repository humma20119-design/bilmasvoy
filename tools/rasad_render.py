# Ishlatish: pip install bpy; python3 tools/rasad_render.py  (keyin tools/rasad_convert.py — out/ papkadan webp'ga)
# Ulug'bek rasadxonasi — realistik sprite'lar (Blender Cycles, 3/4 ortografik ko'rinish). SVU
import bpy, math, sys, os
from mathutils import Vector

OUT = os.environ.get('RS_OUT', '/tmp/rs_out')
PITCH = math.radians(35)
PX = 160  # piksel / katak
ONLY = set(sys.argv[1:])

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 10
    sc.cycles.transmission_bounces = 10
    sc.cycles.glossy_bounces = 6
    sc.cycles.caustics_refractive = False
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']
    # Osmon gradienti: tepasi tungi ko'k, ufqi iliq — oyna va shishada aks etadi
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3
    nt.links.new(tc.outputs['Generated'], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position = 0.45; e[0].color = (0.55, 0.42, 0.3, 1)
    e[1].position = 0.75; e[1].color = (0.05, 0.08, 0.22, 1)
    mid = e.new(0.52); mid.color = (0.32, 0.36, 0.55, 1)
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.08
    nt.links.new(nz.outputs['Fac'], add.inputs[0]); nt.links.new(sep.outputs['Z'], add.inputs[2])
    nt.links.new(add.outputs[0], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs[0])
    bg.inputs[1].default_value = 1.1
    # Asosiy yorug'lik: chap-yuqori-orqadan, yumshoq soya
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.3; sun.angle = math.radians(10); sun.color = (1.0, 0.93, 0.82)
    o = bpy.data.objects.new('sun', sun); sc.collection.objects.link(o)
    o.rotation_euler = (math.radians(42), math.radians(-28), math.radians(-20))
    fill = bpy.data.lights.new('fill', 'AREA'); fill.energy = 60; fill.size = 3; fill.color = (0.65, 0.75, 1.0)
    f = bpy.data.objects.new('fill', fill); sc.collection.objects.link(f)
    f.location = (2.5, -3, 3); f.rotation_euler = (math.radians(50), 0, math.radians(40))
    return sc

def camera(sc, w_bu, h_bu, center_up=0.0):
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(w_bu, h_bu)
    o = bpy.data.objects.new('cam', cam); sc.collection.objects.link(o); sc.camera = o
    v = Vector((0, math.sin(PITCH), -math.cos(PITCH)))      # qarash yo'nalishi
    up = Vector((0, math.cos(PITCH), math.sin(PITCH)))      # ekran «yuqori»si
    target = up * center_up
    o.location = target - v * 20
    o.rotation_euler = (PITCH, 0, 0)
    sc.render.resolution_x = round(w_bu * PX); sc.render.resolution_y = round(h_bu * PX)
    sc.render.resolution_percentage = 100

def sprite_cam(sc):
    # kenglik 1.2 katak, balandlik 1.6: pastki qism — katak poli, yuqorisi — buyum balandligi
    camera(sc, 1.2, 1.6, 0.25)

def shadow_catcher():
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    p = bpy.context.active_object; p.is_shadow_catcher = True
    return p

def mat(name, color=(0.8, 0.8, 0.8), metal=0.0, rough=0.5, trans=0.0, ior=1.45, emit=None, estr=0.0, coat=0.0, aniso=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = ior
    b.inputs['Coat Weight'].default_value = coat
    if aniso: b.inputs['Anisotropic'].default_value = aniso
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = estr
    return m

def noisy(m, scale=18, amt=0.25, bump=0.15, rough_var=0.0):
    """Rangga va relyefga tabiiy notekislik qo'shadi (zang, tirnalish, tosh donasi)."""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    base = b.inputs['Base Color'].default_value[:]
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = amt
    mix.inputs[6].default_value = base
    nt.links.new(n.outputs['Fac'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.02
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    if rough_var:
        r0 = b.inputs['Roughness'].default_value
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = max(0, r0 - rough_var); mr.inputs['To Max'].default_value = r0 + rough_var
        nt.links.new(n.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    return m

def BRASS(): return noisy(mat('brass', (0.78, 0.56, 0.24), 1.0, 0.28), 30, 0.35, 0.05, 0.12)
def IRON(): return noisy(mat('iron', (0.22, 0.23, 0.25), 1.0, 0.45), 25, 0.5, 0.08, 0.15)
def SILVER(): return mat('silver', (0.96, 0.97, 0.98), 1.0, 0.015)
def WOOD():
    m = mat('wood', (0.36, 0.2, 0.09), 0.0, 0.55)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 6; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 6
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0.18, 0.09, 0.04, 1); cr.color_ramp.elements[1].color = (0.45, 0.27, 0.13, 1)
    nt.links.new(w.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25
    nt.links.new(w.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def obj(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def bevel(o, w=0.01, seg=3):
    md = o.modifiers.new('bv', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'
    return o

def cyl(r, d, loc, m, verts=48, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, vertices=verts, rotation=rot)
    return bevel(obj(bpy.context.active_object, m), min(0.008, d / 4))

def box(sx, sy, sz, loc, m, rot=(0, 0, 0), bv=0.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    return bevel(obj(o, m), bv)

def sphere(r, loc, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24)
    o = bpy.context.active_object; o.scale = scale
    return obj(o, m)

def parent_all(objs, rz):
    e = bpy.data.objects.new('grp', None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent = e
    e.rotation_euler = (0, 0, rz)
    return e

def save(sc, name):
    if ONLY and name not in ONLY: return
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    print('OK', name, flush=True)

def base_disc(m):
    return [cyl(0.3, 0.05, (0, 0, 0.025), m), cyl(0.22, 0.03, (0, 0, 0.065), m)]

# ---------------------------------------------------------------- buyumlar
def mirror(kind, o):
    sc = reset(); sprite_cam(sc); shadow_catcher()
    fr = BRASS() if kind == 'm' else IRON()
    parts = base_disc(fr)
    parts.append(cyl(0.025, 0.12, (0, 0, 0.13), fr))
    L, H, T = 0.84, 0.46, 0.05
    zc = 0.42
    if kind == 'p':
        glass = mat('glass', (0.86, 0.95, 1.0), 0.0, 0.0, 1.0, 1.52, coat=1.0)
        parts.append(box(L - 0.06, T * 0.7, H - 0.06, (0, 0, zc), glass, bv=0.006))
        # yarim kumush qatlam — kamalak tusli yupqa plyonka
        film = mat('film', (0.75, 0.6, 1.0), 1.0, 0.05)
        film.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.35
        parts.append(box(L - 0.08, 0.004, H - 0.08, (0, 0, zc), film, bv=0.0))
    else:
        parts.append(box(L - 0.06, T * 0.6, H - 0.06, (0, 0, zc), SILVER(), bv=0.004))
    # ramka
    for (sx, sz, x, z) in [(L, 0.04, 0, zc + H / 2 - 0.02), (L, 0.04, 0, zc - H / 2 + 0.02), (0.04, H, -L / 2 + 0.02, zc), (0.04, H, L / 2 - 0.02, zc)]:
        parts.append(box(sx, T, sz, (x, 0, z), fr, bv=0.008))
    if kind == 'f':  # ishlatilmaydi
        pass
    # 3D: oyna paneli lokal X bo'ylab. «/» — ekranda pastki-chapdan yuqori-o'ngga: Blenderda (1,1)
    parent_all(parts, math.radians(45 if o == '/' else -45))
    save(sc, f'{"mirror" if kind == "m" else "fixed" if kind == "x" else "prism"}-{"a" if o == "/" else "b"}')

def filt(c):
    sc = reset(); sprite_cam(sc); shadow_catcher()
    fr = BRASS(); parts = base_disc(fr)
    parts.append(cyl(0.025, 0.12, (0, 0, 0.13), fr))
    col = {'r': (1.0, 0.08, 0.05), 'b': (0.06, 0.35, 1.0)}[c]
    g = mat('cglass', col, 0.0, 0.02, 1.0, 1.5, coat=1.0)
    parts.append(cyl(0.27, 0.035, (0, 0, 0.45), g, rot=(math.radians(90), 0, 0)))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.29, minor_radius=0.035, location=(0, 0, 0.45), rotation=(math.radians(90), 0, 0))
    parts.append(obj(bpy.context.active_object, fr))
    save(sc, f'filter-{c}')

def crystal_shape(m, x, y, r, h, tilt=(0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=6, location=(x, y, h / 2))
    a = bpy.context.active_object
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=0, depth=r * 1.6, vertices=6, location=(x, y, h + r * 0.8))
    b = bpy.context.active_object
    for o in (a, b): o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()
    a.rotation_euler = (tilt[0], tilt[1], 0.3)
    return a

def gem(c, lit):
    sc = reset(); sprite_cam(sc); shadow_catcher()
    col = {'w': (0.95, 0.92, 0.8), 'r': (1.0, 0.1, 0.08), 'b': (0.1, 0.4, 1.0)}[c]
    ecol = {'w': (1.0, 0.85, 0.55), 'r': (1.0, 0.03, 0.01), 'b': (0.02, 0.25, 1.0)}[c]
    m = mat('gem', col, 0.0, 0.0, 1.0, 1.6, emit=ecol if lit else None, estr=0.9 if lit else 0.0)
    stone = noisy(mat('stone', (0.2, 0.19, 0.18), 0, 0.8), 14, 0.5, 0.4)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.3, subdivisions=2, location=(0, 0, 0.02)); s = bpy.context.active_object
    s.scale = (1.05, 0.95, 0.35); obj(s, stone)
    for o in s.data.polygons: o.use_smooth = False
    fr = BRASS()
    bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.03, location=(0, 0, 0.05)); obj(bpy.context.active_object, fr)
    crystal_shape(m, 0, 0.02, 0.11, 0.42)
    crystal_shape(m, -0.13, -0.05, 0.075, 0.24, (0.0, -0.45))
    crystal_shape(m, 0.13, -0.03, 0.07, 0.2, (0.2, 0.5))
    crystal_shape(m, 0.04, 0.14, 0.06, 0.18, (-0.5, 0.1))
    if lit:
        sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
        l = bpy.data.lights.new('in', 'POINT'); l.energy = 10; l.color = ecol; l.shadow_soft_size = 0.1
        lo = bpy.data.objects.new('in', l); sc.collection.objects.link(lo); lo.location = (0, 0, 0.3)
    save(sc, f'gem-{c}{"-lit" if lit else ""}')

def telescope(d):
    sc = reset(); sprite_cam(sc); shadow_catcher()
    fr = BRASS(); dark = noisy(mat('lacq', (0.06, 0.08, 0.16), 0.3, 0.3, coat=1.0), 20, 0.3, 0.03)
    parts = []
    # uch oyoqli tagkursi
    for i in range(3):
        a = math.radians(90 + i * 120)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=0.42, location=(math.cos(a) * 0.13, math.sin(a) * 0.13, 0.19))
        leg = obj(bpy.context.active_object, WOOD() if i == 0 else bpy.data.materials['wood'])
        leg.rotation_euler = (math.sin(a) * -0.55, math.cos(a) * 0.55, 0)
        parts.append(leg)
    parts.append(sphere(0.05, (0, 0, 0.4), fr))
    # truba lokal +X yo'nalishida
    tube = []
    tube.append(cyl(0.09, 0.62, (0.06, 0, 0.47), dark, rot=(0, math.radians(90), 0)))
    tube.append(cyl(0.105, 0.08, (0.37, 0, 0.47), fr, rot=(0, math.radians(90), 0)))
    tube.append(cyl(0.065, 0.18, (-0.32, 0, 0.47), fr, rot=(0, math.radians(90), 0)))
    tube.append(cyl(0.097, 0.03, (-0.1, 0, 0.47), fr, rot=(0, math.radians(90), 0)))
    tube.append(cyl(0.097, 0.03, (0.18, 0, 0.47), fr, rot=(0, math.radians(90), 0)))
    lens = mat('lens', (1, 0.97, 0.85), 0, 0.0, emit=(1, 0.95, 0.8), estr=8)
    tube.append(cyl(0.08, 0.012, (0.415, 0, 0.47), lens, rot=(0, math.radians(90), 0)))
    rz = {'R': 0, 'U': 90, 'L': 180, 'D': -90}[d]
    g = parent_all(tube, math.radians(rz))
    save(sc, f'scope-{d}')

def wall():
    sc = reset(); sprite_cam(sc); shadow_catcher()
    import random
    rnd = random.Random(5)
    mats = []
    for i in range(4):
        t = rnd.uniform(-0.06, 0.06)
        mats.append(noisy(mat(f'brick{i}', (0.36 + t, 0.19 + t * 0.6, 0.11 + t * 0.3), 0, 0.85), 22, 0.45, 0.5))
    mortar = noisy(mat('mortar', (0.42, 0.38, 0.32), 0, 0.95), 30, 0.4, 0.3)
    box(0.88, 0.88, 0.6, (0, 0, 0.3), mortar, bv=0.01)
    H = 0.66 / 6
    for row in range(6):
        z = row * H + H / 2
        across = row % 2 == 0
        n = 3
        for k in range(n):
            off = -0.31 + k * 0.31
            sx, sy = (0.295, 0.93) if across else (0.93, 0.295)
            loc = (off, 0, z) if across else (0, off, z)
            box(sx, sy, H - 0.012, loc, mats[rnd.randrange(4)], bv=0.012)
    save(sc, 'wall')

def owl(awake):
    sc = reset(); sprite_cam(sc); shadow_catcher()
    bronze = mat('bronze', (0.42, 0.27, 0.13), 1.0, 0.35)
    nt = bronze.node_tree; bsdf = nt.nodes['Principled BSDF']
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 26
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 2.2)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], vo.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.45
    nt.links.new(vo.outputs['Distance'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    pat = noisy(mat('patina', (0.2, 0.36, 0.3), 0.5, 0.55), 30, 0.4, 0.2)
    face = noisy(mat('face', (0.6, 0.45, 0.25), 1.0, 0.25), 40, 0.25, 0.05)
    stone = noisy(mat('stone', (0.2, 0.19, 0.18), 0, 0.8), 10, 0.45, 0.35)
    cyl(0.24, 0.1, (0, 0, 0.05), stone, verts=8)
    sphere(0.17, (0, 0, 0.33), bronze, (1, 0.9, 1.35))          # tana
    sphere(0.16, (0, 0.0, 0.58), bronze, (1.08, 0.95, 0.9))      # bosh
    # yuz diski: ikki yassi doira
    for sx in (-1, 1):
        sphere(0.075, (sx * 0.065, -0.115, 0.6), face, (1, 0.35, 1))
        bpy.ops.mesh.primitive_cone_add(radius1=0.045, depth=0.13, location=(sx * 0.11, 0.0, 0.73), rotation=(0, sx * 0.5, 0)); obj(bpy.context.active_object, bronze)
        sphere(0.09, (sx * 0.15, 0.03, 0.32), bronze, (0.45, 0.9, 1.5))  # qanot
        if awake:
            e = mat('eye', (1, 0.35, 0.05), 0, 0.2, emit=(1, 0.3, 0.04), estr=10)
            sphere(0.035, (sx * 0.065, -0.145, 0.605), e)
            sphere(0.013, (sx * 0.065, -0.178, 0.605), mat('pupil', (0, 0, 0), 0, 0.3))
        else:
            sphere(0.037, (sx * 0.065, -0.14, 0.6), pat, (1, 0.55, 0.3))  # yumuq ko'z (qovoq)
    sphere(0.1, (0, -0.1, 0.3), pat, (1, 0.45, 1.3))  # ko'krak
    bpy.ops.mesh.primitive_cone_add(radius1=0.022, depth=0.07, location=(0, -0.17, 0.55), rotation=(math.radians(115), 0, 0)); obj(bpy.context.active_object, IRON())
    for sx in (-1, 0, 1):
        sphere(0.02, (sx * 0.04, -0.13, 0.11), IRON(), (1, 1.6, 0.6))  # tirnoqlar
    if awake:
        l = bpy.data.lights.new('eye', 'POINT'); l.energy = 2; l.color = (1, 0.3, 0.05)
        lo = bpy.data.objects.new('eye', l); sc.collection.objects.link(lo); lo.location = (0, -0.3, 0.62)
    save(sc, f'owl{"-awake" if awake else ""}')

def door(opened):
    """Sirli eshik: yog'och-temir darvoza bloki. Ochilganda polga tushib ketadi (faqat ramka qoladi)."""
    sc = reset(); sprite_cam(sc); shadow_catcher()
    stone = noisy(mat('stone', (0.17, 0.16, 0.15), 0, 0.8), 9, 0.4, 0.35)
    wood = WOOD(); iron = IRON(); fr = BRASS()
    # tosh ramka (4 bo'lak)
    for (sx, sy, x, y) in [(0.96, 0.1, 0, 0.43), (0.96, 0.1, 0, -0.43), (0.1, 0.76, 0.43, 0), (0.1, 0.76, -0.43, 0)]:
        box(sx, sy, 0.06, (x, y, 0.03), stone, bv=0.012)
    if opened:
        pit = mat('pit', (0.005, 0.005, 0.01), 0, 1)
        box(0.76, 0.76, 0.01, (0, 0, 0.005), pit, bv=0)
        box(0.74, 0.74, 0.03, (0, 0, -0.01), wood, bv=0.01)
        for y in (-0.22, 0.22):
            box(0.76, 0.06, 0.035, (0, y, 0.0), iron, bv=0.006)
    else:
        h = 0.5
        box(0.74, 0.74, h, (0, 0, h / 2 + 0.02), wood, bv=0.02)
        for z in (0.12, h - 0.06):
            box(0.77, 0.77, 0.05, (0, 0, z), iron, bv=0.008)
        for y in (-0.22, 0.22):
            box(0.77, 0.06, 0.015, (0, y, h + 0.025), iron, bv=0.004)
        for x in (-0.3, 0, 0.3):
            for z in (0.12, h - 0.06):
                sphere(0.017, (x, -0.39, z), iron)
        box(0.18, 0.02, 0.2, (0, -0.375, 0.3), fr, bv=0.006)       # qulf plastinasi
        sphere(0.02, (0, -0.39, 0.28), mat('keyhole', (0, 0, 0), 0, 1), (0.7, 1, 1.4))
        cyl(0.1, 0.014, (0, 0, h + 0.03), fr)                        # raqam uchun lavha (raqam SVG'da)
    save(sc, f'door{"-open" if opened else ""}')

def floor_tiles():
    for i, seed in enumerate((1, 7, 13)):
        sc = reset(); camera(sc, 1.0, 1.0 * math.cos(PITCH), 0.0)
        sc.render.film_transparent = False
        stone = mat('slab', (0.26, 0.29, 0.38), 0, 0.7)
        nt = stone.node_tree; b = nt.nodes['Principled BSDF']
        n = nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 6; n.inputs['Detail'].default_value = 12; n.inputs['W'].default_value = seed
        cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0.025, 0.03, 0.05, 1); cr.color_ramp.elements[1].color = (0.1, 0.105, 0.14, 1)
        nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
        grout = mat('grout', (0.05, 0.05, 0.07), 0, 1)
        bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, -0.03)); obj(bpy.context.active_object, grout)
        box(0.955, 0.955, 0.06, (0, 0, -0.01), stone, bv=0.025)
        save(sc, f'floor{i}')

JOBS = [
    floor_tiles, wall,
    lambda: mirror('m', '/'), lambda: mirror('m', '\\'), lambda: mirror('x', '/'), lambda: mirror('x', '\\'),
    lambda: mirror('p', '/'), lambda: mirror('p', '\\'),
    lambda: filt('r'), lambda: filt('b'),
    *[(lambda c=c, l=l: gem(c, l)) for c in 'wrb' for l in (False, True)],
    *[(lambda d=d: telescope(d)) for d in 'RULD'],
    lambda: owl(False), lambda: owl(True), lambda: door(False), lambda: door(True),
]
for j in JOBS: j()

"""KNUCKLEBEANS modelling kit for Blender (run with: blender -b --factory-startup -P file.py, or blender/build.sh file.py).

Everything is faceted, coloured per face, and shaded (soft dark in corners) when the model is built.
Axes in Blender: Z up, a model LOOKS TOWARDS -Y, its left hand is +X, its right hand -X. (In the game that becomes: Y up, looks to +Z.)

    from kb import *
    m = Model('chipper')
    m.add(loft([R((0,0,0), .3), R((0,0,.5), .4, col='#ff7a59')], n=7), 'body')      # part, bone
    ...
"""
import bpy, bmesh, math, random, os, sys, re, subprocess
from mathutils import Vector, Matrix, Euler, Quaternion, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))          # games/knucklebeans
ASSETS = os.path.join(ROOT, 'assets')
V = Vector
rad, sin, cos, pi = math.radians, math.sin, math.cos, math.pi

# ------------------------------------------------------------------ colours
INK, BONE = '#1d1b2e', '#f6efe2'
STEEL, STEEL_D = '#c9d3e6', '#5a6484'
GOLD, GOLD_D = '#ffc83d', '#c9812a'
WOOD, WOOD_D = '#c98a55', '#6e4030'
KIND = dict(matte=1.0, satin=.9, metal=.8, gold=.7, gem=.6, soft=.4, glow=.3, hot=.2)


def C(hexa, kind='matte', zone=0):
    """A colour: C('#ff7a59'), C('#ffc83d', 'gold'), C('#ffffff', zone=1) (zones can be tinted by the player)."""
    h = hexa.lstrip('#')
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, KIND[kind], zone)


def _c(c):
    return C(c) if isinstance(c, str) else c


def mix(a, b, t):
    a, b = _c(a), _c(b)
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3)) + (a[3], a[4])


def _lin(x):
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4


_PAINTS, _PIDX = [], {}


def _paint_id(c):
    c = _c(c)
    if c not in _PIDX:
        _PIDX[c] = len(_PAINTS); _PAINTS.append(c)
    return _PIDX[c]


_BONES = {}


def _bone_id(name):
    return _BONES.setdefault(name, len(_BONES))


def swap_lr(name):
    """armL1 <-> armR1, handL <-> handR, L_foot <-> R_foot"""
    def f(m):
        return {'L': 'R', 'R': 'L'}[m.group(0)]
    return re.sub(r'(?<=[a-z_])[LR](?=[0-9_]*$)|^[LR](?=_)', f, name)


def smooth(t):
    t = max(0., min(1., t)); return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ parts
class Part:
    """A piece of geometry. All methods change it and return it, so they can be chained."""

    def __init__(self, bm=None, col=BONE):
        self.bm = bm or bmesh.new()
        self.lay = self.bm.faces.layers.int.get('c') or self.bm.faces.layers.int.new('c')
        self.dl = self.bm.verts.layers.deform.verify()
        if col is not None:
            self.paint(col)

    # --- place
    def map(self, fn):
        """fn(Vector) -> Vector for every point"""
        for v in self.bm.verts: v.co = V(fn(v.co.copy()))
        return self

    def mat(self, m):
        bmesh.ops.transform(self.bm, matrix=m, verts=self.bm.verts)
        if m.to_3x3().determinant() < 0: bmesh.ops.reverse_faces(self.bm, faces=self.bm.faces)
        return self

    def move(self, x=0, y=0, z=0):
        if not isinstance(x, (int, float)): x, y, z = x
        return self.mat(Matrix.Translation((x, y, z)))

    def rot(self, x=0, y=0, z=0, about=(0, 0, 0)):
        """degrees around the X, then Y, then Z axis"""
        a = Matrix.Translation(V(about))
        return self.mat(a @ Euler((rad(x), rad(y), rad(z)), 'XYZ').to_matrix().to_4x4() @ a.inverted())

    def scale(self, x=1, y=None, z=None, about=(0, 0, 0)):
        if y is None: y = z = x
        a = Matrix.Translation(V(about))
        return self.mat(a @ Matrix.Diagonal((x, y, z, 1)) @ a.inverted())

    def aim(self, to, roll=0, at=None):
        """turn the part so that its +Z axis points along `to` (its -Y side stays as much 'front' as possible), then move it to `at`"""
        z = V(to).normalized(); f = V((0, -1, 0))
        if abs(z.dot(f)) > .97: f = V((0, 0, 1)) if z.y < 0 else V((0, 0, -1))
        y = -(f - z * f.dot(z)).normalized(); x = y.cross(z)
        m = Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Rotation(rad(roll), 4, 'Z')
        self.mat(m)
        return self.move(at) if at is not None else self

    def copy(self):
        return Part(self.bm.copy(), None)

    def mirror(self):
        """a mirrored copy on the other side of X = 0 (bones ...L become ...R)"""
        p = self.copy(); p.mat(Matrix.Diagonal((-1, 1, 1, 1)))
        names = {i: n for n, i in _BONES.items()}
        for v in p.bm.verts:
            d = v[p.dl]
            if len(d):
                w = {_bone_id(swap_lr(names[i])): x for i, x in d.items()}
                d.clear()
                for i, x in w.items(): d[i] = x
        return p

    def jitter(self, amt=.02, seed=1, keep=None):
        """moves the points a little so that nothing is regular; keep(co) -> True leaves a point alone"""
        r = random.Random(seed)
        for v in self.bm.verts:
            o = V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * amt
            if not keep or not keep(v.co): v.co += o
        return self

    # --- colour
    def paint(self, col, where=None):
        """where(centre, normal) -> bool picks the faces (all without it)"""
        i = _paint_id(col)
        for f in self.bm.faces:
            if where is None or where(f.calc_center_median(), f.normal): f[self.lay] = i
        return self

    def paint_top(self, col, slope=.6, above=None):
        self.bm.normal_update()
        return self.paint(col, lambda c, n: n.z > slope and (above is None or c.z > above))

    # --- cut
    def cut(self, co, no, col=None, keep='both', fill=True):
        """cut along a plane. col: colour of the side the normal points to. keep: 'both' | 'pos' | 'neg'"""
        co, no = V(co), V(no).normalized(); bm = self.bm
        g = bm.verts[:] + bm.edges[:] + bm.faces[:]
        r = bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=1e-5, clear_outer=keep == 'neg', clear_inner=keep == 'pos')
        if keep != 'both' and fill:
            e = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
            if e: bmesh.ops.holes_fill(bm, edges=e, sides=0)
        if col is not None:
            i = _paint_id(col)
            for f in bm.faces:
                if (f.calc_center_median() - co).dot(no) > 0: f[self.lay] = i
        return self

    def zigzag(self, at, axis, r, amp, teeth, above=None, below=None, turn=0, where=None):
        """A jagged colour border around `axis` through `at`: `teeth` points, `amp` high; r = about the radius there.
        above / below: colours on the +axis / -axis side. where(centre) limits it to some faces."""
        o, d = V(at), V(axis).normalized(); bm = self.bm
        u = d.orthogonal().normalized(); w = d.cross(u); n = teeth * 2
        def ang(p):
            q = p - o; return (math.atan2(q.dot(w), q.dot(u)) - turn) % (2 * pi)
        def near(f):
            h = [(v.co - o).dot(d) for v in f.verts]; return min(h) < amp * 1.25 and max(h) > -amp * 1.25
        def pick(): return [f for f in bm.faces if near(f) and (where is None or where(f.calc_center_median()))]
        for f in bm.faces:              # everything further away only gets its colour
            if where is not None and not where(f.calc_center_median()): continue
            h = (f.calc_center_median() - o).dot(d)
            if not near(f) and h > 0 and above is not None: f[self.lay] = _paint_id(above)
            if not near(f) and h < 0 and below is not None: f[self.lay] = _paint_id(below)
        for k in range(teeth):          # split along the sector borders (each plane makes two of them)
            a = turn + k * 2 * pi / n
            no = d.cross(u * cos(a) + w * sin(a)); fs = pick()
            g = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
            bmesh.ops.bisect_plane(bm, geom=g, plane_co=o, plane_no=no, dist=1e-5)
        for k in range(n):
            a0, a1 = k * 2 * pi / n, (k + 1) * 2 * pi / n; s = 1 if k % 2 else -1
            p0 = o + (u * cos(a0 + turn) + w * sin(a0 + turn)) * r + d * (-s * amp)
            p1 = o + (u * cos(a1 + turn) + w * sin(a1 + turn)) * r + d * (s * amp)
            am = (a0 + a1) / 2 + turn; rd = u * cos(am) + w * sin(am)
            no = (p1 - p0).cross(rd).normalized()
            if no.dot(d) < 0: no = -no
            fs = [f for f in pick() if a0 - 1e-4 <= ang(f.calc_center_median()) <= a1 + 1e-4]
            g = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
            if not g: continue
            bmesh.ops.bisect_plane(bm, geom=g, plane_co=p0, plane_no=no, dist=1e-5)
            fs = [f for f in pick() if a0 - 1e-4 <= ang(f.calc_center_median()) <= a1 + 1e-4]
            for f in fs:
                up = (f.calc_center_median() - p0).dot(no) > 0
                if up and above is not None: f[self.lay] = _paint_id(above)
                if not up and below is not None: f[self.lay] = _paint_id(below)
        return self

    def patch(self, at, axis, outline, col, up=(0, 0, 1), depth=.5):
        """Cuts a marking into the surface: `outline` = [(right, up), ...] around (0, 0) as seen from the front, in order (jagged is good); every ray from the
        middle may cross it only once. `axis` points out of the surface at `at`; only faces that look that way and are nearer than `depth` get the colour."""
        o, d = V(at), V(axis).normalized(); bm = self.bm; y = (V(up) - d * V(up).dot(d)).normalized(); x = y.cross(d)
        pts = [V(p).to_2d() for p in outline]
        if sum(pts[i - 1].x * pts[i].y - pts[i].x * pts[i - 1].y for i in range(len(pts))) < 0: pts.reverse()
        R2 = max(p.length for p in pts) * 1.05; ci = _paint_id(col)
        def loc(p): q = p - o; return V((q.dot(x), q.dot(y))), q.dot(d)
        def near(f):
            c, h = loc(f.calc_center_median()); m = min(loc(v.co)[0].length for v in f.verts)
            return f.normal.dot(d) > .05 and abs(h) < depth and min(m, c.length) < R2 * 1.6
        def cutit(co, no, fs):
            g = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
            if g: bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=1e-6)
        n = len(pts); an = [math.atan2(p.y, p.x) for p in pts]
        def w3(p): return x * p.x + y * p.y
        def sector(f, i):
            c, _ = loc(f.calc_center_median()); a = math.atan2(c.y, c.x); return (a - an[i]) % (2 * pi) <= (an[(i + 1) % n] - an[i]) % (2 * pi)
        bm.normal_update()
        for i in range(n):              # rays from the middle through every point (only on its own side)
            r = w3(pts[i]); cutit(o, d.cross(r), [f for f in bm.faces if near(f) and max(loc(v.co)[0].dot(pts[i]) for v in f.verts) > 0])
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]; no = d.cross(w3(b - a))
            cutit(o + w3(a), no, [f for f in bm.faces if near(f) and sector(f, i)])
        bm.normal_update()
        for f in bm.faces:
            if not near(f): continue
            c, _ = loc(f.calc_center_median())
            for i in range(n):
                if sector(f, i):
                    a, b = pts[i], pts[(i + 1) % n]; e = b - a
                    if e.x * (c.y - a.y) - e.y * (c.x - a.x) > 0: f[self.lay] = ci
                    break
        return self

    def inset(self, where, width, depth=0, col=None):
        """a sunken (depth < 0) or raised panel inside each chosen face"""
        fs = [f for f in self.bm.faces if where(f.calc_center_median(), f.normal)]
        if fs:
            bmesh.ops.inset_individual(self.bm, faces=fs, thickness=width, depth=depth)
            if col is not None:
                i = _paint_id(col)
                for f in fs: f[self.lay] = i
        return self

    def simplify(self, angle=12):
        """melt neighbouring faces that are nearly flat into bigger, irregular ones"""
        bmesh.ops.dissolve_limit(self.bm, angle_limit=rad(angle), verts=self.bm.verts, edges=self.bm.edges)
        return self

    # --- bones
    def bone(self, b):
        """b: name | {name: weight} | fn(Vector) -> {name: weight}"""
        for v in self.bm.verts:
            w = b(v.co) if callable(b) else (b if isinstance(b, dict) else {b: 1})
            t = sum(w.values()) or 1; d = v[self.dl]; d.clear()
            for k, x in sorted(w.items(), key=lambda q: -q[1])[:4]:
                if x / t > .004: d[_bone_id(k)] = x / t
        return self

    def __add__(self, other):
        me = bpy.data.meshes.new('t'); other.bm.to_mesh(me); self.bm.from_mesh(me); bpy.data.meshes.remove(me)
        self.lay = self.bm.faces.layers.int['c']; self.dl = self.bm.verts.layers.deform.verify()
        return self


# ------------------------------------------------------------------ shapes
class R:
    """One ring of a loft: R((x, y, z), rx, ry, col=.., zig=.., sq=2 (2 round .. 5 boxy), turn=deg, rot=(x,y,z) deg, shape=[..] or fn(angle))"""

    def __init__(self, p, rx, ry=None, col=None, zig=0, sq=2, turn=0, rot=None, shape=None):
        self.p, self.rx, self.ry = V(p), rx, rx if ry is None else ry
        self.col, self.zig, self.sq, self.turn, self.rot, self.shape = col, zig, sq, turn, rot, shape


def loft(rings, n=8, col=BONE, cap0=True, cap1=True, jit=0, seed=1, flat=False, side=(1, 0, 0), stagger=False, start=.5):
    """A skin over rings (limbs, bodies, heads, horns, blades of grass ...). A ring with radius 0 is a point. `zig` on a ring with an even `n` gives a jagged colour border.
    The colour of a ring counts from there to the next one. flat=True keeps all rings level, otherwise they stand across the path. rx is along `side`."""
    rnd = random.Random(seed); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); m = len(rings); vs = []; cols = []; cur = col
    for i, r in enumerate(rings):
        if r.col is not None: cur = r.col
        cols.append(_paint_id(cur))
        t = V((0, 0, 1)) if flat else (rings[min(m - 1, i + 1)].p - rings[max(0, i - 1)].p)
        t = t.normalized() if t.length > 1e-6 else V((0, 0, 1))
        s = V(side); x = s - t * s.dot(t)
        if x.length < .15: s = V((0, -1, 0)); x = s - t * s.dot(t)
        x.normalize(); y = t.cross(x)
        if r.rot:
            q = Euler([rad(a) for a in r.rot]).to_matrix(); x, y, t = q @ x, q @ y, q @ t
        if max(r.rx, r.ry) < 1e-5:
            vs.append([bm.verts.new(r.p)]); continue
        row = []
        for k in range(n):
            a = 2 * pi * (k + start + (.5 if stagger and i % 2 else 0)) / n + rad(r.turn); ca, sa = cos(a), sin(a); e = 2 / r.sq
            f = r.shape(a) if callable(r.shape) else (r.shape[k % len(r.shape)] if r.shape else 1)
            px, py = math.copysign(abs(ca) ** e, ca) * r.rx * f, math.copysign(abs(sa) ** e, sa) * r.ry * f
            p = r.p + x * px + y * py + t * (r.zig * (1 if k % 2 else -1))
            if jit: p += V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * jit
            row.append(bm.verts.new(p))
        vs.append(row)
    def face(pts, c):
        try: f = bm.faces.new(pts); f[lay] = c
        except ValueError: pass
    for i in range(m - 1):
        a, b, c = vs[i], vs[i + 1], cols[i]
        if len(a) == 1 and len(b) == 1: continue
        for k in range(n):
            j = (k + 1) % n
            if len(a) == 1: face([a[0], b[j], b[k]], c)
            elif len(b) == 1: face([a[k], a[j], b[0]], c)
            elif stagger:
                if i % 2 == 0: face([a[k], a[j], b[k]], c); face([a[j], b[j], b[k]], c)
                else: face([a[k], a[j], b[j]], c); face([a[k], b[j], b[k]], c)
            else: face([a[k], a[j], b[j], b[k]], c)
    if cap0 and len(vs[0]) > 1: face(list(reversed(vs[0])), cols[0])
    if cap1 and len(vs[-1]) > 1: face(vs[-1], cols[-2] if m > 1 else cols[-1])
    p = Part(bm, None); bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return p


def tube(path, radii, n=6, col=BONE, **k):
    """a loft along points; radii: one number or one per point"""
    if isinstance(radii, (int, float)): radii = [radii] * len(path)
    return loft([R(p, r) for p, r in zip(path, radii)], n, col, **k)


def spike(base, tip, r, n=5, bend=(0, 0, 0), segs=3, col=BONE, tipcol=None, at=.55, zig=0, flat=1, turn=0, seed=1, jit=0, full=.0):
    """horn, claw, tuft, feather, thorn. bend moves the middle; tipcol from `at` (0..1) on with a zigzag; flat < 1 = flattened; full > 0 = fatter in the middle"""
    a, b, d = V(base), V(tip), V(bend); rs = []
    ts = sorted(set([i / segs for i in range(segs + 1)] + ([at] if tipcol else [])))
    for t in ts:
        p = a.lerp(b, t) + d * (4 * t * (1 - t)); q = r * (1 - t) ** .85 * (1 + full * 4 * t * (1 - t))
        if t >= 1: q = 0
        rs.append(R(p, q, q * flat, col=(tipcol if tipcol and t >= at else col), zig=(zig if tipcol and t == at else 0), turn=turn + 7 * t * segs))
    return loft(rs, n if not (tipcol and zig) else n + n % 2, col, jit=jit, seed=seed)


def hull(pts, col=BONE):
    bm = bmesh.new()
    for p in pts: bm.verts.new(p)
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=list({g for g in r['geom_interior'] + r['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=rad(1), verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, col)


def box(size=(1, 1, 1), c=(0, 0, 0), bev=.08, taper=(1, 1), jit=0, seed=1, col=BONE, shear=(0, 0)):
    """a block with chamfered edges; taper = how wide the top is compared to the bottom; `c` is its centre"""
    x, y, z = size[0] / 2, size[1] / 2, size[2] / 2; r = random.Random(seed); pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                kx, ky = (taper[0], taper[1]) if sz > 0 else (1, 1)
                o = V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * jit
                b = min(bev, x * kx * .98, y * ky * .98, z * .98)
                for q in ((x * kx - b, y * ky, z), (x * kx, y * ky - b, z), (x * kx, y * ky, z - b)) if b > 0 else ((x * kx, y * ky, z),):
                    pts.append(V((sx * q[0] + (shear[0] if sz > 0 else 0), sy * q[1] + (shear[1] if sz > 0 else 0), sz * q[2])) + o)
    return hull(pts, col).move(c)


def chunk(size=(1, 1, 1), n=16, seed=1, col=BONE, c=(0, 0, 0), boxy=.5, flatbase=False):
    """a cut stone: the hull of n points between a ball and a box"""
    r = random.Random(seed); pts = []
    for i in range(n):
        while True:
            p = V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))
            if .3 < p.length < 1.2: break
        s = p.normalized(); b = s / max(abs(s.x), abs(s.y), abs(s.z)); q = s.lerp(b, boxy) * r.uniform(.9, 1)
        if flatbase and q.z < -.45: q.z = -.6
        pts.append(V((q.x * size[0] / 2, q.y * size[1] / 2, q.z * size[2] / 2)))
    return hull(pts, col).move(c)


def blob(r=(1, 1, 1), c=(0, 0, 0), sub=2, jit=.1, flat=14, seed=1, col=BONE, fn=None):
    """a soft form with irregular facets (tree crowns, bodies, clouds). r: radius or (x, y, z); fn(unit vector) -> radius factor"""
    if isinstance(r, (int, float)): r = (r, r, r)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); o = V((seed * 7.31, seed * 3.17, seed * 1.93))
    q = Euler((seed * 1.1, seed * 2.3, seed * .7)).to_matrix()
    for v in bm.verts:
        d = q @ v.co.normalized(); k = 1 + jit * 2 * noise.noise(d * 1.7 + o) + jit * noise.noise(d * 4.1 + o)
        if fn: k *= fn(d)
        v.co = V((d.x * r[0], d.y * r[1], d.z * r[2])) * k
    if flat: bmesh.ops.dissolve_limit(bm, angle_limit=rad(flat), verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, col).move(c)


def crystal(base, tip, r, n=6, waist=.62, foot=.55, col=BONE, seed=1, jit=.0, tipcol=None):
    """a pointed crystal: narrow foot, widest at `waist`, then to the tip"""
    a, b = V(base), V(tip); t = random.Random(seed).uniform(0, 60)
    return loft([R(a, r * foot, turn=t), R(a.lerp(b, waist), r, turn=t, col=tipcol or col), R(b, 0)], n, col, jit=jit, seed=seed)


def gem(r=1, h=None, n=6, c=(0, 0, 0), col=BONE, table=.55, up=.38, girdle=1):
    """a cut gem: flat table on top, girdle, point below"""
    h = h or r * 1.5
    return loft([R((0, 0, -h * (1 - up)), 0), R((0, 0, 0), r, turn=0), R((0, 0, h * up), r * table, turn=180 / n)], n, col, cap1=True).move(c)


def _offset(o, d):
    n = len(o); area = sum(o[i][0] * o[(i + 1) % n][1] - o[(i + 1) % n][0] * o[i][1] for i in range(n)); s = 1 if area > 0 else -1; out = []
    for i in range(n):
        a, b, c = V(o[i - 1]).to_2d(), V(o[i]).to_2d(), V(o[(i + 1) % n]).to_2d()
        e, f = (b - a).normalized(), (c - b).normalized(); n0, n1 = V((-e.y, e.x)) * s, V((-f.y, f.x)) * s
        m = n0 + n1; m = m.normalized() if m.length > 1e-4 else n0
        out.append(b + m * min(d / max(.35, m.dot(n0)), d * 2.2))
    return out


def plate(outline, t=.1, bev=.05, col=BONE, edge=None, bulge=0):
    """a flat piece cut from a sheet: outline [(x, z), ...] seen from the front, thickness t along Y, chamfered rim (`edge` = its colour)"""
    n = len(outline); inn = _offset(outline, bev); bm = bmesh.new(); lay = bm.faces.layers.int.new('c')
    c0, c1 = _paint_id(col), _paint_id(edge or col); h = t / 2; k = h * .35
    of = [bm.verts.new((p[0], -k, p[1])) for p in outline]; ob = [bm.verts.new((p[0], k, p[1])) for p in outline]
    f = [bm.verts.new((p.x, -h, p.y)) for p in inn]; b = [bm.verts.new((p.x, h, p.y)) for p in inn]
    def face(q, c): x = bm.faces.new(q); x[lay] = c
    if bulge:
        cx, cz = sum(p.x for p in inn) / n, sum(p.y for p in inn) / n; mf, mb = bm.verts.new((cx, -h - bulge, cz)), bm.verts.new((cx, h + bulge, cz))
    for i in range(n):
        j = (i + 1) % n
        face([of[i], of[j], f[j], f[i]], c1); face([ob[j], ob[i], b[i], b[j]], c1); face([of[j], of[i], ob[i], ob[j]], c1)
        if bulge: face([f[i], f[j], mf], c0); face([b[j], b[i], mb], c0)
    if not bulge: face(f, c0); face(list(reversed(b)), c0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, None)


def blade(outer, inner=None, t=.1, col=STEEL, edge=None, width=.12):
    """a sharpened blade: `outer` is the cutting edge (thickness 0), `inner` the raised flat (same number of points, or it is made `width` inside). (x, z) points, thickness along Y"""
    n = len(outer); inn = [V(p).to_2d() for p in inner] if inner else _offset(outer, width); bm = bmesh.new(); lay = bm.faces.layers.int.new('c')
    c0, c1 = _paint_id(col), _paint_id(edge or col); h = t / 2
    o = [bm.verts.new((p[0], 0, p[1])) for p in outer]; f = [bm.verts.new((p.x, -h, p.y)) for p in inn]; b = [bm.verts.new((p.x, h, p.y)) for p in inn]
    def face(q, c): x = bm.faces.new(q); x[lay] = c
    for i in range(n):
        j = (i + 1) % n; face([o[i], o[j], f[j], f[i]], c1); face([o[j], o[i], b[i], b[j]], c1)
    face(f, c0); face(list(reversed(b)), c0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, None)


def ring(R0, r, seg=12, n=5, col=BONE, ry=None, a0=0, a1=360, jit=0, seed=1, taper=None):
    """a ring lying flat around Z (or a piece of it from a0 to a1 degrees); r = thickness, ry = its height"""
    full = abs(a1 - a0) >= 359.9; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); c = _paint_id(col); rows = []; rnd = random.Random(seed)
    for i in range(seg if full else seg + 1):
        a = rad(a0 + (a1 - a0) * i / seg); k = taper(i / seg) if taper else 1
        rows.append([bm.verts.new(V((cos(a) * (R0 + cos(2 * pi * j / n) * r * k), sin(a) * (R0 + cos(2 * pi * j / n) * r * k), sin(2 * pi * j / n) * (ry or r) * k))
                                  + V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * jit) for j in range(n)])
    m = len(rows)
    for i in range(m if full else m - 1):
        for j in range(n):
            f = bm.faces.new([rows[i][j], rows[(i + 1) % m][j], rows[(i + 1) % m][(j + 1) % n], rows[i][(j + 1) % n]]); f[lay] = c
    if not full:
        for row in (rows[0], rows[-1]): f = bm.faces.new(row); f[lay] = c
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Part(bm, None)


def join(*parts):
    p = parts[0]
    for q in parts[1:]: p + q
    return p


def along(bones, soft=.35):
    """smooth weights for a part that follows a chain: bones = [(name, head, tail), ...]; soft = how far the blend reaches around a joint (part of the bone length)"""
    seg = [(n, V(a), V(b)) for n, a, b in bones]
    def f(co):
        best, bi, bt = 1e9, 0, 0
        for i, (n, a, b) in enumerate(seg):
            d = b - a; t = max(0, min(1, (co - a).dot(d) / max(1e-9, d.length_squared))); q = (a + d * t - co).length
            if q < best - 1e-6: best, bi, bt = q, i, t
        w = {seg[bi][0]: 1.}
        if bt > 1 - soft and bi + 1 < len(seg): k = .5 * smooth((bt - (1 - soft)) / soft); w = {seg[bi][0]: 1 - k, seg[bi + 1][0]: k}
        elif bt < soft and bi > 0: k = .5 * smooth((soft - bt) / soft); w = {seg[bi][0]: 1 - k, seg[bi - 1][0]: k}
        return w
    return f


# ------------------------------------------------------------------ a finished object
class Model:
    """Collects parts, then build() makes one Blender object with baked shade."""

    def __init__(self, name):
        self.name, self.bm = name, bmesh.new(); self.bm.faces.layers.int.new('c'); self.bm.verts.layers.deform.verify(); self.obj = None

    def add(self, part, bone=None):
        """bone: name | {name: weight} | fn(co) (see along()). Returns the part, so it can be mirrored and added again."""
        if bone is not None: part.bone(bone)
        me = bpy.data.meshes.new('t'); part.bm.to_mesh(me); self.bm.from_mesh(me); bpy.data.meshes.remove(me)
        return part

    def both(self, part, bone=None):
        """adds the part and its mirror image (bones ...L / ...R swap)"""
        self.add(part, bone); self.add(part.mirror()); return part

    def build(self, ao=.62, reach=None, ground=True, vary=.035, light=.07, rays=28, seed=3, tris=None, origin=(0, 0, 0)):
        """ao = how dark corners get, reach = how far they look (default: a third of the size), ground = a bit darker near the floor, vary = difference between faces"""
        bm = self.bm; bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE', ngon_method='EAR_CLIP')
        bad = [f for f in bm.faces if f.calc_area() < 1e-9]
        if bad: bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY')
        bm.normal_update(); bm.verts.ensure_lookup_table(); lay = bm.faces.layers.int['c']
        lo = V([min(v.co[i] for v in bm.verts) for i in range(3)]); hi = V([max(v.co[i] for v in bm.verts) for i in range(3)])
        size = max(hi - lo); reach = reach or size * .33; tree = BVHTree.FromBMesh(bm); rnd = random.Random(seed)
        dirs = []
        for i in range(rays):           # even directions on a half ball, more of them near the normal
            u = (i + .5) / rays; r = math.sqrt(u); a = i * 2.39996; dirs.append(V((r * cos(a), r * sin(a), math.sqrt(1 - u))))
        shade = {}; face_k = []; tone = {}
        def plane_tone(f, c):
            n = f.normal; k = (round(n.x * 14), round(n.y * 14), round(n.z * 14), round(c.dot(n) / size * 60))
            if k not in tone: tone[k] = 1 + rnd.uniform(-vary, vary)
            return tone[k]
        for f in bm.faces:
            n = f.normal; x = n.orthogonal().normalized(); y = n.cross(x); mt = Matrix((x, y, n)).transposed(); c = f.calc_center_median()
            glow = _PAINTS[f[lay]][3] < .5; face_k.append(plane_tone(f, c))
            for lp in f.loops:
                if glow or ao <= 0: shade[(f.index, lp.vert.index)] = 1; continue
                p = lp.vert.co.lerp(c, .12) + n * size * .0015; occ = 0
                for d in dirs:
                    hit = tree.ray_cast(p, mt @ d, reach)
                    if hit[0] is not None: occ += (1 - hit[3] / reach)
                a = 1 - ao * min(1, occ / rays * 1.75)
                if ground: a *= .84 + .16 * smooth((lp.vert.co.z - lo.z) / max(1e-6, (hi.z - lo.z) * .45))
                shade[(f.index, lp.vert.index)] = a
        me = bpy.data.meshes.new(self.name); bm.to_mesh(me)
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca
        zoned = any(_PAINTS[f[lay]][4] for f in bm.faces)
        uv = me.uv_layers.new(name='zone') if zoned else None
        dark = V((.30, .25, .46)); bm.faces.ensure_lookup_table()
        for poly in me.polygons:
            f = bm.faces[poly.index]; r, g, b, k, z = _PAINTS[f[lay]]; glow = k < .5; j = 1 if glow else face_k[poly.index]
            up = 0 if glow else f.normal.z
            for li in poly.loop_indices:
                s = shade[(poly.index, me.loops[li].vertex_index)]
                q = [max(0, min(1, ch * j * (1 + light * up) * (dark[i] + (1 - dark[i]) * s))) for i, ch in enumerate((r, g, b))]
                if up < 0: q[2] = min(1, q[2] * (1 - light * .5 * up))
                ca.data[li].color = (_lin(q[0]), _lin(q[1]), _lin(q[2]), k)
                if uv: uv.data[li].uv = ((z + .5) / 16, .5)
        me.attributes.remove(me.attributes['c'])
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o)
        for n, i in sorted(_BONES.items(), key=lambda q: q[1]): o.vertex_groups.new(name=n)
        if V(origin).length: me.transform(Matrix.Translation(-V(origin))); o.location = origin
        self.obj = o; print(f'  {self.name}: {len(me.polygons)} triangles, {tuple(round(x, 2) for x in (hi - lo))}')
        return o


def empty(name, at=(0, 0, 0), rot=(0, 0, 0), parent=None):
    """a named point (socket, grip, tip)"""
    o = bpy.data.objects.new(name, None); o.location = at; o.rotation_euler = [rad(a) for a in rot]; bpy.context.collection.objects.link(o)
    if parent: o.parent = parent
    return o


# ------------------------------------------------------------------ skeleton and animation
def _hermite(keys, t):
    """smooth curve through keys [(time, value, ease)]: slopes from the neighbours, flat at peaks; ease on a key shapes the way TO it"""
    if t <= keys[0][0]: return keys[0][1]
    for i in range(1, len(keys)):
        t1, v1, e = keys[i]
        if t > t1: continue
        t0, v0, _ = keys[i - 1]; h = max(1e-6, t1 - t0); u = (t - t0) / h
        if e == 'hold': return v0 if u < 1 else v1
        if e == 'lin': return v0 + (v1 - v0) * u
        if e == 'in': return v0 + (v1 - v0) * u ** 2.6
        if e == 'out': return v0 + (v1 - v0) * (1 - (1 - u) ** 2.6)
        if e == 'snap': return v0 + (v1 - v0) * (1 - (1 - u) ** 5)
        if e == 'inout': return v0 + (v1 - v0) * smooth(u)
        if e == 'back': s = 1.9; q = u - 1; return v0 + (v1 - v0) * (q * q * ((s + 1) * q + s) + 1)
        if e == 'spring': return v0 + (v1 - v0) * (1 - math.exp(-5.5 * u) * cos(u * 11))
        def slope(k):
            if k <= 0 or k >= len(keys) - 1: return 0
            a, b, c = keys[k - 1], keys[k], keys[k + 1]
            if (b[1] - a[1]) * (c[1] - b[1]) <= 0: return 0
            m = (c[1] - a[1]) / max(1e-6, c[0] - a[0]); lim = 3 * min(abs((b[1] - a[1]) / max(1e-6, b[0] - a[0])), abs((c[1] - b[1]) / max(1e-6, c[0] - b[0])))
            return math.copysign(min(abs(m), lim), m)
        m0, m1 = slope(i - 1) * h, slope(i) * h; u2, u3 = u * u, u * u * u
        return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1
    return keys[-1][1]


def _loop_slopes(keys, dur):
    """for loops: neighbours from the other end, so the curve has no stop at the seam"""
    if len(keys) < 3: return keys
    return [(keys[-2][0] - dur, keys[-2][1], keys[-2][2])] + keys + [(keys[1][0] + dur, keys[1][1], keys[1][2])]


class Rig:
    """bones: [(name, parent or None, head, tail)] (a 5th value: where the bone's own Z axis looks, for sockets). Rotations in clips are in degrees around the MODEL's axes (not the bone's own):
    X: a hanging limb swings back (+) or forward (-), an upright body leans forward (+); Y: rolls to its left (+: its left side goes down); Z: turns to its left (+).
    So 'bend the elbow forward' of an arm that hangs down is (-60, 0, 0). A child is always moved along by its parents."""

    def __init__(self, bones, name='rig'):
        self.bones = [(b[0], b[1], V(b[2]), V(b[3])) for b in bones]; self.head = {b[0]: V(b[2]) for b in bones}; self.parent = {b[0]: b[1] for b in bones}
        self.tail = {b[0]: V(b[3]) for b in bones}; zs = {b[0]: b[4] for b in bones if len(b) > 4}
        a = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, a); bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
        for n, p, h, t in self.bones:
            b = a.edit_bones.new(n); b.head, b.tail = h, t if (t - h).length > 1e-4 else h + V((0, 0, .05))
            if p: b.parent = a.edit_bones[p]
            if n in zs: b.align_roll(V(zs[n]))
        bpy.ops.object.mode_set(mode='OBJECT')
        self.obj = o; self.rest = {b.name: b.matrix_local.to_3x3() for b in a.bones}; self.clips = []
        for pb in o.pose.bones: pb.rotation_mode = 'QUATERNION'
        o.animation_data_create()

    def seg(self, *names):
        """[(name, head, tail)] for along()"""
        return [(n, self.head[n], self.tail[n]) for n in names]

    def bind(self, obj):
        obj.parent = self.obj; m = obj.modifiers.new('rig', 'ARMATURE'); m.object = self.obj
        used = {g.group for v in obj.data.vertices for g in v.groups}
        for g in list(obj.vertex_groups):
            if g.index not in used and g.name not in self.head: pass
        names = {g.index: g.name for g in obj.vertex_groups}
        miss = {names[i] for i in used} - set(self.head)
        if miss: raise Exception(f'{obj.name}: no such bones: {miss}')
        free = [v.index for v in obj.data.vertices if not v.groups]
        if free: raise Exception(f'{obj.name}: {len(free)} points without a bone')
        return obj

    def clip(self, name, dur, keys, loop=False, drag=None, fps=30, add=None):
        """keys: [(time, {bone: pose, ...}, ease)], pose: (rx, ry, rz) or {'r': (..), 'l': (x, y, z) metres in model axes, 's': number or (x, along, z)}.
        A bone keeps its own list of keys: only name it where it changes. ease (optional): auto lin in out inout snap back spring hold.
        loop=True: the last key is made equal to the first for every bone that has no key at `dur`. drag={'tail2': .06}: follows later by so many seconds.
        add(t, name, r, l, s): optional function to change the values at the end (for waves and breathing)."""
        ch = {}
        for k in keys:
            t, pose, ease = k[0], k[1], (k[2] if len(k) > 2 else 'auto')
            for b, p in pose.items():
                if b not in self.head: raise Exception(f'clip {name}: no bone {b}')
                if not isinstance(p, dict): p = {'r': p}
                e = p.get('e', ease)
                for c, d in (('r', (0, 0, 0)), ('l', (0, 0, 0)), ('s', (1, 1, 1))):
                    if c in p:
                        v = p[c]; v = (v, v, v) if isinstance(v, (int, float)) else v
                        for i in range(3): ch.setdefault((b, c), [[], [], []])[i].append((t, float(v[i]), e))
        for (b, c), ax in ch.items():
            for i in range(3):
                ax[i].sort(key=lambda q: q[0])
                if loop:
                    if ax[i][0][0] > 1e-4: ax[i].insert(0, (0, ax[i][-1][1] if ax[i][-1][0] >= dur - 1e-4 else 0, 'auto'))
                    if ax[i][-1][0] < dur - 1e-4: ax[i].append((dur, ax[i][0][1], 'auto'))
                    ax[i] = _loop_slopes(ax[i], dur)
        return self._bake(name, dur, lambda b, t: self._at(ch, drag or {}, b, t, dur, loop, add), {b for b, c in ch} | (set(self.head) if add else set()), fps)

    @staticmethod
    def _at(ch, drag, b, t, dur, loop, add):
        d = drag.get(b, 0); u = t - d
        if loop: u %= dur if t < dur or d else dur + 1
        u = max(0, u); out = []
        for c, z in (('r', 0.), ('l', 0.), ('s', 1.)):
            k = ch.get((b, c)); out.append([_hermite(k[i], u) for i in range(3)] if k else [z, z, z])
        if add:
            q = add(t, b, *out)
            if q: out = q
        return out

    def _bake(self, name, dur, fn, bones, fps=30):
        """fn(bone, t) -> [rotation deg xyz | Quaternion in model axes, offset, scale]"""
        n = max(1, round(dur * fps)); act = bpy.data.actions.new(name); act.use_fake_user = True; act.id_root = 'OBJECT'
        for b in [x[0] for x in self.bones if x[0] in bones]:
            R0 = self.rest[b]; Ri = R0.inverted(); rot, loc, sca = [], [], []; last = None
            for f in range(n + 1):
                r, l, s = fn(b, min(dur, f / fps))
                D = r.to_matrix() if isinstance(r, Quaternion) else Euler([rad(a) for a in r], 'XYZ').to_matrix()
                q = (Ri @ D @ R0).to_quaternion()
                if last and last.dot(q) < 0: q.negate()
                last = q; rot.append(q); loc.append(Ri @ V(l)); sca.append(s)
            path = f'pose.bones["{b}"].'
            def curve(prop, dim, vals, rest):
                if all(abs(v[i] - rest[i]) < 1e-5 for v in vals for i in range(dim)): return
                for i in range(dim):
                    fc = act.fcurves.new(path + prop, index=i, action_group=b); fc.keyframe_points.add(n + 1)
                    co = [x for f in range(n + 1) for x in (f, vals[f][i])]; fc.keyframe_points.foreach_set('co', co)
                    fc.keyframe_points.foreach_set('interpolation', [1] * (n + 1)); fc.update()
            curve('rotation_quaternion', 4, rot, (1, 0, 0, 0)); curve('location', 3, loc, (0, 0, 0)); curve('scale', 3, sca, (1, 1, 1))
        if not act.fcurves:          # a clip in which nothing moves still needs its length
            b = self.bones[0][0]
            fc = act.fcurves.new(f'pose.bones["{b}"].location', index=0, action_group=b); fc.keyframe_points.add(2); fc.keyframe_points.foreach_set('co', [0, 0, n, 0])
        self.clips.append((name, dur)); return act


# ------------------------------------------------------------------ files
def reset():
    """an empty scene (also done when this file is loaded)"""
    import addon_utils
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('io_scene_gltf2')
    bpy.context.scene.render.fps = 30; _BONES.clear()


def export(name, objs=None, clips=True, raw=False):
    """writes assets/<name>.glb (packed: small numbers, meshopt). objs: what to write (default: everything in the scene)"""
    out = os.path.join(ASSETS, name + '.glb'); tmp = os.path.join('/tmp', f'kb_{os.getpid()}_{name}.glb'); os.makedirs(ASSETS, exist_ok=True)
    acts = bpy.data.actions; bpy.context.scene.frame_start = 0; bpy.context.scene.frame_end = int(max([a.frame_range[1] for a in acts] or [1]))
    for o in bpy.data.objects: o.select_set(objs is None or o in objs)
    bpy.ops.export_scene.gltf(filepath=tmp, export_format='GLB', use_selection=True, export_normals=False, export_materials='NONE', export_colors=True, export_yup=True,
                              export_animations=bool(clips and acts), export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_range=False, export_def_bones=False,
                              export_optimize_animation_size=True, export_skins=True, export_morph=False, export_extras=False, export_apply=False, export_anim_slide_to_zero=False)
    r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'pack.mjs'), tmp, out] + (['--raw'] if raw else []), capture_output=True, text=True); os.remove(tmp)
    if r.returncode: raise Exception('pack failed: ' + r.stdout + r.stderr)
    print('  ' + r.stdout.strip()); return out


reset()

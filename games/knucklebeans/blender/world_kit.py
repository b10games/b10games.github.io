"""Tools for the world on top of kb.py: maps (x to the east, y to the north, metres), ground cut out of layers, cliffs, one shade for a whole place, and the data file for the game."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *; import kb, json, numpy as np
from mathutils.geometry import delaunay_2d_cdt
WORLD = os.path.join(ROOT, 'js', 'world')


def n2(x, y, size=20, seed=0): return noise.noise(V((x / size + seed * 17.31, y / size - seed * 9.17, seed * 3.73 + .37)))      # smooth, -1..1
def bump(x, y, cx, cy, r): d = math.hypot(x - cx, y - cy) / r; return 0 if d >= 1 else (1 - d * d) ** 2                      # a soft hill 1..0
def flat(d, r0, r1): return 1 - smooth((d - r0) / (r1 - r0))                                                              # 1 inside of r0, 0 outside of r1
def polar(a, r, cx=0, cy=0): return (cx + sin(rad(a)) * r, cy + cos(rad(a)) * r)                                            # a: degrees from north, to the east


# ------------------------------------------------------------------ lines on the map
def curve(pts, step=1.5, closed=False):
    """a soft line through points, cut into pieces of about `step` metres"""
    P = [V((p[0], p[1])) for p in pts]; n = len(P); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + k) % n] if closed else P[max(0, min(n - 1, i + k))] for k in (-1, 0, 1, 2)); m = max(1, round((c - b).length / step))
        for k in range(m):
            t = k / m; out.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    if not closed: out.append(P[-1])
    return out


def jag(line, amp=.35, seed=1, closed=True, soft=.3):
    """makes a line jagged: every second point goes to the other side"""
    r = random.Random(seed); n = len(line) - (len(line) % 2 if closed else 0); out = []
    for i in range(n):
        a, b = (line[i - 1], line[(i + 1) % n]) if closed else (line[max(0, i - 1)], line[min(n - 1, i + 1)]); d = V(b).to_2d() - V(a).to_2d(); d = d.normalized() if d.length else V((1, 0))
        out.append(V(line[i]).to_2d() + V((-d.y, d.x)) * amp * (1 if i % 2 else -1) * r.uniform(1 - soft, 1 + soft) + d * r.uniform(-.3, .3) * amp)
    return out


def strip(line, w, amp=.3, seed=1, ends=True):
    """the outline of a way along a line; w: width or function(0..1)"""
    n = len(line); L, Rr = [], []
    for i, p in enumerate(line):
        d = (line[min(n - 1, i + 1)] - line[max(0, i - 1)]).normalized(); q = (w(i / (n - 1)) if callable(w) else w) / 2; s = V((-d.y, d.x)); L.append(p + s * q); Rr.append(p - s * q)
    return jag(L, amp, seed, False) + list(reversed(jag(Rr, amp, seed + 1, False)))


def circle(cx, cy, r, n=24, turn=0, jit=0, seed=1):
    q = random.Random(seed); return [V((cx + sin(2 * pi * (i + turn) / n) * (r + q.uniform(-jit, jit)), cy + cos(2 * pi * (i + turn) / n) * (r + q.uniform(-jit, jit)))) for i in range(n)]


def area(poly): return sum(poly[i - 1].x * poly[i].y - poly[i].x * poly[i - 1].y for i in range(len(poly))) / 2


def grow(poly, d):
    """a bigger (d > 0) or smaller outline"""
    P = [V(p).to_2d() for p in poly]; s = 1 if area(P) > 0 else -1; n = len(P); out = []
    for i in range(n):
        e, f = P[i] - P[i - 1], P[(i + 1) % n] - P[i]; e = e.normalized() if e.length else V((1, 0)); f = f.normalized() if f.length else e; a, b = V((e.y, -e.x)) * s, V((f.y, -f.x)) * s; m = a + b; m = m.normalized() if m.length > 1e-3 else a
        out.append(P[i] + m * (d / max(.62, m.dot(a))))
    return out


def inside(poly, X, Y):
    """numpy: which points are inside of an outline"""
    P = np.array([(p[0], p[1]) for p in poly]); x0, y0 = P[:, 0], P[:, 1]; x1, y1 = np.roll(x0, -1), np.roll(y0, -1); r = np.zeros(len(X), bool)
    for a, b, c, d in zip(x0, y0, x1, y1):
        if b != d: r ^= ((b > Y) != (d > Y)) & (X < a + (Y - b) / (d - b) * (c - a))
    return r


def dist(poly, X, Y, closed=True):
    P = np.array([(p[0], p[1]) for p in poly]); r = np.full(len(X), 1e9); n = len(P)
    for i in range(n if closed else n - 1):
        a, b = P[i], P[(i + 1) % n]; e = b - a; l = e @ e or 1e-9; t = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / l, 0, 1); r = np.minimum(r, np.hypot(X - a[0] - t * e[0], Y - a[1] - t * e[1]))
    return r


def one(f, poly, x, y): return f(poly, np.array([x]), np.array([y]))[0]


# ------------------------------------------------------------------ the ground
class Terrain:
    """A floor cut out of layers. height(x, y): the soft shape below everything. Later layers lie on top of earlier ones; every layer has its own level (`off`),
    and a slanting cut face of the width `edge` in the colour `side` around it."""

    def __init__(self, rim, height, col, off=0, space=4.4, seed=1):
        self.rim, self.h, self.space, self.seed = rim, height, space, seed; self.L = [dict(poly=None, col=col, off=off)]; self.dots = []

    def layer(self, poly, col, off=None, edge=0, side=None, name=None):
        if area(poly) < 0: poly = list(reversed(poly))
        self.L.append(dict(poly=poly, outer=grow(poly, edge) if edge else None, col=col, off=off, side=side or col, name=name)); return poly

    def around(self, x, y, r, n=7, gap=.8):
        """extra points around something that stands here, so that its shade is crisp"""
        for q in (r + .05, r + gap): self.dots += [tuple(p) for p in circle(x, y, q, n, turn=q, seed=int(x * 7 + y))]

    def off(self, X, Y, eps=.004):
        r = np.full(len(X), self.L[0]['off'], float); f = np.vectorize(lambda x, y, o: o(x, y))
        for l in self.L[1:]:
            if l['off'] is None: continue
            m = inside(l['poly'], X, Y)
            if eps: m |= dist(l['poly'], X, Y) < eps
            r[m] = f(X[m], Y[m], l['off']) if callable(l['off']) and m.any() else (l['off'] if not callable(l['off']) else 0)
        return r

    def z(self, x, y): return self.h(x, y) + self.off(np.array([float(x)]), np.array([float(y)]), 0)[0]

    def build(self):
        pts, edges = [], []
        def line(p):
            k = len(pts); pts.extend((float(q[0]), float(q[1])) for q in p); edges.extend((k + i, k + (i + 1) % len(p)) for i in range(len(p)))
        line(self.rim)
        for l in self.L[1:]:
            line(l['poly'])
            if l['outer']: line(l['outer'])
        A = np.array(pts); r = random.Random(self.seed); free = []
        X = [p[0] for p in self.rim]; Y = [p[1] for p in self.rim]
        ring = inside
        for x, y in self.dots: free.append((x, y))
        cand = [(r.uniform(min(X), max(X)), r.uniform(min(Y), max(Y))) for _ in range(9000)]; C_ = np.array(cand); ok = inside(self.rim, C_[:, 0], C_[:, 1]) & (dist(self.rim, C_[:, 0], C_[:, 1]) > self.space * .45)
        lines = [l['poly'] for l in self.L[1:]] + [l['outer'] for l in self.L[1:] if l['outer']]
        for p in lines: ok &= dist(p, C_[:, 0], C_[:, 1]) > self.space * .33
        grid = {}
        def near(x, y, d):
            i, j = int(x // self.space), int(y // self.space)
            return any((x - a) ** 2 + (y - b) ** 2 < d * d for u in (-1, 0, 1) for w in (-1, 0, 1) for a, b in grid.get((i + u, j + w), ()))
        for x, y in free: grid.setdefault((int(x // self.space), int(y // self.space)), []).append((x, y))
        for (x, y), o in zip(cand, ok):
            if o and not near(x, y, self.space * r.uniform(.82, 1.1)): grid.setdefault((int(x // self.space), int(y // self.space)), []).append((x, y)); free.append((x, y))
        vs, _, fs, _, _, _ = delaunay_2d_cdt([V(p) for p in pts + free], edges, [], 0, 1e-4)
        X, Y = np.array([v.x for v in vs]), np.array([v.y for v in vs]); O = self.off(X, Y); Z = [self.h(x, y) + o for x, y, o in zip(X, Y, O)]
        tri = [f for f in fs]; cx = np.array([sum(X[i] for i in f) / len(f) for f in tri]); cy = np.array([sum(Y[i] for i in f) / len(f) for f in tri])
        keep = inside(self.rim, cx, cy); col = np.full(len(tri), kb._paint_id(self.L[0]['col']))
        for l in self.L[1:]:
            if l['outer']: col[inside(l['outer'], cx, cy)] = kb._paint_id(l['side'])
            if l['col'] is not None: col[inside(l['poly'], cx, cy)] = kb._paint_id(l['col'])
        bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); bv = [bm.verts.new((x, y, z)) for x, y, z in zip(X, Y, Z)]
        for f, k, c in zip(tri, keep, col):
            if not k: continue
            q = [bv[i] for i in f]
            if (q[1].co - q[0].co).cross(q[2].co - q[0].co).z < 0: q.reverse()
            w = bm.faces.new(q); w[lay] = int(c)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.normal_update(); return Part(bm, None)


# ------------------------------------------------------------------ rock
def outline(n, seed, jit=.18, sharp=.0):
    """the shape list of a crooked n-corner"""
    r = random.Random(seed); return [1 + r.uniform(-jit, jit) + (sharp if i % 2 else 0) for i in range(n)]


def mesa(x, y, r, z0, z1, layers, cap=None, n=9, seed=1, ry=None, turn=None, lean=(0, 0), slope=.10, jit=.05, zig=0):
    """A cut block of rock in layers. layers: [(share of the height, inset in metres, colour, zig)] from below; cap: dict(col, side, h, out, teeth) = a slab of turf or snow with teeth that hang over"""
    q = random.Random(seed); ry = ry or r; turn = q.uniform(0, 360) if turn is None else turn; S = outline(n, seed, .16); H = z1 - z0; rs = []; t = 0; tot = sum(l[0] for l in layers); k0 = 1
    def ring(z, d, col, zg=0, wob=1):
        f = (z - z0) / max(.01, H); s = [v * (1 + q.uniform(-jit, jit) * wob) for v in S]; rs.append(R((x + lean[0] * f, y + lean[1] * f, z), max(.05, r - d - slope * (z - z0)), max(.05, ry - d - slope * (z - z0) * ry / r), col=col, turn=turn, shape=s, zig=zg))
    last = None
    for share, ins, col, zg in [(l + (0,))[:4] for l in layers]:
        a, b = z0 + H * t / tot, z0 + H * (t + share) / tot; t += share
        if last is not None and abs(last - ins) > .02: ring(a + .03, ins, col, zg, .4)
        else: ring(a, ins, col, zg)
        ring(b, ins + q.uniform(-.02, .08), col); last = ins
    top = rs[-1]
    if cap:
        o, h, te = cap.get('out', .3), cap.get('h', .55), cap.get('teeth', .28); base = top.rx; by = top.ry; s = top.shape; c = top.p
        rs[-1] = R(c - V((0, 0, h * .35)), base, by, col=rs[-2].col, turn=turn, shape=s)
        rs += [R(c + V((0, 0, -h * .2)), base + o, by + o, col=cap.get('side', cap['col']), turn=turn, shape=s, zig=te), R(c + V((0, 0, h * .55)), base + o * .8, by + o * .8, col=cap['col'], turn=turn, shape=s), R(c + V((0, 0, h * .8)), base * .8, by * .8, col=cap['col'], turn=turn, shape=[v * (1 + q.uniform(-.1, .1)) for v in s])]
        if cap.get('dome'): rs.append(R(c + V((q.uniform(-.2, .2) * base, q.uniform(-.2, .2) * by, h * .8 + cap['dome'])), base * .3, by * .3, col=cap['col'], turn=turn))
    return loft(rs, n, layers[0][2], flat=True)


def boulder(size, seed, col, top=None, dark=None, n=18, boxy=.45, sink=.25):
    """a cut stone that sits in the ground: lighter on top, darker below"""
    p = chunk(size, n, seed, col, boxy=boxy).move(0, 0, size[2] * (.5 - sink)); p.cut((0, 0, -.12), (0, 0, 1), keep='pos'); p.bm.normal_update()
    if dark: p.paint(dark, lambda c, m: m.z < -.12)
    if top: p.paint_top(top, .62)
    return p


# ------------------------------------------------------------------ a place: many parts, one shade
class Place:
    """Collects parts per object. ghost(): only casts shade (things the game puts there itself)."""

    def __init__(self): self.bm, self.g = {}, []; self.data = dict(solids=[], props={}, edge=[])

    def add(self, part, obj='scenery'):
        b = self.bm.get(obj)
        if not b: b = self.bm[obj] = bmesh.new(); b.faces.layers.int.new('c')
        me = bpy.data.meshes.new('t'); part.bm.to_mesh(me); b.from_mesh(me); bpy.data.meshes.remove(me); return part

    def ghost(self, part): self.g.append(part)

    def circle(self, x, y, r): self.data['solids'].append([round(x, 2), round(-y, 2), round(r, 2)])

    def box(self, x, y, w, d, turn=0):
        """half sizes, turned by degrees (as in Blender around Z)"""
        self.data['solids'].append([round(x, 2), round(-y, 2), round(w, 2), round(d, 2), round(rad(turn), 3)])

    def prop(self, name, x, y, z, turn=0, s=1, sy=1, model=None, solid=0):
        self.data['props'].setdefault(name, []).extend([round(x, 2), round(z, 3), round(-y, 2), round(rad(turn % 360), 2), round(s, 3), round(sy, 3)])
        if model: self.ghost(model.copy().scale(s, s, s * sy).rot(0, 0, turn).move(x, y, z))
        if solid: self.circle(x, y, solid * s)

    def build(self, reach=8, ao=.72, rays=32, vary=.03, light=.07, seed=3, opts={}):
        """makes the objects; opts: {object name: dict(ao=, vary=, reach=)}"""
        V3, F3 = [], []
        for b in list(self.bm.values()) + [p.bm for p in self.g]:
            bmesh.ops.triangulate(b, faces=b.faces, quad_method='SHORT_EDGE', ngon_method='EAR_CLIP'); b.verts.index_update(); k = len(V3); V3 += [v.co.copy() for v in b.verts]; F3 += [[k + v.index for v in f.verts] for f in b.faces]
        tree = BVHTree.FromPolygons(V3, F3, all_triangles=True); rnd = random.Random(seed); out = []; dirs = []
        for i in range(rays): u = (i + .5) / rays; r = math.sqrt(u); a = i * 2.39996; dirs.append(V((r * cos(a), r * sin(a), math.sqrt(1 - u))))
        dark = (.30, .25, .46)
        for name, bm in self.bm.items():
            o_ = dict(ao=ao, vary=vary, reach=reach, light=light, fade=None); o_.update(opts.get(name, {})); bad = [f for f in bm.faces if f.calc_area() < 1e-7]
            if bad: bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY')
            bm.normal_update(); lay = bm.faces.layers.int['c']; tone = {}; cols = []; rc = o_['reach']; memo = {}
            for f in bm.faces:
                n = f.normal; x = n.orthogonal().normalized(); y = n.cross(x); c = f.calc_center_median(); r, g, b, k, z = kb._PAINTS[f[lay]]; glow = k < .5
                key = (round(n.x * 20), round(n.y * 20), round(n.z * 20), round(c.dot(n) * 4)); j = 1 if glow else tone.setdefault(key, 1 + rnd.uniform(-o_['vary'], o_['vary']))
                for v in f.verts:
                    s = 1
                    if not glow and o_['ao'] > 0:
                        mk = (v.index, key); s = memo.get(mk)
                        if s is None:
                            p = v.co.lerp(c, min(.12, .25 / max(.01, (v.co - c).length))) + n * .012; occ = 0
                            for d in dirs:
                                h = tree.ray_cast(p, x * d.x + y * d.y + n * d.z, rc)
                                if h[0] is not None: occ += 1 - h[3] / rc
                            s = memo[mk] = 1 - o_['ao'] * min(1, occ / rays * 1.6)
                    up = 0 if glow else n.z; q = [max(0, min(1, ch * j * (1 + o_['light'] * up) * (dark[i] + (1 - dark[i]) * s))) for i, ch in enumerate((r, g, b))]
                    if up < 0: q[2] = min(1, q[2] * (1 - o_['light'] * .5 * up))
                    if o_['fade'] and not glow: t = o_['fade'](v.co); q = [q[i] + (t[1][i] - q[i]) * t[0] for i in range(3)]
                    cols.append((kb._lin(q[0]), kb._lin(q[1]), kb._lin(q[2]), k))
            me = bpy.data.meshes.new(name); bm.to_mesh(me); [me.uv_layers.remove(u) for u in list(me.uv_layers) if u.name != 'zone']; ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca; ca.data.foreach_set('color', [w for c in cols for w in c]); me.attributes.remove(me.attributes['c'])
            o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); out.append(o); print(f'  {name}: {len(me.polygons)} triangles')
        return out

    def save(self, name, **more):
        """js/world/<name>.js: outlines, solids and where the props stand, measured from the middle of the region"""
        d = {**self.data, **more}; n = {k: len(v) // 6 for k, v in d['props'].items()}
        with open(os.path.join(WORLD, name + '.js'), 'w') as f: f.write(f'// Written by blender/world_{name}.py. props: x, y, z, turn, size, stretch; solids: x, z, r or x, z, half width, half depth, turn\nexport default ' + json.dumps(d, separators=(',', ':')) + ';\n')
        print('  props', n, 'solids', len(d['solids']))

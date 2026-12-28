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


def crag(x, y, w, d, z0, z1, seed, cols, snow=.62, n=10, sharp=.2, lean=None, root=0):
    """a cut mountain: ridges and gullies in turn, snow with a jagged lower edge. cols: foot, rock, snow. root: only the point of rock that hangs down below it, so long"""
    q = random.Random(seed); S = [(1 + sharp if i % 2 else 1 - sharp * .7) + q.uniform(-.1, .1) for i in range(n)]; t = q.uniform(0, 60); H = z1 - z0; l = V(lean) if lean else V((q.uniform(-.12, .12) * w, 0))
    if root: return loft([R((x - l.x, y - l.y, z0 - root), w * .22, d * .22, turn=t, shape=S), R((x, y, z0), w, d, turn=t, shape=S)], n, cols[0], flat=True, cap1=False)
    return loft([R((x, y, z0), w, d, col=cols[0], turn=t, shape=S), R((x + l.x * .3, y + l.y * .3, z0 + H * .38), w * .66, d * .66, col=cols[1], turn=t + 3, shape=S), R((x + l.x * .7, y + l.y * .7, z0 + H * snow), w * .36, d * .36, col=cols[2], turn=t + 5, shape=S, zig=H * .035), R((x + l.x, y + l.y, z0 + H * .86), w * .13, d * .13, turn=t + 9, shape=S), R((x + l.x * 1.1, y + l.y * 1.1, z1), 0)], n, cols[1], flat=True, cap0=False)


def cluster(at, specs, seed=1, n=6):
    """great crystals out of one spot. specs: (direction, tilt, length, thickness, colour)"""
    o = V(at); P = []
    for i, (a, t, h, w, c) in enumerate(specs): d = V((sin(rad(t)) * sin(rad(a)), sin(rad(t)) * cos(rad(a)), cos(rad(t)))); b = o + V((sin(rad(a)), cos(rad(a)), 0)) * w * .8 * (i > 0); P.append(crystal(b - d * h * .12, b + d * h, w, n, .70, .78, c, seed + i))
    return join(*P)


def split(part, cols):
    """takes the faces with these colours out of a part and returns them as a new part"""
    ids = {kb._paint_id(c) for c in cols}; new = part.copy(); l0, l1 = part.bm.faces.layers.int['c'], new.bm.faces.layers.int['c']
    bmesh.ops.delete(part.bm, geom=[f for f in part.bm.faces if f[l0] in ids], context='FACES'); bmesh.ops.delete(new.bm, geom=[f for f in new.bm.faces if f[l1] not in ids], context='FACES'); return new


_box, _loft = box, kb.loft
def loft(*a, **k):
    """kb.loft that never comes out inside out"""
    p = _loft(*a, **k)
    if p.bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(p.bm, faces=p.bm.faces)
    return p


kb.loft = loft
def box(size=(1, 1, 1), c=(0, 0, 0), bev=.08, taper=(1, 1), jit=0, seed=1, col=BONE, shear=(0, 0)):
    """like kb.box, but small bars (bevel under 5 cm) are plain: 12 triangles instead of 44"""
    if bev > .045: return _box(size, c, bev, taper, jit, seed, col, shear)
    r = random.Random(seed); x, y, z = [v / 2 for v in size]; return hull([(a * x * (taper[0] if k > 0 else 1) + r.uniform(-jit, jit), b * y * (taper[1] if k > 0 else 1) + r.uniform(-jit, jit), k * z) for a in (-1, 1) for b in (-1, 1) for k in (-1, 1)], col).move(*c)


def bands(part, levels, tilt=(.03, .02)):
    """layers of rock that go through everything at the same height: levels [(z, colour from there on)], from below"""
    for z, _ in levels[1:]: part.cut((0, 0, z), (tilt[0], tilt[1], 1))
    n = V((tilt[0], tilt[1], 1)).normalized()
    for z, c in levels: part.paint(c, lambda p, m: (p - V((0, 0, z))).dot(n) > -.01)
    return part


def skirt(rim, f, rows, seed=1):
    """the outside of a plateau, down into the mist. rows: (height, out, how uneven, zigzag, colour above it)"""
    r = random.Random(seed); n = len(rim); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); prev = [bm.verts.new((p.x, p.y, f(p.x, p.y))) for p in rim]; w = [r.uniform(-1, 1) for _ in rim]; w = [(w[i - 1] + w[i] * 2 + w[(i + 1) % n]) / 4 for i in range(n)]
    for dz, out, amp, zig, col in rows:
        row = []
        for i, p in enumerate(rim): d = p.normalized(); s = out + w[i] * amp + r.uniform(-.1, .1) * abs(amp); row.append(bm.verts.new((p.x + d.x * s, p.y + d.y * s, f(p.x, p.y) * (1 if dz > -3 else 0) + dz + (zig if i % 2 else -zig) + r.uniform(-.06, .06) * abs(dz) * .5)))
        for i in range(n): j = (i + 1) % n; x = bm.faces.new((prev[i], prev[j], row[j], row[i])); x[lay] = kb._paint_id(col)
        prev = row
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


def _sheet(rows, uvs, cols, seed, up=None):
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); uv = bm.loops.layers.uv.new('zone'); r = random.Random(seed); cs = [kb._paint_id(c) for c in cols]; v = [[bm.verts.new(p) for p in row] for row in rows]; at = {v[i][k]: uvs[i][k] for i in range(len(rows)) for k in range(len(rows[0]))}
    for i in range(len(rows) - 1):
        for k in range(len(rows[0]) - 1):
            a, b, c, d = v[i][k], v[i][k + 1], v[i + 1][k + 1], v[i + 1][k]
            for t in ((a, c, b), (a, d, c)) if (i + k) % 2 else ((a, d, b), (b, d, c)): f = bm.faces.new(t); f[lay] = r.choice(cs)
    bm.normal_update()
    if up is not None and sum(f.normal.dot(V(up)) * f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for f in bm.faces:
        for l in f.loops: l[uv].uv = at[l.vert]
    return Part(bm, None)


WATERS = tuple(C(c, 'satin') for c in ('#35bdb9', '#45cbc3', '#2fb0b4'))
def ribbon(line, w, z, cols=WATERS, seed=4, step=1.6):
    """water that runs along a line; z(x, y): its level; uv: metres along it / 128, 0..1 across"""
    r = random.Random(seed); n = len(line); rows = []
    for i, p in enumerate(line): d = (line[min(n - 1, i + 1)] - line[max(0, i - 1)]).normalized(); s = V((-d.y, d.x)); rows.append([(p.x + s.x * w * k + r.uniform(-.2, .2) * (abs(k) < 1), p.y + s.y * w * k + r.uniform(-.2, .2) * (abs(k) < 1), z(p.x, p.y)) for k in (-1, -.35, .3, 1)])
    return _sheet(rows, [[(i * step / 128, k / 3) for k in range(4)] for i in range(n)], cols, seed, (0, 0, 1))


def pool(cx, cy, r, z, cols=WATERS, seed=4, n=18):
    q = random.Random(seed); rows = [[(cx + sin(2 * pi * i / n) * r * k * q.uniform(.96, 1.04), cy + cos(2 * pi * i / n) * r * k * q.uniform(.96, 1.04), z) for i in range(n)] for k in (1, .55, .1)]
    for row in rows: row.append(row[0])
    return _sheet(rows, [[(.97 + i / n * .029, v) for i in range(n + 1)] for v in (0, .25, .5)], cols, seed, (0, 0, 1))


def fall(x, y, z0, z1, w, turn, out=.8, cols=tuple(C(c, 'satin') for c in ('#45cbc3', '#7fe3d6', '#35bdb9')), seed=8, m=7):
    """falling water (or ice) that looks to -Y before it is turned"""
    r = random.Random(seed); rows = [[((k / 3 - .5) * w * (1 + .18 * i / m) + r.uniform(-.12, .12), -out * smooth(i / m * 3) - r.uniform(0, .35) * (k in (1, 2)) - i / m * .5, z0 + (z1 - z0) * i / m) for k in range(4)] for i in range(m + 1)]
    return _sheet(rows, [[(.5 + i * abs(z1 - z0) / m / 200, k / 3) for k in range(4)] for i in range(m + 1)], cols, seed, (0, -1, 0)).rot(0, 0, turn).move(x, y, 0)


def strokes(n, w, h, at, turn, col, seed=1):
    """marks of a chisel on a rough face that looks to -Y"""
    r = random.Random(seed); return join(*[box((.07, .10, r.uniform(.35, .7) * h), (0, 0, 0), .02, col=col).rot(0, r.uniform(18, 34), 0).move((i / (n - 1) - .5) * w + r.uniform(-.05, .05), 0, r.uniform(-.15, .15) * h) for i in range(n)]).rot(0, 0, turn).move(at)


def rope(a, b, sag=1, r=.05, col='#7a5a44', n=5):
    A, B = V(a), V(b); return tube([A.lerp(B, i / n) - V((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)], r, 3, col, cap0=False, cap1=False)


def pillar(seed, stone, dark, b1, b2, light, glow):
    """one side of a gate: a crooked monolith with a glowing stone on top"""
    A = [loft([R((0, 0, -1), 1.75, 1.55, col=dark), R((0, 0, .9), 1.6, 1.42, turn=3), R((0, 0, 1.0), 1.28, 1.12, col=stone, turn=3), R((.05, 0, 3.6), 1.12, 1.0, col=b1, turn=7, zig=.14), R((.06, 0, 4.3), 1.08, .96, col=light, turn=7, zig=.14), R((.16, 0, 6.6), .92, .82, turn=10), R((.18, 0, 6.7), 1.22, 1.08, col=b2, turn=10), R((.2, 0, 7.3), 1.12, 1.0, col=stone, turn=10), R((.24, 0, 7.9), .6, .54, turn=14)], 6, stone, flat=True, jit=.05, seed=seed),
         crystal((.26, 0, 8.1), (.3, 0, 10.3), .52, 6, .45, .25, glow)]
    for i, z in enumerate((1.5, 3.4, 5.0)): A += [plate([(-.12, 0), (.12, .1), (.16, .9), (0, 1.15), (-.16, .8)], .1, .03, glow).rot(-3).move(-.1 + .1 * i, -1.13 + .07 * i, z)]
    return join(*A)


# ------------------------------------------------------------------ a place: many parts, one shade
DARK = (.30, .25, .46)
def bake(parts, ghosts=(), reach=8, ao=.72, rays=28, opts={}, floor=None, hide=()):
    """Shades parts {name: bmesh} together and makes objects of them. All faces of one colour that meet in a corner at less than about 45 degrees share one shade there: few numbers, small files.
    The small differences between facets come from the shader (js/world/mats.js). opts: {name: dict(ao, reach, gain, fade)}; floor: a Terrain, what lies below it is thrown away; hide: names of objects that lose their buried faces."""
    if floor:
        rim = floor.rim; hf = np.vectorize(floor.h, otypes=[float])
        for n in hide:
            b = parts[n]; b.verts.index_update(); A = np.array([v.co for v in b.verts]); m = inside(rim, A[:, 0], A[:, 1]); low = np.zeros(len(A), bool)
            if m.any(): X, Y = A[m, 0], A[m, 1]; low[m] = A[m, 2] < hf(X, Y) + floor.off(X, Y, 0) - .04
            bmesh.ops.delete(b, geom=[f for f in b.faces if all(low[v.index] for v in f.verts)], context='FACES')
    V3, F3 = [], []
    for b in list(parts.values()) + list(ghosts):
        bmesh.ops.triangulate(b, faces=b.faces, quad_method='SHORT_EDGE', ngon_method='EAR_CLIP'); bad = [f for f in b.faces if f.calc_area() < 1e-7]
        if bad: bmesh.ops.delete(b, geom=bad, context='FACES')
        b.verts.index_update(); b.normal_update(); k = len(V3); V3 += [v.co.copy() for v in b.verts]; F3 += [[k + v.index for v in f.verts] for f in b.faces]
    tree = BVHTree.FromPolygons(V3, F3, all_triangles=True); out = []; dirs = []
    for i in range(rays): u = (i + .5) / rays; r = math.sqrt(u); a = i * 2.39996; dirs.append(V((r * cos(a), r * sin(a), math.sqrt(1 - u))))
    for name, bm in parts.items():
        o = dict(ao=ao, reach=reach, gain=1, fade=None); o.update(opts.get(name, {})); lay = bm.faces.layers.int['c']; rc = o['reach']; memo = {}; sets = {}; gone = []; faces = []
        for f in bm.faces:
            n = f.normal; x = n.orthogonal().normalized(); y = n.cross(x); c = f.calc_center_median(); pid = f[lay]; glow = kb._PAINTS[pid][3] < .5; key = (round(n.x * 20), round(n.y * 20), round(n.z * 20), round(c.dot(n) * 4)); mine = []; shut = 0
            def look(p):
                occ = hit = 0
                for d in dirs:
                    h = tree.ray_cast(p, x * d.x + y * d.y + n * d.z, rc)
                    if h[0] is not None: occ += 1 - h[3] / rc; hit += 1
                return 1 - min(1, occ / rays * 1.6), hit == rays
            for v in f.verts:
                mk = (v.index, key); q = memo.get(mk)
                if q is None: q = memo[mk] = look(v.co.lerp(c, min(.12, .25 / max(.01, (v.co - c).length))) + n * .012)
                shut += q[1]; mine.append((v, q[0]))
            if shut == 3 and name in hide and all(look(c.lerp(v.co, t) + n * .012)[1] for v in f.verts for t in (0, .5)): gone.append(f); continue
            row = []
            for v, q in mine:
                G = sets.setdefault((v.index, pid), []); g = next((g for g in G if g[0].normalized().dot(n) > .7), None)
                if not g: g = [V((0, 0, 0)), 0, 0]; G.append(g)
                w = f.calc_area() ** .5; g[0] += n * w; g[1] += q * w; g[2] += w; row.append((g, v.co))
            faces.append((row, kb._PAINTS[pid], glow))
        if gone: bmesh.ops.delete(bm, geom=gone, context='FACES')
        cols = []
        for row, (r, g_, b_, k, z), glow in faces:
            for g, co in row:
                q3 = 1 if glow else 1 - o['ao'] * (1 - round(g[1] / g[2] * 30) / 30); q = [max(0, min(1, ch * o['gain'] * (DARK[i] + (1 - DARK[i]) * q3))) if not glow else ch for i, ch in enumerate((r, g_, b_))]
                if o['fade'] and not glow: t = o['fade'](co); q = [q[i] + (t[1][i] - q[i]) * round(t[0] * 40) / 40 for i in range(3)]
                cols.append((kb._lin(q[0]), kb._lin(q[1]), kb._lin(q[2]), k))
        me = bpy.data.meshes.new(name); bm.to_mesh(me); [me.uv_layers.remove(u) for u in list(me.uv_layers) if u.name != 'zone' or not name.startswith('water')]; ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca; ca.data.foreach_set('color', [w for c in cols for w in c]); me.attributes.remove(me.attributes['c'])
        ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); out.append(ob); print(f'  {name}: {len(me.polygons)} triangles' + (f', {len(gone)} buried ones left out' if gone else ''))
    return out


class Place:
    """Collects parts per object. ghost(): only casts shade (things the game puts there itself)."""

    def __init__(self): self.bm, self.g, self.T = {}, [], None; self.data = dict(solids=[], props={}, edge=[])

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

    def build(self, floor=None, hide=('scenery', 'skirt'), **k): return bake(self.bm, [p.bm for p in self.g], floor=floor, hide=[h for h in hide if h in self.bm], **k)

    def save(self, name, **more):
        """js/world/<name>.js: outlines, solids and where the props stand, measured from the middle of the region"""
        d = {**self.data, **more}; n = {k: len(v) // 6 for k, v in d['props'].items()}
        with open(os.path.join(WORLD, name + '.js'), 'w') as f: f.write(f'// Written by blender/world_{name}.py. props: x, y, z, turn, size, stretch; solids: x, z, r or x, z, half width, half depth, turn\nexport default ' + json.dumps(d, separators=(',', ':')) + ';\n')
        print('  props', n, 'solids', len(d['solids']))


NOGROUND = ('grass', 'flower', 'reed', 'tuft', 'soft')       # small, bend, no shadow on the ground


def props(lib, file):
    """writes a library of props { name: function } to assets/<file>.glb: one object each, standing on z = 0"""
    for name, fn in lib.items():
        soft = name.startswith(NOGROUND); g = bmesh.new(); bmesh.ops.create_grid(g, x_segments=1, y_segments=1, size=60); bake({name: fn().bm}, [] if soft else [g], ao=.45 if soft else .62, reach=.3 if soft else 2.2, rays=24)
    export(file)


class Region(Place):
    """What all regions share. ways: directions (degrees from north to the east) of the bridges, 48 m from the middle, with the height of the floor there."""

    def __init__(self, seed, ways, r=46, dents=(), wob=(2.2, 1.0), lib=None):
        super().__init__(); self.lib = lib or {}; self.q = random.Random(seed); self.seed, self.ways, self.r, self.dents, self.wob, self.models = seed, ways, r, dents, wob, {}; self.dir = {a: V((sin(rad(a)), cos(rad(a)))) for a, _ in ways}

    def edge(self, a):
        """how far one can walk in a direction"""
        a = (a + 180) % 360 - 180; r = self.r + self.wob[0] * n2(sin(rad(a)) * 3, cos(rad(a)) * 3, 1, self.seed) + self.wob[1] * n2(sin(rad(a)) * 9, cos(rad(a)) * 9, 1, self.seed + 2)
        for c, w, d in self.dents: r -= d * math.exp(-(((a - c + 180) % 360 - 180) / w) ** 2)
        for c, _ in self.ways: w = math.exp(-(((a - c + 180) % 360 - 180) / 7) ** 2); r = r * (1 - w) + 47 * w
        return r

    def level(self, x, y, h):
        """a height that becomes flat where the bridges begin"""
        for a, z in self.ways: w = flat((V((x, y)) - self.dir[a] * 48).length, 5, 16); h = h * (1 - w) + z * w
        return h

    def rim(self, wall=lambda a: False, n=132, lip=1.5, wide=3.5, jagged=.35):
        out = []; self.wall = wall
        for i in range(n):
            a = i * 360 / n; g = [c for c, _ in self.ways if abs((a - c + 180) % 360 - 180) < 5.2]
            if g: d = self.dir[g[0]]; out.append(d * 48.05 + V((d.y, -d.x)) * math.tan(rad((a - g[0] + 180) % 360 - 180)) * 48.05)
            else: out.append(V(polar(a, self.edge(a) + (wide if wall(a) else lip + jagged * (1 if i % 2 else -1)))))
        self.rim_ = out; self.data['edge'] = [round(v, 2) for a in range(0, 360, 4) for v in (lambda p: (p[0], -p[1]))(polar(a, self.edge(a)))]; return out

    def free_way(self, a, w): return all(abs((a - c + 180) % 360 - 180) > w for c, _ in self.ways)

    def model(self, name):
        from world_props import LIB
        return self.models.get(name) or self.models.setdefault(name, (self.lib.get(name) or LIB[name])())

    def stand(self, name, x, y, turn=None, s=1, sy=1, solid=0, sink=0, z=None):
        self.prop(name, x, y, (self.T.z(x, y) if z is None else z) - sink, self.q.uniform(0, 360) if turn is None else turn, s, sy, self.model(name), solid)
        if solid and z is None: self.T.around(x, y, solid * s)

    def taken(self, x, y, m=.25): return any(math.hypot(x - s[0], -y - s[1]) < (s[2] if len(s) == 3 else max(s[2], s[3])) + m for s in self.data['solids'])

    def scatter(self, n, want, pick, avoid=(), gap=.35, tries=7000):
        """small things: want(x, y, near) -> 0..1 how much is wanted there (near: 0..1 close to the edge or to something that stands there), pick(random, x, y, edge distance) -> name"""
        q = self.q; k = 0
        for _ in range(tries):
            a, d = q.uniform(0, 360), math.sqrt(q.random()) * 52; x, y = polar(a, d); e = self.edge(a) - d; near = max(0, 1 - abs(e) / 7, .9 if any(math.hypot(x - s[0], -y - s[1]) < s[2] + 1.6 for s in self.data['solids'] if len(s) == 3) else 0); X, Y = np.array([x]), np.array([y])
            if q.random() > want(x, y, near) or not inside(self.rim_, X, Y)[0] or dist(self.rim_, X, Y)[0] < .5 or self.taken(x, y) or any(inside(p, X, Y)[0] or dist(p, X, Y)[0] < gap for p in avoid): continue
            self.prop(pick(q, x, y, e), x, y, self.T.z(x, y), q.uniform(0, 360), q.uniform(.8, 1.35), q.uniform(.85, 1.25)); k += 1
            if k >= n: break
        return k

    def save(self, name, **more):
        """closes the narrow pockets between things and the edge before it writes"""
        for s in list(self.data['solids']):
            if len(s) == 3: x, y, r = s[0], -s[1], s[2]; a, d = math.degrees(math.atan2(x, y)), math.hypot(x, y); e = self.edge(a); g = e - d - r; (d > 20 and -r < g < 1.1) and self.circle(*polar(a, e), max(.4, g + .25))
        super().save(name, **more)

    def gate(self, a, part, z=0, r=1.75):
        """two pillars at a way"""
        d = self.dir[a]; side = V((d.y, -d.x))
        for s in (-1, 1): p = d * 47.2 + side * s * 5.6; self.add(part(s).scale(-s, 1, 1).rot(0, 0, -a + s * 14).move(p.x, p.y, z)); self.circle(p.x, p.y, r)

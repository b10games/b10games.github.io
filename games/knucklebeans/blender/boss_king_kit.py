"""What all figures of the Unfinished King share: his colours, hewn stone, his head and crown."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

IV, IVD = C('#f3ebdc', 'satin'), C('#d9cedb', 'satin')            # polished marble, its shaded parts
RAW, RAWL, RAWD = C('#b9adc6'), C('#d2c8d6'), C('#8b82a8')        # marble as it came out of the mountain, fresh cuts, old cuts
NAVY, NAVYL, NAVYD = C('#26327a', 'satin'), C('#3a4a9e', 'satin'), C('#161c47')
GO, GOD = C('#f5b83d', 'gold'), C('#b9741f', 'gold')
ROSE, ROSES, HOT = C('#ff4d8d', 'glow'), C('#e23a7c', 'soft'), C('#ff9cc0', 'hot')
DARK = C('#2a2145')


# ------------------------------------------------------------------ stone
def chop(p, co, no, col=None):
    """one stroke of the chisel: takes away everything on the side `no` points to and closes the cut"""
    bm = p.bm; co, no = V(co), V(no).normalized(); g = bm.verts[:] + bm.edges[:] + bm.faces[:]
    r = bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=1e-5, clear_outer=True)
    e = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
    if e:
        for f in bmesh.ops.holes_fill(bm, edges=e, sides=0)['faces']: f[p.lay] = kb_paint(col if col is not None else RAWL)
    bm.normal_update(); return p


def kb_paint(c):
    import kb
    return kb._paint_id(c)


def hew(p, n=8, d=.12, seed=1, cols=(RAWL, RAW, RAWD), where=None):
    """n strokes along the sharp edges of a convex block, up to d deep: nothing stays square"""
    r = random.Random(seed)
    for i in range(n):
        bm = p.bm; bm.normal_update(); es = []
        for e in bm.edges:
            if len(e.link_faces) != 2 or e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) < .5: continue
            m = (e.verts[0].co + e.verts[1].co) / 2
            if where and not where(m): continue
            es.append((e.calc_length(), e))
        if not es: break
        es.sort(key=lambda q: -q[0]); _, e = es[min(len(es) - 1, int(r.random() ** 1.6 * len(es)))]
        a, b = e.verts[0].co.copy(), e.verts[1].co.copy(); n1, n2 = e.link_faces[0].normal.copy(), e.link_faces[1].normal.copy(); w = r.uniform(.25, .75)
        no = (n1 * w + n2 * (1 - w) + (b - a).normalized() * r.uniform(-.35, .35)).normalized(); co = a.lerp(b, r.uniform(.2, .8)) - no * d * r.uniform(.35, 1)
        chop(p, co, no, r.choice(cols))
    return p


def slab(pts, col=RAW, n=6, d=.1, seed=1, **k):
    """a hewn block from its corner points"""
    return hew(hull(pts, col), n, d, seed, **k)


def brick(x, y, z, col=RAW, n=6, d=.1, seed=1, skew=.05, **k):
    """a hewn block between (x0, x1), (y0, y1), (z0, z1) with crooked corners"""
    r = random.Random(seed * 7 + 1); s = skew * min(x[1] - x[0], y[1] - y[0], z[1] - z[0])
    return slab([V((a, b, c)) + V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * s for a in x for b in y for c in z], col, n, d, seed, **k)


def skin(part, pts, w=.1, col=ROSE, look=(0, -1, 0), off=.012, seed=1, step=.25, deep=5.):
    """a jagged glowing crack that lies on the surface of `part`: pts = way across it, seen against the direction `look`"""
    tree = BVHTree.FromBMesh(part.bm); r = random.Random(seed); look = V(look).normalized(); way = []; L = 0
    for i in range(len(pts) - 1):
        a, b = V(pts[i]), V(pts[i + 1]); k = max(1, round((b - a).length / step))
        for j in range(k): way.append(a.lerp(b, j / k))
    way.append(V(pts[-1])); hits = []
    for p in way:
        h = tree.ray_cast(p + look * deep, -look, deep * 3)
        if h[0] is not None: hits.append((h[0], h[1]))
    if len(hits) < 2: return Part(None, col)
    bm = bmesh.new(); m = len(hits); rows = []
    for i, (p, n) in enumerate(hits):
        t = (hits[min(m - 1, i + 1)][0] - hits[max(0, i - 1)][0]).normalized(); s = n.cross(t).normalized(); q = 0 if i in (0, m - 1) else w * r.uniform(.6, 1.15) * (.55 + .45 * sin(pi * i / (m - 1)))
        o = p + n * off + s * r.uniform(-.3, .3) * q; rows.append([bm.verts.new(o)] if q == 0 else [bm.verts.new(o + s * q / 2), bm.verts.new(o - s * q / 2)])
    for a, b in zip(rows, rows[1:]):
        f = bm.faces.new(a + b[::-1] if len(a) + len(b) > 2 else a + b)
        f.normal_update()
        if f.normal.dot(hits[rows.index(a)][1]) < 0: f.normal_flip()
    return Part(bm, col)


def mesh(points, faces, col=IV):
    """a skin from a list (or dict) of points and faces of their names; a face may end with a colour"""
    bm = bmesh.new(); names = points if isinstance(points, dict) else dict(enumerate(points)); vs = {k: bm.verts.new(p) for k, p in names.items()}; p = Part(bm, None); lay = p.lay
    for f in faces:
        c = col
        if isinstance(f[-1], tuple): c, f = f[-1], f[:-1]
        q = bm.faces.new([vs[k] for k in f]); q[lay] = kb_paint(c)
    return p


def grid(rows, col=IV, paint=None):
    """a skin over rows of points (all rows equally long); paint(i, k) -> colour of the field between row i, i+1 and column k, k+1"""
    n = len(rows[0]); return mesh([q for r in rows for q in r], [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k, (paint(i, k) if paint else None) or _t(col)) for i in range(len(rows) - 1) for k in range(n - 1)], col)


def _t(c): return C(c) if isinstance(c, str) else c


def outward(p, about):
    """turns the faces away from a point inside"""
    bm = p.bm; bm.normal_update(); bad = [f for f in bm.faces if f.normal.dot(f.calc_center_median() - V(about)) < 0]
    if bad: bmesh.ops.reverse_faces(bm, faces=bad)
    bm.normal_update(); return p


# ------------------------------------------------------------------ the head (unit: half the width of the face; eyes at z = 0; looks to -Y)
FACE = [  # half a face, from the middle outwards: hairline, forehead, brow, under the brow, upper lid, lower lid, cheekbone, tip of the nose, its base, mouth, chin
    [(0, -1.00, 1.14), (.22, -.99, 1.14), (.44, -.93, 1.13), (.64, -.80, 1.12), (.82, -.56, 1.10), (.92, -.24, 1.08), (.92, .34, 1.06)],
    [(0, -1.12, .66), (.20, -1.11, .70), (.42, -1.05, .74), (.64, -.90, .72), (.84, -.62, .66), (.95, -.24, .62), (.95, .34, .60)],
    [(0, -1.15, .30), (.17, -1.21, .25), (.38, -1.20, .32), (.63, -1.05, .40), (.86, -.74, .34), (.97, -.24, .26), (.98, .34, .25)],
    [(0, -1.12, .10), (.14, -1.17, .08), (.35, -1.17, .13), (.62, -1.02, .20), (.86, -.72, .12), (.98, -.24, .05), (.98, .34, .05)],
    [(0, -1.16, -.03), (.13, -1.03, -.01), (.33, -.94, .06), (.60, -.86, .10), (.81, -.67, .00), (.97, -.24, -.08), (.98, .34, -.10)],
    [(0, -1.26, -.22), (.14, -1.05, -.15), (.35, -.95, -.21), (.61, -.86, -.21), (.83, -.67, -.13), (.98, -.24, -.18), (.98, .34, -.2)],
    [(0, -1.38, -.42), (.15, -1.12, -.38), (.38, -1.05, -.40), (.67, -.94, -.36), (.93, -.66, -.28), (1.01, -.22, -.30), (.99, .34, -.34)],
    [(0, -1.60, -.68), (.20, -1.24, -.68), (.42, -1.04, -.72), (.67, -.85, -.74), (.88, -.58, -.70), (.97, -.18, -.66), (.94, .34, -.70)],
    [(0, -1.27, -.84), (.19, -1.17, -.80), (.42, -1.04, -.92), (.64, -.80, -.98), (.82, -.50, -.94), (.91, -.14, -.90), (.88, .34, -.96)],
    [(0, -1.20, -1.16), (.20, -1.17, -1.16), (.40, -1.04, -1.18), (.60, -.78, -1.20), (.76, -.46, -1.18), (.85, -.10, -1.12), (.80, .34, -1.24)],
    [(0, -1.20, -1.62), (.20, -1.16, -1.62), (.36, -.98, -1.60), (.52, -.70, -1.56), (.66, -.38, -1.48), (.74, -.02, -1.36), (.70, .34, -1.44)],
    [(0, -.96, -1.92), (.18, -.93, -1.90), (.32, -.78, -1.84), (.44, -.52, -1.76), (.54, -.22, -1.66), (.60, .08, -1.52), (.56, .36, -1.56)],
]


def lock(way, r, col=IV, flat=.5, n=5, turn=0, seed=1, side=(1, 0, 0)):
    """a carved lock of hair: thick at the root, pointed at the end, with a ridge"""
    m = len(way); return loft([R(p, r * k, r * k * flat, turn=turn) for p, k in zip(way, [.62, 1, .86, .5, .25][:m - 1] + [0])], n, col, side=side, jit=r * .05, seed=seed)


def face(finished_only=False):
    """[(part, bone)]: the whole carved face without the raw stone on it"""
    out = []; half = outward(grid([[V(p) for p in r] for r in FACE], IV, lambda i, k: DARK if i in (3, 4) and 1 <= k <= 3 else (IVD if i == 3 or (i == 4 and k == 0) else IV)), (0, .3, -.3))
    out.append((join(half, half.mirror()), 'head'))
    return out

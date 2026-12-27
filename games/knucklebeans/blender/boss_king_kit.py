"""What all figures of the Unfinished King share: his colours, hewn stone, his head and crown."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

IV, IVD = C('#f3ebdc', 'satin'), C('#d9cedb', 'satin')            # polished marble, its shaded parts
RAW, RAWL, RAWD = C('#c0b4cb'), C('#d8cedb'), C('#9d92b6')        # marble as it came out of the mountain, fresh cuts, old cuts
NAVY, NAVYL, NAVYD = C('#26327a', 'satin'), C('#3a4a9e', 'satin'), C('#161c47')
GO, GOD = C('#ffcf5a', 'gold'), C('#d08c30', 'gold')
ROSE, ROSES, HOT = C('#ff3f84', 'glow'), C('#f03a80', 'soft'), C('#ff8cb6', 'hot')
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


def trim(part, pts, w, t, col=GO, look=(0, -1, 0), deep=5., step=9.):
    """a solid moulding that follows the surface of `part`: w wide, t high, with bevelled edges and pointed ends"""
    tree = BVHTree.FromBMesh(part.bm); look = V(look).normalized(); way = []; pts = [V(p) for p in pts]
    for a, b in zip(pts, pts[1:]): k = max(1, round((b - a).length / step)); way += [a.lerp(b, j / k) for j in range(k)]
    hits = [h for h in (tree.ray_cast(p + look * deep, -look, deep * 3) for p in way + [pts[-1]]) if h[0] is not None]; q = Part(None, col); bm = q.bm; rows = []; m = len(hits)
    for i, h in enumerate(hits):
        d = (hits[min(m - 1, i + 1)][0] - hits[max(0, i - 1)][0]).normalized(); n = (h[1] + (hits[min(m - 1, i + 1)][1] + hits[max(0, i - 1)][1]) * .5).normalized(); s = n.cross(d).normalized(); k = .55 if i in (0, m - 1) else 1
        rows.append([bm.verts.new(h[0] + s * w * a * k + n * t * b) for a, b in ((-.5, -.6), (-.5, .35), (-.28, 1), (.28, 1), (.5, .35), (.5, -.6))])
    for a, b in zip(rows, rows[1:]):
        for i in range(6): j = (i + 1) % 6; bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); q.paint(col); return q


def strokes(part, at, way, n, gap, L, w=.3, col=RAWD, look=(0, -1, 0), seed=1):
    """n marks of the chisel side by side: long cuts of different length on the surface of `part`; way = direction of a cut, gap = step from one to the next"""
    r = random.Random(seed); at, way, gap = V(at), V(way).normalized(), V(gap); out = Part(None, None)
    for i in range(n):
        o = at + gap * i + way * r.uniform(-.15, .15) * L; l = L * r.uniform(.6, 1); out + skin(part, [o - way * l / 2, o + way * l * r.uniform(-.1, .1), o + way * l / 2], w * r.uniform(.8, 1.2), col, look, .02, seed + i, L * 2)
    return out


def mesh(points, faces, col=IV):
    """a skin from a list (or dict) of points and faces of their names; a face may end with a colour"""
    p = Part(None, None); bm = p.bm; lay = p.lay; names = points if isinstance(points, dict) else dict(enumerate(points)); vs = {k: bm.verts.new(q) for k, q in names.items()}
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


def lock(way, r, col=IV, flat=.5, n=5, turn=0, seed=1, side=(1, 0, 0), ks=(.62, 1, .86, .5, .25)):
    """a carved lock of hair: thick at the root, pointed at the end, with a ridge"""
    m = len(way); return loft([R(p, r * k, r * k * flat, turn=turn) for p, k in zip(way, list(ks)[:m - 1] + [0])], n, col, side=side, jit=r * .05, seed=seed)


def face():
    """[(part, bone)]: the whole carved face, without the raw stone that still covers one half of it"""
    out = []; add = lambda p, b='head', both=True: out.extend([(p, b), (p.mirror(), swap_lr(b))] if both else [(p, b)])
    half = outward(grid([[V(p) for p in r] for r in FACE], IV, lambda i, k: DARK if i in (3, 4) and 1 <= k <= 3 else IVD if i in (2, 3) else IV), (0, .3, -.3))
    add(half.simplify(4))
    add(hull([(.10, -1.17, .13), (.12, -1.32, .16), (.11, -1.24, .33), (.40, -1.32, .27), (.42, -1.22, .46), (.38, -1.14, .20), (.72, -1.12, .43), (.70, -.98, .54), (.98, -.74, .30), (.92, -.66, .40), (.70, -.98, .30)], IV), 'browL')
    add(hull([(.15, -1.03, .10), (.20, -1.12, .02), (.40, -1.12, .04), (.62, -1.00, .05), (.86, -.72, -.05), (.84, -.66, .08), (.62, -.90, .22), (.35, -1.02, .20), (.40, -1.09, .12), (.62, -.98, .13)], IVD), 'lidL')           # heavy eyelid
    add(mesh([(.19, -1.035, -.02), (.36, -1.055, .10), (.60, -.975, .10), (.80, -.76, -.04), (.60, -.93, -.13), (.36, -1.02, -.14)], [(0, 5, 4, 1), (1, 4, 2), (2, 4, 3)], ROSES), 'eyeL')
    add(mesh([(.36, -1.075, -.02), (.46, -1.055, .09), (.56, -1.005, -.01), (.46, -1.025, -.11)], [(0, 3, 2, 1)], C('#ff7fae', 'glow')), 'eyeL')
    add(hull([(.16, -1.05, -.16), (.36, -1.10, -.17), (.62, -.98, -.17), (.86, -.70, -.10), (.60, -.98, -.27), (.34, -1.09, -.29), (.60, -.86, -.20), (.34, -.95, -.22)], IV))                                              # tired lower lid
    add(hull([(.10, -1.36, -.62), (.27, -1.22, -.60), (.30, -1.16, -.78), (.12, -1.32, -.84), (.24, -1.30, -.72), (.20, -1.08, -.70)], IV))                                                                                     # side of the nose
    ear = join(plate([(-.13, -.20), (-.02, -.34), (.10, -.20), (.17, .12), (.06, .28), (-.10, .22)], .12, .04, IV, IVD), plate([(-.05, -.12), (.03, -.18), (.09, .10), (.0, .15)], .06, .02, IVD).move(0, -.06, 0)); add(ear.rot(0, 0, 68).move(1.02, .12, -.16))
    # moustache and beard: big carved locks that sweep together into a golden ring
    add(hull([(0, -1.16, -1.36), (.42, -1.02, -1.36), (.74, -.62, -1.05), (.96, -.20, -.76), (.94, .10, -1.10), (.72, -.16, -1.72), (.40, -.62, -2.12), (0, -.85, -2.36), (0, -1.24, -1.9), (.36, -1.08, -1.9)], IVD), 'jaw')
    add(hull([(.0, -1.31, -1.22), (.24, -1.24, -1.21), (.19, -1.24, -1.36), (0, -1.32, -1.40), (0, -1.12, -1.2), (.2, -1.05, -1.36)], IVD), 'jaw')
    for w, r, f, k, c in (([(.94, -.16, -.40), (1.10, -.34, -.92), (.98, -.60, -1.44), (.62, -.86, -2.02)], .32, .55, 1, IV), ([(.74, -.70, -.92), (.94, -.82, -1.36), (.74, -1.00, -1.86), (.34, -1.06, -2.38)], .31, .60, 2, IVD),
                          ([(.44, -1.02, -1.30), (.54, -1.20, -1.66), (.40, -1.24, -2.04), (.14, -1.12, -2.48)], .27, .66, 3, IV)): add(lock(w, r, c, f, 5, 14 * k, k, ks=(.7, 1, .8)), 'jaw')
    add(lock([(0, -1.18, -1.36), (0, -1.38, -1.72), (0, -1.36, -2.08), (0, -1.14, -2.50)], .25, IVD, .7, 5, 18, 4, ks=(.7, 1, .8)), 'jaw', False)
    add(lock([(.0, -1.36, -.90), (.24, -1.44, -1.02), (.56, -1.28, -1.22), (.80, -1.04, -1.50), (.86, -.98, -1.80)], .20, IV, .75, 5, 20, 2, ks=(.7, 1, .95, .6)))
    add(lock([(.06, -1.30, -1.06), (.30, -1.34, -1.18), (.52, -1.24, -1.42), (.58, -1.18, -1.72)], .13, IVD, .8, 5, 5, 3, ks=(.7, 1, .8)))
    add(lock([(.02, -1.10, -2.36), (.16, -1.14, -2.62), (.17, -1.10, -2.95), (.05, -1.02, -3.30)], .19, IV, .8, 5, 10, 6), 'jaw')
    add(loft([R((.0, -1.09, -2.52), .30, .28), R((0, -1.10, -2.46), .36, .34), R((0, -1.10, -2.32), .37, .35), R((0, -1.09, -2.26), .31, .29)], 8, GO, flat=True), 'jaw', False)
    return out


def hair(sides='LR'):
    """long carved waves behind the ears"""
    out = []; L = []
    for i, (a, b, c, d, r) in enumerate([((.84, -.30, .95), (1.16, -.08, .45), (1.22, .10, -.35), (1.30, -.02, -1.25), .30), ((.90, .20, 1.0), (1.24, .42, .3), (1.34, .50, -.7), (1.44, .36, -1.75), .36),
                                         ((.62, .70, 1.0), (1.0, .96, .2), (1.08, 1.02, -.9), (1.16, .82, -2.1), .38), ((.24, .92, 1.0), (.42, 1.26, .1), (.46, 1.28, -1.1), (.44, 1.06, -2.35), .38)]):
        L.append(lock([a, b, c, d], r, IV if i % 2 == 0 else IVD, .55, 5, 24 * i, i + 3, side=(0, 1, 0) if i < 2 else (1, 0, 0), ks=(.8, 1, .92)))
    cap = hull([(0, -.6, 1.2), (.7, -.4, 1.2), (.95, .3, 1.0), (.7, .85, .9), (0, 1.12, .9), (.9, .4, -.6), (.62, .85, -.9), (0, 1.08, -1.0), (.7, .3, -1.4), (0, .7, -1.7)], IVD)
    for p in L + [cap]:
        if 'L' in sides: out.append((p, 'head'))
        if 'R' in sides: out.append((p.mirror(), 'head'))
    return out


def prong(x, h, w, lean, col=GO, inlay=NAVY, gemc=None, seed=1):
    """one point of the crown, shaped like a chisel's blade, standing at angle x (degrees, 0 = front, + = left)"""
    o = [(-w * .42, 0), (w * .42, 0), (w * .58, h * .42), (w * .30, h * .78), (w * .04, h), (-w * .34, h * .74), (-w * .55, h * .40)]
    p = plate(o, .17, .05, col, GOD, bulge=.035)
    if inlay: p + plate([(-w * .20, h * .16), (w * .20, h * .16), (w * .27, h * .42), (0, h * .74), (-w * .26, h * .40)], .06, .03, inlay).move(0, -.115, 0)
    if gemc: p + gem(w * .24, w * .3, 6, col=gemc).rot(90, 0, 0).move(0, -.16, h * .40)
    return p.rot(-lean, 0, 0).move(0, -1.20, 1.44).rot(0, 0, x)


def crown(raw=True):
    """the heavy crown: finished gold on his left, still a rough ring of stone on his right"""
    out = Part(None, None)
    band = loft([R((0, 0, 1.02), 1.10, 1.17), R((0, 0, 1.12), 1.20, 1.27), R((0, 0, 1.40), 1.23, 1.30), R((0, 0, 1.52), 1.15, 1.22)], 14, GO, flat=True, cap0=False, cap1=False, jit=.012)
    band + loft([R((0, 0, 1.52), 1.15, 1.22), R((0, 0, 1.40), 1.02, 1.08), R((0, .02, 1.33), .62, .66, col=ROSES), R((0, 0, 1.25), .3, .3), R((0, 0, 1.25), 0)], 14, IVD, flat=True, cap0=False, jit=.02)      # open skull: light inside, only to be seen when he bows
    for i, (x, y, h, r) in enumerate(((.02, -.05, .62, .20), (.34, .22, .42, .15), (-.36, .12, .46, .16), (-.12, .42, .36, .13), (.18, -.42, .38, .14), (-.30, -.34, .32, .12))): band + crystal((x, y, 1.22), (x * 1.5, y * 1.5, 1.24 + h), r, 5, .55, .8, (ROSE, ROSES)[i % 2], i)
    band + loft([R((0, 0, 1.17), 1.245, 1.315), R((0, 0, 1.21), 1.275, 1.345), R((0, 0, 1.31), 1.28, 1.35), R((0, 0, 1.35), 1.25, 1.32)], 14, NAVY, flat=True, cap0=False, cap1=False)
    out + band
    out + prong(0, 1.95, .62, 5, gemc=ROSE)
    for a, h, w, l in ((34, 1.35, .46, 9), (64, 1.62, .54, 12), (97, 1.18, .46, 14), (130, 1.30, .50, 12), (163, .95, .44, 10)): out + prong(a, h, w, l)
    for a, h, w, l in ((-163, .95, .44, 10), (-130, 1.30, .50, 12)) + (() if raw else ((-34, 1.35, .46, 9), (-64, 1.62, .54, 12), (-97, 1.18, .46, 14))): out + prong(a, h, w, l)
    if raw:
        for a, h, w, d, s in ((-31, 1.15, .50, .42, 3), (-60, 1.85, .62, .50, 4), (-94, 1.45, .66, .50, 5)):
            b = brick((-w / 2, w / 2), (-d / 2, d / 2), (-.42, h), (RAW, RAWD, RAW)[s % 3], 7, .14, s, .10); b.rot(-6, 0, 0).move(0, -1.24, 1.46).rot(0, 0, a); out + b
    return out.rot(-3, 3, 0, about=(0, 0, 1.2))


def raw_mask():
    """the stone that still lies on his right half: big flat strokes, thicker than the finished face, broken off in steps along the middle"""
    P = []; add = lambda p, b='head': P.append((p, b))
    add(slab([(-.04, -1.24, .62), (-.20, -1.27, 1.12), (.04, -1.2, 1.1), (-.62, -1.32, 1.12), (-1.12, -.84, 1.10), (-1.22, -.2, 1.08), (-.66, -1.33, .42), (-.16, -1.30, .40), (-1.14, -.86, .42), (-1.24, -.2, .40), (-.2, -.7, .7), (-1.0, 0, .7)], RAW, 5, .10, 5))          # forehead
    add(slab([(-.08, -1.30, .02), (-.02, -1.32, .34), (-.24, -1.50, .10), (-.20, -1.48, .44), (-.70, -1.42, .06), (-.68, -1.40, .50), (-1.20, -.92, .10), (-1.18, -.92, .52), (-1.32, -.2, .10), (-1.3, -.2, .5), (-.2, -.9, .2), (-1.0, -.1, .3)], RAWL, 6, .09, 7), 'browR')      # lintel over the eye
    add(slab([(-.12, -1.20, -.30), (-.20, -1.42, -.36), (-.70, -1.34, -.30), (-1.20, -.86, -.26), (-1.32, -.2, -.24), (-.22, -1.36, -.86), (-.66, -1.30, -.98), (-1.14, -.80, -.98), (-1.24, -.15, -.98), (-.3, -.8, -.6), (-1.0, 0, -.6)], RAW, 6, .10, 9))                            # cheek
    add(hull([(-.12, -1.05, .10), (-1.1, -.72, .12), (-1.12, -.70, -.34), (-.12, -1.05, -.36), (-.6, -.5, 0), (-.6, -1.12, -.1)], DARK))
    add(mesh([(-.20, -1.13, -.13), (-.42, -1.21, -.05), (-.78, -1.10, -.04), (-1.02, -.84, -.10), (-.76, -1.09, -.19), (-.42, -1.20, -.21)], [(0, 1, 5), (1, 4, 5), (1, 2, 4), (2, 3, 4)], ROSES), 'eyeR')
    add(mesh([(-.40, -1.235, -.13), (-.60, -1.20, -.09), (-.78, -1.125, -.12), (-.60, -1.195, -.17)], [(0, 1, 2, 3)], C('#ff7fae', 'glow')), 'eyeR')
    add(slab([(.05, -1.42, -.92), (-.10, -1.46, -1.60), (.06, -1.36, -2.10), (-.16, -1.30, -2.72), (-.52, -1.40, -.94), (-.60, -1.34, -1.7), (-.52, -1.18, -2.5), (-1.08, -.92, -1.0), (-1.02, -.84, -1.7), (-.82, -.78, -2.2), (-1.12, -.1, -1.0), (-.95, 0, -1.7), (-.3, -.5, -2.3), (-.1, -.9, -1.0)], RAW, 9, .12, 11), 'jaw')
    add(slab([(-1.12, -.62, 1.16), (-1.16, -.66, -1.5), (-1.62, -.30, 1.3), (-1.66, -.36, -1.35), (-1.60, .9, 1.36), (-1.70, .95, -1.6), (-.4, 1.30, 1.3), (-.4, 1.36, -1.7), (-.5, 0, 0), (-.95, -.3, -2.0), (-1.3, .8, -2.2)], RAWD, 10, .22, 13))                                       # the block at his temple
    for i, x in enumerate((-.34, -.60, -.86)): add(hull([(x - .04, -1.38 + .16 * i, -1.10), (x + .05, -1.40 + .16 * i, -1.14), (x, -1.44 + .16 * i, -1.7), (x + .02, -1.22 + .14 * i, -2.3), (x, -1.1 + .1 * i, -1.6)], RAWD), 'jaw')
    return P


def king_head(m, k=1, at=(0, 0, 0), raw=True, tilt=(0, 0, 0)):
    """puts the head into a model: k = half the width of the face in metres, at = the point between the eyes. Bones: head jaw browL browR lidL lidR eyeL eyeR crown"""
    P = face() + hair('L' if raw else 'LR') + (raw_mask() if raw else []) + [(crown(raw), 'crown')]
    for p, b in P: m.add(p.scale(k).rot(*tilt).move(at), b)


HEAD_BONES = lambda k, at, parent='neck': [(n, p, V(h) * k + V(at), V(t) * k + V(at)) for n, p, h, t in [
    ('head', parent, (0, .15, -1.3), (0, .15, 1.0)), ('jaw', 'head', (0, .1, -1.0), (0, -.9, -1.5)), ('crown', 'head', (0, 0, 1.2), (0, 0, 2.2)),
    ('browL', 'head', (.12, -1.0, .2), (.9, -.7, .4)), ('browR', 'head', (-.12, -1.0, .2), (-.9, -.7, .4)), ('lidL', 'head', (.5, -.6, .0), (.5, -.9, .0)), ('lidR', 'head', (-.5, -.6, .0), (-.5, -.9, .0)),
    ('eyeL', 'head', (.48, -.9, -.02), (.48, -1.1, -.02)), ('eyeR', 'head', (-.48, -.9, -.02), (-.48, -1.1, -.02))]]

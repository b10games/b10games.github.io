"""What the files of MOTHER THORN share (MAPS 6): colours, curved petals and the closed bud. The bud stands far away on the horizon, in the arena before the fight, and is her first form."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
import kb

G0, G1, G2, G3 = '#0f302c', '#1b4c40', '#33785a', '#9fd45c'
CR0, CR1, CR2, CR3, CR4 = '#430a22', '#7c1434', '#b62249', '#e4566f', '#ffc4b4'
BARK0, BARK1, BARK2, THORN, TIP = '#35202e', '#573744', '#84605c', '#2b1a33', '#f2dfc2'
EYE, SAP = C('#c8ff5a', 'glow'), C('#c8ff7a', 'glow')


def petal(path, w, col, front=(0, 0, 1), back=None, tip=None, at=2, zig=.06, cup=.2, t=.06, n=5, rib=0):
    """a curved petal: its middle line runs along `path`, `w` = its half widths there (0 = a point); `front` = where its inner side looks to, its sides bend that way by cup * width (one number or one per row).
    From row `at` on it has the colour `tip`, with a jagged border. col / back: one colour, or a list for stripes"""
    P = [V(p) for p in path]; m = len(P); bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); F = V(front); rows = []; end = None; cup = cup if isinstance(cup, (list, tuple)) else [cup] * m
    A, B = [[kb._paint_id(c) for c in (x if isinstance(x, list) else [x])] for x in (col, back or col)]; T1 = kb._paint_id(tip) if tip else None
    for i, p in enumerate(P):
        T = (P[min(m - 1, i + 1)] - P[max(0, i - 1)]).normalized(); N = (F - T * F.dot(T)).normalized(); S = T.cross(N)
        if w[i] < 1e-5: rows.append(None); end = bm.verts.new(p); continue
        a, b = [], []
        for k in range(n):
            u = 2 * k / (n - 1) - 1; q = p + S * (u * w[i]) + N * (cup[i] * w[i] * u * u) + T * (zig * (1 if k % 2 else -1) if tip and i == at else 0)
            v = bm.verts.new(q); a.append(v); b.append(v if k in (0, n - 1) else bm.verts.new(q - N * (t * (1 - abs(u)) ** .5 + (rib if k == n // 2 else 0))))
        rows.append((a, b))
    def face(q, c):
        q = list(dict.fromkeys(q))
        if len(q) > 2: f = bm.faces.new(q); f[lay] = c
    for i in range(m - 1):
        a, b = rows[i]; late = T1 is not None and i >= at
        for k in range(n - 1):
            ca, cb = T1 if late else A[k % len(A)], T1 if late else B[k % len(B)]
            if rows[i + 1] is None: face([a[k], a[k + 1], end], ca); face([b[k + 1], b[k], end], cb)
            else: c, d = rows[i + 1]; face([a[k], a[k + 1], c[k + 1], c[k]], ca); face([b[k + 1], b[k], d[k], d[k + 1]], cb)
    for r in (rows[0], rows[-1]):
        if r: face(r[0] + r[1][-2:0:-1], B[0])
    p = Part(bm, None); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return p


def ring_at(deg, r, z): return V((sin(rad(deg)) * r, -cos(rad(deg)) * r, z))
def stick(n, up, p, l): return (n, up, V(p), V(p) + V((0, 0, l)))
def eyes(k=1.12):
    """two slanted slits, lit from inside; around the point between them"""
    o = [(-.40, .20), (-.12, .30), (.20, .10), (.40, -.30), (.10, -.26), (-.24, -.06)]
    return [plate([(s * x * k, z * k) for x, z in o], .16, .03, EYE).rot(0, 0, -s * 11).move((-s * .53 * k, 0, 0)) for s in (1, -1)]


# ------------------------------------------------------------------ the closed bud: 14 m, looks to -Y
SHAPE = [(2.0, 1.15), (3.0, 2.25), (4.2, 3.05), (6.0, 3.6), (8.0, 3.4), (9.6, 2.65), (11.0, 1.8), (12.2, 1.05), (13.6, .3)]
def width(z):
    for (a, r), (b, q) in zip(SHAPE, SHAPE[1:]):
        if z <= b: return r + (q - r) * smooth((z - a) / (b - a)) if z > a else SHAPE[0][1]
    return .3
SEPAL, PETAL, INNER = [0, 74, 142, 218, 286], [40, 107, 180, 253, 320], [48, 128, 210, 296]
def bud_bones():
    b = [stick('root', None, (0, 0, 0), 1), stick('stem', 'root', (0, 0, 1.0), 1.4), stick('bud', 'stem', (0, 0, 2.4), 3), stick('core', 'bud', (0, 0, 2.6), 2), stick('eye', 'core', (0, -3.0, 7.2), .5), stick('crown', 'bud', (0, 0, 10.1), 1)]
    return b + [stick(f's{i + 1}', 'bud', ring_at(w, 1.25, 2.3), 1.5) for i, w in enumerate(SEPAL)] + [stick(f'p{i + 1}', 'bud', ring_at(w, 1.0, 2.7), 1.5) for i, w in enumerate(PETAL)] + [stick(f'q{i + 1}', 'bud', ring_at(w, .7, 4.0), 1.5) for i, w in enumerate(INNER)]


def bud(m, eye=True, inner=None):
    """inner: a bone for the inner petals (the figure far away needs no more)"""
    # roots that hold the ground, a short twisted stem
    r = random.Random(4)
    m.add(loft([R((0, 0, -.3), 2.5, turn=0), R((0, 0, .5), 2.0, turn=8), R((0, 0, 1.3), 1.45, turn=20), R((0, 0, 2.1), 1.25, turn=34), R((0, 0, 2.7), 1.6, turn=46)], 9, BARK0, jit=.07, seed=2), 'root')
    for i in range(8):
        w = i * 45 + r.uniform(-9, 9); l = r.uniform(3.7, 4.9); k = r.uniform(.85, 1.15); s = r.choice((-1, 1)) * r.uniform(8, 17)
        m.add(loft([R(ring_at(w - s, 1.0, 1.75), .34 * k), R(ring_at(w - s * .4, 1.65, 1.35), .52 * k), R(ring_at(w, 2.5, .62), .56 * k, .50 * k), R(ring_at(w + s * .6, l * .8, .22), .42 * k, .34 * k, col=BARK2, zig=.09), R(ring_at(w + s * 1.5, l, -.25), .1)], 6, BARK1 if i % 3 else BARK0, jit=.04, seed=i), 'root')
        if i % 2: a = ring_at(w - s * .2, 2.0, 1.35); m.add(spike(a, a + ring_at(w - s, .75, .95), .19, 4, col=THORN, tipcol=TIP, at=.55, zig=.05, segs=2), 'root')
    m.add(crystal(ring_at(-14, 1.2, 1.35), ring_at(-16, 1.85, 1.75), .17, 5, col=SAP), 'root'); m.add(crystal(ring_at(38, 1.3, .8), ring_at(40, 1.8, 1.3), .13, 5, col=SAP), 'root')
    # the dark inside, and the eyes in it
    m.add(loft([R((0, 0, z), max(.12, width(z) - .52)) for z in (2.6, 4.2, 6.2, 8.2, 10.0, 11.6)], 9, '#170b1c', start=.5), 'core')
    if eye: [m.add(p.move((0, -3.08, 7.2)), 'eye') for p in eyes()]
    # petals: five around (the two in front leave a gap), four inside, closed like a flame
    for i, w in enumerate(PETAL):
        front = i in (0, 4); s = 1 if i < 2 else -1; k = (1, .90, 1.04, .88, 1.02)[i]; Z = [2.7, 4.2, 6.0, 8.0, 9.7 * k, 11.0 * k, 12.0 * k]; h = [36, 35, 24, 22, 34, 32, 0] if front else [40, 46, 45, 42, 40, 32, 0]; out = [0, 0, .02, .06, .20, .72, 1.75]
        m.add(petal([(0, -(width(z) + o + (.10 if i % 2 else 0)), z) for z, o in zip(Z, out)], [width(z) * sin(rad(a)) * (1.08 if i % 2 else 1) for z, a in zip(Z, h)], CR0, front=(0, 1, 0), back=[CR1, CR2, CR1, CR1, CR2, CR1] if i % 2 else [CR2, CR1, CR2, CR2, CR1, CR2], tip=CR3, at=4, zig=.24, cup=[.36, .42, .42, .40, .36, .25, 0] if not front else [.33, .32, .22, .2, .3, .26, 0], t=.16, n=7, rib=.07).zigzag((0, 0, 4.9 + .3 * (i % 2)), (0, 0, 1), 3.2, .26, 13, below=CR0).rot(0, 0, w), f'p{i + 1}')
    for i, w in enumerate(INNER):
        Z = [4.0, 7.0, 9.4, 11.4, 13.0, 14.0 - .35 * i]; tw = [0, 0, 5, 18, 34, 48]; pts = [ring_at(a, max(.08, width(z) - .30) if z < 13.5 else .10 + .1 * i, z) for z, a in zip(Z, tw)]
        m.add(petal(pts, [.9, 1.9, 1.75, 1.15, .55, 0] if i in (1, 2) else [.2, .5, 1.45, 1.2, .55, 0], CR1, front=(0, 1, 0), back=[CR3, CR2, CR2, CR3], tip=CR4, at=4, zig=.12, cup=.42, t=.12, rib=.05).rot(0, 0, w), inner or f'q{i + 1}')
    # sepals: thorny hands that hold the bud; the one in front ends below the eyes like a collar
    for i, w in enumerate(SEPAL):
        l = (5.0, 9.6, 8.6, 9.9, 9.1)[i]; Z = [2.0, 3.2, 2.0 + (l - 2) * .42, 2.0 + (l - 2) * .70, 2.0 + (l - 2) * .90, l]; o = [.16, .24, .30, .42, 1.0, 2.3 if i else 1.5]; h = [44, 38, 31, 22, 11, 0]
        P = [(0, -(width(z) + q), z) for z, q in zip(Z, o)]; m.add(petal(P, [width(z) * sin(rad(a)) * (1.18 if not i else 1) for z, a in zip(Z, h)], G1, front=(0, 1, 0), back=[G0, G1, G1, G0] if i % 2 else [G1, G2, G2, G1], tip=G3, at=4, zig=.16, cup=[.4, .36, .30, .22, .1, 0], t=.18, rib=.14).rot(0, 0, w), f's{i + 1}')
        for k in (2, 3) if i else (1, 2): p = V(P[k]) + V((0, -.24, 0)); m.add(spike(p, p + V((0, -.78, .50)), .24, 4, col=THORN, tipcol=TIP, at=.5, zig=.05, segs=2, bend=(0, 0, -.12)).rot(0, 0, w), f's{i + 1}')
    # a crown of thorn branches, with a few white roses
    for a0, hz, sd in ((0, 0, 3), (13, .24, 8)): m.add(ring(2.62, .17, 13, 5, THORN if hz else BARK1, jit=.10, seed=sd).map(lambda p, a0=a0, hz=hz: V((p.x, p.y, p.z + hz + .20 * math.sin(math.atan2(p.y, p.x) * 3 + a0)))).move(0, 0, 10.05), 'crown')
    for i in range(9):
        w = i * 40 + 20; l = (2.5, 1.5, 2.0, 1.45, 2.3, 1.5, 2.0, 1.4, 2.4)[i]; a = ring_at(w, 2.6, 10.1); m.add(spike(a, a + ring_at(w + 6 * (-1) ** i, .62 + .2 * (i % 2), l), .21, 5, bend=ring_at(w, .30, 0), segs=3, col=THORN, tipcol=TIP, at=.62, zig=.05), 'crown')
    for w, s in ((-34, 1.0), (52, .8), (165, .95)):
        c = ring_at(w, 2.84, 10.25)
        for k, (n, q, col) in enumerate(((5, .46, '#ffe9dc'), (4, .26, CR4))): m.add(join(*[petal([(0, -.05, 0), (0, -q * .62, .16 + .1 * k), (0, -q, .10 + .2 * k)], [.08, q * .52, 0], col, back='#f3c9bd', cup=.3, t=.05, n=3).rot(0, 0, j * 360 / n + k * 30) for j in range(n)]).scale(s).aim(ring_at(w, 1, .35), 0, c), 'crown')

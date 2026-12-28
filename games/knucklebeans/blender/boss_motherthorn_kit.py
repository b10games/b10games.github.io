"""What the files of MOTHER THORN share (MAPS 6): colours, curved petals and the closed bud. The bud stands far away on the horizon, in the arena before the fight, and is her first form."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
import kb
from boss_king_kit import skin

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


# ------------------------------------------------------------------ the queen herself: 9 m of birch wood. `Q` = in full bloom (second form), `W` = withered (third form)
class Q:
    wood, wood2, dash, mask, dark, vine, leaf, leaf2, leaf3, rose, rose2, rose3, rose4 = '#efe4d3', '#cdb9a8', '#6b5557', '#fff8ec', '#2f1c33', '#4a2c48', G0, G1, G2, CR1, CR2, CR3, CR4
    lime, gold, dry = G3, C('#ffc83d', 'gold'), False
class W:
    wood, wood2, dash, mask, dark, vine, leaf, leaf2, leaf3, rose, rose2, rose3, rose4 = '#a58f86', '#7d6663', '#4a3438', '#f1e2cc', '#3a2530', '#5a4044', '#46342c', '#6d4f36', '#94703f', '#5a2628', '#8f4034', '#cc7446', '#ecbd7c'
    lime, gold, dry, glow = '#d8a850', C('#d89c3a', 'gold'), True, C('#ffb52e', 'glow')

ARMS = dict(armL1=((.60, .02, 6.42), (1.10, .08, 5.25)), armL2=((1.10, .08, 5.25), (1.44, -.12, 4.08)), handL=((1.44, -.12, 4.08), (1.52, -.20, 3.62)))
def body_bones():
    b = [stick('root', None, (0, 0, 0), 1), stick('hips', 'root', (0, 0, 4.3), .6), stick('spine', 'hips', (0, 0, 4.9), .8), stick('chest', 'spine', (0, 0, 5.7), .9), stick('neck', 'chest', (0, .02, 6.6), .45), stick('head', 'neck', (0, -.02, 7.05), .9), stick('crown', 'head', (0, .05, 7.95), .5), stick('eyes', 'head', (0, -.45, 7.58), .2), stick('collar', 'chest', (0, .22, 6.35), .5)]
    up = dict(armL1='chest', armL2='armL1', handL='armL2')
    for n, (h, t) in ARMS.items(): b += [(n, up[n], V(h), V(t)), (swap_lr(n), swap_lr(up[n]), V((-h[0], h[1], h[2])), V((-t[0], t[1], t[2])))]
    return b


def blossom(s, cols, n=5, seed=0):
    """an open flower that looks up"""
    p = []
    for k, (c, l, h) in enumerate(((cols[0], 1, .22), (cols[1], .62, .42))): p += [petal([(0, -.06, 0), (0, -l * .55, h * .7), (0, -l, h)], [.10, l * .42, 0], c, back=cols[1], cup=.3, t=.05, n=3).rot(0, 0, 360 / n * j + k * 36 + seed * 20) for j in range(n if not k else n - 1)]
    return join(*p, crystal((0, 0, .05), (0, 0, .5), .14, 5, col=cols[2])).scale(s)


def torso(m, S):
    rig_w = [('hips', 4.3, 4.9), ('spine', 4.9, 5.7), ('chest', 5.7, 6.6), ('neck', 6.6, 7.0)]
    def w(c):
        for (a, z0, z1), nx in zip(rig_w, rig_w[1:] + [None]):
            if c.z < z1 or nx is None: k = clamp01((c.z - (z1 - .3)) / .6) if nx else 0; return {a: 1 - k, nx[0]: k} if nx else {a: 1}
        return {'neck': 1}
    r = random.Random(3); t = loft([R((0, .02, 4.05), .46, .36), R((0, 0, 4.42), .56, .43), R((0, -.02, 4.95), .29, .24), R((0, -.04, 5.42), .42, .32), R((0, -.07, 5.95), .60, .40), R((0, 0, 6.34), .66, .33), R((0, .02, 6.58), .36, .23), R((0, .02, 6.76), .165, .16), R((0, 0, 7.12), .15, .15)], 10, S.wood, jit=.015, seed=2)
    t.paint(S.wood2, lambda c, n: r.random() < .16).paint(S.dash, lambda c, n: r.random() < .08).zigzag((0, 0, 6.50), (0, 0, 1), .5, .05, 11, below=S.rose).zigzag((0, 0, 6.42), (0, 0, 1), .6, .05, 11, below=S.leaf)
    if S.dry:                   # the hole where her heart sits, golden cracks run away from it
        t.patch((0, -.5, 5.82), (0, -1, 0), [(.02, .44), (.13, .22), (.33, .26), (.24, .02), (.30, -.20), (.10, -.20), (-.02, -.42), (-.13, -.20), (-.33, -.22), (-.22, .02), (-.30, .24), (-.10, .22)], '#1b0c14', depth=.6)
        for i, q in enumerate(([(.22, -1, 5.96), (.36, -1, 6.16), (.34, -1, 6.42)], [(-.24, -1, 5.72), (-.40, -1, 5.56), (-.36, -1, 5.30)], [(.0, -1, 5.42), (.09, -1, 5.16), (-.02, -1, 4.92), (.06, -1, 4.62)], [(-.22, -1, 6.02), (-.40, -1, 6.20), (-.30, -1, 6.46)])): m.add(skin(t, q, .085, S.glow, off=.014, seed=i, step=.12), w)
    m.add(t, w); m.add(ring(.345, .055, 10, 4, S.gold, ry=.075).move(0, -.02, 4.92), 'spine')
    oval = lambda k: lambda p: V((p.x * k * (.84 if S.dry else 1), p.y * (.92 if S.dry else 1), p.z))
    for i in range(9):          # the breastplate: dark leaves up to the collar bones, with red tips
        a = (i - 4) * 40
        if S.dry and i in (4, 7, 2): continue
        m.add(petal([(0, -.42, 5.30), (0, -.53, 5.74), (0, -.485, 6.14), (0, -.33, 6.50)], [.10, .23, .20, 0], S.leaf, front=(0, 1, 0), back=[S.leaf, S.leaf2, S.leaf2, S.leaf] if i % 2 else [S.leaf2, S.leaf3, S.leaf3, S.leaf2], tip=S.rose2, at=2, zig=.045, cup=.30, t=.04, rib=.02).rot(0, 0, a).map(oval(1.34)), 'chest')
    for i in range(7):          # below it a belt of leaves, in front a red one
        a = (i - 3) * 360 / 7; c = i == 3
        if S.dry and c: continue
        m.add(petal([(0, -.27, 4.86), (0, -.41, 5.24), (0, -.52, 5.58), (0, -.60, 5.86 if c else 5.76)], [.13, .22, .21, 0], S.rose2 if c else S.leaf3, front=(0, 1, 0), back=[S.rose2, S.rose3] * 2 if c else [S.leaf2, S.leaf3, S.leaf3, S.leaf2], tip=S.rose4 if c else S.lime, at=2, zig=.05, cup=.34, t=.05, rib=.03).rot(0, 0, a).map(oval(1.2)), w)
    for i in range(10):         # the neckline: a ruff of small petals that runs into the great collar
        if S.dry and i % 3 == 1: continue
        a = i * 36 + 18; m.add(petal([(0, -.20, 6.60), (0, -.37, 6.57), (0, -.55, 6.40 - .03 * (i % 2))], [.09, .15, 0], S.rose3, front=(0, 0, -1), back=S.rose2 if i % 2 else S.rose3, tip=S.rose4, at=1, zig=.03, cup=.3, t=.03, n=3).rot(0, 0, a).map(oval(1.32)), 'chest')
    return w


def clamp01(x): return max(0, min(1, x))


def head(m, S):
    m.add(loft([R((0, .06, 7.0), .15), R((0, .08, 7.2), .28, .28), R((0, .10, 7.55), .38, .38), R((0, .10, 7.86), .33, .36), R((0, .10, 8.05), .14, .18)], 9, S.dark), 'head')
    k = loft([R((0, -.30, 6.97), .05, .05), R((0, -.27, 7.10), .17, .19), R((0, -.18, 7.34), .33, .30), R((0, -.14, 7.62), .39, .33), R((0, -.12, 7.86), .34, .28), R((0, -.10, 8.02), .17, .14)], 12, S.mask, start=0).cut((0, -.16, 0), (0, -1, 0), keep='pos')
    k.paint('#e8d3bd' if S.dry else '#f3ddcc', lambda c, n: abs(n.x) > .72)
    if S.dry:                   # a piece of the mask is gone
        k.patch((.27, -.36, 7.60), (.5, -1, .06), [(-.07, .40), (.10, .30), (.30, .34), (.34, -.02), (.26, -.30), (.10, -.22), (.02, -.44), (-.08, -.20), (-.20, -.14), (-.12, .02), (-.21, .12), (-.10, .20)], S.dark, depth=.6)
        for i, q in enumerate(([(-.05, -1, 7.98), (-.13, -1, 7.80), (-.08, -1, 7.66)], [(.18, -1, 7.24), (.10, -1, 7.12), (.12, -1, 7.02)], [(-.30, -1, 7.42), (-.24, -1, 7.28), (-.30, -1, 7.16), (-.20, -1, 7.06)])): m.add(skin(k, q, .05, S.glow, off=.012, seed=i + 5, step=.07), 'head')
    m.add(k, 'head')
    m.add(hull([V(p) for p in ((-.045, -.44, 7.66), (.045, -.44, 7.66), (0, -.505, 7.62), (0, -.575, 7.36), (-.06, -.47, 7.33), (.06, -.47, 7.33), (0, -.47, 7.29))], S.mask), 'head')
    for s in (1, -1):           # slanted eyes in dark paint, a red tear, golden leaves for brows
        e = lambda o, y, c, t=.05: plate([(s * x, z) for x, z in o], t, .012, c).rot(0, 0, s * 20).move((s * .175, y, 7.555))
        (not S.dry or s < 0) and m.add(e([(-.13, -.045), (-.02, .055), (.11, .085), (.21, .15), (.13, -.01), (.0, -.06)], -.432, S.rose), 'head'); m.add(e([(-.095, -.02), (-.01, .025), (.10, .06), (.05, -.012), (-.02, -.035)], -.462, EYE).scale(*((1.25, 1, 1.5) if S.dry and s > 0 else (1, 1, 1)), about=(s * .19, -.462, 7.58)), 'eyes')
        if S.dry and s > 0: continue
        m.add(plate([(s * x, z) for x, z in ((-.02, .02), (.03, .0), (.02, -.20), (0, -.30), (-.018, -.14))], .04, .008, S.rose2).rot(8, 0, s * 26).move((s * .20, -.425, 7.47)), 'head')
        m.add(spike((s * .05, -.46, 7.70), (s * .50, -.18, 7.98), .055, 4, bend=(0, -.05, .05), segs=3, col=S.gold, full=.9, flat=.6), 'head')
    m.add(plate([(-.10, .012), (-.03, .034), (0, .016), (.03, .034), (.10, .012), (0, -.045)], .05, .01, S.rose2).move((0, -.468, 7.205)), 'head'); m.add(gem(.06, .12, 6, col=C('#c8ff7a', 'glow')).rot(90, 0, 0).move((0, -.46, 7.80)), 'head')
    for i, a in enumerate((-74, -44, -15, 15, 44, 74)):          # hair of vines, combed back
        c = V((sin(rad(a)) * .36, 0, cos(rad(a)) * .40)); m.add(tube([(c.x * .72, -.24, 7.62 + c.z * .92), (c.x * 1.0, .02, 7.66 + c.z * 1.06), (c.x * 1.02, .34, 7.60 + c.z * .86), (c.x * .72, .56, 7.34 + c.z * .4)], [.075, .115, .105, .05], 5, S.vine if i % 2 else S.dark), 'head')


def crown(m, S):
    b = 'crown'; tilt = lambda p: p.rot(7, 0, 0, about=(0, .05, 7.95))
    m.add(tilt(ring(.41, .045, 11, 4, S.gold, ry=.07).move(0, .06, 8.0)), b)
    for i in range(9): w = i * 40; l = (.62, .30, .44, .28, .34, .28, .34, .28, .44)[i]; m.add(tilt(spike(ring_at(w, .41, 8.0) + V((0, .06, 0)), ring_at(w, .47, 8.02 + l) + V((0, .06, 0)), .065, 4, segs=2, col=S.gold, full=.5)), b)
    pale, col = (S.wood, S.dash) if not S.dry else (S.wood2, S.dash)
    for s in (1, -1):           # antlers of branches
        broken = S.dry and s < 0; f = 1 if s > 0 else .93; pts = [(s * .26, .16, 8.0), (s * .58 * f, .26, 8.52), (s * .98 * f, .24, 9.02), (s * 1.02 * f, .10, 9.62), (s * .80, -.06, 10.12)][:3 if broken else 5]
        m.add(tube(pts, [.115, .095, .085, .06, .0][:len(pts)], 6, col), b); a, c = V(pts[1]), V(pts[2]); twigs = [(a, a + V((s * .62, .10, .12)), .06), (a.lerp(c, .55), a.lerp(c, .55) + V((-s * .10, .02, .62)), .055)]
        if not broken: d = V(pts[3]); twigs += [(c, c + V((s * .60, .02, .22)), .06), (d, d + V((s * .36, -.04, .38)), .045)]
        for p, q, r in twigs: m.add(spike(p, q, r, 4, bend=(0, 0, -.05), segs=2, col=col), b)
        ends = [(twigs[0][1], .30), (twigs[1][1], .24)] + ([] if broken else [(V(pts[4]), .34), (twigs[2][1], .28), (twigs[3][1], .22), (V(pts[2]) + V((0, -.08, 0)), .3)])
        for i, (p, z) in enumerate(ends):
            if S.dry:
                if i % 2 == 0: m.add(petal([(0, 0, 0), (s * .10, -.05, -.16), (s * .06, -.02, -.38)], [.03, .11, 0], S.rose3, front=(0, -1, 0), back=S.rose2, n=3, t=.03).move(p), b)
            else: m.add(blossom(z * 1.15, ('#fff1e6', CR4, C('#ffd84a', 'soft')) if i % 3 else (CR3, CR2, C('#ffd84a', 'soft')), seed=i).aim((s * .5, -.55, .65), 0, p), b)
    if not S.dry:
        for x, h, l in ((0, .30, 1.05), (-.16, .22, .72), (.17, .24, .62)): m.add(spike((x, h, 8.05), (x * 1.8, h + .1, 8.05 + l), .07, 5, segs=2, col=col), b)
        m.add(blossom(.42, (CR3, CR2, C('#ffd84a', 'soft'))).aim((0, -.75, .6), 0, (0, -.16, 8.34)), b)


def arms(m, S, both=True, side_only=None):
    r = random.Random(8); U, F, H = [(V(a), V(b)) for a, b in ARMS.values()]
    def add(p, bone):
        if side_only in (None, 'L'): m.add(p, bone)
        if side_only in (None, 'R'): m.add(p.mirror() if side_only is None else p.bone(bone).mirror())
    k = [('armL1', *U), ('armL2', *F)]
    p = tube([U[0] + V((-.12, 0, .02)), U[0], U[0].lerp(U[1], .5), U[0].lerp(U[1], .92), F[0].lerp(F[1], .10), F[0].lerp(F[1], .5), F[1]], [.13, .185, .15, .125, .15, .12, .085], 7, S.wood, jit=.01)
    p.paint(S.wood2, lambda c, n: r.random() < .18).paint(S.dash, lambda c, n: r.random() < .09); add(p, along(k, .3))
    if S.dry: [add(skin(p, q, .06, S.glow, off=.012, seed=9 + i, step=.12), along(k, .3)) for i, q in enumerate(([(.72, -1, 6.1), (.86, -1, 5.86), (.88, -1, 5.62)], [(1.18, -1, 4.96), (1.22, -1, 4.76), (1.32, -1, 4.52)]))]
    pts = [U[0].lerp(U[1], i / 7) if i < 7 else F[0].lerp(F[1], (i - 7) / 8) for i in range(15)]; rr = lambda i: .19 - .006 * i
    add(tube([p + V((sin(i * 1.25) * rr(i), cos(i * 1.25) * rr(i), 0)) for i, p in enumerate(pts)], [.02] + [.04] * 13 + [.0], 3, S.vine), along(k, .3))
    palm = H[0]; d = (H[1] - H[0]).normalized(); add(hull([palm + V(q) for q in ((-.07, -.05, .03), (.07, .05, .03), (-.05, .07, .02), (.05, -.08, .02), (-.03, -.12, -.22), (.05, .0, -.24), (.02, .09, -.20))], S.wood2), 'handL')
    for i, (x, y, l) in enumerate(((-.03, -.12, .46), (.03, -.05, .56), (.05, .02, .52), (.03, .09, .42), (-.09, -.10, .30))): a = palm + V((x, y, -.18 if i < 4 else -.06)); add(spike(a, a + V((x * 1.2 + .02, y * .8 - .10, -l)), .042, 4, bend=(.05, .03, 0), segs=3, col=S.wood2, tipcol=S.dash, at=.66), 'handL')


def shoulders(m, S):
    def pad(s, n, k, bone):
        for i in range(n):
            z = i / max(1, n - 1); m.add(petal([(s * .34, .02, 6.60 - .05 * i), (s * .72, .0, 6.74 - .10 * i), (s * 1.06 * k, -.02, 6.66 - .24 * i), (s * (1.36 * k - .10 * i), -.02, 6.38 - .34 * i)], [.18, .34 - .02 * i, .28, 0], S.leaf2 if i % 2 else S.rose, front=(0, 0, -1), back=[S.leaf2, S.leaf3, S.leaf3, S.leaf2] if i % 2 else [S.rose, S.rose2, S.rose2, S.rose], tip=S.lime if i % 2 else S.rose3, at=2, zig=.05, cup=.5, t=.06, rib=.04), bone)
        for x, l in ((.62, .42), (.92, .34)): m.add(spike((s * x, .02, 6.66), (s * (x + .16), .06, 6.70 + l), .075, 4, segs=2, col=THORN, tipcol=TIP, at=.5, zig=.03), bone)
    pad(1, 3 if not S.dry else 2, 1.05, 'armL1'); pad(-1, 2 if not S.dry else 1, .95, 'armR1')
    if not S.dry: m.add(blossom(.5, (CR3, CR2, C('#ffd84a', 'soft'))).aim((-.5, -.8, .5), 0, (-.58, -.26, 6.62)), 'chest')


def fan(m, S, angles, l=2.1):
    """the great collar behind her head"""
    for i, a in enumerate(angles):
        u = V((sin(rad(a)), 0, cos(rad(a)))); c = V((0, .24, 6.42)); y = V((0, 1, 0)); k = l * (1 - .10 * (i % 2) - .0016 * abs(a))
        m.add(petal([c + u * .25, c + u * k * .42 + y * .10, c + u * k * .78 + y * .24, c + u * k + y * .16], [.10, .30, .34, 0], [S.rose2, S.rose3, S.rose3, S.rose2] if i % 2 == 0 else [S.rose, S.rose2, S.rose2, S.rose], front=(0, -1, 0), back=S.leaf, tip=S.rose4 if i % 2 == 0 else S.rose3, at=2, zig=.07, cup=.24, t=.05, rib=.03), 'collar')
    for a, b in zip(angles, angles[1:]):
        w = (a + b) / 2; u = V((sin(rad(w)), 0, cos(rad(w)))); c = V((0, .34, 6.42)); m.add(spike(c + u * .3, c + u * (l + .28) + V((0, .16, 0)), .055, 4, segs=2, col=THORN, tipcol=TIP, at=.72, zig=.03), 'collar')

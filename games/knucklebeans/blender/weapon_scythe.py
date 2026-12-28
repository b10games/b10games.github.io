"""The scythe "Long Harvest": seven scythes, and the lights, ghosts, wheels and moons that belong to them -> assets/w_scythe.glb"""
from math import hypot, atan2, degrees
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
from kb import _paint_id


# ------------------------------------------------------------------ helpers: blades are drawn from the side, points are (forward, up), thickness goes along X
class Sheet:
    def __init__(self): self.bm = bmesh.new(); self.lay = self.bm.faces.layers.int.new('c')

    def v(self, x, f, u): return self.bm.verts.new((x, -f, u))

    def f(self, vs, col):
        l = []
        for q in vs:
            if q not in l: l.append(q)
        if len(l) > 2 and not self.bm.faces.get(l): self.bm.faces.new(l)[self.lay] = _paint_id(col)

    def part(self): bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces); return Part(self.bm, None)


def slab(outer, inner, t, col, edge, cheek, ridge):
    """an axe head: outer = [(forward, up, half thickness)] all around (0 = sharp), inner = the flat inside (as many points, half thickness t), ridge = (forward, up, more): lifts the flat into facets"""
    g = Sheet(); n = len(outer); A, B = [], []
    for f, u, h in outer: a = g.v(-h, f, u); A.append(a); B.append(g.v(h, f, u) if h else a)
    IA, IB = [g.v(-t, *p) for p in inner], [g.v(t, *p) for p in inner]; f, u, h = ridge; a, b = g.v(-t - h, f, u), g.v(t + h, f, u)
    for i in range(n):
        j = (i + 1) % n; c = edge if A[i] is B[i] and A[j] is B[j] else col
        g.f([A[i], A[j], IA[j], IA[i]], c); g.f([B[j], B[i], IB[i], IB[j]], c); g.f([A[j], A[i], B[i], B[j]], col); g.f([IA[i], IA[j], a], cheek); g.f([IB[j], IB[i], b], cheek)
    return g.part()


def saber(rows, edge, cheek, back=None, x=0):
    """a curved blade: rows of (cutting edge, bevel, back, half thickness at the bevel, at the back); a row with one point is a tip. cheek: a colour, or a list with one per piece"""
    g = Sheet(); L = []; back = back or (cheek[0] if isinstance(cheek, list) else cheek)
    for r in rows:
        if len(r) == 1: p = g.v(x, *r[0]); L.append((p,) * 5); continue
        e, b, k, tb, tk = r; L.append((g.v(x, *e), g.v(x - tb, *b), g.v(x - tk, *k), g.v(x + tk, *k), g.v(x + tb, *b)))
    for n, (p, q) in enumerate(zip(L, L[1:])):
        c = cheek[n % len(cheek)] if isinstance(cheek, list) else cheek
        for i, col in enumerate((edge, c, back, c, edge)): j = (i + 1) % 5; g.f([p[i], p[j], q[j], q[i]], col)
    for p in (L[0], L[-1]): g.f(p, back)
    return g.part()


def arc(c, a, r): return (c[0] + cos(rad(a)) * r, c[1] + sin(rad(a)) * r)


def crescent(c, rows, edge, cheek, back=None):
    """a blade around c: rows of (angle, edge, bevel, back) as radii, or (angle, radius) for a tip"""
    return saber([(arc(c, *r),) if len(r) == 2 else (arc(c, r[0], r[1]), arc(c, r[0], r[2]), arc(c, r[0], r[3]), .046, .058) for r in rows], edge, cheek, back)


def wing(at, ang, rows, L, W, edge, cheek, back=None, x=0, t=.032):
    """a long blade that points `ang` degrees from up towards the front: rows of (along, edge, bevel, back) in parts of L and W, the last one (along, edge) is the tip"""
    a = rad(ang); p = lambda l, w: (at[0] + sin(a) * l * L + cos(a) * w * W, at[1] + cos(a) * l * L - sin(a) * w * W)
    return saber([(p(*r),) if len(r) == 2 else (p(r[0], r[1]), p(r[0], r[2]), p(r[0], r[3]), t * (1 - r[0] * .45), t * 1.15 * (1 - r[0] * .5)) for r in rows], edge, cheek, back, x)


def bow(pts, col, n=6, **k):
    """a bent, tapering piece: pts = [(forward, up, half thickness along X, half width, colour or None)]"""
    return loft([R((0, -p[0], p[1]), p[2], p[3], col=p[4] if len(p) > 4 else None, zig=p[5] if len(p) > 5 else 0) for p in pts], n, col, **k)


def shaft(pts, col, n=6, **k):
    """a crooked handle: pts = [(forward, up, half thickness, half width, colour or None, zigzag)]"""
    return loft([R((0, -p[0], p[1]), p[2], p[3], col=p[4] if len(p) > 4 else None, zig=p[5] if len(p) > 5 else 0, turn=(4 if i % 2 else -4)) for i, p in enumerate(pts)], n, col, flat=True, **k)


def wrap(m, a, b, r, col, f=0):
    """bandage around the grip, with crossing turns"""
    dark = mix(col, INK, .26); p = loft([R((0, -f, a - .012), r * .84), R((0, -f, a), r * 1.08, turn=8), R((0, -f, (a + b) / 2), r * .98, turn=2), R((0, -f, b), r * 1.05, turn=5), R((0, -f, b + .012), r * .84)], 7, col, flat=True); l = (b - a) / 4
    for i in range(1, 4): p.cut((0, -f, a + l * i), ((.5 if i % 2 else -.5), .2, 1), dark if i % 2 else col)
    m.add(p)


def lump(pts, col): return hull([(x, -f, u) for x, f, u in pts], col)


def hub(m, at, r, col, gemcol, x=.062, g=.62):
    """a round plate with a stone in it, on both sides of the head"""
    m.both(loft([R((0, 0, 0), r, turn=10), R((0, 0, .030), r * 1.04, turn=10), R((0, 0, .048), r * .80, turn=10)], 7, col, flat=True).rot(0, 90, 0).move(x, -at[0], at[1])); m.both(gem(r * g, r * .9, 6, col=gemcol).rot(0, 90, 0).move(x + .035, -at[0], at[1]))


def leaf(at, d, l, w, col, roll=0, bend=.04): return spike((0, 0, 0), (0, 0, l), w, 4, (0, bend, 0), 3, col, flat=.22, full=.35).aim((d[2] if len(d) > 2 else 0, -d[0], d[1]), roll).move(0, -at[0], at[1])


def marks(n, tip, base): empty(n + '_tip', (0, -tip[0], tip[1])); empty(n + '_base', (0, -base[0], base[1]))


def sickle(line, edge, cheek, back=None, x=0, bevel=.32):
    """a curved blade along a line [(forward, up, width, half thickness, more at the back)]; the last point (forward, up) is the tip. The cutting edge is on the lower side when the line runs to the front"""
    n = len(line); rows = []
    for i, p in enumerate(line):
        if len(p) == 2: rows.append((p,)); continue
        a, b = line[max(0, i - 1)], line[min(n - 1, i + 1)]; d = (b[0] - a[0], b[1] - a[1]); l = hypot(*d); nx, nu = d[1] / l, -d[0] / l; w = p[2] / 2; o = w + (p[4] if len(p) > 4 else 0)
        e, k = (p[0] + nx * w, p[1] + nu * w), (p[0] - nx * o, p[1] - nu * o); rows.append((e, (e[0] + (k[0] - e[0]) * bevel, e[1] + (k[1] - e[1]) * bevel), k, p[3], p[3] * 1.12))
    return saber(rows, edge, cheek, back, x)


def band(p, at, no, w, col):
    """a painted stripe across a blade: from the point `at`, w wide, along `no` (both forward, up)"""
    a = V((0, -at[0], at[1])); q = V((0, -no[0], no[1])).normalized(); b = a + q * w; return p.cut(a, q).cut(b, q).paint(col, lambda c, m: (c - a).dot(q) > 0 > (c - b).dot(q) and abs(m.x) > .5)


def strip(pts, w, col, x=0, t=.010):
    """a strip of cloth: pts = [(forward, up, sideways)], gets narrower and ends in two tails"""
    n = len(pts); L = []
    for i, (f, u, s) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]; d = V((0, -(b[0] - a[0]), b[1] - a[1])).normalized(); q = V((0, d.z, -d.y)) * w * (1 - .35 * i / (n - 1)) / 2; c = V((x + s, -f, u)); L.append((c - q, c + q))
    g = Sheet(); e = V((t, 0, 0)); R4 = [[g.bm.verts.new(v) for v in (p - e, q - e, q + e, p + e)] for p, q in L]
    for A, C2 in zip(R4, R4[1:]):
        for i in range(4): g.f([A[i], A[(i + 1) % 4], C2[(i + 1) % 4], C2[i]], col)
    g.f(R4[0], col); g.f(R4[-1], col); return g.part()


def grips(n, tip, base, f=0.): marks(n, tip, base); empty(n + '_grip2', (0, -f, -.36))


def collar(m, u0, u1, r, col, f=0, w=1.25): m.add(shaft([(f, u0 - .03, r * .8, r * .8 * w), (f, u0, r * 1.06, r * 1.06 * w), (f, u1, r * 1.0, r * w), (f, u1 + .03, r * .76, r * .76 * w)], col))


STEEL_B, STEEL_E, STEEL_D, GOLDEN, CLOTH = C('#8f9cc0', 'metal'), C('#fbfdff', 'metal'), C('#4f5a7c', 'metal'), C(GOLD, 'gold'), C('#f1e2c0')


# ------------------------------------------------------------------ Long Harvest: a farmer's scythe that grew too big
def harvest():
    n = 'scythe'; m = Model(n); WOOD, CUTW, WHEAT, RED = C('#7b5264'), C('#e2b98e'), C('#ffc94a', 'satin'), C('#e8604c')
    m.add(shaft([(.055, -.62, .030, .036), (.045, -.585, .058, .072), (.010, -.47, .050, .060), (-.022, -.30, .044, .052, CUTW, .03), (-.030, -.05, .043, .050), (-.022, .22, .042, .049), (.010, .52, .044, .052), (.042, .84, .048, .058, WOOD, .03), (.030, 1.10, .056, .074), (-.030, 1.40, .066, .100), (-.070, 1.55, .040, .058)], WOOD))
    wrap(m, -.12, .13, .061, CLOTH, -.026); wrap(m, -.43, -.30, .061, CLOTH, -.008)
    b = sickle([(-.05, 1.31, .34, .060), (.30, 1.445, .40, .058), (.70, 1.450, .43, .052), (1.08, 1.29, .40, .044), (1.40, 1.00, .29, .034), (1.68, .50)], STEEL_E, STEEL_B, STEEL_D); m.add(band(b, (.17, 1.4), (1, .28), .085, WHEAT))
    m.add(lump([(x * .088, f, u) for x in (-1, 1) for f, u in ((-.15, 1.13), (.115, 1.12), (.13, 1.49), (-.13, 1.54))] + [(x * .105, f, u) for x in (-1, 1) for f, u in ((-.02, 1.22), (.0, 1.43))], STEEL_D))
    m.add(wing((-.10, 1.36), -62, [(0, -.42, -.10, .42), (.45, -.46, -.10, .34), (1.0, -.10)], .46, .24, STEEL_E, STEEL_B, STEEL_D, t=.05))
    wrap(m, .985, 1.075, .070, RED, .040); m.add(strip([(-.02, 1.02, .01), (-.16, .96, .03), (-.27, .84, .02), (-.33, .69, .05)], .095, RED, .02)); m.add(strip([(-.01, 1.0, -.01), (-.11, .88, -.03), (-.15, .73, -.05)], .085, mix(RED, INK, .15), -.02))
    for f, u, x, r in ((-.27, .94, .05, .046), (-.31, 1.10, -.03, .050), (-.17, .78, -.07, .042)): d = V((f, u - 1.05)).normalized(); m.add(spike((x * .3, 0, 1.04), (x, -f, u), .014, 4, (0, 0, .02), 2, WHEAT, full=.8)); m.add(crystal((x, -f + d.x * .02, u - d.y * .02), (x * 1.5, -(f + d.x * .22), u + d.y * .22 - .03), r, 5, .42, .5, WHEAT))      # ears of wheat
    grips(n, (.55, 1.66), (.62, 1.18), -.01); return m.build(ground=False)


# ------------------------------------------------------------------ Wisplight: a lantern for lost lights
VIOLET, VIOLET_D, LILAC, PALE, WISP, NIGHT = C('#6f55dc', 'satin'), C('#4a30a6', 'satin'), C('#a793ff', 'satin'), C('#eef4ff', 'metal'), C('#9dfff0', 'glow'), C('#3b2a72')


def lantern(m, f, u, s=1., glass=WISP, metal=GOLDEN):
    """hangs from (f, u)"""
    p = [loft([R((0, 0, .02), .030), R((0, 0, -.03), .10), R((0, 0, -.09), .155), R((0, 0, -.12), .15)], 6, metal, flat=True), loft([R((0, 0, -.11), .105), R((0, 0, -.20), .125), R((0, 0, -.31), .100)], 6, glass, flat=True), loft([R((0, 0, -.30), .13), R((0, 0, -.35), .145), R((0, 0, -.40), .07), R((0, 0, -.47), .015)], 6, metal, flat=True)]
    p += [box((.026, .026, .22), (cos(rad(a)) * .125, sin(rad(a)) * .125, -.21), .004, col=metal) for a in (0, 60, 120, 180, 240, 300)]
    for q in p: m.add(q.scale(s).move(0, -f, u))


def flames(m, pts, col, tip, x=0):
    """tongues of cold fire on the back of a blade: (from forward, up, to forward, up, thickness)"""
    for f, u, f1, u1, r in pts: m.add(spike((x, -f, u), (x, -f1, u1), r, 4, (0, -.10, -.02), 3, col, tip, at=.55, flat=2.3, full=.42))


def wisplight():
    n = 'scythe_a'; m = Model(n)
    m.add(shaft([(.03, -.70, .024, .028), (.03, -.62, .056, .066, GOLDEN), (.02, -.55, .060, .072, NIGHT), (-.015, -.36, .046, .054), (-.030, -.05, .044, .051), (-.012, .30, .044, .052), (.030, .66, .046, .056), (.036, 1.00, .054, .070), (-.010, 1.36, .064, .096)], NIGHT))
    m.add(bow([(-.02, 1.34, .062, .092), (-.055, 1.60, .056, .078), (-.17, 1.80, .050, .066), (-.36, 1.87, .044, .056), (-.53, 1.79, .038, .048), (-.60, 1.64, .032, .040), (-.55, 1.52, .024, .030), (-.47, 1.53, .010, .012)], NIGHT, 6, flat=True)); lantern(m, -.585, 1.60, 1.12)
    wrap(m, -.12, .13, .062, C('#d8d2f2'), -.024); wrap(m, -.43, -.30, .062, C('#d8d2f2'), -.010); collar(m, 1.10, 1.17, .072, GOLDEN, .026)
    b = sickle([(-.03, 1.33, .36, .060), (.32, 1.475, .43, .058), (.75, 1.490, .47, .052), (1.17, 1.320, .43, .045), (1.53, .98, .31, .034), (1.82, .36)], PALE, VIOLET, VIOLET_D); m.add(b)
    flames(m, [(.24, 1.60, -.02, 1.98, .064), (.64, 1.66, .38, 2.16, .078), (1.06, 1.54, .86, 2.06, .074), (1.42, 1.22, 1.36, 1.68, .058)], VIOLET, LILAC)
    m.both(crystal((.062, -.20, 1.42), (.062, -.62, 1.47), .055, 4, .4, .45, WISP)); m.both(crystal((.056, -.74, 1.46), (.056, -1.02, 1.36), .040, 4, .4, .45, WISP))      # light under the skin of the blade
    m.add(strip([(.02, 1.06, .0), (-.10, .98, .02), (-.20, .84, .0), (-.21, .68, .03)], .10, LILAC)); grips(n, (.60, 1.72), (.66, 1.18), -.01); return m.build(ground=False)


# ------------------------------------------------------------------ Ghost Parade: the staff of the drum major
IVORY, GRAPE, MINT, BODY, INKY = C('#fff4de'), C('#6c4cd8', 'satin'), C('#79f5dc', 'glow'), C('#b4f2e0', 'soft'), C('#2a1d4e')


def face(m, y, z, s=1., mouth=True, turn=0):
    """two eyes and a smile on the front (towards -Y); turn = to another side"""
    disc = lambda x, h, w, l, t, col: m.add(loft([R((0, 0, 0), w, l), R((0, 0, t), w * .84, l * .84)], 7, col).rot(90, 0, 0).move(x, y, z + h).rot(0, 0, turn))
    for x in (-1, 1): disc(x * .096 * s, 0, .038 * s, .064 * s, .028 * s, INKY)
    if mouth: disc(0, -.120 * s, .062 * s, .044 * s, .032 * s, C('#c2487a'))


def crownlet(m, at, r, h, n=5, col=GOLDEN, tilt=0):
    p = [loft([R((0, 0, 0), r), R((0, 0, h * .34), r * 1.05)], n * 2, col, flat=True)] + [spike((cos(rad(360 / n * i + 90)) * r * .92, sin(rad(360 / n * i + 90)) * r * .92, h * .25), (cos(rad(360 / n * i + 90)) * r * 1.18, sin(rad(360 / n * i + 90)) * r * 1.18, h), r * .30, 4, (0, 0, 0), 2, col, full=.3) for i in range(n)]
    for q in p: m.add(q.rot(tilt, 0, 0).move(*at))


def parade():
    n = 'scythe_a1'; m = Model(n); cols = [IVORY, GRAPE]
    pts = [(.0, -.64 + .16 * i, .050 + (.006 if i % 2 else 0), .056 + (.006 if i % 2 else 0), cols[i % 2], .035) for i in range(12)]; m.add(shaft(pts + [(0, 1.27, .060, .07, GOLDEN), (0, 1.32, .13, .13), (0, 1.38, .09, .09)], IVORY))
    m.add(loft([R((0, 0, -.90), .02), R((0, 0, -.84), .085), R((0, 0, -.76), .105), R((0, 0, -.68), .075), R((0, 0, -.62), .062)], 7, GOLDEN, flat=True)); wrap(m, -.12, .13, .070, GRAPE); wrap(m, -.43, -.30, .070, GRAPE)
    m.add(loft([R((0, 0, 1.36), .15), R((0, 0, 1.42), .235), R((0, 0, 1.60), .270, turn=6), R((0, 0, 1.80), .245), R((0, 0, 1.96), .165, turn=6), R((0, 0, 2.03), .06)], 9, BODY)); face(m, -.258, 1.74, 1.45, True, 90); face(m, -.258, 1.74, 1.45, True, -90); crownlet(m, (0, .02, 1.98), .135, .24, 5, GOLDEN, 6)          # the bean in the lantern
    m.add(ring(.30, .040, 12, 4, GOLDEN, .050).move(0, 0, 1.40))
    b = sickle([(.18, 1.46, .34, .060), (.52, 1.65, .46, .060, .03), (.80, 1.71, .50, .056, .14), (1.06, 1.68, .50, .053, .02), (1.32, 1.56, .48, .050, .13), (1.56, 1.36, .42, .044, .01), (1.78, 1.07, .33, .038, .10), (2.10, .36)], PALE, [GRAPE, GRAPE, VIOLET, GRAPE, VIOLET, GRAPE, VIOLET], GOLDEN); m.add(b)
    m.both(crystal((.064, -.42, 1.60), (.064, -.98, 1.70), .066, 4, .4, .45, MINT)); m.both(crystal((.056, -1.12, 1.66), (.056, -1.50, 1.42), .050, 4, .4, .45, MINT))
    m.add(wing((-.18, 1.58), -76, [(0, -.45, -.12, .45), (.40, -.55, -.12, .42), (.72, -.42, -.08, .20), (1.0, -.02)], .74, .30, PALE, GRAPE, GOLDEN, t=.05))
    rope = [(1.34, 1.17), (1.06, .96), (.72, .80), (.38, .74), (.03, .80)]
    for a, q in zip(rope, rope[1:]): m.add(box((.016, hypot(q[0] - a[0], q[1] - a[1]) + .01, .016), (0, 0, 0), .002, col=GOLDEN).rot(-degrees(atan2(q[1] - a[1], -(q[0] - a[0]))), 0, 0).move(0, -(a[0] + q[0]) / 2, (a[1] + q[1]) / 2))
    for i, col in enumerate((C('#ff7a6b'), C('#ffc94a'), C('#4fd8c4'), C('#ff8fc4'))): a, q = rope[i], rope[i + 1]; f, u, w = (a[0] + q[0]) / 2, (a[1] + q[1]) / 2, .125; g = (q[1] - a[1]) / (q[0] - a[0]); m.add(plate([(-f - w, u - w * g), (-f + w, u + w * g), (-f + .03, u - .27)], .022, .004, col).rot(0, 0, 90))       # flags
    grips(n, (.90, 1.98), (.95, 1.40)); return m.build(ground=False)


# ------------------------------------------------------------------ Last Harvest: three claws and an eye
BLACK, BLACK_L, BONEW, ROSE, ROSE_H = C('#2b1b4c', 'satin'), C('#4a2f7e', 'satin'), C('#f4e9e2'), C('#ff62ac', 'glow'), C('#ff2a8c', 'hot')


def last():
    n = 'scythe_a2'; m = Model(n)
    m.add(shaft([(.05, -.86, .014, .016), (.04, -.70, .050, .060, BONEW), (.02, -.60, .062, .076, BLACK, .03), (-.015, -.40, .046, .056), (-.03, -.05, .045, .053), (-.015, .28, .046, .056), (.03, .60, .046, .060, BLACK_L, .04), (.035, .92, .056, .080, BLACK, .04), (.0, 1.22, .066, .100)], BLACK))
    wrap(m, -.12, .13, .063, BONEW, -.024); wrap(m, -.43, -.30, .063, BONEW, -.012)
    for u, s in ((.46, 1), (.70, -1), (.94, 1)): m.add(spike((0, -.03, u), (0, -.03 - .20 * s, u + .15), .045, 4, (0, 0, -.03), 2, BLACK_L, full=.2))
    m.add(sickle([(-.10, 1.62, .30, .060), (.30, 1.90, .38, .060), (.78, 2.00, .41, .054), (1.27, 1.84, .39, .048), (1.70, 1.44, .31, .040), (2.12, .52)], PALE, [BLACK_L, BLACK, BLACK_L, BLACK, BLACK_L], BLACK))
    m.add(sickle([(.04, 1.42, .24, .052), (.38, 1.545, .28, .050), (.76, 1.52, .29, .045), (1.13, 1.30, .24, .037), (1.52, .66)], PALE, [BLACK, BLACK_L, BLACK, BLACK_L], BLACK_L))
    m.add(sickle([(.04, 1.20, .19, .046), (.30, 1.255, .21, .043), (.58, 1.18, .19, .036), (.94, .72)], PALE, [BLACK_L, BLACK, BLACK_L], BLACK))
    m.add(wing((-.08, 1.62), -34, [(0, -.42, -.08, .42), (.45, -.46, -.06, .34), (1.0, .10)], .74, .24, PALE, BLACK_L, BLACK, t=.045)); m.add(wing((-.10, 1.42), -74, [(0, -.42, -.08, .42), (.45, -.46, -.06, .34), (1.0, .05)], .62, .22, PALE, BLACK, BLACK_L, t=.045)); m.add(wing((-.06, 1.22), -112, [(0, -.42, -.08, .42), (.45, -.46, -.06, .34), (1.0, .0)], .44, .18, PALE, BLACK_L, BLACK, t=.04))
    eye = [(-.26, 1.42), (-.13, 1.53), (.03, 1.57), (.18, 1.52), (.30, 1.42), (.18, 1.32), (.03, 1.27), (-.13, 1.31)]; m.add(lump([(x * .085, f, u) for x in (-1, 1) for f, u in eye] + [(x * .115, f * .72 + .006, (u - 1.42) * .72 + 1.42) for x in (-1, 1) for f, u in eye], BONEW))
    m.both(gem(.100, .09, 8, col=ROSE_H).scale(1.5, 1, 1).rot(0, 0, 90).rot(0, 90, 0).move(.108, -.02, 1.42)); m.both(crystal((.150, -.02, 1.33), (.150, -.02, 1.51), .026, 4, .5, .5, BLACK))
    m.both(crystal((.062, -.42, 1.95), (.060, -1.02, 1.98), .040, 4, .4, .45, ROSE)); m.both(crystal((.050, -1.18, 1.90), (.045, -1.58, 1.58), .032, 4, .4, .45, ROSE))
    for p, w, c in (([(.02, 1.08, .01), (-.13, 1.00, .03), (-.25, .84, .02), (-.29, .62, .05)], .12, C('#8a3f86')), ([(.03, 1.05, -.01), (-.07, .90, -.03), (-.10, .70, -.05)], .10, C('#5c2f72'))): m.add(strip(p, w, c))
    grips(n, (.90, 2.16), (.95, 1.35), -.01); return m.build(ground=False)


# ------------------------------------------------------------------ Moonwheel: a moon on a stick
SILVER, SILVER_L, BLUE, BLUE_D, STARS = C('#b9c6f2', 'satin'), C('#ffffff', 'metal'), C('#4a5cc8', 'satin'), C('#2e3b96', 'satin'), C('#fff1b0', 'hot')


def star(m, f, u, r, col, w=.30, x=0, long=1.35):
    """four points of light, thick in the middle"""
    for i, (a, l) in enumerate(((90, long), (0, 1), (-90, long), (180, 1))): m.add(spike((x, -f, u), (x, -(f + cos(rad(a)) * r * l), u + sin(rad(a)) * r * l), r * w, 4, (0, 0, 0), 1, col, flat=1, full=0))


def moonwheel():
    n = 'scythe_b'; m = Model(n); c = (.20, 1.12)
    m.add(shaft([(.0, -.66, .030, .034), (.0, -.62, .064, .072, SILVER), (.0, -.54, .058, .066, BLUE_D), (-.012, -.36, .046, .052), (-.020, -.05, .045, .051), (-.010, .30, .045, .052), (.030, .66, .048, .056), (.090, 1.10, .052, .062), (.150, 1.50, .058, .070), (.165, 1.64, .062, .080)], BLUE_D))
    wrap(m, -.12, .13, .063, C('#dfe6ff'), -.018); wrap(m, -.43, -.30, .063, C('#dfe6ff'), -.012); collar(m, .52, .58, .066, SILVER, .02)
    m.add(crescent(c, [(176, 1.06), (156, 1.00, .88, .72), (126, 1.01, .85, .60), (96, 1.02, .84, .53), (66, 1.02, .84, .50), (36, 1.02, .84, .51), (6, 1.01, .85, .57), (-24, 1.00, .87, .67), (-50, .99, .89, .80), (-74, 1.05)], SILVER_L, [SILVER, C('#cfd8fa', 'satin')], BLUE))
    m.both(loft([R((0, 0, 0), .15), R((0, 0, .035), .16), R((0, 0, .055), .12)], 8, BLUE, flat=True).rot(0, 90, 0).move(.050, -.17, 1.72)); star(m, .30, 1.10, .23, STARS)
    m.add(ring(.085, .018, 8, 4, SILVER, .02).rot(0, 90, 0).move(0, 0, -.74)); grips(n, (.62, 2.02), (.40, 1.45), -.01); return m.build(ground=False)


# ------------------------------------------------------------------ Twin Crescents: one moon at each end
def twin():
    n = 'scythe_b1'; m = Model(n); GOLDM, GOLDM_L, NAVY = C('#ffd873', 'gold'), C('#fff8dc', 'metal'), C('#26337f', 'satin')
    m.add(shaft([(-.125, -1.32, .056, .070, GOLDM), (-.10, -1.10, .052, .064, NAVY), (-.04, -.80, .048, .056), (-.015, -.42, .046, .052), (0, 0, .046, .052), (.015, .40, .046, .053), (.05, .80, .050, .060), (.12, 1.20, .056, .070), (.17, 1.60, .062, .080, GOLDM)], NAVY)); wrap(m, -.13, .14, .064, C('#dfe6ff')); wrap(m, -.45, -.30, .064, C('#dfe6ff'), -.01); collar(m, .56, .62, .070, GOLDM, .022); collar(m, -.72, -.66, .068, GOLDM, -.030)
    t = [(142, 1.18), (120, 1.10, .94, .74), (94, 1.10, .91, .60), (66, 1.11, .90, .54), (38, 1.11, .90, .54), (10, 1.10, .91, .60), (-18, 1.09, .93, .71), (-44, 1.09, .97, .87), (-72, 1.18)]
    m.add(crescent((.22, 1.14), t, GOLDM_L, [SILVER, C('#cfd8fa', 'satin')], BLUE)); m.add(crescent((-.15, -.98), [(a + 180, *(r * .60 for r in q)) for a, *q in t], GOLDM_L, [SILVER, C('#cfd8fa', 'satin')], BLUE))
    m.add(crescent((.22, 1.14), [(112, .54), (90, .50, .44, .37), (50, .47, .40, .31), (10, .50, .44, .37), (-14, .54)], GOLDM, GOLDM, GOLDM)); star(m, .36, 1.10, .22, STARS); star(m, -.23, -.96, .13, STARS)
    for u, f, r in ((1.72, .17, .15), (-1.32, -.125, .11)): m.both(loft([R((0, 0, 0), r), R((0, 0, .035), r * 1.06), R((0, 0, .058), r * .78)], 8, GOLDM, flat=True).rot(0, 90, 0).move(.052, -f, u))
    grips(n, (.70, 2.12), (.45, 1.50)); return m.build(ground=False)


# ------------------------------------------------------------------ Hourcutter: the hand of a giant clock
BRASS, BRASS_L, MIDN, MIDN_L, TIME = C('#e9ab3c', 'gold'), C('#fff1c4', 'metal'), C('#22306f', 'satin'), C('#3d53a8', 'satin'), C('#8ff0ff', 'hot')


def dial(m, c, r, ticks=12, face=True):
    """a clock face that stands in the plane of the blade"""
    m.add(ring(r, r * .105, 24, 4, BRASS, r * .125).rot(0, 90, 0).move(0, -c[0], c[1]))
    if face: m.add(ring(r * .80, r * .115, 24, 4, MIDN, r * .05).rot(0, 90, 0).move(0, -c[0], c[1]))
    for i in range(ticks): a = i * 360 / ticks; l = .20 if i % 3 == 0 else .11; p, q = arc(c, a, r * (.93 - l)), arc(c, a, r * .93); m.add(crystal((0, -p[0], p[1]), (0, -q[0], q[1]), r * (.055 if i % 3 == 0 else .035), 4, .5, .8, BRASS_L if i % 3 == 0 else BRASS))


def hour():
    n = 'scythe_b2'; m = Model(n); c = (0, 1.42)
    m.add(shaft([(0, -.55, .066, .074, BRASS), (0, -.50, .070, .080), (0, -.46, .050, .058, MIDN), (-.012, -.25, .046, .053), (-.016, .0, .045, .052), (0, .30, .046, .054, BRASS), (0, .34, .062, .072), (0, .38, .062, .072, MIDN), (0, .42, .047, .055), (0, .76, .052, .064), (0, 1.0, .066, .085, BRASS), (0, 1.38, .070, .10)], MIDN)); wrap(m, -.12, .13, .063, C('#f3e6c8'), -.014); wrap(m, -.43, -.30, .063, C('#f3e6c8'), -.008)
    for a, b, r0, r1, col in ((-.60, -.72, .115, .045, BRASS_L), (-.72, -.84, .045, .115, TIME)): m.add(loft([R((0, 0, a), r0 * .86), R((0, 0, a + (b - a) * .4), r0 * .80 if r0 > r1 else r1 * .72), R((0, 0, b), r1 * .86)], 7, col, flat=True))
    for u in (-.585, -.865): m.add(loft([R((0, 0, u - .018), .125), R((0, 0, u + .018), .125)], 8, BRASS, flat=True))
    for a in (30, 150, 270): m.add(box((.022, .022, .28), (cos(rad(a)) * .105, sin(rad(a)) * .105, -.725), .004, col=BRASS))         # the hourglass
    dial(m, c, .50); m.add(spike((0, .10, 1.36), (0, -.72, 1.60), .070, 4, (0, 0, 0), 1, BRASS, flat=1.4, full=.9))
    m.add(sickle([(.44, 1.50, .20, .050), (.62, 1.56, .40, .054, .02), (.98, 1.60, .42, .050), (1.36, 1.46, .38, .044), (1.72, 1.12, .28, .035), (2.06, .46)], BRASS_L, [BRASS, MIDN_L, MIDN, MIDN_L, MIDN], BRASS))
    m.add(wing((-.02, 1.40), -24, [(0, -.20, -.08, .20), (.52, -.24, -.08, .24), (.66, -.62, -.14, .62), (1.0, 0)], .94, .20, BRASS_L, BRASS, BRASS, t=.050)); m.add(wing((-.02, 1.42), -150, [(0, -.20, -.08, .20), (.55, -.42, -.10, .42), (1.0, 0)], .40, .16, BRASS_L, BRASS, BRASS, t=.045))
    m.both(loft([R((0, 0, 0), .145), R((0, 0, .05), .150), R((0, 0, .075), .115)], 10, BRASS, flat=True).rot(0, 90, 0).move(.040, 0, c[1])); m.both(gem(.092, .10, 8, col=TIME).rot(0, 90, 0).move(.110, 0, c[1])); m.both(crystal((.058, -.72, 1.57), (.056, -1.22, 1.53), .044, 4, .4, .45, TIME))
    grips(n, (.98, 1.82), (1.0, 1.36), -.01); return m.build(ground=False)


# ------------------------------------------------------------------ what they call
def wisp():
    m = Model('wisp'); m.add(spike((0, 0, -.10), (0, .12, .36), .165, 6, (0, -.10, 0), 4, C('#74ead9', 'soft'), C('#bfa9ff', 'soft'), at=.6, full=.42)); m.add(loft([R((0, 0, -.20), .02), R((0, 0, -.16), .10), R((0, 0, -.08), .16)], 6, C('#74ead9', 'soft'), flat=True))
    face(m, -.140, .03, .72, False)
    return m.build(ground=False)


def ghost():
    """a little ghost bean with a pot lid for a helmet and a spear with a flag"""
    m = Model('ghost'); m.add(loft([R((0, .10, .0), .19, .20, zig=.06), R((0, .05, .10), .215), R((0, .01, .26), .250, turn=8), R((0, 0, .46), .262), R((0, 0, .64), .225, turn=8), R((0, 0, .77), .13), R((0, 0, .82), .04)], 8, BODY)); face(m, -.250, .54, 1.05)
    m.add(loft([R((0, 0, .66), .262), R((0, 0, .70), .270), R((0, 0, .80), .165), R((0, 0, .84), .05)], 8, C('#e9ab3c', 'gold'), flat=True)); m.add(spike((0, 0, .82), (0, .10, 1.08), .05, 4, (0, .05, 0), 3, C('#ff7a6b'), full=.4))
    m.add(spike((-.20, -.02, .42), (-.40, -.17, .50), .075, 5, (0, 0, 0), 2, BODY, full=.6)); m.add(spike((.20, -.02, .42), (.36, -.12, .30), .075, 5, (0, 0, 0), 2, BODY, full=.6)); m.add(box((.030, .030, 1.02), (-.40, -.18, .58), .004, col=C('#7b5264'))); m.add(crystal((-.40, -.18, 1.04), (-.40, -.18, 1.34), .058, 4, .35, .4, PALE)); m.add(plate([(.18, .98), (.18, .74), (-.22, .86)], .02, .003, GRAPE).rot(0, 0, 90).move(-.40, -.36, 0)); return m.build(ground=False)


def wheel():
    """two moons around a star, flat like a wheel (it turns around X)"""
    m = Model('wheel'); G, GL = C('#ffd873', 'gold'), C('#fff8dc', 'metal'); t = [(108, .92), (86, .86, .74, .56), (52, .86, .70, .40), (16, .86, .69, .36), (-20, .86, .72, .46), (-46, .88, .78, .64), (-66, .94)]
    for k in (0, 180): m.add(crescent((0, 0), [(a + k, *q) for a, *q in t], GL, [SILVER, C('#cfd8fa', 'satin')], BLUE))
    m.add(ring(.28, .040, 12, 4, G, .050).rot(0, 90, 0)); star(m, 0, 0, .20, STARS, .34, 0, 1.0); return m.build(ground=False)


def moon():
    """full, sleepy and heavy. Radius 1, origin in the middle"""
    m = Model('moon'); L, D, S = C('#f1d892', 'soft'), C('#cda968', 'soft'), C('#54424c'); rs = [(-1, .16), (-.86, .52), (-.58, .82), (-.2, .985), (.2, .985), (.58, .82), (.86, .52), (1, .16)]
    p = loft([R((0, 0, z), r, turn=(13 if i % 2 else 0)) for i, (z, r) in enumerate(rs)], 12, L, stagger=True); seas = [V((.62, -.60, .52)), V((-.78, -.35, -.42)), V((.3, .85, .3)), V((-.5, .6, .55)), V((.85, .1, -.35))]; m.add(p.paint(D, lambda c, q: any((c.normalized() - s.normalized()).length < .42 for s in seas)))
    on = lambda x, z: (x, -(max(0, 1 - x * x - z * z) ** .5) * .985, z); arch = lambda x0, z0, w, h: [on(x0 + w * q, z0 - h * (1 - q * q)) for q in (-1, -.5, 0, .5, 1)]
    for x in (-1, 1): m.add(tube(arch(x * .36, .22, .17, .13), [.030, .050, .056, .050, .030], 5, S))
    m.add(tube(arch(0, -.16, .12, .09), [.026, .044, .050, .044, .026], 5, S)); return m.build(ground=False)


def seal():
    """hangs over the head of a marked enemy: a small sickle"""
    m = Model('seal'); m.add(sickle([(-.17, .10, .10, .030), (-.02, .19, .13, .030), (.14, .13, .11, .024), (.25, -.08)], ROSE_H, ROSE, ROSE)); m.add(spike((0, .17, .12), (0, .06, -.30), .036, 4, (0, 0, 0), 1, ROSE, full=.9)); return m.build(ground=False)


def clock():
    """lies on the ground, twelve in front. Radius 1"""
    m = Model('clock'); m.add(ring(.95, .035, 36, 4, BRASS, .05)); m.add(ring(.72, .012, 36, 4, BRASS, .03))
    for i in range(12): a = i * 30; l = .17 if i % 3 == 0 else .09; m.add(crystal((cos(rad(a)) * .90, sin(rad(a)) * .90, .02), (cos(rad(a)) * (.90 - l), sin(rad(a)) * (.90 - l), .02), .045 if i % 3 == 0 else .026, 4, .4, .6, TIME if i % 3 == 0 else BRASS_L))
    return m.build(ground=False)


def hands():
    """the two hands of the big clock, pointing forward, lying flat"""
    for n, l, w in (('minute', .86, .060), ('hour', .56, .085)): m = Model(n); m.add(plate([(-w * .5, .14), (w * .5, .14), (w * .5, -l * .55), (w * 1.5, -l * .62), (0, -l), (-w * 1.5, -l * .62), (-w * .5, -l * .55)], .04, .008, C('#5ccfe8', 'soft') if n == 'minute' else BRASS_L).rot(-90, 0, 0)); m.build(ground=False)



for f in (harvest, wisplight, parade, last, moonwheel, twin, hour, wisp, ghost, wheel, moon, seal, clock, hands): f()
export('w_scythe')

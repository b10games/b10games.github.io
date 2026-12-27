"""The axes "Nip & Tuck": seven pairs, and what they throw, plant and fell -> assets/w_axes.glb
Every pair is <form>_R and <form>_L; the two are brothers, never twins."""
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


def fan(c, angs, radii, cols, side):
    """a slice of a trunk, sharpened outside: angs = [(angle, how far)] (0 = forward, 90 = up), radii = [(radius, half thickness)], one colour per band"""
    g = Sheet(); n = len(radii); A, B = [], []
    for i, (a, q) in enumerate(angs):
        ra, rb = [], []
        for k, (r, h) in enumerate(radii):
            z = r * (1 + (q - 1) * k / (n - 1)) * (1 if k in (0, n - 1) else 1 + (.035 if (i + k) % 2 else -.035)); f, u = c[0] + cos(rad(a)) * z, c[1] + sin(rad(a)) * z; v = g.v(-h, f, u); ra.append(v); rb.append(g.v(h, f, u) if h else v)
        A.append(ra); B.append(rb)
    for i in range(len(angs) - 1):
        for j in range(n - 1): g.f([A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1]], cols[j]); g.f([B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]], cols[j])
        g.f([A[i][0], A[i + 1][0], B[i + 1][0], B[i][0]], side)
    for i in (0, -1):
        for j in range(n - 1): g.f([A[i][j], A[i][j + 1], B[i][j + 1], B[i][j]], side)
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


SIDE = lambda n, s: n + ('_R' if s > 0 else '_L')
IRON, IRON_L, IRON_D, GOLDEN = C('#93a1c0', 'metal'), C('#e9f0fb', 'metal'), C('#4d5878', 'metal'), C(GOLD, 'gold')


# ------------------------------------------------------------------ Nip (right) and Tuck (left): two hatchets that grew up together
def hatchet(s):
    n = SIDE('axes', s); m = Model(n); CL, WL, CUTW = C('#ff7a5e' if s > 0 else '#2fb5ae'), C('#d39a62'), C('#f3d9a6')
    m.add(shaft([(.085, -.480, .030, .040), (.062, -.450, .060, .102), (.018, -.365, .056, .076), (-.014, -.250, .047, .058, WL, .036), (-.020, -.08, .046, .058), (-.006, .16, .044, .057), (.010, .36, .046, .064), (0, .50, .052, .074), (0, .815, .050, .070, CUTW), (0, .850, .034, .052)], CL))
    wrap(m, -.125, .13, .062, C('#f4e6cb'), -.016); m.add(shaft([(.008, .385, .058, .074), (.006, .40, .066, .086), (.002, .455, .068, .090), (0, .47, .058, .08)], C('#5f3729')))
    if s > 0:       # a long beard and a chip in the edge
        o = [(-.115, .770, .080), (.055, .790, .076), (.21, .810, .046), (.400, .990, 0), (.485, .875, 0), (.535, .755, 0), (.492, .680, 0), (.552, .610, 0), (.538, .470, 0), (.480, .335, 0), (.360, .175, 0), (.275, .360, .030), (.14, .470, .064), (-.115, .480, .080)]
        i = [(-.085, .738), (.05, .755), (.19, .772), (.330, .862), (.358, .805), (.432, .742), (.372, .672), (.448, .602), (.392, .490), (.398, .378), (.332, .318), (.255, .402), (.125, .508), (-.085, .512)]
    else:           # round and wide
        o = [(-.115, .770, .080), (.05, .795, .076), (.17, .865, .045), (.255, 1.045, 0), (.405, .975, 0), (.505, .862, 0), (.558, .715, 0), (.560, .560, 0), (.515, .415, 0), (.425, .290, 0), (.285, .215, 0), (.200, .375, .035), (.10, .468, .066), (-.115, .480, .080)]
        i = [(-.085, .738), (.045, .760), (.165, .815), (.278, .915), (.352, .888), (.398, .802), (.468, .705), (.422, .568), (.432, .452), (.348, .398), (.300, .322), (.205, .425), (.10, .505), (-.085, .512)]
    h = slab(o, i, .044, IRON, IRON_L, IRON_D, (.17, .63, .014)); a, b, no = V((0, -.135, .62)), V((0, -.205, .62)), V((0, -1, .28)).normalized()
    h.cut(a, no).cut(b, no).paint(CL, lambda c, q: (c - a).dot(no) > 0 > (c - b).dot(no) and abs(q.x) > .6); m.add(h)                                        # a painted stripe
    w = .155 if s > 0 else .12; m.add(lump([(x * .070, -.10, u) for x in (-1, 1) for u in (.515, .740)] + [(x * .088, -.10 - w * .9, u) for x in (-1, 1) for u in (.485, .770)] + [(x * .066, -.10 - w * 1.1, u) for x in (-1, 1) for u in (.515, .740)], IRON_D))
    m.add(box((.020, .115, .060), (0, 0, .862), .006, col=C('#8a5636'))); marks(n, (.44, .98), (.38, .26)); return m.build(ground=False)


# ------------------------------------------------------------------ Cyclone Cutters: a crescent and a curl of wind
MINT, MINT_L, SEA, FOAM, AQUA = C('#43bfae', 'satin'), C('#ecfff8', 'metal'), C('#1d5f6c'), C('#f4fbf6'), C('#6dffe2', 'glow')


def curl(m, pts, col, tip=None, s=1.):
    """wind that rolls in: pts = [(forward, up)], thick at the start"""
    n = len(pts); m.add(bow([(f, u, (.066 - .045 * i / (n - 1)) * s, (.100 - .076 * i / (n - 1)) * s, tip if tip and i == n - 4 else None, .022 * s if tip and i == n - 4 else 0) for i, (f, u) in enumerate(pts)], col, 6))


def cyclone(s):
    n = SIDE('axes_a', s); m = Model(n)
    m.add(shaft([(.015, -.470, .040, .046), (.012, -.44, .066, .082, C('#ffc83d', 'gold')), (.006, -.385, .062, .076, SEA), (-.010, -.24, .048, .060), (-.014, -.02, .046, .058), (0, .24, .046, .060), (.004, .46, .056, .078), (0, .84, .056, .076, GOLDEN), (0, .885, .036, .05)], SEA)); wrap(m, -.13, .135, .063, C('#e8d6b0'), -.012)
    m.add(spike((0, -.015, -.45), (0, -.10, -.70), .036, 4, (0, .05, 0), 3, FOAM, flat=2.1, full=.3))
    o = [(-.10, .80, .072), (.06, .835, .068), (.165, .905, .042), (.195, 1.200, 0), (.400, 1.090, 0), (.545, .945, 0), (.632, .762, 0), (.648, .575, 0), (.598, .400, 0), (.480, .245, 0), (.265, .105, 0), (.270, .360, .030), (.17, .480, .055), (.06, .520, .068), (-.10, .530, .072)]
    i = [(-.07, .77), (.05, .80), (.183, .865), (.255, 1.050), (.352, .962), (.478, .892), (.492, .738), (.562, .578), (.478, .458), (.428, .325), (.305, .222), (.262, .398), (.16, .516), (.05, .555), (-.07, .562)]
    m.add(slab(o, i, .040, MINT, MINT_L, MINT, (.20, .66, .018))); hub(m, (0, .665), .120, GOLDEN, AQUA)
    if s > 0: curl(m, [(.0, .66), (-.17, .625), (-.345, .70), (-.450, .865), (-.420, 1.055), (-.275, 1.145), (-.150, 1.065), (-.158, .950), (-.235, .925)], FOAM, MINT)
    else: curl(m, [(.0, .70), (-.17, .735), (-.345, .68), (-.450, .515), (-.420, .325), (-.275, .235), (-.150, .315), (-.158, .430), (-.235, .455)], FOAM, MINT)
    for f, u, l in (((-.40, .50, .9), (-.26, .37, .8)) if s > 0 else ((-.40, .92, .9), (-.25, 1.06, .85))): m.add(spike((0, .02, .60 if s > 0 else .74), (0, -f, u), .034 * l, 4, (0, 0, .03 * s), 3, MINT, flat=2.2, full=.25))
    marks(n, (.30, 1.17), (.34, .17)); return m.build(ground=False)


# ------------------------------------------------------------------ Hurricane Crown: a wheel with a crown on it and an eye that floats
STORM, STORM_L, SNOW, EYE = C('#1d3f73', 'satin'), C('#2f93b8', 'satin'), C('#f3fdff', 'metal'), C('#63fff0', 'hot')


def crownaxe(s):
    n = SIDE('axes_a1', s); m = Model(n); c = (0, .90)
    m.add(shaft([(.0, -.50, .050, .058, GOLDEN), (.0, -.44, .072, .088), (.004, -.40, .060, .074, STORM), (-.008, -.24, .050, .062), (-.012, -.02, .048, .060), (0, .20, .050, .064, GOLDEN), (0, .235, .066, .084), (0, .27, .066, .084, STORM), (0, .30, .054, .070), (0, .46, .064, .092, GOLDEN), (0, .62, .090, .150), (0, .67, .074, .120)], GOLDEN)); wrap(m, -.13, .135, .065, C('#e6f3f4'), -.01)
    m.add(crystal((0, 0, -.46), (0, -.02, -.80), .078, 5, .35, .5, EYE)); m.add(ring(.268, .046, 12, 4, GOLDEN, .052).rot(0, 90, 0).move(0, 0, c[1]))
    m.add(crescent(c, [(-92, .66), (-70, .585, .480, .29), (-46, .615, .440, .29), (-22, .605, .490, .29), (2, .625, .440, .29), (24, .605, .490, .29), (42, .640, .450, .30), (54, .660, .50, .34), (67, .860)], SNOW, [STORM_L, STORM, STORM, STORM, STORM, STORM, STORM, STORM_L], STORM))
    m.add(crescent(c, [(131, .76), (144, .505, .400, .30), (164, .470, .360, .28), (188, .480, .390, .28), (212, .505, .380, .29), (228, .520, .420, .31), (244, .690)], SNOW, [STORM_L, STORM, STORM, STORM, STORM, STORM_L], STORM))
    for a, l, w in ((77, .56, .040), (88, .70, .046), (99, .86, .054), (110, .70, .046), (121, .56, .040)): m.add(spike((0, *V((-arc((0, 0), a, .25)[0], arc(c, a, .25)[1]))), (0, *V((-arc((0, 0), a, l)[0], arc(c, a, l)[1]))), w, 4, (0, 0, 0), 3, GOLDEN, flat=1.5, full=.3))      # the crown
    m.add(crystal((0, .0, c[1] - .155), (0, 0, c[1] + .165), .105, 6, .48, .1, EYE, 3)); q = 1 if s > 0 else .86
    curl(m, [(.02, .50), (-.12, .44), (-.29, .455), (-.39, .36), (-.355, .235), (-.255, .22), (-.225, .30)], FOAM, STORM_L, .80 * q); curl(m, [(-.02, .42), (.12, .34), (.255, .33), (.31, .235), (.255, .155), (.185, .185)], FOAM, STORM_L, .62 * q)
    marks(n, (.36, 1.55), (.30, .34)); return m.build(ground=False)


# ------------------------------------------------------------------ Skyshredders: two wings made of knives
SKY, SKY_D, INDIGO, WHITE, STAR = C('#46b0ff', 'satin'), C('#2a6fd6', 'satin'), C('#2c2f7c', 'satin'), C('#f6fbff', 'metal'), C('#fff06a', 'hot')
FEATHER = [(.05, .42, .16, -.36), (.27, .62, .22, -.60), (.49, .64, .32, -.10), (.54, .63, .28, -.58), (.75, .50, .18, -.02), (.80, .46, .16, -.38), (1.0, .20)]


def skyaxe(s):
    n = SIDE('axes_a2', s); m = Model(n); h = (0, .56)
    m.add(shaft([(.0, -.40, .046, .052, GOLDEN), (.0, -.36, .066, .080), (0, -.31, .060, .074, C('#eef2fb')), (-.010, -.20, .046, .058), (-.012, 0, .046, .058), (0, .24, .046, .060, C('#eef2fb')), (0, .40, .056, .076, GOLDEN), (0, .44, .072, .10), (0, .70, .066, .09), (0, .74, .04, .06)], GOLDEN)); wrap(m, -.13, .135, .063, INDIGO, -.01)
    m.add(spike((0, .01, -.36), (0, -.17, -.66), .040, 4, (0, .085, 0), 3, GOLDEN, flat=1.7, full=.2))
    F = ((-3, 1.26, .27, -.040, SKY, INDIGO), (25, 1.10, .27, .0, SKY_D, SKY), (54, .84, .25, .040, INDIGO, SKY_D), (84, .56, .21, .0, SKY, INDIGO)) if s > 0 else ((2, 1.20, .27, .040, SKY_D, INDIGO), (30, 1.14, .27, .0, SKY, SKY_D), (58, .80, .25, -.040, INDIGO, SKY), (87, .54, .21, .0, SKY_D, INDIGO))
    for a, L, W, x, c, d in F: m.add(wing(h, a, FEATHER, L, W, WHITE, [c, c, c, c, WHITE, WHITE], d, x, .034))
    m.add(spike((0, .03, h[1] + .05), (0, .50, h[1] + .30), .040, 4, (0, 0, -.06), 3, INDIGO, WHITE, .62, .02, 2.2)); m.add(spike((0, .03, h[1] - .05), (0, .36, h[1] - .12), .034, 4, (0, 0, -.03), 3, SKY_D, flat=2.2))
    m.both(plate([(-.150, .02), (-.05, .145), (.095, .125), (.165, 0), (.07, -.135), (-.09, -.115)], .040, .024, GOLDEN).rot(0, 0, 90).move(.078, 0, h[1])); m.both(gem(.078, .11, 4, col=STAR, table=.3).rot(0, 90, 0).rot(45, 0, 0).move(.112, 0, h[1]))
    marks(n, (.16, 1.76), (.16, .74)); return m.build(ground=False)


# ------------------------------------------------------------------ Heartwood Hatchets: a branch that holds a slice of its own trunk
BARK, BARK_D, HONEY, HONEY_L, HEART, CREAM, LEAF, LEAF_D, SAP = C('#7a4c34'), C('#53322a'), C('#e8a54c', 'satin'), C('#ffe3a2'), C('#a4562a', 'satin'), C('#f7d692'), C('#8fd24a'), C('#3f9a4c'), C('#ccff4a', 'glow')


def heartwood(s):
    n = SIDE('axes_b', s); m = Model(n); c = (-.02, .62)
    m.add(shaft([(.035, -.505, .034, .040, HONEY), (.030, -.480, .060, .072, HONEY), (.030, -.470, .070, .082, BARK), (.0, -.34, .056, .066), (-.022, -.18, .050, .060), (-.012, .02, .048, .060), (.012, .22, .054, .066), (-.012, .40, .064, .078), (-.02, .62, .072, .088), (-.045, .86, .060, .070), (-.075, .97, .050, .056, HONEY), (-.08, .99, .036, .04)], BARK, jit=.007, seed=3 + s)); wrap(m, -.13, .135, .064, LEAF_D, -.012)
    m.add(fan(c, [(-54, 1.05), (-36, .98), (-15, 1.04), (7, .97), (29, 1.04), (50, 1.0)] if s > 0 else [(-48, 1.0), (-28, 1.04), (-6, .98), (16, 1.05), (37, .99), (57, 1.05)], [(.08, .060), (.19, .060), (.285, .054), (.375, .048), (.465, .038), (.605, 0)], [HEART, HONEY, HEART, HONEY, HONEY_L], BARK))
    m.add(bow([(-.03, .74, .080, .070), (.02, .93, .068, .056), (.13, 1.06 if s > 0 else 1.10, .052, .044), (.31, 1.13 if s > 0 else 1.20, .0, .0)], BARK, 5, jit=.006)); m.add(bow([(-.01, .47, .078, .070), (.09, .33, .064, .056), (.20, .19 if s > 0 else .24, .050, .042), (.375, .075 if s > 0 else .12, 0, 0)], BARK, 5, jit=.006))      # two fingers of the branch
    m.both(gem(.074, .10, 5, col=SAP, table=.4).rot(0, 90, 0).move(.066, .015, c[1])); m.add(spike((0, .02, -.24), (0, .15, -.13), .026, 4, (0, .02, -.02), 2, BARK_D))
    L = ((-.05, .90, -.62, .50, .34, .090, LEAF), (-.07, .84, -.80, .10, .28, .078, LEAF_D), (-.07, .95, -.28, .90, .30, .080, LEAF)) if s > 0 else ((-.06, .88, -.75, .42, .36, .092, LEAF), (-.06, .94, -.42, .86, .27, .074, LEAF_D), (-.02, -.44, -.7, .3, .20, .060, LEAF))
    for i, (f, u, a, b, l, w, k) in enumerate(L): m.add(leaf((f, u), (a, b, .28 * (-1) ** i), l, w, k, 90))
    marks(n, (.34, 1.10), (.32, .16)); return m.build(ground=False)


# ------------------------------------------------------------------ Timberlord: half a forest on a stick
FIR, FIR_L, FIR_D, RINGC, AMBER = C('#2f8a52'), C('#6cc26a'), C('#1f5f48'), C('#8f4a28', 'satin'), C('#ffb52e', 'glow')


def skirt(z, r, h, col, under, n=8, sx=1, seed=1, turn=0, tips=(1, .68)):
    """one floor of a fir: a star with a point on top"""
    return loft([R((0, 0, z + h * .20), r * .30 * sx, r * .30, turn=turn, col=under), R((0, 0, z), r * sx, r, turn=turn, shape=list(tips), col=col), R((0, 0, z + h * .42), r * .42 * sx, r * .42, turn=turn + 6), R((0, 0, z + h), 0)], n, col, flat=True, jit=r * .035, seed=seed)


def timberlord(s):
    n = SIDE('axes_b1', s); m = Model(n); c = (0, .84); q = s
    m.add(shaft([(.02, -.48, .066, .078), (.01, -.40, .070, .082), (-.014, -.22, .056, .066), (-.012, .02, .054, .066), (.010, .24, .060, .072), (0, .44, .074, .090), (0, .66, .092, .112), (0, 1.04, .090, .110), (0, 1.12, .06, .07)], BARK_D, jit=.008, seed=5 + s)); wrap(m, -.135, .14, .071, C('#e3c48c'), -.012)
    for f, u, x in ((.17, -.70, .05), (-.16, -.66, .06), (.05, -.76, -.10), (-.03, -.62, .15)): m.add(spike((x * .25, -f * .15, -.44), (x, -f, u), .046, 4, (x * .3, -f * .35, .03), 2, BARK))       # roots
    m.add(fan(c, [(-62, 1.08), (-42, .98), (-20, 1.03), (2, .97), (24, 1.03), (44, .98), (62, 1.10)], [(.10, .100), (.235, .100), (.345, .088), (.450, .080), (.550, .062), (.725, 0)], [HEART, HONEY, RINGC, HONEY, HONEY_L], BARK_D))
    m.add(fan(c, [(116, 1.12), (138, .97), (162, 1.04), (186, .97), (210, 1.03), (236, 1.14)], [(.10, .100), (.235, .094), (.335, .076), (.480, 0)], [HEART, HONEY, HONEY_L], BARK_D))
    for a, l, w in ((66, .60, .062), (-66, .62, .056), (112, .46, .054), (240, .46, .050)): b, t = arc(c, a, .10), arc(c, a + (5 if a > 0 else -5), l * 1.06); m.add(bow([(b[0], b[1], .112, w * 1.1), ((b[0] + t[0]) / 2, (b[1] + t[1]) / 2, .090, w), (t[0], t[1], 0, 0)], BARK, 5, jit=.008, seed=int(a) % 7))   # bark along the cuts
    m.both(gem(.110, .12, 6, col=AMBER, table=.45).rot(0, 90, 0).move(.104, 0, c[1]))
    z = 1.05; k = 1 if s > 0 else .93                                                                                                                                                            # and a young fir on top
    for i, (d, r, h, col) in enumerate(((0, .300, .34, FIR), (.20, .240, .32, FIR), (.40, .175, .36, FIR_L))): m.add(skirt(z + d * k, r * k, h * k, col, FIR_D, 8, .80, i + 1, 11 * i))
    m.add(tube([(.050 * cos(a * 1.0) * 1.55, .062 * sin(a * 1.0) * 1.5, .17 + i * .052) for i, a in enumerate([k * 1.15 for k in range(8)])], [.020] * 7 + [.006], 4, FIR_L)); m.add(leaf((.09, .40), (.8, .5, .2), .17, .052, FIR_L, 90))
    for f, u, a, b, l, x in ((.20, 1.20, .5, .8, .26, .3), (.13, 1.10, .8, .5, .20, -.5), (-.16, 1.14, -.6, .7, .22, .4)): m.add(leaf((f, u), (a, b, x), l, .070, FIR_L if l > .21 else FIR, 90))
    marks(n, (.42, 1.45), (.40, .26)); return m.build(ground=False)


# ------------------------------------------------------------------ Hundredfold: a hand full of winged seeds
SEEDS = [(C('#ffcb52', 'satin'), C('#e8a02e', 'satin')), (C('#ffa03c', 'satin'), C('#e0782a', 'satin')), (C('#f4703a', 'satin'), C('#d1512f', 'satin')), (C('#cc4152', 'satin'), C('#a92f49', 'satin')), (C('#92294c', 'satin'), C('#741f42', 'satin'))]
RIM, STEM, POD = C('#fff3c4', 'satin'), C('#6b2438'), C('#ffd94a', 'glow')
SEED = [(.06, .22, .10, -.20), (.26, .46, .24, -.27), (.48, .72, .42, -.29), (.70, .84, .56, -.26), (.88, .70, .46, -.18), (1.0, .20)]


def seedaxe(s):
    n = SIDE('axes_b2', s); m = Model(n); h = (.0, .52)
    m.add(shaft([(.075, -.47, .036, .042), (.055, -.42, .052, .062), (.008, -.28, .044, .054), (-.016, -.10, .044, .056), (-.012, .10, .044, .056), (.012, .28, .048, .060), (.004, .42, .058, .074), (0, .58, .066, .084), (-.01, .66, .04, .05)], STEM)); wrap(m, -.13, .135, .061, C('#f6dfae'), -.014)
    A = (-30, 0, 30, 60, 90) if s > 0 else (-24, 5, 34, 63, 92); X = (-.064, -.032, 0, .032, .064)
    for i, a in enumerate(A): c, d = SEEDS[i if s > 0 else (i + 1) % 5 if i < 4 else 0]; m.add(wing(h, a, SEED, (.84, .98, 1.02, .94, .74)[i], .33, RIM, [d, c, d, c, d], d, X[i] * s, .030))
    m.both(loft([R((0, 0, 0), .115, turn=9), R((0, 0, .045), .120, turn=9), R((0, 0, .085), .075, turn=20), R((0, 0, .10), .0)], 6, POD, flat=True).rot(0, 90, 0).move(.080, 0, h[1])); m.add(shaft([(0, .36, .050, .070), (0, .385, .082, .11), (0, .425, .082, .11), (0, .44, .05, .08)], C('#ffc83d', 'gold')))
    for a, l in ((150, .30), (205, .25)): m.add(wing((.075, -.44), a, SEED, l, .13, RIM, [SEEDS[2][0], SEEDS[2][1]], SEEDS[2][1], 0, .018))                                                    # a pair of small ones at the foot
    marks(n, (.30, 1.50), (.20, .66)); return m.build(ground=False)


# ------------------------------------------------------------------ things
def windaxe():
    """an axe made of wind (origin = its middle)"""
    m = Model('windaxe'); W, G = C('#eafff8', 'soft'), C('#48d6c0', 'satin'); c = (0, .02)
    m.add(saber([(( .02, .44),), ((.22, .36), (.17, .27), (.08, .22), .030, .04), ((.36, .20), (.25, .17), (.05, .13), .034, .05), ((.42, .0), (.31, .0), (.03, .0), .036, .056), ((.36, -.20), (.25, -.17), (.05, -.12), .034, .05), ((.22, -.34), (.17, -.26), (.08, -.20), .030, .04), ((.02, -.42),)], W, [G, C('#2aa69c', 'satin')], C('#1f7f83')))
    m.add(bow([(.08, 0, .05, .085), (-.10, -.04, .046, .075), (-.27, -.02, .040, .062), (-.36, .10, .034, .05), (-.32, .22, .026, .036), (-.23, .22, .014, .02)], FOAM, 5)); return m.build(ground=False)


def fly():
    """what the Hundredfold throws: two winged seeds in one pod (origin = its middle)"""
    m = Model('fly')
    for a, i in ((0, 1), (180, 3)): m.add(wing((0, 0), a, SEED, .62, .30, RIM, [SEEDS[i][1], SEEDS[i][0]], SEEDS[i][1], 0, .034))
    m.both(loft([R((0, 0, 0), .10), R((0, 0, .04), .10), R((0, 0, .085), 0)], 6, POD, flat=True).rot(0, 90, 0).move(.02, 0, 0)); return m.build(ground=False)


def fir(name, H, r, floors, n, seed, trunk=.17, big=False):
    """a fir with a notch from an axe (origin = where it will break)"""
    m = Model(name); rnd = random.Random(seed); t = trunk
    T = loft([R((0, 0, -.12), t * 1.5, turn=8), R((0, 0, H * .035), t * 1.25), R((0, 0, H * .10), t, turn=10), R((0, 0, H * .32), t * .80), R((0, 0, H * .80), t * .3)], 7 if big else 6, BARK, flat=True, jit=t * .06, seed=seed)
    if big: T.cut((0, 0, H * .055), (.2, .4, 1), BARK_D).cut((0, 0, H * .085), (-.3, -.2, 1), BARK)
    m.add(T); m.add(lump([(x * t * .95, f, u) for x in (-1, 1) for f, u in ((t * .55, H * .040), (t * 1.16, H * .062), (t * 1.12, H * .018))] + [(0, t * .2, H * .038)], CREAM))
    for i in range(floors):
        k = i / (floors - 1); z = H * (.20 + .56 * k); c, u = ((FIR, FIR_D), (C('#3f9e58'), FIR_D), (FIR_L, FIR))[(2 if i == floors - 1 else i % 2)]; m.add(skirt(z, r * (1 - .60 * k) * rnd.uniform(.95, 1.05), H * (.30 - .06 * k), c, u, n, 1, seed + i, 360 / n * .5 * i + rnd.uniform(-6, 6), (1, .70, .92, .66)))
    if big:
        for i in range(6): a = i * 60 + 20; m.add(spike((cos(rad(a)) * t * .8, sin(rad(a)) * t * .8, H * .06), (cos(rad(a)) * t * 2.5, sin(rad(a)) * t * 2.5, -.15), t * .42, 5, (0, 0, H * .012), 2, BARK_D if i % 2 else BARK))
    return m.build(ao=.55)


def leaftree():
    """a round tree with the same notch"""
    m = Model('tree2'); m.add(loft([R((0, 0, -.12), .25, turn=8), R((0, 0, .16), .20), R((.03, 0, .7), .15, turn=9), R((-.02, .03, 1.5), .13), R((0, 0, 2.2), .08)], 6, BARK, flat=True, jit=.01)); m.add(lump([(x * .17, f, u) for x in (-1, 1) for f, u in ((.09, .20), (.21, .31), (.20, .08))] + [(0, .03, .19)], CREAM)); m.add(tube([(.02, 0, 1.2), (.32, -.05, 1.65), (.52, -.05, 2.0)], [.075, .06, .03], 5, BARK_D))
    for r, c, k, sd in (((1.0, .95, .86), (-.12, .05, 2.75), LEAF_D, 2), ((.70, .68, .60), (.62, -.12, 2.25), LEAF, 5), ((.62, .60, .55), (-.60, .25, 2.10), FIR_L, 7), ((.60, .58, .56), (.10, -.10, 3.50), LEAF, 9)): m.add(blob(r, c, 1, .16, 16, sd, k).paint(FIR, lambda q, n: n.z < -.45))
    return m.build(ao=.55)


def log():
    """a trunk that rolls (origin = its middle, lies along X)"""
    m = Model('log'); L, r = 1.75, .66
    b = loft([R((0, 0, -L), r * .98, turn=4), R((0, 0, -L * .55), r * 1.03, turn=10), R((.02, 0, -L * .05), r * .95, turn=2), R((0, .02, L * .5), r * 1.02, turn=9), R((0, 0, L), r * .97, turn=5)], 9, BARK, flat=True, stagger=True, jit=.03, seed=4).simplify(8)
    b.paint(BARK_D, lambda c, n: abs(n.z) < .6 and n.x * .8 + n.y * .6 < -.35).paint(CREAM, lambda c, n: abs(n.z) > .8); b.inset(lambda c, n: abs(n.z) > .8, .12, 0, HONEY).inset(lambda c, n: abs(n.z) > .95 and c.length < L * 1.05 and abs(c.x) < .1 and abs(c.y) < .1, .14, 0, CREAM); m.add(b.rot(0, 90, 0))
    for x, a, l in ((-.9, 40, .34), (.35, 165, .40), (1.05, 285, .30)): m.add(loft([R((0, 0, r * .8), .17), R((0, 0, r + l * .7), .13, turn=14, col=CREAM), R((0, 0, r + l * .78), .10)], 6, BARK_D, flat=True).rot(a, 0, 0).move(x, 0, 0))
    for x in (-1.25, .1): m.add(leaf((0, 0), (0, 1), .5, .16, LEAF, 0).rot(-30, 20, 0).move(x, 0, r * .9))
    return m.build(ground=False)


def stump():
    m = Model('stump'); r = 1.15; b = loft([R((0, 0, -.2), r * 1.35, turn=6), R((0, 0, .25), r * 1.1), R((0, 0, .75), r, turn=8), R((0, .12, 1.02), r * .96, turn=4)], 9, BARK, flat=True, jit=.05, seed=2).paint(CREAM, lambda c, n: n.z > .8); b.inset(lambda c, n: n.z > .8, .22, 0, HONEY).inset(lambda c, n: n.z > .8 and c.length < 1.2, .24, 0, CREAM); m.add(b)
    for i in range(6): a = i * 60 + 20; m.add(spike((cos(rad(a)) * r * .8, sin(rad(a)) * r * .8, .5), (cos(rad(a)) * r * 2.1, sin(rad(a)) * r * 2.1, -.2), r * .40, 5, (0, 0, .1), 2, BARK_D if i % 2 else BARK))
    return m.build(ao=.55)


def totem():
    """the Totem Tree: a stern block of wood with leaves for hair and an axe in each hand (origin on the ground)"""
    m = Model('totem'); PALE, PAINT, PAINT2 = C('#e9b56c'), C('#ff7a5e'), C('#2fb5ae')
    b = loft([R((0, 0, -.25), .46, .42, sq=3, turn=4), R((0, 0, .12), .42, .38, sq=3), R((0, 0, .50), .36, .33, sq=3.2, turn=3), R((0, 0, .62), .43, .40, sq=3.4), R((0, -.02, 1.05), .47, .43, sq=3.6, turn=-2), R((0, 0, 1.72), .45, .41, sq=3.6, turn=2), R((0, 0, 1.92), .50, .46, sq=3.6), R((0, 0, 2.06), .44, .40, sq=3.4)], 10, BARK, flat=True, jit=.015, seed=6); b.simplify(5)
    b.cut((0, 0, .22), (.12, .1, 1), BARK_D).cut((0, 0, .40), (-.1, .1, 1), BARK).paint(PAINT, lambda c, n: 1.86 < c.z < 1.97 and abs(n.z) < .7); m.add(b)
    m.add(lump([(x, f, u) for x, f, u in ((-.37, .30, .74), (.37, .30, .74), (-.42, .30, 1.70), (.42, .30, 1.70), (-.30, .52, .80), (.30, .52, .80), (-.36, .54, 1.62), (.36, .54, 1.62), (0, .60, 1.2))], PALE))                                                                                     # the face
    m.add(lump([(x * .42, .46, 1.56) for x in (-1, 1)] + [(x * .40, .50, 1.72) for x in (-1, 1)] + [(x * .05, .74, 1.42) for x in (-1, 1)] + [(x * .10, .70, 1.62) for x in (-1, 1)] + [(x * .36, .64, 1.60) for x in (-1, 1)], BARK_D))                                                                        # brows
    m.both(lump([(.10, .56, 1.44), (.31, .53, 1.50), (.30, .53, 1.33), (.13, .56, 1.31), (.12, .61, 1.42), (.28, .60, 1.46), (.27, .59, 1.35), (.14, .61, 1.33)], SAP)); m.add(lump([(-.07, .55, 1.40), (.07, .55, 1.40), (-.13, .56, 1.08), (.13, .56, 1.08), (0, .82, 1.12), (0, .60, 1.46)], C('#c98a4e')))
    m.add(plate([(-.27, .93), (-.18, .99), (-.09, .92), (0, .98), (.09, .92), (.18, .99), (.27, .93), (.22, .80), (.13, .85), (.05, .79), (-.05, .85), (-.14, .79), (-.22, .84)], .10, .01, BARK_D).move(0, -.555, 0))
    m.both(tube([(.40, 0, 1.12), (.72, -.04, 1.06), (.92, -.10, 1.30), (.95, -.14, 1.62)], [.13, .11, .10, .075], 6, BARK, jit=.01)); H = [HEART, CREAM, HONEY_L]
    for x, c in ((.95, PAINT2), (-.95, PAINT)): m.add(tube([(x, -.14, 1.36), (x, -.14, 2.04)], [.05, .045], 5, C('#d39a62'))); m.add(fan((0, 0), [(-52, 1.05), (-24, .97), (4, 1.03), (30, .97), (54, 1.05)], [(.05, .06), (.16, .055), (.26, .045), (.42, 0)], H, BARK_D).move(x, -.14, 1.90)); m.add(tube([(x, -.14, 1.52), (x, -.14, 1.60)], [.105, .10], 6, c))
    for i, (x, y, d, l, w, k) in enumerate(((0, 0, (.05, 1, 0), .85, .20, LEAF), (.2, .02, (.0, .8, .62), .70, .17, LEAF_D), (-.2, .02, (.0, .8, -.62), .74, .17, FIR_L), (.05, .2, (-.6, .75, .15), .66, .16, LEAF_D), (-.08, -.2, (.62, .72, -.1), .60, .16, LEAF))): m.add(leaf((0, 0), d, l, w, k, 0, .1).move(x, y, 2.0))
    for i in range(5): a = i * 72 + 15; m.add(spike((cos(rad(a)) * .3, sin(rad(a)) * .3, .14), (cos(rad(a)) * .85, sin(rad(a)) * .85, -.12), .14, 5, (0, 0, .07), 2, BARK_D if i % 2 else BARK))
    return m.build(ao=.58)


for form in (hatchet, cyclone, crownaxe, skyaxe, heartwood, timberlord, seedaxe):
    form(1); form(-1)
windaxe(); fly(); fir('tree', 4.6, 1.25, 4, 8, 3); leaftree(); fir('bigtree', 14.0, 4.1, 6, 12, 5, .95, True); stump(); log(); totem()
export('w_axes')

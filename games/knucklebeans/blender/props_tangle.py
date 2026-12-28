"""Tanglewild: things that stand there many times -> assets/props_tangle.glb (one object each, on z = 0; lanterns hang down from 0), and the parts all four regions are made of"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *

MO, MO_L, MO_D, BRK, BRK_L, BRK_D = '#6fb58c', '#9ad6a0', '#4a8f78', '#8a6a4e', '#a98c6c', '#5a4038'
COR, COR_L, COR_D, CRM, CRM_D, AMB, AMB_L, AMB_D, LILA, LILA_D = '#ff7f6a', '#ffb08a', '#d9585c', '#fff0d6', '#d8bf9c', '#f0b04a', '#ffd88c', '#c9802f', '#b79be0', '#7f66b0'
MINT, MINT_D, WARM, FERN, FERN_L, FERN_D = C('#9dffcf', 'soft'), '#4fc29a', C('#ffd98a', 'glow'), '#3f9c7c', '#7fd0a0', '#28705f'


def arc(pts, step=1.6):
    """a soft line in space through points"""
    P = [V(p) for p in pts]; n = len(P); out = []
    for i in range(n - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(n - 1, i + 2)]; m = max(1, round((c - b).length / step))
        for k in range(m): t = k / m; out.append((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return out + [P[-1]]


def open_rim(P, wall, d=.45):
    """the outline of the floor, a little longer at the ways, so that no gap is left to a bent bridge"""
    R = P.rim(wall)
    for p in R:
        for c, _ in P.ways:
            if abs((math.degrees(math.atan2(p.x, p.y)) - c + 180) % 360 - 180) < 5.2: p += P.dir[c] * d
    return R


def patches(T, RIM, n, cols, seed, ok, size=(1.3, 3.8)):
    """moss in two tones: jagged spots all over the floor. ok(x, y, r): may one lie here?"""
    q = random.Random(seed); k = 0
    for _ in range(n * 14):
        x, y = polar(q.uniform(0, 360), math.sqrt(q.random()) * 46); r = q.uniform(*size)
        if k >= n or not one(inside, RIM, x, y) or one(dist, RIM, x, y) < r + .4 or not ok(x, y, r): continue
        m = 2 * max(4, round(r * 1.7)); t = q.uniform(0, 6.28); e = q.uniform(.55, .95); S = [(1.0 if i % 2 else .78) * q.uniform(.86, 1.10) for i in range(m)]
        for f, c in ((1, cols[k % len(cols)][0]), (.60, cols[k % len(cols)][1])):
            P = [V((sin(2 * pi * i / m) * r * v * f, cos(2 * pi * i / m) * r * e * v * f)) for i, v in enumerate(S)]; T.layer([V((x + a.x * cos(t) - a.y * sin(t), y + a.x * sin(t) + a.y * cos(t))) for a in P], c, None)
        k += 1


def off_ways(ways, w): return lambda x, y, r: min((V((x, y)) - p).length for l in ways for p in l) > w + r
def mound(r, h, seed, cols, n=11, lobes=3, at=(0, 0, 0), tilt=(0, 0), dome=1.0, foot=True):
    """a full, jagged cloud of leaves with smaller ones that lean on it. cols: main, light, dark; at: the middle of its underside; foot: it can be seen from below"""
    q = random.Random(seed); a, b, c = cols
    def lump(r, h, n):
        S = [1 + q.uniform(-.14, .14) for _ in range(n)]; t = q.uniform(0, 60); T = [1 + (v - 1) * .6 for v in S]
        return loft(([R((0, 0, -.16 * h), r * .50, col=c, turn=t), R((0, 0, 0), r * .92, turn=t, shape=S)] if foot else []) + [R((0, 0, .20 * h if foot else -.05 * h), r * 1.0, col=a, turn=t + 6, shape=S, zig=.10 * h), R((0, 0, .56 * h * dome), r * .80, col=b, turn=t + 12, shape=T, zig=.09 * h), R((0, 0, .86 * h), r * .42, turn=t + 18), R((0, 0, h), 0)], n, a, flat=True, cap0=foot)
    P = [lump(r, h, n)]; t = q.uniform(0, 360)
    for i in range(lobes): w = rad(t + i * 360 / lobes + q.uniform(-22, 22)); k = q.uniform(.46, .62); P.append(lump(r * k, h * q.uniform(.55, .75), max(6, n - 4)).rot(q.uniform(-10, 10), q.uniform(-10, 10), 0).move(cos(w) * r * .74, sin(w) * r * .74, q.uniform(-.12, .22) * h))
    return join(*P).rot(tilt[0], tilt[1], 0).move(at)


# ------------------------------------------------------------------ mushrooms
DOME, BELL, FLAT, HAT = [(.36, .90), (.68, .62), (.92, .28)], [(.26, .80), (.56, .52), (.84, .27)], [(.48, .93), (.80, .68), (.96, .30)], [(.20, .74), (.44, .44), (.74, .20)]
def cap(r, h, cols, n=12, seed=1, form=DOME, tilt=(0, 0), zig=.07, lip=.075, hole=.16, wave=.08, bend=(0, 0), deep=.24):
    """the hat of a mushroom, the middle of its rim at 0: light and dark gills below, a thick rim, bands with jagged borders. cols: rim, band, crown, gills, dark gills"""
    q = random.Random(seed); S = [1 + q.uniform(-wave, wave) for _ in range(n)]; t = q.uniform(0, 360 / n); a, b, c, g, gd = cols; L = lip * r; z = zig * h
    rs = [R((0, 0, deep * h), r * hole, col=g, turn=t), R((0, 0, -L * .1), r * .90, turn=t, shape=S), R((0, 0, -L), r * .98, col=a, turn=t, shape=S), R((0, 0, L * .7), r * 1.03, turn=t, shape=S)]
    for i, (k, w) in enumerate(form): rs.append(R((bend[0] * k * k, bend[1] * k * k, k * h), r * w, col=(b, c, c)[i], turn=t + 3 * i, shape=[1 + (v - 1) * (1 - k) * 1.4 for v in S], zig=(z, z, 0)[i]))
    p = loft(rs + [R((bend[0], bend[1], h), 0)], n, a, flat=True); p.bm.normal_update(); k = 360 / n
    p.paint(gd, lambda o, m: m.z < -.2 and o.z > -L * .5 and int(((math.degrees(math.atan2(o.y, o.x)) - t) % 360) / k) % 2); return p.rot(tilt[0], tilt[1], 0)


def stem(h, r, cols=(CRM, CRM_D, MO_D), seed=1, n=8, bend=(0, 0), foot=1.5, neck=.74, top=1.0, sink=.4):
    """thick below, a little crooked, a jagged border where it comes out of the moss. cols: light, shade, foot"""
    q = random.Random(seed); S = [1 + q.uniform(-.08, .08) for _ in range(n)]; t = q.uniform(0, 40); x, y = bend; z = min(.05 * h, r * .3)
    return loft([R((0, 0, -sink), r * foot * 1.06, col=cols[2], turn=t, shape=S), R((0, 0, .05 * h), r * foot * .96, turn=t, shape=S), R((x * .12, y * .12, .17 * h), r * 1.1, col=cols[1], turn=t + 5, shape=S, zig=z), R((x * .34, y * .34, .36 * h), r * .88, col=cols[0], turn=t + 10, shape=S, zig=z), R((x * .8, y * .8, .72 * h), r * neck, turn=t + 18), R((x, y, h), r * top, turn=t + 24)], n, cols[0], flat=True)


def frill(r, w, d, col, n=10, seed=1):
    """the collar on a stem, its teeth hang down"""
    q = random.Random(seed); S = [1 + q.uniform(-.08, .08) for _ in range(n)]
    return loft([R((0, 0, 0), r), R((0, 0, -d), r + w, shape=S, zig=d * .28), R((0, 0, -d * 1.1), r + w * .86, shape=S, zig=d * .28), R((0, 0, -d * .25), r * .9)], n, col, flat=True)


CAPS = dict(coral=(CRM, COR, COR_D, CRM, CRM_D), peach=(CRM, COR_L, COR, CRM, '#e8a58c'), amber=(CRM, AMB, AMB_D, CRM, CRM_D), cream=(COR_L, CRM, AMB_L, '#f3d9b8', '#c99a80'), lila=(CRM, LILA, LILA_D, '#efe2f4', '#b79bc8'), teal=(CRM, '#4fb79c', '#2f8a80', MINT, '#3f9c8c'))
def shroom(h, r, cr, ch, kind, seed=1, form=DOME, n=12, bend=(0, 0), tilt=(0, 0), collar=0, more=(), foot=1.5, sc=(CRM, CRM_D, MO_D), wave=.08, hb=(0, 0)):
    """a whole mushroom; more: smaller hats further down: (height, radius, thickness, kind, form)"""
    P = [stem(h + ch * .1, r, sc, seed, 8 if n > 9 else 6, bend, foot), cap(cr, ch, CAPS[kind], n, seed, form, tilt, wave=wave, hole=r / cr * .8, bend=hb).move(bend[0], bend[1], h)]
    if collar: P.append(frill(r * .72, r * .8, r * 1.0, CRM, 8, seed).move(bend[0] * .85, bend[1] * .85, h * collar))
    for i, (z, w, d, k, f) in enumerate(more): t = z / h; P.append(cap(w, d, CAPS[k], n, seed * 3 + i, f, (random.Random(seed + i).uniform(-7, 7), random.Random(seed * i + 5).uniform(-7, 7)), hole=r / w * .8, wave=wave).move(bend[0] * t, bend[1] * t, z))
    return join(*P)


def shelf(r, d, kind='amber', seed=1, n=12):
    """a mushroom that grows out of a wall like a step; the wall is at y = 0, it comes out to -Y"""
    return cap(r, d, CAPS[kind], n, seed, FLAT, wave=.12, hole=.3).cut((0, .02 * r, 0), (0, 1, 0), keep='neg')


def bunch(specs):
    """a few small ones out of one spot: (x, y, height, thickness, hat radius, hat height, kind, form, lean)"""
    P = []
    for i, (x, y, h, r, cr, ch, k, f, l) in enumerate(specs):
        q = random.Random(i * 7 + int(h * 90)); d = V((x, y)); d = d.normalized() * l if d.length else V((0, 0)); a, b, c, g, gd = CAPS[k]; n = 8 if cr > .4 else 6; S = [1 + q.uniform(-.09, .09) for _ in range(n)]; t = q.uniform(0, 60); m, o = f[0], f[1]
        P.append(loft([R((0, 0, -.08), r * 1.5, col=sc_(k)[2], turn=t), R((0, 0, .14 * h), r * 1.3, turn=t, zig=0), R((d.x * .3, d.y * .3, .20 * h), r * 1.05, col=sc_(k)[0], turn=t), R((d.x, d.y, h + ch * .1), r * .85, turn=t + 20)], 5, CRM, flat=True, cap0=False, cap1=False).move(x, y, 0))
        p = loft([R((0, 0, .16 * ch), r * .8, col=g, turn=t), R((0, 0, 0), cr, col=a, turn=t, shape=S), R((0, 0, (m[0] - .04) * ch), cr * m[1], col=b, turn=t, shape=S, zig=.05 * ch), R((0, 0, o[0] * ch), cr * o[1], col=c, turn=t), R((0, 0, ch), 0)], n, a, flat=True, cap0=False); p.bm.normal_update(); kk = 360 / n
        p.paint(gd, lambda u, w: w.z < -.3 and int(((math.degrees(math.atan2(u.y, u.x)) - t) % 360) / kk) % 2); P.append(p.rot(-d.y * 40, d.x * 40, 0).move(x + d.x, y + d.y, h))
    return join(*P)


def sc_(k): return ('#efe2f4', '#b79bc8', '#7f6a9a') if k == 'lila' else (CRM, CRM_D, CRM_D)


# ------------------------------------------------------------------ leaves
def _leaf(tris, cols, two=False):
    """thin leaves. two: both sides are made (scenery); else the material has to be two-sided (props). tris: (a, b, c, number of the colour)"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); ids = [kb._paint_id(c) for c in cols]
    for a, b, c, k in tris:
        n = (V(b) - V(a)).cross(V(c) - V(a)); n = n.normalized() * .008 if n.length > 1e-9 else V((0, 0, .008))
        for q in ((V(a) + n, V(b) + n, V(c) + n), (V(a) - n, V(c) - n, V(b) - n)) if two else ((V(a), V(b), V(c)),): f = bm.faces.new([bm.verts.new(p) for p in q]); f[lay] = ids[k]
    return Part(bm, None)


def frond(l, w, a, cols, n=6, lift=1.0, droop=.8, base=.04, twist=0):
    """a leaf of a fern: pairs of pointed leaflets along a bent rib. a: direction in degrees"""
    d, s = V((cos(rad(a)), sin(rad(a)), 0)), V((-sin(rad(a)), cos(rad(a)), 0)); T = []
    def P(t): return d * (base + l * (t - .12 * t * t)) + s * twist * t * t + V((0, 0, l * (lift * t - droop * t * t)))
    for i in range(n):
        u, v = i / n, (i + 1) / n; k = w * max(.12, sin(pi * (.16 + .80 * (i + .5) / n))) ** .85; m = P(min(1.04, u + 1.35 / n))
        for g in (-1, 1): T.append(((P(u), P(v), m + s * g * k - V((0, 0, .20 * k))) if g < 0 else (P(v), P(u), m + s * g * k - V((0, 0, .20 * k))), min(len(cols) - 1, i * len(cols) // n)))
    return _leaf([(*t, c) for t, c in T], cols)


def fern(kind):
    r = random.Random(ord(kind)); N, l, w, n, c, lift = dict(a=(8, 1.15, .34, 6, (FERN_D, FERN, FERN_L), 1.55), b=(6, .74, .25, 5, (FERN, FERN_L), 1.4), c=(9, 2.4, .66, 7, (FERN_D, '#2f8a72', FERN, FERN_L), 1.75))[kind]
    return join(*[frond(l * r.uniform(.78, 1.12), w * r.uniform(.9, 1.1), i * 360 / N + r.uniform(-12, 12), c, n, lift * r.uniform(.8, 1.12), .74 * lift, twist=r.uniform(-.2, .2) * l) for i in range(N)])


def blade_leaf(l, w, a, cols, lift=.9, droop=.75, base=.05, two=False):
    """a broad leaf with a fold. cols: left half, right half, tip"""
    d, s = V((cos(rad(a)), sin(rad(a)), 0)), V((-sin(rad(a)), cos(rad(a)), 0))
    def P(t, k=0): return d * (base + l * (t - .1 * t * t)) + s * k * w + V((0, 0, l * (lift * t - droop * t * t) + abs(k) * w * .34))
    A, B, D, E = P(0), P(.34), P(.70), P(1.0); T = []
    for g, c in ((1, 0), (-1, 1)):
        o = lambda *q: q if g < 0 else (q[1], q[0], q[2]); L0, L1 = P(.26, g * .86), P(.62, g * 1.0); L2 = P(.86, g * .52); T += [(*o(A, B, L0), c), (*o(B, L1, L0), c), (*o(B, D, L1), c), (*o(D, L2, L1), 2), (*o(D, E, L2), 2)]
    return _leaf(T, cols, two)


def broad(kind):
    r = random.Random(ord(kind) + 3); N, l, w, c = dict(a=(6, .95, .30, ('#4fae88', '#3f9c7c', '#9ad6a0')), b=(5, .62, .24, ('#5fbb8c', '#4aa67f', '#b4e2a4')), c=(7, 1.9, .56, ('#3f9a80', '#2f8472', '#7fd0a0')))[kind]
    return join(*[blade_leaf(l * r.uniform(.75, 1.15), w * r.uniform(.85, 1.15), i * 360 / N + r.uniform(-14, 14), c, r.uniform(.75, 1.25), .8) for i in range(N)])


def clover(kind):
    """three cut hearts on a stalk; one of them has four, for luck"""
    r = random.Random(ord(kind)); P = []; N, s = (4, .40) if kind == 'a' else (6, .24)
    for i in range(N):
        a = i * 360 / N + r.uniform(-25, 25); d = r.uniform(.10, .36) * (1.6 if kind == 'a' else 1.3); x, y, h = cos(rad(a)) * d, sin(rad(a)) * d, r.uniform(.45, 1.0) * s; m = 4 if kind == 'a' and i == 0 else 3; k = s * r.uniform(.85, 1.2); T = []
        for j in range(m):
            b = rad(a + j * 360 / m + 30); u, v = V((cos(b), sin(b), .10)), V((-sin(b), cos(b), 0)); o = V((x, y, h)); A, B, L, Q, M = o, o + u * k * .82, o + u * k * .98 + v * k * .52 + V((0, 0, .10 * k)), o + u * k * .98 - v * k * .52 + V((0, 0, .10 * k)), o + u * k * .46
            T += [(A, B, L, 0), (B, A, Q, 1), (M + v * .05 * k + V((0, 0, .025)), M + u * .22 * k + V((0, 0, .025)), M + u * .10 * k + v * .30 * k + V((0, 0, .05)), 2), (M + u * .22 * k + V((0, 0, .025)), M - v * .05 * k + V((0, 0, .025)), M + u * .10 * k - v * .30 * k + V((0, 0, .05)), 2)]
        P += [_leaf(T, ('#5fb98a', '#4fa87e', '#b6ecb4')), loft([R((x * .5, y * .5, -.05), .02), R((x, y, h), .012)], 3, '#6fbf8c', cap0=False, cap1=False)]
    return join(*P)


def curl(h, r, cols=(FERN_D, FERN, FERN_L), seed=1, turns=1.45, leaves=9, n=5):
    """a young fern that has not unrolled yet: a crook with small leaves on its back"""
    c = V((.20 * h, 0, .78 * h)); w = .19 * h; pts = [V((.03 * h, 0, -.12 * h)), V((-.01 * h, 0, .22 * h)), V((-.025 * h, 0, .52 * h))]; m = 11
    for i in range(m + 1): t = i / m; a = pi - 2 * pi * turns * t; k = w * (1 - t) ** .75 + .012 * h; pts.append(c + V((cos(a) * k, .10 * h * t * (.5 if seed % 2 else -.5), sin(a) * k)))
    T = []; N = len(pts); P = [loft([R(p, r * (1.12 - .80 * i / N), r * (1.0 - .72 * i / N), col=cols[0] if i < 2 else cols[1] if i < 8 else cols[2], zig=0) for i, p in enumerate(pts)], n, cols[1], side=(0, 1, 0))]
    for i in range(leaves):
        u = 1.2 + (N - 6) * i / leaves; k = int(u); p = pts[k].lerp(pts[k + 1], u - k); d = (pts[k + 1] - pts[k]).normalized(); o = V((-d.z, 0, d.x)); l = r * 3.2 * (1 - .5 * i / leaves)
        for g in (-1, 1): e = p + o * l * .7 + V((0, g * l * .85, 0)) + d * l * .5; T += [(p - d * l * .3, p + d * l * .3, e, i % 2)] if g < 0 else [(p + d * l * .3, p - d * l * .3, e, i % 2)]
    return join(*P, _leaf(T, (cols[2], cols[1]))) if T else join(*P)


def blades(kind, cols, n=7, h=.6, lean=.5, w=.075): return tuft(kind, cols, n, h, lean, w)
def star(seed, col, mid, n=3, h=.5): return flower(seed, col, mid, n).scale(1, 1, h / .42)


def bell(seed, col, tip, n=3):
    """bent stalks with a hanging bell"""
    r = random.Random(seed); P = []
    for i in range(n):
        a = i * 360 / n + r.uniform(-30, 30); d = V((cos(rad(a)), sin(rad(a)), 0)); h = r.uniform(.5, .85); t = d * .30 * h * 1.5 + V((0, 0, h * .86)); P.append(tube([(0, 0, -.05), d * .06 + V((0, 0, h * .7)), d * .22 * h * 1.5 + V((0, 0, h)), t], [.022, .018, .014, .010], 3, FERN, cap0=False)); k = .13 * r.uniform(.85, 1.2)
        P.append(loft([R((0, 0, .02), k * .3), R((0, 0, -k * .7), k * .75), R((0, 0, -k * 1.7), k * 1.15, col=tip, zig=k * .30), R((0, 0, -k * 1.1), k * .3, col=tip)], 6, col, flat=True).rot(-d.y * 14, d.x * 14, 0).move(t))
    return join(*P)


# ------------------------------------------------------------------ stones and wood
GRY, GRY_L, GRY_D = '#8fa39a', '#b4c4b4', '#62776f'
def mossy(kind, c=(GRY, MO, MO_L, GRY_D)):
    if kind == 'a': return join(boulder((2.7, 2.2, 1.9), 31, c[0], None, c[3], 20).paint_top(c[1], .45).paint_top(c[2], .86), boulder((1.2, 1.0, .8), 8, c[0], c[1], c[3], 14).move(1.45, -.65, 0))
    if kind == 'b': return boulder((1.0, .85, .6), 12, c[0], c[1], c[3], 13)
    return join(*[loft([R((x, y, -.4), w * 1.05, w * .85, col=c[3], turn=t), R((x, y, h * .35), w, w * .8, col=c[0], turn=t + 5, zig=.05), R((x + l, y, h * .92), w * .74, w * .6, turn=t + 9), R((x + l * 1.05, y, h), w * .82, w * .68, col=c[1], turn=t + 9, zig=.07), R((x + l * 1.2, y, h + w * .3), w * .4, w * .34, col=c[2], turn=t + 14)], 6, c[0], flat=True) for x, y, w, h, t, l in ((0, 0, .85, 2.9, 10, .28), (1.0, -.35, .62, 1.7, 40, .15), (-.85, .25, .5, 1.0, 70, -.12))])


def bark(p, cols, seed=1, top=None, up=.45):
    """bark: some faces lighter, some darker, moss where it looks to the sky. cols: main, light, dark"""
    r = random.Random(seed); p.bm.normal_update(); p.paint(cols[0])
    for f in p.bm.faces:
        k = r.random()
        if k < .22: f[p.lay] = kb._paint_id(cols[1])
        elif k > .74: f[p.lay] = kb._paint_id(cols[2])
    if top: p.paint(top[0], lambda c, m: m.z > up); p.paint(top[1], lambda c, m: m.z > up + .36)
    return p


BARK1, MOSS1 = (BRK, BRK_L, BRK_D), (MO, MO_L)
def root(pts, radii, seed=1, cols=BARK1, top=MOSS1, n=7, up=.42, jit=.06, ridge=.13):
    """a thick root along points: ridges, moss on its back"""
    q = random.Random(seed); S = [1 + (ridge if i % 2 else -ridge) + q.uniform(-.05, .05) for i in range(n)]
    return bark(loft([R(p, r, r * .92, shape=S, turn=9 * i) for i, (p, r) in enumerate(zip(pts, radii))], n, cols[0], jit=jit, seed=seed, stagger=False), cols, seed, top, up)


def trunk(x, y, r, z0, z1, seed, cols=BARK1, top=MOSS1, n=10, twist=50, lean=(0, 0), roots=5, reach=2.3, taper=.70, rows=5, dirs=None):
    """a giant trunk: ridges that wind up, buttress roots, moss at its foot"""
    q = random.Random(seed); H = z1 - z0; t = q.uniform(0, 60); S = [(1.13 if i % 2 else .86) + q.uniform(-.05, .05) for i in range(n)]; rs = [R((x, y, z0 - 1), r * 1.6, turn=t, shape=[1 + (v - 1) * 1.7 for v in S]), R((x, y, z0 + r * .35), r * 1.28, turn=t + 3, shape=[1 + (v - 1) * 1.3 for v in S]), R((x, y, z0 + r * 1.3), r * 1.03, turn=t + 8, shape=S)]
    for i in range(1, rows + 1): k = i / rows; rs.append(R((x + lean[0] * k, y + lean[1] * k, z0 + r * 1.3 + (H - r * 1.3) * k), r * (1 + (taper - 1) * k), turn=t + 8 + twist * k, shape=S))
    p = bark(loft(rs, n, cols[0], flat=True, jit=.03 * r, seed=seed), cols, seed)
    if top: p.paint(top[0], lambda c, m: c.z < z0 + r * (.55 + .5 * n2(c.x, c.y, 1.6, seed)) or m.z > .5)
    P = [p]
    for i in range(roots):
        a = (dirs[i] if dirs else i * 360 / roots + q.uniform(-20, 20)); d = V((sin(rad(a)), cos(rad(a)), 0)); s = V((d.y, -d.x, 0)) * q.uniform(-.5, .5) * r; o = V((x, y, z0)); l = r * reach * q.uniform(.8, 1.2)
        P.append(root([o + d * r * .55 + V((0, 0, r * 1.15)), o + d * r * 1.15 + V((0, 0, r * .62)), o + d * (r * 1.15 + l * .4) + s * .6 + V((0, 0, r * .24)), o + d * (r * 1.1 + l) + s * 1.5 + V((0, 0, -r * .22))], [r * .42, r * .36, r * .24, r * .10], seed * 9 + i, cols, top, 6))
    return join(*P)


def log(kind):
    if kind == 'a': return join(root([(-1.9, 0, .30), (-.6, .05, .36), (.9, -.05, .34), (1.9, .05, .30)], [.44, .42, .38, .40], 4, n=8), loft([R((-1.93, 0, .30), .30), R((-1.90, 0, .30), .31)], 7, AMB_L, side=(0, 0, 1)), loft([R((1.92, .05, .30), .27), R((1.95, .05, .30), .26)], 7, AMB_L, side=(0, 0, 1)), root([(.4, 0, .6), (.75, .35, 1.0), (.8, .5, 1.35)], [.16, .12, .07], 6, n=5), *[shelf(s, .16, k, i + 2, 8).move(x, -.36, z) for i, (x, z, s, k) in enumerate(((-1.2, .42, .30, 'coral'), (-.75, .58, .22, 'coral'), (.5, .40, .26, 'peach')))])
    return join(root([(0, 0, -.3), (.05, 0, .5), (-.05, .05, 1.0)], [.62, .5, .46], 9, n=8), loft([R((-.05, .05, .98), .42), R((-.05, .05, 1.04), .40, col=AMB_L), R((-.05, .05, 1.05), .22, col=AMB_D)], 8, AMB_L, flat=True), *[root([(0, 0, .35), (cos(a) * .6, sin(a) * .6, .12), (cos(a) * 1.05, sin(a) * 1.05, -.12)], [.22, .16, .06], int(a * 9), n=5) for a in (.3, 1.7, 3.1, 4.6)], bunch(((.52, -.35, .34, .06, .19, .16, 'amber', DOME, .04), (.38, -.55, .22, .05, .14, .12, 'amber', DOME, .04))))


# ------------------------------------------------------------------ Lantern Hollow
DK, DK_L, DK_D, SH, SH_L, SH_D, BLU, BLU_L = '#3a3a5c', '#50527c', '#262648', '#2f6a70', '#3f8a86', '#1f4a5a', C('#5fd8ff', 'soft'), C('#a8ecff', 'glow')
LAMP, LAMP2, LAMP3, FRAME = C('#ffb64d', 'soft'), C('#ff8a3c', 'soft'), C('#ffe2a6', 'glow'), '#4a2f3e'
def paper(kind):
    """a paper lantern; it hangs from the origin"""
    top = tube([(0, 0, 0), (0, 0, -.16)], .012, 3, FRAME, cap0=False, cap1=False)
    if kind == 'a': return join(top, loft([R((0, 0, -.14), .22, col=FRAME), R((0, 0, -.26), .23, col=LAMP), R((0, 0, -.46), .40, col=LAMP3), R((0, 0, -.80), .39, col=LAMP), R((0, 0, -1.0), .20, col=FRAME), R((0, 0, -1.40), 0)], 6, LAMP, flat=True))
    if kind == 'b': return join(top, loft([R((0, 0, -.14), .20, col=LAMP2), R((0, 0, -.42), .29), R((0, 0, -.62), .20, col=LAMP), R((0, 0, -.84), .30, col=LAMP2), R((0, 0, -1.06), .20, col=LAMP), R((0, 0, -1.28), .27, col=FRAME), R((0, 0, -1.72), 0)], 5, LAMP2, flat=True))
    if kind == 'c': return join(top, loft([R((0, 0, -.14), .10, col=LAMP), R((0, 0, -.56), .42, col=LAMP3), R((0, 0, -.64), .42, col=LAMP2), R((0, 0, -1.1), 0, col=FRAME)], 5, LAMP, flat=True, cap0=False))
    return join(top, loft([R((0, 0, -.08), .05, col=FRAME, sq=4), R((0, 0, -.30), .34, sq=4), R((0, 0, -.36), .24, col=LAMP3, sq=4), R((0, 0, -.82), .19, sq=4), R((0, 0, -.83), .24, col=FRAME, sq=4), R((0, 0, -.92), .16, sq=4)], 4, FRAME, flat=True))


def fungi(kind):
    """thin mushrooms that shine blue in the dark"""
    r = random.Random(ord(kind)); P = []; N, k = dict(a=(6, 1.0), b=(4, .5))[kind]
    for i in range(N):
        a = i * 2.4 + r.uniform(-.3, .3); d = (.12 + .13 * i ** .8) * k * 1.4; h = (1.35 - .16 * i) * k * r.uniform(.8, 1.15); w = .32 * k * r.uniform(.75, 1.2); x, y = cos(a) * d, sin(a) * d; b = (cos(a) * .16 * h, sin(a) * .16 * h); n = 6 if k > .6 and i < 4 else 5; t = r.uniform(0, 60)
        P += [loft([R((x, y, -.05), .085 * k + .02), R((x + b[0], y + b[1], h + w * .3), .05 * k + .01)], 4, '#5a92b8', cap0=False, cap1=False), loft([R((0, 0, w * .10), w * .3, col=BLU_L, turn=t), R((0, 0, 0), w, col='#7fd4f4', turn=t), R((0, 0, w * .50), w * .72, col=BLU, turn=t + 9), R((0, 0, w * 1.15), 0)], n, BLU, flat=True, cap0=False).rot(-b[1] * 60, b[0] * 60, 0).move(x + b[0], y + b[1], h)]
    return join(*P)


def toro(s=1):
    """a small stone lantern with a warm window"""
    c, l, d = '#7d8aa8', '#a3b0c6', '#565f84'
    P = [loft([R((0, 0, -.3), .62, col=d, sq=3), R((0, 0, .20), .58, sq=3), R((0, 0, .26), .42, col=c, sq=3), R((0, 0, .40), .24, sq=3), R((0, 0, 1.15), .20, turn=8, sq=3), R((0, 0, 1.30), .46, col=l, turn=8, sq=3), R((0, 0, 1.46), .48, turn=8, sq=3), R((0, 0, 1.50), .30, col=c, turn=8, sq=3)], 6, c, flat=True, jit=.015), loft([R((0, 0, 1.48), .27, turn=8), R((0, 0, 1.98), .27, turn=8)], 6, LAMP3, flat=True)]
    P += [box((.09, .09, .5), (cos(rad(a)) * .31, sin(rad(a)) * .31, 1.73), .02, col=d) for a in range(8, 360, 60)]
    P += [loft([R((0, 0, 1.98), .34, col=d, turn=8), R((0, 0, 1.94), .72, col=c, turn=8, shape=[1.12, .92]), R((0, 0, 2.06), .74, turn=8, shape=[1.12, .92]), R((0, 0, 2.30), .38, col=SH_L, turn=8, zig=.05), R((0, 0, 2.46), .16, turn=8), R((0, 0, 2.52), .20, col=l), R((0, 0, 2.62), .18), R((0, 0, 2.86), 0)], 6, c, flat=True)]
    return join(*P)


# ------------------------------------------------------------------ houses
def door(w=1.25, h=2.1, c='#4fa08a'):
    A = [(-w / 2, 0), (w / 2, 0), (w / 2, h * .62), (w * .27, h * .90), (0, h), (-w * .27, h * .90), (-w / 2, h * .62)]; return join(plate([(x * 1.32, z * 1.14 - .05) for x, z in A], .34, .08, BRK_D, BRK), plate(A, .44, .05, c, FERN_D), *[box((.05, .06, h * .74), (x, -.24, h * .42), .01, col=FERN_D) for x in (-w * .17, w * .17)], gem(.09, .1, 6, (w * .30, -.28, h * .42), C(GOLD, 'gold')))


def window(s=.8, turn=0):
    A = [(cos(rad(a)) * s * k, sin(rad(a)) * s * k) for a, k in ((22, 1), (68, 1.08), (112, .98), (158, 1), (202, 1.05), (248, .97), (292, 1.03), (338, 1))]; return join(plate([(x * 1.32, z * 1.32) for x, z in A], .26, .07, BRK, BRK_L), plate(A, .34, .03, WARM), box((s * 1.8, .1, .11), (0, -.18, 0), .02, col=BRK_D), box((.11, .1, s * 1.8), (0, -.18, 0), .02, col=BRK_D)).rot(0, turn, 0)


def on(p, r, z, a, lean=0, at=(0, 0)): return p.rot(lean, 0, 0).move(0, -r, 0).rot(0, 0, a).move(at[0], at[1], z)             # onto a round wall; a: degrees from -Y to the left
def steps(n=3, w=1.9): return join(*[box((w + .28 * i, .62, .34), (.05 * (i % 2), -.35 - i * .52, .42 - i * .2), .07, jit=.05, seed=i, col=(GRY_L, GRY, '#a4b8a6')[i % 3]) for i in range(n)])
def porch(): return join(box((.1, 1.0, .1), (0, -.5, 0), .02, col=BRK_D), box((.09, .09, .55), (0, -.12, -.25), .02, col=BRK_D).rot(-38, 0, 0), paper('a').scale(.62).move(0, -.9, 0))


def rail(r, z, a0, a1, n, col=BRK):
    """a round balcony with a railing"""
    O = []
    for i in range(n):
        u = a0 + (a1 - a0) * i / (n - 1); x, y = sin(rad(u)) * r, -cos(rad(u)) * r; O.append(box((.13, .13, 1.0), (x, y, z + .5), .02, col=BRK_D))
        if i: v = u - (a1 - a0) / (n - 1); O.append(rope((x, y, z + .92), (sin(rad(v)) * r, -cos(rad(v)) * r, z + .92), .07, .05, col, 2))
    return join(*O)


def cascade(x, y, z0, z1, w, turn, out=1.0, cols=('#7fe0d8', '#c4f4ea', '#4fc8c4', '#e8fffa'), seed=8, n=7, m=5):
    """falling water that looks to -Y before it is turned: strips of their own colour, some in front of the others, white at the top and at the foot"""
    q = random.Random(seed); C4 = [C(c, 'satin') for c in cols]; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); uv = bm.loops.layers.uv.new('zone'); W = [q.uniform(.6, 1.4) for _ in range(n)]; k = w / sum(W); X = [-w / 2]
    for v in W: X.append(X[-1] + v * k)
    H = z1 - z0
    for i in range(n):
        d = q.uniform(0, .34); c = C4[(i * 2 + seed) % 3] if i % 2 else C4[2 if i % 4 else 0]; row = []
        for j in range(m + 1):
            t = j / m; f = -out * smooth(min(1, t * 3)) - d - t * out * .55; g = 1 + .16 * t; row.append((bm.verts.new((X[i] * g - .03, f, z0 + H * t)), bm.verts.new((X[i + 1] * g + .03, f + q.uniform(-.1, .1), z0 + H * t))))
        for j in range(m):
            f_ = bm.faces.new((row[j][0], row[j + 1][0], row[j + 1][1], row[j][1])); f_[lay] = kb._paint_id(C4[3] if j == 0 and i % 2 or j == m - 1 and i % 3 else c)
            for l, (u, v) in zip(f_.loops, ((j, 0), (j + 1, 0), (j + 1, 1), (j, 1))): l[uv].uv = (.5 + u / m * abs(H) / 200, (i + v) / n)
    bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return Part(bm, None).rot(0, 0, turn).move(x, y, 0)


def span(a, b, sag, w=1.2, cols=(BRK, BRK_L, BRK_D)):
    """a bridge of planks on ropes"""
    A, B = V(a), V(b); L = (B - A).length; n = max(3, round(L / .95)); d = (B - A).normalized(); s = V((-d.y, d.x, 0)).normalized() * w / 2; yaw = math.degrees(math.atan2(d.y, d.x)); O = []
    def f(t, u=0): return A.lerp(B, t) - V((0, 0, sag * 4 * t * (1 - t) - u))
    for i in range(n): t = (i + .5) / n; k = (f(min(1, t + .02)) - f(max(0, t - .02))).z; O.append(box((.62, w * (1.06 if i % 3 else .94), .1), (0, 0, 0), .025, col=cols[i % 2]).rot(0, -math.degrees(math.atan2(k, L * .04)), yaw).move(f(t)))
    for k in (-1, 1): O.append(rope(A + s * k + V((0, 0, .9)), B + s * k + V((0, 0, .9)), sag * .92, .05, cols[2], 7)); O += [rope(f(t) + s * k, f(t) + s * k + V((0, 0, .9)), 0, .035, cols[2], 1) for t in (.12, .31, .5, .69, .88)]
    return join(*O)


def hut(seed=1, cols=(DK, DK_L, DK_D), roof=(SH, SH_L, SH_D), r=1.75, face=0):
    """a small round house on a round floor; the tree is at +Y, its door looks to -Y"""
    q = random.Random(seed); A = [loft([R((0, 0, -.35), r + .75, col=cols[2]), R((0, 0, -.05), r + 1.15), R((0, 0, .1), r + 1.1, col=cols[1]), R((0, 0, .12), .5)], 11, cols[0], flat=True), rail(r + .98, .1, 26, 334, 9, cols[0])]
    A += [root([(sin(a) * (r + .5), -cos(a) * (r + .5) , -.3), (sin(a) * r * .8, .4 - cos(a) * r * .4, -1.7), (sin(a) * .5, 2.0, -3.4)], [.16, .2, .26], seed + i, cols, None, 5) for i, a in enumerate((-.9, 0, .9))]
    A.append(loft([R((0, 0, .1), r * .92, col=cols[0]), R((0, 0, .5), r, col=cols[1], zig=.06), R((0, 0, 2.3), r * .94, turn=4), R((0, 0, 2.45), r * .6)], 9, cols[1], flat=True, jit=.03, seed=seed))
    A += [on(door(.85, 1.6, '#c9683f'), r - .06, .1, face), on(window(.40), r - .04, 1.35, face + 62), on(window(.36), r - .04, 1.45, face - 66), on(paper('a').scale(.7), r + .55, 2.35, face + 30)]
    for i, (z, k, h) in enumerate(((2.15, 1.62, 1.2), (2.95, 1.12, 1.15), (3.7, .66, 1.3))): A.append(tier(r * k, h, (q.uniform(-.1, .1), q.uniform(-.1, .1), z), roof, 11 - i, seed * 3 + i, .24, (q.uniform(-4, 4), q.uniform(-4, 4))))
    return join(*A)


# ------------------------------------------------------------------ Thornwater Ruins
SAN, SAN_L, SAN_D, S_DARK, MAG, MAG_L, YEL, TEAR = '#cdbd90', '#e2d3a8', '#a08a66', '#75684e', '#ff4fa0', '#ffa0cc', '#ffd84a', C('#ffe45c', 'soft')
HEAD = 3.6                   # height of the head above the ground: js/world/maps/tangle.js opens and closes everything around this point
def bloom(kind):
    """a flower as tall as a house wants to be"""
    a, b, m = dict(a=(MAG, MAG_L, YEL), b=(MAG_L, '#fff0f4', MAG), c=(YEL, '#fff2a8', '#ff8a3c'))[kind]; r = random.Random(ord(kind)); P = [tube([(0, 0, -.3), (.10, .05, 1.0), (-.06, 0, 2.3), (0, 0, HEAD)], [.22, .18, .15, .17], 6, '#4f9a5c')]; o = V((0, 0, HEAD))
    P += [blade_leaf(1.5 * r.uniform(.8, 1.1), .42, a_ + r.uniform(-15, 15), ('#5fae64', '#4a9458', '#9ccf7a'), 1.0, .85).move(0, 0, z) for a_, z in ((20, .1), (140, .2), (255, .05), (320, 1.0))]
    P.append(loft([R(o - V((0, 0, .16)), .13), R(o + V((0, 0, .06)), .34, zig=.05), R(o + V((0, 0, .18)), .22)], 8, '#4f9a5c', flat=True))
    for k, n, l, w, up, c in ((0, 8, 2.05, .58, 26, a), (1, 6, 1.35, .44, 52, b)):
        for i in range(n):
            an = i * 360 / n + k * 22 + r.uniform(-4, 4); d, s = V((cos(rad(an)), sin(rad(an)), 0)), V((-sin(rad(an)), cos(rad(an)), 0)); u = d * cos(rad(up)) + V((0, 0, sin(rad(up)))); z = V((0, 0, 1)); l_ = l * r.uniform(.92, 1.08)
            Q = lambda t, q=0: o + u * l_ * t + s * q * w - z * .30 * l_ * t * t + z * abs(q) * w * .30; A, B, D, E = Q(.05), Q(.42), Q(.78), Q(1.0); T = []
            for g in (-1, 1): f = lambda *q: q if g < 0 else (q[1], q[0], q[2]); L0, L1, L2 = Q(.24, g * .62), Q(.55, g * 1.0), Q(.86, g * .66); T += [(*f(A, B, L0), 2), (*f(B, L1, L0), 0), (*f(B, D, L1), 0), (*f(D, L2, L1), 1), (*f(D, E, L2), 1)]
            P.append(_leaf(T, (c, mix(c, '#ffffff', .35), mix(c, '#7a1f5c' if kind != 'c' else '#e0782a', .5))))
    P.append(loft([R(o + V((0, 0, .1)), .34, col=m), R(o + V((0, 0, .5)), .42, col=TEAR), R(o + V((0, 0, .8)), .24), R(o + V((0, 0, .88)), 0)], 7, m, flat=True)); return join(*P)


def bastion(w, d, h, seed=1, cols=(SAN, SAN_L, SAN_D, S_DARK), turf=None, tiers=2, relief=None):
    """a piece of the temple wall that looks to -Y: a foot, one or two storeys with a ledge between them, a thick cornice. relief: colours of a carved flower"""
    a, b, c, e = cols; q = random.Random(seed); S = [1 + q.uniform(-.035, .035) for _ in range(12)]; z = 0; rs = [R((0, 0, -3), w * .53, d * .53, col=e, sq=7, shape=S), R((0, 0, .09 * h), w * .52, d * .52, sq=7, shape=S), R((0, 0, .10 * h), w * .485, d * .475, col=a, sq=7, shape=S)]; H = h * .78 / tiers
    for i in range(tiers): z = .10 * h + H * i; k = 1 - .07 * i; rs += [R((0, 0, z + H * .80), w * (.475 * k - .012), d * (.455 * k - .02), sq=7, shape=S), R((0, 0, z + H * .81), w * .505 * k, d * .50 * k, col=c, sq=7, shape=S), R((0, 0, z + H * .93), w * .505 * k, d * .50 * k, sq=7, shape=S), R((0, 0, z + H), w * (.475 * k - .02), d * (.46 * k - .02), col=(b, a)[i % 2], sq=7, shape=S)]
    k = 1 - .07 * (tiers - 1); rs += [R((0, 0, .90 * h), w * .52 * k, d * .53 * k, col=b, sq=7, shape=S), R((0, 0, .985 * h), w * .53 * k, d * .54 * k, sq=7, shape=S), R((0, 0, h), w * .49 * k, d * .48 * k, sq=7, shape=S)]; P = [loft(rs, 12, a, flat=True, jit=.05, seed=seed)]
    if turf: P.append(loft([R((0, 0, h - .5), w * .50 * k, d * .52 * k, col=turf[1], sq=7, shape=S, zig=.35), R((0, 0, h - .02), w * .54 * k, d * .56 * k, sq=7, shape=S), R((0, 0, h + .28), w * .53 * k, d * .55 * k, col=turf[0], sq=7, shape=S), R((0, 0, h + .55), w * .40 * k, d * .40 * k, sq=5)], 12, turf[0], flat=True))
    if relief:
        r = min(w * .30, H * .36); o = V((0, -d * .47, .10 * h + H * .42))
        for i, (c_, u) in enumerate(((c, 1.12), (relief[0], .94), (relief[1], .52), (relief[2], .24))): S2 = [1.12, .74] * 6 if i < 3 else None; P.append(loft([R(o + V((0, .3, 0)), r * u, shape=S2), R(o - V((0, .06 + .07 * i, 0)), r * u, shape=S2), R(o - V((0, .12 + .07 * i, 0)), r * u * .8, shape=S2)], 12 if i < 3 else 8, c_, side=(1, 0, 0)))
    return join(*P)


def hanging(kind):
    """a vine that hangs over the edge of a wall: the edge is at the origin, the wall behind it at +Y, it hangs 4 m down"""
    c, f = dict(a=(('#5fae64', '#a4dc84'), MAG), b=(('#4a9a60', '#86c878'), MAG_L), c=(('#5fae64', '#a4dc84'), YEL))[kind]; q = random.Random(ord(kind)); T, F = [], []
    for j, (x, l) in enumerate(((0, 4.0), (-.62, 2.7), (.55, 1.9))):
        L = arc([(x * .5, 1.0, .25), (x * .8, .1, .32), (x, -.32, -.2), (x + .18, -.34, -l * .5), (x - .05, -.24, -l)], .55); n = len(L)
        for i in range(1, n):
            p = L[i]; w = .40 * (1.15 - .55 * i / n) * q.uniform(.85, 1.2)
            for g in (-1, 1): d = V((g * w * 1.15, -.16 - .10 * q.random(), -.50 * w)); u = V((g * .18 * w, -.05, .42 * w)); T += [(p, p + d * .55 + u, p + d, i % 2) if g > 0 else (p + d * .55 + u, p, p + d, i % 2), (p, p + d, p + d * .55 - u, i % 2) if g > 0 else (p + d, p, p + d * .55 - u, i % 2)]
            if (i + j) % 3 == 1:
                o = p + V((q.uniform(-.1, .1), -.26, .05)); r_ = q.uniform(.24, .34); t = q.uniform(0, 1.2)
                for k in range(5): a = t + 1.2566 * k; A, B, D = [o + V((cos(a + e) * r_ * m, -z * r_, sin(a + e) * r_ * m)) for e, m, z in ((0, .9, .25), (.63, 1.15, .1), (1.2566, .30, .0))]; F += [(o, A, B, 0), (o, B, D, 0)]
                F.append((o + V((-.09, -.08, -.06)), o + V((.09, -.08, -.06)), o + V((0, -.09, .10)), 1))
    return join(_leaf(T, c), _leaf(F, (f, YEL if f != YEL else ORG_)))


ORG_ = '#ff8a3c'
def ruin(kind):
    """a column of the temple: whole, broken, lying"""
    q = random.Random(ord(kind) * 3); FL = [1.05, .90] * 5; IVY = ('#4f8f5c', '#7fb06a')
    def shaft(h, r=.72): return loft([R((0, 0, .8), r, shape=FL), R((.03, 0, h * .55), r * .95, shape=FL, turn=3), R((0, .02, h), r * .86, shape=FL, turn=5)], 10, SAN_L, flat=True, jit=.02, seed=ord(kind))
    foot = loft([R((0, 0, -.4), 1.2, col=SAN_D, sq=5), R((0, 0, .34), 1.14, sq=5), R((0, 0, .40), .98, col=SAN, sq=4), R((0, 0, .62), .94, sq=4), R((0, 0, .84), .76)], 8, SAN, flat=True)
    if kind == 'a': return join(foot, shaft(5.6), loft([R((0, 0, 5.5), .68, col=SAN), R((0, 0, 5.75), .76), R((0, 0, 6.2), 1.16, col=SAN_L, sq=4), R((0, 0, 6.25), 1.3, col=SAN_D, sq=6), R((0, 0, 6.65), 1.3, sq=6)], 8, SAN, flat=True), vine([(cos(t * 1.1) * .82, sin(t * 1.1) * .82, .4 + t * .78) for t in range(8)], .06, 3, IVY, 12))
    if kind == 'b': return join(foot, shaft(3.4).cut((0, 0, 2.7), (.5, -.2, .85), keep='neg').paint(SAN, lambda c, n: n.z > .5), chunk((.9, .8, .7), 12, 5, SAN, (1.35, -.6, .22)), vine([(cos(t * 1.2 + 2) * .8, sin(t * 1.2 + 2) * .8, .3 + t * .52) for t in range(6)], .05, 5, IVY, 9))
    return join(shaft(5.2).rot(0, 88, 0).move(-3.0, 0, .52), chunk((1.5, 1.5, 1.2), 14, 9, SAN, (2.9, .3, .35), .7), vine([(-1.8 + t * .7, sin(t * 1.4) * .5, 1.18 - .1 * (t % 2)) for t in range(6)], .05, 7, IVY, 9))


def vine(pts, r=.06, seed=1, cols=(FERN, FERN_L), n=10, size=.30, flowers=None, two=True):
    """a thin branch with leaves"""
    q = random.Random(seed); pts = [V(p) for p in pts]; P = [tube(pts, [r * (1.1 - .7 * i / len(pts)) for i in range(len(pts))], 4, cols[0], cap0=False)]; N = len(pts) - 1; T, F = [], []
    for i in range(n):
        u = N * (i + q.uniform(.2, .8)) / n; k = min(N - 1, int(u)); p = pts[k].lerp(pts[k + 1], u - k); d = (pts[k + 1] - pts[k]).normalized(); o = d.orthogonal().normalized(); o.rotate(Quaternion(d, q.uniform(0, 6.28))); l = size * q.uniform(.7, 1.3); s = d.cross(o) * l * .42; m = p + o * l * .5 + d * l * .2; e = p + o * l + d * l * .1
        T += [(p, m + s, e, i % 2), (p, e, m - s, i % 2)]
        if flowers and i % 3 == 0:
            u = o.orthogonal().normalized(); w = o.cross(u); g = size * q.uniform(.55, .8); c = p + o * .10
            for j in range(5): a = 1.2566 * j; F.append((c, c + (u * cos(a) + w * sin(a)) * g + o * g * .3, c + (u * cos(a + .95) + w * sin(a + .95)) * g * .8 + o * g * .3, 0)); F.append((c + o * .05, c + (u * cos(a) + w * sin(a)) * g * .3 + o * g * .22, c + (u * cos(a + 1.2566) + w * sin(a + 1.2566)) * g * .3 + o * g * .22, 1))
    return join(*P, _leaf(T, cols, two), *([_leaf(F, (flowers, YEL), two)] if F else []))


# ------------------------------------------------------------------ Heartwood Crown
RED, ORG, GLD, RED_D, HW, HW_L, HW_D, BK, BK_L, BK_D, SAP = '#d84a3c', '#ff8a3c', '#ffb64a', '#a8323a', '#c98a55', '#d9a066', '#a8643f', '#6a3a34', '#8a4f42', '#4a2830', C('#c8ff7a', 'glow')
AUT = ((ORG, GLD, RED), (RED, ORG, RED_D), (GLD, '#ffd884', ORG))
def cloud(r, h, seed, cols, n=12, tilt=(0, 0), at=(0, 0, 0), k=2):
    """a jagged cloud of leaves out of a few layers"""
    q = random.Random(seed); return join(*[tier(r * (1 - .27 * i), h * (.62 - .08 * i), (q.uniform(-.12, .12) * r, q.uniform(-.12, .12) * r, h * .36 * i), cols, n - 2 * (i > 1), seed * 5 + i, .16 * h, (q.uniform(-6, 6), q.uniform(-6, 6))) for i in range(k)]).rot(tilt[0], tilt[1], 0).move(at)


def twig(kind):
    """a young shoot of the world tree"""
    c = AUT[dict(a=0, b=1, c=2)[kind]]; B = (BK, BK_L, BK_D)
    if kind == 'a': return join(root([(0, 0, -.3), (.05, 0, .9), (-.2, .1, 2.0), (.1, .05, 3.2)], [.34, .22, .17, .10], 3, B, None, 6), root([(-.1, .05, 1.6), (.5, -.2, 2.2), (1.0, -.3, 2.6)], [.13, .10, .05], 4, B, None, 5), mound(1.45, 1.7, 5, c, 11, 3, (.05, 0, 2.7)), mound(.8, .9, 9, c, 8, 1, (1.05, -.3, 2.3)))
    if kind == 'b': return join(root([(0, 0, -.3), (-.1, 0, .7), (.25, .05, 1.7)], [.24, .16, .09], 5, B, None, 6), mound(1.05, 1.3, 12, c, 10, 2, (.25, 0, 1.3)))
    return join(root([(0, 0, -.3), (.1, 0, 1.4), (-.15, 0, 3.0), (.1, 0, 4.4)], [.34, .24, .18, .10], 7, B, None, 6), mound(1.5, 1.1, 21, c, 11, 1, (0, 0, 2.4)), mound(1.1, 1.7, 23, c, 10, 2, (.05, 0, 3.5)))


def leaves(kind):
    """fallen leaves"""
    r = random.Random(ord(kind)); T = []; N = dict(a=7, b=12)[kind]; w = dict(a=.5, b=.8)[kind]
    for i in range(N):
        a, d = r.uniform(0, 6.28), w * math.sqrt(r.random()); x, y, z = cos(a) * d, sin(a) * d, .03 + .015 * (i % 4); b = r.uniform(0, 6.28); u, v = V((cos(b), sin(b), r.uniform(-.05, .35))), V((-sin(b), cos(b), r.uniform(-.1, .1))); s = r.uniform(.16, .28); o = V((x, y, z)); k = i % 3
        T += [(o, o + u * s * .5 + v * s * .42, o + u * s, k), (o, o + u * s, o + u * s * .5 - v * s * .42 + V((0, 0, .05)), k)]
    return _leaf(T, (ORG, GLD, RED))


def acorn(): return join(loft([R((0, 0, -.05), .12), R((0, 0, .18), .36), R((0, 0, .5), .42), R((0, 0, .72), .38), R((0, 0, .74), .46, col=BK_L, zig=.03), R((0, 0, .96), .34, col=BK), R((0, 0, 1.06), .10), R((.05, 0, 1.24), .06)], 8, HW, flat=True).rot(38, 0, 0).move(0, .1, .12))
def sapling(kind): return gems(kind, C('#a8e06a', 'gem'), SAP, BK, 1.9 if kind == 'a' else 1.0)


OWN = {
    # 1
    'tree_puff_a': lambda: shroom(4.6, .55, 2.5, 1.9, 'coral', 3, bend=(.3, .1), tilt=(3, 5), collar=.72, more=((2.5, 1.25, .75, 'peach', FLAT),)),
    'tree_puff_b': lambda: shroom(6.2, .60, 2.1, 2.5, 'amber', 6, BELL, bend=(-.35, .2), tilt=(-3, -6), more=((3.7, 1.55, 1.0, 'amber', BELL), (2.0, 1.05, .6, 'peach', BELL)), hb=(.3, 0)),
    'tree_puff_c': lambda: shroom(3.3, .42, 1.9, 1.0, 'cream', 9, FLAT, bend=(.2, -.15), tilt=(-5, 4), collar=.7),
    'mush_a': lambda: bunch(((0, 0, 1.25, .17, .66, .52, 'coral', DOME, .05), (.62, -.30, .74, .12, .42, .34, 'coral', DOME, .10), (-.50, -.38, .52, .10, .34, .26, 'peach', DOME, .10), (.15, .55, .60, .10, .36, .28, 'coral', DOME, .08))),
    'mush_b': lambda: bunch(((0, 0, .95, .11, .52, .22, 'amber', FLAT, .06), (.42, .25, .62, .09, .36, .16, 'amber', FLAT, .08), (-.36, .22, .48, .08, .30, .14, 'cream', FLAT, .08))),
    'mush_c': lambda: bunch(((0, 0, .85, .08, .22, .42, 'lila', HAT, .05), (.24, -.18, .62, .07, .18, .34, 'lila', HAT, .06), (-.24, -.12, .50, .06, .16, .28, 'lila', HAT, .06), (.02, .26, .42, .06, .14, .24, 'lila', HAT, .06))),
    'soft_ring': lambda: bunch(((0, 0, .34, .055, .20, .15, 'coral', DOME, .02), (.20, .10, .20, .04, .13, .10, 'peach', DOME, .02))),
    'soft_fern_a': lambda: fern('a'), 'soft_fern_b': lambda: fern('b'), 'tree_fern_c': lambda: fern('c'), 'soft_broad_a': lambda: broad('a'), 'soft_broad_b': lambda: broad('b'), 'bush_broad_c': lambda: broad('c'), 'soft_clover_a': lambda: clover('a'), 'soft_clover_b': lambda: clover('b'),
    'tree_curl_a': lambda: curl(4.4, .20, seed=1), 'tree_curl_b': lambda: curl(2.5, .12, seed=2, leaves=7), 'soft_curl': lambda: curl(1.0, .05, (FERN, FERN_L, MINT_D), 3, leaves=0, n=4),
    'grass_t': lambda: blades(3, ['#4f9f7c', '#6fbf8c'], 7, .55), 'grass_u': lambda: blades(8, ['#7fcb93', '#a9e0a4'], 6, .40, .6), 'flower_t': lambda: star(3, '#fff0d6', AMB, 3, .42), 'flower_u': lambda: bell(5, '#ff9c8a', COR), 'flower_v': lambda: bell(9, '#c9b4f0', LILA),
    'mossy_a': lambda: mossy('a'), 'mossy_b': lambda: mossy('b'), 'mossy_c': lambda: mossy('c'), 'log_a': lambda: log('a'), 'log_b': lambda: log('b'),
    # 2
    'lantern_a': lambda: paper('a'), 'lantern_b': lambda: paper('b'), 'lantern_c': lambda: paper('c'), 'lantern_d': lambda: paper('d'), 'fungi_a': lambda: fungi('a'), 'fungi_b': lambda: fungi('b'), 'toro': toro,
    'soft_fern_n': lambda: join(*[frond(1.2 * k, .34, i * 51 + 9, ('#1f5a60', '#2f7a78', '#57a89c'), 5, 1.3, 1.0) for i, k in enumerate((1, .85, 1.1, .8, 1, .9, 1.1))]), 'grass_n': lambda: blades(13, ['#2f7a78', '#4a9c90'], 5, .60), 'mossy_n': lambda: mossy('a', ('#5f6b8c', SH_L, '#5aa89a', '#3f4668')), 'mossy_nb': lambda: mossy('b', ('#5f6b8c', SH_L, '#5aa89a', '#3f4668')), 'soft_broad_n': lambda: join(*[blade_leaf(.85 * k, .28, i * 72, ('#2f7f80', '#256a70', '#5fb0a4'), 1.0, .8) for i, k in enumerate((1, .8, 1.1, .9, 1))]),
    # 3
    'tree_bloom_a': lambda: bloom('a'), 'tree_bloom_b': lambda: bloom('b'), 'tree_bloom_c': lambda: bloom('c'), 'ruin_a': lambda: ruin('a'), 'big_ruin_b': lambda: ruin('b'), 'big_ruin_c': lambda: ruin('c'),
    'soft_vine_a': lambda: hanging('a'), 'soft_vine_b': lambda: hanging('b'), 'soft_vine_c': lambda: hanging('c'),
    'flower_m': lambda: star(11, MAG, YEL, 4, .5), 'flower_y': lambda: star(14, YEL, '#ff8a3c', 4, .45), 'grass_r': lambda: blades(17, ['#6fae5c', '#94c86a'], 7, .55), 'block_r': lambda: boulder((1.1, .95, .75), 19, SAN, SAN_L, SAN_D, 14, .7), 'big_block_s': lambda: join(box((2.3, 1.9, 1.5), (0, 0, .55), .16, (.95, .95), .06, 4, SAN).cut((0, 0, .95), (.10, -.06, 1), SAN_L), box((1.2, 1.1, .8), (1.65, -.7, .25), .1, (.95, .95), .05, 6, SAN_D).rot(0, 0, 20)),
    # 4
    'tree_twig_a': lambda: twig('a'), 'tree_twig_b': lambda: twig('b'), 'tree_twig_c': lambda: twig('c'), 'soft_leaves_a': lambda: leaves('a'), 'soft_leaves_b': lambda: leaves('b'), 'acorn_a': acorn, 'sap_a': lambda: sapling('a'), 'sap_b': lambda: sapling('b'), 'grass_h': lambda: blades(21, ['#c9803f', '#e8a850'], 6, .45),
}
if __name__ == '__main__': props(OWN, 'props_tangle')

"""EMPRESS OCTAVIA (map 3): what her three forms and her far figure share. An octopus who holds court: powdered face, heavy lids, a painted mouth that is really her siphon, a mantle done up like court hair, a collar of pearl
blades and a crown of gold and coral. Measures of the bust: metres of form 1, the origin is the middle of her neck, she looks to -Y."""
from foe_kit_a import *

VIOLET, PLUM, ORCHID, LILAC = '#7a3fa8', '#48205f', '#a862cc', '#d7a8ea'
WINE, WINE_D, WINE_L = '#a3224f', '#6c1540', '#d2486c'
PEARL, PEARL_S, ROUGE = C('#fff0f6', 'satin'), '#dcc4e0', '#f29ab4'
GOLD, GOLD_D, CORAL, CORAL_L = C('#f0c86a', 'gold'), C('#c08a3c', 'gold'), '#ff6a5e', '#ffa288'
IRIS, SLIT, WHITE, INK = C('#ff8fe0', 'glow'), '#2a0d38', C('#ffeef8', 'soft'), '#1a0d2c'


# ------------------------------------------------------------------ shapes
def stack(rows, colour, cap0=False, cap1=False, twist=1):
    """a body from hand-set rings that lie on top of each other: rows = [(z, [(x, y), ...] from the middle of the front round its left side to the middle of the back)], mirrored; colour(row, column, side of the diagonal)"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); V_ = []
    for z, half in rows:
        row = [bm.verts.new((p[0], p[1], z + (p[2] if len(p) > 2 else 0))) for p in half]; V_.append((row, [r if half[k][0] < 1e-6 else bm.verts.new((-r.co.x, r.co.y, r.co.z)) for k, r in enumerate(row)]))
    def face(q, c):
        q = [v for i, v in enumerate(q) if v not in q[:i]]
        if len(q) > 2: bm.faces.new(q)[lay] = kb._paint_id(c)
    for i in range(len(rows) - 1):
        for s in (0, 1):
            a, b = V_[i][s], V_[i + 1][s]
            for k in range(len(a) - 1):
                if (i + k + twist) % 2: A, B = [a[k], a[k + 1], b[k]], [a[k + 1], b[k + 1], b[k]]
                else: A, B = [a[k], b[k + 1], b[k]], [a[k], a[k + 1], b[k + 1]]
                if s: A.reverse(); B.reverse()
                face(A, colour(i, k, 0)); face(B, colour(i, k, 1))
    for i, c in ((0, cap0), (-1, cap1)):
        if c: face(V_[i][0] + list(reversed(V_[i][1])), c)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)


def spiral(r0, turns, w0, w1, n=11, col=ORCHID, tip=LILAC, side=1, flat=.0):
    """a rolled-up arm in the XZ plane, its outer end at the origin going up; rolls to the side `side`"""
    pts, rs = [], []
    for i in range(n + 1): t = i / n; a = -t * turns * 2 * pi; r = r0 * (1 - t) ** .8 + w1; pts.append(V((side * (r0 - r * cos(a)) , flat * t, -r * sin(a)))); rs.append(w0 * (1 - t) + w1 * t)
    o = pts[0].copy(); return loft([R(p - o, q, col=col if i < n * .62 else tip) for i, (p, q) in enumerate(zip(pts, rs))], 4, col)


def limb(r0, r1, L, n=8, sides=6, cols=(VIOLET, ORCHID, PEARL_S), chevrons=6, seed=1):
    """an arm that points up; the pale side with its chevrons is the front (-Y), a jagged light band runs up its back"""
    g = [(r0 + (r1 - r0) * (i / n) ** .8) * (1.08 if i % 2 == 0 else .94) for i in range(n + 1)]
    p = loft([R((0, 0, L * i / n), q, q * .92, turn=60 if i % 2 else 52) for i, q in enumerate(g)], sides, cols[0], cap0=False, flat=True); p.bm.normal_update()
    p.paint(cols[2], lambda c, q: q.y < -.62).paint(cols[1], lambda c, q: q.y > .72)
    for i in range(chevrons):
        t = (i + .6) / (chevrons + .3); z = L * t; r = r0 + (r1 - r0) * t ** .8; w, h, y = r * .74, r * .86, -r * .86
        join(p, hull([(-w, y + r * .10, z + h * .5), (0, y - r * .26, z - h * .35), (w, y + r * .10, z + h * .5), (0, y - r * .24, z + h * .16), (-w, y + r * .4, z + h * .2), (w, y + r * .4, z + h * .2), (0, y + r * .2, z - h * .1)], WINE_L if i % 2 else cols[1]))
    return p


def cuff(r, k=1):
    """a pearl ruffle and a gold band around an arm that points up"""
    return join(loft([R((0, 0, -.30 * k), r * 1.02, col=PEARL_S), R((0, 0, -.12 * k), r * 1.95, col=PEARL, shape=[1.12, .80]), R((0, 0, .06 * k), r * 1.85, shape=[1.12, .80]), R((0, 0, .02 * k), r * .9)], 14, PEARL, cap0=False, cap1=False),
                loft([R((0, 0, .0), r * 1.22), R((0, 0, .12 * k), r * 1.34, turn=20), R((0, 0, .34 * k), r * 1.30, turn=20), R((0, 0, .46 * k), r * 1.1)], 7, GOLD, cap0=False, cap1=False))


def grip(r, w=.30, up=1.15, turns=1.45, n=10, cols=(VIOLET, ORCHID)):
    """the end of an arm, wound around whatever stands at its axis"""
    pts = [V((0, 0, -.25))] + [V((cos(a) * r, sin(a) * r, up * i / n)) for i in range(n + 1) for a in [-pi / 2 + i / n * turns * 2 * pi]]
    return tube(pts, [w * 1.12] + [w * (1 - .74 * i / n) for i in range(n + 1)], 4, cols[0]).paint(cols[1], lambda c, q: q.z > .45)


# ------------------------------------------------------------------ the bust
HEAD = [(0, [(0, -1.15), (.55, -1.05), (1.0, -.7), (1.25, -.1), (1.1, .6), (.6, 1.0), (0, 1.15)]),
        (.75, [(0, -1.85), (.62, -1.72), (1.3, -1.25), (1.85, -.35), (1.7, .8), (.95, 1.5), (0, 1.7)]),
        (1.75, [(0, -2.22), (.80, -2.12), (1.80, -1.62), (2.50, -.5), (2.3, 1.0), (1.25, 1.95), (0, 2.2)]),
        (2.75, [(0, -2.16), (.62, -2.10), (1.95, -1.78), (2.92, -.55), (2.6, 1.1), (1.4, 2.2), (0, 2.45)]),
        (3.95, [(0, -2.02), (.55, -2.02), (1.95, -1.72), (2.90, -.5), (2.65, 1.2), (1.45, 2.4), (0, 2.65)]),
        (5.0, [(0, -1.95), (.85, -1.92), (1.85, -1.45), (2.60, -.3), (2.5, 1.35), (1.4, 2.5), (0, 2.85)]),
        (5.7, [(0, -1.60), (.80, -1.52), (1.70, -1.05), (2.30, 0), (2.3, 1.5), (1.3, 2.6), (0, 2.95)]),
        (7.0, [(0, -2.05, .3), (1.10, -1.80), (2.55, -1.15, .2), (3.55, .3), (3.4, 2.2, .2), (1.85, 3.7), (0, 4.1, .2)]),
        (8.6, [(0, -1.45), (1.10, -1.25, .3), (2.60, -.5), (3.62, 1.0, .3), (3.4, 2.9), (1.85, 4.35, .3), (0, 4.75)]),
        (9.9, [(0, -.30, .2), (.90, -.10), (2.05, .4, .2), (2.75, 1.5), (2.55, 3.1, .2), (1.4, 4.2), (0, 4.5, .2)]),
        (10.7, [(0, .9), (.55, 1.0), (1.1, 1.3), (1.35, 2.0), (1.2, 2.8), (.65, 3.3), (0, 3.5)])]
def skin(i, k, s):
    """powder on the face, a ribbon under the hair, flames up the mantle"""
    if i < 5:
        if i == 2 and k == 2 and s: return ROUGE
        if k < 2 or (k == 2 and i in (1, 2, 3) and not (i == 3 and s)): return PEARL if i else PEARL_S
        return PLUM if i == 0 else VIOLET
    if i == 5: return WINE
    if i == 6: return ORCHID if s == (k % 2) else VIOLET
    if i == 7: return ORCHID if (k % 2 == 0 and s) else VIOLET
    return PLUM if (k + s) % 2 or i == 9 else VIOLET


EYE, CROWN, SIPHON = V((1.36, -1.28, 3.22)), V((0, 1.75, 10.35)), V((0, -2.05, 1.42))
def ball(lod=0):
    """an eye, looking to -Y, its middle at the origin: -> white, iris with the long flat pupil of an octopus"""
    n = 8 if lod else 9
    w = loft([R((0, -1.04, 0), .30, side=(1, 0, 0)) if False else R((0, -1.0, 0), .42), R((0, -.72, 0), .82, turn=20), R((0, -.2, 0), 1.06), R((0, .4, 0), .9, turn=20)], n, WHITE, cap1=False)
    i = loft([R((0, -.92, 0), .60, .56), R((0, -1.10, 0), .50, .46, turn=22), R((0, -1.16, 0), .34, .3)], 7, IRIS, cap0=False)
    return w, join(i, hull([(-.42, -1.13, .02), (.42, -1.13, .02), (-.24, -1.15, .16), (.24, -1.15, .16), (-.24, -1.15, -.13), (.24, -1.15, -.13), (-.2, -1.24, 0), (.2, -1.24, 0)], SLIT))
def lid(s, lod=0):
    """the upper lid with its long lashes, closed at 0 degrees; it turns around X at the middle of the eye"""
    rows = [(a, [(cos(rad(w)) * 1.16 * cos(rad(a)), -sin(rad(w)) * 1.16 * cos(rad(a)), 1.16 * sin(rad(a))) for w in (-6, 24, 54, 90, 126, 156, 186)]) for a in ((-6, 30, 66, 88) if not lod else (-6, 40, 86))]
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); G = [[bm.verts.new(p) for p in r] for _, r in rows]
    for i, (a, b) in enumerate(zip(G, G[1:])):
        for k in range(len(a) - 1):
            for q, c in (([a[k], a[k + 1], b[k]], 0), ([a[k + 1], b[k + 1], b[k]], 1)): f = bm.faces.new(q); f[lay] = kb._paint_id(PLUM if i == 0 and c == 0 else WINE if i == 0 else VIOLET); f.normal_update(); f.normal.dot(f.calc_center_median()) < 0 and f.normal_flip()
    p = Part(bm, None)
    if not lod:
        for k, (w, l) in enumerate(((150, .62), (128, .74), (104, .66), (76, .5))): a = rad(w if s < 0 else 180 - w); d = V((cos(a), -sin(a), -.10)); join(p, spike(d * 1.06, d * (1.16 + l) + V((0, 0, .30 + .1 * k)), .13, 4, (0, 0, -.16), 2, INK, flat=.6))
    return p
def brow(s):
    return plate([(-.80, -.10), (-.42, .20), (.10, .34), (.66, .22), (1.06, -.12), (.62, .06), (.10, .16), (-.40, .02)] if s > 0 else [(.80, -.10), (.42, .20), (-.10, .34), (-.66, .22), (-1.06, -.12), (-.62, .06), (-.10, .16), (.40, .02)], .16, .03, WINE_D)
def mouth():
    """her siphon, painted: a short trumpet that points forward and a little down"""
    return join(loft([R((0, .35, .10), .40, col=PEARL_S), R((0, -.10, 0), .34, col=PEARL), R((0, -.30, -.03), .40, .34, col=WINE_L), R((0, -.46, -.05), .60, .50, col=WINE, shape=[1.06, .92]), R((0, -.52, -.05), .40, .30, col=WINE_D), R((0, -.30, -.04), .16, col=INK)], 8, WINE, cap0=False))
def pearl_drop(k=1):
    return join(loft([R((0, 0, .10), .05), R((0, 0, -.16), .20), R((0, 0, -.40), .15)], 5, GOLD), loft([R((0, 0, -.34), .16), R((0, 0, -.72), .46, turn=20), R((0, 0, -1.14), .56), R((0, 0, -1.50), .36, turn=20), R((0, 0, -1.66), 0)], 7, PEARL)).scale(k)
def coral(at, d, l, r, seed=1, sprigs=2):
    """a branch of red coral"""
    q = random.Random(seed); at, d = V(at), V(d).normalized(); side = d.cross(V((0, 1, .2))).normalized(); b = side * q.choice((-1, 1)) * l * .12
    p = tube([at, at + d * l * .4 + b, at + d * l * .72 - b * .4, at + d * l], [r, r * .8, r * .62, r * .42], 5, CORAL); p.paint(CORAL_L, lambda c, n: (c - at).dot(d) > l * .74)
    for i in range(sprigs): t = .36 + .28 * i; o = at + d * l * t + b * (1 - i); e = (d * .8 + side * (1 if i % 2 else -1) * .9 + V((0, q.uniform(-.4, .4), 0))).normalized(); join(p, tube([o, o + e * l * .24, o + e * l * .30 + d * l * .16], [r * .62, r * .5, r * .32], 4, CORAL_L if i % 2 else CORAL))
    return p
def crown(lod=0):
    """a gold band with five points, coral growing out of it and one big pearl in front; its middle at the origin"""
    p = loft([R((0, 0, -.35), 1.62, col=GOLD_D), R((0, 0, -.20), 1.80, col=GOLD), R((0, 0, .32), 1.90), R((0, 0, .46), 2.04, col=GOLD_D), R((0, 0, .60), 1.94, col=GOLD), R((0, 0, .50), 1.5)], 10, GOLD, cap0=False, cap1=bool(lod))
    for i in range(5):
        a = rad(-90 + 72 * i); d = V((cos(a), sin(a), 0)); u = V((0, 0, 1)); k = 1.35 if i == 0 else 1
        if lod: join(p, crystal(d * 1.7 + u * .4, d * 2.35 + u * (2.0 * k), .42, 4, .4, .8, GOLD))
        else: join(p, crystal(d * 1.72 + u * .45, d * 2.30 + u * (1.75 * k), .40, 4, .35, .8, GOLD), loft([R(d * 2.32 + u * (1.70 * k), 0), R(d * 2.36 + u * (1.92 * k), .25), R(d * 2.38 + u * (2.18 * k), 0)], 5, PEARL))
        b = a + rad(36); e = V((cos(b), sin(b), 0)); join(p, coral(e * 1.62 + u * .4, e * .42 + u, (2.5, 3.1, 2.2, 3.0, 2.6)[i], .24, i + 2, 1 if lod else 2))
    return join(p, gem(.52, .62, 7, col=PEARL).aim((0, -1, .1), at=(0, -1.92, .10)))
def collar(lod=0, n=11):
    """the standing collar: a fan of pearl blades behind her head"""
    P = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1; a = t * 112; l = (5.9 if i % 2 == 0 else 4.7) * (1 - .10 * abs(t)); w = .92 if i % 2 == 0 else .74
        o = [(-w * .45, 1.7), (w * .45, 1.7), (w, l * .72), (0, l), (-w, l * .72)]; b = plate(o, .30, .08, PEARL if i % 2 == 0 else LILAC, GOLD if i % 2 == 0 else PEARL_S)
        if not lod and i % 2 == 0: join(b, plate([(0, 2.3), (w * .34, l * .62), (0, l * .80), (-w * .34, l * .62)], .10, .02, WINE).move(0, -.18, 0))
        P.append(b.rot(0, a, 0).rot(-13 - 7 * (1 - abs(t)), 0, 0).move(0, 1.35 + .35 * (i % 2), .35))
    return join(*P)
def hair(s, lod=0):
    """arms, rolled up like the curls of a wig; one side"""
    P = [spiral(1.25, 1.35, .52, .13, 8 if lod else 12, side=s).rot(0, 0, s * 14).move(s * 1.85, -.35, 5.0), spiral(.95, 1.25, .42, .11, 7 if lod else 10, ORCHID, LILAC, s).rot(0, 0, s * 22).move(s * 2.35, .05, 2.75)]
    return P[:1] if lod else P


def bust(m, at, k, lod=0, jewels=True, eyes=None):
    """puts everything above her neck into the model. Bones: head jaw lidL/R browL/R eyeL/R mantle1 mantle2 crown curlL/R earL/R (what a rig does not have goes to the head); eyes: another model for the iris"""
    at = V(at); have = {b[0] for b in _RIG[0].bones}
    def put(p, b, o=(0, 0, 0), to=None): (to or m).add(p.move(V(o)).scale(k).move(at), b if b in have else 'head')
    h = stack(HEAD[:6], skin, False, False, 0); put(h, 'head'); g = stack(HEAD[5:], lambda i, q, s: skin(i + 5, q, s), False, PLUM, 1); p = g.scale(k).move(at); m.add(p, along(m_seg('mantle1', 'mantle2'), .8 * k))
    for s in (1, -1):
        S, e = 'L' if s > 0 else 'R', V((EYE.x * s, EYE.y, EYE.z)); w, i = ball(lod); r = lambda q: q.rot(0, 0, s * 20)
        put(r(w), 'head', e); put(r(i), 'eye' + S, e, eyes); put(r(lid(s, lod)), 'lid' + S, e); put(brow(s).rot(6, 0, s * 26), 'brow' + S, (s * 1.34, -2.12, 4.78))
        for q in hair(s, lod): put(q, 'curl' + S)
        if jewels: put(pearl_drop(.95), 'ear' + S, (s * 2.45, -1.0, 1.55))
    put(mouth(), 'jaw', SIPHON); put(crown(lod).rot(12, 5, 0), 'crown', CROWN)
    if not lod: put(gem(.13, .1, 4, col=INK).aim((.3, -1, 0)), 'head', (.98, -2.10, 1.72))
def bust_bones(at, k, up='neck'):
    at = V(at); b = lambda n, u, p, d: (n, u, V(p) * k + at, V(d) * k + at); L = [b('head', up, (0, 0, .1), (0, -.1, 3.4)), b('jaw', 'head', SIPHON, SIPHON + V((0, -.6, 0))), b('mantle1', 'head', (0, .5, 5.3), (0, 1.0, 7.8)), b('mantle2', 'mantle1', (0, 1.0, 7.8), (0, 1.8, 10.3)), b('crown', 'mantle2', CROWN - V((0, 0, .3)), CROWN + V((0, 0, 1.6)))]
    for s, S in ((1, 'L'), (-1, 'R')):
        e = V((EYE.x * s, EYE.y, EYE.z)); L += [b('eye' + S, 'head', e, e + V((s * .3, -.8, 0))), b('lid' + S, 'head', e, e + V((s * .3, -.8, .3))), b('brow' + S, 'head', (s * 1.34, -2.1, 4.7), (s * 1.34, -2.1, 5.4)), b('curl' + S, 'head', (s * 1.9, -.2, 4.7), (s * 3.2, -.2, 2.6)), b('ear' + S, 'head', (s * 2.45, -1.0, 1.55), (s * 2.45, -1.0, .1))]
    return L
_RIG = []
def m_seg(*n): return _RIG[0].seg(*n)
def use(rig): _RIG[:] = [rig]; return rig


def bodice(m, at, k, bone='chest'):
    """shoulders, breast and the narrow waist, 4.2 long below the neck"""
    at = V(at); p = loft([R((0, .1, -4.4), 1.35, 1.15, col=WINE_D), R((0, .05, -3.6), 1.45, 1.2, col=WINE), R((0, -.1, -2.5), 2.05, 1.6), R((0, -.15, -1.4), 2.6, 1.75, zig=.25), R((0, .1, -.55), 2.35, 1.35, col=VIOLET), R((0, .1, .25), 1.15, 1.05, col=PEARL_S)], 10, WINE, cap0=False, cap1=False)
    join(p, plate([(-1.25, -.75), (0, -.35), (1.25, -.75), (.55, -2.6), (0, -4.5), (-.55, -2.6)], .24, .08, PEARL, GOLD).rot(-4, 0, 0).move(0, -1.78, 0), gem(.36, .4, 6, col=C('#ff4d8d', 'gem')).aim((0, -1, 0), at=(0, -2.02, -1.35)))
    for s in (1, -1): join(p, loft([R((s * 1.9, .1, -.35), .7, col=WINE_D), R((s * 2.6, .1, -.75), 1.25, col=WINE, zig=.2), R((s * 3.15, .1, -1.25), 1.05, col=WINE_L), R((s * 3.35, .1, -1.6), .5, col=GOLD)], 8, WINE, cap0=False, cap1=True))
    m.add(p.scale(k).move(at), bone)


# ------------------------------------------------------------------ form 1: she sits
NECK1, MID = V((0, 3.6, 8.2)), 4.2
def flat_front(c, a): return abs(math.atan2(c.x, MID - c.y)) < rad(a)
def gown(n=18):
    """the great dress: three flounces with pearl hems, open in front over a pearl petticoat"""
    q = lambda z, r, **k: R((0, MID, z), r, r * .96, **k)
    p = loft([q(3.9, 1.5, col=WINE_D), q(3.5, 2.5, col=WINE), q(2.55, 5.1, zig=.45), q(2.05, 5.6, col=PEARL, zig=.45), q(2.3, 4.9, col=WINE_D), q(1.1, 8.0, col=WINE_L, zig=.55), q(.45, 8.7, col=PEARL, zig=.55), q(.8, 7.9, col=PLUM), q(-.8, 11.0, col=WINE, zig=.65), q(-1.8, 11.7, col=PEARL, zig=.65), q(-1.7, 10.2, col=PLUM)], n, WINE, cap0=False, cap1=False, flat=True)
    p.bm.normal_update(); return p.paint(LILAC, lambda c, z: flat_front(c, 20) and c.z < 3.4 and z.z > .1)
def roots(m, bone, ways, over=True):
    """the thick upper ends of her arms, from under the hem over the edge of the shell"""
    for i, (w, l) in enumerate(ways):
        a = rad(w); d = V((sin(a), -cos(a), 0)); o = V((0, MID, 0)); r = 1.45 - .12 * (i % 3); side = V((cos(a), sin(a), 0)) * (1 if i % 2 else -1)
        P = [o + d * 9.0 + V((0, 0, -.2)), o + d * 11.4 + side * .8 + V((0, 0, .9)), o + d * (12.2 + l) + side * 1.6 + V((0, 0, .1)), o + d * (13.4 + l) + side * 1.4 + V((0, 0, -3.4)), o + d * (13.0 + l) + side * .4 + V((0, 0, -8.5)), o + d * (11.6 + l) + V((0, 0, -15))] if over else \
            [o + d * 9.0 + V((0, 0, 0)), o + d * 11.6 + side * .8 + V((0, 0, .9)), o + d * (14.0 + l) + side * 2.6 + V((0, 0, .7)), o + d * (15.4 + l) + side * 5.0 + V((0, 0, .6)), o + d * (13.9 + l) + side * 6.6 + V((0, 0, .5)), o + d * (12.9 + l) + side * 5.6 + V((0, 0, .45))]
        g = [r * 1.05, r * 1.1, r, r * .9, r * .78, r * .66] if over else [r, r * 1.05, r * .92, r * .72, r * .48, r * .2]
        p = tube(P, g, 6, VIOLET); p.bm.normal_update(); p.paint(ORCHID, lambda c, q: q.z > .74).paint(PEARL_S, lambda c, q: (q.dot(d) < -.3 if over else q.z < -.4)); m.add(p, bone)

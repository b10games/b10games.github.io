"""BIG CROAK, the Puffcap Toad: a hill of a toad with a wide mouth, heavy eyelids and a whole village of mushrooms on his back (one of them has a door).
Bones: `mass` carries the trunk and is squashed and stretched, head, jaw, belly and mushrooms sit on it; arms and legs hang on `body`, so that hands and feet can stay where they are (IK).
The tongue (tg0..tg7, loose children of the jaw) lies in the mouth; js/game/bosses/bigcroak.js lays it along a curve when it shoots out, and moves lids, pupils and the swollen belly.
The second file, b_bigcroak_things, holds what stands on the ground: puffball, groundleaf (under it), seed (what he spits) and the cottage."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SK, SK_L, SK_D, SK_K = C('#2f9a84', 'satin'), C('#57c79a', 'satin'), C('#1f7078', 'satin'), '#17475e'
LIP, CREAM, CREAM_D, PALE, PEACH = C('#a9efc2', 'satin'), '#fff0d6', '#efcf9f', C('#ffdca6', 'satin'), C('#ffb08e', 'satin')
CO, CO_L, CO_D, VI, VI_L, VI_D = C('#ff7f6a', 'satin'), '#ffb08a', '#cf4a55', C('#8f63d8', 'satin'), '#c9adfa', '#573a9a'
AMB, WINE, WINE_D, TG, TG_L = C('#e39a2a', 'soft'), '#7a1f45', '#451029', C('#ff6f8d', 'satin'), C('#ffa3b4', 'satin')
LEAF, LEAF_L = '#8fc94a', '#c4e86a'
WOOD1, WOOD2, WARM, MINT, BONEC = '#a8744a', '#5a4038', C('#ffd27a', 'glow'), C('#9dffcf', 'glow'), '#fff6df'
T = (0, 0, 0)

# ------------------------------------------------------------------ skeleton
EYE, SHO, ELB, WRI, HIP, KNE, ANK = (1.64, -1.02, 3.42), (2.02, -.50, 1.72), (3.04, -1.10, 1.20), (2.20, -2.18, .46), (1.75, 1.25, 1.05), (3.02, .02, 1.98), (2.86, 1.42, .44)
HOUSE, CAPA, CAPB, CAPC, CAPD = (-.82, 1.10, 3.34), (1.06, 1.22, 3.24), (.10, 2.10, 2.80), (2.05, 1.12, 2.62), (-2.16, 1.12, 2.56)
def mz(y, d=0): return 1.46 - .29 * (y - .1) + d        # the plane of the mouth: low at the corners, high in front


TG0, TGD = V((0, -.30, mz(-.30, -.13))), V((0, -.255, .074))
B = [('root', None, T, (0, 0, .5)), ('body', 'root', (0, .5, .3), (0, .5, 1.3)), ('mass', 'body', (0, .5, .02), (0, .5, 1.6)), ('belly', 'mass', (0, -.1, .95), (0, -1.6, .95)), ('head', 'mass', (0, .55, 1.55), (0, -1.6, 2.4)), ('jaw', 'mass', (0, .55, 1.32), (0, -1.6, 1.5)), ('sac', 'jaw', (0, -1.05, 1.18), (0, -1.95, .72)),
     ('house', 'mass', HOUSE, (HOUSE[0] - .22, HOUSE[1] + .04, 4.6)), ('chim', 'house', (HOUSE[0] + .55, HOUSE[1] + .16, 5.18), (HOUSE[0] + .55, HOUSE[1] + .16, 5.6)), ('capA', 'mass', CAPA, (1.18, 1.3, 4.3)), ('capB', 'mass', CAPB, (.14, 2.38, 3.9)), ('capC', 'mass', CAPC, (2.33, 1.2, 3.5)), ('capD', 'mass', CAPD, (-2.44, 1.2, 3.3))]
B += [(f'tg{i}', 'jaw', TG0 + TGD * i, TG0 + TGD * (i + 1)) for i in range(8)]
for s, k in (('L', 1), ('R', -1)):
    f = lambda p: (p[0] * k, p[1], p[2])
    B += [('eye' + s, 'head', f(EYE), f((EYE[0], EYE[1], 4.1))), ('lid' + s, 'eye' + s, f(EYE), f((1.8, -1.9, 3.5))), ('pup' + s, 'eye' + s, f(EYE), f((1.8, -1.9, 3.4))),
          ('arm' + s, 'body', f(SHO), f(ELB)), ('fore' + s, 'arm' + s, f(ELB), f(WRI)), ('hand' + s, 'fore' + s, f(WRI), f((2.0, -2.9, .12))),
          ('thigh' + s, 'body', f(HIP), f(KNE)), ('shin' + s, 'thigh' + s, f(KNE), f(ANK)), ('foot' + s, 'shin' + s, f(ANK), f((3.0, -.5, .1)))]
SOFT = {'house': (2.1, .22, 0, 16), 'capA': (1.7, .17, 0, 24), 'capB': (1.85, .17, 0, 24), 'capC': (2.4, .16, 0, 26), 'capD': (2.3, .16, 0, 26)}
rig = Puppet(B, 'bigcroak_rig', soft=SOFT)

# ------------------------------------------------------------------ building blocks
def shell(rings, col, seed=1, jit=.05):
    """a convex chunk through rings of points: (z, y of the middle, half width, half depth, points, turn, 2 round .. 4 boxy)"""
    r = random.Random(seed); p = []
    for z, cy, rx, ry, n, turn, sq in rings:
        for i in range(n): a = 2 * pi * (i + turn) / n; c, s, e = cos(a), sin(a), 2 / sq; p.append((math.copysign(abs(c) ** e, c) * rx + r.uniform(-jit, jit), cy + math.copysign(abs(s) ** e, s) * ry + r.uniform(-jit, jit), z + r.uniform(-jit, jit) * .7))
    q = hull(p, col); q.bm.normal_update(); return q


def sym(pts, col): q = hull([w for x, y, z in pts for w in ((x, y, z), (-x, y, z))], col); q.bm.normal_update(); return q


class Skin:
    """finds points on a part from outside"""
    def __init__(self, *parts): self.t = [BVHTree.FromBMesh(p.bm) for p in parts]
    def hit(self, mid, d):
        d = V(d).normalized(); best = None
        for t in self.t:
            h = t.ray_cast(V(mid) + d * 9, -d)
            if h[0] and (best is None or h[3] < best[2]): best = (h[0], h[1], h[3])
        return best[0], best[1]


def scute(at, n, w, h, col, edge, seed=1, t=.09, roll=0, k=6):
    """a flat, irregular plate that lies on the skin"""
    r = random.Random(seed); o = []
    for i in range(k): a = 2 * pi * (i + r.uniform(-.22, .22)) / k; o.append((cos(a) * w * r.uniform(.82, 1.08), sin(a) * h * r.uniform(.82, 1.08)))
    q = hull([(x, y, -.10) for x, y in o] + [(x, y, 0) for x, y in o] + [(x * .74, y * .74, t) for x, y in o], edge); q.bm.normal_update(); q.paint(col, lambda c, m: m.z > .9); drop(q, lambda c, m: m.z < -.5)
    return q.rot(0, 0, roll).aim(n, 0, V(at))


def star(k, dent, turn=0): return lambda a: 1 - dent * (.5 + .5 * cos(k * a + turn))


def shroom(h, r, cols, lean=(0, 0), tiers=1, seed=1, glow=None, n=10, stem=.30, tall=.62):
    """a mushroom that grows out of the origin: stem with a skirt, gills, one or more caps one above the other. cols = cap, band at the rim, dark top, stem"""
    q = random.Random(seed); cap, band, top, st = cols; lx, ly = lean; at = lambda z: (lx * max(0, z / h) ** 1.6, ly * max(0, z / h) ** 1.6, z); out = []
    out.append(loft([R(at(-.25), r * stem * 1.35), R(at(h * .22), r * stem * 1.0, turn=9), R(at(h * .55), r * stem * .80, turn=20), R(at(h), r * stem * .95)], 6, st, flat=True, jit=.015, seed=seed))
    out.append(loft([R(at(h * .60), r * stem * .84), R(at(h * .50), r * stem * 1.75, zig=.05), R(at(h * .58), r * stem * .8)], 8, st, flat=True, seed=seed + 1))
    z, k = h, 1.
    for i in range(tiers):
        p = V(at(z)) if i == 0 else p + V((lx * .26, ly * .26, r * k * tall * .62)); k = 1. if i == 0 else k * .62; w = q.uniform(0, 30); s = r * k; e = 1 + .05 * q.uniform(-1, 1)
        gill = loft([R(p + V((0, 0, -.02 * s)), s * .30), R(p + V((0, 0, -.12 * s)), s * .92, shape=[1, .86], turn=w), R(p + V((0, 0, .06 * s)), s * .95, turn=w)], n * 2, glow or CREAM_D, flat=True); out.append(gill)
        out.append(loft([R(p + V((0, 0, -.14 * s)), s * 1.0 * e, s, col=band, turn=w), R(p + V((0, 0, .04 * s)), s * 1.05 * e, s * 1.04, col=band, turn=w), R(p + V((lx * .06, ly * .06, .22 * s)), s * .90, s * .92, col=cap, zig=.075 * s, turn=w + 4), R(p + V((lx * .14, ly * .14, tall * .74 * s)), s * .56, s * .55, col=top if i == tiers - 1 else cap, zig=.03 * s, turn=w + 12), R(p + V((lx * .24, ly * .24, tall * s)), s * .20, s * .2, turn=w + 20)], n, cap, flat=True, jit=.02 * s, seed=seed + i))
    return join(*out)


def tuft(at, n, h, seed=1, cols=(LEAF, LEAF_L), lean=.55):
    """a few blades of grass"""
    r = random.Random(seed); out = []; at = V(at)
    for i in range(n): a = 2 * pi * (i + r.uniform(-.3, .3)) / n; d = V((cos(a), sin(a), 0)); k = h * r.uniform(.7, 1.15); out.append(spike(at + d * .05 - V((0, 0, .08)), at + d * k * lean + V((0, 0, k)), h * .20, 3, d * -.06 * h, 2, cols[i % len(cols)]))
    return join(*out)


m = Model('bigcroak')
# ------------------------------------------------------------------ the trunk
trunk = shell([(.0, .55, 1.85, 1.55, 7, 0, 2.3), (.55, .62, 2.66, 2.08, 9, .3, 2.5), (1.35, 1.02, 2.70, 1.84, 9, .05, 2.3), (2.15, 1.08, 2.32, 1.68, 8, .5, 2.3), (2.90, 1.05, 1.70, 1.46, 7, .2, 2.2), (3.36, 1.18, .85, .75, 5, 0, 2)], SK, 4, .07)
trunk.zigzag((0, .85, 2.10), (0, .16, 1), 2.4, .30, 8, above=SK_D, turn=.2)
for d, o in (((1, .25, .0), [(-.75, .42), (-.30, .18), (.05, .46), (.40, .12), (.95, .30), (.55, -.12), (.70, -.50), (.15, -.22), (-.25, -.52), (-.40, -.10)]), ((-1, .25, .0), [(-.95, .30), (-.40, .12), (-.05, .46), (.30, .18), (.75, .42), (.40, -.10), (.25, -.52), (-.15, -.22), (-.70, -.50), (-.55, -.12)]), ((.55, 1, -.05), [(-.5, .5), (0, .2), (.5, .45), (.35, 0), (.6, -.45), (.05, -.2), (-.45, -.5), (-.3, 0)]), ((-.6, 1, -.1), [(-.55, .4), (-.1, .22), (.35, .5), (.32, .02), (.5, -.4), (0, -.22), (-.5, -.45), (-.32, -.02)])):
    d = V(d); trunk.patch(V((0, .6, 1.25)) + V((d.x * 2.5, d.y * 1.6, d.z)), d, o, SK_D, depth=1.2)
trunk.paint(WINE_D, lambda c, n: c.y < .1 and .95 < c.z < 2.9 and n.y < -.35); m.add(clean(trunk), 'mass')
belly = shell([(.0, -.40, 1.75, 1.35, 8, .5, 2.4), (.45, -.50, 2.24, 1.90, 9, 0, 2.4), (.88, -.42, 2.10, 1.66, 9, .5, 2.3), (1.12, -.2, 1.50, 1.10, 7, .2, 2.2)], CREAM, 9, .06)
belly.zigzag((0, -1.10, .80), (0, -1, 0), 1.85, .24, 8, below=SK, turn=.1); belly.patch((0, -2.36, .50), (0, -1, .1), [(-.09, -.16), (0, -.05), (.10, -.15), (.05, 0), (.13, .13), (0, .06), (-.12, .15), (-.05, 0)], CREAM_D, depth=.7); belly.paint(WINE_D, lambda c, n: n.z > .5 and c.z > .85); m.add(clean(belly), 'belly')

# ------------------------------------------------------------------ the head: a big blunt wedge, thick lips all around, an open mouth inside
def on(pts, d=0): return [(x, y, mz(y, d)) for x, y in pts]


OUT = [(2.52, .62), (2.68, -.45), (2.36, -1.40), (1.58, -2.24), (.62, -2.64), (0, -2.70)]
head = sym(on(OUT, .03) + [(2.62, -.45, 2.28), (2.30, -1.36, 2.62), (1.50, -2.14, 2.86), (.58, -2.44, 2.92), (0, -2.46, 2.92), (2.30, .55, 2.55), (1.70, -1.45, 3.12), (.66, -1.78, 3.16), (0, -1.82, 3.12), (2.10, -.2, 3.05), (.9, -.3, 3.36), (1.0, .95, 3.30), (0, .6, 3.40)], SK)
head.inset(lambda c, n: n.z < -.8 and abs(c.x) < .5, .36, -.50, WINE)
head.patch((0, -2.0, 2.98), (0, -.62, .78), [(-1.05, -.16), (-.66, -.40), (-.34, -.14), (0, -.44), (.34, -.14), (.66, -.40), (1.05, -.16), (.74, .24), (.40, .12), (0, .62), (-.40, .12), (-.74, .24)], SK_L, depth=.9); m.add(clean(head), 'head')
RIM = [(2.60, .42), (2.78, -.45), (2.44, -1.45), (1.64, -2.33), (.66, -2.75), (0, -2.80)]
def lips(rs, col, k, d): p = on(RIM, d); p += [(-x, y, z) for x, y, z in p[-2::-1]]; rs = rs + rs[-2::-1]; return loft([R(q, r * k, r) for q, r in zip(p, rs)], 5, col, side=(0, 0, 1), jit=.012)
m.add(lips([.06, .22, .24, .21, .20, .15], LIP, 1.0, .13), 'head')
m.both(hull([(2.62, .30, 1.30), (2.84, -.10, 1.52), (2.92, -.45, 1.92), (2.78, -.75, 1.98), (2.80, -.70, 1.52), (2.52, .55, 1.66), (2.50, .10, 1.24), (2.88, -.35, 1.48)], SK_L), 'head')          # the corners of the mouth, a bit sulky
m.both(hull([(.30, -2.50, 2.98), (.62, -2.44, 2.96), (.66, -2.18, 3.10), (.36, -2.22, 3.14), (.46, -2.56, 3.06), (.46, -2.0, 3.06)], SK_K), 'head')
# the lower jaw: a big pale chin, hollow, with one crooked tooth
jaw = sym(on([(2.42, .55), (2.60, -.45), (2.28, -1.36), (1.52, -2.18), (.58, -2.56), (0, -2.62)], -.03) + [(2.10, .4, .72), (2.20, -.55, .74), (1.82, -1.45, .92), (1.10, -2.10, 1.20), (.40, -2.36, 1.30), (0, -2.38, 1.30), (0, -.4, .50), (1.2, -.4, .52)], CREAM)
jaw.inset(lambda c, n: n.z > .8 and abs(c.x) < .5, .38, -.52, WINE); jaw.paint(CREAM, lambda c, n: n.z < -.2)
jaw.zigzag((0, -1.0, 1.50), (0, .275, .96), 2.4, .13, 10, above=SK_L, where=lambda c: math.hypot(c.x / 2.3, (c.y + .2) / 2.2) > .78); m.add(clean(jaw), 'jaw')
m.add(lips([.05, .15, .17, .16, .15, .15], SK_L, 1.0, -.13), 'jaw')
y = -2.30; m.add(hull([(1.16, y, mz(y) - .1), (1.50, y + .14, mz(y) - .1), (1.20, y + .2, mz(y) - .1), (1.18, y - .16, mz(y) + .30), (1.46, y - .02, mz(y) + .42), (1.30, y + .10, mz(y) + .36), (1.52, y - .06, mz(y)), (1.24, y - .16, mz(y))], BONEC), 'jaw')
m.add(shell([(.42, -1.72, .70, .42, 6, 0, 2), (.66, -1.80, 1.22, .62, 8, .5, 2.2), (.98, -1.72, 1.36, .70, 8, 0, 2.2), (1.30, -1.45, 1.10, .60, 7, .5, 2)], PALE, 6, .04).zigzag((0, -1.75, .84), (0, 0, 1), 1.4, .07, 9, below=PEACH), 'sac')

# the tongue: thick and flat, its tip is a paddle
def tgw(co): u = max(0, min(7, (TG0.y - co.y) / -TGD.y)); i = min(6, int(u)); k = u - i; return {f'tg{i}': 1 - k, f'tg{i + 1}': k}
m.add(loft([R(TG0 + TGD * u, h, w, col=c) for u, w, h, c in ((0, .36, .13, TG), (1, .34, .13, TG), (2, .32, .12, TG), (3, .31, .12, TG), (4, .31, .12, TG), (5, .33, .12, TG), (6, .42, .15, TG_L), (7, .56, .18, TG_L), (8, .42, .15, TG_L), (8.3, .12, .05, TG_L))], 8, TG, side=(0, 0, 1)), tgw)

# ------------------------------------------------------------------ eyes: heavy lids over amber
def ball(c, r, n, col, seed): return shell([(c[2] + r * u, c[1], r * math.sqrt(max(.02, 1 - u * u)), r * math.sqrt(max(.02, 1 - u * u)), n if abs(u) < .9 else 5, .5 * (i % 2), 2) for i, u in enumerate((-.98, -.72, -.25, .25, .72, .98))], col, seed, .0).move(c[0], 0, 0)
ex, ey, ez = EYE
m.both(shell([(ez - 1.0, ey + .15, 1.12, 1.15, 7, 0, 2.2), (ez - .62, ey + .10, 1.02, 1.04, 7, .5, 2.1), (ez - .34, ey + .14, .84, .84, 7, 0, 2)], SK, 12, .04).move(ex - .04, 0, 0), 'eyeL')
m.both(ball(EYE, .80, 9, AMB, 3), 'eyeL')
look = V((.24, -1, .0)).normalized()
def on_eye(x0, x1, zs, R, col):
    """a piece of the pupil that lies on the ball: from x0 to x1, zs = (low, high) at both ends"""
    p = tile([(x0, zs[0]), (x1, zs[2]), (x1, zs[3]), (x0, zs[1])], .06, .015, col); p.map(lambda v: V((v.x, -math.sqrt(R * R - v.x * v.x - v.z * v.z) + (.05 if v.y > .02 else 0), v.z))); m.both(p.rot(0, 0, math.degrees(math.atan2(look.x, -look.y))).move(V(EYE)), 'pupL')
on_eye(-.46, -.20, (-.05, .06, -.24, .20), .83, INK); on_eye(-.20, .20, (-.24, .20, -.24, .20), .83, INK); on_eye(.20, .46, (-.24, .20, -.05, .06), .83, INK); on_eye(-.24, -.06, (.0, .09, -.02, .10), .855, C('#fff6d8', 'soft'))
TILT = 9; lid = ball(EYE, .95, 9, SK_D, 5); lid.cut(EYE, (0, -sin(rad(TILT)), -cos(rad(TILT))), keep='neg'); lid.bm.normal_update(); lid.paint(SK_K, lambda c, n: n.z < -.5); m.both(lid, 'lidL')
m.both(loft([R((ex + sin(a) * .96, ey - cos(a) * .96 * cos(rad(TILT)), ez + cos(a) * .96 * sin(rad(TILT)) + .04), k * .8, k) for a, k in ((rad(d), q) for d, q in ((-112, .05), (-76, .14), (-30, .20), (18, .21), (62, .17), (108, .05)))], 5, LIP, side=(0, 0, 1)), 'lidL')

# ------------------------------------------------------------------ arms and hands
def limb(path, rs, n, col, seed, squash=1, jit=.05): return loft([R(p, r, r * squash, turn=11 * i) for i, (p, r) in enumerate(zip(path, rs))], n, col, jit=jit, seed=seed)
arm = limb([(1.66, -.20, 1.95), (2.14, -.56, 1.74), (2.72, -.92, 1.42), (3.10, -1.14, 1.16)], [.56, .74, .66, .34], 6, SK, 3); arm.zigzag((2.36, -.70, 1.62), (.80, -.48, -.42), .72, .15, 5, above=SK_D); arm.paint(WINE_D, lambda c, n: c.x < 2.0 and n.x < .15 and c.z > 1.45); m.both(clean(arm), 'armL')
fore = limb([(3.16, -.98, 1.34), (2.94, -1.36, 1.02), (2.54, -1.80, .70), (2.20, -2.18, .44), (2.12, -2.28, .36)], [.30, .54, .50, .42, .2], 6, SK_D, 5); fore.zigzag((2.62, -1.72, .76), (-.62, -.66, -.46), .52, .15, 5, above=SK_L); m.both(clean(fore), 'foreL')
m.both(hull([(1.62, -2.10, .04), (2.62, -2.02, .04), (2.76, -2.56, .02), (2.20, -2.90, .02), (1.58, -2.72, .02), (1.88, -2.02, .60), (2.42, -1.98, .58), (2.56, -2.44, .44), (1.80, -2.56, .46)], SK_L), 'handL')
def digit(b, a, L, w, h, bone):
    """a thick finger or toe with a broad pale tip"""
    d = V((sin(rad(a)), -cos(rad(a)), 0)); x = V((-d.y, d.x, 0)); e = b + d * L; pt = lambda q, sx, dy, z: q + x * sx * w + d * dy + V((0, 0, z))
    m.both(hull([pt(b, s, 0, z) for s in (-1, 1) for z in (.02 - b.z, h * .9)] + [pt(b.lerp(e, .62), s * .74, 0, z) for s in (-1, 1) for z in (.02 - b.z, h * .62)] + [pt(e, s * .9, 0, z) for s in (-1, 1) for z in (.02 - b.z, h * .55)] + [pt(b.lerp(e, .5), 0, 0, h * 1.0), pt(b, 0, 0, h * 1.25)], SK_L), bone)
    m.both(hull([pt(e, s, dy, z - b.z) for s, dy, z in ((-1.12, -.10, .01), (1.12, -.10, .01), (-1.3, .20, .01), (1.3, .20, .01), (-.7, .46, .01), (.7, .46, .01), (-1.0, .0, .28), (1.0, .0, .28), (-.55, .28, .20), (.55, .28, .20))], CREAM), bone); return e


for a, L, w in ((-64, .62, .22), (-26, .80, .25), (12, .80, .25), (52, .62, .22)): digit(V((2.16, -2.50, .16)) + V((sin(rad(a)), -cos(rad(a)), 0)) * .22, a, L, w, .20, 'handL')

# ------------------------------------------------------------------ legs: folded, the knees high at his sides
th = limb([(1.20, 1.75, .80), (1.85, 1.22, 1.16), (2.46, .62, 1.58), (2.92, .16, 1.92), (3.06, -.06, 2.02)], [.60, 1.05, 1.0, .64, .28], 7, SK, 7, jit=.07); th.zigzag((2.52, .56, 1.62), (.62, -.66, .42), .95, .20, 6, above=SK_L); m.both(clean(th), 'thighL')
sh = limb([(3.02, -.02, 1.90), (3.14, .40, 1.36), (3.02, 1.00, .80), (2.86, 1.42, .44), (2.84, 1.54, .36)], [.32, .56, .48, .40, .2], 6, SK_D, 8); m.both(sh, 'shinL')
m.both(hull([(2.46, 1.74, .04), (3.20, 1.72, .04), (2.54, 1.1, .66), (3.14, 1.1, .64), (2.30, .30, .02), (3.50, .36, .02), (2.44, .36, .36), (3.30, .40, .34), (2.82, 1.80, .32)], SK), 'footL')
FT = V((2.90, .52, .14)); tips = [digit(FT + V((sin(rad(a)), -cos(rad(a)), 0)) * .22, a, L, w, .17, 'footL') for a, L, w in ((-26, .86, .22), (-2, 1.08, .24), (20, 1.02, .24), (44, .78, .21))]
for p, q in zip(tips, tips[1:]): c = V((FT.x, FT.y, .10)); a, b = c.lerp(p, .72), c.lerp(q, .72); mid = c.lerp((p + q) / 2, .56); m.both(hull([w + V((0, 0, z)) for w in (c, a, b, mid) for z in (0, .06)], SK_D), 'footL')

# ------------------------------------------------------------------ flat stones of skin along his back, on the brows and the knees
tr, hd, ts = Skin(trunk), Skin(head), Skin(th)
for i, (d, w, h, r) in enumerate((((.95, .15, .75), .62, .44, 20), ((-1, .3, .72), .66, .46, -10), ((1, .85, .42), .60, .44, -20), ((-.75, 1, .50), .64, .44, 10), ((.35, 1, .55), .56, .42, 0), ((-.2, 1, .12), .62, .44, 12), ((.75, 1, -.02), .50, .36, 30))):
    p, n = tr.hit((0, .7, 1.7), d); m.add(scute(p, n, w, h, SK_L, SK, i + 3, .13, r, 5 + i % 2), 'mass')
for i, (x, y, w, h, r) in enumerate(((.46, -.95, .36, .26, 10), (-.40, -.45, .42, .30, -14), (2.30, -.85, .30, .22, 0), (-2.28, -1.0, .32, .24, 20))): p, n = hd.hit((x, y, 1.9), (.55 * (x > 1.2) - .55 * (x < -1.2), -.1, 1)); m.add(scute(p, n, w, h, SK_L if x < 0 else SK_D, SK, i + 30, .10, r, 5), 'head')
for i, (d, w) in enumerate((((.9, .3, .55), .44), ((.75, 1, .2), .36))): p, n = ts.hit((2.3, .75, 1.35), d); m.both(scute(p, n, w, w * .72, SK_L, SK_D, i + 50, .10, i * 25, 5), 'thighL')

# ------------------------------------------------------------------ the village on his back
CC, VC = (CO, CO_L, CO_D, CREAM), (VI, VI_L, VI_D, CREAM)
m.add(shroom(1.02, 1.18, CC, (.16, .10), 2, 2, tall=.60).move(CAPA), 'capA'); m.add(shroom(.92, .98, VC, (.06, .34), 2, 5, MINT, tall=.66).move(CAPB), 'capB')
m.add(shroom(.62, .58, VC, (.22, .05), 1, 7, MINT, 8).move(CAPC), 'capC'); m.add(shroom(.58, .62, CC, (-.24, .02), 1, 9, None, 8).move(CAPD), 'capD')
m.add(shroom(.36, .32, CC, (-.10, -.04), 1, 11, None, 8).move(CAPD[0] + .42, CAPD[1] - .62, CAPD[2] + .20), 'mass'); m.add(shroom(.30, .26, VC, (.08, .0), 1, 13, None, 8).move(CAPA[0] + .10, CAPA[1] - .98, CAPA[2] + .02), 'mass')


def cottage(full=True):
    """a mushroom with a door: crooked walls, a warm window, a chimney, a hat that is too big. It stands on the origin and looks to -Y"""
    lx = lambda z: -.13 * z * z; p = [loft([R((0, 0, -.35), .74), R((lx(.1), 0, .10), .66, turn=8), R((lx(.62), 0, .62), .55, turn=16), R((lx(1.15), 0, 1.15), .60, turn=20)], 7, CREAM, flat=True, jit=.02, seed=3)]
    p.append(loft([R((lx(.05), 0, .02), .70, turn=8), R((lx(.18), 0, .20), .72, turn=11), R((lx(.24), 0, .28), .60, turn=11)], 7, WOOD2, flat=True))
    door = [(-.21, 0), (.21, 0), (.23, .42), (.13, .62), (-.02, .68), (-.17, .60), (-.24, .40)]; p += [plate([(x * 1.32, z * 1.13 - .02) for x, z in door], .12, .03, WOOD2).move(.10, -.60, .10), plate(door, .10, .025, WOOD1, '#c98a55').move(.10, -.66, .12), hull([(.02, -.74, .36), (.07, -.74, .36), (.045, -.79, .40), (.045, -.74, .42)], C('#ffc83d', 'gold')).move(-.02, 0, .04)]
    win = [(-.17, -.15), (.15, -.18), (.18, .15), (-.02, .23), (-.19, .14)]; q = join(plate([(x * 1.4, z * 1.4) for x, z in win], .09, .025, WOOD2), tile(win, 0, 0, WARM).move(0, -.055, 0), box((.045, .05, .40), (0, -.06, .01), .012, col=WOOD2), box((.36, .05, .045), (0, -.06, .0), .012, col=WOOD2)); p.append(q.rot(-4, 6, -58).move(-.60, -.38, .72)); q = join(plate([(x * 1.3, z * 1.3) for x, z in win], .09, .025, WOOD2), tile(win, 0, 0, WARM).move(0, -.055, 0), box((.045, .05, .38), (0, -.06, .01), .012, col=WOOD2)).scale(.72); p.append(q.rot(0, -6, 62).move(.50, -.22, .80))
    H = V((lx(1.12), 0, 1.12)); p.append(loft([R(H + V((0, 0, -.02)), .34), R(H + V((0, 0, -.16)), 1.0, shape=[1, .88]), R(H + V((0, 0, 0)), 1.02)], 20, CREAM_D, flat=True))
    p.append(loft([R(H + V((.0, 0, -.20)), 1.10, 1.06, col=CO_L), R(H + V((0, 0, -.02)), 1.15, 1.10, col=CO_L), R(H + V((-.02, 0, .20)), .96, .94, col=CO, zig=.08), R(H + V((-.05, .02, .58)), .62, .60, col=CREAM, zig=.05, turn=10), R(H + V((-.06, .02, .70)), .55, .53, col=CO, zig=.05, turn=10), R(H + V((-.06, .04, 1.05)), .31, .30, col=CO_D, turn=24), R(H + V((.10, .06, 1.38)), .15, .15, turn=34), R(H + V((.34, .06, 1.50)), .0)], 10, CO, flat=False, jit=.02, seed=8, side=(1, 0, 0)))
    c = V((.52, .16, 1.52)); p += [box((.25, .25, .56), c, .03, (.92, .92), .015, 4, WOOD2).rot(0, 7, 0, c), box((.36, .36, .10), c + V((.03, 0, .30)), .025, (1, 1), .012, 5, WOOD1).rot(0, 7, 0, c)]
    return join(*p)


m.add(cottage().move(HOUSE), 'house')
for i, (x, y, z, w) in enumerate(((-.70, .22, 3.44, .32), (-.62, -.12, 3.38, .29), (-.70, -.46, 3.34, .26))): m.add(box((w * 1.7, .26, .16), (x, y, z), .035, (.94, .9), .02, i + 3, '#cdb48e' if i % 2 else '#e3cda6').rot(6, 0, 8 - 9 * i, (x, y, z)), 'mass')     # his stairs
for i, (c, x, y, z, n, h) in enumerate(((HOUSE, .62, -.55, .0, 4, .42), (HOUSE, -.72, -.10, -.12, 5, .40), (CAPA, .55, -.30, -.05, 5, .46), (CAPA, -.50, -.05, .0, 4, .38), (CAPB, .45, .30, -.10, 5, .44), (CAPB, -.50, .10, .0, 5, .40), (CAPC, .20, -.35, -.10, 4, .38), (CAPD, -.10, -.38, -.05, 5, .40), (CAPD, .35, .35, .10, 4, .36))): m.add(tuft(V(c) + V((x, y, z)), n, h, i + 2), 'mass')
m.build(ao=.60, ground=True, light=.08, reach=1.7); rig.bind(m.obj)

# ------------------------------------------------------------------ poses
def D(l=None, r=None, sq=None, m=None, hd=None, jaw=None, sac=None, bel=None, lid=None, pup=None, eye=None, **o):
    """l r = body; sq = height of the trunk (it gets wider when it gets lower); m = lean of the trunk; hd > 0 nose down, jaw > 0 open; lid = (left, right), 60 shut, 0 half, -45 wide awake; pup = (to the left, down)"""
    d = {}
    if l is not None or r is not None: d['body'] = {k: v for k, v in (('l', l), ('r', r)) if v is not None}
    if sq is not None: d['mass'] = {'s': sq if isinstance(sq, tuple) else (sq ** -.5, sq, sq ** -.5)}
    if m is not None: d.setdefault('mass', {})['r'] = m
    if hd is not None: d['head'] = hd if isinstance(hd, tuple) else (hd, 0, 0)
    if jaw is not None: d['jaw'] = (jaw, 0, 0)
    if sac is not None: d['sac'] = {'s': sac}
    if bel is not None: d['belly'] = {'s': bel}
    if lid is not None: d['lidL'], d['lidR'] = (lid[0], 0, 0), (lid[1], 0, 0)
    if pup is not None: d['pupL'] = d['pupR'] = (pup[1], 0, pup[0])
    if eye is not None: d['eyeL'] = d['eyeR'] = {'s': eye}
    return {**d, **o}


def lick(*pts):
    """lays the tongue along a curve (model axes, jaw closed)"""
    q = [V(p) for p in (TG0, *pts)]; q = [q[0] * 2 - q[1]] + q + [q[-1] * 2 - q[-2]]; c = []
    for i in range(1, len(q) - 2):
        for k in range(8): u = k / 8; a, b, e, f = q[i - 1:i + 3]; c.append((b * 2 + (e - a) * u + (a * 2 - b * 5 + e * 4 - f) * u * u + (b * 3 - a - e * 3 + f) * u ** 3) / 2)
    c.append(q[-2]); L = [0]
    for u, w in zip(c, c[1:]): L.append(L[-1] + (w - u).length)
    def at(x):
        i = max(j for j in range(len(L) - 1) if L[j] <= x + 1e-6); k = (x - L[i]) / (L[i + 1] - L[i]); return c[i].lerp(c[i + 1], k)
    out = {}; h = L[-1] / 7.6
    for i in range(8): o = at(h * i); d = at(min(L[-1], h * i + h * .6)) - at(max(0, h * i - h * .3)); e = TGD.rotation_difference(d).to_euler('XYZ'); out[f'tg{i}'] = {'l': tuple(o - TG0 - TGD * i), 'r': tuple(math.degrees(w) for w in e)}
    return out


IN = {f'tg{i}': {'l': T, 'r': T} for i in range(8)}                                                                # the tongue in his mouth
HANG = lick((.25, -1.6, 2.02), (.5, -2.72, 2.56), (.62, -3.22, 2.36), (.70, -3.42, 1.75), (.72, -3.36, 1.10))       # out of the corner of his mouth
SLURP = lick((.2, -1.6, 2.06), (.55, -2.80, 2.50), (.95, -3.05, 2.95), (.9, -2.75, 3.35))                             # licks his lip
LAZY = (16, 3); AWAKE = (-34, -38); WIDE = (-62, -62); SHUT = (62, 62)
ST = D(l=T, r=T, sq=1, m=T, hd=0, jaw=0, sac=.72, bel=1, lid=LAZY, pup=(0, 0), eye=1, **IN, house={'s': 1}, capA={'s': 1}, capB={'s': 1}, capC={'s': 1}, capD={'s': 1})
GND = {k: still for k in ('handL', 'handR', 'footL', 'footR')}
FREE = (0, 0, 0, 0, 0, 0, 0)
def A(name, dur, keys, feet=None, loop=False, end=True, first=None, **k): rig.act(name, dur, [(0, {**ST, **(first or {})})] + keys + ([(dur, ST)] if end and not loop else []), loop=loop, feet={**GND, **(feet or {})}, **k)
def both(k, keys, x=1):
    """the same way for left and right (x mirrored)"""
    return {k + 'L': path(keys), k + 'R': path([(q[0], (-q[1][0], q[1][1], q[1][2]) + tuple(v * (-1 if i in (1, 2) else 1) for i, v in enumerate(q[1][3:6])) + tuple(q[1][6:]), *q[2:]) for q in keys])}


if __name__ == '__main__':
    # ---- everyday life
    A('idle', 3.6, [(t, D(sac=.72 + .16 * (i % 2))) for i, t in enumerate([.0, .16, .32, .48, .64, 1.5, 1.66, 1.82, 1.98, 2.14])] + [(1.7, D(sq=.955, hd=2)), (.9, D(pup=(0, 0))), (1.1, D(pup=(16, 4))), (2.2, D(pup=(16, 4))), (2.4, D(pup=(-12, 2))), (3.2, D(pup=(-12, 2)))]
      + [(2.5, D(lid=LAZY)), (2.72, D(lid=(62, 30))), (2.95, D(lid=(62, 34))), (3.25, D(lid=LAZY))], loop=True)
    W = 2.6; k = dict(duty=.62, lift=.36, toe=5, heel=4)
    A('move', 1.0, [(0, D(l=(.10, 0, .30), r=(0, -4.5, 5), m=(0, 3, 0), sq=.97, hd=(2, -2, -4))), (.25, D(l=(0, 0, .42), sq=1.04)), (.5, D(l=(-.10, 0, .30), r=(0, 4.5, -5), m=(0, -3, 0), sq=.97, hd=(2, 2, 4))), (.75, D(l=(0, 0, .42), sq=1.04))], loop=True, first=D(lid=(8, 0), jaw=2),
      feet={'footL': stride(W, 1, side=.0, phase=.55, **k), 'handR': stride(W, 1, phase=.62, **k), 'footR': stride(W, 1, phase=.05, **k), 'handL': stride(W, 1, phase=.12, **k)})
    r = [(t * .3, D(m=(5 * cos(t * pi / 3), 6 * sin(t * pi / 3), 0), hd=(-9 + 5 * cos(t * pi / 3 + 1), 7 * sin(t * pi / 3 + 1), 0), pup=(20 * cos(t * pi / 1.5), 16 * sin(t * pi / 1.5)))) for t in range(6)]
    A('stun', 1.8, r, loop=True, first=D(jaw=13, lid=(-30, 22), sq=.94, eye=1.06, **HANG))

    # ---- the tongue: one shot, stuck on the ground until 2.15, snaps back into his face
    def aim(t): return [(t - .55, D(l=(0, .30, .06), sq=.90, hd=8, jaw=0, lid=AWAKE, bel=1.05), 'out'), (t - .10, D(l=(0, .55, .06), sq=.86, hd=10, jaw=4, sac=1.0), 'inout'), (t + .05, D(l=(0, -.55, .20), r=(-3, 0, 0), sq=1.10, hd=-24, jaw=24, sac=.6, lid=(-52, -52)), 'snap')]
    reach = both('hand', [(0, T), (.75, T), (.9, (.12, -.30, 0)), (2.2, (.12, -.30, 0)), (2.5, T)])
    A('tongue', 2.9, aim(.85) + [(1.25, D(l=(0, .10, .10), r=(0, 0, 0), sq=.98, hd=-16, jaw=22)), (1.45, D(l=(0, .55, .10), sq=.92, m=(0, 5, 0))), (1.60, D(l=(0, .20, .08), sq=1.0, m=T)), (1.80, D(l=(0, .66, .10), sq=.90, m=(0, -5, 0), lid=(-10, 44))), (1.95, D(l=(0, .28, .08), sq=1.0, m=T)), (2.14, D(l=(0, .80, .10), sq=.88, hd=-14, jaw=20, lid=(48, 48)), 'in'),
      (2.24, D(l=(0, .60, .12), r=(-7, 0, 0), sq=1.08, hd=-20, jaw=2, lid=SHUT, eye=.9), 'snap'), (2.45, D(l=(0, .1, 0), r=(0, 0, 0), sq=.95, hd=(4, 0, 10), lid=(40, 40), eye=1)), (2.60, D(hd=(2, 0, -8))), (2.74, D(hd=(0, 0, 3), sq=1.0, m=T))], feet=reach)
    A('tongue2', 3.7, aim(.75) + [(1.10, D(l=(0, .05, .08), r=(0, 0, 0), sq=1.0, hd=-6, jaw=8), 'out')] + aim(1.65)[1:] + [(2.05, D(l=(0, .10, .10), r=(0, 0, 0), sq=.98, hd=-16, jaw=22)), (2.25, D(l=(0, .55, .10), sq=.92, m=(0, 5, 0))), (2.42, D(l=(0, .20, .08), sq=1.0, m=T)), (2.62, D(l=(0, .66, .10), sq=.90, m=(0, -5, 0), lid=(-10, 44))), (2.92, D(l=(0, .80, .10), sq=.88, hd=-14, jaw=20, m=T, lid=(48, 48)), 'in'),
      (3.02, D(l=(0, .60, .12), r=(-7, 0, 0), sq=1.08, hd=-20, jaw=2, lid=SHUT, eye=.9), 'snap'), (3.24, D(l=(0, .1, 0), r=(0, 0, 0), sq=.95, hd=(4, 0, 10), lid=(40, 40), eye=1)), (3.42, D(hd=(2, 0, -8))), (3.56, D(hd=(0, 0, 3), sq=1.0))], feet=both('hand', [(0, T), (.65, T), (.8, (.12, -.30, 0)), (3.0, (.12, -.30, 0)), (3.3, T)]))
    # somebody is in his mouth: chews, thinks, does not like it, spits
    ch = [(.10 + .32 * i + u, D(jaw=j, hd=(h, 0, z * (-1) ** i), sq=q, sac=c)) for i in range(4) for u, j, h, z, q, c in ((0, 13, -8, 5, 1.03, .7), (.16, 2, 1, -5, .97, 1.0))]
    A('chew', 2.6, ch + [(.1, D(lid=(20, 20))), (.9, D(lid=(30, 30), pup=(10, -8))), (1.36, D(lid=(-20, 34), pup=(-14, 0), hd=(0, 8, 0), jaw=2, sq=1)), (1.62, D(l=(0, .5, 0), sq=.86, hd=12, jaw=2, sac=1.25, bel=1.1, lid=(46, 46)), 'inout'), (1.74, D(l=(0, -.45, .12), sq=1.10, hd=-20, jaw=26, sac=.6, bel=1, lid=(10, 10)), 'snap'), (2.0, D(l=(0, .05, 0), sq=.97, hd=2, jaw=6, lid=(20, 20)), 'out'), (2.2, D(**SLURP, jaw=8)), (2.38, D(**SLURP)), (2.55, D(**IN, jaw=2))], first=D(jaw=8, lid=(0, 0), hd=-6))
    A('spit', 2.2, [(.40, D(l=(0, .4, 0), sq=.88, hd=10, jaw=2, sac=1.35, bel=1.12, lid=AWAKE), 'inout')] + [q for i in range(3) for q in ((.55 + .3 * i, D(l=(0, -.40, .1), sq=1.08, hd=-17, jaw=22, sac=.8), 'snap'), (.72 + .3 * i, D(l=(0, .15, 0), sq=.93, hd=4, jaw=5, sac=1.1), 'inout'))] + [(1.75, D(l=T, sq=1.02, hd=-4, jaw=0, sac=.72, bel=1, lid=(20, 8)))])

    # ---- the belly flop: up like a frisbee, down like a pancake
    up = [(0, T), (.62, T), (.80, (.45, .55, .5, 35, 0, 0, .8)), (1.1, (.75, .45, .6, 20, 0, 0, .7)), (1.42, (.55, .1, .2, 0, 0, 0, 1)), (1.5, (.60, .25, .02)), (2.35, (.60, .25, .02)), (2.65, T)]
    fl = [(0, T), (.62, T), (.80, (.25, 1.3, .25, 60, 0, 0, .8)), (1.1, (.6, 1.3, .7, 50, 0, 0, .7)), (1.42, (.75, .9, .25, 10, 0, 0, 1)), (1.5, (.80, .9, .02)), (2.35, (.80, .9, .02)), (2.65, (.3, .3, .25)), (2.8, T)]
    A('flop', 2.9, [(.30, D(l=(0, .25, 0), sq=.80, hd=6, lid=AWAKE, jaw=2), 'out'), (.42, D(m=(0, 3, 4))), (.52, D(m=(0, -3, -4))), (.62, D(l=(0, .35, 0), sq=.68, hd=10, m=T, r=T), 'inout'), (.76, D(l=(0, -.2, .3), r=(-16, 0, 0), sq=1.24, hd=-6), 'snap'), (1.12, D(l=(0, 0, .3), r=(2, 0, 0), sq=.92, hd=-10, jaw=14, lid=WIDE, bel=1.08), 'inout'), (1.42, D(l=(0, 0, .15), r=(5, 0, 0), sq=1.05, jaw=8)),
      (1.52, D(l=T, r=T, sq=.50, hd=-4, jaw=3, bel=(1.12, 1.1, 1), lid=SHUT), 'snap'), (1.68, D(sq=.66)), (1.82, D(sq=.56)), (1.98, D(sq=.61, lid=(40, 52))), (2.35, D(sq=.60, hd=-2, lid=(20, 44), jaw=6)), (2.62, D(sq=1.08, hd=4, jaw=0, bel=1, lid=(0, 10)), 'inout'), (2.78, D(sq=.97, hd=0))], feet={**both('hand', up), **both('foot', fl)})
    hop = lambda t: [(t - .16, D(l=(0, .2, 0), r=T, sq=.72, hd=8, jaw=0), 'inout'), (t + .06, D(l=(0, -.1, .25), r=(-13, 0, 0), sq=1.2, hd=-6, jaw=8), 'snap'), (t + .34, D(l=(0, 0, .2), r=(4, 0, 0), sq=.96, hd=-4)), (t + .60, D(l=T, r=(2, 0, 0), sq=.62, hd=6, jaw=2), 'snap'), (t + .72, D(sq=.86, r=T))]
    hh, hf = [(0, T)], [(0, T)]
    for t in (.55, 1.45, 2.35): hh += [(t, T), (t + .15, (.3, .5, .4, 30, 0, 0, .9)), (t + .52, (.2, -.1, .15)), (t + .60, T)]; hf += [(t, T), (t + .15, (.1, 1.0, .2, 55, 0, 0, .9)), (t + .4, (.2, .5, .4, 20)), (t + .56, (0, -.1, .1)), (t + .62, T)]
    A('hops', 4.5, [q for t in (.55, 1.45, 2.35) for q in hop(t)] + [(3.05, D(sq=.52, hd=-2, jaw=10, lid=(30, 44))), (3.2, D(sq=.68))] + [(3.35 + .22 * i, D(sq=.62 + .07 * (i % 2), jaw=10 + 5 * (i % 2), sac=.72 + .3 * (i % 2))) for i in range(5)] + [(4.30, D(sq=1.05, jaw=0, sac=.72, hd=3, lid=(6, 6)))], first=D(), feet={**both('hand', hh), **both('foot', hf)})
    # ---- the croak: his throat becomes a balloon, three times it gives everything
    big = (1.42, 2.15, 1.7); less = (1.2, 1.55, 1.35)
    A('croak', 4.3, [(.35, D(l=(0, .1, .25), sq=.95, hd=-6, jaw=0, sac=.9, lid=(24, 20)), 'out'), (.90, D(l=(0, .25, .55), r=(-7, 0, 0), sq=1.06, hd=-9, jaw=0, sac=big, lid=(50, 46)), 'inout')] + [q for t in (1.0, 1.8, 2.6) for q in ((t - .05, D(l=(0, .28, .58), sac=big, jaw=0, hd=-9, sq=1.06, lid=(50, 46))), (t + .06, D(l=(0, -.12, .45), sac=less, jaw=20, hd=-26, sq=.98, lid=(8, 8)), 'snap'), (t + .34, D(jaw=17, hd=-22)), (t + .62, D(l=(0, .28, .58), sac=big, jaw=0, hd=-9, sq=1.06, lid=(50, 46)), 'inout'))][:-1]
      + [(3.2, D(l=T, r=T, sac=.6, jaw=9, hd=4, sq=.84, lid=(34, 26)), 'inout'), (3.45, D(sq=.92, sac=.9)), (3.7, D(sq=.86, sac=.65)), (3.95, D(sq=.95, sac=.85, jaw=4))], feet=both('hand', [(0, T), (.9, (0, .30, 0)), (3.0, (0, .30, 0)), (3.25, T)]))
    # ---- spore cough
    A('cough', 2.9, [(.35, D(sq=1.06, hd=-10, jaw=8, lid=(30, 30), bel=1.1), 'out'), (.72, D(l=(0, .3, 0), sq=1.08, hd=-16, jaw=3, sac=1.3, bel=1.22, lid=(52, 52))), (.86, D(l=(0, .4, 0), sq=.92, hd=6))] + [q for i in range(3) for q in ((.95 + .34 * i, D(l=(0, -.42, .1), sq=1.03, hd=-21, jaw=23, sac=.75, bel=.95, lid=(56, 56)), 'snap'), (1.15 + .34 * i, D(l=(0, .28, 0), sq=.92, hd=3, jaw=8, sac=1.05, bel=1.1), 'inout'))]
      + [(2.05, D(l=T, sq=.90, hd=8, jaw=10, sac=.72, bel=1, lid=(30, 24), **HANG)), (2.3, D(sq=.97, jaw=13)), (2.5, D(sq=.91, jaw=10, **HANG)), (2.72, D(sq=1, jaw=2, **IN))])
    # ---- the gulp: a storm into his mouth
    hold = [(1.0 + .12 * i, D(l=(.03 * (-1) ** i, -.45, .22), hd=(-30 + 1.5 * (-1) ** i, 0, 0), bel=1.0 + .014 * i)) for i in range(19)]
    A('gulp', 4.5, [(.45, D(l=(0, .35, 0), sq=.84, hd=12, jaw=0, lid=(20, 20), sac=.6), 'inout'), (.72, D(l=(0, .55, 0), sq=.80, hd=14, jaw=2, lid=(0, 0))), (.98, D(l=(0, -.45, .22), sq=1.06, hd=-30, jaw=27, lid=WIDE, sac=.6), 'snap')] + hold + [(3.22, D(jaw=27, sq=1.06, lid=WIDE)), (3.36, D(l=(0, -.1, .05), sq=.94, hd=6, jaw=-1, sac=1.4, bel=1.3, lid=SHUT), 'snap'), (3.6, D(l=T, sq=1.05, hd=-10, sac=1.0, bel=1.34)), (3.8, D(sac=.72, bel=1.38, sq=.94, hd=0, lid=(30, 30))),
      (3.98, D(l=(0, 0, .25), sq=1.10, hd=-15, jaw=14, bel=1.05, lid=AWAKE, eye=1.08), 'snap'), (4.2, D(l=T, sq=.93, hd=2, jaw=0, bel=1, eye=1, lid=LAZY))], feet=both('hand', [(0, T), (.75, T), (.98, (.25, -.35, 0)), (3.25, (.25, -.35, 0)), (3.5, T)]))
    # ---- hands and feet
    def slap(t, b=0): return [(0, T), (b, T), (t - .22, (.35, .9, 2.6, -55)), (t - .08, (.25, .5, 2.8, -60)), (t, (-.45, -.95, .02, 0), 'snap'), (t + .30, (-.45, -.95, .02, 0)), (t + .6, T)]
    A('slap', 2.4, [(.50, D(l=(-.25, .2, .1), r=(0, 7, 7), sq=1.06, hd=(-4, 0, 6), lid=AWAKE, jaw=4), 'out'), (.75, D(l=(.30, -.35, 0), r=(3, -7, -9), sq=.92, hd=(4, 0, -4), jaw=0), 'snap'), (1.12, D(l=(.25, .2, .1), r=(0, -7, -7), sq=1.06, hd=(-4, 0, -6), jaw=4), 'inout'), (1.40, D(l=(-.30, -.35, 0), r=(3, 7, 9), sq=.90, hd=(4, 0, 4), jaw=0), 'snap'), (1.75, D(l=(-.1, -.2, 0), r=(1, 2, 3), sq=.92, hd=6, lid=(24, 16))), (2.15, D(l=T, r=T, sq=1.02))],
      feet={'handL': path(slap(.75)), 'handR': path([(t, (-v[0], *v[1:]), *e) for t, v, *e in slap(1.40, .8)])})
    A('kick', 1.9, [(.28, D(hd=(0, 0, 14), pup=(24, 0), lid=(-30, 0))), (.58, D(l=(0, .35, 0), sq=.76, hd=(4, 0, 10), jaw=0), 'inout'), (.72, D(l=(0, -.75, .55), r=(17, 0, 0), sq=1.06, hd=(-18, 0, 0), jaw=8, lid=WIDE, pup=(0, 0)), 'snap'), (.95, D(l=(0, -.65, .45), r=(14, 0, 0), sq=1.0)), (1.25, D(l=(0, 0, 0), r=T, sq=.86, hd=6, jaw=0, lid=(10, 10))), (1.5, D(sq=1.03, hd=0))], feet=both('foot', [(0, T), (.45, T), (.60, (0, -.2, 0)), (.72, (.15, 2.9, 1.15, 75), 'snap'), (.92, (.1, 2.7, 1.1, 70)), (1.22, T)]))

    # ---- the trick: he has swallowed a puffball. Yum. Oh. Oh no. BOOM. On his back 2.35 .. 6.35, rolls over again
    UP = 3.95; BK = (0, 172, 0)
    rock = [(2.35 + .5 * i, D(r=(3 * (-1) ** i, 172 + 6 * (-1) ** i, 0), l=(.10 * (-1) ** i, 0, UP), hd=(-14 + 5 * (-1) ** i, 0, 5 * (-1) ** i), pup=(18 * (-1) ** i, 10), bel=(1.10 + .04 * (-1) ** i, 1.08, 1.62 - .10 * (-1) ** i))) for i in range(1, 8)]
    flat = {k: {'r': (0, x, 0), 's': (1.15, .55, 1.15)} for k, x in (('house', -26), ('capA', 24), ('capB', 0), ('capC', 40), ('capD', -40))}; tall = {k: {'r': T, 's': 1} for k in flat}
    def legs(ph, k): return [(0, T), (1.62, T), (1.74, (.2, .1, .1, 0, 0, 0, .6)), (1.86, FREE), (6.75, FREE), (7.05, (.1, .1, .3, 0, 0, 0, .7)), (7.2, T)]
    lim = {}
    for i in range(9):
        t = 2.35 + .5 * i; w = (-1) ** i
        for k, s in (('L', 1), ('R', -1)): lim.setdefault(i, {}).update({'arm' + k: (16 + 10 * w * s, s * (-6 + 12 * w * s), 0), 'fore' + k: (38 + 16 * w * s, s * -14, 0), 'hand' + k: (-34 + 22 * w, 0, 0), 'thigh' + k: (-14 - 14 * w * s, s * 34, 0), 'shin' + k: (30 + 22 * w * s, 0, 0), 'foot' + k: (24 - 26 * w * s, 0, 0)})
    REST = {b + k: T for b in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for k in 'LR'}
    A('feast', 7.4, [(0, REST), (.12, D(hd=-14, jaw=0, sac=1.5, sq=1.04), 'snap'), (.34, D(hd=-6, sac=1.0, bel=1.12)), (.46, D(sac=.72, bel=1.22, sq=.95)), (.55, D(jaw=7, hd=2, lid=(50, 50), **SLURP)), (.78, D(jaw=7, lid=(54, 54), **SLURP)), (.92, D(jaw=0, **IN)), (1.05, D(lid=(54, 54), bel=1.16)), (1.14, D(lid=WIDE, pup=(0, 14), eye=1.15, bel=(1.3, 1.25, 1.02), sq=1.0, hd=4), 'snap'), (1.26, D(bel=1.22, m=(0, 3, 0))), (1.38, D(bel=(1.42, 1.36, 1.05), m=(0, -4, 0), pup=(0, 0))), (1.50, D(bel=1.34, m=(0, 4, 0))), (1.62, D(l=T, r=T, bel=(1.55, 1.5, 1.08), sq=1.08, m=T, hd=-8, jaw=0, eye=1.25, lid=WIDE), 'inout'),
      (1.72, D(l=(0, 0, .8), r=(0, 6, 0), sq=1.16, hd=-32, jaw=30, bel=1.2, sac=1.2), 'snap'), (2.02, D(l=(0, 0, 3.9), r=(0, 96, 0), sq=.98, **tall, bel=1.1)), (2.35, D(l=(0, 0, UP), r=BK, sq=.80, hd=-14, jaw=15, lid=(-20, 30), eye=1, **flat, **HANG), 'in'), (2.52, D(l=(0, 0, UP + .32), sq=1.02)), (2.72, D(l=(0, 0, UP), sq=.93, sac=.72))] + rock + [(2.35 + .5 * i, d) for i, d in lim.items()]
      + [(6.05, D(lid=(20, 40), jaw=15, sq=.93, **HANG, **flat)), (6.35, D(l=(.5, 0, UP + .1), r=(0, 196, 0), sq=.86, lid=AWAKE, jaw=4, **IN), 'inout'), (6.62, D(l=(-.7, 0, 3.0), r=(0, 100, 0), sq=.95, hd=0, bel=1), 'in'), (6.88, D(l=(-.2, 0, .9), r=(0, 14, 0), sq=1.08, **tall)), (6.98, {**REST, **D(l=T, r=T, sq=.74, jaw=2, lid=(30, 30), pup=(0, 0))}, 'in'), (7.16, D(sq=1.06, hd=(0, 0, 8))), (7.28, D(sq=.98, hd=(0, 0, -6)))],
      feet={k + s: path(legs(0, 0)) for k in ('hand', 'foot') for s in 'LR'})

    # ---- wide awake now
    A('rage', 2.8, [(.30, D(sq=.82, hd=10, lid=(40, 40)), 'out'), (.55, D(l=(0, .2, 0), sq=.74, hd=14, lid=(50, 50))), (.72, D(l=(0, -.1, .55), r=(-9, 0, 0), sq=1.20, hd=-30, jaw=27, sac=1.3, lid=WIDE, eye=1.28), 'snap')] + [(.85 + .1 * i, D(hd=(-29 + 2.5 * (-1) ** i, 0, 2 * (-1) ** i), jaw=26 - 3 * (-1) ** i)) for i in range(9)] + [(1.75, D(l=(0, 0, .5), r=(-7, 0, 0), sq=1.14, eye=1.2)), (1.92, D(l=(0, -.1, 0), r=T, sq=.80, hd=4, jaw=0, sac=.72, lid=(-40, -40)), 'snap'), (2.12, D(sq=1.05)), (2.3, D(sq=.90, eye=1.1)), (2.55, D(sq=1.0, eye=1, l=T))],
      feet=both('hand', [(0, T), (.6, T), (.72, (0, .35, 0)), (1.55, (0, .35, 0)), (1.75, (.3, .3, 1.3, -40)), (1.92, T, 'snap')]))
    puff = {k: {'s': (1.2, .72, 1.2)} for k in ('capA', 'capB', 'capC', 'capD', 'house')}; pop = {k: {'s': (.9, 1.28, .9)} for k in puff}
    A('smoke', 3.0, [(.45, D(sq=.80, hd=6, lid=(56, 56), jaw=0, **puff), 'out')] + [(.5 + .08 * i, D(m=(0, 1.8 * (-1) ** i, 0))) for i in range(6)] + [(.98, D(sq=.72, m=T, hd=10, **puff), 'inout')] + [q for t in (1.08, 1.55, 2.02) for q in ((t, D(sq=1.12, hd=-14, jaw=12, lid=(-30, -30), **pop), 'snap'), (t + .30, D(sq=.84, hd=2, jaw=2, lid=(20, 20), **puff), 'inout'))] + [(2.6, D(sq=1.03, hd=0, jaw=0, **tall))])

    # ---- the entrance: a hill with a little house that snores. An eye opens. A firefly passes by. Then the hill gets up
    tuck = [(0, (-.62, .95, 0)), (3.05, (-.62, .95, 0)), (3.35, (.05, -.1, .3)), (3.5, T)]; ft = [(0, (-.55, .4, 0)), (3.05, (-.55, .4, 0)), (3.35, (.05, 0, .15)), (3.5, T)]
    A('intro', 5.4, [(.7, D(sq=.90, sac=.95)), (1.4, D(sq=.80, sac=.7, lid=SHUT, pup=(0, 0))), (1.52, D(lid=(62, 20))), (1.75, D(lid=(62, 14), pup=(0, 0))), (1.88, D(pup=(-24, 0), lid=(62, 0))), (2.2, D(pup=(-20, -8), sq=.86)), (2.42, D(pup=(10, -10), hd=6, lid=(62, 0), jaw=0)), (2.50, D(hd=-10, jaw=17, sq=.92, lid=(50, -20)), 'snap'), (2.66, D(hd=4, jaw=0, sq=.84, sac=1.2)), (2.82, D(sac=.72, lid=(62, 40))), (3.02, D(l=T, r=T, sq=.74, hd=10, lid=(40, 30)), 'inout'), (3.4, D(l=(0, .1, .45), r=(-5, 0, 0), sq=1.12, hd=-6, lid=(20, 6), jaw=0, pup=(0, 0))),
      (3.62, D(l=(0, .2, .45), sq=1.05, hd=-2, jaw=0, sac=1.1, lid=(30, 20)))] + [(3.86, D(l=(0, -.1, .55), r=(-10, 0, 0), sq=1.14, hd=-33, jaw=30, sac=1.0, lid=(-10, -14), eye=1.1), 'snap')] + [(3.96 + .1 * i, D(hd=(-32 + 2 * (-1) ** i, 0, 0), jaw=29 - 2.5 * (-1) ** i)) for i in range(7)] + [(4.75, D(l=T, r=T, sq=.86, hd=2, jaw=0, sac=.72, lid=(24, 10), eye=1), 'inout'), (5.0, D(sq=1.04)), (5.2, D(sq=.99))], first=D(sq=.78, lid=SHUT, hd=8), feet={**both('hand', tuck), **both('foot', ft)})
    # ---- the farewell: a hiccup, he swells up, a last look at us, and off he goes like a balloon
    air = lambda t, x, y, z, a, b, c, q=.8: (t, D(l=(x, y, z), r=(a, b, c), sq=(q, q, q)), 'lin')
    paddle = [(1.2 + .16 * i, {**{'arm' + k: (0, s * -20, s * 26 * (-1) ** i * s) for k, s in (('L', 1), ('R', -1))}, **{'thigh' + k: (24 * (-1) ** i * s, s * 10, 0) for k, s in (('L', 1), ('R', -1))}, 'handL': (0, 30 * (-1) ** i, 0), 'handR': (0, 30 * (-1) ** i, 0)}) for i in range(14)]
    A('die', 4.6, [(0, REST), (.18, D(sq=1.12, l=(0, 0, .2), hd=-10, jaw=4, lid=WIDE), 'snap'), (.36, D(l=T, sq=.92, hd=2, jaw=0, lid=AWAKE)), (.62, D(sq=1.0)), (.72, D(sq=1.18, l=(0, 0, .3), hd=-12, jaw=4, lid=WIDE), 'snap'), (.92, D(l=T, sq=(1.05, .95, 1.05), hd=2, jaw=0)), (1.15, D(sq=(1.18, 1.12, 1.18), bel=(1.3, 1.3, 1.05), sac=1.5, eye=1.1, l=(0, 0, .1))), (1.55, D(sq=(1.36, 1.30, 1.36), bel=(1.45, 1.4, 1.1), sac=1.7, eye=1.2, l=(0, 0, .9), r=(-6, 4, 0), pup=(0, 18))), (2.0, D(l=(0, 0, 1.7), r=(-4, -5, 0), pup=(12, 14))), (2.35, D(l=(0, 0, 2.1), r=(-2, 4, 0), sq=(1.42, 1.36, 1.42), jaw=0, hd=0, pup=(0, 0), lid=(-20, 30))), (2.5, D(hd=4, lid=(-62, -62))),
      (2.62, D(l=(0, .6, 2.6), r=(-20, 0, 0), sq=(1.2, 1.2, 1.2), jaw=26, hd=-22, sac=.7, bel=1.1), 'snap'), air(2.85, 3.4, 2.0, 6.2, -50, 40, 60, 1.0), air(3.08, -2.6, 4.5, 8.0, 20, -60, 160, .9), air(3.32, 2.2, 8, 13, -40, 70, 260, .8), air(3.6, -1, 16, 22, 10, 160, 400, .7), air(4.0, 0, 34, 38, -30, 300, 620, .55), air(4.3, 0, 48, 50, -30, 380, 760, .02), (4.6, D(sq=.02))] + paddle, end=False, feet={k + s: path([(0, T), (1.15, T), (1.3, FREE), (4.6, FREE)]) for k in ('hand', 'foot') for s in 'LR'})
    export('b_bigcroak')

    # ------------------------------------------------------------------ things that stand on the ground
    reset(); GLOW_B = C('#ffe98a', 'glow'); BALL, BALL_L, BALL_D = C('#fff3d6', 'satin'), '#fffdf2', '#e8c79a'
    b = loft([R((0, 0, .02), .46), R((0, 0, .20), .78, turn=8), R((0, 0, .58), .95, turn=16), R((0, 0, 1.0), .86, turn=24), R((0, 0, 1.32), .52, turn=32), R((0, 0, 1.44), .22, turn=40)], 9, BALL, flat=False, jit=.03, seed=4, stagger=True); b.zigzag((0, 0, .40), (0, 0, 1), .92, .13, 7, below=VI); b.zigzag((0, 0, 1.12), (0, 0, 1), .72, .11, 6, above=BALL_L)
    top = [spike((cos(rad(a)) * .20, sin(rad(a)) * .20, 1.38), (cos(rad(a)) * .46, sin(rad(a)) * .46, 1.70), .12, 4, (0, 0, .08), 2, VI_L) for a in range(0, 360, 60)] + [loft([R((0, 0, 1.36), .20), R((0, 0, 1.52), .13), R((0, 0, 1.62), 0)], 6, GLOW_B, flat=True)]
    p = Model('puffball'); p.add(join(b, *top)); p.build(ao=.5, ground=False)
    g = Model('groundleaf'); g.add(join(*[tile([(-.02, -.10), (.55, -.30), (1.05, 0), (.55, .30), (-.02, .10)], .05, .05, LEAF_L if i % 2 else LEAF, '#5f9a3a').rot(90, 0, 0).rot(0, -14, 0).move(.45, 0, .10).rot(0, 0, 60 * i + 9 * (i % 2)) for i in range(6)])); g.build(ao=.3, ground=False)
    q = Model('seed'); q.add(join(loft([R((0, 0, -.34), 0), R((0, 0, -.16), .27), R((0, 0, .10), .32), R((0, 0, .32), .14)], 7, VI, flat=True), loft([R((0, 0, .26), .20), R((0, 0, .36), .17), R((0, 0, .46), 0)], 6, GLOW_B, flat=True))); q.build(ao=.3, ground=False)
    c = Model('cottage'); c.add(cottage()); c.build(ao=.5, ground=True)
    export('b_bigcroak_things', clips=False)

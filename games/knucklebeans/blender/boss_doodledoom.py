"""DOODLEDOOM, the Dawn Breaker: a vain giant rooster. His comb is a sunrise, his tail is a fan of sickles, his throat swells with light when he crows.
The rest pose has the wings spread; every clip starts from ST (folded). Props for the game (egg, feather, star) are stored a thousand times too small, so nobody sees them."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *
import numpy as np

TEAL, TEAL_L, TEAL_D, NAVY, NAVY_L, NAVY_D = '#16a99c', '#4fdcc0', '#0c6d80', '#2b3d9c', '#4c68d6', '#1a215c'
CORAL, CORAL_L, CORAL_D, WINE = '#ff6656', '#ff9f80', '#cf3d56', '#7a1540'
GOLD1, GOLD2, GOLD3, CREAM, STONE = '#ff8a48', '#ffb52c', '#ffdb6a', '#ffefc6', '#d9a98a'
METAL, METAL_D, CLAW = C('#ffc83d', 'gold'), C('#d98a24', 'gold'), '#2c2446'
BK, BK_D = C('#ffc02e', 'satin'), C('#f0922a', 'satin')
SUN, HOT, EYE = C('#ffe15a', 'glow'), C('#fff6b8', 'hot'), C('#ffeb9a', 'soft')
T = (0, 0, 0)

# ------------------------------------------------------------------ skeleton
S0, S1, S2, S3 = (.98, -.10, 3.50), (1.72, -.04, 3.66), (2.52, -.04, 3.52), (3.02, -.04, 3.34)
PB = [(1.86, .03, 3.52), (2.14, .07, 3.48), (2.42, .11, 3.42), (2.70, .15, 3.36), (2.95, .19, 3.30)]       # where the blades of a wing sit
PA, PL = [92, 76, 58, 40, 20], [1.40, 1.65, 1.85, 1.95, 1.90]                                               # how far down they point, how long they are
TB = V((0, 1.72, 3.50)); TAIL = [('C', 0, 3.75), ('L1', 24, 3.60), ('L2', 49, 3.35), ('L3', 76, 2.75), ('R1', -24, 3.60), ('R2', -49, 3.35), ('R3', -76, 2.75)]
EYEC, EYA = (.425, -1.13, 5.40), 34


def tailpath(phi, L, u):
    s, c = sin(rad(phi)), cos(rad(phi)); d = V((s, .26, c * 1.05 + .16)).normalized(); g = V((s * .16, .34, -.20))
    return TB + V((s * .22, 0, (c - 1) * .25)) + d * L * u + g * L * u * u


B = [('root', None, T, (0, 0, .6)), ('hips', 'root', (0, .3, 2.25), (0, .1, 2.95)), ('chest', 'hips', (0, .1, 2.95), (0, -.35, 3.75)),
     ('neck1', 'chest', (0, -.35, 3.75), (0, -.52, 4.3)), ('neck2', 'neck1', (0, -.52, 4.3), (0, -.62, 4.85)), ('head', 'neck2', (0, -.62, 4.85), (0, -.7, 5.6)),
     ('jaw', 'head', (0, -1.02, 4.98), (0, -2.0, 4.84)), ('throat', 'neck1', (0, -.86, 4.02), (0, -1.5, 3.95)), ('comb', 'head', (0, -.66, 5.66), (0, -.66, 6.6)), ('blaze', 'comb', (0, -.62, 5.70), (0, -.62, 6.9))]
for s, k in (('L', 1), ('R', -1)):
    f = lambda p: (p[0] * k, p[1], p[2])
    B += [('watt' + s, 'jaw', f((.17, -1.30, 4.84)), f((.21, -1.32, 4.15))), ('brow' + s, 'head', f((.44, -1.2, 5.68)), f((.8, -1.0, 5.80))), ('lid' + s, 'head', f(EYEC), f((.55, -1.3, 5.4))), ('pup' + s, 'head', f(EYEC), f((.55, -1.3, 5.4))),
          ('wing' + s + '1', 'chest', f(S0), f(S1)), ('wing' + s + '2', 'wing' + s + '1', f(S1), f(S2)), ('wing' + s + '3', 'wing' + s + '2', f(S2), f(S3))]
    for i in range(5): B.append((f'prim{s}{i + 1}', f'wing{s}{2 if i < 3 else 3}', f(PB[i]), f((PB[i][0] + cos(rad(PA[i])) * 1.2, PB[i][1], PB[i][2] - sin(rad(PA[i])) * 1.2))))
    B += [('thigh' + s, 'hips', f((.62, .18, 2.40)), f((.86, .56, 1.36))), ('shin' + s, 'thigh' + s, f((.86, .56, 1.36)), f((.92, .12, .30))), ('foot' + s, 'shin' + s, f((.92, .12, .30)), f((.92, -.12, .14))), ('toe' + s, 'foot' + s, f((.92, -.14, .14)), f((.92, -1.1, .08)))]
for n, phi, L in TAIL: B += [('tl_' + n, 'hips', TB, tailpath(phi, L, .45)), ('tt_' + n, 'tl_' + n, tailpath(phi, L, .45), tailpath(phi, L, 1))]
B += [('chick', 'root', T, (0, 0, .5)), ('ckhead', 'chick', (0, -.04, .52), (0, -.06, .9)), ('ckleg_L', 'chick', (.10, 0, .16), (.10, 0, .01)), ('ckleg_R', 'chick', (-.10, 0, .16), (-.10, 0, .01))]
SOFT = {'wattL': (1.9, .16, 7, 65), 'wattR': (2.05, .16, 7, 65), 'comb': (3.4, .16, 0, 9)}
for i, (n, _, _) in enumerate(TAIL): SOFT['tl_' + n] = (2.1 + .07 * i, .30, 0, 22); SOFT['tt_' + n] = (1.55 + .06 * i, .20, 0, 34)
rig = Puppet(B, 'doodledoom_rig', soft=SOFT)

# ------------------------------------------------------------------ building blocks
def leaf(w, h, col, edge=None, t=.07, top=.62, mid=.34, low=.70, lw=.74, ridge=.055, bend=0, tip=None, at=.55, bev=.05):
    """a carved plate that hangs down from the origin and looks to -Y: pointed foot, a ridge, a bevelled rim; tip = colour of its lower end (jagged border)"""
    o = [(-w * top / 2, 0), (w * top / 2, 0), (w / 2, -h * mid), (w * lw / 2, -h * low), (0, -h), (-w * lw / 2, -h * low), (-w / 2, -h * mid)]
    p = hull([(x, 0, z) for x, z in o] + [(q.x, -t, q.y) for q in kb._offset(o, bev)] + [(0, -t - ridge, -h * .20), (0, -t - ridge, -h * .62)], col); p.bm.normal_update()
    if edge: p.paint(edge, lambda c, n: n.y > -.80)
    drop(p, lambda c, n: n.y > .5)
    if tip:
        a = w * .30
        for s in (1, -1): p.cut((0, 0, -h * at - a * .5), (s * a, 0, -w / 2))
        p.paint(tip, lambda c, n: c.z < -h * at - a * .5 + a * abs(c.x) / (w / 2) and (not edge or n.y < -.80))
    if bend: p.map(lambda v: V((sin(v.x / bend) * (bend - v.y), bend - cos(v.x / bend) * (bend - v.y), v.z)))
    return p


def lay(part, p, n, down=(0, 0, -1), lift=10, out=0, roll=0):
    """puts a plate on a surface: point, normal, which way it hangs, how far its tip stands off (degrees)"""
    n = V(n).normalized(); d = V(down); d = (d - n * d.dot(n)).normalized(); x = n.cross(d); part.rot(-lift, 0, 0).rot(0, roll, 0)
    return part.mat(Matrix((x, -n, -d)).transposed().to_4x4()).move(V(p) + n * out)


class Skin:
    """finds points on a body from outside"""
    def __init__(self, part): self.t = BVHTree.FromBMesh(part.bm)
    def at(self, deg, z, cy=0, cx=0):
        d = V((sin(rad(deg)), -cos(rad(deg)), 0)); h = self.t.ray_cast(V((cx, cy, z)) + d * 6, -d); return h[0], h[1]
    def hit(self, o, d): h = self.t.ray_cast(V(o), V(d).normalized()); return h[0], h[1]


def quill(base, d, L, w, t, side, bands, droop=T, us=(0, .20, .50, .78, 1), ws=(.55, 1, 1.05, .82, 0), zig=.10, n=6):
    """a blade feather: flat, with a ridge and jagged colour borders; bands = one colour per ring, from foot to tip"""
    b, d, g = V(base), V(d).normalized(), V(droop); rs = []
    for i, (u, k) in enumerate(zip(us, ws)): rs.append(R(b + d * L * u + g * L * u * u, w * k, t * k, col=bands[min(i, len(bands) - 1)], zig=zig if i and k and i < len(bands) and bands[i] != bands[i - 1] else 0))
    return loft(rs, n, bands[0], side=side, start=0)


m = Model('doodledoom')
# ------------------------------------------------------------------ trunk
def wbody(co): k = smooth(((co.z - 2.55) * .75 - co.y * .30) / .95); return {'hips': 1 - k, 'chest': k}
def rigid(p, fn=wbody): return fn(V(p))
body = loft([R((0, .20, 1.58), .36, .38), R((0, .14, 1.86), .88, .92), R((0, .02, 2.36), 1.27, 1.32), R((0, -.10, 2.96), 1.38, 1.44), R((0, -.22, 3.46), 1.16, 1.18), R((0, -.34, 3.86), .80, .78), R((0, -.42, 4.10), .58, .56)], 10, TEAL, stagger=True, flat=True, jit=.025, seed=4)
rump = loft([R((0, .40, 2.80), 1.02, .98), R((0, 1.08, 3.02), .86, .80), R((0, 1.55, 3.34), .60, .56), R((0, 1.86, 3.64), .34, .32)], 8, TEAL_D, jit=.02, seed=2)
skin, rskin = Skin(body), Skin(rump)
body.zigzag((0, .05, 2.20), (0, 0, 1), 1.2, .17, 9, below=NAVY); m.add(clean(body), wbody); m.add(drop(rump, lambda c, n: c.y < .5 and n.y < -.7), 'hips')
# the breast: rows of plates like a coat of mail, from dawn yellow to orange
for z, angs, w, h, col, edge in ((2.12, (-20, 20), .90, .62, GOLD1, CORAL_D), (2.46, (-44, 0, 44), 1.00, .78, GOLD1, '#e06a34'), (2.86, (-23, 23), 1.02, .84, GOLD2, '#e8912a'), (3.22, (-47, 0, 47), 1.0, .84, GOLD3, GOLD2), (3.55, (-23, 23), .84, .78, CREAM, GOLD3)):
    for a in angs: p, n = skin.at(a, z + .16, -.1); m.add(lay(leaf(w, h, col, edge, t=.09, ridge=.07, bend=1.25), p, n, lift=9, out=.0), rigid(p))
# teal plates on the back and at the sides
for z, angs, w, h in ((2.55, (100, 260), .95, .85), (3.05, (78, 282), .95, .9), (3.42, (110, 145, 180, 215, 250), .86, 1.0)):
    for a in angs: p, n = skin.at(a, z + .15, 0); m.add(lay(leaf(w, h, TEAL if a % 2 else '#1cb5a4', TEAL_L, t=.08, bend=1.3), p, n, lift=10), rigid(p))
# the saddle: long golden plates that flow over the root of the tail
for x, y, L, w, col, e in ((.0, .86, 1.15, .52, GOLD2, GOLD3), (.42, .92, 1.15, .50, GOLD1, CORAL_L), (.74, .84, 1.10, .46, GOLD2, GOLD3), (.92, .66, 1.05, .44, GOLD1, CORAL_L)):
    for s in ((1, -1) if x else (1,)):
        p, n = rskin.hit((s * x * 1.5, y, 5), (-s * x * .32, 0, -1)); m.add(lay(leaf(w, L, col, e, t=.07, lw=.8), p, n, down=(s * x * .75, .85, -.45 - x * .5), lift=10), 'hips')

# ------------------------------------------------------------------ neck, ruff, throat
neck = loft([R((0, -.38, 3.78), .72, .68), R((0, -.47, 4.20), .57, .56, turn=10), R((0, -.56, 4.62), .50, .50), R((0, -.64, 5.02), .50, .48, turn=8)], 8, TEAL_D, stagger=True, flat=True)
neck.paint(CORAL_D, lambda c, n: n.y < -.55); nskin = Skin(neck); m.add(neck, along(rig.seg('chest', 'neck1', 'neck2', 'head')))
for z, a0, cnt, w, h, lift, col, edge, bone, cy in ((4.00, 38, 11, .60, 1.24, 40, GOLD1, CORAL_L, {'neck1': .6, 'chest': .4}, -.42), (4.40, 33, 10, .54, 1.04, 33, GOLD2, GOLD3, {'neck1': .55, 'neck2': .45}, -.5), (4.82, 27, 9, .48, .86, 28, GOLD3, CREAM, {'neck2': .75, 'head': .25}, -.6)):
    for i in range(cnt): a = a0 + i * (360 - 2 * a0) / (cnt - 1); p, n = nskin.at(a, z, cy); m.add(lay(leaf(w, h * (1.06 if i % 2 else .95), col, edge, t=.065, lw=.82, low=.66, bend=.9), p, n, lift=lift, out=.01 + .012 * (i % 2)), bone)

# ------------------------------------------------------------------ head
half = [(.26, -.42, 5.80), (.26, -.98, 5.78), (.55, -.40, 5.54), (.55, -.98, 5.52), (.64, -.42, 5.12), (.60, -1.00, 5.08), (.33, -1.36, 5.42), (.35, -1.36, 5.02), (.46, -.42, 4.74), (.42, -1.04, 4.74), (.20, -1.24, 4.72), (.28, -.10, 5.44), (.30, -.10, 5.0)]
head = hull([p for x, y, z in half for p in ((x, y, z), (-x, y, z))], TEAL)
for s in (1, -1): head.patch((s * .60, -.95, 5.24), (s * .80, -.6, .0), [(-.42, -.30), (-.20, -.52), (-.05, -.38), (.12, -.56), (.24, -.36), (.44, -.34), (.40, .0), (.50, .26), (.24, .40), (-.24, .42), (-.48, .10)], CORAL, depth=.6)
m.add(clean(head), 'head')
for y, z, d, L, r in ((-.30, 5.74, (0, .55, 1), .82, .17), (-.05, 5.46, (0, 1, .75), .72, .16), (.0, 5.08, (0, 1, .25), .55, .14)): m.add(loft([R(V((0, y, z)) + V(d).normalized() * L * u, r * k * .62, r * k * 1.5, col=c, zig=g) for u, k, c, g in ((-.15, .9, CORAL_D, 0), (.35, 1, CORAL_D, 0), (.62, .7, CORAL, .05), (1, 0, CORAL, 0))], 4, CORAL_D, start=0), 'head')
beak = loft([R((0, -1.18, 5.22), .44, .35), R((0, -1.64, 5.31), .42, .35), R((0, -2.12, 5.25), .33, .30), R((0, -2.48, 5.04), .19, .20, col=BK_D, zig=.06), R((0, -2.64, 4.68), 0)], 6, BK)
m.add(beak, 'head'); BEAK = V((0, -2.64, 4.68))
m.add(hull([(-.30, -1.2, 4.98), (.30, -1.2, 4.98), (-.27, -1.6, 5.0), (.27, -1.6, 5.0), (-.17, -2.14, 4.98), (.17, -2.14, 4.98), (0, -2.32, 4.95), (0, -1.6, 5.06), (0, -1.2, 5.06)], WINE), 'head')
for s in (1, -1): m.add(hull([(s * .34, -1.44, 5.50), (s * .38, -1.46, 5.38), (s * .33, -1.78, 5.42), (s * .29, -1.72, 5.50), (s * .36, -1.64, 5.38)], CLAW).move(s * .015, 0, .01), 'head')
jaw = loft([R((0, -1.10, 4.87), .35, .15), R((0, -1.60, 4.83), .32, .16), R((0, -2.04, 4.83), .20, .12), R((0, -2.34, 4.85), 0)], 6, BK_D); jaw.paint(WINE, lambda c, n: n.z > .75); m.add(jaw, 'jaw')
m.add(hull([(-.13, -1.2, 4.97), (.13, -1.2, 4.97), (-.15, -1.55, 4.99), (.15, -1.55, 4.99), (0, -1.86, 4.98), (0, -1.5, 5.05), (0, -1.2, 5.02)], CORAL_L), 'jaw')
watt = hull([(.10, -1.26, 4.86), (.25, -1.24, 4.86), (.05, -1.34, 4.48), (.36, -1.30, 4.50), (.13, -1.36, 4.18), (.28, -1.35, 4.20), (.21, -1.35, 4.06), (.20, -1.46, 4.44), (.18, -1.36, 4.84), (.20, -1.20, 4.42)], CORAL); watt.paint(CORAL_L, lambda c, n: n.y < -.5 and n.x < 0); m.both(watt, 'wattL')
eo = [(-.25, -.10), (-.13, -.25), (.12, -.26), (.26, -.09), (.25, .12), (.11, .26), (-.12, .25), (-.26, .09)]
def ey(p, bone):          # from a flat drawing that looks to -Y to the left side of the face
    m.both(p.rot(4, 0, EYA).move(EYEC), bone)
ey(tile([(x * 1.22, z * 1.22) for x, z in eo], .06, .02, CLAW), 'head')
ey(drop(hull([(x, -.05, z) for x, z in eo] + [(x * .62, -.13, z * .62) for x, z in eo], EYE), lambda c, n: n.y > .5), 'head')
ey(join(tile([(-.060, -.125), (.060, -.125), (.092, .0), (.060, .125), (-.060, .125), (-.092, .0)], .02, .01, INK), tile([(-.065, .03), (.0, .02), (-.01, .085), (-.055, .09)], 0, 0, C('#ffffff', 'soft')).move(0, -.024, 0)).move(0, -.135, 0), 'pupL')
ey(drop(hull([(-.29, -.02, .06), (.29, -.02, .06), (.30, -.02, .20), (.15, -.02, .33), (-.15, -.02, .33), (-.30, -.02, .20), (-.24, -.17, .05), (.24, -.17, .05), (.22, -.15, .20), (-.22, -.15, .20), (0, -.12, .31)], CORAL_D), lambda c, n: n.y > .8), 'lidL')
ey(drop(hull([(-.40, -.05, .16), (.40, -.02, .46), (-.42, -.05, .36), (.26, -.02, .60), (-.36, -.27, .15), (.34, -.20, .40), (-.38, -.24, .31), (.20, -.19, .52), (.52, .06, .56)], NAVY_D).scale(.88).move(-.02, .02, -.02), lambda c, n: n.y > .8), 'browL')

# the comb: a sun that rises behind a golden half disc
CB = V((0, -.62, 5.68))
def ray(a, L, w, y, cols, r0=.16, dep=.62, mid=.42, kind=4):
    d = V((sin(rad(a)), 0, cos(rad(a)))); s = (cos(rad(a)), 0, -sin(rad(a))); p = CB + V((0, y, 0))
    return loft([R(p + d * r0, w * .62, w * dep * .8, col=cols[0]), R(p + d * (r0 + (L - r0) * mid), w, w * dep), R(p + d * (r0 + (L - r0) * .68), w * .62, w * dep * .6, col=cols[1], zig=w * .32), R(p + d * L, 0)], kind, cols[0], side=s, start=0)
for a, L in ((-80, .98), (-54, 1.16), (-27, 1.30), (0, 1.44), (27, 1.30), (54, 1.16), (80, .98)): m.add(ray(a, L, .205, 0, (CORAL, CORAL_L)), 'comb')
for a, L in ((-67, .88), (-40, 1.02), (-13.5, 1.12), (13.5, 1.12), (40, 1.02), (67, .88)): m.add(ray(a, L, .17, .13, (GOLD1, GOLD2)), 'comb')
def half_disc(r, y, t, col, edge, n=7, z0=-.06):
    o = [(-r, z0)] + [(-r * cos(pi * i / n), r * sin(pi * i / n)) for i in range(n + 1)] + [(r, z0)]; pts = [CB + V((x, y, z)) for x, z in o] + [CB + V((x * .84, y - t, max(z * .84, z0 + .02))) for x, z in o]; p = hull(pts, col); p.bm.normal_update()
    return drop(p.paint(edge, lambda c, n: n.y > -.8), lambda c, n: n.y > .6)
m.add(half_disc(.52, -.14, .10, METAL, METAL_D), 'comb'); m.add(half_disc(.36, -.24, .05, SUN, METAL), 'comb')

# ------------------------------------------------------------------ wings (spread, seen from the front)
segs = lambda *n: along(rig.seg(*n))
arm = tube([S0, S1, S2, S3], [.36, .30, .25, .13], 6, TEAL_D); m.both(arm, segs('wingL1', 'wingL2', 'wingL3'))
for i in range(5):
    a = rad(PA[i]); q = quill(PB[i], (cos(a), 0, -sin(a)), PL[i], .27, .06, (sin(a), 0, cos(a)), [NAVY_D, NAVY, NAVY, TEAL_L if i % 2 else TEAL, TEAL_L] if i < 4 else [NAVY_D, NAVY, NAVY, GOLD2, GOLD2], droop=(0, 0, -.10), zig=.12); m.both(q, f'primL{i + 1}')
for i in range(5):          # coverts in front of them, and darker ones behind
    x = 1.34 + .40 * i; z = 3.78 - .07 * max(0, i - 1); a = rad(82 - 11 * i); bone = 'wingL1' if x < 1.7 else 'wingL2' if x < 2.55 else 'wingL3'
    m.both(lay(leaf(.62, 1.08 - .05 * i, TEAL if i % 2 else '#1cb5a4', TEAL_L, t=.07, lw=.8), (x, -.26 - .02 * (i % 2), z), (0, -1, .08), down=(cos(a), 0, -sin(a)), lift=4), bone)
    m.both(lay(leaf(.62, .98 - .05 * i, TEAL_D, TEAL, t=.06, lw=.8), (x, .24 + .02 * (i % 2), z), (0, 1, .08), down=(cos(a), 0, -sin(a)), lift=3), bone)
D0 = (.60, 0, -.80)         # this way is down when the wing is folded
m.both(lay(leaf(1.18, 1.30, NAVY, METAL, t=.13, ridge=.10, bev=.09), (1.02, -.36, 4.02), (.05, -1, .22), down=D0, lift=5), 'wingL1')
big = leaf(1.02, .98, NAVY_L, METAL, t=.15, ridge=.10, bev=.09); chop(big, (.36, 0, -.50), (.8, -.1, -.45), STONE)
m.add(lay(big, (.92, -.50, 4.12), (.0, -1, .30), down=D0, lift=7), 'wingL1')
m.add(lay(leaf(.62, .60, METAL, METAL_D, t=.12, ridge=.08, bev=.06), (.86, -.64, 4.10), (.0, -1, .34), down=D0, lift=8), 'wingL1')
m.add(lay(leaf(.74, .74, NAVY_L, METAL, t=.14, ridge=.09, bev=.08), (.92, -.50, 4.10), (.0, -1, .30), down=D0, lift=7).mirror(), 'wingR1')

# ------------------------------------------------------------------ tail
for i, (n, phi, L) in enumerate(TAIL):
    pts = [tailpath(phi, L, u) for u in (0, .16, .40, .63, .82, 1)]; s = V((cos(rad(phi)), 0, -sin(rad(phi)))); odd = n[-1] in '13'
    cols = [NAVY_D, NAVY, NAVY, TEAL, GOLD2, GOLD2] if odd else [NAVY_D, TEAL_D, TEAL_D, NAVY_L, TEAL_L, TEAL_L]; ws = (.13, .27, .36, .33, .22, 0); zg = (0, .06, 0, .16, .13, 0)
    f = loft([R(p + V((0, .05 * (i % 2), 0)), .92 * w, .085 * (w / .34) ** .5 if w else 0, col=c, zig=z) for p, w, c, z in zip(pts, ws, cols, zg)], 6, NAVY, side=s, start=0); m.add(f, segs('tl_' + n, 'tt_' + n))

# ------------------------------------------------------------------ legs
thigh = loft([R((.60, .10, 2.72), .46, .52), R((.70, .20, 2.30), .57, .62), R((.80, .40, 1.86), .43, .46), R((.86, .54, 1.52), .27, .28, col=GOLD2, zig=.09), R((.87, .56, 1.30), .20, .20)], 8, TEAL, flat=True, stagger=False, jit=.02, seed=6); tsk = Skin(thigh); m.both(thigh, along(rig.seg('thighL', 'shinL'), .12))
for a, z, w, h in ((60, 2.42, .74, .95), (12, 2.36, .66, .82), (115, 2.40, .70, .9)): p, n = tsk.at(a, z, .25, .70); m.both(lay(leaf(w, h, NAVY if a == 60 else TEAL, TEAL_L, t=.08, bend=.8), p, n, lift=9), 'thighL')
m.both(loft([R((.87, .60, 1.42), .20, .22), R((.88, .46, 1.02), .145, .16), R((.90, .28, .62), .135, .15), R((.92, .12, .28), .21, .23), R((.92, .06, .08), .24, .28)], 6, BK_D, start=0), along(rig.seg('shinL', 'footL'), .2))
for z, y, h in ((1.36, .44, .50), (.96, .27, .50)): m.both(leaf(.36, h, METAL, METAL_D, t=.07, ridge=.06, bev=.04, bend=.3).rot(24, 0, 0).move(.88, y - .06, z), 'shinL')
m.both(spike((.91, .34, .70), (.91, .92, .86), .10, 4, bend=(0, .02, -.08), col=CLAW), 'shinL')
def toe(L, k=1):
    p = join(hull([(sx * .13, .12, 0) for sx in (1, -1)] + [(sx * .10, .10, .26) for sx in (1, -1)] + [(sx * .145, -L * .5, 0) for sx in (1, -1)] + [(sx * .10, -L * .42, .27) for sx in (1, -1)] + [(0, -L * .3, .31)], BK),
             hull([(sx * .115, -L * .42, 0) for sx in (1, -1)] + [(sx * .085, -L * .46, .20) for sx in (1, -1)] + [(sx * .10, -L * .95, 0) for sx in (1, -1)] + [(sx * .06, -L * .90, .17) for sx in (1, -1)] + [(0, -L * .8, .22)], BK_D),
             loft([R((0, -L * .84, .09), .085, .085), R((0, -L * 1.08, .115), .06, .07), R((0, -L * 1.34, .0), 0)], 4, CLAW, start=0)); return drop(p, lambda c, n: n.z < -.95).scale(k)
for a, L in ((0, .88), (36, .74), (-36, .74)): m.both(toe(L).rot(0, 0, a).move(.92, -.06, 0), 'toeL')
m.both(toe(.52, .9).rot(0, 0, 172).move(.92, .20, 0), 'footL')
m.build(ao=.66, light=.09)
rig.bind(m.obj)

# ------------------------------------------------------------------ what is hidden most of the time: the glowing pouch, the burning crown, and who sits inside
x = Model('extras')
pouch = blob((.64, .56, .62), (0, -1.16, 3.98), 2, .07, 16, 3, SUN); pouch.patch((0, -1.72, 4.0), (0, -1, 0), [(-.30, -.05), (-.10, -.12), (-.14, -.36), (.04, -.14), (.24, -.22), (.16, .02), (.30, .20), (.05, .12), (-.08, .34), (-.10, .08)], HOT, depth=.6); x.add(pouch, 'throat')
for i in range(11): a = -100 + 20 * i; x.add(ray(a, (1.75 if i % 2 else 2.15) - .003 * abs(a), .15 if i % 2 else .20, .22, (C('#ff9a2e', 'glow'), HOT) if i % 2 else (SUN, HOT), r0=.3, dep=.4, mid=.34), 'blaze')
FUR, FUR_D = '#ffd640', '#f7a52c'
x.add(hull([(.17 * sx, y, z) for sx in (1, -1) for y, z in ((-.20, .20), (.16, .18), (-.24, .36), (.24, .40), (-.16, .52), (.12, .52))] + [(.27 * sx, y, z) for sx in (1, -1) for y, z in ((-.06, .24), (.06, .40), (-.08, .44))] + [(0, -.27, .32), (0, .38, .50), (0, .08, .13)], FUR).paint(CREAM, lambda c, n: n.y < -.55 and c.z < .42), 'chick')
x.both(leaf(.22, .30, FUR_D, GOLD3, t=.03, ridge=.03, bev=.02).rot(0, 0, 80).rot(28, 0, 0).move(.25, -.02, .47), 'chick')
x.add(hull([(.15 * sx, y, z) for sx in (1, -1) for y, z in ((-.20, .58), (.10, .56), (-.18, .86), (.08, .84))] + [(.23 * sx, y, z) for sx in (1, -1) for y, z in ((-.12, .62), (.02, .66), (-.10, .80))] + [(0, -.26, .70), (0, .17, .72), (0, -.05, .93)], FUR), 'ckhead')
x.add(hull([(-.08, -.22, .70), (.08, -.22, .70), (0, -.24, .77), (0, -.24, .64), (0, -.42, .69)], GOLD1), 'ckhead')
x.both(tile([(-.055, -.07), (.055, -.07), (.07, .02), (.02, .09), (-.05, .06)], .02, .008, INK).rot(0, 0, 32).move(.135, -.215, .785), 'ckhead')
for a, L in ((-34, .16), (0, .22), (34, .16)): x.add(spike((sin(rad(a)) * .03, -.05, .90), (sin(rad(a)) * L, -.05, .90 + cos(rad(a)) * L), .06, 4, col=CORAL, segs=2), 'ckhead')
x.both(join(tube([(.10, 0, .20), (.10, .01, .05)], .025, 4, GOLD1), hull([(.05, -.10, 0), (.15, -.10, 0), (.10, .04, 0), (.10, 0, .05)], GOLD1)), 'ckleg_L')
x.build(ao=.4, ground=False); rig.bind(x.obj)

# ------------------------------------------------------------------ props: they are stored tiny (x .001)
def prop(name, part): q = Model(name); q.add(part); q.build(ao=.4, ground=False, light=.05); q.obj.scale = (.001,) * 3; return q.obj
egg = loft([R((0, 0, -.62), .20), R((0, 0, -.44), .40), R((0, 0, -.12), .50, turn=8), R((0, 0, .22), .43), R((0, 0, .50), .25, turn=10), R((0, 0, .66), 0)], 8, CREAM, stagger=True, flat=True)
egg.zigzag((0, 0, -.16), (0, 0, 1), .49, .09, 6, above=NAVY); egg.zigzag((0, 0, .13), (0, 0, 1), .45, .08, 6, above=GOLD3)
egg.patch((0, -.30, .36), (0, -1, .55), [(-.05, -.26), (.05, -.10), (.20, -.12), (.08, .02), (.16, .18), (-.01, .10), (-.12, .20), (-.08, .0), (-.24, -.08), (-.08, -.10)], SUN, depth=.4); prop('egg', clean(egg))
prop('feather', loft([R((0, .75, 0), .05, .05), R((0, .45, 0), .20, .055, col=NAVY), R((0, -.05, 0), .27, .065, col=TEAL, zig=.09), R((0, -.45, 0), .21, .055, col=SUN, zig=.08), R((0, -1.0, 0), 0)], 6, NAVY_D, start=0))
bm = bmesh.new(); vs = [bm.verts.new((sin(pi * i / 5) * (.34 if i % 2 == 0 else .15), 0, cos(pi * i / 5) * (.34 if i % 2 == 0 else .15))) for i in range(10)]; fr, bk = bm.verts.new((0, -.10, 0)), bm.verts.new((0, .10, 0))
for i in range(10): bm.faces.new((vs[i], vs[(i + 1) % 10], fr)); bm.faces.new((vs[(i + 1) % 10], vs[i], bk))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); prop('star', Part(bm, C('#ffd93b', 'glow')))

# ------------------------------------------------------------------ poses
def P(hl=T, h=T, c=T, n1=T, n2=T, hd=T, jaw=0): return {'hips': {'l': hl, 'r': h}, 'chest': c, 'neck1': n1, 'neck2': n2, 'head': hd, 'jaw': (jaw, 0, 0)}


FOLD = [34, 29, 24, 19, 14]
def wings(o=0, up=0, fwd=0, tw=0, sides='LR', fan=0, bend=0):
    """o = 0 folded at his sides .. 1 spread; up = degrees above level, fwd = swept to the front, tw = leading edge up (-) or down (+), fan = blades further apart, bend = hands down"""
    d, c = {}, 1 - o
    for s in sides:
        k = 1 if s == 'L' else -1; d[f'wing{s}1'] = {'r': (tw, k * (46 * c - up), k * (74 * c - fwd)), 's': 1 - .10 * c}; d[f'wing{s}2'] = (0, k * (-30 * c + bend), 0); d[f'wing{s}3'] = (0, k * (14 * c + bend), 0)
        for i in range(5): d[f'prim{s}{i + 1}'] = (0, -k * ((PA[i] - FOLD[i] + (30 if i < 3 else 16)) * c + fan * (i - 2)), k * -2 * i * c)
    return d


def eyes(lid=0, brow=0, up=0, look=T, cross=0, ps=1):
    """lid: -1 shut .. 0 vain .. 1 wide; brow: degrees (+ = angry), up in metres; look = (to its left, up)"""
    a, b = cos(rad(EYA)), sin(rad(EYA)); l, r = look[0] - cross, look[0] + cross
    return {'lidL': {'l': (0, 0, .17 * lid)}, 'lidR': {'l': (0, 0, .17 * lid)}, 'browL': {'r': (0, -brow, 0), 'l': (0, 0, up)}, 'browR': {'r': (0, brow, 0), 'l': (0, 0, up)}, 'pupL': {'l': (l * a, l * b, look[1]), 's': ps}, 'pupR': {'l': (r * a, -r * b, look[1]), 's': ps}}


def tails(x=0, z=0, spread=1):
    """the whole fan: x = tipped back, z = swung to its left, spread = 1 as built"""
    return {'tl_' + n: (x, phi * (spread - 1), z) for n, phi, _ in TAIL}


def fk(pose, bone, pt):
    ch = []; b = bone
    while b: ch.append(b); b = rig.parent[b]
    M = Matrix.Identity(4)
    for b in reversed(ch):
        p = pose.get(b, T); p = p if isinstance(p, dict) else {'r': p}; h = rig.head[b]
        M = M @ Matrix.Translation(h + V(p.get('l', T))) @ Euler([rad(a) for a in p.get('r', T)], 'XYZ').to_matrix().to_4x4() @ Matrix.Translation(-h)
    return M @ V(pt)


def reach(y, z, hl, guess, pitch, side=T, jaw=0):
    """a pose in which the point of his beak is at (0, y, z) and the beak looks `pitch` degrees down; guess = lean of hips, chest, neck1, neck2, head"""
    w = [1.6, 1.2, .8, .8, .5]; g = np.array(guess, float); v = g.copy()
    def pose(q): return P(hl, (q[0], 0, 0), (q[1], 0, 0), (q[2], 0, 0), (q[3], 0, 0), (q[4], 0, 0), jaw)
    def res(q): p = fk(pose(q), 'head', BEAK); return np.array([(p.y - y) * 60, (p.z - z) * 60, (sum(q) - pitch) * .25] + [(a - b) * k * .12 for a, b, k in zip(q, g, w)])
    for _ in range(40): r = res(v); J = np.array([(res(v + np.eye(5)[i] * .5) - r) / .5 for i in range(5)]).T; v = v - np.linalg.solve(J.T @ J + np.eye(5) * 1e-3, J.T @ r) * .8
    p = fk(pose(v), 'head', BEAK); print(f'  beak at {p.y:.2f} {p.z:.2f}, pitch {sum(v):.0f}: ' + ' '.join(f'{a:.0f}' for a in v)); return pose(v)


HIDE = {'throat': {'s': .01}, 'blaze': {'s': .01}, 'chick': {'s': .01}}
ST = {**P(), **wings(), **eyes(), **HIDE, **tails(), 'toeL': T, 'toeR': T}
def A(name, dur, keys, **k):
    """a clip that starts in his stand (whatever the first key does not say)"""
    keys = sorted(keys, key=lambda q: q[0]); f = [q for q in keys if q[0] < 1e-6]; first = {}
    for q in f: first.update(q[1])
    rig.act(name, dur, [(0, {**ST, **first})] + [q for q in keys if q[0] >= 1e-6], **k)


def lerpose(a, b, t):
    """between two poses"""
    o = {}
    for n in a:
        p, q = a[n], b.get(n, a[n]); p = p if isinstance(p, dict) else {'r': p}; q = q if isinstance(q, dict) else {'r': q}; e = {}
        for c in p:
            u, v = p[c], q.get(c, p[c]); e[c] = u + (v - u) * t if isinstance(u, (int, float)) else tuple(i + (j - i) * t for i, j in zip(u, v))
        o[n] = e
    return o


def shift(p, l=T, **r):
    """a pose with the hips moved and some bones turned a little more"""
    o = {k: (dict(v) if isinstance(v, dict) else {'r': v}) for k, v in p.items()}; o['hips']['l'] = tuple(a + b for a, b in zip(o['hips']['l'], l))
    for n, v in r.items(): o[n]['r'] = tuple(a + b for a, b in zip(o[n].get('r', T), v))
    return o


FEET = lambda l, r=None: {'footL': path(l), 'footR': path(r or [(k[0], (-k[1][0], *k[1][1:3], *(k[1][3:4] or (0,)), *(-q for q in k[1][4:6]), *k[1][6:]), *k[2:]) for k in l])}
STAND = {'footL': still, 'footR': still}

# ------------------------------------------------------------------ standing and strutting
bre = [(3.2 * i / 8, {'hips': {'l': (0, 0, -.05 - .035 * cos(pi * i / 2)), 'r': (1.2 * sin(pi * i / 2 + .6), 0, 0)}, 'chest': {'r': (-2.2 * cos(pi * i / 2), 0, 0), 's': 1 + .018 * cos(pi * i / 2 + .5)}, 'neck1': (2 * cos(pi * i / 2 - .5), 0, 0)}) for i in range(9)]
L1, L2 = {'neck2': (0, 0, 16), 'head': (4, -13, 20)}, {'neck2': (-2, 0, -14), 'head': (-5, 10, -19)}
A('idle', 3.2, bre + [(.55, {'neck2': T, 'head': T}), (.64, L1, 'out'), (1.30, L1), (1.40, L2, 'out'), (2.20, L2), (2.32, {'neck2': T, 'head': T}, 'back'), (3.2, {'neck2': T, 'head': T}),
    (.60, eyes()), (.68, eyes(.35, 4, 0, (.06, .0))), (1.28, eyes(.3, 4, 0, (.06, .0))), (1.34, eyes(-1)), (1.42, eyes(.35, 6, 0, (-.06, .0))), (2.2, eyes(.2, 5, 0, (-.06, 0))), (2.28, eyes(-1)), (2.40, eyes(-.1)), (3.2, eyes())], loop=True, feet=STAND)

MV, MD = 3.2, .84           # he struts: high knees, the head stands still in the air and then jerks forward
def bob(u): u %= 1; return 1 - 2 * u / .68 if u < .68 else -1 + 2 * smooth((u - .68) / .32)
walk = [(MD * i / 16, {'hips': {'l': (.11 * sin(2 * pi * i / 16), 0, -.10 + .10 * abs(sin(2 * pi * i / 16 + .5)) ** 1.2), 'r': (3 + 2 * sin(4 * pi * i / 16), -4.5 * sin(2 * pi * i / 16), -6 * cos(2 * pi * i / 16))}, 'chest': (-2 * sin(4 * pi * i / 16), 3 * sin(2 * pi * i / 16), 5 * cos(2 * pi * i / 16)),
    'neck1': (4 + 15 * bob(i / 8 + .1), 0, 0), 'neck2': (-3 - 12 * bob(i / 8 + .1), 0, 0), 'head': (-3 - 5 * bob(i / 8 + .06), 0, 2 * cos(2 * pi * i / 16)), **eyes(.1, 3)}) for i in range(17)]
toes = [(MD * u, {'toeL': (a, 0, 0)}) for u, a in ((0, 0), (.5, 0), (.60, 18), (.76, 58), (.9, 10), (1, 0))] + [(MD * u, {'toeR': (a, 0, 0)}) for u, a in ((0, 0), (.10, 18), (.26, 58), (.4, 10), (.5, 0), (1, 0))]
A('move', MD, walk + toes, loop=True, feet={'footL': stride(MV, MD, .56, .62, 0, 0, 38, 10), 'footR': stride(MV, MD, .56, .62, .5, 0, 38, 10)})

# ------------------------------------------------------------------ peck, peck, PECK - and stuck
W1 = {**P((0, .30, .08), (-13, 0, 0), (-10, 0, 0), (-26, 0, 0), (-14, 0, 0), (36, 0, 0), 12), **wings(.18, 8), **eyes(.9, 10)}
H1 = {**reach(-3.60, .10, (0, -.45, -.50), (30, 12, 22, 8, -5), 68), **wings(.42, 22, -30), **eyes(.4, 12)}
W3 = {**P((0, .38, .22), (-20, 0, 0), (-13, 0, 0), (-32, 0, 0), (-20, 0, 0), (48, 0, 0), 34), **wings(.85, 58, -12, -14), **eyes(1, 14, .03)}
hit3 = reach(-3.90, -.42, (0, -.62, -.62), (36, 14, 24, 6, -4), 76); H3 = {**hit3, **wings(.9, -6, 34, 20), **eyes(-1, 10)}
tug = lambda y, z, w, e: {**reach(-3.90, -.42, (0, y, z), (20, 12, 34, 12, 2), 74), **w, **e}
G1, G2 = tug(-.20, -.16, wings(.7, -34, 20), eyes(1, -14, .06, T, .0, .7)), tug(-.55, -.55, wings(.6, 26, 0), eyes(.9, -10, .05, T, .07, .8))
POP = {**P((0, .62, .10), (-22, 0, 0), (-12, 0, 0), (-34, 0, 0), (-20, 0, 0), (20, 0, 0), 26), **wings(.8, 40, -20), **eyes(1, -12, .06, T, .06, .7)}
shake = lambda t0, n, a=24, dt=.085: [(t0 + dt * i, {'neck2': (0, 0, a * .4 * (1 if i % 2 else -1) * (1 - i / n)), 'head': (0, 8 * (1 if i % 2 else -1) * (1 - i / n), a * (1 if i % 2 else -1) * (1 - i / n))}) for i in range(n)]
A('peck', 4.4, [(.50, W1, 'out'), (.68, shift(W1, (0, .05, .03)), 'lin'), (.75, H1, 'in'), (.84, shift(H1, (0, -.02, .05))), (1.12, shift(W1, (0, -.05, -.02), hips=(0, 0, 5))), (1.28, shift(W1, (0, 0, .02), hips=(-2, 0, 5)), 'lin'), (1.35, H1, 'in'), (1.44, shift(H1, (0, -.02, .05))),
    (1.98, W3, 'out'), (2.22, shift(W3, (0, .04, .05), head=(6, 0, 0)), 'lin'), (2.30, H3, 'in'), (2.36, shift(H3, (0, .04, .10))), (2.44, H3), (2.62, {**G2, **eyes(1, -16, .08, T, .1, .6)}), (2.86, G1, 'out'), (3.0, G2), (3.22, G1, 'out'), (3.34, G2), (3.58, shift(G1, (0, .10, .05)), 'out'), (3.70, G2), (3.82, POP, 'snap'),
    (4.02, {**P((0, .2, -.12), (-4, 0, 0), T, (-6, 0, 0)), **wings(.2), **eyes(-1)}), *shake(4.0, 5, 20, .075), (4.4, ST)],
  feet=FEET([(0, T), (.55, T), (.60, (0, 0, .12)), (.70, (0, -.30, 0)), (1.60, (0, -.30, 0)), (1.98, (0, -.30, .10, 18)), (2.22, (0, -.30, .12, 20)), (2.30, (0, -.42, 0)), (3.76, (0, -.42, 0)), (3.84, (.05, -.1, .16)), (3.96, T), (4.4, T)], [(0, T), (1.15, T), (1.20, (0, 0, .12)), (1.32, (0, -.30, 0)), (1.60, (0, -.30, 0)), (1.98, (0, -.10, .10, 18)), (2.22, (0, -.10, .12, 20)), (2.30, (0, -.05, 0)), (3.76, (0, -.05, 0)), (3.86, (-.05, .1, .2)), (3.98, T), (4.4, T)]))

# ------------------------------------------------------------------ cock-a-doodle-DOOO (its three small beats are at .66, .86 and 1.04, the big one at 1.30)
IN = {**P((0, .40, .04), (-17, 0, 0), (-13, 0, 0), (-19, 0, 0), (-9, 0, 0), (30, 0, 0), 5), **wings(.40, 14, -24), **eyes(.1, 2, .03)}; IN['chest'] = {'r': (-13, 0, 0), 's': 1.10}
OUT = {**P((0, -.36, -.34), (22, 0, 0), (9, 0, 0), (22, 0, 0), (4, 0, 0), (-30, 0, 0), 48), **wings(.95, 16, -52, -10, fan=6), **eyes(-1, -8, .05)}; OUT['chest'] = {'r': (9, 0, 0), 's': .98}
PROUD = {**P((0, .16, .02), (-8, 0, 0), (-8, 0, 0), (-8, 0, 0), (4, 0, 0), (-10, 0, 0), 0), **wings(.12), **eyes(-1, -14, .05)}
beat = lambda t, a: [(t, {'jaw': (4, 0, 0)}), (t + .05, {'jaw': (a, 0, 0), 'head': (22, 0, 0)}), (t + .13, {'jaw': (6, 0, 0), 'head': (30, 0, 0)})]
A('crow', 4.0, [(.30, {**P((0, .1, -.16), (2, 0, 0), T, (4, 0, 0), T, (10, 0, 0)), **wings(.1), **eyes(-.3)}, 'out'), (.62, {k: v for k, v in lerpose(ST, IN, .75).items() if k not in ('jaw', 'head')}), (.62, {'head': (28, 0, 0)}), (1.22, {k: v for k, v in IN.items() if k not in ('jaw', 'head')}, 'out'), *beat(.66, 20), *beat(.86, 18), *beat(1.04, 24),
    (1.31, OUT, 'back'), *[(1.40 + .1 * i, shift(OUT, (.02 * (-1) ** i, 0, .02 * (i % 2)), neck2=(1.6 * (-1) ** i, 0, 1.5 * (-1) ** i), head=(-2.5 * (-1) ** i, 0, 0))) for i in range(11)], (2.62, shift(OUT, (0, .1, .08))), (2.86, PROUD, 'out'), (3.10, shift(PROUD, head=(8, 0, 8))), (3.30, shift(PROUD, head=(-3, 0, -6))), (3.62, {**PROUD, **eyes(-.2)}), (4.0, ST),
    (.30, {'throat': {'s': .01}}), (.60, {'throat': {'s': .62}}, 'out'), (.72, {'throat': {'s': .55}}), (.88, {'throat': {'s': .82}}), (.96, {'throat': {'s': .74}}), (1.22, {'throat': {'s': 1.12}}), (1.34, {'throat': {'s': 1.3}}, 'back'), *[(1.45 + .1 * i, {'throat': {'s': 1.18 + .12 * (i % 2)}}) for i in range(10)], (2.66, {'throat': {'s': .5}}), (2.82, {'throat': {'s': .01}})],
  feet=FEET([(0, T), (1.2, T), (1.30, (0, -.05, .06, 14)), (2.5, (0, -.05, .06, 14)), (2.75, T), (4.0, T)]))

# ------------------------------------------------------------------ throwing feathers: twice, then he calls them back
R1 = {**P((0, .24, .10), (-14, 0, 0), (-9, 0, 0), (-10, 0, 0), T, (22, 0, 0), 8), **wings(1, 66, -20, -22, fan=8), **eyes(.8, 10)}
D1 = {**P((0, -.34, -.36), (20, 0, 0), (8, 0, 0), (6, 0, 0), T, (-22, 0, 0), 20), **wings(1, -34, 74, 24, fan=-4), **eyes(.9, 14)}
CALL = {**P((0, .30, -.10), (-12, 0, 0), (-10, 0, 0), (-12, 0, 0), (-6, 0, 0), (24, 0, 0), 10), **wings(.62, 34, -40, 0, fan=5), **eyes(.6, 12)}
A('fan', 4.4, [(.58, R1, 'out'), (.88, shift(R1, (0, .06, .04), wingL1=(0, -7, 0), wingR1=(0, 7, 0)), 'lin'), (.97, D1, 'in'), (1.10, shift(D1, (0, -.04, -.06), wingL1=(0, 6, -10), wingR1=(0, -6, 10))), (1.62, shift(R1, hips=(0, 0, -6)), 'out'), (1.84, shift(R1, (0, .06, .04), hips=(0, 0, -8)), 'lin'), (1.93, D1, 'in'), (2.08, shift(D1, (0, -.04, -.06), wingL1=(0, 6, -10), wingR1=(0, -6, 10))),
    (2.60, {**P((0, .05, -.05), (2, 0, 0)), **wings(.25), **eyes(.2, 4)}), (2.95, {**P((0, -.1, -.2), (10, 0, 0), (4, 0, 0), T, T, (-12, 0, 0)), **wings(.9, 6, 40, 0), **eyes(.7, 8)}, 'out'), (3.30, shift(D1, (0, .2, .2), wingL1=(0, -20, 0), wingR1=(0, 20, 0))), (3.45, CALL, 'back'), (3.95, shift(CALL, (0, 0, -.03))), (4.4, ST)], feet=STAND, drag={f'prim{s}{i}': .02 * i for s in 'LR' for i in (3, 4, 5)})

# ------------------------------------------------------------------ gust: a hop back, three beats of the wings (1.00, 1.55, 2.10), then he is out of breath
UPW = {**P((0, .12, -.22), (-10, 0, 0), (-6, 0, 0), (4, 0, 0), T, (6, 0, 0), 10), **wings(1, 72, -14, -18, fan=6), **eyes(.6, 12)}
DNW = {**P((0, -.10, .16), (14, 0, 0), (6, 0, 0), (2, 0, 0), T, (-14, 0, 0), 22), **wings(1, -46, 58, 30, fan=-3, bend=10), **eyes(.4, 14)}
pant = lambda t, k: [(t, {**P((0, -.12, -.30 - .02 * k), (16, 0, 0), (6 + 3 * k, 0, 0), (20, 0, 0), (6, 0, 0), (-24 + 3 * k, 0, 0), 26 + 8 * k), **wings(.40, -30, 10), **eyes(-.35, -14, .04)})]
A('gust', 3.9, [(.16, {**P((0, -.1, -.45), (10, 0, 0)), **wings(.5, 20), **eyes(.5, 8)}), (.32, {**P((0, .1, .55), (-10, 0, 0)), **wings(.95, 40), **eyes(.6, 8)}), (.52, {**P((0, .1, -.34), (4, 0, 0)), **wings(1, 30), **eyes(.6, 10)}), (.86, UPW, 'out'), (.94, shift(UPW, (0, .02, .03)), 'lin'), (1.02, DNW, 'in'), (1.12, shift(DNW, (0, 0, .05))), (1.42, UPW), (1.49, shift(UPW, (0, .02, .03)), 'lin'), (1.57, DNW, 'in'), (1.67, shift(DNW, (0, 0, .05))), (1.97, UPW), (2.04, shift(UPW, (0, .02, .03)), 'lin'), (2.12, DNW, 'in'), (2.24, shift(DNW, (0, 0, .05))),
    *pant(2.55, 0), *pant(2.70, 1), *pant(2.86, 0), *pant(3.02, 1), *pant(3.18, 0), *pant(3.34, 1), *pant(3.48, 0), (3.9, ST)],
  feet=FEET([(0, T), (.18, T), (.30, (0, 0, .75, 25)), (.46, (.06, 0, 0)), (3.5, (.06, 0, 0)), (3.9, T)]), drag={f'prim{s}{i}': .018 * i for s in 'LR' for i in range(1, 6)})

# ------------------------------------------------------------------ eggs: pressing hard, then pop, pop, pop (.95, 1.25, 1.55) and a proud look back
SQ = {**P((0, .30, -.92), (8, 0, 0), (-6, 0, 0), (-14, 0, 0), (-10, 0, 0), (18, 0, 0), 0), **wings(.22, 10), **eyes(-1, 16, -.02), **tails(-14, 0, 1.15)}
pp = lambda t, e: [(t - .06, shift(SQ, (0, 0, -.06))), (t, {**shift(SQ, (0, -.10, .26), hips=(10, 0, 0), head=(-10, 0, 0)), 'jaw': (24, 0, 0), **e, **tails(-34, 0, 1.3)}, 'snap'), (t + .14, SQ)]
A('lay', 3.1, [(.40, SQ, 'out'), *[(.45 + .055 * i, shift(SQ, (.035 * (-1) ** i, 0, -.02 * (i % 2)), head=(0, 3 * (-1) ** i, 0))) for i in range(8)], *pp(.95, eyes(1, -18, .09, T, 0, .6)), *pp(1.25, eyes(1, -12, .06, T, 0, .7)), *pp(1.55, eyes(1, -18, .09, T, 0, .6)),
    (2.02, {**P((0, .1, -.12), (0, 0, 10), (0, 0, 16), (0, 0, 26), (0, 0, 24), (8, 0, 34), 0), **wings(.1), **eyes(-.15, -10, .04, (.09, -.04)), **tails()}, 'out'), (2.55, {**P((0, .1, -.08), (0, 0, 10), (0, 0, 16), (0, 0, 26), (0, 0, 24), (2, 0, 34), 0), **eyes(-.5, -12, .05, (.09, -.04))}), (3.1, ST)], feet=STAND)

# ------------------------------------------------------------------ the tail cuts everything behind him (.80)
A('tail', 2.2, [(.42, {**P((0, 0, -.20), (0, 0, -34), (0, 0, -6), (0, 0, 44), (4, 0, 42), (6, 0, 40), 6), **wings(.1), **eyes(.4, 12, 0, (.1, 0)), **tails(20, -26, 1.1)}, 'out'), (.72, {**P((0, 0, -.26), (0, 0, -42), (0, 0, -8), (0, 0, 46), (4, 0, 44), (6, 0, 42), 6), **tails(38, -34, 1.1)}, 'lin'), (.86, {**P((0, -.05, -.18), (6, 0, 44), (0, 0, 10), (0, 0, -30), T, (0, 0, -30), 14), **wings(.5, 18), **eyes(.6, 12), **tails(52, 48, 1.15)}, 'inout'), (1.02, {**P((0, -.05, -.16), (6, 0, 50), (0, 0, 10), (0, 0, -30), T, (0, 0, -34), 8), **tails(44, 56, 1.1)}),
    (1.55, {**P((0, 0, -.08), (0, 0, 12)), **wings(.08), **eyes(.1, 4), **tails(6, 4)}), (2.2, ST)], feet=STAND, soft={k: v for k, v in SOFT.items() if not k.startswith('tl_')})

# ------------------------------------------------------------------ the sunrise dive: up at .62, down at 1.95 with the beak in the ground, free again at 4.2
def headfirst(tip, hr, neck, head, roll=0, jaw=0):
    p = P(T, (hr, 0, roll), (4, 0, 0), (neck, 0, 0), (neck * .6, 0, 0), (head, 0, 0), jaw); t = fk(p, 'head', BEAK); p['hips']['l'] = tuple(a - b for a, b in zip(tip, t)); return p
ND = lambda z=-.50, hr=150, r=0, y=-.15, jaw=0: headfirst((0, y, z), hr, -14, 90 - hr + 18, r, jaw)
CR = {**P((0, .1, -.95), (14, 0, 0), (4, 0, 0), (-14, 0, 0), (-14, 0, 0), (-24, 0, 0), 0), **wings(.75, -20, -30), **eyes(1, 8, 0, (0, .08))}
kick = lambda t, k: (t, {'thighL': (42 * k, 0, 8), 'shinL': (-46 * k - 10, 0, 0), 'footL': (30 * k, 0, 0), 'toeL': (30 + 20 * k, 0, 0), 'thighR': (-42 * k, 0, -8), 'shinR': (46 * k - 10, 0, 0), 'footR': (-30 * k, 0, 0), 'toeR': (30 - 20 * k, 0, 0)})
A('dive', 5.0, [(.42, CR, 'out'), (.56, shift(CR, (0, 0, -.05)), 'lin'), (.66, {**P((0, 0, 1.2), (-14, 0, 0), (-6, 0, 0), (-10, 0, 0), (-6, 0, 0), (-20, 0, 0), 20), **wings(1, -40, 10)}, 'in'), (.82, {**P((0, 0, 9), (-16, 0, 0), (-6, 0, 0), (-10, 0, 0), (-6, 0, 0), (-20, 0, 0), 20), **wings(1, 50, 0)}, 'lin'), (.98, {'hips': {'l': (0, 0, 26), 'r': (-10, 0, 0)}, **wings(.3, 10)}, 'lin'),
    (1.30, {**shift(ND(), (0, 0, 27)), **wings(.12, 0, -10), **eyes(1, 14)}, 'inout'), (1.70, {**shift(ND(), (0, 0, 27)), **wings(.12, 0, -10)}, 'lin'), (1.95, {**ND(-.75, 152), **wings(.2, 0, -10), **eyes(-1, 10)}, 'lin'), (2.02, {**ND(-.55, 147), **wings(.95, 24, 0, 0, fan=6)}, 'out'), (2.12, {**ND(-.70, 153), **wings(.75, -10)}), (2.26, {**ND(-.58, 149), **wings(.85, 6), **eyes(1, -16, .08, T, .1, .6)}),
    *[(2.5 + .25 * i, {**ND(-.56 - .05 * (i % 2), 149 + 3 * (-1) ** i, 5 * (-1) ** i), **wings(.75, 14 * (-1) ** i)}) for i in range(6)], (3.98, {**ND(-.72, 154), **wings(.95, 30)}), (4.10, {**ND(-.35, 140), **wings(1, -50)}, 'in'), (4.28, {**P((0, .2, 2.1), (66, 0, 0), (0, 0, 0), (-10, 0, 0), (-10, 0, 0), (-20, 0, 0), 30), **wings(1, 40), **eyes(1, -16, .08)}, 'lin'), (4.50, {**P((0, .1, -.62), (12, 0, 0), T, T, T, (-8, 0, 0), 10), **wings(.8, -20), **eyes(-1)}, 'in'), *shake(4.56, 5, 22, .08), (5.0, ST),
    (.66, {'thighL': (-20, 0, 0), 'shinL': (30, 0, 0), 'thighR': (-20, 0, 0), 'shinR': (30, 0, 0)}), (1.95, {'thighL': (-30, 0, 0), 'shinL': (50, 0, 0), 'thighR': (-36, 0, 0), 'shinR': (56, 0, 0)}), *[kick(2.12 + .16 * i, (-1) ** i * (.6 if i in (4, 5) else 1)) for i in range(12)], (4.12, {b + s: T for b in ('thigh', 'shin', 'foot', 'toe') for s in 'LR'})],
  feet=FEET([(0, T), (.60, T), (.68, (0, 0, .6, 40, 0, 0, 0)), (4.30, (0, 0, .3, 10, 0, 0, 0)), (4.44, T), (5.0, T)]))

# ------------------------------------------------------------------ a tantrum (at two thirds of his life): stamp, stamp, stamp, stamp, jump (2.0)
RG = lambda k: {**P((-.12 * k, 0, -.12), (6, 7 * k, 8 * k), (4, -4 * k, 0), (-6, 0, -6 * k), T, (8, -6 * k, -10 * k), 26), **wings(.7, 26 if k > 0 else 8, 0, 0, fan=4), **eyes(1, 18, -.02, T, 0, .6)}
A('rage', 2.8, [(.22, RG(1), 'out'), (.52, RG(-1)), (.82, RG(1)), (1.12, RG(-1)), (1.42, {**CR, **eyes(1, 18)}, 'out'), (1.74, {**P((0, 0, 1.7), (-16, 0, 0), (-8, 0, 0), (-16, 0, 0), (-8, 0, 0), (10, 0, 0), 40), **wings(1, 70, -10), **eyes(1, 18)}, 'out'), (1.86, {'hips': {'l': (0, 0, 1.7), 'r': (-10, 0, 0)}}), (2.0, {**P((0, -.1, -.95), (16, 0, 0), (6, 0, 0), (10, 0, 0), T, (-16, 0, 0), 30), **wings(1, -36, 20)}, 'in'), (2.12, {**P((0, -.1, -.75), (12, 0, 0), (4, 0, 0), (8, 0, 0), T, (-14, 0, 0), 24)}), (2.8, ST)],
  feet=FEET([(0, T), (.10, T), (.24, (.05, -.1, .75, 10)), (.40, T, 'in'), (.70, T), (.84, (.05, -.1, .75, 10)), (1.0, T, 'in'), (1.46, T), (1.72, (.1, 0, 1.5, 30)), (1.86, (.1, 0, 1.5, 20)), (2.0, (.12, 0, 0), 'in'), (2.5, (.12, 0, 0)), (2.8, T)], [(0, T), (.40, T), (.54, (-.05, -.1, .75, 10)), (.70, T, 'in'), (1.0, T), (1.14, (-.05, -.1, .75, 10)), (1.30, T, 'in'), (1.46, T), (1.72, (-.1, 0, 1.5, 30)), (1.86, (-.1, 0, 1.5, 20)), (2.0, (-.12, 0, 0), 'in'), (2.5, (-.12, 0, 0)), (2.8, T)]))

# ------------------------------------------------------------------ at the last third: he holds his breath until the comb catches fire (1.50)
HB = {**P((0, .1, -.80), (16, 0, 0), (8, 0, 0), (10, 0, 0), (10, 0, 0), (16, 0, 0), 0), **wings(.15, -6, 10), **eyes(-1, 18, -.03)}
SKY = {**P((0, .30, .18), (-18, 0, 0), (-14, 0, 0), (-18, 0, 0), (-14, 0, 0), (-26, 0, 0), 48), **wings(1, 36, -16, -10, fan=9), **eyes(1, 16)}
A('ignite', 3.4, [(.50, HB, 'out'), *[(.6 + .07 * i, shift(HB, (.02 * (-1) ** i * (1 + i * .2), 0, -.01 * i), head=(0, (2 + .5 * i) * (-1) ** i, 0))) for i in range(12)], (1.44, shift(HB, (0, 0, -.12)), 'lin'), (1.56, SKY, 'back'), *[(1.7 + .12 * i, shift(SKY, (0, 0, .02 * (i % 2)), neck2=(2 * (-1) ** i, 0, 0))) for i in range(8)], (2.85, {**P((0, .1, 0), (-4, 0, 0), (-4, 0, 0)), **wings(.3), **eyes(.8, 12)}), (3.4, {**ST, **eyes(.4, 8)}),
    *[(.9 + .1 * i, {'blaze': {'s': .10 + .22 * (i % 2)}}) for i in range(6)], (1.46, {'blaze': {'s': .2}}), (1.60, {'blaze': {'s': 1.5}}, 'back'), (2.0, {'blaze': {'s': 1.15}}), (2.4, {'blaze': {'s': 1.3}}), (3.4, {'blaze': {'s': 1.0}})], feet=FEET([(0, T), (1.45, T), (1.58, (0, 0, .10, 20)), (2.6, (0, 0, .10, 20)), (2.9, T), (3.4, T)]))

# ------------------------------------------------------------------ dizzy; and choking on his own song
sw = lambda i, n=16: 2 * pi * i / n
A('stun', 1.8, [(1.8 * i / 16, {**P((.16 * sin(sw(i)), .08 * cos(sw(i)), -.55 - .04 * cos(2 * sw(i))), (7 + 4 * cos(sw(i)), 7 * sin(sw(i)), 0), (4 * cos(sw(i) - .5), 5 * sin(sw(i) - .5), 0), (10 + 16 * cos(sw(i) - .9), 15 * sin(sw(i) - .9), 0), (4 + 10 * cos(sw(i) - 1.3), 12 * sin(sw(i) - 1.3), 0), (-8 + 10 * cos(sw(i) - 1.9), 16 * sin(sw(i) - 1.9), 0), 24 + 5 * sin(sw(i))), **wings(.55, -46 + 5 * sin(sw(i)), 10), **eyes(.7, -14, .05, (.05 * cos(sw(i)), .05 * sin(sw(i))), .10, .8), **tails(24, 0, 1.0)}) for i in range(17)], loop=True, feet={'footL': lambda t: (.16, -.10, 0, 0, 0, 14), 'footR': lambda t: (-.14, .08, 0, 0, 0, -12)})
CLUTCH = {**P((0, .16, -.30), (-6, 0, 0), (4, 0, 0), (-6, 0, 0), (6, 0, 0), (22, 0, 0), 12), **wings(.80, -26, 104, 30, bend=16), **eyes(1, -18, .09, T, .08, .55)}
cough = lambda t, k=1: [(t - .10, shift(CLUTCH, (0, .12, .10), neck1=(-14 * k, 0, 0), head=(-8 * k, 0, 0))), (t, {**shift(CLUTCH, (0, -.22 * k, -.16), hips=(16 * k, 0, 0), neck1=(22 * k, 0, 0), neck2=(8 * k, 0, 0), head=(-16, 0, 0)), 'jaw': (40, 0, 0)}, 'snap'), (t + .14, CLUTCH)]
SAG = lambda k: {**P((.10 * k, .05, -.72), (10, 7 * k, 0), (6, 5 * k, 0), (22, 12 * k, 0), (12, 9 * k, 0), (6, 14 * k, 0), 26), **wings(.55, -48, 14), **eyes(-.1, -16, .05, (.04 * k, .05), .11, .8), **tails(26, 0, .95)}
A('choke', 3.5, [(.12, {**CLUTCH, 'throat': {'s': 1.2}}, 'back'), *cough(.42), *cough(.80), *cough(1.30, 1.5), (1.62, SAG(1)), (1.95, SAG(-1)), (2.30, SAG(1)), (2.65, SAG(-1)), (2.95, SAG(.4)), (3.10, {**P((0, .1, -.1), (-6, 0, 0)), **eyes(-1), **wings(.2), **tails()}, 'out'), *shake(3.1, 5, 20, .075), (3.5, ST), (.30, {'throat': {'s': .7}}), (.42, {'throat': {'s': 1.15}}), (.62, {'throat': {'s': .6}}), (.80, {'throat': {'s': 1.0}}), (1.05, {'throat': {'s': .55}}), (1.26, {'throat': {'s': 1.0}}), (1.34, {'throat': {'s': .01}}, 'snap')], feet=FEET([(0, T), (1.4, T), (1.6, (.14, -.06, 0, 0, 0, 10)), (3.0, (.14, -.06, 0, 0, 0, 10)), (3.2, T), (3.5, T)]))

# ------------------------------------------------------------------ the entrance: a sunrise ... with eyes. Out of the ground at 2.1, crowing from 3.4 on
def Z(z, **k): return {'root': {'l': (0, 0, z)}, **k}
FLY = {**P((0, 0, 0), (-14, 0, 0), (-8, 0, 0), (-12, 0, 0), (-6, 0, 0), (0, 0, 0), 30), **wings(1, 62, -8, -10, fan=9), **eyes(1, 16, 0, T, 0, .7)}
A('intro', 4.8, [(0, {**Z(-7.05), **wings(.0), **eyes(-1, 0, .04)}), (1.15, Z(-5.62), 'lin'), (1.24, Z(-5.60)), (1.40, Z(-4.98), 'out'), (1.36, eyes(-1, 0, .04)), (1.44, eyes(1, -14, .06, (.10, 0))), (1.60, eyes(1, -14, .06, (.10, 0))), (1.66, eyes(1, -14, .06, (-.10, 0))), (1.80, eyes(1, -14, .06, (-.10, 0))), (1.88, eyes(.3, 16, -.02)), (1.86, {**Z(-4.98), 'head': T}), (2.02, {**Z(-5.35), 'head': (8, 0, 0)}, 'out'), (2.06, {**P(), **wings(0)}), (2.32, {**Z(1.9), **FLY}, 'out'), (2.42, Z(1.85)), (2.62, Z(0), 'in'), (2.50, shift(FLY, wingL1=(0, 40, 0), wingR1=(0, -40, 0))),
    (2.70, {**P((0, 0, -.85), (12, 0, 0), (6, 0, 0), (8, 0, 0), T, (-10, 0, 0), 10), **wings(.9, -34, 10), **eyes(.4, 14)}, 'out'), (3.24, {k: v for k, v in IN.items() if k not in ('jaw', 'head')}), *beat(2.76, 18), *beat(2.96, 18), *beat(3.14, 24), (3.42, SKY, 'back'), *[(3.52 + .1 * i, shift(SKY, (0, 0, .02 * (i % 2)), neck2=(2 * (-1) ** i, 0, 1.5 * (-1) ** i))) for i in range(8)], (4.45, PROUD), (4.8, ST),
    (2.8, {'throat': {'s': .01}}), (3.24, {'throat': {'s': 1.0}}), (3.42, {'throat': {'s': 1.25}}, 'back'), *[(3.52 + .1 * i, {'throat': {'s': 1.12 + .12 * (i % 2)}}) for i in range(8)], (4.40, {'throat': {'s': .01}})],
  feet=FEET([(0, T), (2.06, (0, 0, -.2, 0, 0, 0, 0)), (2.34, (0, 0, .4, 30, 0, 0, 0)), (2.60, T), (2.62, T), (3.36, T), (3.44, (0, 0, .10, 20)), (4.2, (0, 0, .10, 20)), (4.45, T), (4.8, T)][:1] + [(2.62, T), (3.36, T), (3.44, (0, 0, .10, 20)), (4.2, (0, 0, .10, 20)), (4.45, T), (4.8, T)]) if False else {f: (lambda t, g=path([(0, T), (3.36, T), (3.44, (0, 0, .10, 20)), (4.2, (0, 0, .10, 20)), (4.45, T), (4.8, T)]), r=path([(0, (-7.05,)), (1.15, (-5.62,), 'lin'), (1.24, (-5.60,)), (1.40, (-4.98,), 'out'), (1.86, (-4.98,)), (2.02, (-5.35,), 'out'), (2.32, (2.3,), 'out'), (2.42, (2.2,)), (2.62, (0,), 'in')]): (lambda v, z: (v[0], v[1], v[2] + (z if t < 2.62 else 0), v[3] + (28 if 2.2 < t < 2.5 else 0), 0, 0, 1))(g(t), r(t)[0])) for f in ('footL', 'footR')})

# ------------------------------------------------------------------ the end: one last song - only a squeak - then he tips over like a statue, breaks, and out runs the one who sat inside
OW = {**P((0, .55, -.10), (-18, 0, 8), (-10, 0, 6), (-20, 0, 0), (-10, 0, 0), (-6, 0, -10), 40), **wings(.9, 50, -16), **eyes(1, -18, .09, T, 0, .6)}
AHEM = {**P((0, .10, -.05), (-4, 0, 0), (-6, 0, 0), (-8, 0, 0), T, (12, 0, 0), 0), **wings(.1), **wings(.70, -34, 112, 20, 'R', bend=20), **eyes(-.6, -6, .03)}
SQK = {**P((0, .20, .16), (-14, 0, 0), (-10, 0, 0), (-14, 0, 0), (-8, 0, 0), (-10, 0, 0), 16), **wings(.35, 10, -20), **eyes(-1, -16, .06)}
HUH = {**P((0, .10, -.06), (-2, 0, 0), T, (2, 0, 0), T, (10, 14, 0), 4), **wings(.05), **eyes(1, -18, .09, (0, -.06), .06, .6)}
STIFF = {**P((0, .06, .02), (-4, 0, 0), (-4, 0, 0), (-4, 0, 0), T, (-8, 0, 0), 14), **wings(.10, 6), **eyes(.4, -16, .06, (0, .12), .0, .7)}
A('die', 4.1, [(.14, OW, 'out'), (.34, shift(OW, (0, .15, -.1), neck1=(8, 0, 10))), (.58, AHEM, 'out'), (.80, shift(IN, (0, -.1, 0)), 'out'), (.96, IN), (1.04, SQK, 'back'), (1.12, shift(SQK, (0, 0, .03))), (1.30, SQK), (1.42, HUH, 'out'), (1.62, {**HUH, **eyes(-1, -18, .09)}), (1.70, HUH), (1.80, STIFF, 'out'), (1.84, {'root': T}), (2.16, {'root': {'r': (0, 84, 0), 'l': (0, 0, .95)}}, 'in'), (2.24, {'root': {'r': (0, 78, 0), 'l': (0, 0, 1.15)}}, 'out'), (2.34, {'root': {'r': (0, 85, 0), 'l': (0, 0, .92)}}, 'in'), (2.50, {'hips': {'s': 1}}), (2.52, {'hips': {'s': .001}}, 'hold'),
    (.58, {'throat': {'s': .01}}), (.96, {'throat': {'s': 1.0}}), (1.06, {'throat': {'s': .25}}, 'snap'), (1.30, {'throat': {'s': .01}}),
    (2.48, {'chick': {'s': .01, 'l': (1.6, -.3, 0)}}), (2.62, {'chick': {'s': (1.3, 1.6, 1.3), 'l': (1.6, -.3, .5)}}, 'out'), (2.76, {'chick': {'s': (1.6, 1.0, 1.6), 'l': (1.6, -.3, 0)}}, 'in'), (2.86, {'chick': {'s': 1.4, 'l': (1.6, -.3, 0), 'r': T}}), (2.86, {'ckhead': T}), (2.92, {'ckhead': (0, 0, 40)}, 'out'), (3.04, {'ckhead': (0, 0, 40)}), (3.10, {'ckhead': (0, 0, -36)}, 'out'), (3.20, {'ckhead': (0, 0, -36)}), (3.26, {'ckhead': (-30, 0, 0)}, 'out'), (3.42, {'ckhead': (-34, 0, 0)}), (3.50, {'ckhead': T}),
    (3.46, {'chick': {'r': T, 'l': (1.6, -.3, 0)}}), (3.54, {'chick': {'r': (10, 0, 70), 'l': (1.5, -.3, .25)}}), *[(3.62 + .08 * i, {'chick': {'r': (14, 10 * (-1) ** i, 78), 'l': (1.6 + 1.05 * i, -.4 - .25 * i, .16 * (i % 2))}}, 'lin') for i in range(7)], *[(3.50 + .06 * i, {'ckleg_L': (60 * (-1) ** i, 0, 0), 'ckleg_R': (-60 * (-1) ** i, 0, 0)}) for i in range(11)]],
  feet=FEET([(0, T), (.12, T), (.24, (.05, .25, .1)), (.34, (.05, .35, 0)), (.50, (.05, .35, .08)), (.60, T), (1.80, T), (1.84, (0, 0, 0, 0, 0, 0, 0)), (4.1, (0, 0, 0, 0, 0, 0, 0))], [(0, T), (.24, T), (.34, (-.05, .2, .1)), (.44, (-.05, .30, 0)), (.60, (-.05, .30, .08)), (.70, T), (1.80, T), (1.84, (0, 0, 0, 0, 0, 0, 0)), (4.1, (0, 0, 0, 0, 0, 0, 0))]))
export('b_doodledoom')

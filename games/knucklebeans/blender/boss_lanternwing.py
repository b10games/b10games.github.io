"""LADY LANTERNWING: a moth as elegant as a duchess. Her wings are painted paper lanterns (dark blue ribs, glowing panes from amber to pink, a flame in the middle of each),
the hind wings run out into long ribbons with little lamps. Porcelain mask, jagged ruff, feather antennae, a gown of petals and a folding fan in her right hand.
The model floats: the hem of her gown is at the origin, js/game/bosses/lanternwing.js lifts her. The fan is open in the rest pose, every clip starts from ST (fan shut).
b_lanternwing_things holds what stands and flies around: post, lampoff, lampon, lampbust, bomb, crescent, firefly, skylamp, tinymoth."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

RIB, RIB_L, NAVY = C('#2a3a8c', 'satin'), C('#4a5fc0', 'satin'), C('#161a4a', 'satin')
AMB, AMB_L, ORA, ORA_L, COR, COR_L, PNK, PNK_L, ORC, HOT = [C(c, 'soft') for c in ('#ffb23e', '#ffd070', '#ff8f42', '#ffa85c', '#ff6f63', '#ff8d78', '#ff5c93', '#ff86b0', '#d95fd0', '#fff0b8')]
V1, V2, V3_, V4, LIL, FUR = '#2c1450', '#4c2084', '#7038b4', C('#a263e6', 'satin'), '#dcb0f6', C('#c69a72', 'soft')
MASK, MASK_M, MASK_D, ROSE, LIPS, INK2, GOLD, IRIS = C('#cda892', 'soft'), C('#b98a8c', 'soft'), C('#8a6088', 'soft'), C('#e2707e', 'soft'), '#d02f74', '#1a1238', C('#ffc84a', 'gold'), C('#ffb52e', 'glow')
T = (0, 0, 0)

# ------------------------------------------------------------------ measures: wings are drawn flat (x to the side, z up) from their root
RF, RH = V((.26, .20, 3.36)), V((.20, .24, 3.02))
FORE = [((2.5, 2.75), (5.55, 3.25)), ((2.7, 1.85), (5.70, 2.05)), ((2.7, 1.0), (5.30, .85)), ((2.4, .25), (4.55, -.20)), ((1.8, -.25), (3.35, -.85)), ((.95, -.42), (1.95, -.95))]   # control point and end of every rib
HIND = [((1.8, -.02), (3.50, -.62)), ((1.8, -.75), (3.55, -1.52)), ((1.65, -1.30), (3.05, -2.32)), ((1.25, -1.55), (2.25, -2.72)), ((.75, -1.25), (1.28, -2.30)), ((.25, -.85), (.52, -1.62))]
def rib(L, i, v):
    c, e = L[i]; return V((2 * v * (1 - v) * c[0] + v * v * e[0], 0, 2 * v * (1 - v) * c[1] + v * v * e[1]))
def cup(p): return V((p.x, .15 * p.x - .021 * p.x * p.x, p.z))       # the wings are not flat: swept back, the tips a little to the front


def world(R0, p): return R0 + cup(p)
SHO, ELB, WRI, FIN = V((.34, .02, 3.34)), V((.98, .10, 2.72)), V((1.26, -.60, 2.92)), V((1.36, -.92, 3.02))
TAIL = [V((2.62, 0, -2.45)), V((2.86, 0, -2.88)), V((2.72, 0, -3.30)), V((2.90, 0, -3.66))]
PIV, FANW = V((-1.38, -.98, 3.04)), [-66, -44, -22, 0, 22, 44, 66]
AN = [V((.15, -.16, 4.78)), V((.50, -.34, 5.36)), V((1.10, -.36, 5.82)), V((1.72, -.22, 5.88)), V((2.16, -.02, 5.64))]
B = [('root', None, T, (0, 0, .5)), ('body', 'root', (0, 0, 2.40), (0, 0, 2.9)), ('chest', 'body', (0, 0, 2.55), (0, 0, 3.4)), ('neck', 'chest', (0, 0, 3.58), (0, -.04, 3.9)), ('head', 'neck', (0, -.06, 3.95), (0, -.06, 4.7)),
     ('hair1', 'head', (0, .10, 4.62), (0, .26, 5.1)), ('hair2', 'hair1', (0, .26, 5.1), (.1, .42, 5.7)), ('ab1', 'body', (0, 0, 2.36), (0, .02, 1.75)), ('ab2', 'ab1', (0, .02, 1.75), (0, .03, 1.05)), ('ab3', 'ab2', (0, .03, 1.05), (0, 0, .1))]
for s, k in (('L', 1), ('R', -1)):
    f = lambda p: (p[0] * k, p[1], p[2]); w = lambda L, R0, i, v: f(world(R0, rib(L, i, v)))
    B += [('eye' + s, 'head', f((.21, -.62, 4.36)), f((.21, -.62, 4.6))), ('daz' + s, 'head', f((.21, -.66, 4.36)), f((.21, -.66, 4.6))), ('an' + s + '1', 'head', f(AN[0]), f(AN[2])), ('an' + s + '2', 'an' + s + '1', f(AN[2]), f(AN[4])),
          ('arm' + s, 'chest', f(SHO), f(ELB)), ('fore' + s, 'arm' + s, f(ELB), f(WRI)), ('hand' + s, 'fore' + s, f(WRI), f(FIN)),
          ('wf' + s + '1', 'chest', f(RF), w(FORE, RF, 2, .45)), ('wf' + s + '2', 'wf' + s + '1', w(FORE, RF, 2, .45), w(FORE, RF, 1, .95)), ('wh' + s + '1', 'chest', f(RH), w(HIND, RH, 2, .5)), ('wh' + s + '2', 'wh' + s + '1', w(HIND, RH, 2, .5), w(HIND, RH, 2, 1))]
    B += [(f'tl{s}{i + 1}', f'wh{s}2' if i == 0 else f'tl{s}{i}', f(world(RH, TAIL[i])), f(world(RH, TAIL[i + 1]))) for i in range(3)]
B += [('fan', 'handR', PIV, PIV + V((0, 0, .5)))] + [(f'fb{i + 1}', 'fan', PIV, PIV + V((sin(rad(a)), 0, cos(rad(a))))) for i, a in enumerate(FANW)]
SOFT = {'hair1': (2.6, .25, 0, 14), 'hair2': (2.0, .20, 0, 26), 'ab2': (1.5, .26, 1.5, 28), 'ab3': (1.3, .22, 2.0, 38), **{f'an{s}1': (2.4, .20, 0, 18) for s in 'LR'}, **{f'an{s}2': (1.9, .16, 0, 34) for s in 'LR'}, **{f'tl{s}{i}': (1.5 - .12 * i, .22, 5, 55) for s in 'LR' for i in (1, 2, 3)}}
rig = Puppet(B, 'lanternwing_rig', soft=SOFT)

# ------------------------------------------------------------------ building blocks
def pillow(pts, cols, bulge=.12, tip=None):
    """a pane of paper between ribs: closed, both sides belly out. cols = the colours that take turns, tip = where its middle lies"""
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; mid = V(tip) if tip else sum((V(p) for p in pts), V((0, 0, 0))) / len(pts); f, b = bm.verts.new(mid + V((0, -bulge, 0))), bm.verts.new(mid + V((0, bulge, 0)))
    ccw = sum(p[0] * q[2] - q[0] * p[2] for p, q in zip(pts, pts[1:] + pts[:1])) > 0
    for i in range(len(pts)):
        a, c = vs[i], vs[(i + 1) % len(pts)]; a, c = (a, c) if ccw else (c, a)
        for w in ((a, c, f), (c, a, b)): bm.faces.new(w)
    bm.normal_update(); P = Part(bm, cols[0]); ids = [kb._paint_id(c) for c in cols]
    for j, q in enumerate(bm.faces): q[P.lay] = ids[(j // 2) % len(ids)]
    return P


def badge(pts, cols, h, bulge):
    """a leaf that lies on both sides of the wing, h above it"""
    n = len(pts); bm = bmesh.new(); F, B_ = [[bm.verts.new(V(p) + V((0, k * h, 0))) for p in pts] for k in (-1, 1)]; mid = sum((V(p) for p in pts), V((0, 0, 0))) / n; f, b = bm.verts.new(mid + V((0, -h - bulge, 0))), bm.verts.new(mid + V((0, h + bulge, 0)))
    ccw = sum(p[0] * q[2] - q[0] * p[2] for p, q in zip(pts, pts[1:] + pts[:1])) > 0; o = []
    for i in range(n):
        j = (i + 1) % n; i, j = (i, j) if ccw else (j, i)
        for w in ((F[i], F[j], f), (B_[j], B_[i], b), (F[j], F[i], B_[i], B_[j])): bm.faces.new(w); o.append(kb._paint_id(cols[min(i, j) % len(cols)]))
    bm.normal_update(); P = Part(bm, cols[0])
    for q, c in zip(bm.faces, o): q[P.lay] = c
    return P


def flame(c, L, w, deg, h=.10):
    """the painted flame: a leaf in a leaf in a leaf"""
    out = []; d, e = V((sin(rad(deg)), 0, cos(rad(deg)))), V((cos(rad(deg)), 0, -sin(rad(deg))))
    for k, up, cols in ((1.16, h, [NAVY, RIB]), (.90, h + .03, [COR, PNK]), (.64, h + .06, [AMB, AMB_L]), (.36, h + .09, [HOT])):
        o = [(0, -.52), (.36, -.24), (.44, .06), (.26, .36), (0, .82), (-.26, .36), (-.44, .06), (-.36, -.24)]; out.append(badge([tuple(c + d * v * L * k + e * u * w * k) for u, v in o], cols, up, .02))
    return join(*out)


def wing(L, R0, rings, paint, r=.075, scallop=.13):
    """panes, ribs and hem of one wing. rings = where the cross ribs sit, paint[ring][sector] = colours"""
    P = []; at = lambda i, v: world(R0, rib(L, i, v)); n = len(L)
    def dent(i, v, k): a, b = at(i, v), at(i + 1, v); return a.lerp(b, .5) * (1 - k) + (at(i, v * .5).lerp(at(i + 1, v * .5), .5)) * k
    for i in range(n - 1):
        for k, (v0, v1) in enumerate(zip(rings, rings[1:])):
            last = k == len(rings) - 2; m0, m1 = dent(i, v0, -.03 if k else 0), dent(i, v1, scallop if last else -.03); pts = [at(i, v0), at(i, (v0 + v1) / 2), at(i, v1), m1, at(i + 1, v1), at(i + 1, (v0 + v1) / 2), at(i + 1, v0), m0]
            P.append(pillow([tuple(p) for p in pts], paint[k][i % len(paint[k])], .06 + .05 * (v1 - v0) * 3))
            if k: P.append(tube([at(i, v0), m0, at(i + 1, v0)], r * .55, 4, RIB))
        a, b = at(i, 1), at(i + 1, 1); m1 = dent(i, 1, scallop); P.append(tube([a, a.lerp(m1, .5) + (m1 - a.lerp(b, .5)) * .22, m1, m1.lerp(b, .5) + (m1 - a.lerp(b, .5)) * .22, b], [r * .8, r * 1.0, r * .85, r * 1.0, r * .8], 4, NAVY))
    for i in range(n):
        vs = (0, .18, .38, .6, .8, 1); e = at(i, 1); P.append(tube([at(i, v) for v in vs] + [e + (e - at(i, .9)) * .42], [r * k * (1.5 if i == 0 else 1.) for k in (1.35, 1.2, 1.05, .95, .85, .8)] + [.0], 4, RIB if i else NAVY))
    return join(*P)


def span(R0, a, b, x0, x1):
    """weights: the inner part of a wing follows bone a, the outer part b"""
    return lambda co: (lambda k: {a: 1 - k, b: k})(smooth(max(0, min(1, (abs(co.x) - R0.x - x0) / (x1 - x0)))))


def pair(m, part, fl, fr): m.add(part.copy(), fl); m.add(part.mirror(), fr)


m = Model('lanternwing')
# ------------------------------------------------------------------ wings
PF = [[[AMB_L, AMB], [AMB, AMB_L], [AMB_L, AMB], [AMB, AMB_L], [AMB_L, AMB]], [[ORA_L, ORA], [ORA, ORA_L], [ORA_L, ORA], [ORA, ORA_L], [ORA_L, ORA]], [[COR_L, COR], [COR, COR_L], [COR_L, COR], [COR, COR_L], [COR, ORA]], [[PNK, ORC], [PNK_L, PNK], [PNK, PNK_L], [PNK_L, PNK], [PNK, COR]]]
fw = wing(FORE, RF, [.09, .36, .60, .80, 1], PF, .082); fc = world(RF, rib(FORE, 1, .66).lerp(rib(FORE, 2, .62), .55)); join(fw, flame(fc, 1.05, .98, 62, .13))
pair(m, fw, span(RF, 'wfL1', 'wfL2', 1.5, 2.9), span(RF, 'wfR1', 'wfR2', 1.5, 2.9))
PH = [[[AMB, AMB_L], [AMB_L, AMB]], [[COR_L, COR], [COR, ORA], [COR_L, COR]], [[PNK, ORC], [ORC, PNK], [PNK, PNK_L], [ORC, PNK], [PNK, ORC]]]
hw = wing(HIND, RH, [.12, .46, .74, 1], PH, .068, .16); hc = world(RH, rib(HIND, 1, .60).lerp(rib(HIND, 2, .60), .4)); join(hw, flame(hc, .74, .72, 118, .11)); hw.move(0, .06, 0)
pair(m, hw, span(RH, 'whL1', 'whL2', .9, 1.8), span(RH, 'whR1', 'whR2', .9, 1.8))
tp = [world(RH, p) + V((0, .06, 0)) for p in (V((2.42, 0, -2.22)), *TAIL[:1], TAIL[0].lerp(TAIL[1], .55), TAIL[1], TAIL[1].lerp(TAIL[2], .5), TAIL[2], TAIL[2].lerp(TAIL[3], .6))]
tail = join(loft([R(p, w, .05, col=c) for p, w, c in zip(tp, (.34, .26, .17, .13, .17, .15, .05), (PNK, PNK, ORC, ORC, V4, V4, V4))], 4, PNK, side=(1, 0, 0)), tube([p + V((0, -.03, 0)) for p in tp[1:]], [.05, .045, .04, .04, .035, .03], 4, RIB))
e = world(RH, TAIL[3]) + V((0, .06, 0)); lamp = join(loft([R(e + V((0, 0, z)), r) for z, r in ((.16, .04), (.12, .13), (.06, .13))], 6, NAVY, flat=True), loft([R(e + V((0, 0, z)), r, col=c) for z, r, c in ((.06, .12, AMB_L), (-.04, .23, HOT), (-.20, .23, AMB), (-.30, .12, AMB))], 6, AMB_L, flat=True), loft([R(e + V((0, 0, z)), r) for z, r in ((-.29, .13), (-.35, .12), (-.60, .0))], 6, NAVY, flat=True))
pair(m, join(tail, lamp), along(rig.seg('whL2', 'tlL1', 'tlL2', 'tlL3')[1:], .4), along(rig.seg('whR2', 'tlR1', 'tlR2', 'tlR3')[1:], .4))

# ------------------------------------------------------------------ gown: petals over petals
def tier(z0, r0, z1, r1, z2, r2, z3, zig, col, hem, n=14, turn=0, back=0): return join(loft([R((0, back * .4, z0), r0, turn=turn), R((0, back * .7, z1), r1, turn=turn), R((0, back, z2), r2, col=hem, zig=zig * .55, turn=turn), R((0, back, z3), r2 * 1.06, zig=zig, turn=turn)], n, col, cap0=False, cap1=False, flat=True), loft([R((0, back, z3), r2 * 1.055, zig=zig, turn=turn), R((0, back * .8, z2 + .04), r2 * .55, turn=turn)], n, V1, cap0=False, cap1=True, flat=True))
m.add(tier(2.44, .25, 2.22, .47, 1.86, .60, 1.70, .13, V3_, LIL), 'ab1'); m.add(tier(1.98, .44, 1.74, .66, 1.32, .76, 1.14, .15, V2, ORC, turn=13, back=.03), 'ab2')
m.add(tier(1.42, .52, 1.18, .66, .80, .68, .62, .15, V3_, LIL, back=.03), along(rig.seg('ab2', 'ab3'), .5)); m.add(tier(.92, .44, .72, .50, .40, .46, .22, .14, V2, PNK, 12, 15, .02), 'ab3')
m.add(loft([R((0, .02, .50), .30), R((0, .01, .22), .24, zig=.06, col=PNK), R((0, 0, -.02), .13, col=AMB), R((0, 0, -.22), .0)], 8, V1, flat=True), 'ab3')
# bodice, laced with light
torso = loft([R((0, 0, 2.30), .30, .27), R((0, 0, 2.52), .235, .21), R((0, -.03, 2.92), .33, .28), R((0, -.02, 3.22), .40, .29), R((0, 0, 3.44), .30, .24), R((0, 0, 3.62), .13, .13), R((0, -.03, 3.95), .12, .12)], 10, V2, jit=.008, seed=2)
torso.patch((0, -.3, 2.86), (0, -1, 0), [(-.13, .44), (0, .34), (.13, .44), (.07, 0), (0, -.38), (-.07, 0)], AMB, depth=.6); torso.zigzag((0, 0, 3.28), (0, 0, 1), .36, .07, 7, above=V4); m.add(clean(torso), 'chest')
m.add(loft([R((0, 0, 2.50), .27, .245), R((0, 0, 2.42), .285, .26), R((0, 0, 2.36), .26, .24)], 10, GOLD, flat=True), 'body')
# the ruff: three layers of jagged fur, lower in front so that the mask is free
for lay_n, (n, r0, r1, z0, up, wd, c, tc) in enumerate(((13, .15, .98, 3.72, .52, .17, FUR, FUR), (14, .18, 1.08, 3.62, .04, .19, FUR, LIL), (12, .20, .92, 3.52, -.36, .18, LIL, V4))):
    for i in range(n):
        a = 360 / n * (i + .5 * (lay_n % 2)); d = V((sin(rad(a)), -cos(rad(a)), 0)); front = max(0, -d.y); k = (1.0 + .14 * (i % 2)) * (1 - .24 * front ** 3); m.add(spike(V((0, 0, z0)) + d * r0, V((0, 0, z0 + up - (.46 if lay_n == 0 else .18) * front ** 2)) + d * r1 * k, wd, 4, (0, 0, .07 if lay_n < 2 else .10), 2, c, tc, .55, 0, .42), 'neck' if lay_n == 0 else 'chest')

# ------------------------------------------------------------------ head
m.add(loft([R((0, .02, 3.86), .20, .20), R((0, .03, 4.08), .42, .38), R((0, .04, 4.42), .52, .46), R((0, .06, 4.74), .43, .40), R((0, .08, 4.92), .20, .2)], 9, V2, flat=True, jit=.012, seed=4), 'head')
mask = hull([(x * s, y, z) for x, y, z in ((.47, -.24, 4.50), (.44, -.30, 4.22), (.27, -.42, 3.92), (.05, -.52, 3.77), (.34, -.34, 4.78), (.02, -.45, 4.90), (.03, -.70, 4.24), (.22, -.625, 4.42), (.20, -.62, 4.10), (.05, -.62, 4.62), (.44, -.12, 4.42), (.24, -.2, 3.95)) for s in (1, -1)], MASK); mask.paint(MASK_M, lambda c, n: abs(n.x) > .55 or n.z < -.45); mask.paint(MASK_D, lambda c, n: abs(n.x) > .86 or n.z < -.75 or n.y > -.12); mask.bm.normal_update()
mask.patch((0, -.6, 4.72), (0, -1, .35), [(0, -.12), (.055, 0), (0, .16), (-.055, 0)], AMB, depth=.3); m.add(mask, 'head')
def face(part, x, z, y, yaw, bone): m.both(part.rot(0, 0, yaw).move(x, y, z), bone)
face(join(tile([(-.17, -.02), (-.05, -.115), (.11, -.075), (.21, .08), (.07, .13), (-.09, .085)], .03, .012, INK2), tile([(-.045, -.085), (.075, -.07), (.09, .075), (-.02, .09)], 0, 0, IRIS).move(0, -.034, 0), tile([(-.02, .0), (.03, .0), (.03, .055), (-.02, .055)], 0, 0, C('#fffbe8', 'glow')).move(0, -.04, 0)), .21, 4.36, -.60, 17, 'eyeL')
face(tile([(-.19, .02), (-.10, .10), (.06, .155), (.20, .12), (.40, .24), (.27, .09), (.37, .12), (.24, .02), (.15, .085), (.05, .11), (-.09, .065)], .045, .01, INK2), .21, 4.36, -.605, 17, 'eyeL')
face(tile([(-.09, .0), (.01, -.05), (.12, .01), (.02, .045)], .012, .004, ROSE), .28, 4.10, -.515, 34, 'head')
m.add(tile([(-.085, .012), (0, -.055), (.085, .012), (.035, .035), (0, .014), (-.035, .035)], .02, .006, LIPS).move(0, -.612, 3.985), 'head')
star = lambda r, k, n=5: [(r * (1 if i % 2 == 0 else k) * sin(pi * i / n), r * (1 if i % 2 == 0 else k) * cos(pi * i / n)) for i in range(2 * n)]
face(join(tile([(x * 1.2, z * 1.2) for x, z in star(.2, .5)], .03, .01, INK2), tile(star(.17, .42), 0, 0, IRIS).move(0, -.034, 0)), .21, 4.36, -.64, 17, 'dazL')
# hair: a tower that leans, a lock on each side, a little lamp as a pin
roll = [(0, .06, 4.50, .50), (0, .08, 4.70, .62), (0, .11, 4.88, .52), (0, .13, 4.94, .42), (-.03, .17, 5.08, .53), (-.05, .22, 5.23, .43), (-.05, .24, 5.29, .32), (-.03, .28, 5.42, .40), (.02, .33, 5.56, .30), (.09, .37, 5.68, .16), (.24, .42, 5.82, 0)]
m.add(loft([R((x, y, z), r, r * .92, col=c, turn=17 * i) for i, ((x, y, z, r), c) in enumerate(zip(roll, (V3_, V3_, V2, V4, V4, V2, LIL, LIL, PNK, PNK, PNK)))], 9, V3_, flat=True, jit=.014, seed=6), along(rig.seg('head', 'hair1', 'hair2')[1:], .5))
for s in (1, -1):
    for a, b, r, bend in (((.42, .02, 4.62), (.66, -.16, 3.80), .13, (.16, 0, .02)), ((.40, .16, 4.40), (.50, .10, 3.55), .12, (.12, .08, 0))): m.add(spike((a[0] * s, a[1], a[2]), (b[0] * s, b[1], b[2]), r, 5, (bend[0] * s, bend[1], bend[2]), 3, V3_, PNK, .72, .02), 'head')
pin = V((.50, -.16, 4.98)); m.add(join(loft([R(pin + V((0, 0, z)), r, col=c) for z, r, c in ((.16, .03, GOLD), (.12, .09, GOLD), (.08, .085, AMB_L), (0, .13, HOT), (-.09, .085, GOLD), (-.13, .08, GOLD), (-.24, 0, GOLD))], 6, GOLD, flat=True), tube([pin + V((0, 0, .15)), pin + V((-.10, .05, .24)), pin + V((-.24, .10, .10))], .022, 4, GOLD)), 'hair1')
# antennae like two feathers
stem = []
def anp(u):
    x = u * 4; i = min(3, int(x)); k = x - i; a, b, c, d = [AN[max(0, min(4, j))] for j in (i - 1, i, i + 1, i + 2)]; return (b * 2 + (c - a) * k + (a * 2 - b * 5 + c * 4 - d) * k * k + (b * 3 - a - c * 3 + d) * k ** 3) / 2
ant = tube([anp(i / 8) for i in range(9)], [.05, .046, .042, .038, .034, .03, .026, .02, .0], 4, V3_)
for i in range(12):
    u = .16 + .80 * i / 11; p = anp(u); d = (anp(min(1, u + .04)) - anp(u - .04)).normalized(); q = d.cross(V((0, 1, 0))).normalized(); L = .66 * sin(pi * (.16 + .74 * i / 11)) ** .8
    for s in (1, -1): ant + spike(p, p + q * s * L + d * L * .55, .045, 3, (0, 0, 0), 1, PNK if i % 2 else LIL, flat=.5)
pair(m, ant, along(rig.seg('anL1', 'anL2'), .5), along(rig.seg('anR1', 'anR2'), .5))

# ------------------------------------------------------------------ arms, long gloves, fan
def arm(): return (join(loft([R(SHO + V((-.10, .0, .10)), .17), R(SHO + V((.10, .02, -.02)), .23, col=LIL, zig=.05), R(SHO + V((.22, .03, -.16)), .19, zig=.05)], 8, V3_), tube([SHO, SHO.lerp(ELB, .5), ELB], [.10, .088, .082], 6, V2)), 'armL'), (join(tube([ELB + V((-.03, .04, .03)), ELB.lerp(WRI, .3), ELB.lerp(WRI, .36), WRI], [.084, .082, .10, .062], 6, RIB), loft([R(ELB.lerp(WRI, .26), .105), R(ELB.lerp(WRI, .38), .125)], 6, GOLD)), 'foreL'), (join(hull([WRI + V(p) for p in ((-.05, .02, .0), (.06, .02, .0), (.07, -.20, .10), (-.07, -.20, .08), (0, -.02, .06), (0, -.18, .15), (0, -.16, .02), (0, .03, -.03))], RIB), *[spike(WRI + V((x, -.17, .09 + dz)), WRI + V((x * 2.3, -.46 + abs(x), .13 + dz * 2)), .034, 4, (0, 0, .03), 2, RIB) for x, dz in ((-.05, .01), (.0, .03), (.055, .0))], spike(WRI + V((-.05, -.08, .08)), WRI + V((-.17, -.22, .16)), .034, 4, (0, 0, .0), 1, RIB)), 'handL')
for part, bone in arm(): m.both(part, bone)
for i, a in enumerate(FANW):
    dy = -.012 * i; q = []
    for z0, z1, c in ((.0, .34, NAVY), (.34, .72, AMB if i % 2 else AMB_L), (.72, 1.06, PNK if i % 2 else PNK_L)): w0, w1 = .035 + .185 * z0, .035 + .185 * z1; o = [(-w0, dy, z0), (w0, dy, z0), (w1, dy, z1), (0, dy, z1 + .09), (-w1, dy, z1)] if z1 > 1 else [(-w0, dy, z0), (w0, dy, z0), (w1, dy, z1), (-w1, dy, z1)]; q.append(pillow(o, [c], .022))
    q.append(tube([(0, dy - .02, .04), (0, dy - .02, 1.12)], .022, 4, NAVY)); m.add(join(*q).rot(0, a, 0).move(PIV), f'fb{i + 1}')
m.add(loft([R(PIV + V((0, -.12, 0)), .055), R(PIV + V((0, .05, 0)), .055)], 6, GOLD), 'fan')
m.build(ao=.62, ground=False, light=.06, reach=1.2); rig.bind(m.obj)

# ------------------------------------------------------------------ poses
def D(l=None, r=None, W=None, L=None, R=None, hd=None, nk=None, ab=None, ch=None, eye=None, daz=None, fan=None, fr=None, s=None, **o):
    """l r s = body; W = wings (front, up, outer part more to the front[, hind front, hind up, lean]); L R = where the hands are (R: x counts to her right) [+ turn]; ab = the gown swings (back, to the left); eye = 1 open .. .08 shut; fan = 0 shut .. 1 open; fr = how the fan is turned in the hand"""
    d = {}
    if l is not None or r is not None or s is not None: d['body'] = {k: v for k, v in (('l', l), ('r', r), ('s', s)) if v is not None}
    if W is not None:
        f, u, q = W[:3]; hf, hu = (W[3], W[4]) if len(W) > 3 else (f * .85, u * .5); tw = W[5] if len(W) > 5 else 0
        d.update({'wfL1': (tw * .5, -u, -f), 'wfR1': (tw * .5, u, f), 'wfL2': (0, 0, -q), 'wfR2': (0, 0, q), 'whL1': (tw, -hu, -hf), 'whR1': (tw, hu, hf), 'whL2': (0, 0, -q * .7), 'whR2': (0, 0, q * .7)})
    if L is not None: d['_L'] = tuple(L) + (0, 0, 0)[:6 - len(L)]
    if R is not None: d['_R'] = tuple(R) + (0, 0, 0)[:6 - len(R)]
    if hd is not None: d['head'] = hd if isinstance(hd, tuple) else (hd, 0, 0)
    if nk is not None: d['neck'] = nk
    if ch is not None: d['chest'] = ch
    if ab is not None: d['ab1'], d['ab2'] = (ab[0], ab[1], 0), (ab[0] * .6, ab[1] * .6, 0)
    if eye is not None: d['eyeL'], d['eyeR'] = [{'s': (1, e, 1)} for e in (eye if isinstance(eye, tuple) else (eye, eye))]
    if daz is not None: d['dazL'], d['dazR'] = [{'s': max(.01, e)} for e in (daz if isinstance(daz, tuple) else (daz, daz))]
    if fan is not None: d.update({f'fb{i + 1}': (0, -a * (1 - fan), 0) for i, a in enumerate(FANW)})
    if fr is not None: d['fan'] = fr
    return {**d, **o}


SIDE, HIP_, CHEEK, HIGH, WIDE, FRONT, HEART = (1.32, -.45, 2.72), (.46, -.26, 2.46), (.44, -.74, 3.96), (.82, -.22, 4.62), (1.72, -.35, 3.62), (.34, -1.46, 3.42), (.20, -.62, 3.10)
HOLD = (.62, -.80, 3.02)                                                           # the fan, shut, before her bodice
ST = D(l=T, r=T, s=1, W=(6, 0, 6), L=SIDE, R=HOLD, hd=0, nk=T, ch=T, ab=(0, 0), eye=1, daz=0, fan=0, fr=(18, -14, 0))
def curve(keys, name, start):
    """one channel of the keys as a function of time; what a key does not name stays"""
    k = [(0, start)] + [(q[0], q[1][name], *q[2:3]) for q in keys if name in q[1] and q[0] > 1e-6]; return path(k)


def A(name, dur, keys, loop=False, first=None, end=True, **k):
    F = {**ST, **(first or {})}; last = [] if loop or not end else [(dur, ST)]; keys = [q for q in keys if q[0] < dur - 1e-6] + last; b0 = F['body']; l, r = b0.get('l', T), b0.get('r', T); body = [(0, (*l, *r))]
    for q in keys:
        b = q[1].get('body')
        if b and ('l' in b or 'r' in b): l, r = b.get('l', l), b.get('r', r); body.append((q[0], (*l, *r), *q[2:3]))
    if loop: body.append((dur, body[0][1]))
    bp = path(body); H = V((0, 0, 2.40)); feet = {}
    for n, side, k_ in (('_L', 'handL', 1), ('_R', 'handR', -1)):
        c = curve(keys + ([(dur, {n: F[n]})] if loop else []), n, F[n]); w0 = V((WRI.x * k_, WRI.y, WRI.z))
        def goal(t, c=c, w0=w0, k_=k_):
            v = c(t); q = bp(t); m_ = Matrix.Translation(H + V(q[:3])) @ Euler([rad(x) for x in q[3:6]], 'XYZ').to_matrix().to_4x4() @ Matrix.Translation(-H); g = m_ @ V((v[0] * k_, v[1], v[2])) - w0
            e = (m_.to_3x3() @ Euler((rad(v[3]), rad(v[4] * k_), rad(v[5] * k_)), 'XYZ').to_matrix()).to_euler('XYZ'); return (*g, *[math.degrees(x) for x in e], 1)
        feet[side] = goal
    strip = lambda d: {a: b for a, b in d.items() if a[0] != '_'}
    rig.act(name, dur, [(0, strip(F))] + [(q[0], strip(q[1]), *q[2:3]) for q in keys if q[0] > 1e-6], loop=loop, feet=feet, **k)


if __name__ == '__main__':
    A('idle', 2.4, [(.3, D(W=(-12, 5, -8), l=(0, 0, -.05))), (.9, D(W=(24, -4, 14), l=(0, 0, .09), ab=(4, 2))), (1.5, D(W=(-12, 5, -8), l=(0, 0, -.05), hd=(3, 6, 0), ab=(-2, -2))), (2.1, D(W=(24, -4, 14), l=(0, 0, .09))), (1.2, D(L=(1.42, -.38, 2.86, 0, -14, 0), hd=(0, -5, 3))), (1.75, D(eye=1)), (1.83, D(eye=.08)), (1.93, D(eye=1))], loop=True, first=D(W=(6, 0, 3), hd=(0, -3, 0)))
    A('move', 1.2, [(.15, D(W=(-30, 8, -14), l=(0, 0, -.06))), (.45, D(W=(34, -6, 18), l=(0, 0, .10))), (.75, D(W=(-30, 8, -14), l=(0, 0, -.06))), (1.05, D(W=(34, -6, 18), l=(0, 0, .10)))], loop=True, first=D(r=(15, 0, 0), hd=(-12, 0, 0), ab=(20, 0), W=(0, 0, 0), L=(1.2, -.1, 2.6)))

    # ---- on the floor, stars in her eyes
    FL = D(l=(0, .1, -1.52), r=(-4, 0, 0), ab=(-46, 0), W=(-16, -36, -6, 4, 14, 66), L=(.95, -.62, 2.42, 20, 0, 0), R=(1.05, -.55, 2.46, 20, 0, 0), hd=(12, 0, 0), eye=.01, daz=1, fr=(60, -30, 0))
    def woozy(t0, n, dt=.45): return [(t0 + dt * i, D(hd=(12 + 6 * cos(i * 1.57), 13 * sin(i * 1.57), 0), ch=(0, 5 * sin(i * 1.57 - .8), 0), W=(-16 + 3 * (-1) ** i, -36 + 3 * (-1) ** i, -6, 4, 14, 66), daz=(.62, 1.05) if i % 2 else (1.05, .62))) for i in range(n)]
    A('stun', 1.8, woozy(.45, 3), loop=True, first=FL)

    # ---- swoop: up, wings to the back, through like an arrow, brakes with open wings
    A('swoop', 2.7, [(.42, D(l=(0, .35, .75), r=(-20, 0, 0), W=(-26, 26, -14), L=WIDE, R=WIDE, hd=14, ab=(-14, 0)), 'out'), (.76, D(l=(0, .55, .85), r=(-26, 0, 0), W=(-40, 30, -20), hd=20, ab=(-18, 0))), (.90, D(l=(0, 0, -.25), r=(64, 0, 0), W=(-52, -8, -22), L=(.30, -1.5, 3.7), R=(.30, -1.5, 3.7), hd=-46, ab=(16, 0), eye=.6), 'snap'), (1.38, D(l=(0, 0, -.25), r=(62, 0, 0), W=(-50, -6, -20), hd=-46)),
      (1.66, D(l=(0, 0, .25), r=(-24, 0, 0), W=(48, 10, 22), L=WIDE, R=WIDE, hd=10, ab=(-24, 0), eye=1), 'out'), (2.0, D(l=(0, 0, .1), r=(-6, 0, 0), W=(-18, 4, -8), ab=(8, 0))), (2.35, D(r=T, W=(16, 0, 8), L=SIDE, R=HOLD, hd=0))])
    # ---- two beats of the wings
    back = dict(l=(0, .35, .1), r=(-13, 0, 0), W=(-66, 6, -24), L=WIDE, R=WIDE, hd=10, ab=(-10, 0)); beat = dict(l=(0, -.35, .05), r=(12, 0, 0), W=(66, -4, 30), L=(.75, -1.3, 3.3), R=(.75, -1.3, 3.3), hd=-10, ab=(20, 0))
    A('gust', 3.1, [(.55, D(**back), 'inout'), (.72, D(**back)), (.84, D(**beat), 'snap'), (1.02, D(**beat)), (1.44, D(**back), 'inout'), (1.52, D(**back)), (1.64, D(**beat), 'snap'), (1.86, D(**beat)), (2.24, D(l=(0, 0, -.12), r=T, W=(-14, -6, -6), L=SIDE, R=HEART, hd=8, eye=.5, ab=(0, 0))), (2.68, D(l=(0, 0, .04), W=(14, 0, 6), eye=.5))])
    # ---- the fan: opens with a snap, three throws, then she needs some air herself
    air = [(2.78 + .14 * i, D(R=(.80, -.78, 3.16, 14 * (-1) ** i, 0, 0))) for i in range(7)]
    A('fans', 4.0, [(.22, D(R=(.95, -.62, 3.7), fr=(0, 0, 0)), 'out'), (.34, D(fan=1, hd=(0, -6, 0)), 'snap'), (.70, D(r=(0, 0, -26), R=(1.45, .10, 3.9), L=(1.2, -.6, 3.0), W=(-10, 8, -6), hd=(0, 0, 20)), 'inout'), (.92, D(r=(4, 0, 24), R=(-.30, -1.25, 3.2), W=(26, -4, 14), hd=(0, 0, -18)), 'snap'), (1.40, D(r=(0, 0, 28), R=(-.42, -.95, 3.8), L=(1.3, .1, 2.8)), 'inout'), (1.64, D(r=(4, 0, -22), R=(1.50, -.70, 3.1), W=(-14, 4, -8), hd=(0, 0, 18)), 'snap'),
      (2.12, D(l=(0, .3, .2), r=(-12, 0, 0), R=(1.0, .15, 4.3), L=(1.0, .15, 4.3), W=(-36, 14, -14), hd=8, ab=(-10, 0)), 'inout'), (2.36, D(l=(0, -.3, 0), r=(16, 0, 0), R=(.42, -1.45, 3.2), L=(.62, -1.35, 3.1), W=(40, -6, 20), hd=-8, ab=(16, 0)), 'snap'), (2.68, D(l=(0, 0, -.12), r=(-4, 0, 0), L=HIP_, R=(.80, -.78, 3.16), W=(-6, -8, 0), hd=(-6, 4, -6), eye=.45, ab=(0, 0)), 'inout')] + air + [(3.74, D(R=(.70, -.80, 3.3), eye=1, W=(12, 0, 6))), (3.82, D(fan=1)), (3.92, D(fan=0), 'snap')])
    # ---- little lamps: a pirouette, they fly out of her hands; a wave of the fan, and they burst; a curtsy
    A('lamps', 3.1, [(.35, D(r=(0, 0, -40), L=HEART, R=HEART, W=(34, 0, 18), hd=(6, 0, 20), l=(0, 0, -.15)), 'out'), (.95, D(r=(0, 0, 200), L=(1.3, -.4, 4.3), R=(1.3, -.4, 4.3), W=(-8, 14, -4), hd=-6, l=(0, 0, .35)), 'inout'), (1.30, D(r=(0, 0, 360), L=HIGH, R=HIGH, W=(10, 12, 8), hd=-10)), (1.70, D(fan=0, R=(.7, .1, 4.5), L=(1.0, -.2, 3.0), fr=(0, 0, 0))), (1.78, D(fan=1), 'snap'), (1.96, D(R=(.7, -1.45, 3.0), r=(10, 0, 360), W=(30, -4, 16), hd=4, l=(0, -.1, 0)), 'snap'),
      (2.36, D(l=(0, 0, -.42), r=(16, 0, 360), R=WIDE, L=WIDE, W=(34, 6, 14), hd=(16, 0, 0), ab=(18, 0), eye=.2), 'inout'), (2.70, D(l=(0, 0, -.42), eye=.2, hd=(18, 5, 0))), (2.95, D(fan=0, eye=1, r=(2, 0, 360))), (3.1, {**ST, 'body': {'l': T, 'r': (0, 0, 360)}})], end=False)
    # ---- moon dance: high above, wings wide, she turns and dust rains down
    A('moon', 5.4, [(.45, D(l=(0, 0, -.35), r=(8, 0, 0), W=(48, -10, 24), L=HEART, R=HEART, hd=12, eye=.2), 'out'), (.80, D(l=(0, 0, .3), r=(-6, 0, 30), W=(-24, 22, -10), L=HIGH, R=HIGH, hd=-12, eye=.35, ab=(8, 0)), 'snap')] + [(.80 + .4 * i, D(r=(-6 + 5 * (i % 2), 0, 30 + 135 * i), W=(-8 + 18 * (i % 2), 12, -4 + 10 * (i % 2)), ab=(12, 8)), 'lin') for i in range(1, 9)] + [(4.35, D(r=(-14, 0, 1080), W=(40, 14, 18), L=WIDE, R=WIDE, hd=6, eye=1, ab=(-14, 0)), 'out'), (4.75, D(l=(0, 0, -.35), r=(6, 0, 1080), W=(-12, -6, -4), L=SIDE, R=HEART, hd=8, eye=.5)), (5.4, {**ST, 'body': {'l': T, 'r': (0, 0, 1080)}})], end=False)
    # ---- the cloak of fireflies: shut like a bud, then one after the other
    fl = []
    for i in range(6):
        t = 1.22 + .32 * i; k = i % 2; fl += [(t - .12, D(**{'R' if k else 'L': (1.15, .12, 3.9)}, r=(0, 0, -12 if k else 12))), (t, D(**{'R' if k else 'L': (.42, -1.42, 3.35)}, r=(4, 0, 12 if k else -12), W=(16, 0, 8)), 'snap'), (t + .14, D(W=(-8, 3, -4)))]
    A('cloak', 4.2, [(.55, D(l=(0, 0, -.1), W=(92, -8, 44), L=HEART, R=HEART, hd=(20, 0, 0), eye=.06, ab=(6, 0)), 'inout'), (.86, D(l=(0, 0, -.2), W=(97, -8, 48), eye=.06)), (1.02, D(l=(0, 0, .25), r=(-10, 0, 0), W=(-34, 14, -14), L=WIDE, R=WIDE, hd=-6, eye=1, ab=(-14, 0)), 'snap')] + fl + [(3.25, D(l=(0, 0, -.18), r=(8, 0, 0), W=(-10, -10, -2), L=HIP_, R=HEART, hd=(12, 0, 0), eye=.4)), (3.55, D(l=(0, 0, -.08))), (3.85, D(l=(0, 0, -.16), eye=1))])
    # ---- too close! she whirls
    A('whirl', 2.3, [(.55, D(l=(0, 0, -.15), r=(0, 0, -80), W=(58, -4, 26), L=HEART, R=HEART, hd=(0, 0, 50), eye=1.15), 'inout'), (.68, D(r=(0, 0, -70))), (.96, D(l=(0, 0, .1), r=(0, 0, 330), W=(-6, 2, -6), L=WIDE, R=WIDE, hd=0, ab=(26, 0)), 'lin'), (1.30, D(r=(0, 0, 720)), 'lin'), (1.52, D(r=(0, 8, 752), W=(20, -8, 8), hd=(6, 8, -10), eye=.5, ab=(6, 6)), 'out'), (1.80, D(r=(0, -7, 712), hd=(6, -8, 6), W=(-8, -8, 0))), (2.3, {**ST, 'body': {'l': T, 'r': (0, 0, 720)}})], end=False)
    # ---- she cannot resist: sees the light, sighs, flies (js moves her), bonk, down she goes: 2.15 .. 6.35
    quiv = [(.45 + .12 * i, D(W=(10 + 14 * (-1) ** i, 8, 6))) for i in range(12)]
    A('lure', 7.8, [(.14, D(l=(0, 0, .25), r=(-6, 0, 0), eye=1.35, W=(-26, 18, -8), L=WIDE, R=WIDE), 'snap'), (.30, D(daz=0, eye=1.35)), (.42, D(l=(0, 0, .1), L=CHEEK, R=(.44, -.76, 3.96), hd=(-6, 9, 0), eye=.01, daz=1.25, W=(10, 8, 6)), 'snap')] + quiv + [(.75, D(r=(10, 0, 0), hd=(-6, -7, 0), daz=1.05)), (1.1, D(r=(26, 0, 0), L=(.5, -1.42, 3.6), R=(.5, -1.42, 3.6), hd=(-22, 0, 0), ab=(18, 0), daz=1.3), 'inout'), (1.98, D(l=(0, -.1, .1), r=(52, 0, 0), hd=(-30, 0, 0), daz=1.3)),
      (2.08, D(l=(0, .4, .1), r=(-30, 0, 0), hd=(-34, 0, 0), L=WIDE, R=WIDE, daz=(.5, 1.2), W=(38, 16, 18), ab=(-30, 0)), 'snap'), (2.28, D(l=(0, .5, .3), r=(-22, 0, 0))), (2.58, {**FL, **D(l=(0, .3, -1.62))}, 'in'), (2.75, D(l=(0, .2, -1.32), hd=(20, 0, 0))), (2.95, FL)] + woozy(3.2, 8) + [(6.76, D(hd=(10, 0, 0), eye=.01, daz=1)), (6.84, D(daz=0, eye=1.2), 'snap'), (6.92, D(hd=(4, 0, 22))), (7.02, D(hd=(4, 0, -22))), (7.12, D(hd=(4, 0, 14), **{k: FL[k] for k in ('_L', '_R')})), (7.38, D(l=(0, 0, .3), r=(-6, 0, 0), W=(-30, 20, -12), ab=(6, 0), L=WIDE, R=WIDE, hd=-6, eye=1), 'inout')])

    # ---- new phases: offended; and out with the lights
    A('rage', 2.8, [(.18, D(l=(0, .25, .15), r=(-10, 0, 0), L=HEART, eye=1.35, W=(-20, 10, -8), hd=-8), 'snap'), (.52, D(l=(0, .2, .1), R=(.95, -.6, 3.4), fr=(0, 0, 0), fan=0)), (.64, D(fan=1), 'snap'), (.86, D(fan=0), 'snap'), (1.02, D(l=(0, -.2, .3), r=(8, 0, 0), R=(.28, -1.55, 3.42), L=(1.5, .3, 3.0), W=(-30, 32, -14), hd=(4, 0, 0), eye=.7, fr=(80, 0, 0), ab=(-10, 0)), 'snap')] + [(1.12 + .12 * i, D(W=(-30 + 9 * (-1) ** i, 32, -14))) for i in range(8)] + [(2.25, D(l=T, r=T, R=HOLD, L=HIP_, hd=(-10, 0, 14), eye=.3, fr=(18, -14, 0), W=(8, 0, 6)))])
    A('dim', 3.6, [(.55, D(l=(0, .3, .2), r=(-14, 0, 0), W=(-44, 14, -18), L=WIDE, R=WIDE, hd=-14, eye=.06), 'inout'), (.86, D(l=(0, .2, .1), L=(.10, -.92, 3.92), R=SIDE, hd=0)), (1.0, D(L=(.10, -.92, 3.92))), (1.18, D(l=(0, -.2, 0), r=(12, 0, 0), L=(.30, -1.55, 3.9, -50, 0, 0), W=(56, -4, 26), hd=(-10, 0, 0), eye=.06, ab=(14, 0)), 'snap'), (1.6, D(W=(88, -8, 42), L=HEART, R=HEART, hd=(20, 0, 0), l=(0, 0, -.3), r=T), 'inout'), (2.2, D(W=(92, -8, 44), eye=.06)), (2.38, D(l=(0, 0, .5), r=(-10, 0, 0), W=(-24, 26, -10), L=WIDE, R=WIDE, hd=4, eye=1.35, ab=(-16, 0)), 'snap'), (2.9, D(W=(-14, 22, -4), eye=1.2)), (3.25, D(W=(16, 4, 8), l=(0, 0, .1)))])

    # ---- the entrance: a great paper lantern sinks down, turns and opens; a wink over the fan; and then somebody puts on a light ...
    BUD = D(l=(0, 0, 2.6), r=(0, 0, -75), W=(98, -10, 50), L=HEART, R=HEART, hd=(24, 0, 0), eye=.06, ab=(4, 0)); LOVE = (.44, -.76, 3.96)
    A('intro', 5.4, [(.85, D(l=(0, 0, 1.1), r=(0, 0, -26))), (1.55, D(l=(0, 0, .1), r=T)), (1.78, D(l=(0, 0, -.1), W=(101, -10, 52)), 'inout'), (2.10, D(l=(0, 0, .2), r=(-5, 0, 0), W=(30, 10, 18), hd=(10, 0, 0), L=(.9, -.9, 3.2), R=(.9, -.9, 3.2)), 'in'), (2.38, D(l=(0, 0, .45), r=(-10, 0, 0), W=(-22, 20, -10), hd=(-10, 0, 0), L=WIDE, R=WIDE, ab=(-12, 0)), 'out'), (2.62, D(eye=.06)), (2.74, D(eye=1.1, hd=(-4, 0, 0))), (2.92, D(W=(4, 14, 4), l=(0, 0, .2), r=T, ab=(0, 0))), (3.05, D(R=(.34, -.95, 2.92), L=HIP_, fr=(0, 0, 0), hd=(0, -8, 0), fan=0), 'inout'), (3.16, D(fan=1), 'snap'), (3.36, D(eye=1)), (3.42, D(eye=(1, .08))), (3.58, D(eye=1)),
      (3.80, D(eye=1.3, daz=0, fan=1, W=(4, 14, 4), r=T, l=(0, 0, .2))), (3.90, D(eye=.01, daz=1.3, fan=0, W=(-26, 20, -10), l=(0, 0, .5)), 'snap'), (4.08, D(r=(4, 0, 30), hd=(-6, 9, 20), L=CHEEK, R=LOVE, W=(10, 10, 6), daz=1.05), 'inout'), (4.30, D(hd=(-6, -7, 20), W=(-8, 10, -4), daz=1.3)), (4.56, D(l=(0, -.2, .1), r=(20, 0, 30), L=(.5, -1.40, 3.6), R=(.5, -1.40, 3.6), hd=(-16, 5, 16), W=(12, 10, 6), daz=1.3)), (4.66, D(daz=0, eye=1.3), 'snap'), (4.78, D(r=(-4, 0, 26), hd=(0, 0, 10), eye=1)), (5.0, D(l=(0, 0, 0), r=T, L=HIP_, R=(.16, -.90, 3.86), hd=(-10, 0, -14), eye=.3)), (5.12, D(R=(.16, -.86, 3.80), hd=(-4, 0, -14))), (5.24, D(R=(.16, -.90, 3.86), eye=.3))], first=BUD)
    # ---- the farewell: a last curtsy, she wraps herself in her wings, and out of the bud flies light
    A('die', 5.0, [(.14, D(l=(0, .4, .2), r=(-20, 0, 0), W=(36, 14, 18), L=WIDE, R=WIDE, hd=-18, eye=1.3, ab=(-18, 0)), 'snap'), (.52, D(l=(0, .2, -.3), r=(6, 0, 0), W=(-10, -14, -4), L=(.30, -.72, 4.28), R=HIP_, hd=(8, 12, 0), eye=.3, ab=(4, 0))), (.88, D(l=(0, .1, -.2), hd=(6, 14, 0))), (1.35, D(l=(0, 0, -.55), r=(20, 0, 0), W=(34, 10, 14), L=WIDE, R=WIDE, hd=(20, 0, 0), eye=.06, ab=(22, 0)), 'inout'), (1.75, D(l=(0, 0, -.55), r=(20, 0, 0))), (2.10, D(l=(0, 0, 0), r=T, hd=(-4, 7, 0), eye=.7, W=(20, 8, 10), L=HEART, R=HEART)), (2.62, D(l=(0, 0, .3), r=(0, 0, 60), W=(98, -10, 50), hd=(24, 0, 0), eye=.06, s=1), 'inout'), (2.86, D(l=(0, 0, .5), r=(0, 0, 140), s=1)), (3.12, D(l=(0, 0, .9), r=(0, 0, 330), s=.02), 'in'), (5.0, D(s=.02))], end=False)
    export('b_lanternwing')

    # ------------------------------------------------------------------ things that stand and fly around her
    reset(); DIM, DIM_L = C('#51628f', 'satin'), C('#6f82b4', 'satin'); STN, STN_L = '#3a3a5c', '#565a86'
    def paper(r, h, c0, c1, c2, cap=NAVY, seg=8, trim=GOLD): return join(loft([R((0, 0, h * .5 + .16), r * .22), R((0, 0, h * .5 + .06), r * .60), R((0, 0, h * .5), r * .62)], seg, cap, flat=True), loft([R((0, 0, h * .5), r * .58, col=c0), R((0, 0, h * .30), r * .94, col=c1), R((0, 0, 0), r * 1.02, col=c2), R((0, 0, -h * .30), r * .92, col=c0), R((0, 0, -h * .5), r * .56)], seg, c0, flat=True), loft([R((0, 0, -h * .5), r * .60), R((0, 0, -h * .5 - .07), r * .56), R((0, 0, -h * .5 - .14), r * .2)], seg, cap, flat=True), *[ring(r * k, .028, seg, 4, trim).move(0, 0, h * z) for k, z in ((.97, .30), (1.05, 0), (.95, -.30))])
    def prop(n, part, **k): q = Model(n); q.add(part); q.build(ao=k.get('ao', .5), ground=k.get('ground', False), reach=.8)
    pole = [V((0, .55, .5)), V((0, .72, 1.6)), V((0, .66, 2.9)), V((0, .30, 3.9)), V((0, -.25, 4.25)), V((0, -.68, 4.02))]
    leaf = lambda s: badge([(s * x, .55, z) for x, z in ((.05, 3.0), (.55, 3.62), (1.05, 3.70), (.95, 3.2), (.62, 2.75), (.25, 2.7))], [RIB, RIB_L], .04, .04)
    prop('post', join(loft([R((0, .5, 0), .85), R((0, .5, .22), .78, turn=10), R((0, .5, .30), .55, turn=10), R((0, .52, .62), .40, turn=24)], 7, STN, flat=True, jit=.03, seed=3), loft([R((0, .5, .20), .66, turn=5), R((0, .5, .36), .60, turn=5)], 7, STN_L, flat=True), tube(pole, [.15, .13, .12, .11, .09, .05], 6, NAVY), leaf(1), leaf(-1)), ground=True)
    L0 = V((0, -.25, 2.7)); cord = lambda: tube([V((0, -.25, 4.22)), V((0, -.25, 3.46))], .035, 4, GOLD); prop('lampoff', join(paper(.72, 1.30, DIM, DIM_L, DIM).move(L0), cord())); prop('lampon', join(paper(.72, 1.30, AMB, HOT, AMB_L).move(L0), cord())); prop('lampbust', join(paper(.72, 1.30, DIM, DIM_L, DIM).scale(1.12, 1.12, .62).rot(14, 24, 0).move(L0 + V((.12, 0, .18))), cord()))
    prop('bomb', join(paper(.42, .74, PNK, HOT, PNK_L, seg=6), loft([R((0, 0, -.44), .12), R((0, 0, -.72), 0)], 5, GOLD, flat=True)))
    arc = lambda r0, r1, z, a, n=9: [(sin(rad(-a + 2 * a * i / n)) * r0, cos(rad(-a + 2 * a * i / n)) * r0 - r0, z) for i in range(n + 1)] + [(sin(rad(a - 2 * a * i / n)) * r1, cos(rad(a - 2 * a * i / n)) * r1 - r1 + .34 * sin(pi * i / n) - .34, z) for i in range(1, n)]
    prop('crescent', join(*[badge([(x, z_, y) for x, y, z_ in arc(1.0, 1.15, 0, 62 - 6 * k)], c, h, .03).scale(1 - .16 * k) for k, (c, h) in enumerate((([PNK, PNK_L], .05), ([AMB_L, HOT], .09)))]).rot(90, 0, 0), ao=0)
    prop('firefly', join(gem(.17, .30, 5, col=HOT), *[pillow([(s * .06, 0, .08), (s * .34, .05, .30), (s * .44, .06, .12), (s * .22, .02, -.04)], [LIL], .02) for s in (1, -1)]), ao=0)
    prop('skylamp', paper(.34, .62, PNK_L, AMB_L, HOT, cap=V3_, seg=6, trim=PNK), ao=.2)
    tm = [V((0, 0, .1)), V((.42, .02, .52)), V((.62, .02, .40)), V((.46, .02, .05)), V((.30, .02, -.10))]; prop('tinymoth', join(loft([R((0, 0, -.26), 0), R((0, 0, -.05), .08), R((0, 0, .14), .07), R((0, 0, .26), .10), R((0, 0, .38), .03)], 6, V3_, flat=True), *[pillow([(p.x * s, p.y, p.z) for p in tm], [AMB_L, PNK], .03) for s in (1, -1)], *[pillow([(s * .02, .02, .02), (s * .30, .03, -.10), (s * .26, .03, -.36), (s * .08, .02, -.22)], [PNK, PNK_L], .02) for s in (1, -1)]), ao=0)
    export('b_lanternwing_things', clips=False)

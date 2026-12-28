"""LADY LANTERNWING: a moth as elegant as a duchess. Her wings are painted paper lanterns (dark blue ribs, glowing panes from amber to pink, a flame in the middle of each),
the hind wings run out into long ribbons with little lamps. Porcelain mask, jagged ruff, feather antennae, a gown of petals and a folding fan in her right hand.
The model floats: the hem of her gown is at the origin, js/game/bosses/lanternwing.js lifts her. The fan is open in the rest pose, every clip starts from ST (fan shut).
b_lanternwing_things holds what stands and flies around: post, lampoff, lampon, lampbust, bomb, crescent, firefly, skylamp, tinymoth."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

RIB, RIB_L, NAVY = C('#2a3a8c', 'satin'), C('#4a5fc0', 'satin'), C('#161a4a', 'satin')
AMB, AMB_L, ORA, ORA_L, COR, COR_L, PNK, PNK_L, ORC, HOT = [C(c, 'soft') for c in ('#ffb23e', '#ffd070', '#ff8f42', '#ffa85c', '#ff6f63', '#ff8d78', '#ff5c93', '#ff86b0', '#d95fd0', '#fff0b8')]
V1, V2, V3_, V4, LIL, FUR, FUR_D = '#24164c', '#38246f', '#523a9c', C('#7a5cd0', 'satin'), '#c5abf2', '#fff1de', '#e6cfe6'
MASK, ROSE, LIPS, INK2, GOLD, IRIS = C('#fff4e4', 'satin'), '#ffb0b8', '#d02f74', '#1a1238', C('#ffc84a', 'gold'), C('#ffb52e', 'glow')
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
TAIL = [V((2.62, 0, -2.50)), V((2.86, 0, -3.05)), V((2.70, 0, -3.60)), V((2.92, 0, -4.05))]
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


def flame(c, L, w, deg, y=.10):
    """the painted flame: a leaf in a leaf in a leaf, on both sides of the wing"""
    out = []; d, e = V((sin(rad(deg)), 0, cos(rad(deg)))), V((cos(rad(deg)), 0, -sin(rad(deg))))
    for k, bul, cols in ((1.22, y, [NAVY, RIB]), (.98, y + .045, [COR, PNK]), (.72, y + .085, [AMB, AMB_L]), (.40, y + .12, [HOT])):
        o = [(0, -.52), (.36, -.24), (.44, .06), (.26, .36), (0, .82), (-.26, .36), (-.44, .06), (-.36, -.24)]; q = [c + d * v * L * k + e * u * w * k for u, v in o]; out.append(pillow([(p.x, p.y, p.z) for p in q], cols, bul, tuple(c + d * -.02 * L)))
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
fw = wing(FORE, RF, [.09, .36, .60, .80, 1], PF, .082); fc = world(RF, rib(FORE, 1, .66).lerp(rib(FORE, 2, .62), .55)); join(fw, flame(fc + V((0, -.02, 0)), 1.22, 1.06, 62, .17))
pair(m, fw, span(RF, 'wfL1', 'wfL2', 1.5, 2.9), span(RF, 'wfR1', 'wfR2', 1.5, 2.9))
PH = [[[AMB, AMB_L], [AMB_L, AMB]], [[COR_L, COR], [COR, ORA], [COR_L, COR]], [[PNK, ORC], [ORC, PNK], [PNK, PNK_L], [ORC, PNK], [PNK, ORC]]]
hw = wing(HIND, RH, [.12, .46, .74, 1], PH, .068, .16); hc = world(RH, rib(HIND, 1, .60).lerp(rib(HIND, 2, .60), .4)); join(hw, flame(hc, .84, .78, 118, .14)); hw.move(0, .06, 0)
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
mask = hull([(x * s, y, z) for x, y, z in ((.47, -.24, 4.50), (.44, -.30, 4.22), (.27, -.42, 3.92), (.05, -.52, 3.77), (.34, -.34, 4.78), (.02, -.45, 4.90), (.03, -.70, 4.24), (.22, -.625, 4.42), (.20, -.62, 4.10), (.05, -.62, 4.62), (.44, -.12, 4.42), (.24, -.2, 3.95)) for s in (1, -1)], MASK); mask.bm.normal_update()
mask.patch((0, -.6, 4.72), (0, -1, .35), [(0, -.12), (.055, 0), (0, .16), (-.055, 0)], AMB, depth=.3); m.add(mask, 'head')
def face(part, x, z, y, yaw, bone): m.both(part.rot(0, 0, yaw).move(x, y, z), bone)
face(join(tile([(-.17, -.02), (-.05, -.115), (.11, -.075), (.21, .08), (.07, .13), (-.09, .085)], .03, .012, INK2), tile([(-.045, -.085), (.075, -.07), (.09, .075), (-.02, .09)], 0, 0, IRIS).move(0, -.034, 0), tile([(-.02, .0), (.03, .0), (.03, .055), (-.02, .055)], 0, 0, C('#fffbe8', 'glow')).move(0, -.04, 0)), .21, 4.36, -.60, 17, 'eyeL')
face(tile([(-.19, .02), (-.10, .10), (.06, .155), (.20, .12), (.40, .24), (.27, .09), (.37, .12), (.24, .02), (.15, .085), (.05, .11), (-.09, .065)], .045, .01, INK2), .21, 4.36, -.605, 17, 'eyeL')
face(tile([(-.09, .0), (.01, -.05), (.12, .01), (.02, .045)], .012, .004, ROSE), .28, 4.10, -.515, 34, 'head')
m.add(tile([(-.085, .012), (0, -.055), (.085, .012), (.035, .035), (0, .014), (-.035, .035)], .02, .006, LIPS).move(0, -.612, 3.985), 'head')
star = lambda r, k, n=5: [(r * (1 if i % 2 == 0 else k) * sin(pi * i / n), r * (1 if i % 2 == 0 else k) * cos(pi * i / n)) for i in range(2 * n)]
face(join(tile([(x * 1.2, z * 1.2) for x, z in star(.2, .5)], .03, .01, INK2), tile(star(.17, .42), 0, 0, IRIS).move(0, -.034, 0)), .21, 4.36, -.64, 17, 'dazL')
# hair: a tower that leans, a lock on each side, a little lamp as a pin
m.add(loft([R((0, .06, 4.52), .55, .50), R((0, .10, 4.80), .56, .50, turn=14), R((-.03, .20, 5.08), .44, .40, turn=30, zig=.05, col=V4), R((-.02, .30, 5.36), .31, .28, turn=48), R((.08, .40, 5.62), .17, .16, turn=66, zig=.03, col=PNK), R((.27, .46, 5.80), 0)], 10, V3_, jit=.012, seed=6), along(rig.seg('head', 'hair1', 'hair2')[1:], .5))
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

if __name__ == '__main__':
    rig.act('idle', 2.4, [(0, {'body': {'l': T}}), (1.2, {'body': {'l': (0, 0, .1)}}), (2.4, {'body': {'l': T}})], loop=True)
    export('b_lanternwing')

"""Glazewing (region 3): a stained glass window that learned to fly. One pane of its right wing is broken: that is why it only ever flies in curves to the right.
When it is tired it hangs itself upside down in the air, wrapped in its wings. -> assets/f_glazewing.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

LEAD, LEAD2 = C('#2a1a48', 'satin'), C('#4a2f7d', 'satin')
ROSE, WINE, CORAL, AMBER, TEAL, PALE = C('#ff3d9a', 'gem'), C('#8f1470', 'gem'), C('#ff6f8b', 'gem'), C('#ffb63a', 'gem'), C('#25c7b7', 'gem'), C('#ffd9ee', 'gem')
EYE, KEY = C('#ffe9ff', 'hot'), C('#ff74d8', 'glow')

K, UP = .78, .24          # built big, worn small: scale and height above the ground
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('body', 'root', (0, .03, 1.22), (0, .02, 1.50)), ('head', 'body', (0, -.03, 1.52), (0, -.06, 1.80)),
         ('tail1', 'body', (0, .06, 1.16), (0, .14, .92)), ('tail2', 'tail1', (0, .14, .92), (0, .24, .66))]
# the left wing: points and the bones they follow
P = {'S': (.11, .03, 1.47), 'E': (.41, .10, 1.70), 'W': (.77, -.02, 1.79), 'T': (.86, -.15, 1.99), 'F1': (1.36, .14, 1.77), 'F2': (1.19, .28, 1.22), 'F3': (.80, .32, .98), 'F4': (.42, .27, 1.02), 'B': (.08, .13, 1.12),
     'N1': (1.13, .17, 1.53), 'N2': (.93, .27, 1.24), 'N3': (.58, .27, 1.20), 'N4': (.25, .19, 1.20)}
P = {k: V(p) for k, p in P.items()}
BONES += [('wing%s1' % s, 'body', p('S'), p('E')) for s, p in (('L', lambda k: P[k]), ('R', lambda k: V((-P[k].x, P[k].y, P[k].z))))]
for s, x in (('L', 1), ('R', -1)):
    q = {k: V((p.x * x, p.y, p.z)) for k, p in P.items()}
    BONES += [('wing%s2' % s, 'wing%s1' % s, q['E'], q['W']), ('wing%s3' % s, 'wing%s2' % s, q['W'], q['F1']), ('wing%s4' % s, 'wing%s2' % s, q['W'], q['F2']),
              ('ear' + s, 'head', (.10 * x, -.02, 1.76), (.24 * x, .06, 2.16)), ('foot' + s, 'body', (.055 * x, .03, 1.16), (.07 * x, -.04, 1.0))]
W = {'S': {'body': .5, 'wingL1': .5}, 'E': {'wingL1': .5, 'wingL2': .5}, 'W': {'wingL2': .6, 'wingL3': .2, 'wingL4': .2}, 'F1': {'wingL3': 1}, 'N1': {'wingL3': .5, 'wingL4': .5}, 'F2': {'wingL4': 1}, 'N2': {'wingL4': .85, 'wingL2': .15},
     'F3': {'wingL4': .6, 'wingL2': .4}, 'N3': {'wingL2': .7, 'wingL1': .3}, 'F4': {'wingL2': .3, 'wingL1': .7}, 'N4': {'wingL1': .6, 'body': .4}, 'B': {'body': 1}}
def fit(p): return V((p[0] * K, p[1] * K, p[2] * K + UP))
rig = Puppet([BONES[0]] + [(n, q, fit(a), fit(b)) for n, q, a, b in BONES[1:]], soft={'earL': (3.6, .2, 0, 30), 'earR': (3.2, .2, 0, 30), 'tail1': (1.9, .3, 0, 40), 'tail2': (1.6, .25, 0, 50)})
m = Model('glazewing')


def point(k):
    """'E' or a point between two: ('W', 'F1', .5) -> place, weights"""
    if isinstance(k, str): return P[k], W[k]
    a, b, t = k; w = {}
    for n, q in ((a, 1 - t), (b, t)):
        for bone, x in W[n].items(): w[bone] = w.get(bone, 0) + x * q
    return P[a].lerp(P[b], t), w


def pane(keys, col, thick=.03, small=.93, sides='LR'):
    """a piece of cut glass between points: thin rim, thick middle"""
    pw = [point(k) for k in keys]; c = sum((p for p, w in pw), V()) / len(pw); no = sum(((pw[i][0] - c).cross(pw[(i + 1) % len(pw)][0] - c) for i in range(len(pw))), V()).normalized()
    bm = bmesh.new(); rim = [bm.verts.new(c + (p - c) * small) for p, w in pw]; a, b = bm.verts.new(c + no * thick), bm.verts.new(c - no * thick)
    for i in range(len(rim)):
        j = (i + 1) % len(rim); bm.faces.new((rim[i], rim[j], a)); bm.faces.new((rim[j], rim[i], b))
    at = [(v.co.copy(), w) for v, (p, w) in zip(rim, pw)]; bm.normal_update(); part = Part(bm, col)
    def weigh(co):
        for q, w in at:
            if (q - co).length < 1e-5: return w
        t = {}
        for q, w in at:
            for k, x in w.items(): t[k] = t.get(k, 0) + x
        return t
    part.bone(weigh)
    if 'L' in sides: m.add(part)
    if 'R' in sides: m.add(part.mirror())


def bone_of(a, b):
    """smooth weights for a strut between two named points"""
    pa, pb = point(a), point(b); d = pb[0] - pa[0]
    def f(co):
        t = max(0, min(1, (co - pa[0]).dot(d) / d.length_squared)); w = {}
        for q, k in ((pa[1], 1 - t), (pb[1], t)):
            for n, x in q.items(): w[n] = w.get(n, 0) + x * k
        return w
    return f


# --- wings: lead frame and panes, amber along the torn edge
def strut(a, b, r0, r1, bend=(0, 0, 0)):
    A, B = point(a)[0], point(b)[0]; d = V(bend)
    m.both(loft([R(A, r0), R(A.lerp(B, .5) + d, (r0 + r1) * .55, turn=20), R(B, r1)], 4, LEAD, side=(0, 1, 0)).bone(bone_of(a, b)))


strut('S', 'E', .050, .040); strut('E', 'W', .040, .034)
tip = {k: P[k] + (P[k] - P['W']).normalized() * .09 for k in ('F1', 'F2', 'F3')}
for k, r in (('F1', .036), ('F2', .028), ('F3', .026)):
    m.both(loft([R(P['W'], r), R(P['W'].lerp(P[k], .55), r * .8, turn=25), R(tip[k], 0)], 4, LEAD, side=(0, 1, 0)).bone(bone_of('W', k)))
m.both(loft([R(P['E'], .028), R(P['F4'] + V((0, 0, -.06)), 0)], 4, LEAD, side=(0, 1, 0)).bone(bone_of('E', 'F4')))
m.both(spike(P['W'], P['T'], .045, 4, bend=(-.03, 0, .02), segs=2, col=AMBER), 'wingL2')
m.both(spike(P['E'] + V((-.02, 0, 0)), P['E'] + V((-.05, .04, .17)), .034, 4, segs=1, col=LEAD), 'wingL1')
pane([('W', 'F1', .06), ('W', 'F1', .58), ('N1', 'W', .28), ('W', 'F2', .60), ('W', 'F2', .08)], ROSE, .05)
pane([('W', 'F1', .60), ('W', 'F1', .97), 'N1', ('N1', 'W', .27)], AMBER)
pane([('W', 'F2', .62), ('N1', 'W', .27), 'N1', ('W', 'F2', .97)], AMBER)
pane([('W', 'F2', .08), ('W', 'F2', .64), ('N2', 'W', .24), ('W', 'F3', .62), ('W', 'F3', .08)], WINE, .05, sides='L')
pane([('W', 'F2', .08), ('W', 'F2', .34), ('N2', 'W', .52), ('W', 'F3', .18), ('W', 'F3', .08)], WINE, .03, sides='R')       # broken on the right
pane([('W', 'F3', .26), ('N2', 'W', .42), ('N2', 'W', .24), ('W', 'F3', .62)], WINE, .03, sides='R')
pane([('W', 'F2', .66), ('W', 'F2', .97), 'N2', ('N2', 'W', .22)], AMBER)
pane([('W', 'F3', .64), ('N2', 'W', .22), 'N2', ('W', 'F3', .97)], CORAL)
pane([('E', 'W', .08), ('E', 'W', .95), ('W', 'F3', .60), ('N3', 'E', .30), ('E', 'F4', .55)], ROSE, .055)
pane([('W', 'F3', .62), ('W', 'F3', .97), 'N3', ('N3', 'E', .27)], AMBER)
pane([('E', 'F4', .57), ('N3', 'E', .27), 'N3', ('E', 'F4', .97)], TEAL)
pane([('S', 'E', .08), ('S', 'E', .95), ('E', 'F4', .55), ('N4', 'S', .3), ('B', 'S', .4)], WINE, .05)
pane([('E', 'F4', .57), ('E', 'F4', .97), 'N4', 'B', ('B', 'S', .38), ('N4', 'S', .3)], CORAL)

# --- body: a splinter, a ruff of shards, a ridge
b = loft([R((0, .10, 1.08), .02), R((0, .05, 1.20), .085, .075, turn=12), R((0, .01, 1.36), .140, .125, turn=0), R((0, -.005, 1.47), .125, .115, turn=20), R((0, -.03, 1.56), .06, .06)], 6, LEAD2, stagger=True, flat=True, jit=.006, seed=4)
b.simplify(6); m.add(b, 'body')
m.both(hull([(.008, -.150, 1.45), (.10, -.095, 1.48), (.125, -.06, 1.36), (.008, -.155, 1.30), (.06, -.115, 1.26), (.008, -.085, 1.12), (.03, -.02, 1.35)], AMBER), 'body')
m.add(hull([(0, -.185, 1.375), (.036, -.150, 1.385), (-.036, -.150, 1.385), (0, -.150, 1.445), (0, -.140, 1.29), (0, -.10, 1.37)], KEY), 'body')
for a, l, z in ((-62, .20, 1.53), (-22, .235, 1.50), (18, .25, 1.49), (58, .21, 1.525)):
    x, y = sin(rad(a)), -cos(rad(a)); m.add(spike((x * .06, y * .06 - .01, z), (x * l, y * l - .02, z - .10), .055, 4, bend=(0, 0, .025), segs=2, col=PALE, flat=.5), 'body')
for z, y, h in ((1.47, .10, .13), (1.34, .12, .11), (1.23, .10, .09)): m.add(spike((0, y - .02, z), (0, y + h, z + h * .55), .04, 4, segs=1, col=AMBER, flat=.45), 'body')
# --- tail: a lead needle with one last pane
m.add(loft([R((0, .06, 1.14), .045), R((0, .14, .92), .026, turn=20), R((0, .25, .64), .012)], 4, LEAD), along([b[:1] + b[2:] for b in BONES if b[0].startswith('tail')], .5))
bm = hull([(0, .205, .78), (.085, .25, .62), (-.085, .25, .62), (0, .33, .40), (0, .225, .61), (0, .275, .63)], AMBER); m.add(bm, 'tail2')
# --- feet
for tx in (-.03, .035): m.both(spike((.055, .02, 1.17), (.07 + tx, -.075, 1.01), .024, 3, bend=(0, -.03, 0), segs=2, col=AMBER), 'footL')
# --- head: a dark wedge with a leaf nose, cheek shards, wide torn ears and slanted eyes
h = hull([(.12, -.255, 1.765), (-.12, -.255, 1.765), (.05, -.345, 1.655), (-.05, -.345, 1.655), (.03, -.30, 1.555), (-.03, -.30, 1.555), (.20, -.10, 1.665), (-.20, -.10, 1.665), (.115, -.03, 1.885), (-.115, -.03, 1.885), (0, -.19, 1.875), (.10, .08, 1.72), (-.10, .08, 1.72), (0, .06, 1.57), (.10, -.19, 1.555), (-.10, -.19, 1.555)], LEAD2)
h.paint(LEAD, lambda c, n: n.z < -.15); m.add(h, 'head')
brow = hull([(0, -.36, 1.735), (0, -.30, 1.80), (.17, -.215, 1.865), (.215, -.12, 1.90), (.17, -.13, 1.80), (.03, -.335, 1.72), (.09, -.22, 1.84)], LEAD); m.both(brow, 'head')
m.add(hull([(0, -.375, 1.655), (.034, -.345, 1.70), (-.034, -.345, 1.70), (0, -.335, 1.845), (0, -.395, 1.72), (0, -.32, 1.68)], AMBER), 'head')
for z, x, l in ((1.685, .30, .055), (1.605, .245, .05)): m.both(spike((.12, -.13, z), (x, -.04, z - .075), l, 4, bend=(.02, -.02, .01), segs=2, col=PALE, flat=.5), 'head')
ear = hull([(.045, -.05, 1.84), (.185, -.03, 1.74), (.12, .06, 1.79), (.38, .07, 2.135), (.10, -.03, 2.02), (.325, -.055, 1.94), (.22, .075, 1.98), (.225, -.06, 2.10)], LEAD2); m.both(ear, 'earL')
m.both(hull([(.085, -.085, 1.86), (.185, -.085, 1.80), (.29, -.088, 1.945), (.335, .0, 2.085), (.215, -.085, 2.055), (.125, -.075, 1.99), (.19, -.05, 1.93)], ROSE), 'earL')
m.both(hull([(.30, -.03, 1.90), (.42, .0, 1.94), (.335, -.055, 1.985), (.33, .03, 1.97)], AMBER), 'earL')
m.both(hull([(.032, -.350, 1.700), (.046, -.352, 1.668), (.150, -.262, 1.700), (.185, -.205, 1.775), (.165, -.225, 1.795), (.10, -.30, 1.745), (.09, -.26, 1.70)], EYE), 'head')
m.both(spike((.028, -.325, 1.585), (.036, -.345, 1.50), .017, 3, segs=1, col=PALE), 'head')
for v in m.bm.verts: v.co = fit(v.co)
o = m.build(ao=.5, reach=.3); rig.bind(o)

# ------------------------------------------------------------------ clips
S = lambda u: sin(2 * pi * u)
def wings(*v, r=None):
    """(up, forward) in degrees for shoulder, elbow, outer finger, inner finger; r = other values for its right wing"""
    o = {}
    for s, x, q in (('L', -1, v), ('R', 1, r or v)):
        for i, (u, f) in enumerate(q): o['wing%s%d' % (s, i + 1)] = (0, u * x, f * x)
    return o
def flap(u, k=1):
    """one beat: u = 0 the wings are up and back, .5 down in front; they fold on the way up. The broken right wing has to beat harder"""
    def one(u, k):
        s, s2, s3, f = cos(2 * pi * u), cos(2 * pi * (u - .10)), cos(2 * pi * (u - .20)), max(0, -S(u - .05)); return [((24 * s + 2) * k, (-42 * s + 8) * k), ((12 * s2 - 30 * f) * k, (-20 * s2 - 8 * f) * k), ((10 * s3 - 20 * f) * k, -24 * s3 * k), ((8 * s3 - 4 * f) * k, -20 * s3 * k)]
    return wings(*one(u, k), r=one(u - .03, k * 1.14))
def beat(phase, much=lambda t: 1, bob=.055):
    """adds beating wings to the keys: phase(t) in beats, much(t) 0..1; the body goes up while the wings go down"""
    def f(t, b, r, l, s):
        k = much(t); u = phase(t)
        if b.startswith('wing'): q = flap(u)[b]; return [r[i] + q[i] * k for i in range(3)], l, s
        if b == 'body': return [r[0] + 5 * S(u + .1) * k, r[1], r[2]], [l[0], l[1], l[2] - bob * cos(2 * pi * (u - .12)) * k], s
        if b == 'head': return [r[0] - 6 * S(u + .06) * k, r[1], r[2]], l, s
    return f
OPEN = wings((22, -8), (14, -4), (14, 0), (10, 0)); GLIDE = wings((14, 4), (4, -6), (6, -10), (2, -8)); ARROW = wings((8, -52), (-34, -24), (-40, -18), (-12, -10)); BRAKE = wings((30, 52), (14, 26), (12, 34), (6, 24)); WRAP = wings((-14, 74), (-22, 66), (-10, 44), (4, 30)); FLAT = wings((0, 0), (0, 0), (0, 0), (0, 0))
def B(rx=0, ry=0, rz=0, x=0, y=0, z=0): return {'body': {'r': (rx, ry, rz), 'l': (x, y, z)}}
FEET = lambda a: {'footL': (a, 0, 0), 'footR': (a, 0, 0)}
HOVER = {**B(12), 'head': (-8, 0, 0), **FLAT, **FEET(20)}

D = 1.76
rig.act('idle', D, [(0, {**HOVER, **B(12, 5, -7, -.05), 'head': (-8, 0, 16)}), (D * .22, {'head': (-6, 8, 22)}), (D * .5, {**B(10, -6, 7, .05), 'head': (-10, 0, -14)}), (D * .72, {'head': (-4, -10, -24)})], loop=True, add=beat(lambda t: t / .44))
# two beats and a glide, always lying a little on its right side
D, w = 1.2, .34
glide = lambda t: smooth((t - 2 * w + .06) / .16) * (1 - smooth((t - D + .16) / .16))
rig.act('move', D, [(0, {**B(44, -10, 0, 0, 0, -.04), 'head': (-38, 6, -5), **FLAT, **FEET(50)}), (2 * w, {**B(38, -13, 0, 0, 0, .08), 'head': (-34, 8, -8), **FLAT}), (2 * w + .16, {**B(50, -24, 0, 0, 0, .07), 'head': (-44, 16, -12), **GLIDE}), (D - .14, {**B(52, -20, 0, 0, 0, -.05), **GLIDE})], loop=True,
        add=beat(lambda t: t / w if t < D * .8 else 3 + (t - D) / w, lambda t: 1 - glide(t)))
# rears up and shows itself like a window (- .55), shoots past in a curve (.62 - 1.3), brakes, comes down the last bit like a leaf (- 2.2)
flutter = lambda t: smooth((t - 1.46) / .14) * .95
rig.act('swoop', 2.2, [(0, HOVER), (.10, {**B(22, 0, 0, 0, 0, -.12), 'head': (-20, 0, 0), **wings((-20, 30), (-10, 10), (-8, 10), (0, 8))}), (.34, {**B(-22, 0, 0, 0, .16, .34), 'head': (22, 0, 0), **OPEN, **FEET(-10)}, 'back'), (.54, {**B(-27, 0, 0, 0, .20, .37), 'head': (26, 0, 0), **wings((26, -14), (16, -8), (15, -4), (11, -4))}), (.64, {**B(74, -12, 0, 0, -.10, -.34), 'head': (-58, 4, -6), **ARROW, **FEET(60)}, 'in'),
    (.82, {**B(82, -34, 0, 0, 0, -.44), 'head': (-66, 24, -14)}), (1.12, {**B(76, -40, 0, 0, 0, -.40), 'head': (-60, 28, -16), **wings((12, -46), (-26, -20), (-34, -14), (-10, -8))}), (1.30, {**B(40, -20, 0, 0, 0, -.18)}), (1.44, {**B(-38, 10, -14, 0, .10, .10), 'head': (24, 0, 10), **BRAKE, **FEET(-30)}, 'out'), (1.60, {**B(-20, 22, 16, .05, .08, -.02), 'head': (30, 16, -18), **wings((6, 10), (0, 6), (0, 4), (0, 0))}),
    (1.78, {**B(-12, -20, -14, -.06, .06, -.16), 'head': (24, -18, 16)}), (1.98, {**B(-2, 12, 6, .04, .02, -.08), 'head': (4, 8, -10), **FLAT}), (2.2, HOVER)], drag={'wingL2': .02, 'wingR2': .02, 'wingL3': .035, 'wingR3': .035, 'wingL4': .035, 'wingR4': .035}, add=beat(lambda t: (t - 2.2) / .2, flutter, .03))
# somersault, wraps itself up, sways and sleeps (.4 - 2.3); wakes with a start, falls out of it
SWAY = [(.5 + i * .3, {**B(4 * S(i * .25 + .1), 180 + 7 * S(i / 3), 9 * S(i / 6), .05 * S(i / 3), 0, .10)}) for i in range(7)]
rig.act('hang', 2.9, [(0, HOVER), (.12, {**B(-6, -16, 0, 0, 0, -.10), **OPEN}), (.36, {**B(0, 198, 0, 0, 0, .16), 'head': (0, 0, 0), **wings((-8, 48), (-14, 40), (-6, 26), (2, 20)), **FEET(0)}, 'inout'), (.50, {**B(0, 178, 0, 0, 0, .10), **WRAP, **FEET(-14)}, 'back'), *SWAY, (1.1, {'head': (0, 0, 14), **WRAP}), (1.7, {'head': (4, 0, -10), **wings((-14, 70), (-22, 61), (-10, 40), (4, 26))}), (2.3, {**WRAP, 'head': (0, 0, 0)}),
    (2.38, {**B(0, 180, 0, 0, 0, .20), 'head': (-34, 0, 0), **wings((0, 36), (-6, 20), (0, 10), (4, 8))}, 'snap'), (2.46, {**B(0, 180, 6, 0, 0, .16), 'head': (-30, 0, 20)}), (2.54, {'head': (-30, 0, -20)}), (2.62, {**B(6, 140, 0, 0, 0, -.02), 'head': (-10, 0, 0), **OPEN}, 'in'), (2.80, {**B(-14, -6, 0, 0, 0, -.14), **wings((-24, 40), (-10, 20), (-6, 14), (0, 10))}, 'out'), (2.9, HOVER)])
rig.act('hit', .32, [(0, HOVER), (.05, {**B(-42, 14, 20, 0, .16, .06), 'head': (34, -16, -18), **wings((12, 56), (-6, 40), (-10, 40), (-4, 30), r=[(-18, 40), (-20, 34), (-16, 30), (-6, 20)]), **FEET(-40)}, 'snap'), (.17, {**B(-6, -10, -8, 0, .04, -.06), 'head': (4, 6, 8), **OPEN}), (.32, HOVER)])
# falls out of the sky as a bundle, bursts open just above the floor
rig.act('spawn', .85, [(0, {**B(0, 180, 0, 0, 0, 2.6), 'head': (0, 0, 0), **WRAP, **FEET(-14)}), (.26, {**B(0, 180, 180, 0, 0, .10)}, 'in'), (.34, {**B(10, 110, 260, 0, 0, -.16), **wings((-6, 40), (-10, 24), (0, 10), (4, 8))}, 'lin'), (.48, {**B(-28, 0, 360, 0, .06, .26), 'head': (18, 0, 0), **OPEN, **FEET(-20)}, 'out'), (.64, {**B(-6, 0, 360, 0, 0, .10), **wings((-24, 42), (-8, 18), (-4, 14), (0, 10))}), (.85, {**HOVER, **B(12, 0, 360)})], add=beat(lambda t: (t - .85) / .44, lambda t: smooth((t - .62) / .2)))
# one wing beats like mad, the other hangs: round and round, just above the floor
D = 1.2
rig.act('stun', D, [(0, {**B(-10, 26, 0, .04, 0, -.42), 'head': (26, 14, 20), **FEET(-20)}), (D * .25, {**B(-4, 34, 90, 0, .04, -.50), 'head': (30, -10, -16)}), (D * .5, {**B(-10, 26, 180, -.04, 0, -.42), 'head': (26, 14, 20)}), (D * .75, {**B(-4, 34, 270, 0, -.04, -.50), 'head': (30, -10, -16)}), (D, {**B(-10, 26, 360, .04, 0, -.42), 'head': (26, 14, 20)})], loop=True,
        add=lambda t, b, r, l, s: ([r[i] + (flap(t / .2, .8)[b][i] if 'R' in b else wings((-34, 10), (-24, 8), (-20, 0), (-6, 0))[b][i]) for i in range(3)], l, s) if b.startswith('wing') else None)
export('f_glazewing')

"""Glazewing (region 3): a stained glass window that learned to fly -> assets/f_glazewing.glb"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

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
rig = Rig([BONES[0]] + [(n, q, fit(a), fit(b)) for n, q, a, b in BONES[1:]])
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
export('f_glazewing')

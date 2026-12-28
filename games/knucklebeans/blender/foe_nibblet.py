"""Nibblet: a handful of fish behind a mouthful of jaw. Swims at knee height, always in company, always chewing on something - mostly on nothing. -> assets/f_nibblet.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

TANG, TANG_D, CREAM, TURQ, FOAM, INK, MOUTH, EYE, TOOTH = C('#ff6518', 'satin'), C('#d93a1c', 'satin'), '#ffe7bd', C('#12bfc4', 'satin'), '#d2fff0', '#23205a', '#8a1444', C('#f2fff2', 'glow'), '#fffaf0'
K, UP = .90, .06                                                       # built big, worn small: scale and height above the ground
def fit(p): return V((p[0] * K, p[1] * K, p[2] * K + UP))
BONES = [('body', 'root', (0, .04, .52), (0, .04, .74)), ('jaw', 'body', (0, .02, .40), (0, -.46, .40)), ('eyes', 'body', (0, -.20, .66), (0, -.20, .80)), ('brow', 'body', (0, -.24, .74), (0, -.36, .74)), ('crest', 'body', (0, .02, .76), (0, .20, 1.0)),
         ('tail', 'body', (0, .28, .55), (0, .50, .56)), ('fan', 'tail', (0, .50, .56), (0, .84, .66)), ('finL', 'body', (.20, .04, .44), (.50, .22, .42)), ('finR', 'body', (-.20, .04, .44), (-.50, .22, .42))]
rig = Puppet([('root', None, (0, 0, 0), (0, 0, .1))] + [(n, q, fit(a), fit(b)) for n, q, a, b in BONES], soft={'crest': (3.4, .2, 0, 30)}); m = Model('nibblet')

# head and body are one wedge: a wide face, hardly anything behind it
b = hull([(0, -.43, .50), (.12, -.40, .495), (-.12, -.405, .495), (.225, -.18, .45), (-.225, -.18, .45), (.235, -.01, .425), (-.235, -.01, .425), (0, -.40, .60), (.09, -.37, .59), (-.10, -.375, .59), (.265, -.02, .57), (-.265, -.02, .575),
          (0, -.19, .755), (.145, -.15, .735), (-.15, -.15, .735), (.12, .08, .765), (-.12, .08, .77), (0, .09, .80), (.165, .20, .60), (-.165, .20, .60), (.14, .20, .43), (-.14, .20, .43), (0, .27, .73), (.055, .38, .505), (-.055, .38, .505), (.05, .38, .61), (-.05, .38, .61), (.15, .03, .36), (-.15, .03, .36), (0, .20, .345)], TANG)
b.zigzag((0, .05, .475), (0, -.10, 1), .30, .045, 7, below=CREAM, turn=.25)
b.paint(MOUTH, lambda c, n: n.z < -.35 and c.y < -.03)
for y, z, k in ((.045, .785, 1), (.225, .735, .72)): b.patch((0, y, z), (0, .22, .97), [(-.21 * k, .10), (-.08 * k, .02), (0, -.075), (.08 * k, .02), (.21 * k, .10), (.17 * k, -.01), (0, -.145), (-.17 * k, -.01)], INK, up=(0, 1, -.2), depth=.2)      # two arrows on its back: that way
m.add(clean(b), 'body')

# the jaw: a scoop, wider and longer than the head it belongs to
j = hull([(.245, .04, .40), (-.245, .04, .40), (.298, -.20, .425), (-.298, -.20, .425), (.215, -.47, .46), (-.22, -.475, .46), (0, -.575, .47), (.18, .05, .27), (-.18, .05, .27), (.225, -.21, .19), (-.225, -.21, .19), (.14, -.42, .21), (-.145, -.425, .21), (0, -.49, .225), (0, -.22, .155)], TANG)
j.zigzag((0, -.24, .27), (0, .08, 1), .32, .04, 6, below=CREAM, turn=.1); j.paint(MOUTH, lambda c, n: n.z > .85); m.add(clean(j), 'jaw')
def tooth(w, h): return drop(hull([(-w, -.02, 0), (w, -.02, 0), (0, .055, 0), (.2 * w, -.012, h)], TOOTH), lambda c, n: abs(n.z) > .9)
for x, y, w, h, yaw in ((.20, -.455, .07, .20, 34), (.055, -.535, .055, .12, 12), (-.10, -.52, .066, .175, -14), (-.24, -.40, .06, .12, -54), (.272, -.28, .055, .115, 74), (-.28, -.19, .055, .14, -84)): m.add(tooth(w, h).rot(0, 0, yaw).move(x, y, .445), 'jaw')
for x, y, w, h, yaw in ((-.015, -.415, .055, .10, 0), (.13, -.385, .045, .08, 24), (-.145, -.385, .048, .085, -28)): m.add(tooth(w, -h).rot(0, 0, yaw).move(x, y, .51), 'body')

# big eyes under a bad temper
for s, k in ((1, 1), (-1, 1.12)):
    e = eye(.205, .20, EYE, INK, .30, INK, .03).scale(k).rot(-34, 0, 38); br = hull([(-.135, -.055, -.03), (-.125, .03, .0), (.125, -.02, .05), (.10, .09, .05), (-.12, -.045, .02), (-.105, .03, .03), (.115, -.01, .095), (.085, .08, .075)], INK).scale(k).rot(-14, 0, 38)
    if s < 0: flip(e); flip(br)
    m.add(e.move(.160 * s, -.250, .662), 'eyes'); m.add(br.move(.142 * s, -.205, .748), 'brow')

# the crest, a mohawk of fins; one of them has been in somebody else's mouth
for x, y, tx, ty, tz, r in ((.0, -.04, .01, .20, 1.10, .085), (.045, .03, .15, .30, .98, .07), (-.045, .03, -.13, .26, .93, .065)): m.add(drop(spike((x, y, .74), (tx, ty, tz), r, 4, segs=2, col=TURQ, tipcol=FOAM, at=.62, bend=(0, -.05, .02), flat=.42), lambda c, n: n.z < -.7 and c.z < .8), 'crest')

# fins like wings, a tail like a V: seen from above it is an arrow
f = plate([(0, -.08), (.17, -.055), (.40, .13), (.27, .13), (.25, .22), (.15, .15), (.11, .20), (0, .10)], .04, .016, TURQ).rot(-90, 0, 0); f.cut((.235, .10, 0), (1, .35, 0), FOAM); m.both(clean(f).rot(0, 10, 0).move(.20, .03, .44), 'finL')
m.add(loft([R((0, .30, .555), .10, .115), R((0, .42, .56), .062, .08, INK), R((0, .52, .565), .045, .055)], 6, TANG_D, cap0=False, cap1=False), 'tail')
for s, k in ((1, 1), (-1, .92)):
    q = hull([(-.02, .0, -.05), (.02, .0, .05), (.075, .12, .11), (.05, .14, -.015), (.21, .30, .235), (.12, .36, .13), (.015, .17, .02), (.09, .20, .16), (.035, .10, -.035)], TURQ).cut((.125, .25, .15), (.55, .75, .35), FOAM).scale(k)
    if s < 0: flip(q)
    m.add(clean(q).move(0, .50, .57), 'fan')
m.add(hull([(.018, .50, .56), (-.018, .50, .56), (0, .60, .40), (0, .72, .335), (.014, .63, .50), (-.014, .63, .50), (0, .66, .47)], TURQ).cut((0, .64, .40), (0, .6, -.8), FOAM), 'fan')
for v in m.bm.verts: v.co = fit(v.co)
rig.bind(m.build(ao=.58, reach=.34))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
def pec(up, back=0, r=None): u, b = r or (up, back); return {'finL': (0, -up, back), 'finR': (0, u, -b)}
FACE = {'eyes': {'s': 1, 'l': T}, 'brow': {'l': T, 'r': T}}; WILD = {'eyes': {'s': 1.22, 'l': (0, -.01, .01)}, 'brow': {'l': (0, .02, .06), 'r': (-14, 0, 0)}}; MEAN = {'eyes': {'s': (1, .9, 1), 'l': T}, 'brow': {'l': (0, -.015, -.018), 'r': (8, 0, 0)}}
REST = {'body': {'l': T, 'r': T, 's': 1}, 'jaw': T, 'crest': T, 'tail': T, 'fan': T, **pec(0), **FACE}
def wag(beat, much=1, turn=1):
    """adds the wave that runs through a fish: nose a little, tail a lot, always later. beat = seconds per stroke"""
    k = much if callable(much) else lambda t: much
    def f(t, b, r, l, s):
        a = {'body': (0, 9 * turn), 'tail': (.16, 26), 'fan': (.32, 34)}.get(b)
        if a: return [r[0], r[1] + (4 * turn * S(t / beat, 1, .1) * k(t) if b == 'body' else 0), r[2] + a[1] * S(t / beat, 1, -a[0]) * k(t)], [l[0] + (.02 * S(t / beat, 1, .25) * k(t) if b == 'body' else 0), l[1], l[2]], s
    return f

D = 1.6
rig.act('idle', D, [(0, {**REST, 'jaw': (6, 0, 0)}), (.4, {'body': {'l': (0, 0, .03), 'r': (-3, 0, 8)}, **pec(18, 10)}), (.62, {'jaw': (8, 0, 0)}), (.72, {'jaw': (40, 0, 0)}, 'out'), (.78, {'jaw': (0, 0, 0)}, 'in'), (.86, {'jaw': (34, 0, 0)}, 'out'), (.92, {'jaw': (0, 0, 0)}, 'in'), (.8, {'body': {'l': (0, 0, 0), 'r': (2, 0, 0)}, **pec(-16, -8)}), (1.2, {'body': {'l': (0, 0, -.03), 'r': (-3, 0, -8)}, **pec(18, 10), 'jaw': (10, 0, 0)})], loop=True, add=wag(.8, .6, .4))
D = .72
rig.act('move', D, [(0, {**REST, **MEAN, 'jaw': (10, 0, 0), 'body': {'r': (4, 0, 0), 'l': (0, 0, .015)}, **pec(-8, 24)}), (D * .25, {**pec(10, 16)}), (D * .5, {'body': {'r': (2, 0, 0), 'l': (0, 0, -.015)}, **pec(-8, 24), 'jaw': (8, 0, 0)}), (D * .62, {'jaw': (36, 0, 0)}, 'out'), (D * .72, {'jaw': (0, 0, 0)}, 'in'), (D * .84, {'jaw': (30, 0, 0)}, 'out'), (D * .94, {'jaw': (2, 0, 0)}, 'in'), (D * .75, {**pec(10, 16)})], loop=True, add=wag(D / 2))
COIL = {'body': {'l': (0, .15, .05), 'r': (-20, 0, 0), 's': (1.06, .92, 1.06)}, 'jaw': (64, 0, 0), 'tail': (18, 0, 0), 'fan': (16, 0, 0), **pec(30, -26), **MEAN}
# coils up with its mouth wide open (- .34), darts (.36 - .50), snaps. Then its teeth are stuck in each other: shakes its head until they come apart (.97)
SHAKE = [(.54 + .045 * i, {'body': {'l': (0, 0, .01), 'r': (10, 14 if i % 2 else -14, 24 if i % 2 else -24)}, 'jaw': (0, 0, 0)}) for i in range(10)]
rig.act('nip', 1.25, [(0, REST), (.26, COIL, 'out'), (.36, {**COIL, 'body': {'l': (0, .18, .05), 'r': (-23, 0, 0), 's': (1.07, .9, 1.07)}, 'jaw': (70, 0, 0)}), (.42, {'body': {'l': (0, -.04, 0), 'r': (6, 0, 0), 's': (.9, 1.2, .92)}, 'jaw': (62, 0, 0), 'tail': (-6, 0, 0), 'fan': (-6, 0, 0), **pec(-20, 46)}, 'snap'), (.50, {'body': {'l': (0, 0, -.01), 'r': (18, 0, 0), 's': (1.12, .9, 1.02)}, 'jaw': (-3, 0, 0)}, 'snap'), *SHAKE, (.56, {**WILD, 'body': {'s': 1}, **pec(24, 0)}), (.74, pec(-14, 6)), (.92, {**pec(24, 0), **WILD}),
    (.99, {'body': {'l': (0, .07, .05), 'r': (-26, 0, 0), 's': (.96, 1.06, .98)}, 'jaw': (52, 0, 0), **pec(40, -20)}, 'snap'), (1.10, {'body': {'l': (0, .02, -.01), 'r': (6, 0, 0), 's': 1}, 'jaw': (4, 0, 0), **FACE}), (1.25, REST)], add=wag(.18, lambda t: .7 * smooth((t - .5) / .1) * (1 - smooth((t - .95) / .2)), 0))
# the whole shoal turns the same way, opens its mouths - and off
rig.act('ready', .6, [(0, REST), (.24, {**COIL, 'body': {'l': (0, .12, .04), 'r': (-14, 0, 0)}, 'jaw': (48, 0, 0)}, 'out'), (.60, {**COIL, 'body': {'l': (0, .20, .03), 'r': (-16, 0, 0)}, 'jaw': (58, 0, 0)})], add=wag(.15, lambda t: .45 * smooth(t / .3), .5))
D = .24
rig.act('rush', D, [(0, {**REST, **MEAN, 'body': {'r': (3, 0, 0), 's': (.92, 1.16, .92)}, 'jaw': (50, 0, 0), 'crest': (-22, 0, 0), **pec(-16, 48)}), (D * .5, {'jaw': (2, 0, 0)}, 'in'), (D, {'jaw': (50, 0, 0), 'crest': (-22, 0, 0)}, 'out')], loop=True, soft={}, add=wag(D, .8, .6))
rig.act('hit', .3, [(0, REST), (.045, {'body': {'l': (0, .12, .04), 'r': (-26, 34, 26), 's': (1.1, .88, 1.1)}, 'jaw': (44, 0, 0), 'tail': (-20, 0, -26), 'fan': (-16, 0, -22), **pec(50, -20), **WILD}, 'snap'), (.15, {'body': {'l': (0, .02, -.02), 'r': (8, -14, -10), 's': (.98, 1.04, .98)}, 'jaw': (8, 0, 0), 'tail': (6, 0, 16), 'fan': (4, 0, 14), **pec(-10)}), (.3, REST)])
# up out of the ground like a cork
rig.act('spawn', .8, [(0, {**REST, 'body': {'l': (0, 0, -1.15), 'r': (-86, 0, 0), 's': (.86, 1.15, .86)}, 'jaw': (0, 0, 0), **pec(-30, 50)}), (.28, {'body': {'l': (0, 0, .50), 'r': (-80, 0, 0), 's': (.95, 1.05, .95)}, 'jaw': (56, 0, 0), **pec(40, -10)}, 'out'), (.44, {'body': {'l': (0, .04, .40), 'r': (10, 0, 0), 's': 1}, 'jaw': (30, 0, 0), **pec(56, -20), **WILD}), (.58, {'body': {'l': (0, 0, -.08), 'r': (12, 0, 0), 's': (1.08, 1, .9)}, 'jaw': (0, 0, 0), **pec(-20), **MEAN}, 'in'), (.70, {'body': {'l': (0, 0, .03), 'r': (-4, 0, 0), 's': 1}, **pec(12)}), (.8, REST)], add=wag(.13, lambda t: 1 - smooth((t - .3) / .3), .8))
# belly up
D = 1.2
rig.act('stun', D, [(D * i / 12, {**WILD, 'body': {'l': (.03 * S(i / 12), 0, -.10 + .035 * S(i / 12, 2)), 'r': (8 * S(i / 12, 1, .25), 180 + 16 * S(i / 12), 10 * S(i / 12, 1, .1)), 's': 1}, 'jaw': (30 + 12 * S(i / 12, 2, .1), 0, 0), 'tail': (-10, 0, 14 * S(i / 12, 1, -.1)), 'fan': (-14, 0, 16 * S(i / 12, 1, -.2)), **pec(-34 + 10 * S(i / 12), 10, (-34 - 10 * S(i / 12, 1, .2), 10))}) for i in range(13)], loop=True)
export('f_nibblet')

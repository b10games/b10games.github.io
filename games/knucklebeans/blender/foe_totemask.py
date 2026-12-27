"""Totemask: one block of a broken totemite. It has three faces and no idea which one it is: laughing, raging, weeping. The red one bites. -> assets/f_totemask.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

TEAL, VIO = C('#19b9ae', 'satin'), C('#7d3bc4', 'satin')
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('footL', 'root', (.20, 0, .10), (.20, -.2, .05)), ('footR', 'root', (-.20, 0, .10), (-.20, -.2, .05)), ('body', 'root', (0, 0, .13), (0, 0, .40)), ('spin', 'body', (0, 0, .16), (0, 0, .45)),
         ('tuft', 'spin', (0, .02, .70), (0, .08, 1.05))]
rig = Puppet(BONES, soft={'tuft': (3.2, .15, 0, 40)}); m = Model('totemask')
for x, b in ((.20, 'footL'), (-.20, 'footR')): m.add(stub(x, -.04, 1.45), b)
m.add(hull(hexa(.98, .07, .70) + hexa(.98, .155, .92), POST), 'body'); m.add(mask_block(.98).move(0, 0, .16), 'spin')
for i in range(3):
    a = 60 + 120 * i; m.add(spike((0, -.42, .30), (0, -.66, .46), .07, 4, segs=2, col=TRIM, bend=(0, -.03, -.03)).rot(0, 0, a), 'spin')
    m.add(spike((0, -.12, .71), (0, -.34, 1.00), .095, 4, segs=2, col=(TEAL, VIO, TEAL)[i], tipcol=TRIM, at=.6, flat=.36, bend=(0, -.03, 0)).rot(0, 0, a - 60), 'tuft')
m.add(spike((0, 0, .71), (0, .05, 1.16), .11, 4, segs=2, col=C('#ff5a3c', 'satin'), tipcol=TRIM, at=.64, flat=.45, bend=(0, -.03, 0), turn=45), 'tuft')
rig.bind(m.build(ao=.6, reach=.35))

# ------------------------------------------------------------------ clips. To show a face: spin 0 = laughing, -120 = raging, -240 = weeping
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0); F = {'l': T, 'r': T, 's': 1}
REST = {'footL': F, 'footR': F, 'body': F, 'spin': T}
def B(l=T, r=T, z=1, w=None): w = w or 1 + (1 - z) * .5; return {'body': {'l': l, 'r': r, 's': (w, w, z)}}
def feet(l=T, r=T, both=None): return {'footL': {'l': l, 'r': r}, 'footR': {'l': both or l, 'r': r}}

# mood swings: it laughs and bounces, clicks round, trembles with rage, clicks round, droops and sobs
rig.act('idle', 3.0, [(0, {**REST, **B()}), (.18, B(z=.90)), (.32, B((0, 0, .05), (-7, 0, 0), 1.06)), (.46, B(z=.90)), (.60, B((0, 0, .05), (-8, 5, 0), 1.06)), (.74, B(z=.90)), (.86, B()), (.90, {'spin': (0, 0, 12)}), (1.02, {'spin': (0, 0, -132)}, 'out'), (1.08, {'spin': (0, 0, -120), **B(r=(9, 0, 0), z=.96)})] +
    [(1.14 + .06 * i, B((.018 if i % 2 else -.018, 0, 0), (10, 2 if i % 2 else -2, 0), .95)) for i in range(11)] + [(1.86, B(r=(4, 0, 0))), (1.90, {'spin': (0, 0, -108)}), (2.02, {'spin': (0, 0, -252)}, 'out'), (2.08, {'spin': (0, 0, -240), **B(r=(12, 0, 0), z=.93)}), (2.24, B(r=(16, 4, 0), z=.86)), (2.36, B((0, 0, .02), (8, 2, 0), .98)), (2.50, B(r=(17, -4, 0), z=.86)), (2.62, B((0, 0, .02), (9, -2, 0), .98)), (2.74, B(r=(14, 0, 0), z=.90)), (2.82, {'spin': (0, 0, -228)}), (2.92, {**B(), 'spin': (0, 0, -368)}, 'out'), (3.0, {'spin': (0, 0, -360)})], loop=True)
# three hops with a turn in the air, every hop another face: 4.3 m per cycle at 3.6 m/s (contact .12 of every .4 s)
def hop(i):
    t = .4 * i; y = .21; x = 1 if i % 2 else -1; a = -120 * i
    return [(t, {**feet((0, -y, 0)), **B((0, -y, 0), (8, 4 * x, 0), .97), 'spin': (0, 0, a)}, 'in'), (t + .06, {**feet(T), **B((0, 0, -.02), (12, 5 * x, 0), .80)}), (t + .12, {**feet((0, y, 0), (18, 0, 0)), **B((0, y, .03), (4, 0, 0), 1.10), 'spin': (0, 0, a - 6)}), (t + .26, {**feet((0, 0, .24), (26, 0, 0), (0, .03, .20)), **B((0, 0, .27), (-9, -4 * x, 0), 1.03), 'spin': (0, 0, a - 76)}, 'out')]
rig.act('move', 1.2, hop(0) + hop(1) + hop(2) + [(1.2, {**hop(0)[0][1], 'spin': (0, 0, -360)}, 'in')], loop=True)
# the red face clicks to the front (.12), it leans back, jumps at .40 and lands flat on its face at .54, kicks (until .95), springs up again
flat = lambda z=.0, k=0, y=-.10: {**B((0, y, .20 + z), (90, 0, 0), 1), 'footL': {'l': (0, y, .20 + z), 'r': (90 + 26 * k, 0, 0)}, 'footR': {'l': (0, y, .20 + z), 'r': (90 - 26 * k, 0, 0)}}
rig.act('attack', 1.3, [(0, {**REST, **B()}), (.04, {'spin': (0, 0, 14)}), (.12, {'spin': (0, 0, -130), **B(z=.94)}, 'out'), (.17, {'spin': (0, 0, -120)}), (.32, {**B((0, .07, -.02), (-17, 0, 0), .84), **feet((0, .02, 0))}, 'out'), (.38, B((0, .08, -.02), (-19, 0, 0), .82)), (.45, {**B((0, -.05, .24), (18, 0, 0), 1.14), **feet((0, .08, .16), (30, 0, 0))}, 'in'), (.54, {**flat(), **B((0, -.10, .19), (92, 0, 0), .90)}, 'in'), (.60, flat(.09)), (.67, flat(0), 'in'), (.74, flat(0, 1)), (.81, flat(0, -1)), (.88, flat(0, 1)), (.95, {**flat(0, 0), **B((0, -.10, .20), (96, 0, 0), .86)}),
    (1.04, {**B((0, -.02, .26), (22, 0, 0), 1.10), **feet((0, 0, .22), (10, 0, 0)), 'spin': (0, 0, -120)}), (1.13, {**B(r=(-8, 0, 0), z=.86), **feet(), 'spin': (0, 0, -330)}, 'in'), (1.21, {**B(r=(3, 0, 0), z=1.05), 'spin': (0, 0, -366)}), (1.3, {**B(), 'spin': (0, 0, -360)})])
# the weeping face jumps to the front
rig.act('hit', .3, [(0, {**REST, **B()}), (.05, {**B((0, .12, 0), (-22, 7, 0), .80), 'spin': (0, 0, -240)}, 'snap'), (.16, {**B((0, .02, .03), (7, -3, 0), 1.08), 'spin': (0, 0, -236)}), (.22, {'spin': (0, 0, -250)}), (.3, {**B(), 'spin': (0, 0, -360)})])
# tumbles down from the stack, bounces, shakes itself
rig.act('spawn', .8, [(0, {**feet((0, 0, 1.15), (30, 0, 0)), **B((0, 0, 1.15), (0, 0, 0), 1), 'spin': (0, 0, 420)}), (.24, {**feet((0, 0, 0)), **B((0, 0, 0), (0, 0, 0), 1), 'spin': (0, 0, 90)}, 'in'), (.29, B(z=.70)), (.40, {**feet((0, 0, .20), (14, 0, 0)), **B((0, 0, .24), (0, 8, 0), 1.10), 'spin': (0, 0, 0)}, 'out'), (.50, {**feet(), **B((0, 0, 0), (0, 3, 0), 1)}, 'in'), (.54, B(z=.84)), (.62, B(r=(0, -6, 0), z=1.05)), (.70, B(r=(0, 4, 0), z=.98)), (.8, B())])
rig.act('stun', 1.5, [(1.5 * i / 15, {**feet(), 'footL': {'l': (0, 0, .05 * max(0, S(i / 15, 2))), 'r': T}, 'footR': {'l': (0, 0, .05 * max(0, -S(i / 15, 2))), 'r': T}, **B((.05 * S(i / 15), .03 * S(i / 15, 1, .25), 0), (11 * S(i / 15, 1, .25), 13 * S(i / 15), 0), .96), 'spin': (0, 0, -360 * i / 15)}, 'lin') for i in range(16)], loop=True)
export('f_totemask')

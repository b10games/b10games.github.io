"""Nutcase (Tanglewild): an acorn with long arms and mad eyes. Throws nuts from far away - and when you come near, it shuts its cap like a helmet. -> assets/f_nutcase.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

NUT, NUT_L, NUT_D, CAP, CAP_L, TIPS, DARK, LIMB, HAND, WHITE, LEAF, LEAF_D, TWIG = C('#ffc832', 'satin'), C('#ffe27a', 'satin'), C('#e07a22', 'satin'), '#52223a', '#84384a', C('#ffb648', 'satin'), '#241022', '#4a1a34', '#ffe0a0', C('#fffbe6', 'glow'), '#b8ee3a', '#74b81e', '#a86a3a'
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .26), (0, 0, .36)), ('body', 'hips', (0, 0, .28), (0, 0, .70)), ('cap', 'body', (0, 0, .74), (0, 0, 1.08)), ('twig', 'cap', (0, 0, 1.12), (.06, .02, 1.36)), ('eyes', 'body', (0, -.36, .59), (0, -.36, .69))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('arm%s1' % s, 'body', (.33 * x, .0, .56), (.50 * x, .05, .42)), ('arm%s2' % s, 'arm%s1' % s, (.50 * x, .05, .42), (.55 * x, -.07, .24)), ('hand' + s, 'arm%s2' % s, (.55 * x, -.07, .24), (.555 * x, -.12, .08)),
              ('leg%s1' % s, 'hips', (.13 * x, .01, .28), (.155 * x, -.08, .17)), ('leg%s2' % s, 'leg%s1' % s, (.155 * x, -.08, .17), (.15 * x, .03, .07)), ('foot' + s, 'leg%s2' % s, (.15 * x, .03, .07), (.155 * x, -.13, .02))]
BONES += [('nut', 'handR', (-.555, -.13, .06), (-.555, -.13, -.10))]
rig = Puppet(BONES, soft={'twig': (3.6, .18, 0, 45), 'cap': (4.4, .4, 0, 9)}); m = Model('nutcase')

# the nut: golden, with a dark jagged bottom
b = loft([R((0, 0, .12), .04), R((0, 0, .20), .20), R((0, -.005, .36), .345, .335), R((0, -.005, .56), .39, .375), R((0, 0, .74), .36, .35), R((0, 0, .86), .24)], 9, NUT, stagger=True, flat=True, cap1=False)
b.zigzag((0, 0, .30), (0, 0, 1), .33, .045, 6, below=NUT_D, turn=.35); m.add(clean(b), 'body')

# the cap: three jagged skirts one over the other, dark below, golden tips. A crooked twig with one leaf
def row(z1, r1, z0, r0, col, n, zig, turn, inner=.80):
    return loft([R((0, 0, z1 + .06), r1 * inner), R((0, 0, z1), r1, zig=zig, turn=turn), R((0, 0, z1 + .055), r1 * 1.015, zig=zig, turn=turn, col=col), R((0, 0, (z0 + z1) / 2 + .04), (r0 + r1) / 2 * 1.06, turn=turn), R((0, 0, z0), r0, turn=turn)], n, DARK, flat=True, cap0=False, cap1=False)
r1, r2, r3 = row(.685, .475, .98, .34, CAP, 11, .040, 0), row(.875, .425, 1.10, .19, CAP_L, 9, .040, 9), row(1.02, .275, 1.17, .04, CAP, 7, .034, 4)
for r, z in ((r1, .735), (r2, .925), (r3, 1.06)): r.paint(TIPS, lambda c, n, z=z: c.z < z and n.z > -.35 and V((c.x, c.y)).length > .22)
m.add(join(clean(r1), clean(r2), clean(r3)), 'cap')
m.add(tube([(0, 0, 1.13), (.01, .01, 1.22), (.07, .02, 1.30)], [.055, .04, .05], 5, TWIG, cap0=False), 'twig')
lf = plate([(0, -.02), (.09, .07), (.20, .08), (.31, 0), (.18, -.09), (.07, -.09)], .03, .008, LEAF); lf.paint(LEAF_D, lambda c, n: c.z < -.01); m.add(lf.rot(-62, 0, 0).rot(0, -24, 20).move(.06, .02, 1.29), 'twig')

# the face: one big mad eye and a small one, a grin with too few teeth
for x, z, k, px, pz in ((.135, .575, 1.0, -.012, -.012), (-.140, .570, .68, .020, .014)):
    e = tile([(k * .125 * cos(a * pi / 3.5 + .2), k * .125 * sin(a * pi / 3.5 + .2)) for a in range(7)], .02, .008, DARK); join(e, tile([(k * .096 * cos(a * pi / 3.5 + .2), k * .096 * sin(a * pi / 3.5 + .2)) for a in range(7)], 0, 0, WHITE).move(0, -.024, 0), tile([(-.026 + px, -.03 + pz), (.022 + px, -.032 + pz), (.03 + px, .02 + pz), (-.01 + px, .036 + pz)], 0, 0, DARK).move(0, -.029, 0))
    m.add(e.rot(-6, 0, 20 if x > 0 else -20).move(x, -.352, z), 'eyes')
m.add(tile([(-.185, .035), (-.06, .005), (.07, .002), (.19, .045), (.15, -.045), (.02, -.088), (-.12, -.055)], 0, 0, DARK).rot(10, 0, 0).move(0, -.374, .425), 'body')
for x, w, h in ((-.105, .05, .042), (-.015, .055, .05), (.105, .062, .046)): m.add(tile([(-w / 2, .0), (w / 2, .0), (w * .34, -h), (-w * .36, -h * .9)], .014, .004, HAND).rot(10, 0, 0).move(x, -.378, .426 + abs(x) * .06), 'body')

# long arms with big hands, short legs in heavy boots
m.both(tube([(.30, 0, .57), (.50, .05, .42), (.55, -.07, .24)], [.055, .05, .055], 5, LIMB, cap0=False, cap1=False), along(rig.seg('armL1', 'armL2'), .35))
hand = join(chunk((.19, .17, .16), 8, 4, HAND, (.555, -.09, .165)), *(hull([(.555 + x - .036, y - .03, .13), (.555 + x + .036, y - .03, .13), (.555 + x, y + .035, .13), (.555 + x * 1.2 - .026, y - .055, .02), (.555 + x * 1.2 + .026, y - .055, .02), (.555 + x * 1.2, y - .01, .0)], HAND) for x, y in ((-.048, -.11), (.045, -.11))), spike((.50, -.10, .20), (.43, -.19, .13), .042, 3, col=HAND))
m.both(hand, 'handL'); m.both(loft([R((.553, -.075, .275), .06), R((.553, -.08, .245), .085, zig=.012), R((.555, -.085, .215), .06)], 6, CAP_L, flat=True, cap0=False, cap1=False), 'handL')
m.both(tube([(.13, .01, .28), (.155, -.08, .17), (.15, .03, .07)], [.06, .05, .05], 4, LIMB, cap0=False, cap1=False), along(rig.seg('legL1', 'legL2'), .4))
m.both(drop(hull([(.075, .11, 0), (.225, .11, 0), (.09, .10, .10), (.21, .10, .10), (.055, -.10, 0), (.26, -.09, 0), (.075, -.09, .08), (.24, -.08, .08), (.155, -.20, 0), (.155, -.175, .06), (.15, -.02, .14)], CAP), lambda c, n: n.z < -.95), 'footL')
# the nut in its hand (only there while it throws)
q = loft([R((-.555, -.13, -.135), 0), R((-.555, -.13, -.05), .09), R((-.555, -.13, .01), .11, col=CAP), R((-.555, -.13, .07), .075), R((-.555, -.13, .10), 0)], 5, NUT, flat=True); m.add(q, 'nut')
rig.bind(m.build(ao=.5, reach=.32))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
def H(x=0, y=0, z=0, rx=0, ry=0, rz=0): return {'hips': {'l': (x, y, z), 'r': (rx, ry, rz)}}
def B(rx=0, ry=0, rz=0, w=1, h=1): return {'body': {'r': (rx, ry, rz), 's': (w, h, w)}}
def cap(rx=0, z=0, w=1, h=1, ry=0, rz=0): return {'cap': {'r': (rx, ry, rz), 'l': (0, 0, z), 's': (w, h, w)}}
def arm(s, up=0, out=0, el=0, tw=0, hand=0): x = 1 if s == 'L' else -1; return {'arm%s1' % s: (-up, -out * x, tw * x), 'arm%s2' % s: (-el, 0, 0), 'hand' + s: (-hand, 0, 0)}
def both(*a, **k): return {**arm('L', *a, **k), **arm('R', *a, **k)}
REST = {**H(), **B(), **cap(), 'eyes': {'s': 1, 'l': T}, **both(), 'nut': {'s': .01}, 'twig': T}
STAND = {'footL': still, 'footR': still}; eyes = lambda h: {'eyes': {'s': (1, 1, h)}}
def BS(ry=0, w=1, h=1, rz=0): return B(0, ry, rz, w, .7 * h)
CS = lambda rx=0, z=0: cap(rx, -.29 + z, 1.02, 1.44)
SHUT = {**H(0, 0, -.165), **BS(), **CS(), **both(-20, -50, 60), **eyes(.1)}

# giggles, scratches under its cap, giggles again
rig.act('idle', 2.4, [(0, REST), (.12, {**B(-4, 0, 6, 1.03, .97)}), (.24, {**B(-4, 0, 6, .97, 1.03), **both(12, 14, 20)}), (.36, {**B(-4, 0, 6, 1.03, .97)}), (.48, {**B(-4, 0, 6, .97, 1.03)}), (.62, {**B(2, 0, 0), **both()}), (.86, {**B(3, 7, -8), **arm('L', 150, -10, 62, 0, 20), **cap(-10, .05, 1, 1, 0, 0)}, 'inout'), (.98, {**arm('L', 158, -10, 50, 0, 20)}), (1.10, {**arm('L', 150, -10, 68, 0, 20)}), (1.22, {**arm('L', 158, -10, 50, 0, 20)}), (1.34, {**arm('L', 150, -10, 66, 0, 20), **cap(-10, .05)}), (1.62, {**B(0, 0, 10), **arm('L'), **cap(3, -.02)}), (1.72, {**eyes(.1)}), (1.80, {**eyes(1), **B(-3, -4, -12)}), (2.1, {**B(-3, -4, -12)}), (2.4, {})], loop=True, feet=STAND)
# runs with its arms flying behind it
D = .52; rig.act('move', D, [(D * i / 8, {**H(.03 * S(u), 0, .035 * abs(S(u)) - .03, 9), **B(4, 5 * S(u), 9 * S(u, 1, .25)), **arm('L', -46 + 10 * S(u, 2), 16, 26 + 14 * S(u, 2, .2)), **arm('R', -46 + 10 * S(u, 2, .5), 16, 26 + 14 * S(u, 2, .7)), **cap(-5 + 3 * S(u, 2), .012 + .014 * S(u, 2, .3))}) for i in range(9) for u in (i / 8,)], loop=True, feet={'footL': stride(3.0, D, .46, .11, 0), 'footR': stride(3.0, D, .46, .11, .5)})
# takes a nut out from under its cap, winds up like for the throw of its life, lets go at .66 and looks after it
rig.act('throw', 1.6, [(0, REST), (.12, {**H(0, 0, -.03), **B(4, 0, -6), **arm('R', 160, -14, 70, 0, 20), **cap(-16, .07)}, 'out'), (.20, {'nut': {'s': .01}, **cap(-18, .08)}), (.23, {'nut': {'s': 1.15, 'e': 'snap'}, **arm('R', 150, 10, 40)}), (.32, {'nut': {'s': 1}, **H(0, .02, -.02, -4), **B(-6, 0, -22), **arm('R', 96, 50, 30), **arm('L', 40, 20, 20), **cap(8, -.03)}), (.50, {**H(0, .10, .02, -12), **B(-14, -8, -52, 1.04, .97), **arm('R', 10, 88, 46, 0, 30), **arm('L', 84, 14, 14), **cap(2, .0)}, 'out'), (.58, {**H(0, .10, .02, -13), **B(-15, -8, -56), **arm('R', 0, 92, 50, 0, 34)}),
    (.66, {**H(0, -.12, .0, 14), **B(16, 6, 34, .97, 1.04), **arm('R', 128, 26, 6, 0, -10), **arm('L', -30, 30, 30), **cap(-6, .03), 'nut': {'s': 1}}, 'in'), (.675, {'nut': {'s': .01, 'e': 'snap'}}), (.78, {**H(0, -.14, -.05, 22), **B(24, 4, 46), **arm('R', 60, -20, 20), **arm('L', -46, 24, 30), **cap(-12, .06)}, 'out'), (.98, {**H(0, -.03, -.02, 2), **B(-2, 0, 4), **arm('R', 142, -26, 78, 0, 10), **arm('L', 0, 10, 10), **cap(3, -.01)}, 'inout'), (1.16, {**B(-4, 0, 9)}), (1.36, {**B(-4, 0, -7), **arm('R', 142, -26, 78, 0, 10)}), (1.6, REST)],
    feet={'footR': still, 'footL': path([(0, T), (.26, T), (.42, (.02, -.06, .22, -12), 'out'), (.56, (.02, -.12, .24, -16)), (.66, (.02, -.20, 0), 'in'), (.84, (.02, -.20, 0)), (.92, (.01, -.10, .05)), (1.0, T), (1.6, T)])})
# clack - shut. Then only a little gap: is it still there? Out again
wob = lambda t, d, k=1: [(t, BS(7 * d * k)), (t + .09, BS(-5 * d * k)), (t + .18, BS())]
rig.act('shut', 2.7, [(0, REST), (.06, {**H(0, 0, .05), **cap(-14, .14), **both(40, 40, 0), **eyes(1.25)}, 'out'), (.13, {**SHUT, **BS(0, 1.06, .90)}, 'in'), (.20, BS(0, .98, 1.03)), (.28, BS()), *wob(.62, 1), *wob(1.02, -1, .8), (1.42, SHUT), (1.52, {**CS(-9, .17), **eyes(.55)}, 'out'), (1.62, {**BS(), 'eyes': {'s': (1, 1, .55), 'l': (.02, 0, 0)}}), (1.74, BS(rz=24), 'inout'), (1.86, BS(rz=24)), (2.0, BS(rz=-24), 'inout'), (2.10, {**BS(rz=-24), **CS(-9, .17), **H(0, 0, -.165)}), (2.22, {**H(0, 0, .06, -4), **B(-6, 0, 0, .95, 1.07), **cap(-12, .13, 1, 1.05), **both(110, 40, 20), **eyes(1.2)}, 'snap'), (2.38, {**H(0, 0, -.03, 3), **B(5, 0, 0, 1.04, .96), **cap(5, -.03), **both(20, 20, 20), **eyes(1)}), (2.7, REST)],
    feet={'footL': path([(0, T), (.06, (0, 0, .06)), (.13, (-.05, .04, .02, 0, 0, 0)), (2.12, (-.05, .04, .02)), (2.22, (0, 0, .07)), (2.32, T), (2.7, T)]), 'footR': path([(0, T), (.06, (0, 0, .06)), (.13, (.05, .04, .02, 0, 0, 0)), (2.12, (.05, .04, .02)), (2.22, (0, 0, .07)), (2.32, T), (2.7, T)])})
rig.act('hit', .3, [(0, REST), (.045, {**H(0, .07, -.03, -12), **B(-12, 8, -16, 1.08, .92), **cap(-20, .10), **both(50, 30, 10), **eyes(.3)}, 'snap'), (.15, {**H(0, .02, 0, 4), **B(5, -3, 6), **cap(6, -.02), **eyes(1)}), (.3, REST)], feet={'footL': path([(0, T), (.06, (.02, .03, .03, 8)), (.3, T)]), 'footR': path([(0, T), (.3, T)])})
# falls off a tree, shut. Bounces, opens: here I am
fall = [(0, 3.9), (.34, -.0), (.40, 0), (.52, .42), (.64, 0)]
rig.act('spawn', 1.0, [(0, {**SHUT, **H(0, 0, 3.7), **BS(rz=-160)}), (.34, {**SHUT, **BS(0, .94, 1.08)}, 'in'), (.40, {**H(0, 0, -.165), **BS(0, 1.18, .74)}, 'out'), (.52, {**H(0, 0, .25), **BS(9, .95, 1.06)}, 'out'), (.64, {**H(0, 0, -.165), **BS(-4, 1.08, .88)}, 'in'), (.71, SHUT), (.80, {**H(0, 0, .08, -4), **B(-6, 0, 0, .94, 1.08), **cap(-14, .15, 1, 1.06), **both(130, 40, 10), **eyes(1.25)}, 'snap'), (.89, {**H(0, 0, -.03, 3), **B(4, 0, 0, 1.05, .95), **cap(5, -.03), **both(20, 20, 20), **eyes(1)}), (1.0, REST)],
    feet={k: path([(0, (x, .04, 3.72)), (.34, (x, .04, .02), 'in'), (.40, (x, .04, 0)), (.52, (x, .04, .42), 'out'), (.64, (x, .04, 0), 'in'), (.72, (x, .04, 0)), (.80, (0, 0, .10)), (.88, T), (1.0, T)]) for k, x in (('footL', -.05), ('footR', .05))})
rig.act('stun', 1.3, [(1.3 * i / 10, {**H(.04 * S(u), .03 * S(u, 1, .25), -.09, 4 * S(u, 1, .3), 5 * S(u)), **B(9 + 7 * S(u, 1, .25), 11 * S(u), 0), 'cap': {'r': (6, -9, 360 * u), 'l': (0, 0, .03), 'e': 'lin'}, 'eyes': {'s': (1, 1, .5 + .12 * S(u, 2)), 'l': (.015 * S(u, 2), 0, 0)}, **arm('L', -8 + 14 * S(u), 8, 14), **arm('R', -8 - 14 * S(u), 8, 14)}) for i in range(11) for u in (i / 10,)], loop=True, feet={'footL': lambda t: (.05, -.03, 0, 0, 0, -20), 'footR': lambda t: (-.05, .02, 0, 0, 0, 24)})
export('f_nutcase')

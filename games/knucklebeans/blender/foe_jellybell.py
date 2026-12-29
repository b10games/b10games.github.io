"""Jellybell (The Drowned Court): a lady of the court in a gown of glass. Rings itself, and everybody near gets a bubble; pulses, and a ring runs over the floor. -> assets/f_jellybell.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

GLASS, GLASS_L, GLASS_D, GOLD, FRILL, FRILL_D, IN, VIO, VIO_D, TIP, PLUM, EYE, LID, LIGHT = C('#ff3fae', 'gem'), C('#ff9ad6', 'gem'), C('#c01a8a', 'gem'), C('#ffc63a', 'gold'), '#fff0c8', '#f0a8c8', '#5a1050', C('#ff74c8', 'satin'), C('#8a3df0', 'satin'), C('#8ff8ff', 'glow'), '#3a0f3e', C('#fff6a8', 'glow'), C('#ffd6ee', 'satin'), C('#fff0a0', 'hot')
SPOTS = [90, 18, 162, 306, 234]; RT = .40; LEN = .40; TOP = 1.34
def at(i, z, k=1): a = rad(SPOTS[i]); return (RT * k * cos(a), RT * k * sin(a), z)
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('bell', 'root', (0, 0, 1.40), (0, 0, 2.1)), ('hem', 'bell', (0, 0, 1.52), (0, 0, 1.28)), ('clap', 'bell', (0, 0, 1.86), (0, 0, 1.22)), ('eyes', 'bell', (0, -.56, 1.70), (0, -.56, 1.80)), ('crown', 'bell', (0, 0, 2.18), (0, 0, 2.46))]
for i in range(5):
    for j, n in enumerate('abc'): BONES.append(('t%d%s' % (i, n), 't%d%s' % (i, 'abc'[j - 1]) if j else 'hem', at(i, TOP - j * LEN), at(i, TOP - (j + 1) * LEN)))
rig = Puppet(BONES, soft={'clap': (1.5, .12, 0, 34), **{'t%d%s' % (i, n): (1.5 - .2 * j, .34, 0, 46) for i in range(5) for j, n in enumerate('abc')}}); m = Model('jellybell')
low = lambda p: {'hem': 1} if p.z < 1.45 else {'hem': .45, 'bell': .55} if p.z < 1.68 else {'bell': 1}

# the gown: ten panes of glass, one light, one dark, and a golden hem
b = loft([R((0, 0, 1.29), .735, col=GOLD, zig=.045), R((0, 0, 1.43), .665, col=GLASS, zig=-.03), R((0, 0, 1.66), .625), R((0, 0, 1.90), .53), R((0, 0, 2.08), .34), R((0, 0, 2.18), .13)], 10, GLASS, flat=True, cap0=False); pane = lambda c: int((math.degrees(math.atan2(c.y, c.x)) + 360 + 54) / 36) % 2
b.paint(GLASS_L, lambda c, n: c.z > 1.44 and pane(c)); b.paint(GLASS_D, lambda c, n: c.z > 2.10); m.add(b, low)
i_ = loft([R((0, 0, 1.30), .70, zig=.045), R((0, 0, 1.62), .50), R((0, 0, 1.92), .0)], 10, IN, flat=True, cap0=False)
for f in i_.bm.faces: f.normal_flip()
m.add(i_, low)
fr = [R((0, 0, 1.36), .62), R((0, 0, 1.17), .80, zig=.075)]; o = loft(fr, 14, FRILL, flat=True, cap0=False, cap1=False); q = loft(fr, 14, FRILL_D, flat=True, cap0=False, cap1=False)
for p in (o, q):
    p.bm.normal_update()
    for f in p.bm.faces:
        c = f.calc_center_median()
        if (V((c.x, c.y, 0)).dot(f.normal) > 0) != (p is o): f.normal_flip()
m.add(o, 'hem'); m.add(q, 'hem')

# what it rings with, and what it hangs on
m.add(tube([(0, 0, 1.86), (0, 0, 1.40)], .025, 3, GOLD, cap0=False, cap1=False), 'clap'); m.add(gem(.165, .36, 6, col=LIGHT, table=.4, up=.5).move(0, 0, 1.27), 'clap')
m.add(loft([R((0, 0, 2.14), .19, .19), R((0, 0, 2.20), .17), R((0, 0, 2.25), .07)], 6, GOLD, flat=True, cap0=False), 'crown')
for a, l, t in ((0, .30, 0), (-34, .21, .05), (34, .21, -.05)): m.add(spike((0, 0, 0), (0, 0, l), .065, 4, segs=2, col=GOLD, tipcol=LIGHT if not a else GLASS_L, at=.55, bend=(0, 0, 0), flat=.6, full=.5).rot(0, a, 0).move(t * -1, 0, 2.22), 'crown')

# a face that has seen better parties: heavy lids, long lashes, a small mouth
for s, k in ((1, 1), (-1, 1.08)):
    e = join(tile([(-.135, -.02), (-.06, -.105), (.08, -.095), (.155, .0), (.12, .10), (-.10, .10)], .03, .012, PLUM), tile([(-.095, -.02), (-.04, -.075), (.06, -.07), (.112, .0), (.09, .035), (-.08, .03)], 0, 0, EYE).move(0, -.036, 0), tile([(-.02, -.07), (.045, -.068), (.05, .032), (-.025, .03)], 0, 0, PLUM).move(0, -.041, 0),
             hull([(-.15, -.02, .02), (.17, -.02, .015), (-.155, -.075, .035), (.18, -.07, .025), (-.12, -.055, .115), (.13, -.055, .115), (-.11, 0, .13), (.12, 0, .13)], LID))
    for x, z, l in ((.15, .05, .15), (.10, .10, .14)): join(e, spike((x, -.03, z), (x + l * .85, -.12, z + l * .75), .028, 3, segs=1, col=PLUM))
    e.scale(k)
    if s < 0: flip(e)
    m.add(e.rot(10, 0, 19 * s).move(.215 * s, -.555, 1.70), 'eyes')
m.add(join(tile([(-.055, .0), (.0, -.055), (.055, .0), (.03, .045), (0, .022), (-.03, .045)], .03, .01, PLUM), tile([(-.025, .0), (0, -.025), (.025, .0), (0, .012)], 0, 0, GOLD).move(0, -.034, 0)).rot(6, 0, 0).move(.0, -.605, 1.525), low)

# five ribbons
for i in range(5):
    k = 1 if i % 2 else 1.25; pts = [at(i, TOP - LEN * 3 * u, 1 + .10 * sin(u * 9 + i)) for u in (0, .17, .34, .50, .67, .84, 1)]
    t = loft([R(pts[0], .070 * k), R(pts[1], .045 * k), R(pts[2], .080 * k), R(pts[3], .040 * k, col=VIO_D), R(pts[4], .066 * k), R(pts[5], .032 * k, col=TIP), R(pts[6], 0)], 4, VIO, cap0=False)
    m.add(t, along(rig.seg('t%da' % i, 't%db' % i, 't%dc' % i), .3))
rig.bind(m.build(ao=.62, reach=.40, ground=False))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
def be(z=0, rx=0, ry=0, rz=0, w=1, h=1, x=0, y=0): return {'bell': {'l': (x, y, z), 'r': (rx, ry, rz), 's': (w, w, h)}}
def hem(w=1, z=0): return {'hem': {'s': (w, w, 1 + z), 'r': T}}
def legs(out=0, twist=0, c=None): c = out if c is None else c; return {'t%d%s' % (i, n): (out * k * sin(rad(SPOTS[i])), -out * k * cos(rad(SPOTS[i])), twist * (j + 1)) for i in range(5) for j, n in enumerate('abc') for k in (1 if j == 0 else .5 if j == 1 else c / (out or 1) * .4,)}
def ey(h=1, z=0): return {'eyes': {'s': (1, 1, h), 'l': (0, 0, z)}}
REST = {**be(), **hem(), 'clap': T, 'crown': T, **legs(4), **ey()}
D = 2.2                                                                # a stroke: quick together, slowly apart
rig.act('idle', D, [(0, {**REST, **be(-.05, 0, 3)}), (.22, {**be(-.02, 0, 3, 0, .96, 1.07), **hem(.82, .10), **legs(-9)}, 'inout'), (.62, {**be(.10, 2, 0, 0, .98, 1.03), **hem(.90, .04), **legs(-3)}, 'out'), (1.32, {**be(.05, 0, -3, 0, 1.01, .99), **hem(1.04, -.02), **legs(10)}), (1.80, {**be(-.03, 0, -1, 0, 1.03, .97), **hem(1.08, -.04), **legs(13), **ey(1)}), (1.92, ey(.2)), (2.02, ey(1))], loop=True)
D = 1.1
rig.act('move', D, [(0, {**REST, **be(-.05, 12, 0, 0, 1.03, .97), **hem(1.10, -.05), **legs(16)}), (.18, {**be(0, 20, 2, 0, .92, 1.12), **hem(.72, .16), **legs(-16)}, 'inout'), (.46, {**be(.11, 17, 0, 0, .97, 1.05), **hem(.84, .06), **legs(-6)}, 'out'), (.82, {**be(.03, 12, -2, 0, 1.02, .98), **hem(1.06, -.03), **legs(12)})], loop=True)
# pulls everything in (- .85), and lets go
rig.act('pulse', 2.0, [(0, REST), (.45, {**be(.16, -5, 0, 0, .88, 1.16), **hem(.60, .20), **legs(-20), **ey(.55), 'crown': {'s': .8}}, 'out'), *[(.55 + .07 * i, {**be(.17 + .012 * i, -5, 3 if i % 2 else -3, 0, .86, 1.18), **hem(.55, .22)}) for i in range(5)], (.90, {**be(-.10, 4, 0, 0, 1.16, .80), **hem(1.52, -.28), **legs(50), **ey(1.35), 'crown': {'s': 1.3}}, 'snap'), (1.10, {**be(-.02, 0, 0, 0, 1.08, .90), **hem(1.36, -.18), **legs(36)}), (1.40, {**be(.05, 0, 0, 0, .96, 1.05), **hem(.92, .04), **legs(-4), **ey(1), 'crown': {'s': 1}}), (2.0, REST)])
# rings: up it goes and swings from side to side, four strokes at .55 .85 1.15 1.45
sw = lambda t, a, z: (t, {**be(z, -3, a, 0, 1, 1, -a * .006), 'clap': (0, -a * .9, 0), **legs(20)}, 'inout')
rig.act('bubble', 2.1, [(0, REST), (.28, {**be(.18, -4, -14, 0, .95, 1.08), **hem(.86, .06), **ey(.35), **legs(6)}, 'out'), sw(.55, 27, .34), sw(.85, -29, .40), sw(1.15, 27, .40), sw(1.45, -22, .34), (.5, hem(1.12, -.05)), (1.4, {**hem(1.12, -.05), **ey(.35)}), (1.75, {**be(.12, 0, 8), 'clap': T, **hem(1), **ey(1), **legs(4)}), (2.1, REST)])
rig.act('hit', .3, [(0, REST), (.05, {**be(.02, -20, 10, 10, 1.10, .88, 0, .10), **hem(1.24, -.1), **legs(24), **ey(1.4)}, 'snap'), (.16, {**be(.03, 7, -4, -4, .96, 1.04), **hem(.90, .05), **legs(-6), **ey(.6)}), (.3, REST)])
rig.act('spawn', 1.1, [(0, {**REST, **be(-2.7, 0, 0, -200, .5, 1.3), **hem(.4, .3), **legs(-20), **ey(.1)}), (.42, {**be(.42, 0, 0, 0, .74, 1.28), **hem(.5, .3), **legs(-18), **ey(.1)}, 'out'), (.60, {**be(.34, 0, 0, 0, 1.14, .84), **hem(1.4, -.2), **legs(46), **ey(1.3)}, 'snap'), (.84, {**be(.02, 0, 3, 0, .96, 1.05), **hem(.9, .04), **legs(0), **ey(1)}), (1.1, REST)])
D = 1.8
rig.act('stun', D, [(D * i / 12, {**be(-.62 + .05 * S(u, 2), 10 + 6 * S(u, 1, .25), 24 + 9 * S(u), 0, 1.05, .93), **hem(1.12 + .05 * S(u, 2)), 'clap': (0, -30 - 9 * S(u, 1, .2), 0), 'crown': (0, 14, 0), **legs(44, 6 * S(u)), **ey(.22)}) for i in range(13) for u in (i / 12,)], loop=True)
export('f_jellybell')

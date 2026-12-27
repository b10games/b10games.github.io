"""Sandfin: mostly a fin and a jaw. The fin has a painted eye that stares at you while it circles; the real eyes are tiny. Out of the sand it is as helpless as any fish. -> assets/f_sandfin.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

PLUM, PLUM_D, PINK, PINK_D, PALE, TOOTH, MOUTH, DARK, IRIS, SAND, SAND_L, SAND_D = C('#7a2468', 'satin'), C('#481445', 'satin'), C('#ff5c93', 'satin'), C('#d1306f', 'satin'), '#ffe8c6', '#fff7e2', '#b01f55', '#260d2c', C('#3df0e6', 'glow'), '#ee9d50', '#f9bf78', '#d67238'
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('mound', 'root', (0, 0, 0), (0, 0, .12)), ('body', 'root', (0, .15, .34), (0, .15, .54)), ('head', 'body', (0, .02, .38), (0, -.46, .42)), ('jaw', 'head', (0, .0, .30), (0, -.80, .20)),
         ('fin1', 'body', (0, .08, .56), (0, .16, 1.15)), ('fin2', 'fin1', (0, .16, 1.15), (0, .46, 1.74)), ('tail1', 'body', (0, .46, .33), (0, .76, .32)), ('tail2', 'tail1', (0, .76, .32), (0, 1.0, .34)), ('fluke', 'tail2', (0, 1.0, .34), (0, 1.32, .62))]
for s, x in (('L', 1), ('R', -1)): BONES += [('pec' + s, 'body', (.27 * x, .0, .25), (.68 * x, .22, .12))]
rig = Puppet(BONES, soft={'fin2': (3.4, .2, 0, 34), 'fluke': (3.6, .22, 0, 36)}); m = Model('sandfin')

# the body: short and fat, pale belly with a jagged border, a stub of a tail
b = loft([R((0, -.26, .37), .33, .23), R((0, -.02, .375), .385, .285), R((0, .24, .365), .32, .26), R((0, .50, .335), .20, .185)], 8, PLUM, cap1=False, side=(1, 0, 0)); b.zigzag((0, .1, .30), (0, 0, 1), .36, .05, 9, below=PALE, turn=.3); m.add(clean(b), 'body')
t = loft([R((0, .46, .335), .215, .20), R((0, .76, .32), .125, .13)], 7, PLUM_D, cap0=False, cap1=False); m.add(t, 'tail1')
m.add(loft([R((0, .73, .32), .135, .14, PINK), R((0, 1.04, .34), .05, .07)], 6, PINK, cap0=False), 'tail2')
for tip, r, c in (((0, 1.42, .86), .13, PLUM), ((0, 1.30, .02), .10, PLUM_D)): m.add(spike((0, .98, .34), tip, r, 4, segs=2, col=c, tipcol=PINK, at=.5, flat=.34, bend=(0, -.06, 0)), 'fluke')
for y, z, h in ((.62, .47, .20), (.80, .42, .15)): m.add(spike((0, y - .02, z - .06), (0, y + .13, z + h), .055, 3, segs=1, col=PALE, turn=30), 'tail1')

# the skull: a blunt wedge with a painted forehead, two tiny eyes far apart
k = hull([(.19, -.62, .37), (-.20, -.62, .37), (0, -.69, .375), (.15, -.55, .49), (-.16, -.56, .48), (0, -.61, .515), (.25, -.27, .625), (-.25, -.26, .63), (0, -.33, .675), (.33, .04, .57), (-.33, .04, .57), (0, .10, .70), (.41, -.10, .42), (-.41, -.10, .42), (.38, -.32, .37), (-.38, -.32, .37), (.34, .06, .36), (-.34, .06, .36)], PLUM)
k.paint(MOUTH, lambda c, n: n.z < -.7); k.patch((0, -.36, .66), (0, -.35, .94), [(0, .20), (-.08, .17), (-.21, .28), (-.17, .06), (-.075, -.05), (-.10, -.17), (0, -.30), (.10, -.17), (.075, -.05), (.17, .06), (.21, .28), (.08, .17)], PINK, up=(0, .94, .35), depth=.2)
m.add(clean(k), 'head')
for s in (1, -1):
    e = eye(.10, .085, IRIS, DARK, .3, None, .02).rot(-24, 0, 44)
    if s < 0: flip(e)
    m.add(e.move(.238 * s, -.440, .495), 'head')
def tooth(x, y, z, h, w, lean, yaw, c=TOOTH): return spike((x, y, z), (x + lean * cos(yaw * pi / 180), y + lean * sin(yaw * pi / 180), z + h), w, 4, segs=1, col=c, turn=45 + yaw)
for x, y, h in ((.0, -.63, -.12), (.17, -.55, -.10), (-.17, -.56, -.13), (.29, -.37, -.10), (-.29, -.38, -.09)): m.add(drop(tooth(x, y, .385, h, .042, 0, 0), lambda c, n: n.z > .9), 'head')

# the jaw: too big for it, like a bear trap
j = hull([(.40, .0, .31), (-.40, .0, .31), (.43, -.42, .29), (-.43, -.42, .29), (.29, -.76, .30), (-.29, -.75, .30), (0, -.87, .31), (.31, .02, .13), (-.31, .02, .13), (.30, -.46, .06), (-.30, -.46, .06), (.17, -.66, .09), (-.17, -.66, .09), (0, -.73, .11)], PLUM_D)
j.paint(MOUTH, lambda c, n: n.z > .85); j.zigzag((0, -.4, .215), (0, .08, 1), .42, .035, 11, below=PALE, where=lambda c: c.z < .288); m.add(clean(j), 'jaw')
m.add(hull([(.17, -.12, .29), (-.17, -.12, .29), (.13, -.46, .29), (-.13, -.46, .29), (0, -.58, .30), (.09, -.20, .36), (-.09, -.20, .36), (0, -.44, .35)], PINK), 'jaw')
for x, y, h, w, yaw in ((.385, -.22, .12, .045, 0), (.375, -.44, .16, .055, 0), (.265, -.70, .25, .07, -50), (.09, -.80, .13, .045, -80), (-.385, -.24, .14, .045, 180), (-.375, -.47, .12, .05, 180), (-.255, -.70, .19, .06, 230), (-.085, -.80, .15, .05, 260)): m.add(drop(tooth(x, y, .285, h, w, .03, yaw), lambda c, n: n.z < -.9), 'jaw')

# the sail: two plates with a bite out of the back, a pale ridge in front, and the eye
def side(o, t, bev, col, edge): return plate(o, t, bev, col, edge).rot(0, 0, 90)
f1 = side([(-.33, .52), (-.27, .88), (-.12, 1.23), (.27, 1.22), (.25, 1.12), (.34, 1.04), (.56, 1.03), (.43, .87), (.60, .68), (.46, .52)], .10, .03, PLUM, PLUM_D); f1.zigzag((0, .1, 1.13), (0, -.25, 1), .34, .05, 8, above=PINK, where=lambda c: abs(c.x) > .045); m.add(clean(f1), 'fin1')
f2 = side([(-.15, 1.14), (-.07, 1.28), (.16, 1.57), (.50, 1.82), (.37, 1.53), (.53, 1.37), (.31, 1.24), (.27, 1.14)], .07, .02, PINK, PINK_D); f2.zigzag((0, .3, 1.52), (0, -.5, 1), .3, .05, 8, above=PALE, where=lambda c: abs(c.x) > .03); m.add(clean(f2), 'fin2')
m.add(loft([R((0, -.35, .50), .065, .055), R((0, -.285, .89), .055, .045), R((0, -.13, 1.24), .045, .04)], 4, PALE, cap0=False, cap1=False), 'fin1'); m.add(loft([R((0, -.135, 1.21), .046, .04), R((0, .14, 1.58), .035, .03), R((0, .52, 1.85), .006, .006)], 4, PALE, cap0=False, cap1=False), 'fin2')
for s in (1, -1):
    e = join(eye(.40, .26, IRIS, DARK, .42, DARK, .02), tile([(-.27, -.03), (-.05, .115), (.22, .20), (.30, .13), (.27, .25), (.0, .21), (-.24, .08)], .015, .005, PALE).move(0, -.012, .025)).rot(0, 0, 90)
    if s < 0: flip(e)
    m.add(e.move(.05 * s, .06, .95), 'fin1')
m.both(spike((.25, -.01, .26), (.74, .27, .10), .15, 4, segs=2, col=PINK, tipcol=PALE, at=.62, flat=.32, bend=(0, -.05, .05), turn=0), 'pecL')

# the sand it pushes along
q = drop(hull([(0, -.66, -.03), (.30, -.34, -.03), (-.31, -.32, -.03), (.37, .1, -.03), (-.36, .12, -.03), (.22, .74, -.03), (-.21, .72, -.03), (0, .98, -.03), (.12, -.30, .19), (-.13, -.27, .16), (0, -.45, .13), (.15, .10, .13), (-.15, .14, .11), (0, .52, .06)], SAND), lambda c, n: n.z < -.9)
q.paint(SAND_L, lambda c, n: n.z > .80).paint(SAND_D, lambda c, n: n.y < -.35); m.add(q, 'mound')
rig.bind(m.build(ao=.6, reach=.40))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
P0 = {'head': T, 'jaw': T, 'fin1': T, 'fin2': T, 'tail1': T, 'tail2': T, 'fluke': T, 'pecL': T, 'pecR': T}
def pec(a, b=None): b = a if b is None else b; return {'pecL': (0, -a, 0), 'pecR': (0, b, 0)}          # up +
SWIM = {**P0, 'body': {'l': (0, 0, -.58), 'r': T, 's': 1}, 'mound': {'l': T, 'r': T, 's': 1}}; LAND = {**P0, 'body': {'l': T, 'r': T, 's': 1}, 'mound': {'l': (0, 0, -.2), 'r': T, 's': .02}}

# waits: the fin sinks and rises and looks from side to side
rig.act('idle', 2.4, [(2.4 * i / 12, {**SWIM, 'body': {'l': (0, 0, -.61 + .05 * S(i / 12)), 'r': (2 * S(i / 12, 1, .2), 5 * S(i / 12, 1, .1), 16 * S(i / 12)), 's': 1}, 'fin1': (0, 5 * S(i / 12, 2), 0), 'mound': {'l': T, 'r': (0, 0, 8 * S(i / 12, 1, -.04)), 's': (1, 1, .82 + .12 * S(i / 12, 1, .1))}}) for i in range(13)], loop=True)
# the swim loop (about 3 m per cycle at 5 m/s): cuts from side to side and leans into it
D = .6
rig.act('move', D, [(D * i / 8, {**SWIM, 'body': {'l': (.08 * S(i / 8, 1, .25), 0, -.54 + .025 * S(i / 8, 2)), 'r': (-4, 13 * S(i / 8), 11 * S(i / 8, 1, .1)), 's': 1}, 'fin1': (0, -8 * S(i / 8, 1, -.12), 0), 'mound': {'l': (.05 * S(i / 8, 1, .25), 0, 0), 'r': (0, 0, 9 * S(i / 8, 1, .05)), 's': (1 + .1 * S(i / 8, 2), 1.15, 1.25 + .15 * S(i / 8, 2, .1))}, 'tail1': (0, 0, -20 * S(i / 8, 1, -.1)), 'tail2': (0, 0, -26 * S(i / 8, 1, -.22))}) for i in range(9)], loop=True, wind=(0, .10, 0))

# goes under (.0 - .28), the sand bulges, bursts out at .50, bites at .90, lands at .96 and flops about helplessly until 2.10
FL = []
for i in range(5):
    a = 1.18 + .19 * i; g = 1 if i % 2 else -1; yaw = (20, -14, 34, 6, -8)[i]
    FL += [(a, {'body': {'l': (0, 0, .24 - .02 * i), 'r': (0, 84 + 8 * g, yaw), 's': 1}, 'head': (0, 0, 24), 'tail1': (0, 0, -26), 'tail2': (0, 0, -24), 'jaw': (30, 0, 0), **pec(38, -20)}, 'out'), (a + .09, {'body': {'l': (0, 0, -.02), 'r': (0, 84, yaw + 6), 's': (.9, 1.05, 1.05)}, 'head': (0, 0, -9), 'tail1': (0, 0, 12), 'tail2': (0, 0, 16), 'jaw': (6, 0, 0), **pec(-26, 24)}, 'in')]
rig.act('leap', 2.1, [(0, SWIM), (.10, {'body': {'l': (0, .04, -.50), 'r': (-5, 0, 0)}, 'mound': {'s': 1.05}}, 'out'), (.27, {'body': {'l': (0, -.05, -1.95), 'r': (12, 0, 0)}, 'mound': {'s': (.8, .7, .35)}}, 'in'), (.34, {'mound': {'s': (1.15, .8, 1.1)}}), (.38, {'mound': {'s': (1.0, .75, .9), 'l': (.04, 0, 0)}}), (.42, {'mound': {'s': (1.3, .85, 1.5), 'l': (-.04, 0, 0)}, 'body': {'l': (0, .20, -1.95), 'r': (-60, 0, 0)}}), (.47, {'mound': {'s': (1.4, .9, 1.9), 'l': T}, 'jaw': (20, 0, 0)}),
    (.55, {'body': {'l': (0, .02, -.05), 'r': (-58, 0, 0), 's': (.94, 1.08, .94)}, 'jaw': (56, 0, 0), 'head': (-14, 0, 0), 'mound': {'s': (1.9, 1.5, 1.1)}, 'tail1': (16, 0, 0), 'tail2': (14, 0, 0), **pec(-30)}, 'snap'), (.70, {'mound': {'s': (1.6, 1.4, .05), 'l': (0, 0, -.08)}, 'body': {'l': (0, 0, .06), 'r': (-26, 0, 0), 's': 1}, 'jaw': (70, 0, 0), 'head': (-20, 0, 0), 'tail1': (-4, 0, 0), **pec(30)}), (.74, {'mound': {'s': .02, 'l': (0, 0, -.2)}}),
    (.86, {'body': {'l': (0, 0, .05), 'r': (16, 0, 0)}, 'jaw': (66, 0, 0), 'head': (-22, 0, 0), 'tail1': (-22, 0, 0), 'tail2': (-18, 0, 0), **pec(44)}), (.90, {'jaw': (-4, 0, 0), 'head': (10, 0, 0)}, 'snap'), (.97, {'body': {'l': (0, -.04, -.03), 'r': (10, 0, 0), 's': (1.12, 1, .82)}, 'tail1': (10, 0, 0), 'tail2': (12, 0, 0), **pec(-14)}, 'in'), (1.06, {'body': {'l': (0, -.10, .02), 'r': (0, 40, 8), 's': 1}, 'head': T, **pec(24)}), *FL, (2.1, {'body': {'l': (0, 0, -.02), 'r': (0, 84, 0), 's': 1}, 'head': T, 'tail1': T, 'tail2': T, 'jaw': (10, 0, 0), **pec(0)})])
# throws itself onto its belly, digs in head first, the tail waves goodbye, the fin comes up again
rig.act('dive', .8, [(0, {**LAND, 'body': {'l': (0, 0, -.02), 'r': (0, 84, 0), 's': 1}, 'jaw': (10, 0, 0)}), (.12, {'body': {'l': (0, .0, .34), 'r': (6, 20, 0)}, 'tail1': (-10, 0, 0), 'jaw': T, **pec(40)}, 'out'), (.24, {'body': {'l': (0, -.10, .10), 'r': (58, 0, 0)}, 'mound': {'s': .5, 'l': (0, -.3, 0)}, **pec(-10)}, 'in'), (.30, {'body': {'l': (0, -.16, -.34), 'r': (74, 0, 0)}, 'mound': {'s': (1.6, .9, 1.2), 'l': (0, -.25, 0)}, 'tail1': (0, 0, 30)}), (.36, {'tail1': (0, 0, -32), 'tail2': (0, 0, -24)}), (.42, {'body': {'l': (0, -.16, -.62), 'r': (76, 0, 0)}, 'tail1': (0, 0, 32), 'tail2': (0, 0, 26)}), (.48, {'tail1': (0, 0, -24), 'tail2': (0, 0, -26)}),
    (.56, {'body': {'l': (0, -.10, -1.9), 'r': (50, 0, 0)}, 'tail1': T, 'tail2': T, 'mound': {'s': (1.2, 1, .5), 'l': (0, -.1, 0)}}, 'in'), (.60, {'body': {'l': (0, 0, -1.9), 'r': (-8, 0, 0)}}), (.72, {'body': {'l': (0, 0, -.58), 'r': (-4, 0, 0)}, 'mound': {'s': (1.1, 1, 1.3), 'l': T}}, 'out'), (.8, SWIM)])
rig.act('hit', .3, [(0, SWIM), (.05, {'body': {'l': (0, .10, -.36), 'r': (-12, 34, 10), 's': (1.08, 1, .92)}, 'fin1': (0, 16, 0), 'mound': {'s': (1.4, 1.2, .6)}, 'jaw': (24, 0, 0)}, 'snap'), (.16, {'body': {'l': (0, .02, -.64), 'r': (3, -14, -5), 's': 1}, 'fin1': (0, -8, 0), 'mound': {'s': (1, 1, 1.2)}, 'jaw': T}), (.3, SWIM)])
# drills itself out of the sand
rig.act('spawn', .85, [(0, {**SWIM, 'body': {'l': (0, 0, -1.95), 'r': (0, 0, 220)}, 'mound': {'s': .02, 'l': (0, 0, -.1)}}), (.10, {'mound': {'s': (.7, .6, .8), 'l': (.04, 0, 0)}}), (.16, {'mound': {'s': (.8, .7, 1.3), 'l': (-.04, 0, 0)}}), (.24, {'mound': {'s': (1, .8, 1.1), 'l': T}, 'body': {'l': (0, 0, -1.25), 'r': (0, 14, 130)}}), (.50, {'body': {'l': (0, 0, -.46), 'r': (-6, -10, -14)}, 'mound': {'s': (1.3, 1.2, 1.2)}}, 'out'), (.64, {'body': {'l': (0, 0, -.72), 'r': (3, 9, 8)}, 'mound': {'s': (1, 1, .8)}}), (.74, {'body': {'r': (0, -6, -3)}}), (.85, SWIM)])
# belly up
rig.act('stun', 1.3, [(1.3 * i / 13, {**LAND, 'body': {'l': (.03 * S(i / 13), 0, -.03 + .02 * S(i / 13, 2)), 'r': (4 * S(i / 13, 1, .25), 180 + 13 * S(i / 13), 0), 's': 1}, 'jaw': (24 + 9 * S(i / 13, 2), 0, 0), 'head': (0, 0, 12 * S(i / 13, 1, .3)), 'tail1': (-10, 0, 16 * S(i / 13, 1, .1)), 'tail2': (-22, 0, 14 * S(i / 13)), 'pecL': (0, 30 + (26 if i in (3, 5) else 0), 0), 'pecR': (0, -30 - (26 if i in (4, 6) else 0), 0)}) for i in range(14)], loop=True)
export('f_sandfin')

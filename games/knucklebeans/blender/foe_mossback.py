"""Mossback (Tanglewild): a very old beetle. So old that moss and a little tree grow on it. Charges with open jaws - and if it hits a wall, it lies on its back. -> assets/f_mossback.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SHELL, SHELL_L, SHELL_D, MOSS, MOSS_D, DARK, LEG, LEG_L, HORN, HORN_D, BELLY, BELLY_D, EYE, BARK, CROWN, CROWN_L, CROWN_D = C('#2f62f0', 'satin'), C('#6fa8ff', 'satin'), C('#1d3aa8', 'satin'), '#b4e63a', '#74b422', '#171a44', '#2b2f7c', '#5560c8', C('#ffe2a0', 'satin'), C('#e09a4a', 'satin'), '#ffe6b8', '#e8a86a', C('#ffd84a', 'glow'), '#8a5a3c', '#ff7d5e', '#ffb48a', '#d94f48'
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('body', 'root', (0, .1, .55), (0, .1, .95)), ('head', 'body', (0, -.72, .62), (0, -1.14, .54)), ('eyes', 'head', (0, -1.12, .66), (0, -1.12, .76)), ('tree1', 'body', (.16, .22, 1.34), (.24, .30, 1.72)), ('tree2', 'tree1', (.24, .30, 1.72), (.04, .34, 2.15))]
LEGS = {'a': ((.52, -.46, .52), (.92, -.72, .70), (1.10, -.90, .14), (1.20, -1.04, .02)), 'b': ((.62, .08, .50), (1.10, .06, .72), (1.30, .04, .14), (1.44, .00, .02)), 'c': ((.52, .56, .52), (.94, .82, .70), (1.12, 1.00, .14), (1.24, 1.10, .02))}
for s, x in (('L', 1), ('R', -1)):
    M_ = lambda p: (p[0] * x, p[1], p[2]); BONES.append(('jaw' + s, 'head', (.22 * x, -1.08, .46), (.46 * x, -1.50, .46)))
    for k, (a, b, c, d) in LEGS.items(): BONES += [('leg%s%s1' % (k, s), 'body', M_(a), M_(b)), ('leg%s%s2' % (k, s), 'leg%s%s1' % (k, s), M_(b), M_(c)), ('foot%s%s' % (k, s), 'leg%s%s2' % (k, s), M_(c), M_(d))]
rig = Puppet(BONES, soft={'tree1': (2.6, .25, 0, 22), 'tree2': (2.2, .18, 0, 34)}); m = Model('mossback')

# belly: pale plates (one sees them when it lies on its back), shell: blue, a jagged light rim, a dark seam down the middle
bl = loft([R((0, .12, .27), .34, .46), R((0, .12, .32), .66, .82), R((0, .12, .50), .88, 1.02)], 14, BELLY, flat=True, cap1=False); bl.paint(BELLY_D, lambda c, n: int((c.y + 3) / .27) % 2 == 0); m.add(bl, 'body')
sh = loft([R((0, .12, .46), .90, 1.04), R((0, .12, .52), 1.02, 1.17), R((0, .13, .74), 1.00, 1.14, turn=8), R((0, .15, 1.02), .80, .92, turn=4), R((0, .17, 1.26), .50, .58), R((0, .18, 1.38), .20, .24)], 14, SHELL, stagger=True, flat=True)
sh.zigzag((0, .1, .72), (0, 0, 1), 1.0, .075, 11, below=SHELL_L, turn=.1); sh.cut((.035, 0, 0), (1, 0, 0)); sh.cut((-.035, 0, 0), (1, 0, 0)); sh.paint(DARK, lambda c, n: abs(c.x) < .034 and c.z > .5).paint(SHELL_D, lambda c, n: c.z < .52); m.add(clean(sh), 'body')
# moss hangs over the shell, more on its left than on its right
ms = loft([R((.05, .16, 1.02), .72, .82, zig=.15, turn=10), R((.05, .16, 1.10), .80, .90, zig=.15, turn=10), R((.05, .17, 1.30), .55, .63), R((.05, .18, 1.46), .22, .26)], 13, MOSS, flat=True, cap0=False); ms.paint(MOSS_D, lambda c, n: c.x < -.20 and c.z < 1.34 or n.z < .1); m.add(ms.rot(0, 9, 0, about=(0, .16, 1.1)), 'body')
for p, k, col in (((-.34, -.20, 1.28), .20, MOSS), ((-.20, .60, 1.26), .24, MOSS_D), ((.52, -.10, 1.10), .16, MOSS)): m.add(chunk((k * 2, k * 1.7, k * 1.2), 8, int(k * 100), col, p), 'body')
# the little tree
m.add(tube([(.14, .20, 1.36), (.20, .24, 1.56), (.26, .30, 1.74), (.14, .33, 1.94), (.05, .34, 2.06)], [.115, .075, .07, .055, .045], 5, BARK, cap0=False), along(rig.seg('tree1', 'tree2'), .4)); m.add(tube([(.25, .30, 1.72), (.42, .27, 1.86), (.50, .26, 1.98)], [.05, .035, .03], 4, BARK, cap0=False), 'tree2')
for p, sz, sd, col in (((-.02, .34, 2.30), (.98, .88, .62), 3, CROWN), ((.55, .24, 2.12), (.62, .56, .44), 5, CROWN), ((-.16, .40, 2.66), (.58, .52, .42), 9, CROWN_L)): m.add(chunk(sz, 14, sd, col, p).paint(CROWN_L if col == CROWN else CROWN, lambda c, n: n.z > .62).paint(CROWN_D, lambda c, n: n.z < -.3), 'tree2')

# an old face: heavy brows and a beard of moss, sleepy angry eyes. Jaws like two sickles
hd = hull([(.42, -.66, .72), (-.42, -.66, .72), (.46, -.66, .40), (-.46, -.66, .40), (.30, -1.16, .66), (-.30, -1.16, .66), (.36, -1.14, .38), (-.36, -1.14, .38), (0, -1.24, .50), (0, -.80, .82), (.20, -1.02, .78), (-.20, -1.02, .78)], LEG); hd.paint(LEG_L, lambda c, n: n.z > .55); m.add(hd, 'head')
for s in (1, -1):
    e = tile([(-.105, -.015), (-.04, -.075), (.07, -.07), (.115, .0), (.10, .05), (-.09, .045)], .02, .01, DARK); join(e, tile([(-.075, -.012), (-.03, -.05), (.05, -.046), (.082, .002), (.07, .03), (-.065, .026)], 0, 0, EYE).move(0, -.026, 0), tile([(-.022, -.045), (.022, -.045), (.026, .024), (-.018, .026)], 0, 0, DARK).move(0, -.031, 0))
    if s < 0: flip(e)
    m.add(e.scale(1.42).rot(-24, 0, 26 * s).move(.205 * s, -1.185, .565), 'eyes')
    m.add(hull([(.03 * s, -1.20, .66), (.36 * s, -1.05, .70), (.40 * s, -1.0, .84), (.20 * s, -.98, .98), (.03 * s, -1.04, .86), (.21 * s, -1.24, .76), (.07 * s, -1.29, .67)], MOSS if s > 0 else MOSS_D), 'head')
for x, l, col in ((-.20, .20, MOSS_D), (0, .30, MOSS), (.19, .22, MOSS_D)): m.add(spike((x, -1.10, .42), (x * 1.2, -1.22, .42 - l), .10, 4, col=col), 'head')
jaw = join(tube([(.20, -1.02, .44), (.52, -1.28, .43), (.60, -1.58, .45), (.44, -1.86, .48), (.20, -1.98, .50)], [.13, .135, .105, .07, .012], 5, HORN), spike((.55, -1.52, .45), (.30, -1.52, .46), .07, 4, col=HORN)); jaw.paint(HORN_D, lambda c, n: c.y > -1.24); m.both(jaw, 'jawL')

# six legs with shins like saws
for k, (a, b, c, d) in LEGS.items():
    A_, B_, C_, D_ = map(V, (a, b, c, d)); w = B_ - A_
    m.both(tube([a, tuple(A_ + w * .6), b], [.12, .13, .085], 5, LEG, cap0=False), 'leg%sL1' % k)
    m.both(tube([tuple(B_ - w * .06 + V((0, 0, .02))), tuple(B_ + (C_ - B_) * .35), c], [.10, .10, .05], 5, LEG_L, cap0=False), 'leg%sL2' % k); m.both(spike(tuple(B_ + (C_ - B_) * .22), tuple(B_ + (C_ - B_) * .20 + (B_ - A_).normalized() * .24 + V((0, 0, .05))), .06, 3, col=HORN), 'leg%sL2' % k)
    f = (D_ - C_); f.z = 0; f.normalize(); q = V((-f.y, f.x, 0)); m.both(hull([tuple(C_ + V((0, 0, .04))), tuple(C_ + q * .09 - V((0, 0, .13))), tuple(C_ - q * .09 - V((0, 0, .13))), tuple(C_ + f * .30 + q * .05 - V((0, 0, .14))), tuple(C_ + f * .22 - q * .10 - V((0, 0, .14))), tuple(C_ - f * .05 - V((0, 0, .13)))], HORN), 'foot%sL' % k)
rig.bind(m.build(ao=.6, reach=.45))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0); FEET = ['foot%s%s' % (k, s) for k in 'abc' for s in 'LR']; SIDE = {'L': 1, 'R': -1}
def B(x=0, y=0, z=0, rx=0, ry=0, rz=0): return {'body': {'l': (x, y, z), 'r': (rx, ry, rz)}}
def Hd(rx=0, ry=0, rz=0, jaw=0, y=0): return {'head': {'r': (rx, ry, rz), 'l': (0, y, 0)}, 'jawL': (0, 0, jaw), 'jawR': (0, 0, -jaw)}
def tree(rx=0, ry=0, s=1): return {'tree1': {'r': (rx, ry, 0), 's': s}, 'tree2': {'r': (rx * .8, ry * .8, 0), 's': 1}}
eyes = lambda h=1: {'eyes': {'s': (1, 1, h)}}
LR = {'leg%s%s%d' % (k, s, j): T for k in 'abc' for s in 'LR' for j in (1, 2)}; REST = {**B(), **Hd(), **tree(), **eyes()}; STAND = {f: still for f in FEET}; group = lambda f: 0 if f[4:] in ('aL', 'bR', 'cL') else .5
rig.act('idle', 2.8, [(0, REST), (.35, {**B(0, 0, -.025, 1), **Hd(4)}), (.70, {**B(0, 0, .01, -1), **Hd(-3, 0, 0, 7)}), (.80, Hd(-3, 0, 0, -9), 'in'), (.92, Hd(-3, 0, 0, 7), 'out'), (1.02, Hd(-3, 0, 0, -9), 'in'), (1.25, {**Hd(0), **B()}), (1.55, {**Hd(5, 0, 20), **B(0, 0, -.02, 1, 2, 3)}, 'inout'), (1.80, {**Hd(5, 0, 21), **eyes(1)}), (1.88, eyes(.1)), (1.97, eyes(1)), (2.25, {**Hd(5, 0, -14), **B(0, 0, -.02, 1, -2, -2)}, 'inout'), (2.8, {})], loop=True, feet=STAND)
D = .74; rig.act('move', D, [(D * i / 8, {**B(.03 * S(u), 0, .03 * S(u, 2, .1), 2 + 1.5 * S(u, 2), 4 * S(u, 1, .1), 3 * S(u, 1, .3)), **Hd(2 + 4 * S(u, 2, .2), 0, -4 * S(u, 1, .3), 5 * S(u, 2))}) for i in range(9) for u in (i / 8,)], loop=True, feet={f: stride(1.9, D, .56, .17, group(f)) for f in FEET})
D = .34; rig.act('run', D, [(D * i / 8, {**B(0, -.05, .02 + .035 * S(u, 2, .1), 9 + 2 * S(u, 2), 4 * S(u, 1, .1), 2 * S(u, 1, .3)), **Hd(-4 + 3 * S(u, 2, .2), 0, 0, 24), **tree(-26 + 5 * S(u, 2), 4 * S(u)), **eyes(.8)}) for i in range(9) for u in (i / 8,)], loop=True, feet={f: stride(4.2, D, .46, .16, group(f)) for f in FEET})
# scrapes the ground, opens its jaws, leans back like a bow
paw = lambda a, b, back=.30: [(a, T), (a + .06, (0, -.14, .16)), (a + .11, (0, -.18, .0), 'in'), (a + .20, (0, back, .01)), (b, T)]
rig.act('charge', 1.0, [(0, REST), (.16, {**B(0, .10, -.03, 5), **Hd(12, 0, 0, 10)}), (.40, {**B(0, .16, -.05, 7, 3), **Hd(18, 0, 6, 16), **tree(6)}), (.62, {**B(0, .18, -.05, 7, -3), **Hd(18, 0, -6, 20), **eyes(.7)}), (.86, {**B(0, .30, -.10, 10), **Hd(14, 0, 0, 34), **tree(14), **eyes(.6)}, 'out'), (1.0, {**B(0, .33, -.11, 11), **Hd(12, 0, 0, 36), **tree(16)})], feet={**STAND, 'footaL': path(paw(.10, .36)), 'footaR': path([(0, T)] + paw(.40, .68) + [(1.0, T)])})
rig.act('skid', 1.1, [(0, {**B(0, -.10, .05, 12), **Hd(-6, 0, 0, 20), **tree(-20)}), (.10, {**B(0, -.24, -.06, 16), **Hd(16, 0, 0, -6), **tree(44), **eyes(.3)}, 'out'), (.30, {**B(0, -.10, .02, -6), **Hd(-4), **tree(-18)}), (.46, {**B(0, 0, -.02, 2), **Hd(6, 0, 22), **tree(8), **eyes(.5)}), (.58, Hd(6, 0, -22)), (.70, Hd(6, 0, 18)), (.80, Hd(4, 0, -8)), (1.1, REST)], feet={f: path([(0, (0, -.10, .0)), (.10, (0, -.30, .0)), (.32, (0, -.22, 0)), (.40, (0, -.10, .10)), (.50, T), (1.1, T)]) for f in FEET})
# the wall was harder: over it goes, on its back. Legs in the air, rocks, rocks more, and up again
def kick(t, k=1): return {n: v for s in 'LR' for j in (1, 2, 3) for n, v in (('leg%s%s1' % ('abc'[j - 1], s), (24 * k * S(t, 2.6, j * .31 + (s == 'R') * .4), SIDE[s] * (30 + 16 * k * S(t, 2.1, j * .23)), 0)), ('leg%s%s2' % ('abc'[j - 1], s), (18 * k * S(t, 2.9, j * .41), SIDE[s] * (-20 + 30 * k * S(t, 2.6, j * .31 + .25 + (s == 'R') * .4)), 0)))}
BACK = lambda ry, rx=0, z=.18, k=1, t=0, x=0: {**B(x, 0, z, rx, 180 + ry, 0), **Hd(-16 + 8 * S(t, 1.7), 0, 12 * S(t, 1.3), 14 + 12 * S(t, 2.2)), **tree(0, -84, .42), **eyes(.45), **kick(t, k)}
rig.act('flip', 3.7, [(0, {**REST, **LR, **B(0, -.10, 0, 10), **Hd(0, 0, 0, 10)}), (.07, {**B(0, .02, .05, 18), **Hd(20, 0, 0, -16), **tree(50), **eyes(.1)}, 'snap'), (.24, {**B(-.1, .25, .85, -10, 80), **Hd(-10), **tree(0, -50, .7), **kick(.1, 1)}, 'out'), (.42, {**BACK(6, 0, .16, .4, .4)}, 'in'), (.50, {**BACK(-8, 0, .26, 1, .5)}, 'out'), (.60, {**BACK(3, 0, .16, 1, .6)}, 'in')] + [(t, BACK(12 * S((t - .6) / 1.1), 4 * S((t - .6) / .7), .18, 1, t)) for t in (.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6)] + [(2.80, BACK(-34, 0, .24, 1.2, 2.8), 'inout'), (2.98, BACK(38, 0, .24, 1.2, 2.98), 'inout'), (3.10, {**BACK(-52, 0, .30, .6, 3.1)}, 'inout'), (3.28, {**B(.1, 0, .70, 0, 40), **LR, **tree(0, -30, .8), **Hd(-8)}, 'out'), (3.42, {**B(0, 0, -.14, 3), **Hd(10, 0, 0, -8), **tree(16), **eyes(1)}, 'in'), (3.54, {**B(0, 0, .03, -1), **Hd(-3)}), (3.7, {**REST, **LR})])
# rears up, jaws wide open - and shut
rig.act('snap', 1.6, [(0, REST), (.22, {**B(0, .12, .03, -12), **Hd(-6, 0, 0, 30)}), (.56, {**B(0, .22, .10, -22), **Hd(-10, 0, 0, 42), **tree(-14), **eyes(1.2)}, 'out'), (.66, {**B(0, .24, .11, -23), **Hd(-10, 0, 0, 44)}), (.75, {**B(0, -.32, -.05, 9), **Hd(10, 0, 0, -20, -.10), **tree(30), **eyes(.7)}, 'in'), (.88, {**B(0, -.26, -.03, 7), **Hd(8, 0, 0, -14)}, 'out'), (1.02, Hd(8, 0, 0, -20)), (1.12, {**B(0, -.16, 0, 3), **Hd(4, 0, 0, 0)}), (1.6, REST)],
    feet={**STAND, 'footaL': path([(0, T), (.24, (.0, .06, .20, -20)), (.66, (.0, .04, .34, -30)), (.76, (0, -.26, 0), 'in'), (1.10, (0, -.26, 0)), (1.22, (0, -.1, .10)), (1.34, T), (1.6, T)]), 'footaR': path([(0, T), (.24, (.0, .06, .20, -20)), (.66, (.0, .04, .34, -30)), (.76, (0, -.26, 0), 'in'), (1.20, (0, -.26, 0)), (1.32, (0, -.1, .10)), (1.44, T), (1.6, T)])})
rig.act('hit', .3, [(0, REST), (.05, {**B(0, .08, -.05, -5, 5), **Hd(-14, 0, 10, 16), **tree(-24), **eyes(.2)}, 'snap'), (.16, {**B(0, .02, .01, 2, -2), **Hd(6, 0, -4), **tree(10), **eyes(1)}), (.3, REST)], feet=STAND)
# there is only a mound with a little tree on it. Then the mound gets up
rig.act('spawn', 1.0, [(0, {**REST, **B(0, 0, -1.75), **tree(0, 0, .4)}), (.22, {**B(0, 0, -1.12), **tree(0, 0, 1)}, 'back'), (.36, {**B(0, 0, -1.12, 0, 3), **tree(0, 10)}), (.44, {**B(0, 0, -1.16, 0, -3), **tree(0, -10)}), (.62, {**B(0, 0, .16, -8, 4), **Hd(-14, 0, 0, 36), **tree(-10), **eyes(1.2)}, 'out'), (.76, {**B(0, 0, -.13, 4, -3), **Hd(12, 0, 0, -10), **tree(18), **eyes(1)}, 'in'), (1.0, REST)], feet={f: path([(0, (0, 0, -1.8)), (.44, (0, 0, -1.2)), (.56, (0, -.05, .22)), (.68, T, 'in'), (1.0, T)]) for f in FEET})
rig.act('stun', 1.4, [(1.4 * i / 12, {**B(.05 * S(u), .03 * S(u, 1, .25), -.13, 2 * S(u, 1, .3), 5 * S(u), 4 * S(u, 1, .2)), **Hd(14 + 4 * S(u, 2), 8 * S(u), 10 * S(u, 1, .25), 12), **tree(12 * S(u, 1, .1), 14 * S(u, 1, .3)), **eyes(.4)}) for i in range(13) for u in (i / 12,)], loop=True, feet=STAND)
export('f_mossback')

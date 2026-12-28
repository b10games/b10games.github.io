"""Vinelash (Tanglewild): a bad-tempered onion with a whip growing out of its head. Stands still, lashes all round, dives and comes up somewhere else. -> assets/f_vinelash.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SKIN, SKIN_L, SKIN_D, PALE, PALE_D, VINE, VINE_L, THORN, LEAF, LEAF_D, BLADE, DARK, EYE, TOOTH = C('#e02a78', 'satin'), C('#ff7fae', 'satin'), '#8c1450', '#fff0c4', '#e6bf86', '#5a1c5e', '#8c3a86', '#ffe9b0', '#b8ee3a', '#6fb41e', C('#d8ff4a', 'satin'), '#2a0e2c', C('#ffd63a', 'glow'), '#fffbe6'
N, SEG, TOP = 10, .42, 1.02
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('base', 'root', (0, 0, 0), (0, 0, .2)), ('bulb', 'root', (0, 0, .12), (0, 0, .9)), ('eyes', 'bulb', (0, -.70, .60), (0, -.70, .72)), ('mouth', 'bulb', (0, -.74, .40), (0, -.74, .28))]
BONES += [('v%d' % i, 'v%d' % (i - 1) if i else 'bulb', (0, .02, TOP + i * SEG), (0, .02, TOP + (i + 1) * SEG)) for i in range(N)]
for s, x in (('L', 1), ('R', -1)): BONES += [('arm%s1' % s, 'bulb', (.56 * x, .06, .34), (.92 * x, .02, .62)), ('arm%s2' % s, 'arm%s1' % s, (.92 * x, .02, .62), (1.18 * x, -.12, .40))]
rig = Puppet(BONES); m = Model('vinelash')

# the bulb: a pale onion in a pink skin that is torn open in front
b = loft([R((0, 0, .0), .46), R((0, 0, .16), .67), R((0, -.02, .40), .74, .72), R((0, -.01, .66), .62), R((0, .01, .86), .36), R((0, .02, 1.04), .14)], 11, PALE, stagger=True, flat=True, cap0=False); b.paint(PALE_D, lambda c, n: c.z < .10); m.add(b, 'bulb')
def torn(c, n): a = abs(math.degrees(math.atan2(c.x, -c.y))); return a < 58 - 26 * max(0, (c.z - .50) / .34) and .02 < c.z < .84
sk = loft([R((0, 0, -.02), .52), R((0, 0, .15), .735), R((0, -.015, .40), .80, .785), R((0, 0, .67), .68), R((0, .015, .88), .41), R((0, .02, 1.02), .20), R((0, .02, 1.16), .15)], 14, SKIN, stagger=True, flat=True, cap0=False, cap1=False, jit=.012, seed=5); drop(sk, torn)
sk.paint(SKIN_L, lambda c, n: int((math.degrees(math.atan2(c.x, c.y)) + 180 + c.z * 26) / 25.7) % 3 == 0).paint(SKIN_D, lambda c, n: c.z < .06); m.add(sk, 'bulb')

# an angry face
for x, k in ((.215, 1.06), (-.205, .94)):
    e = tile([(-.17, .035), (-.10, -.085), (.09, -.10), (.19, .0), (.20, .135), (.02, .085)], .02, .01, DARK); join(e, tile([(-.125, .015), (-.075, -.055), (.075, -.066), (.145, .0), (.145, .08), (.01, .042)], 0, 0, EYE).move(0, -.026, 0), tile([(-.03, -.05), (.03, -.052), (.045, .01), (.0, .042), (-.035, .02)], 0, 0, DARK).move(0, -.031, 0))
    if x < 0: flip(e)
    m.add(e.scale(k).rot(-14, 0, 17 if x > 0 else -17).move(x, -.690, .565), 'eyes')
m.add(tile([(-.33, .055), (-.20, .035), (-.02, .06), (.17, .03), (.34, .075), (.25, -.095), (.05, -.15), (-.19, -.12)], .0, .0, DARK).rot(6, 0, 0).move(0, -.752, .33), 'mouth')
for x, w, h, up in ((-.23, .085, .085, 1), (-.09, .075, .06, 1), (.10, .085, .07, 1), (.24, .08, .095, 1), (-.13, .075, .06, 0), (.13, .085, .075, 0)): m.add(tile([(-w / 2, 0), (w / 2, 0), (.008, -h if up else h)], .018, .004, TOOTH).rot(6, 0, 0).move(x, -.758 + abs(x) * .06, .372 if up else .20 + abs(x) * .10), 'mouth')

# the whip: thick to thin, plum to lime, thorns in pairs, and a hooked leaf as sharp as a scythe at its end
vz = lambda i: TOP + i * SEG; rad = lambda i: .185 - .0115 * i; tube_ = tube([(0, .02, .94)] + [(0, .02, vz(i)) for i in range(1, N + 1)], [.20] + [rad(i) for i in range(1, N + 1)], 5, VINE, cap0=False)
tube_.paint(VINE_L, lambda c, n: int(c.z / SEG * 2) % 4 == 0); names = ['v%d' % i for i in range(N)]
def along_(p): u = max(0, min(N - 1e-4, (p.z - TOP) / SEG)); i, f = int(u), u % 1; w = smooth(max(0, min(1, (f - .5) / .5))) * .5 if f > .5 else smooth(max(0, min(1, (.5 - f) / .5))) * .5; j = i + 1 if f > .5 else i - 1; return {names[i]: 1 - w, names[j]: w} if 0 <= j < N and w > 0 else {names[i]: 1}
m.add(tube_, along_)
for i in range(1, N): a = i * 77; m.add(spike((0, .02, vz(i) + .10), (sin(math.radians(a)) * .30, .02 + cos(math.radians(a)) * .30, vz(i) + .20), .055, 3, col=THORN), names[i]); m.add(spike((0, .02, vz(i) + .24), (-sin(math.radians(a)) * .27, .02 - cos(math.radians(a)) * .27, vz(i) + .33), .05, 3, col=THORN), names[i])
E = vz(N); bl = join(hull([(0, .02, E - .14), (.055, .02, E + .06), (-.055, .02, E + .06), (0, .27, E + .20), (0, -.06, E + .16), (.045, -.02, E + .40), (-.045, -.02, E + .40), (0, .20, E + .50), (0, -.16, E + .62)], BLADE), hull([(.04, .0, E + .36), (-.04, .0, E + .36), (0, .20, E + .48), (0, -.14, E + .40), (0, -.10, E + .74), (0, -.56, E + .78)], BLADE)); bl.paint(LEAF_D, lambda c, n: c.y > .06); m.add(bl, names[-1])

# leaves: a jagged wreath on the ground, two like arms
for i in range(6):
    a = i * 60 + 28 + (i % 2) * 9; l = .62 + .12 * (i % 3); p = plate([(-.14, 0), (.14, 0), (.20, l * .45), (.0, l), (-.20, l * .45)], .05, .012, LEAF if i % 2 else LEAF_D); m.add(p.rot(68, 0, 0).move(0, -.56, .05).rot(0, 0, a, about=(0, 0, 0)), 'base')
for q, bone in ((hull([(.52, .06, .30), (.56, .15, .38), (.56, -.03, .38), (.90, .17, .66), (.92, -.12, .64), (.93, .02, .57)], LEAF_D), 'armL1'), (hull([(.88, .19, .67), (.90, -.14, .65), (.92, .02, .56), (1.10, .12, .56), (1.08, -.24, .52), (1.24, -.17, .30), (1.12, -.05, .60)], LEAF), 'armL2')): m.both(q, bone)
rig.bind(m.build(ao=.55, reach=.45))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
TWIST = [0, 0, 34, 34, 0, 0, 0, 0, 0, 0]
def V(rx, ry=None, rz=None): ry = ry or [0] * N; rz = rz or [0] * N; return {'v%d' % i: (rx[i], ry[i], rz[i]) for i in range(N)}
def G(z=0, ry=0): return {'root': {'l': (0, 0, z), 'r': (0, 0, ry)}}
def Bu(rx=0, ry=0, rz=0, w=1, h=1): return {'bulb': {'r': (rx, ry, rz), 's': (w, h, w)}}
def arms(up=0, tw=0, el=0, r=None): r = r or (up, tw, el); return {'armL1': (0, -up, -tw), 'armL2': (0, -el, 0), 'armR1': (0, r[0], r[1]), 'armR2': (0, r[2], 0)}
face = lambda e=1, mo=1: {'eyes': {'s': (1, 1, e)}, 'mouth': {'s': (1, mo, 1)}}
HOOK = [-17, -20, -15, 16, 40, 46, 46, 44, 38, 30]; REST = {**G(), 'base': {'s': 1}, **Bu(), **V(HOOK, None, TWIST), **arms(), **face()}
def swayz(u, k=1, base=HOOK): return {'v%d' % i: (base[i] + k * (1.0 + .45 * i) * S(u - i * .07), k * (1.6 + .3 * i) * S(u - i * .06, 1, .3), TWIST[i]) for i in range(N)}
rig.act('idle', 2.6, [(2.6 * i / 12, {**G(), 'base': {'s': 1}, **Bu(2 * S(u), 3 * S(u, 1, .2), 6 * S(u, 1, .1), 1 + .018 * S(u, 2), 1 - .022 * S(u, 2)), **swayz(u), **arms(8 * S(u, 1, .1), 0, 10 * S(u, 1, .3)), **face(.12 if i == 8 else 1, 1 + .12 * S(u, 2))}) for i in range(13) for u in (i / 12,)], loop=True)
rig.act('move', 1.2, [(1.2 * i / 12, {**G(), 'base': {'s': 1}, **Bu(8 + 3 * S(u, 2), 7 * S(u), 8 * S(u, 1, .1), 1 + .03 * S(u, 2), 1 - .04 * S(u, 2)), **swayz(u, 1.8), **arms(16 * S(u), 0, 18 * S(u, 1, .3)), **face(1, 1.1)}) for i in range(13) for u in (i / 12,)], loop=True)

# lash: lays the whip down on its right, winds up, and round it goes from .84 to 1.18, low over the ground
LOW = [104, 6, -12, -10, -4, 2, 0, 0, 0, 0]; lay = lambda k: [LOW[i] for i in range(N)]
def swing(rz, lag, rx=3, w=1, h=1): return {**Bu(rx, 0, rz, w, h), **V(LOW, [0, lag * .4] + [lag] * (N - 2))}
rig.act('lash', 2.0, [(0, REST), (.20, {**Bu(-6, 0, -48, 1.03, .96), **V([30, 10, 10, 20, 24, 24, 24, 22, 20, 18], [0, 0] + [-8] * 8), **arms(30, 20, 20)}), (.46, {**swing(-112, -17, -6, 1.06, .92), **arms(46, 40, 20, (-30, -20, -10)), **face(.6, .7)}, 'out'), (.76, {**swing(-126, -21, -8, 1.10, .88), **face(.5, .6)}), (.84, {**swing(-122, -24, -4, 1.08, .92)}, 'in'),
    (.92, {**swing(-76, -15, 6, .96, 1.05), **face(1.2, 1.5)}, 'lin'), (1.01, {**swing(0, -9, 8), **arms(10, -20, 0, (30, 30, 10))}, 'lin'), (1.10, {**swing(76, -5, 6)}, 'lin'), (1.18, {**swing(122, 3, 2)}, 'out'), (1.30, {**swing(134, 20, -2, 1.05, .94), **arms(-20, -30, 0, (50, 40, 20)), **face(1, 1.2)}, 'out'), (1.52, {**swing(112, 13, 0), **face(1, 1)}), (1.76, {**Bu(-3, 0, 40), **V([24, 8, 8, 20, 26, 26, 26, 24, 22, 20], [0, 0] + [6] * 8), **arms(10, 0, 0)}), (2.0, REST)])
# crack: up and back, straight down in front at .86 - and the leaf sticks in the ground until 2.1
DOWN = [112, 2, -16, -8, -2, 0, 2, 4, 8, 16]
rig.act('crack', 2.6, [(0, REST), (.22, {**Bu(-10, 0, 0, 1.05, .94), **V([-26, -24, -20, -8, 10, 20, 26, 26, 24, 20]), **arms(40, 0, 30)}), (.56, {**Bu(-20, 0, 0, 1.10, .88), **V([-38, -26, -20, -16, -14, -12, -10, -8, 0, 10]), **arms(66, 0, 40), **face(.6, .7)}, 'out'), (.74, {**Bu(-22, 0, 0, 1.12, .86), **V([-40, -28, -22, -18, -18, -18, -16, -14, -8, 0])}), (.80, {**Bu(4, 0, 0, .96, 1.06), **V([30, 10, -6, -18, -26, -30, -30, -26, -20, -14])}, 'in'), (.86, {**Bu(16, 0, 0, .98, 1.02), **V(DOWN), **arms(-20, 0, -10), **face(1.25, 1.6)}, 'in'), (.94, {**Bu(10, 0, 0, 1.05, .95), **V([110, 6, -14, -10, -4, 2, 2, 4, 8, 16])}, 'out'),
    (1.14, {**Bu(-6, 0, 6, 1, 1), **V([112, 10, -26, -16, -2, 6, 6, 6, 8, 12]), **arms(20, 20, 10), **face(1, 1)}), (1.34, {**Bu(-20, 0, 0, .94, 1.08), **V([122, -4, -12, -4, 0, 0, 0, 0, 4, 12]), **arms(50, 30, 20), **face(.4, 1.3)}, 'inout'), (1.52, {**Bu(-4, 0, -6), **V([112, 10, -26, -16, -2, 6, 6, 6, 8, 12]), **face(1, 1)}), (1.74, {**Bu(-24, 0, 0, .92, 1.10), **V([126, -6, -12, -4, 0, 0, 0, 0, 4, 12]), **face(.3, 1.4)}, 'inout'), (2.04, {**Bu(-28, 0, 0, .91, 1.12), **V([130, -6, -14, -4, 0, 0, 0, 0, 4, 12])}),
    (2.14, {**Bu(-34, 0, 0, 1.08, .92), **V([-20, -30, -34, -24, -10, 6, 20, 30, 34, 34]), **arms(70, 0, 40), **face(1.3, 1.5)}, 'snap'), (2.36, {**Bu(8, 0, 0, 1.03, .97), **V([-6, -10, -8, 24, 48, 54, 52, 48, 40, 30]), **arms(-10, 0, 0), **face(1, 1)}), (2.6, REST)])
# dive: takes a breath, spins, gone. The mossy wreath goes last
rig.act('dive', .7, [(0, REST), (.16, {**G(.10), **Bu(0, 0, -40, .92, 1.12), **V([0] * N), **arms(70, 0, 30), **face(.3, .5)}, 'out'), (.30, {**G(-.25, 120), **Bu(0, 0, 0, 1.06, .95), **V([0] * N), 'base': {'s': 1.05}}, 'in'), (.62, {**G(-7.2, 620), **V([0] * N), **arms(90, 0, 0), 'base': {'s': .6}}, 'in'), (.7, {**G(-7.4, 640)})])
rig.act('spawn', 1.0, [(0, {**REST, **G(-7.2, -420), **V([0] * N), **arms(80, 0, 0), 'base': {'s': .5}}), (.08, {**G(-6.6, -420)}, 'lin'), (.24, {**G(.55, -40), **Bu(0, 0, 0, .86, 1.2), **V([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), **arms(-60, 0, -40), **face(1.3, 1.7), 'base': {'s': .9}}, 'out'), (.36, {**G(0, 0), **Bu(6, 0, 0, 1.18, .78), **V([-14, -20, -22, -14, 0, 10, 16, 20, 20, 20]), **arms(30, 0, 10), 'base': {'s': 1.15}}, 'in'), (.52, {**Bu(-6, 0, 0, .95, 1.07), **V([-24, -26, -20, 26, 56, 58, 54, 48, 40, 30]), **face(1, 1.2), 'base': {'s': 1}}), (.72, {**Bu(3, 0, 0, 1.03, .97), **V([-12, -16, -12, 12, 34, 40, 42, 42, 38, 30])}), (1.0, REST)])
rig.act('hit', .3, [(0, REST), (.05, {**Bu(-10, 8, -10, 1.07, .90), **V([-28, -26, -8, 24, 50, 54, 50, 44, 36, 26]), **arms(30, 0, 20), **face(.3, 1.4)}, 'snap'), (.16, {**Bu(5, -3, 4, .97, 1.03), **V([-8, -14, -20, 8, 32, 40, 44, 46, 42, 34]), **face(1, 1)}), (.3, REST)])
LIMP = [28, 34, 30, 26, 20, 14, 10, 8, 6, 4]
rig.act('stun', 1.5, [(1.5 * i / 12, {**G(), 'base': {'s': 1}, **Bu(9 + 5 * S(u, 1, .25), 9 * S(u), 0), **{'v%d' % j: (LIMP[j] + 3 * S(u - j * .05, 2), 7 * S(u - j * .06), 0) for j in range(N)}, **arms(-26 + 5 * S(u), 0, -20), **face(.45, .7 + .2 * S(u, 2))}) for i in range(13) for u in (i / 12,)], loop=True)
export('f_vinelash')

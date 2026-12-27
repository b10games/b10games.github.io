"""Beakon: a snooty lamplighter of a bird. Long legs, a scarf, and a lantern for a beak: it spits light and sweeps a beam like a lighthouse. -> assets/f_beakon.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

NAVY, NAVY_D, CREAM, CORAL, CORAL_D, GOLD1, GOLD2, DARK, WHITE, LIGHT = C('#2f4fb5', 'satin'), C('#1f2f78', 'satin'), '#fdf0d5', C('#ff7f66', 'satin'), C('#e2524f', 'satin'), C('#ffb42a', 'satin'), C('#d9742b', 'satin'), '#221c3a', '#fffaf0', C('#ffe76a', 'hot')
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, .04, .98), (0, .04, 1.08)), ('body', 'hips', (0, .06, 1.02), (0, -.02, 1.26)),
         ('neck1', 'body', (0, -.08, 1.20), (0, -.21, 1.37)), ('neck2', 'neck1', (0, -.21, 1.37), (0, -.14, 1.56)), ('neck3', 'neck2', (0, -.14, 1.56), (0, -.13, 1.74)),
         ('head', 'neck3', (0, -.13, 1.74), (0, -.40, 1.78)), ('jaw', 'head', (0, -.26, 1.72), (0, -.70, 1.66)), ('light', 'head', (0, -.55, 1.785), (0, -.55, 1.885)), ('lids', 'head', (0, -.20, 1.98), (0, -.20, 2.04)), ('ring', 'head', (0, -.05, 2.06), (0, .03, 2.22)),
         ('scarf1', 'body', (.06, .06, 1.31), (.14, .30, 1.25)), ('scarf2', 'scarf1', (.14, .30, 1.25), (.20, .60, 1.08)), ('tail', 'body', (0, .28, 1.08), (0, .52, .96))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('wing%s1' % s, 'body', (.17 * x, -.04, 1.21), (.215 * x, .20, 1.10)), ('wing%s2' % s, 'wing%s1' % s, (.215 * x, .20, 1.10), (.19 * x, .50, .97)),
              ('leg%s1' % s, 'hips', (.10 * x, .05, .95), (.115 * x, .17, .52)), ('leg%s2' % s, 'leg%s1' % s, (.115 * x, .17, .52), (.115 * x, .04, .07)), ('foot' + s, 'leg%s2' % s, (.115 * x, .04, .07), (.12 * x, -.16, .02))]
rig = Puppet(BONES, soft={'scarf1': (2.2, .22, 0, 40), 'scarf2': (1.9, .18, 0, 50), 'tail': (3, .25, 0, 25), 'ring': (2.6, .12, 0, 45)}); m = Model('beakon')

# body: a coat with a pale front
b = hull([(.075, -.235, 1.09), (-.07, -.24, 1.10), (.11, -.18, 1.23), (-.11, -.18, 1.23), (0, -.27, 1.16), (.20, .0, 1.07), (-.20, .01, 1.07), (.185, .03, 1.23), (-.185, .03, 1.22), (.10, -.03, .925), (-.10, -.02, .92), (0, -.12, .955),
          (.11, .28, 1.15), (-.11, .28, 1.14), (.06, .37, 1.05), (-.06, .37, 1.05), (.0, .29, 1.20), (.09, .22, .965), (-.09, .22, .96), (.03, -.05, 1.30), (-.04, .06, 1.295)], NAVY)
b.zigzag((0, -.10, 1.10), (0, .75, .62), .24, .04, 7, below=CREAM, turn=.3); m.add(clean(b), 'body')

def feather(a, tip, w, t, up, col, tipcol=None, at=.62):
    """a pointed plank from a to tip, w wide and t thick; `up` looks out of its flat side"""
    a, tip, up = V(a), V(tip), V(up); d = tip - a; x = d.cross(up).normalized(); n = x.cross(d).normalized()
    p = loft([R(a, w * .30, t * .5), R(a + d * .30, w * .56, t * .5), R(a + d * at, w * .50, t * .45, col=tipcol, zig=.0), R(tip, 0)], 4, col, side=x, start=0, cap0=False); return p

for i, (z0, y1, z1, w) in enumerate(((1.235, .56, 1.03, .20), (1.16, .52, .95, .19), (1.085, .42, .885, .17))):              # three layers of wing
    m.both(feather((.18 + .012 * i, -.08 + .02 * i, z0), (.20 - .015 * i, y1, z1), w, .045, (1, 0, .35), (NAVY, NAVY_D, NAVY)[i], CREAM, .66), along(rig.seg('wingL1', 'wingL2'), .5))
for x, z in ((.07, .90), (-.07, .90), (0, .94)): m.add(feather((x * .5, .27, 1.12), (x * 1.5, .60 + (x == 0) * .06, z), .15, .04, (0, .4, 1), NAVY_D, NAVY), 'tail')

# neck with the bands of a lighthouse
nk = loft([R((0, -.06, 1.20), .105, .11, col=CREAM), R((0, -.175, 1.31), .088, turn=10, col=NAVY), R((0, -.215, 1.395), .078, turn=25, col=CREAM), R((0, -.18, 1.50), .072, turn=10, col=NAVY), R((0, -.145, 1.585), .072, turn=0, col=CREAM), R((0, -.13, 1.78), .098)], 6, CREAM, side=(1, 0, 0), cap0=False, cap1=False)
m.add(nk, along(rig.seg('neck1', 'neck2', 'neck3'), .5))
# scarf
sc = loft([R((0, -.075, 1.225), .145, .155, rot=(-24, 0, 0)), R((0, -.09, 1.275), .200, .205, rot=(-24, 0, 0), turn=12), R((0, -.10, 1.33), .185, .19, rot=(-24, 0, 0), turn=5), R((0, -.105, 1.375), .128, .135, rot=(-24, 0, 0))], 7, CORAL, jit=.008, cap0=False, cap1=False); m.add(sc.paint(CORAL_D, lambda c, n: n.z < -.05), 'body')
t = loft([R((.05, .05, 1.33), .07, .03), R((.10, .17, 1.30), .092, .034), R((.14, .31, 1.24), .105, .03), R((.175, .46, 1.165), .115, .026), R((.20, .62, 1.05), .128, .018, zig=.045)], 4, CORAL, side=(1, -.3, 0), start=0, cap0=False)
m.add(t.paint(CORAL_D, lambda c, n: n.z < 0), along(rig.seg('scarf1', 'scarf2'), .5))

# head: a skull with sleepy lids, crest feathers and the ring a lantern hangs from
h = hull([(.10, -.03, 1.76), (-.10, -.03, 1.76), (.135, -.17, 1.77), (-.135, -.17, 1.77), (.11, -.33, 1.79), (-.11, -.33, 1.79), (.15, -.15, 1.92), (-.15, -.15, 1.92), (.10, -.33, 1.98), (-.10, -.33, 1.98), (.08, -.02, 1.98), (-.08, -.02, 1.98), (0, -.18, 2.075), (0, .06, 1.87)], NAVY)
h.cut((0, 0, 1.855), (0, -.18, 1)).paint(CREAM, lambda c, n: c.z < 1.855 + c.y * .18); m.add(clean(h), 'head')
for s in (1, -1):
    e = tile([(-.085, -.04), (-.03, -.078), (.058, -.068), (.088, .0), (.060, .058), (-.05, .062), (-.092, .012)], .018, .008, WHITE, DARK); join(e, tile([(-.062, -.046), (.000, -.05), (.006, .022), (-.054, .028)], 0, 0, DARK).move(0, -.022, 0))
    if s < 0: flip(e)
    m.add(e.rot(6, 0, 56 * s).move(.135 * s, -.232, 1.925), 'head')
    m.add(hull([(.065 * s, -.345, 1.945), (.10 * s, -.335, 1.985), (.175 * s, -.15, 1.955), (.185 * s, -.15, 1.995), (.05 * s, -.31, 2.02), (.10 * s, -.12, 2.06), (.12 * s, -.265, 2.025)], NAVY_D), 'lids')
for x, y, z, w in ((.03, .30, 2.12, .12), (-.035, .33, 1.99, .115), (.0, .27, 1.85, .10)): m.add(feather((x * .4, -.06, 1.98 - (z < 2.05) * .07), (x, y, z), w, .045, (1, 0, .2), NAVY, CORAL, .55), 'head')
g = ring(.105, .028, 7, 3, GOLD1).rot(90, 0, 90).move(0, -.01, 2.185); m.add(g, 'ring')

# the lantern beak: roof above, tray below, bars between, a big light inside
up = hull([(.115, -.28, 1.88), (-.115, -.28, 1.88), (.09, -.27, 1.99), (-.09, -.27, 1.99), (.150, -.50, 1.895), (-.150, -.50, 1.895), (.135, -.66, 1.885), (-.135, -.66, 1.885), (0, -.46, 2.055), (0, -.68, 2.02), (.065, -.84, 1.87), (-.065, -.84, 1.87), (0, -.88, 1.93), (0, -1.05, 1.715), (.022, -.99, 1.82), (-.022, -.99, 1.82)], GOLD1)
up.paint(GOLD2, lambda c, n: n.z < -.3)                                                  # slits in the roof let the light out
for x in (1, -1):
    for y, k in ((-.40, 1), (-.58, 1.05), (-.74, .8)): up.patch((.075 * x, y, 1.965), (.75 * x, -.12, .66), [(-.030 * k, -.052 * k), (.022 * k, -.060 * k), (.032 * k, .05 * k), (-.014 * k, .058 * k)], C('#ffe76a', 'glow'), depth=.09)
m.add(clean(up), 'head')
lo = hull([(.10, -.27, 1.70), (-.10, -.27, 1.70), (.128, -.52, 1.672), (-.128, -.52, 1.672), (.10, -.70, 1.67), (-.10, -.70, 1.67), (0, -.90, 1.70), (.05, -.28, 1.60), (-.05, -.28, 1.60), (.055, -.54, 1.560), (-.055, -.54, 1.560), (0, -.80, 1.615)], GOLD1); m.add(lo.paint(GOLD2, lambda c, n: n.z > .6), 'jaw')
for y, x in ((-.40, .118), (-.56, .128), (-.70, .108)): m.both(drop(hull([(x - .016, y - .022, 1.90), (x - .016, y + .022, 1.90), (x + .014, y, 1.90), (x - .022, y - .014, 1.665), (x - .022, y + .014, 1.665), (x + .002, y, 1.665)], DARK), lambda c, n: abs(n.z) > .9), 'head')
m.add(crystal((0, -.33, 1.785), (0, -.82, 1.79), .098, 6, .45, .45, LIGHT), 'light')

# legs: feathered above, bare and bony below, with bands
m.both(loft([R((.095, .045, 1.01), .085, .10), R((.10, .075, .86), .075, .085, turn=15), R((.112, .13, .665), .056, col=CORAL, zig=.022), R((.115, .168, .53), .042)], 6, NAVY, side=(1, 0, 0), cap0=False, cap1=False), 'legL1')
k = hull([(.073, .15, .53), (.157, .15, .53), (.08, .215, .50), (.15, .215, .50), (.09, .13, .475), (.14, .13, .475), (.115, .19, .575), (.115, .20, .455)], CORAL_D); m.both(k, 'legL1')
m.both(loft([R((.115, .165, .50), .042), R((.115, .11, .30), .038, col=CREAM), R((.115, .085, .21), .040, col=CORAL), R((.115, .045, .07), .048)], 4, CORAL, side=(1, 0, 0), cap0=False, cap1=False), 'legL2')
for a, l in ((-26, .25), (4, .30), (32, .24), (180, .14)): m.both(drop(hull([(-.034, .02, .0), (.034, .02, 0), (0, .02, .09), (0, -l, 0), (-.04, -l * .55, 0), (.04, -l * .55, 0), (0, -l * .55, .055)], CORAL if a != 4 else CORAL_D), lambda c, n: n.z < -.9 or n.y > .9).rot(0, 0, a).move(.115, .035, 0), 'footL')
rig.bind(m.build(ao=.56, reach=.40))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o))
def neck(a, b, c, h, side=(0, 0, 0)): return {'neck1': (a, side[0], side[1]), 'neck2': (b, side[0] * .8, side[1] * .8), 'neck3': (c, side[0] * .6, side[1] * .6), 'head': (h, side[2], side[1])}
def wings(out, up=0): return {'wingL1': (up, 0, -out), 'wingR1': (up, 0, out), 'wingL2': (up * .5, 0, -out * .2), 'wingR2': (up * .5, 0, out * .2)}
REST = {'hips': {'r': (0, 0, 0), 'l': (0, 0, -.02)}, 'body': {'r': (0, 0, 0), 's': 1}, **neck(0, 0, 0, 0), 'jaw': (0, 0, 0), 'light': {'s': 1}, 'lids': {'r': (0, 0, 0), 'l': (0, 0, 0)}, **wings(0, 0)}
ON2 = {'footL': still, 'footR': still}

# on one leg, looking down on everybody
rig.act('idle', 2.6, [(0, {**REST, 'hips': {'l': (-.05, 0, -.03), 'r': (0, -3, 0)}, **neck(0, 0, 0, 4, (0, 6, 0))}), (.5, {'hips': {'l': (-.052, 0, -.045)}, 'light': {'s': 1.12}}), (.66, neck(2, -4, 0, 4, (0, 8, 0))), (.80, neck(-3, 3, 2, -8, (2, -14, 5)), 'back'), (1.3, {'hips': {'l': (-.05, 0, -.02)}, 'light': {'s': .9}, **neck(-3, 3, 2, -8, (2, -14, 5))}),
    (1.5, {'lids': {'l': (0, 0, 0)}}), (1.58, {'lids': {'l': (0, -.01, -.045)}}), (1.70, {'lids': {'l': (0, 0, 0)}}), (1.62, neck(-2, 3, 2, -4, (1, -12, 4))), (1.78, neck(3, -2, 0, 6, (-1, 10, -8)), 'back'), (2.0, {'hips': {'l': (-.052, 0, -.045)}, 'light': {'s': 1.1}}), (2.3, neck(3, -2, 0, 6, (-1, 9, -8)))],
    loop=True, feet={'footR': lambda t: (.035, -.01, 0), 'footL': lambda t: (-.10, .05, .50 + .012 * S(t / 1.3), 62, 0, 12)}, add=lambda t, b, r, l, s: ([r[0] + 1.6 * S(t / 1.3, 1, .1), r[1], r[2]], l, s) if b == 'neck2' else None)

# stalks along; the head waits and then catches up. 1.73 m per cycle at 2.4 m/s
D = .72; A = 2.4 * D * .5 / 2; F = [(0, (0, -A, 0, -14)), (.06, (0, -A * .76, 0, 0)), (.25, (0, 0, 0, 0)), (.44, (0, A * .76, 0, 8)), (.52, (0, A * 1.04, .03, 42)), (.66, (-.01, A * .42, .22, 66)), (.80, (0, -A * .52, .24, 26)), (.93, (0, -A * 1.08, .07, -16))]
bob = lambda u: (lambda v: v / .72 if v < .72 else 1 - smooth((v - .72) / .28))(u % 1)            # 0 = head thrown forward, 1 = left behind
rig.act('move', D, [(0, {**REST, 'hips': {'l': (0, 0, -.105), 'r': (2, 2.5, 5)}, 'body': {'r': (4, -2, -4)}}), (D * .25, {'hips': {'l': (.012, 0, -.035)}}), (D * .5, {'hips': {'l': (0, 0, -.105), 'r': (2, -2.5, -5)}, 'body': {'r': (4, 2, 4)}}), (D * .75, {'hips': {'l': (-.012, 0, -.035)}})], loop=True,
    feet={'footL': wave(F, D), 'footR': wave(F, D, .5, True)}, add=lambda t, b, r, l, s: ([26 - 50 * bob(2 * t / D + .1), r[1], r[2]], l, s) if b == 'neck1' else ([-28 + 46 * bob(2 * t / D + .08), 0, 0], l, s) if b == 'neck2' else ([-2 + 8 * bob(2 * t / D), 0, 0], l, s) if b == 'head' else None)

# coils its neck, the light swells, spits at .56 and stands there with its beak open
rig.act('attack', 1.15, [(0, REST), (.12, {**neck(4, 0, 0, 4)}), (.46, {'hips': {'l': (0, .10, -.12), 'r': (-6, 0, 0)}, 'body': {'r': (-10, 0, 0)}, **neck(-46, 58, 30, -42), 'jaw': (12, 0, 0), 'light': {'s': 1.3}, 'lids': {'l': (0, 0, .03)}, **wings(42, 26)}, 'out'), (.52, {'light': {'s': 1.45}, 'jaw': (16, 0, 0)}),
    (.565, {'hips': {'l': (0, -.10, -.06), 'r': (6, 0, 0)}, 'body': {'r': (9, 0, 0)}, **neck(46, 2, 2, -44), 'jaw': (40, 0, 0), 'light': {'s': .35}, **wings(74, 46)}, 'snap'), (.66, {**neck(38, 4, 6, -44)}), (.82, {'hips': {'l': (0, -.06, -.05)}, **neck(36, 4, 4, -40), 'jaw': (30, 0, 0), 'light': {'s': .4}, **wings(34, 14)}), (.94, {'jaw': (0, 0, 0), 'lids': {'l': (0, 0, -.03)}}, 'in'), (1.0, {**neck(-6, 6, 4, -8)}), (1.15, REST)], feet=ON2)

# the lighthouse: stretches up tall and turns its head from its right to its left between .8 and 1.6, the beam is on
T = (0, 0, 0)
rig.act('beam', 2.1, [(0, REST), (.45, {'hips': {'l': (0, .06, -.10), 'r': (-4, 0, 0)}, **neck(-22, 34, 22, -30, (0, -10, 0)), 'jaw': (10, 0, 0), 'light': {'s': 1.25}, **wings(20, 8)}, 'out'), (.74, {'hips': {'l': (0, 0, .0), 'r': (2, 0, 0)}, 'body': {'r': (-4, 0, -14)}, **neck(16, -20, -6, 14, (0, -16, 0)), 'jaw': (30, 0, 0), 'light': {'s': 1.4}, 'lids': {'l': (0, 0, .035)}, **wings(58, 22)}, 'back'), (.80, {'body': {'r': (-4, 0, -14)}, **neck(16, -20, -6, 14, (0, -16, 0))}),
    (1.6, {'body': {'r': (-4, 0, 14)}, **neck(16, -20, -6, 14, (0, 16, 0)), 'jaw': (30, 0, 0), 'light': {'s': 1.35}}, 'lin'), (1.72, {'jaw': (0, 0, 0), 'light': {'s': .3}, **neck(26, 4, 4, -14, (0, 14, 0)), **wings(6, 4), 'lids': {'l': (0, 0, -.045)}, 'hips': {'l': (0, 0, -.12)}}), (1.92, {'light': {'s': .5}, **neck(22, 4, 2, -10, (0, 4, 0)), 'hips': {'l': (0, 0, -.08)}}), (2.1, REST)], feet=ON2)

# two panicky flaps backwards (the game moves it from .16 to .56)
rig.act('flap', .8, [(0, REST), (.14, {'hips': {'l': (0, -.02, -.24)}, 'body': {'r': (10, 0, 0)}, **neck(14, -20, 8, 0), **wings(40, 34), 'lids': {'l': (0, 0, .04)}, 'jaw': (0, 0, 0)}, 'out'), (.24, {'hips': {'l': (0, 0, .02), 'r': (-14, 0, 0)}, 'body': {'r': (-12, 0, 0)}, **neck(-14, 10, 10, -6), 'jaw': (26, 0, 0), **wings(88, -52)}, 'snap'), (.33, {**wings(84, 58)}), (.43, {**wings(88, -48), **neck(10, -10, 4, 6)}), (.54, {'hips': {'l': (0, 0, .02), 'r': (0, 0, 0)}, **wings(70, 40)}),
    (.62, {'hips': {'l': (0, 0, -.20), 'r': (4, 0, 0)}, 'body': {'r': (8, 0, 0)}, **neck(20, -14, 0, 4), 'jaw': (4, 0, 0)}), (.8, REST)], feet={k: path([(0, T), (.17, (0, 0, 0, 14)), (.27, (0, -.06, .10, 58)), (.46, (0, -.20, .12, 30)), (.58, (0, -.03 * j, 0, 0)), (.8, T)]) for k, j in (('footL', 1), ('footR', -1))})

rig.act('hit', .32, [(0, REST), (.045, {'hips': {'l': (0, .10, -.10), 'r': (-9, 0, 0)}, 'body': {'r': (-10, 6, 10)}, **neck(-40, -18, 20, 26, (8, 12, 10)), 'jaw': (34, 0, 0), 'lids': {'l': (0, 0, .045)}, 'light': {'s': .6}, **wings(62, 36)}, 'snap'), (.16, {'hips': {'l': (0, .02, -.01), 'r': (3, 0, 0)}, **neck(12, 10, -4, -8, (-3, -4, 0)), 'jaw': (6, 0, 0), **wings(10, 4)}), (.32, REST)],
        feet={'footR': still, 'footL': path([(0, T), (.06, (.02, -.05, .12, -10)), (.2, (0, 0, 0)), (.32, T)])})
# sails down with open wings, folds them, looks offended
fl = lambda t: 8 + 44 * sin(t * 2 * pi / .2)
rig.act('spawn', .95, [(0, {'hips': {'l': (0, .2, 3.6), 'r': (-16, 0, 0)}, 'body': {'r': (0, 0, 0), 's': 1}, **neck(10, -10, 0, 0), 'jaw': (0, 0, 0), 'light': {'s': 1.4}, 'lids': {'l': (0, 0, 0)}}), *[(t, wings(88, fl(t))) for t in (0, .05, .1, .15, .2, .25, .3, .35, .4, .45)], (.50, {'hips': {'l': (0, 0, -.02), 'r': (-4, 0, 0)}}, 'lin'),
    (.58, {'hips': {'l': (0, 0, -.30), 'r': (6, 0, 0)}, 'body': {'r': (10, 0, 0), 's': (1.05, .95, 1.05)}, **neck(24, -26, 0, 10), **wings(66, 50)}, 'out'), (.74, {'hips': {'l': (0, 0, .0), 'r': (0, 0, 0)}, 'body': {'r': (-3, 0, 0), 's': 1}, **neck(-8, 6, 4, -14), **wings(6, 0)}), (.95, REST)], feet={k: path([(0, (0, .1, 3.62, 40, 0, 0, 1)), (.40, (0, .04, .80, 20)), (.50, T), (.95, T)]) for k in ('footL', 'footR')})
rig.act('stun', 1.4, [(1.4 * i / 14, {'hips': {'l': (.06 * S(i / 14), .02 * S(i / 14, 1, .25), -.15), 'r': (0, -4 * S(i / 14), 0)}, 'body': {'r': (6, 5 * S(i / 14, 1, .1), 0)}, 'neck1': (16 + 12 * S(i / 14, 1, .2), 20 * S(i / 14, 1, -.05), 0), 'neck2': (10 * S(i / 14, 1, .1), 24 * S(i / 14, 1, -.12), 0), 'neck3': (12 * S(i / 14), 20 * S(i / 14, 1, -.2), 0), 'head': (10, 12 * S(i / 14, 1, -.28), 0),
         'jaw': (22 + 6 * S(i / 14, 2), 0, 0), 'light': {'s': .55 + .3 * (i % 3 == 0)}, 'lids': {'l': (0, 0, -.04)}, **wings(26 + 8 * S(i / 14, 2), -16)}) for i in range(15)], loop=True, feet={'footL': lambda t: (.05, .06, 0, 0, 0, 14), 'footR': lambda t: (-.05, -.07, 0, 0, 0, -14)})
export('f_beakon')

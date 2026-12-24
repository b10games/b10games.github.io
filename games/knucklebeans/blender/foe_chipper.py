"""Chipper: a painted wood chip on two springy legs. It leaps, bites, and gets its nose stuck in the ground. -> assets/f_chipper.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

RED, RED_D, RAW, GRAIN, DARK, MOUTH, EYE = C('#ff6540', 'satin'), C('#c92f4c', 'satin'), '#ffe0a6', '#dc9a55', '#38264f', '#6b1f3e', C('#ffe76a', 'glow')
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, .08, .42), (0, .08, .52)), ('body', 'hips', (0, .08, .46), (0, .08, .86)),
         ('jaw', 'body', (0, .16, .53), (0, -.34, .54)), ('eyes', 'body', (0, -.06, .84), (0, -.06, .94)), ('browL', 'eyes', (.14, -.10, .93), (.14, -.10, 1.0)), ('browR', 'eyes', (-.14, -.10, .93), (-.14, -.10, 1.0)),
         ('curl1', 'body', (0, .24, 1.03), (0, .42, 1.07)), ('curl2', 'curl1', (0, .42, 1.07), (0, .42, 1.32)), ('curl3', 'curl2', (0, .42, 1.32), (0, .25, 1.25))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('leg%s1' % s, 'hips', (.17 * x, .12, .45), (.215 * x, -.08, .31)), ('leg%s2' % s, 'leg%s1' % s, (.215 * x, -.08, .31), (.205 * x, .13, .13)), ('foot' + s, 'leg%s2' % s, (.205 * x, .13, .13), (.21 * x, -.12, .03))]
rig = Puppet(BONES, soft={'curl1': (3.4, .22, 0), 'curl2': (3.0, .2, 0), 'curl3': (3.4, .2, 0)})
m = Model('chipper')

# the wedge: a straight painted slope, raw wood below, and corners the chisel took off
up = hull([(.235, -.505, .580), (-.225, -.515, .580), (.02, -.565, .582), (.225, -.475, .635), (-.21, -.48, .630), (.0, -.52, .645), (.30, -.05, .545), (-.29, -.04, .545), (.315, .02, .72), (-.305, .0, .73),
           (.315, .34, .50), (-.30, .35, .50), (.345, .38, .74), (-.335, .37, .76), (.30, .33, 1.02), (-.27, .32, 1.05), (.02, .40, 1.03), (.0, -.10, .885), (.02, .24, 1.075), (.05, .47, .72), (.235, -.06, .845), (-.22, -.08, .85)], RED)
up.zigzag((0, 0, .735), (0, -.45, 1), .36, .045, 7, below=RAW, turn=.2)
chop(up, (.27, .36, .93), (1, .8, .75), RAW); chop(up, (-.315, .1, .82), (-1, .15, .9), RAW)
up.paint(MOUTH, lambda c, n: n.z < -.9 and c.y < .2).paint(GRAIN, lambda c, n: n.y > .55 and c.z < .80)
m.add(up, 'body')
jaw = hull([(.205, -.465, .570), (-.195, -.475, .570), (.02, -.525, .573), (.17, -.43, .495), (-.16, -.44, .495), (.01, -.48, .485), (.235, .14, .525), (-.225, .14, .525), (.20, .02, .385), (-.19, .04, .38), (.14, .22, .39), (-.14, .22, .39), (.0, -.04, .35)], RAW)
jaw.paint(MOUTH, lambda c, n: n.z > .9).paint(GRAIN, lambda c, n: n.z < -.6)
m.add(jaw, 'jaw')


def tooth(w, h, col=BONE): return drop(hull([(-w, -.012, 0), (w, -.012, 0), (0, .05, 0), (.15 * w, -.02, -h), (-w * .5, -.028, -h * .3)], col), lambda c, n: n.z > .9)


for x, y, z, w, h, yaw in ((-.175, -.515, .59, .05, .095, 12), (-.065, -.545, .59, .052, .125, 6), (.055, -.55, .59, .055, .105, -4), (.17, -.52, .59, .055, .14, -14),
                           (.262, -.36, .575, .055, .10, 80), (.280, -.21, .565, .05, .085, 82), (-.255, -.33, .575, .055, .11, -80), (-.275, -.18, .56, .05, .08, -82)): m.add(tooth(w, h).rot(0, 0, yaw).move(x, y, z), 'body')
for x, y, h, yaw in ((-.205, -.435, .12, -30), (.205, -.415, .10, 30)): m.add(tooth(.04, h).rot(0, 180, 0).rot(0, 0, yaw).move(x, y, .545), 'jaw')          # two that stick out below

# eyes: two crooked blocks on the slope, with heavy lids
for s, a in ((1, 1.06), (-1, 1.2)):
    b = hull([(-.095, -.10, -.09), (.095, -.08, -.10), (.105, .12, -.02), (-.085, .12, -.02), (-.085, -.085, .075), (.095, -.055, .085), (.075, .12, .085), (-.07, .11, .08), (.0, .02, .115)], RED_D)
    e = join(drop(b, lambda c, n: n.z < -.5 or n.y > .8), eye(.13, .13, EYE, DARK, .5, DARK, .03).rot(-20, 0, 0).move(.004, -.103, .0)).rot(0, 0, 14)
    lid = drop(hull([(-.12, -.05, -.045), (.115, -.045, .015), (-.115, .05, -.02), (.11, .06, .04), (-.10, -.055, .012), (.12, -.045, .062), (.0, -.065, .04), (-.09, .05, .035), (.10, .06, .085)], DARK), lambda c, n: n.y > .9).rot(-12, 0, 14)
    for q in (e, lid):
        q.scale(a)
        if s < 0: flip(q)
    m.add(e.move(.146 * s, -.045, .855), 'eyes'); m.add(lid.move(.146 * s, -.09, .942), 'browL' if s > 0 else 'browR')

# the shaving that curls off its back
c0 = V((0, .40, 1.21)); path = [V((0, .17, .98)), V((0, .27, 1.03))]; n = 9
for i in range(n + 1):
    u = i / n; a = rad(-95 + 415 * u); r = .17 * (1 - u) ** .8 + .035; path.append(c0 + V((0, cos(a) * r, sin(a) * r)))
wd = [.13, .17] + [.185 - .09 * i / n for i in range(n + 1)]
curl = loft([R(p, w, .024) for p, w in zip(path, wd)], 4, RED, side=(1, 0, 0), cap0=False)
curl.paint(RAW, lambda c, n: abs(n.x) < .6 and (V((0, c.y, c.z)) - c0).dot(n) < 0).paint(GRAIN, lambda c, n: abs(n.x) > .6)
def curled(co):
    i = min(range(len(path)), key=lambda k: (path[k] - V((0, co.y, co.z))).length); u = i / (len(path) - 1)
    return {'body': 1} if i < 2 else {'curl1': 1} if u < .32 else {'curl1': .4, 'curl2': .6} if u < .42 else {'curl2': 1} if u < .62 else {'curl2': .4, 'curl3': .6} if u < .72 else {'curl3': 1}
m.add(curl, curled)

# legs: a painted thigh, a dark shin, a wedge of a foot with two claws
t = loft([R((.13, .16, .50), .07), R((.17, .12, .46), .125, .10), R((.205, -.02, .355), .092, .08, zig=.022), R((.216, -.10, .30), .062)], 6, RED, side=(1, 0, 0), jit=.004)
t.paint(DARK, lambda c, n: c.y < -.035 and c.z < .40); m.both(t, 'legL1')
m.both(loft([R((.216, -.105, .325), .05), R((.215, -.03, .265), .052), R((.206, .10, .155), .042), R((.205, .14, .11), .055)], 5, DARK, side=(1, 0, 0), cap0=False, cap1=False), 'legL2')
f = hull([(-.055, .18, 0), (.055, .18, 0), (-.05, .19, .07), (.05, .19, .08), (.115, -.13, 0), (-.105, -.14, 0), (.10, -.13, .045), (-.09, -.14, .045), (.0, -.03, .125), (.045, .10, .15), (-.045, .10, .145), (0, -.19, 0), (0, -.18, .04)], DARK)
m.both(f.move(.207, .02, 0), 'footL')
for x, r in ((-.062, 10), (.066, -12)):
    m.both(hull([(-.048, .05, 0), (.048, .05, 0), (.045, .03, .075), (-.045, .03, .07), (0, .08, .085), (0, -.13, .0), (0, -.07, .055)], BONE).rot(0, 0, r).move(.207 + x, -.13, .002), 'footL')
rig.bind(m.build(ao=.6, reach=.36))

export('f_chipper')

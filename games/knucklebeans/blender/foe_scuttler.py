"""Scuttler: a timid crab behind a shield with a fierce face painted on it. Only its eyes look over the top. -> assets/f_scuttler.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SHELL, SHELL_D, TURQ, TURQ_D, CREAM, PLATE, RIM, PAINT, RAW, WHITE, DARK, IRIS = C('#4257d6', 'satin'), C('#28318c', 'satin'), C('#3cc3cf', 'satin'), C('#22899f', 'satin'), '#ffeccb', '#fbf1dc', '#5b2f7a', '#b0286a', '#d9b58c', C('#fffaf0', 'satin'), '#1f1a3a', C('#3df0e6', 'glow')
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, .04, .46), (0, .04, .60)), ('body', 'hips', (0, .04, .50), (0, -.02, .80)), ('plate', 'body', (0, -.42, .56), (0, -.42, .92)),
         ('arm1', 'body', (.40, -.22, .56), (.76, -.26, .68)), ('arm2', 'arm1', (.76, -.26, .68), (.84, -.60, .60)), ('pinch', 'arm2', (.86, -.62, .66), (.84, -.98, .72))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('eye' + s, 'body', (.16 * x, -.24, .78), (.20 * x, -.34, 1.18))]
    for i, y in enumerate((-.10, .09, .27)):
        BONES += [('leg%d_%s1' % (i, s), 'hips', (.36 * x, y, .47), (.68 * x, y * 1.6, .70)), ('leg%d_%s2' % (i, s), 'leg%d_%s1' % (i, s), (.68 * x, y * 1.6, .70), (.90 * x, y * 2.5 + .02, .05)), ('tip%d%s' % (i, s), 'leg%d_%s2' % (i, s), (.90 * x, y * 2.5 + .02, .05), (.94 * x, y * 2.7 + .02, .0))]
rig = Puppet(BONES, soft={'eyeL': (3.6, .16, 0, 34), 'eyeR': (3.2, .16, 0, 34)}); m = Model('scuttler')

# the shell: three plates one over the other, a pale belly, thorns at the rim
b = hull([(.44, -.24, .50), (-.44, -.24, .50), (.50, .02, .56), (-.50, .02, .56), (.32, .36, .50), (-.32, .36, .50), (.30, -.20, .72), (-.30, -.20, .72), (.33, .06, .78), (-.33, .06, .78), (.18, .30, .70), (-.18, .30, .70), (.32, -.22, .34), (-.32, -.22, .34), (.28, .26, .35), (-.28, .26, .35), (0, -.30, .60)], SHELL_D)
b.zigzag((0, 0, .50), (0, 0, 1), .45, .04, 9, below=CREAM, turn=.2); m.add(clean(b), 'body')
for y, w, z, l, c in ((.23, .27, .69, .22, SHELL), (.07, .35, .775, .24, SHELL_D), (-.12, .37, .79, .26, SHELL)):
    p = hull([(w, y - l / 2, z - .13), (-w, y - l / 2, z - .13), (w * 1.12, y + .02, z - .16), (-w * 1.12, y + .02, z - .16), (w * .7, y + l / 2, z - .02), (-w * .7, y + l / 2, z - .02), (w * .62, y - l / 2, z + .03), (-w * .62, y - l / 2, z + .03), (0, y - l / 2 - .02, z + .075), (0, y + l / 2 + .05, z + .045), (w * .5, y + .06, z + .055), (-w * .5, y + .06, z + .055)], c); m.add(drop(p, lambda q, n: n.z < -.5), 'body')
for x, y, z, tx, ty, tz in ((.47, -.02, .60, .68, .10, .72), (.42, .20, .58, .58, .38, .70), (.14, .33, .66, .18, .56, .76)): m.both(spike((x, y, z), (tx, ty, tz), .075, 4, segs=1, col=SHELL, tipcol=CREAM, at=.5), 'body')
# under the front plate: a small worried mouth
m.add(hull([(-.13, -.28, .50), (.13, -.28, .50), (-.10, -.36, .52), (.10, -.36, .52), (-.14, -.33, .60), (.14, -.33, .60), (0, -.38, .57), (0, -.30, .47)], TURQ), 'body')

# eyes on stalks
for s, k in ((1, 1), (-1, 1.16)):
    e = Part(None, None); st = tube([(0, 0, 0), (.02, -.045, .20), (.04, -.10, .36)], [.055, .042, .05], 5, TURQ, cap0=False, cap1=False)
    ball = loft([R((.04, -.10, .32), .05), R((.04, -.10, .37), .115, turn=10), R((.04, -.10, .46), .120, turn=28), R((.04, -.10, .535), .06, turn=40)], 7, WHITE, flat=True, stagger=True)
    lid = loft([R((.04, -.09, .455), .135, turn=0), R((.04, -.085, .53), .105, turn=14), R((.04, -.08, .575), .03, turn=20)], 6, SHELL_D, flat=True, cap0=True).rot(-8, 22, 0, about=(.04, -.10, .46))
    ir = tile([(-.05, -.05), (.03, -.06), (.062, .0), (.035, .05), (-.04, .045), (-.062, -.005)], 0, 0, IRIS).move(.034, -.226, .415); pu = tile([(-.024, -.032), (.022, -.036), (.026, .026), (-.020, .03)], 0, 0, DARK).move(.030, -.231, .415)
    q = join(st, ball, lid, ir, pu).scale(k)
    if s < 0: flip(q)
    m.add(q.move(.16 * s, -.24, .78), 'eyeL' if s > 0 else 'eyeR')

# the shield: a slab, a jagged light field, the painted face
o = [(-.44, .05), (.42, .03), (.64, .32), (.61, .82), (.36, 1.05), (-.32, 1.07), (-.62, .86), (-.67, .36)]; cz = .56
sl = hull([(x, -.02, z) for x, z in o] + [(x * .93, .06, cz + (z - cz) * .93) for x, z in o] + [(x * .90, -.10, cz + (z - cz) * .90) for x, z in o] + [(0, -.13, .58)], RIM)
chop(sl, (.50, -.02, .93), (.8, -.35, .9), RAW); chop(sl, (-.60, -.02, .25), (-1, -.4, -.5), RAW); clean(sl)
st = [(cos(2 * pi * (i + .5) / 18) * (.53 if i % 2 else .455) * 1.04, .565 + sin(2 * pi * (i + .5) / 18) * (.445 if i % 2 else .375)) for i in range(18)]
face = tile(st, .035, .012, PLATE, '#d8c6b4').move(0, -.098, 0)
for s in (1, -1):
    ey = tile([(.075, .56), (.19, .53), (.36, .60), (.42, .76), (.24, .69), (.09, .635)], 0, 0, PAINT); join(ey, tile([(.16, .575), (.23, .565), (.27, .625), (.19, .625)], 0, 0, PLATE).move(0, -.004, 0), tile([(.05, .69), (.24, .765), (.41, .865), (.33, .885), (.18, .845), (.04, .77)], 0, 0, RIM))
    if s < 0: flip(ey)
    join(face, ey.move(0, -.137, 0))
zz = [(-.34, .36), (-.25, .44), (-.17, .35), (-.08, .43), (.0, .34), (.09, .43), (.17, .35), (.26, .44), (.35, .37), (.27, .28), (.17, .21), (.09, .30), (.0, .20), (-.08, .29), (-.17, .21), (-.27, .29)]
join(face, tile(zz, 0, 0, PAINT).move(0, -.137, 0), drop(hull([(-.05, -.12, .66), (.05, -.12, .66), (-.075, -.12, .50), (.075, -.12, .50), (0, -.215, .52), (0, -.12, .46), (0, -.17, .64)], RIM), lambda c, n: n.y > .9))
sh = join(sl, face).rot(-7, 0, 0, about=(0, 0, .56)).move(0, -.44, 0); m.add(sh, 'plate')
# the claw that holds it: two fingers over the edge
for z, l in ((.60, .15), (.46, .13)): m.add(hull([(-.60, -.34, z), (-.60, -.34, z + .10), (-.72, -.40, z), (-.72, -.40, z + .10), (-.72, -.56, z + .02), (-.70, -.56, z + .09), (-.70 + l, -.60, z + .05), (-.62, -.53, z + .02), (-.62, -.53, z + .09)], TURQ if z > .5 else TURQ_D), 'plate')
m.add(tube([(-.36, -.20, .56), (-.60, -.26, .62), (-.66, -.38, .57)], [.085, .075, .085], 5, TURQ_D, cap0=False, cap1=False), {'body': .5, 'plate': .5})

# the free claw
m.add(tube([(.36, -.18, .56), (.60, -.22, .66), (.77, -.26, .68)], [.09, .075, .085], 5, TURQ_D, cap0=False), 'arm1')
m.add(loft([R((.76, -.22, .68), .08), R((.81, -.40, .655), .105, .11), R((.85, -.58, .62), .16, .15, turn=15), R((.86, -.70, .60), .12, .13, turn=25)], 6, TURQ, side=(1, 0, 0)), 'arm2')
lo = hull([(.76, -.62, .55), (.96, -.62, .55), (.77, -.66, .64), (.95, -.66, .64), (.78, -.88, .50), (.93, -.88, .50), (.80, -.86, .60), (.91, -.86, .60), (.84, -1.08, .60)], TURQ).cut((.85, -.90, .55), (0, -1, .1), CREAM); m.add(clean(lo), 'arm2')
hi = hull([(.76, -.58, .66), (.96, -.58, .66), (.76, -.60, .78), (.96, -.60, .78), (.80, -.86, .70), (.92, -.86, .70), (.79, -.82, .82), (.93, -.82, .82), (.85, -1.10, .64), (.86, -.56, .82)], TURQ).cut((.85, -.88, .7), (0, -1, -.15), CREAM); m.add(clean(hi), 'pinch')

# six legs
for i, y in enumerate((-.10, .09, .27)):
    a, k, f = V((.32, y, .47)), V((.68, y * 1.6, .70)), V((.90, y * 2.5 + .02, .0)); r = (.072, .078, .07)[i]
    m.both(tube([a, a.lerp(k, .55) + V((0, 0, .02)), k + V((.02, 0, .01))], [r, r * .95, r * .8], 5, SHELL_D if i == 1 else SHELL, cap0=False), 'leg%d_L1' % i)
    m.both(loft([R(k + V((-.02, 0, .03)), r * .9), R(k.lerp(f, .35), r * .9, col=CREAM, zig=.02), R(f, 0)], 4, SHELL_D if i == 1 else SHELL), 'leg%d_L2' % i)
rig.bind(m.build(ao=.6, reach=.40))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
E0 = {'eyeL': {'r': T, 's': 1}, 'eyeR': {'r': T, 's': 1}}; A0 = {'arm1': T, 'arm2': T, 'pinch': T}
REST = {'hips': {'l': T, 'r': T}, 'body': {'r': T, 's': 1}, 'plate': {'l': T, 'r': T}, **E0, **A0}
TIPS = [('tip%d%s' % (i, s), i, 1 if s == 'L' else -1) for i in range(3) for s in 'LR']
STAND = {n: still for n, i, x in TIPS}
def eyes(l, r=None, long=1, wide=1): r = r or l; return {'eyeL': {'r': l, 's': (wide, long, wide)}, 'eyeR': {'r': r, 's': (wide, long, wide)}}
def steps(dur, amp, lift, wide=0):
    """scuttling: three legs up, three down"""
    def f(i, x):
        ph = 0 if (i + (x < 0)) % 2 else .5
        return lambda t: (wide * x + amp * cos(2 * pi * (t / dur + ph)), amp * .5 * sin(2 * pi * (t / dur + ph + .1)) * (1 - i), max(0, sin(2 * pi * (t / dur + ph))) * lift)
    return {n: f(i, x) for n, i, x in TIPS}

# each eye looks somewhere else, the claw snaps twice
rig.act('idle', 2.4, [(0, {**REST, 'plate': {'l': (0, 0, -.04), 'r': (-4, 0, 0)}}), (.4, eyes((4, 14, 24), (-4, 6, 8))), (.9, eyes((4, 14, 26), (0, -16, -24))), (1.0, {'hips': {'l': (0, 0, -.03)}, 'arm1': (0, -8, 0)}), (1.12, {'pinch': (-34, 0, 0)}), (1.18, {'pinch': T}, 'in'), (1.30, {'pinch': (-30, 0, 0)}), (1.36, {'pinch': T}, 'in'),
    (1.5, eyes((-6, -8, -20), (6, -12, -20), .92)), (1.8, {'hips': {'l': (0, 0, .015)}, **eyes((10, 0, 0), None, 1.1)}), (2.1, {'hips': {'l': (0, 0, 0)}})], loop=True, feet=STAND, add=lambda t, b, r, l, s: ([r[0] + 1.5 * S(t / 1.2), r[1] + 1.2 * S(t / 2.4), r[2]], l, s) if b == 'body' else None)
D = .36
rig.act('move', D, [(0, {**REST, 'hips': {'l': (0, 0, .03), 'r': (0, 4, 3)}, 'plate': {'l': (0, .02, .06), 'r': (-6, 2, 0)}, 'arm1': (0, -10, 0)}), (D * .25, {'hips': {'l': (0, 0, -.015)}, 'plate': {'l': (0, .02, .03)}}), (D * .5, {'hips': {'l': (0, 0, .03), 'r': (0, -4, -3)}, 'plate': {'l': (0, .02, .06), 'r': (-6, -2, 0)}}), (D * .75, {'hips': {'l': (0, 0, -.015)}, 'plate': {'l': (0, .02, .03)}})], loop=True, feet=steps(D, .13, .13))
# creeps along behind the raised plate: 1 m per cycle at 2.4 m/s
D = .42
rig.act('guard', D * 2, [(D * i, {'hips': {'l': (0, .05, -.05 + .02 * (i % 2 > 0)), 'r': (5, 2 if i % 2 else -2, 0)}, 'body': {'r': (6, 0, 0)}, 'plate': {'l': (0, .10, .13 + .015 * (i % 2 > 0)), 'r': (9, 0, 0)}, 'arm1': (0, 14, 30), 'arm2': (0, 0, 20), **eyes((-18, 6 if i % 2 else -4, 0), (-18, 5 if i % 2 else -6, 0), .82)}) for i in (0, .5, 1, 1.5, 2)], loop=True, feet=steps(D, .10, .09, -.03))
# every attack starts out of the guard pose, so that guard, bash, snip and break follow each other without a jump
GUARD = {**REST, 'hips': {'l': (0, .05, -.05), 'r': (5, -2, 0)}, 'body': {'r': (6, 0, 0), 's': 1}, 'plate': {'l': (0, .10, .13), 'r': (9, 0, 0)}, 'arm1': (0, 14, 30), 'arm2': (0, 0, 20), **eyes((-18, -4, 0), (-18, -6, 0), .82)}
# draws back (.0 - .44), throws itself forward behind the plate at .46, stands there open until 1.1
rig.act('bash', 1.3, [(0, GUARD), (.12, {'hips': {'l': (0, -.03, .02)}}), (.36, {'hips': {'l': (0, .24, -.13), 'r': (-7, 0, 0)}, 'body': {'r': (-6, 0, 0)}, 'plate': {'l': (0, .14, .02), 'r': (-12, 0, 0)}, 'arm1': (0, 10, 40), **eyes((-24, 0, 0), None, .75)}, 'out'), (.44, {'hips': {'l': (0, .27, -.14), 'r': (-8, 0, 0)}}),
    (.50, {'hips': {'l': (0, -.24, .03), 'r': (10, 0, 0)}, 'body': {'r': (5, 0, 0), 's': (.96, 1, 1)}, 'plate': {'l': (0, -.26, .10), 'r': (16, 0, 0)}, 'arm1': (0, -10, -30), **eyes((-40, 0, 0), None, 1.1)}, 'snap'), (.64, {'hips': {'l': (0, -.20, .0), 'r': (8, 0, 0)}, 'body': {'s': 1}}), (.80, {'plate': {'l': (0, -.10, -.10), 'r': (24, 0, 14)}, 'hips': {'l': (0, -.10, -.06), 'r': (3, 0, 0)}, **eyes((14, 8, 0), (14, -8, 0), 1.1)}),
    (1.04, {'plate': {'l': (0, -.10, -.11), 'r': (26, 0, 16)}, 'hips': {'l': (0, -.08, -.03), 'r': (3, 0, 0)}, 'arm1': (0, -6, 0)}), (1.3, REST)], feet={n: path([(0, T), (.36, (0, 0, 0)), (.46, (0, .0, 0)), (.52, (.03 * x, -.20, .02)), (.86, (.03 * x, -.20, 0)), (.93 + .05 * i, (0, -.1, .09)), (1.02 + .05 * i, T), (1.3, T)]) for n, i, x in TIPS})
# reaches round the side of the plate: one, two (.42, .74)
rig.act('snip', 1.2, [(0, GUARD), (.30, {'hips': {'l': (-.03, .06, -.04), 'r': (0, 0, -16)}, 'plate': {'l': (-.05, .03, .02), 'r': (0, 0, 8)}, 'arm1': (10, -36, -34), 'arm2': (0, -10, -30), 'pinch': (-46, 0, 0), **eyes((0, 12, 20), None, 1.12)}, 'out'), (.38, {'pinch': (-52, 0, 0)}), (.42, {'hips': {'l': (-.02, -.12, -.02), 'r': (3, 0, 20)}, 'arm1': (0, 4, 34), 'arm2': (0, 0, 26), 'pinch': T}, 'snap'),
    (.60, {'hips': {'l': (-.02, .0, -.03), 'r': (0, 0, -8)}, 'arm1': (6, -20, -20), 'arm2': (0, 0, -20), 'pinch': (-48, 0, 0)}, 'out'), (.70, {'pinch': (-52, 0, 0)}), (.74, {'hips': {'l': (-.02, -.18, -.02), 'r': (4, 0, 24)}, 'arm1': (0, 6, 44), 'arm2': (0, 0, 30), 'pinch': T}, 'snap'), (.92, {'hips': {'l': (-.02, -.14, -.05), 'r': (3, 0, 18)}, **eyes((10, 6, 0), None, 1.0)}), (1.2, REST)], feet=STAND)
# the plate is knocked out of its claw; panic; it picks the plate up again
SHAKE = [(.50 + .1 * i, {'hips': {'l': (.03 if i % 2 else -.03, .06, -.07 + .05 * (i % 2)), 'r': (0, 5 if i % 2 else -5, 10 if i % 2 else -10)}, 'arm1': (0, -70 if i % 2 else -34, 0), 'arm2': (-40, 0, 0), 'pinch': (-40 if i % 2 else 0, 0, 0), **eyes((-10, 16 if i % 2 else -6, 0), (-10, 6 if i % 2 else -18, 0), 1.3, 1.12)}) for i in range(8)]
rig.act('break', 1.9, [(0, GUARD), (.07, {'hips': {'l': (0, .16, .02), 'r': (-14, 0, 0)}, 'body': {'r': (-8, 0, 0), 's': (1.05, .92, 1.05)}, 'plate': {'l': (-.25, -.10, .25), 'r': (-30, -30, 20)}, **eyes((30, 0, 0), None, 1.2)}, 'snap'), (.24, {'plate': {'l': (-.72, -.02, .22), 'r': (-60, -60, 60)}, 'hips': {'l': (0, .14, -.10), 'r': (-4, 0, 0)}, 'body': {'r': T, 's': 1}}), (.36, {'plate': {'l': (-.85, .0, -.42), 'r': (-86, -8, 80)}}, 'in'), (.44, {'plate': {'l': (-.85, .0, -.37), 'r': (-78, -8, 82)}}), (.50, {'plate': {'l': (-.85, .0, -.42), 'r': (-86, -8, 82)}}), *SHAKE,
    (1.34, {'hips': {'l': (-.16, .04, -.10), 'r': (0, -8, -22)}, 'arm1': (0, -10, 0), 'arm2': T, 'pinch': T, **eyes((6, -20, -20), None, 1.05), 'plate': {'l': (-.85, .0, -.42), 'r': (-86, -8, 82)}}), (1.50, {'hips': {'l': (-.12, .06, -.12), 'r': (0, -6, -16)}, 'plate': {'l': (-.60, .0, -.10), 'r': (-60, -20, 50)}}, 'in'), (1.66, {'plate': {'l': (-.05, -.02, .12), 'r': (-8, 4, 6)}, 'hips': {'l': (0, .0, .02), 'r': (0, 3, 0)}}, 'out'), (1.76, {'plate': {'l': (0, 0, -.05), 'r': (-3, 0, 0)}}, 'in'), (1.9, REST)],
    feet={n: path([(0, T), (.07, (0, .04, .03)), (.18, (.05 * x, .10, 0)), (.50, (.05 * x, .10, 0))] + [(.55 + .1 * k, (.05 * x, .10, .10 if (k + i + (x > 0)) % 2 else 0)) for k in range(8)] + [(1.45, (0, .06, 0)), (1.7, T), (1.9, T)]) for n, i, x in TIPS})
rig.act('hit', .3, [(0, REST), (.045, {'hips': {'l': (0, .10, -.13), 'r': (-6, 0, 0)}, 'body': {'r': (-6, 5, 8), 's': (1.08, .88, 1.08)}, 'plate': {'l': (0, .05, .06), 'r': (-14, 6, 0)}, 'arm1': (0, -40, 0), 'pinch': (-40, 0, 0), **eyes((20, 14, 0), (26, -14, 0), .55, 1.1)}, 'snap'), (.15, {'hips': {'l': (0, .02, .02), 'r': (2, 0, 0)}, 'body': {'r': (3, -2, -3), 's': (.98, 1.03, .98)}, **eyes((-8, 0, 0), None, 1.12)}), (.3, REST)], feet=STAND)
# two eyes come out of the sand, look left and right, then the rest follows
rig.act('spawn', .95, [(0, {**REST, 'hips': {'l': (0, .06, -1.36), 'r': (-10, 0, 0)}}), (.14, {'hips': {'l': (0, .06, -.92)}}, 'out'), (.22, eyes((0, 20, 40), (0, 14, 30), 1)), (.36, eyes((0, -16, -40), (0, -22, -40), 1)), (.44, {'hips': {'l': (0, .06, -.98)}, **eyes(T)}), (.62, {'hips': {'l': (0, 0, .26), 'r': (-16, 0, 0)}, 'plate': {'l': (0, -.04, .16), 'r': (-16, 0, 0)}, 'body': {'s': (.95, 1.08, .95)}, 'arm1': (0, -60, 0), 'pinch': (-40, 0, 0), **eyes((-14, 0, 0), None, .85)}, 'out'),
    (.74, {'hips': {'l': (0, 0, -.16), 'r': (4, 0, 0)}, 'plate': {'l': (0, 0, -.06), 'r': (4, 0, 0)}, 'body': {'s': (1.08, .88, 1.08)}, 'arm1': (0, 10, 0), 'pinch': T}, 'in'), (.95, REST)], feet={n: path([(0, (-.4 * x, 0, -1.3)), (.44, (-.4 * x, 0, -.9)), (.60, (-.2 * x, 0, .30)), (.72, T), (.95, T)]) for n, i, x in TIPS})
rig.act('stun', 1.3, [(1.3 * i / 14, {'hips': {'l': (.03 * S(i / 14), .04, -.24), 'r': (2, 5 * S(i / 14, 1, .1), 0)}, 'plate': {'l': (-.05, -.10, -.02), 'r': (22, -7 + 3 * S(i / 14), 8)}, 'arm1': (0, 26, 0), 'arm2': (16, 0, 0), 'pinch': (-20 - 12 * S(i / 14, 2), 0, 0), 'eyeL': {'r': (24 * cos(2 * pi * i / 14), 26 * S(i / 14), 0), 's': 1}, 'eyeR': {'r': (24 * cos(2 * pi * i / 14 + 2.4), 26 * S(i / 14, 1, .38), 0), 's': 1}}) for i in range(15)], loop=True, soft={}, feet={n: (lambda t, x=x: (.10 * x, 0, 0)) for n, i, x in TIPS})
export('f_scuttler')

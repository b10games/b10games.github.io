"""Burrgle: a burr that is also a burglar. Sneaks up on its toes, folds its shell over the masked face and rolls. -> assets/f_burrgle.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SHELL, HOOD, TIP, IN, FACE, MASK, LIMB, TUFT, TUFT_D, NOSE, RIM, EYE = C('#6a34a0', 'satin'), C('#9250dc', 'satin'), '#f8e6c8', '#2a1a40', '#f4c692', '#241a3a', '#4a2a6e', C('#ff5aa8', 'satin'), C('#d92f86', 'satin'), '#dd8f68', '#d8b4ff', C('#ffe76a', 'glow')
Z = .56; O = V((0, 0, Z)); OPEN_H, OPEN_C = 44, 50                 # middle of the ball; how far hood and chin are open in the rest pose
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .40), (0, 0, .50)), ('ball', 'hips', O, O + V((0, 0, .3))), ('hood', 'ball', O, O + V((0, -.2, .32))), ('chin', 'ball', O, O + V((0, -.2, -.3))),
         ('face', 'ball', (0, -.1, Z), (0, -.35, Z)), ('eyes', 'face', (0, -.32, .60), (0, -.32, .70)), ('tuft', 'hood', (0, .16, .92), (0, .24, 1.16))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('arm%s1' % s, 'ball', (.31 * x, -.10, .47), (.45 * x, -.24, .36)), ('arm%s2' % s, 'arm%s1' % s, (.45 * x, -.24, .36), (.17 * x, -.47, .36)),
              ('leg%s1' % s, 'hips', (.15 * x, .02, .34), (.18 * x, -.09, .215)), ('leg%s2' % s, 'leg%s1' % s, (.18 * x, -.09, .215), (.17 * x, .04, .08)), ('foot' + s, 'leg%s2' % s, (.17 * x, .04, .08), (.18 * x, -.14, .03))]
rig = Puppet(BONES, soft={'tuft': (3.2, .2, 0, 45)}); m = Model('burrgle')
def way(f, side=0): c = cos(rad(side)); return V((sin(rad(side)), -cos(rad(f)) * c, sin(rad(f)) * c))          # f: 0 front, 90 up, 180 back; side: to its left

def piece(f0, f1, k, col, seed, spikes, tip):
    """a slice of the ball from angle f0 to f1 (around X) with its hooked spikes [(f, side, length)], closed position, around the origin"""
    p = chunk((.76 * k, .74 * k, .74 * k), 27, seed, col, boxy=.1); w = lambda f: V((0, sin(rad(f)), cos(rad(f))))
    chop(p, (0, 0, 0), -w(f0), IN)
    if f1 - f0 < 180: chop(p, (0, 0, 0), w(f1), IN)
    clean(p)
    for i, (f, sd, ln) in enumerate(spikes):
        d = way(f, sd); b = d * (.30 * k); hook = V((d.x * .3, d.y, d.z)).cross(V((1, 0, 0))) * (-.055 if i % 2 else .05)
        join(p, drop(spike(b, d * (.34 * k + ln) + hook, .085 if ln > .2 else .072, 4, bend=-hook * .4, segs=1, col=mix(col, IN, .18), tipcol=tip, at=.52, turn=20 * i), lambda c, n, d=d: n.dot(d) < -.95))
    return p

back = piece(100, 280, 1, SHELL, 5, [(122, -34, .20), (125, 30, .22), (150, 0, .27), (152, -60, .18), (178, 33, .24), (180, -30, .22), (207, 0, .25), (210, -58, .17), (238, 28, .18), (240, -30, .17), (262, 0, .13)], TIP)
m.add(back.move(O), 'ball')
hood = piece(8, 112, 1.09, HOOD, 9, [(24, -38, .13), (28, 6, .16), (24, 42, .14), (56, -22, .22), (58, 26, .23), (66, 64, .16), (62, -62, .16), (88, 2, .20)], TIP)
hood.cut((0, 0, 0), (0, sin(rad(17)), cos(rad(17)))).paint(RIM, lambda c, n: c.dot(V((0, sin(rad(17)), cos(rad(17))))) < 0 and c.length > .30); clean(hood)      # a light rim
m.add(hood.rot(-OPEN_H, 0, 0).move(O), 'hood')
chin = piece(-82, 14, 1.03, SHELL, 3, [(-22, -26, .10), (-20, 28, .12), (-52, 0, .12)], TIP)
m.add(chin.rot(OPEN_C, 0, 0).move(O), 'chin')

# the face with the burglar's mask
f = hull([(.27, -.13, .40), (-.27, -.13, .40), (.30, -.14, .62), (-.30, -.14, .63), (.24, -.12, .79), (-.24, -.12, .79), (.12, -.30, .37), (-.13, -.30, .37), (.25, -.27, .47), (-.25, -.27, .47), (.27, -.265, .60), (-.27, -.265, .60),
          (.09, -.345, .45), (-.09, -.345, .45), (.0, -.375, .56), (.20, -.26, .75), (-.20, -.26, .75), (0, -.31, .75)], FACE)
f.cut((0, -.34, .545), (.05, 0, 1)).cut((0, -.34, .685), (-.06, 0, 1)); f.paint(MASK, lambda c, n: .545 - c.x * .05 < c.z < .685 + c.x * .06)
f.patch((0, -.345, .455), (0, -1, -.12), [(-.185, .035), (-.10, -.030), (0, -.048), (.12, -.022), (.205, .062), (.11, .016), (0, .0), (-.10, .008)], MASK, depth=.12)
m.add(drop(clean(f), lambda c, n: n.y > .8), 'face')
for s in (1, -1):                                                                     # shifty eyes under flat lids
    k = 1 if s > 0 else 1.14; e = tile([(-.064, -.030), (-.02, -.046), (.05, -.040), (.076, -.004), (.066, .034), (-.066, .016)], 0, 0, EYE); join(e, tile([(-.040, -.034), (.0, -.040), (.004, .022), (-.036, .016)], 0, 0, MASK).move(0, -.004, 0))
    if s < 0: flip(e)
    m.add(e.scale(k).rot(4, 0, 20 * s).move(.128 * s, -.343, .617), 'eyes')
m.add(drop(hull([(-.05, -.32, .515), (.05, -.32, .515), (-.03, -.32, .60), (.03, -.32, .60), (-.058, -.40, .525), (.056, -.40, .53), (0, -.47, .535), (0, -.40, .575), (0, -.39, .495)], NOSE), lambda c, n: n.y > .7), 'face')
for x, h, w in ((-.075, .045, .022), (.06, .062, .026)): m.add(hull([(x - w, -.342, .468), (x + w, -.340, .470), (x, -.32, .468), (x + .004, -.362, .466), (x + .005, -.352, .466 - h)], BONE), 'face')

# thistle tuft
for x, y, z, r, c in ((0, .26, 1.24, .06, TUFT), (.11, .20, 1.18, .055, TUFT_D), (-.11, .21, 1.17, .055, TUFT_D), (-.05, .12, 1.21, .055, TUFT)): m.add(drop(spike((x * .3, .15 + (y - .22) * .3, .86), (x, y, z), r, 4, segs=2, col=c, full=.3), lambda c, n: n.z < -.6 and c.z < .9), 'tuft')

# thin arms with hands that are always up to something, short legs, pointed tiptoe feet
m.both(tube([(.29, -.08, .48), (.38, -.18, .40), (.455, -.245, .36)], [.048, .040, .044], 5, LIMB, cap0=False, cap1=False), 'armL1')
a2 = join(loft([R((.465, -.24, .36), .042), R((.33, -.36, .355), .050), R((.27, -.405, .355), .074, col=RIM), R((.245, -.42, .355), .066)], 5, LIMB, side=(0, 0, 1), cap0=False),
          hull([(.255, -.39, .31), (.255, -.40, .405), (.16, -.41, .30), (.155, -.42, .41), (.20, -.49, .31), (.20, -.49, .40), (.13, -.47, .32), (.13, -.475, .39)], FACE))
for dx, dz, r in ((.005, .035, 0), (.045, -.012, -10), (-.012, -.032, 12)): join(a2, drop(hull([(-.024, .02, -.022), (.026, .02, -.020), (0, .02, .028), (-.03, -.06, -.022), (.012, -.06, -.02), (-.012, -.06, .018), (-.05, -.115, -.035)], FACE).rot(0, 0, r).move(.155 + dx, -.485, .355 + dz), lambda c, n: n.y > .9))
m.both(a2, 'armL2')
m.both(tube([(.13, .03, .40), (.155, -.01, .32), (.18, -.085, .22)], [.09, .075, .055], 5, LIMB, cap0=False), 'legL1'); m.both(tube([(.18, -.09, .235), (.172, -.01, .14), (.17, .045, .075)], [.052, .040, .048], 5, LIMB, cap0=False, cap1=False), 'legL2')
m.both(hull([(.125, .10, 0), (.215, .10, 0), (.13, .10, .06), (.21, .10, .065), (.085, -.07, 0), (.265, -.06, 0), (.10, -.06, .06), (.25, -.05, .06), (.17, .03, .115), (.165, -.23, .055), (.17, -.20, .0), (.17, -.12, .075)], FACE).paint(LIMB, lambda c, n: c.y > .02 and n.z < .95), 'footL')
# a blossom that got stuck on its back
fl = [(cos(i * 2 * pi / 5), sin(i * 2 * pi / 5)) for i in range(5)]
for i, (cx, cz) in enumerate(fl): m.add(tile([(0, 0), (cx * .05 - cz * .045, cz * .05 + cx * .045), (cx * .105, cz * .105), (cx * .05 + cz * .045, cz * .05 - cx * .045)], 0, 0, '#ffb3a6' if i % 2 else '#ff8d85').scale(1.5).rot(-40, 0, 180 - 30).move(-.215, .33, .83), 'ball')
m.add(tile([(x * .03, z * .03) for x, z in fl], 0, 0, C('#ffe76a')).scale(1.5).rot(-40, 0, 180 - 30).move(-.218, .335, .836), 'ball')
rig.bind(m.build(ao=.58, reach=.34))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o))
LIMBS = ('armL1', 'armR1', 'legL1', 'legR1')
SHOW, HIDE = {b: {'s': 1, 'l': (0, 0, 0)} for b in LIMBS}, {**{b: {'s': .02, 'l': (-.2 * x, .1, .06)} for b, x in (('armL1', 1), ('armR1', -1))}, **{b: {'s': .02, 'l': (-.1 * x, 0, .16)} for b, x in (('legL1', 1), ('legR1', -1))}}
OPEN = {'hood': (0, 0, 0), 'chin': (0, 0, 0), 'face': {'l': (0, 0, 0), 's': 1}, 'eyes': {'s': 1, 'l': (0, 0, 0)}}; SHUT = {'hood': (OPEN_H, 0, 0), 'chin': (-OPEN_C, 0, 0), 'face': {'l': (0, .12, 0), 's': .8}, 'eyes': {'s': 1, 'l': (0, 0, 0)}}
REST = {'hips': {'r': (0, 0, 0), 'l': (0, 0, 0)}, 'ball': {'r': (0, 0, 0), 'l': (0, 0, 0), 's': 1}, **OPEN}
ARMS0 = {'armL1': (0, 0, 0), 'armR1': (0, 0, 0), 'armL2': (0, 0, 0), 'armR2': (0, 0, 0)}
def arms(a, b, c=None, d=None): f = lambda v: (v[0], -v[1], -v[2]); return {'armL1': a, 'armL2': b, 'armR1': f(a) if c is None else c, 'armR2': f(b) if d is None else d}
GROUND = {'footL': still, 'footR': still}

# rubs its hands and looks around
rig.act('idle', 2.0, [(0, REST), (.35, {'ball': {'r': (4, 5, 20)}, 'face': {'l': (.02, -.02, 0)}}, 'back'), (.80, {'ball': {'r': (5, 5, 22)}}), (1.10, {'ball': {'r': (4, -6, -22)}, 'face': {'l': (-.02, -.02, 0)}}, 'back'), (1.60, {'ball': {'r': (6, -6, -20)}}),
    (.62, {'eyes': {'s': 1}}), (.68, {'eyes': {'s': (1, .1, 1), 'l': (0, 0, .0)}}), (.76, {'eyes': {'s': 1}})], loop=True, feet=GROUND,
    add=lambda t, b, r, l, s: ([r[0] + 5 * S(t / .5), r[1], r[2] + (7 if b == 'armL2' else 7) * S(t / .5, 1, .0)], l, s) if b in ('armL2',) else ([r[0] - 5 * S(t / .5), r[1], r[2] + 7 * S(t / .5)], l, s) if b == 'armR2' else (r, [l[0], l[1], l[2] - .018 + .016 * S(t, 1)], s) if b == 'hips' else ([r[0] + 4 * S(t, 1, .1), 0, 0], l, s) if b == 'hood' else None)

# tiptoe scurry: 0.92 m per cycle at 2.2 m/s
D = .42; F = [(0, (0, -.17, 0, 24)), (.20, (0, .01, 0, 26)), (.40, (0, .19, .02, 52)), (.60, (.01, .13, .17, 60)), (.80, (0, -.12, .17, 20)), (.93, (0, -.20, .06, 14))]
rig.act('move', D, [(0, {**REST, 'hips': {'l': (0, 0, .0), 'r': (3, 0, 0)}, 'ball': {'r': (4, 6, 8)}, **arms((-4, -6, 14), (-34, -4, 34))}), (D * .25, {'hips': {'l': (0, 0, .055)}, 'hood': (6, 0, 0)}), (D * .5, {'hips': {'l': (0, 0, .0), 'r': (3, 0, 0)}, 'ball': {'r': (4, -6, -8)}, 'hood': (0, 0, 0), **arms((-4, -6, 14), (-26, -4, 34))}),
    (D * .75, {'hips': {'l': (0, 0, .055)}, 'hood': (6, 0, 0)})], loop=True, feet={'footL': wave(F, D), 'footR': wave(F, D, .5, True)},
    add=lambda t, b, r, l, s: ([r[0], r[1] + (10 if 'L' in b else -10) * S(t / D), r[2]], l, s) if b in ('armL1', 'armR1') else None)

# folds up, spins on the spot faster and faster (.35 - .7), then the game rolls it
rig.act('curl', .7, [(0, {**REST, **ARMS0, **SHOW}), (.10, {'hips': {'l': (0, 0, .10)}, 'ball': {'r': (-12, 0, 0), 's': (.95, 1.06, .95)}, 'eyes': {'s': (1.15, 1.35, 1)}, 'hood': (-12, 0, 0), **arms((-20, 30, 0), (-40, 0, 30))}, 'out'), (.14, SHOW),
    (.27, {'hips': {'l': (0, 0, -.13)}, 'ball': {'r': (40, 0, 0), 's': (1.08, .9, 1.08)}, **SHUT, **HIDE}, 'in'), (.34, {'hips': {'l': (0, .06, -.04)}, 'ball': {'r': (0, 0, 0), 's': (.97, 1.03, .97)}}), (.46, {'hips': {'l': (0, .13, -.06)}, 'ball': {'r': (180, 0, 0), 's': 1}}, 'in'),
    (.57, {'ball': {'r': (420, 0, 0)}}, 'lin'), (.70, {'hips': {'l': (0, .0, -.05)}, 'ball': {'r': (720, 0, 0)}, **SHUT, **HIDE}, 'lin')])
rig.act('roll', .36, [(0, {'hips': {'l': (0, 0, -.05)}, 'ball': {'r': (0, 0, 0)}, **SHUT, **HIDE}), (.09, {'hips': {'l': (0, 0, .02)}}), (.18, {'hips': {'l': (0, 0, -.05)}}), (.27, {'hips': {'l': (0, 0, .03)}}), (.36, {'hips': {'l': (0, 0, -.05)}, 'ball': {'r': (360, 0, 0)}, **SHUT, **HIDE}, 'lin')], loop=True, soft={})
# brakes, springs open, and the world goes on turning for a while
rig.act('uncurl', 1.1, [(0, {'hips': {'l': (0, 0, -.05), 'r': (0, 0, 0)}, 'ball': {'r': (-330, 0, 0), 's': 1}, **SHUT, **HIDE, **ARMS0}), (.16, {'hips': {'l': (0, -.08, -.09)}, 'ball': {'r': (24, 0, 0), 's': (1.12, .86, 1.12)}, **SHUT, **HIDE}, 'out'),
    (.27, {'hips': {'l': (0, 0, .16)}, 'ball': {'r': (-14, 0, 0), 's': (.92, 1.1, .92)}, **SHOW, 'hood': (-16, 0, 0), 'chin': (12, 0, 0), 'face': {'l': (0, -.03, 0), 's': 1}, 'eyes': {'s': 1.25}, **arms((-20, -40, 0), (-60, 0, 50))}, 'out'),
    (.40, {'hips': {'l': (.05, 0, -.05), 'r': (0, 0, 0)}, 'ball': {'r': (10, 13, 10), 's': (1.04, .95, 1.04)}, **OPEN, **arms((10, 16, 0), (16, 0, -8))}), (.56, {'hips': {'l': (-.06, 0, -.02)}, 'ball': {'r': (-7, -16, -12), 's': 1}, 'hood': (16, 0, 0)}),
    (.72, {'hips': {'l': (.045, 0, -.03)}, 'ball': {'r': (8, 12, 10)}, 'hood': (18, 0, 0), 'face': {'l': (0, .04, -.03), 's': .97}, **arms((14, 10, 0), (22, 0, -4))}), (.86, {'hips': {'l': (-.02, 0, -.02)}, 'ball': {'r': (0, -8, -26)}, 'hood': (4, 0, 0)}), (.93, {'ball': {'r': (0, 6, 24)}}), (1.0, {'ball': {'r': (0, -3, -12)}}), (1.1, {**REST, **ARMS0, **SHOW})],
    feet={'footL': path([(0, (0, 0, 0, 0, 0, 0, 0)), (.24, (0, 0, .1, 0, 0, 0, 0)), (.33, (.05, 0, 0)), (.72, (.04, -.03, 0)), (.9, (0, 0, 0))]), 'footR': path([(0, (0, 0, 0, 0, 0, 0, 0)), (.24, (0, 0, .1, 0, 0, 0, 0)), (.33, (-.05, 0, 0)), (.56, (-.06, .02, 0)), (.64, (-.03, 0, .07)), (.72, (0, 0, 0))])})
# flinches with its whole shell
rig.act('hit', .3, [(0, {**REST, **ARMS0}), (.05, {'hips': {'l': (0, .09, -.07)}, 'ball': {'r': (-20, 8, -16), 's': (1.1, .88, 1.1)}, 'hood': (36, 0, 0), 'chin': (-22, 0, 0), 'face': {'l': (0, .08, -.02), 's': .92}, **arms((-30, -30, 0), (-50, 0, 30))}, 'snap'), (.16, {'hips': {'l': (0, .02, .02)}, 'ball': {'r': (8, -3, 5), 's': (.97, 1.04, .97)}, 'hood': (-8, 0, 0), 'chin': (0, 0, 0)}), (.3, {**REST, **ARMS0})], feet=GROUND)
rig.act('spawn', .85, [(0, {'hips': {'l': (0, .1, -1.15), 'r': (0, 0, 0)}, 'ball': {'r': (-560, 0, 0), 's': (.9, 1.1, .9)}, **SHUT, **HIDE, **ARMS0}), (.24, {'hips': {'l': (0, 0, .42)}, 'ball': {'r': (-250, 0, 0), 's': 1}}, 'out'), (.40, {'hips': {'l': (0, 0, -.06)}, 'ball': {'r': (0, 0, 0), 's': 1}, **SHUT, **HIDE}, 'in'),
    (.45, {'hips': {'l': (0, 0, -.12)}, 'ball': {'s': (1.18, .78, 1.18)}, **SHUT, **HIDE}, 'out'), (.57, {'hips': {'l': (0, 0, .20)}, 'ball': {'r': (-10, 0, 0), 's': (.92, 1.12, .92)}, **SHOW, 'hood': (-18, 0, 0), 'chin': (12, 0, 0), 'face': {'l': (0, -.03, 0), 's': 1}, 'eyes': {'s': 1.2}, **arms((-20, -40, 0), (-60, 0, 50))}, 'out'),
    (.70, {'hips': {'l': (0, 0, -.07)}, 'ball': {'r': (8, 0, 0), 's': (1.06, .93, 1.06)}, **OPEN, **ARMS0}), (.85, {**REST, **ARMS0, **SHOW})], feet={k: path([(0, (0, 0, 0, 0, 0, 0, 0)), (.55, (0, 0, .1, 0, 0, 0, 0)), (.66, (0, 0, 0)), (.85, (0, 0, 0))]) for k in ('footL', 'footR')})
rig.act('stun', 1.2, [(.1 * i, {'hips': {'l': (.05 * S(i / 12), .02 * S(i / 12, 1, .25), -.09)}, 'ball': {'r': (4 + 12 * S(i / 12, 1, .3), 17 * S(i / 12, 1, -.08), 10 * S(i / 12))}, 'hood': (22 + 5 * S(i / 12, 2), 0, 0), 'chin': (8, 0, 0), 'face': {'l': (0, .05, -.035), 's': .97}, 'eyes': {'s': (1, .55, 1), 'l': (0, 0, -.0)}, **arms((16, 14 + 8 * S(i / 12), 0), (26, 0, -4))}) for i in range(13)],
        loop=True, feet={'footL': lambda t: (.05, .02, 0, 0, 0, 10), 'footR': lambda t: (-.05, -.04, 0, 0, 0, -10)})
export('f_burrgle')

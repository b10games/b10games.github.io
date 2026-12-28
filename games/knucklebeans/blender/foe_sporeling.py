"""Sporeling (Tanglewild): a small mushroom with a big temper. Pulls its cap down and rams it into you - and then it is stuck in its own hat. -> assets/f_sporeling.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

CAP, CAP_D, CAP_L, CREAM, STEM, STEM_D, GILL, GILL_L, DARK, EYE, BLUSH = C('#b13cf5', 'satin'), C('#7e22c4', 'satin'), C('#dc8dff', 'satin'), '#fff1d8', '#ffdfb0', '#dc9f74', '#4b1766', '#7a2f9e', '#2b1140', C('#eaff6a', 'glow'), '#ff8f9e'
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, .24), (0, 0, .34)), ('body', 'hips', (0, 0, .26), (0, 0, .56)), ('cap', 'body', (0, .02, .58), (0, .02, .88)), ('tip', 'cap', (.035, .045, .91), (.055, .06, 1.12)),
         ('eyes', 'body', (0, -.22, .49), (0, -.22, .59))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('arm' + s, 'body', (.19 * x, -.02, .40), (.37 * x, -.10, .27)), ('leg%s1' % s, 'hips', (.10 * x, .01, .25), (.125 * x, -.07, .16)), ('leg%s2' % s, 'leg%s1' % s, (.125 * x, -.07, .16), (.115 * x, .02, .065)), ('foot' + s, 'leg%s2' % s, (.115 * x, .02, .065), (.12 * x, -.12, .02))]
rig = Puppet(BONES, soft={'cap': (3.4, .3, 0, 14), 'tip': (3.0, .16, 0, 40)}); m = Model('sporeling')

# the stem: a round little belly
b = loft([R((0, 0, .14), .12), R((0, -.005, .21), .215, .21), R((0, -.012, .34), .245, .235), R((0, -.008, .50), .225, .215), R((0, .0, .66), .17)], 7, STEM, stagger=True, flat=True, cap1=False)
m.add(b.paint(STEM_D, lambda c, n: c.z < .24), 'body')

# the cap: gills, a jagged light rim, a dome, and a second little cap that grew on top of it. In front it is worn high, so that the face looks out
def brim(p):
    a = math.atan2(p.x, -p.y); k = min(1, V((p.x, p.y)).length / .42); f = max(0, cos(a)) ** 2 * k; return V((p.x, p.y * (1 - .17 * f), p.z + .115 * f - .045 * max(0, -cos(a)) * k))
sh = [1, 1.05, .96, 1.03, .95, 1.06, .98, 1.04, .97, 1.02]
under = loft([R((0, .01, .640), .13), R((0, .01, .585), .465, shape=sh)], 10, GILL, flat=True, cap0=False, cap1=False)
for i, f in enumerate(under.bm.faces): f[under.lay] = kb._paint_id(GILL_L if i % 2 else GILL)
c = loft([R((0, .01, .585), .465, shape=sh), R((0, .01, .650), .495, shape=sh), R((0, .015, .795), .435, turn=5), R((0, .02, .905), .285, turn=2), R((0, .02, .955), .12)], 10, CAP, flat=True, stagger=True, cap0=False)
c.paint(CREAM, lambda c, n: c.z < .722).paint(CAP_L, lambda c, n: c.z > .925); m.add(join(under, c).map(brim), 'cap')                    # the border between the colours is the teeth of the twisted rings
top = loft([R((0, 0, -.01), .10), R((0, 0, .0), .205, shape=sh), R((0, 0, .045), .215, shape=sh), R((0, .005, .125), .165, turn=10), R((0, .01, .195), 0)], 7, CAP, flat=True, stagger=True, cap0=False)
m.add(top.paint(CREAM, lambda c, n: c.z < .085).rot(-7, 13, 0).move(.035, .045, .925), 'tip')

# the face: big angry eyes right under the brim, red cheeks, one tooth
for s, z in ((1, 1), (-1, 1.1)):
    e = tile([(-.074, -.040), (-.03, -.074), (.045, -.070), (.080, -.012), (.078, .062), (-.02, .040), (-.078, .008)], .02, .010, DARK)
    join(e, tile([(-.060, -.034), (-.024, -.060), (.036, -.057), (.064, -.010), (.060, .040), (-.016, .018), (-.062, -.008)], 0, 0, EYE).move(0, -.024, 0), tile([(-.030, -.044), (.018, -.048), (.030, -.006), (.014, .024), (-.022, .010)], 0, 0, DARK).move(0, -.028, 0))
    if s < 0: flip(e)
    m.add(e.scale(1.24 * z).rot(-14, 0, 21 * s).move(.101 * s, -.210, .508), 'eyes')
    m.add(tile([(-.030, -.012), (.022, -.020), (.034, .014), (-.018, .016)], 0, 0, BLUSH).rot(0, 0, 40 * s).move(.176 * s, -.190, .392), 'body')
m.add(tile([(-.060, -.022), (.0, .010), (.066, -.026), (.045, -.046), (-.04, -.044)], 0, 0, DARK).rot(4, 0, 0).move(0, -.252, .380), 'body')
m.add(hull([(.010, -.250, .344), (.046, -.248, .344), (.013, -.268, .344), (.042, -.266, .344), (.026, -.260, .390)], CREAM), 'body')

# a torn collar, small fists, boots
m.add(loft([R((0, -.008, .335), .215), R((0, -.008, .300), .335, zig=.034), R((0, -.008, .288), .20)], 10, CAP_L, flat=True, cap0=False, cap1=False), 'body')
m.both(loft([R((.19, -.02, .40), .046), R((.27, -.05, .345), .042), R((.335, -.085, .30), .072, turn=20), R((.385, -.115, .255), .046, turn=30)], 4, STEM, cap0=False), 'armL')
m.both(tube([(.10, .0, .26), (.125, -.06, .16), (.115, .02, .07)], [.055, .045, .045], 4, DARK, cap0=False, cap1=False), along(rig.seg('legL1', 'legL2'), .4))
m.both(drop(hull([(.045, .10, 0), (.185, .10, 0), (.06, .09, .09), (.17, .09, .09), (.025, -.09, 0), (.22, -.08, 0), (.045, -.08, .07), (.20, -.07, .07), (.12, -.185, 0), (.12, -.16, .055), (.115, -.02, .125)], CAP_D), lambda c, n: n.z < -.95), 'footL')
rig.bind(m.build(ao=.5, reach=.30))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0); BOTH = ('footL', 'footR')
def H(x=0, y=0, z=0, rx=0, ry=0, rz=0): return {'hips': {'l': (x, y, z), 'r': (rx, ry, rz)}}
def arms(up=0, fw=0, tw=0, r=None):
    a, b = (up, fw, tw), r or (up, fw, tw); return {'armL': (-a[1], -a[0], -a[2]), 'armR': (-b[1], b[0], b[2])}
CAP0 = {'cap': {'r': T, 'l': T, 's': 1}, 'tip': {'r': T, 's': 1}}; REST = {**H(), 'body': {'r': T, 's': 1}, **CAP0, 'eyes': {'s': 1, 'l': T}, **arms()}
def cap(rx=0, z=0, wide=1, high=1, ry=0, rz=0): return {'cap': {'r': (rx, ry, rz), 'l': (0, 0, z), 's': (wide, high, wide)}}
STAND = {k: still for k in BOTH}

# cannot stand still: stamps twice, looks who is watching, pulls its cap straight
rig.act('idle', 1.8, [(0, REST), (.18, {**H(0, 0, -.03, 4), 'body': {'r': T, 's': (1.05, .94, 1.05)}, **arms(-10, 10)}), (.30, {**H(.02, 0, .015, -3, 5), 'body': {'s': 1}}), (.42, {**H(0, 0, -.025, 5), **arms(20, 0)}, 'in'), (.54, H(.02, 0, .015, -3, 5)), (.66, {**H(0, 0, -.025, 5)}, 'in'), (.78, {**H(0, 0, 0), 'body': {'r': (0, 0, 0)}}),
    (.92, {'body': {'r': (-3, 8, 26)}, **arms(-6, 0)}, 'back'), (1.12, {'body': {'r': (-3, 8, 28)}, 'eyes': {'s': 1}}), (1.17, {'eyes': {'s': (1, 1, .12)}}), (1.23, {'eyes': {'s': 1}}), (1.32, {'body': {'r': (-3, -8, -26)}}, 'back'), (1.56, {'body': {'r': (-3, -8, -28)}, **cap(0, .0)}), (1.8, {})],
    loop=True, feet={'footL': still, 'footR': path([(0, T), (.22, T), (.31, (0, -.03, .09, 14)), (.41, T, 'in'), (.46, T), (.55, (0, -.03, .09, 14)), (.65, T, 'in'), (1.8, T)])})
# long hops: the cap opens like an umbrella on the way down. 2.6 m per cycle at 4.6 m/s
D = .56; hop = lambda d: [(0, (0, -.13, .02, -10)), (.05 + d, (0, -.09, 0)), (.20 + d, (0, .13, .0, 26)), (.30 + d, (0, .15, .10, 58)), (.52 + d, (.01, .03, .13, 46)), (.74, (.02, -.10, .10, 4)), (.90, (0, -.15, .06, -16))]
rig.act('move', D, [(0, {**REST, **H(0, 0, -.01, 10), **cap(-8, .0, 1.12, .86), **arms(46, 0)}), (.05, {**H(0, .01, -.085, 14), 'body': {'r': (6, 0, 0), 's': (1.12, .82, 1.12)}, **cap(6, -.02, 1.08, .86), **arms(4, -20)}), (.13, {**H(0, -.02, .06, 6), 'body': {'r': (-6, 0, 0), 's': (.93, 1.12, .93)}, **cap(10, -.03, .88, 1.16), **arms(-24, -50)}),
    (.25, {**H(0, 0, .30, 4), 'body': {'r': (0, 0, 0), 's': (.97, 1.04, .97)}, **cap(2, .0, .92, 1.08), **arms(20, -10)}), (.36, {**H(0, 0, .33, 10), 'body': {'s': 1}, **cap(-10, .035, 1.16, .84), **arms(66, 0)}), (.48, {**H(0, 0, .16, 13), **cap(-13, .035, 1.20, .80), **arms(74, 10)})], loop=True, feet={'footL': wave(hop(.0), D), 'footR': wave(hop(.03), D, flip=True)})

# scrapes with one foot, pulls the cap down with both hands, rams (the game moves it from .46 to .60). Then it is stuck in its hat - until it goes pop at 1.08
G = lambda t: t if t < .3 else t + .06
rig.act('butt', 1.42, [(G(t), *k) for t, *k in [(0, REST), (.10, {**H(0, .02, -.02, -4), **arms(30, 30)}), (.22, {**H(0, .06, -.05, -12), 'body': {'r': (-10, 0, 0), 's': (1.05, .94, 1.05)}, **cap(-6, .02), **arms(112, 40, 0)}, 'out'), (.30, {**H(0, .10, -.08, -10), 'body': {'r': (-8, 0, 0), 's': (1.1, .88, 1.1)}, **cap(14, -.06, 1.04, .94), **arms(96, 46), 'eyes': {'s': (1, 1, .55)}}), (.40, {**H(0, .13, -.10, -14), 'body': {'r': (-12, 0, 0), 's': (1.14, .84, 1.14)}, **cap(18, -.07, 1.04, .94)}),
    (.45, {**H(0, -.02, .05, 52), 'body': {'r': (20, 0, 0), 's': (.92, 1.12, .92)}, **cap(16, -.05, .92, 1.10), **arms(-10, -70)}, 'snap'), (.54, {**H(0, -.05, .02, 66), 'body': {'r': (16, 0, 0), 's': (1.0, 1.0, 1.0)}, **cap(6, -.12, 1.22, .62), **arms(-20, -80)}, 'in'),
    (.64, {**H(0, .06, -.04, -8), 'body': {'r': (-8, 0, 0), 's': (1.05, .94, 1.05)}, **cap(6, -.23, 1.08, .92), **arms(70, 0), 'eyes': {'s': 1}}, 'out'), (.72, {**H(.03, .04, -.02, 2, 8), 'body': {'r': (2, 6, 10), 's': 1}, **arms(118, 26, 0)}), (.80, {**H(-.03, .04, -.04, 0, -8), 'body': {'r': (6, -7, -12)}, **cap(6, -.20, 1.04, .98)}), (.88, {**H(.03, .04, -.03, 0, 8), 'body': {'r': (4, 7, 12)}, **cap(8, -.23, 1.08, .92)}), (.96, {**H(0, .04, -.09, 4), 'body': {'r': (10, 0, 0), 's': (1.12, .84, 1.12)}, **cap(8, -.24, 1.10, .90), **arms(100, 40)}),
    (1.02, {**H(0, .02, .07, -8), 'body': {'r': (-12, 0, 0), 's': (.92, 1.12, .92)}, **cap(-14, .12, .90, 1.16), **arms(150, 10)}, 'snap'), (1.13, {**H(0, 0, -.03, 3), 'body': {'r': (4, 0, 0), 's': (1.05, .95, 1.05)}, **cap(5, -.02, 1.06, .92), **arms(30, 10)}), (1.36, REST)]],
    feet={k: path([(G(t), *q) for t, *q in l]) for k, l in (('footL', [(0, T), (.40, T), (.45, (0, .14, .05, 40)), (.54, (0, .16, .06, 50)), (.62, (.02, .02, .03)), (.68, (.02, .02, 0)), (.98, (.02, .02, 0)), (1.03, (.02, .0, .07, 16)), (1.11, (0, 0, 0)), (1.36, T)]),
        ('footR', [(0, T), (.08, (0, -.07, .05)), (.16, (0, .10, 0)), (.21, (0, -.05, .05)), (.30, (0, .11, 0)), (.41, (0, .10, 0)), (.46, (0, .16, .04, 44)), (.54, (0, .18, .04, 50)), (.63, (-.02, -.02, .03)), (.69, (-.02, .0, 0)), (.98, (-.02, .0, 0)), (1.03, (-.02, .0, .07, 16)), (1.11, (0, 0, 0)), (1.36, T)]))})

rig.act('hit', .3, [(0, REST), (.045, {**H(0, .08, -.05, -14), 'body': {'r': (-14, -8, 16), 's': (1.14, .82, 1.14)}, **cap(-16, .05, 1.12, .82), **arms(80, -10), 'eyes': {'s': (1, 1, .3)}}, 'snap'), (.15, {**H(0, .02, .02, 5), 'body': {'r': (6, 3, -6), 's': (.95, 1.06, .95)}, **cap(8, -.02, .95, 1.06), 'eyes': {'s': 1}}), (.3, REST)], feet={'footL': path([(0, T), (.06, (.02, .02, 0, -8)), (.3, T)]), 'footR': path([(0, T), (.05, (-.02, .04, .05, 10)), (.16, (-.01, .02, 0)), (.3, T)])})
# first there is just a mushroom. Then it opens its eyes and pulls its feet out of the ground
rig.act('spawn', .85, [(0, {**H(0, 0, -1.30), 'body': {'r': T, 's': 1}, **cap(0, -.10, .55, 1.1), **arms(-20, 0), 'eyes': {'s': (1, 1, .08)}}), (.20, {**H(0, 0, -.50), **cap(0, -.12, .8, 1.15)}, 'out'), (.30, {**cap(0, -.12, 1.16, .84)}, 'back'), (.42, {**H(0, 0, -.52), **cap(0, -.12, 1.08, .94)}), (.47, {**H(0, 0, -.60)}), (.58, {**H(0, 0, .22, -6), 'body': {'r': (-6, 0, 0), 's': (.92, 1.12, .92)}, **cap(-10, .06, .96, 1.08), **arms(120, 0), 'eyes': {'s': (1, 1, 1.25)}}, 'out'),
    (.69, {**H(0, 0, -.06, 6), 'body': {'r': (6, 0, 0), 's': (1.12, .84, 1.12)}, **cap(6, -.03, 1.14, .84), **arms(10, 0), 'eyes': {'s': 1}}, 'in'), (.85, REST)], feet={k: path([(0, (0, 0, -1.30)), (.47, (0, 0, -.60)), (.58, (0, .02, .22, 40)), (.67, T), (.85, T)]) for k in BOTH})
# the hat goes round and round on its head
rig.act('stun', 1.2, [(1.2 * i / 12, {**H(.05 * S(u), .02 * S(u, 1, .25), -.04 - .015 * S(u, 2), 4 * S(u, 1, .3), 6 * S(u, 1, .05)), 'body': {'r': (8 + 8 * S(u, 1, .25), 10 * S(u), 0), 's': 1}, 'cap': {'r': (0, 0, 360 * u), 'l': (0, 0, .05 + .012 * S(u, 2)), 's': (1.05, .95, 1.05), 'e': 'lin'}, 'eyes': {'s': (1, 1, .45), 'l': (.012 * S(u, 2), 0, .01 * S(u, 2, .25))}, **arms(10 + 12 * S(u), 20, 0, (10 - 12 * S(u), 20, 0))}) for i in range(13) for u in (i / 12,)], loop=True, soft={'tip': (3.0, .16, 0, 40)}, feet={'footL': lambda t: (.05, .01, 0, 0, 0, -18), 'footR': lambda t: (-.05, -.03, 0, 0, 0, 18)})
export('f_sporeling')

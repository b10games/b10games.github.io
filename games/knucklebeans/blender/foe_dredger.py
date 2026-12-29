"""Dredger (The Drowned Court): an old diving suit in a court collar. Nobody is in it, but there is light. Drags an anchor on a chain: swings it wide, brings it down, throws it and pulls you in. -> assets/f_dredger.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

SUIT, SUIT_L, SUIT_D, BRASS, BRASS_L, BRASS_D, RUFF, RUFF_D, NAVY, NAVY_L, IRON, STEEL_, GHOST, GLASS, TEAL, LEAD, KELP, CORAL = '#b8442c', '#dd6c3e', '#742434', C('#e8a22c', 'metal'), C('#ffd05a', 'metal'), '#8f5426', '#fff3da', '#d9bfa8', '#2a2c5c', '#454a8a', C('#46558a', 'metal'), C('#b9cdf0', 'metal'), C('#a6ffc4', 'hot'), '#123238', '#2fa6a0', '#3a4066', '#b4e63a', '#ff6f9c'
CH, HX, HZ = .92, -.84, .80                                            # length of the chain; where the right hand holds it
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, 1.0), (0, 0, 1.3)), ('chest', 'hips', (0, 0, 1.34), (0, 0, 1.8)), ('head', 'chest', (0, .02, 1.92), (0, .02, 2.5)), ('face', 'head', (0, -.44, 2.27), (0, -.44, 2.45)),
         ('hose1', 'head', (.12, .38, 2.36), (.17, .66, 2.62)), ('hose2', 'hose1', (.17, .66, 2.62), (.30, .60, 3.02))]
for s, x in (('L', 1), ('R', -1)): BONES += [('leg%s1' % s, 'hips', (.27 * x, 0, 1.02), (.30 * x, -.04, .66)), ('leg%s2' % s, 'leg%s1' % s, (.30 * x, -.04, .66), (.31 * x, .03, .30)), ('foot%s' % s, 'leg%s2' % s, (.31 * x, .03, .30), (.31 * x, -.22, .10)),
    ('arm%s1' % s, 'chest', (.60 * x, .02, 1.66), (.78 * x, .06, 1.28)), ('arm%s2' % s, 'arm%s1' % s, (.78 * x, .06, 1.28), (.84 * x, .0, .96)), ('hand%s' % s, 'arm%s2' % s, (.84 * x, .0, .96), (.84 * x, -.02, .74))]
BONES += [('link', 'handR', (HX, 0, HZ), (HX, CH, HZ)), ('anchor', 'link', (HX, CH, HZ), (HX, CH + 1.2, HZ)), ('cast', 'root', (0, -1.0, .2), (0, -2.2, .2))] + [('ch%d' % i, 'root', (0, -1.0 - i, 1), (0, -2.0 - i, 1)) for i in range(5)]
rig = Puppet(BONES, soft={'hose1': (1.7, .22, 0, 34), 'hose2': (1.3, .2, 0, 46)}); m = Model('dredger')

# boots of lead, baggy trousers
bt = drop(hull([(-.19, -.42, 0), (.19, -.42, 0), (-.20, .20, 0), (.20, .20, 0), (-.20, -.44, .11), (.20, -.44, .11), (-.21, .22, .11), (.21, .22, .11)], LEAD), lambda c, n: n.z < -.9)
join(bt, drop(hull([(-.17, -.20, .11), (.17, -.20, .11), (-.17, .18, .11), (.17, .18, .11), (-.15, -.14, .34), (.15, -.14, .34), (-.15, .17, .38), (.15, .17, .38)], NAVY), lambda c, n: abs(n.z) > .9), drop(hull([(-.18, -.41, .11), (.18, -.41, .11), (-.175, -.14, .11), (.175, -.14, .11), (-.12, -.36, .25), (.12, -.36, .25), (-.14, -.15, .31), (.14, -.15, .31)], BRASS), lambda c, n: n.z < -.9))
m.both(bt.rot(0, 0, 7).move(.31, 0, 0), 'footL')
lg = loft([R((.25, 0, 1.12), .20, .22), R((.28, -.02, .84), .245, .25), R((.30, -.04, .64), .215, .22, col=SUIT_D), R((.31, 0, .46), .25, .25), R((.31, .02, .32), .20, .20)], 8, SUIT, stagger=True, flat=True, cap0=False, cap1=False)
m.both(lg, along(rig.seg('legL1', 'legL2'), .5))

# the suit: a sack with a belt of lead, mended more than once
b = loft([R((0, .02, .88), .40, .34, col=SUIT_D), R((0, 0, 1.08), .52, .44, col=SUIT, zig=.03), R((0, -.03, 1.34), .575, .50), R((0, 0, 1.58), .60, .46), R((0, .03, 1.78), .50, .38)], 10, SUIT, stagger=True, flat=True, cap0=False, jit=.012)
b.patch((.26, -.52, 1.40), (.45, -.9, .05), [(-.15, .13), (-.02, .10), (.13, .15), (.16, .0), (.12, -.14), (-.05, -.10), (-.17, -.13), (-.13, .0)], TEAL, depth=.3); b.patch((-.30, .44, 1.32), (-.5, .85, 0), [(-.13, .12), (.10, .14), (.14, -.02), (.05, -.13), (-.14, -.10)], RUFF_D, depth=.3)
m.add(clean(b), lambda p: {'hips': 1} if p.z < 1.18 else {'hips': .5, 'chest': .5} if p.z < 1.45 else {'chest': 1})
bl = loft([R((0, 0, 1.06), .555, .475), R((0, -.005, 1.20), .575, .49)], 10, NAVY, stagger=True, flat=True, cap0=False, cap1=False); m.add(bl, 'hips')
for x, y, w, h, a in ((.0, -.50, .15, .17, 0), (.33, -.42, .11, .24, 38), (-.35, -.41, .11, .24, -40)): m.add(drop(hull([(-w, 0, -h / 2), (w, 0, -h / 2), (-w, 0, h / 2), (w, 0, h / 2), (-w * .8, -.09, -h * .38), (w * .8, -.09, -h * .38), (-w * .8, -.09, h * .38), (w * .8, -.09, h * .38)], BRASS if not a else LEAD), lambda c, n: n.y > .9).rot(0, 0, a).move(x, y + .02, 1.12), 'hips')

# a collar plate of brass and over it the ruff of the court
m.add(loft([R((0, .02, 1.66), .56, .45), R((0, .02, 1.80), .50, .40, col=BRASS_L), R((0, .02, 1.94), .30, .29)], 9, BRASS_D, stagger=True, flat=True, cap0=False, cap1=False), 'chest')
for up in (1, 0):
    r = loft([R((0, .02, 1.95 - .03 * (1 - up)), .33, .32), R((0, .0, 1.94), .70, .64, zig=.085)], 18, RUFF if up else RUFF_D, flat=True, cap0=False, cap1=False); r.bm.normal_update()
    for f in r.bm.faces:
        if (f.normal.z > 0) != bool(up): f.normal_flip()
    m.add(r, 'chest')

# the helmet, a window with a frame, and in it nobody at all
h = loft([R((0, .02, 1.94), .31, .30, col=BRASS_D), R((0, .02, 2.04), .43, .42, col=BRASS), R((0, .02, 2.28), .49, .475), R((0, .02, 2.50), .40, .39, col=BRASS_L), R((0, .03, 2.66), .20, .20)], 9, BRASS, stagger=True, flat=True, cap0=False); m.add(h, 'head')
hexo = lambda r, k=1: [(r * k * sin(rad(a)), r * cos(rad(a))) for a in (30, 90, 150, 210, 270, 330)]
fr = tile(hexo(.335, 1.06), .13, .055, GLASS, BRASS_L); m.add(fr.rot(-3, 0, 0).move(0, -.385, 2.28), 'head')
m.add(join(tile([(.035, .015), (.19, .10), (.175, -.02), (.09, -.065)], 0, 0, GHOST), tile([(-.035, .025), (-.18, .13), (-.20, .0), (-.08, -.055)], 0, 0, GHOST), tile([(-.17, -.105), (-.10, -.135), (-.055, -.10), (.0, -.14), (.05, -.10), (.10, -.14), (.165, -.095), (.12, -.185), (.0, -.225), (-.11, -.19)], 0, 0, GHOST)).rot(-3, 0, 0).move(0, -.522, 2.295), 'face')
for s in (1, -1): m.add(tile(hexo(.17), .06, .03, GHOST, BRASS_L).rot(0, 0, 90 * s).move(.42 * s, .06, 2.30), 'head')
m.add(hull([(-.05, -.10, 2.62), (.05, -.10, 2.62), (-.05, .22, 2.56), (.05, .22, 2.56), (-.03, -.02, 2.84), (.03, -.02, 2.84), (-.03, .30, 2.76), (.03, .30, 2.76)], NAVY), 'head')
ho = loft([R((.10, .36, 2.30), .085), R((.15, .56, 2.48), .075), R((.17, .68, 2.66), .08, col=NAVY_L), R((.20, .68, 2.84), .07, col=NAVY), R((.28, .61, 3.02), .085, zig=.035)], 6, NAVY, cap0=False); m.add(ho, along(rig.seg('hose1', 'hose2'), .4))

# a right arm with a grip, a left one with nothing in it
ar = lambda s, k: loft([R((.55 * s, .02, 1.72), .17 * k), R((.68 * s, .04, 1.56), .215 * k, .22, col=SUIT), R((.78 * s, .06, 1.28), .175 * k, .19, col=SUIT_D), R((.83 * s, .02, 1.10), .20 * k, .20), R((.84 * s, .0, .97), .15 * k, .17)], 8, SUIT_L, stagger=True, cap0=False)
m.add(ar(-1, 1), along(rig.seg('armR1', 'armR2'), .4)); m.add(ar(1, .84), along(rig.seg('armL1', 'armL2'), .4))
m.add(loft([R((-.84, 0, 1.05), .185, .19), R((-.84, 0, .95), .215, .22), R((-.84, 0, .90), .16, .17)], 7, BRASS, flat=True, stagger=True, cap0=False, cap1=False), 'armR2')
m.add(hull([(-.95, -.10, .94), (-.73, -.10, .94), (-.95, .11, .94), (-.73, .11, .94), (-.99, -.14, .80), (-.70, -.15, .80), (-.98, .13, .80), (-.71, .13, .80), (-.95, -.09, .67), (-.74, -.10, .67), (-.94, .08, .67), (-.75, .08, .67)], NAVY).paint(NAVY_L, lambda c, n: n.y < -.6), 'handR'); m.add(hull([(-.74, -.08, .90), (-.72, .02, .90), (-.66, -.16, .84), (-.60, -.12, .76), (-.70, -.19, .72), (-.74, -.10, .72)], NAVY_L), 'handR')
m.add(plate([(-.12, .0), (.12, .0), (.13, -.16), (.23, -.24), (.20, -.31), (.09, -.25), (.10, -.42), (.045, -.44), (.03, -.28), (-.005, -.47), (-.06, -.46), (-.055, -.28), (-.11, -.41), (-.155, -.38), (-.13, -.18)], .10, .025, NAVY_L, NAVY).rot(0, 0, -68).move(.84, 0, .99), 'handL')

# what grows on you when you stand still for a hundred years
for t, r in (((.74, .10, 2.06), .07), ((.93, .02, 1.98), .06), ((.62, .26, 1.98), .05)): m.add(spike((.62, .06, 1.72), t, r, 4, segs=2, col=CORAL, tipcol='#ffd3dc', at=.6), 'armL1')
m.add(plate([(-.06, 0), (.07, .02), (.12, -.22), (.03, -.40), (.11, -.62), (.0, -.80), (-.05, -.56), (-.12, -.38), (-.03, -.20)], .04, .01, KELP).rot(16, 0, -30).move(-.36, -.46, 1.80), 'chest')

# the anchor and its chain; both also lie in front of it, for the throw
def link(y, x=0, z=0, l=.25, w=.075, roll=0, col=STEEL_): return hull([(0, 0, 0), (w, l * .5, .0), (-w, l * .5, .0), (0, l * .5, w * .42), (0, l * .5, -w * .42), (0, l, 0)], col).rot(0, roll, 0).move(x, y, z)
def anchor():
    half = [(0, 1.34), (.25, 1.25), (.47, 1.06), (.56, .92), (.76, .86), (.62, .48), (.33, .80), (.42, .87), (.34, .97), (.18, 1.06), (.06, 1.08)]; o = half + [(-x, y) for x, y in half[:0:-1]]
    a = plate(o, .17, .05, IRON, STEEL_).rot(-90, 0, 0); join(a, hull([(x, y, z) for x in (-.075, .075) for y in (.0, 1.14) for z in (-.075, .075)], IRON), hull([(x, y, z) for x in (-.36, .36) for y in (.14, .28) for z in (-.06, .06)] + [(x, .21, z) for x in (-.40, .40) for z in (-.09, .09)], '#8a5a3a')); return clean(a)
for i in range(4): m.add(link(CH * i / 4, HX, HZ, roll=90 * (i % 2), col=STEEL_ if i % 2 else BRASS), 'link')
m.add(anchor().move(HX, CH, HZ), 'anchor'); m.add(anchor().rot(0, 0, 180).move(0, -1.0, .2), 'cast')
for i in range(5):
    for j in range(4): m.add(link(0, 0, 0, .27, .085, 90 * (j % 2), STEEL_ if j % 2 else BRASS).rot(0, 0, 180).move(0, -1.0 - i - j * .25, 1), 'ch%d' % i)
rig.bind(m.build(ao=.58, reach=.5))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0); eu = lambda r: Euler([rad(a) for a in r], 'XYZ').to_quaternion(); OFF = 1e-3
def tow(drag=lambda t: 1, sway=lambda t: 0):
    """the chain and the anchor are keyed in degrees of the WORLD (0 = straight back, z 180 = straight ahead, x 90 = up); drag(t) = 1: they lie on the ground behind it"""
    M, W = {}, {}
    def f(t, b, r, l, s):
        k = round(t * 30); p = rig.parent[b]; mp = M.get((p, k), Matrix.Identity(4))
        if b in ('link', 'anchor'):
            q, w = eu(r), drag(t)
            if w > 0: g = eu((-math.degrees(math.asin(max(-.98, min(.98, ((mp @ rig.head['link']).z - .15) / CH)))), 0, sway(t))) if b == 'link' else eu((0, 0, sway(t) * 1.8)); q = q.slerp(g, w)
            W[b, k] = q; r = (mp.to_quaternion() if b == 'link' else W['link', k]).inverted() @ q
        M[b, k] = rig.matrix(b, (r, l, s), mp); return r, l, s
    return f
HIDE = {'cast': {'s': OFF}, **{'ch%d' % i: {'s': OFF} for i in range(5)}}; HELD = {'link': {'r': T, 's': 1}, 'anchor': {'r': T, 's': 1}}
def body(z=0, rx=0, ry=0, rz=0, y=0, x=0, c=T, h=T): return {'hips': {'l': (x, y, z), 'r': (rx, ry, rz)}, 'chest': c, 'head': h}
def arm(a=T, e=-14, w=0): return {'armR1': a, 'armR2': (e, 0, 0), 'handR': (w, 0, 0)}
def limp(a=(-4, -7, 0), e=-6, w=0): return {'armL1': a, 'armL2': (e, 0, 0), 'handL': (w, 0, 0)}
def light(s=1, y=0): return {'face': {'s': s, 'l': (0, 0, y)}}
REST = {**HIDE, **HELD, **body(-.02, 0, 0, 0, 0, 0, (9, 0, 0), (-3, 0, 0)), **arm((4, 7, 0)), **limp(), **light()}
PLANT = {'footL': still, 'footR': still}; SOFTL = {**rig.soft, 'armL1': (1.3, .25, 0, 40), 'armL2': (1.5, .2, 0, 60), 'handL': (1.9, .2, 0, 70)}
D = 3.2
rig.act('idle', D, [(0, REST), (.8, {**body(.01, 0, 1.5, 0, 0, .02, (6, 0, 3), (-4, 0, 16)), **light((1.05, 1.05, 1))}), (1.2, light((1, .9, 1))), (1.6, {**body(-.02, 0, 0, 0, 0, 0, (9, 0, 0), (-2, 0, 14))}), (1.72, light(1)), (1.78, light((1, .1, 1))), (1.86, light(1)), (2.4, {**body(.01, 0, -1.5, 0, 0, -.02, (6, 0, -3), (-4, 0, -18)), **arm((8, 9, 0))})], loop=True, feet=PLANT, soft=SOFTL, add=tow())
D = 1.36
rig.act('move', D, [(0, {**REST, **body(-.07, 5, 5, 5, 0, .05, (10, -3, -9), (-6, -4, 4)), **arm((16, 8, 0), -8)}), (D * .25, {'hips': {'l': (.02, 0, .04), 'r': (3, 0, 0)}}), (D * .5, {**body(-.07, 5, -5, -5, 0, -.05, (10, 3, 9), (-6, 4, -4)), **arm((2, 8, 0), -16)}), (D * .75, {'hips': {'l': (-.02, 0, .04), 'r': (3, 0, 0)}})], loop=True, feet={'footL': stride(1.7, D, .64, .17, 0), 'footR': stride(1.7, D, .64, .17, .5)}, soft=SOFTL, add=tow(sway=lambda t: 9 * S(t / D, 1, .1)))

# swing: all the way out to its right (- .95), round at the height of a bean (.98 - 1.36), and the anchor pulls it on
W = lambda x=0, z=0, a=None: {'link': (x, 0, z), 'anchor': (x if a is None else a[0], 0, z if a is None else a[1])}
rig.act('swing', 2.8, [(0, REST), (.30, {**body(-.06, 0, -5, -26, .04, -.06, (8, -4, -26), (0, 0, 34)), **arm((20, 34, 0), -10)}), (.42, W(-8, 34)), (.70, {**body(-.10, 2, -7, -34, .08, -.10, (6, -6, -40), (0, 0, 58)), **arm((-64, 40, 0), -8), **W(4, 62, (2, 56)), **light((1.2, 1.25, 1))}, 'out'), (.94, {**body(-.12, 3, -8, -38, .10, -.12, (6, -8, -46), (0, 0, 62)), **arm((-70, 34, 0), -4), **W(6, 66, (4, 54))}),
    (1.04, {**body(-.10, 6, 0, -14, -.04, -.04, (12, 0, -16), (0, 0, 24)), **arm((-84, 14, 0), 0), **W(0, 112, (0, 92))}, 'in'), (1.14, {**body(-.08, 8, 4, 8, -.10, .02, (14, 2, 6), (0, 0, 4)), **W(0, 176, (0, 168))}, 'lin'), (1.24, {**body(-.08, 6, 7, 24, -.08, .08, (10, 6, 30), (0, 0, -18)), **arm((-80, -6, 0), 0), **W(0, 236, (0, 240))}, 'lin'), (1.36, {**body(-.08, 2, 9, 36, -.02, .12, (6, 9, 46), (0, 0, -40)), **arm((-74, -22, 0), -8), **W(-2, 286, (-4, 300))}, 'out'),
    (1.62, {**body(-.10, 4, 10, 42, .02, .14, (12, 9, 50), (6, 0, -30)), **arm((-50, -26, 0), -20), **W(-36, 318, (-6, 334)), **light(.9)}), (1.95, {**body(-.12, 8, 6, 30, .02, .10, (16, 4, 30), (8, 0, -14)), **arm((-10, -8, 0), -20), **W(-40, 346, (0, 352))}), (2.35, {**body(-.05, 2, 0, 8, 0, .02, (10, 0, 6), T), **arm((10, 8, 0), -12), **W(-40, 360, (0, 360)), **light(1)}), (2.8, {**REST, **W(-40, 360, (0, 360))})], feet=PLANT, soft=SOFTL, add=tow(lambda t: 1 - smooth(t / .34) + smooth((t - 1.75) / .5)))
# slam: over the head (- .95) and down in front at 1.05; one fluke digs in, two pulls (1.55, 1.95), out at 2.2
UPP = {**body(.04, -8, 0, 0, .12, 0, (-14, 0, 0), (10, 0, 0)), **arm((-196, 10, 0), -20), **W(58, 0, (40, 0))}; DOWN = {**body(-.20, 14, 0, 0, -.14, 0, (32, 0, -6), (-22, 0, 0)), **arm((-88, 4, 0), 0), **W(212, 0, (180, 0))}
rig.act('slam', 2.9, [(0, REST), (.34, {**body(-.16, 6, 0, 0, .06, 0, (16, 0, -10), (-10, 0, 0)), **arm((-20, 14, 0), -30), **W(-30, 0, (-10, 0))}), (.72, {**UPP, **light((1.2, 1.25, 1))}, 'out'), (.93, {**UPP, **body(.05, -10, 0, 0, .14, 0, (-17, 0, 0), (12, 0, 0)), **W(66, 0, (44, 0))}), (1.0, {**body(-.05, 4, 0, 0, -.04, 0, (10, 0, 0), (0, 0, 0)), **arm((-130, 6, 0), -4), **W(140, 0, (110, 0))}, 'in'), (1.05, DOWN, 'lin'), (1.16, {**DOWN, **body(-.23, 16, 0, 0, -.16, 0, (35, 0, -6), (-20, 0, 0))}, 'out'),
    *[(a + 1.34, {**body(-.14, 2, 0, 0, .08, 0, (16, 0, -4), (-16, 0, 0)), **arm((-80, 4, 0), -6), **W(206, 0, (180, 0))}) for a in (0, .40)], *[(a + 1.55, {**body(-.18, -12, 0, 0, .20, 0, (4, 0, -8), (4, 0, 0)), **arm((-74, 4, 0), 0), **W(202, 0, (183, 0))}, 'out') for a in (0, .40)], (2.18, {**body(-.05, -10, -6, -20, .14, -.05, (-4, -4, -20), (0, 0, 16)), **arm((-60, 34, 0), -10), 'link': {'r': (174, 0, 0)}, 'anchor': {'r': (170, 0, 0)}}, 'snap'),
    (2.19, W(-6, 180, (-10, 180)), 'hold'), (2.45, {**body(-.06, 0, -4, -16, .04, -.03, (8, -3, -16), (0, 0, 14)), **arm((-10, 30, 0), -14), **W(-24, 80, (-8, 70))}), (2.9, {**REST, **W(-40, 0, (0, 0))})], feet=PLANT, soft=SOFTL, add=tow(lambda t: 1 - smooth(t / .3) + smooth((t - 2.45) / .4)))
# haul: whirls it over its head (- .92), lets go; the anchor lands 8.3 m away at 1.14, comes back 1.5 - 2.35
OUT = 7.0; whirl = [(.36 + .56 * i / 8, W(8, 40 + 860 * (i / 8) ** 1.25)) for i in range(9)]; TH = 2.0                                       # (z: 900 = straight ahead after two turns and a half)
def thrown(d, z=.05, tz=0, rx=0): return {'cast': {'l': (0, -d, z), 'r': (rx, 0, tz), 's': 1}, **{'ch%d' % i: {'l': (0, .30 - i - (d + 1.0 - .7) * (i / 5) + i * 0, -.02 - (.80 - z) * ((i + .5) / 5) ** 1.4), 'r': (4 + 5 * i * min(1, d / 5), 0, 0), 's': (1, max(.05, (d + .3) / 5), 1)} for i in range(5)}}
def chain(d, z=.05, tz=0, rx=0):
    p = thrown(d, z, tz, rx); y0, y1 = -.86, -1.0 - d
    for i in range(5): a = y0 + (y1 - y0) * i / 5; p['ch%d' % i]['l'] = (0, a + 1.0 + i, p['ch%d' % i]['l'][2]); p['ch%d' % i]['s'] = (1, max(.02, (y0 - y1) / 5 / 1.02), 1)
    return p
GONE = {'link': {'s': OFF}, 'anchor': {'s': OFF}}
rig.act('haul', 3.4, [(0, REST), (.36, {**body(-.08, 0, 0, -14, .06, 0, (0, 0, -20), (0, 0, 20)), **arm((-150, 24, 0), -10), **light((1.2, 1.25, 1))}), *whirl, (.60, {**body(.02, -4, 3, -6, .05, 0, (-8, 0, -6), (4, 0, 6)), **arm((-176, 10, 0), -6)}), (.84, {**body(.0, -8, -3, -18, .12, 0, (-12, 0, -24), (6, 0, 34)), **arm((-184, 16, 0), -10)}), (.94, {**body(-.12, 12, 0, 8, -.16, 0, (22, 0, 14), (-14, 0, -14)), **arm((-92, 4, 0), 0)}, 'in'),
    (.93, {**GONE, **chain(.4, .75)}, 'hold'), (1.12, chain(OUT, .10, 0), 'lin'), (1.20, chain(OUT + .15, .02, 14), 'out'), (1.10, body(-.16, 14, 0, 12, -.18, 0, (26, 0, 18), (-20, 0, -18))), (1.44, {**chain(OUT, .02, 10), **body(-.12, 6, 0, 6, -.10, 0, (18, 0, 8), (-14, 0, -8)), **arm((-86, 4, 0), -4)}),
    *[(1.62 + .24 * i, {**chain(OUT * (1 - (i + 1) / 4) + .1, .03 + .04 * (i % 2), -8 if i % 2 else 8), **body(-.10, -10, 0, -16, .14, 0, (0, 0, -22), (0, 0, 20)), **arm((-40, 20, 0), -50)}, 'out') for i in range(3)], *[(1.52 + .24 * i, {**body(-.12, 4, 0, 6, -.06, 0, (14, 0, 6), (-8, 0, -4)), **arm((-84, 4, 0), -4)}) for i in range(1, 3)],
    (2.34, chain(.0, .3, 0), 'in'), (2.35, {**HIDE, 'link': {'s': 1, 'r': (-30, 0, 180)}, 'anchor': {'s': 1, 'r': (0, 0, 180)}}, 'hold'), (2.36, {**body(-.06, -6, -4, -10, .06, 0, (0, 0, -14), (0, 0, 12)), **arm((-40, 24, 0), -30)}), (2.75, {**body(-.05, 0, -3, -10, .02, 0, (8, 0, -10), (0, 0, 10)), **arm((0, 26, 0), -16), **W(-30, 70, (-4, 60)), **light(1)}), (3.4, {**REST, **W(-40, 0, (0, 0))})], feet=PLANT, soft=SOFTL, add=tow(lambda t: 1 - smooth(t / .3) + smooth((t - 2.7) / .5)))
rig.act('hit', .32, [(0, REST), (.06, {**body(-.05, -12, 4, 6, .12, 0, (-10, 0, 8), (-14, 0, -10)), **arm((-24, 16, 0), -30), **limp((-40, -20, 0), -30), **light((1.3, 1.4, 1))}, 'snap'), (.18, {**body(-.03, 3, -1, -2, -.02, 0, (12, 0, -2), (6, 0, 3)), **light((1, .7, 1))}), (.32, REST)], feet=PLANT, add=tow())
# an empty suit lies on the ground; then the light goes on
rig.act('spawn', 1.45, [(0, {**REST, 'root': {'s': (1.18, .05, 1.18)}, **light(OFF), 'head': (30, 0, 0)}), (.30, {**light(OFF), 'root': {'s': (1.20, .07, 1.20)}}), (.36, light((1.2, .3, 1))), (.44, light(OFF)), (.52, {**light((1.3, 1.4, 1)), 'root': {'s': (1.22, .06, 1.22)}}), (.80, {'root': {'s': (.86, 1.20, .86)}, **body(.12, 0, 0, 0, 0, 0, (-10, 0, 0), (-16, 0, 0)), **arm((-50, 60, 0), -40), **limp((-60, -70, 0), -30), **light((1.4, 1.5, 1))}, 'out'), (.98, {'root': {'s': (1.10, .88, 1.10)}, **body(-.10, 0, 0, 0, 0, 0, (20, 0, 0), (10, 0, 0))}), (1.16, {'root': {'s': (.98, 1.03, .98)}, **body(0, 0, 0, 0, 0, 0, (6, 0, 0), (-6, 0, 0)), **arm((0, 14, 0)), **limp()}), (1.45, {**REST, 'root': {'s': 1}})], add=tow())
D = 1.9
rig.act('stun', D, [(D * i / 12, {**REST, **body(-.16 + .015 * S(u, 2), 8, 4 * S(u), 0, .04, .05 * S(u), (30 + 3 * S(u, 1, .2), 5 * S(u, 1, .1), 6 * S(u)), (30 + 6 * S(u, 2), 10 * S(u, 1, .3), 0)), **arm((-34, 6, 0), -4, -8), **limp((-34, -4, 0), -4, -10), **light((1, .16 if i % 5 else .5, 1))}) for i in range(13) for u in (i / 12,)], loop=True, feet=PLANT, soft=SOFTL, add=tow())
export('f_dredger')

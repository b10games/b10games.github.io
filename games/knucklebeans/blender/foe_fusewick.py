"""Fusewick (region 3): a candle that lives in a lantern, always in a panic, and only wants to be hugged. Its candle burns down while the fuse is lit. -> assets/f_fusewick.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

COP, COP_L, COP_D, IRON, IRON_L = C('#e8662c', 'satin'), C('#ff9a3d', 'satin'), C('#a83a2a', 'satin'), C('#3d1f45', 'satin'), C('#5f3370', 'satin')
WAX, WAX_D, DRIP, WHITE_, DARK, TONGUE, GLOVE, CUFF = C('#c9b592', 'soft'), C('#a07a4c', 'soft'), C('#cf9f5e', 'soft'), C('#d6d2c4', 'soft'), '#241433', '#e0405e', C('#ffc02e', 'satin'), '#fff2d6'        # wax with a light inside
LIT, LIT_D, FIRE, FIRE_L, GLD = C('#ffc65a', 'soft'), C('#ff9336', 'soft'), C('#ff7a1f', 'glow'), C('#ffe76a', 'hot'), C('#ffd257', 'gold')
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('cage', 'root', (0, 0, .46), (0, 0, .80)), ('candle', 'cage', (0, 0, .56), (0, 0, .92)), ('flame', 'cage', (0, 0, .92), (0, 0, 1.12)), ('roof', 'cage', (0, .20, 1.10), (0, .20, 1.40)), ('ring', 'roof', (0, 0, 1.37), (0, 0, 1.56)), ('door', 'cage', (.235, -.235, .82), (.56, -.30, .82))]
for s, x in (('L', 1), ('R', -1)):
    BONES += [('arm%s1' % s, 'cage', (.26 * x, .0, .86), (.44 * x, .03, .72)), ('arm%s2' % s, 'arm%s1' % s, (.44 * x, .03, .72), (.47 * x, -.16, .56)), ('hand' + s, 'arm%s2' % s, (.47 * x, -.16, .56), (.47 * x, -.32, .50)),
              ('leg%s1' % s, 'cage', (.12 * x, 0, .46), (.15 * x, -.05, .26)), ('leg%s2' % s, 'leg%s1' % s, (.15 * x, -.05, .26), (.14 * x, .03, .07)), ('foot' + s, 'leg%s2' % s, (.14 * x, .03, .07), (.14 * x, -.14, .03))]
rig = Puppet(BONES, soft={'ring': (3.0, .16, 0, 60), 'door': (2.6, .14, 0, 65)}); m = Model('fusewick')

def sq(w, z, c=.34): return [(sx * w, sy * w * (1 - c), z) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * w * (1 - c), sy * w, z) for sx in (-1, 1) for sy in (-1, 1)]
# --- the lantern: foot, four bent posts, warm glass on three sides
b = hull(sq(.17, .41) + sq(.285, .475) + sq(.305, .53) + sq(.225, .575), COP).paint(COP_L, lambda c, n: n.z > .4).paint(COP_D, lambda c, n: n.z < -.4).paint(LIT, lambda c, n: n.z > .98); m.add(b, 'cage')
m.add(hull([(-.10, -.285, .475), (.10, -.285, .475), (-.07, -.325, .50), (.07, -.325, .50), (-.085, -.31, .56), (.085, -.31, .56), (0, -.30, .42)], GLD), 'cage')
for sx in (-1, 1):
    for sy in (-1, 1): m.add(tube([(.215 * sx, .215 * sy, .55), (.262 * sx, .262 * sy, .84), (.21 * sx, .21 * sy, 1.13)], [.030, .024, .030], 4, IRON, cap0=False, cap1=False), 'cage')
def pane(a, b, z0=.58, z1=1.10, out=.03):
    """warm glass between two posts: four facets that meet in a bulge"""
    a, b = V(a), V(b); n = (b - a).cross(V((0, 0, 1))).normalized(); q = lambda p, z, k: V((p.x * k, p.y * k, z)); bm = bmesh.new()
    r = [q(a, z0, .86), q(b, z0, .86), q(b, .84, 1.03), q(b, z1, .84), q(a, z1, .84), q(a, .84, 1.03)]; c = (a + b) / 2 * 1.02 + n * out + V((0, 0, .80)); vs = [bm.verts.new(p) for p in r]; cv = bm.verts.new(c)
    for i in range(6): bm.faces.new((vs[i], vs[(i + 1) % 6], cv))
    bm.normal_update(); p = Part(bm, LIT); p.bm.faces.ensure_lookup_table()
    for i in (0, 3, 4): p.bm.faces[i][p.lay] = kb._paint_id(LIT_D)
    return p
k = .235
for a, c in (((k, -k), (k, k)), ((k, k), (-k, k)), ((-k, k), (-k, -k))): m.add(pane((*a, 0), (*c, 0)), 'cage')
# the little door hangs open on one hinge
d = join(plate([(.0, -.25), (.38, -.23), (.38, .235), (.0, .25)], .035, .01, IRON_L), tile([(.055, -.18), (.325, -.17), (.19, .02), (.325, .175), (.055, .185)], 0, 0, LIT).move(0, -.022, 0), tile([(.325, -.17), (.325, .175), (.19, .02)], 0, 0, LIT_D).move(0, -.0225, 0), tile([(-.325, -.17), (-.055, -.18), (-.055, .185), (-.325, .175)], 0, 0, LIT).rot(0, 0, 180).move(0, .022, 0), hull([(.33, -.04, .03), (.37, -.04, -.03), (.33, .04, .03), (.37, .04, -.03), (.35, 0, .05), (.35, 0, -.05)], GLD))
m.add(d.rot(0, 0, -12).move(.235, -.245, .835), 'door')
# --- the hat: two tiers with turned-up corners, a knob, a ring
def tier(z, r, h, c0, c1): return loft([R((0, 0, z - .035), r * .82, zig=-.012), R((0, 0, z), r, zig=-.034), R((0, 0, z + h * .30), r * .60, zig=-.006), R((0, 0, z + h), r * .27)], 8, c0, start=1, flat=True, cap1=True).paint(c1, lambda c, n: n.z > .12 and abs(abs(c.x) - abs(c.y)) > .055).paint(IRON, lambda c, n: n.z < -.2)
def shp(p): return p.map(lambda v: V((v.x * q(v), v.y * q(v), v.z)))
def q(v): a = math.atan2(v.y, v.x); return 1 - .20 * (1 - abs(sin(2 * a)))
m.add(shp(tier(1.145, .44, .20, COP, COP_L)), 'roof'); m.add(shp(tier(1.285, .235, .15, COP_D, COP)).rot(0, 0, 0), 'roof'); m.add(gem(.055, .09, 5, (0, 0, 1.42), GLD), 'roof')
m.add(ring(.085, .021, 6, 3, IRON).rot(90, 0, 0).move(0, 0, 1.525), 'ring')
# --- the candle and its worried face
w = loft([R((0, 0, .555), .185, turn=8), R((0, 0, .69), .168, turn=0), R((0, .0, .84), .175, turn=12), R((.0, .0, .925), .15, turn=4)], 8, WAX, cap0=False); w.paint(FIRE_L, lambda c, n: n.z > .9); m.add(w, 'candle')
for a, l, r in ((-128, .16, .040), (-52, .11, .036), (12, .19, .042), (88, .13, .040), (150, .21, .044), (208, .10, .036)):
    x, y = cos(rad(a)), sin(rad(a)); m.add(hull([(x * .13 - y * r, y * .13 + x * r, .945), (x * .13 + y * r, y * .13 - x * r, .945), (x * .19 - y * r * .9, y * .19 + x * r * .9, .905), (x * .19 + y * r * .9, y * .19 - x * r * .9, .905), (x * .205, y * .205, .90 - l * .7), (x * .165, y * .165, .92 - l), (x * .15, y * .15, .90)], DRIP), 'candle')
for s in (1, -1):
    e = join(tile([(-.052, -.052), (.022, -.066), (.058, -.02), (.056, .045), (.012, .076), (-.044, .052)], .014, .006, WHITE_, WAX_D), tile([(-.020, -.022), (.012, -.026), (.020, .008), (-.006, .024), (-.022, .010)], 0, 0, DARK).move(-.006, -.0185, .0), hull([(-.066, -.02, .105), (-.066, -.005, .105), (-.058, -.02, .135), (.066, -.02, .062), (.066, -.005, .062), (.060, -.02, .086), (0, -.026, .098)], IRON))
    if s < 0: flip(e)
    m.add(e.rot(0, 0, 21 * s).move(.066 * s, -.162, .795), 'candle')
m.add(hull([(-.022, -.165, .765), (.022, -.165, .765), (.0, -.165, .81), (-.026, -.195, .725), (.026, -.195, .725), (0, -.215, .715), (0, -.17, .695)], DRIP), 'candle')
m.add(join(tile([(-.050, .034), (.050, .034), (.074, -.030), (.040, -.052), (-.040, -.052), (-.074, -.030)], 0, 0, DARK), tile([(-.040, -.024), (.0, -.014), (.040, -.024), (.030, -.046), (-.030, -.046)], 0, 0, TONGUE).move(0, -.004, 0)).move(0, -.176, .648), 'candle')
f = loft([R((0, 0, .915), .035), R((0, 0, .975), .088, turn=20), R((.0, .0, 1.03), .068, turn=50, col=FIRE, zig=0), R((.02, .0, 1.09), .034, turn=70), R((-.01, 0, 1.17), 0)], 6, FIRE_L, flat=True); m.add(f, 'flame')
for x, y in ((.07, .02), (-.066, -.02)): m.add(spike((x, y, .955), (x * 1.6, y, 1.085), .030, 4, bend=(x * .3, 0, 0), segs=2, col=FIRE), 'flame')
# --- noodle arms with big mittens, thin legs, pointed boots
m.both(tube([(.215, .0, .86), (.35, .02, .82), (.44, .03, .72)], [.040, .032, .034], 5, IRON, cap0=False), 'armL1'); m.both(tube([(.44, .03, .73), (.475, -.05, .63), (.47, -.15, .565)], [.034, .032, .034], 5, IRON, cap1=False), 'armL2')
m.both(loft([R((.47, -.12, .585), .046), R((.47, -.165, .56), .072)], 6, CUFF), 'handL')
m.both(join(hull([(.425, -.16, .60), (.515, -.16, .60), (.42, -.16, .52), (.52, -.16, .52), (.395, -.27, .585), (.55, -.27, .585), (.395, -.28, .475), (.55, -.28, .475), (.43, -.37, .54), (.53, -.37, .54), (.44, -.37, .47), (.52, -.37, .47)], GLOVE), hull([(.40, -.19, .59), (.41, -.24, .53), (.345, -.25, .60), (.35, -.30, .56), (.40, -.27, .62), (.375, -.32, .60)], GLOVE)), 'handL')
m.both(tube([(.12, 0, .47), (.15, -.05, .26)], [.045, .042], 5, IRON_L, cap0=False), 'legL1'); m.both(tube([(.15, -.05, .27), (.14, .03, .09)], [.042, .036], 5, IRON_L, cap1=False), 'legL2')
m.both(hull([(.085, .10, 0), (.195, .10, 0), (.075, -.07, 0), (.205, -.07, 0), (.14, -.20, .035), (.095, .085, .10), (.185, .085, .10), (.095, -.03, .115), (.185, -.03, .115), (.14, -.13, .075)], COP).paint(COP_L, lambda c, n: n.z > .5), 'footL')
m.both(spike((.14, -.13, .035), (.14, -.27, .10), .038, 4, segs=1, col=GLD), 'footL')
rig.bind(m.build(ao=.5, reach=.34))

# ------------------------------------------------------------------ clips
S = lambda u: sin(2 * pi * u)
def A(up=0, fw=0, eu=0, ef=0, r=None):
    """arms: up and forward for shoulder and elbow; r = other values for the right one"""
    o = {}
    for s, x, q in (('L', -1, (up, fw, eu, ef)), ('R', 1, r or (up, fw, eu, ef))): o['arm%s1' % s] = (0, q[0] * x, q[1] * x); o['arm%s2' % s] = (0, q[2] * x, q[3] * x)
    return o
def B(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1): return {'cage': {'l': (x, y, z), 'r': (rx, ry, rz), 's': s}}
def W(k, lean=0): return {'candle': {'s': (1 + (1 - k) * .28, k, 1 + (1 - k) * .28), 'r': (lean, 0, 0)}}       # k = how much of the candle is left
def L(k=1, h=1, dz=0): return {'flame': {'s': (k, h, k), 'l': (0, 0, dz)}}
def HAT(z=0, rx=0, ry=0): return {'roof': {'l': (0, 0, z), 'r': (rx, ry, 0)}}
REST = {**B(), **W(1), **L(), **HAT(), **A(), 'handL': (0, 0, 0), 'handR': (0, 0, 0)}
def flicker(D, n=1): return lambda t, b, r, l, s: ([r[0] + 5 * S(t / D * 3 * n), r[1] + 7 * S(t / D * 4 * n + .3), r[2]], l, [s[0] * (1 + .10 * S(t / D * 7 * n)), s[1] * (1 + .15 * S(t / D * 5 * n + .2) + .07 * S(t / D * 9 * n)), s[2] * (1 - .10 * S(t / D * 7 * n))]) if b == 'flame' else None
def feet(l, r): return {'footL': l, 'footR': r}
def mirror(f): return lambda t: (lambda v: (-v[0],) + tuple(v[1:]))(f(t))

# bites its nails, knees knocking, looks over its shoulder
D = 1.8
rig.act('idle', D, [(0, {**B(-.02, 0, -.05, 4, -3, 10), **A(-14, 66, 40, 70), **HAT(0, 0, 3)}), (D * .30, {**B(-.02, 0, -.04, 4, -3, 26)}), (D * .42, {**B(.02, .02, -.02, -4, 3, -4), **HAT(.03, -5, -4)}), (D * .55, {**B(.02, 0, -.05, 4, 3, -28), **A(-10, 60, 44, 78)}), (D * .82, {**B(.02, 0, -.045, 5, 2, -24)}), (D * .92, {**B(0, .02, -.02, -3, 0, -6), **HAT(.025, -4, 2)})], loop=True,
        add=lambda t, b, r, l, s: ([r[0], r[1] + 1.6 * S(t / D * 14), r[2]], [l[0] + .009 * S(t / D * 14), l[1], l[2]], s) if b == 'cage' else flicker(D)(t, b, r, l, s), feet=feet(lambda t: (-.03, 0, 0, 0, 0, -14 - 6 * S(t / D * 7)), lambda t: (.03, 0, 0, 0, 0, 14 + 6 * S(t / D * 7))))
# runs for its life, arms in the air
D = .36; V0 = 4.3
rig.act('move', D * 2, [(D * i / 4, {**B(0, 0, (-.02, .055)[i % 2], 13, (4, 0, -4, 0)[i % 4], (7, 0, -7, 0)[i % 4]), **A(*((118, 10, 26, 0) if i % 4 < 2 else (62, 26, 50, 10)), r=((62, 26, 50, 10) if i % 4 < 2 else (118, 10, 26, 0))), 'candle': {'s': 1, 'r': (-9, 0, 0)}, **HAT((.0, .05)[i % 2], (0, -9)[i % 2], 0), 'flame': {'r': (-34, 0, 0), 's': (1, 1.15, 1)}}) for i in range(9)], loop=True,
        add=flicker(D * 2), feet=feet(stride(V0, D, .32, .17, 0, 0, 50, 14), stride(V0, D, .32, .17, .5, 0, 50, 14)))
# sees you! (- .36) runs with open arms (- 1.40), closes them, swells, and bursts at 1.80. What comes after that only a champion lives to see: smoke, stars, a new flame
D2 = .34; GO, STOP, BOOM = .36, 1.40, 1.80
def rush(ph):
    st = stride(5.6, D2, .34, .16, ph, 0, 50, 14); hop = path([(0, (0, 0, 0)), (.12, (0, 0, 0)), (.22, (.02, 0, .24, 20)), (.33, (0, 0, 0)), (.36, (0, 0, 0))])
    def f(t):
        if t < GO: return hop(t)
        v = st(t - GO); k = smooth((t - GO) / .08) * (1 - smooth((t - STOP + .04) / .12)); x = .05 * smooth((t - STOP) / .1); return (v[0] * k + x, v[1] * k, v[2] * k, v[3] * k, 0, 0)
    return f
RUN = [(GO + .08 + D2 / 2 * i, {**B(0, 0, (-.03, .045)[i % 2], 15, 0, (6, 0, -6, 0)[i % 4]), **HAT((.02, .08)[i % 2] + .008 * i, -6 - i, 0)}) for i in range(6)]
SHAKE = [(STOP + .08 + .04 * i, {**B(.018 * (-1) ** i, 0, -.04 + .012 * i, 2, 3 * (-1) ** i, 0, 1.02 + .02 * i), **HAT(.12 + .03 * i, -14 - 3 * i, 5 * (-1) ** i)}) for i in range(8)]
rig.act('fuse', 2.9, [(0, REST), (.10, {**B(0, .02, -.12, -4), **HAT(-.03), **A(-20, 10, 0, 0)}, 'out'), (.22, {**B(0, 0, .22, -10), **A(96, 0, 34, 0), **HAT(.16, -16), **L(1.25, 1.5)}, 'out'), (.34, {**B(0, 0, -.06, 6), **HAT(0), **A(40, 22, 26, 8), **W(.98)}, 'in'), *RUN, (.60, {**A(26, 46, 20, 20), **L(1.35, 1.35)}), (1.0, {**A(34, 40, 20, 14), **W(.72, -4), **L(1.55, 1.7, -.10)}), (1.32, {**A(30, 46, 16, 20)}), (STOP + .06, {**A(-2, 84, 4, 58), **W(.52, -4), **L(1.75, 2.0, -.17)}, 'snap'), *SHAKE,
    (1.72, {**A(4, 88, 4, 66), **L(2.2, 2.7, -.21), **W(.42, -4)}), (BOOM, {**B(0, 0, .10, -6, 0, 0, 1.24), **HAT(.42, -34), **A(110, 0, 20, 0), **L(2.6, 3.4, -.22)}, 'in'), (1.86, {**B(0, .06, -.16, -16, 0, 0, .96), **HAT(.60, -70), **L(.05, .05, -.22), **A(120, -20, 30, 0), **W(.34)}, 'snap'), (2.02, {**B(0, .04, -.20, 10), **HAT(.0, 0, 8), **A(-30, 10, -10, 0)}, 'in'), (2.20, {**B(.03, .02, -.17, 6, 8, 10), **W(.36, 6)}), (2.42, {**B(-.03, .02, -.18, 6, -8, -10), **L(.06, .06, -.20)}), (2.56, {**B(0, 0, -.12), **W(1.08), **L(1.5, 1.7, 0), **HAT(.10, -10)}, 'out'), (2.70, {**B(0, 0, .04, -4), **W(1), **L(1, 1.1)}), (2.9, REST)], add=flicker(2.9, 3), feet=feet(rush(0), rush(.5)))
# another one has just burst beside it: oh no
rig.act('chain', .62, [(0, REST), (.06, {**B(0, 0, .10, -8), **A(120, 0, 30, 0), **HAT(.14, -20), **L(1.6, 1.9)}, 'snap')] + [(.12 + .04 * i, {**B(.03 * (-1) ** i, 0, .012 * i, 0, 5 * (-1) ** i, 0, 1 + .022 * i), **A(110 - 30 * (i % 2), 0, 30, 0, r=(80 + 30 * (i % 2), 0, 30, 0)), **HAT(.12 + .02 * i, -16 - 2 * i, 6 * (-1) ** i), **L(1.6 + .1 * i, 1.9 + .16 * i, -.02 * i), **W(1 - .055 * i)}) for i in range(10)] + [(.55, {**B(0, 0, .12, -6, 0, 0, 1.26), **HAT(.45, -30)}), (.62, REST)], add=flicker(.62), feet=feet(lambda t: (.04, 0, .05 * abs(S(t * 6))), lambda t: (-.04, 0, .05 * abs(S(t * 6 + .25)))))
rig.act('hit', .28, [(0, REST), (.045, {**B(0, .12, -.05, -20, 8, 12, (1.06, .90, 1.06)), **HAT(.12, -26, 8), **A(70, -10, 30, 0), **L(.8, .6)}, 'snap'), (.15, {**B(0, .03, .02, 5, -3, -4), **HAT(-.01), **A(20, 10, 10, 0)}), (.28, REST)], feet=feet(still, still))
# a cold lantern falls down; whoomp, there is a light; arms and legs pop out
Z = .01; IN = {**{b: {'s': Z} for b in ('armL1', 'armR1', 'legL1', 'legR1')}}; OUT = {b: {'s': 1, 'e': 'back'} for b in IN}
rig.act('spawn', .85, [(0, {**B(0, 0, 2.2, 0, 8), **W(1), **L(Z, Z), **HAT(.03), **IN}), (.17, B(0, 0, -.39, 0, 0, 0, (1.10, .84, 1.10)), 'in'), (.24, {**B(0, 0, -.33, 0, -5, 0, (.97, 1.05, .97)), **HAT(.10, -8)}, 'out'), (.32, {**B(0, 0, -.40), **HAT(0), **IN, **L(Z, Z), **A()}, 'in'), (.40, {**L(1.9, 2.2), **HAT(.22, -30), **B(0, 0, -.38, 0, 0, 0, (1.05, 1.06, 1.05))}, 'snap'), (.44, IN), (.56, {**OUT, **B(0, 0, .14, -6), **HAT(.05, -8), 'armL2': (0, -40, 0), 'armR2': (0, 40, 0)}, 'out'), (.68, {**B(0, 0, -.07, 5), **HAT(-.01), **L(1, 1)}, 'in'), (.85, {**REST, **OUT})], feet=feet(path([(0, (0, 0, 0, 0, 0, 0, 0)), (.50, (0, 0, 0, 0, 0, 0, 0)), (.60, (0, 0, .06, 0, 0, 0, 1)), (.68, T0 := (0, 0, 0)), (.85, T0)]), path([(0, (0, 0, 0, 0, 0, 0, 0)), (.50, (0, 0, 0, 0, 0, 0, 0)), (.60, (0, 0, .06, 0, 0, 0, 1)), (.68, T0), (.85, T0)])))
# the hat over its eyes, the flame very small
D = 1.2
rig.act('stun', D, [(D * i / 8, {**B(.05 * S(i / 8), .02 * S(i / 4), -.10, 5 * S(i / 8 + .25), 9 * S(i / 8), 6 * S(i / 8 + .1)), **HAT(-.13, 16, 5 * S(i / 8 - .1)), **A(-24 + 6 * S(i / 8), 4, -10, 0, r=(-24 - 6 * S(i / 8), 4, -10, 0)), **L(.55, .5), **W(.94, 5 * S(i / 8 + .2))}) for i in range(9)], loop=True, add=flicker(D), feet=feet(lambda t: (.03, 0, 0, 0, 0, 16), lambda t: (-.03, 0, 0, 0, 0, -16)))
export('f_fusewick')

"""The stage of the wheel that picks a map -> assets/wheel.glb (js/world/wheel.js puts it together and lets it turn).
The audience sits in front (-Y). Origin = the floor of the stage under the axle; the axle is at z = H. Things that move have their own origin:
wheel (disc, rim, ten handles) · wedge (one field, points up) · lamp · hub · em_<map> (the signs on the fields) · pointer (hangs from its hinge) · rays · mark · spot · cannon · fan_a..c (the audience)"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
import kb

H, HINGE, q = 3.55, 7.67, random.Random(8)
GD, GD_L, GD_D = C('#ffc83d', 'gold'), C('#ffe08a', 'gold'), C('#c9812a', 'gold')
NV, NV_L, NV_D, VI, VI_L, VI_D = '#2c2a5c', '#403c82', '#1d1a40', '#4b2f86', '#6a45ac', '#33205f'
CRE, COR, COR_D, RED, RED_L, RED_D = '#f6e8cc', C('#ff6b57', 'satin'), '#c9443c', '#b3284e', '#d8415f', '#7d1c43'
LAMP = C('#ffd98a', 'glow')


def pol(r, a, y=0): return V((cos(rad(a)) * r, y, sin(rad(a)) * r))
def sheet(pts, col, up=(0, 0, 1)):
    """one flat face through points, looking to `up`"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); f = bm.faces.new([bm.verts.new(p) for p in pts]); f[lay] = kb._paint_id(col); f.normal_update()
    if f.normal.dot(V(up)) < 0: f.normal_flip()
    return Part(bm, None)
def turned(prof, seg, cols, a0=0, zig=None):
    """a profile [(r, y), ...] turned around the Y axis; cols: one colour per piece, or (colour, colour) = its two triangles, which gives a jagged ring"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); n = len(prof); vs = [[bm.verts.new(pol(r, a0 + 360 * k / seg, y)) for r, y in prof] for k in range(seg)]
    for k in range(seg):
        A, B = vs[k], vs[(k + 1) % seg]
        for i in range(n - 1):
            c = cols[i]; l = [([A[i], A[i + 1], B[i + 1], B[i]], c)] if not isinstance(c, list) else [([A[i], A[i + 1], B[i]], c[0]), ([A[i + 1], B[i + 1], B[i]], c[1])]
            for p, col in l:
                p = [v for j, v in enumerate(p) if all((v.co - w.co).length > 1e-5 for w in p[:j])]
                if len(p) > 2: f = bm.faces.new(p); f[lay] = kb._paint_id(col)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)
def star(n, r0, r1, turn=0): return [(sin(rad(turn + 180 * i / n)) * (r1 if i % 2 else r0), cos(rad(turn + 180 * i / n)) * (r1 if i % 2 else r0)) for i in range(2 * n)]


# ------------------------------------------------------------------ the wheel
w = Model('wheel')
w.add(turned([(0, .16), (2.60, .16), (2.60, .02), (.4, -.02), (0, -.02)], 30, [NV_D, NV_D, NV, NV]))
w.add(turned([(2.33, -.02), (2.40, -.20), (2.50, -.23), (2.50, -.232), (2.72, -.20), (2.80, -.09), (2.80, .10), (2.70, .20), (2.33, .20)], 40, [GD_D, GD, NV_L, [NV_L, COR], GD, NV, GD_D, NV_D], 4.5))
for k in range(10):
    a = 108 + 36 * k
    w.add(join(box((.13, .12, 1.80), (0, -.10, 0), .035, col=GD), plate([(-.05, -.8), (.05, -.8), (.05, .8), (-.05, .8)], .03, .01, GD_L).move(0, -.165, 0)).move(0, 0, 1.52).rot(0, 90 - a, 0))
    g = [R((0, 0, 2.74), .15, col=GD_D), R((0, 0, 2.84), .135, col=GD), R((0, 0, 2.89), .10, col='#a9714a', turn=10), R((0, 0, 3.02), .105, turn=24), R((0, 0, 3.13), .085, col='#c98a55', turn=30), R((0, 0, 3.20), .085, col=GD, turn=30), R((0, 0, 3.25), .125, turn=30), R((0, 0, 3.31), .115, col=GD_L, turn=30), R((0, 0, 3.41), 0)]
    w.add(loft(g, 6, GD, flat=True).rot(0, 90 - a, 0))
    b = a + 18; w.add(plate([(0, .20), (.15, 0), (0, -.20), (-.15, 0)], .05, .03, GD_D, GD).move(0, -.235, 2.605).rot(0, 90 - b, 0))         # the seat of a lamp
w.build(ao=.55, reach=.6, ground=False, rays=20)

l = Model('lamp'); l.add(loft([R((0, 0, -.15), 0), R((0, 0, 0), .092, .07), R((0, 0, .17), 0)], 6, LAMP, flat=True)); l.build(ao=0, ground=False)

# one field: three colours that JavaScript mixes for every map (zones 1..3)
Z1, Z2, Z3 = C('#ffffff', 'satin', 1), C('#ffffff', 'satin', 2), C('#ffffff', 'satin', 3)
def field(r0, r1, gap, n=3): t = 18; e = lambda r: t - math.degrees(math.asin(gap / r)); return [(sin(rad(a)) * r1, cos(rad(a)) * r1) for a in [e(r1) * (2 * i / n - 1) for i in range(n + 1)]] + [(sin(rad(a)) * r0, cos(rad(a)) * r0) for a in (e(r0), -e(r0))]
f = Model('wedge'); f.add(plate(field(.62, 2.35, .085), .10, .035, Z1, Z3).move(0, -.075, 0))
def band(ra, rb, teeth, amp, col, gap=.13):
    e = lambda r: 18 - math.degrees(math.asin(gap / r)); out = [(sin(rad(a)) * rb, cos(rad(a)) * rb) for a in (-e(rb), -e(rb) / 3, e(rb) / 3, e(rb))]
    low = [(sin(rad(a)) * r, cos(rad(a)) * r) for a, r in [(e(ra) * (1 - 2 * i / (2 * teeth)), ra + (amp if i % 2 else 0) * q.uniform(.8, 1.15)) for i in range(2 * teeth + 1)]]; return plate(out + low, .03, .012, col, col)
f.add(band(2.02, 2.29, 4, -.17, Z2).move(0, -.137, 0)); f.add(plate([(-.17, .66), (.17, .66), (.21, .80), (.10, .98), (0, .86), (-.10, .98), (-.21, .80)], .03, .012, Z2, Z2).move(0, -.137, 0))
f.build(ao=.35, reach=.3, ground=False, vary=.02)

h = Model('hub')
h.add(turned([(.72, -.02), (.70, -.18), (.60, -.26), (.44, -.27), (.40, -.33), (0, -.34)], 20, [GD_D, GD, [NV, COR], GD_D, NV]))
h.add(plate(star(10, .40, .27), .08, .03, GD, GD_L).move(0, -.36, 0)); h.add(gem(.20, .34, 8, (0, 0, 0), C('#ff8fd0', 'glow')).rot(90, 0, 0).move(0, -.40, 0)); h.build(ao=.4, ground=False)


# ------------------------------------------------------------------ the signs of the maps, about .95 high, their middle at the origin
def em(name, *parts): m = Model('em_' + name); [m.add(p) for p in parts]; m.build(ao=.5, reach=.3, ground=False, vary=.03)
def hill(pts, top, d, col, cap=None, y=0):
    """a cut mountain in relief: an outline with a ridge in front of it"""
    p = hull([(x, y, z) for x, z in pts] + [(x, y - d, z) for x, z in top], col); return p.paint(cap[0], lambda c, n: c.z > cap[1]) if cap else p
K = [(-.30, .16), (-.25, .47), (-.13, .30), (0, .56), (.13, .30), (.25, .47), (.30, .16)]
em('climb', hill([(-.40, -.46), (.38, -.46), (.30, -.18), (.05, .16), (-.06, .15), (-.32, -.14)], [(-.10, -.40), (.10, -.36), (0, .06)], .20, '#7a68b8'), hill([(-.15, -.05), (.17, -.08), (.05, .19), (-.05, .19)], [(-.03, .02), (.04, .12)], .23, CRE, y=-.01), hill([(.10, -.46), (.46, -.46), (.36, -.26), (.28, -.20)], [(.28, -.40), (.29, -.28)], .16, '#5c4c9c'), hill([(-.46, -.46), (-.16, -.46), (-.28, -.24), (-.36, -.26)], [(-.30, -.38), (-.31, -.30)], .16, '#5c4c9c'),
   plate(K, .12, .035, GD, GD_L).move(0, -.09, 0), box((.62, .17, .10), (0, -.09, .19), .03, col=GD_D), *[gem(.055, .10, 5, (0, 0, 0), C(c, 'gem')).rot(90, 0, 0).move(x, -.17, z) for x, z, c in ((0, .36, '#ff4f7b'), (-.2, .30, '#5fd8ff'), (.2, .30, '#5fd8ff'))])
def cap(x, z, w_, h_, col, under, rim, s=1): return join(loft([R((x, -.10, z - h_ * .30), w_ * .30, .10, col=under), R((x, -.10, z - h_ * .16), w_ * .52, .17, col=rim, zig=h_ * .05), R((x, -.10, z + h_ * .10), w_ * .47, .165, col=col, turn=12), R((x, -.09, z + h_ * .42), w_ * .30, .12, turn=20), R((x + .02, -.08, z + h_ * .62), w_ * .08, .04, turn=30)], 10, col, flat=True))
em('tangle', loft([R((-.02, -.09, -.50), .15, .10), R((.02, -.09, -.25), .095, .08, turn=20), R((0, -.09, .06), .11, .09, turn=35)], 7, CRE, flat=True), cap(0, .16, .94, .56, COR, '#e8c49a', '#fff0d6'), plate([(-.40, .20), (-.14, .33), (.14, .33), (.40, .20), (.30, .30), (.12, .43), (-.12, .43), (-.30, .30)], .05, .02, '#fff0d6').move(0, -.255, -.02),
   loft([R((-.27, -.07, -.48), .06), R((-.28, -.07, -.30), .045)], 6, CRE, flat=True), cap(-.28, -.20, .30, .24, C('#5ff0b4', 'soft'), '#c8f0dc', CRE), loft([R((.26, -.07, -.48), .05), R((.27, -.07, -.36), .04)], 6, CRE, flat=True), cap(.27, -.27, .24, .20, C('#f0b04a', 'satin'), '#e8c49a', CRE), *[spike((x, -.05, -.46), (x * 1.8, -.12, -.28), .05, 4, (x * .3, 0, .06), col='#3f9a6a') for x in (-.13, .14)])
sh = []; n = 7
for i in range(n):
    a = -62 + 124 * i / (n - 1); b = 124 / (n - 1) * .56; r1 = .74 - abs(a) * .0036; o = V((0, 0, -.32)); P = lambda t, r: o + V((sin(rad(t)) * r, 0, cos(rad(t)) * r)); y = V((0, -1, 0))
    sh.append(hull([P(a, .06), P(a - b, r1 * .92), P(a + b, r1 * .92), P(a, r1), P(a, .10) + y * .10, P(a - b * .5, r1 * .82) + y * .15, P(a + b * .5, r1 * .82) + y * .15, P(a, r1 * .93) + y * .10], ('#ff9fb0', '#ffd0c4')[i % 2]))
em('court', *sh, hull([(-.24, 0, -.24), (.24, 0, -.24), (.15, 0, -.46), (-.15, 0, -.46), (-.13, -.15, -.30), (.13, -.15, -.30), (.09, -.12, -.42), (-.09, -.12, -.42)], '#e07a96'), gem(.15, .26, 8, (0, 0, 0), C('#eafffb', 'soft')).rot(90, 0, 0).move(0, -.20, -.10), *[hull([V((cos(t) * .235, -.17, -.10 + sin(t) * .235)) for t in (u, u + .5)] + [V((cos(t) * .19, -.21, -.10 + sin(t) * .19)) for t in (u, u + .5)] + [V((cos(t) * .17, -.17, -.10 + sin(t) * .17)) for t in (u, u + .5)], GD) for u in [k * pi / 5 for k in range(10)]])
FL = [(-.34, .16), (-.38, .34), (-.27, .30), (-.24, .54), (-.12, .38), (0, .64), (.11, .40), (.22, .56), (.27, .32), (.38, .38), (.34, .16)]
em('ember', plate(FL, .08, .04, C('#ff8a2c', 'soft'), C('#ff5a2c', 'soft')).move(0, -.04, -.10), plate([(x * .56, .16 + (z - .16) * .62) for x, z in FL], .06, .02, C('#fff0a0', 'glow')).move(0, -.10, -.10), loft([R((0, -.10, -.54), .07, .06, col=GD), R((0, -.10, -.46), .075, .065, col='#8a5a3c', turn=10), R((0, -.10, -.10), .06, .055, turn=20)], 6, '#8a5a3c', flat=True),
   box((.80, .27, .30), (0, -.13, .02), .07, taper=(.94, .9), jit=.012, seed=4, col=C('#5a6078', 'metal')), box((.17, .31, .34), (-.27, -.13, .02), .03, col=GD), box((.17, .31, .34), (.27, -.13, .02), .03, col=GD), plate([(-.09, .12), (.02, .03), (-.05, -.01), (.10, -.14), (.03, -.02), (.11, .02), (.0, .13)], .03, .008, C('#ffb84d', 'glow')).move(0, -.275, .02))
def tower(x, z1, w_, d, col, lines): return join(box((w_, d, z1 + .5), (x, -d / 2, (z1 - .5) / 2), .03, taper=(.86, .86), col=col), *[plate([(-w_ * .30, -.018), (w_ * .30, -.018), (w_ * .30, .018), (-w_ * .30, .018)], .02, .004, C(c, 'glow')).move(x, -d + .012 * k * 0 - .006, zz) for k, (zz, c) in enumerate(lines)])
em('neon', plate([(cos(rad(t)) * .42, sin(rad(t)) * .42) for t in range(20, 341, 32)], .05, .02, C('#ff4fd8', 'soft'), C('#ff8fe6', 'soft')).move(.06, -.02, .10), tower(-.25, .10, .24, .16, '#3c3f86', [(.0, '#25d8ff'), (-.12, '#25d8ff'), (-.24, '#25d8ff')]), tower(.26, .20, .24, .17, '#343678', [(.10, '#ffd23f'), (-.02, '#ffd23f'), (-.14, '#ffd23f')]), tower(0, .42, .28, .23, '#4a4c9c', [(.32, '#eafffa'), (.20, '#25d8ff'), (.08, '#25d8ff'), (-.04, '#25d8ff'), (-.16, '#25d8ff')]), spike((0, -.12, .40), (0, -.12, .62), .045, 4, col=C('#eafffa', 'glow')))

# ------------------------------------------------------------------ the pointer: a big red glove that shows down
p = Model('pointer')
p.add(loft([R((0, .02, .06), .13, .12, col=GD_D), R((0, .02, -.04), .17, .15, col=GD), R((0, .01, -.10), .15, .13, col=CRE, turn=6), R((0, .01, -.25), .20, .165, col=CRE, turn=10, zig=.03), R((0, 0, -.27), .185, .155, col=COR, turn=10), R((.005, 0, -.36), .235, .19, turn=14), R((.01, 0, -.52), .225, .185, turn=18), R((.01, 0, -.60), .14, .12, turn=22)], 8, COR, flat=True))
for k, (x, z, s) in enumerate(((.03, -.50, 1), (.115, -.475, .94), (.19, -.44, .84))): p.add(box((.088, .16 * s, .17 * s), (x, -.165, z), .032, taper=(.9, .9), jit=.006, seed=k, col=COR if k % 2 == 0 else C('#f25a4a', 'satin')))          # three fingers are folded
p.add(tube([(-.09, -.05, -.50), (-.085, -.07, -.70), (-.04, -.06, -.85), (0, -.03, -.96)], [.092, .080, .066, .02], 7, COR)); p.add(tube([(-.19, -.06, -.30), (-.215, -.15, -.40), (-.10, -.21, -.43)], [.065, .066, .04], 6, C('#f25a4a', 'satin')))
p.add(gem(.075, .13, 6, (0, 0, 0), C('#ffe08a', 'gold')).rot(90, 0, 0).move(0, -.12, .01)); p.build(ao=.5, ground=False)

# ------------------------------------------------------------------ what holds it all
s = Model('stand')
for x in (-1, 1):
    s.add(loft([R((x * 2.15, .95, 0), .52, .44, sq=3, col=NV_D), R((x * 2.10, .95, .34), .44, .38, sq=3, col=GD_D), R((x * 2.08, .95, .44), .40, .34, sq=3, col=NV), R((x * 1.55, .90, 2.0), .27, .25, sq=3, col=GD_D), R((x * 1.48, .90, 2.14), .27, .25, sq=3, col=NV), R((x * .62, .80, H + .55), .24, .24, sq=3)], 8, NV, flat=True))
    for k in range(3): s.add(spike((x * (2.15 + (k - 1) * .28), .62, .12), (x * (2.15 + (k - 1) * .40), .05, .02), .13, 5, (0, 0, .12), col=GD))                       # its feet have claws
s.add(tube([(0, .80, H), (0, .10, H)], [.34, .26], 8, GD_D)); s.add(box((1.7, .5, .5), (0, .85, H), .12, col=NV))
s.add(loft([R((0, .85, H), .34, .28, sq=3), R((0, .85, 6.4), .26, .24, sq=3, col=GD), R((0, .85, 6.5), .30, .27, sq=3), R((0, .85, 6.62), .24, .22, sq=3, col=NV_L), R((0, .85, HINGE + .1), .24, .22, sq=3)], 8, NV, flat=True))
s.add(hull([(x, y, z) for x in (-.21, .21) for y, z in ((1.05, HINGE + .02), (1.05, HINGE + .62), (-.12, HINGE + .10), (-.12, HINGE + .40), (.5, HINGE - .06))], GD)); s.add(box((.52, .22, .16), (0, -.06, HINGE + .20), .04, col=GD_D))
s.add(plate(star(14, 1.42, 1.02), .16, .06, C('#d8415f', 'satin'), GD).move(0, .86, HINGE + 1.42)); s.add(plate(star(14, 1.05, .84, 12), .10, .04, VI_D, GD_D).move(0, .74, HINGE + 1.42)); s.build(ao=.6, reach=1.2, rays=22)
Q = [(-.40, .30), (-.36, .56), (-.12, .74), (.18, .72), (.40, .50), (.40, .22), (.22, .02), (.12, -.10), (.11, -.24), (-.13, -.24), (-.13, -.04), (.0, .12), (.13, .26), (.12, .42), (-.02, .48), (-.14, .40), (-.16, .28)]
mk = Model('mark'); mk.add(plate(Q, .20, .045, C('#ffe9a8', 'soft'), GD)); mk.add(plate([(-.15, -.36), (.10, -.34), (.13, -.58), (-.12, -.60)], .20, .045, C('#ffe9a8', 'soft'), GD)); mk.build(ao=0, ground=False)

# ------------------------------------------------------------------ the stage: rays on the floor, a golden edge, steps, lamps like open fans
S0 = 6.3; g = Model('stage'); n = 28; ang = lambda i: 360 * (i + .5) / n; pt = lambda r, a, z=0: V((cos(rad(a)) * r, sin(rad(a)) * r, z))
for i in range(n): c = ('#5a3f96', '#44307c')[i % 2]; g.add(sheet([pt(1.9, ang(i)), pt(S0 - .28, ang(i)), pt(S0 - .28, ang(i + 1)), pt(1.9, ang(i + 1))], c))
g.add(sheet([pt(1.9, ang(i)) for i in range(n)], '#6a4aa8')); g.add(sheet([V((x, y, .006)) for x, y in star(12, 1.75, 1.0)], '#e0a83c')); g.add(sheet([V((x, y, .012)) for x, y in star(12, 1.30, .80, 0)], '#c2375a')); g.add(sheet([V((x, y, .018)) for x, y in star(12, .8, .5, 0)], '#f6e8cc'))
for r0, r1, z, c in ((S0 - .28, S0, .02, GD_D),): [g.add(sheet([pt(r0, ang(i), z), pt(r1, ang(i), z), pt(r1, ang(i + 1), z), pt(r0, ang(i + 1), z)], c)) for i in range(n)]
g.add(loft([R((0, 0, -2.6), 8.0, col=NV_D), R((0, 0, -.86), 7.9, col=NV_L), R((0, 0, -.80), 7.8), R((0, 0, -.79), 7.05, col=NV), R((0, 0, -.43), 7.05, col=NV_L), R((0, 0, -.37), 6.95), R((0, 0, -.36), 6.42, col=RED_D, zig=.09), R((0, 0, -.10), 6.42, col=GD), R((0, 0, .02), S0)], n, NV, cap1=False, flat=True, start=.5))
for k in range(9):
    a = -90 + (k - 4) * 14.5; c = pt(S0 - .02, a); fan = [(-.30, 0), (-.34, .16), (-.22, .30), (-.10, .36), (0, .40), (.10, .36), (.22, .30), (.34, .16), (.30, 0)]
    g.add(plate(fan, .10, .035, GD, GD_L).move(0, .02, 0).rot(0, 0, a + 90).move(c)); g.add(crystal((0, .14, .02), (0, .17, .30), .10, 6, .5, .7, LAMP).rot(0, 0, a + 90).move(c))
g.build(ao=.5, reach=1.0, rays=18, ground=False)

r = Model('rays'); n = 22
for i in range(n): a = 360 * i / n; r.add(sheet([pol(.2, a), pol(10.8, a), pol(10.8, a + 360 / n)], (VI, '#2c1d5c')[i % 2], (0, -1, 0)))
for i in range(n): a = 360 * i / n; r.add(sheet([pol(7.4 + q.uniform(-.3, .3), a + 1.5, -.05), pol(10.6, a + 1.2, -.05), pol(10.6, a + 360 / n - 1.2, -.05)], (VI_L, VI_D)[i % 2], (0, -1, 0)))
r.build(ao=0, ground=False, vary=.05)

# ------------------------------------------------------------------ curtains: folds of cloth, held together by a golden rope; and what hangs from above
def drape(x0, x1, z): return lerpk(z, [(-.5, 7.2, 10.8), (1.4, 7.55, 10.8), (3.1, 8.25, 10.6), (3.6, 8.35, 10.6), (4.2, 8.1, 10.7), (6.4, 6.5, 10.8), (8.6, 5.1, 10.9), (11, 4.4, 11)])
def lerpk(z, k):
    for (z0, a0, b0), (z1, a1, b1) in zip(k, k[1:]):
        if z <= z1: t = max(0, (z - z0) / (z1 - z0)); return a0 + (a1 - a0) * t, b0 + (b1 - b0) * t
    return k[-1][1:]
cu = Model('curtain'); rows = [-.5, 1.4, 3.1, 3.6, 4.2, 6.4, 8.6, 11]; n = 18; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); vs = []
for z in rows: a, b = drape(0, 0, z); vs.append([bm.verts.new((a + (b - a) * i / n + q.uniform(-.03, .03), 1.5 + (.32 if i % 2 else -.10) * (.5 if 3 < z < 3.8 else 1) + .10 * abs(i / n - .3), z + (.18 if z < 0 and i % 2 else 0))) for i in range(n + 1)])
for j in range(len(rows) - 1):
    for i in range(n): f = bm.faces.new([vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]]); f[lay] = kb._paint_id((RED if i % 2 else RED_L) if j else (GD_D if i % 2 else GD)); f.normal_update(); f.normal.y > 0 and f.normal_flip()
cu.add(Part(bm, None)); cu.add(tube([(8.05, 1.20, 3.36), (8.9, 1.12, 3.24), (9.8, 1.15, 3.30), (10.7, 1.3, 3.5)], .11, 6, GD)); cu.add(join(loft([R((0, 0, 0), .10, col=GD), R((0, 0, -.12), .17), R((0, 0, -.20), .10, col=GD_D), R((0, 0, -.30), .15, col=GD), R((0, 0, -.72), .20)], 7, GD, flat=True)).move(8.35, 1.05, 3.24)); cu.build(ao=.55, reach=.8, ground=False, rays=18)
v = Model('valance'); m = 7; W = 9.8
for k in range(m):
    x0, x1 = -W + 2 * W * k / m, -W + 2 * W * (k + 1) / m; xc, wd = (x0 + x1) / 2, (x1 - x0) / 2; top = 11.6; low = 9.62 - .16 * abs(k - 3) ** 1.0 * .6; N = 8
    P = [V((xc + wd * t, 1.0 - .34 * (1 - t * t), top - (top - low) * (1 - abs(t) ** 2.2))) for t in [2 * i / N - 1 for i in range(N + 1)]]
    for lev, (c0, c1) in enumerate(((RED_L, RED), (RED, RED_L), (RED_D, RED))):
        for i in range(N):
            u0, u1 = lev / 3, (lev + 1) / 3; at_ = lambda i, u: V((xc + wd * (2 * i / N - 1) * 1.04, 1.02 - (.36 if i % 2 else .26) * (1 - (2 * i / N - 1) ** 2) * (.4 + u), top + .1 - (top + .1 - P[i].z) * u)); v.add(sheet([at_(i, u0), at_(i + 1, u0), at_(i + 1, u1), at_(i, u1)], (c0, c1)[i % 2], (0, -1, 0)))
    for i in range(N): a, b = P[i], P[i + 1]; v.add(sheet([a + V((0, -.05, .05)), b + V((0, -.05, .05)), (a + b) / 2 + V((0, -.05, -.26))], (GD, GD_D)[i % 2], (0, -1, 0)))
v.add(box((2 * W + 1, .5, .6), (0, 1.1, 11.85), .1, col=GD_D)); v.build(ao=.4, reach=.7, ground=False, rays=16)

# ------------------------------------------------------------------ lamps on stands, and the cannons for the confetti
sp = Model('spot'); sp.add(loft([R((0, .42, 0), .20, col=NV_D), R((0, .30, 0), .30, col=NV), R((0, -.22, 0), .36, col=GD_D), R((0, -.30, 0), .42, col=GD), R((0, -.40, 0), .43), R((0, -.39, 0), .34, col=C('#fff0c4', 'hot')), R((0, -.385, 0), .30)], 8, NV)); sp.add(join(box((.10, .16, .62), (.45, 0, -.26), .03, col=GD_D), box((.10, .16, .62), (-.45, 0, -.26), .03, col=GD_D), box((1.0, .2, .10), (0, 0, -.60), .03, col=GD_D))); sp.build(ao=.4, ground=False)
po = Model('pole'); po.add(tube([(0, 0, -.62), (0, 0, -3.3)], [.07, .09], 6, NV_L)); [po.add(tube([(0, 0, -2.6), (cos(k * 2.094) * .8, sin(k * 2.094) * .8, -3.5)], .06, 5, NV)) for k in range(3)]; po.build(ao=.3, ground=False)
ca = Model('cannon'); ca.add(loft([R((0, 0, 0), .24, col=GD_D), R((0, 0, .12), .27, col=COR, turn=6), R((0, 0, .42), .30, col=CRE, zig=.05, turn=10), R((0, 0, .62), .33, col=COR, zig=.05, turn=10), R((0, 0, .86), .38, col=GD, turn=12), R((0, 0, 1.0), .42, turn=12), R((0, 0, .98), .34, col=NV_D, turn=12), R((0, 0, .5), .2, turn=12)], 10, COR, flat=True)); ca.build(ao=.5, ground=False)

# ------------------------------------------------------------------ the star behind the sign that has won (tint 1 = main colour, 3 = dark)
bu = Model('burst')
def star(n, a, b, off=0): return [(sin((k + off) * pi / n) * (a if k % 2 == 0 else b), cos((k + off) * pi / n) * (a if k % 2 == 0 else b)) for k in range(2 * n)]
bu.add(plate(star(14, 1.02, .74), .06, .03, C('#ffffff', zone=3), C('#ffffff', zone=3)).move(0, .10, 0)); bu.add(plate(star(14, .86, .62, .5), .08, .035, C('#ffffff', zone=1), C('#ffffff', 'soft', zone=1), bulge=.10).move(0, .03, 0)); bu.build(ao=.25, ground=False)

# ------------------------------------------------------------------ the audience, seen from behind: small Carvings that throw their arms up (origin = their feet)
D1, D2, D3, D4 = '#3a2a66', '#4d3580', '#2c2150', '#5f3f96'
def fan(name, w_, h_, col, dark, head, *more):
    m = Model(name); m.add(loft([R((0, 0, 0), w_ * .30, w_ * .24, col=dark), R((0, 0, h_ * .22), w_ * .40, w_ * .32, turn=10, col=col), R((0, 0, h_ * .50), w_ * .46, w_ * .34, turn=22), R((0, 0, h_ * .66), w_ * .26, w_ * .22, turn=30)], 7, col, flat=True)); m.add(head)
    for x in (-1, 1): m.add(tube([(x * w_ * .40, 0, h_ * .54), (x * w_ * .70, -.02, h_ * .76), (x * w_ * .62, -.05, h_ * 1.06)], [.075, .06, .05], 5, dark)); m.add(chunk((.22, .2, .24), 12, 5 + x, col, (x * w_ * .61, -.05, h_ * 1.14)))
    for x in more: m.add(x)
    m.build(ao=.5, vary=.06)
# their sign: a bean with two eyes, on both sides
SIGN = plate([(-.21, -.17), (.20, -.19), (.23, .16), (.10, .22), (-.22, .17)], .04, .015, '#cdbb98', '#8f7a62')
for d in (-1, 1): SIGN + plate([(-.07, -.13), (.07, -.13), (.12, -.05), (.10, .06), (.06, .13), (-.05, .13), (-.10, .06), (-.12, -.05)], .02, .012, '#ff9d2e', '#d9701e').move(0, d * .028, .01); [SIGN + plate([(-.022, -.034), (.022, -.034), (.022, .034), (-.022, .034)], .012, .004, '#2a1a3a').move(x, d * .043, .045) for x in (-.04, .04)]
fan('fan_a', .80, 1.25, D1, D3, join(chunk((.52, .46, .46), 14, 3, D2, (0, 0, .98)), *[spike((x, .02, 1.12), (x * 1.5, .06, 1.12 + h1), .09, 5, col=D4) for x, h1 in ((-.16, .30), (0, .44), (.16, .30))]))
fan('fan_b', .66, 1.55, D2, D3, join(chunk((.44, .42, .56), 14, 7, D1, (0, 0, 1.24)), spike((-.14, 0, 1.40), (-.40, .04, 1.72), .08, 5, (-.10, 0, 0), col=D4), spike((.14, 0, 1.40), (.40, .04, 1.72), .08, 5, (.10, 0, 0), col=D4)))
fan('fan_c', .98, 1.02, D3, '#231a42', join(chunk((.70, .54, .44), 16, 9, D1, (0, 0, .80)), *[crystal((x, .04, .94), (x * 1.25, .10, 1.18 + (.12 if x == 0 else 0)), .09, 5, .5, .5, D4) for x in (-.22, 0, .22)]), join(SIGN.rot(0, 8, 0).move(.62, -.12, 1.40), tube([(.60, -.06, .95), (.62, -.10, 1.34)], .03, 4, '#6e4030')))
export('wheel')

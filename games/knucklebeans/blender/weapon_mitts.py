"""The mitts "Big Mitts": seven pairs of huge gauntlets, and what they send off -> assets/w_mitts.glb
Every pair is <form>_R and <form>_L. They are built as a right hand in the frame of the punch: points are (b, w, u) = towards the back of the hand, towards the
index finger, where the punch goes. The left one is the mirror image with a few differences: brothers, never twins."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

L = lambda c, t=.35: mix(c, C('#ffffff'), t)
D = lambda c, t=.35: mix(c, C(INK), t)


# ------------------------------------------------------------------ helpers
class Mitt:
    def __init__(self, form, s): self.n, self.s = form + ('_R' if s > 0 else '_L'), s; self.m = Model(self.n)

    def add(self, *parts):
        for p in parts: self.m.add(p if self.s > 0 else p.mirror())

    def done(self, k=1, u=.30, *moving):
        """moving parts: the game needs the mitt without them (<name>_core) and turns them itself"""
        empty(self.n + '_tip', (0, -.30 * k, u * k)); empty(self.n + '_base', (0, .30 * k, u * k))
        if moving: self.m.name = self.n + '_core'; self.m.build(ground=False); self.m.name = self.n; self.add(*moving)
        return self.m.build(ground=False)


def H(pts, col): return hull([(b, -w, u) for b, w, u in pts], col)
def Hs(pts, col): return hull([(b, q * w, u) for b, w, u in pts for q in (1, -1)], col)


def back(outline, b, t, col, edge=None, bev=.02, tilt=0, bulge=0, u=0):
    """a plate that lies on the back of the hand: outline [(w, u)] at the height b; its upper end leans `tilt` degrees towards the palm"""
    return plate([(-w, z) for w, z in outline], t, bev, col, edge, bulge).rot(0, 0, 90).rot(0, -tilt, 0).move(b, 0, u)


def fin(outline, ang, t, col, edge=None, bev=.018):
    """a plate that stands off the wrist: outline [(distance, u)]; ang 0 = on the back of the hand, 90 = on the side of the little finger"""
    return plate(outline, t, bev, col, edge).rot(0, 0, ang)


def drum(rings, n, col, b=0, w=0, **k):
    """rings around the axis of the punch: (u, radius, colour or None, zigzag)"""
    return loft([R((b, -w, r[0]), r[1] * .97, r[1] * 1.03, col=r[2] if len(r) > 2 else None, zig=r[3] if len(r) > 3 else 0) for r in rings], n, col, flat=True, **k)


def arm(pts, col, n=6, ang=0, **k):
    """a bent piece: (distance, w, u, half thickness, half width, colour or None)"""
    return loft([R((p[0], -p[1], p[2]), p[3], p[4], col=p[5] if len(p) > 5 else None) for p in pts], n, col, **k).rot(0, 0, ang)


def jewel(r, b, u, col, frame=None, w=0, n=6):
    """a cut stone on the back of the hand"""
    p = gem(r, r * 1.1, n, col=col).rot(0, 90, 0).move(b, -w, u)
    return p if not frame else join(p, loft([R((0, 0, -r * .5), r * 1.15), R((0, 0, 0), r * 1.42), R((0, 0, r * .22), r * 1.18)], n, frame, flat=True).rot(0, 90, 0).move(b - r * .1, -w, u))


PROF = [(.20, .05), (.262, .20), (.235, .345), (.09, .432), (-.115, .415), (-.235, .31), (-.245, .12), (-.12, .0)]
def fingers(g, col, edge, k=1, t=(.172, .180, .168, .150), up=(0, .022, 0, -.035), grow=(1, 1.05, 1, .90), bev=.036, spread=3.4, prof=PROF):
    """four curled fingers side by side, the index finger first"""
    w = sum(t) / 2 * k
    for i in range(4):
        q = grow[i] * k; g.add(plate([(b * q, u * q + up[i] * k) for b, u in prof], t[i] * k * 1.03, bev * k, col, edge).rot((1.5 - i) * spread, (i % 2) * 2 - 1, 0).move(0, t[i] * k / 2 - w, 0)); w -= t[i] * k


def palm(g, col, k=1): g.add(Hs([(b * k, w * k, u * k) for b, w, u in [(.12, .17, -.14), (-.13, .16, -.14), (.205, .235, -.02), (.255, .255, .16), (.195, .322, .12), (-.17, .305, .12), (-.20, .22, .01)]], col))


def thumb(g, col, k=1, tip=None, fat=1):
    pts = [(.03, .26, -.07, .088), (-.10, .350, .05, .128), (-.262, .292, .195, .130), (-.335, .125, .262, .108), (-.335, .01, .270, .056)]
    g.add(loft([R((b * k, -w * k, u * k), r * k * fat, r * k * fat * .92, turn=i * 9, col=(tip or col) if i > 1 else col) for i, (b, w, u, r) in enumerate(pts)], 6, col))


# ------------------------------------------------------------------ Big Mitts: red leather, bandages, and an iron crown on the knuckles
def base(s):
    g = Mitt('mitts', s); RED, RED_D, WRAP, WRAP_D, STRAP = C('#e8473b'), C('#a3283a'), C('#f9ecd3'), C('#dcc096'), C('#4a2c3a'); IRON, IRON_L = C('#566085', 'metal'), C('#e3ebf7', 'metal')
    palm(g, RED_D); fingers(g, RED, L(RED, .22)); thumb(g, RED, 1, L(RED, .10))
    for i, (w, q) in enumerate(((.250, 1), (.078, 1.07), (-.092, 1), (-.247, .90))):     # iron on every knuckle; the left mitt has lost one
        if s < 0 and i == 2: continue
        g.add(plate([(b * q, u * q) for b, u in ((.262, .20), (.345, .275), (.345, .375), (.235, .505), (.05, .528), (.03, .455), (.19, .42), (.24, .33))], .150 * q, .038, IRON, IRON_L).rot((1.5 - i) * 3.4, 0, 0).move(0, -w, 0))
    if s > 0: g.add(back([(-.30, .30), (.31, .30), (.325, .20), (.245, .02), (.165, .17), (.085, -.06), (0, .145), (-.08, -.01), (-.155, .145), (-.232, .03), (-.305, .17)], .285, .06, IRON, IRON_L, tilt=5))
    else: g.add(back([(-.12, .30), (.31, .30), (.325, .20), (.245, .02), (.165, .17), (.085, -.06), (0, .145), (-.06, .05), (-.13, .19)], .285, .06, IRON, IRON_L, tilt=5), back([(-.30, .19), (-.09, .22), (-.11, -.05), (-.28, -.03)], .265, .05, C('#f0b04a'), C('#ffd98a'), tilt=-6))
    g.add(drum([(-.335, .215, WRAP_D), (-.315, .262, WRAP), (-.255, .272), (-.235, .245, WRAP_D), (-.215, .268, WRAP), (-.155, .262), (-.06, .235, RED_D, .034), (.04, .215)], 8, WRAP).rot(3, -4, 0))
    g.add(drum([(-.162, .262), (-.150, .292), (-.075, .286), (-.062, .25)], 8, STRAP).rot(-6, 5, 0), back([(-.075, -.155), (.075, -.165), (.085, -.07), (-.08, -.06)], .30, .05, C(GOLD, 'gold'), C(GOLD_D, 'gold')))
    return g.done()


# ------------------------------------------------------------------ Rocket Mitts: a rocket lies on the back of the hand, the wrist is its engine
def rocket(s):
    g = Mitt('mitts_a', s); ORA, ORA_D, CREAM, CREAM_D = C('#ff5528', 'satin'), C('#c02f31', 'satin'), C('#fff3dc'), C('#dfc095'); NAVY, NAVY_L, FIRE, GLOW = C('#2a3160', 'metal'), C('#6b7cb8', 'metal'), C('#ffb52e', 'hot'), C('#8ff0ff', 'glow'); k = 1.06
    palm(g, CREAM_D, k); fingers(g, CREAM, C('#ffffff'), k); thumb(g, ORA, k, L(ORA, .12))
    g.add(loft([R((.13, 0, -.17), .15, .19), R((.18, 0, -.07), .20, .262), R((.19, 0, .06), .210, .288, col=CREAM), R((.19, 0, .12), .210, .288, col=ORA), R((.185, 0, .30), .180, .240, col=NAVY, zig=.032), R((.155, 0, .47), .105, .140, col=NAVY_L), R((.115, 0, .62), 0)], 8, ORA, flat=True))
    g.add(jewel(.070, .398, .205, GLOW, NAVY))
    e = drum([(.04, .205), (-.04, .268), (-.12, .232, ORA_D), (-.165, .240, NAVY), (-.32, .318), (-.41, .345)], 8, NAVY); e.inset(lambda c, n: n.z < -.9 and c.z < -.38, .055, -.07, FIRE); g.add(e)
    F = [(.20, .0), (.38, -.12), (.64, -.41), (.635, -.61), (.49, -.53), (.27, -.40)]
    for a, q in ((0, 1.05), (116, .82), (-116, .82)): g.add(fin([(r * q, u * q) for r, u in F], a if s > 0 else -a, .062, ORA, L(ORA, .3)).cut((.505 * q * cos(rad(a)), .505 * q * sin(rad(a)), -.4), (cos(rad(a)), sin(rad(a)), .25), CREAM))
    for w in (1, -1): g.add(drum([(-.27, .050, FIRE), (-.25, .084, NAVY), (-.08, .090, CREAM), (-.03, .094, ORA), (.11, .086), (.27, 0)], 6, NAVY, .13, .372 * w))
    return g.done(k)


# ------------------------------------------------------------------ Fist Squadron: the leader of eight small ones, with wings, a launcher and shark teeth
def mini(k, col, col_d, at, tilt=0):
    """a small fist, just a few cuts"""
    return join(*[H([(b * k * q, (.24 - i * .16 + e) * k, u * k * q) for b, u in PROF[:7] for e in (.075, -.075)], col if i % 2 else col_d).rot((1.5 - i) * 4, 0, 0) for i, q in enumerate((1, 1.07, 1, .88))]).rot(0, tilt, 0).move(at[0], -at[1], at[2])


def squadron(s):
    g = Mitt('mitts_a1', s); BLUE, BLUE_D, YEL, WHITE, WHITE_D = C('#2f66e0', 'satin'), C('#1c2f78', 'satin'), C('#ffc51f'), C('#f6f9ff'), C('#aebbe4'); DARK, CY, MOUTH = C('#1b1f42', 'metal'), C('#8ff4ff', 'hot'), C('#c22b45'); k = 1.14
    palm(g, BLUE_D, k); fingers(g, BLUE, L(BLUE, .3), k); thumb(g, YEL, k, L(YEL, .3))
    # the mouth of the shark: a red jaw over the knuckles with two jagged rows of teeth
    g.add(Hs([(.31, .33, .24), (.365, .27, .33), (.345, .255, .41), (.25, .31, .545), (.06, .27, .560), (.03, .325, .49), (.24, .345, .30)], MOUTH))
    T = lambda n, a, b, z0, z1: [(-w, z0) for w in (a, b)] + [(x, z) for i in range(n * 2 + 1) for x, z in [(-b + (b - a) * i / (n * 2), z1 if i % 2 else z0 * .6 + z1 * .4)]]
    g.add(back([(.33, .245), (.30, .20), (-.30, .20), (-.33, .245), (-.33, .30), (-.24, .40), (-.165, .30), (-.08, .415), (0, .305), (.08, .415), (.165, .30), (.24, .40), (.33, .30)], .368, .05, WHITE, WHITE_D, .014, tilt=-4))
    g.add(plate([(.06, .33), (.02, .30), (.02, -.30), (.06, -.33), (.12, -.33), (.215, -.24), (.13, -.165), (.225, -.08), (.13, 0), (.225, .08), (.13, .165), (.215, .24), (.12, .33)], .05, .014, WHITE, WHITE_D).rot(-90, 0, 0).move(0, 0, .565))
    # the launcher: three tubes, and in each of them somebody who cannot wait
    box = Hs([(.14, .285, -.23), (.34, .245, -.25), (.20, .325, .06), (.47, .265, -.05), (.505, .245, .12), (.475, .255, .235), (.24, .315, .245)], WHITE); box.cut((0, 0, -.10), (.55, 0, -1), BLUE); g.add(box)
    for i, w in enumerate((.185, 0, -.185)): g.add(drum([(.20, .080), (.245, .100), (.275, .098), (.28, .070)], 6, DARK, .375, w), mini(.215, YEL, D(YEL, .12), (.375, w, .285 + (.03 if i == 1 else 0)), 0))
    for z in (-.10, .0): g.add(back([(-.17, z - .06), (0, z + .055), (.17, z - .06), (.17, z + .005), (0, z + .12), (-.17, z + .005)], .497, .04, YEL, L(YEL, .3), .012, tilt=-9 + z * 60))
    e = drum([(.0, .235), (-.09, .295), (-.16, .262, YEL), (-.205, .270, DARK), (-.35, .335), (-.43, .345)], 8, DARK); e.inset(lambda c, n: n.z < -.9 and c.z < -.38, .06, -.07, CY); g.add(e)
    W = [(.24, .15), (.43, .03), (.80, -.34), (.86, -.56), (.74, -.545), (.52, -.36), (.24, -.27)]
    for a, q in ((56, 1), (-56, 1)): ca, sa = cos(rad(a)), sin(rad(a)); w = fin(W, a, .066, BLUE, WHITE); w.cut((.60 * ca, .60 * sa, -.3), (ca, sa, .35), YEL).cut((.69 * ca, .69 * sa, -.3), (ca, sa, .35), BLUE_D); g.add(w)
    return g.done(k)


# ------------------------------------------------------------------ Titan Hands: the hands of a statue that was taller than the mountains
def titan(s):
    g = Mitt('mitts_a2', s); MAR, MAR_L, SH = C('#e6dccb'), C('#fffdf6'), C('#57459a'); GO, GO_L, GO_D = C('#f7b52c', 'gold'), C('#ffe07a', 'gold'), C('#a9651f', 'gold'); VIO = C('#b49bff', 'hot'); k = 1.22
    palm(g, SH, k); fingers(g, MAR, MAR_L, k, bev=.046, spread=2.4); thumb(g, MAR, k, MAR_L, 1.05)
    for i, (w, q) in enumerate(((.305, 1), (.09, 1.06), (-.125, 1), (-.315, .9))):       # gold on every finger
        g.add(plate([(b * q, u * q) for b, u in ((.285, .25), (.365, .33), (.335, .455), (.20, .56), (.0, .580), (-.03, .53), (.17, .49), (.27, .41))], .165, .03, GO, GO_L).rot((1.5 - i) * 2.4, 0, 0).move(0, -w, 0))
    g.add(back([(0, .34), (.27, .24), (.335, .05), (.20, -.10), (0, -.20), (-.20, -.10), (-.335, .05), (-.27, .24)], .325, .10, SH, GO, .045, tilt=2, bulge=.035)); g.add(jewel(.105, .40, .06, VIO, GO))
    for a, l in ((90, .20), (-90, .20), (0, .20), (180, .17)): g.add(back([(-.016, .13), (.016, .13), (.026, .17), (0, .13 + l * .72), (-.026, .17)], .388, .03, VIO, None, .006).move(0, 0, 0).map(lambda v, a=a: V((v.x - abs((v.z)) * .22, v.y * cos(rad(a)) - v.z * sin(rad(a)), v.y * sin(rad(a)) + v.z * cos(rad(a)) + .06))))
    g.add(drum([(-.36, .27, D(MAR, .25)), (-.335, .330, MAR), (-.24, .318), (-.225, .285, GO_D), (-.20, .335, GO), (-.13, .340, GO_L), (-.10, .305, MAR), (.02, .27)], 8, MAR))
    for a in (-104, -52, 0, 52, 104): h = .34 if a == 0 else .27 if abs(a) < 90 else .20; g.add(arm([(.315, 0, -.16, .030, .085), (.375, 0, -.03, .036, .100), (.400 + h * .12, 0, h - .16, 0, 0)], GO if a else GO_L, 4, a))
    for i, a in enumerate((20, 140, 262) if s > 0 else (60, 178, 300)): g.add(ring(.47, .034, 3, 4, MAR if i else GO, .085, a, a + (72 if i < 2 else 54)).rot(5 * (i - 1), 6 - 5 * i, 0).move(0, 0, -.30 + .05 * (i % 2)), ring(.445, .014, 3, 4, VIO, .05, a + 8, a + (64 if i < 2 else 46)).rot(5 * (i - 1), 6 - 5 * i, 0).move(0, 0, -.30 + .05 * (i % 2)))
    return g.done(k)


# ------------------------------------------------------------------ Drill Knuckles
def screw(r0, l, turns, lip, core, col, edge, tip, step=45):
    """a drill: a cone with a sharp thread that winds around it up to the tip; it stands on z = 0"""
    r = lambda t: r0 * (1 - t) ** .88 + .012; cone = loft([R((0, 0, -.03), r0 * .80), R((0, 0, 0), r(0) * .94), R((0, 0, l * .38), r(.38) * .92, turn=20), R((0, 0, l * .74), r(.74) * .95, col=tip, turn=40), R((0, 0, l), 0)], 7, core, flat=True)
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); from kb import _paint_id; N = round(turns * 360 / step); rows = []
    for j in range(N + 1):
        t = j / N * .93; a = rad(j * step); p = lambda q, z: bm.verts.new((cos(a) * q, sin(a) * q, z)); q = lip * min(1, .25 + j / 3) * (1 - t * .72); h = l / turns * .5 * (1 - t * .62); z = t * l
        rows.append((p(r(t) * .90, max(-.02, z - h * .62)), p(r(t) + q, z), p(r(min(1, t + h / l * .8)) * .90, z + h * .55)))
    for a, b in zip(rows, rows[1:]):
        for i, c in ((0, edge), (1, col)): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))[lay] = _paint_id(c)
    for q in (rows[0], rows[-1]): bm.faces.new(q)[lay] = _paint_id(col)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return join(cone, Part(bm, None))
def steel(): return screw(.235, .70, 4.0, .052, C('#8a96b8', 'metal'), C('#c9d3e6', 'metal'), C('#ffffff', 'metal'), C('#ffcf5a', 'gold'))
def plasma(): return screw(.285, .88, 4.0, .072, C('#ff4f86', 'hot'), C('#4a3d6a', 'metal'), C('#ffc49a', 'gold'), C('#ffd9a8', 'hot'))
def cone():
    """the membrane of a loudspeaker: it jumps with every beat"""
    CY, MAG, WHITE, GR = C('#3fe6ff', 'hot'), C('#ff4fd8', 'hot'), C('#f4f1ff'), C('#57488c', 'satin'); return drum([(.0, .335, GR), (.045, .315, WHITE), (.0, .285, WHITE), (-.075, .135, MAG), (.0, .115, MAG), (.050, .0)], 8, WHITE, cap0=False)


def drill(s):
    g = Mitt('mitts_b', s); YEL, YEL_D, DARK, DARK_L = C('#ffb81f', 'satin'), C('#cf7d1c', 'satin'), C('#343a5e', 'metal'), C('#7b88b4', 'metal'); STEEL_, HOT = C('#c9d3e6', 'metal'), C('#ff9a2a', 'hot'); k = 1.0
    palm(g, DARK, k); fingers(g, DARK, DARK_L, .98, up=(-.03, -.01, -.03, -.06)); thumb(g, YEL, k, L(YEL, .25), 1.05)
    cowl = Hs([(.10, .285, -.11), (.30, .215, -.09), (.375, .235, .10), (.355, .225, .29), (.255, .265, .41), (.05, .335, .37), (.06, .350, .05)], YEL)
    a, n1 = V((.2, 0, .02)), V((0, .55, 1)).normalized()
    cowl.cut(a, n1).cut(a + n1 * .085, n1).cut(a + n1 * .170, n1).cut(a + n1 * .255, n1).paint(DARK, lambda c, n: (0 < (c - a).dot(n1) < .085 or .170 < (c - a).dot(n1) < .255) and n.x > .2); g.add(cowl)
    g.add(drum([(.26, .275, DARK), (.36, .335, DARK_L), (.42, .335, YEL), (.445, .315, DARK), (.50, .285, STEEL_), (.525, .245)], 8, DARK))
    for w in (.235, -.235): g.add(arm([(.24, w, .20, .050, .050), (.335, w * 1.18, .19, .058, .058), (.385, w * 1.28, .12, .060, .060, DARK_L), (.40, w * 1.31, .03, .074, .074, HOT), (.40, w * 1.31, .025, .05, .05)], DARK, 6))
    g.add(drum([(-.345, .225, DARK), (-.32, .285, DARK), (-.245, .280, YEL), (-.225, .300), (-.13, .295, DARK, .038), (.0, .23)], 8, DARK)); g.add(back([(-.12, -.31), (.12, -.31), (.09, -.24), (-.09, -.24)], .285, .04, STEEL_, None, .01))
    return g.done(k, .62, steel().move(0, 0, .50))


# ------------------------------------------------------------------ Core Driver: four claws hold a drill that is hot inside
def core(s):
    g = Mitt('mitts_b1', s); GUN, GUN_L, ROSE, ROSE_L, ROSE_D = C('#3a2f54', 'metal'), C('#75659c', 'metal'), C('#e58560', 'gold'), C('#ffc49a', 'gold'), C('#9a4a48', 'gold'); PLA, HOT = C('#ff4f86', 'hot'), C('#ffd9a8', 'hot'); k = 1.12
    palm(g, GUN, k); fingers(g, GUN, GUN_L, k, up=(-.03, -.01, -.03, -.06)); thumb(g, ROSE, k, ROSE_L, 1.05)
    g.add(Hs([(.12, .31, -.10), (.34, .22, -.10), (.43, .235, .09), (.405, .215, .30), (.29, .28, .44), (.06, .375, .40), (.08, .39, .06)], GUN))
    for w in (.17, -.17): g.add(H([(.395, w + .10, -.07), (.395, w - .10, -.07), (.47, w + .075, .09), (.47, w - .075, .09), (.435, w + .07, .29), (.435, w - .07, .29), (.30, w + .09, .44), (.30, w - .09, .44), (.33, w + .11, .05), (.33, w - .11, .05)], ROSE).paint(ROSE_L, lambda c, n: n.x > .5 and n.z > .1))
    for i, u in enumerate((-.015, .085, .185, .275)): g.add(back([(-.050, u - .03), (.050, u - .03), (.050, u + .03), (-.050, u + .03)], .425 - (.03 if i == 3 else 0) + (.012 if i in (1, 2) else 0), .06, PLA, None, .010))
    g.add(drum([(.28, .30, GUN), (.40, .370, GUN_L), (.46, .365, PLA), (.485, .355, GUN), (.55, .320), (.565, .27)], 8, GUN))
    for a in (45, 135, 225, 315): g.add(arm([(.30, 0, .14, .050, .090), (.405, 0, .30, .058, .110), (.475, 0, .52, .056, .092), (.455, 0, .72, .042, .060, ROSE_L), (.365, 0, .93, 0, 0)], ROSE, 5, a))
    g.add(drum([(-.42, .19, PLA), (.02, .22)], 8, PLA))
    for i, (u, r) in enumerate(((-.075, .315), (-.185, .335), (-.295, .355), (-.405, .335))): g.add(drum([(u - .034, r * .80), (u - .016, r), (u + .020, r * .985), (u + .036, r * .78)], 8, ROSE if i == 1 else GUN).rot(0, 0, 11 * i))
    return g.done(k, .75, plasma().move(0, 0, .55))


# ------------------------------------------------------------------ Bass Breakers: two loudspeakers that hit back
def bass(s):
    g = Mitt('mitts_b2', s); INKY, INKY_L, WHITE = C('#33285e', 'satin'), C('#6a55a8', 'satin'), C('#f4f1ff'); CY, MAG, CH = C('#3fe6ff', 'hot'), C('#ff4fd8', 'hot'), C('#cfd8f2', 'metal'); k = 1.08
    palm(g, INKY, k); fingers(g, INKY_L, L(INKY_L, .3), .94, up=(-.06, -.05, -.06, -.08)); thumb(g, WHITE, k, C('#ffffff'), 1.05)
    # the box: eight corners, a bright rim, and a hole for the membrane
    g.add(drum([(.03, .28, INKY), (.17, .395, INKY), (.29, .425, MAG), (.315, .430, INKY), (.40, .435, WHITE), (.50, .420, CY), (.525, .405, WHITE), (.545, .365, INKY), (.47, .330, INKY), (.40, .31)], 8, INKY))
    # a second one on the back of the hand, between two towers of light
    g.add(Hs([(.16, .335, -.20), (.40, .300, -.19), (.455, .285, -.10), (.455, .285, .20), (.40, .30, .30), (.16, .36, .30)], INKY))
    g.add(drum([(.0, .215, WHITE), (.055, .225, CH), (.06, .185, INKY), (.02, .17)], 8, WHITE).rot(0, 90, 0).move(.445, 0, .05))
    for q in (1, -1):
        for i, (h, c) in enumerate(((.20, CY), (.12, MAG))): w = (.252 - .0 * i) * q; g.add(back([(w - .026, -.15 + i * .24), (w + .026, -.15 + i * .24), (w + .026, -.15 + i * .24 + h), (w - .026, -.15 + i * .24 + h)], .468, .03, c, None, .008))
    # two horns that look forward
    for q in (1, -1): g.add(loft([R((.08, -.36 * q, -.10), .050, .055), R((.10, -.47 * q, -.02), .065, .070), R((.12, -.535 * q, .10), .090, .085, col=WHITE), R((.14, -.610 * q, .25), .185, .150, col=MAG), R((.138, -.600 * q, .24), .12, .10)], 6, INKY_L))
    g.add(drum([(-.36, .23, INKY), (-.335, .295, INKY), (-.27, .292, MAG), (-.245, .300, INKY), (-.16, .290, WHITE), (-.10, .285, INKY, .036), (.02, .24)], 8, INKY))
    return g.done(k, .45, cone().move(0, 0, .485), cone().scale(.52).rot(0, 90, 0).move(.485, 0, .05))


# ------------------------------------------------------------------ things they send off
def things():
    m = Model('mitts_mini'); BLUE, YEL, WHITE, DARK = C('#2f66e0', 'satin'), C('#ffc51f'), C('#f6f9ff'), C('#1b1f42', 'metal')        # one of the eight
    m.add(mini(1, BLUE, L(BLUE, .14), (0, 0, 0))); m.add(loft([R((b, -w, u), r, r, col=YEL) for b, w, u, r in ((.0, .27, -.02, .09), (-.24, .30, .17, .13), (-.33, .02, .25, .06))], 5, YEL))
    j = drum([(.10, .24), (-.06, .27, WHITE), (-.14, .22, DARK), (-.34, .27, DARK)], 6, YEL); j.inset(lambda c, n: n.z < -.9 and c.z < -.3, .10, -.08, C('#2f9be8', 'hot')); m.add(j)
    for a in (0, 90, -90): m.add(fin([(.20, .06), (.62, -.34), (.60, -.54), (.24, -.26)], a, .06, YEL if a else WHITE, WHITE, .02))
    m.build(ground=False)
    g = Mitt('mitts_gfist', 1); g.n = 'mitts_gfist'; g.m.name = 'mitts_gfist'; A, B = C('#cfc4ff'), C('#ffffff'); palm(g, A); fingers(g, A, B); thumb(g, A, 1, B); g.add(drum([(-.42, .30, B), (-.36, .335, A), (-.22, .275, B), (-.18, .30, A), (-.08, .25, A), (.0, .22)], 8, A)); g.m.build(ao=.35, ground=False)      # a hand of the titan, closed
    m = Model('mitts_gpalm'); m.add(Hs([(.10, .17, -.17), (-.11, .16, -.17), (.12, .315, .16), (-.12, .31, .16), (.11, .30, .02), (-.14, .28, .0), (.07, .29, .24), (-.07, .29, .24)], A))                                                  # and open
    for i, (w, l) in enumerate(((.24, .94), (.082, 1.06), (-.078, 1.0), (-.232, .80))): m.add(loft([R((.01, -w, .17), .092, .080), R((.03, -w * 1.08, .17 + .24 * l), .088, .078, col=B), R((.0, -w * 1.17, .17 + .46 * l), .072, .066, col=A), R((-.02, -w * 1.19, .17 + .56 * l), .030, .030)], 6, A))
    m.add(loft([R((-.02, -.20, -.10), .09, .09), R((-.06, -.36, .02), .105, .10, col=B), R((-.09, -.47, .17), .090, .085, col=A), R((-.10, -.52, .31), .035, .035)], 6, A)); m.add(drum([(-.42, .30, B), (-.36, .335, A), (-.22, .275, B), (-.18, .30, A), (-.12, .22)], 8, A)); m.build(ao=.35, ground=False)
    m = Model('mitts_mound'); r = random.Random(4); DIRT, DIRT_L, DIRT_D = C('#96694a'), C('#d0a472'), C('#5e4038')                       # broken ground that somebody pushes up from below
    m.add(loft([R((0, 0, -.12), 1.0, .92), R((0, 0, .06), .78, .72), R((.04, 0, .40), .30, .28), R((.05, .02, .50), .10)], 7, DIRT_D, flat=True, jit=.05))
    for i in range(9): a = i * 40 + r.uniform(-9, 9); q = .62 + .16 * (i % 2); m.add(H([(.14, .0, .0), (-.14, .03, -.04), (.17, .24, .02), (-.16, .22, .0), (.10, .05, .13), (-.10, .20, .12), (.03, .30, .06)], (DIRT_L, DIRT, DIRT_L, DIRT_D)[i % 4]).scale(1.25).rot(-34 - 14 * (i % 3), 0, 0).move(0, -q, .04 + .07 * (i % 2)).rot(0, 0, a))
    m.build()
    for n, p in (('mitts_b_drill', steel()), ('mitts_b1_drill', plasma()), ('mitts_b2_cone', cone())): m = Model(n); m.add(p); m.build(ground=False, ao=.5)


for f in (base, rocket, squadron, titan, drill, core, bass):
    for s in (1, -1): f(s)
things(); export('w_mitts')

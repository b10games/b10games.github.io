"""The hammer "Thumper": seven heads on long handles, and the things they throw or raise -> assets/w_hammer.glb"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *

GRIP2 = -.36
BARK, BARK_D, CUT, CUT_D = C('#80503a'), C('#5f3729'), C('#ecc48e'), C('#b9804e')
IRON, IRON_D, CLOTH = C(STEEL, 'metal'), C('#4d5878', 'metal'), C('#2f9c95')


# ------------------------------------------------------------------ helpers: a head lies along Y, its striking face looks to the front
def fwd(rings, n, col, h, **k):
    """a loft that runs from back to front through the head: R((x, up, forward), half width, half height)"""
    return loft(rings, n, col, flat=True, **k).rot(90, 0, 0).move(0, 0, h)


def lump(pts, col, h=0):
    """hull of points (x, forward, up)"""
    return hull([(x, -f, h + u) for x, f, u in pts], col)


def side(outline, t, col, h, x=0, bev=.03, edge=None, tilt=0):
    """a plate that is seen from the side: outline [(forward, up)], thickness t along X"""
    return plate([(-f, u) for f, u in outline], t, bev, col, edge).rot(0, 0, tilt).rot(0, 0, 90).move(x, 0, h)


def split(p, cuts, gap, inner):
    """cuts a stone into pieces and pulls them apart, so that something can shine out of the cracks: [(point, normal)]"""
    l = [p]
    for co, no in cuts:
        no = V(no).normalized(); co = V(co); out = []
        for q in l:
            for keep, s in (('pos', 1), ('neg', -1)):
                r = q.copy().cut(co, no, keep=keep)
                if len(r.bm.faces) < 4: continue
                r.paint(inner, lambda c, n: abs((c - co).dot(no)) < 1e-4); bmesh.ops.recalc_face_normals(r.bm, faces=r.bm.faces); out.append(r.move(no * gap * s / 2))
        l = out
    return join(*l)


def crack(arms, r0=.028):
    """outline of a crack with several arms: [(angle, length)]"""
    a = sorted(arms); o = []
    for i, (w, l) in enumerate(a):
        n = a[(i + 1) % len(a)][0] + (360 if i == len(a) - 1 else 0); o.append((cos(rad(w)) * l, sin(rad(w)) * l)); m = rad((w + n) / 2); o.append((cos(m) * r0, sin(m) * r0))
    return o


def handle(m, z0, z1, col, wrap, r=.060, w=(-.52, .16), end=None, turn=0):
    """a crooked shaft, wound with crossing bandages where the two hands are"""
    m.add(loft([R((0, 0, z0), r * .98, turn=turn), R((.008, .004, z0 + .22), r * .88, turn=turn + 12), R((-.007, .002, w[1] + .10), r * .92, turn=turn - 5), R((.004, 0, (w[1] + z1) / 2 + .1), r * 1.04, turn=turn + 9), R((0, 0, z1), r * 1.24, turn=turn, col=end)], 6, col, flat=True))
    dark = mix(wrap, INK, .28); a, b = w; q = r * 1.24; n = 6; l = (b - a) / n
    p = loft([R((0, 0, a - .012), r * .9), R((0, 0, a), q * 1.05, turn=8), R((0, 0, a + l * 1.6), q * .97, turn=2), R((0, 0, b - l * 1.4), q * 1.02, turn=11), R((0, 0, b), q, turn=5), R((0, 0, b + .012), r * .9)], 7, wrap, flat=True)
    for i in range(1, n): p.cut((0, 0, a + l * i), ((.42 if i % 2 else -.42), .16, 1), dark if i % 2 else wrap)
    m.add(p); m.add(lump([(q * .8, 0, a + l * .7), (q * .8, .035, a + l * 1.1), (q * 1.9, .02, a + l * .35), (q * 1.75, .045, a + l * .05), (q * 1.8, .03, a + l * .2)], wrap))


def teeth(m, n, f0, f1, col, h, rf, t=.035, long=(1, .7, .9, .6), start=0, fill=.96):
    """a crown of pointed plates around the head, from f0 towards f1; rf(angle) -> (half width, half height) there"""
    for i in range(n):
        a = start + 2 * pi * i / n; d = pi / n * fill; f2 = f0 + (f1 - f0) * long[i % len(long)]; p = []
        for q, f in ((a - d, f0), (a + d, f0), (a, f2)): x, y = rf(q); p += [(x, f, y), (x * (1 - t / abs(max(x, y, key=abs))), f, y * (1 - t / abs(max(x, y, key=abs))))]
        m.add(lump(p, col, h))


def oval(w, u, sq=3.2):
    return lambda a: (math.copysign(abs(cos(a)) ** (2 / sq), cos(a)) * w, math.copysign(abs(sin(a)) ** (2 / sq), sin(a)) * u)


def marks(n, tip, base):
    empty(n + '_tip', tip); empty(n + '_base', base); empty(n + '_grip2', (0, 0, GRIP2))


# ------------------------------------------------------------------ Thumper: a log with an iron boot
def thumper():
    m = Model('hammer'); h = 1.10
    handle(m, -.66, h + .42, CUT_D, CLOTH, r=.058, end=CUT)
    m.add(loft([R((0, 0, -.79), .035), R((0, 0, -.76), .090, turn=20), R((0, 0, -.67), .102, turn=10), R((0, 0, -.62), .070)], 6, IRON_D, flat=True))
    log = fwd([R((.004, .008, -.60), .270, .280, turn=6), R((-.01, 0, -.47), .320, .328, turn=0), R((.012, -.008, -.18), .300, .312, turn=8), R((0, .006, .08), .330, .336, turn=2), R((0, 0, .36), .310, .316, turn=5)], 9, BARK, h, stagger=True, jit=.014, seed=5)
    log.simplify(9).paint(BARK_D, lambda c, n: (n.z < -.35 or n.x * .8 + n.z * .35 < -.66) and abs(n.y) < .7)
    log.paint(CUT, lambda c, n: n.y > .8).inset(lambda c, n: n.y > .8, .055, -.018, CUT_D).inset(lambda c, n: n.y > .8 and c.y > .57, .080, .012, CUT); m.add(log)
    m.add(lump([(.02, -.625, -.03), (-.03, -.625, .02), (.25, -.64, .255), (.20, -.64, .31), (.03, -.42, 0), (.21, -.44, .28)], BARK_D, h))                                            # a split in the wood
    boot = fwd([R((0, 0, .29), .372, .378, sq=3.4), R((0, 0, .31), .400, .406, sq=3.4), R((0, 0, .45), .412, .418, sq=3.5, turn=1), R((0, 0, .48), .386, .390, sq=3.4), R((0, 0, .60), .378, .384, sq=3.4), R((0, 0, .67), .300, .306, sq=3.2)], 12, IRON, h, start=.5)
    boot.paint(IRON_D, lambda c, n: -.462 < c.y < -.30 and abs(n.y) < .5); m.add(boot); teeth(m, 12, .33, .02, IRON, h, oval(.366, .372), .05, (1, .62, .86, .55, .95, .7), .12)
    m.add(fwd([R((0, 0, -.43), .325, .334), R((0, 0, -.415), .356, .364, turn=4), R((0, 0, -.315), .358, .366, turn=7), R((0, 0, -.295), .325, .334, turn=5)], 9, IRON_D, h, jit=.004))       # rear band
    m.add(loft([R((0, 0, h - .45), .095), R((0, 0, h - .41), .140, turn=9), R((0, 0, h - .32), .185, turn=3), R((0, 0, h - .26), .170)], 7, IRON, flat=True))                                # collar
    m.add(box((.22, .27, .07), (0, .05, h + .335), .025, (.8, .8), .006, 3, IRON)); m.add(box((.034, .16, .11), (0, 0, h + .44), .010, (1.5, 1), col=IRON_D))                              # plate and wedge
    m.add(tube([(.13, .30, h + .28), (.17, .33, h + .42), (.14, .37, h + .52)], [.026, .018, .012], 4, C('#3fae86')))                                                                     # it still grows
    m.add(spike((0, 0, 0), (0, 0, .30), .088, 4, (0, .04, 0), 3, C('#6bd59a'), flat=.22, full=.35).aim((.55, .25, .60), 20).move(.14, .365, h + .50)); m.add(spike((0, 0, 0), (0, 0, .23), .070, 4, (0, .03, 0), 3, C('#3fae86'), flat=.22, full=.35).aim((-.75, .45, .38), -20).move(.145, .37, h + .50))
    marks('hammer', (0, -.32, h + .40), (0, -.32, h - .38)); return m.build(ground=False)


# ------------------------------------------------------------------ Quakemaul: a cut-out piece of a mountain
ROCK, ROCK_D, SAND, SAND_D, BRONZE, AMBER, LIT = C('#8a7f96'), C('#5a5068'), C('#f0d3a0'), C('#cf9a63'), C('#7a4a35', 'satin'), C('#ff9a12', 'glow'), C('#ff8206', 'glow')


def quakemaul():
    m = Model('hammer_a'); h = 1.18
    handle(m, -.64, h - .10, C('#6e4030'), SAND_D, r=.062)
    m.add(chunk((.22, .22, .24), 12, 5, ROCK_D, (0, 0, -.70), .5)); m.add(loft([R((0, 0, h - .56), .072), R((0, 0, h - .52), .118, turn=12), R((0, 0, h - .40), .175, turn=4), R((0, 0, h - .30), .190)], 7, BRONZE, flat=True))
    body = fwd([R((0, .02, -.40), .25, .24, sq=3), R((0, 0, -.20), .33, .33, sq=3.2, turn=3), R((0, 0, .10), .36, .35, sq=3.4, turn=-2), R((0, -.01, .28), .39, .38, sq=3.6), R((0, -.01, .50), .455, .455, sq=3.8, turn=1), R((0, -.01, .70), .47, .47, sq=3.8), R((0, -.01, .76), .41, .41, sq=3.4)], 10, ROCK, h, jit=.018, seed=8)
    body.simplify(6)
    for y, c in ((-.30, SAND_D), (-.40, SAND), (-.555, SAND_D), (-.60, SAND)): body.cut((0, y, h), (.10, -1, .13), c)                                                                 # layers of the mountain
    m.add(split(body, [((.05, .05, h), (.25, .42, 1)), ((0, -.24, h), (.16, 1, .20)), ((.06, -.45, h + .05), (1, .10, -.35))], .046, LIT))
    m.add(fwd([R((0, .01, -.34), .17, .17), R((0, 0, .0), .28, .28), R((0, 0, .30), .345, .345), R((0, 0, .725), .39, .39)], 6, AMBER, h))                                                # what shines in the cracks
    m.add(lump([(-.20, -.34, .20), (.21, -.34, .18), (-.17, -.34, -.22), (.18, -.34, -.20), (-.15, -.56, .24), (.15, -.56, .22), (-.05, -.88, .23), (.06, -.88, .20), (-.13, -.58, -.10), (.13, -.58, -.12), (.02, -.80, .06)], ROCK_D, h))      # the pick at the back
    for x, f, z, l, r, a, s in ((.03, -.03, .30, .56, .215, -.10, 1), (-.17, .25, .33, .38, .175, .22, 2), (.14, -.28, .21, .40, .165, -.34, 3)):                                      # peaks
        m.add(loft([R((0, 0, -.06), r, r * .92, turn=20 * s), R((.01, 0, l * .45), r * .62, r * .55, turn=20 * s + 16), R((-.02 * s, -.01, l), 0)], 5, ROCK_D if s != 2 else ROCK, flat=True, jit=.012, seed=s).cut((0, 0, l * .60), (.28, .2, 1), SAND).aim((x * .8, -a, 1)).move(x, -f, h + z))
    for s in (-1, 1): m.add(side([(-.18, -.21), (.02, -.27), (.10, -.10), (.13, .17), (-.03, .25), (-.20, .16)], .10, BRONZE, h, .345 * s, .035, SAND_D, 4 * s))
    marks('hammer_a', (0, -.36, h + .50), (0, -.36, h - .44)); return m.build(ground=False)


# ------------------------------------------------------------------ Worldbreaker: two halves of a broken world
BASALT, BASALT_D, GOLDEN = C('#5d5377'), C('#3c3552'), C(GOLD, 'gold')


def worldbreaker():
    m = Model('hammer_a1'); h = 1.30
    handle(m, -.62, h - .02, C('#3c3552'), C('#cf9a63'), r=.068, w=(-.54, .17)); m.add(loft([R((0, 0, .21), .078), R((0, 0, .23), .104), R((0, 0, .29), .104, turn=12), R((0, 0, .31), .076)], 7, GOLDEN, flat=True))
    m.add(loft([R((0, 0, h - .62), .070), R((0, 0, h - .59), .120, turn=8), R((0, 0, h - .47), .150, turn=3), R((0, 0, h - .40), .11), R((0, 0, h - .22), .13)], 7, GOLDEN, flat=True))
    m.add(crystal((0, 0, -.58), (0, 0, -.98), .115, 6, .38, .5, AMBER)); m.add(loft([R((0, 0, -.68), .11), R((0, 0, -.66), .135, turn=10), R((0, 0, -.59), .13, turn=4), R((0, 0, -.56), .08)], 7, GOLDEN, flat=True))
    front = fwd([R((0, 0, .13), .27, .27, sq=3), R((0, 0, .24), .42, .43, sq=3.4, turn=2), R((0, 0, .46), .545, .55, sq=3.8, turn=-1), R((0, 0, .74), .585, .59, sq=4), R((0, 0, .82), .525, .53, sq=3.6)], 10, BASALT, h, jit=.018, seed=3); front.simplify(6)
    front.cut((0, -.60, h), (.05, -1, .07), SAND)
    m.add(split(front, [((.10, -.5, h + .02), (1, .22, .46)), ((-.12, -.5, h - .10), (-.42, .15, 1))], .058, LIT)); m.add(fwd([R((0, 0, .22), .30, .30), R((0, 0, .50), .45, .45), R((0, 0, .785), .49, .49)], 6, AMBER, h))
    m.add(fwd([R((0, 0, .33), .42, .425, sq=3.6), R((0, 0, .36), .555, .56, sq=3.8), R((0, 0, .41), .60, .605, sq=3.9), R((0, 0, .54), .615, .62, sq=3.9), R((0, 0, .575), .53, .535, sq=3.8)], 10, GOLDEN, h, cap0=False, cap1=False)); teeth(m, 8, .40, .10, GOLDEN, h, oval(.50, .505, 3.8), .10, (1, .55), .0, .62)                          # golden band
    for i, (f0, f1, r) in enumerate(((-.15, -.33, .42), (-.33, -.52, .33), (-.52, -.72, .23))):                                                                                             # the back: a stepped temple
        s = fwd([R((0, .02 * i, f1), r * .90, r * .88, sq=4), R((0, .02 * i, f1 + .03), r, r * .97, sq=4), R((0, .02 * i, f0), r * (.72 if i == 0 else 1), r * (.70 if i == 0 else .97), sq=4)], 8, BASALT if i != 1 else BASALT_D, h, jit=.008, seed=i + 1); m.add(s)
        m.add(fwd([R((0, .02 * i, f1 + .055), r * 1.04, r * 1.01, sq=4), R((0, .02 * i, f1 + .10), r * 1.04, r * 1.01, sq=4)], 8, SAND if i < 2 else GOLDEN, h))
    m.add(crystal((0, .02, h - .30), (0, 0, h + .96), .24, 6, .42, .6, C('#ff6400', 'soft'), 4))                                                                                        # its burning heart
    m.add(ring(.30, .035, 9, 4, GOLDEN, .055).rot(0, 0, 10).move(0, 0, h + .38))
    for x, f, u, s, k in ((.24, .22, .78, .20, 1), (-.27, -.10, .82, .17, 2), (.14, -.34, .66, .15, 3), (-.20, .34, .72, .13, 4), (.05, .03, 1.04, .10, 5)): m.add(chunk((s, s * .9, s * 1.15), 10, k, BASALT if k % 2 else SAND, (x, -f, h + u), .45))
    marks('hammer_a1', (0, -.46, h + .58), (0, -.46, h - .54)); return m.build(ground=False)


# ------------------------------------------------------------------ Vulcan: a mountain that spits
OBSID, OBSID_L, LAVA, HOT, ASH = C('#2e2740', 'satin'), C('#51456a', 'satin'), C('#ff4a0c', 'soft'), C('#ffab24', 'glow'), C('#e6d3c2')


def vulcan():
    """a volcano lying on its side: its foot is what hits, its crater looks back at you (and up, when it has come down)"""
    m = Model('hammer_a2'); h = 1.24; RED = C('#8c3a30', 'satin')
    handle(m, -.60, h - .20, C('#4a2430'), ASH, r=.064, w=(-.52, .16)); m.add(loft([R((0, 0, -.92), 0), R((0, 0, -.78), .086, turn=15), R((0, 0, -.68), .130, turn=5), R((0, 0, -.60), .100), R((0, 0, -.57), .06)], 6, OBSID, flat=True)); m.add(loft([R((0, 0, -.672), .140, turn=5), R((0, 0, -.640), .138, turn=5)], 6, LAVA, flat=True))
    m.add(fwd([R((0, .02, -.40), 0, col=HOT), R((0, .02, -.47), .20, .20, turn=5, col=HOT), R((0, .02, -.70), .245, .245, turn=5, zig=.075, col=OBSID_L), R((0, .02, -.68), .315, .315, turn=5, zig=.075, col=OBSID), R((0, .02, -.46), .350, .350, turn=14), R((0, .01, -.16), .405, .405, turn=2), R((0, 0, .14), .495, .495, turn=13), R((0, 0, .36), .600, .600, turn=4), R((0, 0, .41), .560, .560, turn=4)], 10, OBSID, h, jit=.012, seed=4, cap0=False))
    foot = fwd([R((0, 0, .44), .52, .52, turn=8), R((0, 0, .47), .660, .660, turn=8), R((0, 0, .62), .675, .675, turn=3), R((0, 0, .74), .560, .560, turn=6)], 10, OBSID_L, h, jit=.012, seed=9); foot.simplify(5)
    m.add(split(foot, [((.10, 0, h + .06), (1, 0, .55)), ((-.10, 0, h - .08), (-.30, 0, 1))], .058, HOT)); m.add(fwd([R((0, 0, .38), .585, .585), R((0, 0, .50), .600, .600)], 10, HOT, h, cap0=False, cap1=False)); m.add(fwd([R((0, 0, .46), .40, .40), R((0, 0, .70), .46, .46)], 7, HOT, h))
    for a, l, w in ((100, 1, 1.15), (28, .80, .9), (172, .92, 1), (238, .72, .85), (318, 1, 1)):                                                                                              # lava runs down from the crater
        a = rad(a); d = [(.262, -.71, .050), (.342, -.66, .062), (.372, -.42, .070), (.428, -.12, .078), (.520, .16, .088), (.615, .35, .120), (.640, .46, .070)]; k = max(4, round(len(d) * l))
        m.add(loft([R((cos(a + .10 * sin(i * 1.9)) * q, sin(a + .10 * sin(i * 1.9)) * q, f), t * w * (.55 if i == k - 1 else 1), .034, col=HOT if i < 3 else LAVA) for i, (q, f, t) in enumerate(d[:k])], 4, LAVA, side=(-sin(a), cos(a), 0)).rot(90, 0, 0).move(0, 0, h))
    for a, q, l in ((64, .80, 1), (136, .77, .85), (205, .74, .8), (352, .78, .95), (275, .70, .7)):                                                                                       # ridges between the streams
        a = rad(a); o = lambda r, f, t: (cos(a) * r - sin(a) * t, f, sin(a) * r + cos(a) * t); m.add(lump([o(.30, -.52 * l, 0), o(.36, -.50 * l, .03), o(.36, .38, .15), o(.36, .38, -.15), o(q * .74, -.10, .035), o(q * .74, -.10, -.035), o(q, .34, .04), o(q, .34, -.04), o(q * .9, .43, .02)], OBSID if l < .9 else OBSID_L, h))
    for x, u, f, l, w, dx, du in ((.16, .40, .10, .40, .125, .25, 1), (-.22, .36, -.04, .29, .100, -.45, 1)):                                                                             # two small ones
        m.add(loft([R((0, 0, -.12), w * 1.25), R((0, 0, l * .45), w * .92, turn=9), R((0, 0, l), w * .72, turn=3, zig=.03), R((0, 0, l * .90), w * .46, turn=3, col=HOT), R((0, 0, l * .82), 0, col=HOT)], 7, RED, flat=True).aim((dx, .42, du), 0).move(x, -f, h + u))
    m.add(loft([R((0, 0, h - .74), .074), R((0, 0, h - .71), .130, turn=10), R((0, 0, h - .58), .20, turn=4), R((0, 0, h - .40), .22)], 7, RED, flat=True))
    marks('hammer_a2', (0, -.38, h + .56), (0, -.38, h - .50)); return m.build(ground=False)


# ------------------------------------------------------------------ Thunderhead: an anvil with a bolt through it
NAVY, NAVY_D, SILVER, VOLT, VOLT_G = C('#3f55a5', 'metal'), C('#28356f', 'metal'), C('#dfe9fb', 'metal'), C('#ffd21f', 'gold'), C('#ffe45c', 'glow')
BOLT = [(-.98, -.16), (-.50, .13), (-.56, .33), (-.02, .44), (.20, .40), (.08, .10), (.24, -.02), (.10, -.36), (-.14, -.30), (-.06, -.04), (-.40, -.17), (-.34, -.33)]


def thunderhead():
    m = Model('hammer_b'); h = 1.08
    handle(m, -.60, h - .12, C('#2b2f52'), C('#ffc83d'), r=.054, w=(-.50, .15)); m.add(loft([R((0, 0, -.78), 0), R((0, 0, -.69), .078, turn=12), R((0, 0, -.62), .070), R((0, 0, -.58), .048)], 6, SILVER, flat=True))
    head = fwd([R((0, .0, -.16), .17, .19, sq=3.2), R((0, 0, .02), .23, .25, sq=3.6), R((0, 0, .20), .245, .265, sq=3.8), R((0, 0, .235), .29, .31, sq=4), R((0, 0, .47), .315, .335, sq=4), R((0, 0, .535), .245, .265, sq=3.6)], 8, NAVY, h)
    head.paint(SILVER, lambda c, n: c.y < -.20); m.add(head)
    m.add(fwd([R((0, 0, .30), .318, .338, sq=4), R((0, 0, .335), .318, .338, sq=4)], 8, VOLT_G, h, cap0=False, cap1=False))
    b = side(BOLT, .17, VOLT, h + .06, 0, .035, C('#fff0a0', 'gold')); m.add(b)
    for s in (-1, 1):
        m.add(side([(-.12, -.06), (.05, .02), (.16, .26), (-.02, .20), (-.30, .32), (-.20, .10), (-.42, .04)], .055, SILVER, h - .02, .205 * s, .02, None, 7 * s))                       # small wings
        m.add(side([(.36, .17), (.50, .02), (.425, .02), (.47, -.17), (.30, .035), (.385, .035)], .02, VOLT_G, h, .322 * s, .003))                                                         # rune on the block
    m.add(loft([R((0, 0, h - .46), .058), R((0, 0, h - .43), .098, turn=10), R((0, 0, h - .30), .13, turn=2), R((0, 0, h - .22), .15)], 7, SILVER, flat=True))
    marks('hammer_b', (0, -.24, h + .36), (0, -.24, h - .32)); return m.build(ground=False)


# ------------------------------------------------------------------ Stormsinger: a hammer that is a lyre
def stormsinger():
    m = Model('hammer_b1'); h = 1.06; T, T_D, TEAL, CYAN = C('#27457c', 'metal'), C('#1f2f58', 'metal'), C('#1fa8b8', 'metal'), C('#5cecff', 'glow')
    handle(m, -.60, h - .10, C('#1f2f58'), C('#dfe9fb'), r=.056, w=(-.50, .15)); m.add(crystal((0, 0, -.58), (0, 0, -.86), .085, 6, .35, .5, CYAN, 2)); m.add(loft([R((0, 0, -.66), .075), R((0, 0, -.64), .095, turn=9), R((0, 0, -.59), .09), R((0, 0, -.56), .06)], 6, SILVER, flat=True))
    m.add(fwd([R((0, 0, -.44), .20, .19, sq=3.4), R((0, 0, -.24), .185, .185, sq=3.6), R((0, .01, 0), .22, .23, sq=3.8), R((0, 0, .24), .185, .185, sq=3.6), R((0, 0, .46), .20, .19, sq=3.4)], 8, T, h))
    for s in (1, -1):
        k = 1 if s > 0 else .86; g = fwd([R((0, 0, .36), .215, .205, sq=3.6, zig=.03), R((0, 0, .44), .27, .27, sq=3.8), R((0, 0, .66), .30, .30, sq=4), R((0, 0, .725), .235, .235, sq=3.6)], 8, SILVER, 0); g.scale(k); m.add(g.rot(0, 0, 0 if s > 0 else 180).move(0, 0, h))
        m.add(fwd([R((0, 0, .50 * k), .292 * k, .292 * k, sq=3.95), R((0, 0, .535 * k), .294 * k, .294 * k, sq=3.95)], 8, CYAN, 0, cap0=False, cap1=False).rot(0, 0, 0 if s > 0 else 180).move(0, 0, h))
        horn = loft([R((0, -.30 * s, .08), .145, .14), R((0, -.43 * s, .30), .140, .135, turn=10), R((0, -.56 * s, .56), .120, .120, turn=4), R((0, -.55 * s, .82), .100, .102, turn=12), R((0, -.42 * s, 1.03), .080, .080, turn=5), R((0, -.54 * s, 1.30), 0)], 6, T, side=(1, 0, 0)); horn.cut((0, 0, .70), (0, -.5 * s, 1), TEAL).cut((0, 0, .98), (0, -.4 * s, 1), SILVER); m.add(horn.move(0, 0, h))
        for x in (-1, 1): m.add(spike((0, 0, 0), (0, 0, .34), .060, 4, (0, .02, 0), 2, SILVER, flat=.45).aim((x * .42, -.70 * s, .55), 0).move(.07 * x, -.50 * s, h + .56))                  # feathers at the horns
    m.add(side([(.42, 1.00), (.12, .90), (.16, 1.02), (-.42, 1.00), (-.10, 1.08), (-.15, .97)], .045, CYAN, h, 0, .006))                                                                 # lightning between the horns
    for f, u in ((-.20, .96), (0, .99), (.20, .95)): m.add(loft([R((0, -f * .8, .16), .022), R((0, -f * .95, .6), .024), R((0, -f, u), .017)], 4, CYAN).move(0, 0, h))                        # strings
    m.add(loft([R((0, 0, h - .42), .060), R((0, 0, h - .39), .105, turn=10), R((0, 0, h - .27), .15, turn=2), R((0, 0, h - .18), .165)], 7, TEAL, flat=True))
    m.add(crystal((0, -.02, h + .12), (0, -.02, h + .46), .088, 6, .5, .5, CYAN, 3))
    marks('hammer_b1', (0, -.40, h + .62), (0, -.40, h - .24)); return m.build(ground=False)


# ------------------------------------------------------------------ Magnetar: a horseshoe magnet with a dead star between its poles (two looks: it pulls, it pushes)
def magnetar(name, glow, soft, main):
    m = Model(name); h = 1.24; DARK = C('#251c44', 'metal'); G = C(glow, 'glow')
    handle(m, -.60, h - .34, DARK, C(soft), r=.061, w=(-.52, .16)); m.add(gem(.11, .24, 6, (0, 0, -.70), G)); m.add(loft([R((0, 0, -.70), .10), R((0, 0, -.68), .130, turn=9), R((0, 0, -.62), .120), R((0, 0, -.58), .065)], 7, IRON, flat=True))
    path = [(.74, .40, .150), (.50, .43, .168), (.16, .46, .185), (-.18, .40, .205), (-.44, .22, .225), (-.54, 0, .235), (-.44, -.22, .225), (-.18, -.40, .205), (.16, -.46, .185), (.50, -.43, .168), (.74, -.40, .150)]
    u = loft([R((0, -f, z), w * 1.08, w * .92, sq=3.6, turn=(0, 2, -2)[i % 3]) for i, (f, z, w) in enumerate(path)], 8, C(main, 'metal'), side=(1, 0, 0), jit=.006, seed=2)
    m.add(u.move(0, 0, h))
    for s in (1, -1):                                                                                                                                                                       # steel poles with teeth, and a shining line behind them
        p = fwd([R((0, 0, .34), .205, .180, sq=3.6, zig=.055), R((0, 0, .47), .232, .208, sq=3.8), R((0, 0, .74), .240, .214, sq=3.9), R((0, 0, .80), .180, .160, sq=3.6)], 8, C('#e9eefc', 'metal'), h + .415 * s, start=.5); m.add(p)
        m.add(fwd([R((0, 0, .60), .238, .214, sq=3.9), R((0, 0, .63), .238, .214, sq=3.9)], 8, G, h + .415 * s, cap0=False, cap1=False))
        for x in (-1, 1): m.add(side([(.10, -.05), (-.02, .13), (-.36, .02), (-.52, -.16), (-.30, -.10)], .06, DARK, h + .34 * s, .205 * x, .02, None, 0).scale(1, 1, s, (0, 0, h + .34 * s)))
    m.add(blob((.205, .205, .205), (0, -.36, h), 1, .16, 0, 6, C('#0f0a22', 'gem'))); m.add(ring(.31, .040, 11, 4, G, .010).rot(24, -16, 0).move(0, -.36, h)); m.add(ring(.24, .018, 9, 4, C('#ffffff', 'glow'), .010).rot(24, -16, 0).move(0, -.36, h))
    m.add(spike((0, .52, h), (0, 1.02, h + .06), .15, 5, (0, 0, .03), 3, DARK)); m.add(loft([R((0, .60, h - .01), .152), R((0, .66, h), .152)], 7, G))
    r = random.Random(3)
    for i in range(7): s = 1 if i % 2 else -1; m.add(chunk((.07 + r.random() * .07,) * 3, 8, i + 2, IRON_D if i % 3 else IRON, (r.uniform(-.24, .24), -.60 - r.uniform(-.25, .30), h + s * r.uniform(.12, .20) + s * (.50 if i > 3 else 0)), .5))
    m.add(loft([R((0, 0, h - .86), .066), R((0, 0, h - .83), .115, turn=10), R((0, 0, h - .72), .16, turn=2), R((0, 0, h - .60), .175)], 7, IRON, flat=True))
    return m, h


def magnetars():
    m, h = magnetar('hammer_b2', '#c85bff', '#7a5bd6', '#5a3fc0'); marks('hammer_b2', (0, -.40, h + .54), (0, -.40, h - .50)); m.build(ground=False)
    m, h = magnetar('hammer_b2x', '#ff7a2e', '#b8523f', '#b23a5e'); marks('hammer_b2x', (0, -.40, h + .54), (0, -.40, h - .50)); m.build(ground=False)


# ------------------------------------------------------------------ things
def column(name, seed, hh, w):
    """a pillar of rock that the maul pushes out of the ground (it goes on below, so that it can lean)"""
    r = random.Random(seed); m = Model(name)
    for i, (x, y, k, s) in enumerate(((0, 0, 1, 1), (.46, .16, .66, .74), (-.40, .22, .52, .66), (.08, -.44, .40, .60))):
        t = hh * k; q = w * s; a = r.uniform(0, 60); p = loft([R((x * w * 1.6, y * w * 1.6, -.5), q * 1.12, turn=a), R((x * w * 1.6, y * w * 1.6, t * .5), q, turn=a + 6), R((x * w * 1.62, y * w * 1.6, t), q * .94, turn=a + 3), R((x * w * 1.62, y * w * 1.6, t + .05), q * .72, turn=a + 3)], 6, ROCK if i % 2 else ROCK_D, flat=True, jit=.02, seed=seed + i)
        p.cut((0, 0, t * .80), (r.uniform(-.25, .25), r.uniform(-.25, .25), 1), SAND_D).cut((0, 0, t * .90), (r.uniform(-.2, .2), r.uniform(-.2, .2), 1), SAND); m.add(p)
    m.add(loft([R((0, 0, .02), w * 1.30, turn=10), R((0, 0, .10), w * 1.0)], 7, AMBER, flat=True)); m.build(ao=.5)


def continent():
    """a piece of the ground, about four metres wide, torn out: flat above, roots of rock below"""
    m = Model('continent'); r = random.Random(9); n = 9; top = [(cos(2 * pi * i / n) * r.uniform(1.75, 2.25), sin(2 * pi * i / n) * r.uniform(1.75, 2.25)) for i in range(n)]
    body = lump([(x, y, .30) for x, y in top] + [(x * 1.04, y * 1.04, .02) for x, y in top] + [(x * .80, y * .80, -.55) for x, y in top] + [(x * .42 + .1, y * .42, -1.15) for x, y in top[::2]] + [(.2, .1, -1.55), (-.15, -.1, -1.45)], ROCK_D)
    body.cut((0, 0, -.62), (.12, .06, 1), ROCK).cut((0, 0, -.28), (-.06, .10, 1), SAND_D).cut((0, 0, -.02), (.05, .04, 1), SAND)
    m.add(split(body, [((.3, 0, 0), (1, .5, .15)), ((-.5, .3, 0), (-.35, 1, .2)), ((.0, -.7, 0), (.45, 1, -.2))], .12, LIT)); m.add(lump([(x * .82, y * .82, .20) for x, y in top] + [(x * .62, y * .62, -.55) for x, y in top] + [(0, 0, -1.2)], AMBER))
    for x, y, k, s in ((.7, .8, .8, 1), (-.9, .5, .55, 2), (-.3, -1.0, .65, 3), (1.1, -.5, .45, 4)): m.add(loft([R((0, 0, -.1), .34 * k + .1, turn=s * 17), R((.03, 0, k * .55), .22 * k + .06, turn=s * 17 + 12), R((.05 * s, 0, k), 0)], 5, ROCK if s % 2 else ROCK_D, flat=True).cut((0, 0, k * .58), (.2, .1, 1), SAND).move(x, y, .28))
    m.build(ground=False, ao=.55)


def lava_things():
    m = Model('lavarock'); b = chunk((.86, .80, .78), 18, 6, OBSID, boxy=.35); m.add(split(b, [((.03, 0, .02), (1, .4, .3)), ((0, .05, 0), (-.3, 1, .5)), ((0, 0, -.06), (.3, -.4, 1))], .10, C('#ff7a1c', 'glow'))); m.add(blob((.30, .29, .28), sub=1, col=C('#ff8a2a', 'glow'))); m.build(ground=False)
    m = Model('vent'); n = 8; m.add(loft([R((0, 0, -.25), 1.02, turn=5), R((0, 0, .02), .92, turn=5), R((.02, 0, .26), .62, turn=14), R((.0, .02, .50), .40, turn=6, zig=.06), R((0, .02, .40), .27, turn=6, col=HOT), R((0, .02, .33), 0)], n, OBSID, flat=True, stagger=False, jit=.03, seed=4))
    for a, l in ((.3, 1), (2.2, .8), (4.1, .95), (5.3, .6)): m.add(loft([R((cos(a) * .36, sin(a) * .36, .46), .055, .03), R((cos(a) * .60, sin(a) * .60, .29), .075, .03), R((cos(a + .1) * .92 * l, sin(a + .1) * .92 * l, .06), .085, .03), R((cos(a + .1) * 1.16 * l, sin(a + .1) * 1.16 * l, .0), .02, .02)], 4, C('#ff7a22', 'glow'), side=(-sin(a), cos(a), 0)))
    for a, k in ((1.2, .5), (3.2, .65), (4.8, .42)): m.add(spike((cos(a) * .72, sin(a) * .72, -.05), (cos(a) * .98, sin(a) * .98, k), .17, 5, (0, 0, 0), 2, OBSID_L))
    m.build()
    m = Model('volcano'); m.add(loft([R((0, 0, -.8), 3.5, turn=5), R((0, 0, .0), 3.2, turn=5), R((.05, 0, .75), 2.35, turn=14), R((-.03, .02, 1.70), 1.55, turn=4), R((.0, .02, 2.45), 1.08, turn=12), R((0, 0, 2.75), 1.05, turn=8, zig=.16), R((0, 0, 2.40), .74, turn=8, col=HOT), R((0, 0, 2.25), 0)], 11, OBSID, flat=True, stagger=True, jit=.07, seed=3))
    for a, l, w in ((.2, 1, 1), (1.5, .8, .8), (2.6, 1.05, 1.1), (3.9, .7, .8), (5.0, .95, 1)): m.add(loft([R((cos(a) * .98, sin(a) * .98, 2.62), .15 * w, .06), R((cos(a + .06) * 1.42, sin(a + .06) * 1.42, 1.86), .20 * w, .09), R((cos(a) * 2.30, sin(a) * 2.30, .86), .24 * w, .10), R((cos(a - .06) * 3.15 * l, sin(a - .06) * 3.15 * l, .10), .30 * w, .10), R((cos(a - .06) * 3.6 * l, sin(a - .06) * 3.6 * l, .0), .05, .05)], 5, LAVA, side=(-sin(a), cos(a), 0)))
    for a, k, q in ((.9, 1.5, 2.7), (2.0, 1.1, 2.9), (3.3, 1.7, 2.6), (4.5, 1.2, 2.9), (5.7, 1.4, 2.7)): m.add(spike((cos(a) * q, sin(a) * q, -.2), (cos(a) * (q + .55), sin(a) * (q + .55), k), .48, 5, (0, 0, 0), 3, OBSID_L, tipcol=C('#8c3a30'), at=.6, seed=int(a * 9), jit=.03))
    m.build()


def storm_things():
    m = Model('cloud'); TOP, MIDC, LOW = C('#a9b8e6'), C('#6675b4'), C('#3b4380')                                                                                                           # flat below, towers above
    for x, y, z, a, b, c, s in ((0, 0, .10, .86, .62, .60, 1), (.46, .06, .02, .62, .50, .44, 2), (-.48, -.03, .03, .66, .50, .48, 3), (.14, -.24, .04, .52, .42, .40, 4), (-.14, .22, .22, .58, .46, .52, 5), (.74, 0, -.04, .34, .32, .26, 6), (-.76, .05, -.04, .36, .34, .28, 7)):
        m.add(chunk((a, b, c), 16, s, MIDC, (x, y, z), .30).cut((0, 0, z + c * .16), (.12, -.1, 1), TOP).cut((0, 0, z - c * .20), (.08, .1, -1), LOW))
    m.add(side([(-.02, .16), (.13, .15), (.05, -.02), (.15, -.03), (-.10, -.34), (-.02, -.09), (-.12, -.08)], .06, C('#fff2a0', 'glow'), -.30, 0, .008).rot(0, 0, 90)); m.build(ground=False, ao=.5)
    m = Model('star'); r = random.Random(5); D = C('#120a26', 'gem'); m.add(blob((.62, .62, .62), sub=2, jit=.12, flat=16, seed=3, col=D))
    for i in range(12): a = i * 2.39996; z = 1 - 2 * (i + .5) / 12; q = math.sqrt(1 - z * z); d = V((cos(a) * q, sin(a) * q, z)); m.add(spike(d * .45, d * r.uniform(.86, 1.18), .16, 4, (0, 0, 0), 1, D))
    m.add(ring(1.18, .13, 15, 4, C('#c85bff', 'glow'), .022, jit=.03).rot(18, 10, 0)); m.add(ring(.92, .055, 13, 4, C('#ffffff', 'glow'), .018, jit=.02).rot(18, 10, 0)); m.build(ground=False, ao=0)


def scrap():
    """a piece of iron that circles around the magnet"""
    m = Model('iron'); m.add(chunk((.40, .30, .56), 12, 4, IRON, boxy=.35)); m.add(box((.50, .10, .34), (.10, .06, .02), .03, (.7, .8), .01, 2, IRON_D).rot(18, 24, 30)); m.add(spike((0, 0, .1), (-.08, .06, .56), .13, 4, (.05, 0, 0), 2, IRON_D)); m.add(gem(.10, .16, 5, (-.06, -.16, -.08), C('#c85bff', 'glow'))); m.build(ground=False)


if __name__ == '__main__':
    for f in (thumper, quakemaul, worldbreaker, vulcan, thunderhead, stormsinger, magnetars): f()
    column('pillar1', 3, 1.35, .30); column('pillar2', 8, 1.05, .34); continent(); lava_things(); storm_things(); scrap()
    export('w_hammer')

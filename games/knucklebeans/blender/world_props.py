"""Things that stand in the world many times -> assets/world_props.glb (one object each, on z = 0)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_kit import *

TURF, TURF_L, TEAL = '#6fbd62', '#a9d35f', '#3fa583'
CREAM, BAND, CREAM_D = '#f1dfc0', '#d9a98a', '#b98a72'
CORAL, CORAL_L, CORAL_D, BARK, BARK_D = '#ff8d85', '#ffc2b0', '#dd6470', '#9a6a55', '#6b4742'


def tones(p, main, top, low, hi=.5, lo=-.25):
    """light faces on top, dark ones below"""
    p.bm.normal_update(); return p.paint(main).paint(top, lambda c, n: n.z > hi).paint(low, lambda c, n: n.z < lo)


# ------------------------------------------------------------------ Dawnfield
def tier(r, h, at, cols, n=12, seed=1, teeth=.2, tilt=(0, 0), ry=None, top=.3):
    """a cut cloud of leaves: jagged teeth hang down all around, light on top, dark below"""
    q = random.Random(seed); S = [1 + q.uniform(-.13, .13) for _ in range(n)]; S2 = [v * q.uniform(.93, 1.05) for v in S]; ry = ry or r; t = q.uniform(0, 90)
    p = loft([R((0, 0, .06 * h), r * .5, ry * .5, col=cols[2], turn=t), R((0, 0, -.10 * h), r * .99, ry * .99, col=cols[0], turn=t, shape=S, zig=teeth), R((0, 0, .34 * h), r * .95, ry * .95, col=cols[0], turn=t, shape=S, zig=-teeth * .45), R((r * .04, 0, .74 * h), r * .66, ry * .66, col=cols[1], turn=t, shape=S2), R((r * .06, 0, h), r * top, ry * top, col=cols[1], turn=t)], n, cols[0], flat=True)
    p.bm.normal_update(); p.paint(cols[2], lambda c, m: m.z < -.35); return p.rot(tilt[0], tilt[1], 0).move(at)


def crown(size, seed, at, cols, n=22, boxy=.3): return tones(chunk(size, n, seed, cols[0], boxy=boxy), *cols).move(at)


def blossom(kind):
    """a blossom tree: a crooked trunk that forks, and a few jagged clouds of blossom one above the other"""
    c, l = (CORAL, '#ffb5a7', CORAL_D), ('#ffa598', '#ffd0c0', '#ee7a7c'); P = []
    if kind == 'a':       # wide and old
        P += [loft([R((0, 0, -.3), .66, .60, col=BARK_D), R((.02, 0, .25), .42, .39, turn=12), R((.14, .05, 1.1), .30, .28, col=BARK, turn=30), R((-.02, .1, 2.0), .28, .25, turn=45), R((-.25, .08, 2.9), .22, .2, turn=60)], 7, BARK)]
        P += [tube([(-.05, .1, 1.9), (.65, -.15, 2.6), (1.35, -.25, 3.2)], [.19, .16, .1], 5, BARK), tube([(-.2, .08, 2.5), (-1.0, .3, 3.0), (-1.5, .35, 3.5)], [.18, .14, .09], 5, BARK), spike((0, 0, .25), (.95, -.4, -.1), .22, 5, col=BARK_D), spike((0, 0, .25), (-.75, -.6, -.1), .22, 5, col=BARK_D), spike((0, 0, .25), (-.2, .9, -.1), .2, 5, col=BARK_D)]
        P += [tier(1.75, 1.15, (1.45, -.3, 3.0), c, 12, 5, .2, (4, 9)), tier(1.6, 1.05, (-1.75, .4, 3.25), c, 12, 8, .2, (-3, -9)), tier(2.05, 1.35, (-.2, .1, 3.95), c, 14, 11, .22, (3, -3)), tier(1.2, .95, (.35, -.1, 5.05), l, 10, 21, .17, (-4, 6))]
    elif kind == 'b':     # tall and slim
        P += [loft([R((0, 0, -.3), .5, .46, col=BARK_D), R((0, 0, .22), .32, .3, turn=15), R((-.12, .0, 1.4), .23, .21, col=BARK, turn=30), R((.08, .05, 2.7), .2, .18, turn=45), R((.12, 0, 4.4), .12, .11, turn=60)], 6, BARK), tube([(.02, .03, 2.0), (-.6, .15, 2.7)], [.12, .07], 5, BARK), spike((0, 0, .2), (.7, -.35, -.1), .17, 5, col=BARK_D), spike((0, 0, .2), (-.6, -.3, -.1), .17, 5, col=BARK_D)]
        P += [tier(.8, .7, (-.75, .2, 2.65), c, 10, 4, .14, (0, -10)), tier(1.45, 1.05, (.1, 0, 3.25), c, 12, 31, .19, (3, 3)), tier(1.15, .95, (.15, 0, 4.15), c, 12, 14, .17, (-3, -4)), tier(.78, .95, (.15, 0, 4.95), l, 10, 9, .14, (2, 3), top=.12)]
    else:                 # young, bent by the wind
        P += [loft([R((0, 0, -.25), .36, .34, col=BARK_D), R((.02, 0, .2), .22, .21, turn=15), R((.18, 0, 1.1), .16, .15, col=BARK, turn=30), R((.55, .05, 2.2), .12, .11, turn=50)], 6, BARK), tube([(.2, 0, 1.2), (-.25, .05, 1.8)], [.1, .06], 4, BARK)]
        P += [tier(.75, .6, (-.35, .1, 1.75), c, 10, 6, .13, (0, -8)), tier(1.3, .9, (.65, .05, 2.15), c, 12, 17, .18, (0, 8)), tier(.85, .75, (.95, 0, 2.95), l, 10, 12, .14, (0, 10))]
    return join(*P)


def bush(kind):
    c = (TEAL, '#63c08c', '#2b7f74') if kind == 'a' else ('#5fb45e', '#93d064', '#3a8f62')
    q = [((1.5, 1.3, 1.0), 4, (0, 0, .36)), ((1.0, .95, .75), 9, (.75, -.2, .24)), ((.8, .8, .6), 7, (-.7, .15, .2))] if kind == 'a' else [((1.1, 1.0, .85), 15, (0, 0, .3)), ((.75, .7, .55), 3, (.5, .25, .18))]
    P = [crown(s, k, a, c, 18) for s, k, a in q]
    if kind == 'a': P += [gem(.09, .16, 5, (x, y, z), CORAL) for x, y, z in ((.25, -.45, .72), (-.3, -.35, .66), (.85, -.5, .42), (.1, .2, .9), (-.75, -.15, .5))]
    return join(*P)


def tuft(kind, cols, n=6, h=.55, lean=.5, w=.06):
    """a few cut blades of grass"""
    r = random.Random(kind); P = []
    for i in range(n):
        a = 2 * pi * (i + r.uniform(-.3, .3)) / n; l = r.uniform(.25, 1) * lean * h; k = h * r.uniform(.6, 1.1); b = V((cos(a) * .07, sin(a) * .07, -.06)); t = b + V((cos(a) * l, sin(a) * l, k)); s = V((-sin(a), cos(a), 0)) * w * r.uniform(.8, 1.25); m = b.lerp(t, .5) + V((0, 0, k * .1))
        bm = bmesh.new(); f = bm.faces.layers.int.new('c'); v = [bm.verts.new(p) for p in (b - s, b + s, m + s * .75, t, m - s * .75, b + V((cos(a), sin(a), 0)) * w * .9)]; q = kb._paint_id(cols[i % len(cols)])
        for ids in ((0, 1, 2, 4), (4, 2, 3), (1, 5, 2), (5, 0, 4), (5, 4, 3), (5, 3, 2)): x = bm.faces.new([v[j] for j in ids]); x[f] = q
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); P.append(Part(bm, None))
    return join(*P)


def flower(seed, col, mid='#ffe27a', n=3):
    """three cut stars on stems"""
    r = random.Random(seed); P = []
    for i in range(n):
        a = 2 * pi * i / n + r.uniform(-.4, .4); x, y, h = cos(a) * .2, sin(a) * .2, r.uniform(.28, .5); s = r.uniform(.12, .16)
        P.append(loft([R((x * .3, y * .3, -.05), .024), R((x, y, h), 0)], 3, '#4f9a57', cap0=False))
        P.append(loft([R((0, 0, -.05), 0), R((0, 0, .03), s, shape=[1.2, .5] * 5), R((0, 0, -.005), s * .3, col=mid), R((0, 0, .04), 0)], 10, col, flat=True).rot(r.uniform(-30, 5), r.uniform(-25, 25), 0).move(x, y, h))
    return join(*P)


def stone(kind):
    if kind == 'a': return join(boulder((1.5, 1.2, 1.1), 3, CREAM, '#fbeed5', BAND), boulder((.7, .6, .5), 9, BAND, CREAM).move(.95, -.35, 0))
    if kind == 'b': return boulder((.95, .8, .6), 14, CREAM, '#fbeed5', BAND, 14)
    return join(boulder((2.7, 2.1, 2.2), 27, CREAM, '#fbeed5', BAND, 22).cut((0, 0, 1.18), (.22, -.1, 1), TURF).paint(TURF_L, lambda c, n: c.z > 1.2 and n.z > .7), boulder((1.2, 1.1, .9), 6, BAND, CREAM).move(1.45, -.6, 0))


def reed():
    P = [tuft(5, ['#58a96a', '#8cc85f'], 7, 1.15, .28, .05)]
    for x, y, h in ((.08, .03, 1.25), (-.12, .06, 1.05), (.02, -.12, 1.38)): P += [tube([(x, y, 0), (x * 1.5, y * 1.5, h - .25)], [.018, .015], 3, '#6aa95f', cap0=False), loft([R((x * 1.5, y * 1.5, h - .28), .02), R((x * 1.55, y * 1.55, h - .2), .05), R((x * 1.65, y * 1.65, h), .045), R((x * 1.7, y * 1.7, h + .08), 0)], 5, '#8a5a4a')]
    return join(*P)


# ------------------------------------------------------------------ Amber Gorge
SAND, TER, TER_D, MAR, CRE, ORA = '#e0a868', '#b9512f', '#94402f', '#7a2e3b', '#f8dca6', '#dd7a3d'
TL, TL_L, TL_D, CYAN, DEAD = '#2fa79a', '#55c7b0', '#1f7a78', C('#3df0e6', 'soft'), '#f0e4d2'


def rib(path, r, n=10, col=TL, light=TL_L):
    """a cactus limb: ridges and grooves"""
    p = loft([R(q, k, turn=5 * i, shape=[1.12, .86]) for i, (q, k) in enumerate(zip(path, r))], n, col); p.bm.normal_update(); return p


def cactus(kind):
    if kind == 'a':       # the tall one with arms
        P = [rib([(0, 0, -.3), (.02, 0, .6), (-.03, .02, 1.9), (.05, 0, 3.0), (.06, 0, 3.6), (.06, 0, 3.85)], [.34, .44, .47, .44, .3, .08])]
        P += [rib([(.25, 0, 1.3), (.75, -.05, 1.35), (.98, -.05, 1.75), (1.0, -.05, 2.5), (1.0, -.05, 2.75)], [.2, .25, .28, .25, .07], 8), rib([(-.25, .05, 1.8), (-.7, .1, 1.85), (-.88, .1, 2.2), (-.9, .1, 2.75), (-.9, .1, 2.95)], [.18, .22, .24, .2, .06], 8)]
        for x, y, z, r in ((.06, 0, 3.85, .3), (1.0, -.05, 2.75, .22)): P.append(loft([R((x, y, z - .06), .04), R((x, y, z + .14), r, shape=[1.2, .55] * 5), R((x, y, z + .10), r * .4, col='#ffe27a'), R((x, y, z + .2), 0)], 10, '#ff7a6b', flat=True))
        return join(*P)
    P = []; r = random.Random(3); n = 7          # a rosette of thick cut blades
    for i in range(n + 4):
        a = i * 2.39996; k = i / (n + 3); l = 1.25 - .55 * k; t = V((cos(a) * l * (1 - k * .62), sin(a) * l * (1 - k * .62), .30 + .95 * k)); P.append(spike((cos(a) * .12, sin(a) * .12, .02), t,   .27, 4, (cos(a) * .12, sin(a) * .12, -.10), 2, TL if i % 2 else TL_L, C('#ff8a5c'), .78, .03, .42, full=.55))
    return join(*P)


def dead(kind):
    d = '#cdbba8'
    if kind == 'a':
        P = [loft([R((0, 0, -.3), .5, .44, col=d), R((.03, 0, .3), .3, .27, turn=12), R((.22, .03, 1.4), .24, .22, col=DEAD, turn=25), R((.05, .1, 2.6), .2, .18, turn=40), R((-.35, .12, 3.7), .13, .12, turn=55), R((-.45, .05, 4.9), 0)], 6, DEAD)]
        P += [tube([(.18, .05, 1.5), (.9, -.15, 2.3), (1.25, -.2, 3.2), (1.75, -.25, 3.9)], [.16, .12, .08, .01], 5, DEAD), tube([(.95, -.15, 2.4), (1.6, .1, 2.6), (2.15, .15, 3.05)], [.09, .06, .01], 4, DEAD), tube([(.0, .1, 2.7), (-.75, .35, 3.1), (-1.35, .4, 3.0), (-1.75, .5, 3.4)], [.13, .09, .06, .01], 5, DEAD), tube([(-.3, .1, 3.6), (.2, -.2, 4.2), (.35, -.3, 4.8)], [.09, .06, .01], 4, DEAD)]
        return join(*P, *[spike((0, 0, .2), (cos(a) * .95, sin(a) * .95, -.08), .15, 4, col=d) for a in (.4, 2.3, 4.4)])
    return join(loft([R((-1.6, 0, .25), .38, .36, col=d), R((-.7, .06, .3), .3, .28, turn=15), R((.7, -.05, .42), .22, .2, col=DEAD, turn=30), R((1.7, .1, .8), .13, .12, turn=45), R((2.4, .0, 1.35), 0)], 6, DEAD, side=(0, 0, 1)), tube([(.4, 0, .45), (.8, .5, .95), (.9, .8, 1.6)], [.13, .08, .01], 5, DEAD), tube([(1.2, 0, .6), (1.5, -.5, 1.0), (1.9, -.8, 1.15)], [.1, .06, .01], 4, DEAD), *[spike((-1.5, 0, .25), (-1.95, sin(a) * .8, .3 + cos(a) * .7), .13, 4, col=d) for a in (.2, 1.5, 2.8, 4.6)])


STRATA = [(-9, MAR), (.55, TER_D), (1.35, TER), (2.3, CRE), (2.65, ORA), (4.0, TER)]
def rock(kind):
    if kind == 'a': return join(bands(boulder((2.9, 2.3, 2.5), 31, TER, n=22), [(-9, MAR), (.45, TER), (1.05, CRE), (1.28, ORA)]), bands(boulder((1.3, 1.1, 1.0), 8, TER), [(-9, TER_D), (.4, ORA)]).move(1.5, -.75, 0))
    if kind == 'b': return bands(boulder((1.0, .8, .75), 12, TER, n=14), [(-9, TER_D), (.3, ORA)])
    P = []; z = -.1; q = random.Random(6)          # balanced stones
    for i, (w, h, c) in enumerate(((2.0, 1.15, MAR), (1.35, .75, CRE), (1.65, .95, TER), (.95, .6, ORA))): P.append(chunk((w, w * .85, h), 16, 40 + i, c, boxy=.6).rot(q.uniform(-7, 7), q.uniform(-7, 7), i * 50).move(q.uniform(-.12, .12), q.uniform(-.12, .12), z + h / 2)); z += h * .86
    return join(*P)


def gems(kind, main, light, dark, big=2.4):
    """a cluster of crystals out of a dark stone"""
    r = random.Random(len(kind) * 7 + ord(kind[-1])); P = [boulder((1.5, 1.2, .7), 5, dark, n=14)]
    for i, (a, t, h, w) in enumerate(((0, 6, 1, .34), (60, 26, .72, .27), (150, 30, .6, .24), (230, 24, .8, .28), (310, 34, .5, .2), (20, 48, .38, .16), (190, 52, .34, .15))[:7 if kind == 'a' else 4]):
        d = V((sin(rad(t)) * cos(rad(a)), sin(rad(t)) * sin(rad(a)), cos(rad(t)))); b = V((cos(rad(a)), sin(rad(a)), 0)) * t * .009; P.append(crystal(b - d * .2, b + d * h * big, w * big / 2.4, 6, .66, .7, light if i % 3 == 1 else main, 3 + i))
    return join(*P)


def mask(k, w, h, c, e):
    """one carved face of a totem. c: main, second, light; e: colour of the eyes"""
    a, b, l = c; d = w * .82; P = [box((w, d, h), (0, 0, h / 2), .12, (.94, .94), .03, k, a), box((w * 1.1, d * 1.08, .14), (0, 0, .05), .04, col=b, seed=k)]; y = -d / 2
    if k == 0:    # the angry one: heavy brows, beak
        for s in (-1, 1): P += [box((w * .46, .22, h * .17), (0, 0, 0), .04, col=l).rot(0, s * 17, 0).move(s * w * .24, y - .05, h * .74), box((w * .24, .1, h * .15), (0, 0, 0), .03, col=e).rot(0, s * 10, 0).move(s * w * .25, y - .02, h * .57), plate([(0, 0), (.75, .18), (1.15, .62), (.62, .52), (.78, .92), (.12, .62)], .16, .05, b, l).scale(s, 1, 1).move(s * w * .45, 0, h * .3)]
        P += [spike((0, y + .05, h * .6), (0, y - .5, h * .28), .2, 4, col=l, segs=2), box((w * .5, .1, h * .10), (0, y - .02, h * .15), .03, col=INK)]
    elif k == 1:  # the big mouth
        for s in (-1, 1): P += [box((w * .28, .12, h * .20), (0, 0, 0), .04, col=INK).move(s * w * .25, y - .01, h * .72), box((w * .13, .1, h * .10), (0, 0, 0), .02, col=e).move(s * w * .24, y - .06, h * .72)]
        P += [plate([(-w * .4, h * .46), (w * .4, h * .46), (w * .33, h * .12), (-w * .33, h * .12)], .16, .05, INK, l).move(0, y, 0)] + [spike((x * w, y - .07, h * .47), (x * w, y - .1, h * .29), .075, 4, col=l, segs=1) for x in (-.27, -.09, .09, .27)] + [box((w * .16, .24, h * .16), (0, y - .06, h * .57), .04, col=b)]
        P += [plate([(0, 0), (.5, -.1), (.42, .55), (0, .7)], .3, .07, b).scale(s, 1, 1).move(s * w * .48, 0, h * .25) for s in (-1, 1)]
    else:         # the calm one: closed eyes, a sun on its forehead
        for s in (-1, 1): P += [box((w * .34, .12, h * .07), (0, 0, 0), .02, col=INK).rot(0, s * -8, 0).move(s * w * .25, y - .01, h * .52), box((w * .38, .16, h * .08), (0, 0, 0), .03, col=l).rot(0, s * -8, 0).move(s * w * .25, y - .02, h * .63)]
        P += [plate([(cos(pi * i / 7) * (.36 if i % 2 else .20), sin(pi * i / 7) * (.36 if i % 2 else .20)) for i in range(14)], .12, .03, e).move(0, y - .04, h * .84), box((w * .15, .22, h * .30), (0, y - .06, h * .42), .04, (.6, 1), col=b), box((w * .30, .1, h * .07), (0, y - .02, h * .17), .02, col=l)]
    zz = [(-.46, .30), (-.23, .56), (0, .30), (.23, .56), (.46, .30)]; P.append(plate([(x * w, z * h) for x, z in zz] + [(x * w, (z + .20) * h) for x, z in reversed(zz)], .1, .02, (l, l, b)[k]).move(0, d / 2 + .01, 0))
    return join(*P)


def totem(kind):
    G = C(GOLD, 'gold'); X = dict(a=((TL, MAR, CRE), 0, 1.5, (CRE, TER, TL), 1, 1.35, (ORA, TL_D, CRE), 2, 1.2), b=((MAR, ORA, CRE), 1, 1.55, (TL, CRE, ORA), 2, 1.4, (CRE, MAR, TER), 0, 1.25), c=((CRE, TL, MAR), 2, 1.5, (ORA, MAR, CRE), 0, 1.4))[kind]
    P = [loft([R((0, 0, -.5), 1.0, sq=4), R((0, 0, .32), .92, sq=4, turn=4), R((0, 0, .4), .74, sq=4, turn=4)], 6, TER_D, flat=True)]; z = .35; r = random.Random(ord(kind))
    for i in range(0, len(X), 3): h = X[i + 2]; P.append(mask(X[i + 1], 1.42 - .1 * i / 3, h, X[i], CYAN if i == 0 else G).rot(r.uniform(-3, 3), r.uniform(-3, 3), r.uniform(-9, 9)).move(0, 0, z)); z += h + .03
    P += [loft([R((0, 0, z), .55, sq=3), R((0, 0, z + .18), .62, sq=3, turn=8), R((0, 0, z + .3), .3, sq=3)], 6, MAR, flat=True)] + ([spike((0, .1, z + .1), (sin(rad(a)) * 1.0, .15, z + .1 + cos(rad(a)) * 1.25), .2, 4, col=c, segs=2, flat=.4, full=.6) for a, c in ((-58, TL), (-28, CRE), (0, ORA), (28, CRE), (58, TL))] if kind != 'c' else [crystal((0, 0, z + .2), (.05, 0, z + 1.2), .26, 6, .5, .4, CYAN)])
    return join(*P)


# ------------------------------------------------------------------ Glasspeak
SNOW, SNOW_D, SLATE, SLATE_L, SLATE_D = '#f2f7ff', '#c3d3f2', '#4a4f8f', '#6a70b5', '#2c2f63'
ICE, ICE_L, ICE_D, PINK, PINK_L, VIO = C('#7fd0ff', 'gem'), C('#cdefff', 'gem'), C('#4f9be6', 'gem'), C('#ff7fdc', 'gem'), C('#ff9fe6', 'soft'), C('#9b86ff', 'gem')


def pine(kind):
    """a pine of cut glass with snow on it"""
    n, h, w = dict(a=(5, 8.2, 2.1), b=(4, 5.2, 1.65), c=(3, 2.9, 1.1))[kind]; q = random.Random(ord(kind)); c = [C(k, 'satin') for k in ('#5fa9d8', '#4b8fcb', '#7cc3e6')]
    P = [loft([R((0, 0, -.3), .10 * w + .12, col=SLATE_D), R((0, 0, h * .16), .08 * w + .05, turn=20), R((0, 0, h * .5), .06 * w)], 5, SLATE)]
    for i in range(n):
        t = i / n; z = h * (.13 + .80 * t); r = w * (1 - t * .80); H = h * .40 * (1 - t * .32); S = [(1.16 if k % 2 else .84) * q.uniform(.93, 1.07) for k in range(10)]; u = q.uniform(0, 40); d = (q.uniform(-.05, .05) * w, q.uniform(-.05, .05) * w)
        P.append(loft([R((d[0], d[1], z + H * .16), r * .30, col=SLATE_L, turn=u), R((d[0], d[1], z), r, col=c[i % 3], turn=u, shape=S), R((d[0] * .5, d[1] * .5, z + H * .34), r * .62, col=SNOW, turn=u, shape=S, zig=H * .05), R((0, 0, z + H * (1 if i < n - 1 else .92)), 0 if i == n - 1 else r * .10, turn=u)], 10, c[0], flat=True))
    return join(*P)


def slate(kind):
    if kind == 'a': return join(boulder((3.0, 2.4, 2.3), 13, SLATE, SLATE_L, SLATE_D, 22).cut((0, 0, 1.15), (.12, -.16, 1), SNOW), boulder((1.4, 1.2, 1.0), 9, SLATE_L, SNOW, SLATE_D, 14).move(1.6, -.7, 0))
    if kind == 'b': return boulder((1.1, .9, .75), 17, SLATE_L, SNOW, SLATE_D, 14)
    return join(*[loft([R((x, y, -.4), w, w * .8, col=SLATE_D, turn=t), R((x, y, h * .3), w * .95, w * .74, col=SLATE, turn=t), R((x + l, y, h), w * .7, w * .55, turn=t), R((x + l, y, h + .01), w * .8, w * .64, col=SNOW, turn=t), R((x + l * 1.1, y, h + .28), w * .55, w * .42, turn=t)], 6, SLATE, flat=True) for x, y, w, h, t, l in ((0, 0, .8, 3.4, 10, .15), (.95, -.3, .62, 2.1, 40, .2), (-.8, .2, .55, 1.4, 70, -.15))])


# ------------------------------------------------------------------ The Unfinished Throne
MB, MB_L, MB_D, RAW, RAW_D, NV, NV_L = '#d2c9dc', '#f1ebe2', '#a59bbf', '#b9afcb', '#8d86a8', '#2b3270', '#4a54a6'
GD, GD_D, STL, LIT, ROSY = C('#f7bd45', 'gold'), C('#c98a2e', 'gold'), C('#b3bce0', 'metal'), C('#ffdc8f', 'glow'), C('#ff5c98', 'glow')


def lamp():
    """a slim light on a post"""
    return join(loft([R((0, 0, -.3), .46, col=NV, sq=3), R((0, 0, .22), .42, sq=3), R((0, 0, .3), .30, col=GD, sq=3), R((0, 0, .42), .16, col=MB, sq=3), R((0, 0, 2.3), .12, sq=3), R((0, 0, 2.36), .27, col=GD, sq=3), R((0, 0, 2.5), .30, sq=3), R((0, 0, 2.56), .12, sq=3)], 6, MB, flat=True), crystal((0, 0, 2.55), (0, 0, 3.55), .24, 6, .42, .5, LIT),
                *[spike((cos(a) * .24, sin(a) * .24, 2.45), (cos(a) * .20, sin(a) * .20, 3.25), .05, 4, (cos(a) * .16, sin(a) * .16, 0), 2, GD) for a in (.5, 2.6, 4.7)])


def cut_stone(kind):
    if kind == 'a': return join(box((2.5, 2.2, 1.9), (0, 0, .8), .16, (.97, .97), .05, 4, RAW).cut((0, 0, 1.15), (.08, .05, 1), MB_L), strokes(6, 1.9, .8, (-.05, -1.12, .55), 0, RAW_D, 3), strokes(5, 1.6, .8, (1.27, 0, .55), 90, RAW_D, 5), chunk((.9, .8, .6), 12, 5, RAW, (1.65, -.95, .2)), chunk((.6, .7, .45), 10, 8, MB, (-1.55, .85, .15)))
    if kind == 'b': return box((1.1, 1.0, .8), (0, 0, .3), .09, (.95, .95), .05, 9, MB).cut((0, 0, .45), (-.12, .1, 1), MB_L)
    r = random.Random(5); return join(*[hull([(x + r.uniform(-.2, .2), y + r.uniform(-.2, .2), z) for z in (-.02, r.uniform(.08, .22)) for _ in range(4)], (MB_L, MB, RAW)[i % 3]) for i, (x, y) in enumerate(((0, 0), (.5, .2), (-.35, .4), (.15, -.45), (-.5, -.2)))])


LIB = {
    'blossom_a': lambda: blossom('a'), 'blossom_b': lambda: blossom('b'), 'blossom_c': lambda: blossom('c'), 'bush_a': lambda: bush('a'), 'bush_b': lambda: bush('b'),
    'grass_a': lambda: tuft(1, ['#5fb257', '#7cc65c'], 6), 'grass_b': lambda: tuft(2, ['#93cf5a', '#b3dc66'], 5, .42), 'reed': reed,
    'flower_a': lambda: flower(1, '#fff3e2'), 'flower_b': lambda: flower(2, CORAL), 'flower_c': lambda: flower(4, '#ffd25e', '#ff8a5c'),
    'cactus_a': lambda: cactus('a'), 'cactus_b': lambda: cactus('b'), 'dead_a': lambda: dead('a'), 'dead_b': lambda: dead('b'), 'rock_a': lambda: rock('a'), 'rock_b': lambda: rock('b'), 'rock_c': lambda: rock('c'),
    'cyan_a': lambda: gems('a', C('#35d6d6', 'gem'), CYAN, TER_D), 'cyan_b': lambda: gems('b', C('#35d6d6', 'gem'), CYAN, TER_D, 1.2), 'tuft_a': lambda: tuft(7, ['#d6a24c', '#efc873'], 6, .5, .6), 'tuft_b': lambda: tuft(9, ['#c98a4a', '#e2b264'], 5, .34, .8),
    'totem_a': lambda: totem('a'), 'totem_b': lambda: totem('b'), 'totem_c': lambda: totem('c'),
    'pine_a': lambda: pine('a'), 'pine_b': lambda: pine('b'), 'pine_c': lambda: pine('c'), 'slate_a': lambda: slate('a'), 'slate_b': lambda: slate('b'), 'slate_c': lambda: slate('c'),
    'ice_a': lambda: gems('a', ICE, ICE_L, SLATE, 3.4), 'ice_b': lambda: gems('b', ICE, ICE_L, SNOW_D, 1.3), 'pink_a': lambda: gems('a', PINK, PINK_L, SLATE, 2.6), 'pink_b': lambda: gems('b', PINK, PINK_L, SNOW_D, 1.0),
    'tuft_i': lambda: tuft(11, ['#a9cdf2', '#dcecff'], 6, .5, .5), 'flower_i': lambda: flower(6, '#ffb3ec', '#ffffff', 6),
    'lamp': lamp, 'block_a': lambda: cut_stone('a'), 'block_b': lambda: cut_stone('b'), 'block_c': lambda: cut_stone('c'), 'tuft_n': lambda: tuft(13, ['#5e6bb0', '#8b93d6'], 6, .5, .7), 'flower_n': lambda: flower(8, C('#ff8cb6', 'soft'), LIT, 3),
    'stone_a': lambda: stone('a'), 'stone_b': lambda: stone('b'), 'stone_c': lambda: stone('c'),
}
NOGROUND = ('grass', 'flower', 'reed', 'tuft')

if __name__ == '__main__':
    for name, fn in LIB.items():
        soft = name.startswith(NOGROUND); g = bmesh.new(); bmesh.ops.create_grid(g, x_segments=1, y_segments=1, size=60); bake({name: fn().bm}, [] if soft else [g], ao=.45 if soft else .62, reach=.3 if soft else 2.2, rays=24)
    export('world_props')

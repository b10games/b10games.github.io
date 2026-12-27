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


LIB = {
    'blossom_a': lambda: blossom('a'), 'blossom_b': lambda: blossom('b'), 'blossom_c': lambda: blossom('c'), 'bush_a': lambda: bush('a'), 'bush_b': lambda: bush('b'),
    'grass_a': lambda: tuft(1, ['#5fb257', '#7cc65c'], 6), 'grass_b': lambda: tuft(2, ['#93cf5a', '#b3dc66'], 5, .42), 'reed': reed,
    'flower_a': lambda: flower(1, '#fff3e2'), 'flower_b': lambda: flower(2, CORAL), 'flower_c': lambda: flower(4, '#ffd25e', '#ff8a5c'),
    'stone_a': lambda: stone('a'), 'stone_b': lambda: stone('b'), 'stone_c': lambda: stone('c'),
}
NOGROUND = ('grass', 'flower', 'reed')

if __name__ == '__main__':
    only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for name, fn in LIB.items():
        m = Model(name); m.add(fn()); soft = name.startswith(NOGROUND); m.build(ao=.45 if soft else .62, reach=None if not soft else .3, rays=24, vary=.05 if soft else .035)
    export('world_props')

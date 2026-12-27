"""Small things the game itself uses -> assets/things.glb: shards of experience, hearts, chests, a champion's crown, helpers of the upgrades."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
import kb
from kb import *
from beanbody import fist as handfist

GOLD, GOLD_D, INK, STRAW, STRAW_D = C('#ffc83d', 'gold'), C('#c9812a', 'gold'), '#1d1b2e', '#e9c46a', '#b98232'


def one(name, *parts, **k):
    m = Model(name)
    for p in parts: m.add(p)
    return m.build(**{'ground': False, 'ao': .7, **k})


# --- a shard of experience: nearly white, the game tints it
c = C('#ffffff', 'soft'); d = C('#a8b4d8', 'gem')
s = loft([R((0, 0, -.5), 0), R((.02, 0, -.08), .235, .165, col=c), R((0, 0, .10), .20, .15), R((-.03, 0, .5), 0)], 5, d)
one('shard', s, ao=1)
# --- a heart
L = [(0, -.44), (.30, -.16), (.47, .10), (.44, .33), (.27, .44), (.09, .38), (0, .22), (-.09, .38), (-.27, .44), (-.44, .33), (-.47, .10), (-.30, -.16)]
h = plate([(x * .72, z * .72 + .42) for x, z in L], .22, .09, C('#ff4d6d', 'satin'), edge=C('#c22a52', 'satin'), bulge=.07)
g = plate([(-.20, .60), (-.12, .66), (-.10, .58), (-.21, .47)], .02, .008, C('#ffd9df', 'soft')).move(0, -.145, 0)
one('heart', h, g)
# --- a chest: dark wood, crooked gold bands, a gem for a lock; the lid turns around the back edge
W, WD = '#8a4f36', '#5c3226'
def band(x, z0, z1, y0=-.40, y1=.40): return hull([(x + sx * .075, y, z) for sx in (-1, 1) for y in (y0 - .03, y1 + .03) for z in (z0, z1)], GOLD)
low = box((1.16, .78, .52), (0, 0, .27), .06, taper=(1.09, 1.07), jit=.012, seed=4, col=W); low.paint(WD, lambda c, n: c.z < .12)
one('chest', low, band(-.44, .02, .56), band(.44, .02, .56), box((1.30, .90, .10), (0, 0, .53), .03, jit=.008, seed=2, col=GOLD_D), hull([(-.17, -.47, .60), (.17, -.47, .60), (.13, -.52, .36), (-.13, -.52, .36), (-.15, -.40, .60), (.15, -.40, .60), (.1, -.40, .34), (-.1, -.40, .34)], GOLD),
    gem(.10, .16, 6, (0, 0, 0), C('#5fe3ff', 'hot')).rot(90, 0, 0).move(0, -.53, .49), *[spike((x, y, .10), (x * 1.13, y * 1.18, -.02), .10, 4, col=GOLD_D) for x in (-.5, .5) for y in (-.34, .34)], ground=True)
lid = loft([R((-.62, -.40, .02), .47, .36, sq=2.6, col=W), R((0, -.40, .04), .50, .42, sq=2.4), R((.62, -.40, .02), .47, .36, sq=2.6)], 10, W, side=(0, 1, 0)).cut((0, 0, .0), (0, 0, 1), keep='pos')
lb = [loft([R((x - .08, -.40, .0), .53, .41, sq=2.6), R((x + .08, -.40, .0), .53, .41, sq=2.6)], 10, GOLD, side=(0, 1, 0)).cut((0, 0, 0), (0, 0, 1), keep='pos') for x in (-.44, .44)]
m = Model('chest_lid')
for p in [lid, *lb]: m.add(p)
m.build(ground=False, ao=.7)
# --- the crown of a champion: five crooked points, one of them broken, three gems
pts = []
for i in range(10):
    a = 2 * pi * i / 10; up = [.52, .20, .44, .17, .58, .22, .30, .18, .48, .2][i]; pts.append((a, up))
def wall(k, z): return [V((cos(a) * k * (1 + .12 * (up if z else 0)), sin(a) * k * (1 + .12 * (up if z else 0)), up if z else 0)) for a, up in pts]
bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); ro, ri, to, ti = [[bm.verts.new(p) for p in wall(k, z)] for k, z in ((.44, 0), (.35, 0), (.44, 1), (.37, 1))]; g1, g2 = kb._paint_id(GOLD), kb._paint_id(GOLD_D)
for i in range(10):
    j = (i + 1) % 10
    for q, k in (((ro[i], ro[j], to[j], to[i]), g1), ((ri[j], ri[i], ti[i], ti[j]), g2), ((to[i], to[j], ti[j], ti[i]), g1), ((ro[j], ro[i], ri[i], ri[j]), g2)): f = bm.faces.new(q); f[lay] = k
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); cr = Part(bm, None)
one('crown', cr, *[gem(.075, .12, 5, (0, 0, 0), C(k, 'hot')).rot(90, 0, 0).move(0, -.47, .13).rot(0, 0, a) for a, k in ((18, '#ff5a7a'), (90, '#5fe3ff'), (162, '#b06bff'), (234, '#ff5a7a'), (306, '#5fe3ff'))], *[spike((cos(a) * .47, sin(a) * .47, up * .98), (cos(a) * .50, sin(a) * .50, up + .14), .055, 4, col=C('#fff0b8', 'gold')) for a, up in pts[::2] if up > .4])
# --- the ghost of an old fist (looks to -Y, knuckles forward)
f = handfist(C('#b79bff', 'soft'), C('#f1eaff', 'soft'), 1.6); f.rot(-90, 0, 0)
one('fist', f, *[spike((x, .22, z), (x * 1.5, .75 + abs(x), z * 1.4), .11, 4, col=C('#8c6bf0', 'soft')) for x, z in ((-.12, .08), (.14, .05), (0, -.12))], ao=.85)
# --- a straw bean that enemies fall for
b = loft([R((0, 0, .06), .24), R((0, 0, .22), .36, .34, turn=8), R((.02, 0, .62), .37, .35, turn=-4), R((0, 0, .96), .31, .30, turn=6), R((-.02, .02, 1.28), .28, .27), R((0, .03, 1.44), .14)], 9, STRAW, stagger=True, flat=True, jit=.02, seed=3)
b.paint(STRAW_D, lambda c, n: (c.x * 7 + c.z * 5) % 2 < .55)
eyes = [box((.13, .03, .045), (x, -.325, 1.06), .01, col=INK).rot(0, r, 0, about=(x, -.32, 1.06)) for x, r in ((-.11, 45), (-.11, -45), (.11, 45), (.11, -45))]
rope = [loft([R((0, 0, z), .375, .355), R((0, 0, z + .07), .375, .355)], 9, '#c0503f', flat=True) for z in (.50,)]
arms = [tube([(x * .30, 0, .84), (x * .62, 0, .98), (x * .80, -.02, .86)], [.07, .06, .10], 5, STRAW_D) for x in (-1, 1)] + [spike((x * .80, -.02, .86), (x * .98 + dx, -.02, .80 + dz), .05, 4, col=STRAW) for x in (-1, 1) for dx, dz in ((0, .10), (.02, -.06), (-.05, -.16))]
hat = [loft([R((0, .03, 1.36), .40, .38), R((0, .03, 1.42), .24, .23), R((.03, .05, 1.72), .10, .10), R((.08, .06, 1.84), 0)], 8, '#a3582f', flat=True)]
one('straw', b, *eyes, *rope, *arms, *hat, box((.09, .09, .5), (0, 0, .1), .02, col='#6e4030'), ground=True)
# --- a tiny bean friend
O, OD, CR, RED = '#ffb02e', '#e48b1c', '#fff0cf', '#ff6b57'
b = loft([R((0, 0, .10), .10), R((0, 0, .17), .22, .21), R((0, -.01, .34), .245, .235), R((0, -.02, .54), .205, .20), R((0, .02, .70), .17, .165), R((0, .04, .79), .07)], 8, O, stagger=True, flat=True, jit=.006, seed=8)
b.patch((0, -.22, .37), (0, -1, .06), [(cos(a) * k, sin(a) * k) for k, a in ((.13 if i % 2 else .105, i / 10 * 2 * pi) for i in range(10))], CR)
face = [box((.05, .03, .09), (x, -.185, .57), .012, col=INK) for x in (-.07, .07)] + [box((.09, .03, .03), (x, -.19, .645), .008, col=OD).rot(0, r, 0, about=(x, -.19, .645)) for x, r in ((-.075, 18), (.075, -18))]
limbs = [chunk((.15, .17, .14), 11, 3 + i, RED, boxy=.5).move(x, y, z) for i, (x, y, z) in enumerate([(-.29, -.12, .34), (.29, -.12, .34), (-.10, -.03, .06), (.10, -.03, .06)])]
one('buddy', b, *face, *limbs, loft([R((0, 0, .655), .20, .195), R((0, 0, .70), .19, .185)], 8, RED, flat=True), spike((.0, .20, .68), (.12, .42, .62), .05, 4, col=RED), ground=True)
# --- a blade that circles (halo); it flies along +X, the edge outside
one('blade', blade([(-.42, 0), (-.10, .17), (.34, .10), (.52, 0), (.34, -.10), (-.10, -.17)], t=.09, col=C('#fff2c4', 'gem'), edge=C('#ffc83d', 'glow'), width=.07).rot(90, 0, 0), ao=1)
# --- a jumping bean that bursts
b = loft([R((-.17, 0, .11), .05), R((-.10, 0, .12), .11, .12), R((.02, 0, .14), .13, .135), R((.13, 0, .12), .09, .10), R((.18, 0, .11), .04)], 7, '#7fbf4d', side=(0, 1, 0), stagger=True, jit=.004)
b.paint('#c8e86a', lambda c, n: c.x > .03)
one('jbean', b, tube([(0, 0, .24), (.02, .01, .33), (.07, 0, .38)], [.022, .018, .014], 4, INK), gem(.05, .08, 5, (.08, 0, .40), C('#ff8a2b', 'hot')), ground=True)
# --- a star
o = [(sin(2 * pi * i / 10) * (.46 if i % 2 == 0 else .21), cos(2 * pi * i / 10) * (.46 if i % 2 == 0 else .21)) for i in range(10)]
one('star', plate(o, .12, .05, C('#fff3b8', 'glow'), edge=C('#ffb62e', 'glow'), bulge=.10), ao=1)
# --- glint: the money of the lobby
one('glint', gem(.22, .34, 6, (0, 0, .24), C('#7df0d0', 'gem')), gem(.10, .16, 5, (0, 0, .24), C('#eafff8', 'glow')).scale(1.02), ao=1)
export('things')

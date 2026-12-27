"""What is seen far away: the King on his mountain (a simple figure with a few bones) -> assets/world_king.glb; clouds, the moon -> assets/world_far.glb
The King's origin is the same as in boss_king1.py: the middle of the seat's front edge on the floor, he looks to -Y, 26 m tall."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_kit import *

BODY, LIGHT, RAW, NAVY, GO, ROSE = '#3a3170', '#5f5598', '#4a4182', '#1b1f52', C('#ffc64a', 'gold'), C('#ff4d8d', 'hot')

rig = Rig([('root', None, (0, 6, 0), (0, 6, 2)), ('hips', 'root', (0, 6.5, 8), (0, 6.3, 10)), ('chest', 'hips', (0, 6.3, 10.5), (0, 5.6, 16.6)), ('neck', 'chest', (0, 5.4, 17), (0, 4.6, 18.6)), ('head', 'neck', (0, 4.6, 18.8), (0, 4.4, 24)),
           ('armL1', 'chest', (7.6, 5.6, 16.4), (12.9, 3.6, 9.9)), ('armL2', 'armL1', (12.9, 3.6, 9.9), (11.6, -4.6, 3.6)), ('armR1', 'chest', (-7.6, 5.6, 16.4), (-12.9, 3.6, 9.9)), ('armR2', 'armR1', (-12.9, 3.6, 9.9), (-11.6, -4.6, 3.6))], 'king_rig')
m = Model('king')
m.add(hull([(-9.5, .5, 0), (9, .2, 0), (-9.2, .8, 7.6), (8.6, .6, 8), (-10, 12, 0), (10, 12, 0), (-9, 12, 8.8), (9.4, 12, 8.4), (-8, -.6, 3), (8.4, -.4, 3.4)], RAW), 'root')
m.add(hull([(-9, -.6, 6.4), (9, -.8, 6.6), (-8.6, -.2, 8.9), (8.6, -.2, 9), (-8, 9, 9.6), (8, 9, 9.6)], NAVY).zigzag((0, 4, 7.3), (0, 0, 1), 9, .7, 12, above=NAVY, below=RAW), 'root')
for s in (-1, 1):
    m.add(loft([R((s * 4.4, -1.6, -.2), 2.6, 2.9, sq=3.5), R((s * 4.4, -.8, 1.6), 1.9, 2.0, col=BODY), R((s * 4.6, -.7, 6.2), 2.3, 2.4, col=LIGHT), R((s * 4.7, -.6, 8.6), 2.5, 2.7, sq=3)], 6, LIGHT), 'root')
m.add(loft([R((0, 6.5, 8), 5.4, 4.0, sq=2.6), R((0, 6.4, 10.4), 4.7, 3.6, turn=6), R((0, 6.0, 13.4), 6.4, 4.3, col=LIGHT, zig=.5, turn=6), R((0, 5.6, 16.4), 8.2, 4.4, turn=3), R((0, 5.4, 18.0), 4.2, 3.2), R((0, 5.2, 18.8), 2.2, 2.1)], 10, BODY), {'chest': 1})
m.add(loft([R((0, 5.3, 16.9), 5.6, 3.9, col=GO), R((0, 5.0, 17.8), 3.8, 3.1)], 10, GO, cap0=False, cap1=False), 'chest')
cl = plate([(-8.4, 18), (8.4, 18), (9.6, 9), (8.4, 1.5), (6, 3), (4.4, .4), (2, 2.4), (0, 0), (-2.6, 2.6), (-4.6, .6), (-7, 3), (-9.4, 1), (-9.8, 9)], 1.2, .4, NAVY, C('#c98d36', 'gold')).move(0, 10.4, 0); m.add(cl, 'chest')
for s, (c1, r) in ((1, (LIGHT, 2.6)), (-1, (RAW, 3.5))):
    S = 'L' if s > 0 else 'R'; m.add(chunk((r * 2.1, r * 1.9, r * 1.7), 18, 7 + s, c1, (s * 8.3, 5.7, 17.4), .5), {'chest': .6, 'arm%s1' % S: .4})
    m.add(tube([(s * 8, 5.6, 16.6), (s * 10.6, 4.8, 13.2), (s * 12.9, 3.6, 9.9)], [2.0, 1.75, 1.6], 6, c1), 'arm%s1' % S); m.add(tube([(s * 12.9, 3.7, 10.2), (s * 12.6, .4, 7.4), (s * 11.8, -3.4, 4.4)], [1.7, 2.0, 1.5], 6, BODY), 'arm%s2' % S)
    m.add(loft([R((s * 12.35, -1.6, 5.9), 2.35), R((s * 11.9, -3.2, 4.6), 2.45)], 6, GO), 'arm%s2' % S); m.add(chunk((4.2, 5.4, 2.8), 18, 3 + s, c1, (s * 11.6, -6.2, 2.4), .6), 'arm%s2' % S)
def H(p, b): m.add(p.scale(1.22, about=(0, 4.6, 18.6)), b)
H(loft([R((0, 5.2, 18.2), 1.9), R((0, 4.4, 19.0), 2.3, 2.2, col=LIGHT), R((0, 4.0, 20.4), 2.35, 2.45, turn=6), R((0, 4.1, 22.4), 2.3, 2.5, turn=10), R((0, 4.3, 23.4), 2.0, 2.2, turn=10)], 8, BODY), 'head')
H(loft([R((0, 2.0, 20.0), 1.9, 1.0), R((0, 1.7, 18.6), 1.7, .95), R((.1, 1.9, 17.2), 1.0, .7), R((.1, 2.3, 15.8), 0)], 7, '#7f76b4', side=(1, 0, 0)), 'head')                                   # the beard
H(hull([(-2.0, 1.75, 21.25), (2.0, 1.75, 21.25), (-2.1, 1.35, 21.9), (2.1, 1.35, 21.9), (0, 1.2, 21.35), (-2.2, 2.8, 22.6), (2.2, 2.8, 22.6)], LIGHT), 'head'); H(spike((0, 1.7, 21.3), (0, .9, 19.7), .55, 4, col=LIGHT, segs=1), 'head')
H(chunk((2.6, 3.8, 5.4), 16, 12, RAW, (-2.2, 4.8, 22.2), .55), 'head')                                                                                             # raw stone still covers one side
H(loft([R((.2, 4.2, 22.9), 2.55, 2.75), R((.2, 4.2, 23.9), 2.75, 2.95)], 9, GO), 'head')
for i, (a, h) in enumerate(((0, 4.6), (38, 3.3), (76, 3.8), (-38, 3.4), (-76, 2.2), (120, 3.0), (180, 3.4))): x, y = sin(rad(a)) * 2.5 + .2, 4.2 - cos(rad(a)) * 2.7; H(crystal((x, y, 23.5), (x * 1.12, y - .1 * cos(rad(a)), 23.6 + h), .72, 4, .3, .9, GO), 'head')
rig.bind(m.build(ao=.5))
e = Model('king_eyes')
for s in (-1, 1): e.add(plate([(-.85, -.05), (-.2, -.34), (.75, -.2), (.95, .42), (0, .28)] if s > 0 else [(.85, -.05), (.2, -.34), (-.75, -.2), (-.95, .42), (0, .28)], .5, .1, ROSE).scale(1.25).move(s * 1.15, 1.5, 20.95).scale(1.22, about=(0, 4.6, 18.6)), 'head')
rig.bind(e.build(ao=0))
SLEEP = {'chest': (13, 0, 0), 'neck': (17, 0, 0), 'head': (25, 4, -6), 'armL1': (-13, 0, 0), 'armR1': (-13, 0, 0)}
def pose(name, p, amp, dur=6):
    """a slow breath in a pose"""
    up = {k: tuple(v) for k, v in p.items()}; c = p.get('chest', (0, 0, 0)); p = {**p, 'chest': {'r': c, 's': 1}}; up['chest'] = {'r': (c[0] - 1.6 * amp, c[1], c[2]), 's': (1 + .012 * amp, 1 + .02 * amp, 1.012)}
    for a in ('armL1', 'armR1'): v = p.get(a, (0, 0, 0)); up[a] = (v[0] + 1.6 * amp, v[1], v[2])
    rig.clip(name, dur, [(0, p), (dur * .45, up, 'inout'), (dur, p, 'inout')], loop=True)


pose('sleep', SLEEP, 1); pose('eyes', {**SLEEP, 'head': (20, 2, -3)}, .7)
pose('head', {'chest': (-2, 0, 0), 'neck': (-3, 0, 0), 'head': (5, 0, 0), 'armL1': (2, 0, 0), 'armR1': (2, 0, 0)}, .8)
rig.clip('stand', 5, [(0, {'hips': {'l': (0, -2.2, 3.6)}, 'chest': (14, 0, 0), 'neck': (-6, 0, 0), 'head': (-3, 0, 0), 'armL1': (-6, -14, 0), 'armR1': (-6, 14, 0), 'armL2': (12, 0, 0), 'armR2': (12, 0, 0)}), (2.3, {'hips': {'l': (0, -2.2, 3.9)}, 'chest': (12.5, 0, 0)}, 'inout'), (5, {'hips': {'l': (0, -2.2, 3.6)}, 'chest': (14, 0, 0)}, 'inout')], loop=True)

export('world_king', [rig.obj, m.obj, e.obj])

# ------------------------------------------------------------------ the mountain below him, seen from far away: he sits at its edge, everything in front of him goes down
WHITE, SHADE, ROCK, ROCK_D, SNOW, GOLDD = '#f6f0fb', '#cdc4e2', '#6a68a8', '#4a4a86', '#f4f2ff', C('#e8b04a', 'gold')
M = Place(); r = random.Random(9)
def back(half):          # the throne: carved on one side, still a block on the other
    if half: return plate([(0, 0), (13.5, 0), (14.4, 21), (11.8, 27), (13.8, 37), (8.6, 32), (7.4, 42), (3.4, 37), (0, 50)], 5, .9, WHITE, SHADE)
    return hull([(0, -2.5, 0), (-14, -2.5, 0), (-15, -2.5, 24), (-12.6, -2.5, 33), (-7, -2.5, 38), (0, -2.5, 47), (0, 2.5, 0), (-14, 2.5, 0), (-15, 2.5, 25), (-12, 2.5, 33), (-7, 2.5, 38), (0, 2.5, 48)], SHADE)


M.add(join(back(1), back(0)).move(0, 15.5, 0), 'mountain'); M.add(plate([(0, 5), (7.5, 5), (8, 22), (6, 27), (6, 33), (3, 30), (0, 40)], .8, .2, '#33397c', GOLDD).move(0, 12.7, 0), 'mountain')
for x, h, w in ((18.5, 28, 2.6), (23, 17, 2.4), (-19, 22, 3), (-23.5, 12, 2.5)): M.add(loft([R((x, 13, -4), w * 1.2, sq=3), R((x, 13, h * .3), w, sq=3, col=WHITE), R((x, 13, h * .34), w * 1.2, sq=3, col=GOLDD), R((x, 13, h * .4), w * .9, sq=3, col=WHITE), R((x, 13, h * .92), w * .75, sq=3)] + ([R((x, 13, h * 1.18), 0)] if x > 0 else [R((x + .8, 13, h), w * .5, sq=3)]), 6, SHADE), 'mountain')
def peak(x, y, w, d, z0, z1, seed, snow=.62, n=10, sharp=.2):
    """a cut mountain: ridges and gullies in turn, snow with a jagged lower edge"""
    q = random.Random(seed); S = [(1 + sharp if i % 2 else 1 - sharp * .7) + q.uniform(-.1, .1) for i in range(n)]; t = q.uniform(0, 60); H = z1 - z0; lean = q.uniform(-.12, .12) * w
    return loft([R((x, y, z0), w, d, col=ROCK_D, turn=t, shape=S), R((x + lean * .3, y, z0 + H * .38), w * .66, d * .66, col=ROCK, turn=t + 3, shape=S), R((x + lean * .7, y, z0 + H * snow), w * .36, d * .36, col=SNOW, turn=t + 5, shape=S, zig=H * .035), R((x + lean, y, z0 + H * .86), w * .13, d * .13, turn=t + 9, shape=S), R((x + lean * 1.1, y, z1), 0)], n, ROCK, flat=True)


G = [(1.16 if i % 2 else .88) + r.uniform(-.09, .09) for i in range(16)]
M.add(loft([R((0, 18, -78), 104, 46, col=ROCK_D, shape=G), R((1, 16, -46), 70, 34, col=ROCK, turn=3, shape=G), R((0, 14, -27), 50, 26, col=ROCK, turn=5, shape=G), R((0, 12.5, -15), 37, 19.5, col=SHADE, turn=6, shape=[(v + 1) / 2 for v in G], zig=1.8), R((0, 12, -8.5), 32, 17.5, turn=6), R((0, 12, -8.2), 29.5, 16, col=WHITE, turn=6), R((0, 12, -.7), 27, 14.5, turn=6), R((0, 12, 0), 25.5, 13.5, turn=6)], 16, ROCK, flat=True), 'mountain')
for i in range(8): M.add(box((13 + i * 1.5, 2.3, 1.9), (0, -3.4 - i * 1.7, -1.1 - i * 1.85), .2, col=WHITE if i % 2 else SHADE), 'mountain')             # the great stair
for x, y, w, z1, s in ((-58, 32, 36, 2, 3), (-88, 46, 40, 14, 5), (52, 30, 33, -8, 7), (79, 44, 42, 20, 8), (120, 60, 44, -6, 12), (-134, 62, 46, -10, 14), (-31, -8, 19, -22, 17), (34, -10, 20, -19, 21), (-160, 80, 40, -30, 25), (156, 84, 46, -26, 27)): M.add(peak(x, y, w, w * .62, -80, z1, s), 'mountain')
# three stages of the way up: amber mesas, ice, white terraces
for x, y, z, w, h, c1, c2 in ((-44, -14, -58, 15, 17, '#c9663f', '#f0c890'), (-61, -10, -60, 11, 13, '#b9512f', '#f0c890'), (-30, -20, -62, 9, 12, '#c9663f', '#f0c890')): M.add(mesa(x, y, w, z, z + h, [(.3, 0, c1), (.12, .4, c2), (.3, -.3, c1), (.28, .4, '#dd7a3d')], None, 9, int(-x), ry=w * .7, jit=.08), 'mountain')
for x, y, z, h, w, a, c in ((40, -14, -46, 24, 3.6, 12, '#8fd6ff'), (46, -12, -48, 17, 3, 24, '#ff9be0'), (34, -15, -46, 15, 2.6, -14, '#bfe6ff'), (51, -10, -50, 13, 2.6, 34, '#8fd6ff')): M.add(crystal((x, y, z), (x + sin(rad(a)) * h, y, z + cos(rad(a)) * h), w, 6, .5, .7, C(c, 'gem'), int(x)), 'mountain')

# ------------------------------------------------------------------ clouds and the moon
def cloud(seed, n):
    """flat below, a heap of cut humps above"""
    q = random.Random(seed); A = []
    for i in range(n):
        x = (i / (n - 1) - .5) * 2; s = (1 - abs(x) ** 1.8 * .62) * q.uniform(.8, 1.15); A.append(tier(5.4 * s, 5.2 * s, (x * 11 + q.uniform(-1, 1), q.uniform(-2.2, 2.2), q.uniform(-.5, .5)), ('#fbf7f2', '#ffffff', '#d9d3e6'), 10, seed * 7 + i, .35, (q.uniform(-4, 4), q.uniform(-6, 6)), top=.42))
    return join(*A)


from world_props import tier
for k, (s, n) in {'cloud_a': (3, 5), 'cloud_b': (8, 4), 'cloud_c': (5, 3)}.items(): c = Model(k); c.add(cloud(s, n)); c.build(ao=.35, ground=False)
mo = Model('moon'); mo.add(blob(1, sub=3, jit=.012, flat=5, seed=2, col='#fff4dc')); b = mo.bm; q = random.Random(4)
for i in range(9): d = V((q.uniform(-1, 1), -1, q.uniform(-1, 1))).normalized(); a = q.uniform(.12, .3); [f.__setitem__(b.faces.layers.int['c'], kb._paint_id('#e8d6cf' if i % 3 else '#d8c6d6')) for f in b.faces if (f.calc_center_median().normalized() - d).length < a]
mo.build(ao=0, ground=False, vary=.03)
objs = M.build(reach=26, ao=.6, rays=24) + [bpy.data.objects[k] for k in ('cloud_a', 'cloud_b', 'cloud_c', 'moon')]
export('world_far', objs, clips=False)

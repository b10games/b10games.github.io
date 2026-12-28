"""Region 3, Thornwater Ruins: the terraces of an old temple in full sun, three waterfalls, a channel around the arena, flowers as tall as houses -> assets/world_thornwater.glb, js/world/thornwater.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_tangle import *
BACK, OUT = -151.8, -9.1; P = Region(53, [(BACK, 0), (OUT, 0)], 46, dents=((70, 16, 1.6), (250, 16, 1.6)), lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS; ENTRY, GATE = V((-18, -33)), V((17, 33.5))
G1, G2, G3, S1, S2, S3, S4, ROSE, ROSE_L, BED = '#6f9f72', '#8ab883', '#578a68', '#aca08c', '#c2b8a2', '#8f8470', '#6f665a', '#a8707e', '#c4969a', '#3a8488'; FALLS, SPILL = (-58, 66, 128), 171
IVY, IVYD = ('#4f8f5c', '#7fb06a'), ('#3f7f58', '#67a065')


def height(x, y):
    h = .5 * n2(x, y, 26, 4) * flat(abs(math.hypot(x, y) - 41), 2, 8); return P.level(x, y, h * (1 - flat(math.hypot(x - bx, y - by), 28, 34)))


RIM = open_rim(P, lambda a: P.free_way(a, 9) and abs((a - SPILL + 180) % 360 - 180) > 6); T = P.T = Terrain(RIM, height, G1, .12, 4.6, 5)
for pts, c in ((((-34, -6), (-28, -12), (-30, -24), (-40, -16)), G2), (((28, 4), (40, 2), (42, 14), (32, 16)), G3), (((-28, 24), (-18, 30), (-22, 42), (-34, 32)), G3), (((2, -30), (14, -32), (16, -44), (2, -44)), G2)): T.layer(jag(curve(pts, 2.8, True), .7, int(pts[0][0]) + 60), c, .12)
for a0, a1 in ((3, 55), (79, 117), (139, 160), (182, 196), (222, 291), (313, 339)):       # terraces: steps out of long blocks
    for r_, z, c, s in ((32.5, .42, S2, 3), (33.7, .42, G1, 4), (39.4, .72, S2, 5), (40.5, .72, G2, 6)):
        n = max(3, round((a1 - a0) / 9)); k = 1.5 if r_ > 33 else 0; k += 2.2 * (r_ > 39) + 1.0 * (r_ > 40); Q = random.Random(a0 * 7 + s); inn = [V(polar(a0 + k + (a1 - a0 - 2 * k) * i / n, r_ + Q.uniform(-.35, .35) * (c in (G1, G2)))) for i in range(n + 1)]; T.layer(inn + [V(polar(a1 - k, 56)), V(polar((a0 + a1) / 2, 60)), V(polar(a0 + k, 56))], c, z, .10 if c == S2 else 0, S3)
WAYS = [curve(p, 1.9) for p in ([polar(BACK, 53), (-19, -35.5), (-14, -26.5), (-8, -15)], [(-3, 24.5), (-5.6, 34), polar(OUT, 42), polar(OUT, 53)])]
for l, w, s in zip(WAYS, (4.8, 4.8), (3, 5)): T.layer(strip(l, w, .30, s), S1, .12, .16, S3)
patches(T, RIM, 34, ((G2, '#a3cb93'), (G3, '#4c7c60')), 5, lambda x, y, r: math.hypot(x - bx, y - by) > 28 + r and off_ways(WAYS, 2.8)(x, y, r), (1.1, 2.8))
# water: a ring around the arena, three brooks from the falls, one way out
def rimward(a, d=0): return V(polar(a, P.edge(a) + d))
def to_ring(a): p = rimward(a); d = (p - BOSS).normalized(); return [BOSS + d * 24.4 + (p - BOSS - d * 24.4) * t for t in (0, .33, .66, 1)]
for a in FALLS: T.layer(jag(circle(*rimward(a, -2.4), 4.4, 14), .3, int(a) + 90), BED, -.26, 1.0, S1)
for a in (*FALLS, SPILL): l = curve(to_ring(a), 1.8); T.layer(strip(l + [l[-1] + (l[-1] - l[-2]) * 3], 3.0, .12, int(a) + 95), BED, -.26, 1.0, S1)
T.layer(circle(bx, by, 25.9, 40), BED, -.26, 1.0, S2); T.layer(circle(bx, by, 21.7, 40), S1, .12, .85, S3)
for a, w in ((208, 2.9), (-11, 2.9), (97, 2.3), (-83, 2.3)): d = V(polar(a, 1)); s = V((d.y, -d.x)) * w; c = BOSS + d * 20.4; e = BOSS + d * 27.6; T.layer([c - s, e - s * 1.12, e + s * 1.12, c + s], S2, .13, .9, S3)
# the floor of the arena: a flower laid out of stone
a = 4
while a < 362:
    w = q.uniform(13, 25); b = min(a + w, 364); m = [a + .5 + (b - a - 1.0) * k / 3 for k in range(4)]; T.layer([V(polar(t, 18.7, bx, by)) for t in m] + [V(polar(t, 21.2, bx, by)) for t in reversed(m)], (S2, '#b5ab96', '#a3997f')[int(a * 3) % 3], None); a = b
T.layer(jag(circle(bx, by, 18.1, 40, .3), .22, 5), G3, None); T.layer(jag(circle(bx, by, 17.4, 40), .12, 6), '#9f9581', None)
for i in range(10):
    a = i * 36 + 8; T.layer([V(polar(a + k, r_, bx, by)) for k, r_ in ((-6, 5.4), (-12.5, 9.5), (-12, 13.4), (0, 16.7), (12, 13.4), (12.5, 9.5), (6, 5.4))], ROSE, None); T.layer([V(polar(a + k, r_, bx, by)) for k, r_ in ((0, 7.2), (-6.2, 12.2), (0, 15.4), (6.2, 12.2))], ROSE_L, None)
T.layer(jag(circle(bx, by, 5.0, 20), .15, 8), '#857b69', None); T.layer(circle(bx, by, 4.4, 18), '#b89a64', None); T.layer([V(polar(i * 18, 3.8 if i % 2 else 1.7, bx, by)) for i in range(20)], '#d4c08c', None)

# ------------------------------------------------------------------ water
WAT = [C(c, 'satin') for c in ('#3aaeb0', '#4fc0ba', '#339ca6')]; FAL = [C(c, 'satin') for c in ('#7fe0d8', '#c4f4ea', '#4fc8c4')]; Z = -.0
P.add(ribbon([V(polar(a, 24.0, bx, by)) for a in range(0, 361, 6)], 2.2, lambda x, y: Z, WAT, 4), 'water')
for a in (*FALLS, SPILL): P.add(ribbon(curve(to_ring(a), 1.6)[1:], 1.9, lambda x, y: Z + .015, WAT, int(a) + 60), 'water')
for a in FALLS: P.add(pool(*rimward(a, -2.4), 4.9, Z + .03, WAT, int(a) + 70, 14), 'water')
d = (rimward(SPILL) - BOSS).normalized(); e = rimward(SPILL, 1.9); P.add(ribbon([rimward(SPILL, -2), rimward(SPILL, 0), e], 1.9, lambda x, y: Z + .02, WAT, 8), 'water'); P.add(cascade(e.x, e.y, Z, -26, 4.2, -SPILL, .8, seed=9, m=7), 'water')

# ------------------------------------------------------------------ the walls: great cut storeys with vines, trees on top of them
STONE, STONE2, TURF = (SAN, SAN_L, S3, S4), ('#bfae8c', '#d2c39c', '#8f8060', '#6d6249'), (G2, G3)
def way(a): return min(abs((a - c + 180) % 360 - 180) for c in (BACK, OUT))
def hang(x, y, u, w, d, h, seed, n=2):
    """vines that hang over the front of a wall"""
    Q = random.Random(seed); t = V((u.y, -u.x))
    for j in range(n): o = V((x, y)) + u * (d * .5) + t * w * (Q.uniform(-.42, .42)); l = h * Q.uniform(.35, .9); P.add(vine([(o.x - u.x * 1.2, o.y - u.y * 1.2, h + .7), (o.x + u.x * .35, o.y + u.y * .35, h + .3), (o.x + u.x * .5 + t.x * .4, o.y + u.y * .5 + t.y * .4, h - l * .5), (o.x + u.x * .3, o.y + u.y * .3, h - l)], .13, seed * 5 + j, ('#5fae64', '#a4dc84') if j % 2 else ('#4a9a60', '#86c878'), 11 + int(l * 2.2), 1.05, (MAG, MAG_L, YEL)[(j + seed) % 3], False), 'vines')
def tree(x, y, z, h, r_, seed, cols=('#5fa36c', '#93c97f', '#437f5c')):
    Q = random.Random(seed); P.add(root([(x, y, z - .6), (x + Q.uniform(-.8, .8), y + Q.uniform(-.8, .8), z + h * .5), (x + Q.uniform(-1, 1), y + Q.uniform(-1, 1), z + h)], [r_ * .20, r_ * .14, r_ * .10], seed, BARK1, None, 7)); P.add(mound(r_, r_ * 1.05, seed + 5, cols, 11, 3, (x, y, z + h - r_ * .3), (Q.uniform(-6, 6), Q.uniform(-6, 6))))


WALLS = ((-44, 11, 7.5, 0), (-29, 8.5, 5.5, 1), (12, 11, 6.5, 1), (28, 13, 10.5, 0), (45, 12, 8.0, 1), (81, 12, 11.0, 1), (97, 13, 8.0, 0), (112, 11, 10.0, 1), (143, 12, 9.0, 1), (158, 9, 5.0, 0), (186, 10, 5.5, 1), (194, 7, 3.6, 0), (222, 9, 5.0, 0), (236, 13, 8.5, 1), (252, 13, 11.5, 0), (268, 13, 8.5, 1), (283, 12, 11.0, 1))
for i, (a, w, h, rl) in enumerate(WALLS):
    d = q.uniform(5.2, 6.6); D = P.edge(a) + 1.3 + d * .5; x, y = polar(a, D); u = V((-sin(rad(a)), -cos(rad(a)))); P.add(bastion(w, d, h, i + 3, STONE if i % 2 else STONE2, TURF, 2 if h > 6 else 1, (ROSE, ROSE_L, YEL) if rl else None).rot(0, 0, -a + q.uniform(-4, 4)).move(x, y, -.3)); hang(x, y, u, w, d, h, i + 20, 3 if h > 7 else 2); t = V((u.y, -u.x)); [P.add(mound(q.uniform(1.0, 1.8), q.uniform(1.0, 1.7), i * 7 + j, (('#5fa36c', '#93c97f', '#437f5c'), (MAG_L, '#ffd0e2', MAG))[(i + j) % 5 == 0], 8, 1, (x + u.x * d * .30 + t.x * w * e, y + u.y * d * .30 + t.y * w * e, h - .1))) for j, e in enumerate((-.34, .02, .33)) if q.random() < .75]
    if h > 6:                      # a second row behind it, higher
        h2 = h + q.uniform(3.5, 6.5); x2, y2 = polar(a + q.uniform(-4, 4), D + 6.2); P.add(bastion(w * .82, 6.4, h2, i + 60, STONE2 if i % 2 else STONE, TURF, 2).rot(0, 0, -a + q.uniform(-7, 7)).move(x2, y2, -.3)); hang(x2, y2, u, w * .8, 6.4, h2, i + 90, 1)
        i % 3 or tree(x2, y2, h2, q.uniform(4, 6), q.uniform(4.2, 5.4), i + 700); i % 3 == 1 and tree(x + u.x * -1, y + u.y * -1, h, q.uniform(2.6, 4), q.uniform(2.8, 3.6), i + 800, (MAG_L, '#ffd0e2', MAG) if i % 2 else ('#5fa36c', '#93c97f', '#437f5c'))
    elif i % 2: tree(x - u.x, y - u.y, h, 2.8, 2.8, i + 900)
for a in FALLS:                   # where the water comes over the wall: a high wall with a stone lip between two pillars
    h = {-58: 12.0, 66: 15.0, 128: 10.5}[a]; u = V((-sin(rad(a)), -cos(rad(a)))); t = V((u.y, -u.x)); D = P.edge(a) + 1.0; x, y = polar(a, D + 3.6); P.add(bastion(10.5, 6, h - .5, int(a) + 300, STONE, None, 2).rot(0, 0, -a).move(x, y, -.3))
    for s in (-1, 1): c = V(polar(a, D + 1.4)) + t * s * 4.6; P.add(bastion(2.6, 3.0, h + 2.4, int(a) + s, STONE2, TURF, 2).rot(0, 0, -a).move(c.x, c.y, -.3)); hang(c.x, c.y, u, 2.2, 3.0, h + 2.4, int(a) * 3 + s + 400, 2); b = rimward(a + s * 5.6, .2); P.add(boulder((2.6, 2.2, 2.4), int(a) + s + 90, SAN, G2, S4, 16).rot(0, 0, s * 40).move(b.x, b.y, 0))
    l = V(polar(a, D + 1.2)); P.add(loft([R((0, 0, 0), 3.5, 2.6, col=S3, sq=5), R((0, -.2, .5), 3.9, 3.1, sq=5), R((0, -.2, .8), 3.7, 2.9, col=SAN_L, sq=5)], 12, S3, flat=True).rot(0, 0, -a).move(l.x, l.y, h - .95)); p = V(polar(a, D - 1.2)); P.add(cascade(p.x, p.y, h, Z - .1, 5.6, -a, 1.0, seed=int(a) + 80), 'water'); e = l - u * 2.2; P.add(ribbon([l - u * 3.5, l - u * 1, p], 2.7, lambda x, y: h - .02, WAT, 5), 'water')
    tree(*polar(a + 7, D + 6), h, 4, 4.6, int(a) + 500)
FAR = [(.3, 0, '#8fae94', 0), (.05, .6, '#7f9c88', 0), (.3, .3, '#a8bf9c', 0), (.05, .7, '#8aa890', 0), (.3, .4, '#b8c8a4', 0)]
for i, (a, d, r_, z) in enumerate(((-100, 76, 13, 26), (-72, 88, 15, 34), (-44, 80, 11, 22), (30, 84, 14, 30), (58, 78, 12, 24), (84, 90, 16, 38), (112, 80, 13, 27), (142, 88, 13, 22), (-124, 88, 13, 20))): x, y = polar(a, d); P.add(mesa(x, y, r_, -40, z, FAR, dict(col='#8fc49a', side='#6fa58c', h=2, out=1, teeth=1.6), 8, i + 400, r_ * .8, jit=.05), 'skirt'); P.add(mound(r_ * .72, r_ * .6, i + 500, ('#8fc49a', '#a8d4a8', '#6fa58c'), 10, 3, (x, y, z)), 'skirt')
JUN = (('#5fa06e', '#8fc47f', '#447f62'), ('#79b088', '#a4d09a', '#5c967c'), ('#93c4a0', '#b8dcb0', '#78ae98'))
for i in range(40):                 # the forest all around, paler the farther it is
    a = i * 9 + q.uniform(-4, 4); k = i % 3; w_ = abs((a - OUT + 180) % 360 - 180)
    if w_ < 17 or abs((a - BACK + 180) % 360 - 180) < 14: continue
    d = (62, 74, 90)[k] + q.uniform(-3, 5); r_ = q.uniform(7, 10) + 3 * k; z = q.uniform(-5, 2) + 4 * k; P.add(mound(r_, r_ * q.uniform(.8, 1.15), i + 1300, JUN[k], 9, 2, (*polar(a, d), z), (q.uniform(-6, 6), q.uniform(-6, 6))), 'skirt'); i % 4 or P.add(root([(*polar(a, d), z - 30), (*polar(a, d), z + 1)], [2.2, 1.6], i, ('#7d8a78', '#93a08c', '#66745f'), None, 6), 'skirt')
P.add(skirt(RIM, T.z, [(-.5, .3, .1, .15, G3), (-.7, -.1, .2, .1, S4), (-3.4, .3, .6, .2, S1), (-3.9, -.3, .5, .1, S4), (-7.5, .4, .9, .3, S3), (-8.1, -.3, .5, .1, S4), (-15, .9, 1.6, .5, '#8f8a6c'), (-24, 1.2, 2.4, .8, '#6f8f78'), (-42, 2, 4, 1.4, '#7fa890')], 6), 'skirt')
for i in range(24): a = q.uniform(150, 260) if i < 14 else q.uniform(-30, 12); E = P.edge(a) + 1.6; l = q.uniform(3, 10); P.add(vine([(*polar(a, E - .6), .4), (*polar(a + .6, E + .5), 0), (*polar(a + 1, E + .7), -l * .5), (*polar(a + .4, E + .5), -l)], .10, i + 40, IVY, 7 + int(l), .6, MAG if i % 3 == 0 else None), 'skirt')

# ------------------------------------------------------------------ the gate of the temple and the tree that grew through it
def temple():
    A = []
    for s in (-1, 1):
        A.append(loft([R((s * 4.9, 0, -.5), 2.5, 1.9, col=S4, sq=5), R((s * 4.9, 0, .7), 2.4, 1.8, sq=5), R((s * 4.9, 0, .8), 2.0, 1.45, col=SAN, sq=5), R((s * 4.8, 0, 3.4), 1.85, 1.35, sq=5), R((s * 4.8, 0, 3.5), 2.05, 1.55, col=S3, sq=5), R((s * 4.8, 0, 3.95), 2.05, 1.55, sq=5), R((s * 4.8, 0, 4.0), 1.8, 1.3, col=SAN_L, sq=5), R((s * 4.7, 0, 7.4), 1.65, 1.2, sq=5), R((s * 4.7, 0, 7.5), 2.2, 1.7, col=S3, sq=5), R((s * 4.7, 0, 8.2), 2.3, 1.8, col=SAN, sq=5), R((s * 4.7, 0, 8.7), 2.3, 1.8, sq=5)], 12, SAN, flat=True, jit=.05, seed=s + 4))
        A.append(box((4.6, 2.6, 1.5), (s * 4.3, 0, 9.4), .16, (.96, .96), .06, s + 8, SAN_L).rot(0, s * 5, 0, (s * 5, 0, 9))); A.append(box((3.8, 3.1, .7), (s * 5.0, 0, 10.5), .14, (.92, .92), .06, s + 9, S3).rot(0, s * 6, 0, (s * 5, 0, 9))); A.append(loft([R((s * 5.6, 0, 10.7), 1.5, 1.2, sq=5), R((s * 5.6, 0, 11.6), 1.2, 1.0, col=SAN, sq=5), R((s * 5.6, 0, 12.8), .2, .2)], 8, SAN_L, flat=True, jit=.05))
        for k in range(3): A.append(loft([R((s * 4.8, -1.28 - .02 * k, 5.7), 1.05 - k * .34, col=(S3, ROSE, YEL)[k], shape=[1.15, .72] if k < 2 else None), R((s * 4.8, -1.42 - .06 * k, 5.7), .95 - k * .34, shape=[1.15, .72] if k < 2 else None)], 12 if k < 2 else 8, S3, side=(1, 0, 0)))
    B = (BRK, BRK_L, BRK_D); A += [root([(0, .2, -.6), (.2, 0, 1.6), (-.5, .1, 4.2), (.3, -.1, 7.2), (-.1, 0, 10.4), (.2, .2, 13)], [2.2, 1.7, 1.45, 1.35, 1.2, .9], 5, B, IVY, 10), root([(.2, 0, 6.6), (2.4, -.6, 8.6), (4.4, -1.4, 10.6), (6.2, -1.7, 8.4), (6.9, -1.9, 4.2), (7.2, -2.3, -.3)], [.95, .8, .62, .5, .42, .25], 6, B, IVY, 7), root([(-.2, 0, 7.2), (-2.6, -.5, 9.0), (-4.6, -1.3, 10.7), (-6.6, -1.6, 7.6), (-6.4, -2.0, 3.0), (-7.0, -2.4, -.3)], [.9, .78, .6, .5, .4, .25], 7, B, IVY, 7), root([(.3, -.4, 1.8), (1.4, -1.7, .9), (2.6, -2.9, -.3)], [.8, .55, .2], 8, B, IVY, 6), root([(-.4, -.4, 1.5), (-1.7, -1.6, .7), (-2.9, -2.4, -.3)], [.8, .5, .2], 9, B, IVY, 6)]
    A += [root([(0, 0, 11), (3.4, .4, 14), (6.6, .2, 15.6)], [.9, .6, .25], 10, B, None, 6), root([(0, 0, 11.4), (-3.2, .6, 14.6), (-6.2, .4, 16.8)], [.9, .6, .25], 11, B, None, 6), root([(0, .2, 12), (.8, 1.2, 15.6), (.3, 1.4, 18.4)], [.8, .5, .2], 12, B, None, 6)]
    for i, (x, y, z, r_) in enumerate(((6.8, 0, 15.2, 4.4), (-6.4, .3, 16.4, 4.6), (.4, 1.2, 18.4, 5.6), (3.2, -1.4, 16.4, 3.6), (-2.8, -1.6, 17.6, 3.4))): A.append(mound(r_, r_ * 1.0, i + 70, ('#5fa36c', '#93c97f', '#437f5c') if i % 2 == 0 else (MAG_L, '#ffd0e2', MAG), 12, 3, (x, y, z - 1.2), (q.uniform(-6, 6), q.uniform(-6, 6))))
    A += [vine([(x, -1.9, 10.2), (x + .2, -2.1, 8.6), (x - .1, -2.0, 10.2 - l)], .08, int(x * 9) + 40, IVY, 10, .5, MAG) for x, l in ((-3.2, 4.4), (3.4, 5.6), (5.6, 3.6), (-5.4, 5.0))]; return join(*A)


TURN = -math.degrees(math.atan2(-(bx - GATE.x), -(by - GATE.y))); P.add(temple().rot(0, 0, TURN).move(GATE.x, GATE.y, T.z(*GATE))); P.box(GATE.x, GATE.y, 7.4, 2.3, TURN); [T.around(GATE.x + cos(rad(TURN)) * k, GATE.y + sin(rad(TURN)) * k, 2.4, 8) for k in (-5, 0, 5)]
def lady(broken=0, seed=1):
    """a stone woman with a flower instead of a face"""
    f = [1.10, .88] * 6; A = [loft([R((0, 0, -.4), 1.9, col=S4, sq=4), R((0, 0, .9), 1.8, sq=4), R((0, 0, 1.0), 1.5, col=SAN, sq=4), R((0, 0, 1.35), 1.45, sq=4)], 8, S3, flat=True, jit=.03, seed=seed), loft([R((0, 0, 1.3), 1.25, 1.1, shape=f), R((.05, 0, 2.6), .95, .85, shape=f, turn=4), R((0, 0, 4.0), .62, .52, shape=f, turn=8, col=SAN_L), R((0, .02, 4.6), .55, .42), R((0, 0, 5.5), .82, .5, col=SAN), R((0, 0, 5.85), .70, .40), R((0, 0, 6.05), .26, .26), R((0, 0, 6.5), .22, .22)], 12, SAN, flat=True)]
    for s in (-1, 1): A.append(tube([(s * .78, 0, 5.65), (s * .98, -.25, 4.85), (s * .42, -.85, 4.5)], [.24, .20, .15], 6, SAN_L))
    A.append(loft([R((0, -.95, 4.35), .22, col=S3), R((0, -.95, 4.5), .6), R((0, -.95, 4.75), .72, col=SAN_L), R((0, -.95, 4.7), .5, col=G2)], 9, SAN, flat=True)); A += [blade_leaf(.7, .2, a, IVY + ('#b4d890',), two=True).move(0, -.95, 4.7) for a in (200, 290, 340)]
    H = [loft([R((0, .25, 0), .34), R((0, .05, 0), .62, col=SAN), R((0, -.18, 0), .52), R((0, -.26, 0), .30, col=S2), R((0, -.42, 0), .22)], 9, SAN_L, side=(1, 0, 0))] + [blade_leaf(1.15, .34, a, (SAN_L, SAN, S2), .15, .25, .35, True).rot(90, 0, 0).move(0, .02, 0) for a in range(12, 372, 40)]
    h = join(*H).move(0, 0, 7.1)
    if broken: b = join(*A).cut((0, 0, 3.7), (.35, -.1, .9), keep='neg'); return join(b, h.move(0, 0, -7.1).rot(-62, 0, 24).move(1.9, -1.9, .55), vine([(cos(t) * 1.3, sin(t) * 1.3, .5 + t * .55) for t in range(6)], .06, seed, IVY, 10, .4, MAG))
    return join(*A, h, vine([(cos(t) * (1.5 - t * .12), sin(t) * (1.4 - t * .12), .6 + t * .62) for t in range(8)], .06, seed, IVY, 14, .4))


for x, y, b, s in ((*polar(252, 37.5), 0, 1.25), (*polar(97, 39), 1, 1.2), (*polar(-27, 39.5), 0, 1.1), (*polar(186, 38.5), 1, 1.0)): t = -math.degrees(math.atan2(-(bx - x), -(by - y))); P.add(lady(b, int(x)).scale(s).rot(0, 0, t).move(x, y, T.z(x, y))); P.circle(x, y, 1.75 * s); T.around(x, y, 1.75 * s, 10)
def gate(s): return join(loft([R((0, 0, -1), 1.7, col=S4, sq=5), R((0, 0, .6), 1.6, sq=5), R((0, 0, .7), 1.3, col=SAN, sq=5), R((0, 0, 3.0), 1.15, sq=5), R((0, 0, 3.1), 1.35, col=S3, sq=5), R((0, 0, 3.5), 1.35, sq=5), R((0, 0, 3.6), 1.05, col=SAN_L, sq=5), R((0, 0, 5.2), .95, sq=5), R((0, 0, 5.3), 1.45, col=S3, sq=5), R((0, 0, 5.8), 1.5, sq=5), R((0, 0, 5.85), 1.1, col=SAN, sq=5), R((0, 0, 6.5), .9, sq=5), R((0, 0, 7.2), 0)], 12, SAN, flat=True, jit=.04, seed=s + 5), vine([(cos(t * 1.1) * (1.7 - .06 * t), sin(t * 1.1) * (1.7 - .06 * t), .3 + t * .7) for t in range(9)], .08, s + 3, IVY, 20, .46, MAG))
for a in (BACK, OUT): P.gate(a, gate)

# ------------------------------------------------------------------ what stands there
for n_, a, d, s, r_ in [('ruin_a', 14, 38.5, 1.1, 1.2), ('ruin_a', 235, 36.5, 1.15, 1.2), ('ruin_a', 270, 37, 1.1, 1.2), ('big_ruin_b', 285, 38, 1.1, 1.2), ('big_ruin_b', 85, 37.5, 1.05, 1.2), ('ruin_a', 111, 37.5, 1.1, 1.2), ('big_ruin_b', 152, 38, 1.1, 1.2), ('big_block_s', 143, 35, 1.0, 1.6), ('big_block_s', -34, 36, 1.0, 1.6)] + [('tree_bloom_' + k, a, d, s, .28) for k, a, d, s in (('a', 226, 41.5, 1.5), ('b', 231, 43, 1.15), ('c', 244, 42, 1.3), ('a', 249, 43, 1.75), ('b', 263, 41.5, 1.5), ('a', 278, 41.5, 1.35), ('c', 273, 43, 1.0), ('c', -41, 41, 1.45), ('b', -36, 42.5, 1.05), ('b', 44, 40.5, 1.5), ('a', 51, 38.5, 1.7), ('c', 7, 41.5, 1.2), ('a', 33, 44, 1.2), ('c', 90, 42, 1.35), ('a', 104, 42, 1.65), ('b', 116, 40, 1.2), ('b', 155, 41, 1.45), ('a', 147, 41, 1.15), ('c', 190, 41.5, 1.25), ('a', 183, 42, 1.0))]: P.stand(n_, *polar(a, d), s=s, solid=r_)
def pick(q, x, y, e):
    g = q.random(); return 'flower_m' if g < .16 else 'flower_y' if g < .28 else 'soft_broad_b' if g < .42 else 'soft_fern_b' if g < .54 else 'block_r' if g < .58 else 'soft_clover_a' if g < .66 else 'grass_r'


stone = [l['poly'] for l in T.L[1:] if l['col'] in (S1, S2, BED) and l['off'] is not None and l['col'] != S2 or l['col'] == BED]; stone = [l['poly'] for l in T.L[1:] if l['col'] == BED and l['off'] is not None and len(l['poly']) < 40] + [strip(l, 5.0, 0, 1) for l in WAYS]
P.scatter(430, lambda x, y, near: 0 if math.hypot(x - bx, y - by) < 27 else near * .7 + max(0, n2(x, y, 9, 13) - .05) * 1.1, pick, stone, .3, 12000)
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[ENTRY.x, -ENTRY.y], falls=[[round(v, 1) for v in (rimward(a, .6).x, -rimward(a, .6).y)] for a in FALLS])
def mist(co): d = math.hypot(co.x, co.y); return max(smooth((-4 - co.z) / 28) * .88, smooth((d - 60) / 60) * .6), (.80, .92, .82)


P.build(T, ('scenery', 'vines', 'cliffs', 'skirt'), reach=8, opts={'ground': dict(ao=.60, gain=.93), 'water': dict(ao=.2), 'skirt': dict(fade=mist, ao=.45)}); P.save('thornwater'); export('world_thornwater')

"""Region 1, Coral Gardens: the garden of a palace that sank -> assets/world_coral.glb, js/world/coral.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
OUT = 24.2; P = Region(31, [(OUT, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 8))
def height(x, y):
    h = .8 * n2(x, y, 25, 7) + 1.1 * bump(x, y, -32, -24, 20) + 1.0 * bump(x, y, 32, -22, 20) + .9 * bump(x, y, 34, 26, 18); w = flat(math.hypot(x - BOSS.x, y - BOSS.y), 18.5, 29); h = h * (1 - w) + .1 * w; return P.level(x, y, h)


def wall(a): a = (a + 180) % 360 - 180; return 33 < a < 112 or -118 < a < -34
RIM = P.rim(wall); T = P.T = Terrain(RIM, height, SAND, .12, 4.8, 5); bx, by = BOSS
road = curve([(-5, -52), (-3, -38), (-4.5, -27), (-1, -15)], 2.2), curve([(8, 25), (13, 33), polar(OUT, 42), polar(OUT, 52)], 2.2)
for l, s in zip(road, (3, 8)): T.layer(strip(l, 5.2, .4, s), MARB, .0, .24, MARB_D)
T.layer(jag(circle(bx, by, 18.4, 40), .7, 3), MARB_D, .12); T.layer(jag(circle(bx, by, 17.2, 40, .5), .7, 5), SAND_L, .12); T.layer(jag(circle(bx, by, 16.2, 40), .5, 4), SAND, .12)
for i in range(5):
    a = i * 72; T.layer([V(polar(a + u, r, bx, by)) for u, r in ((0, 2.2), (-15, 6), (-17, 9.5), (0, 14.4), (17, 9.5), (15, 6))], SAND_D, .12); T.layer([V(polar(a + u, r, bx, by)) for u, r in ((0, 3.4), (-11, 6.4), (-12.5, 9.2), (0, 12.8), (12.5, 9.2), (11, 6.4))], SAND_L, .12)
P.add(skirt(RIM, T.z, [(-.5, .3, .1, .12, SAND_D), (-.6, -.1, .2, .1, '#a98a78'), (-3.4, .2, .6, .3, REEF_L), (-4.0, .5, .7, .14, PINK_D), (-9, .2, 1.1, .3, REEF), (-17, .8, 2, .8, REEF_D), (-36, 2, 4, 1.2, '#2c5a78')], 6), 'skirt')
def reef(x, y, r, z1, seed, z0=-1.4):
    p = loft([R((x, y, -12), r * .6, col='#2c5a78'), R((x, y, z0), r * 1.02, col=REEF_D, shape=outline(9, seed)), R((x, y, z1 * .45), r * .92, col=REEF, turn=8, shape=outline(9, seed), zig=.4), R((x, y, z1 * .86), r * .86, col=REEF_L, turn=14, shape=outline(9, seed + 1), zig=.3), R((x, y, z1), r * .66, turn=20, shape=outline(9, seed + 1))], 10, REEF, flat=True); return p


POSTS = [P.dir[OUT] * 47.2 + V((P.dir[OUT].y, -P.dir[OUT].x)) * s * 5.6 for s in (-1, 1)]; a = -116
while a < 112:
    if not wall(a): a += 2; continue
    r = q.uniform(4.6, 7); hi = q.uniform(5.5, 10); x, y = polar(a, P.edge(a) + r * .84)
    if min((V((x, y)) - p).length for p in POSTS) > r + 1.6:
        P.add(reef(x, y, r, hi, int(a * 11) + 5000)); k = q.randrange(4); c = list(CORALS.values())[k % 3]; u = -V((x, y)).normalized()
        P.stand(('tree_table_a', 'tree_horn_a', 'tree_fan_a', 'tree_table_b')[k], x, y, z=hi - .3, s=q.uniform(.8, 1.2)); P.add(shelf(r * .5, .5, (x + u.x * r * .9, y + u.y * r * .9, hi * q.uniform(.3, .6)), c, 10, int(a), (0, 0)))
    a += r * 1.5 / 47 * 57.3
def half(s): return scallop(12.5, (PEACH_D, PEACH, '#ffe6d6', PINK), 6, 3, 4, 86).move(0, 0, -.8)
P.gate(OUT, half)
for n_, x, y, s, r in (('tree_table_a', -24, -29, 1.0, .5), ('tree_horn_a', 21, -31, 1.0, .6), ('tree_fan_a', -34, 14, 1.0, .5), ('tree_table_b', 33, -14, 1.2, .5), ('tree_fan_b', 30, 14, 1.1, .5), ('tree_horn_b', -18, 36, 1.1, .5), ('tree_table_a', 24, 34, .9, .5), ('reef_a', -36, -12, 1.2, 1.9), ('reef_c', 38, 3, 1.1, 1.9), ('tubes_a', -24, 24, 1.1, 1.0), ('rose_a', 14, -34, 1.1, 1.2), ('rose_a', -15, -33, 1.0, 1.2)): P.stand(n_, x, y, s=s, solid=r)
def pick(q, x, y, e): g = q.random(); return 'soft_anem_a' if g < .14 else 'soft_anem_b' if g < .28 else 'reef_b' if g < .36 else 'grass_w' if g < .7 else 'grass_x'


P.scatter(230, lambda x, y, near: near * .7 + max(0, n2(x, y, 9, 13) - .25) * (.6 if math.hypot(x - bx, y - by) > 20 else 0), pick, [l['poly'] for l in T.L[1:] if l['col'] in (MARB, MARB_D)])
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[-3, 38])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.17, .58, .68))
P.build(T, opts={'ground': dict(ao=.6, gain=.94), 'skirt': dict(fade=mist, ao=.45)}); P.save('coral'); export('world_coral')

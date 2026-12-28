"""Region 3, The Wreckyard: ships that did not get past the court -> assets/world_wreck.glb, js/world/wreck.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK, OUT = 153.4, 11.5; P = Region(53, [(OUT, 0), (BACK, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS
S1, S2, S3, RK, WO, WO_L, BRASS = '#4a5f84', '#5f7898', '#3a4a70', '#2c3f64', '#6f5a58', '#8a6e60', C('#c9a35a', 'metal')
def height(x, y):
    h = .9 * n2(x, y, 22, 11) + 1.0 * bump(x, y, 34, -24, 18); w = flat(math.hypot(x - bx, y - by), 19, 29); return P.level(x, y, h * (1 - w))


RIM = P.rim(); T = P.T = Terrain(RIM, height, S1, .05, 4.8, 5)
T.layer(jag(circle(bx, by, 18.8, 40), .6, 3), S3, .05); T.layer(jag(circle(bx, by, 17.4, 40), .5, 4), S1, .05)
for i in range(8):
    a = i * 45; l = 15.6 if i % 2 == 0 else 10.5
    for s, c in ((-1, S2), (1, S3)): T.layer([V(polar(a, l, bx, by)), V(polar(a + s * 22.5, 4.4, bx, by)), V((bx, by))], c, .05)
P.add(skirt(RIM, T.z, [(-.6, .3, .1, .2, S3), (-4, .2, .8, .3, RK), (-10, .6, 1.4, .5, '#22335a'), (-36, 2, 4, 1.2, '#182748')], 6), 'skirt')
for s in (-1, 1): P.add(join(*[tube([(-31 + s * 3.4, y, -.6), (-31 + s * 5.4, y, 2.2), (-31 + s * 5.6, y, 5.4), (-31 + s * 4.4, y, 8)], [.4, .36, .3, .22], 5, WO) for y in range(-8, 17, 3)], *[box((.25, 25, 1.0), (-31 + s * (4.9 + .12 * k), 4, 1.0 + k * 1.15), .04, jit=.05, seed=k, col=WO_L if k % 2 else WO) for k in range(4)])); P.box(-31 + s * 5.2, 4, .8, 12.4)
P.add(loft([R((33, 2, 0), 4, 5, col=WO), R((35, 9, 2), 4.4, 5, col=WO_L), R((37, 17, 6), 2.2, 4), R((38.5, 23, 9), .2, 2)], 8, WO)); P.box(34.5, 7, 4.4, 7, -14)
P.gate(OUT, lambda s: pillar(3 + s, WO, RK, WO_L, S2, WO, C('#9dffc0', 'soft')))
a = 0
while a < 360:
    if P.free_way(a, 12): r = q.uniform(2, 4); x, y = polar(a, P.edge(a) + r * .7); P.add(boulder((r * 2, r * 1.8, q.uniform(2, 7)), int(a * 9), RK, S3, '#22335a', 16).move(x, y, 0))
    a += q.uniform(7, 12)
P.scatter(160, lambda x, y, near: near * .7, lambda q, x, y, e: ('grass_x', 'reef_b')[q.randrange(2)], [l['poly'] for l in T.L[1:]])
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[17, 34])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.08, .17, .34))
P.build(T, opts={'ground': dict(ao=.6, gain=.94), 'skirt': dict(fade=mist, ao=.45)}); P.save('wreck'); export('world_wreck')

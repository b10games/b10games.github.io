"""Region 2, Kelp Cathedral: a gothic hall without a roof, under kelp as high as towers -> assets/world_kelp.glb, js/world/kelp.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK, OUT = -155.8, -26.6; P = Region(42, [(OUT, 0), (BACK, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 4)); bx, by = BOSS; AX = 22
G1, G2, G3, SLAB, SLAB_D = '#6f9a86', '#8fae9a', '#4f7a74', '#a8c4a8', '#5f8a80'
def height(x, y):
    h = .5 * n2(x, y, 24, 9) + .8 * bump(x, y, 34, -26, 18); w = flat(math.hypot(x - bx, y - by), 20, 30); return P.level(x, y, h * (1 - w))


RIM = P.rim(); T = P.T = Terrain(RIM, height, G3, .05, 4.8, 5)
for l, s in zip((curve([polar(BACK, 52), polar(BACK, 40), (-10, -24), (-4, -16)], 2.2), curve([(-8, 22), (-14, 31), polar(OUT, 42), polar(OUT, 52)], 2.2)), (3, 8)): T.layer(strip(l, 5.4, .3, s), SLAB_D, .08, .2, G3)
T.layer(circle(bx, by, 19.2, 36), G1, .1, .3, SLAB_D); T.layer(circle(bx, by, 17.6, 36), SLAB_D, .1); T.layer(circle(bx, by, 17.0, 36), G1, .1)
for i in range(12):
    a = i * 30 + AX; T.layer([V(polar(a + u, r, bx, by)) for u, r in ((0, 4.6), (-9, 8.5), (-12, 12), (0, 16.4), (12, 12), (9, 8.5))], G2 if i % 2 else G3, .1)
T.layer(circle(bx, by, 4.4, 12, .5), SLAB_D, .1); T.layer(circle(bx, by, 3.8, 12, .5), G2, .1)
P.add(skirt(RIM, T.z, [(-.6, .3, .1, .1, SLAB_D), (-4, .2, .8, .3, G3), (-10, .6, 1.4, .5, '#33605f'), (-36, 2, 4, 1.2, '#1f4a50')], 6), 'skirt')
ux, uy = polar(AX, 1); px, py = uy, -ux
for s in (-1, 1):
    for k in range(6):
        t = -21 + k * 8.4; x, y = bx + px * s * 23.5 + ux * t, by + py * s * 23.5 + uy * t
        P.add(loft([R((x, y, -.6), 1.5, sq=4, col=SLAB_D), R((x, y, .9), 1.35, sq=4), R((x, y, 1), .95, col=SLAB, sq=3), R((x, y, 8), .8, sq=3), R((x, y, 8.1), 1.2, col=SLAB_D, sq=4), R((x, y, 9), 1.3, sq=4)], 8, SLAB, flat=True)); P.circle(x, y, 1.45); T.around(x, y, 1.45, 8)
        if k < 5: a0 = V((x, y, 9)); a1 = a0 + V((ux, uy, 0)) * 8.4; m = (a0 + a1) / 2 + V((0, 0, 6)); P.add(tube([a0, a0.lerp(m, .55) + V((0, 0, 1.4)), m], [.8, .62, .55], 5, SLAB)); P.add(tube([a1, a1.lerp(m, .55) + V((0, 0, 1.4)), m], [.8, .62, .55], 5, SLAB))
wx, wy = bx + ux * 41, by + uy * 41; W = [box((26, 2.2, 8), (0, 0, 3.4), .3, col=SLAB_D), ring(6.6, .9, 24, 5, SLAB, 1.2).rot(90, 0, 0).move(0, 0, 14)]
for i in range(12): a = rad(i * 30 + 15); W.append(plate([(sin(a + u) * r, cos(a + u) * r) for u, r in ((-.06, 2.0), (-.21, 5.4), (0, 6.2), (.21, 5.4), (.06, 2.0))], .3, .05, C(('#ff6f8f', '#ffc85a', '#6fe0a0', '#5fc4ff', '#b48aff', '#ff9a5a')[i % 6], 'soft')).move(0, 0, 14))
P.add(join(*W).rot(0, 0, -AX).move(wx, wy, 0)); P.box(wx, wy, 13, 1.4, -AX)
P.gate(OUT, lambda s: pillar(3 + s, SLAB, SLAB_D, G2, G1, SLAB, C('#e6ff9a', 'soft')))
a = 0
while a < 360:
    if P.free_way(a, 12): x, y = polar(a, P.edge(a) + q.uniform(-1.4, 2.4)); P.stand('sway_kelp_a' if q.random() < .6 else 'sway_kelp_b', x, y, s=q.uniform(.8, 1.25), z=-.3)
    a += q.uniform(5, 9)
P.scatter(200, lambda x, y, near: near * .7, lambda q, x, y, e: ('grass_w', 'grass_x', 'reef_b', 'grass_x')[q.randrange(4)], [l['poly'] for l in T.L[1:]])
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[-14, 35])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.08, .40, .40))
P.build(T, opts={'ground': dict(ao=.6, gain=.94), 'skirt': dict(fade=mist, ao=.45)}); P.save('kelp'); export('world_kelp')

"""Region 4, The Abyss Throne: a ballroom of mother-of-pearl at the edge of a trench -> assets/world_abyss.glb, js/world/abyss.js
The Empress (boss_octavia.py) sits at (0, 51) in the open shell behind the edge: x -15..15, y 40..66 is hers."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK = -168.5; P = Region(64, [(BACK, 0)], 45, dents=((0, 26, 8.5),), wob=(.6, .3), lib=OWN); q = P.q; BOSS = V((0, 10)); bx, by = BOSS
N1, N2, N3, AB, AB_D, GDC, PEARL = '#8a86c4', '#a29cd2', '#6a68ac', '#2a2860', '#1c1a48', C('#f0c86a', 'gold'), '#ffe9f6'
def height(x, y): return P.level(x, y, .15 * n2(x, y, 30, 3) * (1 - flat(math.hypot(x - bx, y - by), 22, 32)))


RIM = P.rim(jagged=.15); T = P.T = Terrain(RIM, height, N3, .0, 5.2, 9)
T.layer(circle(bx, by, 19.4, 40), N1, .0); T.layer(circle(bx, by, 18.8, 40), GDC, .0); T.layer(circle(bx, by, 18.4, 40), N1, .0)
for i in range(8):
    a = i * 45 + 22.5; L, Rr = [], []
    for k in range(9): t = k / 8; w = 13 * (1 - t) ** .8 + .6; r = 3 + 13.5 * t; L.append(V(polar(a + 46 * t - w, r, bx, by))); Rr.append(V(polar(a + 46 * t + w, r, bx, by)))
    T.layer(L + list(reversed(Rr)), N2 if i % 2 else N3, .0)
T.layer(circle(bx, by, 4.2, 16), GDC, .0); T.layer(circle(bx, by, 3.8, 16), N2, .0)
P.add(skirt(RIM, T.z, [(-.5, .3, .02, .0, PEARL), (-1.6, -.2, .1, .1, N1), (-7, .4, .8, .4, AB), (-16, 1, 2, .9, AB_D), (-36, 3, 5, 1.8, '#100e30')], 6), 'skirt')
S = [scallop(27, ('#4a3f8c', '#6a5cb4', '#e8c8f0', GDC), 11, 5, -58, 58, .10, .04).move(0, 63, -1), scallop(20, ('#4a3f8c', '#6a5cb4', '#e8c8f0', GDC), 11, 6, -80, 80, .08, .05).rot(96, 0, 0).move(0, 62, -2.6)]
P.add(join(*S))
def column(h, seed):
    q_ = random.Random(seed); s = 1 if seed % 2 else -1; return tube([(0, 0, -.6), (0, 0, 1), (s * .3, 0, h * .4), (s * -.3, 0, h * .7), (s * .8, 0, h * .92), (s * 2.6, 0, h), (s * 3.4, 0, h * .9), (s * 2.9, 0, h * .82)], [1.7, 1.4, 1.1, .9, .75, .55, .4, .1], 7, N3)


for a in (48, 72, 96, 120, 144, 168, 214, 238, 262, 286, 310): x, y = polar(a, P.edge(a) - 1.2); P.add(column(q.uniform(10, 14), int(a)).rot(0, 0, -a).move(x, y, 0)); P.circle(x, y, 1.6); T.around(x, y, 1.6, 9)
P.gate(BACK, lambda s: pillar(5 + s, N2, AB, N1, N3, PEARL, C('#7ff6ff', 'soft')))
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[-8, 37])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.06, .05, .2))
P.build(T, opts={'ground': dict(ao=.55, gain=.94), 'skirt': dict(fade=mist, ao=.45)}); P.save('abyss'); export('world_abyss')

"""What is seen far away on the map TANGLEWILD -> assets/far_tangle.glb: `worldtree`, twisted roots that became one trunk, a red and golden crown, flat on top; the queen stands at (0, 0, 0) and looks to -Y"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_tangle import *
M = Place(); r = random.Random(5); B = ('#7a4a40', '#9a6450', '#55323a'); L = (('#e8763f', '#ffb45a', '#c04a40'), ('#d95840', '#ff8f4a', '#a8383f'), ('#f0a04a', '#ffd27a', '#d9683a'))
M.add(loft([R((0, 0, -86), 25, col=B[2]), R((0, 0, -60), 15, col=B[0], turn=14), R((0, 0, -34), 13, turn=30), R((0, 0, -12), 19, col=B[1], turn=44), R((0, 0, -4), 27, turn=50), R((0, 0, -3), 25, col='#c98a55', turn=50)], 11, B[0], flat=True, jit=.8, seed=3), 'worldtree')
for i in range(13):                # the roots wind around each other
    a = i * 27.7; w = r.uniform(3.6, 6.2); t = r.uniform(70, 120); pts = [(*polar(a - 36, 60 + r.uniform(-8, 14)), -90), (*polar(a - 12, 31), -78), (*polar(a + t * .25, 18), -58), (*polar(a + t * .55, 14.5), -36), (*polar(a + t * .85, 20), -14), (*polar(a + t, 34 + r.uniform(0, 8)), -3)]; l = arc(pts, 15); M.add(root(l, [w * (1.15 - .6 * k / len(l)) for k in range(len(l))], i + 7, B, ('#c9683f', '#e8954a'), 7, .72), 'worldtree')
for i in range(34):                # the crown: low in the middle and in front, high at the sides and behind
    a = i * 137.5 + r.uniform(-9, 9); d = 24 + 34 * ((i + .5) / 34) ** .8; front = max(0, -cos(rad(a))); x, y = polar(a, d * (1.18 if front < .5 else 1.0)); z = -11 + (d - 24) * .10 + (1 - front) * r.uniform(2, 13) * (d > 32) - front * 5; w = r.uniform(11, 17); M.add(mound(w, w * .62, i + 20, L[i % 3], 9, 1 + (i % 3 == 0), (x, y, z), (r.uniform(-7, 7), r.uniform(-7, 7))), 'worldtree')
for i in range(12): a = i * 30 + 9; x, y = polar(a, r.uniform(40, 62)); M.add(mound(r.uniform(8, 12), 7, i + 80, L[(i + 1) % 3], 8, 1, (x, y, r.uniform(-30, -20))), 'worldtree')
M.build(reach=26, ao=.6, rays=24, hide=()); export('far_tangle', clips=False)

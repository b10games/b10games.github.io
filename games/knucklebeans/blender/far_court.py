"""What is seen far away on the map THE DROWNED COURT -> assets/far_court.glb: `pearl`, the drowned palace on its cliff, its top (0, 0, 0) is the hinge side of the great shell in which the Empress sits (she looks to -Y)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
M = Place(); r = random.Random(5); G = [(1.14 if i % 2 else .88) + r.uniform(-.09, .09) for i in range(14)]
M.add(loft([R((0, 14, -78), 96, 46, col='#3a5f94', shape=G), R((0, 14, -40), 60, 32, col='#4f7db0', turn=4, shape=G), R((0, 12, -16), 38, 22, col='#6f9cc4', turn=8, shape=G), R((0, 12, -1), 27, 15, col='#8fb8d4', turn=8)], 14, '#4f7db0', flat=True), 'pearl')
M.add(scallop(28, ('#8a7fd0', '#b0a4e8', '#ffd9f0', '#ffe9f6'), 11, 5, -58, 58, .1, .04).move(0, 13, -1), 'pearl')
for x, y, w, h in ((-34, 12, 6, 34), (36, 14, 5, 26), (-50, 18, 7, 18), (52, 20, 6, 14), (-22, 24, 4, 44), (24, 26, 4, 38)): M.add(loft([R((x, y, -40), w * 1.1, sq=3), R((x, y, h * .8), w * .8, sq=3, col='#a9c8dc'), R((x, y, h * .82), w * 1.1, sq=3, col='#6f7cc4'), R((x, y, h * 1.25), 0)], 6, '#8fb8d4', flat=True), 'pearl')
M.build(reach=26, ao=.6, rays=24, hide=()); export('far_court', clips=False)

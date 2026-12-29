"""The drowned palace far away, on its cliff: towers with lit windows and roofs like shells, on top the great scallop in which the Empress sits (her seat is the origin) -> assets/far_court.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
W1, W2, W3, LIT, GO = '#c6c6de', '#efeaf4', '#8d92bd', C('#ffd48a', 'glow'), C('#f0c86a', 'gold')
ROOFS = (('#e87f98', '#c0567c'), ('#a888d6', '#7a5cb0'), ('#63b8b8', '#3f8a98'), ('#f0ac86', '#cc7a6a')); q = random.Random(7); P = []
def slit(x, y, z, h, w=.9): return plate([(-w / 2, 0), (w / 2, 0), (w / 2, h * .7), (0, h), (-w / 2, h * .7)], .4, .08, LIT, W3).move(x, y, z)
def tower(x, y, r, z0, z1, roof, k, windows=2, rh=None):
    """a slim tower that gets wider below; its roof is a cone of cut shells"""
    a, b = ROOFS[k]; H = z1 - z0; rh = rh or r * 3.6; n = 8; t = q.uniform(0, 40); A = [loft([R((x, y, z0), r * 1.7, col=W3, turn=t), R((x, y, z0 + H * .38), r * 1.18, col=W1, turn=t, zig=.5), R((x, y, z1 - r * 1.0), r, turn=t), R((x, y, z1 - r * .7), r * 1.30, col=W2, turn=t), R((x, y, z1), r * 1.34, turn=t)], n, W1, flat=True)]
    A.append(loft([R((x, y, z1 - .1), r * 1.62, col=b, turn=t, shape=[1.06, .94]), R((x, y, z1 + rh * .10), r * 1.36, col=a, turn=t, zig=r * .16), R((x, y, z1 + rh * .36), r * .84, col=b, turn=t + 22, zig=r * .14), R((x, y, z1 + rh * .62), r * .44, col=a, turn=t + 44), R((x, y, z1 + rh), .06)], n, a, flat=True) if roof else fanroof(r).move(x, y, z1)); A.append(spike((x, y, z1 + rh * .94), (x, y, z1 + rh * 1.30), r * .13, 5, col=GO, segs=2, full=1.4))
    for i in range(windows): z = z1 - r * 2.7 - i * H * .22; A.append(slit(x + q.uniform(-.2, .2) * r, y - r * (1.08 + .5 * max(0, (z1 - z) / H - .4)), z, r * 1.15, r * .42))
    return join(*A)
def fanroof(r): return join(*[valve(r * 2.0, ('#e87f98', '#f0b0a0', '#efeaf4', '#e87f98', '#efeaf4'), 5, 60, .16, 3, (.0, .4, .8, 1.0)).rot(-14, 0, a).move(0, 0, .1) for a in (-28, 28)], loft([R((0, 0, 0), r * .8), R((0, 0, r * .9), r * .5), R((0, 0, r * 1.2), 0)], 8, W2, flat=True))


# the terrace of the Empress and her shell
P += [loft([R((0, 5, -13), 31, 25, col=W3), R((0, 5, -7), 28.5, 23, col=W1), R((0, 5, -2.4), 27.5, 22), R((0, 5, -2.0), 30, 24.5, col=W2), R((0, 5, -.6), 30, 24.5), R((0, 5, -.2), 28.4, 23, col=GO), R((0, 5, 0), 27.6, 22.4, col='#d9cfe6')], 16, W1, flat=True), valve(33, ('#8d86cc', '#b9aee6', '#efe8ff', '#c99ae6', '#ffe6b0'), 9, 72, .20, 4).rot(-15, 0, 0).move(0, 14, -1.0)]
P += [valve(22, ('#8078c0', '#a99ede', '#efe8ff', '#c99ae6', '#ffe6b0'), 8, 78, .10, 6, (.0, .3, .6, .85, 1.0)).rot(-84, 0, 0).scale(1, -1, 1).move(0, 9, .2)]
for i in range(7): a = rad(-66 + i * 22); P.append(slit(sin(a) * 28.4, 5 - cos(a) * 23.4, -8.0, 4.6, 2.6).rot(0, 0, 0))
# the body of the palace: two more terraces, stairs that come down to us
P += [loft([R((0, 9, -46), 58, 40, col=W3), R((0, 9, -33), 48, 34, col=W1, zig=1.2), R((0, 9, -23), 44, 31), R((0, 9, -22), 47, 33.5, col=W2), R((0, 9, -20), 47, 33.5), R((0, 9, -19.6), 43, 30, col='#b7b4d6'), R((0, 8, -13), 33, 26)], 16, W1, flat=True)]
for i in range(9): a = rad(-60 + i * 15); i == 4 or P.append(slit(sin(a) * 45.4, 9 - cos(a) * 32.4, -31, 6.4, 3.0))
for i in range(11): P.append(box((17 + i * 1.3, 3.4, 2.4), (0, -18.6 - i * 2.6, -3.4 - i * 2.35), .2, col=(W2, W1)[i % 2]))
for s in (-1, 1): P += [tower(s * 13.6, -24.5, 2.6, -48, -8.5, 1, 0, 1), tower(s * 20.5, -40, 3.0, -62, -22, 1, 1, 1)]
# towers
for x, y, r, z0, z1, f, k, w in ((-33, 6, 4.4, -50, 7, 1, 0, 3), (33.5, 8, 4.0, -50, 2, 1, 1, 3), (-24, 26, 4.6, -40, 21, 1, 2, 2), (25, 27, 4.2, -40, 16, 1, 0, 2), (-47, 12, 5.2, -64, -7, 0, 1, 2), (48, 14, 5.0, -64, -10, 0, 2, 2), (-40, 27, 3.4, -50, 13, 1, 3, 2), (41, 29, 3.6, -50, 9, 1, 3, 2), (-62, 24, 4.2, -80, -18, 1, 0, 2), (64, 26, 4.4, -80, -22, 1, 1, 2), (-54, -8, 3.4, -74, -27, 1, 3, 1), (55, -6, 3.6, -74, -29, 1, 0, 1), (12, 34, 3.0, -30, 33, 1, 1, 1), (-10, 35, 2.6, -30, 38, 1, 0, 1)): P.append(tower(x, y, r, z0, z1, f, k, w))
for (x0, y0), (x1, y1), z in (((-47, 12), (-33, 6), -16), ((33.5, 8), (48, 14), -18), ((-62, 24), (-47, 12), -30), ((48, 14), (64, 26), -33)): d = V((x1 - x0, y1 - y0, 0)); w = d.length - 7; P.append(join(stones(round_arch(w, w * .36, 6), 2.2, 3.2, (W1, W2), .02), box((w + 3, 3.6, 1.4), (0, 0, w * .36 + 2.6), .1, col=W2)).rot(0, 0, math.degrees(math.atan2(d.y, d.x))).move((x0 + x1) / 2, (y0 + y1) / 2, z))
# the cliff, with the roofs of the drowned town at its foot
G = outline(16, 5, .14, .05); P.append(loft([R((0, 16, -120), 150, 84, col='#2f5a78', shape=G), R((0, 15, -84), 104, 62, col=REEF_D, turn=4, shape=G, zig=3), R((0, 13, -62), 78, 50, col='#55809a', turn=7, shape=G, zig=2.4), R((0, 11, -50), 66, 45, col='#6fa8a4', turn=9, shape=G, zig=1.6), R((0, 10, -45), 60, 41, turn=9, shape=G)], 16, REEF_D, flat=True))
for i in range(15): a = rad(-78 + i * 11.2 + q.uniform(-3, 3)); d = q.uniform(66, 96); x, y = sin(a) * d, 12 - cos(a) * d * .60; z = -56 - (d - 66) * .85; h = q.uniform(8, 13); w = q.uniform(5, 7.5); k = ROOFS[i % 4]; P += [box((w, w * .9, h), (0, 0, h / 2 - 4), .2, (.94, .94), .1, i, (W1, W2, W3)[i % 3]).rot(0, 0, q.uniform(-20, 20)).move(x, y, z), loft([R((x, y, z + h - 4.2), w * .82, col=k[0], sq=3), R((x, y, z + h + 1.6), w * .3, col=k[1], sq=3), R((x, y, z + h + 3.4), 0)], 6, k[0], flat=True), slit(x, y - w * .50, z + h * .30, 2.4, 1.2)]
for x, y, r, h, k in ((-86, 24, 13, 20, 't'), (-112, 34, 16, 34, 'p'), (88, 26, 14, 24, 'v'), (118, 38, 17, 40, 't'), (-70, 2, 9, 8, 'v'), (74, 2, 9, 6, 't')): a, b = {'t': ('#6fb8a2', '#3f8a84'), 'p': ('#ee95a6', '#c0567c'), 'v': ('#b48ad2', '#7a55a6')}[k]; S = outline(9, int(x), .2); P.append(loft([R((x, y, -110), r * 1.6, col='#2f5a78', shape=S), R((x, y, -60), r, col=REEF_D, shape=S), R((x, y, -46 + h * .4), r * .7, col='#55809a', shape=S, zig=1.5), R((x, y, -46 + h - 3), r * .62, col=b, shape=S), R((x, y, -46 + h - 2), r * 1.05, col=b, shape=S, zig=1.4), R((x, y, -46 + h), r, col=a, shape=S), R((x, y, -46 + h + 1.5), r * .4)], 9, REEF, flat=True))
bake({'pearl': join(*P).bm}, ao=.55, reach=16); export('far_court')

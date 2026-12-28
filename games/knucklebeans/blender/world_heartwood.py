"""Region 4, Heartwood Crown: the top of the world tree in the evening; growth rings as the floor, branches as thick as houses bend up around it, glowing sap, holes with clouds below -> assets/world_heartwood.glb, js/world/heartwood.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_tangle import *
BACK = 170.9; P = Region(54, [(BACK, 0)], 46, dents=((90, 20, 1.5), (255, 18, 2.0)), lib=OWN); q = P.q; BOSS = V((0, 10)); bx, by = BOSS; ENTRY = V((6, -38))
W1, W2, W3, W4, W5, BARKS, LEAFM = '#a88874', '#b99a82', '#8c6d62', '#c8aa8e', '#6f5150', (BK, BK_L, BK_D), ('#c9683f', '#e8954a'); HOLES = ((31, -9, 3.0), (-29.5, -15, 3.5), (-34, 19, 2.5)); VOID = '#010203'; SAPG = C('#b8f06a', 'soft')
def height(x, y): w = flat(math.hypot(x - bx, y - by), 19, 30); return P.level(x, y, (.45 * n2(x, y, 26, 4) + .5 * bump(x, y, 36, 14, 14) + .5 * bump(x, y, -16, -32, 14)) * (1 - w))


RIM = open_rim(P, lambda a: P.free_way(a, 9) and abs((a + 180) % 360 - 180) > 40); T = P.T = Terrain(RIM, height, W1, .12, 5.2, 5)
for i, (r_, c) in enumerate(((52, W3), (51.2, W2), (45.8, W5), (45.0, W1), (40.6, W3), (39.9, W4), (35.4, W5), (34.6, W1), (31.6, W3), (30.9, W2), (27.0, W5), (26.3, W1), (22.6, W3), (21.7, W2), (18.8, W5), (17.9, W1), (13.8, W3), (13.2, W4), (9.4, W3), (8.8, W1), (5.4, W5), (4.8, W4), (2.4, W3), (1.8, W2))):
    j = i // 2; k = [1 + .035 * sin(rad(3 * a + j * 40)) + .02 * sin(rad(7 * a + j * 95)) for a in range(0, 360, 6 if r_ > 8 else 20)]; n = len(k); T.layer([V(polar(m * 360 / n, r_ * k[m] + (.16 if m % 2 else -.16), bx, by)) for m in range(n)], c, None)
CRACK = []
for i, (a, r0, r1, w) in enumerate(((62, 22.5, 47, .75), (103, 24, 41, .60), (142, 23, 52, .85), (212, 22.5, 54, .80), (247, 24, 46, .65), (292, 23, 42, .70), (36, 27, 41, .45), (318, 26, 40, .45))):
    Q = random.Random(i + 3); n = 7; mid = [V(polar(a + Q.uniform(-1.6, 1.6) + 2.0 * (j % 2), r0 + (r1 - r0) * j / n, bx, by)) for j in range(n + 1)]; d = [(mid[min(n, j + 1)] - mid[max(0, j - 1)]).normalized() for j in range(n + 1)]; h = [w * (.15 + min(1, j / 2.5)) * Q.uniform(.7, 1.2) for j in range(n + 1)]; p = [m - V((-e.y, e.x)) * g for m, e, g in zip(mid, d, h)] + [m + V((-e.y, e.x)) * g for m, e, g in reversed(list(zip(mid, d, h)))]
    T.layer(p, '#7a9a4a', -.04, .42, '#5a3a38'); T.layer([m + (V(o) - m) * .45 for m, o in zip(mid + mid[::-1], p)], SAPG, None); CRACK.append(mid)
for i, (a, r0, r1) in enumerate(((20, 6, 17), (84, 3, 15), (133, 7, 18), (201, 4, 17), (262, 6, 18), (325, 5, 16))): T.layer([V(polar(a + k, r_, bx, by)) for k, r_ in ((0, r0), (-1.0, (r0 + r1) / 2), (.6, r1), (1.6, (r0 + r1) / 2 + 1))], W5, None)          # dry cracks
for i, (a, d, k, t) in enumerate(((-52, 31, 1.5, 20), (128, 34, 1.8, 70), (158, 27, 1.2, 40), (-158, 33, 1.6, 10), (75, 37, 1.3, 95), (-82, 41, 1.2, 60), (20, 36, 1.2, 0), (-22, 38, 1.4, 120))):          # knots in the wood
    x, y = polar(a, d)
    for f, c in ((1.9, W3), (1.55, W2), (1.15, W5), (.85, W1), (.42, '#5a3f42')): T.layer([V((x + (cos(rad(t)) * u - sin(rad(t)) * v * .62) * k * f, y + (sin(rad(t)) * u + cos(rad(t)) * v * .62) * k * f)) for u, v in [(sin(2 * pi * j / 12) * (1.05 if j % 2 else .95), cos(2 * pi * j / 12) * (1.05 if j % 2 else .95)) for j in range(12)]], c, None)
for x, y, r_ in HOLES: T.layer(jag(circle(x, y, r_, 14), .3, int(x) + 50), VOID, .10, .9, BK)

# ------------------------------------------------------------------ the crown
def bough(a, reach, h, r_, seed, bend=1, n_=5):
    """a branch as thick as a house: it grows out of the edge, up and back over the floor, with leaves"""
    Q = random.Random(seed); E = P.edge(a) + 1.6; s = Q.uniform(8, 15) * bend; pts = [(*polar(a - s * .55, E + r_ * .5), -11), (*polar(a - s * .3, E + r_ * 1.0), -1.5), (*polar(a - s * .05, E + r_ * 1.5 + 2.5), h * .24), (*polar(a + s * .25, E + r_ * 1.5 + 4.2), h * .50), (*polar(a + s * .65, E + r_ * .9 + 1.0), h * .78), (*polar(a + s * 1.05, E - reach * .5), h * .95), (*polar(a + s * 1.35, E - reach), h)]
    l = arc(pts, 3.2); n = len(l); P.add(root(l, [r_ * (1.35 - 1.05 * (i / n) ** .8) for i in range(n)], seed, BARKS, LEAFM, 10, .60, ridge=.16))
    for k in range(n_):
        t = .50 + .44 * k / (n_ - 1); o = V(l[int(t * n)]); b = rad(a + 180 + Q.uniform(35, 115) * (1 if (k + seed) % 2 else -1)); L = Q.uniform(4.5, 8.0); e = o + V((sin(b) * L, cos(b) * L, L * Q.uniform(.15, .7))); P.add(root([o, o.lerp(e, .5) + V((0, 0, L * .16)), e], [r_ * .42, r_ * .27, r_ * .10], seed * 5 + k, BARKS, None, 6)); P.add(mound(Q.uniform(3.8, 5.4), Q.uniform(3.8, 5.2), seed * 7 + k, AUT[(seed + k) % 3], 11, 3, e - V((0, 0, 1.4)), (Q.uniform(-10, 10), Q.uniform(-10, 10))), 'leaves')
    e = V(l[-1]); P.add(mound(5.6, 5.4, seed * 11, AUT[seed % 3], 12, 4, e - V((0, 0, 1.5))), 'leaves')


for i, (a, reach, h, r_) in enumerate(((48, 6, 16, 2.7), (71, 13, 25, 3.7), (98, 6, 18, 2.9), (121, 14, 27, 3.9), (146, 6, 17, 2.6), (197, 7, 19, 2.8), (223, 14, 27, 3.9), (249, 6, 18, 2.8), (270, 13, 24, 3.6), (294, 6, 18, 2.8), (313, 7, 14, 2.4))): bough(a, reach, h, r_, i + 5, 1 if i % 2 else -1)
a = 20
while a < 340:                    # the bark around the edge
    if P.free_way(a, 11): w, r_ = q.uniform(9, 14), q.uniform(.55, .95); l = arc([(*polar(a - w / 2, P.edge(a - w / 2) + 2.4 + r_), -1.4), (*polar(a - w / 4, P.edge(a) + 1.5 + r_), .5 * r_), (*polar(a + w / 5, P.edge(a) + 1.2 + r_), 1.1 * r_), (*polar(a + w / 2, P.edge(a + w / 2) + 2.2 + r_), -1.4)], 2.6); all(abs((math.degrees(math.atan2(p[0], p[1])) - BACK + 180) % 360 - 180) > 9.5 for p in l) and P.add(root(l, [r_] * len(l), int(a * 3), BARKS, LEAFM, 6, .7))
    a += q.uniform(6, 9)
for i in range(16): a = -38 + i * 5; r_ = q.uniform(.42, .62); P.add(root([(*polar(a - 3.2, P.edge(a) + 1.7), -1), (*polar(a, P.edge(a) + 1.0 + r_), .30), (*polar(a + 3.2, P.edge(a) + 1.7), -1)], [r_, r_ * 1.1, r_], i + 70, BARKS, LEAFM, 6, .7))            # low where the queen stands behind it
def well(p, z, depth, cols):
    """the inside of a hole"""
    k = skirt(p, z, [(-.7, -.05, .05, .1, cols[0]), (-1.5, .25, .2, .2, cols[1]), (-4, .4, .4, .3, cols[2]), (-depth, .6, .5, .3, cols[2])], 3); c = sum(p, V((0, 0))) / len(p); k.bm.normal_update(); s = sum(f.normal.x * (c.x - f.calc_center_median().x) + f.normal.y * (c.y - f.calc_center_median().y) for f in k.bm.faces); s < 0 and bmesh.ops.reverse_faces(k.bm, faces=k.bm.faces); return k


for x, y, r_ in HOLES:
    p = [l['poly'] for l in T.L if l['col'] == VOID and (V(l['poly'][0]) - V((x, y))).length < r_ * 1.5][0]; P.add(well(p, T.z, 11, (W5, BK_L, BK)), 'scenery'); P.circle(x, y, r_ + .75); z = T.z(x + r_ + 1.6, y)
    for i in range(7): a = i * 51.4 + x; P.add(root([(*polar(a - 24, r_ + .95, x, y), z - .5), (*polar(a - 8, r_ + .7, x, y), z + .20), (*polar(a + 10, r_ + .72, x, y), z + .26), (*polar(a + 26, r_ + 1.0, x, y), z - .5)], [.34, .46, .44, .3], i + int(x) + 90, BARKS, LEAFM, 6, .7))
# the outside: the bark of the trunk and roots that wind down
P.add(skirt(RIM, T.z, [(-.5, .3, .1, .2, W3), (-.8, .5, .3, .2, W5), (-3.5, .9, 1.0, .5, BK_L), (-9, .5, 1.6, .6, BK), (-18, .2, 2.2, .8, BK_D), (-34, 1.5, 3.2, 1.2, BK), (-60, 6, 5, 2, BK_D)], 6), 'skirt')
for i in range(26): a = i * 13.9 + q.uniform(-4, 4); E = P.edge(a) + 1.4; s = q.uniform(-12, 12); r_ = q.uniform(1.1, 2.4); P.add(root([(*polar(a, E - .4), -1.6), (*polar(a + s * .2, E + 1.4), -5), (*polar(a + s * .6, E + 1.9), -15), (*polar(a + s, E + 3.4), -30), (*polar(a + s * 1.2, E + 8), -56)], [r_ * .5, r_, r_ * 1.15, r_ * 1.3, r_ * 1.6], i + 120, BARKS, LEAFM, 7, .75), 'skirt')
for i, (a, d, z, r_) in enumerate(((62, 60, -8, 8), (108, 62, -13, 9), (146, 60, -7, 7), (205, 60, -9, 8), (238, 63, -14, 9), (282, 61, -8, 8), (128, 70, -20, 9), (222, 72, -22, 10), (84, 72, -22, 10), (262, 72, -20, 9))): x, y = polar(a, d); P.add(root([(*polar(a, 46), z - 5), (*polar(a, d - 6), z - 2.5), (x, y, z)], [2.0, 1.4, .6], i + 160, BARKS, None, 6), 'skirt'); P.add(mound(r_, r_ * .8, i + 170, AUT[i % 3], 11, 3, (x, y, z - 2)), 'skirt')
def gate(s): return join(root([(0, 0, -1.2), (.05, 0, .6), (-.4, .1, 2.8), (.1, -.05, 4.8), (.6, 0, 6.4)], [1.7, 1.3, .95, .72, .5], 80 + s, BARKS, LEAFM, 9, .7), *[root([(0, 0, .9), (sin(b) * 1.7, cos(b) * 1.7, .35), (sin(b) * 2.6, cos(b) * 2.6, -.5)], [.6, .42, .12], int(b * 7) + 9, BARKS, LEAFM, 5) for b in (.4, 1.9, 3.3, 4.9)], root([(-.2, 0, 3.4), (.9, -.2, 4.4), (1.9, -.2, 4.6)], [.4, .28, .12], 5, BARKS, None, 5), mound(2.2, 2.5, 4 + s, AUT[0], 11, 3, (.6, 0, 5.9)), mound(1.1, 1.2, 8 + s, AUT[2], 8, 1, (-1.0, .3, 4.9)), loft([R((1.85, -.2, 4.5), .05), R((1.85, -.2, 4.1), .26), R((1.85, -.2, 3.75), .32), R((1.85, -.2, 3.4), .18), R((1.85, -.2, 3.3), 0)], 6, SAP, flat=True))
P.gate(BACK, gate)

# ------------------------------------------------------------------ what stands there
for n_, x, y, s, r_ in (('tree_twig_a', 17.5, -26, 1.15, .45), ('tree_twig_c', -17, -27, 1.1, .45), ('tree_twig_b', 26.5, -22, 1.2, .35), ('tree_twig_a', 33, 9, 1.1, .45), ('tree_twig_c', -35.5, 3, 1.15, .45), ('tree_twig_b', -26, 29, .8, .35), ('tree_twig_b', -8, -38, 1.1, .35), ('sap_a', 24, -13.5, 1.25, .8), ('sap_a', -23, -5.5, 1.2, .8), ('sap_a', -38, -12, 1.3, .8), ('sap_a', 34, 20, 1.0, .8), ('acorn_a', 14.5, -36, 1.5, .55), ('acorn_a', -28, -25.5, 1.7, .55), ('acorn_a', 26.5, 3, 1.4, .55), ('log_b', -13, -20.5, 1.1, .7)): P.stand(n_, x, y, s=s, solid=r_)
for mid in CRACK:
    for m in mid[1:-1]: q.random() < .6 and math.hypot(*m) < 44 and not P.taken(m.x, m.y, 1) and P.stand('sap_b', m.x + q.uniform(-1.6, 1.6), m.y + q.uniform(-1.6, 1.6), s=q.uniform(.6, 1.0))
def pick(q, x, y, e): g = q.random(); return 'soft_leaves_a' if g < .42 else 'soft_leaves_b' if g < .62 else 'grass_h' if g < .93 else 'acorn_a'
P.scatter(260, lambda x, y, near: 0 if math.hypot(x - bx, y - by) < 21 else near * .5 + max(0, n2(x, y, 9, 13) - .05) * .8, pick, [l['poly'] for l in T.L[1:] if l['col'] in (SAPG, VOID)], .4, 8000); P.scatter(16, lambda x, y, near: .5 * (math.hypot(x - bx, y - by) < 19), lambda q, x, y, e: 'soft_leaves_a', (), .4)
g = T.build(); split(g, (VOID,)); P.add(g, 'ground'); P.data.update(boss=[bx, -by], entry=[ENTRY.x, -ENTRY.y])
def mist(co): return smooth((-8 - co.z) / 44) * .85, (.94, .62, .50)


H = 15.5; S = Place(); S.add(join(*[tube([(x, 0, 0), (x * .96, 0, -H)], .055, 4, BK_L, cap0=False, cap1=False) for x in (-1.0, 1.0)], box((2.7, .75, .16), (0, 0, -H), .05, jit=.03, seed=2, col=HW_L), *[loft([R((x, 0, -H - .16), .13), R((x, 0, -H - .02), .16), R((x, 0, -H + .22), .10)], 6, BK, flat=True) for x in (-.96, .96)], mound(.42, .5, 3, AUT[0], 7, 1, (1.0, 0, -H + .9))), 'swing')          # a swing that hangs from the bough in the east
sx, sy = polar(97, 38.5); P.data['moving'] = {'swing': dict(at=[round(sx, 2), round(T.z(sx, sy) + H + 1.0, 2), round(-sy, 2)], yaw=1.2, swing=[.17, .02, .62])}; P.add(tube([(sx, sy, H + 1.0), (sx, sy, H + 5)], .16, 5, BK))
P.build(T, ('scenery', 'leaves', 'skirt'), reach=8, opts={'ground': dict(ao=.58, gain=.94), 'leaves': dict(ao=.45), 'skirt': dict(fade=mist, ao=.5)}); S.build(reach=3, hide=()); P.save('heartwood'); export('world_heartwood')

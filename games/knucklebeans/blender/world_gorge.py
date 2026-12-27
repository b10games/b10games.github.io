"""Region 2, Amber Gorge: canyon walls in stripes, a great arch over an oasis, a village on pillars, totems around the arena -> assets/world_gorge.glb, js/world/gorge.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *
OUT, BACK = 14.6, 199.1; P = Region(21, [(OUT, 0), (BACK, 0)], 46, dents=((262, 16, 3), (72, 26, 5.5))); q = P.q; BOSS = V((1, 1))
S1, S2, S3, ROAD = '#d9b083', '#e6c79d', '#c99a70', '#f0dfbf'


def height(x, y):
    h = .85 * n2(x, y, 23, 7) + 1.3 * bump(x, y, -30, -28, 22) + 1.1 * bump(x, y, 28, -34, 20) + .8 * bump(x, y, -22, 38, 18)
    w = flat(math.hypot(x - BOSS.x, y - BOSS.y), 18, 29); h = h * (1 - w) + .1 * w; w = flat(math.hypot(x + 33, y - 9), 5, 13); h = h * (1 - w) - .15 * w; return P.level(x, y, h)


GAP = [(-46, 6), (128, 160), (224, 244)]          # where the land is open
def wall(a): a = (a + 180) % 360 - 180; return not any(g0 < b < g1 for g0, g1 in GAP for b in (a, a + 360))
RIM = P.rim(wall); T = P.T = Terrain(RIM, height, S1, .12, 4.8, 5)
for pts, c in (((( -36, -18), (-22, -24), (-18, -36), (-32, -36)), S2), (((18, -24), (34, -20), (40, -30), (28, -40), (16, -36)), S2), (((-30, 24), (-16, 27), (-10, 40), (-26, 38)), S3), (((26, 14), (36, 20), (32, 34), (22, 30)), S2), (((30, -14), (42, -12), (42, 2), (31, 2)), S3)): T.layer(jag(curve(pts, 2.8, True), .6, int(pts[0][0]) + 50), c, .12)
road = curve([polar(BACK, 52), polar(BACK, 40), (-9, -28), (-3, -15)], 2.2), curve([(5, 18), (9, 30), polar(OUT, 42), polar(OUT, 52)], 2.2)
for l, s in zip(road, (3, 8)): T.layer(strip(l, 4.6, .4, s), ROAD, .0, .22, '#b27a58')
bx, by = BOSS; T.layer(jag(circle(bx, by, 18.6, 40), .75, 3), '#bd7d5a', .12); T.layer(jag(circle(bx, by, 17.3, 40, .5), .75, 5), '#f0dfbf', .12); T.layer(jag(circle(bx, by, 16.2, 40), .55, 4), S1, .12)
for i in range(8): a = i * 45 + 14; T.layer([V(polar(a - 9, 13.6, bx, by)), V(polar(a, 15.2, bx, by)), V(polar(a + 9, 13.6, bx, by)), V(polar(a, 11.4, bx, by))], '#cd9a74' if i % 2 else '#e8cba4', .12)
T.layer(jag(circle(bx, by, 5.2, 16), .7, 8), '#e8cba4', .12); T.layer(jag(circle(bx, by, 3.0, 12), .5, 9), '#cd9a74', .12)
OAS = (-33.5, 9.5); T.layer(jag(circle(*OAS, 6.6, 20, 0, .5, 4), .4, 2), '#b27a58', -.36, 1.4, '#f0dfbf'); P.add(pool(*OAS, 7.0, height(*OAS) - .17), 'water')
for x, y, r, s in ((-40, -8, 4.5, 3), (39, -24, 4.2, 5), (24, 40, 3.6, 7), (-8, 44, 3.4, 9)): T.layer(jag(circle(x, y, r, 12, 0, .8, s), .45, s), '#c4693f', .42, .3, MAR)      # shelves of rock

# ------------------------------------------------------------------ the canyon
LEV = [(-40, MAR), (.9, TER_D), (2.5, TER), (4.2, CRE), (4.75, ORA), (7.3, '#8f3a3a'), (7.9, TER), (10.9, CRE), (11.5, '#e08a50'), (14.6, TER), (15.9, CRE), (16.4, ORA), (19.5, TER_D)]
def canyon(x, y, r, z1, seed, ry=None, z0=-1.5, n=10, slope=.07):
    """a cliff whose stripes lie at the same height everywhere"""
    q_ = random.Random(seed); S = outline(n, seed, .17); t = q_.uniform(0, 360); ry = ry or r; rs = []; d = 0; zs = [z for z, _ in LEV if z0 + .3 < z < z1 - .6]; step = False
    def ring(z, ins, col=None, zg=0): k = ins + slope * (z - z0); rs.append(R((x, y, z), max(.3, r - k), max(.3, ry - k * ry / r), col=col, turn=t, shape=[v * (1 + q_.uniform(-.035, .035)) for v in S], zig=zg))
    if z0 == -1.5: rs.append(R((x, y, -13 - r), r * .45, ry * .45, col=TER_D, turn=t, shape=S)); rs.append(R((x, y, -6), r * .92, ry * .92, col=MAR, turn=t, shape=S))
    ring(z0, -.2, LEV[0][1] if z0 < .9 else [c for z, c in LEV if z <= z0][-1])
    for z in zs:
        c = [c for a, c in LEV if a == z][0]; hard = c == CRE; ring(z - .02, d); d = -.28 if hard else q_.uniform(.0, .22); ring(z + .02, d, c, .09 if hard else 0)
    ring(z1 - .9, d); ring(z1 - .86, d - .5, '#e89a60', .10); ring(z1 - .1, d - .42); ring(z1 + .12, d + .5); return loft(rs, n, TER, flat=True)


POSTS = [P.dir[OUT] * 47.2 + V((P.dir[OUT].y, -P.dir[OUT].x)) * s * 5.6 for s in (-1, 1)]
def beside(x, y, r):
    """further to the side until the posts of the gate are free"""
    a, d = math.degrees(math.atan2(x, y)), math.hypot(x, y)
    while min((V((x, y)) - p).length for p in POSTS) < r * 1.08 + 1.4: a += .5 if a > OUT else -.5; x, y = polar(a, d)
    return x, y


TOPS = []; a = -170
while a < 190:
    if not wall(a): a += 2; continue
    g = min(abs((a - c + 180) % 360 - 180) for c in (OUT, BACK)); r = q.uniform(5.2, 8.4); low = any(abs((a - e + 180) % 360 - 180) < 9 for g_ in GAP for e in g_); hi = q.uniform(9, 14) + 5.5 * math.exp(-((a - 20) / 22) ** 2) + 4 * math.exp(-(((a - 95 + 180) % 360 - 180) / 30) ** 2) - (5 if low else 0); vil = 47 < a < 113; hi = q.uniform(2.2, 4.4) if vil else hi
    if g < 10: a += 2; continue
    x, y = beside(*polar(a, P.edge(a) + r * .84 + .2), r); P.add(canyon(x, y, r, hi, int(a * 11) + 5000, r * q.uniform(.85, 1.1))); TOPS.append((x, y, r, hi + .12))
    if q.random() < .55: b = a + q.uniform(-4, 4); rr = r * q.uniform(.4, .6); x, y = beside(*polar(b, P.edge(b) + rr * .75 + .1), rr); P.add(canyon(x, y, rr, hi * q.uniform(.28, .5), int(a * 7) + 900, n=8))
    if q.random() < .5 and not vil: b = a + q.uniform(-5, 5); x, y = polar(b, P.edge(b) + r * 1.9 + 3); P.add(canyon(x, y, r * .8, hi * q.uniform(1.15, 1.45), int(a * 5) + 300, n=8, z0=2))
    a += r * 1.48 / 47 * 57.3
for i, (x, y, r, z) in enumerate(TOPS):
    for k in range(1 + (i % 3 == 0)):
        a_, d = q.uniform(0, 360), r * q.uniform(.1, .6); n_ = ('cactus_a', 'dead_a', 'cyan_a', 'cactus_a', 'rock_c', 'cactus_b')[(i * 2 + k * 3) % 6]; u = V((x, y)).normalized() * -r * .3; P.stand(n_, x + u.x + cos(rad(a_)) * d, y + u.y + sin(rad(a_)) * d, s=q.uniform(1.0, 1.5), z=z - .1)
for a, d, r, h in ((-20, 78, 9, 7), (-38, 92, 12, 11), (142, 80, 9, 5)): x, y = polar(a, d); P.add(canyon(x, y, r, h, int(a) + 700, z0=-26, n=9, slope=.05), 'skirt')      # buttes out in the mist
P.add(skirt(RIM, T.z, [(-.5, .3, .1, .1, '#e89a60'), (-.6, -.1, .2, .1, S3), (-3.4, .2, .6, .12, TER), (-4.0, .5, .7, .14, CRE), (-8.5, .2, 1.1, .1, ORA), (-9.4, .6, 1.2, .2, MAR), (-17, .8, 2, .5, TER), (-36, 2, 4, 1.2, TER_D)], 6), 'skirt')

# ------------------------------------------------------------------ the great arch over the oasis
def arch(pts, radii, n=8):
    p = tube(pts, radii, n, TER, jit=.18, seed=6); p.bm.normal_update(); return bands(p, LEV)


A0, A1 = V((-36, -5.5)), V((-37.5, 24)); mid = (A0 + A1) / 2 + V((-2.5, 0)); P.add(arch([(A0.x + .8, A0.y - 1.2, -2.5), (A0.x, A0.y, 2.5), (A0.x - .9, A0.y + 2.2, 7.8), (mid.x, mid.y - 4.5, 12.6), (mid.x, mid.y + 2.5, 13.6), (A1.x - .5, A1.y - 4.6, 10.4), (A1.x, A1.y - .6, 5), (A1.x + .3, A1.y + .6, -2.5)], [4.3, 3.3, 2.7, 2.4, 2.5, 2.9, 3.5, 4.6]))
for c, r in ((A0, 3.7), (A1, 4.1)): P.circle(c.x, c.y, r); T.around(c.x, c.y, r, 12, 1.2)

# ------------------------------------------------------------------ the village on the pillars
def tent(r, h, c1, c2, seed=1, n=10):
    q_ = random.Random(seed); S = outline(n, seed, .06); p = loft([R((0, 0, 0), r, shape=S, zig=.12), R((0, 0, .5 * h * .5), r * .82, shape=S), R((.05, 0, h * .62), r * .36, shape=S), R((.08, 0, h), .07)], n, c1, flat=True, cap0=False); p.paint(c2, lambda c, m: int((math.atan2(c.y, c.x) % (2 * pi)) / (2 * pi) * n + .5) % 2 == 0)
    door = plate([(-r * .30, 0), (r * .30, 0), (.10, h * .42), (-.10, h * .42)], .5, .08, INK, C(GOLD, 'gold')).rot(-22).move(0, -r * .82, .02); return join(p, door, tube([(.08, 0, h - .3), (.12, 0, h + .9)], [.05, .04], 4, '#7a5a44'), plate([(0, 0), (.95, -.16), (.62, -.30), (1.0, -.5), (0, -.55)], .05, .02, c2).move(.12, 0, h + .88))


def rope_bridge(a, b, sag, w=1.3):
    A, B = V(a), V(b); L = (B - A).length; n = round(L / .75); d = (B - A).normalized(); s = V((-d.y, d.x, 0)).normalized() * w / 2; f = lambda t, u=0: A.lerp(B, t) - V((0, 0, sag * 4 * t * (1 - t))) + V((0, 0, u)); O = []; yaw = math.degrees(math.atan2(d.y, d.x))
    for i in range(n): t = (i + .5) / n; O.append(box((.5, w, .1), (0, 0, 0), .03, jit=.03, seed=i, col=WOOD if i % 3 else '#a86a44').rot(0, -math.degrees(math.atan2((f(min(1, t + .02)) - f(max(0, t - .02))).z, L * .04)), yaw).move(f(t)))
    for k in (-1, 1): O.append(rope(A + s * k + V((0, 0, .95)), B + s * k + V((0, 0, .95)), sag * .9, .05, '#8a6248', 6)); O += [rope(f(t) + s * k, f(t) + s * k + V((0, 0, .95)), 0, .035, '#8a6248', 1) for t in (.2, .4, .6, .8)]
    return join(*O)


def flags(a, b, sag, n=8, cols=(TL, CRE, MAR, ORA)):
    A, B = V(a), V(b); d = B - A; yaw = math.degrees(math.atan2(d.y, d.x)); O = [rope(a, b, sag, .035, '#7a5a44', 6)]
    for i in range(n): t = (i + .7) / (n + .4); O.append(plate([(-.26, 0), (.26, 0), (.03, -.72)], .04, .015, cols[i % len(cols)]).rot(0, 0, yaw).move(A + d * t - V((0, 0, sag * 4 * t * (1 - t)))))
    return join(*O)


PIL = [(33, 25, 3.5, 7.6), (40, 9.5, 4.1, 9.4), (36, -8, 3.3, 6.8)]; tops = []; LT = [(-40, MAR), (.9, TER_D), (1.5, CRE), (1.9, TL), (3.0, CRE), (3.4, ORA), (5.6, CRE), (6.0, TER)]
for i, (x, y, r, h) in enumerate(PIL):
    P.add(bands(canyon(x, y, r, h, 60 + i, n=10, slope=.05), LT, (.01, 0))); P.circle(x, y, r + .25); T.around(x, y, r + .2, 12, 1.2); z = h + .12; tops.append(V((x, y, z))); R0 = r + .15; f = math.degrees(math.atan2(-y, -x))
    P.add(loft([R((x, y, z - .5), R0 * .85, turn=i * 20), R((x, y, z - .02), R0 * 1.3, turn=i * 20), R((x, y, z + .16), R0 * 1.3, turn=i * 20)], 10, WOOD, flat=True))
    P.add(tent(r * 1.02, (4.6, 6.0, 4.4)[i], (CRE, TL, CRE)[i], (MAR, CRE, TL)[i], i + 3).rot(0, 0, f + 90).move(x + .3, y, z + .14))
    for k in range(10): a_ = k * 36 + 18 + f; px, py = x + cos(rad(a_)) * R0 * 1.2, y + sin(rad(a_)) * R0 * 1.2; P.add(box((.14, .14, 1.1), (px, py, z + .6), .03, col='#8a5a44'))
    for k in range(9): a0, a1 = [rad(k * 36 + 18 + f + 36 * u) for u in (0, 1)]; P.add(rope((x + cos(a0) * R0 * 1.2, y + sin(a0) * R0 * 1.2, z + 1.05), (x + cos(a1) * R0 * 1.2, y + sin(a1) * R0 * 1.2, z + 1.05), .16, .04, '#8a6248', 2))
    lx, ly = V((x, y)).normalized() * -(r + .32); P.add(join(*[box((.09, .09, h + .6), (0, s * .32, h / 2), .02, col=WOOD) for s in (-1, 1)], *[box((.07, .72, .09), (0, 0, .5 + j * .62), .02, col='#a86a44') for j in range(int(h / .62))]).rot(0, -3, f).move(x + lx, y + ly, height(x, y)))
P.add(join(tube([(0, 0, 0), (.1, 0, 5.2), (.05, 0, 8.4)], [.16, .13, .08], 5, WOOD), *[plate([(0, 0), (2.6 - i * .5, -.25 - i * .1), (1.9 - i * .4, -.62), (2.5 - i * .5, -1.05), (0, -1.0)], .07, .02, c).rot(0, 0, 200).move(.08, 0, 8.2 - i * 1.25) for i, c in enumerate((TL, CRE, MAR))]).move(42.6, 12.2, 9.4))
for i, j, s in ((0, 1, 1.0), (1, 2, 1.1)): d = (tops[j] - tops[i]); e = V((d.x, d.y, 0)).normalized(); P.add(rope_bridge(tops[i] + e * PIL[i][2] * 1.3 + V((0, 0, .12)), tops[j] - e * PIL[j][2] * 1.3 + V((0, 0, .12)), s, 1.5))
P.add(flags(tops[0] + V((.3, 0, 4.6)), (17.5, 47, 11), 2.2, 11)); P.add(flags(tops[2] + V((.3, 0, 4.4)), (33, -33, 9.0), 2.2, 11)); P.add(flags(tops[0] + V((.3, 0, 4.9)), tops[1] + V((.3, 0, 6.1)), 1.6, 9)); P.add(flags(tops[2] + V((.3, 0, 4.7)), tops[1] + V((.3, 0, 6.1)), 1.6, 9))
for x, y, z in ((35.4, 18.6, 7.0), (37.6, 15.4, 7.3), (38.6, 3.0, 6.5), (37.2, -2.0, 5.9)): P.add(join(rope((x, y, z + 1.0), (x, y, z + .3), 0, .025, '#7a5a44', 1), crystal((x, y, z - .35), (x, y, z + .32), .22, 6, .5, .3, CYAN)))
def stall(c1, c2, seed):
    O = [box((.14, .14, 2.3 if y < 0 else 2.8), (x, y, 1.1 if y < 0 else 1.35), .03, col=WOOD) for x in (-1.5, 1.5) for y in (-1, 1)]
    for i in range(6): O.append(hull([(-1.75 + i * .585, -1.35, 2.2), (-1.165 + i * .585, -1.35, 2.2), (-1.75 + i * .585, 1.2, 2.85), (-1.165 + i * .585, 1.2, 2.85), (-1.75 + i * .585, -1.35, 2.12), (-1.165 + i * .585, -1.35, 2.12), (-1.46 + i * .585, -1.42, 1.8), (-1.75 + i * .585, 1.2, 2.77), (-1.165 + i * .585, 1.2, 2.77)], c1 if i % 2 else c2))
    return join(*O, box((2.9, .8, .85), (0, -.5, .42), .07, jit=.03, seed=seed, col='#a86a44'), box((3.1, 1.0, .12), (0, -.5, .9), .04, col=WOOD), *[chunk((.34, .32, .34), 10, seed + i, c, (-1.0 + i * .5, -.55, 1.12)) for i, c in enumerate((ORA, TL_L, ORA, MAR, CRE))])


for x, y, t, c1, c2 in ((40.6, 17.8, 62, TL, CRE), (38.5, -16, 112, CRE, MAR)): P.add(stall(c1, c2, int(y) + 40).rot(0, 0, t + 180 - 180 + 0).rot(0, 0, 0).move(x, y, T.z(x, y))); P.circle(x, y, 1.7); T.around(x, y, 1.7, 8)
P.gate(OUT, lambda s: pillar(5 + s, TL, TL_D, CRE, MAR, TL_L, CYAN))
# an arch over the way in
g = P.dir[BACK] * 46.5; sd = V((g.y, -g.x)).normalized(); f0, f1 = g + sd * 7.2, g - sd * 7.2; P.add(arch([(f0.x, f0.y, -2.5), (f0.x, f0.y, 3), (g.x + sd.x * 5, g.y + sd.y * 5, 7.6), (g.x, g.y, 9.6), (g.x - sd.x * 5, g.y - sd.y * 5, 8.0), (f1.x, f1.y, 3), (f1.x, f1.y, -2.5)], [3.2, 2.5, 1.9, 1.6, 1.8, 2.6, 3.4], 7))
for c in (f0, f1): P.circle(c.x, c.y, 2.9)

# ------------------------------------------------------------------ totems, plants, stones
for i, (a, d, k) in enumerate(((44, 22.6, 'a'), (97, 23.4, 'c'), (146, 22.4, 'b'), (228, 22.8, 'a'), (283, 22.2, 'b'), (331, 23.2, 'c'))): x, y = polar(a, d, bx, by); P.stand('totem_' + k, x, y, -a, 1.12, q.uniform(.95, 1.12), .92)
for n_, x, y, s in (('cactus_a', -22, -33, 1.1), ('cactus_a', 21, -31, 1.0), ('cactus_a', -39.5, 2.5, 1.15), ('cactus_a', 28.5, 34, 1.05), ('cactus_a', -25.5, 21, .95), ('cactus_a', 42, -29, 1.1)): P.stand(n_, x, y, s=s, solid=.55)
for n_, x, y, s, r in (('dead_a', -14, 36, 1.15, .45), ('dead_a', 13, -38, 1.2, .45), ('dead_a', -41, -18, 1.1, .45), ('dead_b', -29, -16, 1.1, .9), ('rock_a', -33, -31.5, 1.15, 1.75), ('rock_a', 30, -37, 1.1, 1.75), ('rock_c', -20, 31, 1.15, 1.15), ('rock_c', 33, -20.5, 1.1, 1.15), ('rock_a', 12.5, 41.5, .9, 1.75), ('rock_c', -18.5, -42, 1.2, 1.15), ('cyan_a', -40.5, 14.5, 1.2, .9), ('cyan_a', 25.5, -26, 1.1, .8), ('cyan_a', -24.5, 41, 1.25, .8), ('cyan_a', 44, -3, 1.2, .8), ('cyan_a', 0, 45, 1.0, .8), ('cyan_a', -13, -45, 1.0, .8), ('cactus_b', -28.5, 3.6, 1.1, .5), ('cactus_b', -28.2, 15.5, 1.0, .5), ('cactus_b', 20.5, 28.5, 1.15, .5), ('cactus_b', 9.5, -33.5, 1.0, .5)): P.stand(n_, x, y, s=s, solid=r)
def pick(q, x, y, e):
    g = q.random(); return 'cactus_b' if g < .05 and e < 6 else 'cyan_b' if g < .09 else 'rock_b' if g < .28 else 'tuft_a' if g < .72 else 'tuft_b'


P.scatter(300, lambda x, y, near: near * .7 + max(0, n2(x, y, 9, 13) - .30) * (.5 if math.hypot(x - bx, y - by) > 20 else 0), pick, [l['poly'] for l in T.L[1:] if l['col'] in (ROAD, '#b27a58')])
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[polar(BACK, 38)[0], -polar(BACK, 38)[1]])
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.95, .82, .66))
P.build(T, reach=8, opts={'ground': dict(ao=.62, gain=.935), 'water': dict(ao=.2), 'skirt': dict(fade=mist, ao=.45)}); P.save('gorge'); export('world_gorge')

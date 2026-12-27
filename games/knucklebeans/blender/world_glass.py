"""Region 3, Glasspeak: a stage of mirror ice, a frozen waterfall as its curtain, rows of seats, broken glass columns -> assets/world_glass.glb, js/world/glass.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_props import *
OUT, BACK = -22.2, 194.6; P = Region(33, [(OUT, 0), (BACK, 0)], 46, dents=((270, 16, 4), (22, 14, 2.5))); q = P.q; BOSS = V((2, 4))
S1, S2, S3, ROAD, CUT, SEAT, SEAT_L = '#bfd1f0', '#d3e0f8', '#a9bfe8', '#e8f0fd', '#8b9fd8', '#959ed8', '#e2eafc'
SIL, SIL_D = C('#cfc8f0', 'metal'), C('#8f86c8', 'metal')


def height(x, y):
    h = .8 * n2(x, y, 24, 3) + 1.2 * bump(x, y, 24, -36, 20) + 1.0 * bump(x, y, -30, 30, 18) + .9 * bump(x, y, -26, -30, 20)
    d = math.hypot(x - BOSS.x, y - BOSS.y); w = max(flat(d, 20, 30), flat(d, 37, 45) * flat(abs(x - 40), 38, 52) * (x > 6), flat(abs(y - 4), 7, 13) * flat(-x, 40, 50) * (x < 0)); return P.level(x, y, h * (1 - w))


OPEN = [(-41, 8), (38, 146), (184, 205)]
def wall(a): a = (a + 180) % 360 - 180; return not any(g0 < b < g1 for g0, g1 in OPEN for b in (a, a + 360))
RIM = P.rim(wall); T = P.T = Terrain(RIM, height, S1, .12, 4.8, 9)
for pts, c in ((((-34, 22), (-20, 27), (-16, 40), (-32, 40)), S2), (((-6, -26), (4, -30), (2, -42), (-9, -38)), S2), (((-40, -14), (-24, -16), (-22, -30), (-36, -32)), S3), (((-6, 28), (8, 30), (12, 42), (-4, 44)), S3)): T.layer(jag(curve(pts, 2.8, True), .7, int(pts[0][0]) + 60), c, .12)
for pts, o in ((((10, -27), (24, -29), (36, -20), (38, -30), (24, -42), (9, -42)), .40), (((17, -33), (28, -32), (32, -27), (30, -36), (20, -41)), .70), (((-22, -20), (-13, -25), (-14, -38), (-27, -39), (-33, -28)), .40), (((-24, -27), (-18, -30), (-20, -37), (-28, -35)), .70), (((9, 32), (18, 34), (22, 42), (10, 45), (5, 39)), .40), (((-36, 26), (-26, 24), (-22, 33), (-30, 38)), .40)):
    T.layer(jag(curve(pts, 3.4, True), 1.0, int(pts[0][0]) + 31, soft=0), S2 if o < .5 else '#dde7fa', o, .16, CUT)      # slabs of snow
road = curve([polar(BACK, 52), polar(BACK, 40), (-6, -26), (-1, -12)], 2.4), curve([(-4, 20), (-12, 32), polar(OUT, 42), polar(OUT, 52)], 2.4)
for l, s in zip(road, (3, 8)): T.layer(strip(l, 4.6, .5, s), ROAD, .0, .2, CUT)

# the stage: ice, with an arm to the curtain
RI = 17.7; def_ = [V(polar(a, RI + (.75 if i % 2 else -.45), *BOSS)) for i, a in enumerate(range(-73, 254, 9))]; ICEP = [V((BOSS.x - 16.6, 9.4)), *def_[1:-1], V((BOSS.x - 16.6, -1.4)), V((-24, -.6)), V((-30, -1.8)), V((-36.6, -1.0)), V((-36.6, 9.0)), V((-30, 9.8)), V((-24, 8.6))]
I1, I2, I3, CR = [C(c, 'satin') for c in ('#7f9fe6', '#90b2ee', '#6e8edb', '#d5e6ff')]
T.layer(grow(ICEP, 1.5), '#e9f1ff', .16, .25, CUT); T.layer(ICEP, I1, -.10, .35, '#a9c3f4')
r = random.Random(12); T.layer(jag(circle(*BOSS, 11.8, 14, 7), .9, 4, soft=0), I2, None); T.layer(jag(circle(*BOSS, 5.6, 9, 20), .5, 6, soft=0), I3, None)
for i in range(7):
    a = i * 51 + r.uniform(-9, 9); l = [V(polar(a + r.uniform(-9, 9) * (k > 0), 2.4 + k * 3.6, *BOSS)) for k in range(5 if i % 2 else 4)]; T.layer([*[p + V((.07, .05)) for p in l], *[p - V((.07, .05)) for p in reversed(l[:-1])]], CR, None)

# the seats: rows of an arc, broken at the ends
def arc(r0, r1, a0, a1, n): return [V(polar(a0 + (a1 - a0) * i / n, r0, *BOSS)) for i in range(n + 1)] + [V(polar(a1 + (a0 - a1) * i / n, r1, *BOSS)) for i in range(n + 1)]
for i, (a0, a1) in enumerate(((44, 138), (46.5, 134.5), (50, 124), (57, 119))):
    T.layer(arc(21.6 + 2.8 * i, 36.4 - .95 * i, a0, a1, 14), SEAT if i % 2 else '#99a1da', .12 + .34 * (i + 1), .1, '#5f68b4'); T.layer(arc(21.75 + 2.8 * i, 22.2 + 2.8 * i, a0 + .8, a1 - .8, 14), SEAT_L, None)

# ------------------------------------------------------------------ mountains around
CR1, CR2 = (SLATE_D, SLATE, SNOW), ('#3a3f7a', SLATE_L, SNOW)
def mount(root, *k): P.add(crag(*k), 'cliffs'); P.add(crag(*k, *[(.62, 10, .2, None)[i] for i in range(len(k) - 8, 4)], root), 'skirt')      # the ice mirrors what stands above it, so the roots are a part of the skirt


a = -170
while a < 190:
    if not wall(a): a += 2; continue
    g = min(abs((a - c + 180) % 360 - 180) for c in (OUT, BACK)); w = q.uniform(6.6, 9.4)
    if g < 12: a += 2; continue
    hi = q.uniform(11, 17) + 7 * math.exp(-(((a - 270 + 180) % 360 - 180) / 24) ** 2) + 3 * math.exp(-((a - 23) / 10) ** 2); x, y = polar(a, P.edge(a) + w * .82); u = V((x, y)).normalized(); mount(15, x, y, w, w * .9, -1.6, hi, int(a * 13) + 4000, CR1 if q.random() < .6 else CR2, q.uniform(.48, .62), 9, .17, u * w * .22)
    b = a + q.uniform(3, 6); x, y = polar(b, P.edge(b) + 2.0); P.add(mesa(x, y, q.uniform(2.0, 3.0), -1, q.uniform(1.2, 3.2), [(.6, 0, SLATE), (.4, .2, SLATE_L)], dict(col=SNOW, side=SNOW_D, h=.5, out=.35, teeth=.16, dome=.25), 7, int(a * 5) + 99), 'cliffs')
    if q.random() < .6: x, y = polar(a + q.uniform(-6, 6), P.edge(a) + w * 2.1); mount(20, x, y, w * 1.25, w, -4, hi * q.uniform(1.25, 1.7), int(a * 3) + 90, CR2, .5, 9, .2)
    a += w * 1.32 / 47 * 57.3
P.add(skirt(RIM, T.z, [(-.45, .35, .1, .12, '#eef4ff'), (-1.7, .1, .3, .3, S3), (-6, .4, 1.1, .5, '#6a70b5'), (-15, 1.1, 1.7, .8, SLATE), (-36, 2, 4, 1.5, SLATE_D)], 6), 'skirt')

# ------------------------------------------------------------------ the frozen curtain, seen from the front (it looks to -Y, then it is turned to the east)
A = []; r = random.Random(5); FOLD = [C(c, 'gem') for c in ('#8fd4ff', '#c4e8ff', '#6db4f2')]
for s in (-1, 1):
    for i in range(8):
        t = i / 7; xt, xp, xb = .8 + t * 10.8, 8.9 + t * 2.5, 6.8 + t * 5.0; y = (-.62 if i % 2 else 0) + r.uniform(-.12, .12); A.append(tube([(s * xt, y, 14.9), (s * (xt * .72 + xp * .28), y - .3, 10.6), (s * xp, y - .45, 5.3), (s * xb, y - .15, -.2)], [.98, .94, .42, .92], 4, FOLD[(i + (s > 0)) % 3]))
    A += [loft([R((s * 11.6, -.4, 4.9), .5), R((s * 9.6, -1.5, 5.15), .34), R((s * 8.3, -.7, 5.5), .3)], 5, C('#ff9fe6', 'soft'), side=(0, 0, 1))]
for i in range(17): x = -12 + i * 1.5; l = r.uniform(1.5, 2.8) * (1 + .5 * abs(x) / 12); A.append(spike((x, -.9, 15.3), (x + r.uniform(-.2, .2), -1.05, 15.3 - l), .62, 5, col=FOLD[1 if i % 2 else 0], segs=2))
A += [box((25.5, 2.0, 1.1), (0, -.35, 15.5), .22, col=SIL_D), box((26.3, 2.4, .5), (0, -.35, 16.2), .16, col=SIL), box((19, .5, 15.5), (0, 1.9, 7.4), .1, col='#231d55')]
A.append(cluster((0, 1.0, -.2), ((0, 0, 8.6, 1.15, PINK_L), (100, 13, 6.4, .9, PINK), (-100, 15, 5.4, .8, PINK), (80, 30, 4.0, .65, VIO), (-85, 31, 4.6, .7, PINK_L), (120, 46, 2.6, .5, PINK)), 4))
for s in (-1, 1):                                                                                          # two twisted glass columns
    A.append(join(loft([R((0, 0, -.6), 2.25, col=SIL_D, sq=3), R((0, 0, .5), 2.2, sq=3), R((0, 0, .6), 1.8, col=SIL, sq=3), R((0, 0, 1.3), 1.65, sq=3)], 8, SIL_D, flat=True), loft([R((0, 0, 1.2), 1.32, col=ICE_D), R((0, 0, 5), 1.2, turn=26 * s), R((0, 0, 9), 1.14, turn=52 * s, col=ICE), R((0, 0, 13.4), 1.2, turn=80 * s)], 6, ICE, flat=True), loft([R((0, 0, 13.3), 1.35, col=SIL, sq=3), R((0, 0, 14.4), 1.95, sq=3), R((0, 0, 14.9), 2.05, sq=3), R((0, 0, 15.1), 1.6, col=SIL_D, sq=3)], 8, SIL, flat=True)).move(s * 14.1, -.9, 0))
A.append(tube([(-14.1, -.9, 15.4), (-11.8, -.95, 18.4), (-6.6, -1.0, 20.4), (0, -1.05, 21.2), (6.6, -1.0, 20.4), (11.8, -.95, 18.4), (14.1, -.9, 15.4)], [1.05, .95, .95, 1.15, .95, .95, 1.05], 6, SLATE_L)); A.append(tube([(-13.6, -1.7, 16.0), (-11.3, -1.8, 18.5), (-6.4, -1.85, 20.4), (0, -1.95, 21.2), (6.4, -1.85, 20.4), (11.3, -1.8, 18.5), (13.6, -1.7, 16.0)], .28, 4, SIL))
for i, an in enumerate((-66, -44, -22, 0, 22, 44, 66)): l = 5.6 - abs(an) * .034; A.append(crystal((sin(rad(an)) * .5, -1.2, 21.4), (sin(rad(an)) * l, -1.2 - .3 * (i % 2), 21.4 + cos(rad(an)) * l), .62, 5, .6, .4, (PINK, ICE_L)[i % 2], i))
A.append(gem(1.15, 1.6, 8, (0, 0, 0), PINK_L).rot(90, 0, 0).move(0, -2.0, 21.2))
CH = [ring(2.3, .16, 12, 4, SIL).move(0, 0, 0), ring(1.3, .12, 10, 4, SIL_D).move(0, 0, 1.4), crystal((0, 0, 1.0), (0, 0, -2.5), .62, 6, .45, .4, PINK_L), *[rope((cos(k * pi / 3) * 2.3, sin(k * pi / 3) * 2.3, 0), (0, 0, 4.2), 0, .05, SIL_D, 1) for k in range(6)]]
for k in range(10): b = k * 36; CH.append(crystal((cos(rad(b)) * 2.3, sin(rad(b)) * 2.3, .75), (cos(rad(b)) * 2.3, sin(rad(b)) * 2.3, -1.25 - .35 * (k % 2)), .25, 5, .45, .3, ICE_L if k % 2 else PINK_L))
A.append(join(*CH, rope((0, 0, 4.1), (0, 0, 8.4), 0, .09, SIL_D, 1)).move(0, -3.6, 11.9)); A.append(tube([(0, -1.5, 20.6), (0, -2.6, 20.9), (0, -3.6, 20.2)], [.35, .28, .16], 5, SIL_D))
WX = -37.3; P.add(join(*A).rot(0, 0, 90).move(WX, 4, 0)); P.box(WX - 12, 4, 12.6, 13.2)
for s in (-1, 1): P.circle(WX + .9, 4 + s * 14.1, 2.3); T.around(WX + .9, 4 + s * 14.1, 2.2, 10)
for y, w, h, sd in ((-13, 9, 21, 3), (22, 9.5, 23, 5), (4, 12, 25, 8), (-4, 8, 19, 11), (12.5, 8, 20, 14)): mount(17, WX - 11 - abs(4 - y) * .06, y, w, w * .8, -2, h, sd, CR1, .55, 10, .16)
for y, w, h in ((-9.4, 3.6, 13), (17.4, 3.6, 12)): P.circle(WX - 3.6, y, w); P.add(mesa(WX - 3.6, y, w, -1, h, [(.5, 0, SLATE), (.2, .3, SLATE_L), (.3, .25, SLATE)], dict(col=SNOW, side=SNOW_D, h=.8, out=.5, teeth=.3, dome=.4), 8, int(h)), 'cliffs')

# ------------------------------------------------------------------ the columns behind the seats
def column(h, seed, whole):
    q_ = random.Random(seed); c, d = ((ICE, ICE_D), (VIO, ICE_D), (ICE_L, ICE))[seed % 3]; t = q_.uniform(0, 60); sh = loft([R((0, 0, .7), .98, col=d, turn=t), R((0, 0, h * .4), .90, turn=t + 18, col=c), R((0, 0, h * .75), .85, turn=t + 34), R((0, 0, h), .84, turn=t + 44)], 8, c, flat=True)
    if not whole: sh.cut((0, 0, h * .86), (q_.uniform(-.6, .6), q_.uniform(-.6, .6), .8), keep='neg'); sh.paint(C('#f3e2ff', 'soft'), lambda p, n: n.z > .6)
    P_ = [loft([R((0, 0, -.5), 1.5, col='#7f86c8', sq=3), R((0, 0, .32), 1.45, sq=3), R((0, 0, .38), 1.2, col=SEAT_L, sq=3), R((0, 0, .8), 1.05, sq=3)], 8, SEAT, flat=True), sh]
    if whole: P_.append(loft([R((0, 0, h - .1), .95, col=SIL, sq=3), R((0, 0, h + .7), 1.35, sq=3), R((0, 0, h + 1.0), 1.35, sq=3)], 8, SIL, flat=True))
    return join(*P_)


COLS = [(47, 7.0, 0), (59, 9.2, 0), (70, 11.2, 1), (81, 11.2, 1), (92, 11.2, 1), (103, 8.4, 0), (115, 6.2, 0), (127, 9.4, 0), (138, 5.2, 0)]; spot = lambda a: V(polar(a, 38.6, *BOSS))
for i, (a, h, w) in enumerate(COLS):
    p = spot(a); z = height(p.x, p.y); P.add(column(h, i + 3, w).move(p.x, p.y, z)); P.circle(p.x, p.y, 1.35); T.around(p.x, p.y, 1.3, 10)
    if not w:
        for k in range(3): P.add(chunk((1.4 - k * .35, 1.2 - k * .3, 1.0 - k * .2), 10, i * 7 + k, (ICE_L, ICE, PINK)[(i + k) % 3], boxy=.5).rot(k * 40, i * 30, k * 70).move(p.x + q.uniform(-.7, .7), p.y + q.uniform(-.7, .7), z + h + .4 + k * 1.25))
for a0, a1 in ((70, 81), (81, 92)): u, v = spot(a0), spot(a1); d = v - u; P.add(join(box((d.length + 1.2, 1.7, 1.0), (0, 0, 0), .14, col=SEAT_L), box((d.length + 1.6, 2.1, .45), (0, 0, .72), .12, col=SEAT), *[crystal((x, 0, .9), (x * 1.1, 0, 2.3 + .7 * (k == 1)), .3, 5, .5, .5, PINK_L if k == 1 else ICE_L) for k, x in enumerate((-2.2, 0, 2.2))]).rot(0, 0, math.degrees(math.atan2(d.y, d.x))).move((u.x + v.x) / 2, (u.y + v.y) / 2, height(u.x, u.y) + 12.7))
u = spot(100); P.add(box((5.6, 1.6, 1.0), (0, 0, 0), .14, col=SEAT_L).rot(8, 0, 24).move(41.5, -9.5, .55)); P.box(41.5, -9.5, 2.9, .9, 24)

# ------------------------------------------------------------------ giant crystals at the edges
for a, d, k, sp in ((13, 41.5, 2.6, ((20, 9, 17, 2.1, ICE), (110, 26, 11, 1.5, PINK), (-70, 24, 9, 1.3, ICE_L), (190, 42, 5, .9, VIO))), (29, 43, 2.3, ((30, 12, 13, 1.8, VIO), (-60, 30, 8, 1.2, ICE), (150, 36, 6, 1.0, PINK_L))), (163, 42.5, 2.6, ((165, 10, 15.5, 2.0, PINK), (70, 27, 10, 1.4, ICE), (-100, 30, 8.5, 1.2, ICE_L), (-10, 44, 4.6, .9, PINK_L))), (151, 44, 2.0, ((150, 14, 10, 1.5, ICE_D), (40, 34, 6, 1.0, ICE_L))), (222, 42, 2.4, ((222, 11, 13.5, 1.8, ICE), (130, 30, 8, 1.2, VIO), (-40, 33, 6.6, 1.1, PINK_L))), (319, 42.5, 2.4, ((319, 9, 14.5, 1.9, ICE), (50, 24, 9, 1.3, ICE_L), (230, 33, 7, 1.1, PINK))), (-5, 44.5, 1.7, ((-5, 14, 8.4, 1.3, PINK), (90, 36, 5, .9, ICE_L)))):
    x, y = polar(a, d); P.add(cluster((x, y, T.z(x, y) - .2), sp, int(a) + 200)); P.circle(x, y, k); T.around(x, y, k, 10, 1.1); P.add(join(*[chunk((1.5, 1.3, .9), 12, int(a) + j, SNOW if j % 2 else SLATE_L, boxy=.5).move(x + cos(j * 1.9) * k * .85, y + sin(j * 1.9) * k * .85, T.z(x, y) + .1) for j in range(5)]))
def gate(s): return join(loft([R((0, 0, -1), 1.75, 1.55, col=SLATE_D), R((0, 0, .9), 1.6, 1.42, turn=3), R((0, 0, 1.0), 1.32, 1.15, col=SNOW, turn=3), R((0, 0, 1.45), 1.1, 1.0, turn=6), R((0, 0, 1.46), 1.0, .92, col=ICE_D, turn=6), R((.1, 0, 4.2), .9, .82, col=ICE, turn=22), R((.2, 0, 7.0), .84, .76, turn=40), R((.2, 0, 7.05), 1.2, 1.05, col=SIL, turn=40), R((.2, 0, 7.6), 1.1, 1.0, turn=40), R((.2, 0, 7.9), .5, .45, turn=40)], 6, SLATE, flat=True), crystal((.2, 0, 7.8), (.3, 0, 10.6), .56, 6, .45, .3, PINK_L))
P.gate(OUT, gate)
g = P.dir[BACK] * 45.8; sd = V((g.y, -g.x)).normalized()                                                   # two crystals lean over the way in
for s, c, h in ((1, ICE, 15), (-1, PINK, 13)): b = g + sd * s * 7.6; t = g - sd * s * 1.6; P.add(crystal((b.x, b.y, -1.5), (t.x, t.y, h), 1.7, 6, .5, .85, c, 7 + s)); P.add(cluster((b.x + sd.x * s * .8, b.y + sd.y * s * .8, -.2), ((200, 30, 5, .9, ICE_L), (20, 34, 4, .8, VIO)), 9 + s)); P.circle(b.x, b.y, 2.2)

# ------------------------------------------------------------------ pines, stones, snow
for k, x, y, s in (('a', -33, 31, 1.1), ('b', -29, 35, 1.1), ('a', -26, 37, .95), ('c', -27, 29.5, 1.1), ('a', 26, 34, 1.05), ('b', 20.5, 37.5, 1.1), ('c', 24, 30.5, 1.0), ('b', 6.5, 42.5, 1.05), ('a', 29, -31.5, 1.15), ('b', 25, -37, 1.1), ('b', 34, -26, 1.1), ('c', 22.5, -30.5, 1.1), ('a', -30, -31, 1.1), ('b', -24.5, -37.5, 1.1), ('c', -21, -29, 1.05), ('b', -36.5, -20, 1.1), ('a', 5.5, -43, 1.0), ('b', 1.5, -39.5, .9), ('c', 9, -38, 1.0), ('c', -38, 25.5, 1.1), ('b', 16, 43, 1.0)): P.stand('pine_' + k, x, y, s=s, solid=dict(a=.6, b=.5, c=.35)[k])
for n_, x, y, s, r_ in (('slate_a', -20.5, 31.5, 1.0, 1.8), ('slate_c', 14.5, 34.5, 1.15, 1.35), ('slate_a', 14, -36, 1.05, 1.8), ('slate_c', -35, -13, 1.2, 1.35), ('slate_c', 36, -33, 1.2, 1.35), ('slate_a', -13, -34, .95, 1.8), ('slate_a', -37, 21, 1.0, 1.8), ('ice_a', 20.5, -24.5, 1.0, .9), ('ice_a', -28, -22.5, 1.1, .9), ('pink_a', -25.5, 24.5, 1.1, .8), ('pink_a', 33.5, 33, 1.2, .8), ('pink_a', 10.5, -30.5, 1.05, .8), ('ice_a', -9, 40, 1.05, .9), ('pink_a', -40.5, -9, 1.1, .8), ('ice_a', 41, -20, 1.2, .9)): P.stand(n_, x, y, s=s, solid=r_)
def pick(q, x, y, e): g = q.random(); return 'pink_b' if g < .05 else 'ice_b' if g < .13 else 'slate_b' if g < .27 else 'pine_c' if g < .30 and e < 4 else 'flower_i' if g < .42 else 'tuft_i'
P.scatter(230, lambda x, y, near: 0 if 40 < math.degrees(math.atan2(x - BOSS.x, y - BOSS.y)) % 360 < 141 and math.hypot(x - BOSS.x, y - BOSS.y) < 37 else near * .7 + max(0, n2(x, y, 9, 13) - .3) * (.5 if math.hypot(x - BOSS.x, y - BOSS.y) > 21 else 0), pick, [l['poly'] for l in T.L[1:] if l['col'] in (ROAD, I1, '#e9f1ff')], .5)
g = T.build(); P.add(split(g, (I1, I2, I3, CR)), 'floor_ice'); P.add(g, 'ground'); P.data.update(boss=[BOSS.x, -BOSS.y], entry=[polar(BACK, 38)[0], -polar(BACK, 38)[1]], mirror=-.1)
mist = lambda co: (smooth((-4 - co.z) / 26) * .85, (.74, .70, .93))
P.build(T, ('scenery', 'cliffs', 'skirt'), reach=8, opts={'ground': dict(ao=.55, gain=.935), 'floor_ice': dict(ao=.35, gain=.935), 'skirt': dict(fade=mist, ao=.45)}); P.save('glass'); export('world_glass')

"""Region 4, The Abyss Throne: a ballroom of mother-of-pearl at the edge of a trench. Columns like arms that roll up, jellyfish as chandeliers, the court in its boxes, a harp nobody dares to play and a cake nobody dares to cut -> assets/world_abyss.glb, js/world/abyss.js
The Empress (boss_octavia.py) sits at (0, 51) in the open shell behind the edge: x -15..15, y 40..66 is hers."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
BACK = -168.5; P = Region(64, [(BACK, 0)], 45, dents=((0, 26, 8.5),), wob=(.5, .2), lib=OWN); q = P.q; BOSS = V((0, 10)); bx, by = BOSS
N1, N2, N3, N4, N5 = '#a39ed4', '#b8b3e0', '#7f7cba', '#64619f', '#4b4887'; AB, AB_L, AB_D, FOG = '#2f2c6a', '#4a4692', '#1d1a4c', '#17124a'; GDC, GD_L, PL, WINE, WINE_D = C('#f0c86a', 'gold'), C('#ffe9ae', 'gold'), '#f2e2ee', '#7a4a94', '#553470'; CY, PI = C('#7ff6ff', 'glow'), C('#ff8fe0', 'glow')
RIML = C('#ffc27e', 'soft'); SH_ = ('#6a5cb0', '#8a7ad0', '#f4dcf4', '#d59ae6', RIML)
def height(x, y): return P.level(x, y, .12 * n2(x, y, 30, 3) * (1 - flat(math.hypot(x - bx, y - by), 22, 32)))


RIM = P.rim(jagged=.10); T = P.T = Terrain(RIM, height, N5, .0, 5.2, 9)
def place(p, turn, at, z=None, obj='scenery'): return P.add(p.rot(0, 0, turn).move(at[0], at[1], T.z(at[0], at[1]) if z is None else z), obj)
W = lambda a, L, cx=bx, cy=by: [V(polar(a + u, r, cx, cy)) for u, r in L]

# ------------------------------------------------------------------ the floor: great rings and rays, pale where one dances; a carpet to the throne
for i in range(18): T.layer(W(i * 20 + 10, ((-4.6, 20.5), (-3.0, 60), (3.0, 60), (4.6, 20.5))), N4, None)
T.layer(circle(bx, by, 27.6, 48), GDC, None); T.layer(circle(bx, by, 27.2, 48), N4, None); T.layer(circle(bx, by, 24.6, 48), N5, None)
for l, w in ((curve([polar(BACK, 52), polar(BACK, 40), (-4.6, -22), (-2.2, -8)], 2.4), 6.6), (curve([(0, 28), (0, 41)], 2.4), 8.4)): T.layer(strip(l, w, 0, 1), GDC, None); T.layer(strip(l, w - .7, 0, 1), WINE, None); T.layer(strip(l, w - 3.6, 0, 1), WINE_D, None); T.layer(strip(l, w - 4.1, 0, 1), WINE, None)
T.layer(circle(bx, by, 20.6, 48), N3, None); T.layer(circle(bx, by, 19.9, 48), GDC, None); T.layer(circle(bx, by, 19.5, 48), N2, None); T.layer(circle(bx, by, 17.9, 48), N1, None); T.layer(circle(bx, by, 17.3, 48), N2, None)
for i in range(12):
    L, Rr = [], []
    for k in range(9): t = k / 8; w = 8.0 * (1 - t) ** .75 + .3; r = 4.6 + 12.0 * t; L.append(V(polar(i * 30 + 40 * t - w, r, bx, by))); Rr.append(V(polar(i * 30 + 40 * t + w, r, bx, by)))
    T.layer(L + list(reversed(Rr)), N1, None)
T.layer(circle(bx, by, 4.4, 24), GDC, None); T.layer(circle(bx, by, 4.05, 24), N2, None); T.layer([V(polar(i * 18, 3.3 if i % 2 else 2.2, bx, by)) for i in range(20)], N1, None); T.layer(circle(bx, by, 1.1, 10), GDC, None)
P.add(skirt(RIM, T.z, [(-.5, .4, .0, .0, PL), (-1.3, .5, .02, .0, GDC), (-1.7, -.2, .1, .1, N3), (-5, .2, .6, .3, N5), (-11, .8, 1.6, .7, AB_L), (-18, 1.2, 2.4, 1.0, AB), (-40, 3, 5, 1.8, AB_D)], 6), 'skirt')

# ------------------------------------------------------------------ the shell of the Empress, a cushion in it, the rock that carries it
big = valve(22.5, SH_, 10, 68, .24, 5, (.0, .14, .30, .47, .64, .80, .93, 1.0)); big.bm.normal_update()
far_ = lambda c: math.hypot(c.x, c.z) / 22.5 / (1 - .13 * (math.degrees(math.atan2(c.x, c.z)) / 68) ** 2)
for u, c, d in ((.0, '#c793c8', '#b27fbe'), (.40, '#b880c4', '#a06cb6'), (.56, '#a268ba', '#8c58aa'), (.72, '#8a56ae', '#76479c'), (.86, '#7448a0', '#623c90')):          # light from within, lightest behind her back
    for k, z_ in ((c, 1), (d, -1)): big.paint(C(k, 'soft'), lambda c_, n, u=u, z_=z_: n.y < -.1 and u < far_(c_) < .955 and n.x * z_ >= 0)
P.add(big.scale(.86, 1, 1.30).rot(-13, 0, 0).move(0, 63.5, -3.2))
for i in range(-6, 7):                 # behind it a crown of spires, each with a light at its end
    a = i * 13.5; h = 40 - abs(i) * 2.6 - (i % 2) * 6; b = V((sin(rad(a)) * 17, 71 + abs(i) * .4, -4)); t_ = V((sin(rad(a)) * h * .86, 73, 1 + cos(rad(a)) * h)); P.add(spike(b, t_, 2.5 - .10 * abs(i), 6, (sin(rad(a)) * 1.6, 0, -1.2), 5, (N5, N4)[i % 2], N3, .62, turn=20), 'skirt'); P.add(chunk((1.5, 1.5, 1.9), 12, i + 9, (C('#8ff6ff', 'glow'), C('#ffa6e8', 'glow'))[i % 2], t_), 'skirt')
P.add(valve(25.5, SH_, 9, 76, .10, 6, (.0, .22, .45, .66, .85, 1.0)).rot(-86, 0, 0).scale(.70, -1, 1).move(0, 64.5, -1.6))
P.add(loft([R((0, 51, -3.0), 9.4, 8.6, col=WINE_D), R((0, 51, -1.9), 11.2, 9.8, col=WINE, shape=[1.03, .97], zig=.12), R((0, 51, -.75), 10.2, 9.0, col=mix(WINE, '#ffffff', .10), shape=[.98, 1.02]), R((0, 51, -.45), 6.4, 5.6, col=WINE), R((0, 51, -.55), 0)], 16, WINE, flat=True))
for a in range(0, 360, 45): e = V(polar(a + 22.5, 1)); P.add(join(chunk((1.0, 1.0, .9), 10, a, GDC), spike((0, 0, -.3), (0, 0, -2.0), .42, 5, col=GD_L, segs=1)).move(e.x * 11.0, 51 + e.y * 9.7, -1.7))
P.add(loft([R((0, 58, -70), 30, 20, col=AB_D), R((0, 56, -34), 17, 13, col=AB), R((0, 55, -18), 12.5, 10, col=AB_L, zig=.8), R((0, 54, -8), 14, 11.5, col=N5, zig=.6), R((0, 54, -3.4), 12, 9.5)], 11, AB, flat=True), 'skirt')
for s in (-1, 1): P.add(arm([(s * 14, 62, -34), (s * 26, 61, -18), (s * 28, 60, -4), (s * 25, 59, 7), (s * 24.5, 58, 14), (s * 28, 57, 19.5), (s * 32.5, 56.6, 19.6), (s * 33.6, 56.4, 16), (s * 31, 56.4, 13.9), (s * 29, 56.4, 15.6)], 4.2, .40, N4, N1, 8, 2.2, None, .7)); P.add(loft([R((0, 0, -1.7), 0), R((0, 0, -1.2), 1.2), R((0, 0, 0), 1.75), R((0, 0, 1.2), 1.2), R((0, 0, 1.7), 0)], 9, C('#ffd6ec', 'glow'), flat=True, stagger=True).move(s * 30.9, 55.6, 16.6))

# ------------------------------------------------------------------ columns that are arms; between them a balustrade
def roll(h, r, out=3.3, light=PI, col=N4, li=N2):
    """twisted, with a band of light stone around it; it rolls up towards -Y and holds a pearl"""
    S = [1.10, .92]; p = [loft([R((0, 0, -.8), r * 1.9, col=AB_L), R((0, 0, .30), r * 1.75, col=GDC), R((0, 0, .50), r * 1.72, col=N5), R((0, 0, .95), r * 1.35, col=GDC), R((0, 0, 1.15), r * 1.32, col=N4), R((0, 0, 1.3), r * 1.02)], 12, N5, flat=True)]
    m = 7; H = h - out; s_ = loft([R((0, 0, 1.2 + (H - 1.2) * k / m), r * (1.04 - .24 * k / m), turn=k * 15, shape=S) for k in range(m + 1)], 12, col, flat=True); s_.paint(li, lambda c, n: ((math.atan2(c.y, c.x) / (2 * pi) * 2 - c.z * .145) % 1) < .42); p.append(s_)
    L = [V((0, out - cos(rad(t)) * out * (1 - t / 560) - out, H + sin(rad(t)) * out * (1 - t / 560) * 1.08)) for t in range(0, 451, 25)]; n = len(L); c_ = V((0, -out, H)); k_ = tube([V((0, 0, H - .5))] + L, [r * .80] + [r * (.78 - .70 * (i / (n - 1)) ** .8) for i in range(n)], 7, col); k_.bm.normal_update(); k_.paint(li, lambda c, n_: n_.dot((c_ - c).normalized()) > .5); p.append(k_)
    return join(*p, loft([R((0, 0, H * .52 + z), r * k, turn=52 + i) for i, (z, k) in enumerate(((-.18, 1.0), (-.14, 1.12), (.14, 1.10), (.18, .98)))], 12, GDC, flat=True), tube([(0, -out * 1.10, H - out * .50), (0, -out * 1.10, H - out * .50 - 1.3)], .05, 4, GDC), loft([R((0, 0, -.62), 0), R((0, 0, -.40), .44), R((0, 0, 0), .66), R((0, 0, .40), .44), R((0, 0, .62), 0)], 8, light, flat=True, stagger=True).move(0, -out * 1.10, H - out * .50 - 2.0), loft([R((0, 0, .30), .78, col=GDC, zig=.10), R((0, 0, .62), .52), R((0, 0, .90), .10)], 10, GDC, flat=True).move(0, -out * 1.10, H - out * .50 - 2.0))
COLS = (52, 76, 100, 124, 147, 169, 214, 236, 260, 284, 308)
for i, a in enumerate(COLS): x, y = polar(a, P.edge(a) - 1.4); place(roll(q.uniform(13.5, 16.5), 1.15, 3.3, (CY, PI)[i % 2]), -a, (x, y)); P.circle(x, y, 2.0)
def baluster(): return loft([R((0, 0, 0), .20, col=GDC), R((0, 0, .10), .16, col=PL), R((0, 0, .34), .21), R((0, 0, .62), .11), R((0, 0, .86), .17, col=GDC), R((0, 0, .92), .17)], 6, PL, flat=True)
A_ = [a for a in range(30, 331, 6) if abs(a - 191.5) > 10]
for a in A_:
    if a + 6 not in A_: continue
    p0, p1 = V((*polar(a, P.edge(a) - .7), 0)), V((*polar(a + 6, P.edge(a + 6) - .7), 0)); d = p1 - p0; t = math.degrees(math.atan2(d.y, d.x)); m = (p0 + p1) / 2; P.add(join(box((d.length + .06, .46, .20), (0, 0, 1.02), .05, col=PL), box((d.length + .06, .56, .16), (0, 0, .05), .04, col=N3), *[baluster().move((k - 1.5) * d.length / 4, 0, .10) for k in range(4)]).rot(0, 0, t).move(m.x, m.y, T.z(m.x, m.y)))
for a in A_: a + 6 in A_ and a - 6 in A_ or P.add(join(box((.75, .75, 1.35), (0, 0, .6), .08, col=N3), chunk((.7, .7, .7), 12, 2, C('#ffd6ec', 'soft'), (0, 0, 1.55))).rot(0, 0, -a).move(*polar(a, P.edge(a) - .7), 0))

# ------------------------------------------------------------------ the court in its boxes
def loge():
    """a shell to stand in, another one as a roof, an arm that carries them"""
    p = [valve(4.3, SH_, 5, 80, .20, 5, (.0, .3, .62, .86, 1.0)).rot(-92, 0, 0).scale(1, -1, 1).move(0, 1.7, 0), valve(5.0, SH_, 6, 60, .26, 6, (.0, .28, .55, .80, 1.0)).rot(-4, 0, 0).move(0, 1.9, -.2), arm([(0, 6.0, -13), (0, 4.0, -7.5), (0, 1.6, -4.0), (0, .2, -1.4), (0, -.2, -.5)], 1.5, .9, N4, N1, 7, 1.5, None, 1), ring(3.25, .10, 10, 4, GDC, a0=205, a1=335).move(0, 1.0, 1.15)]
    return join(*p, *[tube([(cos(rad(a)) * 3.25, 1.0 + sin(rad(a)) * 3.25, .1), (cos(rad(a)) * 3.25, 1.0 + sin(rad(a)) * 3.25, 1.15)], .07, 4, GDC) for a in (205, 231, 257, 283, 309, 335)])
for i, a in enumerate((64, 88, 112, 248, 272, 296)):
    x, y = polar(a, P.edge(a) + 3.6); z = 2.0 + 1.0 * (i % 3 == 1); place(loge().scale(1.32), -a, (x, y), z); M = Matrix.Rotation(rad(-a), 3, 'Z') * 1.32
    for j, (u, v) in enumerate(((-1.75, -.5), (0, -1.1), (1.75, -.5))): c = M @ V((u, v, 0)); P.stand('soft_lord_' + 'abc'[(j + i * 2) % 3], x + c.x, y + c.y, 0, q.uniform(1.08, 1.26), z=z + .50)

# ------------------------------------------------------------------ jellyfish above, pearls on their stands, music and a cake
LAMPS = [[0, 44, 13, 32, 5]]
for i, (a, d, z) in enumerate(((62, 34, 9.6), (99, 31, 11.4), (138, 33, 9.8), (222, 33, 11.0), (261, 31, 9.6), (298, 34, 11.4))): x, y = polar(a, d); k = q.uniform(1.0, 1.3); j = 'bababa'[i]; P.stand('soft_jelly_' + j, x, y, 0, k, z=z); LAMPS.append([x, y, z - 3.2, 16, 3 + (j == 'b')])
def pearlstand(): return join(loft([R((0, 0, -.2), .85, col=AB_L), R((0, 0, .18), .78, col=GDC), R((0, 0, .32), .40, col=N3), R((0, 0, .7), .20), R((0, 0, 1.15), .26, col=GDC), R((0, 0, 1.3), .5)], 10, N3, flat=True), *[valve(1.25, SH_, 3, 58, .30, 5 + k, (.0, .4, .75, 1.0)).rot(28 * s, 0, 0).move(0, .18 * -s, 1.2) for k, s in enumerate((1, -1))], loft([R((0, 0, -.58), 0), R((0, 0, -.38), .42), R((0, 0, 0), .60), R((0, 0, .38), .42), R((0, 0, .58), 0)], 8, C('#ffe6f4', 'glow'), flat=True, stagger=True).move(0, 0, 1.95))
for a in (74, 121, 239, 286): x, y = polar(a, 27.4, bx, by); place(pearlstand(), 90 - a, (x, y)); P.circle(x, y, 1.0); LAMPS.append([x, y, 2.6, 7, 4])
GSA = C('#f2cc78', 'satin'); HARP = polar(143, 34); h_ = [loft([R((0, 0, -.2), 3.3, col=AB_L), R((0, 0, .34), 3.3, col=GSA), R((0, 0, .46), 3.2, col=N3), R((0, 0, .46), .1)], 14, N3, flat=True), tube([(-1.25, 0, .5), (-1.35, 0, 1.2), (-1.30, 0, 4.4)], [.26, .16, .15], 6, GSA), tube(bow([(-1.35, 0, 4.4), (-.9, 0, 5.0), (-.2, 0, 4.5), (.6, 0, 4.0), (1.35, 0, 4.1)], .5), .17, 6, GSA), tube([(-1.1, 0, .72), (1.35, 0, 4.1)], [.44, .15], 6, C('#d9a85a', 'satin')), chunk((.6, .4, .6), 10, 3, C('#ffe9ae', 'satin'), (-1.45, 0, 4.75))]
h_ += [box((.035, .035, l), (x, 0, .85 + (x + 1.1) * 1.38 + l / 2), .0, col=C('#d8fff8', 'soft')) for x, l in [(-.95 + .27 * k, 3.55 - .42 * k) for k in range(8)]] + [join(box((.05, .05, 1.1), (0, 0, .55), .01, col=GSA), box((.75, .07, .5), (0, 0, 0), .02, col=GSA).rot(-24, 0, 0).move(0, 0, 1.25), box((.6, .02, .4), (0, 0, 0), .0, col='#fff6e4').rot(-24, 0, 0).move(0, -.05, 1.27)).rot(0, 0, t).move(x, y, .46) for x, y, t in ((1.9, -1.4, 40), (-.4, -2.2, 0))]
h_ += [join(plate([(-.42, 0), (.42, 0), (.55, .35), (.42, .72), (.30, .95), (.40, 1.25), (.28, 1.6), (0, 1.7), (-.28, 1.6), (-.40, 1.25), (-.30, .95), (-.42, .72), (-.55, .35)], .30, .07, '#a8644a', '#7a4238'), box((.13, .13, 1.4), (0, -.10, 2.2), .03, col='#4d2f3a'), chunk((.22, .18, .3), 8, 2, '#4d2f3a', (0, -.1, 2.95)), box((.10, .03, 2.0), (0, -.2, 1.4), .0, col=C('#ffe9ae', 'satin'))).rot(-16, 0, 0).move(1.5, 1.2, .5), loft([R((1.5, 1.9, .46), .42, col=N4), R((1.5, 1.9, 1.0), .42, col=WINE), R((1.5, 1.9, 1.2), .46)], 8, WINE, flat=True)]
place(join(*h_), 180 - 143 + 14, HARP); P.circle(*HARP, 3.3)
CAKE = polar(238, 34); CT = 180 - 238 + 180 + 0; CT = 180 + 58; c_ = [box((6.2, 2.3, .16), (0, 0, 1.12), .04, col=PL)] + [plate([(-3.1, 1.1)] + [(-3.1 + 6.2 * k / 10, .18 if k % 2 else .42) for k in range(11)] + [(3.1, 1.1)], .10, .02, PL, GDC).move(0, s * 1.12, 0) for s in (-1, 1)] + [plate([(-1.12, 1.1)] + [(-1.12 + 2.24 * k / 4, .18 if k % 2 else .42) for k in range(5)] + [(1.12, 1.1)], .10, .02, PL, GDC).rot(0, 0, 90).move(s * 3.1, 0, 0) for s in (-1, 1)]
for k, (r, z, h, a_, b_) in enumerate(((1.02, 1.2, .62, PINK, '#fff0f4'), (.76, 1.82, .54, '#fff0f4', PINK_L), (.52, 2.36, .48, VIOL, VIOL_L), (.30, 2.84, .40, '#fff0f4', PINK_L))): c_.append(loft([R((0, 0, z), r, col=a_), R((0, 0, z + h * .55), r, col=b_, zig=.08), R((0, 0, z + h), r), R((0, 0, z + h), .05)], 14, a_, flat=True))
c_ += [loft([R((0, 0, 3.22), .26, col=GDC), R((0, 0, 3.36), .28)], 8, GDC, flat=True)] + [spike((cos(a) * .24, sin(a) * .24, 3.34), (cos(a) * .34, sin(a) * .34, 3.66), .08, 4, col=GD_L, segs=1) for a in [k * pi / 3 for k in range(6)]] + [join(loft([R((0, 0, 0), .10, col=GDC), R((0, 0, .06), .10, col=PL), R((0, 0, .26), .21), R((0, 0, .24), .15, col='#8a5a4a'), R((0, 0, .24), .02)], 8, PL, flat=True), loft([R((0, 0, -.01), .30), R((0, 0, .03), .32)], 8, GDC, flat=True)).move(x, y, 1.2) for x, y in ((-2.4, -.5), (-1.7, .5), (2.0, -.6), (2.6, .3))] + [box((.10, .02, .7), (0, 0, 0), .0, col=STEEL).rot(0, 78, 0).move(1.45, -.75, 1.25)]
place(join(*c_), CT, CAKE); P.box(*CAKE, 3.3, 1.35, CT); LAMPS.append([CAKE[0] + .8, CAKE[1] + 1.2, 4.6, 8, 5]); ey = Matrix.Rotation(rad(CT), 3, 'Z') @ V((-1.6, -1.24, .62)); EYES = [[(CAKE[0] + ey.x, CAKE[1] + ey.y, ey.z), CT, .15]]

# ------------------------------------------------------------------ the way in, and what glows in the dark behind
P.gate(BACK, lambda s: roll(11, .95, 2.6, (PI, CY)[s > 0]).rot(0, 0, 90))
def tooth(x, y, r, h, seed, hz):
    Q = random.Random(seed); S = outline(7, seed, .26); lx, ly = Q.uniform(-.14, .14) * h, Q.uniform(-.14, .14) * h; m = lambda c: mix(c, FOG, hz); g = lambda z, f, c, k=0, zg=0: R((x + lx * k, y + ly * k, z), r * f, r * f * .85, col=m(c), shape=S, zig=zg * r)
    p = [loft([g(-44, 1.7, AB_D), g(-10, 1.2, AB), g(h * .34, .86, AB, .4), g(h * .38, .70, AB_L, .45, .12), g(h * .78, .36, N5, .8, .08), g(h, .03, N5, 1)], 7, m(AB), flat=True)]
    if seed % 3 == 0:                    # a handful of light grows on some of them
        a0 = math.atan2(-y, -x) + Q.uniform(-.7, .7); b = V((x + lx * .5 + cos(a0) * r * .62, y + ly * .5 + sin(a0) * r * .55, h * .45)); k_ = seed // 3 % 2
        for i in range(6): a = a0 + (i - 2.5) * .42; l = r * (1.1 - .16 * abs(i - 2.5)) * Q.uniform(.75, 1.1); e_ = crystal(b, b + V((cos(a) * l * .55, sin(a) * l * .55, l * (.55 + .12 * (i % 3)))), l * .13, 5, .66, .35, C(('#2f86b8', '#983a96')[k_], 'soft'), seed + i); e_.bm.normal_update(); p.append(e_.paint(C(('#8ff0ff', '#ffa0e6')[k_], 'soft'), lambda c, n: n.x * .8 + n.z * .7 > .1))
    return join(*p)
for i in range(34):
    a = 40 + i * 280 / 33 + q.uniform(-3, 3); d = q.uniform(64, 116)
    if abs(a - 191.5) > 11: P.add(tooth(*polar(a, d), q.uniform(3.5, 7.5), q.uniform(-6, 26) + (8 if 90 < a < 270 else 0), i + 50, .08 + (d - 62) * .005), 'skirt')
for i, (a, d, h) in enumerate(((22, 88, -8), (-20, 96, -4), (34, 78, -10), (-34, 80, -12), (6, 124, 2), (-8, 116, -2))): P.add(tooth(*polar(a, d), 8, h, i + 90, .2), 'skirt')        # in front of the Empress it goes down
def ruin(at, turn, k, hz, seed):
    """a wall of the drowned palace: three high windows, light in them, two towers with roofs like shells"""
    m = lambda c: mix(c, FOG, hz); Q = random.Random(seed); p = [box((26, 3, 46), (0, 0, -13), .3, col=m(N4)), box((28, 4, 1.4), (0, 0, 10.4), .2, col=m(N1)), *[box((.9, 1.0, 1.7), (x * 2.9, -1.2, 11.7), .15, col=m(N3)) for x in range(-4, 5)]]
    for x in (-8, 0, 8): p.append(plate([(x - 2.1, -4), (x + 2.1, -4), (x + 2.1, 4.5), (x + 1.3, 6.4), (x, 7.4), (x - 1.3, 6.4), (x - 2.1, 4.5)], .5, .1, C(('#ffd48a', '#8fe8ff', '#ffb0e6')[Q.randrange(3)], 'soft'), m(N2)).move(0, -1.6, 0)); p += [box((.35, .3, 11), (x + s * .7, -1.95, 1.2), .05, col=m(N5)) for s in (-1, 1)]
    for s, h in ((-1, 22), (1, 15)): p += [loft([R((s * 15, 0, -36), 5.2, col=m(N4)), R((s * 15, 0, h - 5), 3.6, col=m(N2)), R((s * 15, 0, h - 1), 4.4, col=m(N1)), R((s * 15, 0, h), 4.4)], 8, m(N4), flat=True), loft([R((s * 15, 0, h), 4.9, col=m(WINE), shape=[1.06, .94]), R((s * 15, 0, h + 5), 3.1, col=m(WINE_D), zig=.5), R((s * 15, 0, h + 12), .1)], 8, m(WINE), flat=True), plate([(-.7, 0), (.7, 0), (.7, 2.6), (0, 3.6), (-.7, 2.6)], .4, .08, C('#ffd48a', 'soft'), m(N2)).move(s * 15, -3.9, h - 9)]
    return join(*p).scale(k).rot(0, 0, turn).move(*at)
for i, (a, d, z, k) in enumerate(((54, 122, 24, 7), (-50, 134, 34, 8), (80, 150, 30, 8), (-78, 128, 16, 6.5), (24, 168, 58, 10), (112, 140, 26, 7), (-112, 146, 36, 8.5))): P.stand('soft_jelly_' + 'ab'[i % 2], *polar(a, d), 0, k, z=z)       # others of their kind, further out and much bigger
for i, (a, d, k) in enumerate(((76, 86, 1.25), (118, 96, 1.4), (152, 84, 1.1), (228, 88, 1.2), (262, 98, 1.45), (290, 84, 1.1))): P.add(ruin((*polar(a, d), -6), -a, k, .20, i), 'skirt')
P.scatter(26, lambda x, y, near: near * (y < 20), lambda q, x, y, e: q.choices(('soft_shell', 'soft_star', 'soft_anem_a'), (4, 4, 5))[0], [l['poly'] for l in T.L[-26:]])
gx = lambda v: [round(c, 2) for c in (v[0], v[2], -v[1])]
P.data.update(boss=[bx, -by], entry=[-8, 37], lamps=[[*gx(l[:3]), *l[3:]] for l in LAMPS], eyes=[[*gx(p), round(rad(t), 3), s] for p, t, s in EYES], bubbles=[[*gx((*polar(a, d), -6)), 7] for a, d in ((40, 50), (-42, 49), (110, 54), (250, 54))])
P.add(T.build(), 'ground')
P.build(T, opts={'ground': dict(ao=.50, gain=1), 'skirt': dict(fade=lambda co: (smooth((-5 - co.z) / 30) * .85, (.05, .04, .17)), ao=.45)}); P.save('abyss'); export('world_abyss')

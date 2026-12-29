"""Region 1, Coral Gardens: the garden of a palace that sank. A gate made of a giant shell, the house of the gardener, hedges of coral, a dry fountain, an arcade -> assets/world_coral.glb, js/world/coral.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_court import *
OUT = 24.2; P = Region(31, [(OUT, 0)], 46, lib=OWN); q = P.q; BOSS = V((2, 8)); bx, by = BOSS
FOUNT, HOUSE, WATER = (-28, -2.5), (39.4, 6.5), ('#3f9fb8', '#2f7f9c', '#235f80')
def height(x, y):
    h = .8 * n2(x, y, 25, 7) + 1.1 * bump(x, y, -34, -26, 18) + 1.0 * bump(x, y, 32, -26, 18) + .8 * bump(x, y, 36, 26, 14)
    for (cx, cy), r in ((FOUNT, 6), (HOUSE, 7)): w = flat(math.hypot(x - cx, y - cy), r, r + 8); h = h * (1 - w) + .1 * w
    w = flat(math.hypot(x - bx, y - by), 20, 31); return P.level(x, y, h * (1 - w) + .1 * w)


def wall(a): a = (a + 180) % 360 - 180; return 46 < a < 150 or -150 < a < -31
RIM = P.rim(wall); T = P.T = Terrain(RIM, height, SAND, .12, 4.8, 5)

# ------------------------------------------------------------------ the floor: lawns of sea grass around the arena, ways with a border of marble, the drawing of a sand dollar
def crescent(a0, a1, r0, r1, seed):
    n = max(4, int((a1 - a0) / 7)); w = lambda i: math.sin(pi * i / n) ** .5; return jag([V(polar(a0 + (a1 - a0) * i / n, r0, bx, by)) for i in range(n + 1)] + [V(polar(a0 + (a1 - a0) * i / n, r0 + 1.2 + (r1 - r0 - 1.2) * w(i), bx, by)) for i in range(n, -1, -1)], .22, seed)


for i, (x, y, r, c) in enumerate(((-37, -20, 8, SAND_D), (30, -30, 8, SAND_D), (-20, 38, 8, SAND_D), (38, -10, 7, SAND_D), (-13, -40, 6, SAND_L), (12, -39, 6, SAND_L), (-40, 12, 6, SAND_L), (34, 28, 6, SAND_L), (2, 41, 7, SAND_D))): T.layer(jag(circle(x, y, r, 14, 0, r * .16, i + 3), r * .10, i + 40), c, .12)
LAWNS = [crescent(*v) for v in ((34, 78, 21.8, 28.5, 1), (101, 176, 21.8, 28.0, 2), (200, 243, 21.8, 27.0, 3), (268, 350, 21.8, 28.5, 4))]
for l in LAWNS: T.layer(l, LAWN, .20, .22, LAWN_D)
for i, (a, d, r) in enumerate(((52, 25, 2.4), (120, 25, 2.6), (150, 24.6, 2.2), (222, 24.4, 2.0), (290, 25, 2.6), (325, 25.2, 2.4))): T.layer(jag(circle(*polar(a, d, bx, by), r, 9, 0, r * .2, i), r * .16, i + 70), LAWN_L if i % 2 else LAWN_D, .20)
WAYS = [curve(p, 2.0) for p in ([(-5, -53), (-3, -38), (-4.5, -27), (-1.5, -11)], [(7.5, 26), (13, 34), polar(OUT, 42), polar(OUT, 52)], [(-15.5, 4), (-22, 1), (-27, -2)], [(20, 7.5), (28, 7), (35, 3.5)])]
for l, w, s in zip(WAYS, (5.6, 5.4, 4.2, 4.0), (3, 8, 5, 6)): T.layer(strip(l, w, .10, s), MARB_F, .24, .20, MARB_D)
T.layer(circle(*FOUNT, 7.0, 22), MARB_F, .24, .20, MARB_D); T.layer(circle(bx, by, 20.6, 44), SAND_D, .14)
for l, w, s in zip(WAYS, (4.5, 4.3, 3.2, 3.0), (3, 8, 5, 6)): T.layer(strip(l, w, .16, s), SAND_L, .16)
T.layer(circle(*FOUNT, 6.3, 22), SAND_L, .16); [T.layer([V(polar(i * 45 + u, r, *FOUNT)) for u, r in ((-7, 4.2), (0, 6.0), (7, 4.2))], SAND_D, None) for i in range(8)]
STONE, STONE_L, STONE_D, TIDE, TIDE_L = '#98979a', '#aaa9a8', '#84858c', '#74929a', '#8ba7aa'
T.layer(circle(bx, by, 19.2, 44), MARB_F, .14); T.layer(jag(circle(bx, by, 18.1, 40), .22, 5), STONE_D, .14); T.layer(circle(bx, by, 17.3, 40, .5), STONE, .14)
for i in range(5):
    a = i * 72 + 24; W = lambda L, a=a: [V(polar(a + u, r, bx, by)) for u, r in L]
    T.layer(W(((0, 2.6), (-14, 6.2), (-18.5, 9.8), (-13, 13.2), (0, 16.2), (13, 13.2), (18.5, 9.8), (14, 6.2))), TIDE, None); T.layer(W(((0, 4.0), (-10, 6.8), (-13.5, 9.8), (-9, 12.3), (0, 14.6), (9, 12.3), (13.5, 9.8), (10, 6.8))), STONE_L, None); T.layer(W(((0, 5.6), (-4.2, 9.4), (0, 12.8), (4.2, 9.4))), TIDE_L, None)
    T.layer(W(((36, 9.4), (31.5, 13.4), (36, 16.4), (40.5, 13.4))), STONE_D, None); T.layer(W(((36, 11.2), (33.6, 13.4), (36, 15.2), (38.4, 13.4))), STONE_L, None)
T.layer(jag(circle(bx, by, 2.9, 10), .5, 8), TIDE, None); T.layer(jag(circle(bx, by, 1.6, 10, .5), .35, 9), STONE_L, None)

# ------------------------------------------------------------------ reef: cut blocks in layers, a crust of coral on top
CRUST = {'t': ('#6fb8a2', '#3f8a84'), 'p': ('#ee95a6', '#c0567c'), 'v': ('#b48ad2', '#7a55a6'), 'o': ('#eab07c', '#c07858'), 'g': ('#a9b98a', '#6f8a72')}
def reef(x, y, r, z1, seed, k='t', z0=-14, slope=.10, n=9, lean=(0, 0)):
    a, b = CRUST[k]; H = z1 + 1.5; Q = random.Random(seed); u = Q.uniform(.26, .42)
    return mesa(x, y, r, z0, z1, [(-z0 - .6, -.4, '#33597a'), (H * u, 0, REEF_D), (H * .30, .28, REEF, .55), (H * (.70 - u), .10, REEF_L, .5)], dict(col=a, side=b, h=.95, out=.60, teeth=.45, dome=.6), n, seed, slope=slope, jit=.09, lean=lean)
def stack(x, y, r, h, seed, k, haze):
    """a sea stack far behind: eaten by the waves, a wide crust on top"""
    Q = random.Random(seed); S = outline(9, seed, .2); m = lambda c: mix(c, WATER[0], haze); a, b = CRUST[k]; l = (Q.uniform(-.10, .10) * h, Q.uniform(-.10, .10) * h); t = Q.uniform(0, 40); u = Q.uniform(.30, .40); w = Q.uniform(.60, .74)
    g = lambda z, f, c=None, zig=0, o=0: R((x + l[0] * max(0, z / h), y + l[1] * max(0, z / h), z), r * f, r * f * .9, col=c and m(c), turn=t + o, shape=S, zig=zig * r * .1)
    return loft([g(-36, 1.9, '#33597a'), g(-4, 1.25, '#33597a'), g(h * .14, 1.0, REEF_D), g(h * u, .70, REEF, 1.0, 8), g(h * (u + .12), .92, REEF, 0, 8), g(h * w, .60, REEF_L, .8, 14), g(h * (w + .14), .74, REEF_L, 0, 14), g(h - 1.4, .58, b, 0, 14), g(h - 1.1, 1.06, b, 1.4, 14), g(h, 1.0, a, 0, 14), g(h + .8, .42, a, 0, 20)], 9, m(REEF), flat=True)


POSTS = [P.dir[OUT] * 47.2 + V((P.dir[OUT].y, -P.dir[OUT].x)) * s * 5.6 for s in (-1, 1)]; COR = list(CORALS.values())
def block(a, r, h, k, out=.80, tree=None, plates=1):
    x, y = polar(a, P.edge(a) + r * out + 1.2); s = int(a * 13) + 4000; u = -V((x, y)).normalized(); w = V((-u.y, u.x)); Q = random.Random(s); P.add(reef(x, y, r, h, s, k, lean=(u.x * Q.uniform(-.6, .6), u.y * Q.uniform(-.6, .6))))
    if tree: P.stand(tree, x + Q.uniform(-.8, .8), y + Q.uniform(-.8, .8), z=h + .45, s=Q.uniform(.85, 1.15))
    for i in range(plates):              # plates of coral like steps on the side one sees
        t = Q.uniform(-.7, .7); z = h * (.30 + .28 * i) + Q.uniform(-.3, .3); d = r * .98 - .10 * z; p = V((x, y)) + (u * math.cos(t) + w * math.sin(t)) * d; g = Q.uniform(1.1, 1.7); c = COR[(i + s) % 5]; [P.add(disc(g * (1 - .28 * j), .40, (p.x + w.x * j * g * .8, p.y + w.y * j * g * .8, z + j * .75), c, 10, s + i * 3 + j, (Q.uniform(-6, 6), Q.uniform(-6, 6)))) for j in range(2)]


for v in ((51, 5.0, 6.5, 'p', .8, 'tree_table_b'), (61, 6.0, 10.5, 't', .8, 'tree_horn_a'), (72, 5.4, 8.0, 'v', 1.0), (84, 5.2, 9.5, 't', 1.2, 'tree_table_a'), (96, 5.8, 8.2, 'o', .85, None, 2), (107, 6.4, 12.0, 't', .8, 'tree_fan_a', 2), (119, 5.2, 7.2, 'p', .8, 'tree_table_b'), (129, 4.6, 4.6, 'g', .8), (138, 4.0, 3.0, 't', .8, 'tree_fan_b'), (146, 3.4, 2.0, 'v', .8),
          (-35, 4.2, 4.2, 'g', .9, 'tree_fan_b'), (-44, 5.4, 8.2, 't', .8, 'tree_table_a'), (-55, 6.4, 11.5, 'p', .85, 'tree_horn_a', 2), (-67, 5.4, 8.4, 't', .85), (-78, 6.6, 13.0, 'v', .85, 'tree_fan_a', 2), (-90, 6.0, 9.2, 't', .85, 'tree_table_b'), (-102, 5.2, 6.6, 'o', .8), (-113, 5.4, 8.4, 't', .8, 'tree_table_a'), (-124, 4.8, 4.8, 'p', .8), (-134, 4.0, 3.2, 't', .8, 'tree_fan_b'), (-143, 3.4, 2.0, 'g', .8)): block(*v)
FAR = ((53, 70, 6.5, 17, 't'), (66, 77, 7.5, 24, 'v'), (81, 69, 6, 15, 't'), (96, 75, 8, 23, 't'), (112, 70, 6.5, 16, 'p'), (128, 78, 7, 11, 't'), (-46, 70, 6, 15, 'o'), (-60, 76, 7.5, 23, 't'), (-76, 71, 6.5, 18, 'p'), (-93, 77, 8, 26, 't'), (-110, 71, 6.5, 16, 'v'), (-127, 80, 7, 12, 't'), (74, 108, 10, 32, 't'), (-68, 110, 10, 34, 't'), (-100, 114, 10, 29, 'v'), (103, 110, 10, 28, 'p'), (150, 116, 9, 12, 't'), (208, 122, 10, 15, 't'))
for i, (a, d, r, h, k) in enumerate(FAR):       # higher ones behind, in the haze
    x, y = polar(a, d); hz = .16 + .10 * (d > 90); P.add(stack(x, y, r, h, i + 900, k, hz), 'skirt'); x2, y2 = polar(a + (4.6 if i % 2 else -4.6) * 70 / d, d + 2); P.add(stack(x2, y2, r * .60, h * .60, i + 950, 'tpvo'[i % 4], hz), 'skirt'); c = [mix(c, WATER[0], hz + .08) for c in COR[i % 5]]
    for j in range(2): P.add(disc(r * (.95 - .3 * j), .9, (x + j * 1.2, y, h + 2.6 + j * 2.0), c, 10, i + j, (4, -3)), 'skirt')
    P.add(loft([R((x, y, h), r * .15), R((x + .5, y, h + 4.2), r * .08)], 5, c[2]), 'skirt')
P.add(skirt(RIM, T.z, [(-.45, .35, .1, .16, SAND_D), (-.62, -.1, .2, .12, '#6f6a5c'), (-1.6, .35, .4, .30, '#5f9a8c'), (-2.0, .0, .4, .2, '#2d5a6c'), (-4.6, .5, .8, .35, REEF), (-5.2, .0, .7, .2, '#2d4f6a'), (-10, .8, 1.3, .5, REEF_D), (-10.7, .3, 1.1, .3, '#28475f'), (-20, 1.6, 2.4, .8, '#2f5a78'), (-38, 4, 5, 1.2, '#27506e')], 6), 'skirt')
for i in range(46):                 # the outside is overgrown where one looks at it: at the back of the garden and in the gap to the palace
    a = q.uniform(148, 214) if i < 35 else q.uniform(-30, 6); E = P.edge(a) + 1.9; z = -q.uniform(.9, 7.5); c = COR[q.randrange(5)]
    if i % 3: P.add(disc(q.uniform(.7, 1.7), .34, (*polar(a, E + .2), z), c, 10, i + 60, (q.uniform(-8, 8), q.uniform(-8, 8))), 'skirt')
    else: P.add(boulder((q.uniform(1.4, 3), q.uniform(1.2, 2), q.uniform(1, 2)), i + 160, REEF, CRUST['tpgv'[i % 4]][0], REEF_D, 14).rot(0, 0, -a).move(*polar(a, E), z), 'skirt')

# ------------------------------------------------------------------ the sunken arcade in the distance; between its ends one sees the palace
def place(p, turn, at, z=None, obj='scenery'): return P.add(p.rot(0, 0, turn).move(at[0], at[1], T.z(at[0], at[1]) if z is None else z), obj)
def far_arcade(p0, p1, n, top, seed, broken=0):
    """a row of tall arches out of the deep from p0 to p1; the last one is broken"""
    A, B = V(p0), V(p1); d = (B - A) / n; w = d.length; turn = math.degrees(math.atan2(d.y, d.x)); H = lambda c, t=.14: mix(c, WATER[0], t); Q = random.Random(seed)
    for i in range(n + 1): c = A + d * i; P.add(loft([R((c.x, c.y, -36), 3.0, 3.0, col=H('#5f7f90')), R((c.x, c.y, -2), 2.0, 2.0, col=H(LAWN_D)), R((c.x, c.y, 2.2), 1.9, 1.9, col=H(MARB_D), zig=.7), R((c.x, c.y, top - 5.2), 1.7, 1.7, col=H(MARB_L)), R((c.x, c.y, top - 4.9), 2.3, 2.3), R((c.x, c.y, top - 4.4), 2.3, 2.3)], 8, H(MARB), flat=True), 'skirt')
    for i in range(n):
        c = A + d * (i + .5); m = stones(round_arch(w - 3.2, 3.6, 9), 1.5, 2.9, (H(MARB), H(MARB_L)), .02, i + seed)
        if i == n - 1 and broken: m = stones(round_arch(w - 3.2, 3.6, 9)[:5], 1.5, 2.9, (H(MARB), H(MARB_L)), .02, i + seed)
        P.add(m.rot(0, 0, turn).move(c.x, c.y, top - 4.4), 'skirt'); L = w * (.36 if i == n - 1 and broken else 1.0); o = c - d.normalized() * (w - L) / 2; P.add(box((L + .1, 3.2, 1.3), (0, 0, 0), .10, jit=.12, seed=i, col=H(MARB)).rot(0, 0, turn).move(o.x, o.y, top + 1.0), 'skirt'); P.add(box((L + .3, 3.9, .5), (0, 0, 0), .06, col=H(MARB_L)).rot(0, 0, turn).move(o.x, o.y, top + 1.85), 'skirt')
    for i in range(n + 2): c = A + d * (i * .85 + .1); k = COR[(i + seed) % 5]; P.add(disc(Q.uniform(1.6, 2.6), .5, (c.x, c.y, top + Q.uniform(2.6, 4.2)), [H(v, .20) for v in k], 9, i + seed, (6, 4)), 'skirt'); P.add(loft([R((c.x, c.y, top + 1.5), .35), R((c.x, c.y, top + 3), .25)], 5, H(k[2], .2)), 'skirt')
far_arcade(polar(-52, 92), polar(-15, 84), 4, 13, 3, 1); far_arcade(polar(17, 100), polar(5, 90), 1, 11, 8, 1)
place(column(17, 1.9, 5, .72, [mix(c, WATER[0], .12) for c in (MARB, MARB_L, MARB_D)], 10, LAWN_D).rot(0, 11, 0), 0, polar(-3, 66), -13, 'skirt'); place(column(15, 1.7, 8, 0, [mix(c, WATER[0], .12) for c in (MARB, MARB_L, MARB_D)], 10, LAWN_D).rot(-8, -15, 0), 30, polar(-20, 62), -11, 'skirt')

# ------------------------------------------------------------------ the gate: a giant scallop, open like two wings, a pearl between them
def wing(s): return join(valve(13.2, (PEACH_D, PEACH, C('#ffe9dc', 'satin'), NACRE_D, PINK), 8, 64, .17, 3).rot(-9, -27, 0).move(0, .3, .5), loft([R((0, 0, -1), 2.1, col=MARB_D), R((0, 0, .35), 1.95, col=MARB), R((0, 0, .4), 1.75), R((0, 0, 1.0), 1.6, col=MARB_L), R((0, 0, 1.05), 1.8), R((0, 0, 1.4), 1.7)], 8, MARB, flat=True), shelf(1.3, .3, (-1.7, -1.3, .9), CORALS['viol'], 10, 3, (6, 8)), shelf(.9, .26, (-2.3, -.6, 1.6), CORALS['viol'], 9, 6, (-4, 10)))
P.gate(OUT, wing); g = P.dir[OUT] * 47.4; P.add(loft([R((0, 0, -1.15), 0), R((0, 0, -.75), .82), R((0, 0, 0), 1.15), R((0, 0, .75), .82), R((0, 0, 1.15), 0)], 9, PEARL, flat=True, stagger=True).move(g.x, g.y, 8.9)); P.add(join(*[spike((s * .3, 0, -.5), (s * 1.9, 0, .7), .34, 5, (0, 0, -.5), 3, BRASS, flat=.6) for s in (-1, 1)]).rot(0, 0, -OUT).move(g.x, g.y, 8.4))

# ------------------------------------------------------------------ the house of the gardener
def door():
    o = [(-.80, 0), (.80, 0), (.80, 1.65), (.52, 2.20), (0, 2.45), (-.52, 2.20), (-.80, 1.65)]; k = 1.24; return join(plate([(x * k, z * (1.12 if z else 1)) for x, z in o], .30, .06, DRIFT_, DRIFT_D), plate(o, .30, .05, C('#2f8f94', 'satin'), '#7fd0c4').move(0, -.12, 0), *[box((.05, .05, 2.0), (x, -.29, 1.1), .01, col='#1f6a74') for x in (-.27, .27)], porthole(.26).move(0, -.27, 1.65), chunk((.16, .2, .16), 9, 2, BRASS, (.56, -.34, 1.0)))
def house(R0=4.9):
    t = Turban(R0); mx, mz = t.a * R0, t.c * .92 * R0; A = [t.part(('#f4e0c6', '#f2a27e', '#d9607c', NACRE), 4), t.mouth('#e8d4b8', .10), door().move(mx, .36, .16), valve(2.0, (PINK_D, PINK, NACRE, NACRE_D, PEACH_L), 5, 62, .20, 2).rot(66, 0, 0).move(mx, .25, 2.95)]
    A += [porthole(.34).move(mx + s * 1.46, .42, 1.9) for s in (-1, 1)] + [loft([R((0, 0, -.3), 1.9 - .5 * i, 1.4 - .3 * i, shape=[1.05, .93], col=MARB_D), R((0, 0, .02), 1.85 - .5 * i, 1.35 - .3 * i, shape=[1.05, .93], col=MARB_L), R((0, 0, .16), 1.8 - .5 * i, 1.3 - .3 * i, shape=[1.05, .93])], 10, MARB, flat=True).move(mx, -1.7 + i * .8, i * .16) for i in range(2)]
    for turn, g, r in ((243, 8, .62), (306, 12, .56), (196, 6, .56), (598, 14, .42), (655, 12, .38), (152, 8, .5)): p, n = t.at(turn, g, 1.02); n = V((n.x, n.y, n.z * .4)); A += [look(join(porthole(r), valve(r * 2.0, (PINK_D, PINK, NACRE, NACRE_D, PEACH_L), 4, 60, .2, 3, (.0, .5, 1.0)).rot(62, 0, 0).move(0, .12, r * 1.25)), n, p)]
    c, _ = t.at(120, 82, 1.0); A += [loft([R((0, 0, -.8), .5, col='#b5793f'), R((.05, 0, .5), .42, col='#f2c14e', zig=.12), R((.0, .1, 1.7), .50, col='#fff0b8'), R((0, .1, 1.95), .52), R((0, .1, 1.9), .36, col='#4a3440'), R((0, .1, 1.4), .2)], 7, '#f2c14e', flat=True).move(c), loft([R((0, 0, -.5), .32, col='#b5793f'), R((0, .05, .4), .27, col='#f2c14e', zig=.1), R((.05, .05, 1.1), .33, col='#fff0b8'), R((.05, .05, 1.25), .34), R((.05, .05, 1.2), .22, col='#4a3440')], 6, '#f2c14e', flat=True).move(c.x + .75, c.y - .3, c.z - .1)]
    return join(*A), (c.x, c.y + .1, c.z + 2.1), t.at(262, 40)[0]
BUB = []; HT = -62; h, top, hook = house(); m = Matrix.Rotation(rad(HT), 3, 'Z'); place(h, HT, HOUSE, .1); P.circle(*HOUSE, 5.0); T.around(*HOUSE, 5.0, 12, 1.1); BUB.append([V((*HOUSE, .1)) + m @ V(top), 7])
def lamp(h=2.6): return join(slab(.8, .8, .5, -.2, MARB_D, .06), tube(bow([(0, 0, .2), (.05, 0, h * .6), (.12, 0, h), (.55, 0, h + .45), (.95, 0, h + .15)], .6), [.13, .12, .10, .09, .08, .07, .06, .05, .05][:len(bow([(0, 0, .2), (.05, 0, h * .6), (.12, 0, h), (.55, 0, h + .45), (.95, 0, h + .15)], .6))], 5, C('#3f7a80', 'satin')), loft([R((0, 0, -.36), 0), R((0, 0, -.24), .26), R((0, 0, 0), .36), R((0, 0, .24), .26), R((0, 0, .36), .06)], 8, PEARL, flat=True, stagger=True).move(1.0, 0, h - .22), valve(.62, (PEACH_D, PEACH, NACRE, NACRE_D, PINK), 4, 80, .3, 2, (.0, .6, 1.0)).rot(-90, 0, 0).scale(1, 1, 1).move(1.0, -.3, h + .16))
for x, y, t in ((30.2, -.8, 200), (-19.0, -10.0, 30), (-8.2, -31, 0), (2.6, -31.5, 180), (6.0, 33.5, 200), (-22.2, 7.2, -30)): place(lamp(), t, (x, y)); P.circle(x, y, .4)

# ------------------------------------------------------------------ fountain, hedges, arcade, arch, shells
def fountain():
    S = [1.07, .94]; A = [loft([R((0, 0, -.5), 4.2, col=MARB_D), R((0, 0, .18), 4.05, col=MARB_L), R((0, 0, .30), 3.95), R((0, 0, .32), 3.55, col=MARB, shape=S), R((0, 0, .95), 3.70, col=MARB, shape=S), R((0, 0, 1.02), 4.0, col=MARB_L, shape=S), R((0, 0, 1.28), 4.0, shape=S), R((0, 0, 1.30), 3.4, col='#7fb0b0', shape=S), R((0, 0, .62), 3.1, col=SAND_D, shape=S), R((0, 0, .66), 1.0)], 16, MARB, flat=True)]
    A += [loft([R((0, 0, .5), 1.25, col=MARB_D), R((0, 0, .95), .95, col=MARB), R((0, 0, 1.7), .62, col=MARB_L), R((0, 0, 1.9), .80), R((0, 0, 2.0), .60, col=MARB), R((0, 0, 2.5), .95, shape=S), R((0, 0, 3.0), 2.25, col=MARB_L, shape=S, zig=.05), R((0, 0, 3.22), 2.25, shape=S), R((0, 0, 3.22), 1.85, col='#7fb0b0', shape=S), R((0, 0, 2.95), 1.4, col=MARB_D), R((0, 0, 3.05), .9)], 16, MARB, flat=True), empress().scale(1.12).rot(0, 0, 52).move(0, 0, 2.75)]
    for i in range(8): a = i * 45 + 22; A.append(fanplate(.62).rot(0, 0, 0).move(0, -3.68, .34).rot(0, 0, a))
    return join(*A, star(.5, PEACH_D, PEACH_L, 60).rot(0, 0, 40).move(2.75, -2.45, .85), rose(4, .8, CORALS['pink']).move(-1.8, -1.5, .5), brain(5, .7, ('#c8a56a', '#e6cf98', '#a07a58')).move(1.6, 1.7, .55))
place(fountain(), 0, FOUNT, .16); P.circle(*FOUNT, 4.1); T.around(*FOUNT, 4.2, 14, .9); BUB += [[V((FOUNT[0] + x, FOUNT[1] + y, z)), n] for x, y, z, n in ((.8, -1.2, 3.4, 8), (-1.1, .9, 3.4, 6), (-2.4, 1.6, 1.2, 5), (2.3, -1.7, 1.2, 5))]
def hedge(p, turn, at, r): place(p, turn, at); P.circle(*at, r); T.around(*at, r, 9)
hedge(swan(), -58, (-17.2, -26.5), 1.9); hedge(crown_hedge(), 20, (14.6, -27.8), 1.75); hedge(teapot(), -24, (27.6, -20.5), 1.75)
L = V((-14.0, -26.0)); place(ladder(5.4).rot(-17, 0, 0), 74, (-14.3, -27.6)); place(shears().rot(180, 12, 20), 40, (-18.4, -29.6), 1.55)
def stand_can(): return join(slab(1.0, 1.0, .6, -.3, MARB_D), tube(bow([(.1, 0, .2), (.35, 0, 1.6), (.15, 0, 2.5), (-.35, 0, 2.62), (-.45, 0, 2.35)], .5), .06, 5, C('#3f7a80', 'satin')), can().rot(0, -16, 0).move(-.62, 0, 1.20))
place(stand_can(), 118, (16.9, -25.4)); P.circle(16.9, -25.4, .55); u = Matrix.Rotation(rad(118), 3, 'Z') @ V((-2.1, 0, 2.7)); BUB.append([V((16.9, -25.4, 0)) + u, 8])
A = [V(polar(a, 37.2)) for a in (-83, -71.5, -60, -48.5)]                          # the arcade along the west wall
for i, c in enumerate(A): place(column(6.2, .62, i + 3, .58 if i == 3 else 0), -(-83 + i * 11.5), c); P.circle(c.x, c.y, .95); T.around(c.x, c.y, .95)
for i in range(2): c = (A[i] + A[i + 1]) / 2; d = A[i + 1] - A[i]; t = math.degrees(math.atan2(d.y, d.x)); z = T.z(c.x, c.y) + 6.2; place(join(stones(round_arch(d.length - 1.1, 2.7, 9), .72, 1.25, (MARB, MARB_L), .02, i, PEACH), fanplate(1.05, (MARB_L, PEACH_D), .5, 5).move(0, -.45, 3.35)), t, c, z)
c = (A[2] + A[3]) / 2; d = A[3] - A[2]; t = math.degrees(math.atan2(d.y, d.x)); place(stones(round_arch(d.length - 1.1, 2.7, 9)[:5], .72, 1.25, (MARB, MARB_L), .02, 7), t, c, T.z(c.x, c.y) + 6.2)
for i, (x, y, s, r) in enumerate(((-29.4, 26.0, 1.0, 20), (-28.4, 27.4, .7, 75))): P.add(box((1.5 * s, 1.3 * s, .8 * s), (0, 0, .28), .10, (.9, .95), .06, i, (MARB, MARB_L)[i]).rot(6, 8, r).move(x, y, T.z(x, y)))
P.circle(-29.2, 26.2, 1.3)
def bridge_of_reef(a, b, h, r, seed, k):
    """a bow of reef one can run through"""
    A_, B_ = V((*a, -1)), V((*b, -1)); M = (A_ + B_) / 2; l = bow([A_, A_.lerp(M, .10) + V((0, 0, h * .55)), A_.lerp(M, .55) + V((0, 0, h * .98)), M + V((0, 0, h * 1.08)), B_.lerp(M, .5) + V((0, 0, h * .94)), B_.lerp(M, .06) + V((0, 0, h * .5)), B_], 1.5); n = len(l) - 1; p = tube(l, [r * (1.35 - .62 * math.sin(pi * i / n) + .10 * (i % 2)) for i in range(n + 1)], 8, REEF).jitter(r * .13, seed); p.bm.normal_update(); p.paint(REEF_L, lambda c, m: m.z > .15).paint(REEF_D, lambda c, m: m.z < -.35).paint(CRUST[k][0], lambda c, m: m.z > .60 and c.z > h * .45); return p
P.add(bridge_of_reef((-22.4, 30.4), (-10.8, 36.6), 8.2, 1.5, 3, 'p')); [(P.circle(x, y, 1.9), T.around(x, y, 1.9, 9)) for x, y in ((-22.4, 30.4), (-10.8, 36.6))]
for x, y, z, r, c in ((-19.4, 31.4, 5.6, 1.25, 1), (-14.8, 33.4, 7.0, 1.5, 0), (-12.8, 34.6, 5.4, 1.0, 2), (-22.2, 29.0, 2.4, 1.0, 0), (-10.4, 35.2, 2.0, 1.1, 1)): P.add(shelf(r, .3, (x, y, z), COR[c], 11, int(x * -7), (5, -5)))
P.stand('tree_fan_b', -17.2, 33.4, 30, 1.1, z=8.3); P.stand('tree_table_b', -20.6, 31.4, z=6.4, s=.8)
place(column(10.4, .92, 21), 0, (27.0, 25.4)); P.circle(27.0, 25.4, 1.35); T.around(27.0, 25.4, 1.35)
place(column(10.2, .92, 22, .80).move(0, 0, -.8).rot(0, -33, 0), -52, (39.0, 20.8)); P.circle(39.0, 20.8, 1.5); P.circle(37.8, 23.2, 1.3); T.around(39.0, 20.8, 1.5)
place(join(loft([R((-3.6, 0, .80), .95, col=MARB_L, shape=[1, .87]), R((-3.5, 0, .80), .98, col=MARB, shape=[1, .87]), R((2.6, 0, .72), .86, col=MARB_L, shape=[1, .87], zig=.16), R((2.8, 0, .72), .5)], 12, MARB, side=(0, 0, 1)), slab(2.4, .7, 2.4, -.4, MARB_L).rot(0, 12, 82).move(-4.8, .2, 0), shelf(.9, .26, (.4, -.5, 1.5), CORALS['peach'], 10, 4, (5, 5)), shelf(.6, .2, (1.2, -.6, 1.25), CORALS['peach'], 9, 6)), 16, (-3.2, 38.2)); P.box(-3.4, 38.2, 4.6, 1.0, 16)
AMM = (-27.8, -21.0); place(ammonite(4.3, ('#e6c9a4', '#c98a72', '#8f5a68'), 2.5).rot(-8, 0, 0), 52, AMM, 2.1); P.box(*AMM, 3.5, 1.0, 52); T.around(*AMM, 2.2)
CLAMS = [((30.6, -9.0), -76, 1.0), ((1.9, 40.2), 20, .62)]
for (x, y), t, s in CLAMS: P.circle(x, y, 2.3 * s); T.around(x, y, 2.3 * s); P.add(boulder((3.6 * s, 3.2 * s, 1.0 * s), 7, REEF_D, REEF, None, 16).move(x, y, T.z(x, y) - .1))

# ------------------------------------------------------------------ the balustrade at the back, and in the gap to the palace
def rail(a0, a1, seed, off=.75):
    """a piece of balustrade along the edge with three carved fans"""
    a, b = V(polar(a0, P.edge(a0) + off)), V(polar(a1, P.edge(a1) + off)); d = b - a; t = math.degrees(math.atan2(d.y, d.x)); c = (a + b) / 2; z = T.z(*(a + (b - a) * .5 - c.normalized() * .8)); l = d.length - .7
    P.add(join(box((l, .46, .24), (0, 0, 1.18), .05, col=MARB_L), box((l, .50, .26), (0, 0, .10), .05, col=MARB_D), *[fanplate(.92, (MARB, MARB_L), .20).move((i - 1) * l * .30, 0, .20) for i in range(3)]).rot(0, 0, t).move(c.x, c.y, z)); return a, b
def post(a, k, off=.75):
    x, y = polar(a, P.edge(a) + off); z = T.z(*polar(a, P.edge(a) - .2)); P.add(join(slab(.95, .95, .5, -.3, MARB_D, .06), slab(.78, .78, 1.2, .15, MARB, .06), slab(1.02, 1.02, .22, 1.32, MARB_L, .05), *( [loft([R((0, 0, 1.5), .22, col=MARB_L), R((0, 0, 1.62), .14), R((0, 0, 1.68), .30, col=PEARL), R((0, 0, 1.98), .42), R((0, 0, 2.28), .30), R((0, 0, 2.40), 0)], 8, PEARL, flat=True)] if k == 1 else [urn(int(a), 1.25, COR[int(a) % 5]).move(0, 0, 1.5)] if k == 2 else [])).rot(0, 0, -a).move(x, y, z))
S = list(range(152, 212, 7))
for i, a in enumerate(S): post(a, (1, 2, 0, 1, 2, 1, 2, 0, 1)[i])
for i, (a, b) in enumerate(zip(S, S[1:])): i in (2, 6) or rail(a, b, i)
for a, k in ((-24, 2), (-17, 1), (3, 1)): post(a, k)
rail(-24, -17, 5)

# ------------------------------------------------------------------ things that stand here
for n_, x, y, s, r in (('tree_table_a', -37.5, -13.5, .95, .5), ('tree_horn_a', 22.0, -33.2, .9, .55), ('tree_table_b', 34.6, -17.4, 1.2, .5), ('tree_fan_a', -8.0, -38.4, .8, .45), ('tree_horn_b', 8.6, -38.4, 1.0, .45), ('tubes_a', -22.4, -37.4, 1.1, 1.0), ('sway_kelp_b', -43.6, -4.4, .9, .8), ('sway_kelp_b', -40.6, 19.6, 1.1, .8), ('sway_kelp_b', 44.2, -11.8, 1.0, .8), ('sway_kelp_b', -33.0, -33.6, .8, .8), ('brain_a', 37.0, 35.8, 1.3, 1.2), ('brain_a', -37.6, -26.0, 1.2, 1.2), ('rose_a', 22.9, 38.4, .9, 1.2), ('reef_a', 38.4, -25.6, 1.0, 1.9), ('tree_fan_b', 25.4, 27.6, 1.1, .4)): P.stand(n_, x, y, s=s, solid=r)
for x, y, t in ((-13.2, 30.6, 20), (24.0, -8.0, -40), (-21.6, -12.6, 60), (17.0, 31.0, 0), (31.0, 14.6, -70)): P.stand('soft_eel', x, y, turn=t, s=q.uniform(.9, 1.15))
p0, p1 = V((*HOUSE, .1)) + m @ hook, V((27.0, 25.4, T.z(27.0, 25.4) + 8.6)); p0.z = 6.6; P.add(rope(p0, p1, 1.5, .035, '#f3ecdc', 9))                 # eight socks on the line: guess who lives here
for i in range(8): f = .13 + i * .095; c = p0.lerp(p1, f); P.stand('soft_hang_sock_' + 'ab'[i // 2 % 2], c.x, c.y, turn=-58 + 90 + q.uniform(-14, 14), z=c.z - 6 * f * (1 - f), s=1.25)
def pick(q, x, y, e):
    g = q.random(); lawn = any(one(inside, l, x, y) for l in LAWNS)
    return ('soft_anem_a' if g < .10 else 'soft_anem_b' if g < .18 else 'soft_fan' if g < .24 else 'grass_w' if g < .72 else 'grass_x') if lawn else 'soft_anem_a' if g < .12 else 'soft_anem_b' if g < .24 else 'reef_b' if g < .34 else 'soft_star' if g < .40 else 'soft_shell' if g < .47 else 'soft_fan' if g < .60 else 'grass_w' if g < .85 else 'grass_x'


AVOID = [strip(l, w + .5, 0, 1) for l, w in zip(WAYS, (5.6, 5.4, 4.2, 4.0))] + [circle(bx, by, 20.8, 30), circle(*FOUNT, 7.2, 16)]
P.scatter(330, lambda x, y, near: .75 if any(one(inside, l, x, y) for l in LAWNS) else near * .8 + max(0, n2(x, y, 9, 13) - .15) * .5, pick, AVOID)
P.data.update(boss=[bx, -by], entry=[-3, 38], bubbles=[[round(v, 2) for v in (p.x, p.z, -p.y)] + [n] for p, n in BUB], clams=[[x, round(T.z(x, y) + .75 * s, 2), -y, round(rad(t), 3), s] for (x, y), t, s in CLAMS])
P.add(T.build(), 'ground')
P.build(T, opts={'ground': dict(ao=.62, gain=1), 'skirt': dict(fade=lambda co: (smooth((-6 - co.z) / 30) * .80, (.13, .42, .56)), ao=.45)}); P.save('coral'); export('world_coral')

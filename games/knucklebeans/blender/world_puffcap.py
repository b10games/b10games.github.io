"""Region 1, Puffcap Glade: a clearing in the morning mist, giant mushrooms with houses in them, a fallen hollow trunk one can run through -> assets/world_puffcap.glb, js/world/puffcap.js"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_tangle import *
OUT = -22.5; P = Region(51, [(OUT, 0)], 46, dents=((262, 18, 2.5), (100, 20, 1.5)), lib=OWN); q = P.q; BOSS = V((2, 8)); bx, by = BOSS
G1, G2, G3, G4, EARTH, EARTH_D = '#57987f', '#6db08c', '#45826f', '#64a685', '#8f7a5e', '#5a463a'
ENTRY = V((-3, -38)); TC, TA = V((11.5, -21.5)), 55; TD, TS = V((sin(rad(TA)), cos(rad(TA)))), V((-cos(rad(TA)), sin(rad(TA))))          # the hollow trunk: middle, direction, to its left
BROOK = curve([(52, 21), (43, 17.5), (35, 10), (31, -1), (33.5, -13), (32, -24), (25.5, -33), (21.5, -43), (20, -57)], 1.6); BX, BY = np.array([p.x for p in BROOK]), np.array([p.y for p in BROOK])
def brook(x, y): d = np.hypot(BX - x, BY - y); i = int(d.argmin()); return d[i], i / (len(BROOK) - 1)


def height(x, y):
    h = .8 * n2(x, y, 25, 2) + 1.3 * bump(x, y, -34, -24, 20) + 1.0 * bump(x, y, -36, 22, 18) + .8 * bump(x, y, 26, 34, 16)
    d, t = brook(x, y); w = flat(d, 2.6, 12); h = h * (1 - w) + (.35 - .55 * t) * w; u = V((x, y)) - TC; w = flat(abs(u.dot(TS)), 6, 11) * flat(abs(u.dot(TD)), 10, 16); h = h * (1 - w) + .05 * w
    w = flat(math.hypot(x - bx, y - by), 18, 28); return P.level(x, y, h * (1 - w) + .1 * w)


OPEN = [(-33, -11.5), (9, 29), (140, 224)]          # where the land is open: the gate, the view of the world tree, the way in
def wall(a): a = (a + 180) % 360 - 180; return not any(g0 < b < g1 for g0, g1 in OPEN for b in (a, a + 360))
RIM = open_rim(P, wall); T = P.T = Terrain(RIM, height, G1, .12, 4.6, 5)
for pts, c in ((((-36, -14), (-24, -22), (-20, -36), (-34, -38)), G3), (((18, -30), (30, -36), (22, -46), (10, -42)), G3), (((-38, 8), (-26, 14), (-24, 30), (-38, 32)), G2), (((8, 32), (22, 28), (32, 36), (14, 45)), G3), (((-14, -20), (-22, -12), (-30, -6), (-20, -28)), G2), (((36, -10), (44, -6), (44, -24), (37, -22)), G2)): T.layer(jag(curve(pts, 2.8, True), .7, int(pts[0][0]) + 60), c, .12)
WAYS = [curve(p, 1.9) for p in ([(-3, -53), (-3.4, -40), (-7.5, -29), (-7, -19), (-3.5, -9.5)], [(-3.5, 25.5), (-9, 33), polar(OUT, 42), polar(OUT, 52)], [(-15.5, 2), (-21, -5), (-25, -9)])]
for l, w, s in zip(WAYS, (4.4, 4.6, 2.6), (3, 5, 9)): T.layer(strip(l, w, .42, s), EARTH, .02, .24, EARTH_D)
T.layer(strip(BROOK, lambda t: 5.0 + .8 * sin(t * 19), .3, 21), '#3f9a8c', -.46, 1.15, '#8a7a5a')
patches(T, RIM, 46, ((G2, '#82bd99'), (G3, '#396f60'), ('#4e8d78', '#64a486')), 5, lambda x, y, r: math.hypot(x - bx, y - by) > 20 + r and brook(x, y)[0] > 4 + r and off_ways(WAYS, 2.4)(x, y, r) and (V((x, y)) - TC).length > 10 + r)
# the floor of the arena: the gills of a giant hat
T.layer(jag(circle(bx, by, 18.9, 44, 0, .2), .5, 3), G3, .12); T.layer(jag(circle(bx, by, 17.5, 44, .5), .5, 5), G4, .12)
for i in range(18):
    a = i * 20 + 5; T.layer([V(polar(a + k, r, bx, by)) for k, r in ((-3.6, 5.0), (-4.6, 15.2), (0, 16.5), (4.6, 15.2), (3.6, 5.0))], '#55967d' if i % 2 else '#7cbd97', None)
    T.layer([V(polar(a + 10 + k, r, bx, by)) for k, r in ((-1.0, 9.6), (-2.2, 15.8), (0, 16.4), (2.2, 15.8), (1.0, 9.6))], '#4a8b74', None)
T.layer(jag(circle(bx, by, 4.3, 18), .5, 8), '#4f9079', .12); T.layer(jag(circle(bx, by, 2.6, 12), .4, 9), '#93cda0', .12)
r = random.Random(8)
for l, w in zip(WAYS, (1.15, 1.15, 0)):            # flat stones in the way
    for i, p in enumerate(l[1:-1]):
        if not w or not one(inside, RIM, *p): continue
        d = (l[min(len(l) - 1, i + 2)] - l[i]).normalized(); s = V((-d.y, d.x)) * w * (1 if i % 2 else -1) * r.uniform(.5, .9); c = p + s; k = r.uniform(.72, 1.05); T.layer([V((c.x + sin(2 * pi * j / 7 + i) * k * r.uniform(.84, 1.12), c.y + cos(2 * pi * j / 7 + i) * k * r.uniform(.78, 1.05))) for j in range(7)], ('#93a99c', '#869c90', '#a3b5a2')[i % 3], .10, .12, '#566b63')

# ------------------------------------------------------------------ the edge: roots as high as houses, woven into each other
def free(x, y, r): return all((V((x, y)) - P.dir[OUT] * 47.2 - V((P.dir[OUT].y, -P.dir[OUT].x)) * s * 5.6).length > r + 3 for s in (-1, 1))
def weave(a, w, h, r, seed, side=1):
    """one root: out of the mist, over the edge, back into the ground"""
    Q = random.Random(seed); A = lambda k: a + side * w * k; E = P.edge(a); pts = [(*polar(A(-.62), E + 11), -7), (*polar(A(-.45), E + 7.2), h * .30), (*polar(A(-.15), E + 4.2 + Q.uniform(-.5, 1)), h * .95), (*polar(A(.18), E + 2.6 + r), h * .85), (*polar(A(.44), P.edge(A(.44)) + 1.5 + r), h * .30), (*polar(A(.60), P.edge(A(.60)) + 1.4 + r), -1.6)]
    if all(free(p[0], p[1], r) for p in pts[2:]): l = arc(pts, 3.0); P.add(root(l, [r * (1.12 - .42 * i / len(l)) for i in range(len(l))], seed, n=7))


a = -170
while a < 190:
    if not wall(a): a += 2; continue
    g = min(abs((a - e + 180) % 360 - 180) for g_ in OPEN for e in g_); low = g < 9; h = q.uniform(2.2, 3.6) if low else q.uniform(4.4, 8.6); w = q.uniform(15, 21) * (.7 if low else 1); weave(a, w, h, q.uniform(.75, 1.05) if low else q.uniform(1.0, 1.75), int(a * 7) + 3000, 1 if q.random() < .5 else -1)
    if q.random() < .5: weave(a + q.uniform(-3, 3), w * q.uniform(.45, .65), h * q.uniform(.40, .62), q.uniform(.45, .75), int(a * 5) + 700, 1 if q.random() < .5 else -1)
    if q.random() < .55 and not low: x, y = polar(a + q.uniform(-4, 4), P.edge(a) + 5.6); free(x, y, 4) and P.add(crown((q.uniform(6, 9), q.uniform(5, 7), q.uniform(3.4, 5.6)), int(a) + 500, (x, y, .9), (FERN, '#5bb48c', FERN_D), 20))
    a += q.uniform(6.5, 9.5)
MIST = (('#6fae98', '#8ecbab', '#4f8f80'), ('#7fb8a4', '#a0d4b6', '#629c8c'), ('#92c4b2', '#b2dcc4', '#78ac9c'))
def mist_tree(x, y, r_, z, seed, k):
    """a grey-green trunk whose boughs carry clouds of leaves"""
    c = (('#7d9a8a', '#93b09c', '#637f74'), ('#8ba89a', '#a0baa8', '#738f84'), ('#9fb8aa', '#b2c8b6', '#8aa498'))[k]; Q = random.Random(seed); l = (Q.uniform(-5, 5), Q.uniform(-5, 5)); P.add(trunk(x, y, r_, -30, z, seed, c, None, 9, 50, l, 0, rows=4, taper=.55), 'skirt')
    for i in range(3 - k): b = rad(i * 100 + seed * 47); z1 = z * Q.uniform(.42, .85); L = Q.uniform(9, 15); t = (z1 + 30) / (z + 30); o = V((x + l[0] * t, y + l[1] * t, z1)); e = o + V((sin(b) * L, cos(b) * L, L * .42)); P.add(root([o, o.lerp(e, .5) + V((0, 0, L * .12)), e], [r_ * .38, r_ * .25, r_ * .12], seed + i, c, None, 5), 'skirt'); P.add(mound(Q.uniform(6.5, 9), Q.uniform(6, 8), seed * 3 + i, MIST[k], 8, 1, e - V((0, 0, 2.5))), 'skirt')
    P.add(mound(Q.uniform(11, 14), Q.uniform(10, 13), seed * 5, MIST[k], 10, 1, (x + l[0], y + l[1], z - 7)), 'skirt')


FOG = {'a': ('#f4dcc4', '#e6a08c', '#cf8078', '#f0dcc8', '#d8b8a4'), 'b': ('#f2e2c4', '#e8bf84', '#d09c68', '#f0dcc4', '#d8bc9c'), 'c': ('#ece0ea', '#bfaed4', '#9c8cb8', '#e6dcea', '#c4b4cc'), 'd': ('#e2f0dc', '#8fcab4', '#6fae9c', '#dcf0e0', '#a8ccb8')}
def giant(x, y, h, cr, seed, k, more=1):
    """a mushroom far behind, higher than any tree"""
    Q = random.Random(seed); c = [mix(v, '#c4e6d6', .10 + .10 * more) for v in FOG[k]]; st = [mix(v, '#c4e6d6', .22) for v in ('#f0e2cc', '#cdbda4', '#6f9f8c')]; b = (Q.uniform(-.08, .08) * h, Q.uniform(-.08, .08) * h); f = (DOME, BELL, FLAT)[seed % 3]; ch = cr * (.72, 1.0, .5)[seed % 3]
    P.add(stem(h + ch * .1 + 24, cr * .20, st, seed, 9, b, 1.5).move(x, y, -24), 'skirt'); P.add(cap(cr, ch, c, 13, seed, f, (Q.uniform(-6, 6), Q.uniform(-6, 6)), hole=.2, wave=.10).move(x + b[0], y + b[1], h), 'skirt')
    for i in range(more): z = h * (.72 - .22 * i); P.add(cap(cr * (.62 - .12 * i), ch * .5, c, 11, seed * 3 + i, f, (Q.uniform(-7, 7), Q.uniform(-7, 7)), hole=.3).move(x + b[0] * .7, y + b[1] * .7, z), 'skirt')


for a, d, h, cr, k, m in ((-96, 66, 25, 11.5, 'a', 2), (-66, 74, 34, 13, 'c', 2), (-118, 80, 30, 12, 'b', 1), (-50, 62, 19, 8, 'b', 1), (63, 66, 24, 10.5, 'a', 2), (72, 92, 40, 14, 'd', 2), (78, 63, 22, 10, 'b', 1), (100, 78, 33, 13, 'c', 2), (122, 66, 24, 10, 'a', 1), (-134, 70, 17, 8, 'd', 1), (-80, 98, 44, 15, 'd', 1), (88, 100, 44, 15, 'a', 1)): giant(*polar(a, d), h, cr, int(a) + 200, k, m)
for i, (a, d, r_, z, k) in enumerate(((-82, 60, 3.4, 50, 0), (-107, 73, 4.2, 58, 1), (-44, 82, 3.6, 56, 1), (-126, 92, 4.4, 60, 2), (-58, 96, 4.4, 62, 2), (68, 72, 4.0, 58, 1), (90, 66, 3.6, 52, 0), (112, 88, 4.6, 62, 2), (132, 78, 3.4, 52, 1), (228, 82, 3.4, 52, 1), (56, 98, 4.0, 58, 2), (-34, 106, 3.8, 58, 2))): mist_tree(*polar(a, d), r_, z, i + 60, k)
for i in range(44):                 # low woods that close the view between them
    a = q.uniform(34, 138) if i % 2 else q.uniform(-138, -38); k = i % 3; d = (57, 68, 82)[k] + q.uniform(-3, 5); w = q.uniform(7, 10) + k * 2.5; P.add(mound(w, w * q.uniform(.75, 1.15) + k * 2, i + 300, MIST[k], 9, 1, (*polar(a, d), q.uniform(-4, -1) + k), (q.uniform(-5, 5), q.uniform(-5, 5)), foot=False), 'skirt')
P.add(skirt(RIM, T.z, [(-.42, .45, .1, .30, '#4f9a78'), (-.62, -.05, .2, .22, '#2f6f5c'), (-1.7, .22, .35, .30, '#7d6249'), (-2.0, -.12, .3, .12, '#4b3a34'), (-3.5, .35, .7, .45, '#94775a'), (-3.9, -.15, .6, .2, '#4b3a34'), (-7.2, .55, 1.1, .55, '#75604f'), (-7.7, -.2, .8, .3, '#43383a'), (-14, .8, 1.6, .7, '#5d6a62'), (-24, 1.4, 2.6, .9, '#557a70'), (-42, 2.4, 4, 1.4, '#5f8f84')], 6), 'skirt')
def low(i, n): return q.uniform(126, 238) if i < n else q.uniform(-34, 20)
for i in range(40):                 # roots that hang out of the earth
    a = low(i, 32); E = P.edge(a) + 2.2; l = q.uniform(2.5, 11); z = -q.uniform(.6, 2.4); w_ = q.uniform(.6, 1.05); k = q.uniform(-1, 1); L_ = arc([(*polar(a, E - 1.4), z + .3), (*polar(a + k * .4, E + .15), z + .1), (*polar(a + k * 1.6, E + .55), z - l * .30), (*polar(a + k * .8, E + .30), z - l * .65), (*polar(a + k * 2.6, E + .5), z - l)], 1.5); P.add(tube(L_, [.30 * w_ * (1 - .85 * t / len(L_)) for t in range(len(L_))], 5, BRK_L if i % 3 else BRK), 'skirt')
for i in range(26): a = low(i, 21); E = P.edge(a) + 2.1; z = -q.uniform(1.2, 6); P.add(boulder((q.uniform(.7, 1.9), q.uniform(.6, 1.2), q.uniform(.5, 1.3)), i + 160, ('#8a9a90', '#9aa294', '#76877f')[i % 3], None, '#566b63', 14).rot(q.uniform(-20, 20), 0, -a).move(*polar(a, E), z), 'skirt')
for i in range(18): a = low(i, 14); E = P.edge(a) + 2.15; z = -q.uniform(1.0, 5.5); [P.add(shelf(q.uniform(.5, .95) * (1 - .2 * k), .3, ('teal', 'amber', 'teal', 'peach')[i % 4], i * 3 + k, 9).rot(0, 0, 180 - a).move(*polar(a + k * 1.1, E), z + k * .75), 'skirt') for k in range(2)]
for i in range(16): a = low(i, 13); E = P.edge(a) + 2.0; l = q.uniform(1.6, 4.5); P.add(vine([(*polar(a, E - .7), .25), (*polar(a + .5, E + .4), -.1), (*polar(a + .9, E + .55), -l * .5), (*polar(a + .5, E + .4), -l)], .06, i + 400, (FERN, FERN_L), 6 + int(l), .42), 'skirt')

# ------------------------------------------------------------------ the fallen trunk
def hollow():
    """lies along Y, its root plate at -Y; 6 m wide inside, open at both ends"""
    n, L, Ri, Ro, zc = 16, 8.6, 3.62, 4.5, 2.05; q_ = random.Random(4); S = [(1.06 if i % 2 else .95) + q_.uniform(-.03, .03) for i in range(n)]; bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); ID = {k: kb._paint_id(c) for k, c in dict(o=BRK, l=BRK_L, d=BRK_D, i='#6e4f3e', j='#5e4236', e='#d9bd92', f='#b8966c', m=MO, n=MO_L).items()}
    ys = [-L, -L * .62, -L * .2, L * .25, L * .66, L]; O, I = [], []
    for k, y in enumerate(ys):
        ro, ri = [], []
        for i in range(n):
            a = 2 * pi * (i + .5) / n + k * .05; f = (1.22 if k == 0 else 1.05 if k == 1 else 1) * S[i]; dy = (q_.uniform(.3, 2.6) if i % 2 else -q_.uniform(0, .8)) if k == 5 else 0; ro.append(bm.verts.new((cos(a) * Ro * f, y + dy, zc + sin(a) * Ro * f + .12 * k))); ri.append(bm.verts.new((cos(a) * Ri * (1.04 if k == 0 else 1), y + dy * .85, zc + sin(a) * Ri + .12 * k)))
        O.append(ro); I.append(ri)
    def quad(a, b, c, d, w): f = bm.faces.new((a, b, c, d)); f[lay] = ID[w]
    HOLE = {(1, 3), (2, 5), (3, 4)}
    for k in range(5):
        for i in range(n):
            j = (i + 1) % n; t = q_.random()
            if (k, i) in HOLE:
                for b, a in ((O[k][i], O[k][j]), (O[k][j], O[k + 1][j]), (O[k + 1][j], O[k + 1][i]), (O[k + 1][i], O[k][i])): m = {**{v: w for u, w_ in zip(O, I) for v, w in zip(u, w_)}}; quad(a, b, m[b], m[a], 'f')
                continue
            quad(O[k + 1][i], O[k + 1][j], O[k][j], O[k][i], 'o' if t < .5 else 'l' if t < .74 else 'd'); quad(I[k][i], I[k][j], I[k + 1][j], I[k + 1][i], 'i' if t < .6 else 'j')
    for i in range(n): j = (i + 1) % n; quad(O[0][i], O[0][j], I[0][j], I[0][i], 'e' if i % 2 else 'f'); quad(I[5][i], I[5][j], O[5][j], O[5][i], 'e')
    bm.normal_update(); p = Part(bm, None)
    for f in bm.faces:
        c, m = f.calc_center_median(), f.normal
        if m.z > .55 and math.hypot(c.x, c.z - zc) > Ro * .9: f[lay] = ID['n' if m.z > .93 else 'm']
    A = [p]
    for i in range(13):       # the root plate: a star around the opening
        a = i * 360 / 13 + q_.uniform(-7, 7); d = V((cos(rad(a)), 0, sin(rad(a)))); s = V((-d.z, 0, d.x)) * q_.uniform(-1, 1); o = V((0, -L + .9, zc)); l = q_.uniform(3.2, 5.6) * (1 if d.z > -.2 else .55)
        if d.z < -.62: continue
        A.append(root([o + d * Ro * .92 + V((0, .9, 0)), o + d * Ro * 1.28, o + d * (Ro * 1.28 + l * .45) + V((0, -.9, 0)) + s * .5, o + d * (Ro * 1.25 + l * .85) + V((0, -2.2, 0)) + s * 1.3, o + d * (Ro * 1.15 + l) + V((0, -3.6, .3)) + s * 1.7], [1.05, .92, .62, .36, .06], i + 20, BARK1, MOSS1, 6))
        if i % 2: u = o + d * (Ro * 1.28 + l * .4) + V((0, -.7, 0)) + s * .4; A.append(root([u, u + d * 1.1 + V((0, -.6, 0)) - s * .8, u + d * 1.5 + V((0, -1.7, 0)) - s * 1.5], [.36, .24, .05], i + 50, BARK1, MOSS1, 5))
    for a, y, s, k in ((158, -5.2, 1.5, 'amber'), (150, -3.0, 1.25, 'amber'), (166, -1.2, 1.4, 'peach'), (149, .9, 1.2, 'amber'), (160, 3.2, 1.35, 'peach'), (146, 5.0, 1.0, 'amber'), (30, -3.6, 1.3, 'peach'), (22, -.8, 1.5, 'amber'), (34, 2.0, 1.1, 'peach'), (20, 4.4, 1.3, 'amber')):       # steps of mushrooms on both sides
        d = V((cos(rad(a)), 0, sin(rad(a)))); A.append(shelf(s, s * .42, k, int(y * 10) + 70, 12).rot(0, 0, 90 if d.x > 0 else -90).move(d.x * Ro * .98, y, zc + d.z * Ro))
    A += [bunch(((0, 0, 1.5, .2, .8, .62, 'coral', DOME, .06), (.8, .3, .9, .13, .5, .4, 'coral', DOME, .1), (-.6, -.5, .7, .12, .42, .32, 'peach', DOME, .1))).move(-.9, 1.4, zc + Ro + .3), curl(3.0, .14, seed=2, leaves=7).move(1.0, -3.4, zc + Ro - .1), fern('c').scale(.7).move(.4, 4.6, zc + Ro + .5), fern('c').scale(.6).move(-1.2, -5.6, zc + Ro + .3)]
    for x, y, l in ((-2.1, -8.9, 2.6), (.6, -9.1, 1.7), (2.4, -8.8, 3.0), (-1.2, 8.6, 1.9), (1.8, 8.4, 2.3)): z = zc + math.sqrt(max(.1, (Ri + .35) ** 2 - x * x)); A.append(vine([(x, y, z), (x + .15, y - .1, z - l * .5), (x, y, z - l)], .05, int(l * 10), (FERN, FERN_L), 6, .34))
    A += [join(*[cap(.34 - .05 * i, .3, CAPS['teal'], 7, i + 3, FLAT).move(0, i * .55, .1 * i) for i in range(3)]).rot(0, 90 - s * 14, 0).move(s * -(Ri - .16) * .98, y, 2.0 + z) for s, y, z in ((1, -3, .2), (1, 2.6, .9), (-1, .2, .5), (-1, 5, .1))]
    return join(*A)


def place(p, turn, at, z=None): return P.add(p.rot(0, 0, turn).move(at[0], at[1], T.z(at[0], at[1]) if z is None else z))
place(hollow(), -TA, TC, .05)
for s in (-1, 1): c = TC + TS * s * 4.05 + TD * .1; P.box(c.x, c.y, .62, 8.7, -TA); e = TC - TD * 9.0 + TS * s * 5.6; P.circle(e.x, e.y, 1.5); T.around(e.x, e.y, 1.5, 8)
for i in range(9): e = TC + TS * (4.7 if i % 2 else -4.7) + TD * (i * 2 - 8); T.around(e.x, e.y, .3, 5)

# ------------------------------------------------------------------ houses
def dormer(s=1.0, c=COR_D): return join(box((1.5, 2.6, 1.5), (0, 1.1, .1), .1, col=CRM), window(.48).move(0, -.24, .12), *[box((1.35, 3.0, .16), (0, 0, 0), .04, col=c).rot(0, g * 40, 0).move(g * .52, 1.0, 1.12) for g in (-1, 1)]).scale(s)
def chimney(h=2.2): return join(loft([R((0, 0, -1.2), .48, col=GRY_D, sq=3), R((.05, 0, 0), .44, col=GRY, sq=3), R((-.10, .05, h * .55), .38, sq=3, turn=8), R((.10, 0, h), .36, sq=3, turn=14), R((.10, 0, h + .02), .50, col=GRY_L, sq=3, turn=14), R((.10, 0, h + .24), .48, sq=3, turn=14)], 6, GRY, flat=True), cap(.62, .5, CAPS['peach'], 8, 3).move(.10, 0, h + .62), *[box((.07, .07, .5), (.10 + x, y, h + .42), .01, col=BRK_D) for x, y in ((-.28, .1), (.28, .1), (0, -.3))])
def cottage():
    """wide and cosy, with a small one that leans on it"""
    b = (.5, .2); A = [shroom(4.3, 2.05, 5.0, 3.7, 'coral', 12, DOME, 14, b, (-3, 4), foot=1.28, sc=(CRM, '#ead2ac', BRK), hb=(.5, .3)), frill(1.75, 1.5, 1.0, CRM_D, 12, 4).move(.4, .16, 3.85)]
    A += [on(door(), 2.5, .30, 0, -7), on(steps(), 2.75, .12, 0), on(window(.62), 2.08, 2.05, 62, -8), on(window(.55, 20), 2.10, 2.35, -58, -8), on(window(.6), 2.08, 2.1, 150, -8), on(porch(), 2.15, 2.75, 28), on(cap(1.25, .55, CAPS['peach'], 10, 8, FLAT, (9, 0)).cut((0, .5, 0), (0, 1, 0), keep='neg'), 2.4, 2.72, 0)]
    A += [on(dormer(1.05), 3.75, 5.45, 12, 0, b), on(dormer(.85), 3.55, 5.7, -64, 0, b), chimney(2.3).move(-1.3, 1.1, 7.0)]
    A += [shroom(2.5, 1.12, 2.5, 1.7, 'peach', 15, DOME, 11, (.3, -.1), (5, 8), foot=1.25, sc=(CRM, '#ead2ac', BRK)).move(4.1, 1.2, 0), on(window(.46), 1.16, 1.35, 20, -7, (4.1, 1.2)), on(window(.4), 1.18, 1.4, 100, -7, (4.1, 1.2))]; return join(*A)


def tower():
    """tall and thin: stairs wind up to a balcony, four hats one above the other"""
    b = (-1.3, .5); H = 9.6; at = lambda z: (b[0] * min(1, z / H) ** 1.1, b[1] * min(1, z / H) ** 1.1); A = [shroom(H, 1.75, 4.3, 3.9, 'amber', 22, BELL, 14, b, (3, -4), foot=1.45, sc=(CRM, '#ead2ac', BRK), hb=(-.5, .2)), cap(3.3, 1.5, CAPS['amber'], 13, 26, FLAT, (-4, 3), hole=.45).move(*at(5.0), 5.2), cap(2.3, 1.2, CAPS['peach'], 11, 28, DOME, (5, -4), hole=.55).move(*at(7.4), 7.5)]
    for i in range(12): a = -28 + i * 27; z = .35 + i * .37; A.append(on(box((.62, 1.25, .16), (0, 0, 0), .04, jit=.03, seed=i, col=(BRK_L, BRK)[i % 2]), 2.25 - z * .06, z, a, 0, at(z)))
    z = 4.75; A += [loft([R((*at(z), z - .3), 1.7), R((*at(z), z), 2.85, col=BRK_L), R((*at(z), z + .18), 2.85), R((*at(z), z + .2), 1.4)], 12, BRK_D, flat=True), rail(2.7, z + .15, 20, 325, 12).move(*at(z), 0)]
    A += [on(door(1.1, 1.9, '#c96a5a'), 2.25, .25, 0, -8), on(steps(2, 1.7), 2.5, .02, 0), on(door(.95, 1.65), 1.28, z + .16, -12, -2, at(z)), on(window(.42), 1.72, 2.6, 55, -8, at(2)), on(window(.42), 1.66, 3.3, -74, -8, at(3)), on(window(.40), 1.42, 6.75, 30, -3, at(6.7)), on(window(.40), 1.42, 6.9, -80, -3, at(6.7)), on(window(.36), 1.38, 8.9, 0, -3, at(8.8)), on(porch(), 1.4, z + 2.4, 26, 0, at(z))]
    A += [on(dormer(.85, AMB_D), 2.95, H + 1.35, 8, 0, b), on(dormer(.7, AMB_D), 2.75, H + 1.55, 100, 0, b), chimney(1.7).move(b[0] + 1.5, b[1] + .8, H + 2.1)]; return join(*A)


HOUSES = [(cottage, (-29.5, -11), 40, ((0, 0, 2.7), (4.1, 1.2, 1.5)), 1.28), (tower, (40, -3.5), -78, ((0, 0, 2.6),), 1.22)]
SMOKE = []
for (fn, at, turn, S, s), top in zip(HOUSES, ((-1.2, 1.1, 10.4), (.3, 1.3, 14.6))):
    place(fn().scale(s), turn, at); m = Matrix.Rotation(rad(turn), 3, 'Z'); p = m @ V(top) * s; SMOKE.append([round(v, 1) for v in (at[0] + p.x, p.z + T.z(*at), -at[1] - p.y)])
    for x, y, r in S: p = m @ V((x * s, y * s, 0)); P.circle(at[0] + p.x, at[1] + p.y, r * s); T.around(at[0] + p.x, at[1] + p.y, r * s, 12, 1.1)
# the wild ones at the edge, as tall as towers
for x, y, k in ((26.5, 34.5, dict(h=11.5, r=1.35, cr=5.2, ch=4.0, kind='coral', seed=31, bend=(.9, -.6), tilt=(4, 5), collar=.80, more=((7.0, 2.9, 1.5, 'peach', FLAT), (4.0, 2.1, 1.1, 'coral', FLAT)))), (34.5, 28, dict(h=7.4, r=1.0, cr=3.7, ch=2.9, kind='peach', seed=33, bend=(.8, .3), tilt=(-5, 7), collar=.75, more=((4.4, 1.9, 1.0, 'peach', FLAT),))), (20, 41, dict(h=6.2, r=.9, cr=3.0, ch=3.2, kind='amber', seed=35, form=BELL, bend=(-.5, .2), tilt=(3, -5), more=((3.6, 1.9, 1.1, 'amber', BELL),))),
                 (-30, 36.5, dict(h=10.2, r=1.25, cr=4.6, ch=4.6, kind='amber', seed=37, form=BELL, bend=(-.6, -.4), tilt=(-3, -4), more=((6.7, 3.2, 1.8, 'amber', BELL), (3.7, 2.2, 1.2, 'peach', BELL)))), (-39.5, 25, dict(h=12.6, r=1.55, cr=5.8, ch=3.4, kind='cream', seed=39, form=FLAT, n=14, bend=(1.2, -.6), tilt=(5, -4), collar=.82, more=((8.2, 3.0, 1.5, 'peach', FLAT), (4.8, 2.3, 1.2, 'cream', FLAT)))), (-41, 8, dict(h=8.0, r=1.1, cr=4.2, ch=3.4, kind='coral', seed=41, bend=(.7, .5), tilt=(-4, 6), collar=.76, more=((4.6, 2.2, 1.1, 'peach', DOME),))), (41, 28.5, dict(h=5.0, r=.7, cr=2.6, ch=1.8, kind='coral', seed=43, bend=(.3, .2), tilt=(4, 6), collar=.7))):
    place(shroom(**{'n': 12, **k}).scale(1.36), 0, (x, y)); P.circle(x, y, k['r'] * 1.95); T.around(x, y, k['r'] * 1.95, 10, 1.1)

# ------------------------------------------------------------------ the gate: two crooked trunks with a shining hat
def gate(s): return join(root([(0, 0, -1.2), (.05, 0, .6), (-.35, .1, 2.8), (.15, -.05, 5.0), (.55, 0, 6.8)], [1.75, 1.35, 1.0, .92, .80], 80 + s, n=9), *[root([(0, 0, .9), (sin(a) * 1.7, cos(a) * 1.7, .35), (sin(a) * 2.6, cos(a) * 2.6, -.5)], [.6, .42, .12], int(a * 7) + 9, n=5) for a in (.4, 1.9, 3.3, 4.9)], cap(2.1, 1.9, CAPS['teal'], 12, 7 + s, DOME, (0, 5)).move(.6, 0, 6.6), cap(1.05, .8, CAPS['teal'], 9, 9 + s, FLAT, (6, -4), hole=.6).move(-.2, .05, 4.0), shelf(.8, .34, 'peach', 5, 10).move(-.1, -1.05, 2.4), vine([(.3, -.9, 6.0), (.1, -1.15, 4.4), (-.5, -1.1, 2.9)], .06, 5, (FERN, FERN_L), 9, .36))
P.gate(OUT, gate)

# ------------------------------------------------------------------ water
inner = [p for p in BROOK if one(inside, RIM, p.x, p.y)]; WAT = [C(c, 'satin') for c in ('#3bb5a4', '#55c9b4', '#2f9f98')]; k0 = BROOK.index(inner[0]); line = BROOK[max(0, k0 - 1):k0] + inner; line.append(line[-1] + (line[-1] - line[-2]) * .9)
P.add(ribbon(line, 3.0, lambda x, y: height(x, y) - .20, WAT, 4), 'water'); e = line[-1]; d = line[-1] - line[-2]; P.add(fall(e.x, e.y, height(e.x, e.y) - .22, -24, 5.0, math.degrees(math.atan2(d.y, d.x)) + 90, .7, [C(c, 'satin') for c in ('#55c9b4', '#8fe6d2', '#3bb5a4')], 9, 9), 'water')
sx, sy = inner[0]; sz = height(sx, sy) - .22; a = math.degrees(math.atan2(sx, sy)); u = V(polar(a, 1)); v = V((u.y, -u.x))              # the spring: a hollow branch pours it out
P.add(fall(sx + u.x * 1.2, sy + u.y * 1.2, sz + 6.0, sz, 2.6, math.degrees(math.atan2(-u.y, -u.x)) + 90, .9, [C(c, 'satin') for c in ('#55c9b4', '#8fe6d2', '#3bb5a4')], 8), 'water')
P.add(root([(sx + u.x * 14, sy + u.y * 14, sz + 10), (sx + u.x * 7, sy + u.y * 7, sz + 7.4), (sx + u.x * 2.6, sy + u.y * 2.6, sz + 5.8), (sx + u.x * .7, sy + u.y * .7, sz + 5.4)], [2.3, 2.1, 1.8, 1.9], 77, n=9)); P.add(loft([R((sx + u.x * .75, sy + u.y * .75, sz + 5.4), 1.62), R((sx + u.x * .5, sy + u.y * .5, sz + 5.4), 1.55)], 9, '#4a3430', side=(v.x, v.y, 0)))
for i in range(9): x, y = sx + q.uniform(-1, 1) * 3 * v.x + q.uniform(-1.4, 1.2) * u.x, sy + q.uniform(-1, 1) * 3 * v.y + q.uniform(-1.4, 1.2) * u.y; P.add(boulder((q.uniform(.9, 1.8), q.uniform(.8, 1.4), q.uniform(.6, 1.1)), i + 60, GRY, MO, GRY_D, 14).rot(0, 0, i * 50).move(x, y, sz - .05))
for cx, cy, t in ((30.9, 3.2, 84), (33.2, -18.5, 96)):                       # flat stones across the brook
    for i in range(5): x, y = cx + (i - 2) * 1.15 * sin(rad(t)), cy + (i - 2) * 1.15 * cos(rad(t)) + (.3 if i % 2 else -.3); P.add(chunk((1.35, 1.2, .9), 14, i + int(cx), GRY_L, boxy=.6).cut((0, 0, .20), (0, .05, 1), keep='neg').paint_top('#c2cdb8', .8).rot(0, 0, i * 70).move(x, y, height(x, y) - .14), 'floor_stones')

# ------------------------------------------------------------------ things that stand in the glade
for n_, x, y, s, r in (('tree_puff_a', -14.5, -26, 1.15, .78), ('tree_puff_b', 28, 20.5, 1.1, .8), ('tree_puff_c', -23.5, 11, 1.2, .62), ('tree_puff_a', -20, 27.5, 1.0, .78), ('tree_puff_b', -36, -26, 1.15, .8), ('tree_puff_c', 13, 33.5, 1.15, .62), ('tree_puff_c', 41, -20, 1.2, .62), ('tree_puff_a', 8.5, -40, 1.05, .78), ('mossy_a', -26, -28.5, 1.15, 1.45), ('mossy_c', -21.5, -40, 1.1, 1.15), ('mossy_a', 23.5, -4, 1.0, 1.45), ('log_b', -36.5, -3.2, 1.2, .75), ('mossy_c', 40.5, 8.5, 1.15, 1.15), ('log_a', -29, 3.5, 1.2, 1.1), ('tree_curl_a', -40.5, -13, 1.15, .4), ('tree_curl_a', 25, -28.5, 1.0, .4), ('tree_curl_a', 3.5, 41, 1.1, .4), ('tree_curl_a', 14.5, -38.5, .9, .4), ('mossy_a', 20.5, 24.5, 1.0, 1.45), ('tree_curl_b', -12.5, -36.5, 1.15, .3), ('tree_curl_b', 36.5, -31.5, 1.2, .3), ('tree_curl_a', -31.5, 17, .95, .4)): P.stand(n_, x, y, s=s, solid=r)
for a in range(0, 360, 9):          # a fairy ring around the arena
    if min(abs((a - b + 180) % 360 - 180) for b in (190, 338)) > 10: x, y = polar(a + q.uniform(-2, 2), q.uniform(20.6, 21.5), bx, by); P.stand('soft_ring' if a % 18 else 'mush_a', x, y, s=q.uniform(.8, 1.3) * (1 if a % 18 else .62))
for i in range(46):                 # high ferns and leaves at the feet of the roots
    a = q.uniform(0, 360)
    if wall(a) or q.random() < .25: x, y = polar(a, P.edge(a) + q.uniform(-.6, 1.4)); free(x, y, .5) and brook(x, y)[0] > 3.5 and P.stand(('tree_fern_c', 'bush_broad_c', 'tree_fern_c', 'tree_curl_b', 'mush_c', 'mush_b')[i % 6], x, y, s=q.uniform(.85, 1.3))
def pick(q, x, y, e):
    g = q.random(); b = brook(x, y)[0] < 4.6
    return 'soft_broad_a' if g < (.30 if b else .10) else 'soft_fern_a' if g < .30 else 'soft_fern_b' if g < .40 else ('mush_a', 'mush_b', 'mush_c')[int(g * 1000) % 3] if g < .455 else 'flower_t' if g < .52 else 'flower_u' if g < .57 else 'flower_v' if g < .62 else 'soft_curl' if g < .66 else 'mossy_b' if g < .69 else 'soft_clover_a' if g < .76 else 'grass_t' if g < .90 else 'grass_u'


keep = [l['poly'] for l in T.L[1:] if l['col'] in (EARTH, '#3f9a8c')]; W = lambda x, y, near: 0 if math.hypot(x - bx, y - by) < 21.5 else near * .66 + max(0, n2(x, y, 9, 13) - .12) * 1.1 + max(0, 1 - (brook(x, y)[0] - 2.8) / 2) * .55
P.scatter(640, W, pick, keep, .4, 14000); P.scatter(70, lambda x, y, near: max(0, n2(x, y, 7, 31) - .1) * 1.4 * (math.hypot(x - bx, y - by) < 19), lambda q, x, y, e: q.choice(['soft_clover_b', 'soft_clover_b', 'grass_u']), (), .4)
P.add(T.build(), 'ground'); P.data.update(boss=[bx, -by], entry=[ENTRY.x, -ENTRY.y], smoke=SMOKE)
def mist(co): d = math.hypot(co.x, co.y); return max(smooth((-3 - co.z) / 24) * .92, smooth((d - 58) / 60) * .72), (.76, .91, .83)


P.build(T, reach=8, opts={'ground': dict(ao=.60, gain=.95), 'water': dict(ao=.2), 'skirt': dict(fade=mist, ao=.5)}); P.save('puffcap'); export('world_puffcap')

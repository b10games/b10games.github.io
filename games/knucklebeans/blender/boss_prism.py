"""MADAME PRISM, the boss of Glasspeak: a crystal dancer, 6.6 m tall, on one needle point. Three skirts of glass blades, arms like ribbons of cut glass,
a tall twisted hairdo and a head with two faces: the calm mask in front, the mad one behind (js turns the bone `mask`).
The 26 blades (a1-8, b1-10, c1-8) are not in the clips: they carry only sk1-3 (rotation around X = how far each layer is lifted), js/game/bosses/prism.js moves the blades.
Writes assets/b_prism.glb and assets/b_prismstone.glb (the prism that stands on the ice; its lens looks to -Y)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_king_kit import *
from boss_king_anim import *
import kb, random, bmesh

ICE, ICES, PALE, SKY, VIO, PNK = C('#f1f7ff', 'gem'), C('#f4f8ff', 'satin'), C('#c3ddf8', 'gem'), C('#66bfff', 'gem'), C('#8b78ff', 'gem'), C('#ff9be2', 'gem')
IND, NAV, NAVM, SIL = C('#3a2a78', 'gem'), C('#1a1340', 'gem'), C('#1a1340', 'metal'), C('#ffcf5e', 'gold')
MAG, RUB = C('#ff3f9e', 'gem'), C('#c81f80', 'gem')
PG, CG, VG = C('#ff5fd0', 'glow'), C('#6ff2ff', 'glow'), C('#a884ff', 'glow')
sin, cos, pi = math.sin, math.cos, math.pi

# ------------------------------------------------------------------ measures
HIP, KNEE, ANK, TIP = V((.17, 0, 2.95)), V((.22, -.07, 1.97)), V((.24, 0, 1.0)), V((.26, 0, 0))
flip = lambda v: V((-v[0], v[1], v[2]))
HR, KR, AR, TR = V((-.17, 0, 2.95)), V((-.12, -.07, 1.97)), V((-.03, 0, 1.0)), V((0, 0, 0))
SH, AD, SEG, NS = V((.40, 0, 4.06)), V((.55, 0, -.835)).normalized(), .43, 6
LAYERS = (('a', 8, 0, 3.05, .30, 6, 1.5, .33), ('b', 10, .5, 2.98, .32, -20, 1.85, .33), ('c', 8, .5, 2.90, .30, -46, 2.05, .37))   # name, blades, turned, height, radius, degrees above level, length, half width
UN, EY = .27, V((0, 0, 5.34))                                                             # the mask: half its width, the point between the eyes


def way(th, el): return V((sin(rad(th)) * cos(rad(el)), -cos(rad(th)) * cos(rad(el)), sin(rad(el))))


def blades():
    """(bone, angle, foot, direction, tangent, layer)"""
    out = []
    for q in LAYERS:
        for i in range(q[1]): th = 360 / q[1] * (i + q[2]); out.append((f'{q[0]}{i + 1}', th, V((sin(rad(th)) * q[4], -cos(rad(th)) * q[4], q[3])), way(th, q[5]), V((cos(rad(th)), sin(rad(th)), 0)), q))
    return out


def bones():
    b = [('root', None, (0, 0, 0), (0, 0, .4)), ('hips', 'root', (0, 0, 2.95), (0, 0, 3.3)), ('waist', 'hips', (0, 0, 3.3), (0, 0, 3.62)), ('chest', 'waist', (0, 0, 3.62), (0, 0, 4.2)), ('heart', 'chest', (0, -.24, 3.80), (0, -.24, 4.0)),
         ('neck1', 'chest', (0, .02, 4.2), (0, .02, 4.58)), ('neck2', 'neck1', (0, .02, 4.58), (0, .02, 4.96)), ('head', 'neck2', (0, .02, 4.96), (0, .02, 5.6)), ('mask', 'head', (0, 0, 5.34), (0, 0, 5.7)),
         ('thighL', 'hips', HIP, KNEE), ('shinL', 'thighL', KNEE, ANK), ('footL', 'shinL', ANK, TIP), ('thighR', 'hips', HR, KR), ('shinR', 'thighR', KR, AR), ('footR', 'shinR', AR, TR)]
    for s, x in (('L', 1), ('R', -1)):
        f = (lambda v: v) if x > 0 else flip
        for i in range(NS): b.append((f'arm{s}{i + 1}', 'chest', f(SH + AD * SEG * i), f(SH + AD * SEG * (i + 1))))
        b += [('hand' + s, 'chest', f(SH + AD * SEG * NS), f(SH + AD * (SEG * NS + .4))), (f'sash{s}1', 'hips', (.10 * x, .28, 3.02), (.24 * x, .52, 2.36)), (f'sash{s}2', f'sash{s}1', (.24 * x, .52, 2.36), (.34 * x, .66, 1.62))]
    b += [(f'sk{i + 1}', 'hips', (0, 0, 3.0), (0, 0, 3.2)) for i in range(3)] + [(n, 'hips', o, o + d * q[6]) for n, th, o, d, t, q in blades()]
    return b


# ------------------------------------------------------------------ the figure
def shimmer(p, cols, share=.4, seed=1, where=None):
    """light that breaks inside the glass: some faces get another colour"""
    r = random.Random(seed); lay = p.bm.faces.layers.int['c']; p.bm.normal_update()
    for f in p.bm.faces:
        if (where is None or where(f.calc_center_median(), f.normal)) and r.random() < share: f[lay] = kb._paint_id(r.choice(cols))
    return p


def lay_on(p, o, x, y, z):
    """puts a part that was built around the origin on the axes x, y, z at o"""
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = o; return p.mat(m)


def leg(s):
    f = 1 if s == 'L' else -1; H, K, A, T = (HIP, KNEE, ANK, TIP) if s == 'L' else (HR, KR, AR, TR); w = along([('thigh' + s, H, K), ('shin' + s, K, A), ('foot' + s, A, T)], .12); P = lambda a, b, t: a.lerp(b, t)
    th = loft([R(H + V((0, 0, .06)), .20), R(P(H, K, .3), .185, turn=20), R(P(H, K, .62), .15, col=IND, zig=.07), R(P(H, K, .95), .105, turn=10)], 6, NAV, stagger=True)
    sh = loft([R(P(K, A, .02), .10), R(P(K, A, .28), .118, turn=12), R(P(K, A, .7), .085, col=ICE, zig=.05), R(P(K, A, 1), .062)], 6, PALE, stagger=True); shimmer(sh, (PNK, ICE), .3, 3)
    ft = loft([R(A + V((0, 0, .04)), .075), R(P(A, T, .16), .105, .125, turn=10), R(P(A, T, .30), .098, .115, col=SIL, zig=.05), R(P(A, T, .62), .05), R(T, 0)], 6, NAVM)
    kn = hull([K + V(v) for v in ((-.09, -.02, 0), (.09, -.02, 0), (0, -.13, .02), (0, -.03, .21), (0, -.03, -.17), (0, .08, 0))], MAG)
    out = [(th, w), (sh, w), (ft, 'foot' + s), (kn, {'shin' + s: 1})]
    for k, c in ((.10, PNK), (.24, SIL)): out.append((ring(.10 - .01 * k, .022, 7, 4, c).move(P(A, T, k - .08)), 'foot' + s))
    out.append((crystal(A + V((0, .06, -.05)), A + V((.05 * f, .34, .16)), .045, 4, .5, .5, PNK), 'foot' + s))
    return out


def torso(m):
    w = along([('hips', (0, 0, 2.7), (0, 0, 3.24)), ('waist', (0, 0, 3.24), (0, 0, 3.55)), ('chest', (0, 0, 3.55), (0, 0, 4.3))], .3)
    b = loft([R((0, 0, 2.74), .16, .14), R((0, 0, 2.93), .37, .30, turn=8), R((0, 0, 3.10), .30, .245), R((0, 0, 3.36), .175, .155, turn=10), R((0, .0, 3.62), .285, .215, col=IND, zig=.05), R((0, -.02, 3.86), .375, .275, turn=8), R((0, 0, 4.05), .37, .215), R((0, .01, 4.20), .20, .15, turn=8), R((0, .02, 4.27), .115, .11)], 8, NAV, flat=True, stagger=True)
    shimmer(b, (IND, IND, RUB), .3, 5, lambda c, n: c.z > 3.3); m.add(b, w)
    fr = plate([(-.30, 4.10), (-.13, 4.02), (0, 3.93), (.13, 4.02), (.30, 4.10), (.27, 3.86), (.16, 3.62), (.09, 3.40), (0, 3.12), (-.09, 3.40), (-.16, 3.62), (-.27, 3.86)], .07, .025, ICE, PALE).map(lambda v: V((v.x, v.y - .235 - .06 * max(0, 1 - abs(v.z - 3.86) / .3) + .11 * max(0, min(1, (3.72 - v.z) / .35)) + 1.1 * v.x * v.x, v.z)))
    fr.cut((0, 0, 3.52), (.25, 0, -1), PNK); fr.cut((0, 0, 3.30), (-.3, 0, -1), MAG); m.add(fr, w)
    for x in (-1, 1):
        for i, (a, c) in enumerate(((38, PNK), (68, ICE), (104, MAG), (140, ICE))):
            d = way(a * x, 0); m.add(crystal(V((d.x * .19, d.y * .165, 3.34)), V((d.x * .46, d.y * .36, 4.02 - .05 * i)), .05, 4, .6, .4, c, i), w)
    # the heart, a prism in a cage of four silver thorns
    m.add(loft([R((0, -.30, 3.56), 0), R((0, -.31, 3.72), .085, turn=10), R((0, -.31, 3.90), .10, turn=30), R((0, -.30, 4.06), 0)], 5, PG, flat=True, stagger=True), 'heart')
    for a in (45, 135, 225, 315): m.add(spike((.17 * cos(rad(a)), -.26, 3.81 + .19 * sin(rad(a))), (.04 * cos(rad(a)), -.45, 3.81 + .07 * sin(rad(a))), .03, 4, (0, -.05, 0), 2, SIL), 'chest')
    # collar: a fan of glass behind the neck
    for i, a in enumerate((-72, -48, -24, 0, 24, 48, 72)):
        L = 1.28 - .10 * abs(i - 3) ** 1.3; p = plate([(-.05, 0), (.05, 0), (.165, L * .56), (.10, L * .8), (0, L), (-.10, L * .8), (-.165, L * .56)], .045, .03, (NAV, MAG)[i % 2], ICE, .025); p.cut((0, 0, L * .62), (.25 if i % 2 else -.25, 0, 1), (ICE, PNK)[i % 2]); m.add(p.rot(-4 - abs(a) * .12, a, 0).rot(-24, 0, 0).move(0, .13 + .03 * (i % 2), 4.10), 'chest')
    for x in (-1, 1):
        for i, (d, L, c) in enumerate((((.95, .05, .30), .54, ICE), ((.85, -.40, .10), .40, MAG), ((.80, .45, .12), .42, NAV), ((.55, -.05, .85), .44, ICE))): m.add(crystal((x * .30, 0, 4.03), V((x * .30, 0, 4.03)) + V((d[0] * x, d[1], d[2])).normalized() * L, .10, 5, .55, .5, c, i + 3), 'chest')
    for i in range(8): a = i * 45 + 22.5; m.add(gem(.055, .09, 5, col=(PNK, CG)[i % 2]).aim(way(a, 0)).move(way(a, 0) * .31 + V((0, 0, 3.10))), 'hips')
    m.add(ring(.30, .035, 8, 4, SIL).move(0, 0, 3.03), 'hips')
    for x, s in ((1, 'L'), (-1, 'R')):
        m.add(hull([V((.03 * x, .27, 3.04)), V((.34 * x, .40, 3.24)), V((.44 * x, .42, 3.08)), V((.30 * x, .40, 2.92)), V((.24 * x, .48, 3.08)), V((.24 * x, .30, 3.08))], PNK), 'hips')
        for k, (A, B, w0, c) in enumerate((((.10 * x, .28, 3.02), (.24 * x, .52, 2.34), .10, ICE), ((.24 * x, .52, 2.38), (.36 * x, .68, 1.50), .13, MAG))):
            A, B = V(A), V(B); L = (B - A).length; p = plate([(-.03, 0), (.03, 0), (w0, L * .55), (.02, L), (-w0, L * .5)], .035, .02, c, ICE, .015); m.add(p.aim(B - A, 0, A), f'sash{s}{k + 1}')


MPT = dict(F0=(0, -.80, 1.16), F1=(.60, -.54, 1.10), F2=(.98, -.08, .60), B0=(0, -1.02, .40), B1=(.42, -.96, .52), B2=(.88, -.50, .46), N0=(0, -1.07, .18), N1=(0, -1.38, -.20), N2=(.16, -1.03, -.25), NB=(0, -1.08, -.34),
           E1=(.20, -.94, .12), E2=(.50, -.90, .28), E3=(.86, -.55, .24), E4=(.52, -.89, .06), K1=(.54, -.94, -.22), K2=(.94, -.40, -.06), M0=(0, -1.10, -.58), M1=(.24, -1.0, -.62), M2=(0, -1.05, -.74), C0=(0, -1.02, -1.08), C1=(0, -.70, -1.45), J1=(.46, -.64, -.94), J2=(.76, -.12, -.56), S1=(1.03, .06, .12))
MAD = dict(E2=(.46, -.93, .46), E4=(.52, -.95, -.10), E3=(.90, -.50, .34), B1=(.44, -1.0, .66), B0=(0, -1.04, .30), M0=(0, -1.12, -.50), M1=(.70, -.74, -.28), M2=(0, -1.07, -.92), K1=(.56, -.98, -.18))
MFA = ('F0 F1 B1 B0', 'F1 F2 B2 B1', 'B0 B1 E1', 'B0 E1 N0', 'B1 B2 E3 E2', 'B1 E2 E1', 'N0 E1 N2', 'N0 N2 N1', 'N1 N2 NB', 'E1 E4 K1 N2', 'E4 E3 K2 K1', 'B2 F2 S1 E3', 'E3 S1 K2', 'NB N2 M1 M0', 'N2 K1 M1', 'M2 M1 J1 C0', 'K1 J1 M1', 'K1 K2 J2 J1', 'C0 J1 C1', 'K2 S1 J2')


def mask(mad):
    q = {**MPT, **(MAD if mad else {})}; pts = {}; fs = []; mid = {'F0', 'B0', 'N0', 'N1', 'NB', 'M0', 'M2', 'C0', 'C1'}
    for n, v in q.items():
        pts[n] = V(v) * UN
        if n not in mid: pts[n + '_'] = flip(V(v) * UN)
    eye, lip = (PG, NAV) if mad else (NAV, PNK)
    for x in (0, 1):
        g = lambda n: n if x == 0 or n in mid else n + '_'; a = [tuple(g(n) for n in f.split()) for f in MFA] + [(g('E1'), g('E2'), g('E3'), g('E4'), eye), (g('M0'), g('M1'), g('M2'), lip)]; fs += a
    p = outward(mesh(pts, fs, ICES), (0, .1, -.1))
    dark = PNK if mad else IND
    for f, c in ((('B1_', 'B2_', 'E3_', 'E2_'), dark), (('B1_', 'E2_', 'E1_'), dark), (('E1_', 'E4_', 'K1_', 'N2_'), dark), (('E4_', 'E3_', 'K2_', 'K1_'), dark), (('E3_', 'S1_', 'K2_'), NAV)):
        o = sum((pts[n] for n in f), V((0, 0, 0))) / len(f); p.paint(c, lambda c2, n2: (c2 - o).length < .004)
    p.patch((0, -.98 * UN, .82 * UN), (0, -1, .15), [(0, .34 * UN), (.17 * UN, 0), (0, -.36 * UN), (-.17 * UN, 0)], CG if not mad else PG, depth=.2)
    if not mad:
        for x in (-1, 1):
            P = lambda n: V((q[n][0] * x, q[n][1], q[n][2])) * UN; o = V((0, -.012, 0)); p + hull([P('E1') + o, P('E4') + o * 1.6 + V((0, 0, .004)), P('E3') + o, P('E4') + o * 1.6 + V((0, 0, .022)), P('E4')], CG)
            for k, (dx, dz) in enumerate(((.42, .10), (.36, .30), (.24, .44))): p + spike(P('E3') + V((0, 0, .006 * k)), P('E3') + V((dx * x, -.10, dz)) * UN, .012, 3, (0, 0, -.02), 2, NAV)
        p + gem(.022, .05, 4, col=PG).rot(90, 0, 0).move(V((.60, -.99, -.34)) * UN)
    else:
        for x in (-1, 1):
            P = lambda n: V((q[n][0] * x, q[n][1], q[n][2])) * UN; c = (P('E1') + P('E3') + P('E2') + P('E4')) / 4; p + gem(.026, .04, 4, col=NAV).rot(90, 0, 0).move(c + V((0, -.012, 0)))
            p + hull([P('B1') + V((-.03 * x, -.02, .035)), P('B1') + V((-.03 * x, -.02, .0)), P('B2') + V((0, -.02, .05)), P('B1') + V((0, .01, .02))], NAV)
        for i in range(-3, 4): t = abs(i) / 3.6; z = lerp3(-.71, -.36, t); y = lerp3(-1.13, -.84, t); p + hull([V((i * .185 - .06, y, z + .10 * (1 - t))) * UN, V((i * .185 + .06, y, z + .10 * (1 - t))) * UN, V((i * .185, y - .03, z - .13 * (1 - t) - .02)) * UN, V((i * .185, y + .10, z)) * UN], PG)
        p + skin(p, [(-.10, 0, .30), (-.05, 0, .20), (-.08, 0, .12), (-.02, 0, .02)], .014, PG, (0, -1, 0), .004, 2, .1); p + skin(p, [(.20, 0, -.05), (.14, 0, -.14), (.17, 0, -.22)], .012, PG, (0, -1, 0), .004, 3, .1)
    return p


def lerp3(a, b, t): return a + (b - a) * t


def head(m):
    nk = along([('neck1', (0, .02, 4.2), (0, .02, 4.58)), ('neck2', (0, .02, 4.58), (0, .02, 4.96))], .3)
    m.add(loft([R((0, .02, 4.20), .125), R((0, .02, 4.36), .092, turn=10), R((0, .02, 4.78), .080), R((0, .02, 5.02), .10, turn=10)], 6, ICES, flat=True, stagger=True), nk)
    for z, r, c in ((4.40, .105, NAVM), (4.50, .10, PNK), (4.60, .097, NAVM)): m.add(ring(r, .020, 8, 4, c).move(0, .02, z), nk)
    m.add(loft([R((0, 0, 5.02), .09, .09), R((0, 0, 5.16), .185, .17), R((0, 0, 5.36), .255, .215), R((0, 0, 5.56), .225, .20), R((0, 0, 5.68), .12, .12)], 8, NAV, flat=True), 'mask')
    m.add(mask(False).move(EY), 'mask'); m.add(mask(True).rot(0, 0, 180).move(EY), 'mask')
    m.add(ring(.262, .03, 10, 4, SIL, .045).move(0, 0, 5.64), 'head')
    h = loft([R((0, .0, 5.62), .27, .25), R((0, .02, 5.80), .37, .35, turn=14), R((0, .05, 6.02), .39, .36, turn=30, col=IND, zig=.06), R((0, .12, 6.26), .33, .30, turn=44), R((0, .22, 6.50), .23, .21, turn=60, col=MAG, zig=.06), R((0, .33, 6.72), .13, .12, turn=74, col=PNK), R((0, .46, 6.96), 0)], 8, NAV, stagger=True); shimmer(h, (IND, IND, RUB), .22, 8); m.add(h, 'head')
    for i, (a, z, L, c) in enumerate(((-150, 5.72, .80, ICE), (-78, 5.86, .76, MAG), (-8, 5.80, .66, ICE), (62, 5.98, .70, PNK), (128, 5.80, .80, ICE), (182, 6.10, .60, MAG))):
        d = way(a, 0); t = V((-d.y, d.x, 0)); o = d * .33 + V((0, .04 + .1 * (z - 5.8), z)); m.add(hull([o - t * .12, o + d * .05, o + V((0, .02, L * .45)) + t * .16 + d * .05, o + V((0, .06, L * .40)) - t * .05 + d * .07, o - d * .10 + V((0, .15, L)) + t * .22, o - d * .06], c), 'head')
    for i, x in enumerate((-.16, -.085, 0, .085, .16)): m.add(crystal((x, -.235 + abs(x) * .45, 5.62), (x * 1.5, -.30 + abs(x) * .4, 5.92 - abs(x) * .85), .035, 4, .4, .6, (ICE, PNK, CG, PNK, ICE)[i], i), 'head')
    for x in (-1, 1):
        A, B = V((.62 * x, .02, 5.84)), V((-.50 * x, .20, 6.34)); m.add(tube([A, A.lerp(B, .5), B], (.017, .022, .006), 4, SIL), 'head'); m.add(gem(.06, .13, 5, col=PG if x > 0 else CG).aim(A - B).move(A), 'head')
        m.add(tube([(.275 * x, 0, 5.50), (.31 * x, 0, 5.24)], .008, 3, SIL), 'head'); m.add(crystal((.31 * x, 0, 5.28), (.31 * x, 0, 4.98), .036, 4, .6, .3, CG), 'head')


def arm(m, s):
    x = 1 if s == 'L' else -1; f = (lambda v: V(v)) if x > 0 else flip; W = (.170, .178, .168, .152, .132, .110); cs = (ICE, ICE, PNK, ICE, PNK, MAG); d = f(AD); n0 = V((0, -1, 0)); w0 = n0.cross(d).normalized()
    for i in range(NS):
        a = f(SH + AD * SEG * i); tw = rad(17 * i * x); q = Matrix.Rotation(tw, 3, d); w, n = q @ w0, q @ n0; L = SEG
        pts = [a + d * (L * u) + w * (W[i] * k) + n * (W[i] * h) for u, k, h in ((-.05, .32, 0), (-.05, -.32, 0), (0, 0, .2), (0, 0, -.2), (.34, 1, 0), (.42, -1, 0), (.38, .1, .36), (.38, -.1, -.36), (1.05, .26, 0), (1.05, -.26, 0), (.98, 0, .16), (.98, 0, -.16))]
        p = hull(pts, cs[i]); shimmer(p, (cs[i], (PALE, PNK, ICE, PALE, ICE, PNK)[i]), .5, i + 3); m.add(p, f'arm{s}{i + 1}')
        for e in (1, -1):
            if i > 1: m.add(hull([a + d * (L * u) + w * (W[i] * k) + n * (e * W[i] * h) for u, k, h in ((.10, 0, .24), (.40, .22, .40), (.40, -.22, .40), (.86, 0, .24), (.40, 0, .46), (.40, 0, .2))], (CG, CG, VG, PG)[i - 2]), f'arm{s}{i + 1}')
        if i: m.add(gem(.052, .075, 5, col=NAVM).aim(n).move(a), f'arm{s}{i}')
    a = f(SH + AD * SEG * NS); q = Matrix.Rotation(rad(100 * x), 3, d); w, n = q @ w0, q @ n0
    m.add(hull([a - d * .05, a + w * .07, a - w * .07, a + n * .04, a - n * .04, a + d * .16 + w * .05, a + d * .16 - w * .05, a + d * .14 + n * .03], ICE), 'hand' + s)
    for k, (an, L) in enumerate(((-24, .34), (-7, .44), (10, .40), (52, .24))): e = Matrix.Rotation(rad(an), 3, n) @ d; o = a + d * .10 + w * (.045 * (1 - k * .66)); m.add(hull([o - w * .025, o + w * .025, o + n * .018, o - n * .018, o + e * L * .5 + w * .026, o + e * L * .5 - w * .02, o + e * L], (PNK, ICE, PNK, ICE)[k]), 'hand' + s)


def skirt(m):
    look = {'a': (NAV, ICE, ICE, PALE), 'b': (NAV, IND, MAG, ICE), 'c': (NAV, MAG, PG, PNK)}
    for i, (n, th, o, d, t, q) in enumerate(blades()):
        L, w = q[6], q[7]; r, c, tip, edge = look[q[0]]; k = 1 + .05 * ((i * 7) % 3 - 1)
        p = plate([(-.07, 0), (.07, 0), (w * .72, L * .40), (w, L * .66), (w * .55, L * .86), (0, L * k), (-w * .55, L * .86), (-w, L * .66), (-w * .72, L * .40)], .05, .035, c, edge, .045)
        p.cut((0, 0, L * .30), (.45 if i % 2 else -.45, 0, -1), r); p.cut((0, 0, L * .80), (-.5 if i % 2 else .5, 0, 1), tip)
        if q[0] == 'b': shimmer(p, (VIO, NAV, SKY), .3, i, lambda c2, n2: .35 * L < c2.z < .75 * L)
        m.add(lay_on(p, o, t, d.cross(t), d), n)


def build():
    rig = Rig(bones()); m = Model('prism'); torso(m); head(m); skirt(m)
    for s in 'LR':
        arm(m, s)
        for p, b in leg(s): m.add(p, b)
    rig.bind(m.build(reach=.9, ao=.5)); return rig


# ------------------------------------------------------------------ movement
# controls: at (metres, z = jump), spin and lean (degrees; lean turns her around the needle point), hip (offset), hipr, waist, neck, head (degrees), the standing foot fr (offset from the point) with its direction frd,
# the free foot fl (place of the ankle, hips space, offset from the hip joint) with fld (direction of the toe) and kl (where the knee looks), hands hl hr (chest space, from the shoulder joint, own side = +x), bl br (where the arm bulges to),
# hdl hdr (how the hand bends on), ll lr (length of the arms), wv (wave in the ribbons), sk (degrees of the three skirts, + = up)
BASE = dict(at=(0, 0, 0), spin=0, lean=(0, 0), hip=(0, 0, 0), hipr=(0, 0, 0), waist=(-4, 0, 0), neck=(0, 0, 0), head=(4, 0, 0), fr=(0, 0, 0), frd=(0, 0, -1), kr=(-.2, -1, 0), fl=(.10, -.12, -.98), fld=(-.75, .1, -1), kl=(1, -.35, 0),
            hl=(.85, -.75, -.95), hr=(.85, -.75, -.95), bl=(1, .2, .1), br=(1, .2, .1), hdl=(-.3, -.5, .1), hdr=(-.3, -.5, .1), ll=1, lr=1, wv=.05, sk=(0, 0, 0), beat=0)


def curve(A, B, pole, L, wave=0, ph=0):
    """NS + 1 points on an arc of length L from A towards B, bulging to `pole`"""
    d = B - A; l = d.length
    if l > L * .985: B = A + d * (L * .985 / l); d = B - A; l = d.length
    u = d.normalized() if l > 1e-4 else V((0, 0, -1)); s = V(pole) - u * V(pole).dot(u); s = s.normalized() if s.length > 1e-3 else u.orthogonal().normalized()
    def pts(h): c = (A + B) / 2 + s * h; return [A * (1 - t) ** 2 + c * (2 * t * (1 - t)) + B * t * t for t in [i / 24 for i in range(25)]]
    a, b = 0, 6
    for _ in range(18):
        h = (a + b) / 2; q = pts(h); n = sum((q[i + 1] - q[i]).length for i in range(24))
        if n < L: a = h
        else: b = h
    q = pts(h); ac = [0]
    for i in range(24): ac.append(ac[-1] + (q[i + 1] - q[i]).length)
    out = []; k = 0; v = u.cross(s)
    for i in range(NS + 1):
        w = ac[-1] * i / NS
        while k < 23 and ac[k + 1] < w: k += 1
        o = q[k].lerp(q[k + 1], min(1, (w - ac[k]) / max(1e-6, ac[k + 1] - ac[k]))); g = (i / NS) ** 1.3; out.append(o + (s * sin(ph - i * 1.15) + v * cos(ph * .8 - i * .9) * .7) * (wave * L * g))
    return out, s


def solve(p, c, t):
    g = p.g; le = c['lean']; Rt = eul((0, 0, c['spin'][0])) @ eul((le[0], le[1], 0)); p.put('root', Rt, V(c['at'])); O = p.P['root']
    p.put('hips', Rt @ eul(c['hipr']), O + Rt @ (g.head['hips'] + V(c['hip']))); w = c['waist']; p.fk('waist', [a * .55 for a in w]); p.fk('chest', [a * .45 for a in w]); n = c['neck']; p.fk('neck1', [a * .5 for a in n]); p.fk('neck2', [a * .5 for a in n]); p.fk('head', c['head']); p.fk('mask'); p.fk('heart')
    for i in range(3): p.fk(f'sk{i + 1}', (c['sk'][i], 0, 0))
    # the standing leg reaches from the hip to the point; the needle keeps its direction
    d = Rt @ V(c['frd']).normalized(); tip = O + Rt @ V(c['fr']); T = p.limb('thighR', 'shinR', 'footR', tip - d * (TR - AR).length, Rt @ V(c['kr']), (0, -1, 0)); p.put('footR', turned(TR - AR, (0, -1, 0), d, Rt @ V((0, -1, .01))), T)
    H = p.R['hips']; T = p.limb('thighL', 'shinL', 'footL', p.pt('hips', HIP + V(c['fl'])), H @ V(c['kl']), (0, -1, 0)); d = H @ V(c['fld']).normalized(); p.put('footL', turned(TIP - ANK, (0, -1, 0), d, H @ V(c['kl'])), T)
    Ch = p.R['chest']; ph = t * 5.2
    for s, x in (('L', 1), ('R', -1)):
        k = s.lower(); f = (lambda v: V(v)) if x > 0 else flip; A = p.pt('chest', f(SH)); L = SEG * NS * c['l' + k][0]; Q, po = curve(A, A + Ch @ f(c['h' + k]), Ch @ f(c['b' + k]), L, c['wv'][0], ph + x); d0 = f(AD)
        for i in range(NS):
            e = Q[i + 1] - Q[i]; r = turned(d0, (0, -1, 0), e, po); b = f'arm{s}{i + 1}'; z = e.length / SEG; p.put(b, r, Q[i], (1, z, 1))
        e = (Q[NS] - Q[NS - 1]).normalized() + Ch @ f(c['hd' + k]); p.put('hand' + s, turned(d0, (0, -1, 0), e, po), Q[NS])


def keep_sash(x, p):
    H = p.g.head['hips']; q = p.R['hips'].transposed() @ (x - p.P['hips']) + H
    if q.y < .30: q.y = .30; x = p.P['hips'] + p.R['hips'] @ (q - H)
    if x.z < .1: x.z = .1
    return x


chains = lambda: [Cloth([f'sash{s}1', f'sash{s}2'], .14, .90, 9, keep_sash) for s in 'LR']

PASSE = dict(fl=(.10, -.12, -.98), fld=(-.75, .1, -1), kl=(1, -.35, 0))
CLOSE = dict(fl=(-.10, .06, -1.96), fld=(-.02, .05, -1), kl=(.15, -1, 0))                            # both legs together
ATTI = dict(fl=(.30, 1.25, -.62), fld=(.10, 1, .55), kl=(.8, .5, -.4))                                # the free leg bent behind her
ARAB = dict(fl=(.12, 1.92, -.02), fld=(.02, 1, .12), kl=(.7, 0, -.7))                                 # stretched out behind her
OVER = dict(hl=(-.05, -.30, 1.95), hr=(-.05, -.30, 1.95), bl=(1, -.1, .1), br=(1, -.1, .1), hdl=(-.6, 0, .2), hdr=(-.6, 0, .2))        # arms round over the head
SIDE = dict(hl=(2.05, -.35, .05), hr=(2.05, -.35, .05), bl=(0, -.2, -1), br=(0, -.2, -1), hdl=(.2, -.1, .3), hdr=(.2, -.1, .3))      # wide open
LOWC = dict(hl=(.30, -1.0, -.95), hr=(.30, -1.0, -.95), bl=(1, -.1, .1), br=(1, -.1, .1), hdl=(-.5, -.1, 0), hdr=(-.5, -.1, 0))       # a low circle before her
FRAME = dict(hl=(-.18, -.72, -.10), hr=(-.18, -.72, -.10), bl=(1, -.2, -.5), br=(1, -.2, -.5), hdl=(-.2, -.6, .4), hdr=(-.2, -.6, .4))  # hands before the heart
HUG = dict(hl=(-.75, -.30, -.15), hr=(-.75, -.36, -.35), bl=(.6, -1, -.3), br=(.6, -1, -.3), hdl=(-.6, .5, .2), hdr=(-.6, .5, .2))
BOW = dict(hip=(0, .10, -1.72), hipr=(16, 0, 0), waist=(34, 0, 0), neck=(16, 0, 0), head=(14, 0, 0), kr=(-.5, -1, 0), frd=(-.05, -.55, -.75), fr=(0, -.30, 0), fl=(.18, 1.85, -.72), fld=(.05, 1, -.22), kl=(1, .1, -.4), hl=(1.75, .35, .55), hr=(1.75, .35, .55), bl=(0, -.3, -1), br=(0, -.3, -1), hdl=(.3, .1, .5), hdr=(.3, .1, .5), sk=(-4, 8, 26))
BUD = dict(CLOSE, **HUG, waist=(16, 0, 0), neck=(20, 0, 0), head=(24, 0, 0), sk=(-74, -58, -34))
UP, OPEN = (6, 6, 8), (10, 22, 34)
def K(*d, **k):
    o = {}
    for q in d: o.update(q)
    o.update(k); return o


def clips(a):
    W = lambda n, s=1.: (lambda t, c: sway(t, c, n, s))
    def sway(t, c, n, s=1.):
        q = 2 * pi * n * t; c['lean'][0] += 1.1 * s * sin(q); c['lean'][1] += 1.5 * s * cos(q); c['waist'][1] -= 2 * s * cos(q); c['waist'][0] += 1.3 * s * sin(q + .6); c['neck'][1] -= 1.5 * s * cos(q - .5); c['hip'][2] += .02 * s * sin(2 * q)
        for i in range(3): c['sk'][i] += 2.4 * s * sin(q * 2 - i * .8)
    # vain: she looks into the palm of her hand as if it were a mirror
    a.clip('idle', 3.6, [(0, K(PASSE, hl=(-.10, -1.05, .72), bl=(1, .1, -.6), hdl=(-.2, .5, .7), hr=(1.65, -.3, -.75), br=(.3, .2, 1), hdr=(.3, -.1, .3), head=(2, 0, 10), neck=(0, 0, 8))), (1.8, dict(hl=(-.02, -1.1, .90), head=(-2, 6, 14), neck=(-2, 4, 10), hr=(1.75, -.1, -.55)))], loop=True, add=W(1 / 1.8))
    # tiny steps on the points, the arms wave like wings
    def glide(t, c):
        q = 2 * pi * t / 1.2; s = 2 * pi * t / .2; c['fr'] = [0, .10 * sin(s), .10 * max(0, cos(s))]; c['fl'][1] = .06 - .10 * sin(s); c['fl'][2] = -1.95 + .10 * max(0, -cos(s)); c['hip'][2] = .015 * abs(sin(s)); c['lean'] = [9, 1.6 * sin(q)]
        for k, f in (('l', 0), ('r', 0)): w = sin(q + f); c['h' + k] = [1.95, .25 - .15 * w, .12 + .42 * w]; c['b' + k] = [0, -.15, -w * .9 - .5]; c['hd' + k] = [.2, .2, -.5 * cos(q + f)]
        c['waist'] = [-10, 0, 0]; c['neck'] = [-4, 0, 0]; c['head'] = [-2, 0, 4 * sin(q)]; c['sk'] = [4 + 3 * sin(q * 2), 5 + 3 * sin(q * 2 - .7), 8 + 3 * sin(q * 2 - 1.4)]
    a.clip('move', 1.2, [(0, K(CLOSE, SIDE))], loop=True, add=glide)
    # the spinning top: winds up low and to the side, spins 1.0 - 3.7, comes to rest dizzy
    a.clip('pirouette', 5.2, [(0, K(PASSE)), (.45, K(CLOSE, LOWC, hip=(0, 0, -.42), waist=(8, 0, -34), head=(0, 0, 30), sk=(-30, -26, -16), hl=(.1, -1.2, -.4), hr=(1.7, .6, -.3), br=(.2, -1, 0))), (.86, K(hip=(0, 0, -.55), waist=(12, 0, -46), head=(2, 0, 40), sk=(-40, -34, -20)), 'out'),
        (1.0, K(PASSE, OVER, hip=(0, 0, .04), waist=(-4, 0, 0), head=(0, 0, 0), spin=60, sk=(4, 22, 44)), 'in'), (1.02, {'spin@lin': 80}), (3.7, {'spin@lin': 80 + 360 * 7.5, 'sk': (6, 26, 48), **OVER, **PASSE}), (4.05, {'spin@out': 3060, **K(CLOSE, SIDE), 'lean': (9, 7), 'hip': (0, 0, -.25), 'sk': (0, 4, 8)}), (4.35, {'lean': (-8, -9), 'waist': (6, 10, 0), 'hl': (1.8, -.5, .7), 'hr': (1.7, .2, -.5), 'head': (6, -14, 0)}), (4.65, {'lean': (6, 6), 'waist': (4, -8, 0), 'head': (4, 12, 0), 'hl': (1.7, 0, -.4), 'hr': (1.7, -.4, .5)}), (4.9, {'spin': 3240, 'lean': (-2, -2)})], start=None, back=True)
    # the skirts let go of their blades: .95, 1.6, 2.25
    def puls(t0): return [(t0 - .32, K(LOWC, hip=(0, 0, -.38), waist=(16, 0, 0), neck=(10, 0, 0), head=(12, 0, 0), sk=(-52, -44, -30))), (t0 - .06, {'hip@out': (0, 0, -.44)}), (t0 + .05, K(SIDE, hl=(2.0, .1, .75), hr=(2.0, .1, .75), hip=(0, 0, .05), waist=(-20, 0, 0), neck=(-12, 0, 0), head=(-16, 0, 0), sk=(26, 34, 46)), 'in')]
    a.clip('rings', 4.3, [(.35, K(CLOSE, spin=0))] + puls(.95) + puls(1.6) + puls(2.25) + [(.90, {'spin': -20}), (1.0, {'spin': 60}), (1.55, {'spin': 100}), (1.65, {'spin': 190}), (2.2, {'spin': 230}), (2.3, {'spin': 330}), (2.7, {'spin': 360}), (2.75, K(HUG, hip=(0, 0, -.20), waist=(10, 0, 0), neck=(6, 0, 0), head=(16, 0, -14), sk=(-10, -10, -10))), (3.5, K(HUG, waist=(12, 0, 6), head=(20, 0, 16), hip=(0, 0, -.24)))], back=True)
    # the great leap: off the ground .62 - 1.17, the needle sticks in the ice until 2.1
    a.clip('jete', 2.9, [(.40, K(CLOSE, hip=(0, .1, -.95), waist=(24, 0, 0), head=(-14, 0, 0), hl=(1.3, 1.2, -.3), hr=(1.3, 1.2, -.3), bl=(.3, -.2, -1), br=(.3, -.2, -1), sk=(-20, -10, 6), kr=(-.6, -1, 0))), (.56, {'hip@out': (0, .1, -1.05)}), (.68, K(hip=(0, 0, .02), waist=(-14, 0, 0), head=(-6, 0, 0), fr=(0, -1.35, 1.35), frd=(0, -1, .10), kr=(-.3, -.3, 1), **ARAB, hl=(1.2, -1.1, 1.1), hr=(1.9, .6, .2), sk=(20, 26, 34)), 'in'),
        (.95, K(fr=(0, -1.9, 2.05), frd=(0, -1, .25), waist=(-22, 0, 0), sk=(30, 34, 40))), (1.10, K(fr=(0, -.3, .3), frd=(0, -.2, -1))), (1.17, K(fr=(0, 0, -.32), frd=(0, 0, -1), at=(0, 0, 0), hip=(0, 0, -.62), waist=(18, 0, 0), kr=(-.4, -1, 0), hl=(1.2, -1.5, -1.0), hr=(1.4, 1.2, .9), sk=(34, 44, 56), head=(10, 0, 0)), 'in'), (1.32, K(hip=(0, 0, -.40), sk=(-6, -8, -8))), (2.05, K(fr=(0, 0, -.32), hip=(0, 0, -.45), waist=(10, 0, 8), head=(20, 0, -6), hl=(1.5, -1, -.6), hr=(1.5, .3, .6), sk=(0, 0, 0))), (2.18, K(hip=(0, 0, -.55))), (2.32, K(PASSE, fr=(0, 0, 0), hip=(0, 0, .02)), 'in')], back=True)
    # light: she gathers it before her heart, opens at 1.25 and lets it out until 4.0
    a.clip('beams', 5.4, [(.30, K(ATTI, SIDE)), (.80, K(FRAME, waist=(14, 0, 0), neck=(12, 0, 0), head=(14, 0, 0), hip=(0, 0, -.10), sk=(-34, -28, -20))), (1.18, K(FRAME, hip=(0, 0, -.16))), (1.28, K(ARAB, hl=(1.75, .75, .95), hr=(1.75, .75, .95), bl=(0, -.6, -1), br=(0, -.6, -1), waist=(-26, 0, 0), neck=(-14, 0, 0), head=(-12, 0, 0), hip=(0, 0, .03), sk=(18, 22, 26)), 'in'), (2.6, dict(hl=(1.85, .55, .75), hr=(1.85, .55, .75), waist=(-22, 0, 0), sk=(12, 16, 20))), (4.0, dict(hl=(1.75, .75, .95), hr=(1.75, .75, .95), waist=(-26, 0, 0))), (4.25, K(CLOSE, LOWC, waist=(22, 0, 0), neck=(16, 0, 0), head=(16, 0, 0), hip=(0, 0, -.42), sk=(-20, -20, -16))), (4.9, dict(hip=(0, 0, -.36), waist=(18, 0, 0)))], add=lambda t, c: c.__setitem__('wv', [.05 + .05 * (1.3 < t < 4.0)]))
    # two cracks of the ribbon arms and a turn with both: .80, 1.25, 1.90
    a.clip('ribbons', 3.3, [(.55, K(ATTI, waist=(-4, 0, -42), head=(0, 0, 34), hr=(1.2, 1.5, .9), br=(.6, .3, 1), hl=(1.5, -.6, .2), lr=1, sk=(-6, -4, 0))), (.72, {'waist@out': (-2, 0, -50), 'lr': 1.05}), (.80, {'waist@in': (12, 0, 10), 'hr@in': (.6, -3.8, -1.5), 'br': (1, .2, .2), 'lr@in': 1.75}), (.90, {'waist': (12, 0, 44), 'hr': (-2.8, -2.2, -1.3), 'lr': 1.7, 'head': (4, 0, -30)}),
        (1.08, {'waist@out': (0, 0, 52), 'hl': (1.2, 1.5, .9), 'bl': (.6, .3, 1), 'll': 1.05, 'hr': (-.6, -.9, -.4), 'lr': 1}), (1.25, {'waist@in': (12, 0, -10), 'hl@in': (.6, -3.8, -1.5), 'bl': (1, .2, .2), 'll@in': 1.75}), (1.35, {'waist': (12, 0, -44), 'hl': (-2.8, -2.2, -1.3), 'll': 1.7, 'head': (4, 0, 26)}),
        (1.62, K(CLOSE, HUG, hip=(0, 0, -.45), waist=(16, 0, -24), ll=1, lr=1, spin=-40, sk=(-34, -30, -22), head=(6, 0, 20))), (1.80, {'hip@out': (0, 0, -.5), 'spin@out': -50}), (1.90, K(PASSE, hip=(0, 0, .02), waist=(4, 0, 0), head=(0, 0, 0), hl=(4.2, -.2, -1.55), hr=(4.2, -.2, -1.55), bl=(0, 1, -.2), br=(0, 1, -.2), ll=1.8, lr=1.8, spin=60, sk=(18, 30, 44)), 'in'), (2.15, {'spin': 330, 'hl': (4.2, -.2, -1.5), 'hr': (4.2, -.2, -1.5), 'll': 1.8, 'lr': 1.8, 'sk': (16, 26, 38)}), (2.45, K(SIDE, spin=372, ll=1, lr=1, lean=(5, 4), sk=(0, 0, 0))), (2.8, {'spin': 360, 'lean': (-3, -3), 'waist': (4, 0, 0)})], back=True)
    # a waltz with herself: mirror copies step out at 1.0, they gather at 6.2 and burst at 7.2
    TT = 1.7; wz = [(1.0 + i * TT, K(PASSE if i % 2 else ATTI, hl=((1.95, -.3, .85), (.5, -1.1, .9))[i % 2], hr=((.7, -1.1, -.4), (2.0, .1, .3))[i % 2], bl=(.5, -.2, -1), br=(.5, -.2, 1 if i % 2 else -1), head=(0, (-8, 8)[i % 2], 0), sk=((8, 12, 18), (-4, 0, 6))[i % 2])) for i in range(4)]
    a.clip('mirror', 8.6, [(.45, K(CLOSE, LOWC, hip=(0, 0, -.35), waist=(10, 0, 0), head=(10, 0, 0), sk=(-40, -34, -26), spin=0))] + wz + [(.6, {'spin': 0}), (1.0, {'spin@lin': 90}), (6.1, {'spin@lin': 90 + 360 * 3}), (6.5, K(CLOSE, HUG, spin=1230, hip=(0, 0, -.40), waist=(20, 0, 0), neck=(14, 0, 0), head=(16, 0, 0), sk=(-60, -50, -34))), (7.12, {'hip@out': (0, 0, -.48), 'spin': 1250}), (7.2, K(SIDE, hl=(1.9, .3, .95), hr=(1.9, .3, .95), hip=(0, 0, .05), waist=(-22, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0), sk=(28, 36, 48), spin=1330), 'in'), (7.6, K(PASSE, spin=1440, sk=(4, 6, 8)))], back=True)
    # the great finale: a storm of blades from the turning skirts 1.1 - 4.5, a last pose, and the curtsy that belongs to it
    a.clip('finale', 6.4, [(.5, K(CLOSE, HUG, hip=(0, 0, -.40), waist=(18, 0, 0), neck=(14, 0, 0), head=(18, 0, 0), sk=(-60, -50, -34))), (.95, {'hip@out': (0, 0, -.5), 'spin': -30}), (1.1, K(ATTI, OVER, hip=(0, 0, .04), waist=(-10, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), spin=20, sk=(10, 26, 44)), 'in'), (1.12, {'spin@lin': 30}), (2.8, K(SIDE, PASSE, sk=(14, 30, 48))), (4.5, {'spin@lin': 30 + 360 * 5.5, **OVER}), (4.75, K(ATTI, spin=2160, hl=(.9, -.4, 1.9), hr=(1.95, -.2, .4), bl=(1, 0, -.2), br=(0, 0, -1), waist=(-20, 0, 8), neck=(-10, 0, 0), head=(-14, 0, 10), hip=(0, 0, .04), sk=(16, 22, 30)), 'out'), (5.45, dict(waist=(-22, 0, 8), sk=(12, 18, 26))), (6.4, K(BOW, spin=2160))], back=False)
    def breath(t, c): q = 2 * pi * t / 2; c['waist'][0] += 2 * sin(q); c['hip'][2] += .03 * sin(q); c['neck'][0] += 2 * sin(q - .5); c['lean'][1] += .8 * sin(q * 3)
    a.clip('stun', 2.0, [(0, K(BOW))], loop=True, add=breath)
    # quick steps out of the way, to where she looks from
    a.clip('step', .9, [(.14, K(CLOSE, hip=(0, 0, -.35), lean=(8, 0), waist=(8, 0, 0))), (.24, K(ARAB, SIDE, hip=(0, 0, .02), lean=(-16, 0), waist=(-6, 0, 0), hl=(1.5, -1.3, .3), hr=(1.5, -1.3, .3), sk=(-16, -14, -8))), (.55, K(lean=(-12, 0))), (.74, K(PASSE, lean=(4, 0), hip=(0, 0, -.06)))], back=True)
    a.clip('intro', 6.2, [(0, K(BUD, spin=0)), (.5, K(BUD, spin=0)), (1.9, K(CLOSE, spin=300, head=(20, 0, 0))), (2.0, {'sk': (-74, -58, -34)}), (2.35, K(LOWC, waist=(6, 0, 0), neck=(8, 0, 0), head=(12, 0, 0), sk=(-70, -50, 4), spin=390)), (2.8, {'sk': (-60, 4, 10), 'spin': 480}), (3.2, K(SIDE, PASSE, sk=(16, 14, 16), spin=600, waist=(-10, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0))), (3.55, K(OVER, sk=(6, 6, 8), spin=700)), (4.3, K(OVER, spin=720, waist=(-6, 0, 0), neck=(0, 0, 0), head=(6, 0, 0))), (4.75, K(ATTI, hl=(1.9, -.3, .7), hr=(-.3, -1.0, -.2), bl=(0, 0, -1), br=(1, 0, -.3), waist=(12, 0, 14), neck=(6, 0, 0), head=(14, 0, -10), hip=(0, 0, -.30))), (5.4, K(hip=(0, 0, -.32), waist=(14, 0, 14)))], start=K(BUD), back=True)
    # the calm mask cracks away: hands over the face, 1.15 the head snaps round (js), she laughs
    a.clip('phase', 3.0, [(.30, K(CLOSE, waist=(16, 0, 0), hip=(0, 0, -.2), hl=(-.38, -.62, 1.05), hr=(-.38, -.62, 1.05), bl=(1, -.2, -.6), br=(1, -.2, -.6), hdl=(-.1, .3, .7), hdr=(-.1, .3, .7), neck=(14, 0, 0), head=(12, 0, 0), sk=(-46, -40, -28))), (1.05, dict(waist=(22, 0, 6), hip=(0, 0, -.34), head=(16, 8, 0))), (1.25, K(ATTI, SIDE, hl=(1.7, .5, 1.25), hr=(1.7, .5, 1.25), bl=(0, -.4, -1), br=(0, -.4, -1), waist=(-28, 0, 0), neck=(-16, 0, 0), head=(-18, 0, 0), hip=(0, 0, .04), sk=(30, 38, 48)), 'in'), (2.3, dict(waist=(-22, 0, 0), sk=(20, 26, 34)))], add=lambda t, c: (c['neck'].__setitem__(1, c['neck'][1] + (5 * sin(t * 34) if .5 < t < 1.1 or 1.4 < t < 2.4 else 0)), c['waist'].__setitem__(1, c['waist'][1] + (3 * sin(t * 26) if 1.4 < t < 2.4 else 0))))
    # a music box that runs down; a last arabesque; then js breaks her from the needle to the crown (4.6 - 6.2)
    a.clip('die', 8.0, [(0, K(PASSE)), (.25, K(CLOSE, lean=(-10, 6), waist=(-16, 0, 0), head=(-14, 0, 0), hl=(1.6, -.8, .9), hr=(1.5, .6, .2))), (.7, K(OVER, PASSE, lean=(3, -4), waist=(0, 0, 0), head=(4, 0, 0), sk=(4, 10, 16), spin=90)), (1.6, {'spin@lin': 560, 'lean': (-3, 4)}), (2.5, {'spin': 850, 'lean': (4, -3), **SIDE}), (3.2, {'spin': 985, 'lean': (-4, 4), 'hl': (1.6, -.8, -.4), 'hr': (1.7, .1, .5)}), (3.6, {'spin': 1000}), (4.4, K(ARAB, spin=1080, lean=(0, 0), waist=(-14, 0, 0), neck=(-6, 0, 0), head=(-2, 0, 8), hl=(.55, -1.6, 1.45), bl=(.6, 0, -1), hdl=(0, -.4, .4), hr=(1.85, .5, .1), br=(0, 0, -1), sk=(4, 2, 0))), (8.0, {'spin': 1080})], back=False)


def stone():
    """the prism on the ice, 3.2 m: white glass with three burning edges in golden claws on dark crystals; its lens looks to -Y"""
    m = Model('prism_stone'); r = .66; q = [way(a, 0) for a in (180, 60, -60)]
    m.add(loft([R((0, 0, 0), .74, turn=5), R((0, 0, .15), .84, turn=18), R((0, 0, .40), .52, turn=30), R((0, 0, .66), .26)], 7, NAV, flat=True, jit=.04))
    for i in range(7):
        d = way(360 / 7 * i + 20, 0); h = (.78, .46, .96, .52, .66, .44, .84)[i]; m.add(crystal(d * .40 + V((0, 0, .04)), d * (.80 + .10 * (i % 3)) + V((0, 0, h)), .17, 5, .5, .6, (NAV, ICE, IND, MAG, NAV, ICE, IND)[i], i))
    p = hull([V((d.x * r * k, d.y * r * k, z)) for d in q for k, z in ((.22, .60), (1, 1.18), (1, 2.38), (.50, 2.86))] + [V((0, .04, 3.18))], ICE); p.cut((0, 0, 1.36), (.35, .1, -1), PNK); p.cut((0, 0, .98), (-.3, .1, -1), MAG); p.cut((0, 0, 2.52), (.35, -.1, 1), PALE); m.add(p)
    for d, c in zip(q, (VG, PG, CG)): m.add(hull([V((d.x * k, d.y * k, z)) + V((-d.y, d.x, 0)) * e for k, z, e in ((r + .035, 1.22, 0), (r + .035, 2.34, 0), (r - .05, 1.16, .05), (r - .05, 1.16, -.05), (r - .05, 2.40, .05), (r - .05, 2.40, -.05), (r * .64, 2.72, 0))], c)); m.add(spike(d * .52 + V((0, 0, .34)), d * .70 + V((0, 0, 1.46)), .12, 5, d * .24, 4, SIL, turn=20))
    m.add(ring(.25, .045, 8, 4, SIL, .05).rot(90, 0, 0).move(0, -.35, 1.78)); m.add(gem(.19, .20, 7, col=CG).rot(90, 0, 0).move(0, -.37, 1.78)); return m.build(reach=.6)


def fallen_mask():
    """the calm mask alone, for the end: it falls on the ice"""
    m = Model('mask_calm'); m.add(mask(False)); p = mask(False); p.map(lambda v: V((v.x * .93, v.y * .88 + .012, v.z * .95))).paint(NAV); bmesh.ops.reverse_faces(p.bm, faces=p.bm.faces); m.add(p); return m.build(reach=.2, ground=False)


if __name__ == '__main__':
    stone(); fallen_mask(); export('b_prismstone', clips=False); reset()
    rig = build(); clips(Act(rig, solve, BASE, chains, (.4, .006), [b for b in rig.head if b[:3] in ('arm', 'han', 'sas')])); export('b_prism')

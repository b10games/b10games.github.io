"""Frostweaver (region 3): a lady in a hoop skirt - and the hoops are her legs. Spins golden thread, wears a frozen veil, keeps her needles in her bun. -> assets/f_frostweaver.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

NIGHT, NIGHT_L, NIGHT_D, MINT, TEAL, DEEP = C('#2c3390', 'satin'), C('#4a5bd0', 'satin'), C('#171a4e', 'satin'), C('#eafff4', 'satin'), C('#2fc4bd', 'satin'), C('#1b5fa8', 'satin')
PORC, GOLD_, GOLDD, NEEDLE, GLOW, ROSE, EYE_ = '#fff0e4', C('#ffcb45', 'gold'), C('#b9702a', 'gold'), C('#d8fff6', 'glow'), C('#b8fff2', 'glow'), C('#ff3f8e', 'gem'), C('#c8fffa', 'hot')
LEGS = [(i, s, x, a) for i, a in enumerate((-60, -2, 56)) for s, x in (('L', 1), ('R', -1))]          # number, side, sign, direction (0 = to its left, -90 = to the front)
HR, KR, FR_, HZ = .13, .50, .66, 1.27
def rad3(a, x, r, z): return V((cos(rad(a)) * r * x, sin(rad(a)) * r, z))
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('hips', 'root', (0, 0, 1.27), (0, 0, 1.40)), ('spindle', 'hips', (0, 0, 1.20), (0, 0, .30)), ('torso', 'hips', (0, 0, 1.36), (0, 0, 1.76)), ('head', 'torso', (0, 0, 1.84), (0, 0, 2.20)),
         ('pinsA', 'head', (0, .09, 2.30), (0, .09, 2.75)), ('pinsB', 'head', (0, .09, 2.30), (0, .12, 2.70)), ('flake', 'torso', (0, -.44, 1.52), (0, -.44, 1.80)),
         ('veil1', 'head', (0, .10, 2.24), (0, .24, 1.78)), ('veil2', 'veil1', (0, .24, 1.78), (0, .40, 1.20)), ('veil3', 'veil2', (0, .40, 1.20), (0, .70, .55))]
for s, x in (('L', 1), ('R', -1)): BONES += [('arm%s1' % s, 'torso', (.15 * x, 0, 1.72), (.33 * x, -.02, 1.47)), ('arm%s2' % s, 'arm%s1' % s, (.33 * x, -.02, 1.47), (.24 * x, -.36, 1.50))]
for i, s, x, a in LEGS:
    BONES += [('leg%d_%s1' % (i, s), 'hips', rad3(a, x, HR, HZ), rad3(a, x, KR, 1.19)), ('leg%d_%s2' % (i, s), 'leg%d_%s1' % (i, s), rad3(a, x, KR, 1.19), rad3(a, x, FR_, .02)), ('tip%d%s' % (i, s), 'leg%d_%s2' % (i, s), rad3(a, x, FR_, .02), rad3(a, x, FR_ + .02, -.05))]
rig = Puppet(BONES, soft={'veil1': (1.7, .35, 14, 30), 'veil2': (1.4, .28, 14, 40), 'veil3': (1.2, .24, 12, 50)}); m = Model('frostweaver')

def wound(rings, n, a, b):
    """thread wound round something: twisted columns in two colours"""
    p = loft(rings, n, a, flat=True); p.bm.faces.ensure_lookup_table()
    for j, f in enumerate(p.bm.faces): f[p.lay] = kb._paint_id(a if j % 2 else b)
    return p
# --- the hoops: needles that arch out of her waist
for i in range(3):
    a = (-60, -2, 56)[i]; h, k, f = rad3(a, 1, HR, HZ), rad3(a, 1, KR, 1.19), rad3(a, 1, FR_, 0); u = rad3(a, 1, 1, 0); t = V((-u.y, u.x, 0))
    m.both(tube([h, h.lerp(k, .5) + V((0, 0, .055)), k], [.040, .046, .036], 5, NIGHT_L, cap0=False), 'leg%d_L1' % i)
    l = loft([R(k + V((0, 0, .02)), .036), R(k.lerp(f, .16) + u * .035, .056, turn=20), R(k.lerp(f, .45) + u * .025, .040, turn=35), R(k.lerp(f, .62) + u * .01, .034, turn=45, col=MINT, zig=.035), R(f, 0)], 6, NIGHT, cap0=False); m.both(l, 'leg%d_L2' % i)
    m.both(hull([k + u * .085, k - u * .035, k + V((0, 0, .075)) + u * .02, k - V((0, 0, .11)) + u * .045, k + t * .055, k - t * .055]), 'leg%d_L2' % i).paint(GOLD_)
# --- the skirt: long petals of frozen lace, short dark ones over them
for j in range(12):
    a = -60 + j * 30 - (0 if j % 2 else 0); up = j % 2 == 0; r1, z1, r2, z2, w = (.36, 1.365, .60, 1.13, .115) if up else (.33, 1.28, .52, .88, .10); u = V((cos(rad(a)), sin(rad(a)), 0)); t = V((-u.y, u.x, 0)); q = lambda r, z, s: u * r + t * s + V((0, 0, z))
    p = hull([q(.10, 1.41, .045), q(.10, 1.41, -.045), q(.10, 1.36, .04), q(.10, 1.36, -.04), q(r1, z1, w), q(r1, z1, -w), q(r1 + .03, z1 + .035, 0), q(r1 - .03, z1 - .03, 0), q(r2, z2, 0)], NIGHT_L if up else MINT)
    if up: p.cut(q(r1 + .10, z1 - .06, 0), u - V((0, 0, .7)), MINT)
    else: p.cut(q(r1 + .09, z1 - .14, 0), u * .6 - V((0, 0, 1)), TEAL)
    m.add(p, 'hips')
m.add(loft([R((0, 0, 1.18), .09), R((0, 0, 1.26), .145, turn=20), R((0, 0, 1.31), .11)], 8, NIGHT_D), 'hips'); m.add(loft([R((0, 0, 1.385), .125, .115), R((0, 0, 1.43), .10, .095, turn=22)], 8, GOLD_), 'hips')
# --- the spindle under it: golden thread, a whorl, a point
m.add(wound([R((0, 0, 1.17), .05), R((0, 0, 1.08), .145, turn=30), R((0, 0, .95), .225, turn=62), R((0, 0, .80), .215, turn=95), R((0, 0, .66), .13, turn=128), R((0, 0, .58), .06, turn=150)], 10, GOLD_, GOLDD), 'spindle')
m.add(loft([R((0, 0, .60), .05), R((0, 0, .575), .15, turn=0), R((0, 0, .545), .13, turn=0), R((0, 0, .52), .045), R((0, 0, .24), 0)], 6, NIGHT_L).paint(MINT, lambda c, n: c.z < .52), 'spindle')
# --- a corset, a light front panel, a brooch, shoulders of ice
m.add(loft([R((0, 0, 1.37), .095, .088), R((0, 0, 1.43), .070, .066, turn=15), R((0, -.005, 1.56), .108, .098), R((0, -.012, 1.665), .160, .128, turn=12), R((0, 0, 1.76), .140, .092), R((0, 0, 1.815), .055, .052)], 8, NIGHT), 'torso')
m.add(hull([(0, -.085, 1.40), (.035, -.108, 1.54), (-.035, -.108, 1.54), (.075, -.142, 1.67), (-.075, -.142, 1.67), (0, -.168, 1.665), (0, -.125, 1.53), (.045, -.105, 1.745), (-.045, -.105, 1.745), (0, -.06, 1.60)], MINT), 'torso')
m.add(gem(.042, .06, 6, (0, 0, 0), ROSE).rot(90, 0, 0).move(0, -.158, 1.715), 'torso'); m.add(tube([(0, 0, 1.79), (0, -.005, 1.90)], [.045, .040], 6, PORC, cap0=False, cap1=False), {'torso': .5, 'head': .5})
for q, w, l in (((.115, .0, 1.76), .07, (.30, .03, 1.93)), ((.14, -.03, 1.74), .055, (.34, -.05, 1.79)), ((.10, .06, 1.76), .055, (.22, .14, 1.92))): m.both(spike(q, l, w, 4, segs=2, col=TEAL, tipcol=MINT, at=.5, bend=(0, 0, .02), flat=.6), 'torso')
# --- arms: thin, with wide sleeves and thimbles
m.both(tube([(.13, 0, 1.73), (.24, .0, 1.60), (.335, -.02, 1.465)], [.040, .034, .030], 5, NIGHT, cap0=False), 'armL1'); m.both(loft([R((.33, -.02, 1.47), .030), R((.30, -.15, 1.475), .042, turn=20), R((.265, -.27, 1.475), .085, .10, turn=30), R((.262, -.265, 1.475), .03)], 6, NIGHT_L, cap1=False).paint(TEAL, lambda c, n: c.y < -.21), 'armL2')
m.both(tube([(.28, -.22, 1.48), (.245, -.35, 1.50)], [.022, .026], 5, PORC, cap0=False), 'armL2')
for dx, dz, l in ((-.030, .035, .15), (.006, .0, .17), (.030, -.04, .13)): m.both(spike((.243 + dx * .4, -.335, 1.50 + dz * .4), (.232 + dx * 1.4, -.35 - l, 1.51 + dz), .016, 4, segs=2, col=PORC, tipcol=GOLD_, at=.5, bend=(0, 0, .012)), 'armL2')
# --- the head: a porcelain mask under a dark hood, long lashes, a comb, a bun of thread
m.add(hull([(.095, .01, 1.98), (-.095, .01, 1.98), (.115, .02, 2.12), (-.115, .02, 2.12), (.075, -.03, 2.235), (-.075, -.03, 2.235), (0, .13, 2.10), (0, .07, 1.92), (.05, .09, 2.22), (-.05, .09, 2.22), (.07, -.05, 1.95), (-.07, -.05, 1.95)], NIGHT_D), 'head')
m.add(hull([(0, -.112, 1.888), (.030, -.105, 1.895), (-.030, -.105, 1.895), (.082, -.080, 2.01), (-.082, -.080, 2.01), (.092, -.050, 2.11), (-.092, -.050, 2.11), (.060, -.070, 2.205), (-.060, -.070, 2.205), (0, -.118, 2.13), (0, -.125, 2.02), (.05, 0, 1.96), (-.05, 0, 1.96)], PORC), 'head')
m.add(hull([(0, -.155, 2.015), (.014, -.118, 2.01), (-.014, -.118, 2.01), (0, -.112, 2.09)], PORC), 'head'); m.add(tile([(-.022, .002), (0, .010), (.022, .002), (0, -.014)], 0, 0, C('#c02a63', 'satin')).move(0, -.129, 1.952), 'head')
for s in (1, -1):
    e = join(tile([(-.034, -.004), (0, -.017), (.038, .004), (.052, .024), (.010, .014)], 0, 0, EYE_), tile([(-.040, .004), (.010, .017), (.054, .028), (.088, .052), (.050, .040), (.0, .031)], 0, 0, NIGHT_D).move(0, -.003, 0))
    if s < 0: flip(e)
    m.add(e.rot(0, 0, 24 * s).move(.046 * s, -.119, 2.060), 'head')
for a, l in ((-38, .10), (0, .16), (38, .10)): m.add(spike((0, -.058, 2.19), (0, -.075, 2.23 + l), .030, 4, segs=1, col=GOLD_, flat=.6).rot(0, a, 0, about=(0, -.06, 2.13)), 'head')
m.add(gem(.026, .04, 5, (0, 0, 0), ROSE).rot(90, 0, 0).move(0, -.094, 2.225), 'head')
m.add(wound([R((0, .09, 2.17), .05), R((0, .09, 2.225), .125, turn=26), R((0, .09, 2.31), .140, turn=56), R((0, .09, 2.39), .095, turn=84), R((0, .09, 2.43), 0)], 8, GOLD_, GOLDD).rot(-16, 0, 0, about=(0, .09, 2.28)), 'head')
def pin(a, l, b): m.add(join(loft([R((0, .09, 2.36), .013), R((0, .09, 2.62), .020, turn=30), R((0, .09, 2.36 + l), 0)], 4, NEEDLE)).rot(-14, a, 0, about=(0, .09, 2.27)), b)
for a, l in ((-52, .42), (0, .52), (52, .42)): pin(a, l, 'pinsA')
for a, l in ((-27, .46), (27, .46)): pin(a, l, 'pinsB')
# --- the veil: frozen lace that hangs from the bun, jagged borders, icicles at the hem
rows = [(2.33, .10, .17, 0), (2.08, .20, .215, .06), (1.72, .30, .29, .10), (1.28, .40, .41, .14), (.84, .50, .60, .16), (.56, .57, .76, .16)]; ve = Part(bmesh.new(), None); bm = ve.bm; g = []
for j, (z, w, y, c) in enumerate(rows):
    r = []
    for i in range(7):
        u = (i - 3) / 3; zz = z + (0 if j < 1 or j > 4 else (.05 if (i + j) % 2 else -.05)) - (0 if j < 5 else (.0, .20, .02, .27, .02, .20, .0)[i]); r.append(bm.verts.new((u * w, y - c * 1.6 * u * u + (.018 if i % 2 else -.018) * (j > 0), zz)))
    g.append(r)
cols = [MINT, MINT, TEAL, TEAL, DEEP]
for j in range(5):
    for i in range(6):
        a, b, c, d = g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]
        for t in (((a, b, c), (a, c, d)) if (i + j) % 2 else ((a, b, d), (b, c, d))): f = bm.faces.new(t); f[ve.lay] = kb._paint_id(cols[min(4, j + (1 if (t[2] is d and t[0] is a or t[1] is c) and j in (1, 3) and i % 2 else 0))])
bm.normal_update(); m.add(ve, along(rig.seg('veil1', 'veil2', 'veil3'), .45)); m.add(loft([R((0, .11, 2.35), .11, .05), R((0, .15, 2.30), .13, .06)], 6, GOLD_).scale(1, .8, .5, about=(0, .13, 2.33)), 'head')
# --- the woven star, only there while she casts
bm = bmesh.new(); o = [bm.verts.new((cos(rad(60 * k + a)) * r, -.44, 1.52 + sin(rad(60 * k + a)) * r)) for k in range(6) for a, r in ((-30, .07), (-18, .22), (-13, .13), (-4, .17), (0, .33), (4, .17), (13, .13), (18, .22))]; c = bm.verts.new((0, -.465, 1.52))
for i in range(48): bm.faces.new((o[i], o[(i + 1) % 48], c))
bm.normal_update(); m.add(Part(bm, GLOW), 'flake')
rig.bind(m.build(ao=.55, reach=.5))

# ------------------------------------------------------------------ clips. Needle tips are led by goals (metres from their place at rest)
S = lambda u: sin(2 * pi * u); T = (0, 0, 0); Z = .01
TIPS = [('tip%d%s' % (i, s), 'leg%d_%s1' % (i, s), i, x, a, rad3(a, x, FR_, 0), k) for k, (i, s, x, a) in enumerate(LEGS)]; ORDER = {0: 0, 2: 1, 4: 2, 5: 3, 3: 4, 1: 5}       # round the skirt
def H(x=0, y=0, z=0, rx=0, ry=0, rz=0): return {'hips': {'l': (x, y, z), 'r': (rx, ry, rz)}}
def arms(up=0, fw=0, eu=0, ef=0, tw=0, r=None):
    o = {}
    for s, x, q in (('L', -1, (up, fw, eu, ef, tw)), ('R', 1, r or (up, fw, eu, ef, tw))): o['arm%s1' % s] = (q[4], q[0] * x, q[1] * x); o['arm%s2' % s] = (q[2], 0, q[3] * x)
    return o
OFF = {'flake': {'s': Z, 'r': T, 'l': T}}; PINS = {'pinsA': {'s': 1, 'l': T, 'r': T}, 'pinsB': {'s': 1, 'l': T, 'r': T}}; REST = {**H(), 'torso': T, 'head': T, **arms(), **OFF, **PINS}
def turn(dur, n): return [(0, {'spindle': {'r': T, 'e': 'lin'}}), (dur, {'spindle': {'r': (0, 0, 360 * n), 'e': 'lin'}})]
def tips(f): return {n: (lambda t, i=i, x=x, a=a, r=r, k=k: f(t, i, x, a, r, k)) for n, _, i, x, a, r, k in TIPS}
def raised(phi): return {b: (phi * sin(rad(a)) * 1.0, -phi * cos(rad(a)) * x, 0) for _, b, i, x, a, r, k in TIPS}
def tap(t, D, k, much=.10): u = (t / D * 3 - ORDER[k] / 6 * 3) % 3; return much * sin(pi * min(1, u / .5)) if u < .5 else 0

# knits: the hands go up and down, one needle after the other taps the floor
D = 2.4
rig.act('idle', D, [*turn(D, 1), (0, {**REST, **H(.03, 0, .0, 0, 2, 5), 'torso': (0, -3, -5), 'head': (6, 4, 8)}), (D * .5, {**H(-.03, 0, .02, 0, -2, -5), 'torso': (-3, 3, 5), 'head': (6, -4, -10)}), *[(D * i / 8, arms(0, 0, (9, -9)[i % 2], (5, -2)[i % 2], 0, (0, 0, (-9, 9)[i % 2], (-2, 5)[i % 2], 0))) for i in range(9)]], loop=True, feet=tips(lambda t, i, x, a, r, k: (0, 0, tap(t, D, k))))
# hurries along on her points, the rest of her stands quite still
D = .46
def bourree(t, i, x, a, r, k):
    v = stride(2.2, D, .6, .13, ORDER[k] / 6)(t); return (v[0], v[1], v[2])
rig.act('move', D * 2, [*turn(D * 2, 1), (0, {**REST, **H(0, -.03, .01, 6, 1.5, 2), 'torso': (-3, -1, -2), 'head': (2, 0, 3), **arms(16, -26, 0, -24, 0)}), (D, {**H(0, -.03, .01, 6, -1.5, -2), 'torso': (-3, 1, 2), 'head': (2, 0, -3), **arms(20, -22, 6, -28, 0)})], loop=True, wind=(0, .10, .02), feet=tips(bourree))
# takes the needles out of her bun and throws them: three (.82), two (1.42). Then she has none until they have grown again (2.5)
def plant(back=0):                                    # small steps: she stands on her points, the front ones give way when she leans
    return tips(lambda t, i, x, a, r, k: (0, 0, tap(t, 1.6, k, .07)))
rig.act('needles', 3.0, [*turn(3.0, 2), (0, REST), (.26, {**H(0, .04, .05, -5), 'torso': (-8, 0, 0), 'head': (12, 0, 0), **arms(78, 20, -62, 10), 'pinsA': {'l': (0, 0, .10)}}, 'out'), (.44, {'pinsA': {'l': (0, -.05, .42), 's': 1.45, 'r': T}, **arms(96, 10, -34, 0), 'head': (-4, 0, 0)}, 'back'), (.62, {'pinsA': {'l': (0, .02, .50), 'r': (76, 0, 0), 's': 1.6}, **H(0, .10, .04, -9), 'torso': (-14, 0, 0)}, 'inout'), (.78, {'pinsA': {'l': (0, .20, .52), 'r': (90, 0, 0), 's': 1.7}, 'torso': (-17, 0, 0), 'head': (10, 0, 0)}),
    (.84, {**H(0, -.12, -.10, 10), 'torso': (18, 0, 0), 'head': (-16, 0, 0), **arms(24, 40, -18, 12), 'pinsA': {'l': (0, -1.15, .30), 'r': (92, 0, 0), 's': (.9, 2.0, .9)}}, 'snap'), (.88, {'pinsA': {'l': (0, -1.7, .20), 's': Z}}, 'lin'), (1.0, {**H(0, -.08, -.06, 6), 'pinsB': {'l': T, 's': 1, 'r': T}}), (1.14, {**H(0, .04, .04, -5), 'torso': (-8, 0, 0), 'head': (6, 0, 0), **arms(92, 12, -40, 0), 'pinsB': {'l': (0, -.05, .42), 's': 1.45}}, 'out'), (1.36, {'pinsB': {'l': (0, .20, .52), 'r': (90, 0, 0), 's': 1.7}, **H(0, .12, .02, -10), 'torso': (-17, 0, 0), 'head': (10, 0, 0)}, 'inout'),
    (1.44, {**H(0, -.16, -.14, 13), 'torso': (22, 0, 0), 'head': (-20, 0, 0), **arms(14, 46, -10, 14), 'pinsB': {'l': (0, -1.15, .26), 'r': (92, 0, 0), 's': (.9, 2.0, .9)}}, 'snap'), (1.48, {'pinsB': {'l': (0, -1.7, .16), 's': Z}}, 'lin'), (1.62, {**H(0, -.14, -.16, 12), 'torso': (18, 0, 0), 'head': (4, 0, 0), 'veil1': (-20, 0, 0)}), (1.86, {**H(0, -.02, -.10, 4), 'torso': (8, 0, 0), 'head': (14, 8, 18), 'veil1': T, **arms(70, 24, -66, 10, 0, (-6, 10, 20, 0, 0))}), (2.10, {'head': (12, -8, -18), **arms(0, 0, 0, 0, 0, (74, 24, -66, 10, 0))}), (2.34, {'head': (4, 0, 0), **arms(-4, 0, 6, 0), **H(0, 0, -.05)}),
    (2.44, {'pinsA': {'l': T, 'r': T, 's': Z}, 'pinsB': {'l': T, 'r': T, 's': Z}}, 'hold'), (2.62, {'pinsA': {'s': 1}, 'pinsB': {'s': Z}, 'head': (-8, 0, 0), **H(0, 0, .03, -3)}, 'back'), (2.76, {'pinsB': {'s': 1}}, 'back'), (3.0, REST)], feet=plant())
# weaves a star of frost between her hands (- 1.0) and lays it on the floor
rig.act('weave', 2.5, [*turn(2.5, 7), (0, REST), (.24, {**H(0, .03, .06, -6), 'torso': (-10, 0, 0), 'head': (4, 0, 0), **arms(58, -10, -10, -16), 'flake': {'s': Z, 'l': T, 'r': T}}, 'out')] + [(.24 + .13 * i, {**arms(*((52, 24, -34, 10) if i % 2 else (18, 30, 26, 14)), 0, ((18, 30, 26, 14, 0) if i % 2 else (52, 24, -34, 10, 0))), 'flake': {'s': .16 + .19 * i, 'l': (0, -.06, .02 * i), 'r': (0, 62 * i, 0)}, 'torso': (-6 - i, 0, 7 * (-1) ** i), 'head': (8, 5 * (-1) ** i, 0)}) for i in range(1, 6)] +
    [(1.0, {**H(0, .08, .12, -9), 'torso': (-16, 0, 0), 'head': (6, 0, 0), **arms(84, 26, -30, 6), 'flake': {'s': 1.35, 'l': (0, .10, .42), 'r': (-20, 420, 0)}}, 'out'), (1.08, {**H(0, -.12, -.20, 12), 'torso': (24, 0, 0), 'head': (-10, 0, 0), **arms(-6, 40, 26, 0), 'flake': {'s': 1.9, 'l': (0, -.9, -1.0), 'r': (84, 470, 0)}}, 'snap'), (1.14, {'flake': {'s': Z, 'l': (0, -1.2, -1.3), 'r': (90, 500, 0)}}, 'lin'), (1.36, {**H(0, -.10, -.22, 11), 'torso': (22, 0, 0), 'head': (-4, 0, 0)}), (1.7, {**H(0, 0, -.06, 3), 'torso': (4, 0, 0), 'head': (12, 10, 14), **arms(10, -6, 10, 0)}), (2.1, {'head': (8, -6, -14), 'torso': (0, 0, 0)}), (2.5, REST)], feet=plant())
# somebody is too close: up on her points, a pirouette with all her hoops (.76 - 1.24), and a deep curtsy
def pirouette(t, i, x, a, r, k):
    g = smooth(t / .5) * (1 - smooth((t - .70) / .06)); land = smooth((t - 1.26 - .02 * ORDER[k]) / .12); w = 1 - smooth((t - .72) / .04) if t < 1 else land
    bow = smooth((t - 1.40) / .2) * (1 - smooth((t - 2.0) / .3)); back = (0, .34 * bow, .0) if i == 2 else (0, 0, 0)
    return (-r.x * .62 * g + back[0], -r.y * .62 * g + back[1], .10 * sin(pi * min(1, max(0, (t - .02 * k) / .4))) * (t < .45), 0, 0, 0, w)
LO, HI = {b: T for _, b, *_ in TIPS}, raised(46)
rig.act('twirl', 2.4, [*turn(2.4, 3), (0, {**REST, **LO}), (.46, {**H(0, 0, .16, 0, 0, -36), **arms(112, 30, -40, 20), 'head': (-6, 0, 30), 'torso': (-4, 0, -8)}, 'out'), (.70, {**H(0, 0, .12, 0, 0, -50), 'head': (-4, 0, 44), **LO}), (.80, {**H(0, 0, .34, 0, 0, 40), **arms(20, -20, 0, -40), 'head': (0, 0, -10), **HI}, 'snap'), (1.0, {**H(0, 0, .38, 0, 4, 400), **raised(52)}, 'lin'), (1.24, {**H(0, 0, .16, 0, -4, 760), **raised(40)}, 'out'), (1.40, {**H(0, 0, -.12, 0, 0, 720), **LO, 'head': T, **arms(8, -10, 0, -10)}, 'out'),
    (1.66, {**H(0, .02, -.40, 6, 0, 720), 'torso': (30, 0, 0), 'head': (18, 0, 0), **arms(34, -30, 16, -30), 'veil1': (-34, 0, 0)}, 'inout'), (1.96, {**H(0, .02, -.42, 6, 0, 720), 'torso': (32, 0, 0), 'head': (20, 0, 0), 'veil1': (-36, 0, 0)}), (2.4, {**REST, **H(0, 0, 0, 0, 0, 720), 'veil1': T})], feet=tips(pirouette))
rig.act('hit', .32, [(0, REST), (.05, {**H(0, .15, -.09, -10, 0, 8), 'torso': (-20, 6, 12), 'head': (24, 8, -12), **arms(50, 10, -20, -10), 'pinsA': {'r': (0, 9, 0)}, 'pinsB': {'r': (0, -8, 0)}}, 'snap'), (.17, {**H(0, .03, .02, 3), 'torso': (6, -2, -4), 'head': (-6, 0, 3)}), (.32, REST)], feet=tips(lambda t, *q: T))
# comes down spinning like a closed umbrella - and opens
def umbrella(t, i, x, a, r, k): c = 1 - smooth((t - .46 - .012 * k) / .13); up = .5 - .5 * cos(pi * min(1, t / .36)); return (-r.x * .80 * c, -r.y * .80 * c, 2.6 * (1 - up) + .10 * sin(pi * min(1, max(0, (t - .46) / .16))))
rig.act('spawn', .95, [*turn(.95, 2), (0, {**REST, **H(0, 0, 2.85, 0, 0, -640), **arms(120, 34, -40, 26)}), (.36, H(0, 0, .26, 0, 0, -30), 'inout'), (.44, H(0, 0, .20, 0, 0, 0)), (.60, {**H(0, 0, -.14), **arms(30, -30, 0, -40), 'torso': (6, 0, 0), 'head': (8, 0, 0)}, 'out'), (.74, {**H(0, 0, .05), 'torso': (-5, 0, 0), 'head': (-8, 0, 0)}), (.95, REST)], feet=tips(umbrella))
# on thin ice: all six needles slide apart and she pulls them together again
D = 1.5
rig.act('stun', D, [*turn(D, 1), *[(D * i / 8, {**H(.07 * S(i / 8), .05 * S(i / 8 + .25), -.34 - .05 * S(i / 4), 5 * S(i / 8 + .2), 7 * S(i / 8), 0), 'torso': (10 + 8 * S(i / 8 + .3), -14 * S(i / 8), 0), 'head': (12 * S(i / 8 + .1) + 8, 16 * S(i / 8 - .1), 0), 'veil1': (-16, 0, 0), **arms(46 + 26 * S(i / 4), -10, -10, -30, 0, (46 - 26 * S(i / 4), -10, -10, -30, 0)), **OFF, **PINS}) for i in range(9)]], loop=True, feet=tips(lambda t, i, x, a, r, k: (r.x * (.24 + .20 * S(t / D * 2 + k * .37)), r.y * (.24 + .20 * S(t / D * 2 + k * .37)), .03 * max(0, S(t / D * 4 + k * .3)))))
# the tips have done their work: without them the file is smaller
for act in bpy.data.actions:
    for fc in [q for q in act.fcurves if '"tip' in q.data_path]: act.fcurves.remove(fc)
bpy.context.view_layer.objects.active = rig.obj; bpy.ops.object.mode_set(mode='EDIT')
for n, *_ in TIPS: rig.obj.data.edit_bones.remove(rig.obj.data.edit_bones[n])
bpy.ops.object.mode_set(mode='OBJECT')
export('f_frostweaver')

"""Sandclock (region 4): the king's hourglass. Two eyes sink with the sand, squeeze through the neck - plop - and the glass turns over. Its arms are the hands of a clock, six hours circle round it. Always in a hurry. -> assets/f_sandclock.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

NAVY, NAVY_L, NAVY_D = C('#2a3a9c', 'satin'), C('#4d63d8', 'satin'), C('#161c52', 'satin')
GO, GO_L, GO_D = C('#ffc53a', 'gold'), C('#ffe48a', 'gold'), C('#b96a22', 'gold')
TEAL, TEAL_L, TEAL_D = C('#1fa9a4', 'satin'), C('#7df0d8', 'satin'), C('#0f6d86', 'satin')
SAND, SAND_L, SAND_D = C('#f07f2c', 'gem'), C('#ffab3d', 'soft'), C('#d44a2e', 'gem')          # not brighter: the eyes have to win
HOUR, HOUR_D, ROSE, EYE_, DARK = C('#ffe3ad', 'satin'), C('#d99a5b', 'satin'), C('#ff3f8e', 'gem'), C('#fffbe0', 'hot'), '#2a1440'
Z, HI, RI, ORB = 1.52, .50, 1.0, 1.37                      # middle, height of the sand, the golden ring, the way of the hours
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('float', 'root', (0, 0, Z), (0, 0, Z + .3)), ('clock', 'float', (0, 0, Z), (0, 0, Z + .4)), ('sandA', 'clock', (0, 0, Z), (0, 0, Z + .4)), ('sandB', 'clock', (0, 0, Z - HI), (0, 0, Z - .1)), ('stream', 'clock', (0, 0, Z), (0, 0, Z - HI)),
         ('eyes', 'float', (0, -.30, Z + .37), (0, -.30, Z + .6)), ('hours', 'float', (0, 0, Z), (0, 0, Z + .2)), ('pend', 'float', (0, 0, Z - RI - .02), (0, 0, .12)), ('crown', 'float', (0, 0, Z + RI), (0, 0, Z + RI + .3)),
         ('handL', 'float', (RI + .05, -.05, Z), (RI + .05, -.05, Z - .95)), ('handR', 'float', (-RI - .05, -.05, Z), (-RI - .05, -.05, Z - .62))]
AZ = [-90 + 60 * i for i in range(6)]; UN = [V((cos(rad(a)), sin(rad(a)), 0)) for a in AZ]
for i in range(6): BONES.append(('h%d' % i, 'hours', UN[i] * ORB + V((0, 0, Z)), UN[i] * ORB + V((0, 0, Z + .15))))
rig = Puppet(BONES, soft={}); m = Model('sandclock'); O = dict(turn=22.5); at = lambda p: p.move(0, 0, Z)

# --- the glass: both ends alike, so that it can turn over for ever. Open in front and behind
cap = join(loft([R((0, 0, .54), .36, **O), R((0, 0, .585), .47, col=GO, **O), R((0, 0, .655), .47, zig=.018, col=NAVY, **O), R((0, 0, .74), .33, **O), R((0, 0, .735), .20, col=NAVY_L, **O)], 8, GO_D))
for a in (45, 135, 225, 315): u = V((cos(rad(a)), sin(rad(a)), 0)); join(cap, spike(u * .37 + V((0, 0, .67)), u * .43 + V((0, 0, .88)), .062, 4, segs=1, col=GO))
for s in (0, 180): m.add(at(cap.copy().rot(s, 0, 0)), 'clock')
for a in (45, 135, 225, 315):
    u = V((cos(rad(a)), sin(rad(a)), 0)); m.add(at(tube([u * r + V((0, 0, z)) for r, z in ((.40, .57), (.375, .40), (.12, .05), (.12, -.05), (.375, -.40), (.40, -.57))], [.034, .032, .034, .034, .032, .034], 3, GO, cap0=False, cap1=False)), 'clock')
def pane(sx, out):
    """glass between two ribs, seen from outside or from inside"""
    p = Part(bmesh.new(), None); bm = p.bm; k = 0
    for sz in (1, -1):
        g = [[bm.verts.new((cos(rad(a)) * r * sx, sin(rad(a)) * r, z * sz)) for a in (-45, 0, 45)] for r, z in ((.395, .56), (.365, .39), (.105, .04))]
        for i in range(2):
            for j in range(2):
                q = (g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j])
                for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                    f = bm.faces.new(t); k += 1; f.normal_update(); n = f.normal; c = f.calc_center_median()
                    if (n.x * sx > 0) != out: f.normal_flip()
                    f[p.lay] = kb._paint_id((TEAL_L if (i + j + (t[1] is q[1])) % 3 == 0 else TEAL) if out else (TEAL_D if (i + j) % 2 else TEAL))
    bm.normal_update(); return p
for sx in (1, -1):
    for o in (True, False): m.add(at(pane(sx, o)), 'clock')
m.add(at(loft([R((0, 0, -.065), .125, **O), R((0, 0, 0), .185, **O), R((0, 0, .065), .125, **O)], 8, GO)), 'clock')
for s in (1, -1): m.add(at(tube([(.17 * s, 0, 0), ((RI + .02) * s, 0, 0)], [.036, .036], 4, GO_D, cap0=False, cap1=False)), 'float')
# --- the sand: two cones, tip to tip
heap = loft([R((0, 0, 0), .0), R((0, 0, .06), .062, **O), R((0, 0, .27), .215, zig=.035, col=SAND_L, **O), R((0, 0, HI), .345, **O), R((0, 0, HI - .05), .18, col=SAND_D, turn=0)], 8, SAND, flat=True)
m.add(at(heap.copy()), 'sandA'); m.add(at(heap.copy().rot(180, 0, 0)), 'sandB'); m.add(at(tube([(0, 0, .04), (0, 0, -HI)], [.022, .030], 4, SAND_L, cap0=False)), 'stream')
# --- two eyes and a small worried mouth, tilted like the sand
def face(p, x, z, turn): return p.rot(0, 0, turn).rot(20, 0, 0).move(x, -.335 - (z - .37) * .45, Z + z)
for s in (1, -1):
    e = join(tile([(-.085, -.055), (-.02, -.10), (.075, -.075), (.105, .02), (.085, .095), (-.05, .075), (-.095, .02)], .02, .008, DARK), tile([(-.062, -.035), (-.01, -.070), (.055, -.052), (.078, .022), (.058, .058), (-.045, .036)], 0, 0, EYE_).move(0, -.024, 0), tile([(-.026, -.045), (.012, -.048), (.022, .012), (-.004, .034), (-.030, .016)], 0, 0, DARK).move(-.002, -.028, 0))
    if s < 0: flip(e)
    m.add(face(e, .112 * s, .40, 14 * s), 'eyes')
m.add(face(tile([(-.055, .012), (-.02, .026), (.02, .010), (.055, .026), (.045, -.018), (.0, -.030), (-.045, -.018)], 0, 0, DARK), 0, .235, 0), 'eyes')
# --- the ring that carries it, a crown on top, sun and moon as shoulders
for a0 in (-81, 99): m.add(ring(RI, .050, 9, 4, GO, .062, a0, a0 + 162).rot(90, 0, 0).move(0, 0, Z), 'float')
m.add(at(hull([(x * s, y, z) for s in (1, -1) for y in (-.09, .09) for x, z in ((.17, RI - .05), (.20, RI + .04), (.13, RI + .10), (.10, RI - .09))], NAVY)), 'crown')
for a, l, c in ((0, .30, GO_L), (30, .23, GO), (-30, .23, GO)): m.add(at(spike((0, 0, RI + .06), (0, 0, RI + .08 + l), .072, 4, segs=1, col=c, flat=.7).rot(0, a, 0, about=(0, 0, RI + .02))), 'crown')
m.add(at(gem(.055, .07, 6, (0, 0, 0), ROSE).rot(90, 0, 0).move(0, -.10, RI + .02)), 'crown'); m.add(at(hull([(x * s, y, z) for s in (1, -1) for y in (-.075, .075) for x, z in ((.14, -RI + .05), (.17, -RI - .04), (.08, -RI - .10))], NAVY)), 'float')
def star(n, r0, r1, t, c, e): return plate([((r1 if i % 2 else r0) * sin(rad(180 / n * i)), (r1 if i % 2 else r0) * cos(rad(180 / n * i))) for i in range(2 * n)], t, .012, c, e)
m.add(star(8, .245, .135, .10, GO_L, GO_D).move(RI + .05, -.03, Z), 'float'); m.add(gem(.07, .08, 6, (0, 0, 0), C('#ff7a2e', 'gem')).rot(90, 0, 0).move(RI + .05, -.10, Z), 'float')
m.add(plate([(-.03, .23), (-.15, .17), (-.215, .03), (-.17, -.13), (-.03, -.22), (.12, -.17), (-.02, -.12), (-.075, .0), (-.05, .10), (.05, .18)], .10, .012, TEAL_L, TEAL).move(-RI - .05, -.03, Z), 'float'); m.add(gem(.06, .08, 6, (0, 0, 0), ROSE).rot(90, 0, 0).move(-RI - .05, -.09, Z), 'float')
# --- the hands: the long one is its left arm, the short one its right
def hand(l, w, b, x): m.add(join(plate([(.032, .03), (.024, -l * .50), (w, -l * .64), (w * .55, -l * .76), (0, -l), (-w * .55, -l * .76), (-w, -l * .64), (-.024, -l * .50), (-.032, .03)], .055, .014, NAVY_L, GO), gem(.042, .05, 4, (0, 0, 0), ROSE).rot(90, 0, 0).move(0, -.03, -l * .655)).move(x, -.13, Z), b)
hand(.98, .135, 'handL', RI + .05); hand(.70, .150, 'handR', -RI - .05)
# --- a pendulum
m.add(at(tube([(0, 0, -RI - .02), (0, 0, -RI - .24)], [.020, .020], 4, GO_D, cap0=False, cap1=False)), 'pend'); m.add(star(6, .155, .115, .07, GO, GO_D).move(0, 0, Z - RI - .31), 'pend'); m.add(gem(.06, .06, 6, (0, 0, 0), ROSE).rot(90, 0, 0).move(0, -.045, Z - RI - .31), 'pend')
# --- six hours: tablets of golden stone, cut out of a dial
for i in range(6):
    n = i % 3 + 1; h = hull([(x * s, y, z) for s in (1, -1) for x, y, z in ((.115, -.045, -.15), (.15, -.045, .12), (.09, -.045, .20), (.10, .045, -.13), (.13, .045, .11), (.08, .045, .18))], HOUR).paint(HOUR_D, lambda c, q: abs(q.y) < .8)
    for k in range(n): x = (k - (n - 1) / 2) * .062; join(h, tile([(x - .018, -.095), (x + .018, -.095), (x + .022, .125), (x - .022, .125)], 0, 0, NAVY).move(0, -.049, 0))
    m.add(h.rot(0, 0, AZ[i] + 90).move(UN[i] * ORB + V((0, 0, Z))), 'h%d' % i)
rig.bind(m.build(ao=.5, reach=.5))

# ------------------------------------------------------------------ clips. glass(t) = (half turns so far, how much of the sand has run 0..1); in between everything follows from that
S = lambda u: sin(2 * pi * u); T = (0, 0, 0); N = .012; cl = lambda x: max(0, min(1, x))
def sands(half, u):
    """scales and places of both cones and the stream: the full one is on top, whichever that is"""
    a, b = max(N, (1 - cl(u)) ** (1 / 3)), max(N, cl(u) ** (1 / 3)); k = 0 < u < 1; st = max(N, (1 - b) * 1.0) if k else N; odd = round(half) % 2
    if not odd: return {'sandA': (a, 0), 'sandB': (b, 0), 'stream': ((1 if k else N, 1 if k else N, st), 0)}
    return {'sandA': (b, HI * (1 - b)), 'sandB': (a, HI * (1 - a)), 'stream': ((1 if k else N, 1 if k else N, st), 180)}
def go(name, dur, keys, glass=None, face=None, spin=None, wave=(.13, 1), **k):
    """glass(t) -> (half turns, run); face: 'sink' = the eyes go down with the sand; spin(t) = degrees of the hours; wave = (height, waves) of their way"""
    glass = glass or (lambda t: (0, 0)); spin = spin or (lambda t: 0)
    def add(t, b, r, l, s):
        r, l, s = list(r), list(l), list(s) if isinstance(s, (tuple, list)) else [s] * 3; H, u = glass(t)
        if b == 'clock': return [r[0] + 180 * H, r[1], r[2]], l, s
        if b in ('sandA', 'sandB', 'stream'):
            q, p = sands(H, u)[b]; q = q if isinstance(q, tuple) else (q, q, q); return ([p, 0, 0], l, list(q)) if b == 'stream' else (r, [0, 0, p], list(q))
        if b == 'hours': return [r[0], r[1], r[2] + spin(t)], l, s
        if b[0] == 'h' and b[1:].isdigit(): return r, [l[0], l[1], l[2] + wave[0] * S((AZ[int(b[1:])] + spin(t)) * wave[1] / 360 + .25) * min(1, s[0])], s
        if b == 'eyes' and face:
            v = cl((1 - u) ** (1 / 3)); f = H % 1; hide = 1 - smooth(f / .10) if f < .5 else smooth((f - .86) / .14)
            if u < .93: p = (0, .19 * (1 - v), -.34 * (1 - v)); q = (.42 + .58 * v, 1, .62 + .38 * v)
            else: w = (u - .93) / .07; e = smooth(w); p = (0, .09 - .10 * e, -.20 - .42 * e); q = (.42 + .62 * e - .30 * sin(pi * min(1, w * 1.6)), 1, .74 + .24 * e + .7 * sin(pi * min(1, w * 1.6)))
            if f > .5: p, q = (0, 0, 0), (1, 1, 1)
            return r, [l[i] + p[i] for i in range(3)], [max(N, s[i] * q[i] * (hide if f else 1)) for i in range(3)]
        return None
    rig.act(name, dur, keys, add=add, **k)
def F(z=0, r=T, x=0, y=0, s=1): return {'float': {'l': (x, y, z), 'r': r, 's': s}}
def AR(l, r, fl=0, fr=0): return {'handL': {'r': (-fl, -l, 0), 's': 1}, 'handR': {'r': (-fr, r, 0), 's': 1}}           # the hands: 0 = six o'clock, 90 = outwards, 180 = twelve
HS = {'h%d' % i: {'r': T, 'l': T, 's': 1} for i in range(6)}; REST = {**F(), **AR(24, 24), 'clock': T, 'eyes': {'r': T, 'l': T, 's': 1}, 'pend': T, 'crown': {'l': T, 'r': T}, **HS}
def turns(plan):
    """[(from, to, half turns)], sand running in the pauses"""
    def g(t):
        H = 0; start = 0
        for a, b, n in plan:
            if t < a: return H, (t - start) / (a - start)
            if t < b: return H + n * kb.smooth((t - a) / (b - a)), 1 if round(n * kb.smooth((t - a) / (b - a))) % 2 == 0 else 0
            H += n; start = b
        return H, 0
    return g
def swing(D, n, a): return [(D * i / (2 * n), {'pend': {'r': (0, a * (-1) ** i, 0)}}) for i in range(2 * n + 1)]
# the sand runs, the long hand ticks upwards, a glance at the short one; plop; the glass turns over
D = 5.2; ticks = [(.35 + .42 * i, 24 + 26 * i) for i in range(6)]; K = []
for h in (0, D / 2):
    for i, (t, a) in enumerate(ticks): K += [(h + t - .07, {'handL': (0, -(a - 26 if i else 24), 0)}), (h + t, {'handL': (0, -(a + 5), 0)}, 'snap'), (h + t + .09, {'handL': (0, -a, 0)}), (h + t + .02, {'crown': {'l': (0, 0, .03 if i % 2 else .0), 'r': (0, 5 * (-1) ** i, 0)}}, 'snap')]
    K += [(h + 2.52, {'handL': (0, -10, 0)}, 'in'), (h + 1.5, {'handR': (0, 20, 0)}), (h + 1.9, {'handR': (-20, 74, 0)}), (h + 2.2, {'handR': (-20, 62, 0)}), (h + 2.5, {'handR': (0, 20, 0)})]
go('idle', D, [(0, REST), *[(D * i / 4, F(.07 * (-1) ** i, (3 * (-1) ** i, 0, 4 * (-1) ** (i // 2)))) for i in range(5)], *K, *swing(D, 6, 24), (D, REST)], loop=True, glass=turns([(2.12, 2.56, 1), (4.72, 5.16, 1)]), face='sink', spin=lambda t: 360 * t / D)
# late, late, late: runs without legs
D = 1.92; go('move', D, [(0, {**REST, **F(0, (13, 0, 0))}), *[(D * i / 8, {**F((.0, .08)[i % 2], (13, (6, 0, -6, 0)[i % 4], (7, 0, -7, 0)[i % 4])), **AR(*(((70, 34), (52, 52), (34, 70), (52, 52))[i % 4]), *(((60, -40), (10, 10), (-40, 60), (10, 10))[i % 4])), 'crown': {'l': (0, 0, (.0, .04)[i % 2]), 'r': (-6, 0, 0)}}) for i in range(9)], *swing(D, 4, 20)], loop=True, glass=turns([(.62, .94, 1), (1.58, 1.90, 1)]), face='sink', spin=lambda t: 360 * t / D, wind=(0, .1, 0))
# knocks on its glass: hurry up! (tick .2, tick .42, tick .64) and lets it whirl (.95): faster, everybody
beat = [(1.14 + .19 * i, {**AR(*((150, 60) if i % 2 else (60, 150)), 30, 30), **F(.10 if i % 2 else .02, (4, 7 * (-1) ** i, 0))}) for i in range(5)]
go('hurry', 2.5, [(0, REST), *[(t, {'handR': {'r': (-38, -26, 0)}, **F(-.03, (6, -4, 8))}, 'snap') for t in (.20, .42, .64)], *[(t, {'handR': {'r': (-30, 14, 0)}, **F(.02, (0, -2, 6))}) for t in (.12, .32, .54)], (.12, {'handL': (0, -150, 0)}), (.60, {'handL': (0, -164, 0)}), (.80, {**F(-.16, (10, 0, 0), s=(1.05, 1.05, .94)), **AR(40, 40, 40, 40), 'crown': {'l': (0, 0, -.03)}, 'eyes': {'s': (1, 1, .4)}}), (.95, {**F(.30, (-10, 0, 0), s=(.96, .96, 1.07)), **AR(165, 165, 10, 10), 'crown': {'l': (0, 0, .22), 'r': (0, 0, 0)}, 'eyes': {'s': 1.35}, **{'h%d' % i: {'l': UN[i] * .55 + V((0, 0, .25)), 's': 1.25} for i in range(6)}}, 'back'), *beat, (1.10, {'crown': {'l': T}}, 'in'), (1.5, {'eyes': {'s': 1.15}, **{'h%d' % i: {'l': UN[i] * .30, 's': 1.1} for i in range(6)}}), (2.1, {**F(-.05, (5, 0, 0)), **AR(10, 10), 'eyes': {'s': (1, 1, .75)}, **HS}), (2.5, REST), *swing(2.5, 6, 34)], glass=turns([(.72, 1.9, 6)]), face='sink', spin=lambda t: 720 * smooth((t - .55) / 1.6))
# the hours line up like the dial of a clock; the long hand points at you; one, two, three, four, five, six (.90 + .15 each)
def dial(i, a, y=-1.15, r=.52): return V((sin(rad(a)) * r, y, cos(rad(a)) * r + .10)) - UN[i] * ORB
FIRE, V6 = [.90 + .15 * i for i in range(6)], []
for i in range(6):
    V6 += [(.10 + .05 * i, {'h%d' % i: {'l': T, 'r': T, 's': 1}}), (.42 + .05 * i, {'h%d' % i: {'l': dial(i, 60 * i), 'r': (0, 0, -90 - AZ[i]), 's': 1.1}}, 'out'), (FIRE[i] - .10, {'h%d' % i: {'l': dial(i, 0, -1.05), 's': 1.25}}, 'inout'), (FIRE[i], {'h%d' % i: {'l': dial(i, 0, -1.9, .25), 's': (.8, 1.8, .8)}}, 'in'), (FIRE[i] + .035, {'h%d' % i: {'l': dial(i, 0, -2.6, .15), 's': N}}, 'lin'), (2.34 + .06 * i, {'h%d' % i: {'l': T, 'r': T, 's': N}}, 'hold'), (2.50 + .06 * i, {'h%d' % i: {'s': 1, 'l': T}}, 'back')]
go('hours', 3.0, [(0, REST), *V6, (.35, {**F(.06, (-6, 0, 0)), **AR(150, 60)}, 'out'), (.72, {**F(.08, (-9, 0, -6)), **AR(150, 80, 0, 0), 'eyes': {'s': (1.1, 1, .62)}}), (.88, {'handL': (-88, -4, 0), **F(.04, (6, 0, 4))}, 'back'), *[(f + .03, {**F(.02, (-3, 0, 4), y=.07), 'crown': {'l': (0, 0, .04)}}, 'snap') for f in FIRE], *[(f + .11, {**F(.04, (4, 0, 4), y=0), 'crown': {'l': T}}) for f in FIRE], (1.95, {**F(-.10, (10, 0, 0)), **AR(8, 8), 'eyes': {'s': (1.15, 1, 1.25)}}), (2.15, {**F(-.10, (6, 0, 14)), 'eyes': {'s': (1.1, 1, 1.15), 'l': T}}), (2.38, {**F(-.08, (6, 0, -14)), **AR(40, 40)}), (2.7, {**F(.03, (0, 0, 0)), 'eyes': {'s': 1}}), (3.0, REST), *swing(3.0, 7, 22)], glass=turns([(2.52, 2.92, 2)]), face='sink', wave=(0, 1))
# leans the glass far back - and lets it fall over: DONG (.90). Rings for a while, holds its head
ring_ = [(.98 + .07 * i, F(.03 * (-1) ** i * (1 - i / 13), (0, 7 * (-1) ** i * (1 - i / 13), 0), x=.05 * (-1) ** i * (1 - i / 13))) for i in range(13)]
go('chime', 2.6, [(0, REST), (.30, {**F(.10, (-5, 0, 0)), 'clock': (-34, 0, 0), **AR(80, 80), 'eyes': {'s': (1, 1, .5)}, **{'h%d' % i: {'l': UN[i] * -.30, 's': .9} for i in range(6)}}), (.74, {**F(.16, (-9, 0, 0), s=1.04), 'clock': (-64, 0, 0), **AR(112, 112, 20, 20), 'eyes': {'s': (1, 1, .16)}, **{'h%d' % i: {'l': UN[i] * -.42, 's': .85} for i in range(6)}}), (.90, {**F(-.12, (12, 0, 0), s=(1.06, 1.06, .95)), 'clock': (360, 0, 0), **AR(30, 30, -20, -20), 'eyes': {'s': 1.4}, 'crown': {'l': (0, 0, .26), 'r': (14, 0, 0)}}, 'in'), (.96, {f'h{i}': {'l': UN[i] * 1.25, 's': 1.35} for i in range(6)}, 'snap'), *ring_, (1.12, {**AR(158, 158, 40, 40), 'crown': {'l': T, 'r': T}, 'eyes': {'s': (1.15, 1, .35)}}), (1.45, HS), (1.72, {**AR(152, 152, 40, 40), 'eyes': {'s': (1.1, 1, .4)}}), (1.95, F(-.10, (4, 6, 0))), (2.2, {**AR(20, 20), 'eyes': {'s': 1}, **F(-.02, (0, -3, 0))}), (2.6, {**REST, 'clock': (360, 0, 0)}), *swing(2.6, 5, 40)], spin=lambda t: 360 * smooth((t - .9) / 1.7))
go('hit', .32, [(0, REST), (.05, {**F(-.02, (-16, 7, 10), y=.14, s=(1.05, .95, 1.03)), 'clock': (14, 0, 0), 'crown': {'l': (0, 0, .12), 'r': (-12, 8, 0)}, **AR(74, 60, -20, -10), 'pend': (24, 20, 0), 'eyes': {'s': (1.15, 1, .35)}, **{'h%d' % i: {'l': UN[i] * .14, 's': 1} for i in range(6)}}, 'snap'), (.18, {**F(.02, (5, -2, -3)), 'clock': (-4, 0, 0), 'crown': {'l': T, 'r': T}}), (.32, REST)])
# comes down whirling, small; unfolds; the hours fly in; opens its eyes last
IN = {}
for i in range(6): IN.setdefault('k', []).extend([(0, {'h%d' % i: {'l': UN[i] * 2.4 + V((0, 0, 1.2)), 's': N, 'r': T}}), (.10 + .05 * i, {'h%d' % i: {'l': UN[i] * 2.2 + V((0, 0, 1.0)), 's': .5}}), (.52 + .05 * i, {'h%d' % i: {'l': T, 's': 1}}, 'back')])
go('spawn', .95, [(0, {**REST, **F(2.6, (0, 0, -560), s=.25), **AR(178, 178), 'eyes': {'s': N}, 'pend': (0, 0, 0)}), (.36, {**F(-.22, (0, 0, -40), s=(1.10, 1.10, .92)), 'crown': {'l': (0, 0, -.02)}}, 'in'), (.52, {**F(.10, (-5, 0, 6), s=1), **AR(96, 96), 'crown': {'l': (0, 0, .16)}}, 'out'), (.66, {**AR(14, 14), 'crown': {'l': T}, 'eyes': {'s': N}}, 'in'), (.78, {'eyes': {'s': (1.3, 1, 1.4)}, **F(-.03, (3, 0, 0))}, 'back'), (.95, REST), *[(t, {'pend': (0, a, 0)}) for t, a in ((.36, 0), (.55, 34), (.78, -20))], *IN['k']], glass=lambda t: (2 * smooth((t - .34) / .42), 0), spin=lambda t: 0)
# out of time: everything hangs at half past six, the glass has tipped over
D = 1.6; go('stun', D, [(D * i / 8, {**REST, **F(-.26 + .04 * S(i / 4), (6 * S(i / 8 + .25), 13 * S(i / 8), 8 * S(i / 8 + .1)), x=.08 * S(i / 8)), 'clock': (-40 - 15 * S(i / 8 + .2), 0, 0), **AR(-13 * S(i / 8 - .08), 13 * S(i / 8 - .08)), 'pend': (0, -34 * S(i / 8 - .2), 0), 'eyes': {'r': (0, 24 * S(i / 8 + .3), 0), 's': (1.1, 1, .55 + .2 * S(i / 4)), 'l': (0, 0, -.02)}, 'crown': {'l': (0, 0, .02), 'r': (0, 14 * S(i / 8 - .15), 0)}, **{'h%d' % j: {'l': V((0, 0, -.42 + .10 * S(i / 8 + j / 3))), 'r': (0, 24 * S(i / 8 + j / 6), 0), 's': 1} for j in range(6)}}) for i in range(9)], loop=True, spin=lambda t: 60 * S(t / D))
export('f_sandclock')

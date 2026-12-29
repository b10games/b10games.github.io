"""Clamjaw (The Drowned Court): the keeper of a pearl, and it does nothing else all day. Hops on one foot, shut tight; opens only to bite - and when it is out of breath. -> assets/f_clamjaw.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foe_kit_a import *

DEEP, ROSE, PINK, LIP, NACRE, NACRE_D, MANTLE, MANTLE_L, GUT, PEARL, INK, EYE, KELP, KELP_L = '#7c1450', C('#dd2a68', 'satin'), C('#ff6f9c', 'satin'), '#fff0d2', '#ffc9dc', '#e58bb4', C('#13b3bd', 'satin'), C('#5df0e0', 'satin'), '#33104a', C('#fff2fa', 'glow'), '#23153f', C('#fff36a', 'glow'), '#6fae1c', '#c4f04a'
SEAM, HINGE, OPEN = .92, .60, 58                                       # height of the closed mouth, how far back it turns, how far the lid stands open in the model itself (so that light gets in)
def mesh(pts, faces, inside, out=True):
    """faces = [(indices, colour)]; all of them look away from the point `inside` (or to it)"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); vs = [bm.verts.new(p) for p in pts]
    for f, c in faces: x = bm.faces.new([vs[i] for i in f]); x[lay] = kb._paint_id(c)
    bm.normal_update()
    for f in bm.faces:
        if ((f.calc_center_median() - V(inside)).dot(f.normal) > 0) != out: f.normal_flip()
    bm.normal_update(); return Part(bm, None)

N = 14; ANG = [-140 + 280 * i / N for i in range(N + 1)]
def rib(i, t, z):
    """a point of the shell: t = 0 at the hinge .. 1 at the lip"""
    a = rad(ANG[i]); e = 1 if i % 2 == 0 else -1; k = 1 + .055 * e * t; f = 1 + .10 * max(0, cos(a)) ** 3; return (.99 * sin(a) * t * k, HINGE - t * (HINGE + .84 * f * cos(a) * k) if abs(ANG[i]) < 200 else 0, z + .035 * e * t)
def shell(H, up, cols):
    """one half with ribs like a fan; both lips have the same teeth, so that they close without a gap"""
    s = 1 if up else -1; prof = [(.34, .90), (.62, 1.0), (.84, .70)]; pts = [(0, HINGE + .06, s * .10)]; faces = []; e = lambda i: 1 if i % 2 == 0 else -1; row = lambda k, i: 1 + k * (N + 1) + i
    for t, z in prof: pts += [rib(i, t + .05 * e(i), s * z * H * (.80 + .20 * cos(rad(ANG[i]) * .5) ** 2)) for i in range(N + 1)]
    lip = [rib(i, 1, .085 * e(i) - .035 * e(i)) for i in range(N + 1)]; pts += lip
    for i in range(N):
        faces.append(((0, row(0, i), row(0, i + 1)), cols[0]))
        for k in range(3): a, b, c, d = row(k, i), row(k, i + 1), row(k + 1, i + 1), row(k + 1, i); faces += [((a, b, c), cols[k + 1]), ((a, c, d), cols[k + 1])] if (i + k) % 2 else [((a, b, d), cols[k + 1]), ((b, c, d), cols[k + 1])]
    faces.append(((0, row(0, 0), row(1, 0), row(2, 0), row(3, 0), row(3, N), row(2, N), row(1, N), row(0, N)), cols[0])); o = mesh(pts, faces, (0, 0, -s * .1))
    n = N + 1; pts = lip + [rib(i, .88, .05 * e(i) + s * .05) for i in range(n)] + [rib(i, .60, s * H * .52) for i in range(n)] + [(0, HINGE - .1, s * H * .5)]; faces = []
    for i in range(N): faces += [((i, i + 1, n + i + 1, n + i), cols[4]), ((n + i, n + i + 1, 2 * n + i + 1, 2 * n + i), cols[5]), ((2 * n + i, 2 * n + i + 1, 3 * n), cols[6])]
    return join(o, mesh(pts, faces, (0, 0, -s * .3), False))

S2 = lambda x: (x, HINGE, SEAM)
BONES = [('root', None, (0, 0, 0), (0, 0, .1)), ('foot', 'root', (0, 0, 0), (0, 0, .42)), ('body', 'root', (0, 0, .42), (0, 0, .82)), ('lid', 'body', (0, HINGE, SEAM), (0, HINGE + .4 * sin(rad(-OPEN)), SEAM + .4 * cos(rad(-OPEN)))), ('plume', 'lid', (.50, .40, 1.70), (.92, .98, 1.98)),
         ('tongue', 'body', (0, .20, SEAM - .16), (0, -.55, SEAM - .10)), ('pearl', 'tongue', (0, -.36, SEAM - .06), (0, -.36, SEAM + .22)), ('eyeL', 'body', (.34, -.36, SEAM - .12), (.36, -.44, SEAM + .26)), ('eyeR', 'body', (-.34, -.36, SEAM - .12), (-.36, -.44, SEAM + .26))]
rig = Puppet(BONES, soft={'plume': (2.6, .22, 0, 40)}); m = Model('clamjaw')

m.add(shell(.56, False, [DEEP, DEEP, ROSE, LIP, LIP, MANTLE, GUT]).move(0, 0, SEAM), 'body')
lid = shell(.60, True, [DEEP, ROSE, PINK, LIP, LIP, NACRE, NACRE_D]).move(0, 0, SEAM)
join(lid, hull([(-.34, .50, SEAM + .05), (.34, .50, SEAM + .05), (-.26, .72, SEAM + .10), (.26, .72, SEAM + .10), (-.20, .34, SEAM + .50), (.20, .34, SEAM + .50), (-.17, .62, SEAM + .52), (.17, .62, SEAM + .52), (0, .78, SEAM + .34)], DEEP))      # the knob where the two halves meet
m.add(lid.rot(-OPEN, 0, 0, about=S2(0)), 'lid')

# the soft part: a frill in the lower half, a tongue, and on it the pearl
fr = []; fc = []
for i in range(N + 1):
    e = 1 if i % 2 == 0 else -1; fr += [rib(i, .90, .02), rib(i, .70 + .07 * e, .15 + .05 * e), rib(i, .44, -.10)]
for i in range(1, N - 1): a, b = 3 * i, 3 * i + 3; fc += [((a, b, b + 1, a + 1), MANTLE if i % 2 else MANTLE_L), ((a + 1, b + 1, b + 2, a + 2), GUT)]
m.add(mesh(fr, fc, (0, 0, -.5)).move(0, 0, SEAM - .05), 'body')
m.add(hull([(-.20, .24, 0), (.20, .24, 0), (-.29, -.30, -.02), (.29, -.30, -.02), (-.15, -.62, .0), (.15, -.62, .0), (-.17, .1, .10), (.17, .1, .10), (-.21, -.30, .07), (.21, -.30, .07), (-.10, -.55, .08), (.10, -.55, .08), (0, -.2, -.10)], MANTLE_L).move(0, 0, SEAM - .13), 'tongue')
m.add(gem(.235, .44, 7, col=PEARL, table=.60, up=.46).move(0, -.36, SEAM + .13), 'pearl')

# two eyes that look out as soon as there is a gap
for s, k in ((1, 1.0), (-1, .84)):
    st = tube([(0, .06, -.02), (0, -.02, .12), (0, -.06, .24)], [.085, .06, .085], 5, MANTLE); join(st, hull([(-.13, -.03, .19), (.13, -.03, .19), (-.16, -.05, .32), (.16, -.05, .32), (-.09, -.06, .43), (.09, -.06, .43), (-.10, .10, .22), (.10, .10, .22), (-.12, .11, .36), (.12, .11, .36), (0, .08, .43)], MANTLE_L))
    e = join(tile([(-.125, .02), (-.05, -.065), (.07, -.06), (.135, .03), (.10, .10), (-.09, .115)], 0, 0, EYE), tile([(-.035, -.045), (.03, -.045), (.035, .075), (-.03, .08)], 0, 0, INK).move(0, -.006, 0), hull([(-.17, -.05, .055), (.17, -.05, .10), (-.17, .02, .06), (.17, .02, .11), (-.15, .0, .14), (.15, .0, .17), (0, .08, .15)], INK)).move(0, -.075, .30)
    p = join(st, e).scale(k).rot(6, 0, 10)
    if s < 0: flip(p)
    m.add(p.move(.34 * s, -.36, SEAM - .12), 'eyeL' if s > 0 else 'eyeR')

# one strong foot with two toes
ft = loft([R((0, .03, 0), .46, .50), R((0, .02, .09), .43, .46), R((0, .03, .24), .27, .29, MANTLE_L, zig=.03), R((0, .03, .42), .25, .27)], 10, MANTLE, flat=True, stagger=True, cap0=False, cap1=False); m.add(ft, 'foot')
for x in (-.19, .19): m.add(drop(hull([(x - .17, -.30, 0), (x + .17, -.30, 0), (x - .12, -.66, 0), (x + .12, -.66, 0), (x - .13, -.30, .17), (x + .13, -.30, .17), (x - .08, -.56, .11), (x + .08, -.56, .11)], MANTLE), lambda c, n: n.z < -.95).paint(MANTLE_L, lambda c, n: c.y < -.55), 'foot')

# two feathers of kelp on its hat
for pts, col, rx, rz in (([(-.06, 0), (.07, 0), (.17, .24), (.10, .46), (.24, .74), (.17, .98), (.08, .72), (-.05, .48), (.02, .24)], KELP_L, -62, 40), ([(-.05, 0), (.06, 0), (.10, .22), (-.02, .42), (.06, .66), (-.10, .48), (-.12, .22)], KELP, -80, 78)):
    m.add(plate(pts, .055, .014, col).rot(rx, 0, rz).move(.50, .40, 1.72), 'plume')
rig.bind(m.build(ao=.55, reach=.45))

# ------------------------------------------------------------------ clips
S = lambda u, k=1, o=0: sin(2 * pi * (u * k + o)); T = (0, 0, 0)
def lid_(a, rz=0, ry=0): return {'lid': {'r': (OPEN - a, ry, rz), 'l': T}}                                       # a = how far it is open
def bo(z=0, rx=0, ry=0, rz=0, w=1, h=1, y=0, x=0): return {'body': {'l': (x, y, z), 'r': (rx, ry, rz), 's': (w, w, h)}, 'foot': {'l': (x * .3, y * .3, 0), 's': (1 / max(.6, 1 + z * 1.1) ** .5, 1 / max(.6, 1 + z * 1.1) ** .5, max(.2, 1 + z / .42)), 'r': T}}
def eyes(up=1, look=0, s=1, droop=0): d = -.30 * (1 - up); return {'eyeL': {'l': (0, .16 * (1 - up), d), 'r': (droop, 0, look), 's': s * (.72 + .28 * up)}, 'eyeR': {'l': (0, .16 * (1 - up), d), 'r': (droop, 0, look), 's': s * (.72 + .28 * up)}}
def gulp(out=0, up=0, s=1): return {'tongue': {'l': (0, -.42 * out, -.02 * out), 'r': (14 * out - 30 * up, 0, 0), 's': (1, 1 + .25 * out, 1)}, 'pearl': {'l': (0, -.10 * out, .10 * out), 'r': T, 's': s}}
SHUT = {**bo(), **lid_(0), **eyes(0), **gulp(0, 0, .9)}; PEEK = {**bo(), **lid_(17), **eyes(.55), **gulp(0, 0, .9)}
D = 2.8
rig.act('idle', D, [(0, PEEK), (.5, {**bo(.02, 0, 2), **lid_(20), **eyes(.62, 16)}), (1.05, {**eyes(.62, 16)}), (1.25, {**bo(0, 0, -2), **lid_(18), **eyes(.62, -18)}), (1.8, {**eyes(.6, -18), **lid_(16)}), (1.92, {**bo(-.05, 0, 0, 0, 1.03, .96), **lid_(0), **eyes(0)}, 'in'), (2.12, {**bo(-.02), **lid_(0), **eyes(0)}), (2.4, {**bo(.02), **lid_(17), **eyes(.55, 0)})], loop=True)
rig.act('shut', .9, [(0, SHUT), (.22, {**bo(-.02, 0, 1.4, 0, 1.02, .98)}), (.45, {**bo(0, 0, 0, 0, 1, 1)}), (.68, {**bo(-.02, 0, -1.4, 0, 1.02, .98)})], loop=True)
# one hop: crouches (- .18), in the air .22 - .62, lands on its toes
HOP = [(0, SHUT), (.17, {**bo(-.17, 7, 0, 0, 1.08, .90)}, 'out'), (.26, {**bo(.22, -12, 0, 0, .93, 1.10), 'plume': (-20, 0, 0)}, 'snap'), (.42, {**bo(.04, 4, 0, 0, .98, 1.03), **lid_(5)}), (.60, {**bo(.10, 14), **lid_(8)}), (.70, {**bo(-.19, 9, 0, 0, 1.12, .84), **lid_(0)}, 'in'), (.84, {**bo(.05, -4, 0, 0, .97, 1.04)}), (1.0, SHUT)]
rig.act('move', 1.0, HOP, loop=True)
# opens wider and wider and draws the water in (- .70), leaps .72, shut .88; then it chews on nothing (- 1.25)
rig.act('snap', 1.4, [(0, PEEK), (.16, {**bo(-.12, 6, 0, 0, 1.06, .92), **lid_(4), **eyes(.2)}, 'out'), (.46, {**bo(.05, -16, 0, 0, 1.0, 1.04, .10), **lid_(84), **eyes(1, 0, 1.15), **gulp(0, .8, 1.1)}, 'out'), (.68, {**bo(-.02, -21, 0, 0, 1.05, .98, .16), **lid_(94), **eyes(1, 0, 1.2), **gulp(0, 1, 1.2)}), (.78, {**bo(.16, 10, 0, 0, .93, 1.05, -.12), **lid_(86)}, 'snap'), (.88, {**bo(-.12, 22, 0, 0, 1.13, .86, -.10), **lid_(-2), **eyes(0), **gulp(0, 0, .8)}, 'snap'),
    *[(.96 + .07 * i, {**bo(-.03, 14, 5 if i % 2 else -5, 6 if i % 2 else -6, 1.02, .98), **lid_(5 if i % 2 else 0)}) for i in range(4)], (1.26, {**bo(-.06, 4), **lid_(1)}), (1.4, SHUT)])
# out of breath: the lid flies open, the tongue hangs out and the pearl lies on it (.12 - 1.9)
rig.act('open', 2.3, [(0, SHUT), (.07, {**bo(-.10, 8, 0, 0, 1.08, .92)}, 'out'), (.18, {**bo(.04, -12, 0, 0, .98, 1.04), **lid_(112), **eyes(1, 0, 1.25), **gulp(1, 0, 1.35)}, 'snap'), *[(.36 + .30 * i, {**bo(-.05 if i % 2 else .02, -4 if i % 2 else -9, 3 if i % 4 < 2 else -3, 0, 1.04 if i % 2 else .98, .96 if i % 2 else 1.02), **lid_(96 if i % 2 else 106, 0, 2 if i % 2 else -2), **eyes(.85, 14 if i % 4 < 2 else -14, 1, 24), **gulp(1.1 if i % 2 else .95, 0, 1.3)}) for i in range(6)],
    (2.0, {**bo(-.04, -8), **lid_(98), **eyes(1, 0, 1.1), **gulp(.2, .4, 1.1)}), (2.12, {**bo(-.10, 10, 0, 0, 1.08, .90), **lid_(0), **eyes(0), **gulp(0, 0, .9)}, 'in'), (2.3, SHUT)])
# down it goes to get up high; the flight itself is in the script (.50 - 1.10)
rig.act('stomp', 1.45, [(0, SHUT), (.28, {**bo(-.22, 0, 0, 0, 1.13, .82), 'plume': (20, 0, 0)}, 'out'), (.46, {**bo(-.25, -6, 0, 0, 1.17, .78)}), (.56, {**bo(.30, -10, 0, 0, .88, 1.16)}, 'snap'), (.80, {**bo(.06, 0, 0, 180, .97, 1.03)}), (1.04, {**bo(.12, 0, 0, 360, .94, 1.08)}), (1.12, {**bo(-.27, 0, 0, 360, 1.26, .70), 'plume': (-40, 0, 0)}, 'in'), (1.24, {**bo(.05, 0, 0, 360, .94, 1.08)}), (1.34, {**bo(-.05, 0, 0, 360, 1.04, .96)}), (1.45, {**bo(0, 0, 0, 360)})])
rig.act('hit', .3, [(0, PEEK), (.05, {**bo(-.08, -12, 7, 8, 1.07, .92, .10), **lid_(30), **eyes(.7, 0, 1.2)}, 'snap'), (.15, {**bo(.02, 5, -3, -3, .98, 1.02), **lid_(4), **eyes(.1)}), (.3, PEEK)])
rig.act('spawn', 1.05, [(0, {**SHUT, **bo(-1.9, 0, 0, -160), 'foot': {'l': (0, 0, -1.9), 's': .8, 'r': T}}), (.40, {'body': {'l': (0, 0, .30), 'r': (0, 0, 0), 's': (.92, .92, 1.12)}, 'foot': {'l': (0, 0, .22), 's': (.8, .8, 1.2), 'r': T}, **lid_(0)}, 'out'), (.54, {**bo(-.20, 0, 0, 0, 1.16, .82), **lid_(0)}, 'in'), (.68, {**bo(.05, -8), **lid_(72), **eyes(1, 0, 1.2), **gulp(.2, 0, 1.2)}, 'out'), (.80, {**lid_(66), **eyes(1, 0, 1.1)}), (.88, {**bo(-.06, 6, 0, 0, 1.05, .95), **lid_(0), **eyes(0), **gulp(0, 0, .9)}, 'in'), (1.05, SHUT)])
D = 1.5
rig.act('stun', D, [(D * i / 12, {**bo(-.08 + .02 * S(u, 2), -6 + 5 * S(u, 1, .25), 9 * S(u), 0, 1.05, .95), **lid_(74 + 14 * S(u, 2), 5 * S(u, 1, .1)), **eyes(.8, 22 * S(u), .95, 40), **gulp(.9 + .1 * S(u, 2), 0, 1.15)}) for i in range(13) for u in (i / 12,)], loop=True)
export('f_clamjaw')

"""The chainball "Wrecker": seven flails and what they call -> assets/w_chainball.glb
Per form: <form> = the whole flail for pictures (handle, chain, ball), <form>_core = the handle in the hand, <form>_ball = the ball (its middle at the origin, the chain comes
from above: +Z), <form>_link = one link of the chain (along Z). The game hangs the ball on the chain. Binary has one of each per hand (_R, _L)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *
from kb import _paint_id

L = lambda c, t=.35: mix(c, C('#ffffff'), t)
D = lambda c, t=.35: mix(c, C(INK), t)
GR = (1 + 5 ** .5) / 2; ALL = lambda c, n: True


# ------------------------------------------------------------------ helpers
def cyc(l): return [V(p) for a, b, c in l for p in ((a, b, c), (c, a, b), (b, c, a))]
def signs(*q): return [tuple(s * x for s, x in zip(t, q)) for t in ((1, 1, 1), (1, 1, -1), (1, -1, 1), (1, -1, -1), (-1, 1, 1), (-1, 1, -1), (-1, -1, 1), (-1, -1, -1))]
TURN = Euler((math.atan2(1, GR), 0, 0)).to_matrix()

def dode(r, col):
    """twelve five-sided faces, one looks up; r = how far the faces are from the middle"""
    return hull([TURN @ p * (r / 1.37638) for p in cyc(signs(1, 1, 1)) + cyc(signs(0, 1 / GR, GR))], col)

def faces(part): part.bm.normal_update(); return [(f.calc_center_median().copy(), f.normal.copy(), [v.co.copy() for v in f.verts]) for f in part.bm.faces]

def thorn(c, n, pts, h, cols, w=.74, collar=.05, tip=.5, lean=(0, 0, 0)):
    """a big spike that grows out of a whole face: a collar, the spike, a lighter point"""
    ring = lambda k, z: [c + (p - c) * k + n * z for p in pts]; t = c + n * h + V(lean)
    a = hull(ring(.90, -.01) + ring(.80, collar), cols[0]); b = hull(ring(w, collar * .8) + [t], cols[1]); b.cut(c + n * (collar + (h - collar) * tip), n, cols[2])
    return a + b

def skin(rows, cols, closed=True, caps=True, capcol=None):
    """a skin over rows of points; cols: one colour per strip along the rows"""
    bm = bmesh.new(); lay = bm.faces.layers.int.new('c'); vs = [[bm.verts.new(p) for p in r] for r in rows]; n = len(rows[0])
    def face(q, c):
        q = [v for i, v in enumerate(q) if v not in q[:i]]
        try: f = bm.faces.new(q); f[lay] = _paint_id(c)
        except ValueError: pass
    for a, b in zip(vs, vs[1:]):
        for k in range(n if closed else n - 1): j = (k + 1) % n; face([a[k], a[j], b[j], b[k]], cols[k % len(cols)])
    if caps and closed: face(vs[0][::-1], capcol or cols[0]); face(vs[-1], capcol or cols[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return Part(bm, None)

def link(col, a=.078, r=.030, tall=1.45, seg=8, bar=None):
    p = ring(a, r, seg, 4, col).rot(90, 0, 0).scale(1, 1, tall)
    return p + box((a * 2, r * 1.5, r * 1.5), bev=.008, col=bar) if bar else p

def eye(z, col, a=.075, r=.030): return ring(a, r, 8, 4, col).rot(90, 0, 0).move(0, 0, z)

def shaft(lo, hi, r, wood, wrap, n=6, turns=5, gap=.0):
    """the part in the hands: a shaft with thick wound leather"""
    p = loft([R((0, 0, lo), r * .82), R((0, 0, (lo + hi) / 2), r * .95), R((0, 0, hi), r * .9)], n, wood); s = (hi - lo - gap * 2) / turns
    for i in range(turns): z = lo + gap + s * i; p + loft([R((0, 0, z + s * .06), r * 1.02), R((0, 0, z + s * .30), r * 1.34), R((0, 0, z + s * .72), r * 1.28), R((0, 0, z + s * .94), r * 1.02)], n, wrap[i % len(wrap)]).rot(0, 0, i * 22).rot(7, 0, 0, about=(0, 0, z + s / 2))
    return p

def arc(a, b, up, n):
    """the chain in the picture: places and directions along a curve"""
    a, b, m = V(a), V(b), (V(a) + V(b)) / 2 + V((0, 0, up)); q = lambda t: a * (1 - t) ** 2 + m * (2 * t * (1 - t)) + b * t * t
    return [(q((i + .5) / n), (q((i + 1) / n) - q(i / n)).normalized()) for i in range(n)]

def flail(name, handle, ball, chain, top, r, tilt=-24, at=(-.34, 0, -.10), ballat=(.40, 0, -.02), n=8, up=.95, side='', turn=0, extra=None):
    """builds the handle, the ball, the link and the whole flail"""
    N = name + side
    for part, tail in ((handle, '_core'), (ball, '_ball'), (chain, '_link')): m = Model(name + tail + side if tail != '_core' else N + tail); m.add(part.copy()); m.build(ground=False, ao=.5)
    m = Model(N); m.add(handle.copy().rot(0, tilt, 0).move(at)); m.add((ball.copy() + extra.copy() if extra else ball.copy()).rot(0, 0, turn).move(ballat)); h = V((0, 0, top)); h.rotate(Euler((0, rad(tilt), 0))); a = V(at) + h; b = V(ballat) + V((0, 0, r))
    for i, (p, d) in enumerate(arc(a, b, up, n)): m.add(chain.copy().rot(0, 0, 90 * (i % 2)).aim(d).move(p))
    m.build(ground=False, ao=.5); empty(N + '_tip', (0, 0, top)); empty(N + '_base', (0, 0, top - .25))


# ------------------------------------------------------------------ Wrecker: iron, brass, steel
IRON, IRON2, BRASS, STEEL2, LIGHT = C('#3b4566', 'satin'), C('#56638f', 'satin'), C('#e8a33a', 'gold'), C('#b4c4e6', 'metal'), C('#ffffff', 'metal'); LEATHER, LEATHER2, WOOD = C('#a8523a'), C('#c96f45'), C('#5a3442')
core = dode(.31, IRON2); F = faces(core); ball = core.copy().inset(ALL, .035, .022, IRON)
for i, (c, n, p) in enumerate(F):
    if n.z < .9: ball + thorn(c, n, p, .42 if n.z < -.9 else .32, (BRASS, STEEL2, LIGHT), lean=(.02 * (i % 3 - 1), .015 * (i % 2), 0))
ball + eye(.37, BRASS, .085, .034)
handle = shaft(-.42, .22, .050, WOOD, (LEATHER, LEATHER2)) + loft([R((0, 0, -.56), .02), R((0, 0, -.52), .080), R((0, 0, -.44), .092), R((0, 0, -.40), .055)], 6, BRASS)
handle + loft([R((0, 0, .20), .060, col=BRASS), R((0, 0, .26), .105, col=IRON), R((0, 0, .38), .088, col=BRASS), R((0, 0, .42), .10), R((0, 0, .47), .045)], 6, IRON)
for a in (0, 120, 240): handle + hull([(.07, -.03, .24), (.07, .03, .24), (.07, -.03, .38), (.07, .03, .38), (.185, 0, .33), (.17, 0, .47)], STEEL2).rot(0, 0, a + 30)
handle + eye(.53, IRON2)
flail('chainball', handle, ball, link(C('#7f8db8', 'metal')), .58, .42)


# ------------------------------------------------------------------ Comet Flail: basalt over a hot heart, flames swept round it
COAL, COAL2, HOT, ORANGE, YELLOW, RED = C('#3a2838', 'satin'), C('#57384a', 'satin'), C('#ff7a10', 'glow'), C('#ff6a1c', 'soft'), C('#ffd35a', 'glow'), C('#d83a2a', 'satin')
def lava(r, sub, seed, plate=.032, rise=.05): p = blob(r, sub=sub, jit=.10, flat=22, seed=seed, col=HOT); p.inset(ALL, plate, rise, COAL); return p.paint(COAL2, lambda c, n: n.z > .35 and c.length > r * 1.02)
def flame(a, z, r0, h, w, sweep, up): s = V((cos(rad(a)), sin(rad(a)), 0)); q = V((-s.y, s.x, 0)); b = s * r0 + V((0, 0, z)); t = b + s * h + q * sweep + V((0, 0, up)); return spike(b, t, w, 5, bend=tuple(s * h * .22 - q * sweep * .22), segs=3, col=RED, tipcol=ORANGE, at=.36, flat=.62) + spike(b.lerp(t, .30) + s * .015, t + (t - b) * .12, w * .46, 4, bend=tuple(s * h * .16 - q * sweep * .14), segs=2, col=YELLOW)
ball = lava(.37, 2, 3)
for i in range(6): ball + flame(i * 60 + 12, -.08 + .10 * (i % 2), .30, .50 - .11 * (i % 2), .19, .42, .14)
for i in range(3): ball + flame(i * 120 + 40, -.26, .17, .32, .16, .26, -.30)
ball + eye(.44, COAL2, .09, .036)
handle = shaft(-.44, .22, .050, C('#2c2030'), (COAL2, RED)) + crystal((0, 0, -.40), (0, 0, -.66), .085, 5, col=HOT, waist=.35) + loft([R((0, 0, -.47), .06), R((0, 0, -.43), .098), R((0, 0, -.38), .058)], 6, COAL)
handle + loft([R((0, 0, .20), .062, col=COAL), R((0, 0, .27), .115, col=HOT), R((0, 0, .30), .115, col=COAL), R((0, 0, .42), .080), R((0, 0, .48), .045)], 6, COAL)
for a in (0, 120, 240): handle + spike((.09, 0, .25), (.25, .05, .50), .062, 4, bend=(.05, 0, -.05), col=RED, tipcol=YELLOW, at=.6).rot(0, 0, a + 20)
handle + eye(.54, COAL2)
flail('chainball_a', handle, ball, link(C('#6a4658', 'satin'), .084, .033), .59, .49, ballat=(.44, 0, -.02))
m = Model('chainball_a_rock'); m.add(lava(.30, 1, 8, .04, .05)); m.build(ground=False, ao=.4)


# ------------------------------------------------------------------ Planetfall: a small banded world with rings, mountains and a moon
NIGHT, VIOLET, ROSE, CREAM, GOLD, SKY = C('#2c2a66', 'satin'), C('#5b55c8', 'satin'), C('#d98fd0', 'satin'), C('#ffe0b0', 'satin'), C('#ffc24a', 'gold'), C('#8fe0ff', 'glow')
def world(r, cols, n=10, seed=1):
    z = (-1, -.80, -.42, -.06, .30, .66, .90, 1); k = [math.sqrt(max(0, 1 - a * a)) for a in z]
    return loft([R((0, 0, a * r), b * r * (1.04 if 1 < i < 6 else 1), col=c, turn=i * 8) for i, (a, b, c) in enumerate(zip(z, k, cols))], n, cols[0], stagger=True, flat=True, jit=.006, seed=seed)
def mount(d, r, h, w, col, tip): d = V(d).normalized(); return crystal(tuple(d * (r - .05)), tuple(d * (r + h)), w, 5, waist=.22, foot=.9, col=col, tipcol=None).cut(d * (r + h * .52), d, tip)
def halo(tilt=(18, 14)):
    p = ring(.74, .115, 18, 4, CREAM, ry=.022); p.paint(ROSE, lambda c, n: math.hypot(c.x, c.y) < .74); p + ring(.955, .050, 18, 4, GOLD, ry=.026)
    for a, s in ((25, .10), (160, .075), (262, .12)): p + chunk((s * 1.7, s, s), 10, int(a), VIOLET, (cos(rad(a)) * .86, sin(rad(a)) * .86, .01), .3).rot(0, 0, 0)
    return p.rot(tilt[0], tilt[1], 0)
ball = world(.44, (VIOLET, NIGHT, VIOLET, CREAM, ROSE, VIOLET, GOLD, GOLD))
for d, h, w in (((0, .1, -1), .30, .15), ((.62, .35, -.72), .20, .12), ((-.55, .45, -.75), .22, .12), ((.1, -.78, -.62), .20, .12), ((-.72, -.35, -.5), .14, .10)): ball + mount(d, .44, h, w, NIGHT, SKY)
rings = halo(); shown = halo(); shown + eye(.48, GOLD, .08, .030)
handle = shaft(-.44, .20, .048, C('#2a2858'), (VIOLET, NIGHT)) + loft([R((0, 0, -.60), 0), R((0, 0, -.53), .085, col=GOLD), R((0, 0, -.46), .060), R((0, 0, -.42), .070)], 6, SKY)
handle + loft([R((0, 0, .18), .058), R((0, 0, .24), .098), R((0, 0, .30), .052)], 6, GOLD) + gem(.085, .20, 6, (0, 0, .40), SKY) + ring(.19, .026, 12, 4, GOLD, a0=-58, a1=238).rot(90, 0, 0).move(0, 0, .40) + ring(.145, .018, 12, 4, CREAM).rot(66, 24, 0).move(0, 0, .40)
handle + loft([R((0, 0, .54), .05), R((0, 0, .60), .062), R((0, 0, .64), .03)], 6, GOLD) + eye(.67, GOLD, .06, .024)
flail('chainball_a1', handle, ball, link(GOLD, .066, .023, 1.5), .71, .53, extra=shown, ballat=(.52, 0, -.02), up=1.0, n=9)
m = Model('chainball_a1_ring'); m.add(rings); m.build(ground=False, ao=.3)
m = Model('chainball_a1_moon'); m.add(chunk((.42, .42, .40), 22, 5, CREAM, boxy=.12).paint(ROSE, lambda c, n: n.x + n.z * .5 < -.3)); m.build(ground=False, ao=.4)


# ------------------------------------------------------------------ Binary: a golden sun in the right hand, a blue one in the left
SUN = dict(core=C('#ffe04a', 'glow'), plate=C('#ff9a14', 'satin'), ray=C('#ff6410', 'satin'), tip=C('#ffc628', 'soft'), gold=C('#ffc23c', 'gold'), dark=C('#8a3524', 'satin'), dark2=C('#b5502c', 'satin'), chain=C('#ffd27a', 'gold'))
STAR = dict(core=C('#c8ecff', 'glow'), plate=C('#3a86ff', 'satin'), ray=C('#2458f0', 'satin'), tip=C('#7fd0ff', 'soft'), gold=C('#dfe9ff', 'metal'), dark=C('#26307a', 'satin'), dark2=C('#3a4cae', 'satin'), chain=C('#c8dcff', 'metal'))
def sun(P, star):
    p = blob(.27, sub=1, jit=.0, flat=1, col=P['core']).inset(ALL, .030, .020, P['plate']); k = 8
    for i in range(k):                      # a wheel of rays, long and short, that all bend the same way (the blue one: straight, cold and sharp)
        a = rad(i * 360 / k + (0 if star else 10)); s = V((cos(a), 0, sin(a))); q = V((-sin(a), 0, cos(a))); h = (.40 if i % 2 == 0 else .20) if star else (.31 if i % 2 == 0 else .23); w = .085 if star else .125
        p + spike(tuple(s * .20), tuple(s * (.27 + h) + q * (0 if star else .13)), w, 4, bend=(0, 0, 0) if star else tuple(s * .03 - q * .035), segs=2 if star else 3, col=P['ray'], tipcol=P['tip'], at=.55, flat=1.0 if star else .8)
    for y in (-1, 1):
        for i in range(4): a = rad(i * 90 + 45); d = V((cos(a) * .72, y * .70, sin(a) * .72)).normalized(); p + spike(tuple(d * .20), tuple(d * (.52 if star else .47)), .085, 4, segs=2, col=P['ray'], tipcol=P['tip'], at=.55)
        p + spike((0, y * .20, 0), (0, y * .56, 0), .105, 4, segs=2, col=P['ray'], tipcol=P['tip'], at=.5)
    return p
def torch(P, star):
    p = shaft(-.30, .16, .046, P['dark'], (P['dark2'], P['dark']), turns=4) + loft([R((0, 0, -.44), 0), R((0, 0, -.37), .078), R((0, 0, -.31), .060), R((0, 0, -.28), .072)], 6, P['gold']) + loft([R((0, 0, .14), .060), R((0, 0, .19), .094), R((0, 0, .24), .050), R((0, 0, .36), .036)], 6, P['gold'])
    for i in range(5): a = rad(i * 45); s = V((cos(a), 0, sin(a))); p + spike(tuple(s * .05 + V((0, 0, .22))), tuple(s * (.24 if i % 2 == 0 else .17) + V((0, 0, .24))), .042, 4, segs=2, col=P['ray'], tipcol=P['tip'], at=.5)
    return p + eye(.41, P['gold'], .058, .022)
for side, P, star, s in (('_R', SUN, False, 1), ('_L', STAR, True, -1)): flail('chainball_a2', torch(P, star), sun(P, star), link(P['chain'], .060, .021, 1.5), .45, .30, side=side, tilt=-22 * s, at=(-.30 * s, 0, -.14), ballat=(.32 * s, 0, 0), up=.85, n=8)


# ------------------------------------------------------------------ Deep Anchor: old iron, coral, a light from below
DEEP, SEA, TEAL, CORAL, CORAL2, SHELL, GLOW = C('#1f3f66', 'satin'), C('#2f6f92', 'satin'), C('#4fc0c4', 'metal'), C('#ff7568', 'satin'), C('#ffb59a', 'soft'), C('#fff0d8', 'satin'), C('#7ff5e6', 'glow')
def branch(path, r, forks=()):
    p = tube(path, [r * (1 - .55 * i / (len(path) - 1)) for i in range(len(path))], 5, CORAL); e = V(path[-1]); d = (e - V(path[-2])).normalized(); p + crystal(tuple(e - d * .01), tuple(e + d * r * 2.6), r * .72, 5, waist=.3, foot=.7, col=CORAL2)
    for a, b, k in forks: p + spike(a, b, r * k, 5, segs=2, col=CORAL, tipcol=CORAL2, at=.62)
    return p
def anchor(cols, w=.60, barb=1):
    iron, iron2, edge = cols; p = loft([R((0, 0, .52), .070), R((0, 0, .40), .082), R((0, 0, .05), .088), R((0, 0, -.40), .130)], 6, iron)
    p + hull([(x * .24, y * .11, -.36) for x in (-1, 1) for y in (-1, 1)] + [(0, y * .15, -.24) for y in (-1, 1)] + [(x * .17, y * .08, -.55) for x in (-1, 1) for y in (-1, 1)] + [(0, 0, -.72)], iron2)
    for s in (-1, 1):
        p + tube([(s * .12, 0, -.45), (s * .34, 0, -.45), (s * (w - .06), 0, -.26), (s * w, 0, .0)], [.120, .110, .088, .066], 5, iron)
        h = hull([(s * (w - .22), 0, -.02), (s * (w + .19), 0, -.10), (s * w, -.095, -.06), (s * w, .095, -.06), (s * (w - .02), 0, -.14), (s * (w + .06), 0, .40 * barb)], iron2); p + h.cut((s * w, 0, .10), (s * .25, 0, 1), edge)
    p + loft([R((0, -.44, .36), .050), R((0, -.40, .36), .068), R((0, 0, .36), .058), R((0, .40, .36), .068), R((0, .44, .36), .050)], 6, iron2)
    for s in (-1, 1): p + loft([R((0, s * .43, .36), .080), R((0, s * .52, .36), .092), R((0, s * .58, .36), .040)], 6, edge)
    return p
ball = anchor((DEEP, SEA, TEAL)) + eye(.61, TEAL, .095, .036)
ball + branch([(-.20, -.10, -.42), (-.34, -.26, -.22), (-.30, -.34, .04)], .060, [((-.33, -.25, -.24), (-.52, -.34, -.06), .9), ((-.32, -.30, -.10), (-.14, -.42, .02), .8), ((-.26, -.18, -.33), (-.40, -.40, -.36), .8)])
ball + branch([(.10, .08, -.34), (.20, .22, -.10), (.13, .27, .18)], .058, [((.19, .20, -.13), (.36, .32, .04), .9), ((.17, .24, .02), (.0, .36, .16), .8)]) + branch([(.0, -.07, .02), (.12, -.17, .14), (.10, -.20, .30)], .040, [((.11, -.16, .13), (.24, -.22, .24), .9)])
for y in (-1, 1): ball + gem(.105, .15, 6, col=GLOW).rot(90 * y, 0, 0).move(0, y * .13, -.38)
ball + hull([(.30, .05, -.56), (.46, .02, -.52), (.40, .16, -.50), (.34, -.05, -.42), (.52, .09, -.36), (.36, .15, -.38)], SHELL)
handle = shaft(-.44, .20, .050, C('#6a4a3c'), (C('#d8b88a'), C('#b8936a'))) + loft([R((0, 0, -.58), .03), R((0, 0, -.52), .090), R((0, 0, -.45), .078), R((0, 0, -.41), .055)], 6, TEAL)
handle + loft([R((0, 0, .18), .060, col=TEAL), R((0, 0, .24), .108, col=DEEP), R((0, 0, .40), .082, col=TEAL), R((0, 0, .47), .045)], 6, DEEP)
for i in range(5): a = rad(-64 + i * 32 + 90); s = V((cos(a), 0, sin(a))); handle + hull([(-.05 + .025 * i, y, .20) for y in (-.04, .04)] + [(s.x * .13 + d, y, .22 + s.z * .13) for d in (-.02, .02) for y in (-.05, .05)] + [(s.x * .25, 0, .22 + s.z * .25)], SHELL if i % 2 == 0 else CORAL)
handle + eye(.53, TEAL)
flail('chainball_b', handle, ball, link(C('#5fb0b8', 'metal'), .092, .032, 1.4, bar=TEAL), .58, .68, ballat=(.50, 0, -.12), turn=0, up=.80, n=7)
def pool():
    """a whirlpool, one metre across the half: a funnel with four bright arms"""
    n = 16; ringz = lambda r, z, t=0, j=0: [(cos(2 * pi * i / n + t) * r * (1 + j * (i % 2)), sin(2 * pi * i / n + t) * r * (1 + j * (i % 2)), z) for i in range(n)]
    p = skin([ringz(1.0, .02, 0, .07), ringz(.86, .13), ringz(.58, .085, .2), ringz(.26, .035, .4), ringz(.02, .01, .5)], [C('#1f86ad', 'satin')], caps=False)
    for a in range(4):
        rows = []
        for i in range(8): u = i / 7; r = .97 - .85 * u; t = a * pi / 2 + u * 3.3; w = .15 * (1 - u) ** .6 + .02; rows.append([(cos(t) * (r - w), sin(t) * (r - w), .055 + .13 * r), (cos(t + .10) * r, sin(t + .10) * r, .085 + .15 * r), (cos(t) * (r + w * .5), sin(t) * (r + w * .5), .05 + .13 * r)])
        p + skin(rows, [C('#d8f7f4', 'satin'), C('#7fdede', 'satin')], closed=False)
    return p
m = Model('chainball_b_pool'); m.add(pool()); m.build(ground=False, ao=0)


# ------------------------------------------------------------------ Krakenhook: four arms of the deep round a cold light
PLUM, GRAPE, LILAC, MINT, IVORY, COLD = C('#2f2560', 'satin'), C('#6a45d8', 'satin'), C('#a98bff', 'satin'), C('#6ff0d0', 'soft'), C('#f4ecd8', 'satin'), C('#7ffff0', 'glow')
def tentacle(path, radii, inward, n=6, top=GRAPE, belly=MINT):
    """a thick arm with a bright belly; inward(point) = where the belly looks"""
    p = tube(path, radii, n, top, jit=.004); p.paint(belly, lambda c, k: k.dot(inward(c)) > .62); return p
ball = loft([R((0, 0, .54), .065), R((0, 0, .34), .098, turn=26), R((0, 0, .08), .080, turn=60), R((0, 0, -.22), .15, turn=95), R((0, 0, -.44), .17, turn=120), R((0, 0, -.62), .06, turn=140)], 6, PLUM)
for i in range(4):
    arm = tentacle([(.06, 0, -.36), (.27, 0, -.60), (.56, .03, -.56), (.75, .02, -.26), (.70, -.03, .04), (.80, -.05, .25), (.98, .0, .27), (1.03, .06, .12)], [.145, .145, .125, .105, .083, .062, .042, 0], lambda c: (V((.42, 0, -.10)) - c).normalized())
    arm + spike((.76, 0, -.26), (1.06, 0, -.05), .075, 4, bend=(.05, 0, -.07), col=LILAC, tipcol=IVORY, at=.34) + spike((.55, 0, -.62), (.70, 0, -.92), .075, 4, bend=(.05, 0, 0), col=LILAC, tipcol=IVORY, at=.34); ball + arm.rot(0, 0, i * 90 + 45)
ball + crystal((0, 0, -.52), (0, 0, -1.0), .14, 5, waist=.3, col=COLD)
for i in range(4): ball + crystal((.09, 0, -.12), (.25, 0, .16), .055, 4, waist=.4, col=COLD).rot(0, 0, i * 90)
ball + eye(.63, LILAC, .095, .036)
handle = shaft(-.44, .20, .050, C('#241c48'), (PLUM, GRAPE)) + tube([(0, 0, -.42), (0, 0, -.54), (.05, 0, -.64), (.15, 0, -.64), (.17, 0, -.55), (.11, 0, -.52)], [.075, .075, .066, .052, .036, 0], 6, GRAPE)
handle + loft([R((0, 0, .18), .062, col=LILAC), R((0, 0, .25), .105, col=PLUM), R((0, 0, .34), .070), R((0, 0, .47), .045)], 6, PLUM)
for i in range(3): handle + tube([(.06, 0, .24), (.17, 0, .28), (.21, 0, .42), (.14, 0, .53), (.09, 0, .46)], [.055, .050, .042, .028, 0], 5, GRAPE).rot(0, 0, i * 120 + 30)
handle + eye(.53, LILAC)
flail('chainball_b1', handle, ball, link(C('#8a6cf0', 'satin'), .088, .035, 1.35, bar=MINT), .58, .72, ballat=(.62, 0, .04), at=(-.44, 0, -.10), turn=20, up=.72, n=7)
m = Model('chainball_b1_seg'); s = loft([R((0, 0, -.12), .92), R((0, 0, .10), 1.0), R((0, 0, .96), .84), R((0, 0, 1.10), .70)], 7, GRAPE, flat=True, start=0); s.paint(MINT, lambda c, n: n.y < -.85); s.paint(PLUM, lambda c, n: n.y > .55); m.add(s); m.build(ground=False, ao=.35)
m = Model('chainball_b1_end'); s = loft([R((0, 0, -.12), .80), R((0, -.02, .55), 1.15, .72), R((0, -.10, 1.35), 1.05, .55), R((0, -.42, 2.3), 0)], 7, GRAPE, start=0); s.paint(MINT, lambda c, n: n.y < -.8); s.paint(LILAC, lambda c, n: n.z > .25 and n.y >= -.8); m.add(s); m.build(ground=False, ao=.3)


# ------------------------------------------------------------------ Tidebreaker: two breaking waves, back to back, on golden bones
NAVY, BLUE, AQUA, FOAM, SUNNY, PEARL = C('#1b3f8f', 'satin'), C('#2577d8', 'satin'), C('#45cdf5', 'soft'), C('#ffffff', 'satin'), C('#ffcf5a', 'gold'), C('#bff6ff', 'glow')
OUT = [(.04, -.84), (.34, -.74), (.63, -.52), (.83, -.20), (.90, .14), (.82, .44), (.62, .62), (.42, .64), (.27, .52), (.26, .34)]; INN = [(.38, .42), (.52, .40), (.62, .26), (.62, .02), (.52, -.20), (.34, -.36), (.04, -.44)]
def wave2(s):
    flip = lambda l: [(s * x, z) for x, z in l]; p = plate(flip(OUT + INN), .17, .05, NAVY, BLUE)
    p + plate(flip([(.05, -.77), (.32, -.68), (.57, -.48), (.75, -.18), (.81, .13), (.74, .38), (.66, .32), (.68, .06), (.58, -.22), (.38, -.42), (.05, -.52)]), .27, .045, BLUE, AQUA)
    for q in ([(.90, .12), (1.03, .30), (.93, .36), (1.00, .56), (.83, .55), (.80, .76), (.64, .67), (.53, .84), (.42, .69), (.22, .74), (.24, .56), (.08, .47), (.22, .42), (.17, .24), (.32, .34), (.42, .50), (.58, .50), (.73, .36), (.78, .12)],): p + plate(flip(q), .24, .045, FOAM, C('#d8f6ff', 'satin'))
    for a, b, r in (((.88, 0, .0), (1.12, 0, -.06), .07), ((.78, 0, -.30), (1.0, 0, -.42), .075), ((.56, 0, -.58), (.74, 0, -.80), .08)): p + spike((s * a[0], a[1], a[2]), (s * b[0], b[1], b[2]), r, 4, segs=2, bend=(0, 0, -.03), col=AQUA, tipcol=FOAM, at=.45)
    return p
ball = wave2(1) + wave2(-1) + loft([R((0, 0, .56), .062), R((0, 0, .30), .080), R((0, 0, -.40), .115), R((0, 0, -.84), .20, .20), R((0, 0, -1.02), .06)], 6, SUNNY)
ball + loft([R((0, -.42, .30), .050), R((0, 0, .30), .062), R((0, .42, .30), .050)], 6, SUNNY)
for y in (-1, 1): ball + spike((0, y * .40, .30), (0, y * .66, .44), .085, 5, bend=(0, y * .03, -.06), col=BLUE, tipcol=FOAM, at=.5) + gem(.15, .20, 8, col=PEARL).rot(90 * y, 0, 0).move(0, y * .21, -.62)
ball + eye(.65, SUNNY, .095, .036)
handle = shaft(-.44, .20, .050, NAVY, (C('#e8f4ff'), BLUE)) + loft([R((0, 0, -.62), 0), R((0, 0, -.54), .090, col=SUNNY), R((0, 0, -.46), .066), R((0, 0, -.42), .076)], 6, PEARL)
handle + loft([R((0, 0, .18), .062), R((0, 0, .25), .100), R((0, 0, .32), .060), R((0, 0, .47), .045)], 6, SUNNY)
for s in (-1, 1): handle + plate([(s * x, z) for x, z in [(.03, .20), (.16, .20), (.27, .30), (.30, .44), (.22, .54), (.10, .53), (.17, .44), (.17, .36), (.03, .32)]], .10, .025, BLUE, FOAM)
handle + eye(.53, SUNNY)
flail('chainball_b2', handle, ball, link(SUNNY, .084, .029, 1.45), .58, .74, ballat=(.66, 0, -.02), at=(-.52, 0, -.10), turn=0, up=.72, n=7)
def breaker():
    """a wave that breaks, four metres wide; it runs towards -Y"""
    prof = [(1.10, 0), (.62, .50), (.22, 1.08), (-.10, 1.46), (-.50, 1.50), (-.86, 1.22), (-.56, 1.20), (-.24, .92), (-.10, .52), (-.32, .16), (-.86, 0)]; cols = [NAVY, BLUE, AQUA, FOAM, FOAM, FOAM, AQUA, BLUE, BLUE, C('#dff8ff', 'satin'), NAVY]; rows = []; r = random.Random(4)
    for x, k in ((-2.0, .34), (-1.62, .72), (-1.12, .94), (-.55, 1.04), (0, .96), (.52, 1.06), (1.10, .92), (1.60, .74), (2.0, .32)): j = r.uniform(-.10, .10); rows.append([(x + r.uniform(-.05, .05), (y * (.55 + .45 * k)) + j + (1 - k) * .45, z * k) for y, z in prof])
    p = skin(rows, cols)
    for i, x in enumerate((-1.45, -.95, -.40, .15, .72, 1.25)): k = (.86, 1.0, 1.04, 1.0, 1.02, .86)[i]; p + spike((x, -.62 * k, 1.30 * k), (x + .10 * (-1) ** i, -1.12 * k, 1.02 * k), .15, 4, bend=(0, -.10, .08), col=FOAM) + spike((x + .22, -.10, 1.42 * k), (x + .30, .10, 1.82 * k), .13, 4, bend=(0, .04, 0), segs=2, col=FOAM)
    return p
m = Model('chainball_b2_wave'); m.add(breaker()); m.build(ground=False, ao=.25)

export('w_chainball')

"""MOTHER THORN, first form: the closed bud (see boss_motherthorn_kit.py) and four root arms v1-v4 of seven bones, which js/game/bosses/motherthorn.js lays on curves (upright in the rest pose, children of the root)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boss_motherthorn_kit import *

SEG, NARM, ARM = 2.1, 7, [38, 142, 218, 322]
HOME = [V((13, -6, 0)), V((13, 6, 0)), V((-13, 6, 0)), V((-13, -6, 0))]
bones = bud_bones()
for k, o in enumerate(HOME): bones += [stick(f'v{k + 1}{i + 1}', 'root', o + V((0, 0, SEG * i)), SEG) for i in range(NARM)] + [stick(f'h{k + 1}', 'root', o + V((0, 0, SEG * NARM)), 1), stick(f'g{k + 1}', 'root', o, 1)]
rig = Rig(bones, 'motherthorn1_rig'); m = Model('motherthorn1'); bud(m)

def arm(k):
    o, r = HOME[k], random.Random(k + 3); L = SEG * NARM; rad_ = [1.05, .92, .98, .80, .84, .70, .73, .60, .62, .51, .53, .43, .45, .36, .34]; n = len(rad_) - 1
    p = loft([R((r.uniform(-.07, .07), r.uniform(-.07, .07), L * i / n), q, q * .9, turn=i * 9) for i, q in enumerate(rad_)], 7, BARK1, jit=.03, seed=k, flat=True).rot(0, 0, 90); p.bm.normal_update()
    p.paint(BARK2, lambda c, q: q.y < (-.82 if int(c.z / L * n) % 2 else -.42)).paint(BARK0, lambda c, q: q.y > .78); m.add(p.move(o), along(rig.seg(*[f'v{k + 1}{i + 1}' for i in range(NARM)]), .5))
    for i in range(9):          # thorns in two rows, bigger towards the root
        z = 1.2 + i * 1.5; s = 1 - i * .055; a = rad(90 + (34 if i % 2 else -34) + r.uniform(-8, 8)); d = V((cos(a), sin(a), 0)); q = rad_[min(n, int(z / L * n))]
        m.add(spike(d * q * .7 + V((0, 0, z)), d * (q + 1.05 * s) + V((0, 0, z + .75 * s)), .27 * s, 5, bend=d * .08 + V((0, 0, -.14)), segs=2, col=THORN, tipcol=TIP, at=.5, zig=.05).move(o), f'v{k + 1}{min(NARM, int(z / SEG) + 1)}')
    for i, (z, w) in enumerate(((3.6, 200), (7.8, 330), (11.2, 170))): m.add(petal([(0, -.4, z), (0, -1.0, z + .55), (0, -1.6, z + .55), (0, -2.1, z + .1)], [.12, .42, .36, 0], G1, front=(0, 0, 1), back=G0, tip=G3, at=2, zig=.08, cup=.25).rot(0, 0, w + k * 40).move(o), f'v{k + 1}{int(z / SEG) + 1}')
    # the end: a rose bud between three great thorns
    t = o + V((0, 0, L)); h = f'h{k + 1}'
    for i in range(3): a = i * 120 + 60; m.add(spike(ring_at(a, .24, -.25), ring_at(a, .34, 2.3), .27, 5, bend=ring_at(a, .52, 0), segs=3, col=THORN, tipcol=TIP, at=.6, zig=.06).move(t), h)
    for i in range(4): m.add(petal([ring_at(0, .12, -.1), ring_at(0, .42, .35), ring_at(0, .34, .95), ring_at(20, .10, 1.42 - .1 * (i % 2))], [.16, .36, .30, 0], CR1, front=(0, 1, 0), back=[CR2, CR3, CR3, CR2], cup=.45, t=.05).rot(0, 0, i * 90 + 15).move(t), h)
for k in range(4): arm(k)
rig.bind(m.build(ao=.6, reach=2.2))


# ------------------------------------------------------------------ small things (a thousand times too small)
def prop(name, *parts):
    q = Model(name); [q.add(p) for p in parts]; o = q.build(ao=.5); o.scale = (.001,) * 3; return o
r = random.Random(9); vines = []
for i in range(4):              # a piece of a thorn wall, 2.4 m wide
    x = -1.05 + i * .7; h = r.uniform(1.7, 2.6); b = r.uniform(-.5, .5); pts = [(x, r.uniform(-.2, .2), -.3), (x + b * .5, r.uniform(-.3, .3), h * .4), (x + b, r.uniform(-.2, .2), h * .78), (x + b * .4, 0, h)]
    vines.append(tube(pts, [.24, .19, .13, 0], 5, BARK1 if i % 2 else BARK0, jit=.02))
    for k in range(3): u = .2 + k * .27; c = V(pts[0]).lerp(V(pts[2]), u); a = rad(r.uniform(0, 360)); d = V((cos(a), sin(a) * .7, .45)); vines.append(spike(c, c + d * .55, .10, 4, segs=1, col=THORN if k % 2 else TIP))
wall = prop('wall', *vines, *[petal([(x, -.1, z), (x + .1, -.35, z + .2), (x + .3, -.6, z + .1)], [.06, .17, 0], G2, back=G1) for x, z in ((-.7, 1.1), (.2, 1.5), (.8, .8))])


# ------------------------------------------------------------------ poses for the viewer
def frame(d, side):
    d = d.normalized(); f = side.cross(d); f.normalize(); return Matrix((d.cross(f), -f, d)).transposed()
def pose(t, act):
    out = {}; T = 2 * pi * t / 4
    for k, w in enumerate(ARM):
        o = ring_at(w, 1, 0); a = ring_at(w, 5.6, -.8); e = ring_at(w - 14 + 5 * math.sin(T + k), 7.6, 8.4 + .4 * math.sin(T + k * 2)); c = [a, a + V((0, 0, 7)) + o * 2.4, e + V((0, 0, 3.4)) - o * 2.2, e]; side = V((0, 0, 1)).cross(o)
        B = lambda s: c[0] * (1 - s) ** 3 + c[1] * 3 * s * (1 - s) ** 2 + c[2] * 3 * s * s * (1 - s) + c[3] * s ** 3
        q = [B(i / NARM) for i in range(NARM + 1)]
        for i in range(NARM): d = q[i + 1] - q[i]; out[f'v{k + 1}{i + 1}'] = (frame(d, side), q[i], (1, d.length / SEG * 1.02, 1))
        out[f'h{k + 1}'] = (frame(q[-1] - q[-2], side), q[-1], (1, 1, 1))
    if act == 'open':
        for L, n, a in ((SEPAL, 's', 96), (PETAL, 'p', 62), (INNER, 'q', 40)):
            for i, w in enumerate(L): out[f'{n}{i + 1}'] = (Matrix.Rotation(rad(a - (i % 2) * 8), 3, V((cos(rad(w)), sin(rad(w)), 0))), None, (1, 1, 1))
        out['core'] = (Matrix.Identity(3), None, (.01,) * 3); out['crown'] = (Matrix.Identity(3), V((0, 0, 5)), (1, 1, 1))
    return out
def clip(name, dur, act):
    memo = {}
    def add(t, b, r, l, s):
        q = memo.get(t) or memo.setdefault(t, pose(t, act))
        if b not in q: return None
        D, p, k = q[b]; return [math.degrees(a) for a in D.to_euler('XYZ')], list(p - rig.head[b]) if p is not None else [0, 0, 0], list(k)
    rig.clip(name, dur, [(0, {}), (dur, {})], loop=True, add=add)
clip('idle', 4, 'idle'); clip('stun', 4, 'open')
export('b_motherthorn1', [rig.obj, m.obj, wall])

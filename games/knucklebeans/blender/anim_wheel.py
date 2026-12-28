"""How a bean spins the wheel that picks a map -> assets/anim_wheel.glb. The great clip is wheel_go: jump, catch the handle, hang there, pull it down with everything it has, and get thrown away.
In it the bean stands in the middle of the stage (under the axle) and `root` does the travelling; the wheel turns by th(t), js/world/wheel.js has the same formula."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from beanrig import *

B = BeanRig(); F = dict(space='model'); tau = 2 * pi; S = lambda u, n=1, p=0: sin(tau * (n * u + p)); ease = lambda x: smooth(x)
STILL = {'root': (0, 0, 0), 'spin': (0, 0, 0), 'hips': (0, 0, 0), 'hipr': (0, 0, 0)}
def both(x, y, z): return {'L': (x, y, z), 'R': (-x, y, z)}
def clip(name, dur, keys, **k): B.clip(name, dur, keys, **{**F, **k})

# ------------------------------------------------------------------ before: how big it is; then it rubs its hands
clip('wheel_look', 2.2, [(0, {**both(.52, -.12, .44), 'lean': (-6, 0, 0), 'head': (-14, 0, 0), **STILL}), (.7, {'lean': (-13, 0, 3), 'head': (-20, 0, 6), 'hips': (0, .02, -.01)}), (1.05, {'R': (-.50, -.16, .52)}), (1.35, {'R': (-.24, .02, 1.48), 'tR': (0, 30, 0), 'lean': (-12, 5, 0), 'head': (-16, 8, -6)}, 'out'),
    (1.5, {'R': (-.14, .05, 1.50)}), (1.65, {'R': (-.26, .02, 1.47)}), (1.8, {'R': (-.15, .05, 1.50), 'head': (-16, 8, -4)}), (2.2, {'R': (-.52, -.12, .46), 'tR': (0, 0, 0), 'lean': (-6, 0, 0), 'head': (-10, 0, 0)})])
rub = lambda t: S(t, 6.2) * (1 if .16 < t < .62 else 0)
clip('wheel_rub', 1.0, [(0, {'lean': (-4, 0, 0), 'head': (-6, 0, 0), **STILL}), (.16, {'lean': (10, 0, 0), 'head': (-14, 0, 0), 'hips': (0, 0, -.05)}, 'out'), (.60, {'lean': (13, 0, 0), 'head': (-16, 0, 0), 'hips': (0, 0, -.06)}), (.74, {'lean': (20, 0, 0), 'head': (4, 0, 0), 'hips': (0, 0, -.12)}, 'snap'), (1.0, {'lean': (8, 0, 0), 'head': (-10, 0, 0), 'hips': (0, 0, -.05)})],
    fn={'R': lambda t: (lambda k: (-.52 + .43 * k, -.12 - .40 * k + .05 * rub(t), .44 + .26 * k))(ease(t / .16) - ease((t - .66) / .12)), 'L': lambda t: (lambda k: (.52 - .43 * k, -.12 - .40 * k - .05 * rub(t), .44 + .28 * k))(ease(t / .16) - ease((t - .66) / .12))})

# ------------------------------------------------------------------ the great clip
HZ, T0, T1, TP, POW = 3.55, .42, 1.80, .54, 2.7                      # height of the axle; the catch, the pull, how long it takes
def th(t):
    if t < T0: return 180.
    s = t - T0; a = 182.2 - 2.2 * cos(13 * s) * math.exp(-4 * s)
    return a if t < T1 else a + (300 - a) * min(1, (t - T1) / TP) ** POW + max(0, t - T1 - TP) * 460
def grip(r, t): a = rad(th(t)); return V((cos(a) * r, -.02, HZ + sin(a) * r))
def key(t, pts):
    for (a, x), (b, y) in zip(pts, pts[1:]):
        if t <= b: k = ease((t - a) / (b - a)); return x + (y - x) * k
    return pts[-1][1]
J, END = V((-3.05, -.95, 0)), T1 + TP
def body(t):
    """where the middle of the bean is, how it is turned"""
    if t < .12: return J + MID + V((0, 0, 0)), (0, 0, -142)
    d = key(t, [(0, .98), (T0, .98), (T0 + .10, 1.10), (T0 + .28, 1.0), (1.42, 1.02), (1.70, .60), (1.84, 1.20), (2.05, 1.10), (END, 1.06), (9, 1.06)]); b = key(t, [(T0, 0), (1.80, 0), (1.98, 8), (2.16, 38), (END, 84), (9, 84)]); sw = 7 * S((t - T0) * 1.3) * math.exp(-1.6 * (t - T0)) if T0 < t < T1 else 0; b += sw
    h = grip(3.04, min(t, END)); M = h + V((-sin(rad(b)) * d, -.53 - .10 * smooth((t - 1.9) / .3), -cos(rad(b)) * d)); M.z = max(M.z, .47)
    if t > END: M += V((.87, 0, .5)) * (t - END) * 13
    if t < T0: k = (t - .12) / (T0 - .12); A = J + MID; p = A.lerp(M, ease(k) * .55 + k * .45); p.z = A.z + (M.z + .10 - A.z) * (1 - (1 - k) ** 2) - .10 * k ** 6; return p, (0, 0, -142 * (1 - ease((k - .05) / .85)))
    return M, (0, b, 0)
def local(p, t):
    M, sp = body(t); Q_ = Euler([rad(x) for x in sp], 'XYZ').to_matrix(); return Q_.transposed() @ (V(p) - M) + MID
def hand(side, r):
    x = 1 if side == 'L' else -1
    def f(t):
        g = local(grip(r, t), t); free = V((x * .56, .30, .34)).lerp(V((x * .34, -.42, 1.52)), smooth((t - .06) / .16)); k = smooth((t - .26) / .13) * (1 - smooth((t - END) / .06)); after = V((x * .30, -.20, 1.62)); return tuple((after if t > END - .01 and k < 1 else free).lerp(g, k))
    return f
def leg(x):
    def f(t):
        kick = smooth((t - T0 - .08) / .1) * (1 - smooth((t - 1.36) / .1)); u = S((t - T0) * 2.3, 1, .5 if x > 0 else 0); up = smooth((t - 1.42) / .24) * (1 - smooth((t - 1.76) / .07)); air = smooth((t - .12) / .08)
        return (x * (.03 + .05 * up), -.10 * kick * u - .22 * up + .10 * air * (1 - up) + .16 * smooth((t - 1.84) / .1), .02 * air + .05 * kick * abs(u) + .30 * up, (34 + 26 * kick * u) * air * (1 - up) - 10 * up, x * 6)
    return f
GO = 2.6
clip('wheel_go', GO, [(0, {'hips': (0, 0, -.20), 'lean': (34, 0, 0), 'head': (-34, 0, 0)}), (.10, {'hips': (0, 0, -.02), 'lean': (-6, 0, 0), 'head': (-12, 0, 0)}, 'snap'), (.30, {'lean': (-16, 0, 0), 'head': (-18, 0, 0), 'hips': (0, 0, 0)}), (T0, {'lean': (-6, 0, 0), 'head': (-14, 0, 0)}), (.52, {'lean': (6, 0, 0), 'head': (10, 0, 0)}), (.68, {'lean': (0, 0, 0), 'head': (-22, 0, 10)}),
    (.92, {'head': (-22, 0, 10)}), (1.02, {'head': (8, 0, -4), 'lean': (3, 0, 0)}, 'snap'), (1.34, {'head': (10, 0, 6)}), (1.44, {'head': (-6, 0, 0)}), (1.70, {'lean': (24, 0, 0), 'head': (-26, 0, 0)}, 'out'), (1.76, {'lean': (24, 0, 0)}), (1.85, {'lean': (-14, 0, 0), 'head': (12, 0, 0)}, 'snap'), (2.2, {'lean': (-10, 0, 0), 'head': (6, 0, 0)}), (GO, {'lean': (-12, 0, 0), 'head': (-8, 0, 0)})],
    feet='hips', fn={'root': lambda t: tuple(body(t)[0] - MID), 'spin': lambda t: body(t)[1], 'R': hand('R', 3.15), 'L': hand('L', 2.93), 'FR': leg(-1), 'FL': leg(1)})
clip('wheel_fly', .40, [], loop=True, feet='hips', fn={'spin': lambda t: (0, 360 * t / .4, 0), 'root': lambda t: (0, 0, 0), 'R': lambda t: (-.78, -.16 + .14 * S(t / .4), 1.12 + .10 * S(t / .4, 1, .25)), 'L': lambda t: (.78, -.16 - .14 * S(t / .4), 1.12 - .10 * S(t / .4, 1, .25)), 'FR': lambda t: (-.16, .10 * S(t / .4), .08, 10, -12), 'FL': lambda t: (.16, -.10 * S(t / .4), .08, 10, 12)})

# ------------------------------------------------------------------ after: it stops, it hopes, it helps with its whole body
clip('wheel_stop', .5, [(0, {**both(.70, -.30, .86), 'lean': (-20, 0, 0), 'head': (8, 0, 0), 'hips': (0, .05, -.12), 'FR': (-.05, -.26, 0, -18, -6), 'FL': (.04, .12, .02, 24, 8), **STILL, 'hips': (0, .05, -.12)}), (.2, {'lean': (-10, 0, 0), 'hips': (0, .02, -.10), 'FR': (-.05, -.18, 0, 0, -6)}), (.5, {**both(.15, -.47, 1.0), 'lean': (10, 0, 0), 'head': (-14, 0, 0), 'hips': (0, 0, -.08), 'FR': (-.03, -.04, 0, 0, -4), 'FL': (.03, .04, 0, 0, 4)})])
clip('wheel_watch', 1.0, [(0, {'FR': (-.03, -.04, 0, 0, -4), 'FL': (.03, .04, 0, 0, 4), **STILL})], loop=True, fn={
    'hips': lambda t: (.012 * S(t, 2), 0, -.08 + .014 * S(t, 6)), 'lean': lambda t: (11 + 1.6 * S(t, 6, .2), 3 * S(t), 0), 'head': lambda t: (-14 + 2 * S(t, 6), 0, 3 * S(t, 1, .2)), 'R': lambda t: (-.14, -.47 + .006 * S(t, 6), 1.01 + .012 * S(t, 6, .3)), 'L': lambda t: (.14, -.47 + .006 * S(t, 6, .4), 1.02 + .012 * S(t, 6, .7))})
clip('wheel_will', 1.4, [], loop=True, fn={     # leans to its right and pushes the air: come on, one more
    'root': lambda t: (0, 0, 0), 'spin': lambda t: (0, 0, 0), 'hips': lambda t: (-.10 - .05 * S(t / 1.4), 0, -.09 + .02 * S(t / 1.4, 2)), 'hipr': lambda t: (0, 8 + 5 * S(t / 1.4), 0), 'lean': lambda t: (8, -24 - 14 * S(t / 1.4), -10), 'head': lambda t: (-14, 6, 4), 'R': lambda t: (-.92 - .14 * S(t / 1.4), -.34, 1.02 + .06 * S(t / 1.4, 2)), 'L': lambda t: (-.18 - .20 * S(t / 1.4), -.56, 1.06 + .05 * S(t / 1.4, 2, .2)),
    'FR': lambda t: (-.10, -.03, 0, 0, -10), 'FL': lambda t: (.12, .04, .05 + .05 * S(t / 1.4), 30 + 14 * S(t / 1.4), 16)})
hop = lambda u: max(0, S(u)) ** .8
clip('wheel_cheer', .62, [], loop=True, fn={'spin': lambda t: (0, 0, 0), 'root': lambda t: (0, 0, .34 * hop(t / .62)), 'hips': lambda t: (0, 0, -.10 * max(0, -S(t / .62)) ** 1.0), 'lean': lambda t: (-9 + 13 * max(0, -S(t / .62)), 0, 5 * S(t / .62, 1, .1)), 'head': lambda t: (-10, 0, 0), 'R': lambda t: (-.44 - .10 * S(t / .62, 2), -.20, 1.44 + .14 * S(t / .62, 1, -.05)), 'L': lambda t: (.44 + .10 * S(t / .62, 2, .3), -.20, 1.44 + .14 * S(t / .62, 1, -.05)),
    'FR': lambda t: (-.02, .10 * hop(t / .62), .02 + .06 * hop(t / .62), 40 * hop(t / .62), -8), 'FL': lambda t: (.02, .10 * hop(t / .62), .02 + .06 * hop(t / .62), 40 * hop(t / .62), 8)})
clip('wheel_pump', .74, [], loop=True, fn={'spin': lambda t: (0, 0, 0), 'root': lambda t: (0, 0, .10 * hop(t / .74 * 2)), 'hips': lambda t: (.03 * S(t / .74), 0, -.06 + .03 * S(t / .74, 2)), 'lean': lambda t: (-4, 8 * S(t / .74), 10), 'head': lambda t: (-10, 0, -6), 'R': lambda t: (-.40 + .20 * S(t / .74, 2), -.22 - .14 * S(t / .74, 2, .25), 1.52 + .05 * S(t / .74, 2, .1)), 'L': lambda t: (.48, -.12 - .05 * S(t / .74, 2), .60),
    'FR': lambda t: (-.05, 0, .05 * hop(t / .74), 0, -8), 'FL': lambda t: (.05, 0, .05 * hop(t / .74 + .5), 0, 8)})
B.export('anim_wheel')

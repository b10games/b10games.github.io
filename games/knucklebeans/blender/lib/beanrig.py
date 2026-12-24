"""Animations for the Bean: say where the hands, the feet and the weapon are, the rest follows (arms and legs bend and stretch by themselves).

    from beanrig import *
    B = BeanRig(grip2=-.30)                     # grip2: where the left hand holds a two-handed weapon, metres along the weapon from the right hand (minus = towards the pommel)
    B.clip('hammer_1', .7, [
        (0,   {'R': (-.30, -.42, .62), 'L': 'grip', 'W': (-60, 55, -90), 'lean': (6, 0, -30)}),
        (.25, {'R': (-.42, -.25, .95), 'W': (-150, 60, -90), 'lean': (-4, 0, -65)}, 'out'),       # wind-up
        (.33, {'R': (.30, -.52, .70), 'W': (95, 0, -90), 'lean': (14, 0, 60)}, 'snap'),            # strike
        (.70, {'R': (-.30, -.42, .62), 'W': (-60, 55, -90), 'lean': (6, 0, -30)})])
    B.export('anim_hammer')

Everything in metres and degrees. Blender axes: the bean looks to -Y, its left is +X, up is +Z. It is 1.5 m tall, its belly has a radius of .42 (hands in front need y < -.45).
Channels of a pose (name only what changes; every channel has its own list of keys):
  hips (x, y, z)      moves the hips from their place               hipr (rx, ry, rz)   turns the hips
  lean (rx, ry, rz)   bends the body: rx + forward, ry + to its left, rz + turns to its left (spread over three bones, about -90..90)      head (rx, ry, rz) extra for the top
  R, L (x, y, z)      where the hands (middle of the fist) are, as if the body stood straight: they move along with `lean`. Shoulders are at (-+.345, 0, .83); comfortable reach .45, up to about .8 (arms stretch).
                      L may be 'grip': the left hand is on the weapon, `grip2` metres from the right one
  W, WL (yaw, pitch, roll)   where the weapon in the right (left) hand points: yaw 0 = forward, 90 = to its left, -90 = right; pitch 0 = level, 90 = up, -90 = down; may go past 90 and 180: the way between
                      two keys follows these numbers. roll = where the cutting edge looks: 0 = down (a chop), 90 = to its left (a swing from right to left), -90 = to its right.
                      Without W the hand is free and follows the arm: tR, tL (twist, bend, side) turn it (twist 90 = palm down)
  FR, FL (x, y, z, rx, rz)   feet, from where they stand: metres, then rx + = toes down (heel up), rz + = turned to its left. Feet stay on the ground when the hips move.
  root (x, y, z), spin (rx, ry, rz)   the whole bean (flips, rolls), turning around its middle
  eR, eL              swings the elbows around the arm (degrees)
clip(name, seconds, keys, loop=False, drag={'W': .03}, fn={'hips': f(t)}, space='body'|'model', feet='ground'|'hips')
"""
from kb import *
from kb import _hermite, _loop_slopes
import beanbody

H = {b[0]: V(b[2]) for b in beanbody.BONES}; T = {b[0]: V(b[3]) for b in beanbody.BONES}; P = {b[0]: b[1] for b in beanbody.BONES}
REST = dict(hips=(0, 0, 0), hipr=(0, 0, 0), lean=(0, 0, 0), head=(0, 0, 0), R=(-.60, -.10, .40), L=(.60, -.10, .40), tR=(0, 0, 0), tL=(0, 0, 0), W=(0, 90, 0), WL=(0, 90, 0),
            FR=(0,) * 5, FL=(0,) * 5, root=(0, 0, 0), spin=(0, 0, 0), eR=(0,), eL=(0,), g2=(0,), onL=(0,), hasR=(0,), hasL=(0,))
MID = V((0, 0, .66))


def _E(a): return Euler([rad(x) for x in a], 'XYZ').to_matrix()


def _fr(z, p):
    """a frame with z along z and y towards p"""
    z = z.normalized(); y = p - z * p.dot(z)
    if y.length < 1e-3: y = z.orthogonal()
    y.normalize(); return Matrix((y.cross(z), y, z)).transposed()


def _tri(a, b):
    b = b - a * b.dot(a); b.normalize(); return Matrix((a, b, a.cross(b))).transposed()


def wave(pts):
    """a closed smooth curve: wave([(phase 0..1, value or tuple), ...]) -> f(phase)"""
    pts = sorted(pts); n = len(pts); first = pts[0][1]; dim = len(first) if isinstance(first, tuple) else 0
    def one(i):
        k = [(p, (v[i] if dim else v), 'auto') for p, v in pts]; k = [(p - 1, v, e) for p, v, e in k] + k + [(p + 1, v, e) for p, v, e in k]
        return lambda u: _hermite(k, u % 1)
    fs = [one(i) for i in range(max(1, dim))]
    return (lambda u: tuple(f(u) for f in fs)) if dim else fs[0]


def mirrored(keys):
    """the same movement for the other side"""
    def m(k, v):
        if v == 'grip' or v is None: return v
        v = list(v) if not isinstance(v, (int, float)) else [v]
        if k in ('hips', 'root', 'R', 'L'): v[0] = -v[0]
        elif k in ('hipr', 'lean', 'head', 'spin'): v[1], v[2] = -v[1], -v[2]
        elif k in ('W', 'WL'): v[0], v[2] = -v[0], -v[2]
        elif k in ('FR', 'FL'): v[0], v[4] = -v[0], -v[4]
        elif k in ('eR', 'eL'): v = [-x for x in v]
        return tuple(v)
    sw = {'R': 'L', 'L': 'R', 'W': 'WL', 'WL': 'W', 'FR': 'FL', 'FL': 'FR', 'tR': 'tL', 'tL': 'tR', 'eR': 'eL', 'eL': 'eR'}
    return [(k[0], {sw.get(c, c): m(c, v) for c, v in k[1].items()}) + tuple(k[2:]) for k in keys]


def aim(yaw, pitch, roll):
    """-> direction of the weapon, direction of its edge"""
    a, b, r = rad(yaw), rad(pitch), rad(roll); d = V((sin(a) * cos(b), -cos(a) * cos(b), sin(b))); down = V((sin(a) * sin(b), -cos(a) * sin(b), -cos(b))); left = V((cos(a), sin(a), 0))
    return d, down * cos(r) + left * sin(r)


class BeanRig:
    def __init__(self, grip2=-.30, rig=None):
        self.grip2, self.rig = grip2, rig or Rig(beanbody.BONES, 'bean_rig')

    def export(self, name): return export(name)

    def clip(self, name, dur, keys, loop=False, drag=None, fn=None, space='body', feet='ground', grip2=None, fps=30):
        ch, g2, drag, fn = {}, self.grip2 if grip2 is None else grip2, drag or {}, fn or {}
        def put(c, t, v, e):
            for i, x in enumerate(v): ch.setdefault(c, [[] for _ in v])[i].append((t, float(x), e))
        for k in keys:
            t, pose, e = k[0], k[1], (k[2] if len(k) > 2 else 'auto')
            for c, v in pose.items():
                if c == 'L': put('onL', t, (1,) if v == 'grip' else (0,), e)
                if c == 'L' and v == 'grip': continue
                if c not in REST: raise Exception(f'clip {name}: there is no channel "{c}"')
                v = (v,) if isinstance(v, (int, float)) else tuple(v); v = v + (0,) * (len(REST[c]) - len(v)); put(c, t, v, e)
        hasR, hasL = 'W' in ch or 'W' in fn, 'WL' in ch or 'WL' in fn; two = any(x[1] > 0 for x in ch.get('onL', [[]])[0]) or ('onL' in fn)
        for c, ax in ch.items():
            for i in range(len(ax)):
                ax[i].sort(key=lambda q: q[0])
                if loop:
                    if ax[i][0][0] > 1e-4: ax[i].insert(0, (0, ax[i][-1][1] if ax[i][-1][0] >= dur - 1e-4 else ax[i][0][1], 'auto'))
                    if ax[i][-1][0] < dur - 1e-4: ax[i].append((dur, ax[i][0][1], 'auto'))
                    ax[i] = _loop_slopes(ax[i], dur)
        def val(c, t):
            u = t - drag.get(c, 0); u = u % dur if loop and u < 0 else max(0, u)
            if c in fn: return fn[c](u)
            return [_hermite(a, u) for a in ch[c]] if c in ch else REST[c]
        memo = {}
        def solve(t):
            if t not in memo:
                memo.clear(); memo[t] = self.solve({c: val(c, t) for c in REST}, hasR, hasL, two, g2, space == 'model', feet == 'hips')
            return memo[t]
        moving = [b[0] for b in beanbody.BONES if b[0] not in ('hat', 'face', 'eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'back', 'sash1', 'sash2')]
        return self.rig._bake(name, dur, lambda b, t: solve(round(t, 5))[b], set(moving), fps)

    # ---- one pose
    def solve(self, c, hasR, hasL, two, g2, model, feet_hips):
        Q, X = {}, {}; v3 = lambda k: V(c[k][:3])
        Q['root'] = _E(c['spin']); piv = MID; X['root'] = V((0, 0, 0)); top = (Q['root'], piv - Q['root'] @ piv + v3('root'))
        I = Matrix.Identity(3); Q['hips'] = _E(c['hipr']); X['hips'] = H['hips'] + v3('hips'); l = V(c['lean']) / 3
        def child(b, D): p = P[b]; Q[b] = Q[p] @ D; X[b] = X[p] + Q[p] @ (H[b] - H[p])
        child('body1', _E(l)); child('body2', _E(l)); child('body3', _E(l + V(c['head'])))
        C, o = Q['body2'], X['body2']; place = (lambda p: V(p)) if model else (lambda p: o + C @ (V(p) - H['body2'])); turn = (lambda d: d) if model else (lambda d: C @ d)
        weap = {}
        for s, k, has in (('R', 'W', hasR), ('L', 'WL', hasL)):
            if has: d, e = aim(*c[k]); weap[s] = (turn(d), turn(e))
        for s, x in (('R', -1), ('L', 1)):
            goal = place(c[s]); w = weap.get(s); on = 0
            if s == 'L' and two and 'R' in weap:
                on = smooth(max(0, min(1, c['onL'][0]))); wr, er = weap['R']; goal = goal.lerp(self.gripR + wr * g2, on)
            self.arm(Q, X, C, s, x, goal, w if w else ((weap['R'] if on else None)), on if (s == 'L' and not w) else (1 if w else 0), c['t' + s], c['e' + s][0], bool(w))
            if s == 'R': self.gripR = X['handR'] + Q['handR'] @ (H['gripR'] - H['handR'])
        for s, x in (('R', -1), ('L', 1)):
            f = c['F' + s]; a0 = H['foot' + s]; t = a0 + V(f[:3]); Qf = _E((f[3], 0, f[4]))
            if feet_hips: t = X['hips'] + Q['hips'] @ (t - H['hips']); Qf = Q['hips'] @ Qf
            S = X['hips'] + Q['hips'] @ (H['leg%s1' % s] - H['hips']); pole = Q['hips'] @ V((x * .30, -1, .15)); self.limb(Q, X, 'leg%s1' % s, 'leg%s2' % s, S, t, pole, V((x * .30, -1, .15))); Q['foot' + s], X['foot' + s] = Qf, t
        out = {}
        for b in Q:
            p = P[b]
            if b == 'root': out[b] = [top[0].to_quaternion(), top[1], (1, 1, 1)]; continue
            pq, px = (I, V((0, 0, 0))) if p == 'root' else (Q[p], X[p]); D = pq.transposed() @ Q[b]; out[b] = [D.to_quaternion(), pq.transposed() @ (X[b] - px) - (H[b] - H[p]), (1, 1, 1)]
        return out

    def limb(self, Q, X, b1, b2, S, E, pole, pole0):
        """two bones from S to E, the joint towards `pole`, longer when it has to be"""
        a, b = (T[b1] - H[b1]).length, (T[b2] - H[b2]).length; d = E - S; L = max(1e-4, d.length); u = d / L; pp = pole - u * pole.dot(u); pp = pp.normalized() if pp.length > 1e-4 else u.orthogonal().normalized()
        full = (a + b) * .985
        if L >= full: k = L / (a + b); J = S + u * a * k + pp * .015
        else: q = max(-1, min(1, (a * a + L * L - b * b) / (2 * a * L))); J = S + u * a * q + pp * a * math.sqrt(1 - q * q)
        for n, p, q in ((b1, S, J), (b2, J, E)):
            r = _fr(T[n] - H[n], pole0); Q[n] = _fr(q - p if (q - p).length > 1e-4 else u, pole) @ r.transposed(); X[n] = p

    def arm(self, Q, X, C, s, x, goal, w, on, twist, swing, own):
        S = X['body2'] + C @ (H['arm%s1' % s] - H['body2']); pole0 = V((x * .8, .45, -.35)); hand, grip = 'hand' + s, 'grip' + s; off = H[grip] - H[hand]; Qh = C.copy(); b1, b2 = 'arm%s1' % s, 'arm%s2' % s
        # the shoulder comes along a little when the hand is far away
        far = goal - S; k = max(0, far.length - .40); S = S + far.normalized() * min(.10, k * .35)
        for _ in range(4):
            wrist = goal - Qh @ off; ax = (wrist - S).normalized(); pole = C @ pole0
            if swing: pole = Matrix.Rotation(rad(swing) * x, 3, ax) @ pole
            self.limb(Q, X, b1, b2, S, wrist, pole, pole0); f = (wrist - X[b2]).normalized()
            free = Matrix.Rotation(rad(twist[0]) * -x, 3, f) @ Q[b2] @ _E((twist[1], twist[2] * x, 0))
            if w and on > 0:
                d, e = w; kn = f - d * f.dot(d); kn = kn + (f - d * f.dot(d) + (goal - S)).normalized() * .02; kn = kn - d * kn.dot(d); kn = kn.normalized() if kn.length > .02 else e
                q = _tri(d, kn) @ _tri(V((0, -1, 0)), V((0, 0, -1))).transposed(); Qh = free.to_quaternion().slerp(q.to_quaternion(), on).to_matrix() if on < 1 else q
            else: Qh = free
        Q[hand], X[hand] = Qh, goal - Qh @ off; X[grip] = goal
        if w and own: d, e = w
        else: d, e = Qh @ V((0, 0, -1)), Qh @ V((0, -1, 0))
        Q[grip] = _tri(d, e) @ _tri(V((0, 0, 1)), V((0, -1, 0))).transposed()

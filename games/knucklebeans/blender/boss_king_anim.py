"""An animator for big figures: keys for *controls* (where a hand is, where a sword points), a solver turns every frame into bones.
Used by the King and by Madame Prism. Axes as in kb.py: looks to -Y, left is +X, Z up."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *; import kb

I3 = Matrix.Identity(3)


def eul(r): return Euler([rad(a) for a in r], 'XYZ').to_matrix()


def frame(d, n):
    """axes from a direction and a second one that is roughly across it"""
    x = V(d).normalized(); y = V(n); y = y - x * y.dot(x)
    if y.length < 1e-5: y = x.orthogonal()
    y.normalize(); return Matrix((x, y, x.cross(y))).transposed()


def turned(d0, n0, d, n):
    """the rotation that takes the pair of directions d0, n0 to d, n"""
    return frame(d, n) @ frame(d0, n0).transposed()


def slerp(A, B, t): return A.to_quaternion().slerp(B.to_quaternion(), t).to_matrix()


class Pose:
    """one frame. fk: a bone relative to its parent; put: a bone anywhere in the model; limb: two bones that reach for a point"""

    def __init__(self, rig): self.g, self.R, self.P, self.S = rig, {}, {}, {}

    def base(self, b):
        a = self.g.parent[b]
        return (self.R[a], self.P[a], self.g.head[a]) if a else (I3, V((0, 0, 0)), V((0, 0, 0)))

    def fk(self, b, r=(0, 0, 0), l=(0, 0, 0), k=None):
        R, P, H = self.base(b); D = r if isinstance(r, Matrix) else eul(r)
        self.R[b] = R @ D; self.P[b] = P + R @ (self.g.head[b] - H + V(l))
        if k is not None: self.S[b] = (k, k, k) if isinstance(k, (int, float)) else k
        return self

    def put(self, b, R, P, k=None):
        self.R[b] = R; self.P[b] = V(P)
        if k is not None: self.S[b] = (k, k, k) if isinstance(k, (int, float)) else k
        return self

    def pt(self, b, p): return self.P[b] + self.R[b] @ (V(p) - self.g.head[b])

    def limb(self, a, b, c, to, pole, pole0, bend=1.):
        """bones a, b reach with the start of c for `to`; pole = where the elbow (knee) looks, pole0 = the same in the rest pose. Returns where c starts"""
        g = self.g; R, P, H = self.base(a); A = P + R @ (g.head[a] - H); v1, v2 = g.head[b] - g.head[a], g.head[c] - g.head[b]; l1, l2 = v1.length, v2.length
        d = V(to) - A; L = max(abs(l1 - l2) * 1.02 + .001, min(d.length, (l1 + l2) * .9995)); u = d.normalized(); T = A + u * L
        s = V(pole) - u * V(pole).dot(u); s = s.normalized() if s.length > 1e-5 else u.orthogonal().normalized(); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); E = A + u * x + s * math.sqrt(max(0, l1 * l1 - x * x))
        u0 = (v1 + v2).normalized(); s0 = V(pole0) - u0 * V(pole0).dot(u0); n0 = u0.cross(s0); n = u.cross(s)
        self.put(a, turned(v1, n0, E - A, n), A); self.put(b, turned(v2, n0, T - E, n), E); return T

    def out(self):
        r = {}
        for b in self.g.head:
            if b not in self.R: self.fk(b)
        for b in self.R:
            R, P, H = self.base(b); r[b] = ((R.transposed() @ self.R[b]).to_quaternion(), R.transposed() @ (self.P[b] - P) - (self.g.head[b] - H), self.S.get(b, (1, 1, 1)))
        return r


class Cloth:
    """a chain of bones that swings behind the movement of its parent (cloak, ribbons, tassels). stiff 0..1, push(point) keeps it out of the body"""

    def __init__(self, bones, stiff=.12, damp=.86, grav=9., push=None, wind=None): self.b, self.stiff, self.damp, self.grav, self.push, self.wind, self.x, self.o = bones, stiff, damp, grav, push, wind, None, None

    def step(self, p, dt, c):
        g = p.g; R, P, H = p.base(self.b[0]); rest = [P + R @ (g.head[b] - H) for b in self.b] + [P + R @ (g.tail[self.b[-1]] - H)]
        if self.x is None: self.x, self.o = [q.copy() for q in rest], [q.copy() for q in rest]
        w = V(self.wind(c)) if self.wind else V((0, 0, 0)); n = 2; h = dt / n; k = 1 - (1 - self.stiff) ** (30 * h); f = self.damp ** (30 * h)
        for _ in range(n):
            self.x[0] = rest[0]
            for i in range(1, len(rest)):
                x, o = self.x[i], self.o[i]; v = (x - o) * f; self.o[i] = x.copy(); x = x + v + (V((0, 0, -self.grav)) + w) * h * h; x = x.lerp(rest[i], k)
                if self.push: x = self.push(x, p)
                a = self.x[i - 1]; L = (rest[i] - rest[i - 1]).length; self.x[i] = a + (x - a).normalized() * L
        for i, b in enumerate(self.b):
            R, P, H = p.base(b); d0 = R @ ((g.head[self.b[i + 1]] if i + 1 < len(self.b) else g.tail[b]) - g.head[b]); q = d0.rotation_difference(self.x[i + 1] - self.x[i]).to_matrix()
            p.put(b, q @ R, P + R @ (g.head[b] - H))


def thin(vals, err, mid):
    """keeps only the frames that matter; the ones between lie on a straight way, so that the packer can drop them"""
    keep = {0, len(vals) - 1}; todo = [(0, len(vals) - 1)]
    while todo:
        a, b = todo.pop(); w, i = 0, 0
        for k in range(a + 1, b):
            e = err(vals[k], mid(vals[a], vals[b], (k - a) / (b - a)))
            if e > w: w, i = e, k
        if w > 1: keep.add(i); todo += [(a, i), (i, b)]
    ks = sorted(keep); out = list(vals)
    for a, b in zip(ks, ks[1:]):
        for k in range(a + 1, b): out[k] = mid(vals[a], vals[b], (k - a) / (b - a))
    return out


class Act:
    """solve(p, c, t) puts the bones of a Pose p from the controls c (dict name -> tuple). base = the controls at rest"""

    def __init__(self, rig, solve, base, chains=None, tol=(.12, .004), loose=()): self.rig, self.solve, self.base, self.chains, self.tol, self.loose = rig, solve, base, chains or (lambda: []), tol, set(loose)      # tol: degrees and metres that may get lost (4 x as much for the bones in `loose`)

    def clip(self, name, dur, keys, loop=False, back=True, add=None, fps=30, start=None):
        """keys [(time, {control or 'control@ease': value}, ease)]. Everything starts from the rest controls (or `start`), and goes back there at the end when back=True. add(t, c) changes the controls at the end"""
        z = {**self.base, **(start or {})}; tr = {}; keys = [(round(k[0] * fps) / fps, *k[1:]) for k in keys]
        for k in keys:
            for n, v in k[1].items():
                n, e = (n.split('@') + [k[2] if len(k) > 2 else 'auto'])[:2]; v = v if isinstance(v, (tuple, list)) else (v,)
                if n not in z: raise Exception(f'clip {name}: no control {n}')
                tr.setdefault(n, []).append((k[0], tuple(float(q) for q in v), e))
        for n, l in tr.items():
            l.sort(key=lambda q: q[0]); b, e_ = [v if isinstance(v, (tuple, list)) else (v,) for v in (z[n], self.base[n])]
            if l[0][0] > 1e-4: l.insert(0, (0, b, 'auto'))
            if l[-1][0] < dur - 1e-4 and (loop or back): l.append((dur, l[0][1] if loop else e_, 'auto'))
        if back and not loop and start: tr.update({n: [(0, v if isinstance(v, (tuple, list)) else (v,), 'auto'), (dur, self.base[n] if isinstance(self.base[n], (tuple, list)) else (self.base[n],), 'auto')] for n, v in start.items() if n not in tr})
        cur = {n: [(kb._loop_slopes([(t, v[i], e) for t, v, e in l], dur) if loop else [(t, v[i], e) for t, v, e in l]) for i in range(len(l[0][1]))] for n, l in tr.items()}
        def at(t):
            c = {n: (v if isinstance(v, (tuple, list)) else (v,)) for n, v in z.items()}
            for n, ax in cur.items(): c[n] = tuple(kb._hermite(k, t) for k in ax)
            if add: c = {n: list(v) for n, v in c.items()}; add(t, c)
            return c
        N = max(1, round(dur * fps)); ch = self.chains(); out = [None] * (N + 1); dt = 1 / fps; rounds = (3 if loop else 1) if ch else 1
        if ch and not loop:                                                                # let the cloth come to rest first
            for _ in range(24): p = Pose(self.rig); c = at(0); self.solve(p, c, 0); [x.step(p, dt, c) for x in ch]
        for q in range(rounds):
            for f in range(N + (1 if q == rounds - 1 else 0)):
                p = Pose(self.rig); c = at(min(dur, f * dt)); self.solve(p, c, f * dt); [x.step(p, dt, c) for x in ch]
                if q == rounds - 1: out[f] = p.out()
        if loop: out[N] = out[0]
        vals = {}
        for b in self.rig.head:
            m = 4 if b in self.loose else 1; tr, tl = rad(self.tol[0]) * m, self.tol[1] * m
            q = [o[b][0].copy() for o in out]; l = [V(o[b][1]) for o in out]; k = [V(o[b][2]) for o in out]
            for i in range(1, N + 1):
                if q[i].dot(q[i - 1]) < 0: q[i].negate()
            q = thin(q, lambda a, z: a.rotation_difference(z).angle / tr if abs(a.dot(z)) < .9999999 else 0, lambda a, z, t: a.slerp(z, t))
            vals[b] = list(zip(q, thin(l, lambda a, z: (a - z).length / tl, lambda a, z, t: a.lerp(z, t)), thin(k, lambda a, z: (a - z).length / .01, lambda a, z, t: a.lerp(z, t))))
        return self.rig._bake(name, dur, lambda b, t: vals[b][min(N, round(t * fps))], set(self.rig.head), fps)


def mirror(keys, pairs, flip):
    """the same movement on the other side. pairs: controls that change places [('L', 'R'), ...] by prefix; flip: control -> signs, e.g. {'lean': (1, -1, -1)}"""
    out = []; sw = dict(pairs) | {b: a for a, b in pairs}
    for k in keys:
        d = {}
        for n, v in k[1].items():
            m, e = (n.split('@') + [None])[:2]; s = flip.get(m); m2 = sw.get(m, m); v = v if isinstance(v, (tuple, list)) else (v,)
            d[m2 + ('@' + e if e else '')] = tuple(a * b for a, b in zip(v, s)) if s else v
        out.append((k[0], d) + tuple(k[2:]))
    return out

// Animation of beans and bosses: clips are sampled at 30 frames per second, stacks of clips fade into each other, separately for the upper and the lower body.
import { smooth } from './util.js';

export const FPS = 30;
/** All clips of one kind of skeleton. bones = list of THREE.Bone in rest pose (names must be unique). */
export class ClipBank {
  constructor(bones) { this.names = bones.map(b => b.userData.name || b.name); this.index = Object.fromEntries(this.names.map((n, i) => [n, i])); this.n = bones.length; this.rest = new Float32Array(this.n * 7); this.clips = {}; bones.forEach((b, i) => { b.quaternion.toArray(this.rest, i * 7); b.position.toArray(this.rest, i * 7 + 4); }); }
  /** clips: { name: THREE.AnimationClip } */
  add(clips) {
    for (const name in clips) {
      if (this.clips[name]) continue; const c = clips[name], frames = Math.max(1, Math.round(c.duration * FPS)), N = this.n, data = new Float32Array((frames + 1) * N * 7), moves = new Uint8Array(N); let scale = null;
      for (let f = 0; f <= frames; f++) data.set(this.rest, f * N * 7);
      for (const t of c.tracks) {
        const dot = t.name.lastIndexOf('.'), i = this.index[t.name.slice(0, dot)], prop = t.name.slice(dot + 1); if (i === undefined) continue; const s = t.getValueSize(), v = t.values;
        if (prop === 'scale') { let still = true; for (let k = 0; k < v.length && still; k++) still = Math.abs(v[k] - 1) < 1e-3; if (still) continue; scale = scale || new Float32Array((frames + 1) * N * 3).fill(1); }
        const it = t.createInterpolant(new Float32Array(s)), at = prop === 'quaternion' ? 0 : 4; moves[i] = 1;
        for (let f = 0; f <= frames; f++) { const r = it.evaluate(Math.min(c.duration, f / FPS)); if (prop === 'scale') scale.set(r, (f * N + i) * 3); else data.set(r, (f * N + i) * 7 + at); }
      }
      this.clips[name] = { name, frames, dur: frames / FPS, data, scale, moves };
    }
    return this;
  }
}

const Q = new Float32Array(10), P = new Float32Array(10);
function sample(c, t, loop, i, N, o) {
  let f = t * FPS; if (loop) { f %= c.frames; if (f < 0) f += c.frames; } else f = f < 0 ? 0 : f > c.frames ? c.frames : f;
  const a = Math.min(f | 0, c.frames - 1), k = f - a, d = c.data, p = (a * N + i) * 7, q = p + N * 7; let s = d[p] * d[q] + d[p + 1] * d[q + 1] + d[p + 2] * d[q + 2] + d[p + 3] * d[q + 3] < 0 ? -k : k; const j = 1 - k;
  o[0] = d[p] * j + d[q] * s; o[1] = d[p + 1] * j + d[q + 1] * s; o[2] = d[p + 2] * j + d[q + 2] * s; o[3] = d[p + 3] * j + d[q + 3] * s; o[4] = d[p + 4] * j + d[q + 4] * k; o[5] = d[p + 5] * j + d[q + 5] * k; o[6] = d[p + 6] * j + d[q + 6] * k;
  if (c.scale) { const e = (a * N + i) * 3, g = e + N * 3; o[7] = c.scale[e] * j + c.scale[g] * k; o[8] = c.scale[e + 1] * j + c.scale[g + 1] * k; o[9] = c.scale[e + 2] * j + c.scale[g + 2] * k; } else o[7] = o[8] = o[9] = 1;
}

/** A stack of clips, the newest on top; older ones stay under it until it has faded in. */
export class Track {
  constructor() { this.list = []; }
  get top() { return this.list[this.list.length - 1]; }
  play(clip, { fade = .1, speed = 1, t = 0, loop = true, again = false } = {}) {
    const p = this.top; if (p && p.clip === clip && !again) { p.speed = speed; return p; }
    const e = { clip, t, speed, loop, fade, w: p && fade > 0 ? 0 : 1 }; this.list.push(e); if (this.list.length > 5) this.list.shift(); return e;
  }
  update(dt) { const l = this.list; if (!l.length) return; for (const e of l) if (!e.held) e.t += dt * e.speed; const p = this.top; p.w = p.fade > 0 ? Math.min(1, p.w + dt / p.fade) : 1; if (p.w >= 1 && l.length > 1) this.list = [p]; }
  read(i, N, o) {
    const l = this.list; if (!l.length) return false; sample(l[0].clip, l[0].t, l[0].loop, i, N, o);
    for (let n = 1; n < l.length; n++) { const w = smooth(l[n].w); if (w <= 0) continue; sample(l[n].clip, l[n].t, l[n].loop, i, N, Q); mix(o, Q, w); }
    return true;
  }
}
function mix(o, q, w) { const s = o[0] * q[0] + o[1] * q[1] + o[2] * q[2] + o[3] * q[3] < 0 ? -w : w, k = 1 - w; for (let i = 0; i < 4; i++) o[i] = o[i] * k + q[i] * s; for (let i = 4; i < 10; i++) o[i] = o[i] * k + q[i] * w; }

/** Writes a pose into the bones. low / up: two stacks; mask[i] = 1 for bones of the upper body; `whole` 0..1 = how much of the upper stack the lower body follows too. */
export class Animator {
  constructor(bones, bank, mask = null) { this.bones = bones; this.bank = bank; this.mask = mask; this.low = new Track(); this.up = new Track(); this.whole = 0; }
  update(dt) { this.low.update(dt); this.up.update(dt); }
  apply() {
    const N = this.bank.n, m = this.mask, up = this.up.list.length > 0;
    for (let i = 0; i < N; i++) {
      const b = this.bones[i], isUp = up && (!m || m[i]); let ok;
      if (isUp) ok = this.up.read(i, N, P); else { ok = this.low.read(i, N, P); if (up && this.whole > .001) { if (ok) { const keep = P.slice(); this.up.read(i, N, P); const t = P.slice(); P.set(keep); mix(P, t, this.whole); } else ok = this.up.read(i, N, P); } }
      if (!ok) continue; const l = 1 / Math.hypot(P[0], P[1], P[2], P[3]); b.quaternion.set(P[0] * l, P[1] * l, P[2] * l, P[3] * l); b.position.set(P[4], P[5], P[6]); b.scale.set(P[7], P[8], P[9]);
    }
  }
}

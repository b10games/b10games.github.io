// What happens when a bean hits something, and when something hits a bean.
import * as THREE from 'three';
import { inShape, origin, reachOf, call } from './moves.js';
import { UPGRADES } from './upgrades.js';
import { clamp } from '../core/util.js';

const O = {}, Q = {}, at = new THREE.Vector3(), dir = new THREE.Vector3();
/** weapon damage grows a little with every level */
export const levelPower = l => 1 + .055 * (l - 1);
const HARD = { hit_wood: 'wood', hit_stone: 'steel', hit_metal: 'metal', hit_glass: 'glass' };

/** a bean's attack on its own machine: finds everything in the shape, works out the damage, shows it, tells the host. Returns what was hit. */
export function strike(run, b, shape, o, c) {
  const S = b.stats, F = b.form, k = S.area, tag = o.tag || c?.kind || 'zone', main = tag !== 'up', big = o.big || o.x >= 2.4; origin(shape, b, k, O); const list = [], fin = main && tag === 'combo' && c && c.combo === F.combo.length - 1 && F.combo.length > 1, grow = k * (fin && S.finale > 1 ? 1.15 : 1), y0 = O.y - 1.6 * k, y1 = O.y + 3 * k;
  if (shape.list) for (const f of shape.list) { if (f && !f.dead) list.push(f); } else {
    const R = reachOf(shape) * grow + 1; run.foes.each(O.x, O.z, R, f => { if (f.ghosted || f.st === 'spawn' && f.t < .15) return; if (f.boss) { const p = f.touch(shape, O, grow, y0, y1); if (p) { f.part = p === true ? null : p; list.push(f); } return; } if (f.pos.y > y1 || f.pos.y + f.h < y0) return; if (inShape(shape, O, f.pos.x, f.pos.z, f.r, grow)) list.push(f); });
    if (run.boss?.targets?.length) for (const t of run.boss.targets) { if (o.once?.has(t) || !inShape(shape, O, t.pos.x, t.pos.z, t.r || .6, grow) || t.pos.y > y1 + 1 || t.pos.y + (t.h || 1) < y0) continue; o.once?.add(t); const d = F.dmg * (o.x ?? 1) * levelPower(run.level) * S.dmg; run.fx.hit({ at: at.copy(t.pos).setY(t.pos.y + (t.h || 1) * .5), size: 1.1, kind: o.kind || 'steel' }); run.sfx('hit_mid', { at: t.pos }); call(t.hit, { dmg: d, x: O.x, z: O.z, bean: b }); if (main) b.stop = Math.max(b.stop, .04); }
  }
  if (!list.length) return list; if (o.once) { let n = 0; for (const f of list) if (!o.once.has(f)) { o.once.add(f); list[n++] = f; } list.length = n; if (!n) return list; }
  const sure = main && b.umem.sure; let shown = 0, crits = 0, loud = null, all = 0; const h0 = { tag, x: o.x ?? 1, kb: o.kb ?? 3, stun: o.stun || 0 };
  for (const f of list) {
    const h = { ...h0 }; let d = F.dmg * h.x * levelPower(run.level) * S.dmg; if (fin) d *= S.finale; if (f.boss || f.champ) d *= S.boss; if (f.status === 3 && S.iceX) d *= S.iceX;
    for (const id in b.up) { const U = UPGRADES[id]; if (U.mul) d *= U.mul(b, b.up[id], f, h); } if (F.mul) d *= call(F.mul, c || b.fctx, f, h) ?? 1;
    const crit = o.crit !== false && (sure || Math.random() < S.crit + (o.crit || 0)); if (crit) { d *= S.critX; crits++; } d *= .94 + Math.random() * .12; if (f.boss) d = f.soak(d, f.part); if (f.guardT > 0 && f.guard && !(f.boss && f.part)) { const a = Math.atan2(O.x - f.pos.x, O.z - f.pos.z) - f.yaw, w = Math.abs(((a + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI); if (w < f.guard * .00873 && (f.boss || !big) && !shape.list) { clang(run, f, b); if (main) b.stop = Math.max(b.stop, .05); continue; } }
    const fk = !f.boss && !f.champ && main ? b.up.clean && UPGRADES.clean.finish(b.up.clean) : 0; if (fk && f.hp - d < f.max * fk) { d = f.hp + 1; run.fx.num({ at: at.copy(f.pos).setY(f.pos.y + f.h + .3), text: 'CUT!', kind: 'info' }); }
    // push: away from the bean (or towards the middle of the shape)
    dir.set(f.pos.x - O.x, 0, f.pos.z - O.z); if (shape.line !== undefined || shape.arc !== undefined) { const l = dir.length() || 1; dir.divideScalar(l); dir.x += O.sin * .9; dir.z += O.cos * .9; } if (o.pull) dir.negate(); const l = Math.hypot(dir.x, dir.z) || 1, kb = o.pull ? Math.min(o.pull, l * 6) : h.kb * S.kb; dir.x /= l; dir.z /= l;
    const out = { dmg: d, by: b.id, crit, kx: dir.x * kb, kz: dir.z * kb, up: o.up || 0, stun: h.stun, burn: 0, frost: 0, shock: o.shock || 0, weak: o.weak || 0, part: f.boss ? f.part?.id : undefined, bowl: S.bowl ? d * S.bowl : 0, burnX: S.burnX }; if (o.pull) out.pull = 1; out.burn = (o.burn || 0) + (main ? S.burn : 0); out.frost = (o.frost || 0) + (main ? S.frost : 0);
    all += d; if (c?.kind === 'ult') f.ultAt = run.clock; f.flash = Math.max(f.flash, o.soft ? .3 : 1); if (!o.soft) f.sqv = (f.sqv || 0) + (big ? 3.6 : 2.2); const st = o.stop ?? .05; if (st > 0) f.stop = Math.max(f.stop, st * 1.35);
    if (shown++ < 9) { const p = f.boss && f.part ? f.partPos(f.part, at) : at.set(f.pos.x - dir.x * f.r * .5, f.pos.y + Math.min(f.h * .6, 2.2), f.pos.z - dir.z * f.r * .5); if (!o.soft) run.fx.hit({ at: p, dir: Math.atan2(dir.x, dir.z), size: (big ? 1.5 : 1) * (.8 + Math.min(1, f.r)), kind: crit ? 'crit' : o.kind || 'steel' }); if (run.showNumbers) run.num(p.setY(f.boss ? p.y + .6 : f.pos.y + f.h + .25), d, crit ? 'crit' : d > f.max * .5 && !f.boss ? 'big' : 'hit'); if (!o.soft && shown < 5) run.fx.shards({ at: p, n: crit ? 7 : 3, colors: f.def.colors, speed: 5, up: 2.5, size: .1, life: .5, dir, spread: .5 }); }
    loud = loud || f; f.hp -= run.host ? 0 : d; if (run.host) run.foes.apply(f, out); else { run.foes.guess(f, out); run.out.hit(f, out); }
  }
  if (!run.over) b.count.dmg += all; if (loud) {
    if (!o.soft) { run.sfx(crits ? 'hit_crit' : big ? 'hit_heavy' : h0.x > 1.2 ? 'hit_mid' : 'hit_soft', { at: loud.pos, vol: main ? .9 : .45, pitch: .94 + Math.random() * .12 }); const m = loud.def.sfx?.hurt; if (m && !crits) run.sfx(m, { at: loud.pos, vol: main ? .6 : .3, pitch: .9 + Math.random() * .2 }); }
    if (main) { const st = o.stop ?? .05; b.stop = Math.max(b.stop, st * (crits ? 1.25 : 1)); run.hitCount(list.length, c?.kind === 'ult'); b.fightT = 4; if (sure) b.umem.sure = false; if (big) run.cam.shake(Math.min(.35, .14 + h0.x * .04), .18); }
  }
  if (main) { if (F.on?.hit) for (const f of list) call(F.on.hit, c || b.fctx, f, { tag, x: h0.x, combo: c?.combo || 0, crit: crits > 0 }); b.fire('strike', list, { ...o, tag, x: h0.x }, O, shape); for (const f of list) b.fire('hit', f, o); }
  return list;
}
export function clang(run, f, b) { run.fx.hit({ at: at.set(f.pos.x + Math.sin(f.yaw) * f.r, f.pos.y + f.h * .5, f.pos.z + Math.cos(f.yaw) * f.r), size: 1.1, kind: 'metal' }); run.sfx('clang', { at: f.pos }); f.sqv = (f.sqv || 0) + 1.5; if (run.host) call(f.def.onBlock, f, f.move?.c); else run.tell({ t: 'bl', i: f.id }); }

/** an enemy's attack: only this machine's own bean is checked */
export function hurtBeans(run, f, shape, dmg, o) {
  const b = run.me; if (!b || b.dead || !run.live) return false; if (o.once?.has(b)) return false; origin({ ...shape, at: o.at || shape.at, yaw: o.yaw ?? shape.yaw }, f, 1, Q); const y = o.y ?? (f.boss || !(o.at || shape.at) ? run.ground(Q.x, Q.z) : Q.y);
  if (b.pos.y > y + (o.y1 ?? 2.4) || b.pos.y + b.h < y - 1.4 || !inShape(shape, Q, b.pos.x, b.pos.z, b.r * .8)) return false; o.once?.add(b);
  return b.hurt(dmg * run.foeDmg * (f.champ ? 1.3 : f.boss ? run.bossDmg || 1 : 1), { x: o.pull ? 2 * b.pos.x - Q.x : Q.x, z: o.pull ? 2 * b.pos.z - Q.z : Q.z, kb: o.kb ?? 4, up: o.up, stun: o.stun, slow: o.slow, by: f });
}

// ---------- things that enemies shoot ----------
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1), SC = new THREE.Vector3(), COL = new THREE.Color();
export class Shots {
  constructor(run, mat) {
    this.run = run; this.list = []; const g = new THREE.OctahedronGeometry(1, 0).toNonIndexed(); g.scale(.62, .62, 1.25); const n = g.attributes.position.count, col = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const z = g.attributes.position.getZ(i), v = z > 0 ? 1 : .55; col.set([v, v, v, .3], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, mat, 160); this.mesh.setColorAt(0, COL.set('#fff')); this.mesh.frustumCulled = false; this.mesh.count = 0; run.scene.add(this.mesh);
  }
  /** o: { from, dir | to | yaw, speed, r, dmg, life, color, size, arc, homing, model, kb, slow, onEnd(pos) } */
  add(f, o, a) {
    const p = (o.from || f.pos).clone(), v = new THREE.Vector3(), sp = o.speed || 10; if (o.arc) { const to = o.to || p, d = Math.max(.5, Math.hypot(to.x - p.x, to.z - p.z)), T = d / sp; v.set((to.x - p.x) / T, (to.y - p.y) / T + 9 * (o.arc === true ? 1 : o.arc) * T, (to.z - p.z) / T); o = { ...o, g: 18 * (o.arc === true ? 1 : o.arc), life: T + .02 }; }
    else { if (o.to) v.subVectors(o.to, p); else if (o.dir) v.copy(o.dir); else v.set(Math.sin(o.yaw ?? f.yaw), 0, Math.cos(o.yaw ?? f.yaw)); v.normalize().multiplyScalar(sp); }
    const s = { f, a, o, pos: p, v, t: 0, life: o.life || 3, r: o.r || .35, size: o.size || .3, color: o.color || '#ff6a4a', obj: null, dead: false }; if (o.model) { s.obj = typeof o.model === 'string' ? a.prop(o.model) : o.model; this.run.scene.add(s.obj); } this.list.push(s); return s;
  }
  update(dt) {
    const run = this.run, L = this.list; let n = 0, m = 0;
    for (const s of L) {
      s.t += dt; const o = s.o; if (o.g) s.v.y -= o.g * dt; if (o.homing && s.t < (o.homeT ?? 1.6)) { const b = run.nearestBean(s.pos); if (b) { SC.set(b.pos.x - s.pos.x, b.pos.y + .8 - s.pos.y, b.pos.z - s.pos.z).normalize().multiplyScalar(s.v.length()); s.v.lerp(SC, clamp(o.homing * dt)); } }
      s.pos.addScaledVector(s.v, dt); const y = run.ground(s.pos.x, s.pos.z), b = run.me; let end = s.t >= s.life || s.dead || s.pos.y < y - .1 || !o.g && !o.through && !run.world.free(s.pos.x, s.pos.z, .05) && s.pos.y < y + 2.5;
      if (!end && o.dmg && b && !b.dead && b.inv <= 0 && Math.hypot(b.pos.x - s.pos.x, b.pos.z - s.pos.z) < s.r + b.r && s.pos.y > b.pos.y - .3 && s.pos.y < b.pos.y + b.h + .3) { b.hurt(o.dmg * run.foeDmg * (s.f.champ ? 1.3 : s.f.boss ? run.bossDmg || 1 : 1), { by: s.f, x: s.pos.x - s.v.x, z: s.pos.z - s.v.z, kb: o.kb ?? 3, slow: o.slow, stun: o.stun }); end = !o.pierce; }
      if (end) { if (o.onEnd) call(o.onEnd, s.pos, s.a); else run.fx.hit({ at: s.pos, size: .7 + s.size, color: s.color, kind: 'light' }); s.obj?.removeFromParent(); continue; } L[n++] = s;
      if (s.obj) { s.obj.position.copy(s.pos); if (o.spin) s.obj.rotation.x += o.spin * dt; else s.obj.quaternion.setFromUnitVectors(UP, SC.copy(s.v).normalize()); } else if (m < 160) { QT.setFromUnitVectors(UP, SC.copy(s.v).normalize()); const z = s.size * (1 + .12 * Math.sin(s.t * 30)); this.mesh.setMatrixAt(m, M4.compose(s.pos, QT, SC.set(z, z, z * 1.15))); this.mesh.setColorAt(m, COL.set(s.color)); m++; }
    }
    L.length = n; this.mesh.count = m; if (m) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
  }
  clear() { for (const s of this.list) s.obj?.removeFromParent(); this.list.length = 0; this.mesh.count = 0; }
  dispose() { this.clear(); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
}

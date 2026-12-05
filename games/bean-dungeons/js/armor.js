// Armor from the dungeons. Five slots (helmet, chest, gloves, legs, boots), one set from every dungeon
// (Amethyst, Wildwood, Frostbound, Gravewarden, Magmaforged) and five rarities, Common to Legendary.
// Every piece adds stats. Uncommon and better add the set's own stat, Rare and better the set's special
// effect, and wearing 2 or 4 pieces of one set unlocks set bonuses.
// Every piece is a real 3D part on the bean: helmets and chest plates follow the bean's round shape,
// gloves sit on the hands, knee guards and boots on the legs. Better rarities get more ornaments and glow.
// An item is a tiny record { id, set, slot, rar, q, lvl }: stats, names and looks all come from it, so the
// save stays small and party members can tell each other what they wear in a few numbers.
import { THREE, T, G, clamp, lerp, tint, merge, TAU } from './engine.js';
import { beanProfile } from './bean.js';

export const SLOTS = ['helmet', 'chest', 'gloves', 'legs', 'boots'];
export const SLOT_NAME = { helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', legs: 'Legs', boots: 'Boots' };
export const SLOT_ICON = { helmet: 'helmet', chest: 'chestplate', gloves: 'glove', legs: 'greaves', boots: 'boot' };
export const SETS = ['crystal', 'forest', 'frost', 'grave', 'lava'];
export const RARITY = [
  { id: 'common', name: 'Common', col: '#c9cfdc', k: 1, w: 58 },
  { id: 'uncommon', name: 'Uncommon', col: '#6bdc6a', k: 1.22, w: 27 },
  { id: 'rare', name: 'Rare', col: '#4aa8ff', k: 1.5, w: 10.5 },
  { id: 'epic', name: 'Epic', col: '#c86bff', k: 1.85, w: 3.6 },
  { id: 'legendary', name: 'Legendary', col: '#ffb43a', k: 2.3, w: 0.9 }
];
export const MAX_LVL = 10;
export const TIER = { crystal: 1, forest: 2, frost: 3, grave: 4, lava: 5 };
const f1 = v => (Math.round(v * 10) / 10).toString();
// u: how strong the special effect is (adds up over all pieces of the set you wear)
export const SET_INFO = {
  crystal: { name: 'Amethyst', from: 'Crystal Cave', stat: 'def', statV: 0.8, eff: 'Shard Block', effDesc: u => `${f1(2.5 * u)}% chance to block a hit completely`,
    two: '+6% defense', four: 'Prism Barrier: a crystal shield blocks one whole hit, then grows back after 10 seconds',
    names: ['Amethyst Crown', 'Prism Plate', 'Shard Gauntlets', 'Geode Greaves', 'Quartz Boots'] },
  forest: { name: 'Wildwood', from: 'Dark Forest', stat: 'hp', statV: 6, eff: 'Regrowth', effDesc: u => `Regrow ${f1(0.2 * u)}% of your max HP every second`,
    two: '+35 max HP', four: 'Heartwood: +12% max HP, and regrow 1% of your HP every second',
    names: ['Antler Hood', 'Barkskin Vest', 'Thorn Gloves', 'Mossweave Leggings', 'Rootwalkers'] },
  frost: { name: 'Frostbound', from: 'Frost Mountain', stat: 'cdr', statV: 1.2, eff: 'Frostbite', effDesc: u => `${f1(6 * u)}% chance on hit to chill a pea (40% slower)`,
    two: 'Abilities recharge 8% faster', four: 'Permafrost: you can\'t be chilled, and 12% of your hits freeze peas solid',
    names: ['Frostbound Helm', 'Glacier Plate', 'Icefur Mittens', 'Snowdrift Greaves', 'Furlined Boots'] },
  grave: { name: 'Gravewarden', from: 'Cursed Graveyard', stat: 'ult', statV: 2.5, eff: 'Soul Drain', effDesc: u => `Heal ${f1(0.6 * u)}% of the damage you deal`,
    two: 'Your ultimate charges 15% faster', four: 'Undying: once a minute, a hit that would knock you out leaves you at 30% HP',
    names: ['Bone Crown', 'Ribcage Mail', 'Gravedigger Gloves', 'Shroud Leggings', 'Tombstone Boots'] },
  lava: { name: 'Magmaforged', from: 'Lava Caverns', stat: 'dmg', statV: 1.2, eff: 'Ember Touch', effDesc: u => `${f1(5 * u)}% chance on hit to set a pea on fire`,
    two: '+8% damage', four: 'Magma Heart: +25% damage to burning peas, and 15% more burn chance',
    names: ['Magma Helm', 'Obsidian Plate', 'Ember Gauntlets', 'Molten Greaves', 'Cinder Boots'] }
};
export const STAT_LABEL = { hp: 'Max HP', def: 'Defense', dmg: 'Damage', crit: 'Crit chance', spd: 'Move speed', cdr: 'Cooldowns', ult: 'Ult charge' };
export const STAT_ORDER = ['hp', 'def', 'dmg', 'crit', 'spd', 'cdr', 'ult'];
export const fmtStat = (k, v) => k === 'hp' ? '+' + Math.round(v) : (k === 'cdr' ? '−' : '+') + f1(v) + '%';
const BASE = { helmet: { hp: 12, crit: 1.2 }, chest: { hp: 22, def: 2.5 }, gloves: { dmg: 3, crit: 1 }, legs: { hp: 14, def: 1.5 }, boots: { spd: 3, def: 1 } };
export const EFF_U = [0, 0, 1, 1.3, 1.7];
const CAP = { def: 55, cdr: 40, spd: 25, crit: 30 };

// ---------- items ----------
export const validItem = it => !!it && SETS.includes(it.set) && SLOTS.includes(it.slot) && it.rar >= 0 && it.rar <= 4;
export const itemName = it => SET_INFO[it.set].names[SLOTS.indexOf(it.slot)];
export function power(it, lvl = it.lvl || 0) { return (1 + 0.12 * ((TIER[it.set] || 1) - 1)) * RARITY[it.rar].k * (1 + 0.08 * lvl) * (it.q || 1); }
// a piece's stats (at its level, or at another level to preview an upgrade)
export function itemStats(it, lvl) {
  const F = power(it, lvl), out = {}, B = BASE[it.slot];
  for (const k in B) out[k] = B[k] * F;
  if (it.rar >= 1) { const S = SET_INFO[it.set]; out[S.stat] = (out[S.stat] || 0) + S.statV * F; }
  for (const k in out) out[k] = k === 'hp' ? Math.round(out[k]) : Math.round(out[k] * 10) / 10;
  return out;
}
export const effectText = it => it.rar >= 2 ? SET_INFO[it.set].eff + ': ' + SET_INFO[it.set].effDesc(EFF_U[it.rar]) : '';
export const score = it => power(it) * (it.rar >= 2 ? 1.15 : 1);
// coins to upgrade a piece one level, and what salvaging it gives back
export function upCost(it, lvl = it.lvl || 0) { return Math.round(60 * Math.pow(1.45, lvl) * RARITY[it.rar].k * (1 + 0.25 * ((TIER[it.set] || 1) - 1)) / 5) * 5; }
export function spent(it) { let s = 0; for (let l = 0; l < (it.lvl || 0); l++) s += upCost(it, l); return s; }
export function salvageValue(it) { return Math.round(12 * RARITY[it.rar].k * RARITY[it.rar].k * (1 + 0.12 * ((TIER[it.set] || 1) - 1)) + spent(it) * 0.4); }

// ---------- fusion: 5 Common → 1 Uncommon, 4 Uncommon → 1 Rare, 3 Rare → 1 Epic, 2 Epic → 1 Legendary ----------
// All pieces are of one slot and one rarity (any set). The piece you fuse is the base: the new piece gets its set,
// and the highest level and the best quality of all the pieces used. The others are the weakest pieces you have
// of that slot and rarity (the least upgraded first), never the one you wear.
export const FUSE_N = [5, 4, 3, 2];
export function fusePlan(list, eq, base) {
  if (!validItem(base) || base.rar >= 4) return null;
  const need = FUSE_N[base.rar];
  const pool = list.filter(a => a !== base && a.slot === base.slot && a.rar === base.rar && !eq.includes(a.id))
    .sort((a, b) => (a.lvl - b.lvl) || (score(a) - score(b)) || (a.id - b.id));
  const use = pool.slice(0, need - 1), all = [base, ...use];
  return { base, use, need, have: pool.length + 1, ok: use.length === need - 1,
    lost: Math.max(0, all.filter(a => a.lvl > 0).length - 1),       // upgraded pieces whose levels don't carry over
    out: { set: base.set, slot: base.slot, rar: base.rar + 1, q: Math.max(...all.map(a => a.q)), lvl: Math.max(...all.map(a => a.lvl)) } };
}
// the base for fusing a whole group: the piece you wear if it is in it (so you keep wearing it), else the strongest
export function fuseBase(list, eq, slot, rar) {
  const g = list.filter(a => a.slot === slot && a.rar === rar);
  return g.find(a => eq.includes(a.id)) || g.reduce((b, a) => !b || score(a) > score(b) ? a : b, null);
}

// everything you wear added up: stats (with caps), effect strengths per set and how many pieces of each set
export function armorTotals(items) {
  const S = { hp: 0, def: 0, dmg: 0, crit: 0, spd: 0, cdr: 0, ult: 0 }, U = {}, N = {};
  for (const s of SETS) { U[s] = 0; N[s] = 0; }
  for (const it of items || []) { if (!validItem(it)) continue; const st = itemStats(it); for (const k in st) S[k] += st[k]; U[it.set] += EFF_U[it.rar]; N[it.set]++; }
  if (N.crystal >= 2) S.def += 6; if (N.forest >= 2) S.hp += 35; if (N.frost >= 2) S.cdr += 8; if (N.grave >= 2) S.ult += 15; if (N.lava >= 2) S.dmg += 8;
  for (const k in CAP) S[k] = Math.min(S[k], CAP[k]);
  for (const k in S) S[k] = k === 'hp' ? Math.round(S[k]) : Math.round(S[k] * 10) / 10;
  return { S, U, N };
}
// write what you wear into the fight numbers ("mods") that swings, abilities and taking hits all read
export function applyArmor(m, items) {
  const { S, U, N } = armorTotals(items);
  m.hp += S.hp; m.def = S.def / 100; m.dmg *= 1 + S.dmg / 100; m.crit += S.crit / 100; m.spd = 1 + S.spd / 100; m.cd *= 1 - S.cdr / 100; m.ultK *= 1 + S.ult / 100;
  m.block = U.crystal * 0.025; m.regen = U.forest * 0.002; m.chillHit = U.frost * 0.06; m.leech = U.grave * 0.006; m.burnHit = U.lava * 0.05;
  m.prism = N.crystal >= 4; m.permafrost = N.frost >= 4; m.undying = N.grave >= 4; m.magma = N.lava >= 4;
  if (N.forest >= 4) { m.hpK = 1.12; m.regen += 0.01; }
  if (m.magma) m.burnHit += 0.15;
  m.armorFx = !!(m.block || m.regen || m.chillHit || m.leech || m.burnHit || m.prism || m.permafrost || m.undying);
  return m;
}
// which set bonuses are on, as text
export function activeBonuses(items) {
  const { N } = armorTotals(items), out = [];
  for (const s of SETS) { if (N[s] >= 2) out.push({ set: s, n: 2, text: SET_INFO[s].two }); if (N[s] >= 4) out.push({ set: s, n: 4, text: SET_INFO[s].four }); }
  return out;
}

// ---------- drops (rolled by the party leader after every wave, for every player) ----------
// o: { tier, diff, wave, boss, elite } -> null, or [slot index, rarity, quality 90..110]
export function rollLoot(R, o) {
  const p = o.boss ? 1 : clamp(0.42 + 0.03 * o.tier + (o.diff === 'hard' ? 0.08 : o.diff === 'easy' ? -0.05 : 0) + (o.elite ? 0.2 : 0), 0.2, 0.85);
  if (R() >= p) return null;
  const luck = 1 + 0.025 * Math.min(o.wave || 1, 120) + 0.12 * (o.tier - 1) + (o.diff === 'hard' ? 0.35 : o.diff === 'easy' ? 0 : 0.12) + (o.boss ? 1 : 0);
  const w = RARITY.map((r, i) => (o.boss && i < 2) ? 0 : r.w * Math.pow(luck, i * 0.75));
  let t = w.reduce((s, x) => s + x, 0) * R(), rar = 0;
  for (; rar < 4; rar++) { t -= w[rar]; if (t < 0) break; }
  return [(R() * 5) | 0, rar, 90 + ((R() * 21) | 0)];
}
export function lootItem(set, code) {
  if (!Array.isArray(code) || !SETS.includes(set)) return null;
  const s = code[0] | 0, r = code[1] | 0, q = code[2] | 0;
  if (s < 0 || s > 4 || r < 0 || r > 4 || q < 90 || q > 110) return null;
  return { set, slot: SLOTS[s], rar: r, q: q / 100, lvl: 0 };
}
// what you wear, for the party: per slot 0 or [set index, rarity, level, quality %]
export function packArmor(items) { return SLOTS.map((s, i) => { const it = items && items[i]; return validItem(it) ? [SETS.indexOf(it.set), it.rar, it.lvl | 0, Math.round((it.q || 1) * 100)] : 0; }); }
export function unpackArmor(a) {
  if (!Array.isArray(a)) return [null, null, null, null, null];
  return SLOTS.map((slot, i) => {
    const c = a[i]; if (!Array.isArray(c)) return null;
    const set = SETS[c[0] | 0], rar = c[1] | 0, lvl = c[2] | 0, q = c[3] | 0;
    if (!set || rar < 0 || rar > 4 || lvl < 0 || lvl > MAX_LVL || q < 90 || q > 110) return null;
    return { set, slot, rar, lvl, q: q / 100 };
  });
}

// ---------- the 3D parts ----------
const PF = beanProfile(), H = PF.H;
const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const GOLD = '#ffcf4a';
const PAL = {
  crystal: { a: '#6a4fc4', b: '#33246e', trim: '#e4d8ff', x: '#b58bff', glow: '#8ae8ff', glow2: '#ff8ae6' },
  forest: { a: '#4f8a3a', b: '#3a2716', wood: '#6b4a2a', trim: '#a6d65a', x: '#7fbf4a', glow: '#d8ff5a', glow2: '#ffe14d', petal: '#ff8fb8' },
  frost: { a: '#7398c6', b: '#43628e', trim: '#bfcad8', x: '#7fbde4', glow: '#4ab4f0', glow2: '#bfeaff' },
  grave: { a: '#3d3550', b: '#211c2c', trim: '#ece2c8', x: '#c8bc9c', glow: '#7dffb0', glow2: '#b46bff' },
  lava: { a: '#2e2429', b: '#161114', trim: '#5a3a34', x: '#4a3a3e', glow: '#ff7a1a', glow2: '#ffd23a' }
};
function sp(a, v, out) { v = clamp(v, 0, 1); const r = PF.r(v); return out.set(Math.sin(a) * r, v * H, Math.cos(a) * r * PF.depth + PF.bz(v)); }
// a point on the bean's skin at angle a (0 = the face) and height v (0 = bottom, 1 = top), pushed out along the skin's normal
function skin(a, v, off, out = new THREE.Vector3(), n = new THREE.Vector3()) {
  const e = 0.004;
  sp(a + e, v, _a).sub(sp(a - e, v, _b));
  sp(a, Math.min(1, v + e), _c).sub(sp(a, Math.max(0, v - e), _d));
  n.crossVectors(_a, _c); if (n.lengthSq() < 1e-14) n.set(0, v > 0.5 ? 1 : -1, 0); else n.normalize();
  return sp(a, v, out).addScaledVector(n, off);
}
// how low a cap reaches: at the face, at the sides and at the back
const band = (front, side, back) => a => { const f = (1 - Math.cos(a)) / 2; return front + (back - front) * f + (side - (front + back) / 2) * 4 * f * (1 - f); };
// a curved plate that follows the skin between the heights lo(a) and hi(a), all around (or from a0 to a1); top: closes over the head
function shell(lo, hi, off, o = {}) {
  const na = o.na || 40, nv = o.nv || 8, a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI, full = a1 - a0 > TAU - 1e-4, top = !!o.top;
  const pos = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= na; i++) {
    const a = a0 + (a1 - a0) * i / na, s = j / nv, v0 = lo(a), v1 = top ? 0.996 : hi(a);
    skin(a, lerp(v0, v1, top ? Math.sin(s * Math.PI / 2) : s), off + (o.bulge || 0) * Math.sin(s * Math.PI), p); pos.push(p.x, p.y, p.z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < na; i++) { const A = j * (na + 1) + i, B = A + na + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  if (top) { const c = pos.length / 3, r0 = nv * (na + 1); pos.push(0, H + off, PF.bz(1)); for (let i = 0; i < na; i++) idx.push(r0 + i, r0 + i + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (full) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const i0 = j * (na + 1), i1 = i0 + na; _a.fromBufferAttribute(n, i0).add(_b.fromBufferAttribute(n, i1)).normalize(); n.setXYZ(i0, _a.x, _a.y, _a.z); n.setXYZ(i1, _a.x, _a.y, _a.z); } }
  return g;
}
// make a tube bumpy like fur (rings of rs+1 vertices along the tube)
function fluff(g, n, rs, amt) {
  const p = g.attributes.position, nr = g.attributes.normal;
  for (let k = 0; k < p.count; k++) {
    const i = Math.floor(k / (rs + 1)), j = k % (rs + 1), u = i / n, w = j / rs;
    const f = amt * (0.55 * Math.sin(TAU * (u * 9 + w * 2)) + 0.45 * Math.sin(TAU * (u * 23 - w * 3)));
    const r = g.parameters.radius; p.setXYZ(k, p.getX(k) + nr.getX(k) * r * f, p.getY(k) + nr.getY(k) * r * f, p.getZ(k) + nr.getZ(k) * r * f);
  }
  g.computeVertexNormals(); return g;
}
// a tube along the skin at height f(a) (a rim, a belt, a seam)
function edge(f, off, r, o = {}) {
  const n = o.n || 56, rs = o.rs || 6, a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI, full = a1 - a0 > TAU - 1e-4, pts = [];
  for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + (a1 - a0) * i / n; pts.push(skin(a, f(a), off)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, full, 'centripetal'), n, r, rs, full);
  return o.fluff ? fluff(g, n, rs, o.fluff) : g;
}
// a fur ring around the up axis (cuffs)
function furRing(R, r, y, amt = 0.35) {
  const n = 22, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R)); }
  return fluff(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n, r, 7, true), n, 7, amt);
}
// put a part that was built along +Y at p, pointing along dir, its +X turned toward side
function aim(geo, p, dir, side, s = 1) {
  const Y = _b.copy(dir).normalize(), X = _a.copy(side).addScaledVector(Y, -side.dot(Y));
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize();
  const Z = _c.crossVectors(X, Y);
  _m.makeBasis(X, Y, Z); if (s !== 1) _m.scale(_s.set(s, s, s)); _m.setPosition(p);
  return geo.applyMatrix4(_m);
}
// put a part on the skin: along the skin's normal, tipped toward straight up by o.up
function onSkin(geo, a, v, off, o = {}) {
  const n = new THREE.Vector3(), p = skin(a, v, off, new THREE.Vector3(), n);
  const dir = o.dir ? o.dir.clone() : n.clone(); if (o.up) dir.lerp(UP, o.up).normalize();
  return aim(geo, p, dir, o.side || new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), o.s || 1);
}
// shapes, all built along +Y from the origin
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const ball = (r, sx = 1, sy = 1, sz = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
const dome = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 16, 7, 0, TAU, 0, Math.PI / 2).scale(sx, sy, sz);
const shard = (r, h) => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(r, h * 0.5, r); g.translate(0, h * 0.4, 0); return g; };
const spike = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s).translate(0, h / 2, 0);
const cyl = (r0, r1, h, y = 0, s = 14) => new THREE.CylinderGeometry(r1, r0, h, s).translate(0, y, 0);
const ringY = (R, r, y, arc = TAU) => new THREE.TorusGeometry(R, r, 6, 24, arc).rotateX(Math.PI / 2).translate(0, y, 0);
function horn(len, r, bend, seg = 8) {   // a cone bent toward +X
  const g = new THREE.ConeGeometry(r, len, seg, 7).translate(0, len / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / len; p.setX(i, p.getX(i) + bend * t * t); }
  g.computeVertexNormals(); return g;
}
const leaf = (w, l) => ball(1, w, l, 0.03, 10, 7).translate(0, l * 0.9, 0);
function skull(s = 1) {   // faces +Z; returns [bone parts, dark parts]
  const bone = [ball(0.055 * s, 1, 0.92, 1.04), at(new THREE.BoxGeometry(0.066 * s, 0.032 * s, 0.05 * s), 0, -0.046 * s, 0.012 * s)];
  const dark = [ball(0.016 * s, 1, 1.15, 0.6).translate(-0.022 * s, -0.004 * s, 0.047 * s), ball(0.016 * s, 1, 1.15, 0.6).translate(0.022 * s, -0.004 * s, 0.047 * s), spike(0.009 * s, 0.016 * s, 4).rotateX(Math.PI).translate(0, -0.02 * s, 0.054 * s)];
  return [bone, dark];
}
function bone(len, r) {   // a cartoon bone along +Y
  const parts = [new THREE.CapsuleGeometry(r, len, 3, 7).translate(0, len / 2 + r, 0)];
  for (const y of [0, len + 2 * r]) for (const x of [-1, 1]) parts.push(ball(r * 1.45).translate(x * r * 0.95, y, 0));
  return parts;
}
// the parts of one piece, sorted by look: toon (lit) or glow (unlit, blooms); each one painted in its colour
class Parts {
  constructor() { this.toon = []; this.glow = []; }
  t(g, col) { if (Array.isArray(g)) { for (const x of g) this.t(x, col); return this; } this.toon.push(tint(g, col)); return this; }
  g(g, col) { if (Array.isArray(g)) { for (const x of g) this.g(x, col); return this; } this.glow.push(tint(g, col)); return this; }
  // toon normally, glowing from Epic up
  tg(g, col, glow) { return glow ? this.g(g, col) : this.t(g, col); }
}
const xform = (list, f) => list.map(g => f(g));
// a hanging plate (tassets): an upright band around the bottom of the bean, radius R0 at height y0 to R1 at y1
function skirt(a0, a1, y0, y1, R0, R1, na = 10) {
  const pos = [], idx = [], nv = 3, bz = PF.bz(0.14);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= na; i++) { const a = a0 + (a1 - a0) * i / na, t = j / nv, R = lerp(R0, R1, t) * (1 + 0.03 * Math.sin((i / na) * Math.PI)); pos.push(Math.sin(a) * R, lerp(y0, y1, t), Math.cos(a) * R * PF.depth + bz); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < na; i++) { const A = j * (na + 1) + i, B = A + na + 1; idx.push(A, A + 1, B, A + 1, B + 1, B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- helmets ----------
function helmet(set, rar, P) {
  const B = P.body, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  if (set === 'crystal') {
    const lo = band(0.875, 0.8, 0.7);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), trim);
    const n = rar >= 2 ? 6 : rar >= 1 ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : i / n * TAU, big = i === 0, h = (big ? 0.3 : i % 2 ? 0.16 : 0.22) * (rar === 4 ? 1.3 : 1);
      B.tg(onSkin(shard(big ? 0.06 : 0.045, h), a, 0.9, 0.025, { up: 0.55 }), big ? C.glow : C.x, ep);
    }
    if (rar >= 2) B.tg(onSkin(ball(0.032, 1, 1, 0.6), 0, lo(0) + 0.03, 0.06), C.glow2, ep);
    if (rar === 4) for (let i = 0; i < 10; i++) B.g(onSkin(shard(0.022, 0.09), i / 10 * TAU + 0.3, 0.97, 0.03, { up: 0.8 }), C.glow);
  } else if (set === 'forest') {
    const lo = band(0.87, 0.66, 0.5);
    B.t(shell(lo, null, 0.036, { top: true, nv: 11 }), C.a).t(edge(lo, 0.05, 0.034, { fluff: 0.3 }), trim);
    // antlers: a main beam with tines, growing up and out from the sides
    const tines = rar >= 2 ? 2 : rar >= 1 ? 1 : 0, len = rar === 0 ? 0.12 : rar >= 3 ? 0.36 : 0.3;
    for (const s of [-1, 1]) {
      const n = new THREE.Vector3(), p = skin(s * 1.15, 0.9, 0.02, new THREE.Vector3(), n), dir = n.clone().lerp(UP, 0.55).normalize(), side = new THREE.Vector3(s, 0, -0.2);
      B.t(aim(horn(len, 0.03, 0.09), p, dir, side), C.wood);
      for (let k = 0; k < tines; k++) {
        const h = horn(0.13, 0.018, -0.05), q = p.clone().addScaledVector(dir, len * (0.45 + k * 0.28)).addScaledVector(side.clone().normalize(), 0.03 + k * 0.03);
        B.t(aim(h, q, dir.clone().lerp(new THREE.Vector3(0, 0, k ? -1 : 1), 0.5).normalize(), side), C.wood);
      }
      if (ep) B.g(ball(0.022).translate(...p.clone().addScaledVector(dir, len * 0.75).addScaledVector(new THREE.Vector3(0, 0, 1), 0.04).toArray()), C.glow2);
    }
    if (rar >= 1) for (const a of [-0.5, 0.5]) B.t(onSkin(leaf(0.05, 0.09), a, lo(a) + 0.03, 0.04, { up: 0.3, side: new THREE.Vector3(Math.cos(a), 0.4, -Math.sin(a)) }), C.x);
    if (rar === 4) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; B.g(onSkin(ball(0.026, 1, 0.6, 1), a, lo(a) + 0.045, 0.06), i % 2 ? C.petal : GOLD); }
  } else if (set === 'frost') {
    const lo = band(0.875, 0.78, 0.68);
    B.t(shell(lo, null, 0.035, { top: true, nv: 10 }), C.a).t(edge(lo, 0.055, 0.05, { fluff: 0.38, rs: 7 }), C.trim);
    // a crest of icicles from the forehead over the top
    const n = rar >= 2 ? 5 : rar >= 1 ? 3 : 0;
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), a = t <= 0.5 ? 0 : Math.PI, v = 0.93 + 0.066 * (1 - Math.abs(t - 0.5) * 2), h = 0.11 + 0.08 * Math.sin(t * Math.PI); B.tg(onSkin(shard(0.04, h * (rar === 4 ? 1.35 : 1)), a, v, 0.02, { up: 0.3, side: new THREE.Vector3(1, 0, 0) }), C.x, ep); }
    if (rar >= 2) for (const s of [-1, 1]) B.tg(onSkin(spike(0.03, 0.16, 6), s * 1.35, 0.86, 0.02, { up: 0.4 }), C.x, ep);
    if (rar >= 3) B.g(onSkin(shard(0.035, 0.08), 0, lo(0) + 0.035, 0.07, { up: 0.2 }), C.glow);
    if (rar === 4) for (const s of [-1, 1]) B.t(onSkin(horn(0.2, 0.026, 0.07), s * 1.6, 0.8, 0.02, { up: 0.5, side: new THREE.Vector3(0, 0, -1) }), GOLD);
  } else if (set === 'grave') {
    const lo = band(0.87, 0.7, 0.52);
    B.t(shell(lo, null, 0.036, { top: true, nv: 11 }), C.a).t(edge(lo, 0.05, 0.028), rar === 4 ? GOLD : C.b);
    // a crown of bone spikes
    if (rar >= 2) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; B.t(onSkin(spike(0.026, 0.11 + (i % 2) * 0.04, 6), a, 0.93, 0.02, { up: 0.45 }), C.trim); }
    if (rar >= 2) B.t(edge(() => 0.925, 0.04, 0.022), C.trim);
    if (rar >= 1) {   // a little skull on the forehead
      const [b, d] = skull(rar >= 3 ? 1.15 : 0.95), p = skin(0, 0.935, 0.05), side = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(0, 1, 0.15);
      B.t(xform(b, g => aim(g, p, dir, side)), C.trim); B.tg(xform(d, g => aim(g, p, dir, side)), ep ? C.glow : '#120e18', ep);
    }
    if (rar === 4) B.g(aim(new THREE.ConeGeometry(0.06, 0.2, 8).translate(0, 0.1, 0), new THREE.Vector3(0, H + 0.05, 0), UP, new THREE.Vector3(1, 0, 0)), C.glow);
  } else if (set === 'lava') {
    const lo = band(0.875, 0.78, 0.66);
    B.t(shell(lo, null, 0.036, { top: true, nv: 10 }), C.a).t(edge(lo, 0.05, 0.03), trim);
    // horns curving up and back
    const big = rar >= 2, len = rar === 0 ? 0.13 : big ? 0.34 : 0.22;
    for (const s of [-1, 1]) B.t(onSkin(horn(len, big ? 0.045 : 0.035, -0.14), s * 1.25, 0.86, 0.015, { up: 0.5, side: new THREE.Vector3(0, 0.3, 1) }), rar === 4 ? GOLD : C.x);
    // glowing seams in the obsidian
    if (rar >= 1) B.g(edge(a => 0.95 + 0.012 * Math.sin(a * 5), 0.04, 0.012, { a0: -2.4, a1: 2.4, n: 40, rs: 4 }), C.glow);
    if (rar >= 3) { B.g(edge(a => 0.9 + 0.015 * Math.sin(a * 7 + 1), 0.04, 0.011, { a0: 0.6, a1: 2.8, n: 24, rs: 4 }), C.glow); B.g(edge(a => 0.9 + 0.015 * Math.sin(a * 7 + 1), 0.04, 0.011, { a0: -2.8, a1: -0.6, n: 24, rs: 4 }), C.glow); }
    if (rar >= 2) B.tg(onSkin(spike(0.035, 0.14, 5), 0, 0.97, 0.02, { up: 0.6 }), ep ? C.glow2 : C.x, ep);
    if (rar === 4) for (const s of [-1, 1]) B.g(onSkin(ball(0.032).translate(-0.14, len, 0), s * 1.25, 0.86, 0.015, { up: 0.5, side: new THREE.Vector3(0, 0.3, 1) }), C.glow2);
  }
}
// ---------- chest plates (with shoulder pads) ----------
function chest(set, rar, P) {
  const B = P.body, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const lo = () => 0.15, hi = a => { const f = (1 - Math.cos(a)) / 2; return 0.4 + 0.2 * Math.pow(f, 0.8); };
  const main = set === 'forest' ? C.wood : C.a;
  B.t(shell(lo, hi, 0.03, { nv: 7 }), main);
  if (set === 'frost') B.t(edge(hi, 0.05, 0.045, { fluff: 0.38, rs: 7 }), C.trim); else B.t(edge(hi, 0.045, 0.026), set === 'grave' ? C.b : trim);
  B.t(edge(lo, 0.045, 0.028), set === 'forest' ? C.b : C.b);
  // shoulder pads
  for (const s of [-1, 1]) {
    const n = new THREE.Vector3(), p = skin(s * Math.PI / 2, 0.57, 0.03, new THREE.Vector3(), n), dir = n.clone().lerp(UP, 0.55).normalize(), side = new THREE.Vector3(0, 0, s);
    const pad = (g, col, glow) => B.tg(aim(g, p, dir, side), col, glow);
    pad(dome(0.17, 1, 0.75, 1.05), set === 'forest' ? C.a : set === 'grave' ? C.trim : C.a);
    pad(ringY(0.168, 0.02, 0.0).scale(1, 1, 1.05), set === 'grave' ? C.b : trim);
    if (set === 'crystal' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 1); k++) pad(at(shard(0.04, 0.2 - k * 0.04), (k - 1) * 0.06 * s, 0.08, (k - 1) * 0.05, (k - 1) * 0.3, 0, -s * 0.35 * (k + 1) / 2), k === 0 ? C.glow : C.x, ep);
    if (set === 'forest' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 2); k++) pad(at(leaf(0.06, 0.12), 0, 0.06, 0, 0.7 - k * 0.7, 0, -s * 0.9), k === 1 ? C.trim : C.x);
    if (set === 'frost') { pad(furRing(0.17, 0.03, -0.01, 0.4), C.trim); if (rar >= 2) for (let k = -1; k <= 1; k++) B.tg(aim(spike(0.024, 0.13 - Math.abs(k) * 0.03, 6), p.clone().add(new THREE.Vector3(s * 0.12, -0.05, k * 0.08)), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)), C.x, ep); }
    if (set === 'grave' && rar >= 1) for (let k = 0; k < (rar >= 2 ? 3 : 1); k++) pad(at(spike(0.024, 0.12, 6), (k - (rar >= 2 ? 1 : 0)) * 0.07, 0.1, 0, 0, 0, -s * 0.5), C.trim);
    if (set === 'lava') { pad(at(horn(rar >= 2 ? 0.2 : 0.11, 0.04, 0.05 * s), 0, 0.08, 0, 0, 0, -s * 0.4), rar === 4 ? GOLD : C.x); if (rar >= 1) pad(ringY(0.134, 0.012, 0.08), C.glow, true); }
  }
  // the front
  if (set === 'crystal') {
    if (rar >= 1) B.tg(onSkin(new THREE.OctahedronGeometry(1, 0).scale(0.072, 0.04, 0.1), 0, 0.28, 0.035), rar >= 2 ? C.glow : C.x, rar >= 2);
    if (rar >= 2) for (const s of [-1, 1]) B.t(edge(a => 0.29 + s * 0.09 - s * 0.05 * Math.abs(a), 0.05, 0.016, { a0: -0.9, a1: 0.9, n: 20, rs: 5 }), trim);
  } else if (set === 'forest') {
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) B.t(shell(() => 0.17, () => 0.38, 0.042, { a0: a - 0.06, a1: a + 0.06, na: 3, nv: 6 }), C.b);   // bark ridges
    if (rar >= 1) B.t(onSkin(at(leaf(0.06, 0.1), 0, 0, 0, 0, 0, 0.6), 0.25, 0.33, 0.04, { up: 0.2 }), C.x).t(onSkin(at(leaf(0.06, 0.1), 0, 0, 0, 0, 0, -0.6), -0.25, 0.33, 0.04, { up: 0.2 }), C.trim);
    if (rar >= 2) B.tg(onSkin(ball(0.045, 1, 1, 0.6), 0, 0.3, 0.04), ep ? C.glow : C.trim, ep);
    if (rar === 4) for (let i = 0; i < 5; i++) B.g(onSkin(ball(0.02), (i - 2) * 0.32, 0.39, 0.05), i % 2 ? C.petal : GOLD);
  } else if (set === 'frost') {
    if (rar >= 1) { const g = []; for (let i = 0; i < 3; i++) g.push(new THREE.BoxGeometry(0.016, 0.16, 0.012).rotateZ(i * Math.PI / 3)); for (const x of g) B.tg(onSkin(x, 0, 0.28, 0.042, { dir: new THREE.Vector3(0, 1, 0), side: new THREE.Vector3(1, 0, 0) }), rar >= 2 ? C.glow : C.b, rar >= 2); }
    if (rar >= 2) for (const a of [-0.55, 0.55]) B.tg(onSkin(spike(0.022, 0.1, 6).rotateX(Math.PI), a, 0.17, 0.05, { dir: UP, side: new THREE.Vector3(1, 0, 0) }), C.x, ep);
  } else if (set === 'grave') {
    // a ribcage on the front
    const ribs = rar >= 1 ? 3 : 2;
    for (let i = 0; i < ribs; i++) { const v = 0.36 - i * 0.075, w = 0.85 - i * 0.08; for (const s of [-1, 1]) B.t(edge(a => v - 0.03 * Math.abs(a) / w, 0.045, 0.016, { a0: s > 0 ? 0.07 : -w, a1: s > 0 ? w : -0.07, n: 12, rs: 5 }), C.trim); }
    B.t(shell(() => 0.17, () => 0.39, 0.045, { a0: -0.07, a1: 0.07, na: 2, nv: 6 }), C.trim);   // the breastbone
    // a spine down the back
    if (rar >= 1) for (let i = 0; i < 5; i++) {
      const v = 0.55 - i * 0.085; B.t(onSkin(ball(0.034 - i * 0.002, 1.5, 0.6, 0.85, 10, 6), Math.PI, v, 0.04), C.trim);
      if (rar >= 3 && i % 2 === 0) B.g(onSkin(spike(0.013, 0.07, 5), Math.PI, v, 0.055, { up: 0.35 }), C.glow);
    }
    if (rar >= 3) B.g(onSkin(ball(0.03, 1, 1, 0.6), 0, 0.4, 0.06), C.glow);
    if (rar === 4) B.g(edge(() => 0.155, 0.06, 0.012), C.glow);
  } else if (set === 'lava') {
    // glowing cracks between the obsidian plates
    if (rar >= 1) B.g(edge(a => 0.3 + 0.03 * Math.sin(a * 6), 0.04, 0.012, { a0: -1.3, a1: 1.3, n: 30, rs: 4 }), C.glow);
    if (rar >= 2) { B.g(edge(a => 0.22 + 0.025 * Math.sin(a * 5 + 2), 0.04, 0.011, { a0: -1.1, a1: 1.1, n: 26, rs: 4 }), C.glow); B.tg(onSkin(ball(0.05, 1, 1, 0.55), 0, 0.27, 0.04), C.glow2, true); }
    if (rar >= 3) B.g(edge(a => 0.3 + 0.03 * Math.sin(a * 6), 0.04, 0.012, { a0: 1.9, a1: 4.4, n: 30, rs: 4 }), C.glow);
  }
}
// ---------- gloves (on each hand: the arm hangs along -Y, the hand is at y -0.3) ----------
function gloves(set, rar, P) {
  const A = P.arm, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const glove = set === 'forest' ? C.wood : set === 'grave' ? C.b : C.a;
  A.t(ball(0.103, 1, 1.05, 1).translate(0, -0.3, 0), glove);
  if (set === 'frost') A.t(furRing(0.085, 0.034, -0.215), C.trim); else A.t(cyl(0.078, 0.09, 0.085, -0.215), set === 'grave' ? C.trim : trim);
  const around = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU + 0.4); };
  if (set === 'crystal' && rar >= 1) around(rar >= 2 ? 3 : 2, a => A.tg(aim(shard(0.026, 0.1), new THREE.Vector3(Math.cos(a) * 0.085, -0.2, Math.sin(a) * 0.085), new THREE.Vector3(Math.cos(a), 0.9, Math.sin(a)), UP), C.x, ep));
  if (set === 'crystal' && rar >= 3) A.g(ball(0.03).translate(0, -0.4, 0), C.glow);
  if (set === 'forest' && rar >= 1) { around(rar >= 2 ? 5 : 3, a => A.t(aim(spike(0.014, 0.05, 5), new THREE.Vector3(Math.cos(a) * 0.088, -0.215, Math.sin(a) * 0.088), new THREE.Vector3(Math.cos(a), 0.3, Math.sin(a)), UP), C.trim)); A.t(ringY(0.104, 0.013, -0.27), C.x); }
  if (set === 'forest' && rar >= 3) A.g(ball(0.018).translate(0.07, -0.25, 0.06), C.glow2);
  if (set === 'frost' && rar >= 2) around(3, a => A.tg(aim(shard(0.022, 0.08), new THREE.Vector3(Math.cos(a) * 0.09, -0.3, Math.sin(a) * 0.09), new THREE.Vector3(Math.cos(a), 0.2, Math.sin(a)), UP), C.x, ep));
  if (set === 'grave') { if (rar >= 1) around(4, a => A.tg(ball(0.022).translate(Math.cos(a) * 0.098, -0.33, Math.sin(a) * 0.098), ep ? C.glow : C.trim, ep)); if (rar >= 2) A.t(ringY(0.1, 0.012, -0.27), C.trim); }
  if (set === 'lava') { A.g(ringY(0.104, 0.009, -0.3), C.glow); if (rar >= 1) around(rar >= 2 ? 3 : 2, a => A.t(aim(spike(0.022, rar >= 2 ? 0.09 : 0.06, 5), new THREE.Vector3(Math.cos(a) * 0.088, -0.2, Math.sin(a) * 0.088), new THREE.Vector3(Math.cos(a), 0.6, Math.sin(a)), UP), rar === 4 ? GOLD : C.x)); if (ep) A.g(ringY(0.1, 0.009, -0.34), C.glow2); }
}
// ---------- legs: a belt with plates around the bottom of the bean, and knee guards ----------
function legs(set, rar, P) {
  const B = P.body, L = P.leg, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const plate = set === 'forest' ? C.wood : set === 'frost' ? C.a : C.a;
  B.t(edge(() => 0.145, 0.04, 0.032), set === 'grave' ? C.b : trim);
  for (const [a0, a1] of [[-0.95, -0.14], [0.14, 0.95], [-2.6, -1.25], [1.25, 2.6]]) B.t(skirt(a0, a1, 0.0, 0.15, 0.4, 0.39), plate);
  B.t(onSkin(new THREE.BoxGeometry(0.09, 0.07, 0.03), 0, 0.145, 0.055, { dir: UP, side: new THREE.Vector3(1, 0, 0) }), rar === 4 ? GOLD : set === 'grave' ? C.trim : C.b);
  L.t(cyl(0.086, 0.092, 0.11, -0.07), plate);
  L.t(ball(0.05, 1, 1, 0.75).translate(0, -0.055, 0.078), trim);
  if (set === 'crystal' && rar >= 1) L.tg(aim(shard(0.025, 0.09), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.5, 1), new THREE.Vector3(1, 0, 0)), C.x, ep);
  if (set === 'crystal' && rar >= 2) B.tg(onSkin(new THREE.OctahedronGeometry(1, 0).scale(0.032, 0.02, 0.042), 0, 0.145, 0.07), C.glow, true);
  if (set === 'forest' && rar >= 1) L.t(aim(leaf(0.04, 0.08), new THREE.Vector3(0, -0.02, 0.1), new THREE.Vector3(0, 1, 0.5), new THREE.Vector3(1, 0, 0)), C.x);
  if (set === 'forest' && rar >= 2) B.t(edge(a => 0.09 + 0.02 * Math.sin(a * 9), 0.05, 0.01, { n: 72, rs: 4 }), C.x);
  if (set === 'frost') { L.t(furRing(0.088, 0.026, -0.012), C.trim); if (rar >= 2) L.tg(aim(spike(0.02, 0.08, 6), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.4, 1), new THREE.Vector3(1, 0, 0)), C.x, ep); }
  if (set === 'grave' && rar >= 1) { const [b, d] = skull(0.7), p = new THREE.Vector3(0, -0.05, 0.1), dir = new THREE.Vector3(0, 1, 0.1), sd = new THREE.Vector3(1, 0, 0); L.t(xform(b, g => aim(g, p, dir, sd)), C.trim); L.tg(xform(d, g => aim(g, p, dir, sd)), ep ? C.glow : '#120e18', ep); }
  if (set === 'lava') { L.g(ringY(0.092, 0.008, -0.04), C.glow); if (rar >= 1) L.t(aim(spike(0.022, rar >= 2 ? 0.1 : 0.06, 5), new THREE.Vector3(0, -0.05, 0.11), new THREE.Vector3(0, 0.3, 1), new THREE.Vector3(1, 0, 0)), rar === 4 ? GOLD : C.x); if (ep) B.g(edge(() => 0.08, 0.055, 0.009, { a0: -0.9, a1: 0.9, n: 20, rs: 4 }), C.glow); }
}
// ---------- boots (the foot is at (0, -0.2, 0.05) in the leg) ----------
function boots(set, rar, P) {
  const L = P.leg, C = PAL[set], trim = rar === 4 ? GOLD : C.trim, ep = rar >= 3;
  const boot = set === 'forest' ? C.wood : set === 'grave' ? C.b : C.a;
  L.t(ball(1, 0.124, 0.088, 0.168, 14, 10).translate(0, -0.197, 0.055), boot);
  L.t(ball(1, 0.128, 0.03, 0.172, 14, 6).translate(0, -0.262, 0.055), set === 'frost' ? C.b : set === 'lava' ? '#0c0a0c' : '#2a2026');
  if (set === 'frost') L.t(furRing(0.09, 0.036, -0.128), C.trim); else L.t(cyl(0.1, 0.092, 0.085, -0.135), trim);
  if (set === 'crystal' && rar >= 1) { L.tg(aim(shard(0.03, rar >= 2 ? 0.14 : 0.09), new THREE.Vector3(0, -0.15, -0.07), new THREE.Vector3(0, 0.6, -1), new THREE.Vector3(1, 0, 0)), C.x, ep); if (rar >= 2) L.tg(ball(0.03, 1, 0.8, 1).translate(0, -0.17, 0.2), C.glow, true); }
  if (set === 'forest' && rar >= 1) { for (const s of [-1, 1]) L.t(aim(horn(0.09, 0.016, 0.03 * s), new THREE.Vector3(s * 0.05, -0.235, 0.17), new THREE.Vector3(s * 0.4, -0.3, 1), new THREE.Vector3(s, 0, 0)), C.b); L.t(aim(leaf(0.04, 0.08), new THREE.Vector3(0.06, -0.11, 0.05), new THREE.Vector3(0.6, 1, 0.3), new THREE.Vector3(0, 0, 1)), C.x); }
  if (set === 'forest' && rar >= 3) L.g(ball(0.016).translate(-0.07, -0.11, 0.06), C.glow2);
  if (set === 'frost' && rar >= 2) L.tg(aim(spike(0.024, 0.1, 6), new THREE.Vector3(0, -0.18, -0.09), new THREE.Vector3(0, 0.3, -1), new THREE.Vector3(1, 0, 0)), C.x, ep);
  if (set === 'grave') { if (rar >= 1) L.t(ball(1, 0.1, 0.06, 0.07, 12, 8).translate(0, -0.2, 0.17), C.trim); if (rar >= 2) L.t(ringY(0.125, 0.012, -0.19).scale(1, 1, 1.32).translate(0, 0, 0.055), C.trim); if (ep) L.g(ball(0.018).translate(0, -0.17, 0.235), C.glow); }
  if (set === 'lava') { L.g(ringY(0.126, 0.008, -0.235).scale(1, 1, 1.33).translate(0, 0, 0.055), C.glow); if (rar >= 1) for (const s of [-1, 1]) L.t(aim(spike(0.02, rar >= 2 ? 0.09 : 0.06, 5), new THREE.Vector3(s * 0.05, -0.16, -0.08), new THREE.Vector3(s * 0.4, 0.4, -1), new THREE.Vector3(1, 0, 0)), rar === 4 ? GOLD : C.x); }
}
const BUILD = { helmet, chest, gloves, legs, boots };
const cache = new Map();
function piece(slot, set, rar) {
  const k = slot + set + rar; if (cache.has(k)) return cache.get(k);
  const P = { body: new Parts(), arm: new Parts(), leg: new Parts() };
  try { BUILD[slot](set, rar, P); } catch (e) { console.error('armor', slot, set, e); }
  cache.set(k, P); return P;
}
let MT = null, MG = null;
// put armor on a bean. looks: 5 entries in slot order, each null or { set, rar }
export function dressBean(bean, looks) {
  const key = (looks || []).map(l => l && SETS.includes(l.set) ? l.set + (l.rar | 0) : '-').join(',');
  if (bean.armorKey === key) return; bean.armorKey = key;
  if (bean.armor) { for (const m of bean.armor) { m.removeFromParent(); if (!m.userData.shared) m.geometry.dispose(); } }
  bean.armor = [];
  if (!looks || !looks.some(Boolean)) return;
  MT = MT || T('#ffffff', { vc: true }); MG = MG || G('#ffffff', { vc: true });
  const all = { body: { toon: [], glow: [] }, arm: { toon: [], glow: [] }, leg: { toon: [], glow: [] } };
  SLOTS.forEach((slot, i) => { const l = looks[i]; if (!l || !SETS.includes(l.set)) return; const P = piece(slot, l.set, clamp(l.rar | 0, 0, 4)); for (const w in all) { all[w].toon.push(...P[w].toon); all[w].glow.push(...P[w].glow); } });
  const add = (parents, list, mat, shadow) => {
    if (!list.length) return; const geo = merge(list);
    parents.forEach((p, i) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.userData.shared = i > 0; p.add(m); bean.armor.push(m); });
  };
  add([bean.body], all.body.toon, MT, true); add([bean.body], all.body.glow, MG, false);
  add(bean.arms, all.arm.toon, MT, true); add(bean.arms, all.arm.glow, MG, false);
  add(bean.legs, all.leg.toon, MT, true); add(bean.legs, all.leg.glow, MG, false);
}
export const looksOf = items => SLOTS.map((s, i) => items && items[i] ? { set: items[i].set, rar: items[i].rar } : null);
export function showArmor(bean, on) { if (bean.armor) for (const m of bean.armor) m.visible = on; }

// ---------- pictures of single pieces (inventory, loot messages, results) ----------
// drawn once per look by a small separate renderer (same materials and colours as in the game), with an ink
// outline like the game's, and kept as image URLs
const ARM_POS = [-1, 1].map(s => new THREE.Vector3((PF.r(0.47) + 0.01) * s, 0.47 * H, PF.bz(0.47) * 0.6));
const LEG_POS = [-1, 1].map(s => new THREE.Vector3(0.17 * s, 0.06, 0.02));
const VIEW = { helmet: [0.55, 0.55, 1], chest: [0.6, 0.12, 1], gloves: [0.25, 0.3, 1], legs: [0.5, 0.2, 1], boots: [0.7, 0.45, 1] };
const GLOVE_POS = [-1, 1].map(s => new THREE.Vector3(0.115 * s, 0, 0)), KNEE_POS = [-1, 1].map(s => new THREE.Vector3(0.19 * s, -0.09, 0.08));
let TK = null; const thumbs = new Map();
function thumbKit() {
  if (TK !== null) return TK;
  try {
    const canvas = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 40);
    scene.add(new THREE.HemisphereLight('#f4f0ff', '#3a2c4a', 1.5));
    const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(2, 4, 5); scene.add(sun);
    const rim = new THREE.DirectionalLight('#9fc0ff', 0.9); rim.position.set(-4, 2, -3); scene.add(rim);
    TK = { r, scene, cam, sil: document.createElement('canvas'), out: document.createElement('canvas') };
  } catch (e) { console.warn('armor pictures are off', e); TK = false; }
  return TK;
}
export function armorThumb(set, slot, rar, size = 128) {
  rar = clamp(rar | 0, 0, 4); const key = set + slot + rar + '/' + size;
  if (thumbs.has(key)) return thumbs.get(key);
  let url = '';
  const K = thumbKit();
  if (K && SETS.includes(set) && SLOTS.includes(slot)) {
    const grp = new THREE.Group(), made = [];
    try {
      const P = piece(slot, set, rar), O = [new THREE.Vector3()];
      MT = MT || T('#ffffff', { vc: true }); MG = MG || G('#ffffff', { vc: true });
      const add = (list, mat, at) => { if (!list.length) return; const geo = merge(list); made.push(geo); for (const p of at) { const m = new THREE.Mesh(geo, mat); m.position.copy(p); grp.add(m); } };
      add(P.body.toon, MT, O); add(P.body.glow, MG, O); const AP = slot === 'gloves' ? GLOVE_POS : ARM_POS; add(P.arm.toon, MT, AP); add(P.arm.glow, MG, AP); const LP = slot === 'legs' ? KNEE_POS : LEG_POS; add(P.leg.toon, MT, LP); add(P.leg.glow, MG, LP);
      grp.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
      const v = VIEW[slot], dir = new THREE.Vector3(v[0], v[1], v[2]).normalize();
      K.cam.position.copy(c).addScaledVector(dir, rad / Math.sin(K.cam.fov * Math.PI / 360) * 0.98); K.cam.lookAt(c); K.cam.updateMatrixWorld();
      K.scene.add(grp); K.r.setSize(size, size, false); K.r.render(K.scene, K.cam);
      // the ink outline: the silhouette in dark ink, drawn a little around, then the picture on top
      const src = K.r.domElement, w = Math.max(1, Math.round(size / 56)), S = K.sil, Q = K.out;
      S.width = Q.width = S.height = Q.height = size;
      const s = S.getContext('2d'); s.clearRect(0, 0, size, size); s.drawImage(src, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#120a1e'; s.fillRect(0, 0, size, size); s.globalCompositeOperation = 'source-over';
      const q = Q.getContext('2d'); q.clearRect(0, 0, size, size);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; q.drawImage(S, Math.round(Math.cos(a) * w), Math.round(Math.sin(a) * w)); }
      q.drawImage(src, 0, 0);
      url = Q.toDataURL('image/png');
    } catch (e) { console.warn('armor picture', e); }
    K.scene.remove(grp); for (const g of made) g.dispose();
  }
  thumbs.set(key, url); return url;
}
export const itemThumb = (it, size) => it ? armorThumb(it.set, it.slot, it.rar, size) : '';
// is that picture made already? (the inventory makes missing ones a few per frame)
export const hasThumb = (set, slot, rar, size = 128) => thumbs.has(set + slot + clamp(rar | 0, 0, 4) + '/' + size);
// the stats of a piece as short text: "+34 Max HP · +3.1% Defense"
export function statText(it, lvl, sep = ' · ') { const st = itemStats(it, lvl); return STAT_ORDER.filter(k => st[k]).map(k => fmtStat(k, st[k]) + ' ' + STAT_LABEL[k]).join(sep); }
// which set a dungeon drops: every dungeon has its own
export const mapSet = mapId => SETS.includes(mapId) ? mapId : 'crystal';

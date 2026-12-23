// Small things that every film of Lantern Night needs: people who stand where the picture wants them, who hold a lantern
// in both hands, and who step out of the way when they are in front of the camera.
import { THREE, clamp, lerp, TAU } from '../core/engine.js';
import { stand } from './homecoming.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);
export const to = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);      // which way it is from a to b ([x, z] each)
export const between = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };

// whoever stands between the camera (e) and what it looks at (l) is not there for as long as this picture lasts (keep: those it is about)
export function aside(app, e, l, keep = [], wide = 0.75) {
  const T = app.party.town, dx = l ? l.x - e.x : 0, dz = l ? l.z - e.z : 0, d = Math.hypot(dx, dz) || 1;
  for (const v of T.people) {
    if (v.aside) { v.aside = false; v.film = null; } if (!l || v.film || keep.includes(v.id)) continue;
    const px = v.pos.x - e.x, pz = v.pos.z - e.z, a = (px * dx + pz * dz) / d, b = Math.abs(px * dz - pz * dx) / d; if (a > -0.7 && a < d - 0.45 && b < wide + a * 0.14) { v.aside = true; v.film = { x: v.pos.x, z: v.pos.z, hide: true }; }
  }
}
// a list of pictures for the Cinema, where every one of them knows who it is about: { …, of: ['vela'] }
export const clean = (app, shots) => shots.map(s => s.of ? { ...s, enter: (f) => { const q = f.shots[f.i]; aside(app, q._from[0], q._from[1], s.of, s.wide); if (s.enter) s.enter(f); } } : s);

// two who talk to each other, both turned a little towards us (k)
export function pair(app, a, A, b, B, cam, act = 'idle', act2 = act, k = 0.38) { stand(app, a, A[0], A[1], between(to(A, B), to(A, cam), k), act); stand(app, b, B[0], B[1], between(to(B, A), to(B, cam), k), act2); }

// how somebody holds a lantern: up = 0 at the chest .. 1 as high as they can. (l: the lantern, a child of the bean's root)
export const LOW = 0.43, HIGH = 1.2;
export const armsOf = (up = 0, wide = 0.21) => ({ h0: v3(-wide, lerp(0.33, 1.06, up), lerp(0.45, 0.42, up)), h1: v3(wide, lerp(0.33, 1.06, up), lerp(0.45, 0.42, up)), lean: -0.06 * up, twist: 0, bob: 0 });
export function setArms(q, up) { const y = lerp(0.33, 1.06, up), z = lerp(0.45, 0.42, up); q.h0.y = q.h1.y = y; q.h0.z = q.h1.z = z; q.lean = -0.08 * up; }
export const setLan = (l, up) => l.root.position.set(0, lerp(LOW, HIGH, up), lerp(0.53, 0.46, up));
// a lantern in both hands of one of the party's people, while they stand there (null: they put it away again)
export function held(v, l) {
  if (!l) { v.do = null; if (v.lan) v.lan.root.visible = false; if (v.tool) v.tool.visible = true; return null; }
  if (l === true) l = v.lan || v.town.app.party.lantern(); v.lan = l; v.rig.root.add(l.root); l.root.rotation.set(0, 0, 0); setLan(l, 0); l.root.visible = true; if (v.tool) v.tool.visible = false; const h = armsOf(0); v.do = () => h; return l;
}

// a bowl of noodles from Lumen Row (with a little steam)
export function bowl() {
  const g = new THREE.Group(), M = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), add = (geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  add(new THREE.LatheGeometry([[0.05, 0], [0.09, 0.012], [0.16, 0.07], [0.19, 0.15], [0.178, 0.15], [0.15, 0.08], [0.02, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 20), M('#e8506a', { side: THREE.DoubleSide })); add(new THREE.CircleGeometry(0.168, 20).rotateX(-Math.PI / 2), M('#b8662a'), 0, 0.118, 0);
  const n = M('#ffe6a0'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.034, q = add(new THREE.TorusGeometry(0.052 + (i % 4) * 0.012, 0.0125, 5, 14, 4.4), n, Math.cos(a) * r, 0.128 + (i % 3) * 0.012, Math.sin(a) * r); q.rotation.set(Math.PI / 2 + Math.sin(i) * 0.35, Math.cos(i * 2) * 0.3, a); }
  add(new THREE.SphereGeometry(0.04, 10, 8).scale(1, 0.6, 1), M('#ffffff'), 0.07, 0.145, 0.05); add(new THREE.SphereGeometry(0.022, 8, 6), M('#ffb03a'), 0.07, 0.163, 0.05); for (const x of [-0.012, 0.018]) { const s = add(new THREE.CylinderGeometry(0.0065, 0.0085, 0.4, 6), M('#6a3a22'), -0.1 + x, 0.21, -0.02); s.rotation.set(0.5, 0, 0.75 + x); }
  g.userData.free = () => { g.removeFromParent(); g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); }; return g;
}

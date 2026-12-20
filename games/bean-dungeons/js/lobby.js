// The 3D lobby: your bean in the middle of a glowing rune platform in front of the dungeon gate, your party
// beside you (all idling and showing off their weapons), and the menus: Play, Shop, Inventory, Map, Party and Settings.
import { THREE, clamp, lerp, rand, TAU, T, G, rockGeo, merge, place, tint, fxLayer, smooth } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS, evoCount, topEvo } from './weapons.js';
import { MAPS, MAP_ORDER } from './maps.js';
import { BOSSES } from './boss.js';
import { DIFF, WAVES, wavePlan } from './sim.js';
import { COLORS } from './save.js';
import { $, esc } from './ui.js';
import { dressAll } from './cosmetics.js';
import { pieceModel, unpackPiece, boonText, RARITY, SLOTS as ASLOTS } from './armor.js';
import { STORY, storyOpen, storyNew, finalOpen } from './story.js';

const SLOTS = [[0, 0.2], [-2.4, -0.7], [2.4, -0.7], [-4.6, -1.9]];
const STANDS = [[0.95, -0.55], [-1.45, -1.45], [3.3, -1.45], [-3.65, -2.65]];      // each bean's trophy stand: a little behind it, on the side away from its sword
// a soft round glow (behind each trophy, in its rarity's colour)
let GLOW = null;
function glowTex() {
  if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.35, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  GLOW = new THREE.CanvasTexture(c); return GLOW;
}
const _v = new THREE.Vector3();
const PORTAL_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PORTAL_FS = `uniform float time; varying vec2 vUv;
void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.; float a = atan(p.y, p.x);
  float sw = sin(a * 3. + r * 9. - time * 2.2) * 0.5 + 0.5; float sw2 = sin(a * 5. - r * 14. + time * 3.1) * 0.5 + 0.5;
  vec3 c = mix(vec3(0.07, 0.02, 0.18), vec3(0.62, 0.3, 1.), pow(sw, 2.5) * smoothstep(0.05, 0.85, r));
  c = mix(c, vec3(0.3, 0.92, 1.), pow(sw2, 4.) * 0.55 * r);
  c += vec3(0.85, 0.55, 1.) * smoothstep(0.72, 0.97, r) * 0.75;
  c += vec3(0.75, 0.55, 1.) * smoothstep(0.32, 0., r) * 0.3;
  float edge = smoothstep(1., 0.95, r); gl_FragColor = vec4(c, edge * 0.96); }`;

// "Katana · Lv 12 ★★": a party member's weapon, its level and a star per evolved ability (in the top tier's colour)
const wLabel = p => { const W = WEAPONS[p.wid]; if (!W) return ''; const l = p.wl | 0, n = evoCount(l); return esc(W.name) + (l ? ` · Lv ${l}` : '') + (n ? ` <i class="evo ev${topEvo(l)}">${'★'.repeat(n)}</i>` : ''); };

// CONTINUE RUN's small line: where the saved solo run goes on (the wave it starts again at, or the boss)
function contText(R) {
  const c = R.cfg, M = MAPS[c.map], D = DIFF[c.diff], name = M ? M.name : '', done = Math.max(0, R.done | 0);
  if (c.mode === 'final') return 'The Final Battle · ' + (D ? D.name : '');
  if (c.mode === 'rush') return `Boss ${Math.min(10, done + 1)} of 10 · ${name}`;
  if (c.mode === 'infinity') return `Wave ${done + 1} · ${name} · Infinity`;
  return (done >= (c.waves | 0) && c.waves ? 'The boss' : 'Wave ' + (done + 1)) + ` · ${name} · ${D ? D.name : ''}`;
}
export class Lobby {
  constructor(app) {
    this.app = app; this.stage = app.stage; this.t = 0; this.beans = []; this.tags = []; this.anchors = []; this.flourishT = 3;
    this.cam = { pos: new THREE.Vector3(0, 2.5, 10.5), look: new THREE.Vector3(0, 1, 0), fov: 32 };
    this.ward = false; this.wardK = 0; this.tryCos = null;     // the wardrobe: the camera comes close to your bean
    this.grp = new THREE.Group(); this.stage.scene.add(this.grp); this.grp.visible = false;
    this.build();
    this.bindUI();
  }
  // ---------- the 3D set ----------
  build() {
    const g = this.grp, R = Math.random;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 64), T('#221c36')); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.42; ground.receiveShadow = true; g.add(ground);
    // the rune platform
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.9, 0.45, 48), T('#4b4270')); plat.position.y = -0.225; plat.receiveShadow = true; plat.castShadow = true; g.add(plat);
    const top = new THREE.Mesh(new THREE.CircleGeometry(5.1, 48), T('#5a5088')); top.rotation.x = -Math.PI / 2; top.position.y = 0.005; top.receiveShadow = true; g.add(top);
    const rune = new THREE.Mesh(new THREE.RingGeometry(4.55, 4.75, 64), G('#a77bff', { add: true, opacity: 0.9 })); rune.rotation.x = -Math.PI / 2; rune.position.y = 0.02; fxLayer(rune); g.add(rune); this.rune = rune;
    const rune2 = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.7, 6), G('#3ff0ff', { add: true, opacity: 0.6 })); rune2.rotation.x = -Math.PI / 2; rune2.position.y = 0.02; fxLayer(rune2); g.add(rune2); this.rune2 = rune2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.12), G('#d4b4ff', { add: true, opacity: 0.85 })); m.position.set(Math.cos(a) * 4.98, 0.02, Math.sin(a) * 4.98); m.rotation.y = -a; fxLayer(m); g.add(m); }
    // the dungeon gate with its swirling portal
    const gate = new THREE.Group(); gate.position.set(0, -0.4, -9.5); g.add(gate);
    const stone = T('#3a3358'), stone2 = T('#2c2646');
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(merge([place(rockGeo(1.1, 3 + s, 1, 1), 0, 0.9, 0, 0, 0, 0, 1, 1.1, 1), place(new THREE.BoxGeometry(1.6, 6.2, 1.6), 0, 3.1, 0), place(rockGeo(0.95, 9 + s, 1, 0.9), 0, 6.4, 0)]), stone);
      p.position.x = s * 4.3; p.castShadow = true; p.receiveShadow = true; gate.add(p);
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), G('#c58bff')); cr.scale.set(0.6, 1.4, 0.6); cr.position.set(s * 4.3, 7.6, 0.2); fxLayer(cr); gate.add(cr);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.75, 8, 24, Math.PI), stone2); arch.position.y = 6.2; arch.castShadow = true; gate.add(arch);
    this.portalMat = new THREE.ShaderMaterial({ vertexShader: PORTAL_VS, fragmentShader: PORTAL_FS, transparent: true, depthWrite: false, uniforms: { time: { value: 0 } } });
    const portal = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), this.portalMat); portal.position.set(0, 4.1, 0); portal.scale.set(1, 1.15, 1); fxLayer(portal); gate.add(portal); this.portal = portal;
    // crystal clusters, rocks and torches around
    const crystals = [];
    for (const [x, z, s] of [[-8.5, -5, 1.3], [8.8, -4.5, 1.2], [-11, 1, 0.9], [11.5, 1.5, 1], [-6.5, -9, 0.9], [6.8, -9.5, 1]]) {
      for (let i = 0; i < 5; i++) { const h = (0.6 + R() * 1.4) * s; const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(0.28 * s, h, 0.28 * s); geo.translate(0, h * 0.6, 0); crystals.push(tint(place(geo, x + rand(-0.8, 0.8), -0.42, z + rand(-0.8, 0.8), rand(-0.4, 0.4), R() * TAU, rand(-0.4, 0.4)), i % 2 ? '#c58bff' : '#8ae8ff')); }
      this.anchors.push({ x, y: 1.4, z, col: new THREE.Color(s > 1.1 ? '#b98bff' : '#7ad8ff'), i: 5, d: 10 });
    }
    const cm = new THREE.Mesh(merge(crystals), G('#ffffff', { vc: true })); fxLayer(cm); g.add(cm);
    const rocks = [];
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 15 + R() * 8, s = 1.2 + R() * 2.4; if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.6) continue; rocks.push(place(rockGeo(s, i + 5, 1, 0.8 + R() * 0.5), Math.cos(a) * r, -0.4 + s * 0.3, Math.sin(a) * r - 2, 0, R() * TAU, 0)); }
    for (let i = 0; i < 18; i++) { const a = R() * TAU, r = 6.5 + R() * 6; rocks.push(place(rockGeo(0.3 + R() * 0.5, i + 77, 0, 0.8), Math.cos(a) * r, -0.35, Math.sin(a) * r - 1, 0, R() * TAU, 0)); }
    const rm = new THREE.Mesh(merge(rocks), T('#3a3358')); rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
    this.torches = [];
    for (const s of [-1, 1]) {
      const x = s * 5.9, z = -2.6, post = new THREE.Mesh(merge([place(new THREE.CylinderGeometry(0.09, 0.13, 1.9, 8), 0, 0.55, 0), place(new THREE.CylinderGeometry(0.26, 0.16, 0.32, 8), 0, 1.6, 0)]), T('#4a3220'));
      post.position.set(x, -0.4, z); post.castShadow = true; g.add(post); this.torches.push({ x, y: 1.55, z });
      this.anchors.push({ x, y: 2, z, col: new THREE.Color('#ff9a3a'), i: 7, d: 11 });
    }
    this.anchors.push({ x: 0, y: 4, z: -8.5, col: new THREE.Color('#a77bff'), i: 9, d: 16 });
  }
  // ---------- show / hide ----------
  show() {
    const S = this.stage; this.grp.visible = true; this.on = true;
    S.scene.background = new THREE.Color('#0b0918'); S.scene.fog = new THREE.Fog('#0b0918', 20, 52);
    S.hemi.color.set('#8a90ff'); S.hemi.groundColor.set('#2a1838'); S.hemi.intensity = 1.15; S.sun.color.set('#d4d0ff'); S.sun.intensity = 1.4;
    S.anchors = this.anchors; S.anchorT = 0; S.th = null; S.cineCam = this.cam; S.fx.clear();
    this.refresh(); this.app.audio.setMenu(true);
    $('lobby').classList.remove('hidden'); this.renderSummary(); this.renderCoins();
  }
  // the wardrobe: only your bean, up close (the menus and name tags step aside)
  setWard(on) {
    this.ward = !!on; $('lobby').classList.toggle('hidden', this.ward || !this.on); $('tags').classList.toggle('hidden', this.ward);
    if (!on) this.tryCos = null;
    this.refresh();
  }
  hide() { if (this.offOn) this.stage.cam.clearViewOffset(); this.wardK = 0; this.offOn = false; this.on = false; this.grp.visible = false; for (const b of this.beans) b.bean.root.visible = false; $('tags').innerHTML = ''; this.tags = []; $('lobby').classList.add('hidden'); }
  // ---------- the party on the platform ----------
  members() {
    const a = this.app, me = { id: a.me.id, name: a.me.name, color: a.me.color, wid: a.me.wid, arm: a.me.arm, wl: a.me.wl | 0, cos: a.me.cos, lv: a.save.level, tr: a.me.tr || [], ready: a.me.ready, leader: !a.net.code || a.net.leader, self: true };
    if (!a.net.code) return [me];
    const others = a.net.list().filter(p => p.id !== a.me.id).map(p => ({ ...p, self: false }));
    const mine = a.net.list().find(p => p.id === a.me.id);
    return [{ ...me, leader: mine ? !!mine.leader : a.net.leader }, ...others].slice(0, 4);
  }
  refresh() {
    const list = this.members();
    while (this.beans.length < list.length) {
      const bean = new Bean({ color: '#ffffff', ring: false }); this.stage.scene.add(bean.root); this.grp.add(bean.root);
      const tr = this.stage.fx.trail(WEAPONS.basic.col, 0.2); bean.trailSink = (k, a, c) => tr.sink(k, a, c);
      this.beans.push({ bean, tr, id: null, wid: null, col: null, t: rand(2, 6), ready: false });
    }
    this.beans.forEach((B, i) => {
      const p = list[i]; B.bean.root.visible = !!p && this.on && (!this.ward || i === 0); if (!p) return;
      if (B.col !== p.color) { B.bean.setColor(p.color); B.col = p.color; }
      if (B.wid !== p.wid && WEAPONS[p.wid]) { B.bean.setWeapon(p.wid); B.tr.setCols(WEAPONS[p.wid].col); B.wid = p.wid; if (B.id === p.id) { B.bean.play('twirl', { dur: 0.7 }); } }
      dressAll(B.bean, p.arm, p.self && this.ward && this.tryCos ? this.tryCos : p.cos);     // everybody's armor (unless hidden) and wardrobe; only rebuilds what changed
      if (p.ready && !B.ready && B.id === p.id) B.bean.play('cheer', { dur: 0.9 });
      B.ready = !!p.ready; B.id = p.id;
      const [x, z] = SLOTS[i]; B.x = x; B.z = z; B.bean.root.position.set(x, 0, z); B.bean.root.rotation.y = -x * 0.06;
    });
    this.renderStands(list);
    // name tags
    const box = $('tags'); box.innerHTML = ''; this.tags = [];
    list.forEach((p, i) => {
      const d = document.createElement('div'); d.className = 'tag' + (p.self ? ' me' : '');
      const net = this.app.net, status = !net.code ? '' : p.run ? '<span class="dun">IN DUNGEON</span>' : p.watch ? '<span class="wtch">WATCHING</span>' : net.live ? '<span class="wait">IN LOBBY</span>'
        : p.leader ? '<span class="lead">LEADER</span>' : p.ready ? '<span class="rdy">READY</span>' : '<span class="wait">NOT READY</span>';
      d.innerHTML = `<b>${esc(p.name)}<i class="lvt">LV ${Math.max(1, p.lv | 0)}</i></b><small>${wLabel(p)}</small>${status}`;
      box.appendChild(d); this.tags.push({ d, i });
    });
    this.renderParty(); this.renderPlay();
  }
  update(dt) {
    this.t += dt; const S = this.stage, t = this.t;
    this.portalMat.uniforms.time.value = t; this.rune.rotation.z += dt * 0.1; this.rune2.rotation.z -= dt * 0.25;
    // camera: the beans sit left of centre on wide screens so the menu fits on the right
    const wide = innerWidth > innerHeight * 1.15, ox = wide ? 2.2 : 0;
    this.cam.pos.set(ox + Math.sin(t * 0.21) * 0.35, 2.6 + Math.sin(t * 0.17) * 0.12, 10.6); this.cam.look.set(ox, 1.05, 0); this.cam.fov = wide ? 32 : 40;
    // the wardrobe: the camera glides close to your bean (left of the panel on wide screens, above it on upright ones)
    // (the picture slides left of the panel, or up above it on an upright screen, like in the shop)
    this.wardK = clamp(this.wardK + (this.ward ? dt : -dt) * 2.2, 0, 1);
    if (this.wardK > 0) {
      const k = smooth(0, 1, this.wardK), W = innerWidth, H = innerHeight, up = W <= H * 1.1, [mx, mz] = SLOTS[0], sway = Math.sin(t * 0.4) * 0.05;
      const P = this.wardBox || { left: 0.58, top: 0.44 }, free = Math.max(0.2, P.top - 0.07);      // free part of an upright screen, between the top bar and the panel
      const d = up ? clamp(3.65 / free, 6.5, 12) : 6.4, cy = 0.98;
      this.cam.pos.lerp(_v.set(mx + sway, cy + d * 0.1, mz + d), k); this.cam.look.lerp(_v.set(mx, cy, mz), k); this.cam.fov = lerp(this.cam.fov, up ? 40 : 30, k);
      if (up) S.cam.setViewOffset(W, H, 0, H * clamp(0.5 - (0.07 + P.top) / 2, 0, 0.35) * k, W, H); else S.cam.setViewOffset(W, H, W * clamp(0.5 - P.left / 2, 0, 0.35) * k, 0, W, H);
      this.offOn = true;
    } else if (this.offOn) { S.cam.clearViewOffset(); this.offOn = false; }
    S.cineCam = this.cam;
    for (const [i, B] of this.beans.entries()) {
      if (!B.bean.root.visible) continue;
      B.t -= dt;
      if (i === 0 && this.wardK > 0) {     // your bean in the wardrobe: turned by your finger or mouse, no showing off
        const yaw = this.app.ward.turn(dt), base = -B.x * 0.06; B.bean.root.rotation.y = lerp(base, yaw, smooth(0, 1, this.wardK)); B.t = Math.max(B.t, 1.5);
        if (!this.ward && this.wardK < 0.02) B.bean.root.rotation.y = base;
      }
      else if (B.t <= 0 && !B.bean.acting && !B.bean.emo) { B.t = rand(4, 8); const W = WEAPONS[B.wid] || WEAPONS.basic, r = Math.random(); if (r < 0.45) { const c = W.combo[(Math.random() * W.combo.length) | 0]; B.bean.play(c[0], { dur: c[1] * 1.2, mirror: !!c[2] }); } else if (r < 0.7) B.bean.play('twirl', { dur: 0.8 }); else B.bean.say('happy', 1.2); }
      B.bean.update(dt, { speed: 0, grounded: true });
    }
    this.updateStands(dt);
    for (const tc of this.torches) if (Math.random() < 0.9) { S.fx.burst('fire', tc.x + rand(-0.06, 0.06), tc.y, tc.z, { n: 1, scale: 0.7 }); if (Math.random() < 0.2) S.fx.burst('embers', tc.x, tc.y + 0.2, tc.z, { n: 1 }); }
    if (Math.random() < 0.5) S.fx.spawn({ x: rand(-10, 10), y: rand(0.2, 4), z: rand(-9, 4), vx: rand(-0.2, 0.2), vy: rand(0.1, 0.4), vz: rand(-0.2, 0.2), life: rand(2.5, 4), s0: rand(0.05, 0.11), s1: 0.02, col: Math.random() < 0.5 ? '#b98bff' : '#8ae8ff', a: 0.85, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
    if (Math.random() < 0.25) { const a = rand(0, TAU), r = rand(0.5, 3.3); S.fx.spawn({ x: Math.cos(a) * r, y: 4.1 + Math.sin(a) * r * 1.1 - 0.4, z: -9.3, vx: -Math.cos(a) * 0.6, vy: -Math.sin(a) * 0.6, vz: 0.3, life: 1.2, s0: 0.12, s1: 0.02, col: '#d4b4ff', add: true }); }
    S.update(dt, dt, 0, 0);
    // name tags follow the beans
    // name tags over the beans, kept inside the screen
    for (const tg of this.tags) { const B = this.beans[tg.i]; if (!B) continue; const p = S.toScreen(B.x, 2.35, B.z), hw = (tg.d.offsetWidth || 120) / 2 + 8; const x = clamp(p.x, hw, Math.max(hw, innerWidth - hw)); tg.d.style.transform = `translate(${x}px, ${p.y}px) translate(-50%, -100%)`; }
  }
  // ---------- trophy stands: the pieces a bean put on its shelf float round a little pillar beside it ----------
  renderStands(list) {
    const K = this.standKit || (this.standKit = { stone: T('#3a3358'), gold: T('#e0b048'), pillar: new THREE.CylinderGeometry(0.2, 0.27, 0.5, 12), top: new THREE.CylinderGeometry(0.31, 0.27, 0.07, 18), ring: new THREE.RingGeometry(0.29, 0.4, 28) });
    if (!this.stands) this.stands = [];
    for (let i = 0; i < STANDS.length; i++) {
      const p = list[i], tr = p && p.tr ? p.tr : [], key = p ? p.id + p.color + JSON.stringify(tr) : '';
      let S = this.stands[i]; if (S && S.key === key) continue;
      if (S && S.g) { S.g.removeFromParent(); for (const m of S.models) m.userData.dispose(); S.ringMat.dispose(); for (const h of S.halos) h.material.dispose(); }
      this.stands[i] = S = { key, g: null, models: [], halos: [] };
      const items = tr.map(c => unpackPiece(c.slice(1), ASLOTS[c[0]])).filter(Boolean); if (!items.length) continue;
      const [x, z] = STANDS[i], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -x * 0.05;
      const pil = new THREE.Mesh(K.pillar, K.stone); pil.position.y = 0.25; pil.castShadow = true; pil.receiveShadow = true; g.add(pil);
      const top = new THREE.Mesh(K.top, K.gold); top.position.y = 0.535; top.castShadow = true; g.add(top);
      S.ringMat = G(p.color, { add: true, opacity: 0.9 }); const ring = new THREE.Mesh(K.ring, S.ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.575; fxLayer(ring); g.add(ring);
      for (const it of items) {
        const m = pieceModel(it.set, it.slot, it.rar, 1.0); g.add(m); S.models.push(m);
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: RARITY[it.rar].col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 + 0.06 * it.rar }));
        h.scale.setScalar(0.85 + 0.07 * it.rar); fxLayer(h); g.add(h); S.halos.push(h);
      }
      S.cols = items.map(it => RARITY[it.rar].col); S.g = g; this.grp.add(g);
    }
  }
  updateStands(dt) {
    const t = this.t, fx = this.stage.fx;
    for (const S of this.stands || []) {
      if (!S || !S.g) continue; S.g.visible = !this.ward; if (this.ward) continue;
      const n = S.models.length, r = n > 1 ? 0.42 : 0;
      S.models.forEach((m, k) => { const a = t * 0.4 + k / n * TAU; m.position.set(Math.sin(a) * r, 1.0 + Math.sin(t * 1.7 + k * 2.1) * 0.05, Math.cos(a) * r); m.rotation.y = t * 0.8 + k * 2; S.halos[k].position.copy(m.position).z -= 0.12; });
      if (Math.random() < dt * 2.5) { const k = (Math.random() * n) | 0, w = S.models[k].getWorldPosition(_v); fx.spawn({ x: w.x + rand(-0.15, 0.15), y: w.y + rand(-0.1, 0.15), z: w.z + rand(-0.15, 0.15), vx: 0, vy: rand(0.2, 0.45), vz: 0, life: rand(0.7, 1.2), s0: rand(0.05, 0.09), s1: 0.01, col: S.cols[k], add: true }); }
    }
  }
  // ---------- menus ----------
  bindUI() {
    const a = this.app;
    $('bPlay').addEventListener('click', () => a.pressPlay());
    $('bCont').addEventListener('click', () => a.continueRun());
    $('bShop').addEventListener('click', () => { a.audio.ui('click'); a.openShop(); });
    $('bInv').addEventListener('click', () => { a.audio.ui('click'); a.openInventory(); });
    $('bMap').addEventListener('click', () => { a.audio.ui('click'); this.openMap(); });
    $('lSummary').addEventListener('click', () => { a.audio.ui('click'); this.openMap(); });
    $('bParty').addEventListener('click', () => { a.audio.ui('click'); this.openParty(); });
    $('bSettings').addEventListener('click', () => { a.audio.ui('click'); a.openSettings(); });
    $('bStory').addEventListener('click', () => { a.audio.ui('click'); this.openStory(); });
    $('bSmith').addEventListener('click', () => { a.audio.ui('click'); a.openInventory('smith'); });
    for (const id of ['mapPanel', 'partyPanel', 'storyPanel']) $(id).querySelector('.x').addEventListener('click', () => { a.audio.ui('back'); $(id).classList.add('hidden'); });
    // waves: the slider moves live, the - / + buttons step by 5
    const setW = (n, snd) => { const v = Math.max(WAVES.min, Math.min(WAVES.max, Math.round(n / WAVES.step) * WAVES.step)); if (v === a.sel.waves) return this.renderWaves(); a.setSel({ waves: v }); if (snd) a.audio.ui('click'); this.renderWaves(); };
    $('wRange').addEventListener('input', () => setW(+$('wRange').value, false));
    $('wRange').addEventListener('change', () => a.audio.ui('click'));
    $('wMinus').addEventListener('click', () => setW((a.sel.waves || 30) - WAVES.step, true));
    $('wPlus').addEventListener('click', () => setW((a.sel.waves || 30) + WAVES.step, true));
    // party
    $('pCreate').addEventListener('click', () => a.createParty());
    $('pJoin').addEventListener('click', () => a.joinParty($('pCode').value));
    $('pCode').addEventListener('keydown', e => { if (e.key === 'Enter') a.joinParty($('pCode').value); });
    $('pLeaveParty').addEventListener('click', () => { a.net.leave(); a.me.ready = false; this.refresh(); a.audio.ui('back'); });
    $('pCopy').addEventListener('click', () => { const url = location.origin + location.pathname + '?join=' + a.net.code; try { navigator.clipboard.writeText(url); $('pCopy').textContent = 'Link copied!'; setTimeout(() => { $('pCopy').textContent = 'Copy invite link'; }, 1500); } catch (e) {} });
    $('pName').addEventListener('change', () => { const n = $('pName').value.replace(/[^\w ÆØÅæøå.-]/g, '').trim().slice(0, 14); if (n) { a.me.name = n; a.save.set('name', n); a.net.updateProfile(); this.refresh(); } $('pName').value = a.me.name; });
    const sw = $('pColors'); COLORS.forEach(c => { const b = document.createElement('button'); b.style.background = c; b.dataset.c = c; b.addEventListener('click', () => { a.me.color = c; a.save.set('color', c); a.net.updateProfile(); this.refresh(); this.renderParty(); a.audio.ui('click'); }); sw.appendChild(b); });
  }
  // coins, and how many new pieces of armor wait in your bag
  renderCoins() { const s = this.app.save, n = s.newCount; $('lCoins').textContent = s.coins.toLocaleString(); $('invNew').textContent = n ? String(n) : ''; if (this.app.stats) this.app.stats.badge(); this.storyBadge(); this.smithBadge(); }
  // the Smith button shows your stardust, and a dot when a quality roll is waiting for you
  smithBadge() { const d = this.app.save.d; $('bSmithSub').innerHTML = `<em class="dust"></em>${(d.dust || 0).toLocaleString()} stardust · reforge &amp; runes`; $('smithNew').textContent = d.roll ? '!' : ''; }
  renderSummary() {
    const s = this.app.sel, M = MAPS[s.map];
    $('lSummary').innerHTML = `<span class="mapdot ${s.map}"></span><div><b>${esc(M.name)}</b><small>${s.mode === 'infinity' ? 'Infinity Mode' : s.mode === 'final' ? 'Final Battle · ' + DIFF[s.diff].name + ' · the Void Pod' : s.mode === 'rush' ? 'Boss Rush · ' + DIFF[s.diff].name + ' · all 10 bosses' : DIFF[s.diff].name + ' · ' + (s.waves || DIFF[s.diff].waves) + ' waves + boss'}</small></div><i>›</i>`;
  }
  // a short message under the Play button (toasts only show in a run)
  note(text) { this.noteTxt = text; this.noteT = performance.now() + 4500; this.renderPlay(); clearTimeout(this.noteTm); this.noteTm = setTimeout(() => this.renderPlay(), 4600); }
  renderPlay() {
    const a = this.app, b = $('bPlay'), n = $('playNote');
    // alone, with a solo run you left: CONTINUE RUN, with PLAY (a new run) on its left. Never in a party
    const R = !a.net.code && !a.game ? a.contRun() : null;
    $('bCont').classList.toggle('hidden', !R); $('playRow').classList.toggle('two', !!R);
    if (R) { $('contSub').textContent = contText(R); $('bCont').title = 'Go on with the run you left: ' + contText(R); }
    if (!a.net.code || a.net.leader) {
      b.textContent = 'PLAY'; b.disabled = false;
      const others = a.net.code ? a.net.list().filter(p => !p.leader) : [], waiting = others.filter(p => !p.ready).length;
      n.textContent = R ? 'PLAY: a new run · CONTINUE: your saved run' : !a.net.code ? 'Solo · make a party to play with friends' : others.length === 0 ? 'Party ' + a.net.code + ' · waiting for friends to join' : waiting ? `${waiting} not ready yet · you can start anyway` : 'Everyone is ready!';
    } else if (a.net.live && a.canRejoin()) {     // you left your party's run: go back in
      b.textContent = a.rejoinReq ? 'JOINING…' : 'REJOIN RUN'; b.disabled = !!a.rejoinReq;
      n.textContent = a.rejoinReq ? 'Waiting for a calm moment in the run…' : 'Your party is still in the dungeon · jump back in with your upgrades';
    } else if (a.net.live) {     // your party is in a dungeon: watch them until the next run
      if (a.watchReq) b.textContent = 'CONNECTING…'; else b.innerHTML = '<i class="eye"></i>SPECTATE';
      b.disabled = !!a.watchReq; n.textContent = 'Your party is in a dungeon · watch them, you join the next run';
    } else { const r = a.me.ready; b.textContent = r ? 'READY ✓' : 'READY UP'; b.disabled = false; n.textContent = r ? 'Waiting for the leader to start…' : 'Press when you are ready'; }
    const back = !!(a.net.code && !a.net.leader && a.net.live && a.canRejoin()), spec = !back && !!(a.net.code && !a.net.leader && a.net.live);
    b.classList.toggle('isready', !spec && !!(a.net.code && !a.net.leader && a.me.ready)); b.classList.toggle('spec', spec); b.classList.toggle('rejoin', back);
    if (this.noteTxt && performance.now() < this.noteT) n.textContent = this.noteTxt;
    const bn = this.app.save.d.boons || [], bel = $('boonNote');
    bel.innerHTML = bn.length ? `🔥 Next run: <b>${bn.map(x => esc(boonText(ASLOTS[x[0]], x[1]))).join(' · ')}</b>` : ''; bel.classList.toggle('hidden', !bn.length); bel.title = 'Your offerings from the forge: they are used up in your next run';
    b.closest('.lside').classList.toggle('boons', bn.length > 0);
  }
  // ----- map, mode and difficulty -----
  openMap() {
    const a = this.app, P = $('mapPanel'); P.classList.remove('hidden'); this.renderMap();
    $('partyPanel').classList.add('hidden');
  }
  renderMap() {
    const a = this.app, s = a.sel, canPick = !a.net.code || a.net.leader, save = a.save.d;
    $('mapNote').textContent = canPick ? '' : 'The party leader picks the dungeon.';
    const box = $('mapCards'); box.innerHTML = '';
    for (const id of MAP_ORDER) {
      const M = MAPS[id], b = document.createElement('button'); b.className = 'mcard ' + id + (s.map === id ? ' on' : ''); b.disabled = !canPick;
      const cl = ['easy', 'medium', 'hard'].map(d => save.cleared[id + '-' + d] ? `<i class="ok">${DIFF[d].name}</i>` : '').join('');
      const pips = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<i${i <= M.tier ? ' class="on"' : ''}></i>`).join(''), B = BOSSES[M.boss];
      b.innerHTML = `<div class="art"></div><b>${esc(M.name)}</b><div class="danger"><span>Danger</span>${pips}</div><p>${esc(M.blurb)}</p>${B ? `<small class="bossn">Boss: ${esc(B.name)}</small>` : ''}<div class="meta">${save.best[id] ? `<span>Infinity best: wave ${save.best[id]}</span>` : ''}${save.rush[id] ? `<span>Boss Rush best: ${save.rush[id]}/10</span>` : ''}${cl}</div>`;
      b.addEventListener('click', () => { a.setSel({ map: id }); a.audio.ui('click'); this.renderMap(); });
      box.appendChild(b);
    }
    const modes = $('modeBtns'); modes.innerHTML = '';
    const fo = finalOpen(a.save) || s.mode === 'final';      // in a party the leader's story decides
    for (const [m, label, sub] of [['normal', 'Dungeon', 'Rooms of waves, a boss every 10 waves and a final boss'], ['infinity', 'Infinity', 'Endless waves and a tougher boss every 10 waves'], ['rush', 'Boss Rush', 'All 10 bosses, one after the other. Each one is tougher!'],
      ['final', fo ? 'Final Battle' : '🔒 Final Battle', fo ? "The story's last boss: the Void Pod, in the Void. Win the Star Crown!" : 'Beat the Void Rift in Dungeon mode to unlock the last chapter of the story']]) {
      const b = document.createElement('button'); b.className = 'opt' + (m === 'final' ? ' final' : '') + (s.mode === m ? ' on' : ''); b.disabled = !canPick || (m === 'final' && !fo); b.innerHTML = `<b>${label}</b><small>${sub}</small>`;
      b.addEventListener('click', () => { a.setSel({ mode: m }); a.audio.ui('click'); this.renderMap(); }); modes.appendChild(b);
    }
    const diffs = $('diffBtns'); diffs.innerHTML = ''; diffs.classList.toggle('hidden', s.mode === 'infinity'); $('diffLabel').classList.toggle('hidden', s.mode === 'infinity');
    const info = s.mode === 'final' ? { easy: 'A weaker Void Pod that hits softer.', medium: 'The real final battle.', hard: 'The Void Pod at full fury. The biggest reward!' }
      : s.mode === 'rush' ? { easy: 'Weaker bosses that hit softer.', medium: 'The real thing: every boss at full strength by the end.', hard: 'Tougher bosses that hit harder. For heroes only!' }
      : { easy: 'Fewer, weaker and slower peas. Standard: 20 waves.', medium: 'The real dungeon. Spitters, biters and brutes. Standard: 30 waves.', hard: 'Huge hordes, elite peas, brutes from wave 6. Standard: 40 waves.' };
    for (const d of ['easy', 'medium', 'hard']) {
      const b = document.createElement('button'); b.className = 'opt ' + d + (s.diff === d ? ' on' : ''); b.disabled = !canPick; b.innerHTML = `<b>${DIFF[d].name}</b><small>${info[d]}</small>`;
      b.addEventListener('click', () => { a.setSel({ diff: d }); a.audio.ui('click'); this.renderMap(); }); diffs.appendChild(b);
    }
    this.renderWaves();
  }
  // how many waves: a slider (5-100), - / + and a few quick picks; the difficulty's standard is marked
  renderWaves() {
    const a = this.app, s = a.sel, canPick = !a.net.code || a.net.leader, inf = s.mode !== 'normal', std = DIFF[s.diff].waves, n = s.waves || std;     // Infinity and Boss Rush have no wave count to pick
    for (const id of ['wavesLabel', 'wavesBox', 'wChips']) $(id).classList.toggle('hidden', inf);
    if (inf) return;
    const R = $('wRange'); R.value = n; R.disabled = !canPick; $('wMinus').disabled = !canPick || n <= WAVES.min; $('wPlus').disabled = !canPick || n >= WAVES.max;
    const plan = wavePlan(n), lo = Math.min(...plan), hi = Math.max(...plan);
    $('wNum').textContent = n; $('wInfo').textContent = `waves · ${lo === hi ? lo : lo + '-' + hi} per room` + (n >= 10 ? ` · ${Math.floor(n / 10)} boss wave${n >= 20 ? 's' : ''}` : '') + ', then the final boss' + (n === std ? ' · standard' : n < std ? ' · shorter run' : ' · longer run');
    const box = $('wChips'); box.innerHTML = '';
    for (const v of [...new Set([10, 20, 30, 40, 50, 75, 100, std])].sort((x, y) => x - y)) {
      const b = document.createElement('button'); b.className = (v === n ? 'on' : '') + (v === std ? ' std' : ''); b.textContent = v + (v === std ? ' (standard)' : ''); b.disabled = !canPick;
      b.addEventListener('click', () => { if (v === a.sel.waves) return; a.setSel({ waves: v }); a.audio.ui('click'); this.renderWaves(); }); box.appendChild(b);
    }
  }
  // ----- the Story book: every chapter you have unlocked, and the Final Battle -----
  storyBadge() {
    const s = this.app.save, n = storyNew(s), open = STORY.filter(c => c.map && storyOpen(s, c.id)).length;
    $('storyNew').textContent = n ? String(n) : '';
    $('bStorySub').textContent = s.d.story.won > 0 ? 'The End ✓ · watch it all again' : finalOpen(s) ? 'The Final Battle awaits!' : open ? `${open} of 10 chapters unlocked` : 'Why are the peas zombies?';
  }
  openStory() {
    for (const id of ['mapPanel', 'partyPanel']) $(id).classList.add('hidden');
    $('storyPanel').classList.remove('hidden'); this.renderStory();
  }
  renderStory() {
    const a = this.app, s = a.save, S = s.d.story;
    $('storyList').innerHTML = STORY.map(c => {
      const open = storyOpen(s, c.id), seen = S.seen.includes(c.id), where = c.map ? MAPS[c.map].name : c.sub;
      const lock = c.id === 'ending' ? 'Win the Final Battle' : 'Beat ' + (c.map ? MAPS[c.map].name : '') + ' in Dungeon mode';
      return `<button class="stch${open && !seen ? ' new' : ''}" data-id="${c.id}"${open ? '' : ' disabled'}><small>${esc(c.top)}</small><b>${open ? esc(c.name) : '???'}</b><span>${esc(where)}</span><span class="go">${open ? (seen ? 'Watch again' : 'Watch') : esc(lock)}</span></button>`;
    }).join('');
    for (const b of $('storyList').querySelectorAll('.stch')) b.addEventListener('click', () => this.watch(b.dataset.id));
    // the Final Battle
    const fo = finalOpen(s), canPick = !a.net.code || a.net.leader, F = $('storyFinal'), won = S.won | 0;
    F.className = 'stfinal' + (fo ? ' top' : ' locked');
    if (fo) $('storyList').before(F); else $('storyList').after(F);      // once it is open, the Final Battle comes first (no scrolling to find it)
    F.innerHTML = `<span class="fi">${fo ? '🌌' : '🔒'}</span><div><b>Final Battle: The Void Pod</b><small>${!fo ? 'Watch Chapter 10 to unlock it: beat the Void Rift in Dungeon mode.'
      : won ? `Beaten ${won} time${won > 1 ? 's' : ''} · Star Crown unlocked ✓ · first win on each difficulty gives a big coin prize` : 'Two gifts from Professor Pod, then the biggest boss of all. Win the STAR CROWN!'}</small></div>`
      + (fo ? `<button class="btn ${a.sel.mode === 'final' ? 'ghost' : 'purple'}" id="stFinalGo"${canPick && a.sel.mode !== 'final' ? '' : ' disabled'}>${a.sel.mode === 'final' ? 'CHOSEN ✓' : canPick ? 'CHOOSE' : 'LEADER PICKS'}</button>` : '');
    const go = $('stFinalGo');
    if (go) go.addEventListener('click', () => { a.setSel({ mode: 'final' }); a.audio.ui('equip'); $('storyPanel').classList.add('hidden'); this.note('Final Battle chosen. Press PLAY when you are ready!'); });
  }
  watch(id) {
    const a = this.app; if (a.story.on) return;
    const me = { color: a.me.color, wid: a.me.wid, arm: a.me.arm, cos: a.me.cos, name: a.me.name }, cast = [me, ...a.partyList().filter(p => p.id !== a.me.id)];
    a.audio.ui('click');
    if (a.story.play(id, { cast, onEnd: () => { this.renderStory(); this.storyBadge(); } })) this.storyBadge();
  }
  // ----- party -----
  openParty() { $('partyPanel').classList.remove('hidden'); $('mapPanel').classList.add('hidden'); this.renderParty(); }
  renderParty() {
    const a = this.app, n = a.net, inP = !!n.code;
    $('pOut').classList.toggle('hidden', inP); $('pIn').classList.toggle('hidden', !inP);
    $('pName').value = a.me.name; for (const b of $('pColors').children) b.classList.toggle('on', b.dataset.c === a.me.color);
    $('bParty').querySelector('small').textContent = inP ? n.code : 'Solo';
    if (!inP) return;
    $('pCodeBig').textContent = n.code;
    const list = $('pList'); list.innerHTML = '';
    for (const p of n.list()) {
      const d = document.createElement('div'); d.className = 'pl';
      d.innerHTML = `<span class="dot" style="background:${esc(p.color)}"></span><b>${esc(p.name)}${p.id === a.me.id ? ' (you)' : ''}<i class="lvt">LV ${Math.max(1, (p.id === a.me.id ? a.save.level : p.lv) | 0)}</i></b><small>${wLabel(p)}</small>${p.leader ? `<em class="lead">Leader${p.run ? ' · in dungeon' : ''}</em>` : p.run ? '<em class="dun">In dungeon</em>' : p.watch ? '<em class="wtch">Watching</em>' : n.live ? '<em>In lobby</em>' : p.ready ? '<em class="rdy">Ready</em>' : '<em>Not ready</em>'}`;
      if (n.leader && p.id !== a.me.id) { const k = document.createElement('button'); k.className = 'kick'; k.textContent = '✕'; k.title = 'Remove from party'; k.addEventListener('click', () => n.kick(p.id)); d.appendChild(k); }
      list.appendChild(d);
    }
    for (let i = n.list().length; i < 4; i++) { const d = document.createElement('div'); d.className = 'pl empty'; d.innerHTML = '<span class="dot"></span><b>Empty slot</b><small>Share the code</small>'; list.appendChild(d); }
    $('pLeaveParty').textContent = n.leader ? 'Close party' : 'Leave party';
  }
}

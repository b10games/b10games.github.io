// Day and night, light and weather. The clock runs 24 game hours in 12 real minutes. Mornings are warm,
// noons bright, evenings orange and nights a cozy blue (still easy to see). Weather: sunny, cloudy,
// rain (waters every crop), thunderstorms (lightning!), fog, and snow in the Crystal Garden. A rainbow
// can follow the rain.
import { THREE, clamp, lerp, smooth, rand, fxLayer, LAYER_FX } from './engine.js';

const KEYS = [   // hour, sun colour, sun power, sky light, ground light, hemi power, fog/background
  [0, '#8f9fe6', 0.7, '#7a8ad0', '#34405a', 1.4, '#243262'],
  [4.5, '#8f9fe6', 0.7, '#7a8ad0', '#34405a', 1.4, '#243262'],
  [6, '#ffb07a', 1.5, '#ffd2b0', '#5a5a48', 1.1, '#f6c8a8'],
  [8, '#fff1d8', 2.3, '#d8ecff', '#6f8a52', 1.2, '#cfe7f7'],
  [16, '#fff1d8', 2.3, '#d8ecff', '#6f8a52', 1.2, '#cfe7f7'],
  [18.2, '#ffab6a', 1.9, '#ffd0a8', '#6a5a48', 1.15, '#f8c49a'],
  [19.6, '#c48ac8', 1.0, '#8a7ac8', '#3a3048', 1.05, '#5a4a8a'],
  [21, '#8f9fe6', 0.7, '#7a8ad0', '#34405a', 1.4, '#243262'],
  [24, '#8f9fe6', 0.7, '#7a8ad0', '#34405a', 1.4, '#243262']
];
export const WEATHER = {
  sun: { name: 'Sunny', icon: '☀️' }, cloudy: { name: 'Cloudy', icon: '⛅' }, rain: { name: 'Rain', icon: '🌧️' },
  storm: { name: 'Thunderstorm', icon: '⛈️' }, fog: { name: 'Foggy', icon: '🌫️' }
};
export function rollWeather(prev) {
  const r = Math.random();
  if (prev === 'rain' || prev === 'storm') return r < 0.5 ? 'sun' : r < 0.8 ? 'cloudy' : 'rain';
  return r < 0.45 ? 'sun' : r < 0.65 ? 'cloudy' : r < 0.82 ? 'rain' : r < 0.9 ? 'storm' : 'fog';
}

const c1 = new THREE.Color(), c2 = new THREE.Color();
export class Sky {
  constructor(scene, quality) {
    this.scene = scene;
    scene.background = new THREE.Color('#cfe7f7');
    scene.fog = new THREE.Fog(new THREE.Color('#cfe7f7'), 60, 150);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1.1); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 160;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    this.amb = new THREE.AmbientLight(0xffffff, 0.25); scene.add(this.amb);
    // a warm little lantern glow around the player after dark
    this.lantern = new THREE.PointLight(0xffd9a0, 0, 11, 1.4); scene.add(this.lantern);
    // lights shine on the effects layer too (grass is drawn in the effects pass)
    for (const l of [this.hemi, this.sun, this.amb, this.lantern]) l.layers.enable(LAYER_FX);
    this.night = 0; this.flash = 0; this.nextBolt = 5;
    this.wx = { rain: 0, storm: 0, fog: 0, cloud: 0, snow: 0, rainbow: 0 };
    this.want = { rain: 0, storm: 0, fog: 0, cloud: 0, snow: 0 };
    // rain: falling streaks around the camera
    const RN = 1100, rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6);
    this.rainD = []; for (let i = 0; i < RN; i++) this.rainD.push({ x: rand(-30, 30), y: rand(0, 26), z: rand(-24, 24), s: rand(22, 30) });
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xdbe9ff, transparent: true, opacity: 0.6, depthWrite: false })); this.rain.frustumCulled = false; fxLayer(this.rain); scene.add(this.rain);
    // snow: soft flakes
    const SN = 700, sg = new THREE.BufferGeometry(), sp = new Float32Array(SN * 3);
    this.snowD = []; for (let i = 0; i < SN; i++) this.snowD.push({ x: rand(-30, 30), y: rand(0, 22), z: rand(-24, 24), s: rand(1.2, 2.4), p: rand(0, 6) });
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const flake = document.createElement('canvas'); flake.width = flake.height = 32; const fg = flake.getContext('2d'); const gr = fg.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); fg.fillStyle = gr; fg.fillRect(0, 0, 32, 32);
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.35, map: new THREE.CanvasTexture(flake), transparent: true, depthWrite: false })); this.snow.frustumCulled = false; fxLayer(this.snow); scene.add(this.snow);
    // a big rainbow far away up the screen
    this.bow = new THREE.Group();
    ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce07a', '#4dc3ff', '#9b6bff'].forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(46 - i * 1.6, 0.8, 6, 60, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })); this.bow.add(t); });
    fxLayer(this.bow); scene.add(this.bow);
    // drifting cloud shadows on the ground
    const cs = document.createElement('canvas'); cs.width = cs.height = 128; const cg = cs.getContext('2d');
    for (let i = 0; i < 6; i++) { const g2 = cg.createRadialGradient(30 + i * 13 % 70, 40 + (i * 29) % 50, 0, 30 + i * 13 % 70, 40 + (i * 29) % 50, 30); g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = g2; cg.fillRect(0, 0, 128, 128); }
    const ctex = new THREE.CanvasTexture(cs); ctex.wrapS = ctex.wrapT = THREE.RepeatWrapping; ctex.repeat.set(2, 2);
    this.cloudTex = ctex;
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ map: ctex, transparent: true, opacity: 0.0, depthWrite: false, color: 0x1a2a40 }));
    this.clouds.rotation.x = -Math.PI / 2; this.clouds.renderOrder = 2; fxLayer(this.clouds); scene.add(this.clouds);
    this.onBolt = null; this.density = 1; this.fogK = 1;
  }
  // graphics mode: shadows, how far the fog starts, how much rain/snow, the lantern light
  setGfx(cfg, renderer, scene) {
    this.density = cfg.particles; this.fogK = cfg.fog;
    const S = this.sun.shadow, changed = renderer.shadowMap.enabled !== cfg.shadows || S.mapSize.x !== cfg.shadowSize || (renderer.shadowMap.type === THREE.PCFSoftShadowMap) !== cfg.soft || this.lantern.visible !== cfg.lantern;
    renderer.shadowMap.enabled = cfg.shadows; this.sun.castShadow = cfg.shadows;
    renderer.shadowMap.type = cfg.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (S.mapSize.x !== cfg.shadowSize) { S.mapSize.set(cfg.shadowSize, cfg.shadowSize); if (S.map) { S.map.dispose(); S.map = null; } }
    this.boxMax = cfg.shadowSize >= 2048 ? 34 : 26; this.setBox(this.boxMax);
    this.lantern.visible = cfg.lantern;
    renderer.shadowMap.needsUpdate = true;
    // materials have to be rebuilt once when shadows or lights change
    if (changed) { const seen = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); m.needsUpdate = true; } }); }
  }
  // the sun's shadow covers only what the camera can see (bigger when zoomed out): fewer things to draw
  // into the shadow map, and sharper shadows up close
  setBox(b) { if (this.box === b) return; this.box = b; const c = this.sun.shadow.camera; c.left = -b; c.right = b; c.top = b; c.bottom = -b; c.updateProjectionMatrix(); }
  // which weather now (for the day) + whether we are in snow land
  setWeather(name, snowy) {
    const w = this.want;
    w.rain = name === 'rain' ? 1 : name === 'storm' ? 1.4 : 0;
    w.storm = name === 'storm' ? 1 : 0;
    w.fog = name === 'fog' ? 1 : 0;
    w.cloud = name === 'cloudy' ? 0.7 : name === 'rain' ? 1 : name === 'storm' ? 1.3 : name === 'fog' ? 0.5 : 0.15;
    w.snow = snowy ? 1 : 0;
    if (snowy) { w.rain = 0; w.storm = 0; }
  }
  // hours: 0..24, focus: the camera target
  update(dt, hours, focus, camPos) {
    const wx = this.wx, w = this.want;
    for (const k of ['rain', 'storm', 'fog', 'cloud', 'snow']) wx[k] += (w[k] - wx[k]) * (1 - Math.exp(-dt * 0.5));
    wx.rainbow = Math.max(0, wx.rainbow - dt * 0.004);
    // time-of-day colours
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) if (hours >= KEYS[i][0] && hours <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smooth(0, 1, (hours - a[0]) / Math.max(0.001, b[0] - a[0]));
    const dim = 1 - wx.cloud * 0.28 - wx.fog * 0.15;
    this.sun.color.copy(c1.set(a[1])).lerp(c2.set(b[1]), t);
    this.sun.intensity = lerp(a[2], b[2], t) * dim;
    this.hemi.color.copy(c1.set(a[3])).lerp(c2.set(b[3]), t);
    this.hemi.groundColor.copy(c1.set(a[4])).lerp(c2.set(b[4]), t);
    this.hemi.intensity = lerp(a[5], b[5], t) + this.flash * 2.5;
    const fogC = c1.set(a[6]).lerp(c2.set(b[6]), t);
    const grey = c2.set('#9aa8b8'); fogC.lerp(grey, wx.cloud * 0.35 + wx.rain * 0.15);
    fogC.lerp(c2.set('#e8eef4'), wx.fog * 0.75 + wx.snow * 0.4);
    this.scene.fog.color.copy(fogC); this.scene.background.copy(fogC);
    this.scene.fog.near = (lerp(60, 14, wx.fog) - wx.snow * 20) * this.fogK; this.scene.fog.far = (lerp(150, 70, wx.fog) - wx.snow * 40) * this.fogK;
    this.amb.intensity = 0.22 + wx.cloud * 0.12 + this.night * 0.18;
    this.night = 1 - smooth(5.2, 6.6, hours) + smooth(18.6, 20.2, hours);
    this.night = clamp(this.night, 0, 1);
    this.lantern.intensity = this.lantern.visible ? this.night * 9 : 0; this.lantern.position.set(focus.x, focus.y + 2.6, focus.z + 0.6);
    // the sun moves across the sky (the moon at night)
    const day = clamp((hours - 6) / 13, 0, 1), ang = lerp(-1.1, 1.1, day);
    const dir = this.night > 0.5 ? new THREE.Vector3(-0.4, 0.85, 0.35) : new THREE.Vector3(Math.sin(ang) * 0.75, 0.55 + Math.cos(ang) * 0.35, 0.42);
    dir.normalize();
    if (camPos && this.boxMax) { const d = camPos.distanceTo(focus), low = camPos.y - focus.y < d * 0.5; this.setBox(low ? this.boxMax : clamp(Math.ceil(d * 0.9 / 2) * 2, 18, this.boxMax)); }   // low movie shots see far: full size
    this.sun.position.copy(focus).addScaledVector(dir, 80); this.sun.target.position.copy(focus);
    // keep the shadow map steady (snap to texels)
    const snap = 68 / 2048; this.sun.target.position.x = Math.round(focus.x / snap) * snap; this.sun.target.position.z = Math.round(focus.z / snap) * snap;
    this.sun.position.x = this.sun.target.position.x + dir.x * 80; this.sun.position.z = this.sun.target.position.z + dir.z * 80;
    // rain streaks
    const rk = clamp(wx.rain, 0, 1.4);
    this.rain.visible = rk > 0.03;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position, n = Math.floor(this.rainD.length * Math.min(1, rk) * Math.max(0.35, this.density));
      for (let i = 0; i < this.rainD.length; i++) {
        const d = this.rainD[i];
        d.y -= d.s * dt; d.x -= d.s * dt * 0.12;
        if (d.y < 0) { d.y = 24 + rand(0, 4); d.x = rand(-30, 30); d.z = rand(-24, 24); }
        const x = focus.x + d.x, z = focus.z + d.z, y = focus.y + d.y;
        if (i < n) { p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x + 0.12, y + 0.9, z); } else { p.setXYZ(i * 2, 0, -99, 0); p.setXYZ(i * 2 + 1, 0, -99, 0); }
      }
      p.needsUpdate = true; this.rain.material.opacity = 0.45 * Math.min(1, rk);
    }
    this.snow.visible = wx.snow > 0.03;
    if (this.snow.visible) {
      const p = this.snow.geometry.attributes.position, T0 = performance.now() / 1000;
      this.snowD.forEach((d, i) => { d.y -= d.s * dt; if (d.y < 0) { d.y = 22; d.x = rand(-30, 30); d.z = rand(-24, 24); } p.setXYZ(i, focus.x + d.x + Math.sin(T0 + d.p) * 0.6, focus.y + d.y, focus.z + d.z); });
      p.needsUpdate = true; this.snow.material.opacity = wx.snow; this.snow.geometry.setDrawRange(0, Math.round(this.snowD.length * Math.max(0.35, this.density)));
    }
    // lightning
    this.flash = Math.max(0, this.flash - dt * 3);
    if (wx.storm > 0.5) { this.nextBolt -= dt; if (this.nextBolt < 0) { this.nextBolt = rand(6, 16); this.flash = 1; if (this.onBolt) this.onBolt(); } }
    // clouds drifting over the land
    this.clouds.material.opacity = clamp(wx.cloud * 0.22, 0, 0.3) * (1 - this.night * 0.7);
    this.clouds.position.set(focus.x, 0.3 + focus.y, focus.z);
    this.cloudTex.offset.set((focus.x / 160 + performance.now() / 90000) % 1, (-focus.z / 160) % 1);
    // the rainbow
    this.bow.visible = wx.rainbow > 0.01;
    if (this.bow.visible) { this.bow.position.set(focus.x, -6, focus.z - 70); this.bow.children.forEach(m => m.material.opacity = Math.min(0.55, wx.rainbow) * (1 - this.night)); }
  }
}

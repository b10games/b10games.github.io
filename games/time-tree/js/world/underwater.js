// Under water: what changes when the camera goes below the surface of a lake one can walk about in. The world's light
// and haze become the water's (engine.js: tt_deep), the sky is only seen through the round window straight above
// (water.js: below), sounds go dull, and little bubbles wander up. And the big bubble of air Burdock carries down there.
// An age that has such waters lists them in "deeps": [{ y (the surface), has(x, z), under (the sheet from below) }].
import { THREE, U, GLSL_COMMON, clamp, damp, smooth } from '../core/engine.js';

const DAY = new THREE.Color('#0f7f99'), NIGHT = new THREE.Color('#0f4a82'), GLOOM = new THREE.Color('#3c1a5e');
const DAY_SUN = new THREE.Color('#93f2e0'), NIGHT_SUN = new THREE.Color('#4a78c8'), GLOOM_SUN = new THREE.Color('#a05ad8'), WHITE = new THREE.Color(1, 1, 1);
export class Under {
  constructor(app) { this.app = app; this.on = false; this.k = 0; this.t = 0; this.at = null; this.airT = 0; }
  // where nothing is drawn, far away, it is all water: a dome in the water's own colour in every direction
  water() {
    if (this.dome) return this.dome; this.dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 14), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vDir;\n${GLSL_COMMON}\nvoid main(){ gl_FragColor = vec4(tt_deep(vec3(0.), cameraPosition + normalize(vDir) * 420.), 1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.app.scene.add(this.dome); return this.dome;
  }
  // the bubble of air the camera is in (or the nearest one)
  pocket(c) { const L = this.app.era.pockets; let best = null, bd = 90; if (L) for (const q of L) { const d = Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) - q.r; if (d < bd) { bd = d; best = q; } } this.dry = !!best && bd < 0; return best; }
  // the water the camera is in, if it is in one
  find() { const D = this.app.era && this.app.era.deeps, c = this.app.camera.position; return D && !this.app.tunnelView && D.find(d => c.y < d.y && d.has(c.x, c.z)) || null; }
  update(dt) {
    const app = this.app, D = this.find(), on = !!D, u = U.uUnder.value, sky = app.sky; this.t += dt;
    if (on !== this.on || D !== this.at) {
      if (this.at && this.at.under) this.at.under.visible = false; if (D && D.under) D.under.visible = true;
      this.on = on; this.at = D; sky.dome.visible = !on; for (const c of sky.clouds) c.visible = !on; this.water().visible = on;
      app.bus.emit('under', { on });
    }
    const Q = on ? this.pocket(app.camera.position) : null, W = U.uPocket.value; if (Q) W.set(Q.x, Q.y, Q.z, Q.r); else W.w = 0; if (!on) this.dry = false;
    const wet = on && !this.dry; if (wet !== this.wet) { this.wet = wet; if (app.audio && app.audio.under) app.audio.under(wet); }
    this.k = damp(this.k, wet ? 1 : 0, wet ? 4 : 9, dt); if (app.post) app.post.fx.wob = this.k > 0.01 ? this.k : 0;
    if (!on) { u.x = 0; return; }
    const cam = app.camera.position, night = sky.night, S = sky.S, gl = app.era.corrAt ? app.era.corrAt(cam.x, cam.z) : 0;
    u.set(1, D.y, 1 - night * 0.52, app.cfg.rays ? 1 : 0);
    // (by day blue-green, at night deep blue, a little of the evening's colours in between, and violet in the Gloom)
    const C = U.uDeepCol.value.copy(DAY).lerp(NIGHT, night), L = U.uDeepSun.value.copy(DAY_SUN).lerp(NIGHT_SUN, night); if (S) L.lerp(_c.copy(S.sun).multiply(DAY_SUN), 0.35 * (1 - night));
    const br = 0.48 + 0.52 * (1 - night); C.multiplyScalar(0.72 + 0.28 * (1 - night)); L.multiplyScalar(br * 0.85); C.lerp(GLOOM, gl * 0.7); L.lerp(GLOOM_SUN, gl * 0.6);
    this.dome.position.copy(cam);
    // the bed breathes: a string of little bubbles here and there
    this.airT -= dt; if (this.airT <= 0) { this.airT = 0.5 + Math.random() * 0.7; const a = Math.random() * 6.283, r = 4 + Math.random() * 18, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, g = app.era.groundAt(x, z); if (g < D.y - 3) { const n = 3 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) bubble(app.fx, x + Math.random() * 0.2, g + 0.1 + i * 0.12, z + Math.random() * 0.2, D.y, 0.7 + Math.random() * 0.7); } }
  }
  // the clear round in the surface when the camera is still above it and the hero is already below (0 none … 1)
  window(dt, p, k) {
    const app = this.app, W = U.uDive.value, D = !this.on && app.era.deeps && app.era.deeps.find(d => p.y + 1 < d.y && d.has(p.x, p.z)), want = D ? k : 0; this.win = damp(this.win || 0, want, want ? 3 : 6, dt);
    if (this.win < 0.01) { W.z = 0; return; } W.z = this.win; if (!D) return;
    const c = app.camera.position, y = p.y + 1, t = clamp((c.y - D.y) / Math.max(0.1, c.y - y), 0, 1); W.x = c.x + (p.x - c.x) * t; W.y = c.z + (p.z - c.z) * t; W.w = 6.5;
  }
}
const _c = new THREE.Color();
// one little bubble that lives until it reaches the surface
export function bubble(fx, x, y, z, top, scale = 1, o = {}) {
  const up = 1.5 + Math.random() * 0.7, life = Math.min(9, Math.max(0.25, (top - y) / (1.75 * 0.92))); return fx.one('bubble', x, y, z, (o.vx || 0), up, (o.vz || 0), { scale, life, grav: -2.6 });
}
// a big bubble of air round somebody: clear in the middle, with a rim that shimmers in all colours, two windows of light,
// and it trembles. show(k) 0..1 grows it.
export function airBubble(r = 1) {
  const u = Object.assign({}, U, { uK: { value: 0 }, uT: { value: 0 }, uWob: { value: 0 } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vWP; varying vec3 vL; uniform float uT; uniform float uWob;
    void main(){ vec3 n = normalize(position); float w = sin(n.y * 5. + uT * 3.1) * 0.5 + sin(n.x * 6. - uT * 2.3 + n.z * 4.) * 0.5; vec3 q = position * (1. + w * (0.012 + uWob * 0.05)); q.y *= 1. - uWob * 0.08; vL = n; vN = normalize(mat3(modelMatrix) * n); vec4 p = modelMatrix * vec4(q, 1.); vWP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vWP; varying vec3 vL; uniform float uK; uniform float uT;
${GLSL_COMMON}
    void main(){
      vec3 n = normalize(vN), v = normalize(cameraPosition - vWP); float f = pow(1. - abs(dot(n, v)), 2.6), nz = tt_noise(vL.xy * 3.2 + vec2(uT * 0.12, vL.z * 2.6 - uT * 0.09));
      vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0., 0.33, 0.67) + f * 1.25 + nz * 0.7 + n.y * 0.25));
      vec3 h1 = normalize(vec3(-0.45, 0.75, 0.5)), h2 = normalize(vec3(0.55, -0.6, 0.4)); vec3 nv = (viewMatrix * vec4(n, 0.)).xyz;
      float s = smoothstep(0.955, 0.985, dot(nv, h1)) + smoothstep(0.978, 0.992, dot(nv, h2)) * 0.45;
      vec3 c = mix(vec3(0.72, 0.98, 1.), film, 0.5) * (0.55 + 0.45 * (1. - uNight)) + vec3(1.) * s;
      gl_FragColor = vec4(c, clamp(f * 0.8 + 0.035 + s * 0.7, 0., 1.) * uK);
    }` }));
  m.renderOrder = 7; m.visible = false; m.frustumCulled = false; m.userData.u = u;
  m.show = (k, dt, wob = 0) => { u.uK.value = Math.min(1, k * 1.4); u.uT.value += dt; u.uWob.value = damp(u.uWob.value, wob, 6, dt); m.visible = k > 0.02; const e = k < 1 ? smooth(0, 1, k) * (1 + Math.sin(k * 3.14) * 0.12) : 1; m.scale.setScalar(Math.max(0.02, e)); };
  return m;
}

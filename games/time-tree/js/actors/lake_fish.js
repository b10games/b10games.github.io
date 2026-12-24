// Who lives in Lake Glimmer besides the Mayor: shoals of little fish that turn all at once and burst apart when somebody
// big comes through, three old carp that have seen it all and move for nobody, and moon jellies, small lamps with a skirt,
// that come up out of the weeds when it gets dark (and many more of them when the bell has rung).
import { THREE, U, GLSL_COMMON, clamp, lerp, merge, place, wrapAngle, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { LG, bedAt } from '../world/old_glimmer.js';
import { LAKE_Y } from '../world/forest_terrain.js';

const V = THREE.Vector3, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new V(), _s = new V(), _c = new THREE.Color();

// ---------- a fish: a body that is flat from the side, a tail, fins (one unit long, swims towards +z) ----------
function fishGeo(deep, long) {
  const b = new THREE.SphereGeometry(0.5, long ? 14 : 8, long ? 10 : 6); const P = b.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = z > 0 ? 1 - z * z * 0.6 : 1 - Math.pow(-z * 2, 1.7) * 0.86; P.setXYZ(i, P.getX(i) * 0.36 * k, P.getY(i) * deep * k, z * 1.0); } b.computeVertexNormals();
  const fin = (w, h, back) => { const g = new THREE.PlaneGeometry(1, 1, 1, long ? 4 : 2), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const u = Q.getX(i) + 0.5, v = Q.getY(i); Q.setXYZ(i, 0, v * h * (0.25 + 0.75 * u) * (1 - 0.35 * (1 - Math.abs(v) * 2) * u), -u * w - (back || 0) * v * v); } g.computeVertexNormals(); return g; };
  const L = [b, place(fin(0.34, deep * 0.95, 0.12), 0, 0, -0.42), place(fin(0.3, deep * 0.62, 0.1), 0, deep * 0.4, 0.08), place(fin(0.18, deep * 0.36, 0.05), 0, -deep * 0.36, -0.12)]; for (const s of [-1, 1]) L.push(place(fin(0.2, 0.14, 0.04), s * 0.13, -deep * 0.12, 0.2, 0, s * -0.7, 0));
  const g = merge(L.map(q => { const n = q.toNonIndexed ? q.toNonIndexed() : q; for (const k of Object.keys(n.attributes)) if (!['position', 'normal'].includes(k)) n.deleteAttribute(k); return n; })); return g;
}
// k: which kind of skin: 0 silver with a stripe (in the colour of the instance), 1 an old carp, white with orange continents
const skin = (carp) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({}, U), defines: carp ? { CARP: 1 } : {},
  vertexShader: `${GLSL_COMMON}
  attribute vec2 aFin; varying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vC; 
  void main(){ vec3 p = position; float back = smoothstep(.28, -.75, p.z); float w = sin(aFin.x + p.z * 5.) * back * aFin.y; p.x += w * .3; vL = position; vC = instanceColor;
    vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.); vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * (normal + vec3(0., 0., w * .5))); gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `${GLSL_COMMON}
  varying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vC;
  void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(cameraPosition - vWP); float up = n.y * .5 + .5;
    #ifdef CARP
      vec3 q = vL * vec3(3.4, 3.4, 3.1) + vC * 9.; vec2 q2 = q.zy + q.x * .7; float a = tt_noise(q2) * .65 + tt_noise(q2 * 2.3 + 3.) * .35; vec3 c = mix(vec3(.96, .93, .86), vC, smoothstep(.47, .53, a)); c = mix(c, vec3(.16, .14, .15), smoothstep(.63, .66, tt_noise(q.zy * 1.7 + 4.)) * .8);
      vec2 sc = vec2(vL.z * 26., vL.y * 30.); c *= .9 + .12 * smoothstep(.2, .5, length(fract(sc + vec2(0., step(.5, fract(sc.x * .5)) * .5)) - .5));
      float eye = length(vec2(vL.z - .33, vL.y - .05)); c = mix(c, vec3(.05), smoothstep(.034, .024, eye));
    #else
      float st = smoothstep(.09, .03, abs(vL.y - .015)); vec3 c = mix(vec3(.62, .74, .78), vC, st * .9 + .1); c = mix(c, vec3(.2, .34, .4), smoothstep(.06, .2, vL.y) * .75); c = mix(c, vec3(.95, .97, .93), smoothstep(-.04, -.16, vL.y) * .7);
      float eye = length(vec2(vL.z - .33, vL.y - .04)); c = mix(c, vec3(.03), smoothstep(.075, .05, eye));
    #endif
    vec3 L = uDeepSun * (.35 + .75 * up) + uDeepCol * .6; float sh = pow(1. - abs(dot(n, v)), 3.), fl = pow(max(0., dot(reflect(-v, n), vec3(0., 1., 0.))), 14.); c = c * (L + vec3(.42, .15, .03) * (.35 + .65 * uUnder.z)) + uDeepSun * (sh * .12 + fl * .55); c += uDeepSun * tt_net(vWP.xz) * .22 * max(0., n.y); gl_FragColor = vec4(tt_deep(c, vWP), 1.); }` });

export class LakeFish {
  constructor(root) {
    this.root = root; this.t = 0; const R = rng(640), TINT = ['#ff9a5a', '#ffd84a', '#5ae0ff', '#ff7ab0', '#a8ff7a'];
    // the shoals: each follows a path of its own round something in the village
    this.shoals = [[808, 630, 24, 5.6, 44], [786, 610, 17, 4.4, 34], [838, 664, 20, 4.6, 40], [762, 640, 26, 6.6, 38], [846, 600, 21, 7, 44], [812, 584, 25, 9.6, 34]].map(([x, z, r, h, n], i) => ({ x, z, r, h, n, i, a: R() * TAU, dir: i % 2 ? 1 : -1, p: new V(x + r, 0, z), v: new V(), yaw: 0, k: 0.5 + R() * 0.5, scare: 0, fast: 1 }));
    const N = this.shoals.reduce((s, q) => s + q.n, 0), g = fishGeo(0.42, false); this.fin = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aFin', this.fin); this.m = new THREE.InstancedMesh(g, skin(false), N); this.m.frustumCulled = false; root.add(this.m);
    this.fish = []; for (const S of this.shoals) for (let j = 0; j < S.n; j++) { const a = R() * TAU, u = Math.sqrt(R()), y = (R() - 0.5) * 2; const f = { S, o: new V(Math.cos(a) * u * 2.5, y * 1.05, Math.sin(a) * u * 3.6 - 0.6), p: new V(), v: new V(), w: R() * TAU, s: 0.34 + R() * 0.2, yaw: 0, pitch: 0, sw: 0.6 + R() * 0.8 }; f.p.copy(S.p).add(f.o); this.fish.push(f); this.m.setColorAt(this.fish.length - 1, _c.set(TINT[S.i % TINT.length])); }
    // the three old carp: round the chapel, along the lane, over the garden
    const cg = fishGeo(0.4, true); this.cfin = new THREE.InstancedBufferAttribute(new Float32Array(6), 2); cg.setAttribute('aFin', this.cfin); this.cm = new THREE.InstancedMesh(cg, skin(true), 3); this.cm.frustumCulled = false; root.add(this.cm);
    this.carp = [[LG.CHAPEL.x, LG.CHAPEL.z, 17.5, 3.4, 2.5, '#ff7a2a'], [806, 646, 20, 2.2, 2.1, '#e8482a'], [838, 664, 12, 1.9, 2.8, '#ffb02a']].map(([x, z, r, h, s, c], i) => { this.cm.setColorAt(i, _c.set(c)); return { x, z, r, h, s, a: i * 2.1, w: 0, dir: i === 1 ? -1 : 1, y: null, slow: 1 }; });
    // the moon jellies
    this.jn = 46; const jg = new THREE.SphereGeometry(0.5, 20, 9, 0, TAU, 0, Math.PI * 0.56), tl = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = new THREE.PlaneGeometry(0.05, 1.25, 1, 8); s.translate(0, -0.66, 0); tl.push(place(s, Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24, 0, -a, 0)); }
    const jl = merge([jg, ...tl].map(q => { const n = q.toNonIndexed(); n.deleteAttribute('uv'); return n; })); this.jw = new THREE.InstancedBufferAttribute(new Float32Array(this.jn * 2), 2); jl.setAttribute('aFin', this.jw);
    this.jmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: Object.assign({}, U, { uK: { value: 0 } }),
      vertexShader: `${GLSL_COMMON}\nattribute vec2 aFin; varying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vC; varying float vOn;
      void main(){ vec3 p = position; float b = sin(aFin.x), sq = 1. + b * .16 * smoothstep(.45, -.05, p.y); if (p.y > -.1) { p.xz *= sq; p.y *= 1. - b * .13; } else { float d = -p.y; p.xz *= 1. - d * .35; p.x += sin(aFin.x * .5 + d * 4.) * .12 * d; p.z += cos(aFin.x * .43 + d * 3.4) * .12 * d; } vL = position; vC = instanceColor; vOn = aFin.y; vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.); vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `${GLSL_COMMON}\nvarying vec3 vL; varying vec3 vN; varying vec3 vWP; varying vec3 vC; varying float vOn; uniform float uK;
      void main(){ vec3 v = normalize(cameraPosition - vWP); float r = 1. - abs(dot(normalize(vN), v)), a; if (vL.y > -.1) { float an = atan(vL.z, vL.x), rib = pow(.5 + .5 * cos(an * 8.), 6.), leaf = smoothstep(.09, .05, abs(length(vL.xz) - .17 - .05 * cos(an * 4.))) * step(.2, vL.y); a = .1 + .55 * pow(r, 2.2) + rib * .07 + leaf * .5 + smoothstep(.06, -.05, vL.y) * .35; } else a = .3 * (1. + vL.y / 1.35);
        float fogD = exp(-distance(cameraPosition, vWP) * .026); float d0 = distance(cameraPosition, vWP); gl_FragColor = vec4(vC * a * vOn * uK * fogD * 1.25 * smoothstep(1.2, 4.5, d0), 1.); }` });
    this.jm = new THREE.InstancedMesh(jl, this.jmat, this.jn); this.jm.frustumCulled = false; this.jm.renderOrder = 3; root.add(this.jm);
    this.jel = Array.from({ length: this.jn }, (_, i) => { let x, z, y, n = 0; do { const a = R() * TAU, r = 12 + Math.sqrt(R()) * 74; x = 808 + Math.cos(a) * r; z = 624 + Math.sin(a) * r; y = bedAt(x, z); } while ((y > LAKE_Y - 8 || Math.hypot(x - LG.CHAPEL.x, z - LG.CHAPEL.z) < 15) && n++ < 50); this.jm.setColorAt(i, _c.set(['#8fd8ff', '#c9a8ff', '#ffb0dc', '#9affe0'][i % 4])); return { x, z, y: y + 2 + R() * 7, y0: y, w: R() * TAU, s: 0.5 + R() * 0.75, h: 2 + R() * 7.5, d: R() * TAU, late: i >= 16 }; });
    this.kj = 0;
  }
  show(on) { if (on === this.on) return; this.on = on; this.m.visible = this.cm.visible = on; if (!on) this.jm.visible = false; }
  // p: whoever is big and moves (Sprig, or Burdock); big: how far away they already get out of the way; rung: the bell rings again
  update(dt, p, big, speed, night, rung) {
    this.t += dt; const t = this.t; let n = 0; dt = Math.min(dt, 0.05);
    for (const S of this.shoals) {
      const dx = S.p.x - p.x, dz = S.p.z - p.z, d = Math.hypot(dx, dz, S.p.y - p.y - 1); if (d < big + 3 && speed > 1.5) { S.scare = 1; S.fast = 2.6; } S.scare *= Math.exp(-0.8 * dt); S.fast = lerp(S.fast, 1, 1 - Math.exp(-0.7 * dt));
      S.a += S.dir * dt * 1.7 * S.fast * (0.8 + 0.3 * Math.sin(t * 0.23 + S.i)) / S.r; const wob = S.r * (1 + 0.24 * Math.sin(S.a * 3 + S.i)), x = S.x + Math.cos(S.a) * wob, z = S.z + Math.sin(S.a) * wob, bed = bedAt(x, z), y = Math.min(LAKE_Y - 1.7, Math.max(bed + 1.6, bed + S.h + Math.sin(t * 0.31 + S.i * 2) * 1.5));
      S.v.set(x - S.p.x, (y - S.p.y) * Math.min(1, dt * 1.5), z - S.p.z); S.p.x = x; S.p.z = z; S.p.y += S.p.y === 0 ? y : S.v.y; if (dt > 1e-4) S.yaw = Math.atan2(S.v.x, S.v.z);
    }
    for (const f of this.fish) {
      // where it would like to be: its place in the shoal, which turns with it; and away from anything big
      const S = f.S, c = Math.cos(S.yaw), s = Math.sin(S.yaw), sp = 1 + S.scare * 1.6, ox = (f.o.x + Math.sin(t * f.sw + f.w) * 0.35) * sp, oz = (f.o.z + Math.cos(t * f.sw * 0.8 + f.w) * 0.5) * sp, tx = S.p.x + ox * c + oz * s, tz = S.p.z - ox * s + oz * c, ty = S.p.y + f.o.y * sp + Math.sin(t * 0.9 + f.w) * 0.2;
      let ax = (tx - f.p.x) * 2.2, ay = (ty - f.p.y) * 2, az = (tz - f.p.z) * 2.2; const hx = f.p.x - p.x, hy = f.p.y - p.y - 1, hz = f.p.z - p.z, h = Math.hypot(hx, hy, hz) || 1; if (h < big) { const k = (1 - h / big) * 26 / h; ax += hx * k; ay += hy * k * 0.6; az += hz * k; if (speed > 1.5) S.scare = Math.max(S.scare, 0.7); }
      const e = 1 - Math.exp(-3.4 * dt); f.v.x += (ax - f.v.x) * e; f.v.y += (ay - f.v.y) * e; f.v.z += (az - f.v.z) * e; const v = Math.hypot(f.v.x, f.v.z), top = 7.5; if (v > top) { f.v.x *= top / v; f.v.z *= top / v; }
      f.p.addScaledVector(f.v, dt); if (f.p.y > LAKE_Y - 0.7) f.p.y = LAKE_Y - 0.7; const want = v > 0.25 ? Math.atan2(f.v.x, f.v.z) : S.yaw; f.yaw = wrapAngle(f.yaw + wrapAngle(want - f.yaw) * (1 - Math.exp(-7 * dt))); f.pitch = lerp(f.pitch, clamp(-f.v.y / (v + 1.2), -0.7, 0.7), 1 - Math.exp(-5 * dt)); f.w += 0; f.b = (f.b || f.w) + dt * (5 + Math.min(7, v) * 3.2);
      _m.compose(f.p, _q.setFromEuler(_e.set(f.pitch, f.yaw, 0)), _s.setScalar(f.s)); this.m.setMatrixAt(n, _m); this.fin.array[n * 2] = f.b; this.fin.array[n * 2 + 1] = 0.35 + Math.min(1, v / 5) * 0.5; n++;
    }
    this.m.instanceMatrix.needsUpdate = true; this.fin.needsUpdate = true;
    this.carp.forEach((C, i) => {
      const x0 = C.x + Math.cos(C.a) * C.r, z0 = C.z + Math.sin(C.a) * C.r * 0.8, near = Math.hypot(x0 - p.x, z0 - p.z) < 5; C.slow = lerp(C.slow, near ? 0.35 : 1, 1 - Math.exp(-1.4 * dt)); C.a += C.dir * dt * C.slow * 0.72 / C.r; C.w += dt * (1.1 + C.slow * 1.7);
      const x = C.x + Math.cos(C.a) * C.r, z = C.z + Math.sin(C.a) * C.r * 0.8, y = bedAt(x, z) + C.h + Math.sin(t * 0.24 + i * 2) * 0.5; C.y = C.y === null ? y : lerp(C.y, y, 1 - Math.exp(-0.8 * dt)); const yaw = Math.atan2(-Math.sin(C.a) * C.dir, Math.cos(C.a) * 0.8 * C.dir);
      _m.compose(_p.set(x, C.y, z), _q.setFromEuler(_e.set(Math.sin(t * 0.4 + i) * 0.05, yaw + Math.sin(C.w) * 0.06, Math.sin(t * 0.33 + i) * 0.05)), _s.setScalar(C.s)); this.cm.setMatrixAt(i, _m); this.cfin.array[i * 2] = C.w; this.cfin.array[i * 2 + 1] = 0.32;
    });
    this.cm.instanceMatrix.needsUpdate = true; this.cfin.needsUpdate = true;
    // jellies: up with a stroke, and down again between two of them
    this.kj = lerp(this.kj, clamp((night - 0.25) / 0.5, 0, 1), 1 - Math.exp(-0.8 * dt)); this.jm.visible = this.kj > 0.01; this.jmat.uniforms.uK.value = this.kj; if (!this.jm.visible) return;
    this.jel.forEach((J, i) => { J.w += dt * (1.9 + 0.5 * Math.sin(i)); const st = Math.max(0, Math.cos(J.w)); J.y += dt * (st * 0.62 - 0.19); const lo = J.y0 + 1.3, hi = Math.min(LAKE_Y - 1.4, J.y0 + J.h + 3); if (J.y > hi) J.y = lerp(J.y, hi, 0.04); if (J.y < lo) J.y = lo; const x = J.x + Math.sin(t * 0.07 + J.d) * 3.4, z = J.z + Math.cos(t * 0.06 + J.d * 2) * 3.4, on = !J.late || rung ? 1 : 0;
      J.on = lerp(J.on ?? on, on, 1 - Math.exp(-0.5 * dt)); _m.compose(_p.set(x, J.y, z), _q.setFromEuler(_e.set(Math.sin(t * 0.21 + J.d) * 0.25, J.d, Math.cos(t * 0.18 + J.d) * 0.25)), _s.setScalar(J.s)); this.jm.setMatrixAt(i, _m); this.jw.array[i * 2] = J.w; this.jw.array[i * 2 + 1] = J.on; });
    this.jm.instanceMatrix.needsUpdate = true; this.jw.needsUpdate = true;
  }
}

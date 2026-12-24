// Water: Lake Glimmer, the still pools of Gloomfen, Silverthread River (a ribbon that follows the river's
// own downhill water line and flows along it) and Silverfall (a sheet of falling water with mist and spray).
// One shader for all of it: clear turquoise in the shallows and deep blue in the middle (from the baked
// ground heights), a moving surface of small waves, the sky and the sun's glitter reflected at low angles,
// soft foam where water meets the shore, and murky violet where the Gloom has reached it.
import { THREE, U, GLSL_COMMON, glowMat } from '../core/engine.js';

const VS = `attribute vec2 flow; varying vec3 vWP; varying vec2 vFlow; varying float vSpeed;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vFlow = flow; vSpeed = length(flow); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform sampler2D tH; uniform vec4 hBox; uniform vec3 zen; uniform vec3 hor; uniform vec3 shallow; uniform vec3 deep; uniform float murk; uniform float level;
varying vec3 vWP; varying vec2 vFlow; varying float vSpeed;
${GLSL_COMMON}
float wave(vec2 p, vec2 d, float f, float sp){ return sin(dot(p, d) * f + uTime * sp); }
vec2 slope(vec2 p, float dist){
  // small waves from several directions; on the river they all travel downstream
  vec2 g = vec2(0.);
  const int N = 6;
  vec2 dirs[6]; dirs[0] = vec2(1., 0.2); dirs[1] = vec2(-0.3, 1.); dirs[2] = vec2(0.7, -0.7); dirs[3] = vec2(-0.9, -0.4); dirs[4] = vec2(0.2, 0.95); dirs[5] = vec2(-0.6, 0.8);
  float fr[6]; fr[0] = 0.9; fr[1] = 1.3; fr[2] = 2.1; fr[3] = 3.4; fr[4] = 5.3; fr[5] = 7.9;
  for (int i = 0; i < N; i++) { vec2 d = normalize(dirs[i]); float f = fr[i], a = 0.06 / f, wl = 6.9 / f;
    a *= 1. - smoothstep(wl * 90., wl * 220., dist);   // waves too small to see at this distance would only shimmer
    g += d * f * a * cos(dot(p, d) * f + uTime * (1.1 + f * 0.35)); }
  return g;
}
void main(){
  vec2 p = vWP.xz;
  vec2 fl = vFlow;
  vec2 q = p - fl * uTime * 1.6;
  float dist = length(cameraPosition - vWP);
  vec2 g = slope(q * 0.9, dist) + (vec2(tt_noise(q * 0.35 + uTime * 0.05), tt_noise(q * 0.35 - uTime * 0.04 + 5.)) - 0.5) * 0.22 * (1. - smoothstep(150., 500., dist));
  if (vSpeed > 0.01) g += fl * (tt_noise(q * vec2(0.6, 1.8)) - 0.5) * 0.35;
  vec3 n = normalize(vec3(-g.x, 1., -g.y));
  vec3 v = normalize(cameraPosition - vWP);
  // depth from the baked ground heights
  vec2 huv = (p - hBox.xy) / hBox.zw;
  float ground = texture2D(tH, huv).r;
  float depth = level > -900. ? level - ground : vWP.y - ground;
  float corr = tt_corr(p);
  vec3 base = mix(shallow, deep, smoothstep(0.3, 7., depth));
  base = mix(base, vec3(0.75, 0.68, 0.48), smoothstep(0.9, 0.0, depth) * 0.45);
  base = mix(base, vec3(0.08, 0.03, 0.12) + base * 0.15, max(corr, murk));
  // the sky and the sun, reflected
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = mix(hor, zen, pow(clamp(r.y, 0., 1.), 0.5));
  float fres = 0.03 + 0.97 * pow(1. - max(dot(n, v), 0.), 5.);
  vec3 c = mix(base, sky, fres * (1. - corr * 0.5));
  float sp = pow(max(dot(r, uSunDir), 0.), 420.) * 9. + pow(max(dot(r, uSunDir), 0.), 40.) * 0.25;
  c += uSunCol * sp * (1. - uNight * 0.6);
  // foam on the shore and in fast water
  float fn = tt_noise(p * 1.7 + vec2(uTime * 0.3, 0.)) * 0.6 + tt_noise(p * 4.3 - uTime * 0.2) * 0.4;
  float foam = smoothstep(0.55, 0.0, depth + (fn - 0.5) * 0.5) * 0.85;
  if (vSpeed > 0.01) foam = max(foam, smoothstep(0.62, 0.9, fn) * min(1., vSpeed * 0.6) * 0.5);
  c = mix(c, vec3(1.) * (0.9 + uSunCol.r * 0.1), foam * (1. - corr * 0.7));
  // the Gloom's glowing streaks
  float vein = smoothstep(0.04, 0.0, abs(tt_noise(p * 0.07 + uTime * 0.02) - 0.5)) * corr;
  c += vec3(0.8, 0.2, 1.) * vein * 1.3;
  c += vec3(0.55, 1., 0.42) * tt_rim(p) * 1.4;
  c = tt_fog(c, vWP);
  float a = smoothstep(-0.05, 0.35, depth);
  // (one sees Burdock down there: through clear water, so the further down the more of its colour stays)
  if (uDive.z > 0.) { float cl = uDive.z * (1. - smoothstep(uDive.w * 0.45, uDive.w, length(p - uDive.xy) + (fn - 0.5) * 1.6)) * (1. - foam); c = mix(c, mix(shallow, deep, 0.35) * (0.35 + 0.65 * (1. - uNight)) + sky * fres * 0.6, cl); a *= 1. - cl * (0.72 - 0.3 * smoothstep(3., 16., depth)); }
  if (a < 0.004) discard;   // (over dry ground: nothing, not even depth)
  gl_FragColor = vec4(c, a);
}`;

// the surface seen from below: straight above a round window with the whole sky in it, bent and trembling, and further out a
// mirror that shows only the deep
const BELOW_FS = `uniform vec3 zen; uniform vec3 hor; varying vec3 vWP; varying vec2 vFlow; varying float vSpeed;
${GLSL_COMMON}
void main(){
  vec3 d = normalize(vWP - cameraPosition); vec2 p = vWP.xz; float dist = length(vWP - cameraPosition), far = 1. - smoothstep(30., 140., dist);
  vec2 g = vec2(0.); vec2 dir = vec2(1., 0.15); float f = 0.55, a = 0.075;
  for (int i = 0; i < 6; i++) { g += dir * a * cos(dot(p, dir) * f + uTime * (0.8 + f * 0.4)); dir = vec2(dir.x * 0.31 - dir.y * 0.95, dir.x * 0.95 + dir.y * 0.31); f *= 1.62; a *= 0.86; }
  g += (vec2(tt_noise(p * 0.4 + uTime * 0.2), tt_noise(p * 0.4 + 7. - uTime * 0.17)) - 0.5) * 0.24; g *= 0.25 + 0.75 * far;
  vec3 n = normalize(vec3(g.x, -1., g.y)), t = refract(d, n, 1.33); float c = clamp(-dot(d, n), 0., 1.), win = smoothstep(0.655, 0.73, c);
  vec3 mir = tt_deepcol(reflect(d, n), cameraPosition.y) * 1.08;
  vec3 sky = mix(hor, zen, pow(clamp(t.y, 0., 1.), 0.5)); float s = max(dot(t, uSunDir), 0.);
  sky += uSunCol * (pow(s, 420.) * 9. + pow(s, 30.) * 0.5) * (1. - uNight * 0.6);
  vec3 col = mix(mir, sky * vec3(0.82, 0.98, 1.), win * 0.95) + uDeepSun * (win * (1. - win)) * 1.1;
  gl_FragColor = vec4(tt_deep(col, vWP), 1.);
}`;

// falling water: streaks pouring down, brighter at the edges, foam where it lands
// (from far away the cliff behind a fall is drawn with few triangles and would cut holes in it: uNear says how many metres closer it counts then)
const FALL_VS = `uniform float uNear; varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vec4 q = viewMatrix * w; gl_Position = projectionMatrix * q;
  if (uNear > 0.) { float d = length(q.xyz); vec4 n = projectionMatrix * vec4(q.xyz * (1. - uNear * smoothstep(140., 420., d) / d), 1.); gl_Position.z = n.z / n.w * gl_Position.w; } }`;
const FALL_FS = `uniform float uFade; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float y = vUv.y * 6. + uTime * 2.6;
  float n = tt_noise(vec2(vUv.x * 24., y)) * 0.6 + tt_noise(vec2(vUv.x * 55., y * 2.1)) * 0.4;
  float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
  vec3 c = mix(vec3(0.42, 0.72, 0.9), vec3(1.0), smoothstep(0.35, 0.8, n));
  c = mix(c, vec3(1.), smoothstep(0.12, 0.0, vUv.y) * 0.8);
  c *= 0.75 + 0.35 * max(dot(vec3(0., 0.3, 0.95), uSunDir), 0.);
  c += uSunCol * 0.08;
  c = tt_fog(c, vWP);
  float fade = uFade > 0. ? smoothstep(0., uFade, vUv.y + (n - 0.5) * uFade * 0.6) : 1.;   // (a fall into the open sky thins out into spray)
  gl_FragColor = vec4(c, (0.55 + 0.45 * n) * edge * fade);
}`;

export class Water {
  constructor(scene, era, T) {
    this.scene = scene; this.T = T; this.meshes = []; this.eraName = era;
    this.u = {
      tH: { value: null }, hBox: { value: new THREE.Vector4(-1600, -1600, 3200, 3200) }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
      shallow: { value: new THREE.Color('#3fd2c8') }, deep: { value: new THREE.Color('#1d5aa8') }, murk: { value: 0 }, level: { value: -999 }
    };
  }
  setHeights(tex, x0, z0, size) { this.u.tH.value = tex; this.u.hBox.value.set(x0, z0, size, size); }
  mat(o = {}) {
    const u = Object.assign({}, U, this.u);
    u.shallow = { value: new THREE.Color(o.shallow || '#3fd2c8') }; u.deep = { value: new THREE.Color(o.deep || '#1d5aa8') }; u.murk = { value: o.murk || 0 }; u.level = { value: o.level ?? -999 };
    return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: true, depthWrite: true, toneMapped: false });
  }
  // a flat sheet of still water
  sheet(x, z, w, d, y, o = {}) {
    const g = new THREE.PlaneGeometry(w, d, o.seg || Math.ceil(w / 40), o.seg || Math.ceil(d / 40)); g.rotateX(-Math.PI / 2);
    g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = new THREE.Mesh(g, this.mat(Object.assign({ level: y }, o))); m.position.set(x, y, z); m.renderOrder = 2;
    this.scene.add(m); this.meshes.push(m); return m;
  }
  // the same sheet from below, for waters one can walk about in (drawn only while the camera is down there: world/underwater.js)
  below(x, z, w, d, y) {
    const g = new THREE.PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2); g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(8), 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BELOW_FS, uniforms: Object.assign({}, U, { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() } }), side: THREE.BackSide, toneMapped: false }));
    m.position.set(x, y, z); m.visible = false; this.scene.add(m); this.meshes.push(m); return m;
  }
  // a river: a ribbon along the path at the river's own water height, flowing downstream
  river(path, at, o = {}) {
    const pos = [], flow = [], idx = [], step = 4;
    const n = Math.ceil(path.total / step);
    for (let i = 0; i <= n; i++) {
      const s = Math.min(path.total, i * step), p = path.at(s), r = at(s), hw = r.w * 0.5 + 3;
      const nx = -p.dz, nz = p.dx;
      const sp = Math.min(2.5, 0.6 + Math.max(0, (at(Math.max(0, s - 12)).y - r.y)) * 0.5);
      pos.push(p.x + nx * hw, r.y, p.z + nz * hw, p.x - nx * hw, r.y, p.z - nz * hw);
      flow.push(p.dx * sp, p.dz * sp, p.dx * sp, p.dz * sp);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat(o)); m.renderOrder = 2; m.material.side = THREE.DoubleSide;
    this.scene.add(m); this.meshes.push(m); return m;
  }
  // a waterfall from (x, top, z) down to the water below, facing direction a (radians)
  // o.fade: how much of the bottom thins out into spray (for falls into the open sky)
  fall(x, z, top, bottom, width, a, fx, o = {}) {
    const h = top - bottom, g = new THREE.PlaneGeometry(width, h, 8, 24);
    // water leaves the cliff edge and arcs outwards as it falls, so the bottom lands further out
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + h / 2) / h; p.setZ(i, Math.pow(Math.max(0, 1 - v), 1.6) * 8 + Math.sin(p.getX(i) * 0.7) * 0.4); }
    g.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({ vertexShader: FALL_VS, fragmentShader: FALL_FS, uniforms: Object.assign({ uFade: { value: o.fade || 0 }, uNear: { value: o.near || 0 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const m = new THREE.Mesh(g, mat); m.position.set(x, bottom + h / 2, z); m.rotation.y = a; m.renderOrder = 3;
    this.scene.add(m); this.meshes.push(m);
    // spray where it lands
    if (fx && !o.fade) fx.emitter({ x: x + Math.sin(a) * 8, y: bottom + 1, z: z + Math.cos(a) * 8, kind: 'mist', rate: 18, r: width * 0.5, era: this.eraName });
    if (fx && o.fade) {
      // spray where it thins out, and a splash of white where it tips over the edge
      fx.emitter({ x: x + Math.sin(a) * 7, y: bottom + h * o.fade * 0.7, z: z + Math.cos(a) * 7, kind: 'mist', rate: 10, r: width * 0.6, speed: 1.5, up: -0.4, range: 600, era: this.eraName });
      fx.emitter({ x: x + Math.sin(a) * 0.6, y: top - 0.2, z: z + Math.cos(a) * 0.6, kind: 'splash', rate: 12, r: width * 0.4, speed: 1.2, up: 0.6, out: 0.4, range: 140, era: this.eraName });
    }
    return m;
  }
  update(sky) { for (const m of this.meshes) { const u = m.material.uniforms; if (u.zen) { u.zen.value.copy(sky.u.zen.value); u.hor.value.copy(sky.u.hor.value); } } }
}

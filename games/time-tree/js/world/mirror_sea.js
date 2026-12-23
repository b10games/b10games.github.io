// The still sea at the end of time: a true mirror. Every frame the world is drawn once more from under the surface (at a
// lower resolution) and laid on the water, so the sun, the Tree and everybody who walks there stand on their own
// reflections. Nothing moves it but feet: every step leaves a ring that runs outwards and fades. Straight down you see
// the pale sand; far away the sea and the sky are one.
import { THREE, U, GLSL_COMMON } from '../core/engine.js';

const NR = 12;
const VS = `uniform mat4 tm; varying vec3 vWP; varying vec4 vR; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vR = tm * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform sampler2D tRef; uniform vec4 rip[${NR}]; uniform vec3 sand; uniform vec3 deep; uniform float uClear; uniform float uSwell;
varying vec3 vWP; varying vec4 vR;
${GLSL_COMMON}
void main(){
  vec2 p = vWP.xz; vec3 e = cameraPosition - vWP; float dist = length(e); vec3 v = e / dist;
  // a breath of movement, wide apart: just enough that it is water and not glass
  vec2 g = (vec2(tt_noise(p * 0.09 + uTime * 0.025), tt_noise(p * 0.09 + 7.3 - uTime * 0.02)) - 0.5) * 0.012 * uSwell;
  g += (vec2(tt_noise(p * 0.9 + uTime * 0.12), tt_noise(p * 0.9 + 3.1 - uTime * 0.1)) - 0.5) * 0.006 * uSwell * (1. - smoothstep(20., 140., dist));
  float crest = 0.;
  if (dist < 130.) for (int i = 0; i < ${NR}; i++) {
    vec4 q = rip[i]; float a = uTime - q.z; if (a < 0. || a > 3.6 || q.w <= 0.) continue;
    vec2 d = p - q.xy; float L = length(d), w = L - 0.2 - a * 1.7, k = q.w * exp(-w * w * 3.2) * exp(-a * 1.15);
    g += d / max(L, 0.06) * cos(w * 8.) * k * 0.3; crest += max(0., sin(w * 8.)) * k;
  }
  float cs = max(v.y, 0.), F = mix(0.36, 1., pow(1. - cs, 3.4));
  vec2 rt = normalize(vec2(v.z, -v.x) + 1e-5), fw = -normalize(v.xz + 1e-5);
  vec2 uv = vR.xy / vR.w + vec2(dot(g, rt), dot(g, fw)) * vec2(1.1, 1.5);
  vec3 ref = texture2D(tRef, uv).rgb;
  // the sand under it: soft ridges, and a net of light that hardly moves
  vec2 q2 = p + e.xz / max(e.y, 0.3) * 0.12; float s1 = tt_noise(q2 * vec2(0.35, 1.3)) * 0.6 + tt_noise(q2 * 2.3) * 0.4;
  float net = 1. - abs(tt_noise(q2 * 1.1 + uTime * 0.05) + tt_noise(q2 * 1.7 - uTime * 0.04) - 1.) * 5.; net = max(0., net);
  vec3 fl = mix(deep, sand, uClear) * (0.72 + s1 * 0.45) * (0.45 + 0.55 * clamp(uSunCol.r * 0.5, 0., 1.)) + uSunCol * net * 0.035 * uClear;
  vec3 c = mix(fl, ref, F) + uSunCol * crest * 0.16;
  c = tt_fog(c, vWP);
  gl_FragColor = vec4(c, 1.);
}`;

export class MirrorSea {
  // o: { y, r (how far it reaches), res (the mirror's resolution, a share of the screen's) }
  constructor(scene, o = {}) {
    this.scene = scene; this.y = o.y || 0; this.res = o.res || 0.5; this.on = true;
    this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4(); this.i = 0;
    this.rip = Array.from({ length: NR }, () => new THREE.Vector4(0, 0, -99, 0));
    this.u = { tRef: { value: null }, tm: { value: this.tm }, rip: { value: this.rip }, sand: { value: new THREE.Color('#b48c94') }, deep: { value: new THREE.Color('#3c2c60') }, uClear: { value: 0.55 }, uSwell: { value: 1 } };
    const g = new THREE.CircleGeometry(o.r || 7000, 64); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: Object.assign({}, U, this.u), toneMapped: false }));
    this.mesh.position.y = this.y; this.mesh.renderOrder = 1; scene.add(this.mesh);
    this.hide = [this.mesh];            // (what the mirror doesn't show: itself, and anything under the surface)
    this._p = new THREE.Plane(); this._q = new THREE.Vector4(); this._c = new THREE.Vector4(); this._s = new THREE.Vector2(); this._n = new THREE.Vector3(0, 1, 0); this._f = new THREE.Vector3(); this._u = new THREE.Vector3();
  }
  // a ring on the water (amp about 0.3 for a step, 1.5 for something heavy)
  ring(x, z, amp = 0.35) { const r = this.rip[this.i = (this.i + 1) % NR]; r.set(x, z, U.uTime.value, amp); }
  still() { for (const r of this.rip) r.w = 0; }
  // draw the mirrored world (called just before the world itself is drawn)
  render(r, scene, camera) {
    if (!this.on || !this.mesh.visible) return;
    const e = camera.matrixWorld.elements, C = this.cam, y = this.y, py = e[13] - y; if (py < 0.02) return;
    r.getDrawingBufferSize(this._s); const w = Math.max(64, Math.floor(this._s.x * this.res)), h = Math.max(48, Math.floor(this._s.y * this.res));
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); this.u.tRef.value = this.rt.texture; } else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    // the eye under the surface, looking up the way the real one looks down
    C.position.set(e[12], y - py, e[14]); this._f.set(-e[8], e[9], -e[10]).add(C.position); C.up.set(e[4], -e[5], e[6]); C.lookAt(this._f); C.updateMatrixWorld();
    C.near = camera.near; C.far = camera.far; C.projectionMatrix.copy(camera.projectionMatrix);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse);
    // everything below the surface is cut away (the near plane is laid along the water)
    const P = this._p.set(this._n, -y).applyMatrix4(C.matrixWorldInverse), c = this._c.set(P.normal.x, P.normal.y, P.normal.z, P.constant), M = C.projectionMatrix.elements, q = this._q;
    q.set((Math.sign(c.x) + M[8]) / M[0], (Math.sign(c.y) + M[9]) / M[5], -1, (1 + M[10]) / M[14]); c.multiplyScalar(2 / c.dot(q)); M[2] = c.x; M[6] = c.y; M[10] = c.z + 1 - 0.003; M[14] = c.w;
    C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
    const auto = r.shadowMap.autoUpdate, see = U.uSee.value, vis = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; U.uSee.value = 0;
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(scene, C); r.setRenderTarget(old);
    r.shadowMap.autoUpdate = auto; U.uSee.value = see; this.hide.forEach((o, i) => { o.visible = vis[i]; });
  }
  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; }
}

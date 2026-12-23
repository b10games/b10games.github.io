// Rain: thin streaks of water in a box round the camera, and little crowns of light where they hit the ground. It all moves
// on the graphics card. k: how hard it rains (0 … 1).
import { THREE, U, GLSL_COMMON } from '../core/engine.js';
import { rng } from '../core/noise.js';

export class Rain {
  constructor(scene, { n = 1500, size = 34, high = 20, speed = 17, wind = 0.12, color = '#bcd2ff', drops = 360 } = {}) {
    const r = rng(77), P = new Float32Array(n * 6), S = new Float32Array(n * 6), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const x = r() * size, y = r() * high, z = r() * size, v = 0.8 + r() * 0.4, len = 0.3 + r() * 0.35; for (let e = 0; e < 2; e++) { P.set([x, y, z], (i * 2 + e) * 3); S.set([v, e * len, r()], (i * 2 + e) * 3); } }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 3));
    this.u = Object.assign({ uK: { value: 1 }, uSize: { value: new THREE.Vector4(size, high, speed, wind) }, uCol: { value: new THREE.Color(color) }, uGround: { value: 0 } }, U);
    const wrap = 'vec3 q = position; q.y -= uTime * uSize.z * aS.x; q.x -= uTime * uSize.z * aS.x * uSize.w; vec3 b = uSize.xyx, o = cameraPosition - b * 0.5; q = o + mod(q - o, b);';
    this.lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: `attribute vec3 aS; uniform vec4 uSize; varying float vA; varying vec3 vWP;\n${GLSL_COMMON}\nvoid main(){ ${wrap} q.y += aS.y; q.x += aS.y * uSize.w; float d = distance(q.xz, cameraPosition.xz); vA = (1. - smoothstep(uSize.x * .3, uSize.x * .5, d)) * smoothstep(.6, 2.2, d) * (aS.y > 0. ? .15 : 1.); vWP = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
      fragmentShader: `uniform float uK; uniform vec3 uCol; uniform float uGround; varying float vA; varying vec3 vWP;\n${GLSL_COMMON}\nvoid main(){ if (vWP.y < uGround) discard; vec3 c = uCol * 0.34 + uLampCol * 0.5 * exp(-distance(vWP, uLamp.xyz) * 0.35); gl_FragColor = vec4(c * vA * uK, 1.); }` }));
    // where the drops hit: a small ring that opens and is gone
    const m = drops, q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), h = new THREE.InstancedBufferGeometry(), A = new Float32Array(m * 3); h.index = q.index; h.setAttribute('position', q.attributes.position); h.setAttribute('uv', q.attributes.uv); for (let i = 0; i < m * 3; i++) A[i] = r(); h.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 3)); h.instanceCount = m;
    this.rings = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: `attribute vec3 aP; uniform vec4 uSize; uniform float uGround; varying vec2 vU; varying float vT; varying float vA;\n${GLSL_COMMON}\nvoid main(){ float t = uTime * 1.7 + aP.z * 9., c = floor(t); vT = fract(t); vec2 s = vec2(tt_hash(aP.xy * 91.7 + c), tt_hash(aP.yx * 47.3 + c * 1.7)), b = uSize.xx * .7, o = cameraPosition.xz - b * .5, p = o + mod(s * b * 7. - o, b); float d = distance(p, cameraPosition.xz); vA = 1. - smoothstep(b.x * .3, b.x * .5, d); vU = uv - .5; gl_Position = projectionMatrix * viewMatrix * vec4(p.x + position.x * .34, uGround + .02, p.y + position.z * .34, 1.); }`,
      fragmentShader: 'uniform float uK; uniform vec3 uCol; varying vec2 vU; varying float vT; varying float vA; void main(){ float d = length(vU) * 2., r = vT * .9, w = .1; float k = smoothstep(w, 0., abs(d - r)) * (1. - vT); gl_FragColor = vec4(uCol * k * vA * uK * .5, 1.); }' }));
    for (const o of [this.lines, this.rings]) { o.frustumCulled = false; o.renderOrder = 4; scene.add(o); }
  }
  set(k, ground) { this.u.uK.value = k; if (ground !== undefined) this.u.uGround.value = ground; this.lines.visible = this.rings.visible = k > 0.01; }
  dispose() { for (const o of [this.lines, this.rings]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }
}

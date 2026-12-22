// Marks on the ground that warn of a boss's attacks (shared by the bosses): a flat ring or disc of light, and a
// strip with arrows running along it (the path of a charge or a thrust).
import { THREE } from '../core/engine.js';

// a flat ring (or disc) of light on the ground: radius, width and colour can change every frame
export function ringMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: { R: { value: 5 }, W: { value: 1 }, col: { value: new THREE.Color(col) }, a: { value: 1 }, fill: { value: 0 }, arc: { value: 7 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float R; uniform float W; uniform vec3 col; uniform float a; uniform float fill; uniform float arc; uniform float t; varying vec2 vP;
      void main(){ float d = length(vP); float ang = abs(atan(vP.x, vP.y));
        float ring = 1. - smoothstep(0., W, abs(d - R));
        float disc = fill * (1. - smoothstep(R - W * 0.5, R, d)) * (0.35 + 0.25 * sin(d * 2.2 - t * 9.));
        float k = max(ring, disc) * (1. - smoothstep(arc - 0.12, arc, ang));
        if (k < 0.01) discard; gl_FragColor = vec4(col * k * a, k * a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide
  });
}
// a band between two radii (for a sweep all round): inside R0 and outside R1 are safe
export function bandMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: { R0: { value: 3 }, R1: { value: 6 }, col: { value: new THREE.Color(col) }, a: { value: 1 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float R0; uniform float R1; uniform vec3 col; uniform float a; uniform float t; varying vec2 vP;
      void main(){ float d = length(vP); if (d < R0 - 0.2 || d > R1 + 0.2) discard;
        float edge = (1. - smoothstep(0., 0.35, abs(d - R0))) + (1. - smoothstep(0., 0.35, abs(d - R1)));
        float fillk = smoothstep(R0, R0 + 0.3, d) * (1. - smoothstep(R1 - 0.3, R1, d)) * (0.25 + 0.2 * sin(atan(vP.x, vP.y) * 12. - t * 10.));
        float k = clamp(edge + fillk, 0., 1.);
        if (k < 0.01) discard; gl_FragColor = vec4(col * k * a, k * a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide
  });
}
// the path of a charge, drawn on the ground: a glowing strip with arrows running along it
export function stripMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, a: { value: 1 }, len: { value: 30 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 col; uniform float a; uniform float len; uniform float t; varying vec2 vU;
      void main(){ float x = abs(vU.x - 0.5) * 2.; float edge = smoothstep(1., 0.75, x) * (0.25 + 0.75 * smoothstep(0.55, 0.95, x));
        float y = vU.y * len; float chev = smoothstep(0.35, 0., abs(fract(y * 0.35 - t * 1.6 - x * 0.45) - 0.5) - 0.12) * smoothstep(1., 0.3, x);
        float k = (edge * 0.8 + chev * 0.9) * smoothstep(0., 2., y) * (1. - smoothstep(len - 3., len, y));
        if (k < 0.01) discard; gl_FragColor = vec4(col * k * a, k * a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide
  });
}
// a wall of hard light (a honeycomb of hexagons) round an arena: a and the colour can change every frame
export function hexWallMat(col, circ) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 0 }, col: { value: new THREE.Color(col) }, circ: { value: circ }, H: { value: 14 } },
    vertexShader: 'varying vec2 vU; varying float vY; void main(){ vU = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t; uniform float a; uniform vec3 col; uniform float circ; uniform float H; varying vec2 vU; varying float vY;
      float hexD(vec2 p) { p = abs(p); return max(dot(p, normalize(vec2(1., 1.732))), p.x); }
      void main(){
        vec2 p = vec2(vU.x * circ, vY) / 1.9;
        vec2 r = vec2(1., 1.732), h = r * 0.5;
        vec2 ga = mod(p, r) - h, gb = mod(p - h, r) - h;
        vec2 g = dot(ga, ga) < dot(gb, gb) ? ga : gb;
        float d = hexD(g);
        float edge = smoothstep(0.4, 0.49, d);
        vec2 id = p - g;
        float flick = 0.55 + 0.45 * sin(id.x * 3.1 + id.y * 1.7 + t * 2.4);
        float hgt = vY / H;
        float k = (edge * (0.8 + 0.2 * flick) + 0.06 * flick) * (1. - smoothstep(0.55, 1., hgt)) * a + (1. - smoothstep(0., 0.05, hgt)) * a * 0.5;
        gl_FragColor = vec4(col * k, k); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
  });
}

// The materials of the world: the look of the game plus wind, and holes in everything that stands between the camera and the bean.
import * as THREE from 'three';
import { facet, facetUniforms } from '../core/facet.js';

export const U = { wFocus: { value: new THREE.Vector3(0, 0, -8) }, eFocus: { value: new THREE.Vector3(0, 0, -.1) }, wUp: { value: new THREE.Vector3(0, 1, 0) }, wWind: { value: 1 }, kbTime: facetUniforms.kbTime };

const SEE = `
{ vec3 wP = -vViewPosition; float wL = length(wFocus); vec3 wD = wFocus / wL; float wT = dot(wP, wD);
  if (wT < wL - .5) {
    float wR = mix(1.0, 2.3, clamp(wT / wL, 0., 1.)), wK = smoothstep(wR * .5, wR, length(wP - wD * wT));
    wK = max(wK, 1. - smoothstep(-.9, -.2, dot(wP - wFocus, wUp))); wK = max(wK, smoothstep(wL - 1.6, wL - .5, wT));
    ivec2 wQ = ivec2(gl_FragCoord.xy) & 3; int wB = wQ.x ^ wQ.y; float wM = (float((wB & 1) * 8 + (wQ.y & 1) * 4 + ((wB >> 1) & 1) * 2 + ((wQ.y >> 1) & 1)) + .5) / 16.;
    if (wK < wM) discard; } }`;
const WIND = `
#ifdef USE_INSTANCING
{ vec3 wO = instanceMatrix[3].xyz; float wH = max(0., position.y) * SWAY, wA = kbTime * 1.35 - dot(wO.xz, vec2(.11, .07));
  float wS = (.55 + .45 * sin(wA * .43)) * wWind * wH; vec3 wF = vec3(.8, 0., .6) * (.6 + .4 * sin(wA)) + vec3(-.6, 0., .8) * .35 * sin(wA * 1.7 + wO.x);
  wF *= wS * (1. + .25 * sin(kbTime * 5. + position.x * 3. + wO.z)); transformed += (transpose(mat3(instanceMatrix)) * wF) / max(.01, dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz)); transformed.y -= dot(wF, wF) * .4; }
#endif
`;
// every facet gets a tone of its own from the direction it looks to; tops are a little lighter
const TONE = `
{ vec3 wN = (vec4(normal, 0.) * viewMatrix).xyz; if (kbK > .5) diffuseColor.rgb *= 1. + .07 * wN.y + TONE * (sin(wN.x * 13.7 + wN.y * 9.1) + sin(wN.z * 17.3 - wN.y * 11.9 + wN.x * 5.3)); }`;
/** see: may get holes in front of the bean; sway: metres that a point one metre above the ground moves in the wind; tone: how much facets differ; the rest as in facet() */
export function mat({ see = true, sway = 0, tone = .016, patch, key = '', ...o } = {}) {
  return facet({ ...o, key: 'w' + (see ? 's' : '') + (sway ? 'v' + sway : '') + 't' + tone + key, patch: s => {
    Object.assign(s.uniforms, U);
    if (sway) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime, wWind;\n#define SWAY ' + sway.toFixed(4)).replace('#include <begin_vertex>', '#include <begin_vertex>' + WIND);
    if (see) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wFocus, wUp;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + SEE);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + TONE.replace('TONE', tone.toFixed(4)));
    if (patch) patch(s);
  } });
}

/** the same holes for bosses and tall enemies, so they never hide your own bean (not in films: there the focus lies in the lens). only: a condition in the shader; wide: how much larger the hole is */
export function seeThrough(s, only = 'true', wide = 1) {
  s.uniforms.wFocus = U.eFocus; s.uniforms.wUp = U.wUp;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wFocus, wUp;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (' + only + ')' + (wide === 1 ? SEE : SEE.replace('mix(1.0, 2.3,', wide.toFixed(2) + ' * mix(1.0, 2.3,')));
}

/** a plain copy of a model's geometry: real positions in the space of its file, colours, uv */
export function plain(mesh) {
  const g = mesh.geometry, n = new THREE.BufferGeometry(), p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).toArray(a, i * 3);
  n.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (g.attributes.color) n.setAttribute('color', g.attributes.color); if (g.attributes.uv) n.setAttribute('uv', g.attributes.uv);
  if (g.index) n.setIndex(g.index); return n;
}
/** its triangles as x, y, z, x, y, z ... moved by an offset */
export function triangles(geo, dx = 0, dy = 0, dz = 0) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i; o[i * 3] = p.getX(k) + dx; o[i * 3 + 1] = p.getY(k) + dy; o[i * 3 + 2] = p.getZ(k) + dz; }
  return o;
}

// Puts one region together: its own models, the props that stand there many times, and what the floor needs to know.
// Meshes of world_<id>.glb by name: ground, floor* (one can walk on them), water*, skirt, scenery, cliffs, floor_ice (mirrors), and the ones that move (data.moving).
// Props by name: grass flower reed tuft soft = small, bend, no shadow · blossom bush pine dead tree sway = move a little in the wind · *_b *_c cast no shadow, except the big ones.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { Tile } from './ground.js';
import { mat, plain, triangles } from './mats.js';
import { MOODS } from '../core/palette.js';

const WATER = `
{ float wP = step(.969, vZ.x), wA = wP > .5 ? (vZ.x - .97) * 1500. : vZ.x * 128., wV = abs(vZ.y - .5), wL = vZ.y * 9., wN = floor(wL), wR = fract(sin(wN * 12.9) * 437.5);
  float wB = wA * (.10 + .04 * wR) - kbTime * (.16 + .10 * wR) + wR * 9., wS = fract(sin(floor(wB) * 7.3 + wN) * 917.3), wF = step(fract(wB), .16 + .16 * wS) * step(.45, wS) * step(abs(fract(wL) - .5), .07 + .07 * wS);
  if (wP > .5) wF = step(abs(fract(vZ.y * 5. - kbTime * .12 + .05 * abs(fract(wA * .22) - .5)) - .5), .035) * step(.5, fract(sin(floor(wA * .11) * 7.1) * 91.7));
  wF = max(wF * .8, 1. - step(.055, .5 - wV + .035 * abs(fract(wA * .9) - .5) * 2. + .012 * sin(kbTime * 1.8 + wA)));
  diffuseColor.rgb = mix(diffuseColor.rgb, wFoam, wF * .7); }`;
const ICE = `
{ vec3 wI = (vec4(normalize(-vViewPosition), 0.) * viewMatrix).xyz; float wE = abs(wI.y), wF = pow(1. - wE, 4.); vec3 wS = mix(wLow, wMid, smoothstep(.02, .42, wE));
  float wB = sin(wI.x / (wE + .12) * 2.1 + wI.z * 3. + kbTime * .12) * .5 + .5; wS += wBand * smoothstep(.72, .78, wB) * .35 * (1. - wF);
  outgoingLight = mix(outgoingLight, wS, .16 + .5 * wF); diffuseColor.a = mix(.60, .84, wF);
  outgoingLight = mix(vec3(.085, .075, .27), outgoingLight, .38 + .62 * wShade); diffuseColor.a = mix(.9, diffuseColor.a, wShade); }`;
// keeps how much sun there is, so that shadows can be seen on something transparent
const SHADE = 'float wShade = 1.;\n' + THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/, 'wShade = $1 directLight.color *= wShade;');
let M = null;
/** a floor in which the sky and what stands on it can be seen: the names of a mood and the colour of the lights that wander over it */
export const mirror = (mood = 'glass', band = [.10, .55, .50]) => mat({ see: false, tone: 0, key: 'ice', transparent: true, patch: s => {
  s.uniforms.wLow = { value: new THREE.Color(MOODS[mood].low) }; s.uniforms.wMid = { value: new THREE.Color(MOODS[mood].mid) }; s.uniforms.wBand = { value: new THREE.Vector3(...band) };
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wLow, wMid, wBand;').replace('#include <lights_fragment_begin>', SHADE).replace('#include <opaque_fragment>', ICE + '\n#include <opaque_fragment>');
} });
/** moving water: the colour of its foam */
export const water = (foam = [.70, .97, .92], key = '') => mat({ see: false, key: 'water' + key, patch: s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime; varying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = uv; transformed.y += .045 * sin(kbTime * 1.7 + position.x * 1.7 + position.z * 1.1) + .03 * sin(kbTime * 2.6 - position.z * 2.3);');
  s.vertexShader = s.vertexShader.replace('#define USE_UV', ''); s.uniforms.wFoam = { value: new THREE.Vector3(...foam) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ; uniform vec3 wFoam;').replace('float kbE = ', WATER + '\nfloat kbE = ');
} });
/** the shared materials */
export function materials() { return M ||= { solid: mat(), floor: mat({ see: false }), tree: mat({ sway: .016 }), soft: mat({ sway: .13 }), water: water(), ice: mirror() }; }
const SOFT = /^(grass|flower|reed|tuft|soft)/, SWAY = /^(blossom|bush|pine|dead|tree|sway)/, BIG = /^(blossom|totem|pine|rock_c|slate_c|dead|tree|big)/, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

/** props: { name: [x, y, z, turn, size, stretch, ...] } -> instanced meshes in a group */
function instances(L, r, props, tint = .1) {
  const out = [], X = materials();
  for (const name in props) {
    const src = L.find(name), a = props[name], n = a.length / 6; if (!src) continue; let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const soft = SOFT.test(name), I = new THREE.InstancedMesh(plain(mesh), L.code?.material?.(name, X, r, L) || (soft ? X.soft : SWAY.test(name) ? X.tree : X.solid), n); I.name = name; I.userData.all = n; I.userData.soft = soft; I.castShadow = !soft && !/_[bc]$/.test(name) || BIG.test(name); I.receiveShadow = true;
    for (let i = 0; i < n; i++) {
      const o = i * 6, k = Math.sin(i * 91.7 + n) * 4375.5, r = k - Math.floor(k); m4.compose(p3.set(a[o], a[o + 1], a[o + 2]), q4.setFromEuler(e3.set(0, a[o + 3], 0)), s3.set(a[o + 4], a[o + 4] * a[o + 5], a[o + 4])); I.setMatrixAt(i, m4);
      I.setColorAt(i, col.setRGB(1 - tint * r, 1 - tint * (1 - r) * .6, 1 - tint * .7 * Math.abs(r - .5)));
    }
    I.computeBoundingSphere(); r.group.add(I); out.push(I);
  }
  return out;
}

/** a part that turns, floats or swings: { at: [x, y, z], yaw, spin: [x, y, z] radians per second, bob: [metres, speed], swing: [x, z, speed], phase } */
export function mover(m, K, group) {
  const h = new THREE.Group(), n = new THREE.Group(), at = K.at || [0, 0, 0], { spin: s, bob: b, swing: w } = K; let t = K.phase || 0; h.position.fromArray(at); h.rotation.y = K.yaw || 0; h.add(n); n.add(m); group.add(h);
  return dt => { t += dt; if (s) { n.rotation.x += s[0] * dt; n.rotation.y += s[1] * dt; n.rotation.z += s[2] * dt; } if (b) h.position.y = at[1] + Math.sin(t * b[1]) * b[0]; if (w) { n.rotation.x = Math.sin(t * w[2]) * w[0]; n.rotation.z = Math.sin(t * w[2] * .83 + 1) * w[1]; } };
}

export function build(L, r, data) {
  const X = materials(), G = L.ground, { x, y, z } = r.center, g = assets.get('world_' + r.id), K = { ...data.moving, float: { bob: [.7, .45] }, ...(data.sails && { sails: { at: data.sails.slice(0, 3), yaw: data.sails[3], spin: [0, 0, -.35] } }) };
  const list = []; r.moving = []; g.scene.traverse(o => { if (o.isMesh) list.push(o); });
  for (const src of list) {
    const name = src.userData.name || src.name || src.parent.name, floor = /^(ground|floor)/.test(name), wet = /^water/.test(name), m = new THREE.Mesh(wet ? plain(src) : src.geometry, L.code?.material?.(name, X, r, L) || (wet ? X.water : name === 'floor_ice' ? X.ice : floor ? X.floor : X.solid)); if (m.material.transparent) m.renderOrder = -5;
    m.name = name; if (!wet) src.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = true; m.castShadow = !/^(ground|water|skirt|floor_ice)/.test(name); if (floor) { m.userData.floor = true; G.tiles.push(new Tile(triangles(plain(src), x, y, z))); }
    if (K[name]) r.moving.push(mover(m, K[name], r.group)); else r.group.add(m);
  }
  r.many = instances(L, r, data.props);
  if (data.mirror !== undefined) {                    // a floor that mirrors: what stands above it once more, upside down below it
    const U = r.mirror = new THREE.Group(), also = new RegExp(data.mirrored || '^(pine|ice|pink)_a'); U.scale.y = -1; U.position.y = 2 * data.mirror; U.visible = false;
    for (const o of [...r.group.children]) if (/^(scenery|cliffs)$/.test(o.name) || (o.isInstancedMesh && !o.userData.soft && also.test(o.name))) { const c = o.clone(); c.castShadow = false; U.add(c); }
    r.group.add(U);
  }
  G.areas.push({ poly: data.edge.map((v, i) => v + (i % 2 ? z : x)), mid: { x, z } });
  for (const s of data.solids) G.solids.push(s.length === 3 ? { x: x + s[0], z: z + s[1], r: s[2] } : { x: x + s[0], z: z + s[1], w: s[2], d: s[3], yaw: s[4] });
  r.bossSpot.set(x + data.boss[0], y, z + data.boss[1]); r.entry.set(x + data.entry[0], y, z + data.entry[1]);
}

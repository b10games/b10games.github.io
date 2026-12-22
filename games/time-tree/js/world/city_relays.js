// The Heartline Relays of Neon City: tall pylons that once carried the Time Tree's light out along the
// Heartlines to every district. One stands in each district, in the middle of a big crossing or on open
// ground. Dead now: dark rings, a violet glow stuttering in the crown. With a Viridian Cell in its socket a
// relay wakes ring by ring, its crown flares green and a beam of light stands up into the sky.
import { THREE, TAU, merge, tint, worldMat, glowMat, tubeGeo } from '../core/engine.js';
import * as T from './city_terrain.js';
import { clearAt } from './city_layout.js';

// each relay: its district (a patch of Gloom it heals), its name
export const RELAY_INFO = {
  relaylow: { name: 'The Lowlines Relay', zone: 'low' },
  relayyards: { name: 'The Amber Yards Relay', zone: 'yards' },
  relaylabs: { name: 'The Kade Labs Relay', zone: 'labs' },
  // (three have their place picked for them: on the shore where the pier's boardwalk lands, in front of
  // the station's south doors, and in the middle of the stadium's field, between the six horns)
  relaybay: { name: 'The Glimmer Bay Relay', zone: 'bay', near: E => { const p = E.bay.pier; return [p.x + Math.cos(p.walkA) * (p.walkD + 14), p.z + Math.sin(p.walkA) * (p.walkD + 14)]; } },
  relaystation: { name: 'The Silverfall Relay', zone: 'station', near: E => [E.station.x, E.station.z - E.station.L / 2 - 14] },
  relayheights: { name: 'The Skyline Relay', zone: 'heights' },
  relayarena: { name: 'The Stadium Relay', zone: 'arena', near: E => [E.stadium.x, E.stadium.z] },
  relaypark: { name: 'The Rootwood Relay', zone: 'park' }
};
export const RELAY_IDS = Object.keys(RELAY_INFO);
const RINGS = 6, H = 9;

// is there room here (nothing standing within r, flat to within `flat` metres, dry)?
function roomy(era, x, z, r, flat = 0.5) {
  const gy = T.height(x, z);
  if (T.waterAt(x, z) > gy - 0.5 || T.coastE(x, z) > 0.97) return false;
  for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]]) {
    const h = T.height(x + ox, z + oz); if (Math.abs(h - gy) > flat || T.waterAt(x + ox, z + oz) > h - 0.3) return false;
  }
  const L = [];
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]])
    for (const c of era.cols.near(x + ox, z + oz, L)) if (c.y1 > gy + 0.4 && c.y0 < gy + 12 && era.cols.over(c, x, z, r)) return false;
  // (the relays are placed before the park is planted, and keep its trees away; the camps come later)
  if (era.flora) { const F = era.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(F[q] - x, F[q + 1] - z) < r * 0.75 + F[q + 2]) return false; }
  return true;
}
// an open spot near (zx, zz): the nearest crossing of two avenues with room round it, or else the nearest
// open ground (also used for the camps of machines out in the districts)
export function openSpot(era, zx, zz, R, room = 9) {
  const P = T.P, cands = [];
  for (let kx = -18; kx <= 18; kx++) for (let kz = -18; kz <= 18; kz++) {
    if (kx % 3 || kz % 3) continue;
    const x = T.GX0 + kx * T.GRID, z = T.GZ0 + kz * T.GRID, d = Math.hypot(x - zx, z - zz);
    if (d < R) cands.push([d, x, z]);
  }
  cands.sort((a, b) => a[0] - b[0]);
  // (not in the plaza, and not on top of a sleeping weapon: world/rest_spots.js)
  const rests = Object.values(era.rests || {}), okPlace = (x, z) => Math.hypot(x - P.plaza.x, z - P.plaza.z) > P.plaza.r + 40 && !rests.some(s => Math.hypot(x - s.x, z - s.z) < 46);
  for (const [, x, z] of cands) if (okPlace(x, z) && roomy(era, x, z, room)) return [x, z];
  for (const flat of [0.5, 1.5, 4]) for (let r = 0; r < R; r += 5) for (let i = 0, n = Math.max(1, Math.round(r / 4)); i < n; i++) {
    const a = i / n * TAU + r * 0.37, x = zx + Math.cos(a) * r, z = zz + Math.sin(a) * r;
    if (okPlace(x, z) && roomy(era, x, z, room, flat)) return [x, z];
  }
  return [zx, zz];
}

// the nearest spot with room round it to a place picked by hand
function nearSpot(era, x0, z0, R = 45, room = 7) {
  for (const flat of [0.6, 1.5]) for (let r = 0; r <= R; r += 3) for (let i = 0, n = Math.max(1, Math.round(r / 2.5)); i < n; i++) {
    const a = i / n * TAU + r * 0.21, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
    if (roomy(era, x, z, room, flat)) return [x, z];
  }
  return [x0, z0];
}

export function buildRelays(era, zones) {
  const scene = era.scene, cols = era.cols, out = {};
  const stone = worldMat({ vc: true, wrap: 0.45, rim: 0.8, corr: 'vert' }), dark = worldMat({ vc: true, wrap: 0.45, rim: 1.4 });
  const ringGeo = new THREE.TorusGeometry(0.95, 0.13, 8, 32); ringGeo.rotateX(Math.PI / 2);
  const litMat = glowMat('#7dffb0', { k: 2.4 }), offMat = worldMat({ color: '#5a5870', wrap: 0.45, rim: 1.6 });
  for (const id of RELAY_IDS) {
    const info = RELAY_INFO[id], Z = zones[info.zone];
    // (always inside its own district, so the district it heals is the one round it)
    const [x, z] = info.near ? nearSpot(era, ...info.near(era)) : openSpot(era, Z[0], Z[1], Math.min(Z[2], 260)), gy = T.height(x, z);
    clearAt(x, z, 12, true);
    // face the Tree
    const face = Math.atan2(T.P.plaza.x - x, T.P.plaza.z - z);
    const g = new THREE.Group(); g.position.set(x, gy, z); g.rotation.y = face; scene.add(g);
    const sp = [], dp = [];
    const b1 = new THREE.CylinderGeometry(2.5, 2.7, 0.45, 8); b1.translate(0, 0.22, 0); sp.push(tint(b1, '#c9ccd8'));
    const b2 = new THREE.CylinderGeometry(1.75, 1.95, 0.4, 8); b2.translate(0, 0.62, 0); sp.push(tint(b2, '#dfe1ea'));
    const core = new THREE.CylinderGeometry(0.42, 0.55, H - 0.8, 6); core.translate(0, 0.8 + (H - 0.8) / 2, 0); dp.push(tint(core, '#3a3c4a'));
    // four ribs up the core, a socket housing facing the Tree, fins round the crown
    for (let i = 0; i < 4; i++) { const r = new THREE.BoxGeometry(0.16, H - 2.2, 0.34); r.translate(0, 0.8 + (H - 2.2) / 2, 0.52); r.rotateY(i / 4 * TAU + TAU / 8); dp.push(tint(r, '#5a5e70')); }
    const hous = new THREE.BoxGeometry(1.0, 1.0, 0.5); hous.translate(0, 1.55, 0.6); dp.push(tint(hous, '#6a6e80'));
    for (let i = 0; i < 4; i++) { const f = new THREE.BoxGeometry(0.12, 1.6, 0.9); f.translate(0, H + 0.2, 0.75); f.rotateY(i / 4 * TAU); dp.push(tint(f, '#8a90a8')); }
    // cables from the foot down into the street
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; dp.push(tint(tubeGeo([[Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5, 0.09], [Math.cos(a) * 1.4, 0.6, Math.sin(a) * 1.4, 0.09], [Math.cos(a) * 2.2, 0.05, Math.sin(a) * 2.2, 0.09]], 5), '#2a2c36')); }
    const sm = new THREE.Mesh(merge(sp), stone); sm.receiveShadow = true; g.add(sm);
    const dm = new THREE.Mesh(merge(dp), dark); dm.castShadow = true; g.add(dm);
    // the rings: dark metal, each with a glowing twin that shows when it is lit
    const rings = [];
    for (let i = 0; i < RINGS; i++) {
      const y = 2.6 + i * (H - 3.2) / (RINGS - 1);
      const off = new THREE.Mesh(ringGeo, offMat); off.position.y = y; off.castShadow = true; g.add(off);
      const on = new THREE.Mesh(ringGeo, litMat); on.position.y = y; on.scale.setScalar(1.02); on.visible = false; g.add(on);
      rings.push({ off, on, y });
    }
    // the socket's slit and the crown's orb: violet and stuttering while dead, green once lit
    const slitMat = glowMat('#a24bff', { k: 1.8 }), orbMat = glowMat('#a24bff', { k: 2.2 });
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.05), slitMat); slit.position.set(0, 1.55, 0.86); g.add(slit);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 2), orbMat); orb.position.y = H + 0.45; g.add(orb);
    // the beam of light that stands up out of a lit relay (seen from all over the city)
    const bg = new THREE.CylinderGeometry(0.35, 0.9, 420, 12, 1, true); bg.translate(0, 210, 0);
    const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float t; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.4); float up = pow(1. - vUv.y, 2.2); float pulse = 0.75 + 0.25 * sin(vUv.y * 60. - t * 4.); gl_FragColor = vec4(vec3(0.45, 1.0, 0.65) * edge * up * pulse * k * 1.6, 1.); }',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    }));
    beam.position.y = H + 0.45; beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 6; g.add(beam);
    // what Sprig bumps into: the plinth (it can be stood on) and the core
    cols.cyl(x, z, 2.6, gy - 1, gy + 0.82);
    cols.cyl(x, z, 0.75, gy + 0.8, gy + H + 1, { noCam: true });
    const R = {
      id, info, x, z, gy, face, group: g, rings, slit, orb, beam, slitMat, orbMat, lit: false, power: 0,
      // dead or lit, straight away (k: how many rings are lit, 0..1)
      set(on) { R.lit = on; R.power = on ? 1 : 0; for (const r of rings) { r.on.visible = on; r.off.visible = !on; } slitMat.color.set(on ? '#7dffb0' : '#a24bff').multiplyScalar(1.8); beam.visible = on; beam.material.uniforms.k.value = on ? 1 : 0; },
      ring(i, on) { rings[i].on.visible = on; rings[i].off.visible = !on; }
    };
    R.set(false);
    out[id] = R;
  }
  return out;
}

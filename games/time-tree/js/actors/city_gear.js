// Clothes and tools of Neon City's people (added to the villagers' own in npc.js): a visor of tinted glass,
// headphones, and in the hand a ladle, a wrench, a fortune-teller's glowing orb, a tablet with a lit screen,
// an umbrella and a patrol officer's baton.
import { THREE, worldMat, glowMat, TAU } from '../core/engine.js';

const M = (c, o = {}) => worldMat(Object.assign({ color: c, wrap: 0.55, rim: 0.9 }, o));
const adder = (g) => (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); return m; };

export const CITY_HATS = {
  // a band round the head and a curved visor of tinted glass over the eyes
  visor(c = {}) {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.TorusGeometry(0.345, 0.03, 6, 28), M(c.a || '#2a2a36'), 0, -0.14, 0, Math.PI / 2);
    const v = new THREE.CylinderGeometry(0.36, 0.36, 0.13, 24, 1, true, -0.95, 1.9);
    const m = add(v, glowMat(c.b || '#5ee0ff', { k: 1.3, opacity: 0.75, double: true }), 0, -0.22, 0);
    m.castShadow = false;
    return g;
  },
  // big headphones: a band over the top, round cups over the ears with a light on each
  headphones(c = {}) {
    const g = new THREE.Group(), add = adder(g), m = M(c.a || '#2a2a36');
    add(new THREE.TorusGeometry(0.37, 0.035, 6, 24, Math.PI), m, 0, -0.18, 0);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 14), m, s * 0.37, -0.22, 0, 0, 0, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), glowMat(c.b || '#ff6aa0', { k: 2 }), s * 0.43, -0.22, 0, 0, 0, Math.PI / 2);
    }
    return g;
  }
};

export const CITY_TOOLS = {
  ladle() {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 6), M('#c8ccd8'), 0, 0.1, 0);
    add(new THREE.SphereGeometry(0.075, 10, 6, 0, TAU, Math.PI / 2, Math.PI / 2), M('#c8ccd8', { double: true }), 0, -0.2, 0.0);
    return g;
  },
  wrench() {
    const g = new THREE.Group(), add = adder(g), m = M('#b8bccc');
    add(new THREE.BoxGeometry(0.045, 0.42, 0.025), m, 0, 0.12, 0);
    add(new THREE.TorusGeometry(0.06, 0.022, 5, 12, Math.PI * 1.5), m, 0, 0.36, 0, 0, 0, Math.PI * 0.25);
    add(new THREE.BoxGeometry(0.055, 0.1, 0.03), M('#ffb43a'), 0, -0.04, 0);
    return g;
  },
  orb() {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.SphereGeometry(0.11, 14, 10), glowMat('#c08cff', { k: 1.8 }), 0, 0.16, 0.04);
    add(new THREE.CylinderGeometry(0.06, 0.08, 0.05, 10), M('#c8a050'), 0, 0.05, 0.04);
    return g;
  },
  tablet() {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.BoxGeometry(0.26, 0.18, 0.016), M('#2a2a36'), 0, 0.12, 0.05, -0.6);
    const s = add(new THREE.PlaneGeometry(0.23, 0.15), glowMat('#7dffb0', { k: 1.4 }), 0, 0.125, 0.06, -0.6);
    s.position.y += 0.005; s.position.z += Math.cos(0.6) * 0.009; s.castShadow = false;
    return g;
  },
  umbrella(L = {}) {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 6), M('#3a3a42'), 0, 0.45, 0);
    const c = add(new THREE.ConeGeometry(0.62, 0.28, 10, 1, true), M(L.umbC || '#5ee0ff', { double: true }), 0, 1.02, 0);
    const e = add(new THREE.TorusGeometry(0.6, 0.012, 4, 30), glowMat(L.umbC || '#5ee0ff', { k: 2 }), 0, 0.89, 0, Math.PI / 2); e.castShadow = false;
    return g;
  },
  baton() {
    const g = new THREE.Group(), add = adder(g);
    add(new THREE.CylinderGeometry(0.025, 0.028, 0.45, 8), M('#2a2a36'), 0, 0.12, 0);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), glowMat('#5ea0ff', { k: 2.2 }), 0, 0.38, 0);
    return g;
  }
};

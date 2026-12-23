// The opening film (a new game; Escape skips it). It shows how it all began:
//   the Time Tree at sunset, whole and golden, its Heart beating in the hollow high on its trunk;
//   one night, a tall crowned figure rising out of the dark at the Tree's foot up to the hollow, taking the Heart;
//   the Tree's light going out, a wave of Gloom bursting out across the land, the figure stepping through a
//   rift into another age; and then a quiet morning in Mossbrook, where Sprig is about to wake up.
// The world is the real one: the film only changes colours and the Gloom for a while and puts them back.
import { THREE, U, clamp, lerp, ease, glowMat, rand } from '../core/engine.js';
import { Cinema, titleCard } from './cinema.js';
import { DarkKing, HeartGem } from '../actors/darkking.js';
import { heartIn } from '../world/heart.js';

const V = THREE.Vector3;

// a bubble of dark light, bright at its edges (it grows out from the Tree when the Gloom bursts out)
function gloomWave() {
  const m = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color('#9a3cff') }, k: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 2.2); gl_FragColor = vec4(col * (f * 1.5 + 0.02) * k, 1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.visible = false; s.frustumCulled = false;
  return s;
}

export function playOpening(app, onDone) {
  const E = app.era, T = E.tree, P = app.player, sky = app.sky, post = app.post;
  const tx = T.x, tz = T.z, gy = T.gy, FA = T.face || 0, F = T.out ? T.out.clone() : new V(0, 0, 1), UP = new V(0, 1, 0), SIDE = new V().crossVectors(F, UP);
  // a point around the Tree: ang 0 is the side the hollow faces, r metres out, h above its foot
  const at = (ang, r, h) => new V(tx + Math.sin(FA + ang) * r, gy + h, tz + Math.cos(FA + ang) * r);
  // a point near the Heart: f metres out of the hollow, s to the side, u up
  const hp = T.heartPos.clone();
  const rel = (f, s, u) => hp.clone().addScaledVector(F, f).addScaledVector(SIDE, s).addScaledVector(UP, u);
  const yawOf = (d) => Math.atan2(d.x, d.z);

  heartIn(E, false);      // (somebody who has finished the story may watch it again)
  // ---------- what the film changes (and puts back) ----------
  const saved = {
    vein: T.veinMat.color.clone(), rim: T.rim.material.color.clone(), hollow: T.hollow.material.color.clone(),
    corr: U.uCorr.value.map(v => v.w), time: sky.time, frozen: sky.frozen,
    sickGeo: T.sick && T.sick.geometry, sickMat: T.sick && T.sick.material,
    exposure: post.fx.exposure
  };
  const GOLD = { vein: new THREE.Color('#b8ff6a').multiplyScalar(1.7), rim: new THREE.Color('#ffd76a').multiplyScalar(2.4), hollow: new THREE.Color('#ffc24a').multiplyScalar(1.3) };
  // the sick (violet) leaves on the Tree's west side, painted green again for the flashback
  let healthyGeo = null;
  if (T.sick) {
    healthyGeo = T.sick.geometry.clone();
    const c = healthyGeo.attributes.color, A = new THREE.Color('#a8e86a'), B = new THREE.Color('#24683a'), t = new THREE.Color();
    for (let i = 0; i < c.count; i++) { const l = clamp((c.getX(i) * 0.3 + c.getY(i) * 0.59 + c.getZ(i) * 0.11) / 0.45, 0, 1); t.copy(B).lerp(A, l); c.setXYZ(i, t.r, t.g, t.b); }
    c.needsUpdate = true;
  }
  const setSick = (on) => { if (T.sick) { T.sick.geometry = on ? saved.sickGeo : healthyGeo; T.sick.material = on ? saved.sickMat : T.bark.material; } };
  // the Tree's light: k 0 = golden and whole, 1 = the sick violet of today
  const setLight = (k) => {
    T.veinMat.color.copy(GOLD.vein).lerp(saved.vein, k);
    T.rim.material.color.copy(GOLD.rim).lerp(saved.rim, k);
    T.hollow.material.color.copy(GOLD.hollow).lerp(saved.hollow, k);
  };
  const setGloom = (k, byDist) => {
    // k 0..1 for every zone; with byDist the zones nearest the Tree fill first (the Gloom spreading out)
    U.uCorr.value.forEach((v, i) => {
      let kk = k;
      if (byDist) { const d = Math.hypot(v.x - tx, v.y - tz); kk = clamp(k * 2.2 - d / 1400, 0, 1); }
      v.w = saved.corr[i] * kk;
    });
  };
  // ---------- the actors ----------
  const KS = 2.2;
  const king = new DarkKing(); king.root.scale.setScalar(KS); king.root.visible = false; app.scene.add(king.root);
  const gem = new HeartGem(); gem.root.scale.setScalar(1.6); gem.root.position.copy(hp); app.scene.add(gem.root);
  // a rift into another age: a ring and a disc of violet light
  const rift = new THREE.Group(); rift.visible = false; app.scene.add(rift);
  const rDisc = new THREE.Mesh(new THREE.CircleGeometry(3, 40), glowMat('#4a0f8a', { k: 1.4, add: true, opacity: 0.85, double: true })); rDisc.scale.set(0.7, 1.25, 1); rift.add(rDisc);
  const rRing = new THREE.Mesh(new THREE.TorusGeometry(3, 0.22, 8, 48), glowMat('#c060ff', { k: 3 })); rRing.scale.set(0.7, 1.25, 1); rift.add(rRing);
  const wave = gloomWave(); app.scene.add(wave);
  // where the King comes up out of the dark, where he floats in front of the hollow, where he leaves
  const kStart = rel(16, -9, -44), kHover = rel(7.2, 0, -2.4), kOut = rel(12, 15, -1);
  let kingPos = kStart.clone(), kingYaw = yawOf(F.clone().negate()), gemTake = -1, gemFrom = null, riftK = 0, kingFade = 1, waveT = -1;

  const cleanup = () => {
    king.root.removeFromParent(); gem.root.removeFromParent(); rift.removeFromParent(); wave.removeFromParent();
    wave.geometry.dispose(); wave.material.dispose();
    setSick(true); setLight(1); setGloom(1); if (healthyGeo) healthyGeo.dispose();
    post.fx.exposure = saved.exposure; post.fx.fade = 0;
  };
  const morning = () => {
    king.root.visible = false; gem.root.visible = false; rift.visible = false; wave.visible = false;
    setSick(true); setLight(1); setGloom(1); post.fx.exposure = saved.exposure;
    app.setTime(7.4, false); P.place(E.spawn.x, E.spawn.z, E.spawn.a); P.cheerT = 0;
  };

  const story = 'story';
  new Cinema(app, {
    skipAfter: 1.2,
    shots: [
      // A: the valley at sunset, drifting in towards the Tree
      { dur: 6.5, from: [at(0.55, 620, 230), new V(tx, gy + 120, tz)], to: [at(0.3, 400, 150), new V(tx, gy + 110, tz)], ease: 'inOut', blendIn: 0 },
      // B: round the trunk, the veins of light, up to the hollow
      { dur: 5.5, cam: (k) => [at(0.5 - k * 0.55, 135 - k * 15, 44 + k * 20), hp.clone().addScaledVector(UP, 16 - k * 12)] },
      // C: in close: the Heart in its hollow
      { dur: 4.5, fov: 42, from: [rel(46, 9, 7), hp], to: [rel(20, 3, 1.4), hp], ease: 'out' },
      // D: night. Something rises out of the dark at the Tree's foot, up to the hollow
      { dur: 5.0, fov: 50, cam: (k) => [rel(48 - 8 * k, -22 + 6 * k, -44 + 38 * k), kingPos.clone().addScaledVector(UP, 4.5 + 1.5 * k)] },
      // E: at the hollow: he takes the Heart
      { dur: 4.6, fov: 40, cam: (k) => [rel(31 - 3 * k, 23 - 2 * k, 3 - k), kingPos.clone().addScaledVector(UP, 4.5).lerp(hp, 0.4)] },
      // F: further out: the Tree goes dark, the Gloom bursts out over the land, he leaves through a rift
      { dur: 5.5, fov: 55, cam: (k) => [at(0.34 + k * 0.06, 150 + k * 150, 66 + k * 40), new V(tx, gy + 55 - k * 15, tz).lerp(kOut, 0.35 * (1 - k))] },
      // G: morning in Mossbrook: down to Sprig's door
      { dur: 6.9, fov: 55, cam: (k) => {
        const sp = E.spawn, a = sp.a + 0.55, e = ease.inOut(k), r = lerp(48, 8.5, e), h = lerp(28, 2.8, e), g0 = E.groundAt(sp.x, sp.z);
        return [new V(sp.x + Math.sin(a) * r, g0 + h, sp.z + Math.cos(a) * r), new V(sp.x, g0 + lerp(7, 1.3, k), sp.z)];
      } }
    ],
    captions: [
      { at: 0.6, until: 6.0, text: 'Long ago, at the centre of all the ages, there grew a Tree.', cls: story },
      { at: 6.8, until: 11.7, text: 'Its roots reached into every age: the floating isles of the first days, this forest, and cities not yet built.', cls: story },
      { at: 12.3, until: 16.2, text: 'In its hollow beat the <b>Heart of the Time Tree</b>. It held the ages together.', cls: story },
      { at: 16.9, until: 21.3, text: 'Then, one night, someone came for it.', cls: story },
      { at: 21.9, until: 25.9, text: 'The <b>Dark King</b> took the Heart...', cls: story },
      { at: 26.4, until: 31.0, text: '...and the Gloom began to spread through time.', cls: story },
      { at: 34.2, until: 38.4, text: 'In the village of Mossbrook, a little sprout was about to wake up.', cls: story }
    ],
    events: [
      { at: 0, fn: () => { app.setTime(17.6, true); setSick(false); setLight(0); setGloom(0); } },
      // night falls; the King rises
      { at: 16.5, fn: () => {
        app.setTime(22.2, true); post.fx.exposure = saved.exposure * 1.6;
        king.root.visible = true; kingPos.copy(kStart); app.fx.burst('gloom', kStart.x, kStart.y + 1, kStart.z, 40, 8, { up: 0.8 }); app.bus.emit('kingAppear');
      } },
      { at: 21.6, fn: () => { king.a.reach = 1; king.a.look = 0.3; gemTake = 0; gemFrom = gem.root.position.clone(); app.bus.emit('heartTaken'); } },
      { at: 24.2, fn: () => { king.a.reach = 0; king.a.hold = 1; king.a.look = 0; } },
      // the light goes out, the Gloom bursts out
      { at: 26.0, fn: (C) => {
        C.shake = 0.5; app.bus.emit('gloomBurst'); waveT = 0; wave.visible = true;
        for (let i = 0; i < 3; i++) app.fx.ring('gloom', tx, gy + 6 + i * 8, tz, 32, 70, 30 + i * 6, { vy: 1.5 });
      } },
      { at: 27.4, fn: () => { rift.visible = true; rift.position.copy(kOut); app.bus.emit('rift'); } },
      // morning in Mossbrook (a skipped film comes straight here)
      { at: 16.2, fn: (C) => { C.mood = 'dark'; } },
      { at: 31.0, fn: (C) => { C.mood = 'title'; } },
      { at: 31.6, must: true, fn: morning },
      { at: 32.4, fn: () => titleCard('A STORY OF THE AGES', 'TIME TREE', 'The Stolen Heart', 4200, 'gold') }
    ],
    update: (dt, t) => {
      king.update(dt); gem.update(dt);
      // the King: up out of the dark to the hollow, then over to the rift and into it
      if (t >= 16.5 && t < 21.5) {
        const k = ease.inOut(clamp((t - 16.9) / 4.2, 0, 1)); kingPos.lerpVectors(kStart, kHover, k);
        if (Math.random() < dt * 40) app.fx.one('gloommote', kingPos.x + rand(-3, 3), kingPos.y + rand(0, 5), kingPos.z + rand(-3, 3), 0, -1.5, 0, { life: 1.4, scale: 2.4 });
      }
      if (t >= 27.6 && t < 31.5) {
        const k = ease.inOut(clamp((t - 28.4) / 1.8, 0, 1)); kingPos.lerpVectors(kHover, kOut, k);
        kingYaw = lerp(yawOf(F.clone().negate()), yawOf(kOut.clone().sub(kHover)), clamp((t - 27.6) / 1, 0, 1));
        kingFade = 1 - clamp((t - 29.6) / 0.9, 0, 1);
      }
      king.root.position.copy(kingPos); king.root.rotation.y = kingYaw; king.root.scale.setScalar(KS * Math.max(0.01, kingFade));
      if (kingFade <= 0.02 && king.root.visible) king.root.visible = false;
      // the Heart: out of the hollow into his hands, smaller and smaller, the Tree's light going with it
      if (gemTake >= 0) {
        gemTake = Math.min(1, gemTake + dt / 2.4); const k = ease.inOut(gemTake);
        const hand = king.holdWorld(new V()); gem.root.position.lerpVectors(gemFrom, hand, k); gem.root.scale.setScalar(lerp(1.6, 0.5, k));
        setLight(clamp((t - 22.6) / 3.2, 0, 1));
        if (gemTake >= 1) gem.root.position.copy(hand);
      }
      if (t > 29.8 && gem.root.visible) gem.root.visible = false;
      if (t >= 24.5 && t < 26) setSick(true);
      // the Gloom: a wave of dark light rolling out from the Tree, the land behind it going violet
      if (t >= 26 && t < 31.6) setGloom(clamp((t - 26) / 4.5, 0, 1), true);
      if (waveT >= 0 && wave.visible) {
        waveT += dt; const k = clamp(waveT / 5, 0, 1);
        wave.position.set(tx, gy + 10, tz); wave.scale.setScalar(30 + waveT * 140); wave.material.uniforms.k.value = (1 - k) * Math.min(1, waveT * 4);
        if (k >= 1) wave.visible = false;
      }
      // the rift opens, then closes behind him
      if (rift.visible) {
        riftK = t < 30.2 ? Math.min(1, riftK + dt * 1.6) : Math.max(0, riftK - dt * 2.2);
        rift.scale.setScalar(Math.max(0.01, riftK) * 2.7); rift.lookAt(app.camera.position); rRing.rotation.z += dt * 2;
        if (Math.random() < dt * 30) app.fx.one('gloommote', kOut.x + rand(-3, 3), kOut.y + rand(-2, 6), kOut.z + rand(-3, 3), 0, 1, 0, { life: 1, scale: 2 });
        if (riftK <= 0 && t > 30.2) rift.visible = false;
      }
      // a fade through black from the night to the morning
      post.fx.fade = t < 31 ? 0 : t < 31.6 ? (t - 31) / 0.6 : Math.max(0, 1 - (t - 31.6) / 0.8);
    },
    onEnd: () => { cleanup(); heartIn(E, !!app.prog.flags.homecoming); sky.frozen = false; app.prog.flags.intro = 1; if (onDone) onDone(); }
  }).start();
}

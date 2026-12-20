// The run's opening film, when you press Play. In a dungeon the camera first circles the boss arena far ahead, then
// pulls back over the rooms toward the start under the dungeon's name; in Infinity it circles the arena. Then the
// party drops in through beams of light, one bean after another, and the camera settles into the normal view.
// Any key, click or tap skips it. Every player plays it on their own screen with the same timing (the run starts
// for the whole party at once), and the leader's simulation waits until the leader's film is over.
import { THREE, clamp, lerp, TOUCH } from './engine.js';
import { CAM } from './world.js';
import { BOSSES } from './boss.js';
import { $, esc } from './ui.js';

const sm = k => k * k * (3 - 2 * k);
const DROP_H = 12, FALL = 0.55, GAP = 0.24;
// the title colours per dungeon: [fill, shadow]
const TITLE = { crystal: ['#d6b8ff', '#5a2aa8'], forest: ['#b8ff9a', '#1f6a2a'], frost: ['#c8eeff', '#2a5a8a'], grave: ['#d0f5b8', '#3a2a6a'], lava: ['#ffbe7a', '#8a2a0a'],
  temple: ['#b8fff0', '#0a5a6a'], foundry: ['#ffd89a', '#7a4a10'], tomb: ['#ffe6a8', '#8a5a1a'], spire: ['#cfe8ff', '#2a3a9a'], void: ['#f0c8ff', '#5a1a8a'] };

export class Intro {
  constructor(g) {
    // no opening film when you go back into a run (a friend's, or your own saved one)
    this.g = g; this.t = 0; this.active = !window.__noIntro && !g.spec && !(g.cfg && (g.cfg.late || g.cfg.cont)); this.skipReq = false;
    this.cc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 46 };
    this.base = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
    const map = g.map, R = map.rooms, inf = g.cfg.mode === 'infinity' || g.cfg.mode === 'rush' || g.cfg.mode === 'final', S = map.start, rush = g.cfg.mode === 'rush', fin = g.cfg.mode === 'final';
    this.S = S; this.inf = inf;
    // when each bean drops (in party order, the same on every screen)
    const party = g.cfg.party && g.cfg.party.length ? g.cfg.party : [g.cfg.me];
    this.tDrop = inf ? 2.35 : 3.95;
    this.drops = party.map((p, i) => ({ who: p.id === g.me ? g.local : g.remotes.get(p.id), col: p.color || '#ffd23f', t: this.tDrop + i * GAP, beam: false, landed: false })).filter(d => d.who);
    this.dur = this.tDrop + (this.drops.length - 1) * GAP + 1.95;
    // the shots
    if (inf) {
      const A = R[0];
      this.shots = [{ t0: 0, t1: this.tDrop - 0.15, f: (k, P, L) => { const a = lerp(-0.7, 0.55, k), r = lerp(27, 22, k), h = lerp(16, 12, sm(k)); P.set(A.x + Math.sin(a) * r, h, A.z + Math.cos(a) * r); L.set(A.x, 0.5, A.z); return 44; } }];
    } else {
      const B = R[R.length - 1];
      // 1: the boss arena far ahead, slowly circled from above its entrance
      this.shots = [{ t0: 0, t1: 1.7, f: (k, P, L) => { const a = lerp(-0.55, 0.45, k), r = lerp(24, 20.5, k), h = lerp(15.5, 12, sm(k)); P.set(B.x + Math.sin(a) * r, h, B.z + Math.cos(a) * r); L.set(B.x, 1, B.z); return 46; } }];
      // 2: a drone pulls back over the rooms toward the start, looking ahead into the dungeon
      const pts = [3, 2, 1, 0].filter(i => R[i]).map(i => new THREE.Vector3(R[i].x, 0, R[i].z)); pts.push(new THREE.Vector3(S.x, 0, S.z + 14));
      const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = C.getLength(), uA = clamp(pts[0].distanceTo(pts[1]) / len, 0.15, 0.4);
      const q = new THREE.Vector3();
      this.shots.push({ t0: 1.7, t1: this.tDrop - 0.15, f: (k, P, L) => { const u = lerp(uA, 1, sm(k)); C.getPointAt(u, P); P.y = lerp(12.5, 10.5, u); C.getPointAt(Math.max(0, u - 0.2), q); L.set(q.x, 0.5, q.z); return 50; } });
    }
    // 3: low by the start, looking up at the drop; it rises into the normal camera at the end
    const t3 = this.tDrop - 0.15;
    this.shots.push({ t0: t3, t1: this.dur, f: (k, P, L) => {
      const u = (this.t - t3);
      P.set(S.x + lerp(5.2, 3.4, sm(clamp(u / 1.3, 0, 1))), lerp(2.2, 4.6, sm(clamp(u / 1.3, 0, 1))), S.z + lerp(9.2, 10.6, sm(clamp(u / 1.3, 0, 1))));
      L.set(S.x, lerp(3.6, 0.9, sm(clamp((u - 0.1) / 1.25, 0, 1))), S.z);   // first up at the falling beans, then down to where they land
      // the last part blends into where the follow camera is
      const b = sm(clamp((this.t - (this.dur - 1.05)) / 1.05, 0, 1));
      if (b > 0) { g.stage.baseCam(this.base.pos, this.base.look); P.lerp(this.base.pos, b); L.lerp(this.base.look, b); }
      return lerp(48, CAM.fov, b);
    } });
    if (!this.active) return;
    // everybody is hidden until their drop
    for (const d of this.drops) d.who.bean.root.visible = false;
    document.body.classList.add('cine', 'intro');
    $('cineWho').textContent = ''; $('cineName').textContent = '';
    const M = g.map, col = TITLE[g.cfg.map] || ['#8ae8ff', '#3a2a8a'], boss = BOSSES[M.boss];
    $('icTop').textContent = fin ? `THE FINAL BATTLE · ${(g.cfg.diffName || '').toUpperCase()}` : rush ? `BOSS RUSH · ${(g.cfg.diffName || '').toUpperCase()}` : inf ? 'INFINITY MODE' : `${(g.cfg.diffName || '').toUpperCase()} · ${g.waveTotal} WAVES`;
    const nm = $('icName'); nm.textContent = M.name; nm.style.setProperty('--c1', col[0]); nm.style.setProperty('--c2', col[1]);
    $('icSub').textContent = fin ? 'The fallen star waits in the Void' : rush ? 'All 10 bosses, one after the other' : inf ? 'Survive as long as you can' : boss ? `${boss.name} waits at the end` : '';
    $('icParty').innerHTML = party.length > 1 ? party.map(p => `<i style="--c:${esc(p.color || '#fff')}">${esc(p.name || 'Bean')}</i>`).join('') : '';
    $('introSkip').textContent = TOUCH ? 'Tap to skip' : 'Press any key to skip';
    this.card = $('introCard'); this.card.classList.remove('show');
    // skipping: any key, click or tap
    this.onKey = (e) => { if (!e.repeat && this.t > 0.3) this.skipReq = true; };
    window.addEventListener('keydown', this.onKey); window.addEventListener('pointerdown', this.onKey);
    g.stage.cineCam = this.cc; this.place();
    g.sfx('ultriser', g.local.x, g.local.z, 0.45);
  }
  // where the camera is now
  place() {
    const s = this.shots.find(s => this.t < s.t1) || this.shots[this.shots.length - 1];
    const k = clamp((this.t - s.t0) / (s.t1 - s.t0), 0, 1);
    this.cc.fov = s.f(k, this.cc.pos, this.cc.look) || 46;
  }
  update(rdt) {
    if (!this.active) return;
    if (this.skipReq) return this.finish(true);
    const g = this.g, t0 = this.t; this.t += rdt; const t = this.t;
    const at = (x) => t0 < x && t >= x;
    // the title
    if (at(0.2)) this.card.classList.add('show');
    if (at(this.tDrop - 0.5)) this.card.classList.remove('show');
    if (!this.inf && at(0.55)) g.sfx('roar', g.local.x, g.local.z, 0.3);
    if (!this.inf && at(1.7)) g.sfx('whoosh', g.local.x, g.local.z, 0.8);
    if (at(this.tDrop - 0.15)) g.sfx('gust', g.local.x, g.local.z, 0.5);
    // the party drops in
    for (const d of this.drops) {
      const b = d.who.bean, x = d.who.x, z = d.who.z;
      if (!d.beam && t >= d.t - 0.16) { d.beam = true; g.fx.pillar({ x, z, r: 0.55, h: 16, dur: 0.62, col: d.col, rim: '#ffffff', a: 1.2 }); g.fx.ring({ x, z, r0: 1.6, r1: 0.4, dur: 0.3, cols: ['#ffffff', d.col, d.col] }); g.sfx('whoosh', x, z, 0.5); }
      if (t < d.t) { b.root.visible = false; continue; }
      b.root.visible = true;
      const k = clamp((t - d.t) / FALL, 0, 1);
      if (k < 1) { b.root.position.y = DROP_H * (1 - k * k); b.root.scale.set(0.92, 1.14, 0.92); continue; }
      if (!d.landed) {
        d.landed = true; b.root.position.y = 0; b.root.scale.setScalar(1); b.bounce(-1.5);
        g.fx.burst('dust', x, 0, z, { n: 12, scale: 1.2 }); g.fx.ring({ x, z, r0: 0.4, r1: 2.6, dur: 0.4, cols: ['#ffffff', d.col, d.col] }); g.fx.burst('magic', x, 0.6, z, { n: 10, cols: ['#ffffff', d.col, d.col] });
        g.fx.light({ x, z, col: d.col, i: 5, d: 7, dur: 0.35 }); g.sfx('land', x, z, 0.9); g.sfx('thump', x, z, 0.5); g.stage.shake(0.22);
        setTimeout(() => { if (this.g.app.game === this.g && b.root) b.play('cheer', { dur: 0.9 }); }, 150);
      }
    }
    if (t >= this.dur) return this.finish(false);
    this.place();
  }
  // keep what the camera looks at clear of rock
  cut(CUT) { if (!this.active) return; CUT.p.value.copy(this.cc.look); CUT.q.value.copy(this.cc.look); CUT.r.value = 2.2; CUT.k.value = 0.1; }
  finish(skipped) {
    if (!this.active) return; this.active = false;
    const g = this.g;
    for (const d of this.drops) { const b = d.who.bean; b.root.visible = true; b.root.scale.setScalar(1); if (!d.landed) { b.root.position.y = 0; if (skipped) g.fx.burst('dust', d.who.x, 0, d.who.z, { n: 6 }); } }
    this.cleanup();
    if (g.stage.cineCam === this.cc) g.stage.cineCam = null;
    if (skipped) g.flashK = Math.max(g.flashK, 0.35);
    if (g.cfg.mode === 'infinity') g.ui.announce('GO!', 'Survive as long as you can', 'big');
    else if (g.cfg.mode === 'rush') g.ui.announce('GO!', 'The first boss is coming…', 'big');
    else if (g.cfg.mode === 'final') g.ui.announce('GO!', 'Professor Pod has gifts for you…', 'big');
    else g.ui.announce('GO!', 'Walk into the first ' + (g.roomWord || 'room'), 'big');
    g.sfx('chime', g.local.x, g.local.z, 0.6);
  }
  cleanup() {
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('pointerdown', this.onKey);
    document.body.classList.remove('intro'); if (!this.g.cine.active) document.body.classList.remove('cine');
    if (this.card) this.card.classList.remove('show');
  }
  dispose() { if (this.active) { this.active = false; this.cleanup(); if (this.g.stage.cineCam === this.cc) this.g.stage.cineCam = null; } }
}

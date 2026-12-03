// The villagers. Every one is a bean with a job, a daily routine (work, lunch, a walk, an evening on a
// bench, bed), little reactions (waving at you, laughing when you jump, jumping at thunder, umbrellas
// in the rain, dancing at the party) and a speech bubble when they have something to say.
import { THREE, clamp, damp, dampAngle, rand, pick, canvasTex, fxLayer } from './engine.js';
import { Bean } from './bean.js';
import { NPCS } from './data.js';
import { SPOTS, STALLS, ANCIENT } from './world.js';
// where Old Pinto stands at each of his three counters
export const PINTO_AT = { buy: SPOTS.crate, sell: SPOTS.sellBack, clothes: SPOTS.clothesBack };

// Bean City walking network (the main street, the square and the paths to the homes)
const NODES = { A: [39, -10.5], B: [52, -10.5], C: [62, -10.5], D: [78, -10.5], E: [89, -10.5], F: [99, -10.5], G: [62, -6.5], H: [78, -6.5], I: [70, 4], J: [52, -3], K: [89, -3], L: [58, 3], M: [82, 3] };
const EDGES = 'AB BC CD DE EF CG DH GH GL HM LI MI BJ JL EK KM'.split(' ');
const ADJ = {}; for (const e of EDGES) { (ADJ[e[0]] = ADJ[e[0]] || []).push(e[1]); (ADJ[e[1]] = ADJ[e[1]] || []).push(e[0]); }
function nearestNode(x, z) { let b = 'A', bd = 1e9; for (const [k, [nx, nz]] of Object.entries(NODES)) { const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; b = k; } } return b; }
function route(x0, z0, x1, z1) {
  if (Math.hypot(x1 - x0, z1 - z0) < 7) return [[x1, z1]];
  const a = nearestNode(x0, z0), b = nearestNode(x1, z1), prev = { [a]: null }, q = [a];
  while (q.length) { const n = q.shift(); if (n === b) break; for (const m of ADJ[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); } }
  const path = []; for (let n = b; n; n = prev[n]) path.unshift(NODES[n]);
  return [...path, [x1, z1]];
}

const SCHEDULES = {
  flint: [[0, 'anvil', 'work']]
};
// the beans who live in Bean City
const EXTRAS = [
  { name: 'Lil Lentil', variety: 'lima', c1: '#e8a04a', look: { hat: 'cap' }, lines: ['Have you seen my kite? It was bean-shaped.', 'I\'m gonna be a farmer like you one day!', 'Old Pinto sells hats now! He is *everywhere*.'] },
  { name: 'Garbanzo Gary', variety: 'chickpea', look: { glasses: 'round', scarf: 'striped' }, lines: ['Nice weather for beans, huh?', 'I counted 1,000 beans today. Then I lost count.', 'Flint made me a pickaxe. I use it to stir soup.'] },
  { name: 'Pea-Nut', variety: 'edamame', look: { hat: 'party' }, lines: ['Party at the fountain? Any day now!', 'I\'m not a pea. I\'m a BEAN.', 'The mine is spooky. And *sparkly*.'] },
  { name: 'Edda Mame', variety: 'mung', look: { hat: 'flower', boots: 'rain' }, lines: ['My garden is tiny but my dreams are huge.', 'Did you know beans can dance? I can!', 'Welcome to Bean City, neighbour!'] },
  { name: 'Baked Ben', variety: 'kidney', look: { hat: 'beanie' }, lines: ['I\'m toasty. Literally.', 'The café makes the best bean-ccino.', 'I found a diamond once. It was a sugar cube.'] },
  { name: 'Coco', variety: 'cocoa', look: { glasses: 'sun', backpack: 'leaf' }, lines: ['Chillin\'.', 'The fountain is the best spot in town.', 'Nice outfit! Bean Style?'] },
  { name: 'Navy', variety: 'navy', look: { hat: 'explorer', backpack: 'leaf', boots: 'cowboy' }, lines: ['The deeper you dig in the mine, the rarer the rocks!', 'I mapped the whole city. It took 5 minutes.'] },
  { name: 'Mayor Mungo', variety: 'mung', look: { hat: 'top', scarf: 'bowtie', glasses: 'monocle' }, lines: ['Welcome to *Bean City*, the finest city in all of Beanland!', 'I voted for myself. Twice.', 'The city hall clock is always right. Twice a day.'] }
];
const STALL_LINES = ['Rare seeds! Rarest in all of Beanland!', 'You found me! Want to see my seeds?', 'The wild is beautiful today.'];

// ---- speech bubbles and name tags (sprites) ----
function bubbleTex(text, color = '#ffffff') {
  return canvasTex(96, 96, (g) => {
    g.fillStyle = color; g.strokeStyle = '#1b2233'; g.lineWidth = 6;
    g.beginPath(); g.roundRect(8, 8, 80, 60, 14); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(38, 66); g.lineTo(48, 84); g.lineTo(58, 66); g.closePath(); g.fill(); g.stroke();
    g.fillRect(36, 60, 24, 8);
    g.fillStyle = '#1b2233'; g.font = '44px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 48, 40);
  });
}
const BUBBLES = { chat: bubbleTex('···'), quest: bubbleTex('!', '#ffe14d'), give: bubbleTex('?', '#8ef0a0'), shop: bubbleTex('$', '#ffffff'), zzz: bubbleTex('z', '#cfe0ff') };
function nameTex(text) {
  return canvasTex(256, 56, (g, w, h) => {
    g.font = '32px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = '#1b2233'; g.strokeText(text, w / 2, h / 2 + 2); g.fillStyle = '#ffffff'; g.fillText(text, w / 2, h / 2 + 2);
  });
}

class Villager {
  constructor(id, def, scene) {
    this.id = id; this.def = def; this.name = def.name;
    this.bean = new Bean({ variety: def.variety, look: def.look || {}, mustache: def.mustache, coat: def.coat, sleepy: def.sleepy, c1: def.c1, scale: def.scale || 1.2 });
    scene.add(this.bean.root);
    this.pos = new THREE.Vector3(); this.yaw = 0; this.path = []; this.mode = 'idle'; this.spot = null; this.act = 'idle';
    this.waveCD = rand(0, 5); this.wanderT = 0; this.talking = false; this.hidden = false; this.speed = 2.2; this.cur = 0;
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: BUBBLES.chat, depthTest: false, transparent: true })); this.bubble.scale.set(0.9, 0.9, 1); this.bubble.renderOrder = 20; fxLayer(this.bubble); this.bubble.visible = false;
    scene.add(this.bubble);
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex(def.name), depthTest: false, transparent: true })); this.tag.scale.set(2.6, 0.57, 1); this.tag.renderOrder = 19; fxLayer(this.tag); this.tag.visible = false;
    scene.add(this.tag);
    this.reaction = 0;
  }
  place(x, z, y = 0) { this.pos.set(x, y, z); this.path = []; }
  goTo(x, z, act, smart = true) {
    const same = this.goal && Math.abs(this.goal[0] - x) < 0.01 && Math.abs(this.goal[1] - z) < 0.01;
    this.act = act;
    if (same) return;
    this.goal = [x, z]; this.path = smart ? route(this.pos.x, this.pos.z, x, z) : [[x, z]];
    if (this.bean.act && this.bean.act.loop) this.bean.stop();
  }
  setVisible(v) { this.hidden = !v; this.bean.root.visible = v; if (!v) { this.bubble.visible = false; this.tag.visible = false; } }
}

export class NPCs {
  constructor(scene, world, S, fx) {
    this.scene = scene; this.world = world; this.S = S; this.fx = fx; this.list = []; this.by = {};
    // Old Pinto runs the BUY and SELL stands and the clothes shop; Flint is the blacksmith; beans live in the city
    this.add('pinto', NPCS.pinto);
    this.add('flint', NPCS.flint);
    EXTRAS.forEach((e, i) => this.add('extra' + i, { ...e, extra: true }));
    this.t = 0; this.party = false;
  }
  add(id, def) { const v = new Villager(id, def, this.scene); this.list.push(v); this.by[id] = v; return v; }
  get(id) { return this.by[id]; }

  // put everyone where they would be at this hour (on load / after sleeping)
  settle(hours) {
    for (const v of this.list) {
      if (v.def.stall || v.id === 'ancient') continue;
      const t = this.target(v, hours);
      v.place(t.x, t.z, this.world.groundY(t.x, t.z)); v.act = t.act; v.goal = [t.x, t.z]; v.setVisible(t.act !== 'inside');
    }
  }
  target(v, h) {
    const S = this.S;
    if (v.id === 'pinto') { const [x, z] = PINTO_AT[this.pintoAt] || SPOTS.crate; return { x, z, act: 'stand' }; }
    if (v.def.extra) {
      const i = +v.id.slice(5);
      if (h < 7 + i * 0.3 || h >= 20.5 + (i % 3) * 0.4) { const D = ['barnDoor', 'storeDoor', 'cafeDoor', 'hutDoor', 'boutiqueDoor', 'labDoor'], d = D[i % D.length]; return { x: SPOTS[d][0], z: SPOTS[d][1], act: 'inside' }; }
      const spots = ['plaza', 'fountain', 'bench1', 'board', 'tables', 'street_w', 'street_e', 'bench2', 'lane', 'lane2', 'park'];
      const slot = Math.floor((h * 1.5 + this.t / 40) + i * 3) % spots.length, sp = SPOTS[spots[slot]];
      return { x: sp[0] + Math.sin(i * 2.3) * 2.2, z: sp[1] + Math.cos(i * 1.7) * 1.6, act: spots[slot].startsWith('bench') ? 'sit' : (slot + i) % 3 === 0 ? 'wander' : 'idle' };
    }
    const sch = SCHEDULES[v.id] || [[0, 'plaza', 'idle']];
    let cur = sch[sch.length - 1];
    for (const e of sch) if (h >= e[0]) cur = e;
    if (h < sch[0][0]) cur = sch[sch.length - 1];
    const [x, z] = SPOTS[cur[1]];
    return { x, z, act: cur[2] };
  }

  // ctx: { hours, night, rain, player:{pos, jumped, bean}, talkTo, quests (bubbles), party, dt }
  update(dt, ctx) {
    this.t += dt;
    const P = ctx.player.pos;
    for (const v of this.list) {
      const B = v.bean, far = Math.hypot(v.pos.x - P.x, v.pos.z - P.z);
      // teleporting: a quick spin, a puff of grey smoke, gone... and the same in reverse over there
      if (v.tp) {
        const T = v.tp; T.t += dt; const R = B.root;
        if (T.t < 0.5) { R.rotation.y += dt * 30 * (0.4 + T.t); const k = 1 - Math.max(0, T.t - 0.3) / 0.2 * 0.6; R.scale.setScalar(1.2 * k); if (!T.p1 && T.t > 0.32) { T.p1 = 1; this.fx.burst('poof', v.pos.x, v.pos.y, v.pos.z, 16); this.sfx && this.sfx.poof(); } }
        else if (!T.moved) { T.moved = 1; R.visible = false; v.pos.set(T.x, this.world.groundY(T.x, T.z), T.z); v.goal = [T.x, T.z]; v.path = []; }
        if (T.t > 0.62 && !T.p2) { T.p2 = 1; this.fx.burst('poof', T.x, v.pos.y, T.z, 16); this.sfx && this.sfx.poof(); }
        if (T.t > 0.72) { R.visible = true; const u = Math.min(1, (T.t - 0.72) / 0.45); R.scale.setScalar(1.2 * (0.4 + 0.6 * u + Math.sin(u * Math.PI) * 0.15)); R.position.copy(v.pos); R.rotation.y = (1 - u) * 12; }
        if (T.t > 1.2) { v.tp = null; R.scale.setScalar(1.2); v.yaw = 0; const cb = T.onDone; if (cb) cb(); }
        if (R.visible) B.update(dt, { speed: 0, grounded: true });
        v.bubble.visible = false; v.tag.visible = false;
        continue;
      }
      if (v.sleepwalk && !v.talking) { v.bubble.visible = far < 6; v.bubble.material.map = BUBBLES.zzz; v.bubble.position.set(v.pos.x, v.pos.y + 2.4, v.pos.z); v.tag.visible = false; continue; }
      // decide where to be (stalls and the Ancient Bean stay put)
      if (!v.def.stall && v.id !== 'ancient' && !v.talking) {
        let t = this.target(v, ctx.hours);
        if (ctx.party && v.id !== 'snoozy' && !(v.id === 'pinto' && !this.S.unlocked.village)) { const a = (v.id.length * 1.7 + this.list.indexOf(v)) % 6.28; t = { x: SPOTS.dance[0] + Math.cos(a) * 4, z: SPOTS.dance[1] + Math.sin(a) * 2.6, act: 'dance' }; }
        if (t.act === 'wander') {
          v.wanderT -= dt;
          if (v.wanderT <= 0 && !v.path.length) { v.wanderT = rand(3, 7); v.goTo(t.x + rand(-5, 5), t.z + rand(-3, 3), 'wander', false); }
          else if (!v.goal || Math.hypot(v.goal[0] - t.x, v.goal[1] - t.z) > 9) v.goTo(t.x, t.z, 'wander');
        } else v.goTo(t.x, t.z, t.act);
      }
      // walk the path
      let speed = 0;
      if (v.path.length && !v.talking) {
        if (v.hidden) { v.setVisible(true); this.fx.burst('dust', v.pos.x, v.pos.y, v.pos.z, 4); }
        const [tx, tz] = v.path[0], dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz);
        const sp = v.speed * (ctx.rain && !v.def.extra ? 1.25 : 1);
        if (d < 0.15) v.path.shift();
        else { const st = Math.min(d, sp * dt); v.pos.x += dx / d * st; v.pos.z += dz / d * st; speed = sp; v.yaw = dampAngle(v.yaw, Math.atan2(dx, dz), 8, dt); }
        if (B.act && B.act.loop) B.stop();
      } else if (!v.talking) {
        // arrived: do the activity
        const want = { work: 'work', sit: 'sit', sleep: 'sleep', read: 'read', dance: 'dance' }[v.act] || null;
        if (v.act === 'inside') { if (!v.hidden) { v.setVisible(false); this.fx.burst('dust', v.pos.x, v.pos.y, v.pos.z, 4); } }
        else if (want && (!B.act || B.act.name !== want)) B.play(want, { loop: true });
        else if (!want && B.act && B.act.loop) B.stop();
        if (v.act === 'work' || v.act === 'read') v.yaw = dampAngle(v.yaw, v.act === 'read' ? Math.PI : 0, 3, dt);
        if (v.act === 'sit' || v.act === 'stand') v.yaw = dampAngle(v.yaw, 0, 3, dt);
      }
      if (v.hidden) continue;
      v.pos.y = damp(v.pos.y, this.world.groundY(v.pos.x, v.pos.z), 12, dt);
      // reactions to the player
      v.waveCD -= dt;
      const sleeping = v.act === 'sleep' || (ctx.night && v.def.stall && ctx.hours > 22);
      if (!v.talking && !v.path.length && far < 5 && !sleeping) {
        if (!['sit', 'dance'].includes(v.act)) v.yaw = dampAngle(v.yaw, Math.atan2(P.x - v.pos.x, P.z - v.pos.z), 4, dt);
        if (v.waveCD < 0 && !B.busy && v.act !== 'dance') { v.waveCD = rand(25, 45); B.stop(); B.play('wave'); }
        if (ctx.player.jumped && !B.busy && Math.random() < 0.5) { B.stop(); B.play('laugh'); }
      }
      if (ctx.bolt && far < 30 && !sleeping && !B.busy) { B.stop(); B.play('surprised'); }
      if (v.talking) { v.yaw = dampAngle(v.yaw, Math.atan2(P.x - v.pos.x, P.z - v.pos.z), 8, dt); if (!B.act || B.act.name !== 'talk') { B.stop(); B.play('talk', { loop: true }); } }
      // umbrellas in the rain, snores at night
      B.setHold(ctx.rain && !sleeping && v.act !== 'dance' && v.act !== 'work' ? 'umbrella' : v.def.hold || '');
      if (sleeping && Math.random() < dt * 0.5) this.fx.burst('z', v.pos.x, v.pos.y + 1.6 * (v.def.scale || 1.2), v.pos.z, 1);
      if (v.act === 'dance' && Math.random() < dt * 1.2) this.fx.burst('note', v.pos.x, v.pos.y + 1.8, v.pos.z, 1);
      B.root.position.copy(v.pos); B.root.rotation.set(0, v.yaw, 0);
      if (v.id === 'snoozy' && v.act === 'sleep' && !v.path.length && !v.talking) { B.root.position.set(SPOTS.hammock[0] + 0.8, v.pos.y + 1.0, SPOTS.hammock[1]); B.root.rotation.set(0, 0, Math.PI / 2 - 0.08); }
      if (far < 45) B.update(dt, { speed, grounded: true, talk: v.talking && ctx.speaking, night: ctx.night });
      // bubbles: ! = a quest to offer, ? = waiting for something you have, ··· = chat when near
      const h = (v.def.scale || 1.2) * 1.45 + 0.65;
      const mark = ctx.marks[v.id];
      const show = !v.talking && !sleeping && (mark || far < 6);
      v.bubble.visible = !!show;
      if (show) { v.bubble.material.map = BUBBLES[mark || (v.def.shop || v.def.stall ? 'shop' : 'chat')]; v.bubble.position.set(v.pos.x, v.pos.y + h + Math.sin(this.t * 3 + v.pos.x) * 0.08, v.pos.z); }
      v.tag.visible = far < 7 && !v.talking;
      if (v.tag.visible) v.tag.position.set(v.pos.x, v.pos.y + h - 0.55 + (show ? 0 : 0.4), v.pos.z);
    }
  }
  teleport(v, x, z, onDone) { if (v.tp) return; v.talking = false; v.bean.stop(); v.tp = { t: 0, x, z, onDone }; }
  // the closest villager that can talk, within r metres
  nearest(x, z, r = 2.4) {
    let best = null, bd = r;
    for (const v of this.list) { if (v.hidden) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z) - (v.def.scale > 2 ? 2 : 0); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  // keep the player from walking through villagers
  push(p) {
    for (const v of this.list) {
      if (v.hidden) continue;
      const r = v.def.scale > 2 ? 1.6 : 0.75, dx = p.x - v.pos.x, dz = p.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < r && d > 1e-4) { p.x = v.pos.x + dx / d * r; p.z = v.pos.z + dz / d * r; }
    }
  }
  line(v) { return pick(v.def.lines || ['Hello!']); }
}

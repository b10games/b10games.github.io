// Mungo's shop: a merchant bean who turns up halfway between two boss waves (after the upgrade pick of waves 5, 15, 25 ...).
// The run waits while you spend your coins on things for this run. SKIP, on the right side of the screen, ends it at once
// (in a party when everybody has pressed it); it also closes by itself when the time runs out.
import { THREE, rand, T, G, fxLayer } from './engine.js';
import { Bean } from './bean.js';
import { icon } from './icons.js';
import { $, esc } from './ui.js';
import { UPGRADES, UPG, RARS, level, applyMods } from './upgrades.js';
import { BASE_HP } from './player.js';
import { MAPK } from './sim.js';

export const SHOP_T = 45;                          // seconds the shop stays open
export const shopAfter = w => w % 10 === 5;        // the waves after which Mungo comes
export const OFFER = 5;                            // how many wares he brings
const fixMax = (p, heal) => { const old = p.maxHp; p.maxHp = Math.max(1, Math.round((BASE_HP + p.mods.hp) * (p.mods.hpK || 1))); p.hp = Math.min(p.maxHp, p.hp + Math.max(0, p.maxHp - old) + heal); };
// what Mungo sells: base + perW coins per wave, more in the richer dungeons. host: what the leader also needs to know
// (it checks everybody's hits against their real damage, and their ultimate charge)
export const WARES = {
  soup:    { name: 'Bean Soup', icon: ['drop', 'water'], desc: 'Heal 60% of your max HP right now.', base: 40, perW: 4, can: p => p.alive && p.hp < p.maxHp, no: 'Full health', use: p => p.heal(0.6) },
  heart:   { name: 'Big Heart', icon: ['heart', 'holy'], desc: '+40 max HP for the rest of this run, and heal 40 HP.', base: 90, perW: 9, use: p => { p.mods.hp += 40; fixMax(p, 40); } },
  stone:   { name: 'Whetstone', icon: ['plus', 'fire'], desc: '+12% damage on everything for the rest of this run.', base: 130, perW: 13, use: p => { p.mods.dmg *= 1.12; }, host: m => { m.dmg *= 1.12; } },
  glass:   { name: 'Hourglass', icon: ['clock', 'shock'], desc: 'E, R and T recharge 12% faster for the rest of this run.', base: 110, perW: 11, use: p => { p.mods.cd *= 0.88; } },
  boots:   { name: 'Speedy Boots', icon: ['boots', 'wind'], desc: 'You walk 10% faster for the rest of this run.', base: 70, perW: 7, use: p => { p.mods.spd *= 1.1; } },
  life:    { name: 'Extra Life', icon: ['star', 'holy'], desc: 'The next time you fall, you get back up at once with 60% HP.', base: 240, perW: 24, use: p => { p.mods.lives = (p.mods.lives | 0) + 1; } },
  battery: { name: 'Ult Battery', icon: ['battery', 'holy'], desc: 'Your V ultimate is fully charged right now.', base: 80, perW: 8, can: p => p.alive && p.ult < 1, no: 'Already full', use: p => { p.ult = 1; }, host: (m, g, pid) => { g.ultCharge[pid] = 1; } },
  scroll:  { name: 'Mystery Scroll', icon: ['burst', 'void'], desc: 'A random upgrade card: Rare or better. Read it and find out!', base: 200, perW: 20 }
};
// a Mystery Scroll's card: Rare most of the time, now and then Epic, rarely Legendary or Mythic
const SCROLL_W = [0, 60, 28, 10, 2];
function scrollCard(p) {
  const m = p.mods, pool = UPGRADES.filter(u => u.rar >= 1 && level(m, u.id) < u.max && (!u.need || u.need(p)));
  let x = Math.random() * pool.reduce((s, u) => s + SCROLL_W[u.rar], 0);
  for (const u of pool) { x -= SCROLL_W[u.rar]; if (x <= 0) return u; }
  return pool[pool.length - 1] || null;
}
export function pickOffer() { return Object.keys(WARES).sort(() => Math.random() - 0.5).slice(0, OFFER); }

export class Merchant {
  constructor(g) { this.g = g; this.on = false; this.t = 0; this.T = 0; this.ids = []; this.bought = new Map(); this.skipped = false; this.who = new Set(); this.n = 1; this.stall = null; this.wave = 0; }
  get party() { return this.g.cfg.party && this.g.cfg.party.length > 1; }
  price(id) { const W = WARES[id], k = Math.sqrt(MAPK[this.g.cfg.map] || 1); return Math.max(5, Math.round((W.base + W.perW * this.wave) * k / 5) * 5); }
  // the leader opened the shop (d: wave, the wares, how long, where Mungo stands)
  open(d) {
    const g = this.g; this.on = true; this.wave = (d.pw ?? d.wave) | 0; this.T = +d.T || SHOP_T; this.t = 0; this.bought.clear(); this.skipped = false; this.who = new Set(); this.n = g.sim ? g.sim.P.size : (g.remotes.size + (g.spec ? 0 : 1));
    this.ids = (Array.isArray(d.ids) ? d.ids : []).filter(id => WARES[id]).slice(0, 6);
    g.state = 'shop'; g.input.reset(); g.ui.hideUpgrades();
    this.makeStall(isFinite(+d.x) ? +d.x : g.local.x, isFinite(+d.z) ? +d.z : g.local.z);
    g.sfx('upgrade'); g.audio.ui('loot', 2);
    if (g.spec) { g.ui.toast("Your party is shopping at Mungo's"); return; }
    $('mWave').textContent = g.cfg.mode === 'rush' ? `BOSS ${d.wave | 0} OF 10 DEFEATED` : 'WAVE ' + this.wave + ' CLEARED';
    $('mSkip').onclick = () => this.skip();
    clearTimeout(g.ui.annT); $('announce').className = ''; document.body.classList.add('shopping');
    if (this.stall) { const p = this.stall.g.position, L = g.local; if (L.alive) L.face(Math.atan2(p.x - L.x, p.z - L.z)); }
    this.render(true); this.renderSkip();
    $('merchant').classList.remove('hidden', 'out'); $('mSkip').classList.remove('hidden', 'done');
  }
  render(first) {
    const g = this.g, P = g.local, coins = g.app.save.coins;
    $('mCoins').textContent = coins.toLocaleString();
    const box = $('mCards'); box.innerHTML = '';
    this.ids.forEach((id, i) => {
      const W = WARES[id], pr = this.price(id), got = this.bought.get(id), can = !W.can || W.can(P), poor = coins < pr, b = document.createElement('button');
      b.className = 'ware' + (first ? '' : ' in') + (got ? ' bought' : '') + (!got && (poor || !can) ? ' poor' : '');
      if (first) b.style.animationDelay = (i * 0.07) + 's';
      if (got && got.u) {      // the Mystery Scroll's upgrade
        const u = got.u; b.classList.add('r' + u.rar);
        b.innerHTML = `<img src="${icon(u.icon[0], u.icon[1], 128)}" alt=""><span class="wr">${RARS[u.rar].name} upgrade</span><b>${esc(u.name)}</b><p>${esc(u.desc)}</p><span class="price got">FROM THE SCROLL!</span>`;
      } else b.innerHTML = `<img src="${icon(W.icon[0], W.icon[1], 128)}" alt=""><b>${esc(W.name)}</b><p>${esc(W.desc)}</p>` +
        (got ? '<span class="price got">BOUGHT ✓</span>' : !can ? `<span class="price no">${esc(W.no || 'Not now')}</span>` : `<span class="price${poor ? ' no' : ''}"><em class="coin"></em>${pr.toLocaleString()}</span>`);
      b.addEventListener('click', () => this.buy(id, b));
      box.appendChild(b);
    });
  }
  buy(id, el) {
    const g = this.g, P = g.local, s = g.app.save, W = WARES[id], pr = this.price(id);
    if (!this.on || this.bought.has(id) || !W) return;
    if ((W.can && !W.can(P)) || s.coins < pr) { g.audio.ui('deny'); if (el) { el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); } return; }
    let u = null;
    if (id === 'scroll') { u = scrollCard(P); if (!u) { g.audio.ui('deny'); return; } applyMods(P.mods, u.id, P); }
    else W.use(P);
    s.d.coins -= pr; s.write(); this.bought.set(id, { u });
    if (!g.host) g.net.send({ t: 'bought', id, u: u ? u.id : 0 });
    g.audio.ui('buy'); if (u) setTimeout(() => g.audio.ui('loot', u.rar), 200);
    const fx = g.fx; fx.burst('coins', P.x, 1.4, P.z, { n: 14 }); fx.burst('magic', P.x, 1, P.z, { cols: ['#ffffff', '#ffd23f', '#ff9a2a'], n: 12 });
    P.bean.play('cheer', { dur: 0.8 }); P.bean.say('happy', 1.2);
    if (this.mungo) { this.mungo.play('cheer', { dur: 0.8 }); this.mungo.say('happy', 1.4); }
    this.render();
  }
  // SKIP: solo it closes the shop; in a party it closes when everybody has pressed it
  skip() {
    if (!this.on || this.skipped) return;
    const g = this.g; this.skipped = true; g.audio.ui('click');
    if (g.host) g.markSkip(g.me); else { g.net.send({ t: 'skip' }); this.who.add(g.me); }
    this.renderSkip();
  }
  skips(d) { this.who = new Set(Array.isArray(d.ids) ? d.ids : []); this.n = d.n | 0 || this.n; if (this.who.has(this.g.me)) this.skipped = true; this.renderSkip(); }
  renderSkip() {
    const g = this.g, b = $('mSkip'); b.classList.toggle('done', this.skipped);
    $('mSkipL').textContent = this.skipped ? 'WAITING' : 'SKIP';
    const list = [{ id: g.me, name: 'You', color: g.local.color || g.app.me.color }, ...[...g.remotes.values()].map(r => ({ id: r.id, name: r.name, color: r.color }))];
    $('mSkipN').innerHTML = this.party ? `<span>${this.who.size}/${Math.max(this.n, list.length)} ready</span><i>${list.map(p => `<u class="${this.who.has(p.id) ? 'on' : ''}" style="--c:${p.color}" title="${esc(p.name)}"></u>`).join('')}</i>` : '';
  }
  update(rdt) {
    if (!this.on) return;
    this.t += rdt;
    const left = Math.max(0, Math.ceil(this.T - this.t)), el = $('mSkipT');
    if (el && el.textContent !== left + 's') el.textContent = left + 's';
    const ring = $('mSkipRing'); if (ring) ring.style.strokeDashoffset = String(Math.min(1, this.t / this.T) * 176);
    if (this.stall) {
      const st = this.stall; st.k = Math.min(1, st.k + rdt * 3.2); const e = 1 - Math.pow(1 - st.k, 3);
      st.g.scale.setScalar(0.2 + 0.8 * e + Math.sin(st.k * Math.PI) * 0.08);
      st.coin.rotation.y += rdt * 2.4; st.coin.position.y = 2.75 + Math.sin(this.t * 2.2) * 0.08;
      if (this.mungo) { this.mungo.update(rdt, { speed: 0, grounded: true }); if (Math.random() < rdt * 0.35 && !this.mungo.acting) this.mungo.play('twirl', { dur: 0.7 }); }
    }
  }
  close() {
    if (!this.on) return; this.on = false;
    $('merchant').classList.add('out'); $('mSkip').classList.add('hidden'); document.body.classList.remove('shopping');
    setTimeout(() => { if (!this.on) $('merchant').classList.add('hidden'); }, 320);
    this.dropStall();
  }
  // the leader keeps everybody's damage and ultimate in check: it learns what they bought
  hostApply(pid, id, u) {
    const W = WARES[id]; if (!W) return; const m = this.g.modsOf(pid);
    if (id === 'scroll') { if (UPG[u]) applyMods(m, u); } else if (W.host) W.host(m, this.g, pid);
  }
  // ---------- Mungo and his stall ----------
  makeStall(x, z) {
    this.dropStall();
    const g = this.g, root = new THREE.Group(), inner = new THREE.Group(); root.position.set(x, 0, z); root.add(inner);
    const wood = T('#8a5a2a'), dark = T('#5e3a1c'), red = T('#e8523a'), cream = T('#fff3df');
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.86, 0.9), wood); table.position.y = 0.43; table.castShadow = true; inner.add(table);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 1.06), dark); top.position.y = 0.9; top.castShadow = true; inner.add(top);
    for (const sx of [-1.12, 1.12]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 8), dark); post.position.set(sx, 1.15, -0.38); post.castShadow = true; inner.add(post); }
    for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.06, 1.25), i % 2 ? cream : red); st.position.set(-1.07 + i * 0.43, 2.28, 0.05); st.rotation.x = 0.32; st.castShadow = true; inner.add(st); }
    const goods = [['#ff4a5a', -0.8], ['#62dcff', -0.45], ['#7dff4a', -0.1], ['#ffd23f', 0.3], ['#c86bff', 0.72]];
    for (const [c, gx] of goods) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), G(c)); b.position.set(gx, 1.08, 0.2); fxLayer(b); inner.add(b); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.12, 8), cream); neck.position.set(gx, 1.24, 0.2); inner.add(neck); }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24), G('#ffd23f')); coin.rotation.x = Math.PI / 2; coin.position.y = 2.75; fxLayer(coin); inner.add(coin);
    const bean = new Bean({ color: '#c9973a' }); bean.root.position.set(1.85, 0, 0.35); bean.root.rotation.y = -0.35; inner.add(bean.root);
    bean.say('happy', 2); bean.play('cheer', { dur: 0.9 });
    // face the camera side of the room
    root.rotation.y = 0;
    inner.scale.setScalar(1); root.scale.setScalar(0.2);
    g.stage.scene.add(root);
    this.stall = { g: root, coin, k: 0 }; this.mungo = bean;
    const fx = g.fx; fx.burst('magic', x, 1, z, { cols: ['#ffffff', '#ffd23f', '#ff9a2a'], n: 26 }); fx.burst('dust', x, 0.2, z, { n: 12, col: '#c9a26a' }); fx.ring({ x, z, r0: 0.4, r1: 3, dur: 0.5, cols: ['#ffffff', '#ffd23f', '#ff9a2a'] });
  }
  dropStall() {
    if (!this.stall) return; const { g: root } = this.stall, p = root.position, fx = this.g.fx;
    fx.burst('magic', p.x, 1, p.z, { cols: ['#ffffff', '#ffd23f'], n: 18 }); fx.burst('dust', p.x, 0.2, p.z, { n: 10, col: '#c9a26a' });
    root.removeFromParent(); root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    this.stall = null; this.mungo = null;
  }
  dispose() { this.on = false; this.dropStall(); $('merchant').classList.add('hidden'); $('mSkip').classList.add('hidden'); document.body.classList.remove('shopping'); }
}

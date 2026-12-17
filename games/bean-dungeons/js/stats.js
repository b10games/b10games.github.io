// Your bean's page: its level (XP from runs), the wardrobe rewards for levels, and everything you have done so far.
// Opened from the level badge at the top of the lobby.
import { $, esc } from './ui.js';
import { levelOf, levelCoins, MAX_LEVEL } from './save.js';
import { LEVEL_REWARDS, KIND_NAME, cosThumb } from './cosmetics.js';
import { WEAPONS } from './weapons.js';
import { MAPS, MAP_ORDER } from './maps.js';
import { DIFF } from './sim.js';

const time = s => { s = Math.max(0, s | 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : m ? `${m}m` : `${s}s`; };
const num = n => (n | 0).toLocaleString();

export class StatsPage {
  constructor(app) {
    this.app = app;
    $('lLvl').addEventListener('click', () => { app.audio.ui('click'); this.open(); });
    $('statsPanel').querySelector('.x').addEventListener('click', () => { app.audio.ui('back'); $('statsPanel').classList.add('hidden'); });
  }
  open() { for (const id of ['mapPanel', 'partyPanel']) $(id).classList.add('hidden'); $('statsPanel').classList.remove('hidden'); this.render(); }
  // the badge in the lobby's top bar: your level and how far you are to the next one
  badge() {
    const L = levelOf(this.app.save.d.xp);
    $('lLvN').textContent = L.lvl; $('lLvF').style.transform = `scaleX(${L.need ? (L.xp / L.need).toFixed(3) : 1})`;
  }
  render() {
    const a = this.app, s = a.save, d = s.d, st = d.stats, L = levelOf(d.xp);
    // level, XP and the next reward
    const next = LEVEL_REWARDS.find(r => r.lvl > L.lvl);
    $('stHead').innerHTML = `<div class="sth-lv"><small>LEVEL</small><b>${L.lvl}</b></div><div class="sth-main"><b class="sth-name" style="color:${esc(a.me.color)}">${esc(a.me.name)}</b>
      <div class="sth-bar"><i style="transform:scaleX(${L.need ? (L.xp / L.need).toFixed(3) : 1})"></i></div>
      <small>${L.need ? `${num(L.xp)} / ${num(L.need)} XP to level ${L.lvl + 1} · <em class="coin"></em> +${num(levelCoins(L.lvl + 1))}` : 'MAX LEVEL! You did it!'}</small>
      <small class="sth-how">XP from runs: every pea, wave, boss, golden pea, secret room, treasure chest and friend you revive. Winning gives a big bonus.</small></div>`;
    // the wardrobe rewards
    $('stRew').innerHTML = LEVEL_REWARDS.map(r => {
      const got = L.lvl >= r.lvl, pic = cosThumb(r.kind, r.it.id, { col: a.me.color, wid: a.me.wid });
      return `<div class="strw${got ? ' got' : ''}${next === r ? ' next' : ''}"><small>LEVEL ${r.lvl}</small>${pic ? `<img src="${pic}" alt="">` : ''}<b>${esc(r.it.name)}</b><span>${got ? 'Unlocked ✓' : esc(KIND_NAME[r.kind] || '')}</span></div>`;
    }).join('') + `<div class="strw coins"><small>EVERY LEVEL</small><em class="coin big"></em><b>Coins</b><span>up to ${num(levelCoins(MAX_LEVEL))}</span></div>`;
    // the numbers
    const fav = Object.entries(d.wruns || {}).sort((x, y) => y[1] - x[1])[0], cleared = Object.keys(d.cleared || {}).filter(k => d.cleared[k]).length;
    const tiles = [
      ['🏃', num(st.runs), 'Runs'], ['🏆', num(st.wins), 'Wins'], ['🫛', num(st.kills), 'Peas defeated'], ['👑', num(st.bosses), 'Bosses defeated'],
      ['🌊', num(st.waves), 'Waves cleared'], ['✨', num(st.golden), 'Golden peas caught'], ['💚', num(st.revives), 'Friends revived'], ['💤', num(st.deaths), 'Times knocked out'],
      ['🪙', num(st.coins), 'Coins collected'], ['🛡️', num(st.armor), 'Armor found'], ['⚡', num(st.ults), 'Ultimates used'], ['🔥', num(st.maxKills), 'Most peas in one run'],
      ['🗝️', num(st.secrets), 'Secret rooms found'], ['🎁', num(st.chests), 'Treasure chests opened'],
      ['⏱️', time(st.time), 'Time in dungeons'], ['🗺️', `${cleared} / ${MAP_ORDER.length * 3}`, 'Dungeons cleared'],
      ['⚔️', fav && WEAPONS[fav[0]] ? esc(WEAPONS[fav[0]].name) : '–', fav ? `Favourite weapon · ${num(fav[1])} runs` : 'Favourite weapon']
    ];
    $('stGrid').innerHTML = tiles.map(([ic, v, l], i) => `<div class="stt${i === tiles.length - 1 ? ' wide' : ''}"><i>${ic}</i><b>${v}</b><small>${l}</small></div>`).join('');
    // every dungeon: the difficulties you beat, the best Infinity wave and the most Boss Rush bosses in one go
    $('stBest').innerHTML = MAP_ORDER.map(id => {
      const M = MAPS[id], b = d.best[id] | 0, r = (d.rush || {})[id] | 0, cl = ['easy', 'medium', 'hard'].map(k => `<i class="${d.cleared[id + '-' + k] ? 'on ' : ''}${k}" title="${DIFF[k].name}">${DIFF[k].name[0]}</i>`).join('');
      return `<div class="stb"><span class="mapdot ${id}"></span><b>${esc(M.name)}</b><span class="stcl">${cl}</span><em title="Infinity: best wave">${b ? '∞ ' + b : '∞ –'}</em><em class="rush" title="Boss Rush: most bosses">${r ? '👑 ' + r : '👑 –'}</em></div>`;
    }).join('');
  }
}

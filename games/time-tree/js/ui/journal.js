// The journal: one big panel with four pages. The world stands still while it is open.
//   Map (M)      the painted map of the age: where Sprig is, the steed, Root Shrines (click a healed one to
//                travel there), Gloom camps, quests, places, region names. Places not yet seen are under
//                old parchment. Scroll to zoom, drag to move, right-click to drop a pin.
//   Quests (J)   the main story and the villagers' jobs, with their steps; pick which one to follow.
//   Bag (I)      the weapon, armour slots, and everything carried, sorted into bags.
//   Steeds (Y)   who carries Sprig, what they can do, and Nimbus's coats (steedspage.js).
//   Settings     graphics, mouse, sound, and the keys.
import { THREE, QUALITY, clamp, TAU } from '../core/engine.js';
import { ICON } from './icons.js';
import { ITEMS, CAT_NAMES } from '../game/items.js';
import { QUESTS, fmt } from '../game/quests.js';
import { NAMES } from '../game/story.js';
import { ZONE_NAMES } from '../game/restore.js';
import { buildMapArt, gloomLayer, fogLayer } from './mapart.js';
import { Armory } from './armory.js';
import { ArmsPage } from './armspage.js';
import { SteedsPage } from './steedspage.js';
import { armPic } from './photo.js';
import { ARMS, ELEMENTS, levelOf } from '../game/arms.js';
import * as AR from '../game/armor.js';
import { slotGlyph } from '../game/gear.js';

const $ = id => document.getElementById(id);
const TABS = [['map', 'Map', 'M'], ['quests', 'Quests', 'J'], ['bag', 'Bag', 'I'], ['arms', 'Weapons', 'T'], ['armor', 'Armor', 'G'], ['steeds', 'Steeds', 'Y'], ['settings', 'Settings', '']];
const KEYTAB = { KeyM: 'map', KeyJ: 'quests', KeyI: 'bag', KeyT: 'arms', KeyG: 'armor', KeyY: 'steeds' };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// little pictures for things in the bag
const G = (body) => `<svg viewBox="0 0 32 32">${body}</svg>`;
export const GLYPH = {
  drop: ICON.drop, seed: ICON.seed, heart: ICON.heart, map: ICON.map, amber: ICON.amber,
  bread: G('<path d="M5 18 C 5 10 27 10 27 18 L 27 22 C 27 25 5 25 5 22 Z" fill="#e8a24a" stroke="#7a4a18" stroke-width="1.6"/><path d="M10 15 L 12 12 M16 14 L 17 11 M22 15 L 21 12" stroke="#fff2c8" stroke-width="1.6" stroke-linecap="round"/>'),
  dust: G('<circle cx="11" cy="20" r="4" fill="#b98bff"/><circle cx="20" cy="14" r="5" fill="#8a5ae0"/><circle cx="22" cy="23" r="3" fill="#d6b8ff"/><path d="M8 9 L 9 6 L 10 9 L 13 10 L 10 11 L 9 14 L 8 11 L 5 10 Z" fill="#fff"/>'),
  hide: G('<path d="M7 8 C 12 5 20 5 25 8 L 26 22 C 22 27 10 27 6 22 Z" fill="#c9a06a" stroke="#6a4a26" stroke-width="1.6"/><path d="M11 12 L 13 15 M17 11 L 18 15 M22 13 L 21 17 M14 19 L 16 22" stroke="#6a4a26" stroke-width="1.6" stroke-linecap="round"/>'),
  glass: G('<path d="M16 4 L 26 12 L 22 27 L 10 27 L 6 12 Z" fill="#e3a6ff" stroke="#7a3aa8" stroke-width="1.6"/><path d="M16 4 L 16 27 M6 12 L 26 12" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>'),
  shroom: G('<path d="M5 16 C 5 6 27 6 27 16 Z" fill="#8ff0ff" stroke="#2a7a8a" stroke-width="1.6"/><rect x="13" y="16" width="6" height="11" rx="3" fill="#f0f6e8" stroke="#2a7a8a" stroke-width="1.6"/><circle cx="12" cy="11" r="1.6" fill="#fff"/><circle cx="19" cy="10" r="1.3" fill="#fff"/>'),
  wood: G('<rect x="4" y="11" width="24" height="10" rx="5" fill="#e0a060" stroke="#7a4a18" stroke-width="1.6"/><ellipse cx="25" cy="16" rx="3" ry="5" fill="#ffd28a" stroke="#7a4a18" stroke-width="1.4"/>'),
  lantern: G('<path d="M16 3 L 16 7" stroke="#6a4a26" stroke-width="2"/><rect x="9" y="7" width="14" height="19" rx="6" fill="#ffb05a" stroke="#8a4a16" stroke-width="1.6"/><path d="M9 13 L 23 13 M9 20 L 23 20" stroke="#8a4a16" stroke-width="1.2"/><circle cx="16" cy="16.5" r="3" fill="#fff3c0"/>'),
  lure: G('<path d="M6 16 C 10 9 20 9 24 16 C 20 23 10 23 6 16 Z" fill="#ff8a5a" stroke="#8a3a16" stroke-width="1.6"/><path d="M24 16 L 29 12 L 29 20 Z" fill="#ff8a5a" stroke="#8a3a16" stroke-width="1.4"/><circle cx="11" cy="15" r="2" fill="#fff"/>'),
  shell: G('<path d="M16 5 C 25 5 28 14 24 21 C 20 27 9 27 6 20 C 4 14 9 9 15 11 C 20 13 19 19 15 19" fill="#ffe9a8" stroke="#8a6a26" stroke-width="1.6"/><path d="M16 15 L 17 13 L 18 15 L 20 15.5 L 18 16.5 L 17 18 L 16 16.5 L 14 15.5 Z" fill="#fff"/>'),
  stone: G('<ellipse cx="16" cy="17" rx="11" ry="9" fill="#a6e3c8" stroke="#3a7a5a" stroke-width="1.6"/><path d="M12 18 C 12 13 20 13 20 18 C 20 22 12 22 12 18 Z M13 13 L 14 10 L 16 12 L 18 10 L 19 13" fill="none" stroke="#3a7a5a" stroke-width="1.4"/>'),
  sword: ICON.sword,
  acorn: G('<ellipse cx="16" cy="19.5" rx="7.5" ry="9" fill="#f0b84a" stroke="#7a4a18" stroke-width="1.6"/><path d="M7 15 C 7 8.5 25 8.5 25 15 Z" fill="#8a5a2c" stroke="#4a2a10" stroke-width="1.6"/><path d="M10 12.5 L 22 12.5" stroke="#c9945a" stroke-width="1"/><path d="M16 8.5 L 17.5 4" stroke="#4a2a10" stroke-width="1.8" stroke-linecap="round"/><path d="M12.2 19.5 C 12.2 17 13.8 15.8 15.2 15.8" stroke="#fff6c8" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".85"/>'),
  nightshard: G('<path d="M17 2.5 L 22.5 11 L 19.5 29 L 14 29.5 L 9.5 13 Z" fill="#160a2c" stroke="#9a5cff" stroke-width="1.7" stroke-linejoin="round"/><path d="M17 2.5 L 15.5 14 L 14 29.5 M15.5 14 L 22.5 11 M15.5 14 L 9.5 13" stroke="#6a3ad0" stroke-width="1.1" fill="none"/><circle cx="18.6" cy="17" r="1" fill="#fff"/><circle cx="13" cy="18.5" r=".8" fill="#d8b8ff"/><circle cx="17.2" cy="23.5" r=".7" fill="#fff"/><circle cx="18.8" cy="9" r=".7" fill="#d8b8ff"/>'),
  ribbon: G('<path d="M14.5 14 L 7.5 27 L 12 25.5 L 15 29.5 L 18.5 15.5 Z" fill="#4a90e8" stroke="#1c4a8a" stroke-width="1.5" stroke-linejoin="round"/><path d="M17.5 14 L 25.5 25 L 21 25 L 19 28.5 L 15.5 15.5 Z" fill="#5aa2ff" stroke="#1c4a8a" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 12 C 11 4 3 6 4 11.5 C 4.6 16 11 16.5 16 12 Z M16 12 C 21 4 29 6 28 11.5 C 27.4 16 21 16.5 16 12 Z" fill="#6fb4ff" stroke="#1c4a8a" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="16" cy="12.4" rx="3" ry="3.2" fill="#9accff" stroke="#1c4a8a" stroke-width="1.5"/>'),
  chip: G('<rect x="7" y="7" width="18" height="18" rx="2" fill="#1f4a3a" stroke="#0a2018" stroke-width="1.6"/><rect x="12" y="12" width="8" height="8" fill="#3a3a48" stroke="#7dffb0" stroke-width="1.2"/><path d="M10 4 L 10 7 M16 4 L 16 7 M22 4 L 22 7 M10 25 L 10 28 M16 25 L 16 28 M22 25 L 22 28 M4 10 L 7 10 M4 16 L 7 16 M4 22 L 7 22 M25 10 L 28 10 M25 16 L 28 16 M25 22 L 28 22" stroke="#c8ccd8" stroke-width="1.6"/><path d="M9 20 L 12 17 M20 9 L 23 12" stroke="#b46bff" stroke-width="1.2"/>'),
  scrap: G('<path d="M5 10 L 22 5 L 27 17 L 19 27 L 6 22 Z" fill="#c8ccd8" stroke="#4a4e5e" stroke-width="1.6"/><path d="M9 12 L 20 9 M10 18 L 22 15 M12 23 L 19 21" stroke="#8a90a8" stroke-width="1.3"/><circle cx="9" cy="12" r="1.2" fill="#4a4e5e"/><circle cx="22" cy="20" r="1.2" fill="#4a4e5e"/>'),
  pixel: G('<path d="M16 4 L 27 10 L 27 22 L 16 28 L 5 22 L 5 10 Z" fill="#8ff0ff" fill-opacity=".55" stroke="#2a6aff" stroke-width="1.6"/><path d="M16 4 L 16 16 M5 10 L 16 16 L 27 10" stroke="#e0fbff" stroke-width="1.2"/><rect x="9" y="17" width="3" height="3" fill="#ff7ab8"/><rect x="20" y="13" width="3" height="3" fill="#fff"/>'),
  cell: G('<rect x="11" y="6" width="10" height="20" rx="4" fill="#7dffb0" fill-opacity=".6" stroke="#1a6a44" stroke-width="1.6"/><rect x="10" y="3.5" width="12" height="4" rx="1.5" fill="#dfe4f0" stroke="#4a4e5e" stroke-width="1.2"/><rect x="10" y="24.5" width="12" height="4" rx="1.5" fill="#dfe4f0" stroke="#4a4e5e" stroke-width="1.2"/><path d="M16 10 L 14 16 L 18 16 L 16 22" stroke="#fff" stroke-width="1.6" fill="none"/>'),
  key: G('<circle cx="10" cy="16" r="6" fill="none" stroke="#e8c060" stroke-width="2.6"/><path d="M15.5 16 L 28 16 M 23 16 L 23 21 M 27 16 L 27 20" stroke="#e8c060" stroke-width="2.6" stroke-linecap="round"/><path d="M7 13.5 C 8.5 12.2 10.5 12.4 11.4 13.6" stroke="#fff6c8" stroke-width="1.2" fill="none"/>'),
  noodles: G('<path d="M5 15 L 27 15 C 27 22 22 27 16 27 C 10 27 5 22 5 15 Z" fill="#fff4f0" stroke="#7a3a5a" stroke-width="1.6"/><path d="M5.5 15.5 L 26.5 15.5" stroke="#ff6aa0" stroke-width="2.4"/><path d="M9 15 C 10 11 12 15 13 11 C 14 15 16 11 17 15 C 18 11 20 15 21 11" fill="none" stroke="#ffc84a" stroke-width="1.7"/><path d="M19 3 L 14 13.5 M24 4 L 17.5 13.5" stroke="#8a5a34" stroke-width="1.7" stroke-linecap="round"/>'),
  cloudbread: G('<path d="M6 20 C 3 20 3 14 7 14 C 7 9 13 8 15 11 C 17 7 24 8 24 13 C 29 13 29 20 25 20 Z" fill="#fff4dc" stroke="#9a7a4a" stroke-width="1.6"/><path d="M10 17 C 12 16 14 16 16 17 M18 15 C 20 14 22 14 23 15" stroke="#e8c48a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'),
  wool: G('<circle cx="11" cy="18" r="6" fill="#c8d8ff" stroke="#4a5a8a" stroke-width="1.5"/><circle cx="20" cy="15" r="7" fill="#dde6ff" stroke="#4a5a8a" stroke-width="1.5"/><path d="M17 23 L 20 19 L 18 18 L 22 13" stroke="#ffe86a" stroke-width="1.8" fill="none" stroke-linejoin="round"/>'),
  quill: G('<path d="M26 3 C 15 5 9 12 8 21 C 15 20 25 14 26 3 Z" fill="#6f9ae0" stroke="#1c3a7a" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 6 C 17 10 12 15 6 28" stroke="#e8f0ff" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M7.6 24.5 L 5 29.5 L 9.4 26" fill="#2c3560" stroke="#1c2440" stroke-width="1" stroke-linejoin="round"/><path d="M22 11 L 18.5 10.5 M19 15 L 15 14.5" stroke="#1c3a7a" stroke-width="1.2" stroke-linecap="round"/>'),
  umbrella: G('<path d="M16 5 C 24 5 29 11 29.5 17 C 27.5 15 25 15 23 17 C 21 15 18 15 16 17 C 14 15 11 15 9 17 C 7 15 4.5 15 2.5 17 C 3 11 8 5 16 5 Z" fill="#ff8ac0" fill-opacity=".85" stroke="#8a2a5a" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 5 L 16 2.6 M16 5 C 12 8 9.5 12 9 17 M16 5 C 20 8 22.5 12 23 17" stroke="#8a2a5a" stroke-width="1.2" fill="none"/><path d="M16 17 L 16 26 C 16 29.5 21 29.5 21 26" stroke="#5a3a4a" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  ladle: G('<path d="M24.5 3 C 28 3 28 7 25 7 L 17.5 18" stroke="#8a6a3a" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17 L 20 17 C 20 24 17 28 12 28 C 7 28 4 24 4 17 Z" fill="#d8dce6" stroke="#4a4e5e" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="12" cy="17" rx="8" ry="2.4" fill="#ffc46a" stroke="#4a4e5e" stroke-width="1.4"/><path d="M8 22 C 8.6 24 9.6 25 11 25.4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>'),
  feather: G('<path d="M24 4 C 14 8 8 16 7 26 C 15 24 23 16 24 4 Z" fill="#9fe0ff" stroke="#1a5a8a" stroke-width="1.6"/><path d="M7 27 L 21 9 M11 22 L 9 18 M14 18 L 12 13 M15 20 L 19 20 M18 15 L 22 15" stroke="#1a5a8a" stroke-width="1.2" fill="none" stroke-linecap="round"/>'),
  scale: G('<path d="M16 4 C 24 9 26 16 22 24 C 19 28 13 28 10 24 C 6 16 8 9 16 4 Z" fill="#bff8ff" stroke="#2a7a9a" stroke-width="1.6"/><path d="M16 7 L 16 25 M11 14 L 21 14 M10 19 L 22 19" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>'),
  eveink: G('<path d="M12.5 3 L 19.5 3 L 19.5 8 C 25.5 10.5 27.5 16 26.5 21.5 C 25.5 27.5 20.5 29 16 29 C 11.5 29 6.5 27.5 5.5 21.5 C 4.5 16 6.5 10.5 12.5 8 Z" fill="#e9e2ff" fill-opacity=".9" stroke="#3a2a6a" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.8 18 C 11 15.5 13.5 20 18 17.6 C 21 16 23.5 16.6 25.4 18 C 25.8 25 21.5 27.4 16 27.4 C 10.5 27.4 6.2 25 6.8 18 Z" fill="#3b2096"/><path d="M9.5 21 C 10 23.6 11.6 25 13.6 25.4" stroke="#b79cff" stroke-width="1.7" fill="none" stroke-linecap="round"/><rect x="11.5" y="1.8" width="9" height="3.4" rx="1.4" fill="#ffc35a" stroke="#7a4a18" stroke-width="1.2"/>'),
  emptybook: G('<path d="M5 6 L 23 4 L 27 25 L 9 28.5 Z" fill="#33468a" stroke="#1a2450" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 28.5 L 27 25 L 26.5 21.8 L 8.4 25.2 Z" fill="#f6ecd2" stroke="#1a2450" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.6 9 L 20.6 7.6 L 22.4 18.4 L 10.6 20.4 Z" fill="none" stroke="#d8a24a" stroke-width="1.4" stroke-linejoin="round"/>'),
  keptpage: G('<path d="M6 5.5 L 23 3 L 27 25 L 10 29 Z" fill="#fff3d6" stroke="#8a6236" stroke-width="1.6" stroke-linejoin="round"/><path d="M23 3 L 23.8 8 L 19.5 8.6 Z" fill="#e6c891" stroke="#8a6236" stroke-width="1.2" stroke-linejoin="round"/><path d="M9.5 10.6 L 18 9.3 M10.3 14.4 L 22.6 12.4 M11 18.2 L 23.3 16.2 M11.7 22 L 24 20 M12.4 25.4 L 18 24.4" stroke="#4a2a8a" stroke-width="1.5" stroke-linecap="round"/>'),
  plume: G('<path d="M26 3 C 13 5 6 14 5 28 C 12 26 25 18 26 3 Z" fill="#2ab4d8" stroke="#0e4a6a" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 6 C 16 9 11 16 9 24 C 14 21 22 15 24 6 Z" fill="#ff9a3c"/><path d="M4 30 C 9 21 15 13 24 5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
  kite: G('<path d="M18 3 L 27 12 L 15 22 L 8 9 Z" fill="#ffc83a" stroke="#8a3a16" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 3 L 15 22 L 8 9 Z" fill="#ff5a3c"/><path d="M15 22 C 11 24 16 27 11 29" stroke="#4a90e8" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  sun: G('<circle cx="16" cy="16" r="10" fill="#ffc46a" stroke="#a8561a" stroke-width="1.6"/><path d="M7 18 C 12 15 20 15 25 18 C 24 23 20 26 16 26 C 12 26 8 23 7 18 Z" fill="#ff8a7a"/><path d="M11 17 A 5 5 0 0 1 21 17" fill="#fff6d8"/><path d="M10.5 11.5 C 12 9.5 13.5 8.8 15 8.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>'),
  crystal: G('<path d="M16 3 L 23 12 L 20 28 L 12 28 L 9 12 Z" fill="#8ff4ff" stroke="#1a6a8a" stroke-width="1.6"/><path d="M16 3 L 16 28 M9 12 L 23 12" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/><path d="M26 6 L 27 4 L 28 6 L 30 7 L 28 8 L 27 10 L 26 8 L 24 7 Z" fill="#fff"/>')
};

export class Journal {
  constructor(app) {
    this.app = app; this.tab = 'map'; this.isOpen = false; this.from = 'play';
    const el = this.el = document.createElement('div'); el.id = 'journal'; el.className = 'hidden';
    el.innerHTML = `
      <div class="jFrame">
        <div class="jTabs">${TABS.map(([id, name, k]) => `<button class="jTab" data-tab="${id}">${k ? `<kbd>${k}</kbd>` : ''}${name}</button>`).join('')}
          <button class="jClose" id="jClose"><kbd>Esc</kbd>Close</button></div>
        <div class="jBody">
          <section class="jPage" id="jp-map">
            <div class="mapWrap" id="jmWrap"><canvas id="jmC"></canvas><div class="mapTip hidden" id="jmTip"></div><div class="mapAsk hidden" id="jmAsk"></div><div class="mapBusy" id="jmBusy">Drawing the map…</div></div>
            <aside class="mapSide">
              <div class="msEra"><b id="jmEra"></b><span id="jmYear"></span></div>
              <div class="msHere"><small>You are in</small><b id="jmRegion"></b></div>
              <div class="msStats">
                <div><span>Explored</span><b id="jmExpl">0%</b></div>
                <div><span id="jmShrL">Root Shrines healed</span><b id="jmShr">0</b></div>
                <div><span id="jmSeedsL">Timeseeds carried</span><b id="jmSeeds">0</b></div>
              </div>
              <div class="msQuest" id="jmQuest"></div>
              <div class="msLegend" id="jmLegend"></div>
              <div class="msHelp">Scroll to zoom · drag to move<br><span id="jmGo">Click a <b>healed shrine</b> to travel there</span><br>Right-click to drop a pin</div>
              <button class="jBtn" id="jmCentre">Centre on Sprig</button>
            </aside>
          </section>
          <section class="jPage" id="jp-quests"><div class="qList" id="jqList"></div><div class="qDetail" id="jqDetail"></div></section>
          <section class="jPage" id="jp-bag"><div class="bagSide" id="jbSide"></div><div class="bagMain"><div class="bagCats" id="jbCats"></div><div class="bagGrid" id="jbGrid"></div></div><div class="bagInfo" id="jbInfo"></div></section>
          <section class="jPage" id="jp-arms"></section>
          <section class="jPage" id="jp-armor"></section>
          <section class="jPage" id="jp-steeds"></section>
          <section class="jPage" id="jp-settings"><div class="setCol" id="jsCol"></div><div class="keysCol" id="jsKeys"></div></section>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.querySelectorAll('.jTab').forEach(b => b.onclick = () => this.setTab(b.dataset.tab));
    $('jClose').onclick = () => this.close();
    // the map
    this.cv = $('jmC'); this.ctx = this.cv.getContext('2d');
    this.view = { cx: 0, cz: 0, zoom: 0.3 }; this.hits = []; this.dirty = true; this.drag = null;
    this.mapEvents();
    $('jmCentre').onclick = () => { const P = app.player.pos; this.view.cx = P.x; this.view.cz = P.z; this.dirty = true; };
    this.qSel = null; this.bagCat = 'all'; this.bagSel = null;
    this.armory = new Armory(app, $('jp-armor')); this.arms = new ArmsPage(app, $('jp-arms'), GLYPH); this.steeds = new SteedsPage(app, $('jp-steeds'));
  }

  // ---------- open, close, pages ----------
  open(tab, from = 'play') {
    const app = this.app;
    if (this.isOpen) { this.setTab(tab); return; }
    this.isOpen = true; this.from = from; this.prevState = app.state; app.state = 'menu';
    app.input.wantLock = false; app.input.unlock();
    if (app.hud) { app.hud.prompt(null); app.hud.root.classList.add('cine'); }
    this.el.classList.remove('hidden'); requestAnimationFrame(() => this.el.classList.add('on'));
    // the map opens over where Sprig stands
    const P = app.player.pos; this.view.cx = P.x; this.view.cz = P.z; this.fogVer = -1; this.gloom = null;
    this.setTab(tab || this.tab);
    app.bus.emit('journal', { open: true });
  }
  close() {
    if (!this.isOpen) return;
    const app = this.app; this.isOpen = false; if (this.tab === 'armor') this.armory.hide(); if (this.tab === 'arms') this.arms.hide(); if (this.tab === 'steeds') this.steeds.hide(); this.arms.smith = null;
    this.el.classList.remove('on'); this.el.classList.add('hidden'); this.hideAsk();
    app.bus.emit('journal', { open: false });
    if (app.hud) app.hud.root.classList.remove('cine');
    if (this.from === 'title') { app.state = 'title'; app.showTitle(); return; }
    app.state = 'play'; app.input.wantLock = true; app.input.lock();
  }
  setTab(tab) {
    if (this.tab === 'armor' && tab !== 'armor') this.armory.hide();
    if (this.tab === 'arms' && tab !== 'arms') this.arms.hide();
    if (this.tab === 'steeds' && tab !== 'steeds') this.steeds.hide();
    this.tab = tab;
    this.el.querySelectorAll('.jTab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    this.el.querySelectorAll('.jPage').forEach(p => p.classList.toggle('on', p.id === 'jp-' + tab));
    this.app.bus.emit('uiTab');
    if (tab === 'map') { this.mapInfo(); this.dirty = true; this.ensureArt(); }
    if (tab === 'quests') this.renderQuests();
    if (tab === 'bag') this.renderBag();
    if (tab === 'arms') this.arms.render();
    if (tab === 'armor') this.armory.render();
    if (tab === 'steeds') this.steeds.render();
    if (tab === 'settings') this.renderSettings();
  }
  // every frame while open (keys; the map's moving bits)
  update(dt) {
    const I = this.app.input;
    // (Escape first leaves fusion, then closes the book)
    if (I.pressed('Escape')) { if (this.tab === 'armor' && this.armory.mode === 'fuse') { this.armory.endFuse(); return; } this.close(); return; }
    if (this.tab === 'armor') this.armory.update(dt);
    if (this.tab === 'arms') this.arms.update(dt);
    if (this.tab === 'steeds') this.steeds.update(dt);
    for (const k in KEYTAB) if (I.pressed(k)) { if (this.tab === KEYTAB[k]) this.close(); else this.setTab(KEYTAB[k]); return; }
    if (I.pressed('Tab')) { const i = TABS.findIndex(t => t[0] === this.tab); this.setTab(TABS[(i + 1) % TABS.length][0]); return; }
    if (this.tab === 'map') {
      this.pulse = (this.pulse || 0) + dt; this.redrawT = (this.redrawT || 0) - dt;
      if (this.dirty || this.redrawT <= 0) { this.redrawT = 0.08; this.drawMap(); }
    }
  }

  // ---------- the map ----------
  // each age has its own map (painted the first time it is opened there)
  useEra() {
    const id = this.app.era.id; if (this.eraId === id) return;
    this.maps = this.maps || {};
    if (this.eraId) this.maps[this.eraId] = { info: this.info, artP: this.artP, art: this.art };
    const m = this.maps[id] || {}; this.info = m.info || null; this.artP = m.artP || null; this.art = m.art || null;
    this.eraId = id; this.fogVer = -1; this.gloom = null; this.dirty = true;
    $('jmBusy').classList.toggle('hidden', !!this.art);
  }
  // an age's map is painted again the next time it is opened (something big on it has changed)
  forget(id) {
    if (this.maps) delete this.maps[id];
    if (this.eraId === id) { this.info = null; this.artP = null; this.art = null; this.eraId = null; }
  }
  ensureArt() {
    this.useEra();
    if (this.artP) return;
    const E = this.app.era, id = E.id;
    if (!this.info) { this.info = E.mapInfo(); this.info.getColors = () => E.mapColors; }
    $('jmBusy').classList.remove('hidden');
    this.artP = buildMapArt(this.info, (p) => { if (this.eraId === id) $('jmBusy').textContent = `Drawing the map… ${Math.round(p * 100)}%`; })
      .then(cv => { if (this.eraId !== id) { (this.maps[id] || (this.maps[id] = {})).art = cv; return; } this.art = cv; $('jmBusy').classList.add('hidden'); this.dirty = true; })
      .catch(e => { $('jmBusy').textContent = 'The map could not be drawn'; console.warn(e); });
  }
  mapInfo() {
    const app = this.app, E = app.era, S = app.prog, rs = app.restore;
    this.useEra();
    if (!this.info) { this.info = E.mapInfo(); this.info.getColors = () => E.mapColors; }
    $('jmEra').textContent = E.name; $('jmYear').textContent = E.year;
    $('jmRegion').textContent = E.regionTitle(E.regionName(app.player.pos.x, app.player.pos.z))[0];
    $('jmExpl').textContent = Math.round(app.explore.share(this.info.half) * 100) + '%';
    // how much of this age is healed (each age heals in its own way)
    const st = E.healStat ? E.healStat() : { label: 'Root Shrines healed', text: `${rs.count()} / ${Object.keys(ZONE_NAMES).length}`, carry: 'Timeseeds carried', n: S.items.timeseed || 0 };
    $('jmShrL').textContent = st.label; $('jmShr').textContent = st.text; $('jmSeedsL').textContent = st.carry; $('jmSeeds').textContent = st.n;
    const id = app.quests.tracked();
    $('jmQuest').innerHTML = id ? `<small>${QUESTS[id].kind === 'main' ? 'Following' : QUESTS[id].kind === 'thread' ? 'A thread of time' : 'Job'}</small><b>${esc(QUESTS[id].title)}</b><span>${fmt(app.quests.stepText(id))}</span>` : '<small>No quest followed</small>';
    // (each age's own legend)
    const old = E.id !== 'sky' && E.id !== 'end' && app.threads.ribbon.mapMarks()[0], stone = old ? [['dragon', old.name]] : [];      // (the old dragon of game/ribbon.js)
    const lg = E.id + (E.id === 'end' && S.end && S.end.done ? '!' : '') + (E.id === 'sky' && app.riding.has ? '+' : '') + (E.id === 'sky' && S.flags.pearls ? '*' : '') + (old ? old.name : '');
    if (this.legendDone !== lg) {
      this.legendDone = lg; $('jmGo').innerHTML = { sky: 'Click a <b>singing harp</b> to travel there', city: 'Click a <b>lit relay</b> to travel there', end: 'The <b>Last Door</b> leads to the other ages' }[E.id] || 'Click a <b>healed shrine</b> to travel there';
      const L = E.id === 'sky' ? [['hero', 'Sprig'], ['quest', 'Quest'], ['portal', 'The Green Door'], ['harpOn', 'Singing harp (travel)'], ['harp', 'Silent Windharp'], ['camp', 'Gloom creatures'], ...(app.riding.has ? [['dragon', 'Nimbus']] : []), ...(S.flags.pearls ? [['pearl', 'A small sun (a riddle)']] : []), ...(S.flags.nimFly ? [['rings', 'A run for Nimbus']] : []), ['arm', 'Sleeping weapon'], ['pin', 'Your pin']]
        : E.id === 'end' ? [['hero', 'Sprig'], ['quest', 'Quest'], ['portal', 'The Last Door'], ['page', S.end && S.end.done ? 'A moment he kept' : 'A moment he keeps'], ['keep', 'One of everything'], ['pin', 'Your pin']]
        : E.id === 'city' ? [['hero', 'Sprig'], ['quest', 'Quest'], ['portal', 'The Green Door'], ['relayOn', 'Lit relay (travel)'], ['relay', 'Dead Heartline Relay'], ['camp', 'Glitched machines'], ['lift', 'Grav-lift (up to a roof)'], ['car', 'The Lark'], ['rings', 'Sky Rings'], ...stone, ['arm', 'Sleeping weapon'], ['pin', 'Your pin']]
        : [['hero', 'Sprig'], ['quest', 'Quest'], ['shrineHealed', 'Healed shrine (travel)'], ['shrine', 'Shrine in the Gloom'], ['camp', 'Gloom creatures'], ['steed', 'Glimmerhorn'], ...stone, ['arm', 'Sleeping weapon'], ['pin', 'Your pin']];
      $('jmLegend').innerHTML = L.map(([k, n]) => `<div><canvas data-g="${k}" width="44" height="44"></canvas><span>${n}</span></div>`).join('');
      $('jmLegend').querySelectorAll('canvas').forEach(c => { const x = c.getContext('2d'); const k = c.dataset.g; glyph(x, k === 'shrineHealed' ? 'shrine' : k, 22, 22, 13, { healed: k === 'shrineHealed', rot: 0, color: k === 'arm' ? '#8dffc8' : undefined }); });
    }
  }
  mapEvents() {
    const cv = this.cv, V = this.view;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('wheel', (e) => {
      e.preventDefault(); this.hideAsk();
      const [mx, my] = pos(e), [wx, wz] = this.toWorld(mx, my), f = Math.exp(-Math.sign(e.deltaY) * 0.18);
      V.zoom = clamp(V.zoom * f, this.minZoom(), 1.4);
      // keep the point under the mouse where it is
      V.cx = wx - (mx - this.W / 2) / V.zoom; V.cz = wz - (my - this.H / 2) / V.zoom; this.clampView(); this.dirty = true;
    }, { passive: false });
    cv.addEventListener('mousedown', (e) => { if (e.button === 0) { const [x, y] = pos(e); this.drag = { x, y, cx: V.cx, cz: V.cz, moved: false }; } });
    addEventListener('mousemove', (e) => {
      if (!this.isOpen || this.tab !== 'map') return;
      const [x, y] = pos(e);
      if (this.drag) {
        const dx = x - this.drag.x, dy = y - this.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) { this.drag.moved = true; this.hideAsk(); }
        if (this.drag.moved) { V.cx = this.drag.cx - dx / V.zoom; V.cz = this.drag.cz - dy / V.zoom; this.clampView(); this.dirty = true; }
      }
      this.hover(x, y);
    });
    addEventListener('mouseup', (e) => {
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      if (!d.moved && e.button === 0) { const [x, y] = pos(e); this.click(x, y); }
    });
    cv.addEventListener('contextmenu', (e) => { e.preventDefault(); const [x, y] = pos(e); this.pin(x, y); });
  }
  minZoom() { return Math.min(this.W, this.H) / ((this.info ? this.info.half : 1600) * 2.05); }
  // the map can't be pushed off the table: its edge stops at the edge of the window (and a map that fits lies in the middle)
  clampView() {
    const V = this.view, h = this.info ? this.info.half + 40 : 1640, f = (c, px) => { const r = Math.max(0, h - px / 2 / V.zoom); return clamp(c, -r, r); };
    V.cx = f(V.cx, this.W || 800); V.cz = f(V.cz, this.H || 560);
  }
  toScreen(x, z) { const V = this.view; return [this.W / 2 + (x - V.cx) * V.zoom, this.H / 2 + (z - V.cz) * V.zoom]; }
  toWorld(sx, sy) { const V = this.view; return [V.cx + (sx - this.W / 2) / V.zoom, V.cz + (sy - this.H / 2) / V.zoom]; }
  // everything that has a marker on the map right now
  markers() {
    const app = this.app, E = app.era, S = app.prog, X = app.explore, rs = app.restore, out = [];
    this.useEra(); if (!this.info) { this.info = E.mapInfo(); this.info.getColors = () => E.mapColors; }
    for (const p of this.info.places) {
      if ((!p.always && !X.seen(p.x, p.z)) || (p.when && !p.when())) continue;
      let kind = p.icon, sub = (typeof p.sub === 'function' ? p.sub() : p.sub) || '';
      if (p.icon === 'boss' && E.id === 'forest') { const freed = S.flags.gloamhorn; kind = freed ? 'bossFree' : 'boss'; sub = freed ? 'Glimmerhorn is free again' : 'Gloamhorn waits here'; }
      if (p.icon === 'boss' && E.id === 'sky') { const freed = S.flags.roc; if (!freed && !rs.healed('harpstorm')) continue; kind = freed ? 'bossFree' : 'boss'; sub = freed ? 'Halcyon sleeps in her nest' : 'Something is crying up here'; }
      out.push({ kind, x: p.x, z: p.z, r: p.r || (p.always ? 15 : 11), name: p.name, sub });
    }
    for (const id in E.shrines) {
      const s = E.shrines[id], healed = rs.healed(id);
      if (!healed && !X.seen(s.x, s.z)) continue;
      const sealed = !healed && rs.sealed(id);
      if (rs.mapMark) { out.push(Object.assign({ healed, sealed, x: s.x, z: s.z, r: 11, id, travel: healed }, rs.mapMark(id, healed, sealed))); continue; }
      out.push({ kind: 'shrine', healed, sealed, x: s.x, z: s.z, r: 11, id, name: 'Root Shrine · ' + (ZONE_NAMES[id] || id),
        sub: healed ? 'Healed · click to travel here' : sealed ? 'Black thorns: drive the Gloom creatures away first' : 'Plant a Timeseed here to heal it', travel: healed });
    }
    for (const c of app.spawner.camps) {
      const kept = c.keeps && !(S.opened && S.opened[c.keeps]) && !(S.drops && S.drops[c.keeps]);
      if (!kept && (c.cleared || (c.zone && ((S.cleared && S.cleared[c.id]) || E.isHealed(c.zone)))) || !X.seen(c.x, c.z)) continue;
      if (E.id === 'end') continue;      // (what walks on the still water is nobody's camp)
      const KN = { drone: 'Glitch Drone', hound: 'Scrap Hound', holo: 'Holo-Wisp', sentinel: 'Sentinel' };
      out.push({ kind: 'camp', x: c.x, z: c.z, r: 8, name: E.id === 'city' ? 'Glitched machines' : 'Gloom creatures', sub: (E.id === 'city' ? 'A pack of ' : 'A camp of ') + c.list.map(([k, n]) => n + ' ' + (KN[k] || k) + (n > 1 ? 's' : '')).join(', ') });
    }
    const tr = app.quests.tracked();
    for (const id of app.quests.active()) {
      const st = QUESTS[id].steps[S.quests[id].step]; if (!st || !st.where) continue;
      const w = app.quests.away(id) ? (E.portal ? [E.portal.x, E.portal.z] : null) : st.where(app); if (!w) continue;
      out.push({ kind: 'quest', side: QUESTS[id].kind !== 'main', tracked: id === tr, x: w[0], z: w[1], r: id === tr ? 13 : 10, name: QUESTS[id].title, sub: fmt(app.quests.stepText(id)), quest: id });
    }
    if (S.pin) out.push({ kind: 'pin', x: S.pin[0], z: S.pin[1], r: 10, name: 'Your pin', sub: 'Right-click it to take it away' });
    if (E.sys && E.sys.mapMarks) for (const k of E.sys.mapMarks()) out.push(k);
    const m = app.riding && (app.riding.stag || app.riding).mount;
    if (app.riding && app.riding.mapMarks) for (const k of app.riding.mapMarks()) out.push(k);
    if (app.chests) for (const k of app.chests.mapMarks()) out.push(k);
    if (app.lake && E.id === 'forest') for (const k of app.lake.mapMarks()) out.push(k);
    if (app.threads) for (const k of app.threads.mapMarks()) out.push(k);
    if (app.gear) for (const k of app.gear.mapMarks()) out.push(k);
    if (app.rests) for (const k of app.rests.mapMarks()) out.push(k);
    if (m && !m.noMap && !app.player.ride) out.push({ kind: 'steed', x: m.pos.x, z: m.pos.z, r: 10, name: 'Glimmerhorn', sub: 'Press H to call him' });
    out.push({ kind: 'hero', x: app.player.pos.x, z: app.player.pos.z, r: 12, rot: Math.PI - app.player.yaw, name: 'Sprig', sub: app.player.ride ? ({ dragon: 'Riding Nimbus', car: 'Flying the Lark', board: 'Riding Sparrow', beetle: 'Riding Burdock' }[app.player.ride.icon] || 'Riding Glimmerhorn') : 'You are here' });
    return out;
  }
  drawMap() {
    this.dirty = false;
    const cv = this.cv, wrap = $('jmWrap'), dpr = Math.min(2, devicePixelRatio || 1);
    const W = this.W = wrap.clientWidth, H = this.H = wrap.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    if (!this.zoomSet) { this.zoomSet = true; this.view.zoom = Math.max(this.minZoom(), W / 1500); }
    this.view.zoom = Math.max(this.view.zoom, this.minZoom());
    this.clampView();
    const ctx = this.ctx, info = this.info, app = this.app; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#d6c49e'; ctx.fillRect(0, 0, W, H);
    const { x0, size } = info.box, [ax, ay] = this.toScreen(x0, x0), sz = size * this.view.zoom;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (this.art) {
      ctx.drawImage(this.art, ax, ay, sz, sz);
      if (!this.gloom) this.gloom = gloomLayer(info);
      ctx.drawImage(this.gloom, ax, ay, sz, sz);
    }
    if (this.fogVer !== app.explore.ver) { this.fogVer = app.explore.ver; this.fog = fogLayer(app.explore); }
    ctx.drawImage(this.fog, ax, ay, sz, sz);
    // the names of regions found
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [id, x, z] of info.regions) {
      if (!app.prog.found[id]) continue;
      const [sx, sy] = this.toScreen(x, z), fs = clamp(11 + this.view.zoom * 9, 11, 22);
      label(ctx, app.era.regionTitle(id)[0].toUpperCase(), sx, sy, fs, 'rgba(255, 250, 235, .92)');
    }
    // the way to the quest, from isle to isle (Year 0): a row of dots that walk there, and an arrow where the air rises
    const way = app.era.guide ? app.era.guide.points(app.quests.target()).map(([x, z, k]) => [...this.toScreen(x, z), k]) : [];
    if (way.length > 1) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); way.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.setLineDash([0.1, 11]); ctx.lineDashOffset = -this.pulse * 12; ctx.strokeStyle = 'rgba(14, 40, 78, .75)'; ctx.lineWidth = 7.5; ctx.stroke(); ctx.strokeStyle = '#c4efff'; ctx.lineWidth = 4.2; ctx.stroke();
      ctx.setLineDash([]); for (const [x, y, k] of way) if (k === 'air') { ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fillStyle = 'rgba(14, 40, 78, .8)'; ctx.fill(); ctx.strokeStyle = '#c4efff'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.lineWidth = 2.4; ctx.beginPath(); for (const o of [-2.5, 2.5]) { ctx.moveTo(x - 4, y + o + 2); ctx.lineTo(x, y + o - 2); ctx.lineTo(x + 4, y + o + 2); } ctx.stroke(); }
      ctx.restore();
    }
    // markers
    this.hits = [];
    const list = this.markers(), pz = 0.75 + Math.sin(this.pulse * 4) * 0.12;
    for (const m of list) {
      const [sx, sy] = this.toScreen(m.x, m.z); if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
      if (m.kind === 'hero') { ctx.beginPath(); ctx.arc(sx, sy, m.r * 1.8 * pz, 0, TAU); ctx.fillStyle = 'rgba(255, 214, 107, .25)'; ctx.fill(); }
      if (m.kind === 'quest' && m.tracked) { ctx.beginPath(); ctx.arc(sx, sy, m.r * 1.7 * pz, 0, TAU); ctx.strokeStyle = 'rgba(255, 214, 107, .7)'; ctx.lineWidth = 2; ctx.stroke(); }
      glyph(ctx, m.kind, sx, sy, m.r, m);
      if (m.kind === 'village' || m.kind === 'tree' || m.kind === 'oak') label(ctx, m.name, sx, sy + m.r + 11, 12, '#fff6dc', true);
      this.hits.push({ m, x: sx, y: sy, r: m.r + 4 });
    }
    // a soft dark edge
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(20, 12, 4, 0)'); g.addColorStop(1, 'rgba(20, 12, 4, .45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  hitAt(x, y) { let best = null, bd = 1e9; for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i], d = Math.hypot(h.x - x, h.y - y); if (d < h.r && d < bd) { bd = d; best = h; } } return best; }
  hover(x, y) {
    const tip = $('jmTip'), h = this.hitAt(x, y);
    this.cv.style.cursor = h && h.m.travel ? 'pointer' : this.drag && this.drag.moved ? 'grabbing' : 'grab';
    if (!h) { tip.classList.add('hidden'); return; }
    tip.innerHTML = `<b>${esc(h.m.name)}</b>${h.m.sub ? `<span>${h.m.sub}</span>` : ''}`;
    tip.classList.remove('hidden'); tip.style.left = (h.x + 16) + 'px'; tip.style.top = (h.y - 10) + 'px';
  }
  click(x, y) {
    const h = this.hitAt(x, y);
    if (h && h.m.travel) this.ask(h); else this.hideAsk();
  }
  ask(h) {
    const el = $('jmAsk'), app = this.app, why = app.travelBlocked();
    el.innerHTML = why ? `<b>${esc(h.m.name.replace('Root Shrine · ', ''))}</b><span>${why}</span><div><button class="jBtn" data-a="no">OK</button></div>`
      : `<b>Travel to ${esc(h.m.name.replace('Root Shrine · ', ''))}?</b><span>${app.era.id === 'sky' ? 'Sprig rides the wind of the singing harps and lands beside this one.' : 'Sprig steps into the roots and comes out at the shrine.'}</span><div><button class="jBtn gold" data-a="go">Travel</button><button class="jBtn" data-a="no">Cancel</button></div>`;
    el.classList.remove('hidden'); el.style.left = clamp(h.x + 18, 10, this.W - 260) + 'px'; el.style.top = clamp(h.y - 30, 10, this.H - 130) + 'px';
    el.querySelectorAll('button').forEach(b => b.onclick = () => { this.hideAsk(); if (b.dataset.a === 'go') { this.close(); app.travel(h.m.id); } });
  }
  hideAsk() { const el = $('jmAsk'); if (el) el.classList.add('hidden'); }
  pin(x, y) {
    const S = this.app.prog, h = this.hitAt(x, y);
    if (h && h.m.kind === 'pin') S.pin = null;
    else { const [wx, wz] = this.toWorld(x, y); S.pin = [Math.round(wx), Math.round(wz)]; }
    this.app.bus.emit('uiClick'); this.dirty = true;
  }
  // open the map over a point (a quest's "Show on map")
  showAt(x, z) { this.setTab('map'); this.view.cx = x; this.view.cz = z; this.clampView(); this.dirty = true; }

  // ---------- quests ----------
  renderQuests() {
    const app = this.app, S = app.prog.quests, Q = app.quests, tr = Q.tracked();
    const ids = Object.keys(S).filter(id => QUESTS[id]);
    const main = ids.filter(id => !S[id].done && QUESTS[id].kind === 'main'), thread = ids.filter(id => !S[id].done && QUESTS[id].kind === 'thread'), side = ids.filter(id => !S[id].done && QUESTS[id].kind !== 'main' && QUESTS[id].kind !== 'thread'), done = ids.filter(id => S[id].done);
    if (!this.qSel || !S[this.qSel]) this.qSel = tr || main[0] || thread[0] || side[0] || done[0] || null;
    const item = (id) => `<button class="qItem ${id === this.qSel ? 'on' : ''} ${S[id].done ? 'done' : ''} ${QUESTS[id].kind}" data-q="${id}">${id === tr ? '<i class="qPin"></i>' : ''}<b>${esc(QUESTS[id].title)}</b><span>${S[id].done ? 'Finished' : fmt(Q.stepText(id))}</span></button>`;
    const sec = (name, list) => list.length ? `<h4>${name}</h4>` + list.map(item).join('') : '';
    $('jqList').innerHTML = (sec('Main story', main) + sec('Threads of Time', thread) + sec('Jobs', side) + sec('Finished', done)) || '<p class="empty">No quests yet. Talk to the people of Mossbrook.</p>';
    $('jqList').querySelectorAll('.qItem').forEach(b => b.onclick = () => { this.qSel = b.dataset.q; app.bus.emit('uiClick'); this.renderQuests(); });
    const id = this.qSel, D = $('jqDetail');
    if (!id) { D.innerHTML = ''; return; }
    const q = S[id], QD = QUESTS[id], giver = QD.giver && NAMES[QD.giver];
    const steps = QD.steps.map((st, i) => {
      if (i < q.step || q.done) return `<li class="done">${fmt(typeof st.text === 'function' ? 'Done' : st.text)}</li>`;
      if (i === q.step) return `<li class="now">${fmt(Q.stepText(id))}</li>`;
      return '';
    }).join('') + (!q.done && q.step < QD.steps.length - 1 ? '<li class="later">…</li>' : '');
    const R = QD.reward || {}, rw = []; if (R.amber) rw.push(`${R.amber} Amber`); for (const k in R.items || {}) rw.push(`${R.items[k]}× ${ITEMS[k] ? ITEMS[k].name : k}`);
    if (app.gear) for (const a of app.gear.questArmor(id)) rw.push(`<span style="color:${a.color}">${a.rarity[0].toUpperCase() + a.rarity.slice(1)} ${esc(a.name)}</span>`);
    const w = !q.done && QD.steps[q.step] && QD.steps[q.step].where ? QD.steps[q.step].where(app) : null;
    D.innerHTML = `<small class="qKind ${QD.kind}">${QD.kind === 'main' ? 'Main quest' : QD.kind === 'thread' ? 'A thread of time' + (giver ? ' · from ' + esc(giver.name) : '') : 'Job' + (giver ? ' for ' + esc(giver.name) : '')}</small>
      <h3>${esc(QD.title)}</h3><p class="qDesc">${fmt(QD.desc || '')}</p>
      <ul class="qSteps">${steps}</ul>
      ${rw.length ? `<div class="qReward"><small>Reward</small>${rw.join(' · ')}</div>` : ''}
      <div class="qBtns">${!q.done && id !== tr ? '<button class="jBtn gold" data-a="track">Follow this quest</button>' : ''}${!q.done && id === tr ? '<span class="qFollow">You are following this quest</span>' : ''}${w ? '<button class="jBtn" data-a="map">Show on map</button>' : ''}</div>`;
    D.querySelectorAll('button').forEach(b => b.onclick = () => {
      app.bus.emit('uiClick');
      if (b.dataset.a === 'track') { app.prog.track = id; Q.refresh(); this.renderQuests(); }
      if (b.dataset.a === 'map' && w) this.showAt(w[0], w[1]);
    });
  }

  // ---------- the bag ----------
  renderBag() {
    const app = this.app, S = app.prog;
    // the hero's gear
    const wp = ARMS[S.weapon] || ARMS.sproutblade;
    const WN = AR.worn(S), slot = (k, n) => { const p = WN[k]; return p ? `<div class="aSlot on" style="--c:${AR.RARITY[p.rarity].color}"><i>${slotGlyph(k)}</i><span>${n}</span><small>${esc(AR.pieceName(p))}</small></div>` : `<div class="aSlot"><i>${slotGlyph(k)}</i><span>${n}</span><small>Empty</small></div>`; };
    const nA = (S.armor || []).length, AT = AR.totals(S);
    $('jbSide').innerHTML = `
      <div class="money"><div>${ICON.amber}<b>${S.amber}</b><span>Amber</span></div><div>${ICON.seed}<b>${S.items.timeseed || 0}</b><span>Timeseeds</span></div></div>
      <h4>Weapon</h4><button class="wCard" id="jbArms" style="--e:${ELEMENTS[wp.element].color}"><div class="wPic"><img src="${armPic(S.weapon)}" alt=""></div><div><b>${esc(wp.name)}</b><span>Level <em>${levelOf(S, S.weapon)}</em> · <em>${ELEMENTS[wp.element].name}</em> · ${S.weapons.length} weapon${S.weapons.length > 1 ? 's' : ''} <kbd>T</kbd></span></div></button>
      <h4>Armor</h4><div class="aSlots">${slot('head', 'Head')}${slot('chest', 'Chest')}${slot('legs', 'Legs')}${slot('feet', 'Feet')}</div>
      <p class="aNote">${nA ? `${nA} piece${nA > 1 ? 's' : ''} carried · armour <b>${AT.armor}</b>` : 'No armour found yet. Creatures sometimes leave a piece behind, and old chests hide better ones.'}</p>
      <button class="jBtn bagArmorBtn" id="jbArmor">Armor and fusion <kbd>G</kbd></button>`;
    $('jbArmor').onclick = () => { app.bus.emit('uiClick'); this.setTab('armor'); };
    $('jbArms').onclick = () => { app.bus.emit('uiClick'); this.arms.sel = S.weapon; this.setTab('arms'); };
    // the bags
    const have = Object.keys(S.items).filter(k => S.items[k] > 0 && ITEMS[k]);
    const cats = ['all', ...['consumables', 'materials', 'seeds', 'neon', 'sky', 'end', 'quest', 'collectibles'].filter(c => have.some(k => ITEMS[k].cat === c))];
    if (!cats.includes(this.bagCat)) this.bagCat = 'all';
    $('jbCats').innerHTML = cats.map(c => `<button class="bCat ${c === this.bagCat ? 'on' : ''}" data-c="${c}">${c === 'all' ? 'Everything' : CAT_NAMES[c]}</button>`).join('');
    $('jbCats').querySelectorAll('.bCat').forEach(b => b.onclick = () => { this.bagCat = b.dataset.c; app.bus.emit('uiClick'); this.renderBag(); });
    const list = have.filter(k => this.bagCat === 'all' || ITEMS[k].cat === this.bagCat);
    if (!list.includes(this.bagSel)) this.bagSel = list[0] || null;
    const cells = list.map(k => `<button class="bItem ${k === this.bagSel ? 'on' : ''}" data-k="${k}" style="--c:${ITEMS[k].color}">${GLYPH[ITEMS[k].icon] || G(`<circle cx="16" cy="16" r="10" fill="${ITEMS[k].color}"/>`)}<b>${S.items[k]}</b></button>`);
    while (cells.length < 24) cells.push('<div class="bItem empty"></div>');
    $('jbGrid').innerHTML = cells.join('');
    $('jbGrid').querySelectorAll('.bItem[data-k]').forEach(b => b.onclick = () => { this.bagSel = b.dataset.k; app.bus.emit('uiClick'); this.renderBag(); });
    const I = this.bagSel && ITEMS[this.bagSel];
    const P = app.player, canEat = I && I.heal && this.from !== 'title', full = P.hp >= P.maxHp && P.st >= P.maxSt;
    $('jbInfo').innerHTML = I ? `<div class="biPic" style="--c:${I.color}">${GLYPH[I.icon] || ''}</div><small>${CAT_NAMES[I.cat]}</small><h3>${esc(I.name)}</h3><p>${esc(I.desc)}</p><div class="biN">You have <b>${S.items[this.bagSel]}</b></div>`
      + (canEat ? `<button class="jBtn gold biEat" id="jbEat" ${full ? 'disabled' : ''}>${full ? 'Not hungry' : 'Eat one'}</button>` : '')
      : `<div class="biPic">${ICON.bag}</div><h3>Your bag</h3><p>Things you find, buy and win go here. Gloom creatures drop materials; traders buy them in Mossbrook and Aerie.</p>`;
    const eat = $('jbEat');
    if (eat) eat.onclick = () => {
      const k = this.bagSel; if (!(S.items[k] > 0) || full) return;
      S.items[k]--; P.hp = Math.min(P.maxHp, P.hp + I.heal); P.st = P.maxSt;
      app.bus.emit('eat', { id: k }); app.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 14, 1.6, { up: 1 });
      this.renderBag();
    };
  }

  // ---------- settings ----------
  renderSettings() {
    const app = this.app, st = app.settings;
    const qBtns = Object.keys(QUALITY).map(k => `<button class="jBtn ${st.quality === k ? 'gold' : ''}" data-q="${k}">${QUALITY[k].name}</button>`).join('');
    const changed = st.quality !== app.q;
    $('jsCol').innerHTML = `
      <h4>Graphics</h4><div class="sRow qRow">${qBtns}</div>
      <p class="sNote ${changed ? 'warn' : ''}">${changed ? 'The new quality is used after the game reloads.' : 'Lower quality runs faster on older computers.'}</p>
      ${changed ? '<button class="jBtn gold" id="jsReload">Save and reload now</button>' : ''}
      <h4>Mouse</h4>
      <label class="sRow"><span>Mouse speed</span><input type="range" id="jsSens" min="0.3" max="2.5" step="0.05" value="${st.sens}"><b id="jsSensV">${(+st.sens).toFixed(2)}</b></label>
      <label class="sRow"><span>Turn the mouse up and down the other way</span><input type="checkbox" id="jsInv" ${st.invertY ? 'checked' : ''}></label>
      <h4>Sound</h4>
      <label class="sRow"><span>Sound effects</span><input type="range" id="jsVol" min="0" max="1" step="0.05" value="${st.volume}"><b id="jsVolV">${Math.round(st.volume * 100)}%</b></label>
      <label class="sRow"><span>Music</span><input type="range" id="jsMus" min="0" max="1" step="0.05" value="${st.music}"><b id="jsMusV">${Math.round(st.music * 100)}%</b></label>
      <h4>Game</h4>
      <div class="sRow"><button class="jBtn" id="jsSave">Save the game now</button><span class="sNote" id="jsSaved">The game also saves by itself every half minute.</span></div>`;
    $('jsCol').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { st.quality = b.dataset.q; app.applySettings(); app.bus.emit('uiClick'); this.renderSettings(); });
    const rl = $('jsReload'); if (rl) rl.onclick = () => { if (app.state !== 'title') app.save(); app.applySettings(); location.reload(); };
    $('jsSens').oninput = (e) => { st.sens = +e.target.value; $('jsSensV').textContent = st.sens.toFixed(2); app.applySettings(); };
    $('jsInv').onchange = (e) => { st.invertY = e.target.checked; app.applySettings(); };
    $('jsVol').oninput = (e) => { st.volume = +e.target.value; $('jsVolV').textContent = Math.round(st.volume * 100) + '%'; app.applySettings(); };
    $('jsVol').onchange = () => app.bus.emit('uiClick');
    $('jsMus').oninput = (e) => { st.music = +e.target.value; $('jsMusV').textContent = Math.round(st.music * 100) + '%'; app.applySettings(); };
    $('jsSave').onclick = () => { app.save(); $('jsSaved').textContent = 'Saved.'; app.bus.emit('uiClick'); };
    const K = [['W A S D', 'Walk'], ['Mouse', 'Look around'], ['Space', 'Jump · again in the air to jump twice · hold to glide'], ['Shift', 'Dash · hold to sprint'], ['Left button', 'Attack (keep clicking for a combo)'], ['Right button', 'Hold for a charged blow (each kind of weapon has its own)'], ['Q', 'The special move of the weapon in your hand'], ['1 2 3', 'Change weapon (the mouse wheel does it too)'], ['T', 'Weapons: look at them, see their moves, pick what is in reach'], ['R', 'Drink a Dew Tonic'], ['E', 'Talk · read · plant · rest · ride · climb down'], ['H', 'Call Glimmerhorn (Nimbus in the Sky Isles, Sparrow in Neon City)'], ['B', 'Ask Byte for a hint (in Neon City, once Byte goes with you)'], ['C', 'Call the Lark (in Neon City, once it flies again)'], ['M', 'Map'], ['J', 'Quests'], ['I', 'Bag'], ['G', 'Armor: wear, compare and fuse'], ['Y', 'Steeds: who carries you, and what they can do'], ['Esc', 'Menu · skip a film · close this book']];
    $('jsKeys').innerHTML = `<h4>Keys</h4><table>${K.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>`;
  }
}

// ---------- drawing ----------
function label(ctx, text, x, y, size, color, small) {
  ctx.save();
  ctx.font = `${small ? 800 : 700} ${size}px ${small ? "'Nunito', sans-serif" : "'Cinzel', Georgia, serif"}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = small ? '0.5px' : (size * 0.18).toFixed(1) + 'px';
  ctx.lineJoin = 'round'; ctx.lineWidth = small ? 3.5 : 4; ctx.strokeStyle = 'rgba(28, 18, 8, .72)'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
}
function token(ctx, s, fill, ring = '#2a1a08') {
  ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = Math.max(1.6, s * 0.17); ctx.strokeStyle = ring; ctx.stroke();
}
function antlers(ctx, s, col) {
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.4, s * 0.16); ctx.lineCap = 'round';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * s * 0.15, s * 0.45); ctx.quadraticCurveTo(k * s * 0.2, -s * 0.1, k * s * 0.55, -s * 0.55); ctx.moveTo(k * s * 0.22, 0.05 * s); ctx.lineTo(k * s * 0.6, -s * 0.05); ctx.moveTo(k * s * 0.35, -s * 0.28); ctx.lineTo(k * s * 0.2, -s * 0.6); ctx.stroke(); }
}
export function glyph(ctx, kind, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0, 0, 0, .35)'; ctx.shadowBlur = s * 0.4; ctx.shadowOffsetY = s * 0.12;
  switch (kind) {
    case 'hero': {
      ctx.rotate(o.rot || 0);
      ctx.beginPath(); ctx.moveTo(0, -s * 1.05); ctx.lineTo(s * 0.78, s * 0.8); ctx.lineTo(0, s * 0.38); ctx.lineTo(-s * 0.78, s * 0.8); ctx.closePath();
      ctx.fillStyle = '#ffd66b'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 2.2; ctx.strokeStyle = '#3a2208'; ctx.stroke();
      break;
    }
    case 'village': {
      token(ctx, s, '#fff3d6'); ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.45); ctx.lineTo(-s * 0.5, -s * 0.05); ctx.lineTo(0, -s * 0.5); ctx.lineTo(s * 0.5, -s * 0.05); ctx.lineTo(s * 0.5, s * 0.45); ctx.closePath();
      ctx.fillStyle = '#d0703a'; ctx.fill(); ctx.fillStyle = '#5a2a10'; ctx.fillRect(-s * 0.12, s * 0.1, s * 0.24, s * 0.35);
      break;
    }
    case 'tree': {
      token(ctx, s, '#ffe08a', '#6a4010'); ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(-s * 0.1, -s * 0.05, s * 0.2, s * 0.6);
      ctx.beginPath(); ctx.arc(0, -s * 0.22, s * 0.48, 0, TAU); ctx.fillStyle = '#3f9a4a'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.12, 0, TAU); ctx.fillStyle = '#c070ff'; ctx.fill();
      break;
    }
    case 'shrine': {
      if (o.healed) {
        token(ctx, s, '#d8ffa8', '#2a5a1a'); ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#3a9a3a'; ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 0.1, s * 0.28, s * 0.14, -0.6, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.18, s * 0.28, s * 0.14, 0.6, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#3a9a3a'; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(0, -s * 0.15); ctx.stroke();
      } else {
        token(ctx, s, '#5a2496', '#1c0830'); ctx.shadowColor = 'transparent';
        ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.36, 0); ctx.lineTo(0, s * 0.5); ctx.lineTo(-s * 0.36, 0); ctx.closePath(); ctx.fillStyle = '#d8a8ff'; ctx.fill();
        if (o.sealed) { ctx.strokeStyle = '#1c0830'; ctx.lineWidth = s * 0.12; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95); ctx.lineTo(Math.cos(a) * s * 1.35, Math.sin(a) * s * 1.35); ctx.stroke(); } }
      }
      break;
    }
    case 'boss': token(ctx, s, '#7a2a6a', '#240818'); ctx.shadowColor = 'transparent'; antlers(ctx, s, '#f0d8ff'); break;
    case 'bossFree': token(ctx, s, '#ffe6a0', '#6a4010'); ctx.shadowColor = 'transparent'; antlers(ctx, s, '#8a5a1a'); break;
    case 'car': {
      token(ctx, s, '#2a1838', '#ff5fd2'); ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.ellipse(0, s * 0.14, s * 0.64, s * 0.26, 0, 0, TAU); ctx.fillStyle = '#f6f1ff'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -0.02 * s, s * 0.3, s * 0.26, 0, Math.PI, TAU); ctx.fillStyle = '#9ff6ff'; ctx.fill();
      ctx.fillStyle = '#7ff4ff'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * s * 0.36, s * 0.48, s * 0.17, s * 0.07, 0, 0, TAU); ctx.fill(); }
      break;
    }
    case 'rings': {
      token(ctx, s, '#1c1030', '#ffd66b'); ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1.6, s * 0.2); ctx.strokeStyle = '#ffd66b'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34, s * 0.56, 0, 0, TAU); ctx.stroke();
      break;
    }
    case 'dragon': {
      // a dragon seen from above: two wings, a long body and a cloud at the end of its tail
      token(ctx, s, '#dff1ff', '#3f78b0'); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#5f9fd8';
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.18); ctx.quadraticCurveTo(k * s * 0.34, -s * 0.5, k * s * 0.78, -s * 0.2); ctx.quadraticCurveTo(k * s * 0.56, -s * 0.1, k * s * 0.56, s * 0.14); ctx.quadraticCurveTo(k * s * 0.36, s * 0.0, k * s * 0.3, s * 0.2); ctx.quadraticCurveTo(k * s * 0.16, s * 0.06, 0, s * 0.16); ctx.fill(); }
      ctx.fillStyle = '#2f5f92'; ctx.beginPath(); ctx.ellipse(0, -s * 0.06, s * 0.12, s * 0.42, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.13, s * 0.17, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = s * 0.1; ctx.strokeStyle = '#2f5f92'; ctx.beginPath(); ctx.moveTo(0, s * 0.3); ctx.quadraticCurveTo(s * 0.12, s * 0.42, 0, s * 0.56); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, s * 0.58, s * 0.13, 0, TAU); ctx.fill();
      break;
    }
    // a small sun, just coming up over a cloud
    case 'page': {
      // a page out of his book (empty once its moment has been let go)
      token(ctx, s, o.done ? '#fff6e2' : '#ffd9a0'); ctx.shadowColor = 'transparent'; ctx.rotate(-0.12); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.rect(-s * 0.42, -s * 0.55, s * 0.84, s * 1.1); ctx.fill(); ctx.stroke();
      if (!o.done) { ctx.strokeStyle = '#4a2a8a'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 4; i++) { const y = -s * 0.32 + i * s * 0.22; ctx.moveTo(-s * 0.27, y); ctx.lineTo(s * (i === 3 ? 0.02 : 0.27), y); } ctx.stroke(); }
      break;
    }
    case 'keep': {
      // a stone with one of everything on it
      ctx.fillStyle = o.done ? '#d9c6b4' : '#ffce7a'; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -s * 0.72); ctx.lineTo(s * 0.62, 0); ctx.lineTo(0, s * 0.72); ctx.lineTo(-s * 0.62, 0); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke(); if (!o.done) { ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, TAU); ctx.fill(); }
      break;
    }
    case 'pearl': {
      token(ctx, s, '#3a2a5a', '#ffc46a'); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#ffc46a'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, s * 0.11);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1 + i / 6); ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.44, s * 0.16 + Math.sin(a) * s * 0.44); ctx.lineTo(Math.cos(a) * s * 0.66, s * 0.16 + Math.sin(a) * s * 0.66); ctx.stroke(); }
      ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(0, s * 0.16, s * 0.3, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = '#bfe0ff'; ctx.beginPath(); ctx.moveTo(-s * 0.56, s * 0.3); ctx.lineTo(s * 0.56, s * 0.3); ctx.stroke();
      break;
    }
    case 'beetle': {
      // a green hill with a horn, seen from the side
      token(ctx, s, '#eaf7c8', '#2f6a3a'); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#2b6a5e'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, s * 0.11);
      for (const k of [-0.34, 0, 0.34]) { ctx.beginPath(); ctx.moveTo(k * s, s * 0.2); ctx.lineTo((k * 1.15 - 0.03) * s, s * 0.52); ctx.stroke(); }
      ctx.fillStyle = '#5da845'; ctx.beginPath(); ctx.ellipse(s * 0.08, s * 0.22, s * 0.54, s * 0.5, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#1f7f78'; ctx.beginPath(); ctx.ellipse(-s * 0.5, s * 0.12, s * 0.17, s * 0.15, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = Math.max(1.2, s * 0.12); ctx.beginPath(); ctx.moveTo(-s * 0.58, s * 0.02); ctx.quadraticCurveTo(-s * 0.76, -s * 0.24, -s * 0.52, -s * 0.5); ctx.stroke();
      break;
    }
    case 'steed': token(ctx, s, '#fff4d6', '#6a4010'); ctx.shadowColor = 'transparent'; antlers(ctx, s, '#8a5a1a'); break;
    case 'chest': {
      token(ctx, s, '#ffe6a0', '#6a4010'); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#6a4010';
      ctx.beginPath(); ctx.roundRect(-s * 0.46, -s * 0.08, s * 0.92, s * 0.5, s * 0.08); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 0.46, -s * 0.12); ctx.quadraticCurveTo(0, -s * 0.66, s * 0.46, -s * 0.12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd66b'; ctx.fillRect(-s * 0.08, -s * 0.2, s * 0.16, s * 0.26);
      break;
    }
    case 'armor': {
      const c = o.color || '#ffffff'; token(ctx, s, '#141a2a', c); ctx.shadowColor = 'transparent'; ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(0, -s * 0.56); ctx.lineTo(s * 0.44, -s * 0.34); ctx.lineTo(s * 0.38, s * 0.16); ctx.quadraticCurveTo(0, s * 0.64, -s * 0.38, s * 0.16); ctx.lineTo(-s * 0.44, -s * 0.34); ctx.closePath(); ctx.fill();
      break;
    }
    // a sleeping weapon (its element's colour), and the place it was lifted from
    case 'arm': case 'armOff': {
      const off = kind === 'armOff', c = off ? '#8a90a0' : o.color || '#ffffff'; token(ctx, s, off ? '#2a2e3a' : '#101626', c); ctx.shadowColor = 'transparent'; ctx.save(); ctx.rotate(Math.PI / 4); ctx.fillStyle = c; ctx.globalAlpha *= off ? 0.6 : 1;
      ctx.beginPath(); ctx.moveTo(0, -s * 0.74); ctx.lineTo(s * 0.13, -s * 0.52); ctx.lineTo(s * 0.13, s * 0.2); ctx.lineTo(-s * 0.13, s * 0.2); ctx.lineTo(-s * 0.13, -s * 0.52); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.36, s * 0.2, s * 0.72, s * 0.13); ctx.fillRect(-s * 0.07, s * 0.33, s * 0.14, s * 0.3); ctx.restore();
      break;
    }
    case 'camp': {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? s * 0.5 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = '#b02a7a'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#2a0618'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.28, 0, TAU); ctx.fillStyle = '#ffd0f0'; ctx.fill();
      break;
    }
    case 'quest': {
      const c = o.side ? '#8fdcff' : '#ffd66b';
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.8, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 2; ctx.strokeStyle = '#2a1a08'; ctx.stroke();
      ctx.fillStyle = '#2a1a08'; ctx.fillRect(-s * 0.09, -s * 0.5, s * 0.18, s * 0.58); ctx.fillRect(-s * 0.09, s * 0.22, s * 0.18, s * 0.18);
      break;
    }
    case 'pin': {
      ctx.beginPath(); ctx.moveTo(0, s * 1.1); ctx.bezierCurveTo(-s * 0.2, s * 0.4, -s * 0.75, s * 0.1, -s * 0.75, -s * 0.35); ctx.arc(0, -s * 0.35, s * 0.75, Math.PI, 0); ctx.bezierCurveTo(s * 0.75, s * 0.1, s * 0.2, s * 0.4, 0, s * 1.1);
      ctx.fillStyle = '#ff5d6e'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 1.8; ctx.strokeStyle = '#4a0a14'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -s * 0.35, s * 0.28, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      break;
    }
    default: {
      const P = { nest: ['#e8dcc8', '#5a3a2a'], bones: ['#fff6e0', '#7a6440'], moon: ['#2c2a6a', '#cfd6ff'], bell: ['#eef4ff', '#a87a20'], lamp: ['#ffe6b0', '#7a4a18'], portal: ['#c8ffd8', '#13582e'], harp: ['#eaf4ff', '#2a4a7a'], harpOn: ['#fff2b0', '#7a5410'], relay: ['#e4dcff', '#3a2a6a'], relayOn: ['#c8ffe0', '#0c6a3c'], stump: ['#b0804e', '#3a2410'], oak: ['#fff0b0', '#2f6a1e'], cradle: ['#efe6cf', '#6a5a30'], keep: ['#ffe6a8', '#5a4018'], ruins: ['#d4d0c4', '#4a463c'], fall: ['#bfeeff', '#1a5a8a'], isle: ['#f4dc96', '#6a5420'], farm: ['#ffe08a', '#7a5a10'], cave: ['#6a6070', '#1a141e'], vortex: ['#6a2aa8', '#1c0830'], lift: ['#b8ffe6', '#0c5a44'], train: ['#d8ecff', '#1a3a7a'], lab: ['#e8fff0', '#1c6a3a'], wheel: ['#ffd0f0', '#7a1a5a'] }[kind] || ['#eee', '#333'];
      token(ctx, s, P[0], P[1]); ctx.shadowColor = 'transparent'; ctx.fillStyle = P[1]; ctx.strokeStyle = P[1]; ctx.lineWidth = Math.max(1.4, s * 0.15);
      if (kind === 'stump') { ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.3, 0, 0, TAU); ctx.fill(); }
      else if (kind === 'oak') { ctx.fillRect(-s * 0.09, -s * 0.05, s * 0.18, s * 0.52); ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.46, s * 0.34, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd25a'; for (const [dx, dy] of [[-0.2, -0.14], [0.22, -0.26], [0.04, 0.0]]) { ctx.beginPath(); ctx.arc(dx * s, dy * s, s * 0.085, 0, TAU); ctx.fill(); } }
      else if (kind === 'cradle') { for (let q = 0; q < 7; q++) { const a = q / 7 * TAU - Math.PI / 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36, s * 0.085, s * 0.13, a + Math.PI / 2, 0, TAU); ctx.fill(); } }
      else if (kind === 'keep') { ctx.beginPath(); ctx.moveTo(-s * 0.32, s * 0.48); ctx.lineTo(-s * 0.26, -s * 0.36); ctx.lineTo(-s * 0.12, -s * 0.24); ctx.lineTo(s * 0.02, -s * 0.52); ctx.lineTo(s * 0.14, -s * 0.3); ctx.lineTo(s * 0.26, -s * 0.12); ctx.lineTo(s * 0.32, s * 0.48); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.13, s * 0.48); ctx.lineTo(-s * 0.13, s * 0.18); ctx.arc(0, s * 0.18, s * 0.13, Math.PI, 0); ctx.lineTo(s * 0.13, s * 0.48); ctx.closePath(); ctx.fillStyle = '#ffd25a'; ctx.fill(); }
      else if (kind === 'ruins') { for (const dx of [-0.35, 0, 0.35]) ctx.fillRect(dx * s - s * 0.08, -s * 0.4, s * 0.16, s * 0.8); }
      else if (kind === 'fall') { ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.quadraticCurveTo(s * 0.45, s * 0.1, 0, s * 0.45); ctx.quadraticCurveTo(-s * 0.45, s * 0.1, 0, -s * 0.5); ctx.fill(); }
      else if (kind === 'portal') { ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.45); ctx.lineTo(-s * 0.36, -s * 0.05); ctx.quadraticCurveTo(-s * 0.34, -s * 0.5, 0, -s * 0.62); ctx.quadraticCurveTo(s * 0.34, -s * 0.5, s * 0.36, -s * 0.05); ctx.lineTo(s * 0.36, s * 0.45); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, s * 0.2, s * 0.36, 0, 0, TAU); ctx.fillStyle = '#3ddc78'; ctx.fill(); }
      else if (kind === 'harp' || kind === 'harpOn') { ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.45); ctx.quadraticCurveTo(-s * 0.4, -s * 0.4, s * 0.1, -s * 0.5); ctx.quadraticCurveTo(s * 0.4, -s * 0.2, s * 0.3, s * 0.45); ctx.closePath(); ctx.stroke(); ctx.lineWidth = Math.max(0.8, s * 0.06); for (const dx of [-0.12, 0.02, 0.16]) { ctx.beginPath(); ctx.moveTo(dx * s, -s * 0.38); ctx.lineTo(dx * s, s * 0.42); ctx.stroke(); } }
      else if (kind === 'relay' || kind === 'relayOn') { ctx.fillRect(-s * 0.07, -s * 0.42, s * 0.14, s * 0.84); ctx.fillRect(-s * 0.32, s * 0.36, s * 0.64, s * 0.12); ctx.lineWidth = Math.max(1, s * 0.1); for (const y of [-0.22, 0.02, 0.24]) { ctx.beginPath(); ctx.ellipse(0, y * s, s * 0.26, s * 0.08, 0, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -s * 0.48, s * 0.13, 0, TAU); ctx.fillStyle = kind === 'relayOn' ? '#3dff8a' : '#a24bff'; ctx.fill(); }
      else if (kind === 'nest') { ctx.beginPath(); ctx.ellipse(0, s * 0.15, s * 0.5, s * 0.24, 0, 0, TAU); ctx.stroke(); for (const dx of [-0.16, 0.16]) { ctx.beginPath(); ctx.ellipse(dx * s, -s * 0.05, s * 0.15, s * 0.2, 0, 0, TAU); ctx.fillStyle = '#fff4dc'; ctx.fill(); ctx.stroke(); } }
      else if (kind === 'bones') { ctx.lineCap = 'round'; for (const dx of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(dx * s - s * 0.12, s * 0.4); ctx.quadraticCurveTo(dx * s - s * 0.2, -s * 0.36, dx * s + s * 0.14, -s * 0.4); ctx.stroke(); } }
      else if (kind === 'moon') { ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0.6, TAU - 0.6); ctx.quadraticCurveTo(-s * 0.12, 0, s * 0.38, s * 0.26); ctx.fill(); }
      else if (kind === 'bell') { ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.28); ctx.quadraticCurveTo(-s * 0.26, s * 0.12, -s * 0.26, -s * 0.12); ctx.quadraticCurveTo(-s * 0.24, -s * 0.46, 0, -s * 0.48); ctx.quadraticCurveTo(s * 0.24, -s * 0.46, s * 0.26, -s * 0.12); ctx.quadraticCurveTo(s * 0.26, s * 0.12, s * 0.44, s * 0.28); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, s * 0.4, s * 0.1, 0, TAU); ctx.fill(); }
      else if (kind === 'lamp') { ctx.beginPath(); ctx.roundRect(-s * 0.24, -s * 0.3, s * 0.48, s * 0.68, s * 0.12); ctx.stroke(); ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.13, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.12, Math.PI, 0); ctx.stroke(); }
      else if (kind === 'isle') { ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.3, 0, TAU); ctx.fillStyle = '#3a9a4a'; ctx.fill(); }
      else if (kind === 'farm') { ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(0, -s * 0.5); for (let i = 0; i < 3; i++) { ctx.moveTo(0, -s * 0.3 + i * s * 0.25); ctx.lineTo(-s * 0.3, -s * 0.5 + i * s * 0.25); ctx.moveTo(0, -s * 0.3 + i * s * 0.25); ctx.lineTo(s * 0.3, -s * 0.5 + i * s * 0.25); } ctx.stroke(); }
      else if (kind === 'lift') { ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.34, -s * 0.12); ctx.lineTo(-s * 0.34, -s * 0.12); ctx.closePath(); ctx.fill(); ctx.fillRect(-s * 0.12, -s * 0.14, s * 0.24, s * 0.62); }
      else if (kind === 'train') { ctx.beginPath(); ctx.roundRect(-s * 0.36, -s * 0.45, s * 0.72, s * 0.7, s * 0.18); ctx.fill(); ctx.fillStyle = '#d8ecff'; ctx.fillRect(-s * 0.24, -s * 0.32, s * 0.48, s * 0.24); ctx.fillStyle = P[1]; ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.5); ctx.lineTo(-s * 0.15, s * 0.28); ctx.moveTo(s * 0.3, s * 0.5); ctx.lineTo(s * 0.15, s * 0.28); ctx.stroke(); }
      else if (kind === 'lab') { ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.5); ctx.lineTo(s * 0.12, -s * 0.5); ctx.lineTo(s * 0.12, -s * 0.1); ctx.lineTo(s * 0.4, s * 0.45); ctx.lineTo(-s * 0.4, s * 0.45); ctx.lineTo(-s * 0.12, -s * 0.1); ctx.closePath(); ctx.fill(); }
      else if (kind === 'wheel') { ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.4, 0, TAU); ctx.stroke(); for (let q = 0; q < 4; q++) { const a = q / 4 * Math.PI; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.4, -s * 0.05 + Math.sin(a) * s * 0.4); ctx.lineTo(-Math.cos(a) * s * 0.4, -s * 0.05 - Math.sin(a) * s * 0.4); ctx.stroke(); } }
      else if (kind === 'cave') { ctx.beginPath(); ctx.moveTo(-s * 0.45, s * 0.4); ctx.lineTo(-s * 0.45, 0); ctx.arc(0, 0, s * 0.45, Math.PI, 0); ctx.lineTo(s * 0.45, s * 0.4); ctx.closePath(); ctx.fill(); }
      if (o.sealed && (kind === 'harp' || kind === 'relay')) { ctx.fillStyle = '#7a3ac8'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.18) * s * 0.92, Math.sin(a - 0.18) * s * 0.92); ctx.lineTo(Math.cos(a) * s * 1.42, Math.sin(a) * s * 1.42); ctx.lineTo(Math.cos(a + 0.18) * s * 0.92, Math.sin(a + 0.18) * s * 0.92); ctx.fill(); } }
      if (kind === 'vortex') { ctx.strokeStyle = '#e0b0ff'; ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.42, r = s * 0.06 + i * s * 0.012; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); }
    }
  }
  ctx.restore();
}

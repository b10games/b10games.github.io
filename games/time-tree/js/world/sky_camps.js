// Where the Gloom's creatures are in the Sky Isles (a list by itself: the world keeps the sleeping weapons away from
// them, and game/sky_systems.js puts the creatures there).
// where the creatures are. A camp with a zone stays empty once that patch of Gloom is healed; the others
// come back a while after they are driven off (somewhere to find feathers, wool and scales)
export const SKY_CAMPS = [
  // guarding the five silent harps
  { id: 'sky-dawn', x: 238, z: -175, r: 9, list: [['gloomling', 3]], zone: 'dawn', wake: 95 },
  { id: 'sky-sun', x: -360, z: 520, r: 10, list: [['gloomling', 2], ['harrier', 1]], zone: 'sun' },
  { id: 'sky-glass', x: -780, z: -150, r: 10, list: [['shardling', 2]], zone: 'glass' },
  { id: 'sky-gale', x: 735, z: -310, r: 10, list: [['stormling', 2], ['harrier', 1]], zone: 'gale' },
  { id: 'sky-gold', x: 760, z: 620, r: 10, list: [['harrier', 2], ['gloomling', 1]], zone: 'gold' },
  // the dark places
  { id: 'sky-storm-a', x: 900, z: -440, r: 22, list: [['stormling', 3]], zone: 'storm' },
  { id: 'sky-storm-b', x: 990, z: -540, r: 22, list: [['harrier', 2], ['stormling', 1]], zone: 'storm' },
  { id: 'sky-hollows-a', x: -662, z: -446, r: 18, list: [['shardling', 3]], zone: 'hollows' },
  { id: 'sky-hollows-b', x: -600, z: -330, r: 18, list: [['murkwisp', 2], ['gloomling', 2]], zone: 'hollows' },
  { id: 'sky-rook-a', x: -1030, z: 170, r: 18, list: [['gloomling', 4]], zone: 'rookery' },
  { id: 'sky-rook-b', x: -1075, z: 95, r: 12, list: [['brute', 1], ['gloomling', 2]], zone: 'rookery', keeps: 'aria-rookery' },
  // out in the open
  { id: 'sky-sunfield', x: -620, z: 330, r: 26, list: [['harrier', 2]], respawn: 120 },
  { id: 'sky-orchard', x: 880, z: 470, r: 20, list: [['harrier', 1], ['gloomling', 2]], zone: 'gold' },
  { id: 'sky-shards', x: -700, z: -430, r: 16, list: [['shardling', 2]], respawn: 140 },
  { id: 'sky-squall', x: 880, z: -400, r: 18, list: [['stormling', 2]], respawn: 140 }
];

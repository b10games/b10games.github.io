// Everything the hero can carry: what it is called, which bag it goes in and what it says when you look
// at it. Weapons and armour have their own lists (weapons.js, armor.js).
export const CATS = ['weapons', 'armor', 'materials', 'seeds', 'neon', 'sky', 'consumables', 'quest', 'mount', 'collectibles'];
export const CAT_NAMES = { weapons: 'Weapons', armor: 'Armor', materials: 'Materials', seeds: 'Seeds', neon: 'Neon Tech', sky: 'Sky Relics', consumables: 'Consumables', quest: 'Quest Items', mount: 'Mount Gear', collectibles: 'Collectibles' };
export const ITEMS = {
  // things to use
  dew: { name: 'Dew Tonic', cat: 'consumables', icon: 'drop', color: '#7fe3ff', desc: 'Morning dew from the Sunpetal Meadows, bottled with a sprig of mint. Heals 45 health (R).' },
  honeybread: { name: 'Honey Bread', cat: 'consumables', icon: 'bread', color: '#ffc861', desc: 'Still warm from Mossbrook\'s oven. Heals 25 health and fills your stamina.' },
  // what creatures leave behind (for crafting and the smith)
  gloomdust: { name: 'Gloom Dust', cat: 'materials', icon: 'dust', color: '#b98bff', desc: 'What is left of a Gloomling: dark dust that glitters like a night sky. Bramble the smith can temper it.' },
  thornhide: { name: 'Thornback Hide', cat: 'materials', icon: 'hide', color: '#c9a06a', desc: 'A tough hide grown through with thorns. Good for armour that bites back.' },
  wispglass: { name: 'Wisp Glass', cat: 'materials', icon: 'glass', color: '#e3a6ff', desc: 'A Murkwisp\'s mask, hardened into violet glass when its Gloom burst.' },
  gloomheart: { name: 'Gloom Heart', cat: 'materials', icon: 'heart', color: '#ff6bd5', desc: 'A dark ember that still beats faintly. Found inside a Gloomling Brute.' },
  glowcap: { name: 'Glowcap', cat: 'materials', icon: 'shroom', color: '#8ff0ff', desc: 'A mushroom that glows soft blue. Grows in the damp shade of Whisperwood.' },
  heartwood: { name: 'Heartwood', cat: 'materials', icon: 'wood', color: '#e0a060', desc: 'Golden wood from a fallen branch of the Time Tree. Warm to the touch.' },
  // seeds
  timeseed: { name: 'Timeseed', cat: 'seeds', icon: 'seed', color: '#ffd66b', desc: 'A seed of the Time Tree, glowing gold. Plant it in a Root Shrine to drive the Gloom away.' },
  // story
  lantern: { name: 'Festival Lantern', cat: 'quest', icon: 'lantern', color: '#ffb05a', desc: 'A paper lantern for the Lantern Lights. Pip and Posy lost a few around the meadows.' },
  lure: { name: 'Lucky Lure', cat: 'quest', icon: 'lure', color: '#ff8a5a', desc: 'Old Fennick\'s lucky fishing lure: a little copper fish with one glass eye. It has caught forty years of supper.' },
  oldmap: { name: 'Juni\'s Scout Map', cat: 'quest', icon: 'map', color: '#e8d6a8', desc: 'Juniper\'s hand-drawn map of the forest, covered in notes and paw prints.' },
  // little treasures
  starshell: { name: 'Starshell', cat: 'collectibles', icon: 'shell', color: '#ffe9a8', desc: 'A spiral shell with a tiny star inside. Old Fennick collects them.' },
  beanstone: { name: 'Ancient Beanstone', cat: 'collectibles', icon: 'stone', color: '#a6e3c8', desc: 'A smooth stone carved with a bean that wears a crown. Who made these?' }
};

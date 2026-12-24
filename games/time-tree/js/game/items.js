// Everything the hero can carry: what it is called, which bag it goes in and what it says when you look
// at it. Weapons and armour have their own lists (weapons.js, armor.js).
export const CATS = ['weapons', 'armor', 'materials', 'seeds', 'neon', 'sky', 'end', 'consumables', 'quest', 'mount', 'collectibles'];
export const CAT_NAMES = { weapons: 'Weapons', armor: 'Armor', materials: 'Materials', seeds: 'Seeds', neon: 'Neon Tech', sky: 'Sky Relics', end: 'Last Evening', consumables: 'Consumables', quest: 'Quest Items', mount: 'Mount Gear', collectibles: 'Collectibles' };
export const ITEMS = {
  // things to use
  dew: { name: 'Dew Tonic', cat: 'consumables', icon: 'drop', color: '#7fe3ff', desc: 'Morning dew from the Sunpetal Meadows, bottled with a sprig of mint. Heals 45 health (R).' },
  honeybread: { name: 'Honey Bread', cat: 'consumables', icon: 'bread', color: '#ffc861', heal: 25, desc: 'Still warm from Mossbrook\'s oven. Heals 25 health and fills your stamina.' },
  // what creatures leave behind (for crafting and the smith)
  gloomdust: { name: 'Gloom Dust', cat: 'materials', icon: 'dust', color: '#b98bff', desc: 'What is left of a Gloomling: dark dust that glitters like a night sky. Bramble the smith can temper it.' },
  thornhide: { name: 'Thornback Hide', cat: 'materials', icon: 'hide', color: '#c9a06a', desc: 'A tough hide grown through with thorns. Good for armour that bites back.' },
  wispglass: { name: 'Wisp Glass', cat: 'materials', icon: 'glass', color: '#e3a6ff', desc: 'A Murkwisp\'s mask, hardened into violet glass when its Gloom burst.' },
  gloomheart: { name: 'Gloom Heart', cat: 'materials', icon: 'heart', color: '#ff6bd5', desc: 'A dark ember that still beats faintly. Found inside a Gloomling Brute.' },
  glowcap: { name: 'Glowcap', cat: 'materials', icon: 'shroom', color: '#8ff0ff', desc: 'A mushroom that glows soft blue. Grows in the damp shade of Whisperwood and along the edge of Gloomfen. The patches grow back.' },
  heartwood: { name: 'Heartwood', cat: 'materials', icon: 'wood', color: '#e0a060', desc: 'Golden wood from a fallen branch of the Time Tree. Warm to the touch. A branch lies by every place you heal, and at the foot of the Tree in every age a new one falls now and then.' },
  cloudbread: { name: 'Cloudbread', cat: 'consumables', icon: 'cloudbread', color: '#fff4dc', heal: 30, desc: 'Bo\'s bread from Aerie, so light it tries to float off the plate. Heals 30 health and fills your stamina.' },
  // the sky's materials
  stormwool: { name: 'Stormwool', cat: 'materials', icon: 'wool', color: '#c8d8ff', desc: 'Soft grey wool from a Stormling\'s back. It crackles when you squeeze it. Mabbin the weaver of Aerie spins it into blankets.' },
  galefeather: { name: 'Gale Feather', cat: 'materials', icon: 'feather', color: '#9fe0ff', desc: 'A long blue feather from a Gale Harrier. It still pulls a little towards the wind. Corra makes kite tails from them.' },
  shardscale: { name: 'Shardscale', cat: 'materials', icon: 'scale', color: '#bff8ff', desc: 'A crystal scale shed by a Shardling. Light shines through it in every colour.' },
  // what the city's machines leave behind
  larkkey: { name: 'Lark Key', cat: 'neon', icon: 'key', color: '#e8c060', desc: 'Vesper\'s key to the Lark, her old flying car: a little brass lark on a ring. It goes in the car\'s nose, on its pad by the yard of Kade Labs.' },
  gravcore: { name: 'Gravity Core', cat: 'neon', icon: 'cell', color: '#8ff0ff', desc: 'AEGIS\'s spare gravity core: a heavy sphere of cyan light that hums and tugs at the air round it. It is what keeps the guardian floating. Rook the mechanic could make something wonderful with it.' },
  gravcoreshard: { name: 'Gravcore Shard', cat: 'neon', icon: 'cell', color: '#6fd8ff', desc: 'A splinter of the core that lets a Sentinel stand up. It is much heavier than it looks, but only sideways. Rook and Bramble both know what to do with it.' },
  circuit: { name: 'Glitched Circuit', cat: 'neon', icon: 'chip', color: '#7dffb0', desc: 'A circuit board from a Glitch Drone. The Gloom has scrawled violet lines over its tracks, but the chips still work.' },
  scrap: { name: 'Scrap Plating', cat: 'neon', icon: 'scrap', color: '#c8ccd8', desc: 'A bent plate of a Scrap Hound\'s armour. Light, and tougher than steel.' },
  holoshard: { name: 'Holo Shard', cat: 'neon', icon: 'pixel', color: '#8ff0ff', desc: 'A cube of frozen light left when a Holo-Wisp burst. It shows a different picture from every side.' },
  cell: { name: 'Viridian Cell', cat: 'neon', icon: 'cell', color: '#7dffb0', desc: 'A spark of the Time Tree\'s green light in a cell of glass, made at Kade Labs. Plug it into a dead Heartline Relay to bring a district\'s light back.' },
  noodles: { name: 'Noodle Bowl', cat: 'consumables', icon: 'noodles', color: '#ff9ac0', heal: 40, desc: 'Juno Vale\'s glow-noodles from Lumen Row, in a paper bowl with a pink lid. Heals 40 health and fills your stamina.' },
  // seeds and sky relics
  aria: { name: 'Aria Crystal', cat: 'sky', icon: 'crystal', color: '#8ff4ff', desc: 'A crystal that hums one long, clear note. Set it in a silent Windharp to make it sing again.' },
  plume: { name: 'Halcyon\'s Plume', cat: 'sky', icon: 'plume', color: '#7fe6ff', desc: 'A long blue feather of the first kingfisher, warm as a held hand. Every wind knows it: with it you sink slower, gliding costs half the stamina, and rising air lifts you higher.' },
  sunpearl: { name: 'Sunpearl', cat: 'sky', icon: 'sun', color: '#ffc46a', desc: 'As warm as new bread, and it never cools. Inside it the sun is just coming up, over and over again. Two dragon eggs on the Roost have waited two hundred years for this.' },
  timeseed: { name: 'Timeseed', cat: 'seeds', icon: 'seed', color: '#ffd66b', desc: 'A seed of the Time Tree, glowing gold. Plant it in a Root Shrine to drive the Gloom away.' },
  // story
  lantern: { name: 'Festival Lantern', cat: 'quest', icon: 'lantern', color: '#ffb05a', desc: 'A paper lantern for the Lantern Lights. Pip and Posy lost a few around the meadows.' },
  lure: { name: 'Lucky Lure', cat: 'quest', icon: 'lure', color: '#ff8a5a', desc: 'Old Fennick\'s lucky fishing lure: a little copper fish with one glass eye. It has caught forty years of supper.' },
  stormkite: { name: 'A Very Brave Kite', cat: 'quest', icon: 'kite', color: '#ffb35a', desc: 'A red and yellow kite out of Halcyon\'s nest. One corner is chewed. It smells faintly of jam. Somebody on the kite dock of Aerie must be missing it.' },
  oldmap: { name: 'Juni\'s Scout Map', cat: 'quest', icon: 'map', color: '#e8d6a8', desc: 'Juniper\'s hand-drawn map of the forest, covered in notes and paw prints.' },
  // little treasures
  mayorkey: { name: 'Key to the Town', cat: 'collectibles', icon: 'key', color: '#ffd98a', desc: 'Made of brass and four hundred years of lake. It opens nothing: Old Glimmer has no locks left, and only one door, and that one is always open. That is rather the point of it.' },
  breathmoss: { name: 'Breathmoss', cat: 'quest', icon: 'seed', color: '#a6ffb0', desc: 'Old Tolly\'s. A cushion of moss that breathes for you under water: swim, and hold C to dive.' },
  tacklebox: { name: 'Grandad Fennick\'s Tackle Box', cat: 'quest', icon: 'lure', color: '#6fc79a', desc: 'From a boat at the bottom of Lake Glimmer. Its name was TOLD YOU SO. There is a note in the lid.' },
  starshell: { name: 'Starshell', cat: 'collectibles', icon: 'shell', color: '#ffe9a8', desc: 'A spiral shell with a tiny star inside. Old Fennick collects them.' },
  beanstone: { name: 'Ancient Beanstone', cat: 'collectibles', icon: 'stone', color: '#a6e3c8', desc: 'A smooth stone carved with a bean that wears a crown. Who made these?' }
};

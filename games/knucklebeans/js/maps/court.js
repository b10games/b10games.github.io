// Map 3: down into the sea, to the court that stayed when the castle sank. (MAPS.md 2 says what every field means.)
export default {
  id: 'court', name: 'THE DROWNED COURT', text: 'The sea took the castle. The court stayed.', colors: ['#6ff2e6', '#1a6f9c', '#0b1440'],
  props: 'props_court', tunes: 'court', code: true, bounds: [-80, -496, 138, 72], seat: [24, -40, -473], lobby: [-3, 3.5, 66, 5.2],
  regions: [
    { id: 'coral', name: 'Coral Gardens', mood: 'coral', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8], sign: ['#fff4d6', '#ff7f9a'], hill: ['#9df5e2', '#1f9ab0', 172],
      deck: { top: ['#e6d6b4', '#f3e6c4', '#d9b8a0'], side: '#c08a80', low: '#7a5a78', rail: ['#ff7f9a', '#ffb06a'], glow: '#8ffff0' } },
    { id: 'kelp', name: 'Kelp Cathedral', mood: 'kelp', at: [62, -12, -138], radius: 50, entry: [-14, 35], boss: [2, -4], sign: ['#f4ffc4', '#5fd07a'], hill: ['#7fd68a', '#14645c', 132],
      deck: { top: ['#8fae9a', '#a8c4a8', '#6f9a86'], side: '#4f7a74', low: '#22444c', rail: ['#d8c46a', '#a8c4a8'], glow: '#e6ff9a' } },
    { id: 'wreck', name: 'The Wreckyard', short: 'Wreckyard', mood: 'wreck', at: [-6, -26, -274], radius: 50, entry: [17, 34], boss: [2, -4], sign: ['#dcefff', '#7a8fc4'], hill: ['#8fa8d0', '#2c3f74', 100],
      deck: { top: ['#6f5a58', '#8a6e60', '#5a6a80'], side: '#4a3e4c', low: '#242846', rail: ['#c9a35a', '#6f7fa0'], glow: '#9dffc0' } },
    { id: 'abyss', name: 'The Abyss Throne', short: 'The Abyss', mood: 'abyss', at: [24, -40, -422], radius: 50, entry: [-8, 37], boss: [0, -10], sign: ['#ffe9f6', '#c46bff'], hill: ['#c7a4ff', '#2a2470', 70],
      deck: { top: ['#8a86c4', '#b4aede', '#6a68ac'], side: '#4c4a92', low: '#1e1e54', rail: ['#f0c86a', '#ffe0f0'], glow: '#7ff6ff' } },
  ],
  bridges: [{ bow: 4, half: 3.2 }, { bow: -4, half: 3.2 }, { bow: 4, half: 3.2 }],
  moods: {
    coral: { sun: [-.35, .85, .35], sunCol: '#e8fff0', sunPow: 2.7, top: '#8ff4ea', mid: '#2fbccb', low: '#1c93b4', ground: '#8fd6c4', fog: '#3fbccc', fogNear: 28, fogFar: 230, amb: 1.05, rim: '#d8fff6', rimPow: .45, exposure: .98 },
    kelp:  { sun: [.30, .88, .30], sunCol: '#e6ffb0', sunPow: 2.4, top: '#7fd890', mid: '#1f8074', low: '#0f5660', ground: '#4f9a80', fog: '#1f7a74', fogNear: 24, fogFar: 190, amb: 1.0, rim: '#d0ff9a', rimPow: .5, exposure: 1.04 },
    wreck: { sun: [-.40, .82, -.30], sunCol: '#a8c8ff', sunPow: 2.1, top: '#2f5f9a', mid: '#183a70', low: '#0f2350', ground: '#3a5080', fog: '#1a3a6c', fogNear: 22, fogFar: 175, amb: 1.05, rim: '#8fc4ff', rimPow: .6, exposure: 1.12 },
    abyss: { sun: [.35, .85, .35], sunCol: '#c8b8ff', sunPow: 2.0, top: '#120c3a', mid: '#0a0a2e', low: '#1c1450', ground: '#3a3a86', fog: '#120f40', fogNear: 26, fogFar: 200, amb: 1.1, rim: '#7ff0ff', rimPow: .75, exposure: 1.16 },
  },
  sky: {
    figure: { file: 'far_octavia', eyes: '#ff8fe0', far: [-60, -10, -620], lift: 6, size: 3, turn: .08, mount: 'pearl', until: 1.75 }, far: 'far_court',
    air: [{ c: ['#e6fffa', '#a8f6f0'], s: .10, v: [.05, .85, .05], w: .9, k: 1.2, shape: 'bubble', own: 1 }, { c: ['#e8ffb8', '#9df0b0'], s: .08, v: [.05, .60, .05], w: 1.1, k: 1.1, shape: 'bubble', own: 1 }, { c: ['#b8d0f0', '#8fa8d0'], s: .035, v: [.12, -.18, .1], w: 1.4, k: 1.0, shape: 'spark', own: 1 }, { c: ['#7ff6ff', '#ff8fe0'], s: .05, v: [.06, .22, .05], w: 1.8, k: 2.6, shape: 'spark', blink: 1.2, own: 1 }],
  },
  bosses: ['pinchalot', 'puffmajor', 'oldgloom', 'octavia'], foes: [], small: 'nibblet',
  menu: [
    [['nibblet', 10, 0], ['reefcrab', 4, 30], ['urchin', 3, 60], ['clamjaw', 1.6, 100]],
    [['nibblet', 7, 0], ['jellybell', 3, 0], ['deepfin', 4, 25], ['clamjaw', 2.4, 45], ['coralfist', 1.4, 80], ['reefcrab', 2, 0]],
    [['nibblet', 6, 0], ['deepfin', 4, 0], ['urchin', 4, 0], ['dredger', 1.8, 25], ['clamjaw', 2, 0], ['jellybell', 3, 30], ['reefcrab', 2, 0]],
    [['dredger', 2.4, 0], ['jellybell', 4, 0], ['nibblet', 6, 0], ['coralfist', 2, 0], ['deepfin', 4, 0], ['clamjaw', 2, 0], ['urchin', 3, 0]],
  ],
  beside: [['nibblet'], ['nibblet', 'urchin'], ['nibblet'], ['nibblet']],
  swarm: [['nibblet', 'urchin'], ['nibblet', 'deepfin', 'reefcrab'], ['nibblet', 'urchin'], ['nibblet', 'deepfin']],
  champ: [['clamjaw', 'reefcrab', 'urchin'], ['coralfist', 'jellybell', 'clamjaw'], ['dredger', 'deepfin', 'clamjaw'], ['dredger', 'coralfist', 'jellybell']],
  music: ['court1', 'court2', 'court3', 'court4'],
  words: {
    rage: ['The Empress is losing her patience', 'ov_roar'], won: 'The tide has turned', lost: ['THE SEA KEEPS IT', 'This time'],
    end: 'THE COURT IS ADJOURNED', endText: 'She gives back everything she ever took. It takes her all eight arms.', lostText: 'The Empress has not even stood up.',
  },
};

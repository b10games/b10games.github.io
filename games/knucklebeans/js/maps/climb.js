// Map 1: up the mountain to the Unfinished King. A map file is only data (SPEC.md 15 says what every field means).
export default {
  id: 'climb', name: 'KING\'S CLIMB', text: 'Up the mountain, to the King who never gets done.', colors: ['#ffc83d', '#c3502c', '#2b2160'],
  props: 'world_props', bounds: [-72, -506, 160, 72], seat: [30, 44, -483], lobby: [-3, 3.5, 66, 5.2],
  regions: [
    { id: 'dawn', name: 'Dawnfield', mood: 'dawn', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8], sign: ['#fff3dc', '#ff8d85'], hill: ['#b6e07a', '#4f9c5c', 70],
      deck: { top: ['#a98a6b', '#b89a78', '#6c9658'], side: '#8d6650', low: '#7a4d42', rail: ['#d9736b', '#d9c09a'], glow: '#ffe76a' } },
    { id: 'gorge', name: 'Amber Gorge', mood: 'gorge', at: [50, 14, -144], radius: 50, entry: [-13, 38], boss: [2, -2], sign: ['#f8dca6', '#e0702f'], hill: ['#ffc06a', '#b8542c', 100],
      deck: { top: ['#b87f57', '#a4633f', '#c79a6c'], side: '#8f3d28', low: '#6a2836', rail: ['#2fa79a', '#e0bd88'], glow: '#3df0e6' } },
    { id: 'glass', name: 'Glasspeak', mood: 'glass', at: [88, 30, -290], radius: 50, entry: [-10, 38], boss: [2, -4], sign: ['#eaf3ff', '#c36bff'], hill: ['#cfe0ff', '#7d5ce0', 132],
      deck: { top: ['#a3b4de', '#b6c6ea', '#8fa3d4'], side: '#6f82c4', low: '#4a4f8f', rail: ['#7fd0ff', '#cfc8f0'], glow: '#ff9fe6' } },
    { id: 'throne', name: 'The Unfinished Throne', short: 'The Throne', mood: 'throne', at: [30, 44, -432], radius: 50, entry: [15, 37], boss: [0, -10], sign: ['#f6efe2', '#f5b83d'], hill: ['#fff3d0', '#c99a4a', 172],
      deck: { top: ['#b4aac9', '#cbc3dc', '#a297bb'], side: '#746c9c', low: '#3b3a66', rail: ['#f1ebe2', '#2b3270'], glow: '#ffdc8f' } },
  ],
  bridges: [{ from: [15.7, 0, -45.4], to: [34.3, 14, -98.6], bow: 4, half: 3.2 }, { from: [62.1, 14, -190.4], to: [75.9, 30, -243.6], bow: -4, half: 3.2 }, { from: [69.9, 30, -334.4], to: [48.1, 44, -387.6], bow: 4, half: 3.2 }],
  sky: {
    figure: { file: 'world_king', eyes: '#ff4d8d', far: [-128, 26, -900], lift: 14, size: 4, turn: .12, mount: 'mountain', until: 1.75 },
    sea: [[.44, .47, .58], [.48, .42, .42], [1, 1, 1], [1, 1, 1]], clouds: [.30, .42, .42, .5], stars: [0, 0, .55, 1], aurora: [0, 0, .62, .34], moon: 2, birds: { until: 1.7, colors: ['#f4efe6', '#5a2f3a'] },
    air: [{ c: ['#ff9d92', '#ffd0c2'], s: .105, v: [1.5, -.75, .9], w: 1, k: .95 }, { c: ['#ffd58a', '#f0a254'], s: .05, v: [3.4, .12, 1.2], w: .5, k: .95 }, { c: ['#ffffff', '#cfe6ff'], s: .07, v: [-1.0, -1.15, .5], w: .7, k: 1.15 }, { c: ['#ffcf5a', '#ff8fb5'], s: .055, v: [.35, .55, .2], w: 1.2, k: 1.6 }],
  },
  bosses: ['doodledoom', 'totempest', 'prism', 'king'], foes: ['totemask'], small: 'chipper',
  menu: [
    [['chipper', 10, 0], ['burrgle', 4, 30], ['beakon', 3, 65], ['grumpstump', 1.1, 110]],
    [['scuttler', 6, 0], ['chipper', 4, 0], ['sandfin', 4, 25], ['totemite', 3, 55], ['pricklefist', 2, 80], ['burrgle', 2, 0]],
    [['glazewing', 7, 0], ['glassknight', 4, 20], ['fusewick', 4, 45], ['frostweaver', 2, 75], ['chipper', 3, 0], ['scuttler', 2, 0]],
    [['chiselguard', 4, 0], ['glassknight', 3, 0], ['fusewick', 3, 0], ['chipper', 5, 0], ['glazewing', 4, 0], ['sandclock', .8, 20], ['pricklefist', 2, 0], ['grumpstump', 1, 10]],
  ],
  beside: [['chipper'], ['chipper', 'scuttler'], ['fusewick', 'chipper'], ['chipper']],
  swarm: [['chipper', 'burrgle'], ['chipper', 'sandfin', 'scuttler'], ['glazewing', 'fusewick'], ['chipper', 'glazewing']],
  champ: [['grumpstump', 'burrgle', 'beakon'], ['pricklefist', 'scuttler', 'totemite'], ['glassknight', 'frostweaver', 'fusewick'], ['chiselguard', 'pricklefist']],
  music: ['r1', 'r2', 'r3', 'r4'],
  words: {
    rage: ['The King is getting angry', 'king_roar'], won: 'The crown is off', lost: ['THE KING STANDS', 'This time'],
    end: 'THE KING FALLS', endText: 'He sits down, looks at the beans, and lets go of the chisel.', lostText: 'The King is still carving.',
  },
};

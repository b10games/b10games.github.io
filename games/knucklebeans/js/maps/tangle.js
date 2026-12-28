// Map 2: through the magic forest to the queen who let everything grow. (MAPS.md 2 says what every field means.)
export default {
  id: 'tangle', name: 'TANGLEWILD', text: 'Something has been growing here. It is awake now.', colors: ['#5ff0b4', '#1f6b5c', '#2a1a4a'],
  props: 'props_tangle', tunes: 'tangle', code: true, bounds: [-132, -498, 88, 72], seat: [-10, 43, -434], lobby: [-3, 3.5, 66, 5.2],
  regions: [
    { id: 'puffcap', name: 'Puffcap Glade', mood: 'puffcap', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8], sign: ['#fff0d6', '#ff7f6a'], hill: ['#8fe0a4', '#2f7f6a', 70],
      deck: { top: ['#8a6a4e', '#9a7a58', '#5a8f5c'], side: '#6a4a40', low: '#4a3438', rail: ['#ff7f6a', '#ffe9c4'], glow: '#9dffcf' } },
    { id: 'lantern', name: 'Lantern Hollow', mood: 'lantern', at: [-58, 12, -140], radius: 50, entry: [14, 35], boss: [2, -4], sign: ['#ffe2a6', '#ff9a3d'], hill: ['#3f8f9a', '#16405a', 100],
      deck: { top: ['#4f6a7c', '#5f7c8a', '#3f7a70'], side: '#33485e', low: '#1f2c48', rail: ['#ffb64d', '#7a5a4a'], glow: '#ffc46a' } },
    { id: 'thornwater', name: 'Thornwater Ruins', short: 'Thornwater', mood: 'thornwater', at: [14, 27, -274], radius: 50, entry: [-18, 33], boss: [2, -4], sign: ['#fff2b8', '#ff4fa0'], hill: ['#ffe9a8', '#3f9f78', 132],
      deck: { top: ['#cdbd90', '#e2d3a8', '#8fae72'], side: '#a08a66', low: '#5f5a5c', rail: ['#ff4fa0', '#e2d3a8'], glow: '#ffe45c' } },
    { id: 'heartwood', name: 'Heartwood Crown', mood: 'heartwood', at: [-10, 43, -424], radius: 50, entry: [6, 38], boss: [0, -10], sign: ['#ffe9b0', '#ff7a3d'], hill: ['#ffc46a', '#a8482f', 172],
      deck: { top: ['#c98a55', '#d9a066', '#b06a3f'], side: '#8a4f38', low: '#5a3038', rail: ['#ff8a3c', '#ffd98a'], glow: '#c8ff7a' } },
  ],
  bridges: [{ bow: 4, half: 3.2 }, { bow: -4, half: 3.2 }, { bow: 4, half: 3.2 }],
  moods: {
    puffcap:    { sun: [-.70, .52, .42], sunCol: '#ffe3b0', sunPow: 2.6, top: '#3aa6a8', mid: '#8fdcc4', low: '#fff0cf', ground: '#7fb890', fog: '#c4ead6', fogNear: 45, fogFar: 330, amb: 1.0, rim: '#fff0c4', rimPow: .35, exposure: .97 },
    lantern:    { sun: [.45, .62, -.55], sunCol: '#9fd6ff', sunPow: 1.5, top: '#071530', mid: '#0f3a58', low: '#2f8a86', ground: '#1f4658', fog: '#164459', fogNear: 30, fogFar: 240, amb: .95, rim: '#8fe6ff', rimPow: .55, exposure: 1.08 },
    thornwater: { sun: [.40, .80, .42], sunCol: '#fff4d6', sunPow: 2.9, top: '#1e94b8', mid: '#79d4d4', low: '#f8f6d8', ground: '#9cbc94', fog: '#d4efe0', fogNear: 48, fogFar: 330, amb: 1.0, rim: '#fff6d0', rimPow: .3, exposure: .94 },
    heartwood:  { sun: [-.62, .34, -.55], sunCol: '#ffc48a', sunPow: 3.1, top: '#3f2a80', mid: '#c95a8a', low: '#ffc07a', ground: '#8a6488', fog: '#e89a8c', fogNear: 70, fogFar: 480, amb: 1.0, rim: '#ffd08a', rimPow: .55, exposure: 1.0 },
  },
  sky: {
    figure: { file: 'far_motherthorn', eyes: '#c8ff5a', far: [300, 250, -900], lift: 14, size: 4, turn: 0, mount: 'worldtree', until: 1.75, solid: 5 }, far: 'far_tangle',
    sea: [[.52, .66, .60], [.16, .30, .38], [.62, .74, .66], [.86, .60, .52]], clouds: [.34, .55, .40, .30], stars: [0, .8, 0, .35], aurora: [0, .25, 0, 0], birds: { until: 2.7, colors: ['#fff3dc', '#8fd8c4'] },
    air: [{ c: ['#dfffe6', '#ffe9b0'], s: .045, v: [.25, .30, .15], w: 1.3, k: 1.3, shape: 'spark' }, { c: ['#ffd27a', '#c8ff7a'], s: .055, v: [.15, .12, .1], w: 2.2, k: 3.2, shape: 'spark', blink: 1.6, own: 1 }, { c: ['#ff8fc4', '#fff0a8'], s: .085, v: [.9, -.55, .4], w: 1.1, k: .95 }, { c: ['#ff9a4d', '#ffd05a'], s: .12, v: [1.6, -.8, .7], w: 1.2, k: 1.0 }],
  },
  bosses: ['bigcroak', 'lanternwing', 'snaptrio', 'motherthorn'], foes: [], small: 'sporeling',
  menu: [
    [['sporeling', 10, 0], ['thornroll', 4, 30], ['nutcase', 3, 65], ['mossback', 1.1, 110]],
    [['leafwing', 6, 0], ['sporeling', 5, 0], ['nutcase', 3, 25], ['vinelash', 2.4, 55], ['barkbrute', 1, 80], ['thornroll', 2, 0]],
    [['vinelash', 3, 0], ['sporeling', 5, 0], ['leafwing', 4, 0], ['dewweaver', 2, 40], ['mossback', 1.6, 60], ['nutcase', 3, 0], ['thornroll', 2, 0]],
    [['mossback', 2, 0], ['barkbrute', 2, 0], ['sporeling', 6, 0], ['vinelash', 3, 0], ['dewweaver', 2, 15], ['leafwing', 4, 0], ['nutcase', 2, 0]],
  ],
  beside: [['sporeling'], ['sporeling', 'leafwing'], ['sporeling', 'thornroll'], ['sporeling']],
  swarm: [['sporeling', 'thornroll'], ['leafwing', 'sporeling'], ['sporeling', 'nutcase', 'leafwing'], ['sporeling', 'leafwing']],
  champ: [['mossback', 'thornroll', 'nutcase'], ['barkbrute', 'vinelash', 'leafwing'], ['mossback', 'dewweaver', 'vinelash'], ['barkbrute', 'mossback', 'dewweaver']],
  music: ['tangle1', 'tangle2', 'tangle3', 'tangle4'],
  words: {
    rage: ['The thorns are growing faster', 'mt_roar'], won: 'The forest breathes out', lost: ['EVERYTHING GROWS OVER', 'This time'],
    end: 'THE QUEEN WITHERS', endText: 'Where she stood, there is a very small, very crooked sprout. The beans water it.', lostText: 'Mother Thorn is still growing.',
  },
};

// Map 4: up the volcano that somebody turned into a machine, and down into its fire. (MAPS.md 2 says what every field means.)
export default {
  id: 'ember', name: 'EMBERWORKS', text: 'The mountain is a machine. Please do not touch anything.', colors: ['#ffb347', '#d8431f', '#241a2c'],
  props: 'props_ember', tunes: 'ember', code: true, bounds: [-140, -488, 114, 72], seat: [40, 16, -465], lobby: [-3, 3.5, 66, 5.2],
  regions: [
    { id: 'cinder', name: 'Cinder Slopes', mood: 'cinder', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8], sign: ['#ffe6c4', '#ff6a3d'], hill: ['#b0586a', '#4a2c44', 70],
      deck: { top: ['#5a4a58', '#6c5a66', '#4a3c4c'], side: '#3c2e40', low: '#2a2034', rail: ['#d98a3d', '#7a6474'], glow: '#ff9a3d' } },
    { id: 'foundry', name: 'The Foundry', mood: 'foundry', at: [-66, 14, -136], radius: 50, entry: [16, 34], boss: [2, -4], sign: ['#ffe9b8', '#2fb0a0'], hill: ['#3fa89c', '#1c4a56', 100],
      deck: { top: ['#5c7078', '#6f8688', '#8a6a48'], side: '#3a4c58', low: '#22303e', rail: ['#d9a04a', '#2f8f88'], glow: '#ffb84d' } },
    { id: 'dragonbone', name: 'Dragonbone Ridge', short: 'Dragonbone', mood: 'dragonbone', at: [-36, 30, -284], radius: 50, entry: [-8, 37], boss: [2, -4], sign: ['#fff0dc', '#c4263a'], hill: ['#ffd8b8', '#a02a3c', 172],
      deck: { top: ['#c9a08a', '#e2c4a4', '#a8646a'], side: '#8a4454', low: '#4c2440', rail: ['#f4e6d0', '#a82a3c'], glow: '#ff7a5a' } },
    { id: 'crucible', name: 'The Crucible', mood: 'crucible', at: [40, 16, -414], radius: 50, entry: [-20, 32], boss: [0, -10], sign: ['#fff6d8', '#ffb01f'], hill: ['#ffd76a', '#8a2a24', 118],
      deck: { top: ['#4a3a48', '#5c4854', '#8a6a44'], side: '#33263a', low: '#221a2c', rail: ['#ffc04a', '#5a3a40'], glow: '#fff0a0' } },
  ],
  bridges: [{ bow: 4, half: 3.2 }, { bow: -4, half: 3.2 }, { bow: 4, half: 3.2 }],
  moods: {
    cinder:     { sun: [-.60, .50, .48], sunCol: '#ffcf9a', sunPow: 2.7, top: '#3a2c54', mid: '#b05a6a', low: '#ffb070', ground: '#8a5a60', fog: '#d88a70', fogNear: 60, fogFar: 420, amb: 1.0, rim: '#ffb070', rimPow: .45, exposure: 1.0 },
    foundry:    { sun: [.50, .66, .45], sunCol: '#ffd9a0', sunPow: 2.3, top: '#0e2a38', mid: '#1f5a60', low: '#e09a5a', ground: '#4f6a68', fog: '#4a7070', fogNear: 45, fogFar: 330, amb: 1.0, rim: '#ffbe70', rimPow: .55, exposure: 1.06 },
    dragonbone: { sun: [-.66, .36, -.40], sunCol: '#ff9a78', sunPow: 2.9, top: '#2c1038', mid: '#a82848', low: '#ff8a5a', ground: '#a06060', fog: '#c04e56', fogNear: 60, fogFar: 430, amb: 1.0, rim: '#ffd0a0', rimPow: .55, exposure: 1.0 },
    crucible:   { sun: [.35, .85, .38], sunCol: '#ffe0b0', sunPow: 2.4, top: '#150e22', mid: '#3a1a30', low: '#e8622a', ground: '#d8683a', fog: '#6a2c30', fogNear: 50, fogFar: 340, amb: 1.05, rim: '#ffb050', rimPow: .7, exposure: 1.08 },
  },
  sky: {
    figure: { file: 'far_forgemaster', eyes: '#fff2a0', far: [-40, 30, -900], lift: 12, size: 4, turn: 0, mount: 'volcano', until: 1.75 }, far: 'far_ember',
    sea: [[.40, .26, .32], [.26, .30, .34], [.48, .22, .28], [.30, .12, .14]], clouds: [.40, .50, .42, .20], stars: [0, .15, .25, .6], birds: { until: 2.7, colors: ['#3a2a3c', '#5a1f30'] },
    air: [{ c: ['#ff9a3d', '#5a4a58'], s: .055, v: [.9, .25, .5], w: 1.2, k: 1.6, shape: 'spark' }, { c: ['#ffd27a', '#ff8a3c'], s: .040, v: [.3, .9, .2], w: 1.0, k: 2.6, shape: 'spark', blink: 2.2, own: 1 }, { c: ['#ffb08a', '#f4e6d0'], s: .06, v: [3.0, .1, 1.1], w: .6, k: 1.0 }, { c: ['#fff0a0', '#ff7a2c'], s: .055, v: [.2, 1.5, .15], w: 1.3, k: 3.4, shape: 'spark', blink: 1.6, own: 1 }],
  },
  bosses: ['kettlegut', 'tinktonk', 'knivern', 'forgemaster'], foes: [], small: 'cinderling',
  menu: [
    [['cinderling', 10, 0], ['smokebeak', 3, 35], ['cogroller', 3, 60], ['bellowbug', 1.8, 95]],
    [['cinderling', 6, 0], ['cogroller', 4, 0], ['bellowbug', 2.6, 20], ['brasstotem', 3, 50], ['anvilhead', 1.2, 80], ['smokebeak', 2, 0]],
    [['ashwick', 5, 0], ['cinderling', 6, 0], ['ironguard', 1.8, 25], ['cogroller', 3, 0], ['smokebeak', 3, 0], ['anvilhead', 1.6, 45], ['bellowbug', 2, 0]],
    [['anvilhead', 2, 0], ['ironguard', 3, 0], ['cinderling', 6, 0], ['ashwick', 4, 0], ['bellowbug', 2.4, 0], ['brasstotem', 2, 0], ['cogroller', 3, 0]],
  ],
  beside: [['cinderling'], ['cinderling', 'cogroller'], ['cinderling', 'ashwick'], ['cinderling']],
  swarm: [['cinderling', 'cogroller'], ['cinderling', 'cogroller', 'smokebeak'], ['ashwick', 'cinderling'], ['cinderling', 'ashwick']],
  champ: [['bellowbug', 'smokebeak', 'cogroller'], ['anvilhead', 'brasstotem', 'bellowbug'], ['ironguard', 'anvilhead', 'cogroller'], ['ironguard', 'anvilhead']],
  music: ['ember1', 'ember2', 'ember3', 'ember4'],
  words: {
    rage: ['The fire is getting hotter', 'fm_roar'], won: 'The fire is out', lost: ['THE FORGE BURNS ON', 'This time'],
    end: 'THE FORGE GOES COLD', endText: 'He tries to become a sword, a crown, a giant. In the end he becomes a teaspoon.', lostText: 'The Forgemaster is only getting warm.',
  },
};

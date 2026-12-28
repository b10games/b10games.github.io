// Map 5: up through the city that never goes dark, to the one who runs it. (MAPS.md 2 says what every field means.)
export default {
  id: 'neon', name: 'NEON HEIGHTS', text: 'Population: nine million lights. And you.', colors: ['#ff4fd8', '#25d8ff', '#170b3a'],
  props: 'props_neon', tunes: 'neon', code: true, bounds: [-110, -488, 144, 72], seat: [-34, 47, -465], lobby: [-3, 3.5, 66, 5.2],
  regions: [
    { id: 'backstreet', name: 'Backstreet Nine', mood: 'backstreet', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8], sign: ['#ffe6f4', '#ff5a9a'], hill: ['#ff8fa8', '#6a2c74', 70],
      deck: { top: ['#4c4668', '#5c567c', '#3e3a5c'], side: '#322c50', low: '#1e1a38', rail: ['#ff5a9a', '#ffb04d'], glow: '#ff8fd0' } },
    { id: 'arcade', name: 'Arcade Row', mood: 'arcade', at: [70, 15, -134], radius: 50, entry: [-16, 34], boss: [2, -4], sign: ['#e6fbff', '#25d8ff'], hill: ['#5fe0ff', '#3a2a9c', 100],
      deck: { top: ['#3e3a72', '#4c4a8a', '#33305f'], side: '#2a2654', low: '#17143a', rail: ['#25d8ff', '#ff4fd8'], glow: '#7ff0ff' } },
    { id: 'skyway', name: 'Skyway Loop', mood: 'skyway', at: [40, 31, -282], radius: 50, entry: [8, 37], boss: [2, -4], sign: ['#fffbd0', '#ffd23f'], hill: ['#ffe45c', '#2c4a9c', 132],
      deck: { top: ['#46507c', '#566294', '#38406a'], side: '#2c335c', low: '#191c40', rail: ['#ffd23f', '#e6ecff'], glow: '#ffe98a' } },
    { id: 'zero', name: 'The Zero Floor', mood: 'zero', at: [-34, 47, -414], radius: 50, entry: [20, 32], boss: [0, -10], sign: ['#ffffff', '#4dffd2'], hill: ['#eafffa', '#1f8f86', 172],
      deck: { top: ['#1e2038', '#2a2c4a', '#16182c'], side: '#12142a', low: '#0a0b1c', rail: ['#eafffa', '#4dffd2'], glow: '#eafffa' } },
  ],
  bridges: [{ bow: 4, half: 3.2 }, { bow: -4, half: 3.2 }, { bow: 4, half: 3.2 }],
  moods: {
    backstreet: { sun: [-.62, .44, .50], sunCol: '#ffb08a', sunPow: 2.4, top: '#3a1a6a', mid: '#c0407c', low: '#ffa46a', ground: '#8a4a80', fog: '#c05a86', fogNear: 45, fogFar: 340, amb: 1.0, rim: '#ff9ad0', rimPow: .55, exposure: 1.04 },
    arcade:     { sun: [.50, .70, .42], sunCol: '#a8c4ff', sunPow: 2.0, top: '#0c0828', mid: '#2a1a6a', low: '#c03aa8', ground: '#4a3a9c', fog: '#3a2478', fogNear: 40, fogFar: 300, amb: 1.05, rim: '#5fe8ff', rimPow: .75, exposure: 1.12 },
    skyway:     { sun: [-.45, .66, -.50], sunCol: '#c8d4ff', sunPow: 2.3, top: '#0a1238', mid: '#24408c', low: '#7fb4ff', ground: '#4a5a9c', fog: '#3a5498', fogNear: 60, fogFar: 430, amb: 1.0, rim: '#ffe98a', rimPow: .6, exposure: 1.08 },
    zero:       { sun: [.40, .82, .40], sunCol: '#e0fff8', sunPow: 2.3, top: '#04050f', mid: '#0a1428', low: '#1f8f86', ground: '#24485c', fog: '#0c1c30', fogNear: 55, fogFar: 380, amb: 1.05, rim: '#7ffff0', rimPow: .8, exposure: 1.14 },
  },
  sky: {
    figure: { file: 'far_admin', eyes: '#4dffd2', far: [50, 60, -900], lift: 14, size: 4, turn: 0, mount: 'tower', until: 1.75 }, far: 'far_neon',
    sea: [[.52, .26, .46], [.30, .18, .52], [.24, .32, .60], [.10, .22, .30]], stars: [.15, .45, .7, 1], moon: 1,
    air: [{ c: ['#ffd0e6', '#c0a0e0'], s: .16, v: [.4, -9, .2], w: .1, k: .8, a: .35, shape: 'streak' }, { c: ['#25d8ff', '#ff4fd8'], s: .05, v: [.2, .35, .15], w: 1.6, k: 2.6, shape: 'spark', blink: 2.4, own: 1 }, { c: ['#ffffff', '#ffe98a'], s: .035, v: [4.0, .1, 1.2], w: .5, k: 1.4, shape: 'spark', own: 1 }, { c: ['#eafffa', '#4dffd2'], s: .06, v: [.05, .9, .05], w: .3, k: 2.4, shape: 'spark', blink: 1.4, own: 1 }],
  },
  bosses: ['vendetta', 'djoverdrive', 'redline', 'admin'], foes: [], small: 'bitbug',
  menu: [
    [['bitbug', 10, 0], ['fizzlamp', 3, 35], ['flashsign', 2.4, 60], ['bouncer', 1.1, 105]],
    [['bitbug', 7, 0], ['neonwing', 4, 0], ['skatepunk', 3, 20], ['flashsign', 3, 0], ['bouncer', 1.2, 60], ['fizzlamp', 3, 0]],
    [['skatepunk', 4, 0], ['neonwing', 5, 0], ['bitbug', 6, 0], ['holoknight', 2, 25], ['fizzlamp', 3, 0], ['bouncer', 1.4, 45], ['flashsign', 2, 0]],
    [['holoknight', 3, 0], ['bouncer', 1.8, 0], ['bitbug', 6, 0], ['glitchclock', .8, 20], ['skatepunk', 3, 0], ['flashsign', 3, 0], ['neonwing', 4, 0]],
  ],
  beside: [['bitbug'], ['bitbug', 'fizzlamp'], ['bitbug'], ['bitbug']],
  swarm: [['bitbug', 'fizzlamp'], ['bitbug', 'neonwing'], ['neonwing', 'bitbug', 'fizzlamp'], ['bitbug', 'neonwing']],
  champ: [['bouncer', 'flashsign', 'fizzlamp'], ['skatepunk', 'bouncer', 'neonwing'], ['holoknight', 'skatepunk', 'bouncer'], ['holoknight', 'bouncer']],
  music: ['neon1', 'neon2', 'neon3', 'neon4'],
  words: {
    rage: ['The city is being updated. With you in it', 'ad_roar'], won: 'You have been logged in', lost: ['ACCESS DENIED', 'This time'],
    end: 'ADMIN HAS LEFT THE CHAT', endText: 'Behind nine million lights there was one very small robot who wanted somebody to say goodnight.', lostText: 'Admin has already forgotten your name.',
  },
};

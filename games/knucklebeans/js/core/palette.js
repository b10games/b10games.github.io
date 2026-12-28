// The colours everything shares (STYLE.md). blender/lib/kb.py has the same ones.
export const INK = '#1d1b2e', BONE = '#f6efe2', STEEL = '#c9d3e6', STEEL_D = '#5a6484', GOLD = '#ffc83d', GOLD_D = '#c9812a', WOOD = '#c98a55', WOOD_D = '#6e4030';
export const DANGER = '#ff3b30', DANGER2 = '#ff8a3c', XP = '#4df0c0', HEART = '#ff4f7b';
export const RARITY = { common: '#cfd6e6', rare: '#3fa7ff', epic: '#b45cff', legendary: '#ffb62e' };
// light and air of every place: sun direction (from), sun colour and strength, sky gradient (top, middle, horizon), light from below, fog, exposure
export const MOODS = {
  dawn:   { sun: [-.62, .62, .48], sunCol: '#ffe2b4', sunPow: 2.75, top: '#2f8be6', mid: '#7fcaf8', low: '#ffeacf', ground: '#9cc48e', fog: '#d3e8f3', fogNear: 75, fogFar: 540, amb: 1.0, rim: '#ffe9c9', rimPow: .28, exposure: .97 },
  gorge:  { sun: [.55, .72, .42], sunCol: '#ffe6c4', sunPow: 2.8, top: '#1d86c6', mid: '#7dd3e2', low: '#fdeccb', ground: '#c99a7c', fog: '#efe2c9', fogNear: 75, fogFar: 520, amb: 1.0, rim: '#fff0d2', rimPow: .28, exposure: .95 },
  glass:  { sun: [-.45, .5, -.74], sunCol: '#ffc4ec', sunPow: 2.5, top: '#2a1f6b', mid: '#6a5fd0', low: '#ff9fd6', ground: '#9fc4f0', fog: '#a99be0', fogNear: 60, fogFar: 430, amb: 1.05, rim: '#b8f0ff', rimPow: .55, exposure: 1.02 },
  throne: { sun: [.4, .8, .45], sunCol: '#dfe0ff', sunPow: 2.5, top: '#0a0e2c', mid: '#232a6b', low: '#6a4c9c', ground: '#4d4580', fog: '#3a3672', fogNear: 60, fogFar: 460, amb: .95, rim: '#a9b8ff', rimPow: .55, exposure: 1.05 },
  studio: { sun: [-.62, .8, .5], sunCol: '#fff1dc', sunPow: 3.3, top: '#5fb8f2', mid: '#9adcfb', low: '#d8f2ff', ground: '#a8cfe8', fog: '#bfe6fb', fogNear: 200, fogFar: 900, amb: 1.0, rim: '#ffffff', rimPow: .3, exposure: .95 },
  wheel:  { sun: [-.42, .66, .78], sunCol: '#ffe3bd', sunPow: 3.1, top: '#0d0824', mid: '#1d1244', low: '#3a2170', ground: '#241a46', fog: '#1a1038', fogNear: 34, fogFar: 120, amb: .86, rim: '#b79cff', rimPow: .62, exposure: 1.06 },
  dark:   { sun: [-.5, .8, .65], sunCol: '#ffe9d0', sunPow: 3.0, top: '#141226', mid: '#2a2750', low: '#4a4488', ground: '#2b2946', fog: '#1d1b2e', fogNear: 200, fogFar: 900, amb: 1.1, rim: '#9fb8ff', rimPow: .6, exposure: 1.05 },
};

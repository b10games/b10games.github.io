// The colours everything shares (STYLE.md). blender/lib/kb.py has the same ones.
export const INK = '#1d1b2e', BONE = '#f6efe2', STEEL = '#c9d3e6', STEEL_D = '#5a6484', GOLD = '#ffc83d', GOLD_D = '#c9812a', WOOD = '#c98a55', WOOD_D = '#6e4030';
export const DANGER = '#ff3b30', DANGER2 = '#ff8a3c', XP = '#4df0c0', HEART = '#ff4f7b';
export const RARITY = { common: '#cfd6e6', rare: '#3fa7ff', epic: '#b45cff', legendary: '#ffb62e' };
// light and air of every place: sun direction (from), sun colour and strength, sky gradient (top, middle, horizon), light from below, fog, exposure
export const MOODS = {
  dawn:   { sun: [-.62, .62, .48], sunCol: '#ffe2b4', sunPow: 3.1, top: '#3f97e8', mid: '#8fd0f7', low: '#ffe3c4', ground: '#8fc98a', fog: '#cfe6f2', fogNear: 70, fogFar: 520, amb: 1.0, rim: '#ffe9c9', rimPow: .35, exposure: 1.0 },
  gorge:  { sun: [.55, .72, .42], sunCol: '#ffd59a', sunPow: 3.5, top: '#1f8fb8', mid: '#7fd6d2', low: '#ffe0a3', ground: '#e09a5e', fog: '#f6d9ab', fogNear: 70, fogFar: 480, amb: .95, rim: '#ffd9a0', rimPow: .35, exposure: .98 },
  glass:  { sun: [-.45, .5, -.74], sunCol: '#ffc4ec', sunPow: 2.5, top: '#2a1f6b', mid: '#6a5fd0', low: '#ff9fd6', ground: '#9fc4f0', fog: '#a99be0', fogNear: 60, fogFar: 430, amb: 1.05, rim: '#b8f0ff', rimPow: .55, exposure: 1.02 },
  throne: { sun: [.4, .8, .45], sunCol: '#cfe0ff', sunPow: 2.6, top: '#0a0e2c', mid: '#232a6b', low: '#6a4c9c', ground: '#54508f', fog: '#3a3672', fogNear: 60, fogFar: 460, amb: 1.15, rim: '#9fb8ff', rimPow: .6, exposure: 1.08 },
  studio: { sun: [-.62, .8, .5], sunCol: '#fff1dc', sunPow: 3.3, top: '#5fb8f2', mid: '#9adcfb', low: '#d8f2ff', ground: '#a8cfe8', fog: '#bfe6fb', fogNear: 200, fogFar: 900, amb: 1.0, rim: '#ffffff', rimPow: .3, exposure: .95 },
  dark:   { sun: [-.5, .8, .65], sunCol: '#ffe9d0', sunPow: 3.0, top: '#141226', mid: '#2a2750', low: '#4a4488', ground: '#2b2946', fog: '#1d1b2e', fogNear: 200, fogFar: 900, amb: 1.1, rim: '#9fb8ff', rimPow: .6, exposure: 1.05 },
};

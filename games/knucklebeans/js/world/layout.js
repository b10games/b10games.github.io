// Where the four regions are and how the ways between them run. x to the east, z to the south, metres; `entry`, `boss` and `gate` are measured from the middle of the region.
export const REGIONS = [
  { id: 'dawn', name: 'Dawnfield', mood: 'dawn', at: [0, 0, 0], radius: 50, entry: [-3, 38], boss: [2, -8] },
  { id: 'gorge', name: 'Amber Gorge', mood: 'gorge', at: [50, 14, -144], radius: 50, entry: [-13, 38], boss: [2, -2] },
  { id: 'glass', name: 'Glasspeak', mood: 'glass', at: [88, 30, -290], radius: 50, entry: [-10, 38], boss: [2, -4] },
  { id: 'throne', name: 'The Unfinished Throne', mood: 'throne', at: [30, 44, -432], radius: 50, entry: [15, 37], boss: [0, -10] },
];
// from: the end of the floor in region i, to: where the floor of region i + 1 begins (world), bow: how far the way bends to the side, half: half of its width
export const BRIDGES = [
  { from: [15.7, 0, -45.4], to: [34.3, 14, -98.6], bow: 4, half: 3.2 },
  { from: [62.1, 14, -190.4], to: [75.9, 30, -243.6], bow: -4, half: 3.2 },
  { from: [69.9, 30, -334.4], to: [48.1, 44, -387.6], bow: 4, half: 3.2 },
];
// where the King sits: the middle of the seat's front edge on the floor, he looks to +z
export const THRONE = { at: [30, 44, -483] };

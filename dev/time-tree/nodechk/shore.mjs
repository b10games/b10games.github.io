const T = await import(process.argv[2] + '/games/time-tree/js/world/end_terrain.js');
for (const x of [-6, 0, 4, 8, 12, 16]) console.log('x', x, [292, 288, 285, 283, 281, 280, 279, 278, 277, 276, 275, 274, 272, 270].map(z => z + ':' + T.height(x, z).toFixed(2)).join(' '));

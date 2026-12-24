// the camp that carries the eighth cell: wakes although its land is healed, drops the cell, and then stays quiet
import { pathToFileURL } from 'node:url';
const R = process.argv[2] + '/games/time-tree/js/', im = f => import(pathToFileURL(R + f).href), { Spawner, KINDS } = await im('actors/enemies.js');
KINDS.gloomling && 0; const events = [], g = { prog: { opened: {}, drops: {} }, player: { pos: { x: 0, y: 0, z: 0 } }, era: { isHealed: () => true, waterAt: () => -99, groundAt: () => 0, isSafe: () => true }, combat: { enemies: [], tokens: new Set() }, bus: { emit: (n, c) => events.push(n + ' ' + c.id) } };
const sp = new Spawner(g, [{ id: 'a', x: 10, z: 0, r: 4, list: [], zone: 'yards', keeps: 'cell-yards' }, { id: 'b', x: 10, z: 0, r: 4, list: [], zone: 'yards' }]);
sp.update(0.1); console.log('awake with something to carry:', events.join(', ') || 'nobody'); g.prog.drops['cell-yards'] = [0, 0, 0]; events.length = 0; for (let i = 0; i < 9999; i++) sp.update(0.1); console.log('afterwards:', events.join(', ') || 'nobody');

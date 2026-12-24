// node dumpver.mjs <root> <name> : every version of one sound as name_0, name_1 … and its length
import { writeFileSync } from 'node:fs';
const R = process.argv[2] + '/games/time-tree/js/audio/', K = await import(R + 'kitchen.js');
for (const n of process.argv.slice(3)) K.cook(n, 32000).forEach((x, i) => { writeFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/out/snd_' + n + '_' + i + '.f32', Buffer.from(x.buffer, x.byteOffset, x.byteLength)); console.log(n, i, (x.length / 32000).toFixed(2) + ' s'); });

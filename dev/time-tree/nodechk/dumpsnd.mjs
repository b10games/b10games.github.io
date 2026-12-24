// node dumpsnd.mjs <root> name name …: write raw float files for a look at their spectrograms
import { writeFileSync } from 'node:fs';
const R = process.argv[2] + '/games/time-tree/js/audio/', K = await import(R + 'kitchen.js');
for (const n of process.argv.slice(3)) { const x = K.cook(n, 32000)[0]; writeFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/out/snd_' + n + '.f32', Buffer.from(x.buffer, x.byteOffset, x.byteLength)); }

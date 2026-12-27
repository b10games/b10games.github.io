// Lets Node import the game's modules: node --import ./tools/node.mjs file.mjs
import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
const V = pathToFileURL((process.env.KB_VENDOR || '/tmp/claude-0/s/796632787297/scratchpad/kb/vendor') + '/node_modules/three/').href;
registerHooks({ resolve(s, c, next) { if (s === 'three') return { url: V + 'build/three.module.js', shortCircuit: true }; if (s.startsWith('three/addons/')) return { url: V + 'examples/jsm/' + s.slice(13), shortCircuit: true }; return next(s, c); } });

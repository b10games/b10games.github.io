// lets node load the game's modules (three from the scratchpad's copy)
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const T = '/tmp/claude-0/s/796632787297/scratchpad/vendor/node_modules/three';
export async function resolve(s, c, n) { if (s === 'three') return { url: pathToFileURL(path.join(T, 'build/three.module.js')).href, shortCircuit: true }; if (s.startsWith('three/addons/')) return { url: pathToFileURL(path.join(T, 'examples/jsm', s.slice(13))).href, shortCircuit: true }; return n(s, c); }
export async function load(u, c, n) { if (u.startsWith('file:') && u.includes('/time-tree/') && u.endsWith('.js')) { const r = await n(u, { ...c, format: 'module' }); return { ...r, format: 'module' }; } return n(u, c); }

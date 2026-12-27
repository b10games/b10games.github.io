// Small models that the game itself uses (assets/things.glb): shards, hearts, chests, helpers of the upgrades.
import { assets } from '../core/assets.js';
export const propOf = (name, mat) => assets.has('things') ? assets.obj('things', name, mat) : null;
export const spin = (o, dt, v) => { o.rotation.y += v * dt; o.rotation.x += v * .7 * dt; };

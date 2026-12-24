const root = process.argv[2]; const { makeWeapon } = await import(root + '/games/time-tree/js/actors/weapons.js'); const { ARM_IDS } = await import(root + '/games/time-tree/js/game/arms.js'); const THREE = await import('three');
const f = (v) => v.toArray().map(x => +x.toFixed(2)).join(',');
for (const id of ARM_IDS) { const m = makeWeapon(id), b = new THREE.Box3().setFromObject(m), l = m.userData.pair; console.log(id.padEnd(12), 'min', f(b.min), 'max', f(b.max), l ? 'pair ' + f(new THREE.Box3().setFromObject(l).min) + ' / ' + f(new THREE.Box3().setFromObject(l).max) : ''); }

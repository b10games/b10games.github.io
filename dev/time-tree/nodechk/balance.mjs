const R = process.argv[2] + '/games/time-tree/js/game/'; const A = await import(R + 'arms.js'), M = await import(R + 'movesets.js');
const S = { weapons: A.ARM_IDS.slice(), arms: {}, amber: 0, items: {} }; A.fixArms(S);
console.log('id'.padEnd(13), 'family   element  dmg  spd | combo x   time   DPS | staggers/s | per hit');
for (const id of A.ARM_IDS) { const s = A.armStats(S, id), c = M.comboSum(id, s.speed), st = M.styleOf(id).combo.reduce((a, k) => a + M.MOVES[k].stagger * (M.MOVES[k].hits ? M.MOVES[k].hits.length : 1), 0) / c.t;
  console.log(id.padEnd(13), s.family.padEnd(8), s.element.padEnd(8), String(s.dmg.toFixed(1)).padEnd(5), String(s.speed).padEnd(5), '|', c.dmg.toFixed(2), (c.t).toFixed(2) + 's', (c.dmg * s.dmg / c.t).toFixed(1).padStart(6), '|', st.toFixed(0).padStart(5), '|', M.styleOf(id).combo.map(k => Math.round(M.MOVES[k].dmg * s.dmg)).join(' ')); }
// a few rules: slots, giving, upgrades, tempers
const T = { weapon: 'sproutblade', weapons: ['sproutblade'], amber: 5000, items: { thornhide: 99, glowcap: 99, heartwood: 9 } }; A.fixArms(T); console.log(JSON.stringify(T.slots), JSON.stringify(T.arms));
console.log(A.upgradeCost(T, 'sproutblade'), A.canUpgrade(T, 'sproutblade'), A.upgradeArm(T, 'sproutblade'), A.setTemper(T, 'sproutblade', 0, 'keen'), A.setTemper(T, 'sproutblade', 0, 'swift'), A.setTemper(T, 'sproutblade', 1, 'swift'), T.amber);
for (let i = 0; i < 5; i++) A.upgradeArm(T, 'sproutblade'); console.log(JSON.stringify(T.arms), T.amber, JSON.stringify(T.items), A.upgradeCost(T, 'sproutblade')); A.giveArm(T, 'hush'); A.giveArm(T, 'skillet'); A.giveArm(T, 'firstray'); console.log(T.slots, A.putInSlot(T, 'firstray', 0), T.slots, T.weapon, JSON.stringify(A.armStats(T)), JSON.stringify(A.armBars(T, 'sproutblade')));

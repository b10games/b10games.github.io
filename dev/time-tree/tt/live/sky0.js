await H.goEra('sky');
const r = await ev(() => { const A = __app, E = A.era, S = E.scene; return { n: S.children.length, kids: S.children.map((c, i) => i + ':' + (c.type[0]) + (c.name ? '(' + c.name + ')' : '') + (c.isInstancedMesh ? 'i' : '') + (c === E.sea ? 'SEA' : c === E.puffs ? 'PUFFS' : c === E.tree.barkM ? 'BARK' : c === E.tree.leafM ? 'LEAF' : c === E.portal.group ? 'DOOR' : '')).join(' ').slice(0, 2600), gy: E.tree.gy, g0: E.T.height(-10, -40), sky: A.sky.time }; });
log(r);

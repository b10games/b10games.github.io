// how the free evening looks with the villagers' new ways: wide, from above, and who stands where
const names = []; const cam = async (n, e, t, f) => { await ev(([e, t, f]) => { const a = window.__app; a.look(...e, ...t); a.camera.fov = f; a.camera.updateProjectionMatrix(); }, [e, t, f]); await ticks(p, 30, true); await H.snap('pl_' + n); names.push('lv_f_pl_' + n); };
const g = await ev(() => __app.era.groundAt(150, 880)); await H.settle(6);
await cam('wide', [150, g + 7, 912], [150, g + 2, 872], 55); await cam('above', [166, g + 22, 925], [146, g, 872], 50); await cam('table', [168, g + 3.4, 894], [158, g + 1.2, 880], 50); await cam('west', [130, g + 4, 884], [152, g + 1.4, 880], 52);
log(await ev(() => { const a = window.__app; a.state = 'play'; a.camera.fov = 55; a.camera.updateProjectionMatrix(); const T = a.party.town || a.town, L = (T.people || a.town.people).map(v => [v.id, +(v.pos.x).toFixed(1), +(v.pos.z).toFixed(1), v.act || '-', v.inside ? 'in' : ''].join(' ')); return L.join(' | '); }));
log(names.join(' '));

// A very simple Sprig follows the guide's marker through the Sky Isles: does he get to every place of the story?
//   node --import loader nodechk/skywalk.mjs <root> [v]
const root = process.argv[2], V = process.argv.includes('v'); const js = 'file://' + root + '/games/time-tree/js/';
const T = await import(js + 'world/sky_terrain.js'), { SkyGuide } = await import(js + 'game/sky_guide.js');
const H = { raging: true, shrines: {} }, app = { player: { pos: { x: 0, y: 0, z: 0 }, ground: true, mode: 'ground', ride: null, st: 100, maxSt: 100 } }, G = new SkyGuide(app, { sys: { restore: H } });
const NEXT = { harpdawn: 'heart', harpsun: 'sunfield', harpglass: 'glimstone', harpstorm: 'aerie', harpgold: 'orchard' };
const wind = id => { const A = T.BYID[id], B = T.BYID[NEXT[id]], e = (I, J) => { const a = Math.atan2(J.z - I.z, J.x - I.x), r = T.rimAt(I, a) - 4; return [I.x + Math.cos(a) * r, I.z + Math.sin(a) * r]; }, [ax, az] = e(A, B), [bx, bz] = e(B, A); H.shrines[id] = { info: { bridge: NEXT[id] }, bridge: { grow: 1, ax, az, bx, bz, L: Math.hypot(bx - ax, bz - az) } }; };
const sing = id => { wind(id); if (id === 'harpdawn') T.DRAFT_GLOOM[1] = 0; if (Object.keys(H.shrines).length >= 4) { H.raging = false; T.DRAFT_GLOOM[16] = 0; } };
T.DRAFT_GLOOM[1] = 1; T.DRAFT_GLOOM[16] = 1;
const dt = 0.05, P = app.player, p = P.pos; let bad = 0;
const domeY = (x, z) => { const d = Math.hypot(x - T.DOME[0], z - T.DOME[1]); return d < T.DOME[2] ? T.DOME[3] - (d / 11) ** 2 * 6 : null; }, K = T.KEEPERS,
  // (the temple's floor, its round steps, and the last flight of the Keepers' Stair)
  temple = (x, z) => { const dx = x - K.x, dz = z - K.z, r = Math.hypot(dx, dz); if (r > 19.5) return -1e9; const c = Math.cos(K.end), s = Math.sin(K.end), o = dx * c + dz * s, u = Math.abs(dx * s - dz * c); let h = r < 12.8 ? 3.1 : r < 14.6 ? 2.3 : r < 16.5 ? 1.3 : 0; if (o > 0 && u < 2.1 && o < 19.3 && o > 12.85) h = Math.max(h, 3.1 * (19.3 - o) / 6.45); return h ? K.top + h : -1e9; },
  ground = (x, z, y) => { const d = domeY(x, z); return d !== null && y > d - 5 ? d : Math.max(T.height(x, z), temple(x, z)); }, NT = (x, z) => Math.hypot(x - K.x, z - K.z) < 45;
function go(x, z, y, name) {
  const goal = [x, z, y]; let t = 0, seen = [], last = '', st = 100, vy = 0, falls = 0, minSt = 100, safe = [p.x, p.z]; const from = `${p.x.toFixed(0)},${p.z.toFixed(0)}`; let deck = null;
  while (t < 400) {
    t += dt; P.st = st; const m = G.lead(goal, dt), kind = m === goal ? 'walk' : m[4], id = kind + ' ' + m[0].toFixed(0) + ',' + m[1].toFixed(0); if (id !== last) { last = id; if (seen.length < 60) seen.push(`${kind}@${m[0].toFixed(0)},${m[1].toFixed(0)}${kind === 'glide' || kind === 'up' ? ' y' + p.y.toFixed(0) + ' st' + st.toFixed(0) : ''}`); }
    const dx = m[0] - p.x, dz = m[1] - p.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1);
    if (P.mode === 'ground') {
      st = Math.min(100, st + 34 * dt); if (m === goal && d < 2.5 && (y === undefined || Math.abs(p.y - y) < 1.6 + (y > 370 ? 4 : 0))) break;
      const s = Math.min(d, 8 * dt); let nx = p.x + ux * s, nz = p.z + uz * s, h = ground(nx, nz, p.y); const drop = h < -100; if (!drop && NT(p.x, p.z) && h - p.y > s * 1.3 + 0.1) continue;      // (too steep to walk up)
      if (deck) { p.x = nx; p.z = nz; if (d < 1) deck = null; const hh = T.height(p.x, p.z); p.y = hh > -100 ? hh : p.y; P.ground = hh > -100; if (hh > -100 && kind !== 'bridge') deck = null; continue; }
      if (kind === 'bridge' && drop) { deck = 1; P.ground = false; p.x = nx; p.z = nz; continue; }
      const inAir = (kind === 'air' && Math.hypot(p.x - m[0], p.z - m[1]) < 4) || (kind === 'edge' && d < 1.5);
      if (drop || inAir) { if (st < 99) continue; P.mode = 'glide'; P.ground = false; vy = 0; p.y += 2.9; safe = [p.x, p.z]; continue; }
      p.x = nx; p.z = nz; p.y = h; P.ground = true;
    } else {
      const lift = T.liftAt(p.x, p.y, p.z), sp = kind === 'up' ? Math.min(d / dt, 5) : 9.5; p.x += ux * sp * dt; p.z += uz * sp * dt; vy += ((-2.4 + lift) - vy) * Math.min(1, (lift > 0 ? 2.2 : 5) * dt); p.y += vy * dt; st -= (lift > 1 ? 0.6 : 2.6) * dt; minSt = Math.min(minSt, st);
      const h = ground(p.x, p.z, p.y);
      if (st <= 0 || (kind === 'glide' && d < 5) || (kind === 'land' && d < 8) || (kind === 'walk' && d < 5)) vy = -20;      // (lets go of the leaf over the landing place)
      if (h > -100 && p.y <= h && p.y > h - 6) { p.y = h; P.mode = 'ground'; P.ground = true; vy = 0; }
      else if (p.y < -20) { falls++; if (V) seen.push('FELL'); if (falls > 3) break; p.x = safe[0]; p.z = safe[1]; p.y = T.height(p.x, p.z); P.mode = 'ground'; P.ground = true; st = 100; }
    }
  }
  const ok = t < 399 && falls < 1; if (!ok) bad++; console.log(`${ok ? '   ' : 'BAD'} ${name.padEnd(26)} from ${from.padEnd(10)} ${t.toFixed(0).padStart(4)} s  falls ${falls}  least stamina ${minSt.toFixed(0)}`); if (V || !ok) console.log('       ' + seen.join('  '));
}
const B = T.BYID, isle = (id, n) => go(B[id].x + 3, B[id].z + 3, undefined, n || id);
p.x = 42; p.z = 56; p.y = T.height(42, 56);
isle('aerie', 'Aerie (Wren, Lio)'); isle('harpdawn', 'the Dawn Harp'); sing('harpdawn');
go(225 + 4.2, -635 + 0.5, K.top + 3.1, 'the Temple (Orin, Vela)'); go(T.DOME[0] + 2.6, T.DOME[1], 372.5, 'the golden dome'); go(225 + 2.6, -635 + 3.6, K.top + 3.1, 'Sister Vela');
go(-640, -380, undefined, 'the Crystal Hollows'); isle('harpglass', 'the Glass Harp'); sing('harpglass'); go(-1050, 150, undefined, 'the Old Rookery'); isle('harpsun', 'the Sun Harp'); sing('harpsun'); isle('harpgold', 'the Golden Harp'); sing('harpgold');
go(940, -470, undefined, 'the eye of the storm'); isle('harpstorm', 'the Storm Harp'); sing('harpstorm'); isle('aerie', 'Elder Wren'); go(880, -530, undefined, 'the crown of rocks'); isle('heart', 'home'); isle('orchard'); isle('cascade2'); isle('cascade3'); isle('waystone'); isle('hollows'); isle('heart', 'home again'); isle('windstep'); isle('storm'); isle('sunfield');
console.log(bad ? bad + ' BAD' : 'every place reached');

// the stepping stones and the way to the storm, in numbers
const root = process.argv[2]; const T = await import('file://' + root + '/games/time-tree/js/world/sky_terrain.js'); const by = Object.fromEntries(T.ISLANDS.map(I => [I.id, I]));
const prof = (ax, az, bx, bz, step) => { const D = Math.hypot(bx - ax, bz - az), L = []; for (let d = 0; d <= D; d += step) { const x = ax + (bx - ax) * d / D, z = az + (bz - az) * d / D, h = T.islandAt(x, z); L.push(h ? h.I.id.replace('stone', 's:') + ' ' + T.height(x, z).toFixed(1) : '.'); } return L; };
const squeeze = (L, step) => { const o = []; let s = 0; for (let i = 1; i <= L.length; i++) { const a = L[s].split(' ')[0], b = i < L.length ? L[i].split(' ')[0] : null; if (a !== b) { const seg = L.slice(s, i); o.push(a === '.' ? `gap ${(seg.length * step).toFixed(0)} m` : `${a} ${seg[0].split(' ')[1]}..${seg[seg.length - 1].split(' ')[1]} (${(seg.length * step).toFixed(0)} m)`); s = i; } } return o.join(' | '); };
for (const [a, b] of [['orchard', 'harpgold'], ['cascade', 'cascade2'], ['sunfield', 'harpsun'], ['hollows', 'harpglass']]) {
  const st = T.ISLANDS.filter(I => I.id.startsWith('stone' + a)); let P = [by[a], ...st, by[b]];
  console.log(a, '->', b, ' stones', st.map(s => `${s.x.toFixed(0)},${s.z.toFixed(0)} y${s.y.toFixed(1)} r${s.r}`).join('  '));
  for (let i = 0; i + 1 < P.length; i++) console.log('   ', squeeze(prof(P[i].x, P[i].z, P[i + 1].x, P[i + 1].z, 0.5), 0.5));
}
for (const [n, U] of T.UPDRAFTS.entries()) for (const id of ['harpstorm', 'storm']) { const B = by[id], D = Math.hypot(U[0] - B.x, U[1] - B.z); if (D < 520) console.log('draft', n, U.join(','), '->', id, 'middle', D.toFixed(0), 'm, edge', (D - B.r).toFixed(0), 'm'); }
for (const id of ['aerie', 'waystone', 'harpdawn', 'windstep', 'temple']) for (const jd of ['harpstorm', 'storm']) { const A = by[id], B = by[jd]; console.log(id, 'y', A.y, '->', jd, 'y', B.y, 'edges', (Math.hypot(A.x - B.x, A.z - B.z) - A.r - B.r).toFixed(0), 'm'); }

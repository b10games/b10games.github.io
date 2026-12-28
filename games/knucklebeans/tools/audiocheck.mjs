// Measures the sound, since a test cannot listen.
//   tools/slot.sh node tools/audiocheck.mjs [--out folder] [--only sfx|music|cost] [--sec 24]
//   tools/slot.sh node tools/audiocheck.mjs --files audio/show.js,game/bosses/bigcroak.js        only the sounds that these files bring with them (all: every enemy and boss, and the film)
// Every effect and every track (at intensity 0, .5, 1) goes through the whole mixer in an OfflineAudioContext.
// Prints peak, rms, loudest 50 ms (dB), length, brightness (spectral centroid), start jump; draws overview.png.
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const out = arg('out', '/tmp/audiocheck'), only = arg('only', ''), sec = +arg('sec', 24);
const spec = fs.readFileSync(new URL('../SPEC.md', import.meta.url), 'utf8').split('## 10.')[1].split('## 11.')[0];
const names = line => [...(spec.split('\n').find(l => l.startsWith(line)) || '').matchAll(/`([a-z0-9_ ]+)`/g)].flatMap(m => m[1].split(' '));
const SFX = ['- UI', '- Run', '- Bean', '- Fight', '- Elements', '- Enemies', '- Bosses'].flatMap(names), MUSIC = names('- Music').filter(n => n !== 'intensity');

const { p, errs } = await page('games/knucklebeans/tools/audiocheck.html');
await p.evaluate(async () => {
  const A = await import('../js/audio/audio.js');
  const SR = 32000;
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j |= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let l = 2; l <= n; l <<= 1) for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) {
      const a = -2 * Math.PI * k / l, c = Math.cos(a), s = Math.sin(a), x = i + k, y = x + l / 2, tr = re[y] * c - im[y] * s, ti = re[y] * s + im[y] * c;
      re[y] = re[x] - tr; im[y] = im[x] - ti; re[x] += tr; im[x] += ti;
    }
  };
  const spectrum = (d, from) => { const re = new Float64Array(1024), im = new Float64Array(1024); for (let i = 0; i < 1024; i++) re[i] = (d[from + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / 1023)); fft(re, im); return Array.from({ length: 512 }, (_, k) => re[k] ** 2 + im[k] ** 2); };
  const db = x => Math.round(20 * Math.log10(x + 1e-9) * 10) / 10;
  const measure = (buf, sr) => {
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    let peak = 0, nan = 0, end = 0, top = 0, sum = 0;
    for (let i = 0; i < L.length; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a !== a) nan++; if (a > peak) peak = a; if (a > .004) end = i + 1; }
    const w = sr * .05 | 0;
    for (let i = 0; i < end; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += (L[j] || 0) ** 2; sum += e; top = Math.max(top, Math.sqrt(e / w)); }
    let num = 0, den = 0;
    for (let i = 0; i < end; i += Math.max(512, end / 200 | 0)) spectrum(L, i).forEach((e, k) => { num += e * k * sr / 1024; den += e; });
    return { peak: +peak.toFixed(3), rms: db(Math.sqrt(sum / (end || 1))), top: db(top), len: +(end / sr).toFixed(2), hz: Math.round(num / (den || 1)), jump: +Math.max(...[0, 1, 2, 3].map(i => Math.abs(L[i] - (L[i - 1] || 0)))).toFixed(3), nan };
  };
  const shots = {}, more = {};
  window.bring = async f => { const m = await import('../js/' + f), s = m.SHOW || m.default?.sounds || {}; Object.assign(more, s); return Object.keys(s); };
  window.effect = async name => {
    const off = new OfflineAudioContext(2, SR * 5, SR), a = new A.Sound(off); a.add(more);
    a.sfx(name);
    const buf = await off.startRendering();
    shots[name] = buf.getChannelData(0).slice();
    return measure(buf, SR);
  };
  window.tracks = {};
  window.track = async (name, i, sec) => {
    const off = new OfflineAudioContext(2, SR * sec, SR), a = new A.Sound(off);
    a.intensity(i); a.music(name, { fade: .05 }); a.player.pump(sec);
    const buf = await off.startRendering(), d = buf.getChannelData(0);
    window.tracks[name + ' ' + i] = d.slice();
    return measure(buf, SR);
  };
  window.stress = async () => {
    const off = new OfflineAudioContext(2, SR * 2, SR), a = new A.Sound(off);
    a.music('king3'); a.intensity(1); a.player.pump(2);
    for (let i = 0; i < 60; i++) { a.sfx('shatter_s', { delay: .5 + i % 3 * .004 }); a.sfx('hit_heavy', { delay: .5 }); a.sfx(['shatter_l', 'e_boom', 'king_slam', 'thunder', 'boss_down', 'quake_l'][i % 6], { delay: .5 }); }
    return { voices: a.voices.length, ...measure(await off.startRendering(), SR) };
  };
  window.cost = async () => {
    const a = new A.Sound(), names = Object.keys(a.sounds); a.start(); await a.ctx.resume();
    let t = performance.now(), worst = 0, worstName = '', bytes = 0;
    for (const n of names) for (let v = 0; v < 3; v++) { const s = performance.now(), b = a.render(n, v), ms = performance.now() - s; if (ms > worst) { worst = ms; worstName = n; } bytes += b.list[v].length * 4; if (v >= b.count - 1) break; }
    const draw = performance.now() - t;
    const frames = [], pick = ['shatter_s', 'hit_soft', 'hit_mid', 'xp', 'swing_m', 'e_nip', 'hit_wood', 'e_boom'];
    for (let f = 0; f < 60; f++) {
      await new Promise(r => setTimeout(r, 16));
      const s = performance.now();
      for (let k = 0; k < (f % 3 ? 3 : 4); k++) a.sfx(pick[(f + k) % pick.length], { at: { x: k * 4, y: 0, z: 6 } });
      a.update(); frames.push(performance.now() - s);
    }
    a.intensity(1); a.music('king3');     // pad is the costliest instrument, and nothing of it is drawn yet
    const mus = [];
    for (let f = 0; f < 240; f++) { await new Promise(r => setTimeout(r, 16)); const s = performance.now(); a.update(); mus.push(performance.now() - s); }
    const stat = x => ({ avg: +(x.reduce((p, q) => p + q) / x.length).toFixed(2), max: +Math.max(...x).toFixed(1) });
    return { sounds: names.length, drawAllMs: Math.round(draw), worst: worstName + ' ' + worst.toFixed(0) + ' ms', MB: +(bytes / 1e6).toFixed(1), sfxPerFrame: stat(frames), musicPerFrame: stat(mus), voices: a.voices.length, state: a.ctx.state };
  };
  window.picture = (effects, tracks) => {
    const cw = 150, ch = 90, cols = 8, rows = Math.ceil(effects.length / cols), c = document.createElement('canvas');
    c.width = cw * cols; c.height = rows * ch + tracks.length * 34 + 10;
    const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '11px sans-serif';
    effects.forEach((n, i) => {
      const x = i % cols * cw, y = (i / cols | 0) * ch, d = shots[n]; if (!d) return;
      // spectrogram, 1.2 s wide, 0..10 kHz
      for (let px = 0; px < cw - 4; px++) { const s = spectrum(d, px / (cw - 4) * SR * 1.2 | 0); for (let py = 0; py < ch - 16; py++) { const k = Math.round((py / (ch - 16)) ** 1.6 * 320), v = Math.max(0, Math.min(1, (10 * Math.log10(s[k] + 1e-9) + 20) / 60)); if (v) { g.fillStyle = `hsl(${250 - v * 200},90%,${v * 65}%)`; g.fillRect(x + px, y + ch - 3 - py, 1, 1); } } }
      g.fillStyle = '#fff'; g.fillText(n, x + 3, y + 11);
    });
    tracks.forEach((n, r) => {
      const y = rows * ch + 10 + r * 34;
      [0, .5, 1].forEach((i, k) => { const d = window.tracks[n + ' ' + i]; if (!d) return; const x = k * 400, step = d.length / 390; g.fillStyle = ['#6af', '#8e6', '#fb5'][k]; for (let px = 0; px < 390; px++) { let m = 0; for (let j = px * step | 0; j < (px + 1) * step; j += 3) m = Math.max(m, Math.abs(d[j])); g.fillRect(x + px, y + 16 - m * 16, 1, m * 32 + 1); } });
      g.fillStyle = '#fff'; g.fillText(n, 4, y + 8);
    });
    return c.toDataURL('image/png');
  };
});

const bad = [], row = (n, m) => `${n.padEnd(14)} ${String(m.peak).padStart(5)} ${String(m.rms).padStart(6)} ${String(m.top).padStart(6)} ${String(m.len).padStart(5)} ${String(m.hz).padStart(6)} ${String(m.jump).padStart(6)}`;
const check = (n, m) => { if (m.peak >= .95) bad.push(n + ' clips ' + m.peak); if (m.peak < .01) bad.push(n + ' is silent'); if (m.nan) bad.push(n + ' has NaN'); if (m.jump > .05) bad.push(n + ' clicks at the start ' + m.jump); };
const head = 'name            peak    rms    top   len     hz   jump';
fs.mkdirSync(out, { recursive: true });
const files = arg('files', ''); if (files) {
  const js = path.join(path.dirname(new URL(import.meta.url).pathname), '../js'), l = files === 'all' ? ['audio/show.js', ...['game/foes', 'game/bosses'].flatMap(d => fs.readdirSync(path.join(js, d)).map(f => d + '/' + f))] : files.split(','); console.log(head);
  for (const f of l) { const t = await p.evaluate(f => window.bring(f), f).catch(e => { bad.push(f + ': ' + String(e.message).slice(0, 200)); return []; }), text = fs.readFileSync(path.join(js, f), 'utf8'), own = new Set(t); if (t.length) console.log('-- ' + f); for (let i = 0; i < t.length; i += 4) for (const [n, m] of await p.evaluate(l => Promise.all(l.map(async n => [n, await window.effect(n)])), t.slice(i, i + 4))) { console.log(row(n, m)); check(n, m); }
    const all = new Set([...await p.evaluate(async () => Object.keys((await import('../js/audio/sounds.js')).SOUNDS)), ...own, ...await p.evaluate(async () => Object.keys((await import('../js/audio/show.js')).SHOW))]); for (const n of new Set([...text.matchAll(/sfx\('([a-z_0-9]+)'/g)].map(m => m[1]))) if (!all.has(n) && !(n.endsWith('_') && [...all].some(x => x.startsWith(n)))) bad.push(f + ' plays ' + n + ', which does not exist'); }
  console.log(bad.length ? 'PROBLEMS:\n' + bad.join('\n') : 'no problems'); await close(); process.exit(bad.length ? 1 : 0);
}
try {
  const all = await p.evaluate(async () => Object.keys((await import('../js/audio/sounds.js')).SOUNDS));
  for (const n of SFX) if (!all.includes(n)) bad.push('missing sound ' + n);
  const used = new Set([...execSync(`grep -rhoE "(sfx\\(|hurt: |die: )'[a-z_0-9]+'" ${path.join(path.dirname(new URL(import.meta.url).pathname), '../js')} || true`).toString().matchAll(/'(.*)'/g)].map(m => m[1]));
  const extra = [...used].filter(n => !all.includes(n)); if (extra.length) console.log('names used in js/ that are not in sounds.js (audio.add?):', extra.join(' '));
  if (!only || only === 'sfx') {
    console.log(SFX.length, 'names in SPEC,', all.length, 'sounds\n' + head);
    for (const n of all) { const m = await p.evaluate(n => window.effect(n), n); console.log(row(n, m)); check(n, m); }
    const s = await p.evaluate(() => window.stress()); console.log('180 big calls at once over king3:', JSON.stringify(s)); check('stress', s);
  }
  if (!only || only === 'music') {
    console.log('\n' + head.replace('name    ', 'track int'));
    for (const n of MUSIC) for (const i of [0, .5, 1]) { const m = await p.evaluate(a => window.track(...a), [n, i, sec]); console.log(row(n + ' ' + i, m)); check(n + ' ' + i, m); }
  }
  if (!only || only === 'cost') console.log('\ncost:', JSON.stringify(await p.evaluate(() => window.cost())));
  if (!only) {
    const show = ['hit_soft', 'hit_mid', 'hit_heavy', 'hit_crit', 'hit_metal', 'hit_stone', 'hit_glass', 'hit_wood', 'swing_s', 'swing_m', 'swing_l', 'shatter_s', 'shatter_m', 'shatter_l', 'clang', 'thunder', 'xp', 'levelup', 'card_legend', 'evolve_done', 'e_boom', 'e_warn', 'boing', 'cheer', 'dd_crow', 'tt_mask', 'tt_roar', 'mp_beam', 'mp_shatter', 'king_slam', 'king_roar', 'gate_open'];
    fs.writeFileSync(path.join(out, 'overview.png'), Buffer.from((await p.evaluate(a => window.picture(...a), [show, MUSIC])).split(',')[1], 'base64'));
    console.log('picture:', path.join(out, 'overview.png'));
  }
} catch (e) { console.log('ERROR', String(e.message).slice(0, 800)); process.exitCode = 1; }
console.log(bad.length ? 'PROBLEMS:\n' + bad.join('\n') : 'no problems');
if (bad.length) process.exitCode = 1;
if (errs().length) console.log(errs().slice(0, 8).join('\n').slice(0, 1500));
await close();

// The King's page and a bit of script: node mini/kingask.js "<js; returns something>" [picture name]     A, E, A.boss as on the page
const { openKing } = require('./kingpage'), fs = require('fs'), path = require('path');
(async () => {
  const R = await openKing({}), { p, errs, close } = R; const src = process.argv[2].startsWith('@') ? fs.readFileSync(process.argv[2].slice(1), 'utf8') : process.argv[2];
  const out = await p.evaluate(s => (0, eval)('(async () => {' + s + '})()'), src); console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
  if (process.argv[3]) { const u = await R.page(); fs.writeFileSync(path.join(__dirname, '..', 'out', process.argv[3] + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); }
  console.log('errors', errs.length, errs.slice(0, 4)); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });

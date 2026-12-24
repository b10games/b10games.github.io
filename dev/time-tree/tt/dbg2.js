const { open, close } = require('./lib');
(async () => {
  try { await open({ query: '?q=high', timeout: 25000 }); console.log('ready'); }
  catch (e) { console.log('timeout'); }
  await close();
})();

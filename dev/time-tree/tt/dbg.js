const { chromium } = require('playwright');
const lib = require('./lib');
(async () => {
  const o = lib.open({ query: '?q=high', timeout: 20000 });
  o.catch(e => {});
  // hook console separately
  const b = await chromium.launch();
  await new Promise(r => setTimeout(r, 22000));
  process.exit(0);
})();

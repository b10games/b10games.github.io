// the quest line in the HUD names the age it is in, once
const root = process.argv[2]; const S = await import('fs'); const src = S.readFileSync(root + '/games/time-tree/js/game/quests.js', 'utf8');
const m = src.match(/return e !== 'any' && e !== this\.here\(\).*;/)[0]; const f = new Function('e', 't', 'ERA_NAMES', m.replace('this.here()', "'forest'"));
const N = { forest: 'Magic Forest', sky: 'Sky Isles', city: 'Neon City' };
for (const [e, t] of [['forest', 'Talk'], ['sky', 'Talk'], ['city', 'Talk'], ['city', '(The way to *Neon City* is not open yet)'], ['any', 'Talk']]) console.log(e, '->', f(e, t, N));

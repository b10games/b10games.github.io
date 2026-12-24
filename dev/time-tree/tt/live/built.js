// builds the ages that are asked for (L.ages) while the game stands still
for (const id of L.ages || ['city']) { const t = Date.now(); await ev((id) => __app.eras[id] ? 1 : __app.buildEra(id, () => {}).then(() => 1), id); log(id + ' ' + (Date.now() - t) + ' ms'); }

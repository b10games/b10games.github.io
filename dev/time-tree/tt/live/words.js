// the words on the lanterns, close up
await ev(async () => {
  const A = __app, { Lantern, PAPER } = await import('./js/world/lanterns.js'), T = await import('three'), sc = A.scene, g = A.party.at(150, 893);
  A.__w = ['goodbye', 'hello', '1', 't', 'c', '9', '5', '3'].map((w, i) => { const l = new Lantern({ color: PAPER[(i * 3 + 1) % 10], word: w }); l.root.position.set(150 - 1.1 + (i % 4) * 0.72, g + 1.75 - Math.floor(i / 4) * 0.72, 893); l.light(1, true).update(0); sc.add(l.root); return l; });
  A.__look = A.state; A.look(150, g + 1.4, 895.4, 150, g + 1.32, 893); A.camera.fov = 45; A.camera.updateProjectionMatrix();
});
await ticks(p, 2); await H.snap('words');
await ev(() => { const A = __app; for (const l of A.__w) l.dispose(); A.camera.fov = 55; A.camera.updateProjectionMatrix(); A.state = 'play'; });

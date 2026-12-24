// writes down every sound that is asked for (L.heard = the list), also when the browser has no sound
await p.keyboard.press('F9'); for (let i = 0; i < 40; i++) { if (await ev(() => { const a = __app.audio; return a.ctx && a.ctx.state === 'running' && a.cooked; })) break; await sleep(500); }
await ev(() => { const A = __app; if (window.__ears) return; window.__ears = []; const a = A.audio, play = a.play.bind(a); a.play = (n, o) => { window.__ears.push([+(A.player ? performance.now() / 1000 : 0).toFixed(1), n, !!(a.bufs && a.bufs[n]), o && o.v]); return play(n, o); }; });
log('listening; sounds ready: ' + await ev(() => Object.keys(__app.audio.bufs || {}).length + ', context ' + (__app.audio.ctx && __app.audio.ctx.state)));

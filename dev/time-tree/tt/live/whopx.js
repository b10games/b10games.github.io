// who draws the white coil? switch every visible thing off, one at a time, and see when the picture changes
log(await ev(() => {
  const A = __app; A.state = 'still'; A.sky.hold = 6; A.look(-2, 175, -22, 60, 260, -178); A.camera.fov = 40; A.camera.updateProjectionMatrix(); A.camera.updateMatrixWorld();
  const R = A.renderer, sc = A.era.scene, cam = A.camera; const w = 320, h = 180, rt = new R.constructor.prototype.constructor.Object3D ? null : null; return 1;
}).catch(e => String(e).slice(0, 100)));
log(await ev(async () => {
  const { THREE } = await import('./js/core/engine.js'); const A = __app, R = A.renderer, sc = A.era.scene, cam = A.camera, w = 320, h = 180, rt = new THREE.WebGLRenderTarget(w, h);
  const shot = () => { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); R.setRenderTarget(null); return b; };
  // the box round the coil (picture 760 wide -> 320): x 365..395, y 215..355 of 428 from the top
  const box = [Math.round(366 / 760 * w), Math.round(392 / 760 * w), Math.round((1 - 350 / 428) * h), Math.round((1 - 225 / 428) * h)];
  const base = shot(), out = [], L = [...sc.children]; const diff = (b) => { let s = 0; for (let y = box[2]; y < box[3]; y++) for (let x = box[0]; x < box[1]; x++) { const i = (y * w + x) * 4; s += Math.abs(b[i] - base[i]) + Math.abs(b[i + 1] - base[i + 1]) + Math.abs(b[i + 2] - base[i + 2]); } return s; };
  L.forEach((c, i) => { if (!c.visible) return; c.visible = false; const d = diff(shot()); c.visible = true; if (d > 60) out.push([i, c.type, c.name || '', c.material && c.material.type || '', c.geometry && c.geometry.type || '', A.era.wild && A.era.wild.includes(c) ? 'wild' : '', Math.round(d), [c.position.x, c.position.y, c.position.z].map(Math.round).join(',')].join(' ')); });
  rt.dispose(); return out.join('\n');
}));
await ev(() => { __app.state = 'play'; __app.sky.hold = null; });

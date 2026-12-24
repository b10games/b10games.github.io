// Byte from all sides, close
const r = await ev(() => { const A = __app, B = A.town.find('byte'), p = B.root.position, o = []; const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 300; const g = cv.getContext('2d'); 
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a, i) => { const y = B.root.rotation.y + a; A.camera.position.set(p.x + Math.sin(y) * 1.1, p.y + 0.1, p.z + Math.cos(y) * 1.1); A.camera.fov = 40; A.camera.lookAt(p); A.camera.updateProjectionMatrix(); A.camera.updateMatrixWorld(); A.render(); g.drawImage(A.renderer.domElement, 280, 0, 720, 720, i * 300, 0, 300, 300); });
  return cv.toDataURL('image/png'); });
require('fs').writeFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/out/byte_sides.png', Buffer.from(r.split(',')[1], 'base64')); log('ok');

const d = await ev(() => { const h = window.__app.homing; return h && h.photo ? h.photo.toDataURL('image/jpeg', 0.92) : localStorage.getItem('tt_photo_v1'); });
if (!d) { log('no photo'); return; } require('fs').writeFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/out/photo.jpg', Buffer.from(d.split(',')[1], 'base64')); log('saved', d.length);

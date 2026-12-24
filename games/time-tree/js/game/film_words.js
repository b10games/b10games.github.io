// Who says what in the big films. words(app, talk, [[at, until, who, text], …]) makes the words at the bottom of the
// screen, and a voice for them: every bean talks in its own little sounds (audio/babble.js). Somebody who is seen while
// they talk moves their mouth: speak() is called every frame, talk.who and talk.t say who has the word and for how long.
import { damp } from '../core/engine.js';

export const WHO = { me: 'Sprig: ', old: 'Orin: ', wyn: 'Wyn: ', young: 'Orin: ', rowan: 'Elder Rowan: ', vela: 'Sister Vela: ', vesper: 'Dr. Vesper Kade: ', byte: 'Byte: ', pip: 'Pip: ', posy: 'Posy: ', hazel: 'Hazel: ', lumi: 'Lumi: ', odo: 'Odo: ', lio: 'Lio: ', skye: 'Skye: ', wren: 'Elder Wren: ', juno: 'Juno: ', pixel: 'Pixel: ', quill: 'Quill: ', fennick: 'Old Fennick: ', mayor: 'Whiskerby: ', big: 'Somebody very big: ', aegis: 'AEGIS: ', '': '' };
export const mark = (t) => t.replace(/\*(.+?)\*/g, '<b>$1</b>');
export function words(app, talk, list) {
  const captions = [], events = [];
  for (const [at, until, who, text] of list) {
    captions.push({ at, until, cls: 'story', text: who ? WHO[who] + '"' + mark(text) + '"' : mark(text) }); if (!who) continue;      // (who '' = nobody says it, it is only told)
    const n = text.replace(/[*.]/g, '').length;
    events.push({ at, fn: () => { talk.who = who; talk.t = Math.min(until - at - 0.2, 0.35 + n / 15); app.bus.emit('filmSays', { who, text, dur: until - at }); } });
  }
  return { captions, events };
}
// (O: the model of old Orin, if he is in the picture; rigs: { who: the bean that moves its mouth })
export function speak(app, talk, dt, O, rigs) { const on = talk.t > 0; if (on) talk.t -= dt; if (O) O.talk = damp(O.talk, on && talk.who === 'old' ? 1 : 0, 9, dt); if (rigs) for (const w in rigs) if (rigs[w]) rigs[w].talk = on && talk.who === w ? 1 : 0; }

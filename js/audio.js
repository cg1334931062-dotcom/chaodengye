/* 音乐和音效全部实时合成，没有音频文件。 */
(function (root) {
'use strict';
let ac, master, music, timer, noiseBuf, on = true, step = 0;
const now = () => ac.currentTime;
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = on ? .7 : 0; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  music = ac.createGain(); music.gain.value = .3; const dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = .42; fb.gain.value = .34; music.connect(master); music.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(master);
  // 潮声：缓慢起伏的滤波噪声
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .035; l.frequency.value = .09; lg.gain.value = .022; l.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g); g.connect(master); n.start(); l.start();
  timer = setInterval(tick, 480);
}
function tone(f, t, dur, vol, type = 'triangle', out = master, slide) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); }
function hiss(t, dur, vol, freq, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur); }
// 五声音阶随机游走，每八拍落回主音
const SC = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3]; let pos = 4;
function tick() { if (!on || document.hidden) return; const b = step++ % 16, t = now() + .02; if (b === 0) { tone(73.4, t, 3.4, .5, 'sine', music); pos = [2, 4, 5][step % 3]; } if (b === 8) tone([98, 110, 87.3][(step >> 4) % 3], t, 3, .42, 'sine', music);
  if (b % 2 === 0 ? Math.random() < .68 : Math.random() < .2) { pos = Math.max(0, Math.min(9, pos + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); tone(SC[pos], t, 1.7, .3, 'triangle', music); tone(SC[pos] * 2, t, .7, .07, 'sine', music); } }
const FX = {
  card: t => hiss(t, .12, .32, 2600), draw: t => hiss(t, .09, .2, 3600), pick: t => tone(700, t, .06, .1, 'sine'),
  hit: t => { hiss(t, .16, .7, 700, 'lowpass'); tone(150, t, .26, .55, 'sine', master, 48); }, lose: t => tone(260, t, .4, .25, 'triangle', master, 110), block: t => { tone(1250, t, .22, .16, 'square'); tone(1870, t, .3, .1, 'sine'); },
  heal: t => [392, 523, 659].forEach((f, i) => tone(f, t + i * .08, .5, .2, 'sine')), skill: t => { tone(587, t, .5, .18); tone(880, t + .07, .6, .14); }, miss: t => hiss(t, .22, .34, 1300),
  flip: t => { hiss(t, .06, .3, 3000); tone(440, t + .12, .16, .12); }, turn: t => { tone(880, t, .07, .2, 'square'); tone(660, t + .11, .08, .16, 'square'); }, ask: t => { tone(660, t, .18, .18, 'sine'); tone(990, t + .1, .26, .16, 'sine'); },
  die: t => { tone(98, t, 2.4, .6, 'sine'); tone(147, t, 1.8, .24); tone(233, t, 1.1, .12); }, round: t => { tone(196, t, 2.2, .4, 'sine'); tone(392, t, 1.6, .13, 'sine'); },
  win: t => [294, 392, 440, 587, 784].forEach((f, i) => tone(f, t + i * .15, 1.1, .26)), fail: t => [392, 349, 294, 220].forEach((f, i) => tone(f, t + i * .22, 1.1, .24))
};
root.CD.AUDIO = {init, fx(n) { if (ac && on && FX[n]) try { FX[n](now() + .005); } catch (e) { /* 声音失败不影响对局 */ } }, set(v) { on = v; if (master) master.gain.value = v ? .7 : 0; }, get on() { return on; }};
})(window);

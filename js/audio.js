/* 声音：对局里的背景音乐实时合成；首页、世界故事、角色介绍放 music/ 里的两首歌。音效的配方在 sounds.js，首页载完才取，第一次点击后趁空闲逐个合成好。
   线路：音效 → 左右声道 → 音效音量 →（一份进混响）→ 压缩器 → 总开关；音乐 → 音乐音量 → 遇到大动静时自动让一让 → 总开关。 */
(function (root) {
'use strict';
const CD = root.CD = root.CD || {}, node = typeof document === 'undefined';
let ac, W, noiseBuf, on = true, step = 0, vol = {music: .7, fx: .7, voice: .8}; const curve = v => v * v / .49; // 滑条 0.7 是原来的音量
const now = () => ac.currentTime;
/* 搭线路。测试时可以换成离线的声卡 */
function wire(ac) {
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, w = {};
  w.master = G(1, ac.destination); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.knee.value = 8; c.ratio.value = 4; c.attack.value = .004; c.release.value = .18; c.connect(w.master);
  w.fx = G(curve(vol.fx) * 1.1, c); w.say = G(curve(vol.voice), c); /* 角色语音，js/speech.js 用 */ w.duck = G(1, w.master); w.music = G(.21 * curve(vol.music), w.duck); w.tide = G(.7 * curve(vol.music), w.duck); w.song = G(.5 * curve(vol.music), w.duck);
  const L = ac.sampleRate * 1.3 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < L; i++) { const x = i / L; y += (Math.random() * 2 - 1 - y) * (.5 - .38 * x); d[i] = i < 400 ? 0 : y * Math.pow(1 - x, 3.2); } }
  const cv = ac.createConvolver(); cv.buffer = ir; w.room = G(.34, cv); cv.connect(w.fx); return w;
}
function init() {
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
  if (!ac) {
    ac = new AC(); W = wire(ac); W.master.gain.value = on ? 1 : 0; noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = .42; fb.gain.value = .34; W.music.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(W.duck);
    // 潮声：缓慢起伏的滤波噪声
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .035; l.frequency.value = .09; lg.gain.value = .022; l.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g); g.connect(W.tide); n.start(); l.start();
    setInterval(tick, 480); load().then(brew); sing();
  }
  wake();
}
/* 手机上切走再回来、来电话之后，声音会被系统停掉：回到页面或再点一下就接上 */
const wake = () => { if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); };
if (!node) { document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else wake(); }); for (const t of ['pointerup', 'keydown']) document.addEventListener(t, wake, {passive: true}); }

/* ---------- 音乐：五声音阶随机游走，每八拍落回主音 ---------- */
function tone(f, t, dur, v, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(W.music); o.start(t); o.stop(t + dur + .05); }
const SC = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3]; let pos = 4;
function tick() { if (held || tune && !sad.has(tune) || !on || !vol.music || document.hidden || ac.state !== 'running') return; const b = step++ % 16, t = now() + .02; if (b === 0) { tone(73.4, t, 3.4, .5, 'sine'); pos = [2, 4, 5][step % 3]; } if (b === 8) tone([98, 110, 87.3][(step >> 4) % 3], t, 3, .42, 'sine');
  if (b % 2 === 0 ? Math.random() < .68 : Math.random() < .2) { pos = Math.max(0, Math.min(9, pos + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); tone(SC[pos], t, 1.7, .3, 'triangle'); tone(SC[pos] * 2, t, .7, .07, 'sine'); } }
/* ---------- 歌：哪一页放哪首由 ui.js 定，换页时淡入淡出，回来接着上次的地方唱。取不到就退回合成的音乐 ---------- */
let tune = '', cur = null, held = false; const spot = {}, sad = new Set(), getting = new Map(), raw = new Map(), tideV = () => tune && !sad.has(tune) ? 0 : .7 * curve(vol.music);
function decode(b) { const OC = root.OfflineAudioContext || root.webkitOfflineAudioContext; let c; try { c = new OC(2, 1, 32000); } catch (e) { c = ac; } /* 降到 32000 赫兹，手机上省内存 */ return new Promise((ok, no) => { const r = c.decodeAudioData(b, ok, no); if (r) r.then(ok, no); }); }
/* 整首取下来再放：联机服务器和本地缓存都不支持分段取，Safari 直接放文件会没声音 */
function bytes(k) { let p = raw.get(k); if (!p) { p = fetch(document.getElementById('song-' + k).href).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); raw.set(k, p); p.catch(() => raw.delete(k)); } return p; }
function fetchSong(k) { let p = getting.get(k); if (!p) { p = bytes(k).then(b => { raw.delete(k); return decode(b); }); getting.set(k, p); const done = () => getting.delete(k); p.then(done, done); } return p; }
function hush() { if (!cur) return; const {k, s, g, at, d} = cur, t = now(); spot[k] = (t - at) % d; cur = null; g.gain.setTargetAtTime(0, t, .35); s.onended = () => g.disconnect(); s.stop(t + 2); }
function sing() {
  if (!ac || held) return; W.tide.gain.setTargetAtTime(tideV(), now(), .4); if (!tune) { hush(); return; } if (cur && cur.k === tune || !on || !vol.music) return; const k = tune;
  fetchSong(k).then(b => { if (held || tune !== k || cur && cur.k === k) return; hush(); const s = ac.createBufferSource(), g = ac.createGain(), t = now(), from = spot[k] || 0; s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, from ? .5 : .05); s.connect(g); g.connect(W.song); s.start(t, from); cur = {k, s, g, at: t - from, d: b.duration}; sad.delete(k); W.tide.gain.setTargetAtTime(0, t, .4); })
    .catch(() => { if (tune === k) hush(); sad.add(k); W.tide.gain.setTargetAtTime(tideV(), now(), .4); });
}
function song(k) { if (k === tune) return; tune = k; sad.delete(k); sing(); }
/* 人物展览用：again 从头放；at 放到第几秒（没在放是 null）；hold 停住，松开后接着放；quiet 这首歌现在出不了声 */
function again(k) { if (cur && cur.k === k) hush(); spot[k] = 0; if (k === tune) sing(); else song(k); }
const at = k => cur && cur.k === k ? Math.max(0, now() - cur.at) % cur.d : null, quiet = k => !ac || !on || !vol.music || sad.has(k);
function hold(v) { held = v; if (v) hush(); else sing(); }
/* 浏览器一般要等第一次点击才准出声；常来的人可能已被放行，那就一打开就放 */
function greet() { const AC = root.AudioContext || root.webkitAudioContext; if (ac || !on || !vol.music || !AC) return; bytes('main').catch(() => {}); /* 先取好，一点就能唱 */ const c = new AC(); setTimeout(() => { const ok = c.state === 'running'; c.close().catch(() => {}); if (ok) init(); }, 400); }
function duck(to, sec) { const g = W.duck.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .04); g.setTargetAtTime(1, t + sec, .35); }

/* ---------- 音效：合成、存好、播放 ---------- */
let loading = null; const bufs = new Map(), queue = [];
function load() { return loading ||= new Promise(ok => { if (CD.VOICE) { ok(); return; } const s = document.createElement('script'); s.src = document.getElementById('voices').href; s.onload = ok; s.onerror = () => { loading = null; }; document.head.append(s); }); }
function make(key, i) { let l = bufs.get(key); if (!l) bufs.set(key, l = []); if (l[i]) return l[i]; const d = CD.VOICE.render(key, i + 1), b = ac.createBuffer(1, d.length, CD.VOICE.SR); b.getChannelData(0).set(d); return l[i] = b; }
let brewing = false;
function brew() { // 每次只合成一条，不卡画面
  if (brewing || !ac || !CD.VOICE) return; if (!brew.all) { brew.all = true; for (const [k, v] of Object.entries(CD.VOICE.V)) for (let i = 0; i < v.k; i++) queue.push([k, i]); }
  brewing = true; const go = () => { const x = queue.shift(); if (!x) { brewing = false; return; } make(...x); setTimeout(go, 12); }; setTimeout(go, 200);
}
const live = [], last = new Map(); let turnOf = {};
/* 放一声。同一声 70 毫秒内不重复；同时最多 7 声，再多就让最早的淡出 */
function play(key, {v = 1, pan = 0, at = 0, room = 1, rate = 1} = {}) {
  if (!ac || !on || !vol.fx || !CD.VOICE || document.hidden) return; const R = CD.VOICE.recipe(key); if (!R) return; const t = now() + .004 + at;
  if (t - (last.get(key) ?? -9) < .07) return; last.set(key, t);
  const n = R.k, i = n > 1 ? turnOf[key] = ((turnOf[key] ?? Math.random() * n | 0) + 1 + (n > 2 && Math.random() < .5)) % n : 0, s = ac.createBufferSource(), g = ac.createGain(); let out = g; // 变体轮着来，不连着放同一个
  s.buffer = make(key, i); s.playbackRate.value = rate * (R.g === '角色技能' || n === 1 ? 1 : .97 + Math.random() * .06); g.gain.value = v * (.92 + Math.random() * .16); s.connect(g);
  if (pan && ac.createStereoPanner) { out = ac.createStereoPanner(); out.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(out); } out.connect(W.fx); if (room && R.g !== '点按') out.connect(W.room);
  s.start(t); const me = {g, end: t + s.buffer.duration}; live.push(me); s.onended = () => { const j = live.indexOf(me); if (j >= 0) live.splice(j, 1); out.disconnect(); };
  if (live.length > 7) { const x = live.shift(); x.g.gain.setTargetAtTime(0, now(), .04); }
  if (R.lv >= -19 && v > .6) duck(.45, Math.min(1.6, R.d * .7));
}

/* ---------- 对局里发生的事 → 该放哪几声（[代号, 音量, 延后秒数]） ---------- */
const ARM = {twin: 'blade', blade: 'blade', frost: 'blade', maul: 'heavy', axe: 'heavy', sabre: 'pole', spear: 'pole', trident: 'pole', fan: 'fan', bow: 'bow', box: 'box'};
const HURT = {blade: 'hurt-cut', pole: 'hurt-cut', heavy: 'hurt-blunt', bow: 'hurt-arrow', box: 'hurt-arrow'}, BY = {tide: 'hurt-wave', din: 'hurt-din', duel: 'hurt-cut', blaze: 'hurt-fire', storm: 'hurt-bolt'};
const eq = k => k === 'frost' ? 'eq-frost' : 'eq-' + (ARM[k] || k); let owner = null, act = null;
const skillKey = (p, n) => { if (!owner) { owner = {}; for (const h of Object.values(CD.HEROES)) for (const s of h.skills) owner[s.n] ||= h.id; } return `sk:${owner[n] || owner[n.split('·')[0]] || p.h.id}:${n}`; };
function score(e, me) {
  const p = e.p, w = p && p.eq && p.eq.w ? ARM[p.eq.w.k] : 'none', near = p === me || e.src === me || e.to === me || e.q === me || (e.ts && e.ts.includes(me)) ? 1 : .72, out = [], add = (k, v = 1, at = 0) => out.push([k, v * near, at]); // 和自己无关的事轻一些
  switch (e.t) {
    case 'use': { const k = e.kind; if (!e.resp) act = {p, k, w, nat: e.c && e.c.nat, ts: e.ts}; if (CD.KINDS[k].type === 'e') { add('use'); break; }
      if (k === 'hit') { if (e.resp && act && act.k === 'duel') { add('clash'); break; } add('hit-' + w, e.resp ? .8 : 1); const nat = e.c && e.c.nat; if (nat) add(nat === 'F' ? 'flame' : 'spark', .7, .06); } else add(k, e.resp ? .85 : 1); break; }
    case 'equip': add(eq(e.c.k)); break;
    case 'skill': add(skillKey(p, e.n)); break; case 'note': add(skillKey(p, e.n), .6); break;
    case 'virtual': act = {p, k: e.k, w: 'none', ts: e.ts}; add(e.k === 'hit' ? 'hit-none' : e.k, .8); break;
    case 'dmg': { if (e.lose) { add('lose'); break; } if (e.ab) add('shieldhit'); if (e.ab >= e.n) break;
      const mine = act && (act.k === 'storm' || act.k === 'duel' ? act.p === p || act.ts.includes(p) : act.p === e.src && act.ts.includes(p)), nat = e.nat; add(nat === 'F' ? 'hurt-fire' : nat === 'T' ? 'hurt-bolt' : mine ? (act.k === 'hit' ? HURT[act.w] : BY[act.k]) || 'hurt' : 'hurt', e.ab ? .7 : 1); if (e.n > 1) add('big', Math.min(1.15, .65 + e.n * .15), .02); break; }
    case 'draw': case 'move': for (let i = 0; i < Math.min(3, e.n); i++) add(e.t, 1 - i * .15, i * .09); break;
    case 'discard': for (let i = 0; i < Math.min(3, e.cs.length); i++) add('discard', 1 - i * .15, i * .08); break;
    case 'contest': add('contest'); if (p === me || e.q === me) add((p === me ? e.r : -e.r) > 0 ? 'cwin' : 'close', 1, .62); break;
    case 'turn': act = null; add(p === me ? 'my' : 'turn'); break;
    case 'debut': add(`sk:${p.h.id}:登场`); break;
    case 'scout': add(e.yes ? 'yes' : 'no'); break;
    case 'round': out.push(['round', 1, 0]); break; case 'die': out.push(['die', 1, 0]); break;
    case 'heal': case 'shield': case 'flip': case 'miss': case 'block': case 'dying': case 'pool': case 'take': case 'gift': case 'bane': case 'show': case 'mark': add(e.t); break; case 'lost': add('mark');
  }
  return out;
}
CD.AUDIO = {init, load, score, wire, duck, song, again, spot: at, hold, quiet, greet, get singing() { return cur ? cur.k : ''; }, port: () => ac && W ? {ac, W} : null, get vol() { return vol; }, get on() { return on; },
  play(k, o) { try { play(k, o); } catch (e) { /* 声音失败不影响对局 */ } },
  /* pan：-1 最左，1 最右；fast：快速模式，延后和余音都收短 */
  ev(e, me, pan = 0, fast = false) { try { for (const [k, v, at] of score(e, me)) play(k, {v, pan, at: at * (fast ? .5 : 1), room: !fast}); } catch (x) { /* 同上 */ } },
  audition(k) { init(); if (!ac) return; load().then(() => { duck(.12, 1.4); this.play(k, {}); }); },
  set(v) { on = v; if (W) { W.master.gain.setTargetAtTime(v ? 1 : 0, now(), .02); sing(); } },
  level(k, v) { vol = {...vol, [k]: v}; if (W) { const t = now(); if (k === 'voice') W.say.gain.setTargetAtTime(curve(v), t, .02); else if (k === 'fx') W.fx.gain.setTargetAtTime(curve(v) * 1.1, t, .02); else { W.music.gain.setTargetAtTime(.21 * curve(v), t, .02); W.song.gain.setTargetAtTime(.5 * curve(v), t, .02); W.tide.gain.setTargetAtTime(tideV(), t, .02); sing(); } } }};
if (node) module.exports = CD.AUDIO;
})(typeof window !== 'undefined' ? window : globalThis);

/* 全部音效的配方：用算式现场合成，没有音频文件。首页载完才取，第一次点击后趁空闲合成。
   每条配方是 V[代号] = {n 名字, g 试听分组, lv 响度, k 变体数, d 秒数, w(s) 画法}；s 上的画笔见 canvas()。
   响度由 render() 统一校准，所以配方里的音量只管各层之间的比例。加新声音后跑 node test/sound.js。 */
(function (root) {
'use strict';
const CD = root.CD = root.CD || {}, SR = 32000, TAU = Math.PI * 2;
/* 五声音阶 D F G A C，和背景音乐同调 */
const N = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3, 587.3, 698.5, 784, 880, 1046.5, 1174.7, 1396.9, 1568, 1760, 2093];
/* 敲击后的泛音：[倍频, 音量, 衰减秒数] */
const BELL = [[.5, .35, 1.9], [1, 1, 1.5], [1.19, .4, 1], [2, .5, .8], [2.74, .3, .5], [4.1, .15, .25]], IRON = [[1, 1, .5], [1.47, .8, .4], [2.09, .7, .32], [2.56, .5, .25], [3.71, .4, .18], [5.2, .25, .1]],
  GLASS = [[1, 1, .8], [2.32, .45, .5], [4.25, .25, .25], [6.6, .1, .12]], WOOD = [[1, 1, .1], [2.42, .55, .06], [4.3, .3, .035]], CLAY = [[1, 1, .17], [1.71, .6, .12], [2.93, .4, .07], [4.6, .2, .04]],
  GONG = [[1, 1, 1.7], [1.42, .6, 1.4], [2.03, .8, 1.1], [2.61, .6, .9], [3.37, .5, .6], [4.72, .35, .4], [6.1, .2, .25]];

function canvas(sec, seed) {
  const L = Math.ceil(sec * SR), b = new Float32Array(L); let a = seed | 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const s = {b, r, j: (x, p = .06) => x * (1 + (r() * 2 - 1) * p), pick: l => l[r() * l.length | 0],
    /* 敲：一组各自衰减的泛音。len 拉长或缩短余音 */
    ring(t, f, parts, v, len = 1) { const i0 = t * SR | 0; for (const [m, amp, dec] of parts) { const w = TAU * f * m / SR; if (w > 2.9) continue; const n = Math.min(L - i0, dec * len * SR | 0), g = Math.exp(-6.9 / (dec * len * SR)), c = 2 * Math.cos(w) * g, g2 = g * g; let y1 = 0, y2 = -Math.sin(w) / g * v * amp; for (let i = 0; i < n; i++) { const y = c * y1 - g2 * y2; y2 = y1; y1 = y; b[i0 + i] += y; } } return s; },
    /* 吹、滑音：f 滑到 f1；h 各次谐波；a 起音秒数；c 衰减的陡度；vib 颤音 */
    tone(t, f, dur, v, {f1 = f, h = [1], a = .008, c = 2, vib = 0} = {}) { const i0 = t * SR | 0, n = Math.min(L - i0, dur * SR | 0); let p = 0; for (let i = 0; i < n; i++) { const x = i / (dur * SR), q = i / SR; p += TAU * f * Math.pow(f1 / f, x) * (1 + vib * Math.sin(TAU * 5.4 * q) * Math.min(1, x * 3)) / SR; let y = 0; for (let k = 0; k < h.length; k++) y += h[k] * Math.sin(p * (k + 1)); b[i0 + i] += y * v * Math.min(1, q / a) * Math.pow(1 - x, c); } return s; },
    /* 风、水、布、火：滤过的噪声，频率从 f 滑到 f1；am 是每秒抖动次数，让声音发毛 */
    noise(t, dur, v, f, f1 = f, {q = 1, ty = 'bp', a = .004, c = 2, am = 0, dep = .8} = {}) { const i0 = t * SR | 0, n = Math.min(L - i0, dur * SR | 0); let z1 = 0, z2 = 0, g = 0, k = 1 / q, d = 0, m = 1, mt = 1, nx = 0;
      for (let i = 0; i < n; i++) { const x = i / (dur * SR); if (!(i & 31)) { g = Math.tan(Math.PI * Math.min(.46, f * Math.pow(f1 / f, x) / SR)); d = 1 / (1 + g * (g + k)); } if (am && i >= nx) { mt = 1 - dep * r(); nx = i + SR / am * (.4 + r() * 1.2); } m += (mt - m) * .02;
        const u = r() * 2 - 1, hp = (u - (g + k) * z1 - z2) * d, bp = g * hp + z1; z1 = g * hp + bp; const lp = g * bp + z2; z2 = g * bp + lp; b[i0 + i] += (ty === 'bp' ? bp * k : ty === 'lp' ? lp : hp) * v * m * Math.min(1, i / SR / a) * Math.pow(1 - x, c); } return s; },
    /* 拨弦：弦上来回跑的波，br 越大越亮 */
    pluck(t, f, dur, v, br = .5) { const i0 = t * SR | 0, n = Math.min(L - i0, dur * SR | 0), D = SR / f - .5, M = Math.floor(D), fr = D - M, d = new Float32Array(M + 2), g = Math.pow(10, -3 / (f * dur)); let lp = 0, p = 0, z = 0; for (let i = 0; i < d.length; i++) { lp += ((r() * 2 - 1) - lp) * (.15 + br * .85); d[i] = lp; } let mean = 0; for (const y of d) mean += y / d.length; for (let i = 0; i < d.length; i++) d[i] -= mean;
      const S = d.length; for (let i = 0; i < n; i++) { const a0 = d[(p - M + S) % S], a1 = d[(p - M - 1 + S) % S], y = a0 + (a1 - a0) * fr, o = (y + z) * .5 * g; z = y; d[p] = o; p = (p + 1) % S; b[i0 + i] += o * v * 1.6 * Math.min(1, (n - i) / 600); } return s; },
    /* 常用的小组合 */
    drum(t, f, v, dur = .28) { s.tone(t, f * 2.1, dur, v, {f1: f, a: .002, c: 2.5}); s.ring(t, f * 2.9, [[1, .35, .12], [1.6, .25, .09], [2.3, .2, .06]], v); return s.noise(t, .05, v * .6, 1500, 600, {q: .7}); },
    bub(t, f, v, dur = .07) { return s.tone(t, f, dur, v, {f1: f * 1.8, a: .006, c: 1.4}); },
    bubs(t, n, gap, f, v, up = 0) { for (let i = 0; i < n; i++) s.bub(t + i * gap * s.j(1, .4), s.j(f, .3) * (1 + up * i / n), v * s.j(1, .4), s.j(.06, .3)); return s; },
    crack(t, dur, n, v) { for (let i = 0; i < n; i++) s.noise(t + r() * dur, .004 + r() * .012, v * (.3 + r()), 1800 + r() * 4000, undefined, {q: 1.5, a: .0005}); return s; },
    slap(t, v, f = 2400) { s.noise(t, .035, v, f, f * .5, {q: .8, a: .001}); return s.noise(t, .05, v * .5, 500, 250, {q: .9, a: .001}); },
    thud(t, v) { s.tone(t, 260, .2, v, {f1: 70, h: [1, .4, .2], a: .002, c: 2.4}); return s.noise(t, .1, v * .9, 1300, 350, {ty: 'lp', a: .001}); }};
  return s;
}

const V = {}, add = (g, lv, l) => { for (const [id, x] of Object.entries(l)) V[id] = {g, lv, k: 2, d: .5, ...x}; };

/* ---------- 牌 ---------- */
add('用牌', -21, {
  'hit-none': {n: '突袭：空手', k: 3, d: .3, w: s => s.noise(0, .22, 1, s.j(500), 2300, {q: 1.4, a: .09, c: 1.5}).noise(.05, .1, .3, 300, 200, {ty: 'lp', a: .03})},
  'hit-blade': {n: '突袭：刀剑', k: 3, d: .75, w: s => s.noise(0, .2, 1, 1400, s.j(5200), {q: 1.6, a: .08, c: 1.4}).ring(.07, s.j(2050), IRON, .12, 1.1)},
  'hit-heavy': {n: '突袭：重兵器', k: 3, d: .45, w: s => s.noise(0, .36, 1, 260, s.j(1100), {q: 1.1, a: .2, c: 1}).tone(.04, 130, .3, .35, {f1: 210, h: [1, .5, .3], a: .15, c: 1})},
  'hit-pole': {n: '突袭：长兵器', k: 3, d: .5, w: s => s.noise(0, .15, .8, 700, 2600, {q: 2.2, a: .06}).noise(.11, .2, 1, s.j(900), 3600, {q: 2.4, a: .07}).ring(.13, s.j(1320), IRON, .08, .8)},
  'hit-bow': {n: '突袭：弓', k: 3, d: .5, w: s => s.pluck(0, s.j(196), .28, 1, .9).noise(.01, .02, .7, 2600).noise(.03, .3, .5, 5200, 1700, {q: 3, a: .02, c: 1.3})},
  'hit-box': {n: '突袭：连珠匣', k: 3, d: .4, w: s => { for (let i = 0; i < 3; i++) s.ring(i * .055, s.j(820), WOOD, .8).noise(i * .055 + .01, .11, .6, 4800, 2200, {q: 2.5}); }},
  'hit-fan': {n: '突袭：羽扇', k: 3, d: .5, w: s => s.noise(0, .14, .7, 700, 1500, {q: .9, a: .05}).noise(.12, .3, 1, s.j(900), 2700, {q: .9, a: .1, am: 45, dep: .5})},
  flame: {n: '附上火', d: .7, w: s => s.noise(0, .6, 1, 420, 1500, {ty: 'lp', a: .14, c: 1.5, am: 28, dep: .6}).noise(.02, .4, .3, 2200, 3400, {a: .1, am: 40}).crack(.1, .45, 12, .5)},
  spark: {n: '附上雷', d: .55, w: s => { for (let i = 0; i < 4; i++) s.noise(i * s.j(.07, .3), .05, 1 - i * .18, 3800, 1500, {q: .8, a: .001, am: 190, dep: 1}); s.tone(0, 1900, .22, .16, {f1: 160, h: [1, .7, .5, .4]}); }},
  dodge: {n: '闪身', k: 3, d: .35, w: s => s.noise(0, .13, 1, 900, s.j(3600), {q: 1.3, a: .05}).noise(.1, .17, .6, 3200, 1000, {q: 1.3, a: .03}).noise(.17, .04, .5, 420, 200, {ty: 'lp', a: .002})},
  soup: {n: '暖汤', d: .95, w: s => s.ring(0, s.j(1180, .03), GLASS, .35, .45).bubs(.07, 7, .055, 420, .5, .6).tone(.18, N[7], .7, .3, {a: .06, h: [1, .25]}).tone(.3, N[9], .6, .28, {a: .06, h: [1, .2]})},
  edge: {n: '姜酒', d: .85, w: s => s.tone(0, 380, .05, 1, {f1: 1050, a: .002}).noise(0, .03, .5, 1500).bubs(.12, 13, .04, 480, .5, 1.1).noise(.12, .5, .16, 1500, 2600, {q: 1.5, a: .05, am: 30}).ring(.64, 1560, GLASS, .22, .4)},
  salve: {n: '敷药', d: .95, w: s => { for (let i = 0; i < 3; i++) s.noise(i * .15, .13, .8, s.j(1100), 1900, {q: 1.2, a: .04, am: 90}).ring(i * .15, s.j(620), CLAY, .25, .6); s.pluck(.48, N[10], .45, .6, .4).pluck(.56, N[13], .38, .45, .4); }},
  dig: {n: '翻箱', d: .6, w: s => { s.noise(0, .4, .35, 1700, 2600, {q: .8, a: .03, am: 26}); for (let i = 0; i < 5; i++) s.ring(i * s.j(.07, .3), s.pick([340, 430, 520, 660]), WOOD, .8 - i * .08); s.ring(.42, 980, WOOD, .9).ring(.43, 2600, IRON, .1, .3); }},
  snatch: {n: '暗渡', d: .7, w: s => s.noise(0, .34, .6, 350, 1300, {q: 1.6, a: .22, c: .8, am: 14, dep: .5}).bub(.08, 300, .5).bub(.2, 360, .5).pluck(.33, N[8], .16, .8, .8).pluck(.4, N[12], .28, .8, .8)},
  toss: {n: '掀摊', d: .8, w: s => { s.thud(0, .9); for (let i = 0; i < 9; i++) s.ring(.02 + s.r() * .45 * (.3 + i / 13), 600 + s.r() * 2600, i % 3 ? CLAY : GLASS, .6 - i * .04, .7); s.noise(0, .25, .4, 3000, 1500, {q: .7, am: 50}); }},
  duel: {n: '对峙', d: .9, w: s => { for (const [t, f, v] of [[0, 940, .7], [.24, 1180, 1]]) s.ring(t, s.j(f, .04), IRON, v * .55, 1.1).noise(t, .07, v * .8, 4500, 2500, {q: .7, a: .001}); s.drum(.24, 92, .5); }},
  clash: {n: '应战', k: 3, d: .6, w: s => s.ring(0, s.j(1060, .14), IRON, .6, .9).ring(.012, s.j(1490, .1), IRON, .35, .6).noise(0, .06, .9, 4200, 2500, {q: .7, a: .001})},
  blaze: {n: '照影', d: .95, w: s => s.ring(0, N[14], GLASS, .4).ring(.03, N[17], GLASS, .25).noise(.1, .6, .9, 500, 1900, {q: .8, a: .16, am: 24, dep: .5}).crack(.2, .5, 12, .4)},
  borrow: {n: '借桨', d: .8, w: s => { for (let i = 0; i < 9; i++) s.ring(i * .026 * (1 + i * .05), 330 + i * 16, WOOD, .5 + i * .03, .7); s.noise(.32, .35, .9, 700, 1900, {q: .8, a: .06, am: 25}).bubs(.4, 4, .06, 420, .5); }},
  market: {n: '开市', d: .9, w: s => { s.drum(0, 170, .6, .16).drum(.13, 200, .7, .16); for (let i = 0; i < 9; i++) s.ring(.24 + i * s.j(.05, .5), 2100 + s.r() * 1700, IRON, .3, .35); }},
  lantern: {n: '放灯', d: 1.6, w: s => { [5, 6, 8, 9, 10].forEach((k, i) => s.ring(i * .12, N[k] * 2, GLASS, .5 - i * .04, 1.1).tone(i * .12, N[k], .7, .3, {a: .05})); s.noise(0, .9, .14, 900, 3000, {q: .8, a: .4}); }},
  din: {n: '鼓噪', d: 1.15, w: s => { let t = 0; for (let i = 0; i < 9; i++) { s.drum(t, s.j(i % 2 ? 128 : 112, .03), .55 + i * .05, .2); t += .15 - i * .011; } s.noise(t, .3, .6, 5000, 3200, {q: .6}).drum(t, 88, 1.1, .3).ring(t, 520, GONG, .1, .3); }},
  tide: {n: '涨潮', d: 1.4, w: s => s.noise(0, 1, .9, 260, 1500, {ty: 'lp', a: .42, c: 1.1}).noise(.3, .95, .55, 2600, 900, {q: .6, a: .13, c: 1.6, am: 22, dep: .4}).tone(.1, 90, .8, .25, {f1: 140, h: [1, .6, .4], a: .35}).bubs(.7, 7, .08, 600, .14)},
  cable: {n: '连缆', d: .75, w: s => { for (let i = 0; i < 9; i++) s.ring(i * .046, s.j(1700, .25), IRON, .45, .22); s.ring(.45, 420, IRON, .8, .45).noise(.45, .05, .7, 1200, 600); }},
  clear: {n: '拨雾', d: 1.3, w: s => s.noise(0, .4, .8, 900, 4200, {q: 1, a: .16, c: 1.2}).ring(.2, N[15], BELL, .4, .9).ring(.27, N[18], GLASS, .25)},
  fog: {n: '困雾', d: 1.1, w: s => s.tone(0, N[1], 1, .5, {f1: N[0], h: [1, .7, .5, .3, .2, .1], a: .16, c: 1.2}).tone(0, N[1] * 1.012, 1, .3, {f1: N[0], h: [1, .7, .5, .3], a: .2, c: 1.2}).noise(0, 1, .35, 700, 380, {ty: 'lp', a: .3})},
  famine: {n: '断炊', d: .75, w: s => s.noise(0, .22, .4, 1500, 900, {q: 2.2, a: .05, am: 70}).ring(.2, 410, CLAY, .9, 1.4).ring(.42, 345, CLAY, .8, 1.7)},
  storm: {n: '滚雷', d: 1.4, w: s => s.crack(0, .06, 5, 1).noise(0, .16, .6, 2400, 700, {q: .6, a: .002}).noise(.05, 1.25, 1, 700, 190, {ty: 'lp', a: .06, c: 1.4, am: 13, dep: .75}).tone(.05, 120, .7, .3, {f1: 60, h: [1, .7, .5, .3]})},
  use: {n: '出一张牌', lv: -26, k: 3, d: .15, w: s => s.noise(0, .07, .5, 3200, 1700, {q: 1, a: .03}).slap(.06, 1, s.j(2300))}
});
/* ---------- 装备 ---------- */
add('装备', -23, {
  'eq-blade': {n: '断潮刃、双股刃', d: .95, w: s => s.noise(0, .26, .8, 2200, s.j(6000), {q: 2, a: .16, c: .8}).ring(.2, s.j(2120, .04), IRON, .3, 1.6)},
  'eq-frost': {n: '凝霜刃', d: 1, w: s => { s.noise(0, .24, .6, 2600, 6500, {q: 2, a: .15, c: .8}); for (let i = 0; i < 6; i++) s.ring(.2 + i * .05, s.pick([2350, 2794, 3136, 3520, 4186]), GLASS, .3, .5); }},
  'eq-heavy': {n: '空掌锤、破岩斧', d: .8, w: s => s.noise(0, .1, .3, 900, 500, {am: 60}).thud(.09, 1).ring(.09, s.j(470, .04), IRON, .5, 1)},
  'eq-pole': {n: '回澜刀、并蒂枪、三岔戟', d: .7, w: s => s.noise(0, .18, .7, 800, 2400, {q: 2, a: .08}).ring(.18, 290, WOOD, 1, 1.4).ring(.2, s.j(1350, .04), IRON, .25, 1)},
  'eq-bow': {n: '望潮弓', d: .75, w: s => { for (let i = 0; i < 7; i++) s.ring(i * .034, 420 + i * 25, WOOD, .3, .5); s.pluck(.3, 220, .4, 1, .7); }},
  'eq-box': {n: '连珠匣', d: .5, w: s => { for (let i = 0; i < 5; i++) s.ring(i * .05, 1150 + i * 60, WOOD, .5).noise(i * .05, .01, .4, 3500); s.ring(.32, 480, WOOD, 1, 1.4).ring(.32, 1600, IRON, .2, .4); }},
  'eq-fan': {n: '赤羽扇', d: .6, w: s => s.crack(0, .12, 10, .5).noise(.06, .14, .7, 900, 1900, {q: .8, a: .05}).noise(.24, .3, 1, 700, 1700, {q: .8, a: .1, am: 40, dep: .4})},
  'eq-mirror': {n: '铜镜甲', d: 1, w: s => { for (let i = 0; i < 4; i++) s.ring(i * .05, s.j(1900, .2), IRON, .25, .3); s.ring(.2, 640, GONG, .7, .5); }},
  'eq-wood': {n: '乌木盾', d: .5, w: s => s.ring(0, 250, WOOD, .8, 2).thud(.15, .8).ring(.15, 196, WOOD, 1, 2.4)},
  'eq-cape': {n: '蓑衣', d: .6, w: s => { for (let i = 0; i < 3; i++) s.noise(i * .14, .17, .9 - i * .15, s.j(2600), 1500, {q: .7, a: .05, am: 75}); }},
  'eq-robe': {n: '暖袍', d: .75, w: s => s.noise(0, .22, .9, 650, 1200, {q: .8, a: .08}).noise(.18, .2, .8, 900, 420, {q: .8, a: .04}).tone(.22, N[8], .45, .22, {a: .08})},
  'eq-bell': {n: '雾铃', d: 1.2, w: s => s.ring(0, N[17], BELL, .5, .55).ring(.17, N[18], BELL, .5, .6).ring(.36, N[17], BELL, .25, .5)},
  'eq-boots': {n: '快靴', d: .5, w: s => { for (let i = 0; i < 4; i++) s.ring(i * .1, i % 2 ? 410 : 350, CLAY, .7 + i * .1, .7).noise(i * .1, .03, .6, 900, 500, {a: .001}); }}
});
/* ---------- 受伤与回复 ---------- */
add('受伤与回复', -18, {
  hurt: {n: '受伤', k: 3, d: .3, w: s => s.thud(0, 1).noise(0, .06, .6, s.j(1700), 900, {a: .001})},
  'hurt-cut': {n: '被刀剑砍中', k: 3, d: .4, w: s => s.thud(.015, .5).noise(0, .16, 1.1, 6500, s.j(2400), {q: .7, a: .001, c: 1.5}).ring(0, s.j(1850), IRON, .22, .8)},
  'hurt-blunt': {n: '被重物砸中', k: 3, d: .45, w: s => s.thud(0, 1.1).ring(0, s.j(185), WOOD, 1.2, 3).ring(.06, s.j(440), CLAY, .6, 1.2).drum(0, 78, .7, .42).crack(.03, .16, 7, .5)},
  'hurt-arrow': {n: '中箭', k: 3, d: .4, w: s => { s.thud(0, .35).ring(0, s.j(390), WOOD, 1.1, 1.3); for (let i = 0; i < 8; i++) s.ring(.03 + i * .032, 640, WOOD, .5 - i * .055, .7); }},
  'hurt-wave': {n: '被浪打中', k: 2, d: .65, w: s => s.thud(0, .7).noise(0, .5, 1, 2200, 600, {q: .6, a: .008, am: 35, dep: .4}).bubs(.12, 6, .05, 520, .3)},
  'hurt-din': {n: '被鼓噪震到', k: 2, d: .4, w: s => s.drum(0, s.j(105), 1, .32).noise(0, .1, .6, 1600, 600)},
  'hurt-fire': {n: '烧伤', k: 2, d: .75, w: s => s.thud(0, .7).noise(0, .6, .9, 1900, 600, {q: .6, a: .012, am: 30, dep: .6}).crack(.03, .5, 16, .6)},
  'hurt-bolt': {n: '雷击', k: 2, d: .9, w: s => s.noise(0, .09, 1.2, 5000, 1200, {q: .5, a: .0005}).crack(0, .12, 9, 1).tone(0, 1500, .18, .3, {f1: 90, h: [1, .8, .6, .5, .4]}).noise(.05, .8, .8, 800, 200, {ty: 'lp', am: 16, dep: .7})},
  big: {n: '重伤（2 点以上）', lv: -17, d: .95, w: s => s.drum(0, 62, 1, .5).thud(0, .8).ring(0, 330, GONG, .25, .5).noise(0, .3, .4, 3000, 700, {q: .5, a: .002})},
  lose: {n: '失去体力', lv: -22, d: .65, w: s => s.tone(0, N[7], .55, .5, {f1: N[2], h: [1, .4, .2], a: .015, c: 1.4}).noise(0, .45, .35, 1300, 500, {q: 1.2, a: .06})},
  heal: {n: '回复体力', lv: -23, d: 1.2, w: s => { [7, 9, 12].forEach((k, i) => s.pluck(i * .09, N[k], .6, .55, .35).ring(i * .09, N[k] * 2, GLASS, .16)); s.noise(0, .5, .1, 1600, 3600, {a: .2}); }},
  shield: {n: '获得护盾', lv: -23, d: 1, w: s => s.tone(0, N[3], .5, .4, {f1: N[5], h: [1, .5, .25], a: .12, c: 1.2}).ring(.16, N[13], BELL, .4, .6).ring(.2, 620, IRON, .15, .6)},
  shieldhit: {n: '护盾挡下伤害', lv: -20, d: .7, w: s => s.ring(0, s.j(560), IRON, .8, 1.1).ring(0, 880, BELL, .3, .35).thud(0, .5)},
  block: {n: '攻击无效', lv: -21, d: .6, w: s => s.ring(0, s.j(260), WOOD, 1, 1.6).ring(.004, s.j(1240), IRON, .45, .8).noise(0, .03, .6, 2500)},
  miss: {n: '闪开', lv: -26, k: 3, d: .3, w: s => s.noise(0, .24, 1, 2600, s.j(700), {q: 1.2, a: .03})},
  dying: {n: '濒死', lv: -19, d: 1.15, w: s => { for (const t of [0, .52]) s.drum(t, 66, 1, .22).drum(t + .17, 56, .7, .25); s.tone(0, N[4], 1.1, .13, {f1: N[3], h: [1, .5, .3], a: .3}); }},
  die: {n: '出局', lv: -18, d: 2.4, w: s => s.ring(0, 196, BELL, .8, 1.5).ring(0, 98, GONG, .5, 1.3).noise(.12, .8, .28, 2600, 500, {q: .8, a: .05}).tone(.3, N[7], 1.2, .14, {f1: N[3], a: .2})}
});
/* ---------- 对局提示 ---------- */
add('对局提示', -24, {
  my: {n: '轮到你', lv: -21, d: 1.1, w: s => s.ring(0, 880, WOOD, 1, 1.3).ring(.13, 880, WOOD, 1, 1.3).ring(.27, N[13], BELL, .55, .8).ring(.27, N[10], BELL, .35, .8)},
  turn: {n: '轮到别人', lv: -34, k: 3, d: .15, w: s => s.ring(0, s.j(620, .03), WOOD, 1)},
  round: {n: '新的一轮', d: 2, w: s => s.drum(0, 90, .8, .3).ring(.02, 233, GONG, .6, 1.1).ring(.02, N[5], BELL, .3, 1)},
  draw: {n: '摸牌', lv: -29, k: 3, d: .11, w: s => s.noise(0, .09, 1, 2600, s.j(5200), {q: 1.2, a: .025})},
  discard: {n: '弃牌', lv: -29, k: 3, d: .13, w: s => s.noise(0, .08, .8, 3600, 1300, {q: 1, a: .015}).slap(.05, .7, 1500)},
  move: {n: '牌被拿走', lv: -26, d: .28, w: s => s.noise(0, .24, 1, 1500, 4300, {q: 1.4, a: .11}).ring(.17, 760, WOOD, .3)},
  flip: {n: '判定', d: .95, w: s => { s.noise(0, .06, .7, 3400, 1800, {a: .02}).slap(.06, 1, 2000); for (let i = 0; i < 5; i++) s.ring(.16 + i * .1, N[i % 2 ? 14 : 13], GLASS, .2 + i * .04, .5); }},
  contest: {n: '拼点', d: .7, w: s => s.slap(0, 1).slap(.12, 1.1, 1900).drum(.28, 110, .8).drum(.4, 130, .9).ring(.4, 900, IRON, .15, .5)},
  cwin: {n: '拼点赢了', d: .7, w: s => s.pluck(0, N[10], .3, .8, .6).pluck(.09, N[13], .5, .9, .6)},
  close: {n: '拼点没赢', d: .6, w: s => s.pluck(0, N[8], .25, .8, .4).pluck(.11, N[6], .4, .9, .3)},
  pool: {n: '亮出一排牌', d: .55, w: s => { for (let i = 0; i < 6; i++) s.slap(i * .065, .8, 1800 + i * 200); }},
  take: {n: '拿走一张', lv: -27, k: 3, d: .3, w: s => s.noise(0, .1, .8, 2400, 4300, {a: .03}).pluck(.07, s.pick([N[10], N[12], N[13]]), .2, .5, .5)},
  gift: {n: '交出毒菇', d: .7, w: s => s.noise(0, .25, .8, 1700, 3000, {a: .1}).pluck(.2, N[8], .22, .7, .5).pluck(.31, 466.2, .35, .7, .4)},
  bane: {n: '毒发', d: .75, w: s => s.bubs(0, 6, .05, 260, .8).tone(.06, 330, .6, .5, {f1: 160, h: [1, .4, .3], vib: .04}).noise(.05, .4, .3, 1900, 700, {am: 25})},
  show: {n: '亮出手牌', d: .6, w: s => s.slap(0, 1).ring(.05, N[14], GLASS, .35, .6)},
  yes: {n: '明察：是熄灯客', lv: -21, d: 1.4, w: s => s.drum(0, 80, 1, .3).tone(.03, N[5], 1.1, .3, {h: [1, .6, .4, .2], a: .02}).tone(.03, 311.1, 1.1, .3, {h: [1, .6, .4, .2], a: .02})},
  no: {n: '明察：不是', d: 1, w: s => s.pluck(0, N[7], .4, .7, .4).pluck(.12, N[10], .6, .7, .4).ring(.12, N[15], GLASS, .15)},
  mark: {n: '状态变化', lv: -30, k: 3, d: .3, w: s => s.ring(0, s.j(1250), IRON, .5, .35).ring(.05, s.j(980), WOOD, .5)},
  ask: {n: '等你选', lv: -26, k: 1, d: .6, w: s => s.ring(0, N[11], GLASS, .6, .5).ring(.1, N[13], GLASS, .6, .6)},
  askhit: {n: '有人冲你来', lv: -21, k: 1, d: .6, w: s => { for (const t of [0, .15]) s.ring(t, 700, WOOD, .9, 1.4).pluck(t, N[10], .2, .5, .9); s.pluck(.3, N[13], .3, .7, .9); }},
  win: {n: '胜利', lv: -18, k: 1, d: 3, w: s => { [5, 7, 8, 10, 12, 13].forEach((k, i) => s.pluck(i * .13, N[k], 1.2, .55, .6).ring(i * .13, N[k] * 2, GLASS, .1)); for (const t of [.78, .91, 1.04]) s.drum(t, 110, .6, .2); s.drum(1.2, 80, 1, .4).ring(1.2, 293.7, GONG, .35, 1).ring(1.2, N[15], BELL, .3, 1.1); for (const k of [5, 8, 10]) s.pluck(1.2, N[k], 1.7, .5, .5); }},
  fail: {n: '失败', lv: -20, k: 1, d: 2.8, w: s => { [8, 7, 6, 5].forEach((k, i) => s.pluck(i * .27, N[k], .9, .6, .3)); s.ring(1.1, 146.8, BELL, .6, 1).ring(1.1, 98, GONG, .3, 1).pluck(1.1, N[0] * 2, 1.4, .4, .2).noise(1.1, 1.5, .15, 900, 300, {ty: 'lp', a: .4}); }},
  even: {n: '平局', lv: -21, k: 1, d: 2, w: s => { [5, 8, 7, 8].forEach((k, i) => s.pluck(i * .2, N[k], .9, .6, .4)); s.ring(.6, N[8], BELL, .3, .9); }}
});
/* ---------- 点按 ---------- */
add('点按', -32, {
  pick: {n: '选牌', k: 3, d: .09, w: s => s.noise(0, .04, .8, 3000, 2000, {a: .008}).ring(.012, s.j(1050, .03), WOOD, .4, .6)},
  drop: {n: '放回', k: 2, d: .09, w: s => s.noise(0, .05, .8, 1900, 1100, {a: .008}).ring(.01, 640, WOOD, .4, .6)},
  aim: {n: '选目标', lv: -29, d: .3, w: s => s.ring(0, 1320, WOOD, .5).ring(0, N[13], GLASS, .4, .3)},
  ok: {n: '确定', lv: -28, d: .25, w: s => s.ring(0, 520, WOOD, 1, 1.3).ring(.055, 780, WOOD, .8, 1.2)},
  cancel: {n: '取消', d: .2, w: s => s.ring(0, 560, WOOD, .7).ring(.06, 420, WOOD, .8)},
  end: {n: '结束回合', lv: -27, d: .5, w: s => s.ring(0, 440, WOOD, 1, 1.5).ring(.12, N[8], BELL, .3, .25)},
  nope: {n: '现在不能用', d: .2, w: s => s.ring(0, 230, WOOD, .9, 1.4).ring(.08, 230, WOOD, .7, 1.4)}
});

/* ---------- 技能：角色的招牌声，加上每个技能自己的一小句旋律 ----------
   招牌声取自人物的行当。没登记的新角色只有职业音色和旋律，也能和别人区分开。 */
const SIG = {
  axu: ['风筝迎风', s => s.noise(0, .8, .9, 600, 2100, {q: 2.5, a: .25, am: 9, dep: .5}).crack(.1, .4, 8, .25)],
  ali: ['琉璃轻碰', s => { for (let i = 0; i < 5; i++) s.ring(i * s.j(.07, .4), 1800 + s.r() * 2400, GLASS, .45, .6); }],
  fangyuan: ['铜镜转光', s => s.noise(0, .3, .5, 3000, 7000, {q: 3, a: .15}).ring(.05, 1240, GONG, .5, .5)],
  jiugao: ['大钟一响', s => s.ring(0, 220, BELL, 1, 1).drum(0, 90, .5)],
  xiaying: ['流萤闪过', s => { for (let i = 0; i < 9; i++) s.tone(i * s.j(.06, .5), 2200 + s.r() * 1700, .07, .45, {a: .015}); }],
  wenbo: ['粥锅咕嘟', s => s.bubs(0, 10, .055, 300, .8).ring(.3, 720, CLAY, .5)],
  guting: ['钟摆滴答', s => { for (let i = 0; i < 4; i++) s.ring(i * .15, i % 2 ? 1500 : 1900, WOOD, 1).noise(i * .15, .008, .5, 5000); }],
  keyuan: ['拨响罗盘', s => { for (let i = 0; i < 8; i++) s.ring(i * .03 * (1 + i * .12), 2300, IRON, .3, .15); s.noise(0, .4, .3, 500, 1100, {a: .15}); }],
  feizhan: ['灯盏燃起', s => s.noise(0, .6, .9, 500, 1700, {ty: 'lp', a: .1, am: 22}).ring(0, 1320, CLAY, .5).crack(.1, .4, 8, .4)],
  baidu: ['潮水涌来', s => s.noise(0, .85, 1, 380, 1700, {q: .7, a: .3, am: 15, dep: .3}).bubs(.3, 6, .07, 480, .3)],
  wutie: ['废铁相撞', s => { for (let i = 0; i < 6; i++) s.ring(i * s.j(.075, .4), 500 + s.r() * 1300, IRON, .5, .5); }],
  shigong: ['铁锚落地', s => { for (let i = 0; i < 6; i++) s.ring(i * .045, s.j(1500, .2), IRON, .25, .2); s.thud(.28, 1.1).ring(.28, 310, IRON, .7, 1); }],
  leidatong: ['烟花升空', s => { s.tone(0, 700, .32, .25, {f1: 2400, a: .05, c: .4}).noise(.32, .12, 1.2, 1800, 500, {q: .5, a: .001}).drum(.32, 80, .9).crack(.38, .5, 26, .6); }],
  lugeng: ['梆子两声', s => s.ring(0, 760, WOOD, 1, 1.7).ring(.17, 760, WOOD, 1, 1.7).ring(.17, 300, GONG, .2, .5)],
  shenxian: ['丝线绷紧', s => { for (let i = 0; i < 6; i++) s.pluck(i * .035, N[8 + i] * 1.5, .12, .7, 1); s.noise(0, .3, .2, 3000, 7000, {q: 4, a: .15}); }],
  yanguan: ['城门合上', s => { for (let i = 0; i < 7; i++) s.ring(i * .035, 230 + i * 9, WOOD, .35); s.thud(.3, 1.2).ring(.3, 180, WOOD, 1, 3); }],
  luoqi: ['铜钱抛起', s => { for (let i = 0; i < 7; i++) s.ring(i * s.j(.055, .3), 2400 + s.r() * 1500, IRON, .5, .4); }],
  songxiao: ['箫声一转', s => s.tone(0, N[10], .8, .6, {f1: N[11], h: [1, .25, .12], a: .07, c: .9, vib: .012}).noise(0, .7, .12, 2000, 2400, {q: 1.5, a: .05})],
  ruanxiang: ['香粉散开', s => { s.noise(0, .7, .4, 4200, 7000, {q: 1, a: .25}); for (let i = 0; i < 7; i++) s.ring(i * .05, N[19] * (1 + i * .12), GLASS, .2, .5); }],
  niudun: ['打铁', s => { for (const [t, v] of [[0, .6], [.2, 1]]) s.ring(t, s.j(1150, .02), IRON, v * .7, .9).noise(t, .04, v, 3500, 1500, {a: .001}).thud(t, v * .4); }],
  bixiang: ['甩响鞭', s => s.noise(0, .2, .5, 700, 5000, {q: 2, a: .16, c: .5}).noise(.2, .05, 1.5, 3500, 1500, {q: .5, a: .0004}).noise(.23, .2, .25, 1800, 700)],
  ancheng: ['斟茶', s => s.bubs(0, 14, .038, 600, .6, .9).noise(0, .5, .15, 1800, 3000, {a: .05, am: 30}).ring(.56, 1700, GLASS, .4, .5)],
  tiange: ['棋子落盘', s => s.ring(0, 1650, CLAY, 1, .6).ring(.002, 420, WOOD, .7).ring(.24, 1850, CLAY, .8, .6).ring(.242, 420, WOOD, .6)],
  lupiao: ['水漂几跳', s => { for (let i = 0, t = 0; i < 6; i++) { s.bub(t, 700 + i * 130, .9 - i * .1, .05).noise(t, .05, .5 - i * .06, 3200, 1600); t += .15 - i * .018; } }],
  daiduo: ['转舵吃水', s => { for (let i = 0; i < 9; i++) s.ring(i * .036, 280 + i * 22, WOOD, .5, .7); s.noise(.25, .5, .8, 600, 1800, {q: .8, a: .15, am: 18}); }],
  jitong: ['撑伞落雨', s => { s.noise(0, .13, .9, 800, 2200, {a: .07}).ring(.12, 520, WOOD, .8); for (let i = 0; i < 16; i++) s.noise(.16 + s.r() * .5, .012, .5, 2500 + s.r() * 2500, undefined, {q: 2, a: .001}); }],
  zhaisheng: ['布翼兜风', s => s.slap(0, .8, 1500).slap(.13, .5, 1300).noise(.05, .9, .9, 350, 1900, {q: 1.6, a: .3, am: 7, dep: .4}).ring(.02, 380, WOOD, .5)],
  yindi: ['油滴入瓶', s => { for (let i = 0; i < 3; i++) s.bub(i * .17, 620 + i * 170, .9, .06).ring(i * .17 + .02, 2100 + i * 260, GLASS, .3, .4); s.noise(.5, .12, .25, 3200, 5200, {a: .03}); }],
  wuqiao: ['盐橇滑行', s => s.noise(0, .8, .9, 1500, 4200, {q: 1.4, a: .2, am: 17, dep: .35}).ring(.02, 340, WOOD, .7).ring(.6, 290, WOOD, .5)],
  ronghui: ['拳场抱拳', s => s.slap(0, 1, 1400).thud(.02, .8).slap(.2, .7, 1700).ring(.36, 660, GONG, .6, .5)],
  jiazhen: ['戏台水袖', s => s.noise(0, .32, .7, 900, 2600, {a: .12}).ring(.3, 900, WOOD, .9).ring(.42, 900, WOOD, .7).noise(.5, .3, .5, 2400, 800, {a: .1})],
  cuidou: ['豆子爆锅', s => { for (let i = 0; i < 14; i++) s.noise(s.r() * .6, .012, .8, 1800 + s.r() * 2600, undefined, {q: 2, a: .001}); s.ring(0, 460, IRON, .5, .4); }],
  guying: ['山谷回声', s => { for (let i = 0; i < 4; i++) s.tone(i * .19, N[12], .15, .7 / (1 + i * 1.1), {f1: N[14], h: [1, .2], a: .02}); }]
};
/* 六种职业的音色 */
const FAC = {
  法: (s, t, f, v) => s.ring(t, f * 2, GLASS, v * .7, 1.1).tone(t, f, .5, v * .3, {a: .02}),
  刺: (s, t, f, v) => s.pluck(t, f * 1.5, .22, v, 1).noise(t, .04, v * .3, 6000, 3500, {a: .002}),
  战: (s, t, f, v) => s.tone(t, f, .38, v * .4, {h: [1, .7, .5, .35, .2], a: .02, c: 1.3}).drum(t, 110, v * .7, .18),
  射: (s, t, f, v) => s.pluck(t, f, .4, v, .75).ring(t, 1500, WOOD, v * .3),
  辅: (s, t, f, v) => s.tone(t, f * 1.5, .42, v * .6, {h: [1, .3, .1], a: .04, c: 1.2, vib: .008}).noise(t, .25, v * .08, 2600, 2600, {a: .04}),
  坦: (s, t, f, v) => s.ring(t, f * .75, GONG, v * .6, .5).drum(t, 82, v * .8, .24)
};
const TUNE = [[0, 1, 3], [0, 2, 4], [3, 1, 0], [0, 3, 2], [2, 0, 3], [0, 2, 1, 4], [4, 2, 3], [0, 0, 3], [1, 3, 2, 0], [0, 4, 5]], BEAT = [[0, .11, .22, .33], [0, .16, .24, .4], [0, .08, .25, .33], [0, .19, .3, .41]];
const hash = x => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; return (h ^ h >>> 12) >>> 0; };
const tune = n => { const h = hash(n); return {notes: TUNE[h % 10], beat: BEAT[(h >>> 8) % 4], from: 5 + (h >>> 14) % 4}; };
function skill(id, fac, name) {
  return {n: name, g: '角色技能', lv: -22, k: 1, d: 1.35, w: s => { const m = tune(name), q = SIG[id]; let t0 = 0;
    if (q) { q[1](s); let top = 1e-6; for (const y of s.b) top = Math.max(top, Math.abs(y)); for (let i = 0; i < s.b.length; i++) s.b[i] *= .7 / top; t0 = .2; } // 招牌声大小各异，先拉平再叠旋律
    m.notes.forEach((k, i) => FAC[fac](s, t0 + m.beat[i], N[m.from + k], i === m.notes.length - 1 ? .62 : .5)); }};
}
/* 名字 sk:角色id:技能名 → 配方 */
function recipe(key) { if (V[key]) return V[key]; const [a, id, name] = key.split(':'); if (a !== 'sk') return null; const h = CD.HEROES && CD.HEROES[id]; return V[key] = skill(id, h ? h.fac : '辅', name); }

/* 听感响度：去掉小喇叭放不出的低频后，最响的 0.1 秒有多大（分贝） */
function loud(b) { let x1 = 0, y1 = 0, e = 0, top = 1e-9; const W = SR / 10 | 0, q = new Float32Array(W), k = .955; for (let i = 0; i < b.length; i++) { y1 = k * (y1 + b[i] - x1); x1 = b[i]; const p = i % W; e += y1 * y1 - q[p]; q[p] = y1 * y1; if (e > top) top = e; } return 10 * Math.log10(top / W); }
function render(key, seed = 1) {
  const v = recipe(key); if (!v) return null; const s = canvas(v.d, hash(key) + seed * 7919); v.w(s); const b = s.b, L = b.length, F = Math.min(L, SR * .03 | 0); let x1 = 0, y1 = 0;
  for (let i = 0; i < L; i++) { y1 = .992 * (y1 + b[i] - x1); x1 = b[i]; b[i] = y1; } for (let i = 0; i < F; i++) b[L - 1 - i] *= i / F; for (let i = 0; i < 24; i++) b[i] *= i / 24;
  for (let n = 0; n < 2; n++) { const g = Math.pow(10, (v.lv - loud(b)) / 20); for (let i = 0; i < L; i++) { const y = b[i] * g, m = Math.abs(y); b[i] = m > .6 ? Math.sign(y) * (.6 + .32 * Math.tanh((m - .6) / .32)) : y; } } // 校准响度，尖峰压圆
  return b;
}
CD.VOICE = {SR, V, SIG, recipe, render, loud, tune};
if (typeof module !== 'undefined') module.exports = CD.VOICE;
})(typeof window !== 'undefined' ? window : globalThis);

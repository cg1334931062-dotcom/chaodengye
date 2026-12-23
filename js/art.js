/* 美术：图片在 art/ 里。用 svg 包一层，尺寸和裁切跟着版式走 */
(function (root) {
'use strict';
const CD = root.CD, A = CD.ART = {};
A.src = n => `art/${n}.webp?v=${CD.VER[n]}`;
const pic = (n, box, w, h) => `<svg viewBox="${box}" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><image href="${A.src(n)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></svg>`;
/* 手牌和徽记各拼在一张大图里，取其中一格 */
const cell = (n, k) => { const s = CD.SHEETS[n], i = s.k.indexOf(k); return pic(n, `${i % s.cols * 64} ${(i / s.cols | 0) * 64} 64 64`, s.cols * 64, s.rows * 64); };
/* 小圆头像只取脸：左上角 x、y 和边长，按 200×240 的画面量 */
const FACE = {};
A.portrait = id => pic('h-' + id, '0 0 200 240', 200, 240);
A.thumb = id => `<img src="${A.src('h-' + id)}" width="200" height="240" loading="lazy" decoding="async" alt="">`;
/* 大图载完之前，先用小图垫着 */
A.full = id => `<i class="lq" style="background-image:url(${A.src('h-' + id)})"></i>` + pic('f-' + id, '0 0 930 1338', 930, 1338);
A.face = id => { const [x, y, s] = FACE[id] || [50, 20, 110]; return pic('h-' + id, `${x} ${y} ${s} ${s}`, 200, 240); };
A.icon = k => cell('cards', k);
A.mark = k => cell('marks', k); // 身份徽记和弹窗配图
A.scene = () => `<img src="${A.src('bg')}" alt="">`;
A.load = names => names.forEach(n => { new Image().src = A.src(n); });
})(typeof window !== 'undefined' ? window : globalThis);

/* 美术：图片在 art/ 里。用 svg 包一层，尺寸和裁切跟着版式走 */
(function (root) {
'use strict';
const CD = root.CD, A = CD.ART = {};
const pic = (src, box, w, h) => `<svg viewBox="${box}" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><image href="art/${src}.webp" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></svg>`;
/* 小圆头像只取脸：左上角 x、y 和边长，按 200×240 的画面量 */
const FACE = {};
A.portrait = id => pic('h-' + id, '0 0 200 240', 200, 240);
A.full = id => pic('f-' + id, '0 0 930 1338', 930, 1338);
A.face = id => { const [x, y, s] = FACE[id] || [50, 20, 110]; return pic('h-' + id, `${x} ${y} ${s} ${s}`, 200, 240); };
A.icon = k => pic('c-' + k, '0 0 64 64', 64, 64);
A.mark = k => pic('r-' + k, '0 0 64 64', 64, 64); // 身份徽记和弹窗配图
A.scene = () => '<img src="art/bg.webp" alt="">';
A.load = ids => ids.forEach(s => { new Image().src = `art/${s}.webp`; });
})(typeof window !== 'undefined' ? window : globalThis);

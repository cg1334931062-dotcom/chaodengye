/* 全部美术都是代码画的剪纸风 SVG，没有外部图片。 */
(function (root) {
'use strict';
const CD = root.CD, A = CD.ART = {};
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const S = (d, c, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const INK = '#1b2226';

const EYES = {
  soft: c => S('M80 96q7 6 14 0M106 96q7 6 14 0', c, 2.4),
  open: c => S('M79 95q8-7 15 0M106 95q8-7 15 0', c, 2.4) + C(87, 97, 3.2, c) + C(113, 97, 3.2, c),
  sharp: c => P('M78 93l17 4q-9 5-17-4zM122 93l-17 4q9 5 17-4z', c),
  smile: c => S('M80 98q7-7 14 0M106 98q7-7 14 0', c, 2.6),
  round: c => C(87, 96, 4.2, c) + C(113, 96, 4.2, c) + C(88.5, 94.5, 1.4, '#fff') + C(114.5, 94.5, 1.4, '#fff')
};
const MOUTH = {calm: 'M94 117q6 2 12 0', smile: 'M91 115q9 8 18 0', smirk: 'M93 117q8 3 15-3', firm: 'M92 118h16'};

/* 半身像：背景、后发、身体、脸、前发、道具，自下而上叠 */
function bust(o) {
  const w = o.wide || 0, sk = o.skin || '#e8bd96', sh = o.shade || '#cf9c74', br = o.brow || INK;
  return `<rect width="200" height="240" fill="${o.bg}"/>${o.back || ''}${o.hairBack || ''}
  <g>${P(`M${34 - w} 240q2-62 ${40 + w * .4}-76q26-10 52 0q${38 + w * .4} 14 ${40 + w * .6} 76z`, o.robe)}
  ${P('M86 122h28v34q-14 16-28 0z', sh)}
  ${P('M100 178L80 152l-12 8 26 80h12l26-80-12-8z', o.trim)}${P('M100 178L84 152q16 16 32 0z', o.inner || '#f1e4cb')}</g>${o.body || ''}
  ${P('M70 92q0-36 30-36t30 36q0 24-14 36-16 12-32 0Q70 116 70 92z', sk)}${P('M70 92q0-36 30-36-20 12-18 42 2 22 14 36-12-2-18-10-8-14-8-32z', sh, 'opacity=".35"')}
  ${C(69, 98, 6, sk)}${C(131, 98, 6, sk)}
  ${S(o.brows || 'M78 86q8-5 16-1M106 85q8-4 16 1', br, o.browW || 2.6)}${EYES[o.eyes || 'open'](INK)}${S('M100 100q-3 7 1 8', sh, 2)}${S(MOUTH[o.mouth || 'calm'], '#8c3b2c', 2.4)}
  ${o.blush ? C(80, 107, 5, '#d9634a', 'opacity=".28"') + C(120, 107, 5, '#d9634a', 'opacity=".28"') : ''}${o.face || ''}${o.hair || ''}${o.front || ''}`;
}
const F = {
  axu: () => bust({bg: '#7fb3b0', robe: '#e9dcc0', trim: '#c94f35', inner: '#fff6e2', blush: 1, eyes: 'round', mouth: 'smile',
    back: P('M118 14l58 20-26 52-50-20z', '#c94f35') + P('M118 14l32 72M100 66l76-32', 'none', 'stroke="#f6e3bd" stroke-width="3"') + S('M150 86q14 20 4 40t10 34', '#c94f35', 4) + S('M140 52q-20 90 26 150', '#fff', 1.5),
    hairBack: P('M58 94q-4-48 42-50t42 50l4 46q-12 6-18-4l-56 0q-8 10-18 4z', '#4a2f25'),
    hair: P('M68 92q-2-42 32-42t32 42q-8-16-20-20-10 10-26 10-12 0-18 10z', '#5a392c') + C(62, 62, 15, '#5a392c') + C(138, 62, 15, '#5a392c') + S('M52 72q-8 14-2 26M148 72q8 14 2 26', '#c94f35', 5),
    front: C(152, 204, 17, '#a8692f') + C(152, 204, 7, '#e9c98c') + S('M136 204h32', '#7a4a20', 3)}),
  jiugao: () => bust({bg: '#2f4a58', robe: '#5b6f73', trim: '#d8a441', wide: 8, skin: '#d5a27a', shade: '#b27d57', eyes: 'sharp', mouth: 'firm', brow: '#dcdcd2', browW: 5,
    back: P('M100 4q58 0 62 84l16 34H22l16-34Q42 4 100 4z', '#b98932') + S('M40 90h120M46 70h108', '#8a611d', 4) + C(100, 128, 12, '#8a611d'),
    hair: P('M68 88q-4-40 32-40t32 40q-6-20-32-22-26 2-32 22z', '#d9d8cc') + C(100, 42, 11, '#d9d8cc') + S('M88 48h24', '#c94f35', 5),
    face: P('M76 112q10-6 24-1 14-5 24 1 0 34-24 50-24-16-24-50z', '#e9e6d8') + S('M92 117h16', '#8c3b2c', 2.4) + S('M88 128q4 16 10 24M112 128q-4 16-10 24', '#c4c2b2', 1.6),
    front: P('M20 176l74 30-6 16-74-30z', '#8d5a2c') + P('M8 162l26 10-12 34-26-10z', '#5e3a1b')}),
  wenbo: () => bust({bg: '#d98f45', robe: '#7b4a34', trim: '#f0dfbd', wide: 12, skin: '#e3ab7d', shade: '#c08559', eyes: 'smile', mouth: 'smile', blush: 1, brow: '#6b6259', browW: 4,
    back: S('M40 60q-14-18 0-34t0-30M160 60q14-18 0-34t0-30M66 34q-10-14 0-26M134 34q10-14 0-26', '#f7dca8', 6, 'opacity=".7"'),
    hair: P('M64 82q0-34 36-34t36 34q-36-12-72 0z', '#f0e4cc') + P('M62 78q38-14 76 0v9q-38-13-76 0z', '#c94f35') + P('M100 46q-20-22 2-30 20 10-2 30z', '#f0e4cc'),
    face: P('M82 111q10-7 18 0 8-7 18 0-6 8-18 4-12 4-18-4z', '#6b6259'),
    front: P('M54 196h92q-2 44-46 44t-46-44z', '#3d5c63') + P('M48 190h104v10H48z', '#5b8088') + P('M62 190q12-12 38-12t38 12z', '#fbf3df') + C(88, 185, 3, '#d9512c') + C(110, 184, 3, '#5c8a4e') + P('M128 150l10 4-14 38-9-3z', '#a8692f')}),
  ali: () => bust({bg: '#3c6c84', robe: '#a9d2d6', trim: '#f4f1e4', inner: '#e58c6c', eyes: 'soft', mouth: 'calm', blush: 1,
    back: C(100, 92, 74, '#5f9db1') + C(100, 92, 74, 'none', 'stroke="#d7f0ee" stroke-width="2"') + S('M50 48q14-18 36-22', '#eafaf7', 5),
    hairBack: P('M62 88q-6-44 38-44t38 44q10 60 2 110-16 6-24-8H84q-8 14-24 8-8-50 2-110z', '#24323c'),
    hair: P('M68 94q-4-46 32-46t32 46q-6-24-32-28-26 4-32 28z', '#2f414d') + S('M118 46l26-16', '#e58c6c', 4) + C(147, 28, 7, '#f0b9a0') + C(139, 40, 4, '#d7f0ee'),
    front: P('M58 176q-16 20-4 42 16 14 32 0 12-22-4-42z', '#d7f0ee', 'opacity=".82"') + P('M64 164h14v14H64z', '#f0b9a0') + S('M60 188q-6 12 0 22', '#fff', 3)}),
  shigong: () => bust({bg: '#c26a3e', robe: '#27454d', trim: '#e2c48c', wide: 26, skin: '#b97a50', shade: '#96603d', eyes: 'open', mouth: 'firm', browW: 5,
    back: S('M100 0v40M40 60q60 44 120 0', '#5f2f1c', 9) + P('M20 0h160v14H20z', '#5f2f1c'),
    hair: P('M68 84q-2-36 32-36t32 36q-10-12-32-12t-32 12z', '#1f1b1a') + P('M66 74q34-14 68 0v10q-34-13-68 0z', '#e2c48c') + P('M130 76l26-8-6 12 10 10-28-6z', '#e2c48c'),
    face: P('M80 114q20-8 40 0-2 20-20 20t-20-20z', '#1f1b1a') + S('M93 118h14', '#d08a6a', 2.4) + S('M116 82l8 14', '#8a4a30', 2.4),
    body: S('M30 168q40 26 74 72', '#d6b071', 13) + S('M30 168q40 26 74 72', '#a37b3c', 13, 'stroke-dasharray="3 9"'),
    front: C(162, 196, 9, 'none', 'stroke="#cfd6d2" stroke-width="6"') + S('M162 206v30M140 214q22 26 44 0', '#cfd6d2', 8)}),
  feizhan: () => bust({bg: '#8a3d45', robe: '#e0a83a', trim: '#2c4a5a', skin: '#eec39e', eyes: 'open', mouth: 'smirk',
    back: S('M28 104Q100-54 172 104', '#f3d9a4', 2, 'stroke-dasharray="4 8"') + [[30, 92], [62, 36], [138, 36], [170, 92]].map(([x, y]) => `<g transform="translate(${x} ${y})">${P('M-19-4h38q-4 17-19 17T-19-4z', '#dfeeee')}${S('M-15 2h30', '#3b7f95', 3)}</g>`).join(''),
    hair: P('M66 94q-6-48 36-48 36 2 30 48-4-18-14-24-24 12-52 24z', '#7a3b22') + P('M100 48q24-24 40-6-16-2-22 12z', '#7a3b22') + S('M70 76q30-16 60-4', '#2c4a5a', 6),
    face: P('M108 104l6-7 6 7-6 7z', '#c94f35'), front: P('M22 178h50q-4 24-25 24t-25-24z', '#dfeeee') + S('M28 187h38', '#3b7f95', 4)}),
  shenxian: () => bust({bg: '#46505e', robe: '#26282f', trim: '#a33b38', inner: '#dcd6cc', skin: '#ead8c6', shade: '#c4ac98', eyes: 'sharp', mouth: 'calm',
    hairBack: P('M62 86q-4-42 38-42t38 42l10 120q-20 4-28-14H80q-8 18-28 14z', '#17181d'),
    hair: P('M68 98q-4-50 32-50t32 50q-2-26-22-32-10 26-42 32z', '#23252c'),
    front: S('M150 0v138M166 0v176M134 0v176', '#e9e4d8', 1.4) + `<g transform="translate(150 168)">${C(0, -14, 15, '#e7c79a')}${C(-5, -14, 2, INK)}${C(5, -14, 2, INK)}${P('M-16 2h32l8 44h-48z', '#a33b38')}${S('M-16 6l-14 22M16 6l14 22', '#e7c79a', 6)}${S('M-7-6h14', '#a33b38', 2)}</g>`}),
  luoqi: () => bust({bg: '#1f5a4c', robe: '#7d2430', trim: '#e3b34d', skin: '#dcae88', eyes: 'soft', mouth: 'smirk', brows: 'M78 84q8-6 17 2M106 84q8-6 16-3',
    back: C(100, 86, 66, '#2b7461') + C(100, 86, 50, 'none', 'stroke="#e3b34d" stroke-width="2" stroke-dasharray="2 9"'),
    hairBack: P('M64 84q-2-38 36-38t36 38v40H64z', '#1d1a1c'),
    hair: P('M66 92q-4-46 34-46t34 46q-4-16-12-22-24 2-44-6-10 10-12 28z', '#2a2528') + P('M84 48q16-30 34-4 4 14-18 12-16 2-16-8z', '#2a2528') + S('M76 38l54 10', '#e3b34d', 4) + C(130, 111, 4, '#e3b34d'),
    front: [[34, 190, -14], [66, 206, 9]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-16" y="-16" width="32" height="32" rx="7" fill="#f3e6cc"/>${i ? C(-7, -7, 3.4, '#a33b38') + C(7, 7, 3.4, '#a33b38') + C(0, 0, 3.4, '#a33b38') : C(0, 0, 6, '#a33b38')}</g>`).join('')}),
  xiaying: () => bust({bg: '#20443c', robe: '#8fae5d', trim: '#2f4a35', skin: '#e9c199', eyes: 'round', mouth: 'smile', blush: 1,
    back: [[30, 40], [58, 18], [160, 30], [178, 78], [24, 104], [142, 10]].map(([x, y]) => C(x, y, 11, '#f5e27a', 'opacity=".22"') + C(x, y, 4, '#fbf0a5')).join(''),
    hairBack: P('M62 90q-4-46 38-46t38 46v34H62z', '#33251d'),
    hair: P('M68 96q-2-28 10-36 26 16 54 34 2-46-32-46T68 96z', '#40301f') + P('M44 72q56-52 112 0-56-14-112 0z', '#d2b071') + P('M76 50q24-34 48 0-24-8-48 0z', '#b89350'),
    front: S('M156 240V122', '#8d6a35', 5) + P('M138 146h36l-5 50h-26z', '#fbf0a5', 'opacity=".9"') + S('M138 146h36M143 196h26M147 146l3 50M165 146l-3 50', '#8d6a35', 3) + C(152, 172, 5, '#d8b62e') + C(162, 182, 4, '#d8b62e')}),
  leidatong: () => bust({bg: '#e3b34d', robe: '#b8372a', trim: '#2b2a2c', wide: 20, skin: '#cf8f62', shade: '#a96d45', eyes: 'round', mouth: 'smile', browW: 7, brows: 'M76 84l18 4M124 84l-18 4',
    back: Array.from({length: 14}, (_, i) => { const a = i / 14 * 6.283; return P(`M100 92L${100 + 130 * Math.cos(a - .1)} ${92 + 130 * Math.sin(a - .1)} ${100 + 130 * Math.cos(a + .1)} ${92 + 130 * Math.sin(a + .1)}z`, '#d9782d'); }).join(''),
    hair: P('M64 86l-14-14 18 0-8-22 20 12 4-22 16 16 16-18 4 22 20-10-8 20 18 2-16 14q-32-18-70 0z', '#2a2322'),
    face: P('M76 110q12-4 24 1 12-5 24-1l10 12-14 4-4 14-16-6-16 6-4-14-14-4z', '#2a2322') + P('M90 116q10 10 20 0z', '#fff3e0') + P('M72 98l10 6-10 6z', '#5a4a40', 'opacity=".5"'),
    front: P('M136 168h34v72h-34z', '#c8402a') + P('M136 180h34v9h-34zM136 222h34v8h-34z', '#f1cf6b') + S('M153 168q2-20 16-22', '#5a4a40', 4) + P('M169 128l5 12 13 0-10 8 4 13-12-8-12 8 4-13-10-8h13z', '#fff0a8')}),
  guting: () => bust({bg: '#b9a27c', robe: '#33424f', trim: '#8d6b3f', inner: '#efe5d2', skin: '#e6c3a2', eyes: 'soft', mouth: 'calm',
    back: C(100, 88, 72, '#efe5d2') + C(100, 88, 72, 'none', 'stroke="#6f532f" stroke-width="7"') + Array.from({length: 12}, (_, i) => `<rect x="98" y="22" width="4" height="10" fill="#6f532f" transform="rotate(${i * 30} 100 88)"/>`).join(''),
    hairBack: P('M66 88q-2-40 34-40t34 40v30H66z', '#6d7276'),
    hair: P('M68 94q-6-46 34-46 36 2 30 46-6-22-20-26-16 14-44 26z', '#858b8e') + S('M132 96q14 24 4 54', '#858b8e', 9),
    face: C(113, 96, 12, '#fff', 'opacity=".25"') + C(113, 96, 12, 'none', 'stroke="#d0a03c" stroke-width="3"') + S('M124 102q10 26-4 56', '#d0a03c', 1.6),
    front: C(52, 200, 22, '#d0a03c') + C(52, 200, 17, '#fbf3df') + S('M52 200v-11M52 200l8 5', INK, 2.6) + `<rect x="47" y="170" width="10" height="9" fill="#d0a03c"/>` + S('M52 170q0-20 30-22', '#d0a03c', 2)}),
  baidu: () => bust({bg: '#8fb9c4', robe: '#eef0ea', trim: '#2b6a86', inner: '#bcd9de', eyes: 'soft', mouth: 'smile', skin: '#efcaa8',
    back: P('M0 120q25-16 50 0t50 0 50 0 50 0v120H0z', '#5d95a8') + P('M0 146q25-16 50 0t50 0 50 0 50 0v94H0z', '#3f7a91') + C(156, 42, 22, '#f6efdc'),
    hairBack: P('M62 88q-6-42 38-42t38 42q-2 40 12 76-22 12-34-6H84q-12 18-34 6 14-36 12-76z', '#2c3338'),
    hair: P('M68 94q-2-32 32-40 34 8 32 40 6-48-32-48T68 94z', '#38424a') + P('M100 50q-26 6-32 40 20-8 32-40zM100 50q26 6 32 40-20-8-32-40z', '#38424a') + C(100, 42, 10, '#38424a') + S('M84 38h32', '#2b6a86', 4),
    front: S('M36 240L64 96', '#8d5a2c', 6) + P('M64 60q14 22 4 42l-10-2q-6-22 6-40z', '#a8692f')}),
  wutie: () => bust({bg: '#6f7d72', robe: '#a65a32', trim: '#3d3f3c', wide: 10, skin: '#c98f66', shade: '#a06c47', eyes: 'smile', mouth: 'smirk', browW: 4,
    back: [[30, 40, 14], [168, 34, 18], [176, 100, 11]].map(([x, y, r]) => C(x, y, r, 'none', `stroke="#4e5a51" stroke-width="${r * .55}"`) + Array.from({length: 8}, (_, i) => `<rect x="${x - 2.5}" y="${y - r * 1.7}" width="5" height="${r * .5}" fill="#4e5a51" transform="rotate(${i * 45} ${x} ${y})"/>`).join('')).join(''),
    hair: P('M66 88q-4-40 34-42 38 2 34 42-34-20-68 0z', '#4b4440') + P('M58 82q42-26 84 0l8 6q-50-14-100 0z', '#d2a95d') + P('M68 76q4-34 32-34t32 34q-32-14-64 0z', '#d2a95d'),
    face: S('M84 122l2 3M92 126l1 3M108 126l-1 3M116 122l-2 3', '#4b4440', 2) + P('M108 90h16v5h-16z', '#e6d9c0', 'transform="rotate(-14 116 92) translate(6 14)"'),
    front: S('M24 226v-30a24 24 0 0 1 48 0v30', '#c8402a', 15) + S('M24 226v10M72 226v10', '#e4e6e1', 15, 'style="stroke-linecap:butt"')}),
  fangyuan: () => bust({bg: '#54496a', robe: '#c9c2d8', trim: '#33294a', inner: '#f0ebf7', skin: '#eccdb2', eyes: 'open', mouth: 'calm',
    back: `<ellipse cx="100" cy="96" rx="78" ry="88" fill="#a99fc4"/><ellipse cx="100" cy="96" rx="78" ry="88" fill="none" stroke="#dcb765" stroke-width="6"/>` + P('M56 40l22-14L46 130l-12-6zM88 22l10-2L56 150l-8-8z', '#fff', 'opacity=".25"'),
    hairBack: P('M62 88q-2-42 38-42v86H70q-8-20-8-44z', '#17131f') + P('M138 88q2-42-38-42v86h30q8-20 8-44z', '#efeaf5'),
    hair: P('M68 94q-4-46 32-46v20q-22 4-32 26z', '#241d31') + P('M132 94q4-46-32-46v20q22 4 32 26z', '#f7f4fb') + C(74, 46, 12, '#241d31') + C(126, 46, 12, '#f7f4fb'),
    front: C(48, 200, 25, '#dcb765') + C(48, 200, 19, '#dfeef0') + S('M38 206l16-18M48 210l10-12', '#fff', 3) + P('M42 224h12v16H42z', '#dcb765')}),
  keyuan: () => bust({bg: '#d9c69a', robe: '#1f4a5e', trim: '#d9512c', wide: 4, skin: '#c78d63', shade: '#a06b45', eyes: 'sharp', mouth: 'smirk',
    back: S('M0 50q50-22 84 10t116-8M0 150q60-30 100 4t100-10M44 0q-14 60 12 120t-10 120M150 0q18 70-6 130t14 110', '#b79c64', 2) + S('M20 26l14 14M34 26L20 40', '#c8402a', 5),
    hairBack: P('M64 86q-4-40 36-40t36 40l6 50H58z', '#3a2a22'),
    hair: P('M68 94q-4-44 32-44t32 44q-8-18-20-22-20 14-44 22z', '#4a362b') + P('M56 66q44-40 88 0-10 10-44 6-34 4-44-6z', '#1f4a5e') + P('M52 68q48 12 96 0l-4 11q-44 10-88 0z', '#d9512c') + C(100, 60, 6, '#e3b34d'),
    face: S('M88 128q12 6 24 0', '#3a2a22', 3) + S('M100 124v8', '#3a2a22', 4),
    front: C(150, 200, 24, '#b98932') + C(150, 200, 18, '#f7efdc') + P('M150 184l5 16h-10z', '#c8402a') + P('M150 216l5-16h-10z', '#33424f')}),
  lugeng: () => bust({bg: '#2c3352', robe: '#d9d3c1', trim: '#2a2f45', inner: '#f6d27a', skin: '#dcae86', eyes: 'open', mouth: 'firm', brows: 'M77 85l17-1M106 84l17 1', browW: 3.6,
    back: P('M100 0h100v240H100z', '#e9b75f') + C(158, 48, 24, '#fff0c0') + C(42, 48, 22, '#dfe5f5') + C(51, 42, 19, '#2c3352'),
    hairBack: P('M64 88q-2-40 36-40t36 40v30H64z', '#1e2030'),
    hair: P('M68 92q-4-44 32-44t32 44q-10-20-32-20t-32 20z', '#262a3e') + P('M60 66q40-34 80 0l-6 10q-34-16-68 0z', '#4a5170') + S('M62 72q38-20 76 0', '#f6d27a', 3),
    front: S('M34 240V136', '#7a4a20', 6) + C(34, 168, 21, '#c98a3a') + C(34, 168, 21, 'none', 'stroke="#7a4a20" stroke-width="4"') + C(34, 168, 6, '#7a4a20') + S('M158 146v18', '#2a2f45', 3) + P('M140 164h36l-4 50h-28z', '#fff0c0') + S('M140 164h36M144 214h28M150 164l2 50M166 164l-2 50', '#7a4a20', 3) + C(158, 190, 7, '#e8803a')}),
  yanguan: () => bust({bg: '#5d6b63', robe: '#39454d', trim: '#a8823f', wide: 28, skin: '#c98f63', shade: '#a26d45', eyes: 'sharp', mouth: 'firm', browW: 6,
    back: P('M14 0h172v240H14z', '#7d3b2b') + S('M100 0v240', '#5b271b', 4) + [30, 62, 138, 170].map(x => [28, 66, 104, 142].map(y => C(x, y, 6.5, '#d8b25a')).join('')).join(''),
    hair: P('M66 84q0-38 34-38t34 38q-34-14-68 0z', '#59656c') + P('M62 82q38-18 76 0v9q-38-15-76 0z', '#a8823f') + P('M96 46V24h8v22z', '#a8823f') + C(100, 22, 7, '#c8432a'),
    face: P('M74 108q12 2 26 2t26-2q-2 32-26 34-24-2-26-34z', '#2b2522') + S('M92 118h16', '#d08a6a', 2.6),
    front: P('M106 160h72v36q-4 34-36 44-32-10-36-44z', '#a8823f') + P('M114 168h56v28q-4 26-28 35-24-9-28-35z', '#46565f') + C(142, 196, 11, '#a8823f') + S('M142 168v16M142 208v20M114 196h16M154 196h16', '#a8823f', 4)}),
  songxiao: () => bust({bg: '#c9737a', robe: '#f3e3d3', trim: '#8e3049', inner: '#fbd9a8', skin: '#f2cfae', eyes: 'soft', mouth: 'calm', blush: 1,
    back: C(142, 60, 46, '#f6dcae') + S('M10 150q40-34 80-4t100-10M0 182q50-30 96-2t104-14', '#e59a97', 4) + [[26, 50], [50, 24], [30, 100]].map(([x, y]) => C(x, y, 4, '#fbd9a8') + S(`M${x + 4} ${y}v-18q8 2 9 9`, '#fbd9a8', 2.4)).join(''),
    hairBack: P('M62 88q-6-42 38-42t38 42l8 92q-18 8-28-8H82q-10 16-28 8z', '#3a1f2b'),
    hair: P('M68 94q-4-46 32-46t32 46q-10-26-32-30-22 4-32 30z', '#4a2836') + `<ellipse cx="76" cy="40" rx="17" ry="13" fill="#4a2836"/><ellipse cx="124" cy="40" rx="17" ry="13" fill="#4a2836"/>` + C(100, 48, 8, '#e8b04a') + C(100, 48, 3.5, '#8e3049') + S('M134 50q14 8 12 26', '#e8b04a', 2.4) + C(146, 80, 4, '#e8b04a'),
    front: S('M58 236L128 132', '#6d8b52', 9) + S('M58 236L128 132', '#4f6b39', 9, 'stroke-dasharray="2 17"') + S('M66 226q-18 8-16 14', '#c8432a', 4)}),
  ruanxiang: () => bust({bg: '#3e2f52', robe: '#b5476b', trim: '#f0c9b8', inner: '#fff1e6', skin: '#f3d3b8', eyes: 'sharp', mouth: 'smirk', blush: 1,
    back: P('M20 0h160v96q-80 46-160 0z', '#59426f') + S('M20 96q80 46 160 0', '#e3a94a', 4) + [[34, 122], [100, 140], [166, 122]].map(([x, y]) => C(x, y, 6, '#e3a94a') + S(`M${x} ${y + 6}v14`, '#e3a94a', 3)).join(''),
    hairBack: P('M64 86q-2-40 36-40t36 40q12 60-10 92-10-8-10-30H70q-20-20-6-62z', '#5b2a22'),
    hair: P('M68 96q-6-48 32-48t32 44q-14-22-34-24-16 8-30 28z', '#7a3a2c') + P('M92 50q8-34 34-22 14 14-10 24z', '#7a3a2c') + C(76, 52, 8, '#f0c9b8') + C(68, 60, 6, '#e98aa0') + C(82, 44, 6, '#e98aa0'),
    face: C(121, 112, 1.8, '#5b2a22'), front: `<ellipse cx="54" cy="206" rx="27" ry="13" fill="#e3a94a"/><ellipse cx="54" cy="201" rx="27" ry="13" fill="#f7e6cf"/><ellipse cx="54" cy="201" rx="18" ry="8" fill="#d23b52"/>` + S('M150 232l-14-62', '#e3a94a', 5) + P('M128 174q2-20 10-24 8 8 6 22z', '#d23b52')}),
  niudun: () => bust({bg: '#7a2d1c', robe: '#4a3a32', trim: '#8f6a4a', wide: 22, skin: '#c47f52', shade: '#9c5c36', eyes: 'round', mouth: 'smile', browW: 7,
    back: P('M0 240V96q20-40 30 0 14-70 36-8 20-86 40-6 24-74 38 10 20-54 56 4v144z', '#d9582a') + P('M0 240v-90q24-34 36 4 18-52 38 0 22-60 40 0 26-46 42 6 20-30 44-4v84z', '#f0a03c'),
    hair: P('M66 86q-6-40 34-40t34 40q-8-14-34-14t-34 14z', '#5e2416') + P('M62 78q38-16 76 0v9q-38-14-76 0z', '#e8dcc4'),
    face: P('M74 108q14 6 26 0 12 6 26 0 4 26-10 38l-16 6-16-6q-14-12-10-38z', '#6e2b1a') + P('M90 118q10 9 20 0z', '#fff3e0'),
    front: P('M36 150l46 18-12 30-46-18z', '#7f8c90') + P('M36 150l46 18-3 8-46-18z', '#a9b5b8') + S('M52 178l44 62', '#8d5a2c', 9)})
};
A.portrait = id => A.cache[id] || (A.cache[id] = `<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${F[id]()}</svg>`); A.cache = {};

/* 牌面小画，64×64 */
const r = '#c8402a', b = '#1f6f8b', g = '#3f7d5a', y = '#b9802c', k = '#28343a', p = '#f3e6cc';
const I = {
  hit: P('M10 50L46 8l8 6-34 42z', k) + P('M8 44l14 14-5 5L3 49z', r) + S('M34 52l20-4M42 40l14-2', r, 3),
  dodge: P('M28 14q10-8 14 2 2 8-6 10l10 10 12 2-1 5-16-2-7-6-4 12 8 12-5 3-12-13 2-16-8 4-4 8-5-2 5-12 12-8z', b) + S('M4 24h12M2 34h12M6 46h10', b, 3, 'opacity=".5"'),
  soup: P('M8 32h48q-2 24-24 24T8 32z', r) + P('M6 28h52v6H6z', k) + S('M22 22q-6-6 0-12M33 22q-6-6 0-14M44 22q-6-6 0-12', y, 3),
  edge: P('M6 44h52v10H6z', '#6c7a7c') + P('M8 36L44 12l12 2-30 24z', k) + S('M50 34l6-4M54 40h6M46 28l4-6', y, 3),
  dig: P('M8 30h48v26H8z', '#a8692f') + P('M4 18l24-8 8 14H8z', '#7a4a20') + S('M8 42h48', '#7a4a20', 3) + C(32, 42, 5, y) + P('M40 28l4-18 8 3-4 16z', b),
  snatch: P('M4 34q14-16 30-8l18-4q8 2 2 8l-12 6q-4 16-22 14L4 56z', k) + C(50, 16, 9, y) + C(50, 16, 4, p),
  toss: P('M6 20l46-10 4 9-46 11z', '#7a4a20') + S('M14 30l-6 26M50 20l8 34', '#7a4a20', 4) + C(24, 44, 6, r) + C(38, 38, 5, g) + C(42, 52, 6, y),
  tide: P('M2 56V38Q14 6 40 12q18 6 14 22-6-10-16-6-10 8 4 16 10 6 20 4v8z', b) + S('M8 46q10-22 26-24M12 54q8-12 18-14', p, 2.5),
  din: P('M12 18h40v28H12z', r) + `<ellipse cx="32" cy="18" rx="20" ry="8" fill="${p}"/><ellipse cx="32" cy="18" rx="20" ry="8" fill="none" stroke="${k}" stroke-width="3"/>` + P('M12 46q20 14 40 0v-6H12z', '#8f2c1d') + S('M20 4l10 12M46 2L36 16', '#7a4a20', 4),
  lantern: P('M32 8q22 0 22 20T32 50 10 28 32 8z', r) + P('M24 4h16v6H24zM24 48h16v5H24z', y) + S('M32 53v9M26 53v6M38 53v6', y, 2.5) + S('M22 11q-7 17 0 36M42 11q7 17 0 36', '#8f2c1d', 2) + C(32, 29, 7, '#fbe28a'),
  fog: S('M6 18h34M48 18h8M12 30h42M4 42h26M38 42h18M14 54h34', '#6d8790', 6),
  clear: P('M32 60L8 24Q20 6 32 6t24 18z', g) + S('M32 58L16 20M32 58V12M32 58l16-38', p, 2) + S('M4 44q6 4 4 12M60 44q-6 4-4 12', '#6d8790', 4),
  box: P('M8 18h42v26H8z', k) + S('M50 24h8M50 31h10M50 38h8', r, 3) + C(20, 31, 6, y) + P('M22 44h12v14H22z', '#7a4a20'),
  bow: S('M16 6q40 26 0 52', '#7a4a20', 5) + S('M16 6v52', k, 2) + S('M10 32h42', r, 3) + P('M50 25l12 7-12 7z', r),
  blade: P('M14 50Q16 16 54 6q2 26-30 48z', b) + P('M20 44Q26 22 50 10 42 32 24 48z', p, 'opacity=".5"') + S('M8 58l12-12', k, 7),
  mirror: P('M14 12l18-6 18 6v20q-2 18-18 26-16-8-18-26z', y) + C(32, 28, 11, '#dfeef0') + S('M26 32l8-10', '#fff', 3),
  cape: P('M32 6q8 0 10 10l16 40-10-4-6 8-10-6-10 6-6-8-10 4 16-40Q24 6 32 6z', '#a89250') + S('M26 22L16 48M32 22v28M38 22l10 26', '#6f5f2c', 2.5),
  robe: P('M20 8h24l16 18-9 9-5-5v28H18V30l-5 5-9-9z', r) + P('M26 8h12l-6 16z', p) + S('M32 24v32', y, 3),
  boots: P('M20 8h18v28l18 8v12H18z', k) + P('M18 52h38v6H18z', r) + S('M4 22h10M2 34h12M4 46h8', b, 3),
  bell: P('M32 8q16 2 16 26l6 10H10l6-10Q16 10 32 8z', y) + C(32, 50, 6, k) + S('M4 20q-2 8 0 14M60 20q2 8 0 14', '#6d8790', 3),
  duel: P('M6 10l10-4 40 42-6 8z', k) + P('M58 10L48 6 8 48l6 8z', b) + S('M10 58l10-10M54 58L44 48', r, 6),
  blaze: `<ellipse cx="30" cy="26" rx="20" ry="22" fill="${y}"/><ellipse cx="30" cy="26" rx="15" ry="17" fill="#dfeef0"/>` + P('M30 40q-12-4-8-16 4 4 5-2 1-8 6-10 0 8 6 12 5 12-9 16z', r) + P('M26 48h8v12h-8z', y),
  borrow: S('M10 56L34 24', '#7a4a20', 5) + P('M30 28q0-18 18-20 4 16-12 26z', '#a8692f') + S('M58 44H32M40 36l-10 8 10 8', r, 4),
  market: P('M6 22l6-12h40l6 12q-6 8-13 0-6 8-13 0-6 8-13 0-7 8-13 0z', r) + S('M12 28v28M52 28v28', '#7a4a20', 4) + P('M8 40h48v8H8z', '#a8692f') + C(22, 35, 5, y) + C(34, 34, 6, g) + C(44, 36, 4, r),
  cable: [14, 32, 50].map(x => `<ellipse cx="${x}" cy="32" rx="12" ry="8" fill="none" stroke="${k}" stroke-width="5" transform="rotate(-24 ${x} 32)"/>`).join('') + S('M4 54q14-8 28 0t28 0', b, 3),
  famine: P('M10 34h44q-2 20-22 20T10 34z', '#8b8f8a') + P('M8 30h48v5H8z', k) + S('M20 24L46 8M26 26L52 14', '#7a4a20', 3) + S('M12 12l12 12M24 12L12 24', r, 4),
  storm: P('M14 32q-10-2-8-12 4-8 12-6 6-12 18-8 10-2 14 8 10 2 8 12-2 6-8 6z', '#55636c') + P('M34 30L20 48h10l-6 14 20-20H34l8-12z', y),
  twin: S('M12 54L44 8', b, 6) + S('M52 54L20 8', r, 6) + S('M8 46l12 10M56 46L44 56', k, 5),
  frost: P('M28 60L22 20 32 4l10 16-6 40z', '#9fd0dc') + S('M32 8v48', '#fff', 2) + S('M16 50h32', k, 5) + S('M8 14l8 6M56 14l-8 6M6 30h10M58 30H48', '#6aa9bb', 3),
  maul: P('M8 10h36v22H8z', '#6c7a7c') + P('M8 10h36v6H8z', '#9aa7a9') + S('M28 32l22 26', '#7a4a20', 6),
  sabre: P('M22 34Q18 10 44 4q14 18-8 34z', g) + S('M29 34L14 60', '#7a4a20', 5) + S('M44 44a10 10 0 1 0 10-10M54 28v7h7', r, 3),
  spear: S('M10 58L46 16', '#7a4a20', 5) + P('M42 18L56 2l4 4-14 16zM38 14q-2-10 8-12 0 8-4 14zM50 26q10 2 12-8-8 0-14 4z', k) + C(40, 24, 5, r),
  axe: S('M18 60L40 10', '#7a4a20', 5) + P('M34 6q22-4 26 20-14-2-20 8-8-6-14-8z', '#6c7a7c') + P('M56 10q6 8 4 16l-6-2z', '#cfd8d8'),
  trident: S('M32 62V22', '#7a4a20', 5) + S('M14 6v14q0 10 18 10t18-10V6M32 28V4', k, 5) + P('M10 10l4-9 4 9zM28 8l4-8 4 8zM46 10l4-9 4 9z', r),
  fan: P('M32 58L4 26Q30-6 60 26z', r) + S('M32 58L14 20M32 58L24 12M32 58l8-46M32 58l18-38', y, 2.5) + C(32, 56, 4, k),
  wood: P('M12 8h40v26q-2 18-20 26Q14 52 12 34z', '#4b3526') + S('M22 10v36M32 10v46M42 10v36', '#6e4f38', 3) + C(32, 28, 7, y)
};
A.icon = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${I[k]}</svg>`;

/* 港口夜景：天色由 CSS 变量控制 */
A.scene = () => { const lan = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="#ffb35c" opacity=".13"/><circle r="26" fill="#ffb35c" opacity=".2"/><path d="M0-34v14" stroke="#1a2a2e" stroke-width="2"/><path d="M0-20q17 0 17 17T0 14-17-3 0-20z" fill="#e2572f"/><path d="M-7-17q-6 14 0 28M7-17q6 14 0 28" stroke="#a5341c" stroke-width="1.6" fill="none"/><path d="M-7-23h14v5H-7zM-7 12h14v4H-7z" fill="#e3b34d"/><circle cy="-3" r="6" fill="#ffe59a"/></g>`;
  const roof = (x, y, w, h) => `<path d="M${x - 14} ${y}q${w * .25}-4 ${w / 2 + 14}-${h * .45}q${w * .25} ${h * .41} ${w / 2 + 14} ${h * .45}l-9 6H${x - 5}z"/><path d="M${x} ${y}h${w}v200h-${w}z"/>`;
  const win = (x, y, n) => Array.from({length: n}, (_, i) => `<rect x="${x + i * 20}" y="${y}" width="11" height="15" fill="#ffc873" opacity="${.45 + i % 3 * .2}"/>`).join('');
  return `<svg class="scene" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g class="stars" fill="#fff">${Array.from({length: 60}, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 83) % 330}" r="${.7 + i % 3 * .5}" opacity="${.3 + i % 4 * .15}"/>`).join('')}</g>
  <circle class="moon" cx="860" cy="150" r="62" fill="#f8ecc8"/><circle class="sun" cx="330" cy="560" r="90" fill="#ffd9a0"/>
  <path class="h1" d="M0 470q120-110 250-60t240-40 260 40 220-70 230 80v400H0z"/>
  <g class="h2">${roof(60, 430, 130, 90)}${roof(230, 400, 100, 80)}${roof(370, 450, 160, 80)}${roof(700, 440, 120, 80)}${roof(850, 380, 150, 110)}${roof(1040, 430, 130, 80)}<path d="M905 380v-90h40v90z"/>${roof(898, 290, 54, 50)}</g>
  ${win(84, 460, 5)}${win(250, 436, 3)}${win(396, 480, 6)}${win(720, 470, 4)}${win(876, 416, 5)}${win(1064, 462, 4)}
  <path class="w1" d="M0 560h1200v240H0z"/><path class="w2" d="M0 610q75-14 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0v190H0z"/><path class="w3" d="M0 690q75-14 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0v110H0z"/>
  <g fill="#ffb35c" opacity=".35">${Array.from({length: 26}, (_, i) => `<rect x="${(i * 131) % 1180}" y="${575 + (i * 37) % 190}" width="${16 + i % 5 * 8}" height="2.4" rx="1.2"/>`).join('')}</g>
  <path d="M590 150Q760 268 960 214T1200 170" fill="none" stroke="#16272b" stroke-width="2.5"/>${lan(676, 232, .85)}${lan(800, 264, 1.15)}${lan(960, 248, .9)}${lan(1110, 222, 1.1)}
  <g transform="translate(560 620)"><path d="M-110 0q110 40 230 0l-26 40H-84z" fill="#142226"/><path d="M-50-2v-44q50-26 100 0v44z" fill="#22363b"/><rect x="-26" y="-34" width="18" height="22" fill="#ffc873"/><rect x="8" y="-34" width="18" height="22" fill="#ffc873"/>${lan(98, -6, .6)}</g></svg>`; };
})(window);

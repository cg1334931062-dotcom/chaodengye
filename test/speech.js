// 查角色语音：台词齐不齐、录音文件在不在、位置有没有越界；再跑几百局，看每句会不会说到。node test/speech.js [局数]
const fs = require('fs'), CD = require('../js/engine.js'), {HEROES} = require('../js/heroes.js'); require('../js/audio.js'); require('../js/lines.js'); const VO = require('../js/speech.js'), L = CD.LINES, bad = [], N = +process.argv[2] || 400;
for (const h of Object.values(HEROES)) { if (!L[h.id]) { console.log('提醒：' + h.n + ' 还没有语音'); continue; } const n = L[h.id].map(x => x[0]); for (const k of ['enter', 'win', 'out']) if (!n.includes(k)) bad.push(h.n + ' 缺 ' + k); for (const s of h.skills) if (!n.some(x => x.startsWith(s.id + '-'))) bad.push(`${h.n} 缺「${s.n}」`); if (L[h.id][0][2] !== h.line) bad.push(`${h.n} 登场台词和角色牌不一致`); }
for (const k of 'mf') for (const c of Object.keys(CD.KINDS)) if (!L[k].some(x => x[0] === c || x[0].startsWith(c + '-'))) bad.push(`${k} 缺 ${c}`);
for (const k in L) { let end = 0; for (const [n, , , a, d] of L[k]) { if (a < end - .2 || !(d > .25 && d < 9)) bad.push(`${k}/${n} 位置不对 ${a} ${d}`); end = a + d; } if (!fs.existsSync(`${__dirname}/../voice/${k}.mp3`)) bad.push('没有文件 ' + k); if (!CD.LINEV[k]) bad.push('没有指纹 ' + k); }
(async () => {
  VO.use(L); const all = new Set(Object.entries(L).flatMap(([k, l]) => l.map(x => `${k}/${x[0]}`))), seen = {}; let t = 0, ev = 0, said = 0, leak = 0;
  for (let i = 0; i < N; i++) { const n = i % 2 ? 5 : 8, roles = CD.SETUPS[n].slice().sort(() => Math.random() - .5), heroes = Object.keys(HEROES).sort(() => Math.random() - .5).slice(0, n); let g; VO.reset(() => t);
    const io = {ask: (p, r) => r.ai ? r.ai() : r.none ?? null, log() {}, ev: e => { t += .7; ev++; const r = VO.score(e, g.ps[0]); if (!r) return; for (const id of r[1].filter(Boolean)) { if (!all.has(id)) { if (L[id.split('/')[0]]) bad.push(`没有这句 ${id}（${e.t} ${e.n || e.kind || ''}）`); continue; } seen[id] = (seen[id] || 0) + 1; said++; const v = g.ps.find(p => p.veil && id.startsWith(p.veil.id + '/')); if (v) leak++; } }}; g = new CD.Game({roles, heroes, human: 0, io}); await g.run(); }
  if (leak) bad.push(`隐匿的角色还没登场就开口了 ${leak} 次`);
  const ui = /\/(enter|win)$|^n\/(open|pick|role-|drop|hurry|end-|win|lose|even|join|leave|ready)/, miss = [...all].filter(x => !seen[x] && !ui.test(x)); console.log(`${all.size} 句；${N} 局 ${ev} 个事件，想说 ${said} 次`); if (miss.length) console.log('没说到的：' + miss.join('、'));
  console.log(bad.length ? '有问题：\n' + [...new Set(bad)].slice(0, 30).join('\n') : '通过'); process.exit(bad.length ? 1 : 0);
})();

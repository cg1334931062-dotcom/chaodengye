// 算电脑选将用的表：随机发角色打很多局，看每名角色拿到各身份时的胜率比该身份的平均高多少，写回 js/heroes.js 的 CD.FIT。加了新角色或改了强度后跑一次。用法 node tools/fit.js [局数，默认 40000]
const {Worker, isMainThread, parentPort, workerData} = require('worker_threads'), fs = require('fs'), path = require('path');
require('../js/engine.js'); require('../js/heroes.js'); const CD = globalThis.CD;
if (!isMainThread) (async () => {
  const T = {};
  for (let g = workerData[0]; g < workerData[1]; g++) {
    let x = g * 7919 + 13; const R = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648, sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const G = new CD.Game({roles: sh(CD.SETUPS[8].slice()), heroes: sh(CD.HERO_IDS.slice()).slice(0, 8), seed: g, human: -1}); await G.run();
    for (const p of G.ps) { const t = (T[p.h.id] ||= {})[p.role] ||= [0, 0]; t[0]++; t[1] += G.won(p) ? 1 : 0; }
  }
  parentPort.postMessage(T);
})();
else {
  const N = +process.argv[2] || 40000, W = Math.min(8, require('os').cpus().length), A = {}, S = {}; let left = W;
  for (let i = 0; i < W; i++) new Worker(__filename, {workerData: [N * i / W | 0, N * (i + 1) / W | 0]}).on('error', e => { throw e; }).on('message', T => {
    for (const id in T) for (const r in T[id]) for (const [o, k] of [[(A[id] ||= {}), r], [S, r]]) { const t = o[k] ||= [0, 0]; t[0] += T[id][r][0]; t[1] += T[id][r][1]; }
    if (--left) return;
    const F = {}; for (const id of CD.HERO_IDS) { F[id] = {}; for (const r in CD.ROLES) { const t = A[id]?.[r]; F[id][r] = t ? Math.round((t[1] / t[0] - S[r][1] / S[r][0]) * 100) : 0; } }
    const f = path.join(__dirname, '../js/heroes.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^CD\.FIT = .*$/m, () => 'CD.FIT = ' + JSON.stringify(F).replace(/"/g, '') + ';')); console.table(F);
  });
}

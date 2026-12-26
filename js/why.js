/* 电脑的决策依据：电脑每做一个决定，就在对局记录里多写一条 cls 为 why 的，说清有哪些选择、各值多少、为什么选这个。
   只在 new Game({why: true}) 时记。只看不改：不用随机数，记不记，对局都一模一样。里面有电脑的手牌和身份，联机时打完才能发给玩家 */
(function (root) {
'use strict';
const CD = root.CD, KEEP = 4000; // 最多留多少条，超长局丢掉最早的
const one = x => Math.round(x * 10) / 10, pc = x => Math.round(x * 100) + '%';
const isP = x => !!x && Array.isArray(x.hand) && Array.isArray(x.sk);
function name(G, p, a) {
  if (!a || a.end) return '结束出牌'; const ts = (a.targets || []).filter(t => t !== p).map(t => t.n).join('、'), cs = (a.cards || []).map(c => G.cn(c)).join('、');
  if (a.skill) return `「${G.actives(p).find(s => s.id === a.skill)?.n || a.skill}」${cs ? ' ' + cs : ''}${ts ? ' → ' + ts : ''}`;
  const k = G.kind(p, a.card), auto = G.spec(p, a.card, k).auto; return G.cn(a.card) + (k !== a.card.k ? `当【${CD.KINDS[k].n}】` : '') + (k === 'cable' && !ts ? '（重铸）' : '') + (ts && !auto ? ' → ' + ts : '');
}
const same = (a, b) => !!a && !!b && !!a.end === !!b.end && a.card === b.card && a.skill === b.skill && String((a.targets || []).map(t => t.i)) === String((b.targets || []).map(t => t.i)) && String((a.cards || []).map(c => c.id)) === String((b.cards || []).map(c => c.id));
/* 这名电脑怎么看其他人：[座位, 态度, 想打的程度] */
const see = (G, p) => G.others(p).map(t => [t.i, one(G.att(p, t)), one(G.aim(p, t))]);

/* 出牌阶段：普通打法列分数，困难打法列试打的胜率 */
function play(G, p, tr, before, a) {
  const rows = [], th = tr.think, list = tr.list.slice().sort((x, y) => y[0] - x[0]), w = {rows, hand: before.hand, see: before.see}; let s;
  if (th && th.list) {
    const base = th.list[0], win = th.list[th.best]; w.mode = 'hard'; w.late = th.late ? 1 : 0;
    th.list.map((x, i) => [x, i]).sort((x, y) => (y[0][1] ?? -1) - (x[0][1] ?? -1)).forEach(([x, i]) => rows.push([before.name(x[0]), x[1] === null ? '没来得及试' : `${pc(x[1])}，${x[2]} 遍`, i === th.best ? 1 : 0, i === 0 ? '普通打法会选' : '']));
    s = win[1] === null ? '时间不够，照普通打法' : th.best ? `试打胜率 ${pc(win[1])}，比普通打法想做的 ${before.name(base[0])} 高 ${one(th.top * 100)} 个百分点` : `试打胜率 ${pc(win[1])}，没有明显更好的，照普通打法`;
  } else {
    w.mode = 'easy'; const i = list.findIndex(x => same(x[1], a)); list.forEach((x, j) => rows.push([before.name(x[1]), one(x[0]) + ' 分', j === i ? 1 : 0, '']));
    const next = list.find((x, j) => j !== i); s = (th ? th.why + '。' : '') + (a.end ? '剩下的牌和技能都没有合适的用法' : i < 0 ? '' : `先后分 ${one(list[i][0])}` + (next ? `，下一个是 ${before.name(next[1])}（${one(next[0])}）` : '，没有别的可做'));
  }
  const seen = new Set((th?.list?.map(x => x[0]) || list.map(x => x[1])).map(x => x.card).filter(Boolean)); w.skip = before.can.filter(c => !seen.has(c[0]) && !(th?.list && [...seen].some(x => x.k === c[0].k))).map(c => c[1]);
  return [a.end ? '结束出牌' : before.name(a), s, w];
}
/* 其他询问：打出、弃牌、选目标、选项 */
function reply(G, p, r, tr, before, a) {
  const w = {rows: [], ask: r.title}, said = {yes: () => a ? '发动' : '不发动', option: () => a === null || a === undefined ? '不发动' : String((r.opts.find(o => o[0] === a) || [])[1] ?? a), pick: () => Array.isArray(a) ? a.map(c => c === 'hand' ? '一张手牌' : G.cn(c)).join('、') : a === 'hand' ? '一张手牌' : a ? G.cn(a) : '不选'}[r.t], l = Array.isArray(a) ? a.filter(Boolean) : [];
  if (r.t === 'cards') w.rows = before.vals.map(([c, n, v]) => [n, one(v) + ' 分', l.includes(c) ? 1 : 0, '']); else if (r.t === 'targets') w.rows = before.vals.map(([t, n, v]) => [n, `${CD.feel(v)} ${one(v)}`, l.includes(t) ? 1 : 0, '']); else if (r.t === 'option') w.rows = r.opts.map(o => [String(o[1]), '', o[0] === a ? 1 : 0, '']);
  const pick = said ? said() : l.length ? l.map(x => isP(x) ? x.n : G.cn(x)).join('、') : r.t === 'targets' ? '不选' : '不出';
  if (r.tag === 'clear' && !l.length) w.no = 1; w.see = before.see.filter(([i]) => (r.title || '').includes(G.ps[i].n) || r.t === 'targets');
  const low = r.t === 'cards' && l.length && l.length < before.vals.length && Math.max(...before.vals.filter(x => l.includes(x[0])).map(x => x[2])) <= Math.min(...before.vals.filter(x => !l.includes(x[0])).map(x => x[2]));
  return [pick, tr.hint || (low ? '挑留着价值最低的' : ''), w];
}
/* 把一次询问包起来：电脑（或托管的真人）用 ai 作答时，记下依据 */
CD.noted = (G, p, r) => ({...r, ai: () => {
  const tr = {list: [], hint: '', think: null}, before = {see: see(G, p), hand: p.hand.map(c => G.cn(c))};
  if (r.t === 'play') { before.can = p.hand.filter(c => G.usable(p, c)).map(c => [c, G.cn(c)]); before.name = a => name(G, p, a); }
  else if (r.t === 'cards') before.vals = r.list.map(c => [c, G.cn(c), G.val(p, c)]); else if (r.t === 'targets') before.vals = r.list.map(t => [t, t.n, G.att(p, t)]);
  const write = a => { const [pick, s, w] = r.t === 'play' ? play(G, p, tr, before, a || {end: true}) : reply(G, p, r, tr, before, a);
    G.logs.push({s, cls: 'why', round: G.round, turn: G.turnNo, ph: G.ph || '', step: G.step, d: {p: p.i, role: p.role, hp: p.hp, pick, ...w}});
    if (++G.noteN > KEEP) { let n = KEEP / 4; G.logs = G.logs.filter(l => l.cls !== 'why' || --n < 0); G.noteN -= KEEP / 4; } return a; };
  G.trace = tr; let a; try { a = r.ai(); } finally { G.trace = null; } return a && typeof a.then === 'function' ? a.then(write) : write(a);
}});
if (typeof module !== 'undefined') module.exports = CD;
})(typeof window !== 'undefined' ? window : globalThis);

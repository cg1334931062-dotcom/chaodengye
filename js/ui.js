(function () {
'use strict';
const CD = window.CD, {KINDS, ROLES, HEROES, HERO_IDS, ART, AUDIO: SND, SUITS, num} = CD, $ = id => document.getElementById(id);
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('cdy-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('cdy-' + k, JSON.stringify(v)); } catch (e) { /* 无痕模式下不保存 */ } }};
const opt = store.get('opt', {n: 8, role: '', speed: 1, sound: true, hero: 'axu'}); SND.set(opt.sound); const rec = store.get('rec', {});
const SPEED = [['慢速', 1.5], ['中速', 1], ['快速', .4]];
let G = null, me = null, req = null, sel = null, seats = [], auto = false, skipAll = false, feed = [], guess = {};
const FAC = CD.FAC, natIcon = c => c.nat ? `<em class="nat ${c.nat}">${CD.NAT[c.nat]}</em>` : '';
const RCOL = {keeper: '#a97a18', guard: '#2f8a69', snuff: '#b23a22', loner: '#6a5796'};
const cardHTML = (c, x = '', tag = 'div', at = '') => `<${tag} class="card ${KINDS[c.k].type} ${x}" ${at}><span class="c1 s${c.s}"><b>${CD.rank(c.h)}</b><i>${SUITS[c.s]}</i></span>${natIcon(c)}${ART.icon(c.k)}<span class="cn">${KINDS[c.k].n}</span></${tag}>`;
/* 角色牌：职业字与体力在左上，称号和名字竖排，下方半透明技能框 */
const GEM = 'M13 6a5 5 0 1 0-6.5 4.8Q5.5 13 2 14.5 11 14 13 6z';
const gems = h => `<span class="gems">${Array.from({length: h.max || h.hp}, (_, i) => `<svg viewBox="0 0 15 16" class="${i < h.hp ? '' : 'off'}"><path d="${GEM}"/></svg>`).join('')}</span>`;
const faceHTML = h => `<span class="fac">${h.fac}</span>${gems(h)}<span class="side"><i>${h.title}</i><b>${h.n}</b></span>`;
/* 技能文字：技能类别和分支名加粗，选项各占一行 */
const skHTML = d => d.split('\n').map(t => `<p${/^[①②③]/.test(t) ? ' class="op"' : ''}>${t.replace(/^(锁定技|限定技|使命技|转换技|蓄力技(（\d\/\d）)?)|成功：|失败：|弦月：|赤月：/g, '<strong>$&</strong>').replace(/【.+?】|〖.+?〗/g, '<span class="nb">$&</span>')}</p>`).join('');
const heroCard = (h, own) => `<div class="hcard${h.skills.reduce((n, s) => n + s.d.length + 12 + 12 * (s.d.split('\n').length - 1), 0) > 225 ? ' dense' : ''}" style="--f:${FAC[h.fac]}">${ART.portrait(h.id)}${faceHTML(h)}<div class="txt">${h.skills.map(s => `<div class="sk${own && !own.includes(s) ? ' lost' : ''}"><b>${s.n}</b>${skHTML(s.d)}</div>`).join('')}<q>${h.line}</q><hr><footer><span>潮灯夜 · 原创 DIY</span><span>cdy-${h.no}</span></footer></div></div>`;
/* 两端对齐：先让浏览器断行，再逐行撑满；行首行尾的全角标点让出半格，左右两边才是齐的 */
function justify() {
  for (const p of document.querySelectorAll('.hcard .sk p:not(.set)')) {
    const em = parseFloat(getComputedStyle(p).fontSize), R = document.createRange(), L = []; if (!p.offsetWidth) continue; let y = -1e9;
    for (const n of [...p.childNodes]) { const t = n.nodeType === 3 ? n : n.firstChild; for (let i = 0; i < t.data.length; i++) {
      R.setStart(t, i); R.setEnd(t, i + 1); const b = R.getBoundingClientRect(), m = b.top + b.height / 2; if (m - y > em * .7) { L.push([]); y = m; } L[L.length - 1].push([t.data[i], n.nodeName === 'STRONG', b.width]); } }
    const wide = c => c[2] > em * .9; p.classList.add('set');
    p.innerHTML = L.map((l, i) => { const a = l[0], z = l[l.length - 1], st = (/[【（“]/.test(a[0]) && wide(a) ? 'margin-left:-.5em;' : '') + (/[，。；：、）】”]/.test(z[0]) && wide(z) && i < L.length - 1 ? 'margin-right:-.5em' : '');
      return `<span style="${st}">${l.map(c => c[1] ? `<strong>${c[0]}</strong>` : c[0]).join('').replace(/<\/strong><strong>/g, '')}</span>`; }).join('');
  }
}
const show = id => { document.body.classList.toggle('play', id !== 'home'); for (const s of ['home', 'pick', 'game']) $(s).hidden = s !== id; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 首页与选角色 ---------- */
$('scene').innerHTML = ART.scene(); ART.load([...HERO_IDS.map(id => 'h-' + id), ...Object.keys(KINDS).map(k => 'c-' + k), 'back']);
function home() {
  show('home'); sky(0); const w = rec.w || 0, n = rec.n || 0; $('rec').textContent = n ? `已玩 ${n} 局，胜 ${w} 局` : '第一次玩？先看两分钟玩法说明。';
  for (const [id, k] of [['optN', 'n'], ['optR', 'role']]) for (const b of $(id).children) { const v = k === 'n' ? +b.dataset.v : b.dataset.v; b.className = v === opt[k] ? 'on' : ''; b.setAttribute('aria-pressed', v === opt[k]); b.onclick = () => { opt[k] = v; store.set('opt', opt); home(); }; }
}
function pick() {
  show('pick'); if (!HEROES[opt.hero]) opt.hero = 'axu';
  $('heroes').innerHTML = HERO_IDS.map(id => `<button class="hero ${id === opt.hero ? 'on' : ''}" data-id="${id}" aria-label="${HEROES[id].n}" style="--f:${FAC[HEROES[id].fac]}">${ART.portrait(id)}${faceHTML(HEROES[id])}</button>`).join('');
  for (const b of $('heroes').children) b.onclick = () => { opt.hero = b.dataset.id; for (const x of $('heroes').children) x.classList.toggle('on', x === b); info(); SND.fx('pick'); };
  info();
}
function info() { const h = HEROES[opt.hero]; $('heroInfo').innerHTML = `<div class="scr">${heroCard(h)}</div>` + '<button class="go">就选这位</button>'; $('heroInfo').firstChild.scrollTop = 0; justify(); $('heroInfo').lastChild.onclick = () => start(opt.hero); store.set('opt', opt); }
$('btnPick').onclick = () => { SND.init(); pick(); }; $('btnBack').onclick = home;
$('btnRand').onclick = () => { opt.hero = HERO_IDS[Math.random() * HERO_IDS.length | 0]; pick(); };
$('btnRules').onclick = rules; $('btnHelp').onclick = rules; $('btnCards').onclick = cards;

/* ---------- 弹层 ---------- */
let modalClose = null;
function modal(html, cls = '', onClose) { $('sheet').innerHTML = html; $('sheet').parentNode.className = 'sheet ' + cls; $('sheet').parentNode.scrollTop = 0; $('modal').className = cls === 'tray' ? 'low' : ''; $('modal').hidden = false; modalClose = onClose === undefined ? close : onClose; const x = $('sheet').querySelector('[data-x]'); if (x) x.onclick = close; }
function close() { $('modal').hidden = true; modalClose = null; if (req) render(); }
$('modal').onclick = e => { if (e.target === $('modal') && modalClose) modalClose(); };
const X = '<div class="row"><button data-x>关闭</button></div>';
function rules() {
  modal(`<h2>玩法说明</h2><p>八人局有 1 名掌灯人、2 名护灯使、4 名熄灯客、1 名独行者。只有掌灯人公开身份，由其先行动，体力和上限各多 1 点。其他人靠行动去猜。</p>
  <h3>四种身份</h3><div class="roles">${Object.entries(ROLES).map(([k, r]) => `<div style="background:${RCOL[k]}"><b>${r.n}</b>${r.goal}</div>`).join('')}</div>
  <h3>一个回合</h3><p>准备、判定、摸牌（两张）、出牌、弃牌（手牌弃到不超过当前体力）、结束，依次进行。【突袭】在一个回合里只能用一次。</p>
  <h3>距离</h3><p>隔几个座位就是几点距离，两边取近的一边，出局的人不算。空手时攻击范围是 1，武器可以加长，信物会改变距离。轮到你时，每人头像上会标出距离。</p>
  <h3>点数、花色与判定</h3><p>每张牌左上角是点数和花色。A 是 1 点，J、Q、K 是 11、12、13 点。♥、♦是红色，♠、♣是黑色。判定就是翻开牌堆顶的一张牌，看它的点数、花色或颜色。</p>
  <h3>属性伤害</h3><p>火、雷【突袭】造成属性伤害。被【连缆】横置的角色受到属性伤害后，会重置并把同样的伤害传给其他横置的角色。</p>
  <h3>护盾</h3><p>先于体力抵消伤害，头像上是浅蓝色标记，最多 5 点。</p>
  <h3>濒死与奖惩</h3><p>体力归零时可以用【暖汤】救回，自己还可以用【姜酒】，否则出局并亮出身份。击倒熄灯客的人摸三张牌；掌灯人击倒护灯使，要弃掉所有手牌和装备。</p>
  <h3>看懂画面</h3><p>金框跟着当前行动的人走，顶上写着进行到哪个阶段。箭头从出牌的人指向目标：红色是伤害或妨碍，绿色是帮助，金色是其他。白框是可以选的目标。头像右上角的红色标签会影响行动，灰色标签是技能标记。</p>
  <h3>操作</h3><p>点牌，再点目标，然后按确定。点角色头像看完整角色牌。点头像左上角的圆标，可以记下你猜的身份。键盘回车是确定，Esc 是取消。</p>${X}`); }
function cards() { const g = (t, n) => `<h3>${n}</h3><div class="klist">${Object.entries(KINDS).filter(([, v]) => v.type === t).map(([k, v]) => `<div>${ART.icon(k)}<p><b>${v.n}</b><br>${v.d}</p></div>`).join('')}</div>`; modal(`<h2>牌面一览</h2>${g('b', '基本牌')}${g('t', '锦囊牌')}${g('d', '延时锦囊牌')}${g('e', '装备牌')}${X}`); }
function detail(p) {
  const e = G.eqs(p).map(c => `<p><b>${KINDS[c.k].n}</b>：${KINDS[c.k].d}</p>`).join('');
  const st = []; if (p.judge.length) st.push('判定区有' + p.judge.map(j => `【${KINDS[j.c.k].n}】`).join('')); if (p.link) st.push('横置'); if (p.stun) st.push('已翻面，跳过下个回合'); if (p.m.needle) st.push(`有一张${SUITS[p.m.needle.c.s]}花色的“弹”`); if (p.m.moon) st.push(`${p.m.moon} 枚“月”`); if (p.m.scrap) st.push('有“塔”'); if (p.m.tideCards?.length) st.push('有“潮”'); if (p.m.king?.length) st.push(`${p.m.king.length} 张“霸王”`); if (p.m.joy) st.push('“忘忧”：' + p.m.joy.map(c => G.cn(c)).join('、')); if (p.t.only) st.push('本回合只能对' + p.t.only.map(t => t.n).join('、') + '用牌'); const ban = Object.keys(p.ban).filter(s => p.ban[s]).map(s => CD.SLOTS[s]); if (ban.length) st.push('没有' + ban.join('、') + '栏');
  const stash = p.sk.map(s => s.stash && s.stash(p)).filter(x => x && x[1]?.length && (x[2] || p === me));
  modal(`<div class="detail">${heroCard(p.h, p.sk)}<div><h2>${p.n}</h2><p>体力 ${Math.max(0, p.hp)}/${p.max}，护盾 ${p.shield}，手牌 ${p.hand.length} 张。${p.sex === 'f' ? '女' : '男'}性。${p !== me && p.alive && me.alive ? `与你距离 ${G.dist(me, p)}，攻击范围 ${G.range(p)}。` : `攻击范围 ${G.range(p)}。`}</p>${e ? '<h3>装备</h3>' + e : ''}${st.length ? `<h3>状态</h3><p>${st.join('；')}</p>` : ''}${stash.map(x => `<h3>${x[0]}</h3><div class="tray"><div class="cards">${x[1].map(c => cardHTML(c)).join('')}</div></div>`).join('')}${X}</div></div>`, 'wide'); justify(); }
$('btnLog').onclick = () => { modal(`<h2>对局记录</h2><div class="logs"></div>${X}`); const d = $('sheet').querySelector('.logs'); for (const l of G.logs) { const p = document.createElement('p'); p.className = 'l-' + (l.cls || ''); p.textContent = l.s; d.append(p); } $('sheet').parentNode.scrollTop = 1e6; };
$('btnQuit').onclick = () => { if (!G || G.over) { quit(); return; } modal(`<h2>离开这局？</h2><p>进度不会保留，也不计入战绩。</p><div class="row"><button data-x>继续玩</button><button class="ok" id="q1">离开</button></div>`); $('q1').onclick = quit; };
function quit() { const r = req; if (G) { const g = G; G = null; g.over = g.over || {side: 'none', why: '离开'}; } req = null; $('modal').hidden = true; modalClose = null; if (r) r.resolve(r.none ?? null); home(); }
const setBtns = () => { $('btnSpeed').textContent = SPEED[opt.speed][0]; $('btnSound').textContent = opt.sound ? '声音开' : '声音关'; $('btnAuto').className = auto ? 'on' : ''; $('btnAuto').setAttribute('aria-pressed', auto); };
$('btnSpeed').onclick = () => { opt.speed = (opt.speed + 1) % 3; store.set('opt', opt); setBtns(); };
$('btnSound').onclick = () => { opt.sound = !opt.sound; SND.init(); SND.set(opt.sound); store.set('opt', opt); setBtns(); };
$('btnAuto').onclick = () => { auto = !auto; setBtns(); if (auto && req) answer(req.ai ? req.ai() : req.none ?? null); };

/* ---------- 开局 ---------- */
const POS = {7: [[8, 76], [8, 32], [29, 19], [50, 17], [71, 19], [92, 32], [92, 76]], 4: [[9, 56], [33, 19], [67, 19], [91, 56]]};
function start(heroId) {
  SND.init(); const n = opt.n, sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let roles = sh(CD.SETUPS[n].slice()); if (opt.role) { const i = roles.indexOf(opt.role); [roles[0], roles[i]] = [roles[i], roles[0]]; }
  const heroes = [heroId, ...sh(HERO_IDS.filter(x => x !== heroId)).slice(0, n - 1)];
  const g = G = new CD.Game({roles, heroes, human: 0, io: {}}); me = g.ps[0]; auto = false; skipAll = false; req = null; feed = []; guess = {}; window.__G = g;
  g.io = {ask: (p, r) => g === G ? ask(p, r) : (r.none ?? null), ev: e => g === G ? onEv(e) : null, log: (s, c) => { if (g !== G) return; feed.push([s, c]); if (feed.length > 5) feed.shift(); }};
  show('game'); setBtns(); $('played').innerHTML = ''; $('lines').innerHTML = ''; $('hand').innerHTML = ''; now = base = null; arrows = new Map(); cardEl = new Map(); from = null;
  $('seats').innerHTML = ''; $('me').innerHTML = ''; seats = g.ps.map((p, i) => { const el = document.createElement('div'); el.className = 'seat'; el.style.setProperty('--f', FAC[p.h.fac]); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', p.n);
    el.innerHTML = `<div class="por">${ART.portrait(p.h.id)}</div><button class="role" aria-label="身份标记"></button><div class="tags"></div><div class="eqs"></div><div class="nm"><div class="n1"><b>${p.n}</b><span class="hc" title="手牌"></span></div><div class="n2"><span class="pips"></span><span class="far"></span></div></div>`;
    if (i) { const [x, y] = POS[n - 1][i - 1]; el.style.left = x + '%'; el.style.top = y + '%'; if (x > 70) el.classList.add('r'); $('seats').append(el); } else $('me').append(el);
    el.onclick = () => clickSeat(p); el.onkeydown = e => { if (e.target === el && (e.key === ' ')) { e.preventDefault(); clickSeat(p); } };
    el.querySelector('.role').onclick = e => { e.stopPropagation(); if (p.shown || p === me) { modal(`<h2>${ROLES[p.role].n}</h2><p>${ROLES[p.role].goal}。</p>${X}`); return; } const o = ['', 'snuff', 'guard', 'loner']; guess[i] = o[(o.indexOf(guess[i] || '') + 1) % 4]; render(); };
    return el; });
  render(); const R = ROLES[me.role]; const k = g.ps.find(p => p.role === 'keeper');
  modal(`<h2>你是${R.n}</h2><p style="font-size:17px">${R.goal}。</p><p style="margin-top:8px">${me === k ? '你的身份公开，由你先行动。' : `掌灯人是${k.n}，其他人的身份你不知道，他们也不知道你的。`}</p><div class="row"><button class="ok" id="goo">入夜</button></div>`, '', null);
  $('goo').onclick = () => { close(); SND.init(); g.run().catch(e => { console.error(e); if (g === G) modal(`<h2>对局出错了</h2><p>${String(e.message).replace(/[<&]/g, '')}</p><div class="row"><button class="ok" id="eh">回首页</button></div>`, '', null), $('eh').onclick = quit; }); };
  $('goo').focus();
}
function sky(f) { const r = document.documentElement.style; r.setProperty('--d', Math.max(0, (f - .55) / .45).toFixed(3)); }

/* ---------- 事件动画 ---------- */
/* 颜色只有三种含义：harm 伤害与妨碍，help 帮助，gold 其他。箭头、目标框和结果标签都用同一套。 */
const TONE = {hit: 'harm', duel: 'harm', blaze: 'harm', borrow: 'harm', din: 'harm', tide: 'harm', toss: 'harm', snatch: 'harm', fog: 'harm', famine: 'harm', storm: 'harm', soup: 'help', lantern: 'help', market: 'help'};
const tone = k => TONE[k] || 'gold';
const T = {use: 950, solo: 620, resp: 700, skill: 900, dmg: 640, heal: 480, shield: 420, flip: 1050, contest: 1700, show: 850, die: 1500, turn: 420, mine: 900, round: 500, draw: 260, discard: 340, equip: 220, miss: 460, block: 520, move: 380, dying: 600};
const SF = {use: 'card', skill: 'skill', heal: 'heal', shield: 'block', flip: 'flip', die: 'die', turn: null, round: 'round', draw: 'draw', discard: 'card', miss: 'miss', block: 'block', contest: 'flip', move: 'draw'};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, pace = () => Math.min(1, SPEED[opt.speed][1]);
let now = null, base = null, arrows = new Map(), cardEl = new Map(), from = null; // now：台面上正在结算的一步；from：自己刚打出的牌原来的位置
const who = p => `<b>${p === me ? '你' : p.n}</b>`, many = ts => ts.length > 3 ? `<b>${ts.length} 人</b>` : ts.map(who).join('、'), kn = k => `【${KINDS[k].n}】`;
const box = el => el.getBoundingClientRect(), seatBox = p => box(seats[p.i]);

async function onEv(e) {
  if (e.t === 'over') { render(); await wait(700); if (G) result(); return; }
  if (skipAll) return; stale(); const g = G; let ms = T[e.t] || 0;
  if (e.t === 'round') sky(Math.min(.55, g.round / 24));
  if (e.t === 'dmg') SND.fx(e.lose ? 'lose' : 'hit'); else if (e.t === 'turn') { if (e.p === me) SND.fx('turn'); } else SND.fx(SF[e.t]);
  if (e.t === 'turn') { act(null); base = null; if (e.p === me) { ms = T.mine; banner('你的回合'); } }
  else if (e.t === 'use' && e.resp) { ms = T.resp; reply(e.p, e.c, e.kind); }
  else if (e.t === 'use') {
    const ts = e.ts.filter(t => t !== e.p), K = KINDS[e.kind]; if (!ts.length) ms = T.solo;
    act({src: e.p, c: e.c, ts, tone: tone(e.kind), head: `${who(e.p)}${ts.length ? ` 对 ${many(ts)}` : ''} ${K.type === 'e' ? '装备' : '使用'}${e.kind !== e.c.k ? `${kn(e.c.k)}当` : ''}${kn(e.kind)}`}); if (e.kind !== 'soup') base = now; // 救人的暖汤不算，救完还要回到原来那张牌
  }
  else if (e.t === 'skill') { const ts = e.ts.filter(t => t !== e.p); act({src: e.p, word: e.n, ts, tone: 'gold', head: `${who(e.p)}${ts.length ? ` 对 ${many(ts)}` : ''} 发动「${e.n}」`}); }
  else if (e.t === 'flip') act({src: e.p, c: e.c, ts: [], tone: 'gold', head: `${who(e.p)} 判定「${e.why}」`, deck: true});
  else if (e.t === 'show') { if (now && now.av.has(e.p)) reply(e.p, e.c, null, '亮出'); else act({src: e.p, c: e.c, ts: [], tone: 'gold', head: `${who(e.p)} 亮出一张手牌`}); }
  else if (e.t === 'contest') { act({src: e.p, c: e.a, c2: e.b, ts: [e.q], tone: 'gold', head: `${who(e.p)} 与 ${who(e.q)} 拼点`}); chip(e.p, e.r > 0 ? '赢' : e.r < 0 ? '输' : '平', e.r > 0 ? 'help' : 'harm'); chip(e.q, e.r < 0 ? '赢' : e.r > 0 ? '输' : '平', e.r < 0 ? 'help' : 'harm'); }
  else if (e.t === 'dmg') { if (!e.lose && base && base.src === e.src && base.ts.includes(e.p)) back(); if (!now || !now.av.has(e.p)) { const s = e.src && e.src !== e.p ? e.src : null; act({src: s || e.p, ts: s ? [e.p] : [], tone: 'harm', word: '伤害', head: s ? `${who(s)} 对 ${who(e.p)} 造成伤害` : `${who(e.p)} ${e.lose ? '失去体力' : '受到伤害'}`}); } hurt(e.p); pop(e.p, '-' + e.n, 'harm'); }
  else if (e.t === 'heal') pop(e.p, '+' + e.n, 'help'); else if (e.t === 'shield') pop(e.p, '护盾 +' + e.n, 'help'); else if (e.t === 'block') pop(e.p, '无效', 'gold'); else if (e.t === 'miss') pop(e.p, '闪开', 'gold');
  else if (e.t === 'draw') { const a = box($('clock')); for (let i = 0; i < Math.min(3, e.n); i++) fly('<div class="card back"></div>', a, seatBox(e.p), i * 70); }
  else if (e.t === 'move') for (let i = 0; i < Math.min(3, e.n); i++) fly('<div class="card back"></div>', seatBox(e.from), seatBox(e.to), i * 70);
  else if (e.t === 'discard') { const a = e.p === me ? box($('hand')) : seatBox(e.p); e.cs.slice(0, 4).forEach((c, i) => fly(cardHTML(c), a, box($('feed')), i * 60, i * 26 - 13 * Math.min(3, e.cs.length - 1))); }
  else if (e.t === 'die') { chip(e.p, '出局', 'harm'); banner(`${e.p === me ? '你' : e.p.n}出局，身份是${ROLES[e.p.role].n}`); }
  render(); ms *= SPEED[opt.speed][1]; if (ms) await wait(ms);
}
/* 换了阶段，台面上的旧内容就收起 */
function stale() { if (now && (now.ph !== G.ph || now.turn !== G.turnNo)) { act(null); base = null; } }
/* 群体牌结算到一半插进别的技能时，回到那张牌，已有的结果保留 */
function back() { if (!base || now === base) return; const old = base.ch; act(base, true); for (const [p, x] of old) chip(p, ...x); }
/* 台面：谁，用什么，对谁，结果如何 */
const avatar = p => `<span class="av" data-i="${p.i}" style="--f:${FAC[p.h.fac]}"><span class="fc">${ART.face(p.h.id)}</span><em>${p === me ? '你' : p.n}</em></span>`;
function act(a, again) {
  const el = $('played'); if (!a) { now = null; el.innerHTML = ''; return; }
  now = a; a.ph = G.ph; a.turn = G.turnNo; a.ch = new Map(); a.id = (act.n = (act.n || 0) + 1);
  el.innerHTML = `<p class="hl ${a.tone}">${a.head}</p><div class="rw${a.ts.length > 4 ? ' lots' : ''}">${avatar(a.src)}${a.c ? cardHTML(a.c) : `<span class="plq" style="--f:${FAC[a.src.h.fac]}">${a.word}</span>`}${a.ts.length ? `<svg class="to ${a.tone}" viewBox="0 0 26 20" aria-hidden="true"><path d="M1 7h13V1l11 9-11 9v-6H1z"/></svg>` : ''}${a.c2 ? cardHTML(a.c2) : ''}<span class="avs">${a.ts.map(avatar).join('')}</span><span class="rs"></span></div>`;
  a.av = new Map([...el.querySelectorAll('.av')].map(x => [G.ps[x.dataset.i], x]));
  if (again) return; const c = el.querySelectorAll('.card'); if (c[0]) enter(c[0], a.deck ? box($('clock')) : a.src === me && from ? from : seatBox(a.src)); if (c[1]) enter(c[1], seatBox(a.ts[0])); from = null;
}
function reply(p, c, kind, verb = '打出') { const r = $('played').querySelector('.rs'); if (!r) return; r.innerHTML = `${cardHTML(c)}<em>${p === me ? '你' : p.n}${verb}${kind && kind !== c.k ? '，当' + kn(kind) : ''}</em>`; enter(r.firstChild, p === me && from ? from : seatBox(p)); from = null; chip(p, verb, 'gold'); }
function chip(p, s, c) { const a = now && now.av.get(p); if (!a) return; now.ch.set(p, [s, c]); let x = a.querySelector('i'); if (!x) a.append(x = document.createElement('i')); x.textContent = s; x.className = ''; void x.offsetWidth; x.className = 'go1 ' + c; }
function pop(p, s, c) { chip(p, s, c); const d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = s; seats[p.i].append(d); setTimeout(() => d.remove(), 1100); }
function hurt(p) { const e = seats[p.i]; e.classList.remove('hurt'); void e.offsetWidth; e.classList.add('hurt'); }
function banner(s) { const b = $('banner'); b.hidden = true; void b.offsetWidth; const t = 1500 * Math.max(.65, pace()); b.style.animationDuration = t + 'ms'; b.textContent = s; b.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, t); }
/* 牌从 r 的位置飞到自己的位置 */
function enter(el, r) { if (calm) return; const b = box(el); if (!b.width) return; el.animate([{transform: `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(.5)`, opacity: .2}, {opacity: 1, offset: .4}, {transform: 'none'}], {duration: 380 * pace(), easing: 'cubic-bezier(.2,.8,.3,1)'}); }
function fly(h, a, b, delay = 0, dx = 0) {
  if (calm || document.querySelectorAll('.fly').length > 10) return; const d = document.createElement('div'); d.className = 'fly'; d.innerHTML = h; document.body.append(d);
  const at = (r, x) => `translate(${r.left + r.width / 2 + x}px,${r.top + r.height / 2}px) translate(-50%,-50%)`;
  d.animate([{transform: at(a, 0) + ' scale(.35)', opacity: 0}, {opacity: 1, offset: .25}, {opacity: 1, offset: .75}, {transform: at(b, dx) + ' scale(.45)', opacity: 0}], {duration: 520 * pace(), delay: delay * pace(), easing: 'ease-in-out', fill: 'both'}).onfinish = () => d.remove();
}
/* 箭头：选目标时画预览，结算时一直留到这一步结束 */
function aims() {
  if (req && sel && sel.targets.length) { const t = req.t === 'play' && !sel.skill && sel.cards[0] ? tone(G.kind(me, sel.cards[0])) : 'gold'; return sel.targets.filter(p => p !== me).map(p => [me, p, t, 'aim']); }
  if (!now || G.over || (req && req.t === 'play')) return []; return now.ts.length > 3 ? [] : /* 人多时只亮框，不画线 */ now.ts.filter(p => p !== now.src).map(p => [now.src, p, now.tone, now.id]);
}
function drawArrows(list, still) {
  const s = $('lines'), R = box($('game')), small = innerWidth <= 820; s.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); const keep = new Set();
  for (const [a, b, t, id] of list) {
    const key = `${id}-${a.i}-${b.i}-${t}`; keep.add(key); if (arrows.has(key) && !still) continue; arrows.get(key)?.remove();
    const cut = (r, k) => ({x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height / 2, w: r.width / 2 * k, h: r.height / 2 * k}), A = cut(seatBox(a), small ? .45 : 1.02), B = cut(seatBox(b), small ? .5 : 1.06), S = box($('arena')); for (const [p, o] of [[a, A], [b, B]]) if (p === me) { o.y = box($('mine')).top - R.top; o.h = 6; o.w = 20; } // 指向自己的箭头停在头像上沿，不压提示文字
   
    const cx = S.left - R.left + S.width / 2, cy = S.top - R.top + S.height * .5, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, qx = mx + (cx - mx) * .28, qy = my + (!small && Math.abs(A.y - B.y) < A.h && Math.abs(A.x - B.x) > A.w * 5 ? A.h * 2.5 : (cy - my) * .34), inn = (o, x, y) => Math.abs(x - o.x) < o.w && Math.abs(y - o.y) < o.h;
    let pt = []; for (let i = 0; i <= 60; i++) { const v = i / 60, u = 1 - v, x = u * u * A.x + 2 * u * v * qx + v * v * B.x, y = u * u * A.y + 2 * u * v * qy + v * v * B.y; if (!inn(A, x, y) && !inn(B, x, y)) pt.push([x, y]); }
    if (pt.length < 3) pt = [[A.x, A.y], [mx, my], [B.x, B.y]];
    const [x, y] = pt[pt.length - 1]; let j = pt.length - 2; while (j > 0 && Math.hypot(pt[j][0] - x, pt[j][1] - y) < 15) j--; const an = Math.atan2(y - pt[j][1], x - pt[j][0]) * 180 / Math.PI, d = 'M' + pt.slice(0, j + 1).map(q => q.map(n => n.toFixed(1)).join(' ')).join('L');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', `ar ${t}${still ? ' still' : ''}`); g.innerHTML = `<path class="u" pathLength="1" d="${d}"/><path class="l" pathLength="1" d="${d}"/><path class="h" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${an.toFixed(1)})" d="M1 0L-19-11l4 11-4 11z"/>`; s.append(g); arrows.set(key, g);
  }
  for (const [k, g] of arrows) if (!keep.has(k)) { arrows.delete(k); g.classList.add('out'); setTimeout(() => g.remove(), 240); }
}
addEventListener('resize', () => { if (G && !$('game').hidden) { render(); drawArrows(aims(), true); } });

/* ---------- 询问玩家 ---------- */
function ask(p, r) {
  if (auto || skipAll) return wait(auto && !skipAll ? 200 * SPEED[opt.speed][1] : 0).then(() => r.ai ? r.ai() : r.none ?? null);
  return new Promise(resolve => { req = {...r, resolve}; sel = {cards: [], targets: [], skill: null}; stale(); if (r.t !== 'play') { SND.fx('ask'); if (base && base.ts.includes(me) && !(now && now.av.has(me))) back(); }
    if (r.t === 'pick' || (r.t === 'cards' && !r.list.every(c => me.hand.includes(c)))) tray(); render(); });
}
function answer(v) { const r = req; if (!r) return; req = null; sel = null; if (r.tray) $('modal').hidden = true, modalClose = null; render(); r.resolve(v); }
function tray() { // 不在手牌里的牌，用弹层挑
  const r = req; r.tray = true; const pickOne = r.t === 'pick', S = new Set(), list = pickOne ? r.eq : r.list;
  const draw = () => { modal(`<h2 style="font-size:24px">${r.title}</h2><div class="cards">${pickOne ? Array.from({length: r.hand}, () => '<button class="card back" data-b aria-label="一张手牌"></button>').join('') : ''}${list.map((c, i) => cardHTML(c, S.has(c) ? 'sel' : '', 'button', `data-i="${i}"`)).join('')}</div>${pickOne ? '' : `<div class="row">${r.opt ? '<button id="tn">不选</button>' : ''}<button class="ok" id="ty" ${S.size >= r.min && S.size <= r.max ? '' : 'disabled'}>确定</button></div>`}`, 'tray', null);
    for (const b of $('sheet').querySelectorAll('.card')) b.onclick = () => { SND.fx('pick'); if (pickOne) { answer('b' in b.dataset ? 'hand' : list[b.dataset.i]); return; } const c = list[b.dataset.i]; if (S.has(c)) S.delete(c); else { if (r.max === 1) S.clear(); if (S.size < r.max) S.add(c); } draw(); };
    if (!pickOne) { $('ty').onclick = () => answer([...S]); if (r.opt) $('tn').onclick = () => answer([]); } };
  draw();
}
/* 当前可选的牌、目标与是否可以确定 */
function state() {
  const o = {cards: [], targets: [], ok: false, title: '', sub: ''}; if (!req) return o; const r = req;
  if (r.t === 'yes') return {...o, title: r.title, ok: true};
  if (r.t === 'cards') return {...o, cards: r.list, title: r.title, ok: sel.cards.length >= r.min && sel.cards.length <= r.max, max: r.max};
  if (r.t === 'option') return {...o, title: r.title};
  if (r.t === 'targets') return {...o, targets: r.list, title: r.title, ok: sel.targets.length >= r.min, tmax: r.max};
  if (r.t !== 'play') return o;
  if (sel.skill) { const s = sel.skill, a = s.act, c = a.cards, t = a.targets, cmin = c ? c.min : 0, tmin = t ? num(t.min, G, me, sel.cards) : 0, tmax = t ? num(t.max, G, me, sel.cards) : 0; o.max = c ? c.max : 0; o.tmax = tmax; o.title = `「${s.n}」`; o.sub = s.d;
    if (c) o.cards = me.hand.filter(x => c.f(G, me, x)); if (t && tmax && sel.cards.length >= cmin) o.targets = G.alive().filter(q => t.f(G, me, q, sel.cards)); o.ok = sel.cards.length >= cmin && sel.targets.length >= tmin && sel.targets.length <= tmax && (!a.valid || a.valid(G, me, sel.cards, sel.targets)); return o; }
  o.cards = me.hand.filter(c => G.usable(me, c)); o.max = 1; const c = sel.cards[0];
  if (sel.peek && !c) return {...o, title: `${kn(sel.peek.k)}现在不能用`, sub: KINDS[sel.peek.k].d};
  if (!c) return {...o, title: '轮到你出牌', sub: o.cards.length ? '选一张亮着的牌，或点金色的技能。' : '没有能用的牌了，可以结束回合。'};
  const k = G.kind(me, c), sp = G.spec(me, c, k); o.title = `【${KINDS[k].n}】`; o.sub = KINDS[k].d; if (sp.auto) o.ok = true; else { o.targets = sp.list; o.tmax = sp.max; o.ok = sel.targets.length >= sp.min && sel.targets.length <= sp.max; } return o;
}
function autoTarget() { const s = state(); if (req && req.t === 'play' && !sel.targets.length && s.targets.length === 1 && s.tmax >= 1) sel.targets = s.targets.slice(); }
function clickCard(c) { if (!req || !sel || req.tray) return; const s = state(); if (sel.cards.includes(c)) sel.cards = sel.cards.filter(x => x !== c); else if (s.cards.includes(c)) { if (s.max === 1) sel.cards = [c]; else if (sel.cards.length < s.max) sel.cards.push(c); else return; } else { if (req.t === 'play' && !sel.skill) { sel = {cards: [], targets: [], skill: null, peek: c}; render(); } return; } sel.peek = null; SND.fx('pick'); if (req.t === 'play' && !(sel.skill && sel.skill.act.valid)) sel.targets = []; autoTarget(); render(); }
function clickSeat(p) { const s = req && sel ? state() : null; if (s && s.targets.includes(p)) { if (sel.targets.includes(p)) sel.targets = sel.targets.filter(x => x !== p); else { if (s.tmax === 1) sel.targets = [p]; else if (sel.targets.length < s.tmax) sel.targets.push(p); } SND.fx('pick'); render(); } else if (G) detail(p); }
function confirm() { const s = state(); if (!req || !s.ok) return; const r = req, pe = cardEl.get(sel.cards[0]); from = pe ? box(pe) : null; if (r.t === 'yes') answer(true); else if (r.t === 'cards') answer(sel.cards); else if (r.t === 'targets') answer(sel.targets); else if (r.t === 'play') answer(sel.skill ? {skill: sel.skill.id, cards: sel.cards, targets: sel.targets} : {card: sel.cards[0], targets: sel.targets}); }
function cancel() { if (!req || req.tray) return; const r = req; if (r.t === 'play') { sel = {cards: [], targets: [], skill: null}; render(); } else if (r.t === 'yes') answer(false); else if (r.t === 'option') { if (r.opt) answer(null); } else if (r.opt) answer([]); }
document.addEventListener('keydown', e => { if (!$('modal').hidden) { if (e.key === 'Escape' && modalClose) modalClose(); return; } if ($('game').hidden) return; if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') confirm(); else if (e.key === 'Escape') cancel(); });

/* ---------- 画面刷新：只改变了的部分，才能有过渡 ---------- */
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
const PH = [['judge', '判定'], ['draw', '摸牌'], ['play', '出牌'], ['drop', '弃牌']];
function pips(el, p) {
  const n = p.max + Math.min(3, p.shield), hp = Math.max(0, p.hp); while (el.children.length < n) el.append(document.createElement('i')); while (el.children.length > n) el.lastChild.remove();
  [...el.children].forEach((x, i) => { x.className = i >= p.max ? 'sh' : i < hp ? '' : 'off'; }); el.className = 'pips' + (n > 6 ? ' many' : '') + (hp === 1 && p.alive ? ' low' : ''); el.dataset.x = p.shield > 3 ? '×' + p.shield : '';
}
/* 头像右上角：红色是会影响行动的状态，全部显示；灰色是技能标记，最多两个，其余点开看 */
function tags(p) {
  if (!p.alive) return ''; const bad = [], mk = [], S = p.m;
  for (const j of p.judge) bad.push(KINDS[j.c.k].n); if (p.stun) bad.push('翻面'); if (p.link) bad.push('连缆'); if (S.needle) bad.push(`弹${SUITS[S.needle.c.s]}`);
  for (const k of p.sk) { const b = k.badge && k.badge(p); if (b) mk.push(`${b[0]} ${b[1]}`); }
  if (S.moon) mk.push(`月 ${S.moon}`); if (S.king?.length) mk.push(`霸王 ${S.king.length}`); if (S.tideCards?.length) mk.push('潮'); if (S.rewind) mk.push('时波'); if (S.scrap) mk.push('塔');
  const more = mk.length > 2 ? mk.length - 1 : 0; return bad.map(x => `<span class="bad">${x}</span>`).join('') + (more ? mk.slice(0, 1) : mk).map(x => `<span>${x}</span>`).join('') + (more ? `<span>+${more}</span>` : '');
}
function render() {
  if (!G) return; const s = state(), play = !!(req && req.t === 'play'), ar = aims(), busy = now && !play && !G.over, hit = new Map(busy && !(sel && sel.targets.length) ? now.ts.map(p => [p, now.tone]) : ar.map(x => [x[1], x[2]]));
  put($('clock'), G.round ? `<span>第 ${G.round} 轮</span><span class="of">牌堆 ${G.deck.length}</span>` : '入夜');
  const ph = $('phase'), at = PH.findIndex(x => x[0] === G.ph); ph.hidden = !G.cur || !!G.over;
  if (!ph.hidden) { ph.classList.toggle('me', G.cur === me); put($('who'), `<div data-t="${G.turnNo}"><span class="fc" style="--f:${FAC[G.cur.h.fac]}">${ART.face(G.cur.h.id)}</span><b>${G.cur === me ? '你' : G.cur.n}的回合</b></div>`); [...$('steps').children].forEach((x, i) => { x.className = i === at ? 'on' : i < at ? 'done' : ''; }); }
  G.ps.forEach((p, i) => { const el = seats[i], role = p.shown || p === me ? p.role : guess[i], can = s.targets.includes(p), on = !!(sel && sel.targets.includes(p)), C = (n, v) => el.classList.toggle(n, !!v);
    C('dead', !p.alive); C('dying', p.alive && p.hp <= 0); C('can', can && !on); C('dim', p.alive && !can && p !== me && s.targets.length); C('src', busy && now.src === p && p.alive); for (const t of ['harm', 'help', 'gold']) C('to-' + t, p.alive && (hit.get(p) || (on ? 'gold' : '')) === t);
    const rl = el.querySelector('.role'); rl.className = 'role ' + (role || '') + (role && !p.shown && p !== me ? ' guess' : ''); put(rl, role ? ROLES[role].c : '？');
    const hc = el.querySelector('.hc'), n = String(p.hand.length); if (hc.textContent !== n) { hc.textContent = n; if (!calm) hc.animate([{transform: 'scale(1.5)'}, {transform: 'none'}], 260); }
    pips(el.querySelector('.pips'), p); put(el.querySelector('.far'), play && p !== me && p.alive ? `距${G.dist(me, p)}` : '');
    put(el.querySelector('.tags'), tags(p)); put(el.querySelector('.eqs'), G.eqs(p).map(c => `<span title="${KINDS[c.k].n}">${ART.icon(c.k)}</span>`).join('')); });
  const cu = $('cursor'), R = box($('game')); cu.firstChild.textContent = G.cur && G.cur !== me ? (at < 0 ? '行动' : PH[at][1]) + '中' : ''; cu.hidden = !(G.cur && G.cur.alive && !G.over); if (!cu.hidden) { const r = seatBox(G.cur), z = seats[G.cur.i]; Object.assign(cu.style, {left: r.left - R.left - 4 + 'px', top: r.top - R.top - 4 + 'px', width: z.offsetWidth + 8 + 'px', height: z.offsetHeight + 8 + 'px'}); }
  drawArrows(ar); $('played').classList.toggle('old', play);
  put($('feed'), feed.slice(-3).map(([t, c]) => `<p class="l-${c || ''}">${t}</p>`).join(''));
  $('mine').className = req ? 'need' : '';
  // 技能与装备
  const sk = $('skills'); sk.innerHTML = ''; if (me.alive) { for (const k of G.actives(me)) { const ok = play && G.skillOk(me, k), b = document.createElement('button'); b.textContent = k.n; b.title = k.d; b.className = (ok ? 'use ' : '') + (sel && sel.skill === k ? 'on' : ''); b.onclick = () => { if (!ok) { detail(me); return; } sel = {cards: [], targets: [], skill: sel.skill === k ? null : k}; SND.fx('pick'); autoTarget(); render(); }; sk.append(b); }
    for (const c of G.eqs(me)) { const e = document.createElement('span'); e.className = 'eqp'; e.innerHTML = ART.icon(c.k) + KINDS[c.k].n; e.title = KINDS[c.k].d; sk.append(e); } }
  hand(s);
  // 提示与按钮
  const bt = $('btns'); bt.innerHTML = ''; const add = (t, f, c = '', d = false) => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.disabled = d; b.onclick = f; bt.append(b); };
  if (!me.alive && !G.over) { $('ask').textContent = `你出局了，身份是${ROLES[me.role].n}。`; if (!skipAll) add('快进到结局', () => { skipAll = true; render(); }, 'ok'); }
  else if (!req) $('ask').textContent = G.over ? '' : G.cur ? (G.cur === me ? '你的回合' : `等待${G.cur.n}${(PH.find(x => x[0] === G.ph) || [, '行动'])[1]}`) : '';
  else { $('ask').innerHTML = `${s.title}${s.sub ? `<small>${s.sub}</small>` : ''}`; if (!req.tray) {
    if (play) { if (sel.skill || sel.cards.length) { add('取消', cancel); add('确定', confirm, 'ok', !s.ok); } else add('结束回合', () => answer({end: true}), s.cards.length || sel.peek ? '' : 'ok'); }
    else if (req.t === 'option') { if (req.opt) add('不发动', () => answer(null)); for (const [v, t] of req.opts) add(t, () => answer(v), 'pickone'); }
    else if (req.t === 'yes') { add('不发动', cancel); add('发动', confirm, 'ok'); } else { if (req.opt) add('不出', cancel); add('确定', confirm, 'ok', !s.ok); } } }
}
/* 手牌：每张牌的元素一直留着，新牌滑入，其余的牌平移让位 */
function hand(s) {
  const h = $('hand'), order = Object.keys(KINDS), list = me.hand.slice().sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || a.h - b.h), old = new Map(); for (const [c, el] of cardEl) old.set(c, el.offsetLeft);
  for (const [c, el] of cardEl) if (!list.includes(c)) { el.remove(); cardEl.delete(c); } h.querySelector('.none')?.remove();
  list.forEach((c, i) => { let el = cardEl.get(c); if (!el) { const t = document.createElement('template'); t.innerHTML = cardHTML(c, '', 'button', `title="${KINDS[c.k].d}"`); el = t.content.firstChild; el.onclick = () => clickCard(c); cardEl.set(c, el); } if (h.children[i] !== el) h.insertBefore(el, h.children[i] || null); el.classList.toggle('sel', !!(sel && sel.cards.includes(c))); el.classList.toggle('no', !!(req && !req.tray && !s.cards.includes(c))); });
  if (!calm) for (const [c, el] of cardEl) { const x = old.get(c), y = el.offsetLeft; if (x === undefined) el.animate([{transform: 'translateY(-46px) scale(.8)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 320, easing: 'ease-out'}); else if (x !== y) el.animate([{transform: `translateX(${x - y}px)`}, {transform: 'none'}], {duration: 240, easing: 'ease-out'}); }
  if (!list.length) h.innerHTML = `<span class="none">${me.alive ? '没有手牌' : '你已出局，可以继续旁观，或直接看结局。'}</span>`;
}
function result() {
  const w = G.won(me); if (req) { req = null; } rec.n = (rec.n || 0) + 1; rec.w = (rec.w || 0) + (w ? 1 : 0); store.set('rec', rec); SND.fx(w ? 'win' : 'fail'); if (G.over.side === 'keeper') sky(1);
  modal(`<h2>${w ? '你赢了' : '你输了'}</h2><p>${G.over.why}。</p><div class="res">${G.ps.map(p => `<div class="${G.won(p) ? 'w' : ''} ${p.alive ? '' : 'x'}"><span class="role ${p.role}">${ROLES[p.role].c}</span><b>${p.n}${p === me ? '（你）' : ''}</b><span>${ROLES[p.role].n}</span><span>${p.alive ? '存活' : '出局'}</span><span>伤害 ${p.dealt}，击倒 ${p.kills}</span></div>`).join('')}</div><div class="row"><button id="r1">回首页</button><button id="r2">换角色</button><button class="ok" id="r3">再来一局</button></div>`, '', null);
  const h = me.h.id; $('r1').onclick = () => { G = null; close(); home(); }; $('r2').onclick = () => { G = null; close(); sky(0); pick(); }; $('r3').onclick = () => { G = null; close(); sky(0); start(h); };
}
home();
})();

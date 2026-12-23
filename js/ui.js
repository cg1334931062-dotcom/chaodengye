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
const heroCard = (h, own) => `<div class="hcard${h.skills.reduce((n, s) => n + s.d.length + 12, 0) > 225 ? ' dense' : ''}" style="--f:${FAC[h.fac]}">${ART.portrait(h.id)}${faceHTML(h)}<div class="txt">${h.skills.map(s => `<div class="sk${own && !own.includes(s) ? ' lost' : ''}"><b>${s.n}</b><p>${s.d}</p></div>`).join('')}<q>${h.line}</q><hr><footer><span>潮灯夜 · 原创 DIY</span><span>cdy-${h.no}</span></footer></div></div>`;
const show = id => { for (const s of ['home', 'pick', 'game']) $(s).hidden = s !== id; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 首页与选角色 ---------- */
$('scene').innerHTML = ART.scene();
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
function info() { const h = HEROES[opt.hero]; $('heroInfo').innerHTML = heroCard(h) + '<button class="go">就选这位</button>'; $('heroInfo').scrollTop = 0; $('heroInfo').lastChild.onclick = () => start(opt.hero); store.set('opt', opt); }
$('btnPick').onclick = () => { SND.init(); pick(); }; $('btnBack').onclick = home;
$('btnRand').onclick = () => { opt.hero = HERO_IDS[Math.random() * HERO_IDS.length | 0]; pick(); };
$('btnRules').onclick = rules; $('btnHelp').onclick = rules; $('btnCards').onclick = cards;

/* ---------- 弹层 ---------- */
let modalClose = null;
function modal(html, cls = '', onClose) { $('sheet').innerHTML = html; $('sheet').parentNode.className = 'sheet ' + cls; $('sheet').parentNode.scrollTop = 0; $('modal').hidden = false; modalClose = onClose === undefined ? close : onClose; const x = $('sheet').querySelector('[data-x]'); if (x) x.onclick = close; }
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
  <h3>操作</h3><p>点牌，再点目标，然后按确定。点角色头像看完整角色牌。点头像左上角的圆标，可以记下你猜的身份。键盘回车是确定，Esc 是取消。</p>${X}`); }
function cards() { const g = (t, n) => `<h3>${n}</h3><div class="klist">${Object.entries(KINDS).filter(([, v]) => v.type === t).map(([k, v]) => `<div>${ART.icon(k)}<p><b>${v.n}</b><br>${v.d}</p></div>`).join('')}</div>`; modal(`<h2>牌面一览</h2>${g('b', '基本牌')}${g('t', '锦囊牌')}${g('d', '延时锦囊牌')}${g('e', '装备牌')}${X}`); }
function detail(p) {
  const e = G.eqs(p).map(c => `<p><b>${KINDS[c.k].n}</b>：${KINDS[c.k].d}</p>`).join('');
  const st = []; if (p.judge.length) st.push('判定区有' + p.judge.map(j => `【${KINDS[j.c.k].n}】`).join('')); if (p.link) st.push('横置'); if (p.stun) st.push('已翻面，跳过下个回合'); if (p.m.needle) st.push(`有一张${SUITS[p.m.needle.c.s]}花色的“弹”`); if (p.m.moon) st.push(`${p.m.moon} 枚“月”`); if (p.m.scrap) st.push('有“塔”'); if (p.m.tideCards?.length) st.push('有“潮”'); if (p.m.king?.length) st.push(`${p.m.king.length} 张“霸王”`); if (p.m.joy) st.push('“忘忧”：' + p.m.joy.map(c => G.cn(c)).join('、')); if (p.t.only) st.push('本回合只能对' + p.t.only.map(t => t.n).join('、') + '用牌'); const ban = Object.keys(p.ban).filter(s => p.ban[s]).map(s => CD.SLOTS[s]); if (ban.length) st.push('没有' + ban.join('、') + '栏');
  const stash = p.sk.map(s => s.stash && s.stash(p)).filter(x => x && x[1]?.length && (x[2] || p === me));
  modal(`<div class="detail">${heroCard(p.h, p.sk)}<div><h2>${p.n}</h2><p>体力 ${Math.max(0, p.hp)}/${p.max}，护盾 ${p.shield}，手牌 ${p.hand.length} 张。${p.sex === 'f' ? '女' : '男'}性。${p !== me && p.alive && me.alive ? `与你距离 ${G.dist(me, p)}，攻击范围 ${G.range(p)}。` : `攻击范围 ${G.range(p)}。`}</p>${e ? '<h3>装备</h3>' + e : ''}${st.length ? `<h3>状态</h3><p>${st.join('；')}</p>` : ''}${stash.map(x => `<h3>${x[0]}</h3><div class="tray"><div class="cards">${x[1].map(c => cardHTML(c)).join('')}</div></div>`).join('')}${X}</div></div>`, 'wide'); }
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
  show('game'); setBtns(); $('played').innerHTML = ''; $('lines').innerHTML = '';
  $('seats').innerHTML = ''; $('me').innerHTML = ''; seats = g.ps.map((p, i) => { const el = document.createElement('div'); el.className = 'seat'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', p.n);
    el.innerHTML = `<div class="por">${ART.portrait(p.h.id)}</div><button class="role" aria-label="身份标记"></button><div class="tags"></div><div class="eqs"></div><div class="nm"></div>`;
    if (i) { const [x, y] = POS[n - 1][i - 1]; el.style.left = x + '%'; el.style.top = y + '%'; if (x > 70) el.classList.add('r'); $('seats').append(el); } else $('me').append(el);
    el.onclick = () => clickSeat(p); el.onkeydown = e => { if (e.target === el && (e.key === ' ')) { e.preventDefault(); clickSeat(p); } };
    el.querySelector('.role').onclick = e => { e.stopPropagation(); if (p.shown || p === me) { modal(`<h2>${ROLES[p.role].n}</h2><p>${ROLES[p.role].goal}。</p>${X}`); return; } const o = ['', 'snuff', 'guard', 'loner']; guess[i] = o[(o.indexOf(guess[i] || '') + 1) % 4]; render(); };
    return el; });
  render(); const R = ROLES[me.role]; const k = g.ps.find(p => p.role === 'keeper');
  modal(`<h2>你是${R.n}</h2><p style="font-size:17px">${R.goal}。</p><p style="margin-top:8px">${me === k ? '你的身份公开，由你先行动。' : `掌灯人是${k.n}，其他人的身份你不知道，他们也不知道你的。`}</p><div class="row"><button class="ok" id="goo">入夜</button></div>`, '', null);
  $('goo').onclick = () => { close(); SND.init(); g.run().catch(e => { console.error(e); if (g === G) modal(`<h2>对局出错了</h2><p>${String(e.message).replace(/[<&]/g, '')}</p><div class="row"><button class="ok" id="eh">回首页</button></div>`, '', null), $('eh').onclick = quit; }); };
  $('goo').focus();
}
function sky(f) { const r = document.documentElement.style; r.setProperty('--m', f); r.setProperty('--d', Math.max(0, (f - .55) / .45).toFixed(3)); }

/* ---------- 事件动画 ---------- */
const T = {use: 720, skill: 850, dmg: 520, heal: 420, shield: 380, flip: 950, contest: 1500, show: 800, die: 1300, turn: 420, round: 900, draw: 160, discard: 260, equip: 200, miss: 260, block: 450, move: 260, dying: 500};
const SF = {use: 'card', skill: 'skill', heal: 'heal', shield: 'block', flip: 'flip', die: 'die', turn: null, round: 'round', draw: 'draw', discard: 'card', miss: 'miss', block: 'block', contest: 'flip', move: 'draw'};
async function onEv(e) {
  if (e.t === 'over') { render(); await wait(700); if (G) result(); return; }
  if (skipAll) return; const g = G;
  if (e.t === 'round') sky(Math.min(.55, g.round / 24));
  if (e.t === 'dmg') { SND.fx(e.lose ? 'lose' : 'hit'); pop(e.p, '-' + e.n, 'd'); shake(e.p); if (e.src && e.src !== e.p) line(e.src, [e.p]); } else if (e.t === 'turn' && e.p === me) SND.fx('turn'); else SND.fx(SF[e.t]);
  if (e.t === 'heal') pop(e.p, '+' + e.n, 'h'); if (e.t === 'shield') pop(e.p, '护盾', 's'); if (e.t === 'block') pop(e.p, '挡下', 's'); if (e.t === 'miss') pop(e.p, '闪开', 's');
  if (e.t === 'use') { stage(cardHTML(e.c) + `<div class="cap">${e.p.n}${e.resp ? '打出' : ''}${e.kind !== e.c.k ? '，当作' + KINDS[e.kind].n : ''}</div>`); if (e.ts.length && !e.resp) line(e.p, e.ts.filter(t => t !== e.p)); }
  else if (e.t === 'skill') { stage(`<div class="cap">${e.p.n}「${e.n}」</div>`); line(e.p, e.ts.filter(t => t !== e.p)); }
  else if (e.t === 'flip') stage(cardHTML(e.c) + `<div class="cap">${e.p.n}判定「${e.why}」</div>`);
  else if (e.t === 'show') stage(cardHTML(e.c) + `<div class="cap">${e.p.n}亮出</div>`);
  else if (e.t === 'contest') stage(cardHTML(e.a) + `<div class="cap">${e.p.n} ${e.r > 0 ? '胜' : e.r < 0 ? '负' : '平'} ${e.q.n}</div>` + cardHTML(e.b));
  else if (e.t === 'turn') stage('');
  render(); const ms = (T[e.t] || 0) * SPEED[opt.speed][1]; if (ms) await wait(ms);
}
const stage = h => $('played').innerHTML = h;
function pop(p, s, c) { const d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = s; seats[p.i].append(d); setTimeout(() => d.remove(), 1000); }
function shake(p) { const e = seats[p.i]; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
function line(a, ts) { const s = $('lines'), R = s.getBoundingClientRect(), c = p => { const r = seats[p.i].getBoundingClientRect(); return [r.left + r.width / 2 - R.left, Math.min(R.height - 4, r.top + r.height / 2 - R.top)]; }; const [x, y] = c(a); s.innerHTML = ts.map(t => { const [u, v] = c(t); return `<path d="M${x} ${y}Q${(x + u) / 2} ${(y + v) / 2 + 40} ${u} ${v}"/>`; }).join(''); clearTimeout(line.t); line.t = setTimeout(() => s.innerHTML = '', 760); }

/* ---------- 询问玩家 ---------- */
function ask(p, r) {
  if (auto || skipAll) return wait(auto && !skipAll ? 200 * SPEED[opt.speed][1] : 0).then(() => r.ai ? r.ai() : r.none ?? null);
  return new Promise(resolve => { req = {...r, resolve}; sel = {cards: [], targets: [], skill: null}; if (r.t !== 'play') SND.fx('ask');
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
  if (!c) return {...o, title: '轮到你了', sub: o.cards.length ? '选一张牌，或点金色的技能。' : '没有能用的牌了，可以结束回合。'};
  const k = G.kind(me, c), sp = G.spec(me, c, k); o.title = `【${KINDS[k].n}】`; o.sub = KINDS[k].d; if (sp.auto) o.ok = true; else { o.targets = sp.list; o.tmax = sp.max; o.ok = sel.targets.length >= sp.min && sel.targets.length <= sp.max; } return o;
}
function autoTarget() { const s = state(); if (req && req.t === 'play' && !sel.targets.length && s.targets.length === 1 && s.tmax >= 1) sel.targets = s.targets.slice(); }
function clickCard(c) { if (!req || !sel || req.tray) return; const s = state(); if (sel.cards.includes(c)) sel.cards = sel.cards.filter(x => x !== c); else if (s.cards.includes(c)) { if (s.max === 1) sel.cards = [c]; else if (sel.cards.length < s.max) sel.cards.push(c); else return; } else return; SND.fx('pick'); if (req.t === 'play' && !(sel.skill && sel.skill.act.valid)) sel.targets = []; autoTarget(); render(); }
function clickSeat(p) { const s = req && sel ? state() : null; if (s && s.targets.includes(p)) { if (sel.targets.includes(p)) sel.targets = sel.targets.filter(x => x !== p); else { if (s.tmax === 1) sel.targets = [p]; else if (sel.targets.length < s.tmax) sel.targets.push(p); } SND.fx('pick'); render(); } else if (G) detail(p); }
function confirm() { const s = state(); if (!req || !s.ok) return; const r = req; if (r.t === 'yes') answer(true); else if (r.t === 'cards') answer(sel.cards); else if (r.t === 'targets') answer(sel.targets); else if (r.t === 'play') answer(sel.skill ? {skill: sel.skill.id, cards: sel.cards, targets: sel.targets} : {card: sel.cards[0], targets: sel.targets}); }
function cancel() { if (!req || req.tray) return; const r = req; if (r.t === 'play') { sel = {cards: [], targets: [], skill: null}; render(); } else if (r.t === 'yes') answer(false); else if (r.t === 'option') { if (r.opt) answer(null); } else if (r.opt) answer([]); }
document.addEventListener('keydown', e => { if (!$('modal').hidden) { if (e.key === 'Escape' && modalClose) modalClose(); return; } if ($('game').hidden) return; if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') confirm(); else if (e.key === 'Escape') cancel(); });

/* ---------- 画面刷新 ---------- */
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
function render() {
  if (!G) return; const s = state(), act = !!(req && req.t === 'play');
  put($('clock'), G.round ? `<span>第 ${G.round} 轮</span><span class="of">牌堆 ${G.deck.length}</span>` : '入夜');
  G.ps.forEach((p, i) => { const el = seats[i], role = p.shown || p === me ? p.role : guess[i], can = s.targets.includes(p), on = !!(sel && sel.targets.includes(p));
    el.className = `seat${el.classList.contains('r') ? ' r' : ''}${el.classList.contains('shake') ? ' shake' : ''}${G.cur === p && p.alive ? ' cur' : ''}${p.alive ? '' : ' dead'}${can ? ' can' : ''}${on ? ' sel' : ''}${s.targets.length && !can && p.alive && p !== me ? ' dim' : ''}`;
    const rl = el.querySelector('.role'); rl.className = 'role ' + (role || '') + (role && !p.shown && p !== me ? ' guess' : ''); put(rl, role ? ROLES[role].c : '？');
    const hp = Math.max(0, p.hp); put(el.querySelector('.nm'), `<span class="hc" title="手牌">${p.hand.length}</span><b><i style="background:${FAC[p.h.fac]}">${p.h.fac}</i>${p.n}</b><div class="pips${p.max + Math.min(3, p.shield) > 6 ? ' many' : ''}">${Array.from({length: p.max}, (_, j) => `<i class="${j < hp ? '' : 'off'}"></i>`).join('')}${p.shield > 3 ? `<i class="sh"></i>×${p.shield}` : '<i class="sh"></i>'.repeat(p.shield)}</div>`);
    const tg = []; if (p.alive) { if (act && p !== me) tg.push(`<span>距 ${G.dist(me, p)}</span>`); for (const j of p.judge) tg.push(`<span class="bad">${KINDS[j.c.k].n}</span>`); if (p.link) tg.push('<span class="bad">连缆</span>'); if (p.stun) tg.push('<span class="bad">翻面</span>'); if (p.m.needle) tg.push(`<span class="bad">弹·${SUITS[p.m.needle.c.s]}</span>`); if (p.m.moon) tg.push(`<span>月 ${p.m.moon}</span>`); if (p.m.scrap) tg.push('<span>塔</span>'); if (p.m.tideCards?.length) tg.push('<span>潮</span>'); if (p.m.rewind) tg.push('<span>时波</span>'); if (p.m.king?.length) tg.push(`<span>霸王 ${p.m.king.length}</span>`); for (const k of p.sk) { const b = k.badge && k.badge(p); if (b) tg.push(`<span>${b[0]} ${b[1]}</span>`); } }
    put(el.querySelector('.tags'), tg.join('')); put(el.querySelector('.eqs'), G.eqs(p).map(c => `<span title="${KINDS[c.k].n}">${ART.icon(c.k)}</span>`).join('')); });
  put($('feed'), feed.map(([t, c]) => `<p class="l-${c || ''}">${t}</p>`).join(''));
  // 技能与装备
  const sk = $('skills'); sk.innerHTML = ''; if (me.alive) { for (const k of G.actives(me)) { const ok = act && G.skillOk(me, k), b = document.createElement('button'); b.textContent = k.n; b.title = k.d; b.className = (ok ? 'use ' : '') + (sel && sel.skill === k ? 'on' : ''); b.onclick = () => { if (!ok) { detail(me); return; } sel = {cards: [], targets: [], skill: sel.skill === k ? null : k}; SND.fx('pick'); autoTarget(); render(); }; sk.append(b); }
    for (const c of G.eqs(me)) { const e = document.createElement('span'); e.className = 'eqp'; e.innerHTML = ART.icon(c.k) + KINDS[c.k].n; e.title = KINDS[c.k].d; sk.append(e); } }
  // 手牌
  const h = $('hand'), sx = h.scrollLeft; h.innerHTML = ''; const order = Object.keys(KINDS); for (const c of me.hand.slice().sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || a.h - b.h)) { const t = document.createElement('template'); t.innerHTML = cardHTML(c, `${sel && sel.cards.includes(c) ? 'sel' : ''} ${req && !req.tray && !s.cards.includes(c) ? 'no' : ''}`, 'button', `title="${KINDS[c.k].d}"`); const el = t.content.firstChild; el.onclick = () => clickCard(c); h.append(el); }
  if (!me.hand.length) h.innerHTML = `<span class="none">${me.alive ? '没有手牌' : '你已出局，可以继续旁观，或直接看结局。'}</span>`; h.scrollLeft = sx;
  // 提示与按钮
  const bt = $('btns'); bt.innerHTML = ''; const add = (t, f, c = '', d = false) => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.disabled = d; b.onclick = f; bt.append(b); };
  if (!me.alive && !G.over) { $('ask').textContent = `你出局了，身份是${ROLES[me.role].n}。`; if (!skipAll) add('快进到结局', () => { skipAll = true; render(); }, 'ok'); }
  else if (!req) $('ask').textContent = G.over ? '' : G.cur ? (G.cur === me ? '你的回合' : `${G.cur.n}在行动`) : '';
  else { $('ask').innerHTML = `${s.title}${s.sub ? `<small>${s.sub}</small>` : ''}`; if (!req.tray) {
    if (act) { if (sel.skill || sel.cards.length) { add('取消', cancel); add('确定', confirm, 'ok', !s.ok); } else add('结束回合', () => answer({end: true}), s.cards.length ? '' : 'ok'); }
    else if (req.t === 'option') { if (req.opt) add('不发动', () => answer(null)); for (const [v, t] of req.opts) add(t, () => answer(v), 'ok'); }
    else if (req.t === 'yes') { add('不发动', cancel); add('发动', confirm, 'ok'); } else { if (req.opt) add('不出', cancel); add('确定', confirm, 'ok', !s.ok); } } }
}
function result() {
  const w = G.won(me); if (req) { req = null; } rec.n = (rec.n || 0) + 1; rec.w = (rec.w || 0) + (w ? 1 : 0); store.set('rec', rec); SND.fx(w ? 'win' : 'fail'); if (G.over.side === 'keeper') sky(1);
  modal(`<h2>${w ? '你赢了' : '你输了'}</h2><p>${G.over.why}。</p><div class="res">${G.ps.map(p => `<div class="${G.won(p) ? 'w' : ''} ${p.alive ? '' : 'x'}"><span class="role ${p.role}">${ROLES[p.role].c}</span><b>${p.n}${p === me ? '（你）' : ''}</b><span>${ROLES[p.role].n}</span><span>${p.alive ? '存活' : '出局'}</span><span>伤害 ${p.dealt}，击倒 ${p.kills}</span></div>`).join('')}</div><div class="row"><button id="r1">回首页</button><button id="r2">换角色</button><button class="ok" id="r3">再来一局</button></div>`, '', null);
  const h = me.h.id; $('r1').onclick = () => { G = null; close(); home(); }; $('r2').onclick = () => { G = null; close(); sky(0); pick(); }; $('r3').onclick = () => { G = null; close(); sky(0); start(h); };
}
home();
})();

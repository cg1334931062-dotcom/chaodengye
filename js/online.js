/* 联机：建房、进房、等人，把服务器发来的对局接到界面上。规则在服务器上跑（server/room.js），这里只还原和显示。
   只有服务器发的网页带 data-ws 时才启用；GitHub Pages 上没有这个标记，联机入口不出现 */
(function () {
'use strict';
const CD = window.CD, U = CD.UI, {$, ic, mark, store} = U, url = document.body.dataset.ws; if (!url) return;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), keep = {get() { try { return JSON.parse(sessionStorage.getItem('cdy-room')); } catch { return null; } }, set(v) { store.set('room', v); try { if (v) sessionStorage.setItem('cdy-room', JSON.stringify(v)); else sessionStorage.removeItem('cdy-room'); } catch { /* 无痕模式 */ } }};
let ws = null, room = null, seat = 0, names = [], chain = Promise.resolve(), queued = 0, asking = 0, gone = new Set(), until = 0, span = 0, tick = 0, tries = 0, first = null, heard = 0, epoch = 0, ended = false, form = null;
const say = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

/* ---------- 连接：断了自己重连 ---------- */
function connect(hello) {
  first = hello; if (ws) { ws.onclose = null; ws.close(); } const w = ws = new WebSocket(new URL(url, location.href).href.replace(/^http/, 'ws'));
  heard = Date.now(); w.onopen = () => say(first); w.onmessage = e => { if (w !== ws) return; heard = Date.now(); got(JSON.parse(e.data)); }; w.onclose = () => { if (w !== ws) return; ws = null; lost(); };
}
function lost() {
  const k = keep.get(); if (!k || !(room || first.k === 'back')) { fail('连不上服务器，检查一下网络再试'); return; }
  note(room ? '连接断了，正在重连……' : '正在回到房间……'); const n = ++epoch; if (++tries > 40) { out('一直连不上，已离开房间'); return; } setTimeout(() => { if (n === epoch && !ws) connect({k: 'back', ...k}); }, Math.min(8000, 700 * 1.5 ** tries));
}
/* 网络悄悄断掉时浏览器不一定知道：每 5 秒问一声，15 秒没动静就当断了 */
setInterval(() => { if (!ws) return; if (Date.now() - heard > 15000) { const w = ws; ws = null; w.onclose = null; w.close(); lost(); } else say({k: 'hi'}); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && (room || first?.k === 'back') && keep.get() && !ws) { tries = 0; epoch++; connect({k: 'back', ...keep.get()}); } });
const note = s => { const b = $('netbar'); b.hidden = !s; b.textContent = s || ''; };
/* 离开房间，回到首页或联机页 */
function out(why, home) { const w = ws; ws = null; if (w) { w.onclose = null; w.close(); } epoch++; keep.set(null); room = null; names = []; chain = Promise.resolve(); queued = 0; asking = 0; clearInterval(tick); note(''); U.drop(); U.net = null; if (home) U.home(); else { lobby(); if (why) fail(why); } }
const fail = s => { const e = $('lobErr'); if (e) e.textContent = s; busy(false); }, busy = on => { for (const b of $('lob').querySelectorAll('.join button')) b.disabled = on; };

/* ---------- 收消息：有动画的排队播，不能等的马上办 ---------- */
const later = f => { const n = epoch; queued++; U.rush = queued > 5; chain = chain.then(() => n === epoch ? f() : null).catch(e => console.error(e)).then(() => { queued--; U.rush = queued > 5; }); };
const now = {
  hi() {},
  in(d) { keep.set({code: d.code, token: d.token}); tries = 0; epoch++; chain = Promise.resolve(); queued = 0; asking = 0; gone.clear(); note(''); U.net = API; if (location.hash) history.replaceState(null, '', location.pathname); },
  room(d) { const was = room; room = d; if (!was || !$('lobby').hidden || (d.state === 'lobby' && !U.G && $('home').hidden)) lobby(); },
  err(d) { if (d.back) out($('lobby').hidden && !room ? '' : d.why, $('lobby').hidden && !room); else fail(d.why); },
  kick(d) { out(d.why); },
  who(d) { names = d.names; if (U.G) U.render(); },
  auto(d) { U.auto = d.on; if (d.on && d.late) note2('你有两次没来得及选，先由电脑代打。点“托管中”就能接回来'); },
  pend(d) { API.pend = d.on; if (U.G) U.render(); },
  done(d) { gone.add(d.id); if (asking === d.id) { asking = 0; until = 0; if (U.req) U.answer(null); } }
};
const inTurn = {
  draft(d) { ended = false; U.drop(); clock(d.left); if (d.opts && !d.mine) { U.draft(d); return; }
    U.modal(U.say(d.mine ? 'keeper' : d.role, d.mine ? `你选了${CD.HEROES[d.mine].n}` : `你是${CD.ROLES[d.role].n}，${d.no} 号位`, `<p>${d.mine ? '等其他人选好就开局。' : '掌灯人正在选角色。选完亮出，就轮到你选。'}</p>`, ''), '', null); },
  play(d) { ended = false; clearInterval(tick); U.drop(); seat = d.seat; names = d.names; const G = CD.board(d.heroes); CD.patch(G, d.v); U.table(G, seat); U.log(d.logs); U.render(); if (G.round) return; const p = G.ps[seat]; $('banner').hidden = true; note2(`你是${CD.ROLES[p.role].n}，用${(p.veil || p).n}`); },
  async ev(d) { const G = U.G; if (!G) return; CD.patch(G, d.v); if (d.l) U.log(d.l); if (!d.e) { U.render(); return; } if (d.e.t === 'over') { ended = true; until = 0; } await U.onEv(CD.unpack(d.e, G)); },
  book(d) { if (U.G) U.G.logs = d.l; }, // 打完后补发的完整记录，带电脑的决策依据
  ask(d) { const G = U.G; if (!G || gone.has(d.id)) return; asking = d.id; until = performance.now() + d.left; span = d.left; const r = CD.unpack(d.r, G); if (d.poll) r.poll = {}; r.left = d.id;
    U.ask(G.ps[seat], r).then(v => { if (asking !== d.id || gone.has(d.id)) return; asking = 0; until = 0; say({k: 'ans', id: d.id, a: CD.packAnswer(r, v), mute: !!r.poll?.mute}); if (U.G) U.render(); }); }
};
function got(d) { if (Object.hasOwn(now, d.k)) now[d.k](d); else if (Object.hasOwn(inTurn, d.k)) later(() => inTurn[d.k](d)); }
let noteT = 0; const note2 = s => { note(s); clearTimeout(noteT); noteT = setTimeout(() => note(''), 4500); };
/* 选角色页右上角的倒计时 */
function clock(ms) { clearInterval(tick); const end = performance.now() + ms, f = () => { const s = Math.max(0, Math.ceil((end - performance.now()) / 1000)); if (!$('pick').hidden) $('setup').textContent = `还剩 ${s} 秒`; }; tick = setInterval(f, 500); setTimeout(f); }

/* ---------- 给 ui.js 用的 ---------- */
const API = {
  pend: false, pick(id) { say({k: 'pick', id}); }, auto(on) { say({k: 'auto', on}); }, leave() { say({k: 'leave'}); out('', true); }, again() { U.drop(); lobby(); }, name: i => names[i] ? esc(names[i].name) : '',
  /* 每次刷新画面后补上联机才有的东西：座位上的玩家名字、自己的倒计时条 */
  draw() {
    const G = U.G, t = $('tick'), left = until - performance.now(); if (!G) return;
    G.ps.forEach((p, i) => { const el = document.querySelector(`.seat[data-p="${i}"]`); let x = el.querySelector('.man'); if (!x) { x = document.createElement('div'); x.className = 'man'; el.append(x); } const m = names[i], s = i === seat ? '' : m ? m.name : '电脑', c = 'man' + (m ? m.on ? m.auto ? ' auto' : '' : ' off' : ' bot'); if (x.textContent !== s) x.textContent = s; x.className = c; x.title = m ? m.on ? m.auto ? '托管中' : '' : '掉线了，电脑接着打' : ''; });
    if (!U.req || left <= 0) { t.hidden = true; t.dataset.id = ''; return; } if (t.dataset.id === String(asking)) return; t.dataset.id = asking; t.hidden = false; t.innerHTML = `<i style="animation-duration:${span}ms;animation-delay:${left - span}ms"></i>`;
  }
};

/* ---------- 联机页：没进房间时建房或加入，进了房间就等人 ---------- */
function lobby() { U.show('lobby'); if (room) inside(); else outside(); }
function outside() {
  const nick = store.get('nick', ''), code = form?.code || ''; form = null; $('lobT').textContent = '和朋友联机';
  $('lob').innerHTML = `<label class="nick"><span>你的名字</span><input id="nick" maxlength="8" value="${esc(nick)}" placeholder="最多 8 个字" autocomplete="nickname"></label>
    <div class="join"><form id="fJoin"><h3>加入房间</h3><p>输入朋友发来的六位号码</p><input id="code" inputmode="numeric" maxlength="6" value="${esc(code)}" placeholder="房间号" aria-label="房间号" autocomplete="off"><button class="go">加入</button></form>
    <form id="fMake"><h3>创建房间</h3><p>一个人也能开，空位由电脑补齐</p><div class="seg" id="mkN"><button type="button" data-v="8" class="on">八人局</button><button type="button" data-v="5">五人局</button></div><div class="seg" id="mkH"><button type="button" data-v="" class="on">普通电脑</button><button type="button" data-v="1">困难电脑</button></div><button class="go">创建</button></form></div><p id="lobErr" role="alert"></p>`;
  let n = 8, hard = false; for (const [id, f] of [['mkN', v => { n = +v; }], ['mkH', v => { hard = !!v; }]]) for (const b of $(id).children) b.onclick = () => { f(b.dataset.v); for (const x of $(id).children) x.className = x === b ? 'on' : ''; };
  const go = o => { U.SND.init(); const name = $('nick').value.trim(); store.set('nick', name); $('lobErr').textContent = ''; busy(true); connect({...o, name}); };
  $('fJoin').onsubmit = e => { e.preventDefault(); const c = $('code').value.replace(/\D/g, ''); if (c.length !== 6) { fail('房间号是六位数字'); return; } go({k: 'join', code: c}); }; $('fMake').onsubmit = e => { e.preventDefault(); go({k: 'create', size: n, hard}); };
  $(nick ? 'code' : 'nick').focus({preventScroll: true});
}
function inside() {
  const {code, size, hard, men, me, state} = room, host = men[me]?.host, link = `${location.origin}${location.pathname}#${code}`, n = size - men.length; $('lobT').textContent = (size === 8 ? '八人局' : '五人局') + (hard ? '，困难电脑' : '');
  $('lob').innerHTML = `<div class="rm"><div class="code"><span>房间号</span><b>${code}</b><button id="cp" class="alt">复制邀请链接</button></div>
    <ul class="men">${Array.from({length: size}, (_, i) => { const m = men[i]; return m ? `<li class="${i === me ? 'me' : ''}${m.on ? '' : ' off'}">${ic('ppl')}<b>${esc(m.name)}</b><em>${i === me ? '你' : ''}${m.host ? (i === me ? '，房主' : '房主') : ''}${m.on ? '' : '掉线了'}</em></li>` : `<li class="bot">${ic('dice')}<b>空位</b><em>电脑补上</em></li>`; }).join('')}</ul>
    ${host ? `<div class="seg" id="rmN">${[8, 5].map(v => `<button data-v="${v}" class="${v === size ? 'on' : ''}" ${v < men.length ? 'disabled' : ''}>${v === 8 ? '八人局' : '五人局'}</button>`).join('')}</div><div class="seg" id="rmH">${[false, true].map(v => `<button data-v="${v ? 1 : ''}" class="${v === hard ? 'on' : ''}">${v ? '困难电脑' : '普通电脑'}</button>`).join('')}</div>` : ''}
    ${state !== 'lobby' ? '<p class="tip">上一局还在收尾，马上就好。</p>' : host ? `<button class="go" id="rmGo">开始</button><p class="tip">${n ? `现在开始，${n} 个空位由电脑补上。` : '人齐了。'}身份和座位随机。</p>` : '<p class="tip">等房主开始。</p>'}</div>`;
  $('cp').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(`来玩《潮灯夜》，房间号 ${code}：${link}`); } catch { ok = false; } if (ok) { $('cp').textContent = '已复制'; } else prompt2(link); };
  if (host) { for (const b of $('rmN').children) b.onclick = () => say({k: 'size', n: +b.dataset.v}); for (const b of $('rmH').children) b.onclick = () => say({k: 'hard', on: !!b.dataset.v}); if ($('rmGo')) $('rmGo').onclick = () => say({k: 'start'}); }
}
const prompt2 = s => { $('cp').outerHTML = `<input class="lnk" readonly value="${esc(s)}" aria-label="邀请链接">`; document.querySelector('.lnk').select(); };
$('btnLob').onclick = () => { if (room) API.leave(); else U.home(); };
$('btnNet').hidden = false; $('btnNet').insertAdjacentHTML('afterbegin', ic('ppl')); $('btnNet').onclick = () => { const k = store.get('room', null); lobby(); if (k) offer(k); };
/* 上次的房间可能还开着：给一个回去的按钮 */
const offer = k => { $('lob').insertAdjacentHTML('afterbegin', `<button class="alt re" id="reb">回到刚才的房间 ${esc(k.code)}</button>`); $('reb').onclick = () => connect({k: 'back', code: k.code, token: k.token}); };
const had = keep.get(), inv = location.hash.match(/^#(\d{6})$/); if (had && !(inv && inv[1] !== had.code)) { note('正在回到房间……'); connect({k: 'back', ...had}); } else if (inv) { form = {code: inv[1]}; lobby(); }
})();

/* 一个房间：等人、选角色、打一局、回到等人。规则全在这里跑（js/engine.js），每名玩家只收到自己能看的（js/net.js）。
   不碰网络：conn 是任何带 send(对象) 的东西，index.js 接 WebSocket，测试里接假的 */
require('../js/engine.js'); require('../js/heroes.js'); require('../js/think.js'); require('../js/why.js'); const CD = require('../js/net.js'), {randomInt, randomBytes} = require('crypto');
CD.THINK.ms = 500; // 困难档每步最多想多久。几个房间共用一个线程，想的时候会不断让出来
const GRACE = 1500, AWAY = 10000, EMPTY = 5 * 60000; // 网络来回的宽限；掉线多久后由电脑接手；没人在线多久后关房间
const rand = () => randomInt(2 ** 32) / 2 ** 32, sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cleanName = s => [...String(s ?? '').replace(/[<>&"'`\p{C}]/gu, '').trim()].slice(0, 8).join('');

class Room {
  /* rate：时间倍率，测试里调小；onClose：房间没了时叫一声 */
  constructor(code, {size = 8, hard = false, rate = 1, onClose = () => {}} = {}) { Object.assign(this, {code, size: size === 5 ? 5 : 8, hard: hard === true, rate, onClose, men: [], state: 'lobby', G: null, wait: null, askNo: 0, closed: false}); this.watch(); }
  ms(n) { return n * this.rate; }

  /* ---------- 进出 ---------- */
  join(name, conn) {
    if (this.closed) return {err: '房间已经关了'}; if (this.state !== 'lobby') return {err: '这一局已经开始，等打完再来'}; if (this.men.length >= this.size) return {err: `房间满了，最多 ${this.size} 人`};
    let n = cleanName(name) || '客人'; if (this.men.some(m => m.name === n)) { let k = 2; while (this.men.some(m => m.name === n + k)) k++; n += k; }
    const m = {name: n, token: randomBytes(16).toString('hex'), conn, seat: -1, auto: false, miss: 0, gone: 0, sent: {}}; this.men.push(m); this.host ||= m; this.hello(m); this.lobby(); this.watch(); return {man: m};
  }
  back(token, conn) {
    const m = this.men.find(m => m.token === token); if (!m || this.closed) return {err: '回不去了，这个房间已经关了'};
    const old = m.conn; m.conn = conn; m.gone = 0; m.miss = 0; m.auto = false; if (old && old !== conn) { old.man = null; old.send({k: 'kick', why: '你在别处打开了这一局'}); }
    this.hello(m); this.lobby(); if (this.state === 'draft') this.askPick(m); if (this.state === 'play') { this.open(m); const w = this.wait; if (w?.m === m) this.arm(w, this.limit(w.r)); } this.watch(); return {man: m};
  }
  drop(m, conn) { // 断线
    if (m.conn !== conn) return; m.conn = null; m.gone = Date.now(); this.lobby();
    if (this.state === 'lobby') setTimeout(() => { if (this.state === 'lobby' && !m.conn && this.men.includes(m)) this.leave(m); }, this.ms(60000)).unref?.();
    const w = this.wait; if (w?.m === m) this.arm(w, Math.min(w.till - Date.now(), this.ms(AWAY)), true); this.watch();
  }
  leave(m) { // 主动离开，座位交给电脑
    this.men = this.men.filter(x => x !== m); if (this.host === m) this.host = this.men.find(x => x.conn) || this.men[0] || null; m.conn = null; m.left = true;
    if (this.state === 'draft') this.pickLate([m]); if (this.wait?.m === m) this.wait.end(this.bot(this.wait.r)); this.lobby(); if (!this.men.length) this.close(); else this.watch();
  }
  /* 没有真人在线就暂停；一直没人回来就关掉 */
  get live() { return this.men.some(m => m.conn); }
  watch() { clearTimeout(this.emptyT); if (this.closed) return; if (this.live) { this.wake?.(); this.wake = null; } else { this.emptyT = setTimeout(() => this.close(), this.ms(EMPTY)); this.emptyT.unref?.(); } }
  close() { if (this.closed) return; this.closed = true; clearTimeout(this.emptyT); clearTimeout(this.pickT); if (this.G) this.G.over ||= {side: 'none', why: '房间关了'}; if (this.wait) this.wait.end(this.wait.r.none ?? null); this.wake?.(); for (const m of this.men) this.send(m, {k: 'kick', why: '房间关了'}); this.onClose(this); }

  /* ---------- 发消息 ---------- */
  send(m, o) { if (m.conn) m.conn.send(o); }
  all(o) { for (const m of this.men) this.send(m, o); }
  hello(m) { this.send(m, {k: 'in', code: this.code, token: m.token}); }
  lobby() { for (const m of this.men) this.send(m, {k: 'room', code: this.code, size: this.size, hard: this.hard, state: this.state, me: this.men.indexOf(m), men: this.men.map(x => ({name: x.name, on: !!x.conn, host: x === this.host}))}); if (this.state === 'play') this.all({k: 'who', names: this.names()}); }
  /* 座位上是谁：真人写名字和在不在线，电脑为 null */
  names() { return this.G.ps.map(p => { const m = this.men.find(m => m.seat === p.i); return m ? {name: m.name, on: !!m.conn, auto: m.auto} : null; }); }

  /* ---------- 开局 ---------- */
  setSize(m, n) { if (m !== this.host || this.state !== 'lobby' || ![5, 8].includes(n) || this.men.length > n) return; this.size = n; this.lobby(); }
  setHard(m, on) { if (m !== this.host || this.state !== 'lobby') return; this.hard = on === true; this.lobby(); }
  start(m) {
    if (m !== this.host || this.state !== 'lobby') return; this.state = 'draft'; const roles = shuffle(CD.SETUPS[this.size].slice()), seats = shuffle([...roles.keys()]);
    this.men.forEach((x, i) => Object.assign(x, {seat: seats[i], auto: false, miss: 0, sent: {}})); this.D = CD.draft(roles, rand); this.lobby(); this.pickNext();
  }
  owner(i) { return this.men.find(m => m.seat === i); }
  /* 掌灯人先选，选完其他人同时选 */
  pickNext() {
    clearTimeout(this.pickT); const D = this.D; D.auto(this.men.map(m => m.seat)); const left = this.men.filter(m => D.opts[m.seat] && !D.heroes[m.seat]);
    if (D.heroes.every(Boolean)) { this.play().catch(e => { console.error(`[房间 ${this.code}]`, e); this.all({k: 'kick', why: '对局出错，房间关了'}); this.close(); }); return; }
    this.pickEnd = Date.now() + this.ms(CD.LIMIT.pick * 1000); for (const m of this.men) this.askPick(m); this.pickT = setTimeout(() => this.pickLate(left), this.ms(CD.LIMIT.pick * 1000 + GRACE));
  }
  askPick(m) { const D = this.D, i = m.seat, lord = D.heroes[D.lord], dark = lord && i !== D.lord && CD.HEROES[lord].skills.some(s => s.tag === '隐匿技'); this.send(m, {k: 'draft', size: this.size, role: D.roles[i], no: D.no(i), opts: D.opts[i], mine: D.heroes[i], lord: dark ? 'veil' : lord, isLord: i === D.lord, left: Math.max(0, this.pickEnd - Date.now())}); }
  pick(m, id) { const D = this.D; if (this.state !== 'draft' || D.heroes[m.seat] || !D.opts[m.seat]?.includes(id)) return; D.take(m.seat, id); this.picked(m.seat); }
  pickLate(l) { if (this.state !== 'draft') return; const D = this.D; for (const m of l) if (D.opts[m.seat] && !D.heroes[m.seat]) { D.auto([...D.roles.keys()].filter(i => i !== m.seat)); this.picked(m.seat); } }
  picked(i) { const D = this.D; if (i === D.lord || D.heroes.every((h, j) => h || !this.owner(j))) this.pickNext(); else { const m = this.owner(i); if (m) this.askPick(m); } }

  async play() {
    this.state = 'play'; const D = this.D, G = this.G = new CD.Game({roles: D.roles, heroes: D.heroes, human: this.men.map(m => m.seat), hard: this.hard, why: true, rand}); this.logs = [];
    G.io = {ask: (p, r) => this.ask(p, r), ev: e => this.ev(e), log: (s, c, l) => { this.logs.push(l); } /* 这里没有决策依据，那些只留在 G.logs 里 */};
    this.lobby(); for (const m of this.men) this.open(m); await G.run(); if (this.closed) return;
    this.G = null; this.state = 'lobby'; for (const m of this.men.slice()) { m.seat = -1; m.auto = false; if (!m.conn) this.leave(m); } if (!this.closed) this.lobby();
  }
  /* 把整局的当前样子发给一个人：开局时、断线回来时 */
  open(m) { const G = this.G; m.sent = {}; m.log = this.logs.length; this.send(m, {k: 'play', seat: m.seat, heroes: G.ps.map(p => p.h.id), names: this.names(), logs: this.logs.slice(-400), v: CD.diff(m.sent, CD.view(G, m.seat))}); const w = this.wait; if (w?.m === m) this.sendAsk(w); else if (w) this.send(m, {k: 'pend', on: true}); }
  news(m, e) { const o = {k: 'ev', v: CD.diff(m.sent, CD.view(this.G, m.seat))}; if (m.log < this.logs.length) { o.l = this.logs.slice(m.log); m.log = this.logs.length; } if (e) o.e = e; this.send(m, o); }
  async ev(e) {
    if (this.closed) return; if (!this.live) await new Promise(r => { this.wake = r; }); if (this.closed) return;
    /* 打完了，把带决策依据的完整记录补发给大家。没打完绝不发：里面有别人的手牌和身份 */
    if (e.t === 'over') { const l = this.G.logs.slice(-3000); for (const m of this.men) if (m.conn) { this.send(m, {k: 'book', l}); m.log = this.logs.length; } }
    const o = CD.pack(e); for (const m of this.men) if (m.conn) this.news(m, o);
    const G = this.G, P = CD.PACE; let ms = P[e.t] || 0; if (e.t === 'use') ms = e.resp ? P.resp : e.ts.some(t => t !== e.p) ? P.use : P.solo; if (e.t === 'turn') ms = P.mine; if (e.t === 'take' && !e.left) ms += 900;
    if (e.t === 'mark') ms = e.over !== undefined ? P.over : e.p && !!e.p.link !== !!this.tied?.has(e.p) ? P.link : e.p && e.p.judge.length > (this.hung?.get(e.p) || 0) ? P.put : 0; this.hung = new Map(G.ps.map(p => [p, p.judge.length])); this.tied = new Set(G.ps.filter(p => p.link)); // 翻面、横置、放进判定区要等画面演完
    if (!this.men.some(m => m.conn && G.ps[m.seat].alive)) { ms *= .35; G.hard = false; } /* 真人都出局了，加快打完 */ else G.hard = this.hard; if (ms && e.t !== 'over') await sleep(this.ms(ms));
  }

  /* ---------- 询问 ---------- */
  limit(r) { return this.ms((r.t === 'play' ? CD.LIMIT.play : CD.LIMIT.resp) * 1000); }
  bot(r) { return r.ai ? r.ai() : r.none ?? null; }
  /* 超时：能不选的就不选，出牌就结束，必须选的由电脑选 */
  late(r) { return r.t === 'play' ? {end: true} : r.t === 'yes' || r.opt ? r.none ?? null : this.bot(r); }
  async ask(p, r) {
    const m = this.owner(p.i); if (this.closed) return r.none ?? null; if (!m || m.auto || (!m.conn && Date.now() - m.gone >= this.ms(AWAY))) { if (m) await sleep(this.ms(300)); return this.bot(r); }
    if (r.poll && m.mute === r.poll) return r.none;
    return new Promise(done => {
      const w = this.wait = {id: ++this.askNo, m, p, r, end: v => { if (this.wait !== w) return; clearTimeout(w.t); this.wait = null; this.send(m, {k: 'done', id: w.id}); for (const x of this.men) if (x !== m) this.send(x, {k: 'pend', on: false}); done(v); }};
      if (m.conn) { this.arm(w, this.limit(r)); this.news(m); this.sendAsk(w); } else this.arm(w, this.ms(AWAY) - (Date.now() - m.gone), true);
      for (const x of this.men) if (x !== m && x.conn) { this.news(x); this.send(x, {k: 'pend', on: true}); } // 只说“在等回应”，不说在等谁：否则会漏出谁手里有【拨雾】
    });
  }
  arm(w, ms, gone) { clearTimeout(w.t); w.till = Date.now() + ms; w.t = setTimeout(() => { if (gone) { w.end(this.bot(w.r)); return; } const v = this.late(w.r); if (++w.m.miss >= 2) this.setAuto(w.m, true, true); w.end(v); }, Math.max(0, ms) + (gone ? 0 : this.ms(GRACE))); }
  sendAsk(w) { this.send(w.m, {k: 'ask', id: w.id, r: CD.packAsk(w.r), poll: !!w.r.poll, left: Math.max(0, w.till - Date.now())}); }
  answer(m, id, a, mute) {
    const w = this.wait; if (!w || w.m !== m || w.id !== id) return; const v = CD.readAnswer(this.G, w.p, w.r, a); if (v === undefined) { this.sendAsk(w); return; }
    m.miss = 0; if (mute === true && w.r.poll) m.mute = w.r.poll; w.end(v);
  }
  setAuto(m, on, quiet) { if (this.state !== 'play') return; m.auto = !!on; m.miss = 0; this.send(m, {k: 'auto', on: m.auto, late: !!quiet}); this.all({k: 'who', names: this.names()}); const w = this.wait; if (on && !quiet && w?.m === m) w.end(this.bot(w.r)); }
}
module.exports = {Room, CD, cleanName};

/* 《潮灯夜》规则引擎：不依赖界面，可在 Node 里直接跑。 */
(function (root) {
'use strict';
const CD = root.CD = root.CD || {};

CD.SUITS = ['焰', '砂', '潮', '岚'];            // 前两种是暖色，后两种是冷色
const warm = c => c.s < 2;
CD.warm = warm;
CD.DAWN = {8: 12, 5: 18};                       // 第几更结束即天亮：八人局 12，五人局 18

CD.KINDS = {
  hit:    {n: '突袭', type: 'b', d: '指定攻击范围内的一名角色，其需打出【闪身】，否则受到 1 点伤害。每回合限用一次。'},
  dodge:  {n: '闪身', type: 'b', d: '被【突袭】或【涨潮】指定时打出，躲开这次伤害。'},
  soup:   {n: '暖汤', type: 'b', d: '自己受伤时使用，回复 1 点体力；也可以救回任意一名濒死的角色。'},
  edge:   {n: '磨刃', type: 'b', d: '每回合限一次，本回合下一次【突袭】伤害 +1。'},
  dig:    {n: '翻箱', type: 't', d: '看牌堆顶的三张牌，拿走两张，弃掉剩下的一张。'},
  snatch: {n: '暗渡', type: 't', d: '拿走距离 2 以内一名角色的一张牌。'},
  toss:   {n: '掀摊', type: 't', d: '弃掉一名其他角色的一张牌。'},
  gamble: {n: '赌时', type: 't', d: '与一名有手牌的角色各出一张手牌，比时刻大小，小的一方受到 1 点伤害；相同则无事发生。'},
  tide:   {n: '涨潮', type: 't', d: '其他角色依次打出【闪身】，否则受到 1 点伤害。'},
  din:    {n: '鼓噪', type: 't', d: '其他角色依次选择：弃一张手牌，或受到 1 点伤害。'},
  lantern:{n: '放灯', type: 't', d: '令一至两名受伤的角色各回复 1 点体力。'},
  fog:    {n: '困雾', type: 't', d: '放在一名其他角色面前。其下回合开始时翻一张牌，时刻不大于 8 就跳过出牌阶段。'},
  clear:  {n: '拨雾', type: 't', d: '抵消一张计策牌对一名角色的效果，也可以抵消另一张【拨雾】。'},
  paddle: {n: '短桨',   type: 'e', slot: 'w', r: 2, d: '攻击范围 2。【突袭】命中后，弃掉目标的一张装备。'},
  box:    {n: '连珠匣', type: 'e', slot: 'w', r: 1, d: '攻击范围 1。每回合可以多用一次【突袭】。'},
  hook:   {n: '长钩',   type: 'e', slot: 'w', r: 3, d: '攻击范围 3。【突袭】被躲开后，目标弃一张手牌。'},
  bow:    {n: '望潮弓', type: 'e', slot: 'w', r: 4, d: '攻击范围 4。对距离 3 以上的角色使用【突袭】时，摸一张牌。'},
  blade:  {n: '断潮刃', type: 'e', slot: 'w', r: 2, d: '攻击范围 2。你的【突袭】无视目标的护衣。'},
  mirror: {n: '铜镜甲', type: 'e', slot: 'a', d: '每轮第一次受到的伤害 -1。'},
  cape:   {n: '蓑衣',   type: 'e', slot: 'a', d: '【涨潮】和【鼓噪】对你无效。'},
  robe:   {n: '暖袍',   type: 'e', slot: 'a', d: '你回复体力时，摸一张牌。'},
  boots:  {n: '快靴',   type: 'e', slot: 'k', d: '你到其他角色的距离 -1。'},
  bell:   {n: '雾铃',   type: 'e', slot: 'k', d: '其他角色到你的距离 +1。'},
  pouch:  {n: '百宝囊', type: 'e', slot: 'k', d: '你的手牌上限 +2。'}
};
CD.SLOTS = {w: '兵刃', a: '护衣', k: '信物'};
CD.ROLES = {
  keeper: {n: '掌灯人', c: '灯', goal: '除掉所有熄灯客和独行者；或撑到天亮，且独行者已出局'},
  guard:  {n: '护灯使', c: '护', goal: '保护掌灯人，胜负与掌灯人相同'},
  snuff:  {n: '熄灯客', c: '熄', goal: '在天亮前击倒掌灯人'},
  loner:  {n: '独行者', c: '独', goal: '活到天亮；或除掉其他所有人，最后击倒掌灯人'}
};
CD.SETUPS = {
  8: ['keeper', 'guard', 'guard', 'snuff', 'snuff', 'snuff', 'snuff', 'loner'],
  5: ['keeper', 'guard', 'snuff', 'snuff', 'loner']
};

const COUNT = {hit: 33, dodge: 19, soup: 11, edge: 5, dig: 7, snatch: 6, toss: 7, gamble: 6, tide: 3, din: 3, lantern: 3, fog: 4, clear: 8,
  paddle: 2, box: 2, hook: 2, bow: 1, blade: 2, mirror: 2, cape: 2, robe: 1, boots: 2, bell: 2, pouch: 1};
const SUITBAG = {hit: [0, 2, 3, 2, 3, 1, 2, 3], dodge: [0, 1, 1, 0, 2], soup: [0, 1, 0], clear: [2, 3, 2, 0]};
CD.makeDeck = function () {
  const d = []; let id = 0, h = 0;
  for (const k in COUNT) for (let i = 0; i < COUNT[k]; i++) {
    const bag = SUITBAG[k] || [0, 1, 2, 3];
    h = (h + 5) % 12;
    d.push({id: id++, k, s: bag[(i + (SUITBAG[k] ? 0 : id)) % bag.length], h: h + 1});
  }
  return d;
};

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const VAL = {soup: 9, dig: 7, clear: 5.6, dodge: 5, snatch: 5.2, toss: 4.4, gamble: 3.4, tide: 3.2, din: 3.2, lantern: 5, fog: 5, hit: 4, edge: 3.4};
const EQV = {paddle: 2.5, box: 3, hook: 3.2, bow: 3.4, blade: 2.6, mirror: 4, cape: 2, robe: 2.4, boots: 2.6, bell: 3.2, pouch: 2};
const num = (x, ...a) => typeof x === 'function' ? x(...a) : x;

class Game {
  /* o: {roles:[...], heroes:[id...], seed, human:座位或 -1, io:{ask,ev}} */
  constructor(o) {
    this.R = rng(o.seed ?? (Math.random() * 1e9)); this.io = o.io || {};
    this.deck = this.shuffle(CD.makeDeck()); this.disc = []; this.dawn = CD.DAWN[o.roles.length] || 12; this.round = 0; this.turnNo = 0; this.over = null; this.cur = null;
    this.logs = [];
    this.ps = o.heroes.map((id, i) => {
      const h = CD.HEROES[id], lord = o.roles[i] === 'keeper', plus = (o.roles.length > 5 ? lord : o.roles[i] === 'snuff') ? 1 : 0;
      return {i, h, n: h.n, role: o.roles[i], shown: lord, hp: h.hp + plus, max: (h.max || h.hp) + plus, shield: lord && o.roles.length > 5 ? 1 : 0,
        hand: [], eq: {w: null, a: null, k: null}, ban: {}, fog: null, alive: true, stun: false, sk: h.skills.slice(),
        v: {}, r: {}, t: {}, m: {}, human: i === o.human, dealt: 0, kills: 0};
    });
    this.sus = this.ps.map(p => p.role === 'keeper' ? -5 : 0);   // 公开行为推出的嫌疑：正数像熄灯客，负数像护灯使
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  log(s, cls) { this.logs.push({s, cls, round: this.round}); if (this.io.log) this.io.log(s, cls); }
  async ev(t, d = {}) { if (this.io.ev) await this.io.ev({t, ...d}); }

  /* ---------- 询问：真人走界面，电脑直接用 req.ai ---------- */
  async ask(p, req) {
    if (this.over || !p.alive) return req.none ?? null;
    if (p.human && this.io.ask) return this.io.ask(p, req);
    return req.ai ? req.ai() : (req.none ?? null);
  }
  yes(p, title, ai, d) { return this.ask(p, {t: 'yes', title, d, ai: () => !!num(ai), none: false}); }
  respond(p, title, f, ai) { const list = p.hand.filter(f); return list.length ? this.ask(p, {t: 'cards', title, list, min: 1, max: 1, opt: true, ai: () => { const c = ai(list); return c ? [c] : []; }, none: []}).then(r => r && r[0] || null) : Promise.resolve(null); }
  async chooseCards(p, o) { // o:{title,list,min,max,opt,ai}
    if (!o.list.length) return [];
    const min = Math.min(o.min ?? 1, o.list.length), max = Math.min(o.max ?? min, o.list.length);
    if (!o.opt && o.list.length === min) return o.list.slice();
    return await this.ask(p, {t: 'cards', opt: false, none: [], ...o, min, max, ai: o.ai || (() => o.opt ? [] : this.cheap(p, o.list).slice(0, min))}) || [];
  }
  async chooseTarget(p, title, list, ai, opt) {
    if (!list.length) return null; if (list.length === 1 && !opt) return list[0];
    const r = await this.ask(p, {t: 'targets', title, list, min: 1, max: 1, opt: !!opt, ai: () => { const x = ai(list); return x ? [x] : []; }, none: []});
    return r && r[0] || (opt ? null : list[0]);
  }
  /* 从某人的手牌（背面）和装备里挑一张 */
  async pickFrom(p, t, title) {
    const eq = this.eqs(t); if (!eq.length && !t.hand.length) return null;
    const c = await this.ask(p, {t: 'pick', title, who: t, eq, hand: t.hand.length, ai: () => {
      if (this.att(p, t) < 0 && t.eq.w) return t.eq.w;
      const g = eq.filter(c => EQV[c.k] >= 2.6).sort((a, b) => EQV[b.k] - EQV[a.k])[0];
      return g && (this.R() < .55 || !t.hand.length) ? g : t.hand.length ? 'hand' : eq[0]; }});
    return !c || c === 'hand' ? (t.hand.length ? t.hand[this.R() * t.hand.length | 0] : eq[0]) : c;
  }

  /* ---------- 技能钩子 ---------- */
  async each(p, h, ...a) { for (const s of p.sk.slice()) if (s[h] && p.sk.includes(s) && !this.over) await s[h](this, p, ...a); }
  async all(h, ...a) { for (const p of this.order(this.cur || this.ps[0])) if (p.alive) await this.each(p, h, ...a); }
  async anyA(p, h, ...a) { for (const s of p.sk.slice()) if (s[h]) { const x = await s[h](this, p, ...a); if (x) return x; } return null; }
  any(p, h, ...a) { for (const s of p.sk) if (s[h]) { const x = s[h](this, p, ...a); if (x) return x; } return null; }
  sum(p, h, ...a) { let r = 0; for (const s of p.sk) if (s[h]) r += s[h](this, p, ...a) || 0; return r; }
  has(p, id) { return p.sk.some(s => s.id === id); }
  async skill(p, n, txt, ts) { this.log(`${this.nm(p)}发动「${n}」${txt ? '：' + txt : ''}`, 'sk'); await this.ev('skill', {p, n, ts: ts || []}); }
  nm(p) { return `〔${p.n}〕`; }
  cn(c) { return `【${CD.KINDS[c.k].n}】${CD.SUITS[c.s]}${c.h}`; }

  /* ---------- 位置 ---------- */
  alive() { return this.ps.filter(p => p.alive); }
  others(p) { return this.order(p).filter(q => q !== p); }
  order(p) { const r = []; for (let i = 0; i < this.ps.length; i++) { const q = this.ps[(p.i + i) % this.ps.length]; if (q.alive) r.push(q); } return r; }
  neighbours(p) { const o = this.others(p); return o.length ? [...new Set([o[0], o[o.length - 1]])] : []; }
  dist(a, b) {
    if (a === b) return 0; const al = this.alive(), i = al.indexOf(a), j = al.indexOf(b); let d = Math.abs(i - j); d = Math.min(d, al.length - d);
    if (a.eq.k?.k === 'boots') d--; if (b.eq.k?.k === 'bell') d++; if (b.m.tideCards?.length) d++;
    return Math.max(1, d + this.sum(b, 'far', a) - this.sum(a, 'near', b));
  }
  range(p) { return (p.eq.w ? CD.KINDS[p.eq.w.k].r : 1) + this.sum(p, 'range'); }
  inR(a, b) { if (a === b) return false; if (this.dist(a, b) <= this.range(a)) return true; const f = a.t.ferry; return !!(f && f.alive && f !== b && this.dist(f, b) <= this.range(f)); }
  hitLimit(p) { return 1 + (p.eq.w?.k === 'box' ? 1 : 0) + (p.t.moreHit || 0) + this.sum(p, 'moreHit'); }
  handLimit(p) { return Math.max(0, p.hp) + (p.eq.k?.k === 'pouch' ? 2 : 0) + this.sum(p, 'handLimit'); }
  eqs(p) { return Object.values(p.eq).filter(Boolean); }
  cards(p) { return p.hand.concat(this.eqs(p)); }
  can(p, t) { return !p.t.only || p.t.only.includes(t); }

  /* ---------- 牌的移动 ---------- */
  top() { if (!this.deck.length) { this.deck = this.shuffle(this.disc); this.disc = []; } return this.deck.pop() || null; }
  async draw(p, n, quiet) {
    if (!p.alive || n <= 0) return; let k = 0; for (let i = 0; i < n; i++) { const c = this.top(); if (c) { p.hand.push(c); k++; } }
    if (!quiet) this.log(`${this.nm(p)}摸 ${k} 张牌`); await this.ev('draw', {p, n: k});
  }
  give(p, c) { if (!c) return; if (p.alive) p.hand.push(c); else this.disc.push(c); }
  /* 把牌拿离角色，不进弃牌堆 */
  async take(p, c) {
    const i = p.hand.indexOf(c); if (i >= 0) { p.hand.splice(i, 1); return c; }
    for (const s in p.eq) if (p.eq[s] === c) { p.eq[s] = null; if (p.alive) await this.each(p, 'lostEq', c, s); return c; }
    return null;
  }
  async discard(p, cs) { cs = cs.filter(Boolean); if (!cs.length) return; for (const c of cs) { this.disc.push(c); await this.take(p, c); } this.log(`${this.nm(p)}弃掉 ${cs.map(c => this.cn(c)).join('、')}`); await this.ev('discard', {p, cs}); }
  async flip(p, why) { const c = this.top() || {k: 'hit', s: 2, h: 6, id: -1}; if (c.id >= 0) this.disc.push(c); this.log(`${this.nm(p)}为「${why}」翻牌：${this.cn(c)}`); await this.ev('flip', {p, c, why}); return c; }
  async steal(p, t, c) { await this.take(t, c); this.give(p, c); }

  /* ---------- 体力 ---------- */
  async heal(p, n, src) {
    if (!p.alive) return 0; const k = Math.min(n, p.max - p.hp); if (k <= 0) return 0; p.hp += k; if (src) this.help(src, p, .8);
    this.log(`${this.nm(p)}回复 ${k} 点体力（${p.hp}/${p.max}）`, 'heal'); await this.ev('heal', {p, n: k});
    if (p.eq.a?.k === 'robe') await this.draw(p, 1); return k;
  }
  async addShield(p, n, cap = 9) { const k = Math.min(cap, p.shield + n) - p.shield; if (k <= 0) return; p.shield += k; this.log(`${this.nm(p)}获得 ${k} 点护盾（共 ${p.shield}）`); await this.ev('shield', {p, n: k}); }
  async damage(t, n, src, o = {}) {
    if (!t.alive || this.over || n <= 0) return 0;
    if (src && src !== t) this.harm(src, t, .6);
    if (t.eq.a?.k === 'mirror' && !t.r.mirror && !o.pierce) { t.r.mirror = 1; n--; this.log(`${this.nm(t)}的【铜镜甲】挡下 1 点伤害`); if (n <= 0) { await this.ev('block', {p: t}); return 0; } }
    if (await this.anyA(t, 'prevent', n, src)) { await this.ev('block', {p: t}); return 0; }
    const ab = Math.min(t.shield, n); t.shield -= ab; t.hp -= n - ab; if (src && src !== t) src.dealt += n;
    this.log(`${this.nm(t)}受到${src && src !== t ? this.nm(src) + '的 ' : ' '}${n} 点伤害${ab ? `，护盾抵 ${ab} 点` : ''}（${Math.max(0, t.hp)}/${t.max}）`, 'dmg');
    await this.ev('dmg', {p: t, n, src, ab});
    if (t.hp <= 0) await this.dying(t, src);
    if (this.over) return n;
    if (src?.alive && src !== t) await this.each(src, 'onDeal', t, n);
    if (t.alive) { await this.each(t, 'onDamaged', n, src); await this.all('seeDamage', t, src, n); }
    return n;
  }
  async loseHp(t, n, src) { if (!t.alive || this.over) return; t.hp -= n; if (src && src !== t) this.harm(src, t, .6); this.log(`${this.nm(t)}失去 ${n} 点体力（${Math.max(0, t.hp)}/${t.max}）`, 'dmg'); await this.ev('dmg', {p: t, n, src, lose: true}); if (t.hp <= 0) await this.dying(t, src); }
  async dying(t, src) {
    this.log(`${this.nm(t)}濒死，等待【暖汤】`, 'dmg'); await this.ev('dying', {p: t}); await this.each(t, 'onDying');
    for (const q of this.order(this.cur?.alive ? this.cur : t)) while (t.hp <= 0 && q.alive) {
      const c = await this.respond(q, q === t ? '你已濒死，使用【暖汤】自救？' : `${t.n}濒死，使用【暖汤】相救？`, c => this.kind(q, c) === 'soup', l => q === t || this.att(q, t) <= -.8 ? l[0] : null);
      if (!c) break; await this.take(q, c); this.disc.push(c); await this.played(q, c, 'soup', [t]); await this.heal(t, 1, q !== t ? q : null); }
    if (t.hp <= 0) await this.die(t, src);
  }
  async die(t, src) {
    t.alive = false; t.shown = true; t.hp = 0; if (src && src !== t) src.kills++;
    this.log(`${this.nm(t)}出局，身份是${CD.ROLES[t.role].n}`, 'die');
    const cs = this.cards(t).concat(t.fog ? [t.fog] : []); t.hand = []; t.eq = {w: null, a: null, k: null}; t.fog = null; this.disc.push(...cs);
    for (const s of t.sk) if (s.onDeath) s.onDeath(this, t);
    await this.ev('die', {p: t, src}); this.check(); if (this.over) return;
    if (src?.alive && src !== t) {
      if (t.role === 'snuff') { this.log(`${this.nm(src)}击倒熄灯客，摸三张牌`); await this.draw(src, 3, true); }
      else if (t.role === 'guard' && src.role === 'keeper') { this.log(`掌灯人误伤护灯使，弃掉所有手牌`); await this.discard(src, src.hand.slice()); }
    }
  }
  check() {
    const a = this.alive(), k = this.ps.find(p => p.role === 'keeper'); if (this.over) return;
    if (!k.alive) this.over = a.length === 1 && a[0].role === 'loner' ? {side: 'loner', why: '独行者留到了最后'} : {side: 'snuff', why: '掌灯人倒下，灯火熄灭'};
    else if (!a.some(p => p.role === 'snuff' || p.role === 'loner')) this.over = {side: 'keeper', why: '来犯者全部出局'};
  }
  won(p) { return this.over && (this.over.side === p.role || (this.over.side === 'keeper' && p.role === 'guard')); }

  /* ---------- 用牌 ---------- */
  kind(p, c) { return this.any(p, 'as', c) || c.k; }
  async played(p, c, kind, ts, resp) {
    this.log(`${this.nm(p)}${resp ? '打出' : '使用'}${kind !== c.k ? `${this.cn(c)}当【${CD.KINDS[kind].n}】` : this.cn(c)}${ts && ts.length && !(ts.length === 1 && ts[0] === p) ? ' → ' + ts.map(t => t.n).join('、') : ''}`);
    await this.ev('use', {p, c, kind, ts: ts || [], resp}); await this.each(p, 'onUse', c, kind); await this.all('seeUse', p, c, kind);
  }
  spec(p, c, kind) { // 返回 {list,min,max,auto}
    kind = kind || this.kind(p, c); const o = this.others(p).filter(t => this.can(p, t)); const one = l => ({list: l, min: 1, max: 1});
    switch (kind) {
      case 'hit': return {list: o.filter(t => p.t.far || p.t.openTo === t || this.inR(p, t)), min: 1, max: 1 + this.sum(p, 'hitTargets')};
      case 'snatch': return one(o.filter(t => this.cards(t).length && this.dist(p, t) <= 2));
      case 'toss': return one(o.filter(t => this.cards(t).length));
      case 'gamble': return one(p.hand.length > 1 ? o.filter(t => t.hand.length) : []);
      case 'fog': return one(o.filter(t => !t.fog));
      case 'lantern': return {list: this.order(p).filter(t => t.hp < t.max && (t === p || this.can(p, t))), min: 1, max: 2};
      case 'tide': case 'din': return {list: o, auto: true};
      case 'dodge': case 'clear': return {list: []};
      default: return {list: [p], auto: true};
    }
  }
  usable(p, c) {
    const k = this.kind(p, c), K = CD.KINDS[k];
    if (K.type === 'e') return !p.ban[K.slot]; if (k === 'soup') return p.hp < p.max;
    if (k === 'edge') return !p.t.edge; if (k === 'hit' && (p.t.hits || 0) >= this.hitLimit(p)) return false;
    return this.spec(p, c, k).list.length > 0;
  }
  async use(p, c, ts, o = {}) {
    const k = o.as || this.kind(p, c), K = CD.KINDS[k]; await this.take(p, c); c.held = false;
    if (k === 'hit' && !o.free) p.t.hits = (p.t.hits || 0) + 1;
    if (K.type !== 'e' && ts.length === 1 && ts[0] !== p && !this.over) { const x = await this.anyA(p, 'extra', k, c, ts); if (x) ts = ts.concat(x); }
    await this.played(p, c, k, ts); let res = null;
    if (!p.alive || this.over) { this.disc.push(c); return; }
    if (K.type === 'e') { const old = p.eq[K.slot]; if (old) { this.disc.push(old); await this.take(p, old); } if (p.alive && !p.ban[K.slot]) p.eq[K.slot] = c; else this.disc.push(c); await this.ev('equip', {p, c}); return; }
    if (k === 'hit') res = await this.attack(p, ts, {card: c});
    else if (k === 'soup') await this.heal(p, 1);
    else if (k === 'edge') p.t.edge = 1;
    else await this.tactic(p, c, k, ts);
    if (o.keep && p.alive && o.keep(res)) { this.give(p, c); this.log(`${this.nm(p)}收回${this.cn(c)}`); } else if (!c.held) this.disc.push(c);
    c.held = false;
  }
  async attack(src, ts, o = {}) {
    const res = []; let dmg = 1 + (o.dmg || 0); if (src.t.edge === 1) { src.t.edge = 2; dmg++; }
    for (const t of ts) {
      if (this.over || !src.alive) break; if (!t.alive) continue;
      this.harm(src, t, 1);
      if (src.eq.w?.k === 'bow' && this.dist(src, t) >= 3) await this.draw(src, 1);
      await this.each(src, 'onAim', t); if (!t.alive || !src.alive) continue;
      if (o.card && ts.length === 1 && await this.anyA(t, 'void', src, 'hit')) { res.push(false); continue; }
      const pierce = src.eq.w?.k === 'blade';
      const c = await this.respond(t, `${src.n}对你使用【突袭】${dmg > 1 ? `（伤害 ${dmg}）` : ''}，打出【闪身】？`, c => this.kind(t, c) === 'dodge', l => this.cheap(t, l)[0]);
      if (c) {
        await this.take(t, c); this.disc.push(c); await this.played(t, c, 'dodge', [], true); res.push(false); await this.ev('miss', {p: t});
        if (src.alive && src.eq.w?.k === 'hook' && t.alive && t.hand.length) { this.log(`${this.nm(src)}的【长钩】勾走一张手牌`); await this.discard(t, await this.chooseCards(t, {title: '【长钩】：弃一张手牌', list: t.hand, min: 1})); }
      } else {
        const d = await this.damage(t, dmg, src, {pierce}); res.push(d > 0);
        if (d > 0 && src.alive && !this.over) { await this.each(src, 'onHit', t);
          if (src.eq.w?.k === 'paddle' && t.alive && this.eqs(t).length) { const e = await this.chooseCards(src, {title: `【短桨】：弃掉${t.n}的一张装备`, list: this.eqs(t), min: 1, ai: () => [this.eqs(t).sort((a, b) => EQV[b.k] - EQV[a.k])[0]]}); await this.discard(t, e); } }
      }
    }
    return res;
  }
  async nullified(src, t, k, bad) {
    let on = true;
    for (let i = 0; i < 6; i++) { let hit = null;
      for (const q of this.order(this.cur || src)) {
        const c = await this.respond(q, on ? `${src.n}的【${CD.KINDS[k].n}】即将对${t === q ? '你' : t.n}生效，打出【拨雾】抵消？` : `【拨雾】即将抵消对${t === q ? '你' : t.n}的【${CD.KINDS[k].n}】，打出【拨雾】反制？`,
          c => this.kind(q, c) === 'clear' || !!this.any(q, 'asClear', c), l => {
            const a = this.att(q, t), sev = {snatch: .55, toss: .45, gamble: .5, tide: .5, din: .3, fog: .95, lantern: .35, dig: .15}[k] || .3;
            let w = bad ? (a < -.7 ? sev + (t.hp <= 1 && /tide|din|gamble/.test(k) ? .5 : 0) : 0) : (a > .7 ? sev : 0); if (!on) w = (bad ? a > .7 : a < -.7) ? .6 : 0; if (q === src && on) w = 0;
            return this.R() < w ? this.cheap(q, l)[0] : null; });
        if (c) { hit = [q, c]; break; } }
      if (!hit) break; const [q, c] = hit; await this.take(q, c); this.disc.push(c); if (this.any(q, 'asClear', c) && c.k !== 'clear') q.r.usedClear = 1;
      await this.played(q, c, 'clear', [], true); if (bad === on) this.help(q, t, .5); else this.harm(q, t, .3); on = !on; }
    return !on;
  }
  /* 双方各出一张手牌比时刻，返回 1 / 0 / -1 */
  async contest(p, t, bonus = 0) {
    const ai = q => () => [q.hand.slice().sort((a, b) => (b.h - VALof(b) * .7) - (a.h - VALof(a) * .7))[0]], VALof = c => VAL[c.k] ?? EQV[c.k];
    const [a] = await this.chooseCards(p, {title: `与${t.n}比时刻，出一张手牌`, list: p.hand, min: 1, ai: ai(p)});
    const [b] = await this.chooseCards(t, {title: `${p.n}与你比时刻，出一张手牌`, list: t.hand, min: 1, ai: ai(t)});
    if (!a || !b) return 0; await this.take(p, a); await this.take(t, b); this.disc.push(a, b);
    const x = Math.min(12, a.h + bonus), r = Math.sign(x - b.h); this.log(`比时刻：${p.n} ${x}${bonus ? '（含加成）' : ''}，${t.n} ${b.h}`); await this.ev('contest', {p, q: t, a, b, r}); return r;
  }
  async tactic(p, c, k, ts) {
    const bad = !/dig|lantern/.test(k);
    for (const t of ts) {
      if (this.over || !p.alive) break; if (!t.alive) continue;
      if ((k === 'tide' || k === 'din') && t.eq.a?.k === 'cape') { this.log(`${this.nm(t)}的【蓑衣】挡住了【${CD.KINDS[k].n}】`); continue; }
      if (bad && ts.length === 1) this.harm(p, t, .7); else if (k === 'lantern' && t !== p) this.help(p, t, .8);
      if (ts.length === 1 && t !== p && bad && await this.anyA(t, 'void', p, k)) continue;
      if (await this.nullified(p, t, k, bad)) continue; if (!t.alive || !p.alive || this.over) continue;
      if (k === 'dig') { const l = [this.top(), this.top(), this.top()].filter(Boolean); const g = await this.chooseCards(p, {title: '【翻箱】：拿走两张', list: l, min: Math.min(2, l.length), ai: () => this.cheap(p, l).reverse().slice(0, 2)}); for (const x of l) if (g.includes(x)) this.give(p, x); else this.disc.push(x); await this.ev('draw', {p, n: g.length}); }
      else if (k === 'snatch') { const x = await this.pickFrom(p, t, `【暗渡】：拿走${t.n}的一张牌`); if (x) { const pub = t.hand.indexOf(x) < 0; await this.steal(p, t, x); this.log(`${this.nm(p)}拿走${this.nm(t)}的${pub ? this.cn(x) : '一张手牌'}`); await this.ev('move', {from: t, to: p, n: 1}); } }
      else if (k === 'toss') { const x = await this.pickFrom(p, t, `【掀摊】：弃掉${t.n}的一张牌`); if (x) await this.discard(t, [x]); }
      else if (k === 'gamble') { if (p.hand.length && t.hand.length) { const r = await this.contest(p, t); if (r) await this.damage(r > 0 ? t : p, 1, r > 0 ? p : t); } }
      else if (k === 'tide') { const x = await this.respond(t, `【涨潮】来袭，打出【闪身】？`, c => this.kind(t, c) === 'dodge', l => this.cheap(t, l)[0]); if (x) { await this.take(t, x); this.disc.push(x); await this.played(t, x, 'dodge', [], true); } else await this.damage(t, 1, p); }
      else if (k === 'din') { const x = await this.respond(t, '【鼓噪】：弃一张手牌，或受到 1 点伤害', () => true, l => { const x = this.cheap(t, l)[0]; return t.hp <= 2 || this.val(t, x) < 6 ? x : null; }); if (x) await this.discard(t, [x]); else await this.damage(t, 1, p); }
      else if (k === 'lantern') await this.heal(t, 1);
      else if (k === 'fog') { if (t.fog) continue; t.fog = c; c.held = true; await this.ev('mark', {p: t}); }
    }
  }

  /* ---------- 回合 ---------- */
  async play(p) {
    await this.all('seePlay', p); await this.each(p, 'playStart');
    for (let i = 0; i < 60 && p.alive && !this.over; i++) {
      const a = await this.ask(p, {t: 'play', ai: () => this.aiPlay(p), none: null}); if (!a || a.end) break;
      if (a.skill) { const s = p.sk.find(s => s.id === a.skill); if (s && this.skillOk(p, s)) await s.act.run(this, p, a.cards || [], a.targets || []); }
      else { const sp = this.spec(p, a.card); if (p.hand.includes(a.card) && this.usable(p, a.card)) await this.use(p, a.card, sp.auto ? sp.list : a.targets); else break; }
      await this.ev('idle');
    }
  }
  skillOk(p, s) { return !!s.act && (!s.act.can || !!s.act.can(this, p)); }
  async turn(p) {
    this.cur = p; this.turnNo++; for (const q of this.ps) q.t = {}; this.log(`—— ${p.n}的回合 ——`, 'turn'); await this.ev('turn', {p});
    if (p.stun) { p.stun = false; this.log(`${this.nm(p)}被定身，跳过这个回合`); await this.ev('mark', {p}); return; }
    await this.each(p, 'prep'); if (!p.alive || this.over) return; let skip = false;
    if (p.fog) { const c = p.fog; p.fog = null; this.disc.push(c); if (!this.any(p, 'noFog')) { const f = await this.flip(p, '困雾'); if (f.h <= 8) { skip = true; this.log(`${this.nm(p)}困在雾里，跳过出牌阶段`); } } }
    await this.draw(p, 2 + this.sum(p, 'drawN')); if (!skip && p.alive && !this.over) await this.play(p);
    if (!p.alive || this.over) return;
    let n = 0; if (!this.any(p, 'noDiscard')) { n = Math.max(0, p.hand.length - this.handLimit(p)); if (n) await this.discard(p, await this.chooseCards(p, {title: `手牌超过上限，弃 ${n} 张`, list: p.hand, min: n, max: n, ai: () => this.cheap(p, p.hand).slice(0, n)})); }
    await this.each(p, 'afterDiscard', n); await this.each(p, 'end'); await this.all('turnEnd', p);
  }
  async run() {
    for (const p of this.ps) for (let i = 0; i < 4; i++) p.hand.push(this.top()); await this.ev('start'); await this.all('start');
    const k = this.ps.findIndex(p => p.role === 'keeper');
    while (!this.over) {
      if (this.round >= this.dawn) { const l = this.alive().some(p => p.role === 'loner'); this.over = l ? {side: 'loner', why: '天亮了，独行者还藏在人群里'} : {side: 'keeper', why: '天亮了，灯火还在'}; break; }
      this.round++; for (const q of this.ps) q.r = {}; this.log(`第 ${this.round} 更`, 'round'); await this.ev('round');
      for (let i = 0; i < this.ps.length && !this.over; i++) { const p = this.ps[(k + i) % this.ps.length]; if (p.alive) await this.turn(p); }
    }
    this.log(this.over.why, 'round'); await this.ev('over'); return this;
  }

  /* ---------- 电脑的判断（只用公开信息和自己的身份） ---------- */
  harm(a, t, w) { if (a === t || a.role === 'keeper') return; const s = this.sus[t.i]; const d = t.role === 'keeper' ? 1.4 : s > 1 ? -.7 : s < -1 ? .7 : 0; this.sus[a.i] = Math.max(-5, Math.min(5, this.sus[a.i] + d * w)); }
  help(a, t, w) { if (a === t || a.role === 'keeper') return; const s = this.sus[t.i]; const d = t.role === 'keeper' ? -1.4 : s > 1 ? .7 : s < -1 ? -.7 : 0; this.sus[a.i] = Math.max(-5, Math.min(5, this.sus[a.i] + d * w)); }
  /* 正数是敌人，负数是同伴 */
  att(p, q) {
    if (p === q) return -5; const s = this.sus[q.i], left = r => this.ps.filter(x => x.alive && x.role === r).length; // 出局者身份公开，存活人数可推
    const rb = left('snuff'), gd = left('guard'), key = q.role === 'keeper';
    if (p.role === 'snuff') return key ? 3 : s < -1 ? 2 : s > 1 ? -2 : (this.round >= 4 ? .5 : .2);
    if (p.role === 'loner') {
      if (!rb) return key ? (this.alive().length > 2 ? -1.2 : 5) : 2.5;
      if (rb >= gd + 1) return key ? -1.5 : s > 1 ? 2.2 : s < -1 ? -1 : .3;
      return key ? -.9 : s < -1 ? 1.5 : s > 1 ? 1 : .4;
    }
    if (key) return -3;
    if (!rb) { const o = this.alive().filter(x => x !== p && x.role !== 'keeper'); if (o.length === 1) return 3; const m = Math.max(...o.map(x => this.sus[x.i])); return s >= m - .01 ? 1.6 : -.5; }
    return s > 1 ? 2.5 : s < -1 ? -2 : .2;
  }
  val(p, c) { const k = this.kind(p, c); let v = VAL[k] ?? EQV[k] - (p.eq[CD.KINDS[k].slot] ? 1 : 0); if ((k === 'hit' || k === 'dodge') && p.hand.filter(x => this.kind(p, x) === k).length > 1) v -= 1.4; return v; }
  cheap(p, l) { return l.slice().sort((a, b) => this.val(p, a) - this.val(p, b)); }
  foes(p, l) { return (l || this.others(p)).filter(t => t !== p && this.att(p, t) >= .8).map(t => [this.att(p, t) * 2 - t.hp - t.shield - t.hand.length * .35 - (t.eq.a ? .5 : 0) + (this.any(p, "pref", t) || 0) + (p.role === 'snuff' && t.role === 'keeper' ? 1 : 0) + this.R() * .8, t]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
  pals(p) { return this.others(p).filter(t => this.att(p, t) <= -.8).sort((a, b) => a.hp + a.shield - b.hp - b.shield); }
  aiPlay(p) {
    let best = null; const add = (s, a) => { if (!best || s > best[0]) best = [s, a]; };
    for (const c of p.hand) {
      if (!this.usable(p, c)) continue; const k = this.kind(p, c), K = CD.KINDS[k], sp = this.spec(p, c, k), f = sp.auto ? [] : this.foes(p, sp.list), one = f[0], b = this.any(p, 'orderBonus', c) || 0, go = (s, t) => add(s + b, {card: c, targets: t || []});
      if (K.type === 'e') { const o = p.eq[K.slot]; if (this.any(p, 'noEquip', c)) continue; if (!o || EQV[k] > EQV[o.k] || this.any(p, 'loveEq', c)) go(90); }
      else if (k === 'dig') go(95);
      else if (k === 'soup') go(p.hp <= 2 ? 88 : 12);
      else if (k === 'snatch') { if (one) go(86, [one]); }
      else if (k === 'toss') { if (one) go(84, [one]); }
      else if (k === 'fog') { const t = f.slice().sort((a, b) => b.hand.length - a.hand.length)[0]; if (t) go(70, [t]); }
      else if (k === 'gamble') { const top = Math.max(0, ...p.hand.filter(x => x !== c && this.val(p, x) < 6).map(x => x.h)); const t = f.sort((a, b) => a.hp - b.hp)[0]; if (t && top >= 8) go(50, [t]); }
      else if (k === 'tide' || k === 'din') { let s = 0; for (const t of sp.list) { const a = this.att(p, t); s += (a > 0 ? a : a * 1.2) * (t.hp <= 1 ? 2 : 1) * (t.eq.a?.k === 'cape' ? 0 : 1); } if (s > 1) go(60); }
      else if (k === 'lantern') { const l = sp.list.filter(t => this.att(p, t) <= -.8).sort((a, b) => a.hp - b.hp).slice(0, 2); if (l.length) go(l[0].hp <= 2 ? 87 : 45, l); }
      else if (k === 'edge') { const h = p.hand.find(x => this.kind(p, x) === 'hit' && this.usable(p, x)); if (h && this.foes(p, this.spec(p, h, 'hit').list).length) go(56.5); }
      else if (k === 'hit') { if (one) go(55 - this.val(p, c) * .1, f.slice(0, sp.max)); }
    }
    for (const s of p.sk) if (this.skillOk(p, s)) { const a = s.act.ai(this, p); if (a) add(a.score, {skill: s.id, cards: a.cards || [], targets: a.targets || []}); }
    return best ? best[1] : {end: true};
  }
}
CD.Game = Game; CD.num = num; CD.EQV = EQV;
if (typeof module !== 'undefined') module.exports = CD;
})(typeof window !== 'undefined' ? window : globalThis);

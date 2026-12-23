/* 十五名角色与技能。技能对象：文字 + 引擎钩子 + act（主动技：选牌、选目标、执行、电脑打法） */
(function (root) {
'use strict';
const CD = root.CD, warm = CD.warm, SUITS = CD.SUITS;
const cheapest = (G, p, f, mx = 7) => G.cheap(p, p.hand.filter(f)).filter(c => G.val(p, c) < mx)[0];
const cap = (p, k, n) => { p.v[k] = Math.min(n, (p.v[k] || 0) + 1); };
const H = {};
const add = (id, n, job, hp, line, skills, x = {}) => { H[id] = {id, n, job, hp, line, skills, ...x}; };

add('axu', '阿絮', '风筝匠', 3, '线在我手里，风在天上。', [
  {id: 'wind', n: '乘风', tag: '锁定', d: '你造成或受到伤害后，获得 1 枚「风」（最多 2 枚）。每有 1 枚「风」，其他角色到你的距离 +1。你的回合开始时，移去所有「风」。',
    onDeal(G, p) { cap(p, 'wind', 2); }, onDamaged(G, p) { cap(p, 'wind', 2); }, far: (G, p) => p.v.wind || 0, prep(G, p) { p.v.wind = 0; }, badge: p => p.v.wind ? ['风', p.v.wind] : null},
  {id: 'reel', n: '收线', tag: '主动', d: '每回合限一次，你可以将一张暖色牌当【突袭】使用，不受距离限制（仍占用【突袭】次数）。若没有造成伤害，收回这张牌。',
    act: {can: (G, p) => !p.t.reel && (p.t.hits || 0) < G.hitLimit(p) && p.hand.some(warm), cards: {min: 1, max: 1, f: (G, p, c) => warm(c)}, targets: {min: 1, max: 1, f: (G, p, t) => t !== p && G.can(p, t)},
      async run(G, p, cs, ts) { p.t.reel = 1; await G.skill(p, '收线', '', ts); await G.use(p, cs[0], ts, {as: 'hit', keep: r => r && !r.some(Boolean)}); },
      ai(G, p) { const c = cheapest(G, p, warm, p.hp < p.max ? 8 : 99), t = G.foes(p, G.others(p).filter(t => G.can(p, t)))[0]; return c && t && {score: 56, cards: [c], targets: [t]}; }}}
]);

add('jiugao', '钟九皋', '敲钟人', 4, '一声比一声高，才叫报时。', [
  {id: 'climb', n: '拾阶', tag: '主动', d: '开局时有 1 点「钟鸣」（最多 3 点）。你使用或打出的牌，时刻大于你本回合上一张使用或打出的牌时，获得 1 点「钟鸣」。每回合限一次，你可以消耗 3 点，视为对任意一名角色使用一张伤害 +1 的【突袭】，不占次数。',
    start(G, p) { p.v.bell = 1; }, onUse(G, p, c) { if (p.v.bt === G.turnNo && c.h > p.v.bh) cap(p, 'bell', 3); p.v.bt = G.turnNo; p.v.bh = c.h; }, badge: p => ['钟鸣', p.v.bell || 0],
    orderBonus(G, p, c) { if (p.v.bell >= 3) return 0; const l = p.v.bt === G.turnNo ? p.v.bh : 0; return c.h > l ? 25 + (12 - c.h) * 3 : 0; },
    act: {can: (G, p) => p.v.bell >= 3 && !p.t.climb, targets: {min: 1, max: 1, f: (G, p, t) => t !== p && G.can(p, t)},
      async run(G, p, cs, ts) { p.t.climb = 1; p.v.bell = 0; await G.skill(p, '拾阶', '钟声撞向' + ts[0].n, ts); await G.attack(p, ts, {dmg: 1}); },
      ai(G, p) { const t = G.foes(p, G.others(p).filter(t => G.can(p, t)))[0]; return t && {score: 130, targets: [t]}; }}},
  {id: 'alarm', n: '鸣警', tag: '响应', d: '每轮限一次，你可以将一张暖色牌当【拨雾】打出。', asClear: (G, p, c) => !p.r.usedClear && c.k !== 'clear' && warm(c)}
]);

add('wenbo', '温伯', '粥铺老板', 3, '欠的不是钱，是人情。', [
  {id: 'debt', n: '赊账', tag: '主动', d: '每回合限一次，你可以弃一至两张手牌，把账单交给攻击范围内的一名角色。持账单者可以弃一张手牌，转给其攻击范围内另一名没接过账单的角色（你除外），最多转的次数等于你弃的牌数。最后持账单的人选择：给你一张装备，或失去 1 点体力。',
    act: {can: (G, p) => !p.t.debt && p.hand.length > 0, cards: {min: 1, max: 2, f: () => true}, targets: {min: 1, max: 1, f: (G, p, t) => G.can(p, t) && G.inR(p, t)},
      async run(G, p, cs, ts) {
        p.t.debt = 1; await G.skill(p, '赊账', '账单交给' + ts[0].n, ts); await G.discard(p, cs); let q = ts[0], left = cs.length; const seen = [q]; G.harm(p, q, .8);
        while (left > 0 && q.alive && q.hand.length) {
          const l = G.others(q).filter(z => z !== p && !seen.includes(z) && G.inR(q, z)); if (!l.length) break;
          const r = await G.chooseTarget(q, '【赊账】：弃一张手牌，把账单转给谁？', l, l => G.foes(q, l)[0], true); if (!r) break;
          const c = await G.chooseCards(q, {title: '【赊账】：弃一张手牌', list: q.hand, min: 1}); await G.discard(q, c); left--; seen.push(r); q = r; G.log(`账单转到${G.nm(q)}手里`); await G.ev('skill', {p, n: '赊账', ts: [q]}); }
        if (!q.alive || !p.alive) return; const e = await G.chooseCards(q, {title: '【赊账】：交出一张装备，或不选而失去 1 点体力', list: G.eqs(q), min: 1, max: 1, opt: true, ai: () => [G.cheap(q, G.eqs(q))[0]]});
        if (e[0]) { await G.steal(p, q, e[0]); G.log(`${G.nm(q)}用${G.cn(e[0])}抵账`); await G.ev('move', {from: q, to: p, n: 1}); } else await G.loseHp(q, 1, p); },
      ai(G, p) { const t = G.foes(p, G.others(p).filter(t => G.can(p, t) && G.inR(p, t)))[0], c = cheapest(G, p, () => true, p.hand.length > p.hp ? 8 : 4.6); return t && c && {score: 30, cards: [c], targets: [t]}; }}},
  {id: 'porridge', n: '开锅', tag: '限定', d: '每局限一次，出牌阶段，你可以令至多 X 名角色各回复 1 点体力（X 为你的装备数 +2）。',
    act: {can: (G, p) => !p.v.pot, targets: {min: 1, max: (G, p) => G.eqs(p).length + 2, f: (G, p, t) => t.hp < t.max},
      async run(G, p, cs, ts) { p.v.pot = 1; await G.skill(p, '开锅', '热粥分给' + ts.map(t => t.n).join('、'), ts); for (const t of ts) await G.heal(t, 1, p); },
      ai(G, p) { const l = [p, ...G.pals(p)].filter(t => t.hp < t.max).sort((a, b) => a.hp - b.hp).slice(0, G.eqs(p).length + 2); return l.length && (l[0].hp <= 1 || l.length >= 3) && {score: 91, targets: l}; }}}
]);

add('ali', '阿璃', '琉璃匠', 3, '碎了也好看，才是好琉璃。', [
  {id: 'blow', n: '吹璃', tag: '锁定', d: '开局时有 1 点护盾。弃牌阶段每弃一张牌，获得 1 点护盾，总数最多为存活人数的一半（向上取整）。',
    start(G, p) { p.shield++; }, async afterDiscard(G, p, n) { if (n) await G.addShield(p, n, Math.max(p.shield, Math.ceil(G.alive().length / 2))); }},
  {id: 'shard', n: '碎璃', tag: '主动', d: '每回合限一次，你可以失去任意点护盾，视为对攻击范围内同样数量的角色使用【突袭】，不占次数。',
    act: {can: (G, p) => !p.t.shard && p.shield > 0, targets: {min: 1, max: (G, p) => p.shield, f: (G, p, t) => G.can(p, t) && G.inR(p, t)},
      async run(G, p, cs, ts) { p.t.shard = 1; p.shield -= ts.length; await G.skill(p, '碎璃', `失去 ${ts.length} 点护盾`, ts); await G.attack(p, ts); },
      ai(G, p) { const l = G.foes(p, G.others(p).filter(t => G.can(p, t) && G.inR(p, t))).slice(0, p.shield); return l.length && {score: 54, targets: l}; }}}
]);

add('shigong', '石拱', '码头力工', 4, '站我后头，浪打不着你。', [
  {id: 'brace', n: '并肩', tag: '主动', d: '每回合限一次，你可以弃两张手牌，令你和一名其他角色各获得 1 点护盾（各自最多 5 点）。',
    act: {can: (G, p) => !p.t.brace && p.hand.length >= 2, cards: {min: 2, max: 2, f: () => true}, targets: {min: 1, max: 1, f: (G, p, t) => t !== p},
      async run(G, p, cs, ts) { p.t.brace = 1; await G.skill(p, '并肩', '护住' + ts[0].n, ts); await G.discard(p, cs); G.help(p, ts[0], .8); await G.addShield(p, 1, 5); await G.addShield(ts[0], 1, 5); if (G.has(p, 'heave')) cap(p, 'force', 4); },
      ai(G, p) { const t = G.pals(p)[0]; return t && p.hand.length > p.hp && p.hand.length >= 3 && {score: 11, cards: G.cheap(p, p.hand).slice(0, 2), targets: [t]}; }}},
  {id: 'heave', n: '起锚', tag: '主动', d: '你造成伤害、受到伤害或发动「并肩」后，获得 1 点「力」（最多 4 点）。你可以消耗 4 点：护盾补到 2 点，本回合【突袭】不受距离限制，且可以多用一次。',
    onDeal(G, p) { cap(p, 'force', 4); }, onDamaged(G, p) { cap(p, 'force', 4); }, badge: p => ['力', p.v.force || 0],
    act: {can: (G, p) => p.v.force >= 4, async run(G, p) { p.v.force = 0; await G.skill(p, '起锚'); await G.addShield(p, 2, Math.max(2, p.shield)); p.t.far = 1; p.t.moreHit = (p.t.moreHit || 0) + 1; }, ai: () => ({score: 57})}}
]);

add('feizhan', '飞盏', '杂耍人', 3, '看好了，它会自己回来。', [
  {id: 'throw', n: '抛掷', tag: '锁定', d: '你没有兵刃栏，你的兵刃牌都视为【突袭】。你每用兵刃当【突袭】，或【突袭】每命中一次，攻击范围永久 +1。',
    start(G, p) { p.ban.w = 1; }, as: (G, p, c) => CD.KINDS[c.k].slot === 'w' ? 'hit' : null, onUse(G, p, c) { if (CD.KINDS[c.k].slot === 'w') p.v.reach = (p.v.reach || 0) + 1; }, onHit(G, p) { p.v.reach = (p.v.reach || 0) + 1; }, range: (G, p) => p.v.reach || 0, badge: p => ['范围', 1 + (p.v.reach || 0)]},
  {id: 'freeze', n: '定场', tag: '主动', d: '出牌阶段，你可以选择一名本局没选过的角色并翻一张牌。若时刻不小于（12 − 你的攻击范围），其跳过下一个回合。',
    act: {can: (G, p) => G.others(p).some(t => !(p.v.fz || []).includes(t.i)), targets: {min: 1, max: 1, f: (G, p, t) => t !== p && G.can(p, t) && !(p.v.fz || []).includes(t.i)},
      async run(G, p, cs, ts) { (p.v.fz = p.v.fz || []).push(ts[0].i); await G.skill(p, '定场', '目标是' + ts[0].n, ts); G.harm(p, ts[0], .8); const need = Math.max(1, 12 - G.range(p)), c = await G.flip(p, '定场'); if (c.h >= need) { ts[0].stun = true; G.log(`时刻 ${c.h}，不小于 ${need}，${G.nm(ts[0])}被定身`); } else G.log(`时刻 ${c.h}，小于 ${need}，没有效果`); await G.ev('mark', {p: ts[0]}); },
      ai(G, p) { if (G.range(p) < 3) return; const t = G.foes(p, G.others(p).filter(t => !t.stun && G.can(p, t) && !(p.v.fz || []).includes(t.i))).sort((a, b) => b.hand.length - a.hand.length)[0]; return t && {score: 65, targets: [t]}; }}}
]);

add('shenxian', '沈线', '傀儡师', 3, '受伤的是它，疼的是我。', [
  {id: 'bare', n: '空弦', tag: '锁定', d: '你没有装备兵刃时，攻击范围 +1，且你的【突袭】指定目标后，目标选择：弃一张手牌，或让你摸一张牌。',
    range: (G, p) => p.eq.w ? 0 : 1, noEquip: (G, p, c) => CD.KINDS[c.k].slot === 'w', async onAim(G, p, t) { if (p.eq.w) return; const c = await G.respond(t, `${p.n}的「空弦」：弃一张手牌，否则对方摸一张牌`, () => true, l => G.att(t, p) > -.8 && t.hand.length > 2 && G.val(t, G.cheap(t, l)[0]) < 4.5 ? G.cheap(t, l)[0] : null); if (c) await G.discard(t, [c]); else await G.draw(p, 1); }},
  {id: 'twin', n: '双偶', tag: '响应', d: '每回合限一次，你使用【突袭】、【暗渡】、【掀摊】或【赌时】指定唯一目标时，可以弃一张与它冷暖不同的手牌，多指定一名合法目标。',
    async extra(G, p, k, c, ts) { if (p.t.twin || !/^(hit|snatch|toss|gamble)$/.test(k)) return; const l = p.hand.filter(x => warm(x) !== warm(c)), o = G.spec(p, c, k).list.filter(t => t !== ts[0]); if (!l.length || !o.length) return;
      const d = await G.respond(p, `「双偶」：弃一张${warm(c) ? '冷' : '暖'}色手牌，为【${CD.KINDS[k].n}】多指定一名目标？`, x => l.includes(x), l => { const x = G.cheap(p, l)[0]; return G.val(p, x) < 5.3 && G.foes(p, o).length ? x : null; }); if (!d) return;
      const t = await G.chooseTarget(p, '「双偶」：选择额外目标', o, l => G.foes(p, l)[0]); p.t.twin = 1; await G.skill(p, '双偶', '额外指定' + t.n, [t]); await G.discard(p, [d]); return [t]; }},
  {id: 'double', n: '替身', tag: '锁定', d: '你的回合外，你受到伤害时，弃一张装备并废掉那个装备栏，防止此伤害。若没有装备且伤害会让你濒死，改为失去「双偶」或「空弦」来防止。',
    async prevent(G, p, n) { if (G.cur === p) return; const e = G.eqs(p); if (e.length) { const [c] = await G.chooseCards(p, {title: '「替身」：弃掉哪张装备？', list: e, min: 1}); const s = CD.KINDS[c.k].slot; await G.skill(p, '替身', `废掉${CD.SLOTS[s]}栏`); await G.discard(p, [c]); p.ban[s] = 1; return true; }
      if (p.hp + p.shield - n <= 0) { const s = p.sk.find(s => s.id === 'twin') || p.sk.find(s => s.id === 'bare'); if (s) { p.sk = p.sk.filter(x => x !== s); await G.skill(p, '替身', `失去「${s.n}」`); return true; } } }}
]);

add('luoqi', '骆七', '赌局庄家', 3, '下注前，先看看谁在坐庄。', [
  {id: 'table', n: '设局', tag: '响应', d: '每轮限一次，其他角色的出牌阶段开始时，你可以与其比时刻。你赢：其本回合只能对自己和你指定的一名角色用牌。你没赢：其本回合对你使用【突袭】不受距离限制。',
    async seePlay(G, p, q) { const up = p.v.bet === 'lost'; if (q === p || (p.r.table || 0) >= (up ? 2 : 1) || !p.hand.length || !q.hand.length) return;
      const top = Math.max(...p.hand.filter(c => G.val(p, c) < 7).map(c => c.h), 0); if (!await G.yes(p, `对${q.n}发动「设局」，与其比时刻？`, () => G.att(p, q) >= .8 && top + (up ? 3 : 0) >= 7 && (p.hand.length > 1 || !p.v.bet))) return;
      p.r.table = (p.r.table || 0) + 1; await G.skill(p, '设局', '对手是' + q.n, [q]); const r = await G.contest(p, q, up ? 3 : 0);
      if (r > 0) { const l = G.others(q); const x = await G.chooseTarget(p, `「设局」：${q.n}本回合只能对自己和谁用牌？`, l, l => G.foes(p, l)[0] || l.filter(z => z !== p).sort((a, b) => G.att(p, b) - G.att(p, a))[0] || l[0]); q.t.only = [q, x]; G.log(`${G.nm(q)}本回合只能对自己和${G.nm(x)}用牌`); } else q.t.openTo = p;
      if (p.alive) await G.each(p, 'contested'); }},
  {id: 'stake', n: '押命', tag: '使命', d: '每轮限一次，「设局」后，你可以摸等同于体力值的牌，然后失去 1 点体力。成功：你的回合开始时体力恰好为 1，回复 1 点体力，此后跳过弃牌阶段且不受【困雾】影响。失败：先进入濒死，体力回到 1 点，此后「设局」每轮可用两次且你的时刻 +3。',
    async contested(G, p) { if (p.v.bet || p.r.stake || p.hp < 1) return; if (!await G.yes(p, `「押命」：摸 ${p.hp} 张牌，然后失去 1 点体力？`, () => p.hp >= 2)) return; p.r.stake = 1; await G.skill(p, '押命'); await G.draw(p, p.hp); await G.loseHp(p, 1); },
    async prep(G, p) { if (!p.v.bet && p.hp === 1) { p.v.bet = 'won'; await G.skill(p, '押命', '使命成功'); await G.heal(p, 1); } },
    async onDying(G, p) { if (!p.v.bet) { p.v.bet = 'lost'; p.hp = 1; await G.skill(p, '押命', '使命失败，「设局」升级'); } },
    noDiscard: (G, p) => p.v.bet === 'won', noFog: (G, p) => p.v.bet === 'won', badge: p => p.v.bet ? [p.v.bet === 'won' ? '押中' : '押输', ''] : null}
]);

add('xiaying', '夏萤', '捕萤人', 4, '亮着的，都是我的路标。', [
  {id: 'spark', n: '点萤', tag: '主动', d: '每回合限一次，轮流执行：先是令一名攻击范围外的角色获得「萤」，再是令与你相邻的角色各获得「萤」，如此往复。每人最多 1 枚。',
    act: {can: (G, p) => !p.t.spark && (p.v.near ? G.neighbours(p).some(t => !t.m.fly) : G.others(p).some(t => !t.m.fly && !G.inR(p, t))), targets: {min: (G, p) => p.v.near ? 0 : 1, max: (G, p) => p.v.near ? 0 : 1, f: (G, p, t) => t !== p && !t.m.fly && !G.inR(p, t)},
      async run(G, p, cs, ts) { p.t.spark = 1; const l = p.v.near ? G.neighbours(p) : ts; p.v.near = !p.v.near; l.forEach(t => t.m.fly = 1); await G.skill(p, '点萤', '落在' + l.map(t => t.n).join('、') + '身上', l); },
      ai(G, p) { if (p.v.near) return G.neighbours(p).some(t => G.att(p, t) >= .8) ? {score: 63} : null; const t = G.foes(p, G.others(p).filter(t => !t.m.fly && !G.inR(p, t)))[0]; return t ? {score: 63, targets: [t]} : null; }}, badge: p => ['下次', p.v.near ? '近' : '远']},
  {id: 'chase', n: '追萤', tag: '主动', d: '你可以移去一名角色的「萤」，视为对其使用【突袭】，不受距离限制，不占次数。若没造成伤害，本回合不能再发动。',
    act: {can: (G, p) => !p.t.chased && G.others(p).some(t => t.m.fly && G.can(p, t)), targets: {min: 1, max: 1, f: (G, p, t) => t !== p && t.m.fly && G.can(p, t)},
      async run(G, p, cs, ts) { ts[0].m.fly = 0; await G.skill(p, '追萤', '循着光找到' + ts[0].n, ts); const r = await G.attack(p, ts); if (!r.some(Boolean)) p.t.chased = 1; },
      ai(G, p) { const t = G.foes(p, G.others(p).filter(t => t.m.fly && G.can(p, t)))[0]; return t && {score: 62, targets: [t]}; }}}
]);

add('leidatong', '雷大筒', '爆竹匠', 5, '捂耳朵。', [
  {id: 'fuse', n: '总引线', tag: '限定', d: '每局限一次，结束阶段，你可以弃掉所有牌（至少一张）。直到你下回合开始：会让你体力归零的伤害无效；其他角色在自己回合每用一张牌，你到其距离 -1。下回合开始时，对攻击范围内的所有角色各造成 2 点伤害。',
    async end(G, p) { const n = G.cards(p).length; if (p.v.fuse || !n || !await G.yes(p, `发动「总引线」，弃掉全部 ${n} 张牌？（每局一次）`, () => { const o = G.others(p); let s = 0; for (const t of o) s += Math.sign(G.att(p, t)) * (Math.abs(G.att(p, t)) >= .8 ? 1 : .3); return s >= 1 && n <= 4 && G.round >= 2 || p.hp <= 1; })) return;
      p.v.fuse = 1; await G.skill(p, '总引线', '引线点着了'); await G.discard(p, G.cards(p)); },
    async prevent(G, p, n) { if (p.v.fuse === 1 && p.hp + p.shield - n <= 0) { G.log(`${G.nm(p)}引线未尽，伤害无效`); return true; } },
    seeUse(G, p, q) { if (p.v.fuse === 1 && q !== p && G.cur === q) q.m.ash = (q.m.ash || 0) + 1; }, near: (G, p, t) => p.v.fuse ? t.m.ash || 0 : 0,
    async prep(G, p) { if (p.v.fuse !== 1) return; const l = G.others(p).filter(t => G.inR(p, t)); await G.skill(p, '总引线', '炸响，波及' + (l.map(t => t.n).join('、') || '无人'), l); for (const t of l) await G.damage(t, 2, p); p.v.fuse = 2; for (const t of G.ps) t.m.ash = 0; },
    badge: p => p.v.fuse === 1 ? ['引线', ''] : null}
]);

add('guting', '顾停', '修表匠', 3, '别急，时候还没到。', [
  {id: 'needle', n: '埋针', tag: '主动', d: '每回合限一次，你可以将一张手牌放到一名其他角色面前，称为「针」（每人最多一张）。其使用或打出与「针」同花纹的牌后，移去「针」，受到你造成的 1 点伤害。',
    act: {can: (G, p) => !p.t.needle && p.hand.length > 0 && G.others(p).some(t => !t.m.needle), cards: {min: 1, max: 1, f: () => true}, targets: {min: 1, max: 1, f: (G, p, t) => t !== p && !t.m.needle && G.can(p, t)},
      async run(G, p, cs, ts) { p.t.needle = 1; await G.take(p, cs[0]); ts[0].m.needle = {c: cs[0], p}; await G.skill(p, '埋针', `${SUITS[cs[0].s]}针留给${ts[0].n}`, ts); G.harm(p, ts[0], .7); },
      ai(G, p) { const c = cheapest(G, p, () => true, p.hand.length > p.hp ? 7 : 5), t = G.foes(p, G.others(p).filter(t => !t.m.needle && G.can(p, t)))[0]; return c && t && {score: 35, cards: [c], targets: [t]}; }},
    async seeUse(G, p, q, c) { const d = q.m.needle; if (d && d.p === p && d.c.s === c.s && q !== p) { q.m.needle = null; G.disc.push(d.c); await G.skill(p, '埋针', q.n + '触动了针', [q]); await G.damage(q, 1, p); } }},
  {id: 'rewind', n: '回拨', tag: '响应', d: '每轮限一次，一名角色受到伤害后，你可以将一张手牌放到其面前。当前回合结束时，其获得这张牌并回复 1 点体力。',
    async seeDamage(G, p, t) { if (p.r.rewind || !p.hand.length || t.m.rewind) return; const c = await G.respond(p, `「回拨」：放一张手牌，让${t === p ? '自己' : t.n}在回合结束时回复 1 点体力？`, () => true, l => G.att(p, t) <= -.8 ? G.cheap(p, l)[0] : null); if (!c) return; p.r.rewind = 1; await G.take(p, c); t.m.rewind = {c, p}; await G.skill(p, '回拨', '对象是' + t.n, [t]); },
    async turnEnd(G, p) { for (const t of G.ps) { const d = t.m.rewind; if (!d || d.p !== p) continue; t.m.rewind = null; if (t.alive) { G.give(t, d.c); await G.heal(t, 1, p); } else G.disc.push(d.c); } }}
]);

add('baidu', '白渡', '引水人', 3, '上船吧，潮水认得路。', [
  {id: 'ferry', n: '寄潮', tag: '主动', d: '每回合限一次，你可以将至多三张手牌分别放到同样数量的其他角色面前。放着牌的角色，其他人到其距离 +1。你的回合开始时，收回没被取走的牌。',
    act: {can: (G, p) => !p.t.ferry && p.hand.length > 0, cards: {min: 1, max: 3, f: () => true}, targets: {min: 1, max: (G, p, cs) => Math.max(1, cs.length), f: (G, p, t) => t !== p && !t.m.tideCards?.length}, valid: (G, p, cs, ts) => cs.length === ts.length,
      async run(G, p, cs, ts) { p.t.ferry = 1; await G.skill(p, '寄潮', '给' + ts.map(t => t.n).join('、'), ts); for (let i = 0; i < cs.length; i++) { await G.take(p, cs[i]); ts[i].m.tideCards = [cs[i]]; ts[i].m.tideBy = p; G.help(p, ts[i], .7); } },
      ai(G, p) { const l = G.pals(p).filter(t => !t.m.tideCards?.length), n = Math.min(3, l.length, p.hand.length - Math.max(1, p.hp - 1)); return n > 0 && {score: 4, cards: G.cheap(p, p.hand).slice(0, n), targets: l.slice(0, n)}; }},
    async prep(G, p) { for (const t of G.ps) if (t.m.tideBy === p && t.m.tideCards?.length) { const x = t.m.tideCards; t.m.tideCards = []; x.forEach(c => G.give(p, c)); G.log(`${G.nm(p)}收回寄在${G.nm(t)}处的牌`); } }},
  {id: 'aboard', n: '同渡', tag: '锁定', d: '有「寄潮」牌的角色，出牌阶段开始时获得这张牌，并且本回合可以从你的位置计算攻击范围。',
    async seePlay(G, p, q) { if (q.m.tideBy === p && q.m.tideCards?.length) { const x = q.m.tideCards; q.m.tideCards = []; x.forEach(c => G.give(q, c)); q.t.ferry = p; await G.skill(p, '同渡', q.n + '取走寄存的牌', [q]); } }}
]);

add('wutie', '吴铁', '收旧货的', 3, '破铜烂铁，到我手里都是宝。', [
  {id: 'scrap', n: '收旧货', tag: '锁定', d: '你的体力上限为 6。开局时，其他角色面前各放一张牌堆顶的牌，称为「旧货」。你的【突袭】指定有「旧货」的角色后，你获得这张牌并回复 1 点体力。有「旧货」的角色受到伤害后，可以弃两张手牌，令伤害来源失去 1 点体力。',
    start(G, p) { for (const t of G.ps) if (t !== p) t.m.scrap = G.top(); }, pref: (G, p, t) => t.m.scrap ? 3 : 0, badge: () => null,
    async onAim(G, p, t) { const c = t.m.scrap; if (!c) return; t.m.scrap = null; G.give(p, c); await G.skill(p, '收旧货', '收走' + t.n + '的旧货', [t]); await G.heal(p, 1); },
    async seeDamage(G, p, t, src) { if (!t.m.scrap || !src?.alive || src === t || t.hand.length < 2) return; const cs = await G.chooseCards(t, {title: `「旧货」：弃两张手牌，令${src.n}失去 1 点体力？`, list: t.hand, min: 2, max: 2, opt: true, ai: () => G.att(t, src) >= .8 && (t.hand.length >= 5 || src.hp <= 1) ? G.cheap(t, t.hand).slice(0, 2) : []}); if (cs.length < 2) return; await G.discard(t, cs); await G.loseHp(src, 1, t); },
    onDeath(G) { for (const t of G.ps) if (t.m.scrap) { G.disc.push(t.m.scrap); t.m.scrap = null; } }}
], {max: 6});

add('fangyuan', '方圆', '磨镜匠', 3, '哪边是我，你说了不算。', [
  {id: 'swap', n: '换影', tag: '主动', d: '开局时，将牌堆顶三张牌放在镜中，称为「倒影」，只有你能看。每回合限一次，若「倒影」数不小于手牌数，你可以用全部手牌交换全部「倒影」。交换时两者数量相等，则本回合可以多用一次【突袭】。',
    start(G, p) { p.v.mir = [G.top(), G.top(), G.top()].filter(Boolean); }, badge: p => ['倒影', (p.v.mir || []).length], stash: p => p.v.mir || [],
    act: {can: (G, p) => !p.t.swap && p.v.mir.length > 0 && p.v.mir.length >= p.hand.length, async run(G, p) { p.t.swap = 1; const eq = p.v.mir.length === p.hand.length, h = p.hand; p.hand = p.v.mir; p.v.mir = h; if (eq) p.t.moreHit = (p.t.moreHit || 0) + 1; await G.skill(p, '换影', eq ? '本回合可以多用一次【突袭】' : ''); },
      ai: (G, p) => ({score: p.v.mir.length === p.hand.length && p.v.mir.some(c => c.k === 'hit') ? 56.8 : 4})}},
  {id: 'shatter', n: '碎影', tag: '响应', d: '每轮限一次，你成为其他角色【突袭】或计策牌的唯一目标后，可以弃一张「倒影」，令这张牌对你无效。',
    async void(G, p, src, k) { if (p.r.shatter || !p.v.mir?.length || src === p) return; const [c] = await G.chooseCards(p, {title: `「碎影」：弃一张倒影，令${src.n}的【${CD.KINDS[k].n}】无效？`, list: p.v.mir, min: 1, max: 1, opt: true, ai: () => G.att(p, src) > -.8 || k !== 'lantern' ? [G.cheap(p, p.v.mir)[0]] : []}); if (!c) return; p.r.shatter = 1; p.v.mir.splice(p.v.mir.indexOf(c), 1); G.disc.push(c); await G.skill(p, '碎影', `弃掉${G.cn(c)}`); return true; }}
]);

add('keyuan', '柯远', '海图师', 4, '图上没画的地方，才值得去。', [
  {id: 'sails', n: '满帆', tag: '锁定', d: '你每有一张装备，每回合可以多用一次【突袭】。每轮限一次，你失去一张装备后，可以从弃牌堆拿回一张同类装备（不能是刚失去的那张）。',
    moreHit: (G, p) => G.eqs(p).length, loveEq: (G, p, c) => !p.r.sails && G.disc.some(x => CD.KINDS[x.k].slot === CD.KINDS[c.k].slot),
    async lostEq(G, p, c, s) { if (p.r.sails || G.over) return; const l = G.disc.filter(x => x !== c && CD.KINDS[x.k].slot === s); if (!l.length) return; const [x] = await G.chooseCards(p, {title: `「满帆」：从弃牌堆拿回一张${CD.SLOTS[s]}？`, list: l, min: 1, max: 1, opt: true, ai: () => [G.cheap(p, l).pop()]}); if (!x) return; p.r.sails = 1; G.disc.splice(G.disc.indexOf(x), 1); G.give(p, x); await G.skill(p, '满帆', '拿回' + G.cn(x)); }},
  {id: 'broadside', n: '横帆', tag: '限定', d: '每局限一次，本回合内你的【突袭】可以多指定至多两名角色，直到有角色出局。',
    hitTargets: (G, p) => p.t.broad === G.alive().length ? 2 : 0,
    act: {can: (G, p) => !p.v.broad, async run(G, p) { p.v.broad = 1; p.t.broad = G.alive().length; await G.skill(p, '横帆', '【突袭】可以指定三名角色'); },
      ai(G, p) { const n = p.hand.filter(c => G.kind(p, c) === 'hit').length, k = Math.min(n, G.hitLimit(p) - (p.t.hits || 0)), f = G.foes(p, G.others(p).filter(t => G.can(p, t) && G.inR(p, t))).length; return k >= 1 && f >= 2 && k * f >= 3 && {score: 59}; }}}
]);

CD.HEROES = H; CD.HERO_IDS = Object.keys(H);
if (typeof module !== 'undefined') module.exports = CD;
})(typeof window !== 'undefined' ? window : globalThis);

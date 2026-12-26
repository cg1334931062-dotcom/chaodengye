// 联机冒烟测试：起真的服务，几个浏览器进同一个房间，随机点按打完整局，中途刷新网页，打完再开一局。查界面报错、卡住、和服务器对不上。
// 需要 playwright，并先在 server/ 里 npm i。node test/online.js 房间数 截图目录
const {chromium} = require('playwright'), {spawn} = require('child_process'), path = require('path');
const PORT = 8000 + process.pid % 1000, N = +process.argv[2] || 3, dir = process.argv[3], url = `http://127.0.0.1:${PORT}/`, zz = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('node', [path.resolve(__dirname, '../server/index.js')], {env: {...process.env, PORT, RATE: .03}, stdio: ['ignore', 'ignore', 'pipe']}); let bad = 0, srvErr = ''; srv.stderr.on('data', b => { srvErr += b; }); await zz(800); const br = await chromium.launch();
  /* 在网页里不停随机点，直到这一局结束 */
  const bot = () => { const rnd = a => a[Math.random() * a.length | 0], q = s => [...document.querySelectorAll(s)], $ = id => document.getElementById(id); window.__n = {asked: 0, over: 0}; let last = '';
    setInterval(() => { if (!$('pick').hidden || $('game').hidden) { const b = $('goo'), g = document.querySelector('#heroInfo .go'); if (b && !$('modal').hidden) b.click(); else if (!$('pick').hidden && g && !g.disabled) g.click(); return; }
      if ($('r3')) { window.__n.over = 1; return; } if (!$('tick').hidden && $('tick').dataset.id !== last) { last = $('tick').dataset.id; window.__n.asked++; }
      if (!$('modal').hidden) { const c = q('.tray .card'); if (c.length) { rnd(c).click(); const y = $('ty'); if (y && !y.disabled) y.click(); } else document.querySelector('#sheet [data-x]')?.click(); return; }
      const o = q('#btns .ok:not(:disabled)'), ok = q('#btns button:not(:disabled)'), cs = q('#hand .card:not(.no)'), ts = q('.seat.can:not(.sel)'), sk = q('#skills .use:not(.on)'), pc = q('#played .pc.can:not(.sel) .card');
      if (pc.length && !o.length) rnd(pc).click(); else if (o.length && Math.random() < .7) o[0].click(); else if (ts.length && Math.random() < .8) rnd(ts).click(); else if (sk.length && Math.random() < .3) rnd(sk).click(); else if (cs.length && Math.random() < .85) rnd(cs).click(); else if (ok.length) rnd(ok).click(); }, 6); };
  const room = async i => {
    const men = 1 + i % 4 + (i % 3 === 0 ? 1 : 0), errs = [], ps = [];
    for (let k = 0; k < men; k++) { const pg = await (await br.newContext({viewport: k % 2 ? {width: 390, height: 780} : {width: 1440, height: 900}})).newPage(); ps.push(pg); pg.on('pageerror', e => errs.push(k + e.stack)); pg.on('console', m => m.type() === 'error' && errs.push(k + m.text())); pg.on('dialog', d => d.accept());
      await pg.addInitScript(() => { const s = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => s(f, (ms || 0) * .02, ...a); }); }
    const say = async (s, x) => { bad++; console.log('房间', i, s, x || '', errs.slice(0, 3)); };
    try {
      await ps[0].goto(url); await ps[0].click('#btnNet'); await ps[0].fill('#nick', '甲'); if (i % 2) await ps[0].click('#mkN [data-v="5"]'); if (i % 2 === 0) await ps[0].click('#mkH [data-v="1"]'); await ps[0].click('#fMake .go'); const code = await ps[0].textContent('.code b');
      for (const [k, pg] of ps.slice(1).entries()) { await pg.goto(url + '#' + code); await pg.fill('#nick', '乙丙丁戊'[k]); await pg.click('#fJoin .go'); await pg.waitForSelector('.men'); }
      let asked = 0; for (let round = 0; round < 2; round++) {
        await ps[0].click('#rmGo'); for (const pg of ps) await pg.evaluate(bot); const t = Date.now(); let drops = 0;
        for (;;) { await zz(400); const s = await Promise.all(ps.map(p => p.evaluate(() => window.__n))); if (s.every(x => x?.over)) { asked += s.reduce((a, x) => a + x.asked, 0); break; } if (Date.now() - t > 70000) { await say('卡住', await Promise.all(ps.map(p => p.evaluate(() => [document.getElementById('ask').innerText, window.CD.UI.G?.logs.slice(-2).map(x => x.s), document.getElementById('sheet').innerText.slice(0, 80)])))); return; }
          if (drops < 3 && Math.random() < .25) { const p = ps[Math.random() * men | 0]; if (!await p.evaluate(() => window.__n?.over || !window.CD.UI.G)) { drops++; await p.reload(); await p.evaluate(bot); await zz(800); await p.evaluate(() => { if (!window.CD.UI.G && document.querySelector('.men li')) window.__n.over = 1; }); /* 刷新时服务器那边已经打完，就直接回等候室，没有结算页，算打完 */ } } }
        if (dir && !i) for (const [k, p] of ps.entries()) await p.screenshot({path: `${dir}/end${round}-${k}.png`});
        for (const p of ps) { await p.evaluate(() => { for (let i = 1; i < 99999; i++) clearInterval(i); document.getElementById('r3')?.click(); }); await p.waitForSelector('.men li'); } await ps[0].waitForSelector('#rmGo');
      }
      if (errs.length) await say('报错'); else console.log('房间', i, men, '人，两局打完，被问', asked, '次');
    } catch (e) { await say(e.message); } finally { for (const p of ps) await p.context().close(); }
  };
  for (let i = 0; i < N; i += 3) await Promise.all(Array.from({length: Math.min(3, N - i)}, (_, j) => room(i + j)));
  if (srvErr) { bad++; console.log('服务报错', srvErr.slice(0, 600)); } console.log(bad ? `有 ${bad} 处问题` : '全部通过'); await br.close(); srv.kill(); process.exit(bad ? 1 : 0);
})();

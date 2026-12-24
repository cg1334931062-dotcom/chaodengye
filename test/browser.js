// 浏览器冒烟测试：像玩家一样随机点按，查界面报错和卡住。需要 playwright。node test/browser.js 局数 截图目录 [角色id…]（写了角色就只选其开局）
const {chromium} = require('playwright'), path = require('path'); const fs = require('fs'), root = path.resolve(__dirname, '..'), TY = {html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', woff2: 'font/woff2'}; let url; // 起一个本地服务，和线上一样走 http
const web = require('http').createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, {'content-type': TY[f.split('.').pop()] || 'text/plain'}); r.end(b); }); }).listen(0);
require('../js/engine.js'); const ids = require('../js/heroes.js').HERO_IDS;
(async () => {
  const N = +process.argv[2] || 6, only = process.argv.slice(4).map(x => ids.indexOf(x)), who = i => only.length ? only[i % only.length] : i * 7 % ids.length, dir = process.argv[3]; url = `http://localhost:${web.address().port}/`; const br = await chromium.launch(); let bad = 0; const tot = {};
  const one = async i => {
    const mob = i % 3 === 2, pg = await br.newPage({viewport: mob ? {width: 390, height: 780} : i % 3 ? {width: 1280, height: 720} : {width: 1440, height: 900}}); const errs = [];
    pg.on('pageerror', e => errs.push(e.stack)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { const s = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => s(f, (ms || 0) / 60, ...a); });
    await pg.goto(url); if (dir && i < 3) await pg.screenshot({path: `${dir}/home${i}.png`}); if (i < 3) { // 世界故事：十个地方、三页、一名角色的故事都点一遍，再从全部角色跳到地图
      await pg.click('#btnWorld'); for (const k of [...'湾城堰屿船原岭冻冢港']) { await pg.click(`#wmap [data-p="${k}"] b`); if (await pg.textContent(`#wmap [data-p="${k}"]`) !== await pg.textContent('#wside h2')) errs.push('地图点错了 ' + k); } await pg.click('.folk button'); await pg.click('#tn'); if (await pg.locator('.read article p').count() < 1) errs.push('故事没显示'); await pg.click('#sheet [data-x]');
      for (const k of ['past', 'things']) { await pg.click(`#wtabs [data-t=${k}]`); if (dir) await pg.screenshot({path: `${dir}/${k}${i}.png`}); } await pg.click('#btnOut'); await pg.click('#btnHeroes'); await pg.click('#sideT [data-t=tale]'); await pg.locator('#heroInfo [data-at]:visible').click(); if (dir) await pg.screenshot({path: `${dir}/world${i}.png`}); await pg.click('#btnOut'); await pg.click('#btnBack'); }
    if (i % 2) await pg.click('#optN [data-v="5"]'); await pg.click('#btnPick'); if (dir && i < 3) await pg.screenshot({path: `${dir}/role${i}.png`}); await pg.click('#goo');
    /* 把要试的角色换进自己的候选：和原来拿着它的座位对调 */
    await pg.evaluate(id => { const d = window.__draft, x = d.opts[0][0], w = v => v === id ? x : v === x ? id : v; d.opts = d.opts.map(o => o && o.map(w)); d.heroes = d.heroes.map(w); }, ids[who(i)]); await pg.click('#btnBack'); await pg.click('#btnPick'); await pg.click(`.hero[data-id=${ids[who(i)]}]`); if (dir && i < 3) await pg.screenshot({path: `${dir}/pick${i}.png`});
    await pg.click('#heroInfo .go');
    const r = await pg.evaluate(async () => { const zz = ms => new Promise(r => setTimeout(r, ms * 60)), rnd = a => a[Math.random() * a.length | 0], q = s => [...document.querySelectorAll(s)]; let idle = 0, n = 0, trays = 0;
      while (idle < 400) { await zz(1); const g = window.__G; if (g.over && document.getElementById('r3')) return {done: g.over.why, n, trays}; const before = document.getElementById('game').innerText + document.getElementById('sheet').innerText.length + g.logs.length;
        if (!document.getElementById('modal').hidden) { const c = q('.tray .card'); if (c.length) { trays++; rnd(c).click(); const y = document.getElementById('ty'); if (y && !y.disabled) y.click(); } else { const x = document.querySelector('#sheet [data-x]'); if (x) x.click(); } }
        else { const ok = q('#btns button:not(:disabled)'), cs = q('#hand .card:not(.no)'), ts = q('.seat.can:not(.sel)'), sk = q('#skills .use:not(.on)'); const o = q('#btns .ok:not(:disabled)'); 
          if (o.length && Math.random() < .7) o[0].click(); else if (ts.length && Math.random() < .8) rnd(ts).click(); else if (sk.length && Math.random() < .3) rnd(sk).click(); else if (cs.length && Math.random() < .85) rnd(cs).click(); else if (ok.length) rnd(ok).click(); }
        n++; idle = before === document.getElementById('game').innerText + document.getElementById('sheet').innerText.length + window.__G.logs.length ? idle + 1 : 0; }
      return {stuck: document.getElementById('ask').innerText, last: window.__G.logs.slice(-4).map(x => x.s), modal: document.getElementById('sheet').innerText.slice(0, 200)}; });
    if (dir && i < 3) await pg.screenshot({path: `${dir}/end${i}.png`}); if (r.stuck !== undefined || errs.length) { bad++; console.log('第', i, '局', r, errs.slice(0, 3)); } else tot[r.done] = (tot[r.done] || 0) + 1; await pg.close(); };
  for (let i = 0; i < N; i += 5) await Promise.all(Array.from({length: Math.min(5, N - i)}, (_, j) => one(i + j))); console.log('通过', N - bad, '/', N, tot); await br.close(); process.exit(bad ? 1 : 0);
})();

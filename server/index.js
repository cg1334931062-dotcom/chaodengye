/* 《潮灯夜》联机服务：发游戏网页，并在 /ws 接玩家。用法见 server/README.md。环境变量 PORT（默认 8080）、HOST（默认 127.0.0.1，前面放反向代理） */
const http = require('http'), fs = require('fs'), path = require('path'), {randomInt} = require('crypto'), {WebSocketServer} = require('ws'), {Room, CD} = require('./room.js');
const ROOT = path.resolve(__dirname, '..'), TYPE = {html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', woff2: 'font/woff2', mp3: 'audio/mpeg'};
const MAX_ROOMS = +process.env.MAX_ROOMS || 40, RATE = +process.env.RATE || 1, rooms = new Map(); if (RATE < 1) CD.THINK.ms *= RATE;
/* 只发游戏自己的文件，仓库里的其他东西不发 */
const OPEN = /^\/(index\.html|style\.css|sw\.js|(js|art|font|voice|music)\/[\w-]+\.(js|webp|woff2|mp3))$/;
const web = http.createServer((q, s) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { u = ''; } if (u === '/') u = '/index.html'; if (u === '/health') { s.end(JSON.stringify({rooms: rooms.size, people: wss.clients.size})); return; }
  if (!/^(GET|HEAD)$/.test(q.method) || !OPEN.test(u)) { s.writeHead(404); s.end('Not found'); return; }
  fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { s.writeHead(404); s.end('Not found'); return; }
    if (u === '/index.html') b = Buffer.from(b.toString().replace('<body>', '<body data-ws="ws">')); // 网页看到这个才显示联机入口
    s.writeHead(200, {'content-type': TYPE[u.split('.').pop()], 'cache-control': q.url.includes('?v=') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff'}); s.end(q.method === 'HEAD' ? undefined : b); });
});
const wss = new WebSocketServer({server: web, path: '/ws', maxPayload: 4096, perMessageDeflate: {threshold: 512}});
const newCode = () => { for (;;) { const c = String(randomInt(100000, 1000000)); if (!rooms.has(c)) return c; } };
/* 猜房间号：每个连接输错 10 次就断开 */
const act = {
  create(c, d) { if (rooms.size >= MAX_ROOMS) return c.send({k: 'err', why: '房间太多了，过一会儿再试'}); const code = newCode(), R = new Room(code, {size: d.size, hard: d.hard, rate: RATE, onClose: () => rooms.delete(code)}); rooms.set(code, R); enter(c, R, R.join(d.name, c)); },
  join(c, d) { const R = rooms.get(String(d.code)); if (!R) return miss(c, '没有这个房间，看看号码对不对'); enter(c, R, R.join(d.name, c)); },
  back(c, d) { const R = rooms.get(String(d.code)); if (!R) return miss(c, '回不去了，这个房间已经关了', true); enter(c, R, R.back(String(d.token), c), true); }
};
const miss = (c, why, back) => { c.send({k: 'err', why, back: !!back}); if (++c.bad >= 10) c.ws.close(); };
const enter = (c, R, r, back) => { if (r.err) { miss(c, r.err, back); return; } c.room = R; c.man = r.man; };
wss.on('connection', ws => {
  const c = {ws, bad: 0, n: 0, room: null, man: null, send: o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }}; ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
  const calm = setInterval(() => { c.n = 0; }, 1000);
  ws.on('message', b => {
    if (++c.n > 30) { ws.close(); return; } let d; try { d = JSON.parse(b); } catch { return; } if (!d || typeof d !== 'object') return; if (d.k === 'hi') { c.send({k: 'hi'}); return; } const R = c.room, m = c.man;
    if (!m) { if (Object.hasOwn(act, d.k)) act[d.k](c, d); return; }
    if (d.k === 'size') R.setSize(m, d.n); else if (d.k === 'hard') R.setHard(m, d.on); else if (d.k === 'start') R.start(m); else if (d.k === 'pick') R.pick(m, d.id); else if (d.k === 'ans') R.answer(m, d.id, d.a, d.mute); else if (d.k === 'auto') R.setAuto(m, d.on); else if (d.k === 'leave') { R.leave(m); c.room = c.man = null; }
  });
  ws.on('close', () => { clearInterval(calm); if (c.man) c.room.drop(c.man, c); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000).unref();
web.listen(+process.env.PORT || 8080, process.env.HOST || '127.0.0.1', () => console.log(`潮灯夜联机服务：http://${web.address().address}:${web.address().port}/`));

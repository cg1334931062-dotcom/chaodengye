/* 本地缓存：带指纹（?v=）的文件存在浏览器里，再次打开不用重新下载；网页本身总是先取最新的，断网时才用存下的 */
const BOX = 'cdy';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function keep(url, res) { // 存新的，同时删掉同一个文件的旧版本
  const c = await caches.open(BOX), p = new URL(url).pathname; for (const k of await c.keys()) if (new URL(k.url).pathname === p && k.url !== url) await c.delete(k); await c.put(url, res);
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.searchParams.has('v')) e.respondWith(caches.match(r.url).then(hit => hit || fetch(r).then(res => { if (res.status === 200) e.waitUntil(keep(r.url, res.clone())); return res; })));
  else if (r.mode === 'navigate') { const home = u.origin + u.pathname; e.respondWith(fetch(r).then(res => { if (res.status === 200) e.waitUntil(keep(home, res.clone())); return res; }).catch(async () => await caches.match(home) || Response.error())); }
});

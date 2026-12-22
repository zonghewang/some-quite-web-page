/* 小网页集 · Service Worker
   作用：让浏览器地址栏出现「安装」图标（PWA 可安装要求之一），顺便把看过的页面存起来，
   断网也能打开。策略：
   - 页面导航（HTML）：先走网络，拿到就顺带更新缓存；断网时用缓存，实在没有就返回首页缓存。
   - 配置 sites(.min).json：网络优先，失败回缓存（配置在页面里本身还有 localStorage 兜底）。
   - 其它同源静态资源（css/js/png/字体）：缓存优先，后台更新。 */

const VER = 'sqwp-pwa-v8';
const CORE = [
  './',
  './index.html',
  './sites.min.json',
  './manifest.webmanifest',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  './tools/index.html',
  './tools/style.css',
  './tools/core.js',
  './tools/tools-num.js',
  './tools/tools-text.js',
  './tools/tools-code.js',
  './tools/tools-data.js',
  './tools/tools-web.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VER);
    // 单个失败不要让整个安装失败
    await Promise.all(CORE.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

function isConfig(url) {
  return /\/sites(\.min)?\.json$/.test(url.pathname);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 站外请求一律不接管

  // 页面导航
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(VER);
        cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        const cache = await caches.open(VER);
        return (await cache.match(req)) ||
               (await cache.match('./index.html')) ||
               new Response('离线了，先连上网再打开吧。', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // 配置清单
  if (isConfig(url)) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(VER);
        cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        const cache = await caches.open(VER);
        return (await cache.match(req)) || (await cache.match('./sites.min.json')) || Response.error();
      }
    })());
    return;
  }

  // 其它静态资源：缓存优先
  e.respondWith((async () => {
    const cache = await caches.open(VER);
    const hit = await cache.match(req);
    if (hit) {
      fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()).catch(() => {}); }).catch(() => {});
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      return Response.error();
    }
  })());
});

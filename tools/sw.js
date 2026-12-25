/* 工具箱专用 Service Worker（作用域 /tools/）
   - 让「工具箱」能单独装成 App（配合 tools/manifest.webmanifest），和首页那个 PWA 各自独立
   - 第一次打开后把工具本体（HTML / CSS / 几个 js / 图标）存起来，断网也能用
   策略：
   - 页面导航：先网络、顺带更新缓存；断网回落缓存的 index.html
   - 静态资源：缓存优先 + 后台更新（1224c 改的）
     原来是「先网络、1.8 秒没回才用缓存」，在国内访问这个站，每次打开都要白等一次网络往返。
     现在 index.html 里每个 js/css 都带 ?v=版本号，版本一变地址就变，
     缓存优先不会再出现「装了 App 就永远喂旧 js」的问题；缓存命中直接返回，
     同时后台悄悄拉一份新的存起来，下次打开就是最新的。
   - 大库（lib-jsqr / lib-gif / lib-pdf）不预缓存，用到哪个下哪个，下过一次就留在缓存里
   - 站外请求不管 */

const VER = 'tools-pwa-1225a';
const CORE = [
  './',
  './index.html',
  './style.css',
  './core.js',
  './tools-num.js',
  './tools-text.js',
  './tools-code.js',
  './tools-data.js',
  './tools-web.js',
  './manifest.webmanifest',
  '../assets/pwa-tools/icon-192.png',
  '../assets/pwa-tools/icon-512.png',
  '../assets/pwa-tools/apple-touch-180.png'
  /* 三个大库故意不在这里：预缓存等于回到「人人都下 795KB」的老路上 */
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VER);
    /* 单个文件失败不带崩整个安装 */
    await Promise.all(CORE.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => /^tools-pwa-/.test(k) && k !== VER).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
  if (e.data === 'version') e.source && e.source.postMessage({ sw: VER });
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // 站外不接管
  if (!url.pathname.startsWith('/tools/') && !url.pathname.startsWith('/assets/pwa-tools/')) return;
  /* 离线单文件整包 1.6MB，只是用来下载 / 给别人传的，别塞进工具箱的 PWA 缓存 */
  if (url.pathname === '/tools/offline.html') return;

  const cacheP = caches.open(VER);

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await cacheP;
      try {
        const res = await fetch(req);
        const copy = res.clone();
        const plain = new URL(req.url);
        plain.search = '';
        cache.put(plain.toString(), copy).catch(() => {});
        return res;
      } catch (err) {
        return (await cache.match(req, { ignoreSearch: true })) ||
               (await cache.match('./index.html')) ||
               new Response('<meta charset="utf-8"><p style="font:16px/1.7 system-ui;padding:28px">离线了，先把网络打开再打开工具箱。</p>',
                 { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await cacheP;
    const hit = await cache.match(req);
    if (hit) {
      /* 命中就立即返回；顺手在后台拉一次更新，下次打开就是新的 */
      e.waitUntil((async () => {
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) await cache.put(req, fresh.clone());
        } catch (err) {}
      })());
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
  })());
});

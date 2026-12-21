/* 工具箱专用 Service Worker（作用域 /tools/）
   - 让「工具箱」能单独装成 App（配合 tools/manifest.webmanifest），和首页那个 PWA 各自独立
   - 第一次打开后把工具本体（HTML / CSS / 六个 js / 图标）存起来，断网也能用
   策略：
   - 页面导航：先网络、顺带更新缓存；断网回落缓存的 index.html
   - 静态资源：先网络（1.8 秒没回就先用缓存），网络回来顺手更新缓存
     为什么不再「缓存优先」：装成 App 之后，缓存优先会一直喂旧 js，页面永远是老版本，
     新功能（比如输入还原）在 PWA 里就永远出不来。
   - 站外请求不管 */

const VER = 'tools-pwa-1221an';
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
    const hit = () => cache.match(req).then(h => h || cache.match(req, { ignoreSearch: true }));
    try {
      const res = await Promise.race([
        fetch(req),
        new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 1800))
      ]);
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      return (await hit()) || Response.error();
    }
  })());
});

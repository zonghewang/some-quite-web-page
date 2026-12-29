/**
 * 表白链接的「每条卡片文案都不同」边缘函数。
 *
 * 为什么需要它：微信抓分享卡片时只读 HTML 里写死的标签，不执行 JS。
 * 静态站（GitHub Pages）同一份 index.html 的所有参数链接，卡片文案完全一样。
 * 这个 Worker 在请求到达时读 URL 参数，把 title / description / og:* /
 * itemprop 换成这一条的值，再把 HTML 返回给微信，于是每条链接的卡片都不同。
 *
 * 部署：见同目录 README.md。挂在独立子域（如 og.879229764.xyz），不碰主站。
 */

const SITE = 'https://web-page.879229764.xyz';
const DEFAULT_PIC = SITE + '/quite-dog/custom/images/share.jpg';
const PAGE_PATH = '/quite-dog/custom/index.html';

const clamp = (s, n) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);

function pickTitle(q) {
  return clamp(q.get('title'), 40) || clamp(q.get('subject'), 40) || '有个问题想问你';
}
function pickDesc(q) {
  return clamp(q.get('description'), 80) || '点开看看，有个问题在等你回答。';
}
function pickPic(q) {
  const p = (q.get('pic') || '').trim();
  return /^https?:\/\//i.test(p) ? p : DEFAULT_PIC;
}

/** 设置某个 selector 命中的 meta 的 content */
function setMeta(rewriter, selector, value) {
  return rewriter.on(selector, {
    element(el) { el.setAttribute('content', value); }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // 只要表白页的 HTML；其余（css/js/图片）直连主站，避免子域缺资源
    if (url.pathname !== PAGE_PATH) {
      if (/\.(html?)$/i.test(url.pathname)) {
        return Response.redirect(SITE + url.pathname + url.search, 302);
      }
      return fetch(SITE + url.pathname + url.search, request);
    }

    const q = url.searchParams;
    const title = pickTitle(q);
    const desc = pickDesc(q);
    const pic = pickPic(q);
    const pageUrl = 'https://' + url.host + url.pathname + (url.search || '');

    // 拿主站的原始 HTML（带 no-store，避免抓到缓存里的旧 head）
    const res = await fetch(SITE + url.pathname, {
      headers: { 'User-Agent': request.headers.get('User-Agent') || 'cf-worker' },
      cf: { cacheEverything: false, cacheTtl: 0 }
    });
    if (!res.ok) return res;

    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html')) return res;

    let rw = new HTMLRewriter()
      .on('title', { element(el) { el.setInnerContent(title); } })
      .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
      .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', pageUrl); } });

    rw = setMeta(rw, 'meta[property="og:title"]', title);
    rw = setMeta(rw, 'meta[property="og:description"]', desc);
    rw = setMeta(rw, 'meta[property="og:url"]', pageUrl);
    rw = setMeta(rw, 'meta[property="og:image"]', pic);
    rw = setMeta(rw, 'meta[name="twitter:title"]', title);
    rw = setMeta(rw, 'meta[name="twitter:description"]', desc);
    rw = setMeta(rw, 'meta[name="twitter:image"]', pic);
    rw = setMeta(rw, 'meta[itemprop="name"]', title);
    rw = setMeta(rw, 'meta[itemprop="description"]', desc);
    rw = setMeta(rw, 'meta[itemprop="image"]', pic);

    // 分享卡片不能被 CDN / 微信侧缓存住旧值
    const out = rw.transform(res);
    const h = new Headers(out.headers);
    h.set('Cache-Control', 'public, max-age=60');
    return new Response(out.body, { status: out.status, headers: h });
  }
};

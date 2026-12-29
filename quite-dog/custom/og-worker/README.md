# 表白链接 · 微信卡片按链接出不同文案（边缘函数）

静态站的死结：微信抓分享卡片时**不执行 JS**，只读 HTML 里写死的标签。所以
`index.html?title=xxx` 这种链接，不管参数怎么改，微信看到的卡片文案都是同一套。

这个 Worker 在请求到达时读参数、改写 head，再返回 HTML，于是每条链接的卡片都不同。

## 它做了什么

- 只拦截 `/quite-dog/custom/index.html`，其余资源直连主站（子域不会缺 css/js/图片）
- 从 query 读 `title` / `description` / `pic`（缺省时 `title` 退回 `subject`）
- 改写 `title`、`meta[name=description]`、`og:title` / `og:description` / `og:url` /
  `og:image`、`twitter:*`、`itemprop:*`、`link[rel=canonical]`
- 响应头 `Cache-Control: public, max-age=60`，避免卡片被缓存成旧值

## 部署（两步，都不碰主站）

1. 在 Cloudflare 建一个 Worker（本目录 `wrangler.toml` + `worker.js`，名字 `qd-og`），
   或用 `npx wrangler deploy` 直推（需要 `CLOUDFLARE_API_TOKEN`）。
2. 在 `879229764.xyz` 下加一条 `og` 的 DNS 记录（A/AAAA 随便填，必须开代理/橙色小云），
   再把路由 `og.879229764.xyz/*` 绑到 `qd-og`。

## 用起来

生成器里填好文案后，把链接域名从

```
https://web-page.879229764.xyz/quite-dog/custom/index.html?...
```

换成

```
https://og.879229764.xyz/quite-dog/custom/index.html?...
```

发出去，微信卡片就会带上这一条的标题、描述和缩略图。

## 注意

- `pic` 必须是公网能直接打开的 **https 绝对地址**，且大于 300×300；相对路径微信不认。
- 微信抓过一次就缓存，改了文案要换个链接（加 `&v=2`）才会重新抓。
- 没有这个子域时，主站那套静态文案仍然可用（`index.html` 里已经写死了一套通用的
  「有个问题想问你 / 点开看看，有个问题在等你回答」+ 512×512 封面图），
  只是每条链接都一样。

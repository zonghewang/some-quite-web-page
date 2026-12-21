# 小网页集 · some quite web page

一堆纯前端的小网页。打开就能玩，成绩和记录都存在你自己的浏览器里。

- 线上：https://web-page.879229764.xyz
- 收录页面：47 个，分六区 —— 人格心理、恋爱关系、塔罗玄学、小游戏、礼物整蛊、实用工具
- 技术：纯静态 HTML/CSS/JS，无后端、无登录、无统计

---

## 装成桌面应用（PWA）

站点做成了可安装的 PWA，装完是一个独立窗口，地址栏都不显示，跟本地应用一样。

### Chrome

1. 用 Chrome 打开 https://web-page.879229764.xyz
2. 看**地址栏右侧**：出现一个「安装」小图标（方框 + 向下箭头），点它 → 确认
3. 或者用菜单 ⋮ → 「安装 小网页集」

装完后：开始菜单 / 任务栏 / 桌面会出现图标，点开是独立窗口；右键图标能看到快捷方式 —— 每日塔罗、我的历史、随便开一个。

### Edge

1. 用 Edge 打开同一个地址
2. 地址栏右侧同样会出现「安装」图标（或菜单 … → 应用 → 安装此站点为应用）

### 手机上

- **安卓 Chrome**：地址栏右上角 ⋮ → 「安装应用」
- **iPhone / iPad Safari**：底部分享 → 「添加到主屏幕」（Safari 不支持 PWA 安装事件，只能这样加）

### 工具箱可以单独装一个（独立 PWA）

`tools/` 目录是一套自己的 PWA（`tools/manifest.webmanifest` + `tools/sw.js`，作用域 `/tools/`），和首页那个互不影响：

- 桌面上可以同时有「小网页集」和「工具箱」两个图标，工具箱打开直接进工具列表，不带首页卡片墙
- 工具页右上角有「⤓ 安装到桌面」按钮：能装就直接弹系统安装框，iOS 等不支持安装事件的浏览器会提示手动「添加到主屏幕」
- 装好后快捷方式四个：坐标系互转、坐标串转换、单位换算、进制转换
- 第一次打开会把 HTML / CSS / 六个 js / 图标全部缓存，之后**断网也能用**；换版本时改 `tools/sw.js` 里的 `VER`（当前 `tools-pwa-1221x`）即可换代

### 装完怎么更新

页面走的是「导航网络优先」，**重开应用窗口就是最新版**，不用手动更新、也不用重装。
只有图标、启动图这类静态资源会走缓存；换图标时我会把 `sw.js` 里的 `VER` 改一下，缓存自然换代。

### 想取消安装

- Chrome：`chrome://apps` 里右键图标 → 从 Chrome 中移除，或者打开应用后点窗口右上角 ⋮ → 卸载
- Edge：`edge://apps` 同样操作

> 页面里**故意没有**放「装成应用」的按钮 —— 入口统一交给浏览器的地址栏图标和菜单，避免装过之后还反复提示。

---

## 目录与构建

```
index.html            首页（卡片墙、搜索、分类筛选）
sites.json            页面清单（唯一数据源，改页面先改这里）
sites.min.json        由 sites.json 生成的紧凑版，首页实际加载
build-sites.py        生成紧凑版 + 把内容哈希写回 index.html（版本化缓存）
manifest.webmanifest  PWA 清单（名称、图标、start_url、快捷方式）
sw.js                 Service Worker（离线、缓存策略）
build-pwa.py          生成图标（透明眨眼笑脸，16/32/48/128/180/192/512 + maskable）与 favicon
assets/pwa/           图标文件
tools/manifest.webmanifest  工具箱专用 PWA 清单（独立 scope /tools/，带四个快捷方式）
tools/sw.js           工具箱专用 Service Worker（离线缓存，VER = tools-pwa-1221x）
build-pwa-tools.py    生成工具箱图标（陶土红圆角方块 + 四格米白小方块）
assets/pwa-tools/     工具箱 PWA 图标
tests/                各个小页面（各自的 index.html）
```

改完 `sites.json` 记得跑：

```bash
python3 build-sites.py     # 重新生成 sites.min.json 并把新版本号写进 index.html
```

改图标跑：

```bash
python3 build-pwa.py       # 同时打印新的 favicon SVG，可粘回 index.html
```

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

直接双击 `index.html`（`file://`）会读不到 `sites.json`，页面会显示提示，这是浏览器的跨域限制，不是代码问题。

## 浏览器扩展

同目录上一层有 `webpage-extension/`：把首页做成了 Chrome / Edge 扩展，接管新标签页当卡片墙，带搜索弹窗。图标与本 PWA 同一套。

## 最近改动

- 2026-12-21 工具箱 65 → 66 个工具：新增「DWG / DXF 转 SHP」。**二进制 DWG 前端解不了**（LibreDWG 是 GPL + 数 MB WASM，中文图层与代理对象还原不可靠），所以主路径做的是 **ASCII DXF（R12–2018）→ Shapefile**，遇到 .dwg 会读出 `AC10xx` 版本号（如 AC1032 = 2018）并给两条可操作的路：CAD 里另存为 DXF、或用 ODA File Converter 批量转；.dwg / 二进制 DXF / 非 DXF 文件都有对应提示。支持的点：POINT、TEXT、MTEXT（`\P` 与格式码会清掉）；线：LINE、LWPOLYLINE、POLYLINE、ARC、SPLINE；面：闭合多段线、CIRCLE、ELLIPSE、SOLID、TRACE、3DFACE；**LWPOLYLINE / POLYLINE 的 bulge 圆弧按真圆弧细分**（与 ezdxf 的圆心、半径、起止角逐一对齐），圆/弧/椭圆分段数可调（默认 48）。**块参照（INSERT）按基点 → 比例 → 旋转 → 插入点展开，可多层嵌套**，块内 0 层实体跟随插入层。按图层统计点/线/面数量并勾选过滤；开口多段线出「线」、闭合出「面」，一次导出 points / lines / polygons 三套标准四件套（.shp/.shx/.dbf/.prj + .cpg 防中文乱码），`.prj` 可选 CGCS2000 3 度带（自带中央子午线）、CGCS2000 经纬度、WGS84 经纬度或不写。实测：ezdxf 生成的 11 实体图纸导出 13 个要素，圆角矩形 / 圆 / 椭圆 / 3DFACE / 嵌套块（旋转 30°、放大 2 倍）的回读包围盒与 ezdxf 自带 extents 一致；2400 实体的大图解析 196 ms、导出 147 ms（zip 1.2 MB）；X/Y 互换、文字转点开关、全不选拦截、二进制 DWG 提示均已验。多要素写入器 `buildShpMulti(feats, kind)` 新写（原来 `buildShape` 只能整条线写 1 个记录），面环按规范做成外环顺时针、内环逆时针。

- 2026-12-21 工具箱 58 → 65 个工具：新增「坐标面积与周长」（平面 / 经纬度两套算法，出亩与公顷、外包框，自相交会提醒）、「坡度与高差」（百分比 / 千分比 / 角度 / 1:n，斜距与坡面系数，可批量）、「人民币大写」（双向、角分、负数、到万亿，可批量）、「KML / GPX 互转」（导入解析点线面含长度面积，也能从坐标生成文件）、「图片压缩与缩放」（本地 canvas 批量压缩、改尺寸、转格式，PNG 写 pHYs、JPEG 改 JFIF 写 DPI）、「二维码生成」（内联 qrcode-generator，UTF-8，可调容错与配色，批量存 PNG）、「字幕 SRT / VTT」（时间轴平移缩放、SRT/VTT/纯文本/CSV 互转、重叠体检）；JSON ↔ CSV 扩成 JSON ↔ CSV ↔ Markdown 表格（含 TSV 与 `\|` 转义）；日期计算加工作日（可配节假日）与工期倒推；密码工具加弱口令体检（弱口令表 / 键盘序列 / 年份 / 重复字符 / 爆破耗时量级）
- 2026-12-21 工具箱收尾三处 + Git 备忘扩容：导入封闭线 SHP 也去掉首尾重复的闭合点（和面一致）；平面反算没带带号时把「为什么推不出、怎么填」写清楚（`Y` 只表示离中央子午线多远，反推不出带号），中央子午线标签同步改成实话；批量角度 CSV 没有表头、一行多个值时按内容形态挑角度列（带 `° ′ ″` 的优先，读法为「度.分秒」时挑能按度.分秒解析的那个）；Git 备忘从 14 条扩到 59 条，按提交 / 分支 / 远端 / 撤销 / 暂存 / 排查 / 内容 / 标签 / 清理 / 高级分类，加分类筛选与计数
- 2026-12-21 工具箱全量巡检修 6 处：URL 编解码两个编码选项文案与行为对调（单段该用 encodeURIComponent、整段用 encodeURI）；JSON「美化 / 压缩」遇非法 JSON 抛未捕获异常→改为提示；百分比 B=0 时出现 `NaN %` 与假的 3000%→改为说明；chmod 特殊位（suid/sgid/sticky）不进符号串（1777 现为 `rwxrwxrwt`）、符号框支持 s/S/t/T；批量角度 CSV 导入按表头取列（以前固定取最后一列，把「度.分秒」当十进制度读错一层）；XML 格式化非法输入给出失败原因
- 2026-12-21 工具箱做成独立 PWA：`tools/manifest.webmanifest` + `tools/sw.js`（scope `/tools/`）、专用四格图标、页面内「安装到桌面」按钮、四个工具快捷方式；装完断网可用
- 2026-12-21 图标换成透明底眨眼笑脸（陶土红圆脸 + 米白五官 + 小星），PWA 与扩展统一；16px 自动简化为双圆眼，iOS 用米白底、maskable 用满幅陶土底；地址栏安装图标可用，页面内不再放安装按钮
- 2026-12-21 站点升级为可安装 PWA（manifest + Service Worker + 离线首屏）
- 2026-12-20 首页配置加载优化：紧凑版优先 + 版本化缓存 + 本机缓存秒开，`sites.json` 留作兜底

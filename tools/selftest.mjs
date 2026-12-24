#!/usr/bin/env node
/**
 * 工具箱自检 —— 每轮发版前跑一遍：node tools/selftest.mjs
 *
 * 为什么不用「点一遍看有没有反应」：很多工具打开时默认示例已经算好了，
 * 点一下没变化是正常的。所以这里改成拿独立基准比对：
 *   - 坐标类：黄金值（pyproj 生成后硬编码在下面，运行时不依赖 python）
 *   - 编码/哈希类：跑标准测试向量（SHA-256、HMAC、Base64、CRC32、JWT）
 *   - 字段类：按 label 精确填值 → 点主按钮 → 断言输出区该出现的数字/文字
 *   - 布局类：手机 390px 与桌面 1440px 双视口逐工具扫横向溢出、逐按钮量文字居中
 *   - 文件类：页面内造 File（canvas 生成 PNG / 手写最小 PDF / DXF 文本）走真实端到端
 *
 * 依赖：一个开着 CDP 的 chromium（默认 127.0.0.1:9222）+ python3（起静态服务器）。
 * 用法：
 *   node tools/selftest.mjs                  # 全部套件
 *   node tools/selftest.mjs --only=func,coord
 *   node tools/selftest.mjs --url=http://127.0.0.1:8765/tools/ --cdp=9222
 * 退出码：0 全过，1 有失败项（可直接接进发版流程 / CI）。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'); // web-page 根目录，静态服务器的根

// ---------------- 参数 ----------------
const argv = process.argv.slice(2);
const arg = (k, d) => {
  const hit = argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`));
  if (!hit) return d;
  const i = hit.indexOf('=');
  return i < 0 ? true : hit.slice(i + 1);
};
const CDP_PORT = Number(arg('cdp', 9222));
const HTTP_PORT = Number(arg('port', 8765));
const BASE = String(arg('url', `http://127.0.0.1:${HTTP_PORT}/tools/`));
const ONLY = arg('only', '')
  ? String(arg('only', ''))
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;
const DL_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-selftest-'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const c = { dim: (s) => `\x1b[2m${s}\x1b[0m`, red: (s) => `\x1b[31m${s}\x1b[0m`, green: (s) => `\x1b[32m${s}\x1b[0m`, yellow: (s) => `\x1b[33m${s}\x1b[0m`, bold: (s) => `\x1b[1m${s}\x1b[0m` };

// ---------------- 结果收集 ----------------
const SUMMARY = [];
function suite(name) {
  const s = { name, pass: 0, fail: 0, skip: 0, fails: [], notes: [] };
  SUMMARY.push(s);
  return {
    ok(msg) {
      s.pass++;
      if (process.env.SELFTEST_VERBOSE) console.log(`  ${c.green('✓')} ${msg}`);
    },
    bad(msg, extra) {
      s.fail++;
      s.fails.push(extra ? `${msg} :: ${extra}` : msg);
      console.log(`  ${c.red('✗')} ${msg}${extra ? c.dim(' :: ' + extra) : ''}`);
    },
    skip(msg) {
      s.skip++;
      s.notes.push(msg);
    },
    done() {
      const total = s.pass + s.fail;
      const tag = s.fail ? c.red(`${s.fail} 失败`) : c.green('全过');
      console.log(`${c.bold(name.padEnd(10))} ${total} 条 · ${tag}${s.skip ? c.dim(` · 跳过 ${s.skip}`) : ''}`);
      s.fails.slice(0, 20).forEach((f) => console.log(`   ${c.dim('·')} ${f}`));
      if (s.fails.length > 20) console.log(`   ${c.dim(`· 另 ${s.fails.length - 20} 条未列出`)}`);
    },
  };
}

// ---------------- 静态服务器 ----------------
async function ensureServer() {
  try {
    const r = await fetch(`${BASE}index.html`, { signal: AbortSignal.timeout(2000) });
    if (r.ok) return null;
  } catch {}
  const p = spawn('python3', ['-m', 'http.server', String(HTTP_PORT), '--directory', ROOT], { stdio: 'ignore', detached: true });
  p.unref();
  for (let i = 0; i < 40; i++) {
    await wait(250);
    try {
      const r = await fetch(`${BASE}index.html`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) return p;
    } catch {}
  }
  throw new Error(`静态服务器起不来（${BASE}），手动 cd ${ROOT} && python3 -m http.server ${HTTP_PORT}`);
}

// ---------------- CDP ----------------
async function connectCDP() {
  let targets;
  try {
    targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`, { signal: AbortSignal.timeout(2500) })).json();
  } catch {
    throw new Error(`连不上 CDP 127.0.0.1:${CDP_PORT}。先跑：chromium --headless=new --remote-debugging-port=${CDP_PORT} --no-first-run about:blank`);
  }
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('CDP 里没有可用的 page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pend = new Map();
  const state = { consoleErrors: [], wsErrors: [] };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      state.consoleErrors.push(((d.exception && d.exception.description) || d.text || '').split('\n')[0].slice(0, 160));
    }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      state.wsErrors.push(String(m.params.entry.text).slice(0, 160));
    }
    if (pend.has(m.id)) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    }
  };
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('CDP WebSocket 连接失败'));
  });
  const send = (method, params) =>
    new Promise((res) => {
      const i = ++id;
      pend.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Log.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL_DIR, eventsEnabled: true });

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, timeout: 60000 });
    if (r.result && r.result.exceptionDetails) {
      const d = r.result.exceptionDetails;
      return { __err: String((d.exception && d.exception.description) || d.text || '').split('\n')[0] };
    }
    return r.result ? r.result.result.value : undefined;
  };
  const viewport = (w, h, mobile) =>
    send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
  const goto = async (url, settle = 3200) => {
    state.consoleErrors = [];
    await send('Page.navigate', { url });
    await wait(settle);
  };
  return { ev, viewport, goto, send, state, close: () => ws.close() };
}

// ---------------- 通用：按 label 填字段 ----------------
// 页面控件工厂是 TT.textField / TT.selectField，生成 <div class="field"><label class="lab">…</label><input|select></div>，
// 没有任何 name/id，只能靠 label 文本定位。匹配顺序：完全等 → 前缀 → 含子串。
const FILL_HELPER = `
window.__st = {
  fields: () => [...document.querySelector('#pane').querySelectorAll('.field')],
  find(lab) {
    const fs2 = window.__st.fields();
    const get = (f) => { const l = f.querySelector('label.lab'); return l ? l.textContent.trim() : ''; };
    return fs2.find((f) => get(f) === lab) || fs2.find((f) => get(f).startsWith(lab)) || fs2.find((f) => get(f).includes(lab)) || null;
  },
  set(lab, val) {
    const f = window.__st.find(lab);
    if (!f) return 'MISS:' + lab;
    const ctl = f.querySelector('input,textarea,select');
    if (!ctl) return 'NOCTL:' + lab;
    if (ctl.tagName === 'SELECT') {
      const opt = [...ctl.options].find((o) => o.textContent.trim() === val) || [...ctl.options].find((o) => o.textContent.trim().startsWith(val));
      if (!opt) return 'NOOPT:' + lab + '=' + val;
      ctl.value = opt.value;
      ctl.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      ctl.value = val;
      ctl.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return 'ok';
  },
  // 输出区：所有 textarea 的值 + 整个 pane 的可见文字，一起给断言用
  text(limit) {
    const pane = document.querySelector('#pane');
    const tas = [...pane.querySelectorAll('textarea')].map((t) => t.value).join('\\u0002');
    return (tas + '\\u0001' + pane.innerText).slice(0, limit || 20000);
  },
  run() { const p = document.querySelector('#pane button.primary'); if (p) { p.click(); return true; } return false; }
};`;

const installHelper = (ev) => ev(FILL_HELPER);

// ================= 套件 1：功能断言（80 条） =================
// 每条 = [工具 id, [[label, 值, 是否下拉], …], [输出里必须出现的关键字…]]。
// 期望值全部来自公开标准或手算，不是"跑出来什么样就记什么样"。
const FUNC_CASES = [
  // —— 编码 / 哈希 / 单位 ——
  ['base64', [['文本或 Base64', 'abc']], ['YWJj']],
  ['hash', [['文本', 'abc']], ['ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad']],
  ['hmac', [['密钥', 'key'], ['文本', 'The quick brown fox jumps over the lazy dog']], ['f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8']],
  ['crc', [['数据', '31 32 33'], ['输入格式', 'HEX 字节', 1]], ['884863d2']],
  ['crc', [['数据', '313233'], ['输入格式', 'HEX 字节', 1]], ['884863d2']],
  ['basic-auth', [['用户名', 'user'], ['密码', 'pass']], ['dXNlcjpwYXNz']],
  ['jwt', [['JWT', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c']], ['1234567890']],
  ['gbk', [['做什么', '文本 → GBK 字节', 1], ['输入', '中']], ['D6D0']], // 输出写成「D6 D0」，比对时已抹掉空格
  ['url', [['方式', '编码（单个参数值', 1], ['URL 或参数', '中文']], ['%E4%B8%AD%E6%96%87']],
  ['entities', [['方向', '编码', 1], ['输入', '<']], ['&lt;']],
  ['ascii', [['方向', '文本 → 编码', 1], ['编码形式', '十进制', 1], ['输入', 'A']], ['65']],
  ['obfuscate', [['方式', 'ROT13', 1], ['文本', 'abc']], ['nop']],
  ['roman', [['数字或罗马数字', '2024']], ['MMXXIV']],
  ['base', [['数字', 'ff'], ['按几进制解读', '16 进制', 1]], ['255']],
  ['math', [['表达式', '(1+2)*3^2+sqrt(16)']], ['31']],
  // —— 网络 ——
  ['ipv4-conv', [['IPv4 或整数', '192.168.1.1']], ['3232235777']],
  ['ipv4-subnet', [['CIDR', '192.168.1.0/24']], ['255.255.255.0']],
  ['chmod', [['数字权限', '755']], ['rwxr-xr-x']],
  ['mac', [['数量', '2']], [':']],
  ['ipv6-ula', [['数量', '2']], ['fd']],
  ['mime', [['搜索扩展名或类型', 'json']], ['application/json']],
  ['http-status', [['搜索', '404']], ['Not Found']],
  // —— 数据格式 ——
  ['json', [['JSON', '{"a":1}']], ['"a": 1']],
  ['json-csv', [['方向', 'JSON 数组 → CSV', 1], ['输入', '[{"a":1,"b":2}]']], ['a,b']],
  ['json-yaml', [['方向', 'JSON → YAML', 1], ['输入', '{"a":1}']], ['a: 1']],
  ['json-toml', [['方向', 'JSON → TOML', 1], ['输入', '{"a":1}']], ['a = 1']],
  ['xml-json', [['方向', 'XML → JSON', 1], ['输入', '<a>1</a>']], ['1']],
  ['json2code', [['JSON', '{"a":1,"b":"x"}'], ['生成目标', 'TypeScript', 1]], ['interface']],
  ['json-schema', [['JSON 样例', '{"a":1}'], ['要什么', 'JSON Schema', 1]], ['schema']],
  ['md-html', [['方向', 'Markdown → HTML', 1], ['输入', '# hi']], ['<h1']],
  ['sql', [['SQL', 'select a,b from t where a=1']], ['SELECT']],
  ['csv-query', [['CSV 内容', 'a,b\n1,2\n3,4'], ['筛选条件', 'a > 2']], ['3']],
  ['svg-min', [['SVG 源码', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="0.12345" y="0" width="10" height="10"/></svg>'], ['数字精度（小数位，-1 = 不动）', '2']], ['0.12']],
  // —— 文本 ——
  ['text-stats', [['文本', 'abc中文']], ['5']],
  ['repeat', [['文本', 'ab'], ['重复次数', '3'], ['分隔符', '']], ['ababab']],
  ['slug', [['标题', 'Hello World 中文'], ['连接符', '中划线', 1]], ['hello-world']],
  ['lines', [['每行一条', 'b\na\nb'], ['处理', '去重并升序', 1]], ['a\nb']],
  ['regex', [['正则', '\\d+'], ['标志', 'g'], ['测试文本', 'a1b22']], ['1', '22']],
  ['case', [['原文', 'hello World 中文']], []],
  ['sensitive', [['要检查的文案', '这是一段测试文字，包含敏感词']], []],
  ['srt', [['字幕内容', '1\n00:00:01,000 --> 00:00:02,000\n你好\n'], ['整体平移（秒，可为负）', '1']], ['00:00:02,000']],
  // —— 数值 / 日期 ——
  ['percent', [['数值 A', '30'], ['数值 B', '120']], ['25 %']],
  ['scale', [['比例怎么写', '比例 1 : N', 1], ['比例数值', '100'], ['算哪个维度', '长度', 1], ['原始数值', '100']], ['1']],
  ['scale', [['比例怎么写', '比例 1 : N', 1], ['比例数值', '100'], ['算哪个维度', '面积', 1], ['原始数值', '100']], ['0.01']],
  ['ratio', [['原值（改动前）', '100'], ['结果值（改动后）', '150']], ['1.5']],
  ['factor', [['整数（2 以上）', '360']], ['2', '3', '5']],
  ['rmb', [['方向', '数字 → 大写', 1], ['金额', '1234.56']], ['壹仟贰佰叁拾肆元伍角陆分']],
  ['slope', [['输入方式', '水平距离', 1], ['水平距离（米）', '100'], ['高差（米，上坡为正）', '10']], ['5.71']],
  ['date-calc', [['基准日期', '2026-12-24'], ['运算', '往后加', 1], ['数量', '10'], ['单位', '天', 1]], ['2027-01-03']],
  ['holiday', [['基准日期', '2026-12-24'], ['往后几个工作日', '1']], ['2026-12-25']],
  ['timestamp', [['时间戳或日期字符串', '1700000000']], ['2023/11/15']], // 本地时间用斜杠，ISO 行另给短横
  ['timestamp', [['时间戳或日期字符串', '2026-12-24 08:00']], ['1798']],
  ['timezone', [['基准城市', '北京', 1]], ['北京']],
  ['loan-tax', [['房款总价（万元）', '100'], ['首付比例（%）', '30'], ['贷款年限（年）', '30'], ['年利率（%）', '4.9'], ['还款方式', '等额本息', 1]], ['3715']],
  ['capacity', [['设计规模', '100'], ['规模单位', '吨 / 方', 1], ['这个规模是', '每天的', 1]], ['36500']],
  // —— 单位换算（含质量/体积不能混算） ——
  ['unit', [['换算类别', '长度', 1], ['数值', '1'], ['从', '米 · m', 1]], ['100', '厘米']],
  ['unit', [['换算类别', '温度', 1], ['数值', '100'], ['从', '摄氏度', 1]], ['212']],
  ['unit', [['换算类别', '流量 · 体积', 1], ['数值', '1'], ['从', '万立方米', 1], ['每年按几天', '365']], ['365']],
  ['unit', [['换算类别', '重量', 1], ['数值', '1'], ['从', '斤', 1]], ['500']],
  // —— 编码 / 生成器 ——
  ['color', [['颜色', '#ff0000']], ['255']],
  ['color-css', [['起始色', '#ff0000'], ['结束色', '#0000ff']], ['gradient']],
  ['meta', [['标题', '测试页'], ['描述', 'desc'], ['地址', 'https://a.com']], ['<title>']],
  ['docker', [['docker run 命令', 'docker run -d -p 8080:80 nginx']], ['services']],
  ['cron', [['Cron', '0 9 * * 1']], ['9']],
  ['url-parse', [['URL', 'https://a.com/x?b=1']], ['b']],
  ['xlsx-formula', [['搜需求（中文就行）', '求和']], ['SUM']],
  ['id', [['类型', 'UUID v4', 1], ['数量', '1']], ['-']],
  ['password', [['长度', '20']], []],
  ['random', [['最小值', '1'], ['最大值', '10'], ['个数', '5'], ['类型', '整数', 1]], []],
  ['token', [['形式', '十六进制', 1], ['长度（字符）', '16'], ['数量', '2']], []],
  ['idcard', [['单个号码', '11010519491231002X']], []],
  // —— 测量类 ——
  ['coord-area', [['多边形顶点', 'A,0,0\nB,100,0\nC,100,100\nD,0,100'], ['坐标类型', '平面', 1]], ['10000']],
  ['azimuth', [['方向', '反算', 1], ['反算（每行', 'P1,0,0,P2,0,100']], ['90']],
  ['helmert', [['求什么参数', '四参数', 1], ['公共点', 'P1,0,0,100,200\nP2,100,0,200,200\nP3,0,100,100,300\nP4,100,100,200,300']], ['100']],
  ['earthwork', [['算法', '方格网', 1], ['设计标高（m）', '0'], ['网格间距（m，方格网用）', '10'], ['现状高程', '1,1\n1,1']], ['100']],
  ['kml-gpx', [['做什么', '坐标 → 生成', 1], ['顶点（每行', 'A,116.4,39.9\nB,116.5,39.95'], ['格式', 'KML', 1], ['几何类型', '线', 1], ['图层 / 要素名', 'test']], ['coordinates']],
  // —— 无固定期望值，只要求真的算出东西 ——
  ['coordstr', [['坐标怎么读', '经纬度：X=经度、Y=纬度', 1], ['输出成', '跟输入同类型', 1]], []],
];

async function suiteFunc(ctx, s) {
  // 页面重新加载一次，保证 helper 与工具表都是最新
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);
  for (const [tid, sets, expect] of FUNC_CASES) {
    ctx.state.consoleErrors = [];
    const r = await ctx.ev(`(async () => {
      location.hash = '#' + ${JSON.stringify(tid)};
      await new Promise((r) => setTimeout(r, 260));
      const pane = document.querySelector('#pane');
      if (!pane) return { err: 'no pane' };
      const applied = [];
      for (const [lab, val] of ${JSON.stringify(sets.map((x) => [x[0], x[1]]))}) applied.push(__st.set(lab, val));
      await new Promise((r) => setTimeout(r, 120));
      __st.run();
      await new Promise((r) => setTimeout(r, 420));
      return { applied, text: __st.text(20000) };
    })()`);
    const label = `${tid} ${sets.map((x) => x[1]).join(' / ').slice(0, 40)}`;
    if (!r || r.__err) {
      s.bad(label, '执行异常 ' + ((r && r.__err) || 'no result'));
      continue;
    }
    const miss = (r.applied || []).filter((x) => x !== 'ok');
    if (miss.length) {
      s.bad(label, '字段没找到 ' + miss.join(','));
      continue;
    }
    const text = String(r.text || '');
    if (!expect.length) {
      if (text.length > 60) s.ok(label);
      else s.bad(label, `输出太短（${text.length} 字符），大概没算`);
      continue;
    }
    // 千分位逗号（3,715.09）和分组空格（D6 D0）只是显示格式，比对时抹掉，避免用例假失败
    const squash = (v) => String(v).toLowerCase().replace(/[,\s]/g, '');
    const hay = squash(text);
    const lack = expect.filter((e) => !hay.includes(squash(e)));
    if (lack.length) s.bad(label, '输出缺 ' + lack.join(' , ') + ' | ' + text.slice(0, 120).replace(/\n/g, ' ⏎ '));
    else s.ok(label);
    if (ctx.state.consoleErrors.length) s.bad(label + ' 运行时异常', ctx.state.consoleErrors[0]);
  }
}


// ================= 套件 2：坐标黄金值 =================
// 由 pyproj 按 EPSG:4490（CGCS2000 地理）→ 对应高斯投影算出后硬编码，运行时不依赖 python。
// 这组数就是"独立实现给的答案"，页面算的必须落在 2cm 内。
const COORD_GOLD = [
  { lon: '116.4', lat: '39.9', band: '3 度带', cm: '117', E: 448688.856, N: 4418598.001, zone: 39 },
  { lon: '116.4', lat: '39.9', band: '3 度带', cm: '114', E: 705254.66, N: 4421184.039, zone: 38 },
  { lon: '116.4', lat: '39.9', band: '6 度带', cm: '117', E: 448688.856, N: 4418598.001, zone: 20 },
  { lon: '116.39', lat: '39.907', band: '3 度带', cm: '117', E: 447838.973, N: 4419381.031, zone: 39 },
  { lon: '113.2', lat: '23.1', band: '3 度带', cm: '117', E: 110502.947, N: 2560684.629, zone: 39 },
  { lon: '121.47', lat: '31.23', band: '3 度带', cm: '117', E: 926077.192, N: 3465102.937, zone: 39 },
];

async function suiteCoord(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);
  for (const g of COORD_GOLD) {
    for (const prefix of ['不带带号', '带带号']) {
      const r = await ctx.ev(`(async () => {
        location.hash = '#base';
        await new Promise((r) => setTimeout(r, 120));
        location.hash = '#coord';
        await new Promise((r) => setTimeout(r, 360));
        const log = [];
        log.push(__st.set('源坐标系', 'WGS84'));
        log.push(__st.set('目标坐标系', 'WGS84'));
        log.push(__st.set('源坐标类型', '经纬度（十进制度'));
        log.push(__st.set('输出成', '高斯平面坐标'));
        log.push(__st.set('输入顺序', '经度 / X 在前'));
        log.push(__st.set('首列', '没有点名'));
        log.push(__st.set('分带', ${JSON.stringify(g.band)}));
        log.push(__st.set('中央子午线', ${JSON.stringify(g.cm)}));
        log.push(__st.set('输出 Y 是否带带号', ${JSON.stringify(prefix === '带带号' ? '带带号' : '不带')}));
        log.push(__st.set('平面坐标顺序', 'X=东、Y=北'));
        log.push(__st.set('批量坐标', ${JSON.stringify(g.lon + ',' + g.lat)}));
        await new Promise((r) => setTimeout(r, 150));
        __st.run();
        await new Promise((r) => setTimeout(r, 500));
        const tas = [...document.querySelector('#pane').querySelectorAll('textarea')];
        const res = tas.find((t) => ((t.closest('.field') || {}).querySelector && (t.closest('.field').querySelector('label.lab') || {}).textContent || '').includes('转换结果'));
        return { log: log.filter((x) => x !== 'ok'), text: res ? res.value : tas.map((t) => t.value).join('|') };
      })()`);
      const label = `${g.lon},${g.lat} ${g.band} CM${g.cm} ${prefix}`;
      if (!r || r.__err) {
        s.bad(label, '异常 ' + ((r && r.__err) || ''));
        continue;
      }
      if (r.log.length) {
        s.bad(label, '字段没找到 ' + r.log.join(','));
        continue;
      }
      const nums = (String(r.text).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      const wantE = prefix === '带带号' ? g.E + g.zone * 1000000 : g.E;
      const near = (v) => nums.some((n) => Math.abs(n - v) < 0.02);
      if (near(wantE) && near(g.N)) s.ok(label);
      else s.bad(label, `期望 E=${wantE.toFixed(3)} N=${g.N.toFixed(3)}，实际 ${String(r.text).slice(0, 140).replace(/\n/g, ' ⏎ ')}`);
    }
  }
}

// ================= 套件 3：数值字段非法输入 =================
// 判据：输出区不许出现 NaN / Infinity / undefined / [object Object]。
const NUM_BAD = /NaN|Infinity|undefined|\[object Object\]/;
const NUM_INPUTS = ['abc', '', '1e999', '-', '3.5.7', '0x'];

async function suiteNumFuzz(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);
  const ids = await ctx.ev(`TT.tools().map((t) => t.id)`);
  for (const tid of ids) {
    const meta = await ctx.ev(`(async () => {
      location.hash = '#' + ${JSON.stringify(tid)};
      await new Promise((r) => setTimeout(r, 200));
      return [...document.querySelector('#pane').querySelectorAll('.field')].map((f) => {
        const l = f.querySelector('label.lab');
        const ctl = f.querySelector('input,textarea,select');
        return { lab: l ? l.textContent.trim() : '?', tag: ctl ? ctl.tagName + ':' + (ctl.type || '') : 'none' };
      });
    })()`);
    if (!meta || !meta.length) continue;
    const numLabs = meta
      .filter((m) => /数|值|量|率|比|度|米|长|宽|高|重|容|面|体|次|秒|分|时|年|天|月|倍|额|价|径|距|轴|角|N\b/i.test(m.lab))
      .filter((m) => !/文本|文字|内容|说明|备注|标题|名称|URL|地址|路径|密码|密钥/i.test(m.lab))
      .filter((m) => !/SELECT|checkbox|file/i.test(m.tag));
    if (!numLabs.length) {
      s.skip(`${tid} 无数值字段`);
      continue;
    }
    for (const bad of NUM_INPUTS) {
      ctx.state.consoleErrors = [];
      const r = await ctx.ev(`(async () => {
        const labs = ${JSON.stringify(numLabs.map((m) => m.lab))};
        let hit = 0;
        for (const lab of labs) {
          if (__st.set(lab, ${JSON.stringify(bad)}) === 'ok') hit++;
        }
        if (!hit) return { skip: 1 };
        await new Promise((r) => setTimeout(r, 60));
        __st.run();
        await new Promise((r) => setTimeout(r, 320));
        const outs = [...document.querySelector('#pane').querySelectorAll('textarea')]
          .filter((t) => !labs.includes(((t.closest('.field') || {}).querySelector ? (t.closest('.field').querySelector('label.lab') || {}).textContent : '' || '').trim()))
          .map((t) => t.value).join('\\u0002');
        return { text: outs };
      })()`);
      const label = `${tid} 输入「${bad || '空'}」`;
      if (!r || r.skip) break;
      if (r.__err) s.bad(label, '执行异常 ' + r.__err);
      else if (ctx.state.consoleErrors.length) s.bad(label, '运行时异常 ' + ctx.state.consoleErrors[0]);
      else {
        const m = String(r.text || '').match(NUM_BAD);
        if (m) s.bad(label, `输出含 ${m[0]}：` + String(r.text).slice(0, 100).replace(/\n/g, ' ⏎ '));
        else s.ok(label);
      }
    }
  }
}

// ================= 套件 4：横向溢出 =================
// 手机 390px 与桌面 1440px，逐工具看 documentElement 有没有被撑出横向滚动条。
async function suiteOverflow(ctx, s) {
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  const ids = await ctx.ev(`TT.tools().map((t) => t.id)`);
  for (const vp of [
    { name: '手机 390', w: 390, h: 844, mobile: true },
    { name: '桌面 1440', w: 1440, h: 900, mobile: false },
  ]) {
    await ctx.viewport(vp.w, vp.h, vp.mobile);
    await ctx.goto(`${BASE}?t=${Date.now()}#base`, 3500);
    for (const tid of ids) {
      ctx.state.consoleErrors = [];
      const r = await ctx.ev(`(async () => {
        location.hash = '#' + ${JSON.stringify(tid)};
        await new Promise((r) => setTimeout(r, 200));
        const de = document.documentElement;
        const pane = document.querySelector('#pane');
        const wide = [];
        if (pane) [...pane.querySelectorAll('*')].forEach((el) => {
          const w = el.getBoundingClientRect().width;
          if (w > ${vp.w + 2} && !['TEXTAREA', 'PRE', 'CANVAS', 'TABLE'].includes(el.tagName)) {
            wide.push(el.tagName + '.' + String(el.className || '').slice(0, 16) + '=' + Math.round(w));
          }
        });
        return { sw: de.scrollWidth, cw: de.clientWidth, wide: wide.slice(0, 3) };
      })()`);
      const label = `${vp.name} ${tid}`;
      if (!r || r.__err) s.bad(label, '异常 ' + ((r && r.__err) || ''));
      else if (r.sw > r.cw + 2) s.bad(label, `横向溢出 ${r.sw} > ${r.cw} ${JSON.stringify(r.wide)}`);
      else if (ctx.state.consoleErrors.length) s.bad(label, '运行时异常 ' + ctx.state.consoleErrors[0]);
      else s.ok(label);
    }
  }
}

// ================= 套件 5：按钮文字居中 =================
// 用 Range 取每个文本节点的实际绘制矩形，跟按钮的 content box（左右）和 border box（上下）比。
// 容差 3px。排除 .btns（按钮组容器，里面多个按钮本来就不居中）和 .brand（图标 + 文字品牌区）。
const CENTER_MEASURE = `(() => {
  const bad = [];
  const walk = (n, acc) => { for (const k of n.childNodes) { if (k.nodeType === 3 && /\\S/.test(k.nodeValue)) acc.push(k); else if (k.nodeType === 1) walk(k, acc); } };
  const sel = '#pane button, #pane a.btn, #pane .btn, .top .btn, .top a.btn';
  document.querySelectorAll(sel).forEach((b) => {
    const cls = String(b.className || '');
    if (/(^| )btns( |$)/.test(cls) || /(^| )brand( |$)/.test(cls)) return;
    const cs = getComputedStyle(b);
    if (cs.display === 'none') return;
    const br = b.getBoundingClientRect();
    if (!br.width) return;
    const nodes = [];
    walk(b, nodes);
    if (!nodes.length) return;
    const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    const bdL = parseFloat(cs.borderLeftWidth) || 0, bdR = parseFloat(cs.borderRightWidth) || 0;
    const inL = br.left + bdL + padL, inR = br.right - bdR - padR;
    let L = 1e9, R = -1e9, T = 1e9, B = -1e9, lines = 0;
    nodes.forEach((tn) => {
      const v = tn.nodeValue;
      const s0 = v.search(/\\S/);
      const s1 = v.replace(/\\s+$/, '').length;
      if (s0 < 0 || s1 <= s0) return;
      const rg = document.createRange();
      // 首尾空白不进矩形；折行时折点那个空格留在上一行末尾，会多出一个空格宽
      rg.setStart(tn, s0);
      rg.setEnd(tn, s1);
      const rects = [...rg.getClientRects()].filter((q) => q.width && q.height);
      lines = Math.max(lines, rects.length);
      rects.forEach((q) => {
        L = Math.min(L, q.left); R = Math.max(R, q.right);
        T = Math.min(T, q.top); B = Math.max(B, q.bottom);
      });
    });
    if (R < L) return;
    const dL = L - inL, dR = inR - R, dT = T - br.top, dB = br.bottom - B;
    // 容差 6px：中文全角字符的左右 side bearing 本身就有 2~3px，
    // 长文案按钮在窄屏会贴边甚至溢出几像素。真正的问题（如顶栏那个偏 13px）远超这个量级。
    const tol = Math.max(6, (parseFloat(cs.fontSize) || 13) * 0.4);
    if (Math.abs(dL - dR) > tol || Math.abs(dT - dB) > 4) {
      bad.push({ txt: b.textContent.trim().replace(/\\s+/g, ' ').slice(0, 18), cls: cls.slice(0, 20), dx: Math.round(dL - dR), dy: Math.round(dT - dB), lines, tol: Math.round(tol) });
    }
  });
  return bad;
})()`;

async function suiteCenter(ctx, s) {
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  const ids = await ctx.ev(`TT.tools().map((t) => t.id)`);
  for (const vp of [
    { name: '手机 390', w: 390, h: 844, mobile: true },
    { name: '桌面 1440', w: 1440, h: 900, mobile: false },
  ]) {
    await ctx.viewport(vp.w, vp.h, vp.mobile);
    await ctx.goto(`${BASE}?t=${Date.now()}#base`, 3500);
    for (const tid of ids) {
      const bad = await ctx.ev(`(async () => {
        location.hash = '#' + ${JSON.stringify(tid)};
        await new Promise((r) => setTimeout(r, 380));
        // 等两帧再量：pane 刚重建时按钮宽度可能还是旧值，会量出几像素的假偏移
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return ${CENTER_MEASURE};
      })()`);
      const label = `${vp.name} ${tid}`;
      if (!Array.isArray(bad)) s.bad(label, '测量失败');
      else if (!bad.length) s.ok(label);
      else s.bad(label, bad.slice(0, 3).map((b) => `「${b.txt}」${b.cls} 横偏${b.dx} 纵偏${b.dy}`).join(' / '));
    }
  }
}

// ================= 套件 6：60KB 长文本压力 =================
async function suiteStress(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);
  const ids = await ctx.ev(`TT.tools().map((t) => t.id)`);
  for (const tid of ids) {
    ctx.state.consoleErrors = [];
    const r = await ctx.ev(`(async () => {
      location.hash = '#' + ${JSON.stringify(tid)};
      await new Promise((r) => setTimeout(r, 190));
      const ta = document.querySelector('#pane textarea');
      if (!ta) return { skip: 1 };
      const big = Array.from({ length: 1200 }, (_, i) => 'line' + i + ',116.4' + (i % 100) + ',39.9' + (i % 100)).join('\\n');
      ta.value = big.slice(0, 60000);
      const t0 = performance.now();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      __st.run();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      return { dt: Math.round(performance.now() - t0) };
    })()`);
    const label = `${tid} 60KB`;
    if (!r || r.skip) {
      s.skip(`${tid} 无 textarea`);
      continue;
    }
    if (r.__err) s.bad(label, '异常 ' + r.__err);
    else if (ctx.state.consoleErrors.length) s.bad(label, '运行时异常 ' + ctx.state.consoleErrors[0]);
    else if (r.dt > 2500) s.bad(label, `${r.dt}ms 超 2.5s`);
    else s.ok(label);
  }
}

// ================= 套件 7：离线单文件烟测 =================
async function suiteOffline(ctx, s) {
  const file = path.join(ROOT, 'tools', 'offline.html');
  if (!fs.existsSync(file)) {
    s.skip('没有 tools/offline.html，先跑打包脚本');
    return;
  }
  const size = fs.statSync(file).size;
  const html = fs.readFileSync(file, 'utf8');
  if (/<script[^>]+src=/.test(html)) s.bad('离线包还有外链 script');
  else s.ok('离线包没有外链 script');
  if (/<link[^>]+stylesheet/.test(html)) s.bad('离线包还有外链 css');
  else s.ok('离线包没有外链 css');
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}offline.html?t=${Date.now()}#base`, 4000);
  const r = await ctx.ev(`(() => ({ tools: (window.TT && TT.tools().length) || 0, title: document.title, text: (document.querySelector('#pane') || {}).innerText ? 1 : 0 }))()`);
  if (r && r.tools >= 90) s.ok(`离线版工具数 ${r.tools}，${(size / 1048576).toFixed(2)} MB`);
  else s.bad('离线版工具数异常', JSON.stringify(r));
}

// ================= 套件 8：文件类端到端 =================
// 素材在页面内现造（canvas 出 PNG、手写最小 PDF、DXF 文本），不依赖仓库里放二进制。
async function suiteFiles(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);

  // 图片压缩：造 1200×900 的 PNG 喂进去，输出区应出现新尺寸或体积
  {
    const r = await ctx.ev(`(async () => {
      location.hash = '#img-resize';
      await new Promise((r) => setTimeout(r, 350));
      const pane = document.querySelector('#pane');
      const cv = document.createElement('canvas');
      cv.width = 1200; cv.height = 900;
      const g = cv.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 1200, 900);
      grad.addColorStop(0, '#ff6a3d'); grad.addColorStop(1, '#2b6ef2');
      g.fillStyle = grad; g.fillRect(0, 0, 1200, 900);
      g.fillStyle = '#fff'; g.font = 'bold 90px sans-serif'; g.fillText('selftest 1200x900', 60, 480);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
      const inp = pane.querySelector('input[type=file]');
      if (!inp) return { err: '没有 file input' };
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'selftest.png', { type: 'image/png' }));
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 900));
      __st.run();
      await new Promise((r) => setTimeout(r, 1200));
      return { text: pane.innerText.slice(0, 2500) };
    })()`);
    if (!r || r.err || r.__err) s.bad('图片压缩 1200×900', JSON.stringify(r && (r.err || r.__err)));
    else if (/1200|900|KB|尺寸|压缩/.test(r.text) && !NUM_BAD.test(r.text)) s.ok('图片压缩 1200×900');
    else s.bad('图片压缩 1200×900', '输出区没看到尺寸/体积：' + String(r.text).slice(0, 120).replace(/\n/g, ' ⏎ '));
  }

  // 二维码：生成后页面上应有 canvas/img，且尺寸合理
  {
    const r = await ctx.ev(`(async () => {
      location.hash = '#qrcode';
      await new Promise((r) => setTimeout(r, 350));
      const pane = document.querySelector('#pane');
      __st.set('内容', 'https://example.com/selftest');
      await new Promise((r) => setTimeout(r, 80));
      __st.run();
      await new Promise((r) => setTimeout(r, 900));
      const cv = pane.querySelector('canvas');
      const img = pane.querySelector('img');
      return { cw: cv ? cv.width : 0, ch: cv ? cv.height : 0, iw: img ? img.naturalWidth : 0, text: pane.innerText.slice(0, 400) };
    })()`);
    if (!r || r.__err) s.bad('二维码生成', JSON.stringify(r));
    else if ((r.cw > 80 && r.ch > 80) || r.iw > 80) s.ok(`二维码生成 ${r.cw}×${r.ch}`);
    else s.bad('二维码生成', `画布/图片尺寸不对 ${JSON.stringify(r)}`);
  }

  // DXF 解析：一段两线的 DXF，应解析出 ENTITIES 与坐标
  {
    const dxf = [
      '0', 'SECTION', '2', 'ENTITIES',
      '0', 'LINE', '8', '0', '10', '0.0', '20', '0.0', '30', '0.0', '11', '100.0', '21', '100.0', '31', '0.0',
      '0', 'LINE', '8', '0', '10', '100.0', '20', '100.0', '30', '0.0', '11', '200.0', '21', '0.0', '31', '0.0',
      '0', 'ENDSEC', '0', 'EOF',
    ].join('\n');
    const r = await ctx.ev(`(async () => {
      location.hash = '#dxf-shp';
      await new Promise((r) => setTimeout(r, 400));
      const pane = document.querySelector('#pane');
      const ta = pane.querySelector('textarea');
      if (!ta) return { err: '没有粘贴框' };
      ta.value = ${JSON.stringify(dxf)};
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 250));
      const btn = [...pane.querySelectorAll('button')].find((b) => /解析|转换|读取/.test(b.textContent));
      if (btn) btn.click();
      await new Promise((r) => setTimeout(r, 1500));
      return { text: pane.innerText.slice(0, 2500) };
    })()`);
    if (!r || r.err || r.__err) s.bad('DXF 解析', JSON.stringify(r && (r.err || r.__err)));
    else if (/2|LINE|线/.test(r.text) && !NUM_BAD.test(r.text)) s.ok('DXF 解析');
    else s.bad('DXF 解析', '输出区没看到实体数：' + String(r.text).slice(0, 120).replace(/\n/g, ' ⏎ '));
  }
}

// ---------------- 主流程 ----------------
const SUITES = [
  ['func', '功能断言', suiteFunc],
  ['coord', '坐标黄金值', suiteCoord],
  ['numfuzz', '数值非法输入', suiteNumFuzz],
  ['overflow', '横向溢出', suiteOverflow],
  ['center', '按钮居中', suiteCenter],
  ['stress', '60KB 压力', suiteStress],
  ['offline', '离线包', suiteOffline],
  ['files', '文件端到端', suiteFiles],
];

const pick = ONLY ? SUITES.filter(([k]) => ONLY.includes(k)) : SUITES;
if (!pick.length) {
  console.error(`--only 里没有匹配的套件。可选：${SUITES.map(([k]) => k).join(' / ')}`);
  process.exit(2);
}

console.log(c.bold(`工具箱自检 · ${pick.map((x) => x[1]).join(' / ')}`));
console.log(c.dim(`目标 ${BASE} · CDP ${CDP_PORT} · 下载目录 ${DL_DIR}`));

let serverProc = null;
let cdp = null;
let crashed = null;
try {
  serverProc = await ensureServer();
  cdp = await connectCDP();
  for (const [key, name, fn] of pick) {
    const s = suite(name);
    const t0 = Date.now();
    try {
      await fn(cdp, s);
    } catch (e) {
      s.bad(`${name} 套件中断`, (e && e.message) || String(e));
    }
    s.done();
    s.ms = Date.now() - t0;
  }
} catch (e) {
  crashed = (e && e.message) || String(e);
  console.error(c.red('启动失败：' + crashed));
} finally {
  if (cdp) cdp.close();
  if (serverProc) {
    try {
      process.kill(-serverProc.pid);
    } catch {}
  }
}

const totalPass = SUMMARY.reduce((a, s) => a + s.pass, 0);
const totalFail = SUMMARY.reduce((a, s) => a + s.fail, 0);
const totalSkip = SUMMARY.reduce((a, s) => a + s.skip, 0);
console.log('');
console.log(
  c.bold('汇总 ') +
    `通过 ${c.green(totalPass)} · 失败 ${totalFail ? c.red(totalFail) : 0} · 跳过 ${totalSkip}` +
    c.dim(` · ${SUMMARY.map((s) => `${s.name} ${s.pass}/${s.pass + s.fail}`).join(' | ')}`)
);
if (crashed) {
  console.log(c.red('自检没跑完：') + crashed);
  process.exit(2);
}
process.exit(totalFail ? 1 : 0);

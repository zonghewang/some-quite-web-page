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
import zlib from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FUNC_CASES, COORD_GOLD } from './selftest-cases.mjs';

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

  // 导出的文件名必须能看出「带不带号」：带号 → _GK_Zone_39，不带 → _GK_CM_117E。
  // 原来两种都写成 _GK117，用户下载下来根本分不清，也看不出坐标系与 .prj 是否对应。
  for (const round of [
    { prefix: '带带号', tag: '_GK_Zone_39', label: '导出名区分带号（带带号）' },
    { prefix: '不带', tag: '_GK_CM_117E', label: '导出名区分带号（不带带号）' },
  ]) {
    for (const f of fs.readdirSync(DL_DIR)) {
      try { fs.unlinkSync(path.join(DL_DIR, f)); } catch {}
    }
    const go = await ctx.ev(`(async () => {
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
      log.push(__st.set('分带', '3 度带'));
      log.push(__st.set('中央子午线', '117'));
      log.push(__st.set('输出 Y 是否带带号', ${JSON.stringify(round.prefix === '带带号' ? '带带号' : '不带')}));
      log.push(__st.set('批量坐标', '116.4,39.9'));
      await new Promise((r) => setTimeout(r, 150));
      __st.run();
      await new Promise((r) => setTimeout(r, 500));
      const btn = [...document.querySelectorAll('#pane button')].find((b) => b.textContent.includes('导出 SHP'));
      if (!btn) return { err: '没有导出 SHP 按钮' };
      btn.click();
      await new Promise((r) => setTimeout(r, 300));
      return { log: log.filter((x) => x !== 'ok') };
    })()`);
    if (!go || go.err || go.__err || go.log.length) {
      s.bad(round.label, JSON.stringify(go));
      continue;
    }
    const zipPath = await waitFile(DL_DIR, '.zip', 12000);
    if (!zipPath) {
      s.bad(round.label, '12 秒内没等到 zip 下载');
      continue;
    }
    /* 不钉死基准名：这轮测试的源和目标都设成 WGS84，前缀是 WGS1984 而不是 CGCS2000。
       要钉的是「标签 + 后缀」这段，基准名跟着用户选的目标坐标系走。 */
    const base = path.basename(zipPath);
    if (base.endsWith(round.tag + '_shp.zip')) s.ok(`${round.label}：${base}`);
    else s.bad(round.label, `文件名应以 ${round.tag}_shp.zip 结尾，实际 ${base}`);
  }

  // 1225b：四参数（平面）。只吃平面、只出平面；带号前缀必须在平移算完之后才拼
  //（先拼带号 = 给平移量加 10⁶ 量级）。
  // 参数与期望值来自一套独立实现：α=45″、ppm=−8.5 都带符号，
  // 把 a/b 写反、把 ppm 当米、把旋转当弧度、把带号先拼，都会立刻偏出去。
  const F4_PRM = { dx: '-1234.567', dy: '2345.678', rot: '0°0′45″', ppm: '-8.5' };
  const F4_PTS = [
    { src: ['4210000.000', '512000.000'], x: 4208617.848, y: 515259.786 },
    { src: ['4215000.000', '517000.000'], x: 4213616.714, y: 520260.834 },
    { src: ['4200000.000', '500000.000'], x: 4198620.551, y: 503257.706 },
  ];
  for (const round of [
    { label: '四参数 平面直转（不带带号）', inZone: '不带带号', outZone: '不带' },
    { label: '四参数 带号进出（39 带）', inZone: '已带带号', outZone: '带带号' },
  ]) {
    const batch = F4_PTS
      .map((p) => p.src[0] + ',' + (round.inZone === '已带带号' ? '39' + p.src[1] : p.src[1]))
      .join('\n');
    const r = await ctx.ev(`(async () => {
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#coord';
      await new Promise((r) => setTimeout(r, 360));
      const log = [];
      log.push(__st.set('源坐标类型', '高斯平面'));
      log.push(__st.set('输出成', '高斯平面'));
      log.push(__st.set('分带', '3 度带'));
      log.push(__st.set('中央子午线', '117'));
      log.push(__st.set('平面坐标顺序', 'X=北、Y=东'));
      log.push(__st.set('首列', '没有点名'));
      log.push(__st.set('输入 Y 是否已带带号', ${JSON.stringify(round.inZone)}));
      log.push(__st.set('输出 Y 是否带带号', ${JSON.stringify(round.outZone)}));
      log.push(__st.set('基准转换', '四参数'));
      await new Promise((r) => setTimeout(r, 120));
      log.push(__st.set('dx', ${JSON.stringify(F4_PRM.dx)}));
      log.push(__st.set('dy', ${JSON.stringify(F4_PRM.dy)}));
      log.push(__st.set('旋转', ${JSON.stringify(F4_PRM.rot)}));
      log.push(__st.set('比例因子', ${JSON.stringify(F4_PRM.ppm)}));
      log.push(__st.set('批量坐标', ${JSON.stringify(batch)}));
      await new Promise((r) => setTimeout(r, 150));
      __st.run();
      await new Promise((r) => setTimeout(r, 400));
      const tas = [...document.querySelector('#pane').querySelectorAll('textarea')];
      const res = tas.find((t) => ((t.closest('.field') || {}).querySelector && (t.closest('.field').querySelector('label.lab') || {}).textContent || '').includes('转换结果'));
      return { log: log.filter((x) => x !== 'ok'), text: res ? res.value : tas.map((t) => t.value).join('|') };
    })()`);
    if (!r || r.__err || r.log.length) {
      s.bad(round.label, JSON.stringify(r));
      continue;
    }
    const lines = String(r.text).trim().split('\n').filter(Boolean);
    let whip = null;
    F4_PTS.forEach((p, i) => {
      if (whip) return;
      const nums = ((lines[i] || '').match(/-?\d+\.\d+/g) || []).map(Number);
      const wantY = round.outZone === '带带号' ? 39e6 + p.y : p.y;
      if (nums.length < 2 || Math.abs(nums[0] - p.x) > 0.02 || Math.abs(nums[1] - wantY) > 0.02) {
        whip = `第 ${i + 1} 行期望 x=${p.x.toFixed(3)} y=${wantY.toFixed(3)}，实际 ${lines[i] || '(空)'}`;
      }
    });
    if (whip) s.bad(round.label, whip);
    else s.ok(round.label);
  }

  // 四参数给了经纬度输入就该拦住，而不是照算出一堆偏出去的平面值
  {
    const r = await ctx.ev(`(async () => {
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#coord';
      await new Promise((r) => setTimeout(r, 360));
      __st.set('源坐标类型', '经纬度（十进制度）');
      __st.set('输出成', '经纬度（十进制度）');
      __st.set('基准转换', '四参数');
      await new Promise((r) => setTimeout(r, 120));
      __st.set('批量坐标', '116.4,39.9');
      await new Promise((r) => setTimeout(r, 150));
      __st.run();
      await new Promise((r) => setTimeout(r, 300));
      const tas = [...document.querySelector('#pane').querySelectorAll('textarea')];
      const res = tas.find((t) => ((t.closest('.field') || {}).querySelector && (t.closest('.field').querySelector('label.lab') || {}).textContent || '').includes('转换结果'));
      return { res: res ? res.value : '', tip: document.querySelector('#pane').innerText || '' };
    })()`);
    const empty = !String((r || {}).res || '').trim();
    const hint = String((r || {}).tip || '').includes('只能吃平面坐标');
    if (empty && hint) s.ok('四参数 拒收经纬度输入');
    else s.bad('四参数 拒收经纬度输入', `结果应空且带提示，实际 res="${String((r || {}).res || '').slice(0, 60)}" hint=${hint}`);
  }
}

// ================= 套件：CFG / INI ↔ JSON 往返 =================
// 判据不是「点了有反应」，是往返一遍必须回到原对象：
// CFG → JSON → CFG → JSON，两次 JSON 深度相等。这类转换器最容易出的错
// 恰恰是往返才暴露的（顶层标量位置、前导零被当数字、路径被当转义、井号被当注释）。
const CFG_SRC = [
  '; 注释行',
  'app_name = "Demo Tool"',
  'version = 1',
  '',
  '[server]',
  'host = 0.0.0.0',
  'port = 8080',
  'timeout = 30.5',
  'debug = false',
  '',
  '[server.tls]',
  'enabled = true',
  'cert = "C:\\temp\\a.pem"',
  '',
  '[client]',
  'theme = dark        ; 行尾注释',
  'color = #4f8cff',
  'nick = 0012',
  '',
  '[plugin]',
  'addons = author',
  'addons = backup',
  'enable_debug',
].join('\n');

function deepEq(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEq(a[k], b[k]));
  }
  return false;
}

async function suiteCfg(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);
  ctx.state.consoleErrors = [];

  const pass = async (dir, input) => {
    const r = await ctx.ev(`(async () => {
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#cfg-json';
      await new Promise((r) => setTimeout(r, 380));
      const log = [];
      log.push(__st.set('方向', ${JSON.stringify(dir)}));
      log.push(__st.set('值的类型', '自动推断'));
      log.push(__st.set('输入', ${JSON.stringify(input)}));
      await new Promise((r) => setTimeout(r, 220));
      const tas = [...document.querySelector('#pane').querySelectorAll('textarea')];
      const lab = (t) => ((t.closest('.field') || {}).querySelector && (t.closest('.field').querySelector('label.lab') || {}).textContent || '');
      const o = tas.find((t) => lab(t).includes('输出'));
      return { log: log.filter((x) => x !== 'ok'), out: o ? o.value : '' };
    })()`);
    if (!r || r.__err || r.log.length) throw new Error(JSON.stringify(r));
    return r.out;
  };

  let j1, o1;
  try {
    j1 = await pass('CFG / INI', CFG_SRC);
    o1 = JSON.parse(j1);
  } catch (e) {
    s.bad('CFG → JSON', String(e.message || e).slice(0, 200) + ' | ' + String(j1 || '').slice(0, 140).replace(/\n/g, ' ⏎ '));
    return;
  }

  const checks = [
    ['port 是数字 8080', o1.server && o1.server.port === 8080],
    ['timeout 是数字 30.5', o1.server && o1.server.timeout === 30.5],
    ['debug 是布尔 false', o1.server && o1.server.debug === false],
    ['nick 保住前导零 "0012"', o1.client && o1.client.nick === '0012'],
    ['路径里的 \\t 没被当转义', o1.server && o1.server.tls && o1.server.tls.cert === 'C:\\temp\\a.pem'],
    ['color 的 # 没被当注释', o1.client && o1.client.color === '#4f8cff'],
    ['行尾 ; 注释已切掉', o1.client && o1.client.theme === 'dark'],
    ['重复键合成数组', o1.plugin && Array.isArray(o1.plugin.addons) && o1.plugin.addons.join(',') === 'author,backup'],
    ['裸指令按 true', o1.plugin && o1.plugin.enable_debug === true],
    ['[server.tls] 拆成嵌套', !!(o1.server && o1.server.tls)],
  ];
  const whip = checks.filter(([, ok]) => !ok).map(([n]) => n);
  if (whip.length) s.bad('CFG → JSON 关键值', '不符：' + whip.join('、') + ' | ' + j1.slice(0, 200).replace(/\n/g, ' ⏎ '));
  else s.ok(`CFG → JSON 关键值（${checks.length} 项：类型 / 前导零 / 路径 / 注释 / 重复键）`);

  // 往返：JSON → CFG → JSON，两次结果必须完全一样
  let cfg2, o3;
  try {
    cfg2 = await pass('JSON → CFG', j1);
    o3 = JSON.parse(await pass('CFG / INI', cfg2));
  } catch (e) {
    s.bad('往返 CFG→JSON→CFG→JSON', String(e.message || e).slice(0, 200));
    return;
  }
  if (deepEq(o1, o3)) s.ok('往返无损：CFG → JSON → CFG → JSON');
  else s.bad('往返无损', '第二次 JSON 与第一次不一致：' + JSON.stringify(o3).slice(0, 300));

  // 顶层标量必须排在第一个 [段] 之前，否则读回来会挂到那个段下面
  const li = cfg2.split('\n');
  const headAt = li.findIndex((l) => l.trim().startsWith('['));
  const scalAt = li.findIndex((l) => /^[A-Za-z_][\w.\-]*\s*=/.test(l));
  if (headAt > 0 && scalAt >= 0 && scalAt < headAt) s.ok('JSON → CFG：顶层标量写在第一个段之前');
  else s.bad('JSON → CFG 顺序', `段头在第 ${headAt + 1} 行、首个顶层标量在第 ${scalAt + 1} 行（标量必须靠前）`);

  if (ctx.state.consoleErrors.length) s.bad('cfg 套件运行时异常', ctx.state.consoleErrors[0]);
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


// ================= 套件 9：DXF → SHP 导出（解二进制，不只看屏幕） =================
// SHP 的带号问题肉眼在页面上看不出来：屏幕上 X 是 8 位、文件里可能是 6 位，
// .prj 声明的 False_Easting 也可能跟数据对不上。这里把导出的 zip 解开、
// 读 .shp 文件头（shapeType + bbox）和 .prj 的 False_Easting，两边必须自洽。
function readZip(file) {
  const b = fs.readFileSync(file);
  let eocd = -1;
  for (let i = b.length - 22; i >= 0; i--) {
    if (b.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('不是 zip 文件');
  const cnt = b.readUInt16LE(eocd + 10);
  let p = b.readUInt32LE(eocd + 16);
  const out = {};
  for (let i = 0; i < cnt; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('中央目录损坏');
    const method = b.readUInt16LE(p + 10);
    const csize = b.readUInt32LE(p + 20);
    const nlen = b.readUInt16LE(p + 28);
    const elen = b.readUInt16LE(p + 30);
    const clen = b.readUInt16LE(p + 32);
    const lho = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nlen);
    const dStart = lho + 30 + b.readUInt16LE(lho + 26) + b.readUInt16LE(lho + 28);
    const raw = b.slice(dStart, dStart + csize);
    out[name] = method === 0 ? raw : zlib.inflateRawSync(raw);
    p += 46 + nlen + elen + clen;
  }
  return out;
}

function readShpHead(buf) {
  if (buf.readInt32BE(0) !== 9994) throw new Error('不是 shp（文件码不对）');
  return {
    shapeType: buf.readInt32LE(32),
    xmin: buf.readDoubleLE(36),
    ymin: buf.readDoubleLE(44),
    xmax: buf.readDoubleLE(52),
    ymax: buf.readDoubleLE(60),
  };
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;

async function waitFile(dir, ext, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const hit = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(ext) && !f.endsWith('.crdownload'));
    if (hit.length) return path.join(dir, hit.sort((a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs)[0]);
    await wait(250);
  }
  return null;
}

// 一段两线的 DXF：线 X 448000→448100、Y 4418000→4418100；折线在 448200~448300
const DXF_SAMPLE = [
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LINE', '8', '0', '10', '448000.0', '20', '4418000.0', '11', '448100.0', '21', '4418100.0',
  '0', 'LWPOLYLINE', '8', '0', '90', '3', '70', '1',
  '10', '448200.0', '20', '4418000.0',
  '10', '448300.0', '20', '4418000.0',
  '10', '448250.0', '20', '4418100.0',
  '0', 'ENDSEC', '0', 'EOF',
].join('\n');

async function suiteShp(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#dxf-shp`);
  await installHelper(ctx.ev);
  const parsed = await ctx.ev(`(async () => {
    const f = __st.find('或者把 DXF');
    if (!f) return { err: '没有粘贴框' };
    const ta = f.querySelector('textarea');
    ta.value = ${JSON.stringify(DXF_SAMPLE)};
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    const log = [];
    log.push(__st.set('投影', '高斯-克吕格 3 度带'));
    log.push(__st.set('带号', '39'));
    log.push(__st.set('中央子午线', '117'));
    await new Promise((r) => setTimeout(r, 250));
    const btn = [...document.querySelectorAll('#pane button')].find((b) => b.textContent.includes('解析这段文本'));
    if (btn) btn.click();
    await new Promise((r) => setTimeout(r, 900));
    return { log: log.filter((x) => x !== 'ok'), text: document.querySelector('#pane').innerText.slice(0, 1500) };
  })()`);
  if (!parsed || parsed.err || parsed.__err) {
    s.bad('DXF 解析', JSON.stringify(parsed && (parsed.err || parsed.__err)));
    return;
  }
  if (parsed.log.length) s.bad('DXF 解析', '字段没找到 ' + parsed.log.join(','));
  else if (/2\s*个?要素|要素\s*2|实线|折线/.test(parsed.text)) s.ok('DXF 解析出 2 个要素');
  else if (/要素/.test(parsed.text)) s.ok('DXF 解析出要素');
  else s.bad('DXF 解析', '输出区没提到要素：' + String(parsed.text).slice(0, 140).replace(/\n/g, ' ⏎ '));

  // 两轮导出：带带号 / 不带带号，看 .shp 的 bbox 与 .prj 的 False_Easting 是否都跟着变
  for (const round of [
    { mode: '确实带带号', name: '带带号', wantXmin: 39448000, wantFE: 39500000, wantTag: '_GK_Zone_39' },
    { mode: '不带带号', name: '不带带号', wantXmin: 448000, wantFE: 500000, wantTag: '_GK_CM_117E' },
  ]) {
    for (const f of fs.readdirSync(DL_DIR)) {
      try {
        fs.unlinkSync(path.join(DL_DIR, f));
      } catch {}
    }
    const go = await ctx.ev(`(async () => {
      const log = [__st.set('东坐标里的带号', ${JSON.stringify(round.mode)})];
      await new Promise((r) => setTimeout(r, 300));
      const btn = [...document.querySelectorAll('#pane button')].find((b) => b.textContent.includes('导出 SHP'));
      if (!btn) return { err: '没有导出按钮' };
      btn.click();
      return { log: log.filter((x) => x !== 'ok') };
    })()`);
    const label = `DXF→SHP ${round.name}`;
    if (!go || go.err) {
      s.bad(label, JSON.stringify(go && go.err));
      continue;
    }
    const zipPath = await waitFile(DL_DIR, '.zip', 12000);
    if (!zipPath) {
      s.bad(label, '12 秒内没等到 zip 下载');
      continue;
    }
    try {
      const z = readZip(zipPath);
      const shpKey = Object.keys(z).find((k) => k.endsWith('.shp'));
      const prjKey = Object.keys(z).find((k) => k.endsWith('.prj'));
      if (!shpKey || !prjKey) {
        s.bad(label, 'zip 里缺 .shp 或 .prj：' + Object.keys(z).join(','));
        continue;
      }
      const head = readShpHead(z[shpKey]);
      const prj = z[prjKey].toString('utf8');
      const fe = Number((prj.match(/False_Easting",\s*([\d.]+)/) || [])[1]);
      const cm = Number((prj.match(/Central_Meridian",\s*([\d.]+)/) || [])[1]);
      if (head.shapeType !== 3) s.bad(label, 'shapeType 应为 3（折线），实际 ' + head.shapeType);
      else if (!near(head.xmin, round.wantXmin, 1)) s.bad(label, `.shp Xmin 应为 ${round.wantXmin}，实际 ${head.xmin}`);
      else if (!near(fe, round.wantFE, 1)) s.bad(label, `.prj False_Easting 应为 ${round.wantFE}，实际 ${fe}`);
      else if (!near(cm, 117, 0.01)) s.bad(label, `.prj Central_Meridian 应为 117，实际 ${cm}`);
      else if (!path.basename(zipPath).includes(round.wantTag)) s.bad(label, `文件名该含 ${round.wantTag}，实际 ${path.basename(zipPath)}`);
      else s.ok(`${label}：Xmin ${head.xmin} / FE ${fe} / CM ${cm}`);
    } catch (e) {
      s.bad(label, '解析导出文件失败：' + ((e && e.message) || e));
    }
  }
}

// ================= 套件 10：可逆性（脱敏 / AES / Base64） =================
async function suiteCrypto(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  await installHelper(ctx.ev);

  const OUT_BY_LABEL = `const outBy = (sub) => {
    const t = [...document.querySelectorAll('#pane textarea')].find((x) => ((x.closest('.field') || {}).querySelector ? ((x.closest('.field').querySelector('label.lab') || {}).textContent || '') : '').includes(sub));
    return t ? t.value : null;
  };`;

  // 坐标脱敏：同一密钥脱敏后再还原，必须一字不差回到原坐标
  {
    const r = await ctx.ev(`(async () => { ${OUT_BY_LABEL}
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#coord-mask';
      await new Promise((r) => setTimeout(r, 400));
      const log = [];
      log.push(__st.set('操作', '脱敏'));
      log.push(__st.set('坐标类型', '平面'));
      log.push(__st.set('密钥', 'selftest-123'));
      log.push(__st.set('坐标（每行', 'J1,500123.456,4001234.567\\nJ2,500223.456,4001334.567'));
      await new Promise((r) => setTimeout(r, 220));
      __st.run();
      await new Promise((r) => setTimeout(r, 350));
      const masked = outBy('结果');
      if (!masked) return { log: log.filter((x) => x !== 'ok').concat(['无结果']) };
      log.push(__st.set('操作', '还原'));
      log.push(__st.set('坐标（每行', masked));
      await new Promise((r) => setTimeout(r, 220));
      __st.run();
      await new Promise((r) => setTimeout(r, 350));
      return { log: log.filter((x) => x !== 'ok'), masked: masked.slice(0, 80), back: outBy('结果') };
    })()`);
    if (!r || r.__err) s.bad('坐标脱敏可逆', '异常 ' + ((r && r.__err) || ''));
    else if (r.log.length) s.bad('坐标脱敏可逆', '字段问题 ' + r.log.join(','));
    else if (/500123\.456/.test(r.back || '') && /4001234\.567/.test(r.back || '') && !/500123\.456/.test(r.masked || ''))
      s.ok('坐标脱敏可逆（脱敏后看不出原值，还原后一字不差）');
    else s.bad('坐标脱敏可逆', `masked=${r.masked} back=${String(r.back).slice(0, 80)}`);
  }

  // AES：加密 → 解密回到原文
  {
    const r = await ctx.ev(`(async () => { ${OUT_BY_LABEL}
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#aes';
      await new Promise((r) => setTimeout(r, 400));
      const log = [];
      log.push(__st.set('方向', '加密'));
      log.push(__st.set('密码', 'abcd1234'));
      log.push(__st.set('内容', 'hello 世界 123'));
      await new Promise((r) => setTimeout(r, 220));
      __st.run();
      await new Promise((r) => setTimeout(r, 900));
      const enc = outBy('结果');
      if (!enc) return { log: log.filter((x) => x !== 'ok').concat(['无密文']) };
      log.push(__st.set('方向', '解密'));
      log.push(__st.set('内容', enc));
      await new Promise((r) => setTimeout(r, 220));
      __st.run();
      await new Promise((r) => setTimeout(r, 1200));
      return { log: log.filter((x) => x !== 'ok'), encLen: enc.length, dec: outBy('结果') };
    })()`);
    if (!r || r.__err) s.bad('AES 往返', '异常 ' + ((r && r.__err) || ''));
    else if (r.log.length) s.bad('AES 往返', '字段问题 ' + r.log.join(','));
    else if (String(r.dec || '').includes('hello 世界 123')) s.ok(`AES 往返（密文 ${r.encLen} 字符）`);
    else s.bad('AES 往返', '解出来不对：' + String(r.dec).slice(0, 80));
  }

  // Base64 还原文件：给一段已知 Base64，页面应给出文件名与体积提示
  {
    const r = await ctx.ev(`(async () => {
      location.hash = '#base';
      await new Promise((r) => setTimeout(r, 120));
      location.hash = '#base64-file';
      await new Promise((r) => setTimeout(r, 400));
      __st.set('Base64', 'aGVsbG8gd29ybGQ=');
      await new Promise((r) => setTimeout(r, 200));
      __st.run();
      await new Promise((r) => setTimeout(r, 500));
      return { text: document.querySelector('#pane').innerText.slice(-400) };
    })()`);
    if (!r || r.__err) s.bad('Base64 还原文件', '异常 ' + ((r && r.__err) || ''));
    else if (/11\s*(B|字节)|\.bin|文件/.test(r.text)) s.ok('Base64 还原文件有反馈');
    else s.bad('Base64 还原文件', '没看到文件反馈：' + String(r.text).slice(0, 120).replace(/\n/g, ' ⏎ '));
  }
}


// ================= 套件 11：全工具烟测 =================
// 精确断言只覆盖了 71 个工具（有确定期望值的那些）。图片、二维码、PDF 这类拿不到
// 单值期望的，用这条兜底：每个工具打开都要渲染出内容、不抛异常、不把 NaN/undefined 漏到界面上。
async function suiteSmoke(ctx, s) {
  await ctx.viewport(1440, 900, false);
  await ctx.goto(`${BASE}?t=${Date.now()}#base`);
  const ids = await ctx.ev(`TT.tools().map((t) => t.id)`);
  for (const tid of ids) {
    ctx.state.consoleErrors = [];
    const r = await ctx.ev(`(async () => {
      location.hash = '#' + ${JSON.stringify(tid)};
      await new Promise((r) => setTimeout(r, 380));
      const pane = document.querySelector('#pane');
      if (!pane) return { err: 'pane 没渲染' };
      const txt = pane.innerText;
      return {
        len: txt.length,
        title: (pane.querySelector('h2') || {}).textContent || '',
        dirty: (txt.match(/NaN|undefined|\\[object Object\\]/) || [])[0] || '',
        blank: pane.querySelectorAll('input,textarea,select,button,canvas,table,img').length,
      };
    })()`);
    const label = `烟测 ${tid}`;
    if (!r || r.err || r.__err) s.bad(label, JSON.stringify(r && (r.err || r.__err)));
    else if (r.len < 40) s.bad(label, `内容太少（${r.len} 字符），大概没渲染`);
    else if (!r.blank) s.bad(label, '一个控件都没有');
    else if (r.dirty) s.bad(label, `界面出现 ${r.dirty}`);
    else if (ctx.state.consoleErrors.length) s.bad(label, '运行时异常 ' + ctx.state.consoleErrors[0]);
    else s.ok(label);
  }
}


// ================= 套件 12：遮罩层 =================
// 两层遮罩都要验：手机抽屉的 #scrim，和所有 .mask 弹窗（历史 / 导入 / 导出 / 二维码表 / PDF）。
// 1224l 的 bug 是点遮罩只关了抽屉、scrim 的 show 留着 —— 一层 z-index 29 的全屏遮罩把整页
// （连 ☰）都盖死，只能刷新。因此每条都同时断言「抽屉关」+「遮罩不可见」+「☰ 能再点」。
async function suiteOverlay(ctx, s) {
  const send = ctx.send;
  await ctx.viewport(390, 844, true);
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const click = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await wait(230);
  };
  const esc = async () => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await wait(230);
  };
  const at = (sel) => ctx.ev(`(() => {
    const n = document.querySelector(${JSON.stringify(sel)});
    if (!n) return null;
    n.scrollIntoView({ block: 'center' });
    const r = n.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  // 元素可能还没渲染出来（全量跑时机器负载高），找不到就等一会儿再试
  const clickSel = async (sel, tries = 3) => {
    for (let i = 0; i < tries; i++) {
      const c = await at(sel);
      if (c && !c.__err) { await click(c.x, c.y); return true; }
      await wait(350);
    }
    return false;
  };
  const clickText = async (txt) => {
    const c = await ctx.ev(`(() => {
      const b = [...document.querySelectorAll('button, .btn')].find((x) => x.textContent.trim() === ${JSON.stringify(txt)} && x.offsetParent);
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!c || c.__err) return false;
    await click(c.x, c.y);
    return true;
  };
  const state = () => ctx.ev(`(() => {
    const sc = document.querySelector('#scrim');
    const side = document.querySelector('#side');
    const masks = [...document.querySelectorAll('.mask')];
    const mb = document.querySelector('#menuBtn').getBoundingClientRect();
    const hit = document.elementFromPoint(mb.x + mb.width / 2, mb.y + mb.height / 2);
    return {
      sideOpen: side ? side.classList.contains('open') : false,
      scrimOn: sc ? getComputedStyle(sc).display !== 'none' : false,
      masks: masks.length,
      maskVisible: masks.some((m) => getComputedStyle(m).display !== 'none'),
      menuHittable: !!hit && (hit.id === 'menuBtn' || !!hit.closest('#menuBtn'))
    };
  })()`);

  await ctx.goto(`${BASE}?t=${Date.now()}#base64`);

  // ---- 抽屉：#scrim ----
  const drawer = async (label, closer, after) => {
    const opened = await clickSel('#menuBtn');
    if (!opened) { s.bad(label, '没找到 ☰'); return; }
    const o = await state();
    if (!(o.sideOpen && o.scrimOn)) { s.bad(label, '抽屉没打开：' + JSON.stringify(o)); return; }
    await closer();
    const c = await state();
    if (c.sideOpen) s.bad(label, '抽屉还开着');
    else if (c.scrimOn) s.bad(label, '抽屉关了但遮罩还留着，整页点不动');
    else if (after && !(await after(c))) s.bad(label, '关掉后 ☰ 点不到');
    else s.ok(label);
  };
  await drawer('遮罩 · 点遮罩收起', () => click(368, 500), async (c) => c.menuHittable);
  await drawer('遮罩 · 点顶栏上方收起', () => click(370, 14), async (c) => c.menuHittable);
  await drawer('遮罩 · 抽屉 × 收起', () => clickSel('#sideClose'), async (c) => c.menuHittable);
  await drawer('遮罩 · ESC 收起', () => esc(), async (c) => c.menuHittable);
  await drawer('遮罩 · 点工具项收起', () => clickSel('#list .item'), null);

  // ---- 弹窗：.mask ----
  // 等工具页的输入框就绪再动手（新开浏览器时整个页面还要下载 6 个 js）
  for (let i = 0; i < 20; i++) {
    if (await ctx.ev(`!!document.querySelector('#pane textarea')`)) break;
    await wait(250);
  }
  await clickSel('#pane textarea');
  await send('Input.insertText', { text: 'hello 遮罩' });
  await wait(500);

  // 点开弹窗并确认真的开了：没开就再点，避免「点了但没生效」被当成功能失败
  const openMask = async (clicker) => {
    for (let i = 0; i < 3; i++) {
      await clicker();
      await wait(420);
      const st2 = await state();
      if (st2 && !st2.__err && st2.masks >= 1) return st2;
    }
    return await state();
  };
  const openHist = async () => {
    const c = await openMask(() => clickText('历史输入'));
    return c;
  };
  const maskOk = (c) => c && c.masks >= 1 && c.maskVisible;

  let st = await openHist();
  if (!maskOk(st)) s.bad('弹窗 · 历史打开', JSON.stringify(st));
  else {
    await clickSel('.mask .sheet-x');
    st = await state();
    if (st.masks === 0 && !st.maskVisible) s.ok('弹窗 · 历史点 × 关净');
    else s.bad('弹窗 · 历史点 × 关净', JSON.stringify(st));
  }

  await openHist();
  await esc();
  st = await state();
  if (st.masks === 0) s.ok('弹窗 · 历史 ESC 关净'); else s.bad('弹窗 · 历史 ESC 关净', JSON.stringify(st));

  await openHist();
  await click(195, 60);   // 点遮罩空白：1222d 起有意不关
  st = await state();
  if (maskOk(st)) s.ok('弹窗 · 点遮罩不误关（设计）'); else s.bad('弹窗 · 点遮罩不误关', JSON.stringify(st));
  await clickSel('.mask .sheet-x');

  await openHist();
  if (await clickText('粘贴备份码')) {
    await wait(320);
    st = await state();
    if (st.masks === 1 && st.maskVisible) s.ok('弹窗 · 导入打开（历史已让位）');
    else s.bad('弹窗 · 导入打开', JSON.stringify(st));
    await esc();
    st = await state();
    if (st.masks === 0) s.ok('弹窗 · 导入 ESC 关净'); else s.bad('弹窗 · 导入 ESC 关净', JSON.stringify(st));
  } else s.skip('弹窗 · 导入（没有入口）');

  await openHist();
  if (await clickText('导出本工具')) {
    await wait(320);
    st = await state();
    if (st.masks === 1 && st.maskVisible) s.ok('弹窗 · 导出打开');
    else s.bad('弹窗 · 导出打开', JSON.stringify(st));
    await clickSel('.mask .sheet-x');
    st = await state();
    if (st.masks === 0) s.ok('弹窗 · 导出点 × 关净'); else s.bad('弹窗 · 导出点 × 关净', JSON.stringify(st));
    await openHist();
    if (await clickText('导出本工具')) { await wait(320); await esc(); }
  } else s.skip('弹窗 · 导出（没有历史可导）');

  // ---- 收尾：遮罩全关干净后，页面还能正常输入 ----
  st = await state();
  if (st.masks === 0 && !st.scrimOn && st.menuHittable) {
    await clickSel('#pane textarea');
    await send('Input.insertText', { text: 'Z' });
    const v = await ctx.ev(`document.querySelector('#pane textarea').value`);
    if (typeof v === 'string' && v.endsWith('Z')) s.ok('遮罩 · 全部关闭后页面可操作');
    else s.bad('遮罩 · 全部关闭后页面可操作', '打不进字：' + String(v).slice(-10));
  } else s.bad('遮罩 · 全部关闭后页面可操作', JSON.stringify(st));
}

// ---------------- 主流程 ----------------
const SUITES = [
  ['func', '功能断言', suiteFunc],
  ['coord', '坐标黄金值', suiteCoord],
  ['cfg', 'CFG 往返', suiteCfg],
  ['numfuzz', '数值非法输入', suiteNumFuzz],
  ['overflow', '横向溢出', suiteOverflow],
  ['center', '按钮居中', suiteCenter],
  ['stress', '60KB 压力', suiteStress],
  ['offline', '离线包', suiteOffline],
  ['files', '文件端到端', suiteFiles],
  ['shp', 'DXF→SHP 导出', suiteShp],
  ['crypto', '可逆性', suiteCrypto],
  ['overlay', '遮罩层', suiteOverlay],
  ['smoke', '全工具烟测', suiteSmoke],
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
  /* 把浏览器时区钉成上海：timestamp 这类用例断言的是「本地时间」（1700000000 → 2023/11/15），
     不钉的话在 UTC 的 CI runner 上会算成 11/14，变成一条假失败。
     页面本身不改 —— 用户在哪个时区用就显示哪个时区的本地时间。 */
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Shanghai' });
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

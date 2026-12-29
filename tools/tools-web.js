/* 网络与开发（时间、颜色、设备、备忘） */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert, download, flash } = TT;

  const pad = (n, w) => String(n).padStart(w || 2, '0');

  /* ---------- 时间戳 ---------- */
  function tsUI(root) {
    const now = el('div', 'big');
    const tick = () => {
      const d = new Date();
      now.textContent = Math.floor(d.getTime() / 1000);
      now.dataset.ms = d.getTime();
    };
    tick();
    setInterval(tick, 1000);

    const a = textField('时间戳或日期字符串', '1710000000 或 2024-03-10 12:00:00', '');
    const out = el('div');
    function toDate(s) {
      const t = s.trim();
      if (!t) return null;
      if (/^\d{10}$/.test(t)) return new Date(Number(t) * 1000);
      if (/^\d{13}$/.test(t)) return new Date(Number(t));
      if (/^\d{16,19}$/.test(t)) return new Date(Number(BigInt(t) / 1000000n));
      const d = new Date(t.replace(/-/g, '/'));
      return isNaN(d) ? null : d;
    }
    function run() {
      out.textContent = '';
      const d = toDate(a.input.value);
      if (!d) { out.append(note('认不出这个时间')); return; }
      const off = -d.getTimezoneOffset() / 60;
      out.append(table(['形式', '值'], [
        ['本地时间', d.toLocaleString('zh-CN')],
        ['ISO 8601', d.toISOString()],
        ['秒', String(Math.floor(d.getTime() / 1000))],
        ['毫秒', String(d.getTime())],
        ['微秒', String(BigInt(d.getTime()) * 1000n)],
        ['UTC 偏移', 'UTC' + (off >= 0 ? '+' : '') + off],
        ['星期', '周' + '日一二三四五六'[d.getDay()]],
        ['年内第几天', String(Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000))],
        ['距现在', ((d.getTime() - Date.now()) / 86400000).toFixed(2) + ' 天']
      ], [0, 1]));
    }
    a.input.addEventListener('input', run);
    const useNow = btn('填入当前时间', () => { a.input.value = String(Math.floor(Date.now() / 1000)); run(); });
    root.append(TT.lab('现在（Unix 秒）'));
    root.append(now, btns(useNow, copyBtn(() => now.textContent), btn('复制毫秒', async () => { await TT.copyText(now.dataset.ms); flash(useNow, '已复制'); }, 'ghost')), a, out);
  }

  /* ---------- 日期计算 ---------- */
  function dateUI(root) {
    const base = textField('基准日期', new Date().toISOString().slice(0, 10), '', 'date');
    const op = selectField('运算', [{ value: 'add', label: '往后加' }, { value: 'sub', label: '往前减' }], 'add');
    const n = textField('数量', '7', '7', 'number');
    const unit = selectField('单位', [
      { value: 'day', label: '天' }, { value: 'week', label: '周' },
      { value: 'month', label: '月' }, { value: 'year', label: '年' }, { value: 'hour', label: '小时' },
      { value: 'wd', label: '工作日（跳过周末与下面的节假日）' }
    ], 'day');
    const out = el('div');

    /* 算工作日时跳过的节假日：2026-01-01 这种写法，逗号分隔，可留空 */
    const hol = textField('节假日（逗号分隔，算工作日时跳过，可留空）', '2026-01-01, 2026-05-01', '');
    const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    function holSet() {
      const st = new Set();
      hol.input.value.split(/[,，;；\s]+/).forEach(t => {
        const v = t.trim();
        if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(v)) st.add(v);
      });
      return st;
    }
    function isOff(d, hs) {
      const w = d.getDay();
      return w === 0 || w === 6 || hs.has(ymd(d));
    }
    function addWorkdays(d, n, hs) {
      const r = new Date(d);
      let left = Math.abs(n);
      const step = n >= 0 ? 1 : -1;
      while (left > 0) { r.setDate(r.getDate() + step); if (!isOff(r, hs)) left--; }
      return r;
    }

    const d2 = textField('另一个日期', '', '', 'date');
    const diffOut = el('div');

    /* 工期倒推：给开工日和工期，出竣工日 */
    const wdStart = textField('开工日期', new Date().toISOString().slice(0, 10), '', 'date');
    const wdDays = textField('工期（工作日）', '20', '20', 'number');
    const wdOut = el('div');
    function wdRun() {
      wdOut.textContent = '';
      const start = new Date((wdStart.input.value || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
      const n = Math.max(1, parseInt(wdDays.input.value, 10) || 1);
      const hs = holSet();
      /* 含首日算法：开工当天算第 1 个工作日（当天是休息日就顺延到下一个工作日） */
      let d = new Date(start);
      while (isOff(d, hs)) d.setDate(d.getDate() + 1);
      const first = new Date(d);
      d = addWorkdays(d, n - 1, hs);
      const calDays = Math.round((d - start) / 86400000) + 1;
      let weekends = 0;
      for (let t = new Date(start); t <= d; t.setDate(t.getDate() + 1)) {
        if (t.getDay() === 0 || t.getDay() === 6) weekends++;
      }
      wdOut.append(table(['工期倒推', '值'], [
        ['开工日期', ymd(start) + ' 周' + '日一二三四五六'[new Date(start).getDay()]],
        ['实际第一个工作日', ymd(first) + (first - start ? '（开工日正好休息，顺延）' : '')],
        ['工作日数', n + ' 天' + (hs.size ? '（已扣掉 ' + hs.size + ' 个指定节假日，用得上几个看范围）' : '')],
        ['竣工日期', ymd(d) + ' 周' + '日一二三四五六'[d.getDay()]],
        ['跨日历天数', String(calDays) + ' 天'],
        ['其中周末', String(weekends) + ' 天'],
        ['含首日口径', '开工当天计为第 1 个工作日，竣工日下班前完成']
      ], [0, 1]));
    }
    wdStart.input.addEventListener('input', wdRun);
    wdDays.input.addEventListener('input', wdRun);
    hol.input.addEventListener('input', () => { wdRun(); diffRun(); run(); });

    function run() {
      out.textContent = '';
      const d = new Date((base.input.value || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
      let k = parseInt(n.input.value, 10) || 0;
      if (op.sel.value === 'sub') k = -k;
      const r = new Date(d);
      if (unit.sel.value === 'day') r.setDate(r.getDate() + k);
      else if (unit.sel.value === 'week') r.setDate(r.getDate() + k * 7);
      else if (unit.sel.value === 'month') r.setMonth(r.getMonth() + k);
      else if (unit.sel.value === 'year') r.setFullYear(r.getFullYear() + k);
      else if (unit.sel.value === 'wd') { const w = addWorkdays(d, k, holSet()); r.setTime(w.getTime()); }
      else r.setHours(r.getHours() + k);
      const wk = '日一二三四五六'[r.getDay()];
      out.append(table(['结果', '值'], [
        ['日期', r.getFullYear() + '-' + pad(r.getMonth() + 1) + '-' + pad(r.getDate()) + ' 周' + wk],
        ['ISO', r.toISOString().slice(0, 10)],
        ['年内第几天', String(Math.floor((r - new Date(r.getFullYear(), 0, 0)) / 86400000))],
        ['是否闰年', (r.getFullYear() % 4 === 0 && r.getFullYear() % 100 !== 0) || r.getFullYear() % 400 === 0 ? '是' : '否']
      ], [0, 1]));
    }
    function diffRun() {
      diffOut.textContent = '';
      if (!d2.input.value) return;
      const a1 = new Date((base.input.value || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
      const b1 = new Date(d2.input.value + 'T00:00:00');
      const days = Math.round((b1 - a1) / 86400000);
      diffOut.append(table(['两日期之差', '值'], [
        ['天数', String(days)],
        ['周数', (days / 7).toFixed(2)],
        ['工作日（跳过周末' + (holSet().size ? '与节假日' : '') + '）', String((() => {
          const hs = holSet();
          let c = 0;
          const s = new Date(Math.min(a1, b1)), e = new Date(Math.max(a1, b1));
          for (let t = new Date(s); t < e; t.setDate(t.getDate() + 1)) if (!isOff(t, hs)) c++;
          return c;
        })())]
      ], [0, 1]));
    }
    [base.input, n.input].forEach(i => i.addEventListener('input', run));
    [op.sel, unit.sel].forEach(s => s.addEventListener('change', run));
    d2.input.addEventListener('input', diffRun);
    root.append(row(base, op, n, unit), row(hol), btns(btn('计算', run, 'primary')), out,
      el('div', 'sep'), TT.lab('两个日期相差多久'),
      d2, diffOut,
      el('div', 'sep'), TT.lab('工期倒推（开工日 + 工作日数 → 竣工日）'),
      row(wdStart, wdDays), wdOut);
    run();
    diffRun();
    wdRun();
  }

  /* ---------- 颜色 ---------- */
  function hex2rgb(h) {
    h = h.replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    const d = max - min;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
    if (!s) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const f = t => {
      t = (t + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  const lum = ([r, g, b]) => {
    const c = [r, g, b].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };

  function colorUI(root) {
    const inp = textField('颜色', '#d0664f / rgb(208,102,79) / hsl(9,58%,56%)', '#d0664f');
    const out = el('div');
    function parseColor(s) {
      s = s.trim();
      if (/^#?[0-9a-f]{3}$/i.test(s) || /^#?[0-9a-f]{6}$/i.test(s)) return hex2rgb(s);
      let m = s.match(/rgba?\(([^)]+)\)/i);
      if (m) return m[1].split(',').slice(0, 3).map(v => parseFloat(v));
      m = s.match(/hsla?\(([^)]+)\)/i);
      if (m) {
        const p = m[1].split(',');
        return hsl2rgb(parseFloat(p[0]), parseFloat(p[1]), parseFloat(p[2]));
      }
      return null;
    }
    function run() {
      out.textContent = '';
      const rgb = parseColor(inp.input.value);
      if (!rgb) { out.append(note('认不出颜色，试试 #d0664f 或 rgb(208,102,79)')); return; }
      const [r, g, b] = rgb;
      const hex = rgb2hex(r, g, b);
      const [h, s, l] = rgb2hsl(r, g, b);
      const L = lum(rgb);
      const contrastW = (1.05) / (L + 0.05);
      const contrastB = (L + 0.05) / 0.05;
      const sw = el('div', 'big');
      sw.textContent = hex;
      sw.style.background = hex;
      sw.style.color = L > 0.4 ? '#1c1c1e' : '#fff';
      sw.style.padding = '22px 16px';
      sw.style.textAlign = 'center';
      sw.style.borderRadius = '14px';
      out.append(sw, table(['形式', '值'], [
        ['HEX', hex], ['HEX（大写）', hex.toUpperCase()],
        ['RGB', 'rgb(' + r + ', ' + g + ', ' + b + ')'],
        ['HSL', 'hsl(' + h + ', ' + s + '%, ' + l + '%)'],
        ['CSS 变量', '--c: ' + hex + ';'],
        ['对白字对比度', contrastW.toFixed(2) + ':1' + (contrastW >= 4.5 ? '（合格）' : '（偏低）')],
        ['对黑字对比度', contrastB.toFixed(2) + ':1' + (contrastB >= 4.5 ? '（合格）' : '（偏低）')]
      ], [0, 1]));
      const shades = el('div', 'swatches');
      [95, 88, 78, 66, 50, 40, 30, 22, 14].forEach(ll => {
        const c = rgb2hex.apply(null, hsl2rgb(h, s, ll));
        const d = el('div', 'sw');
        d.style.background = c;
        d.title = c + ' · hsl(' + h + ', ' + s + '%, ' + ll + '%)';
        d.append(el('span', 'sw-t', ll + '%'));
        shades.append(d);
      });
      [...shades.children].forEach(d => {
        d.addEventListener('click', async () => {
          const ok = await TT.copyText(d.style.background);
          d.title = ok ? '已复制 ' + d.style.background : d.style.background;
        });
      });
      out.append(TT.lab('同色系梯度（点一下复制）'), shades);
    }
    inp.input.addEventListener('input', run);
    root.append(inp, out);
    run();
  }

  /* ---------- IPv4 子网 ---------- */
  function ip2int(ip) {
    const p = ip.split('.').map(Number);
    if (p.length !== 4 || p.some(x => isNaN(x) || x < 0 || x > 255)) return null;
    return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
  }
  function int2ip(n) {
    n = Number(n);
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function subnetUI(root) {
    const inp = textField('CIDR', '192.168.1.0/24', '192.168.1.10/24');
    const out = el('div');
    function run() {
      out.textContent = '';
      const m = inp.input.value.trim().match(/^([\d.]+)\/(\d{1,2})$/);
      if (!m) { out.append(note('写成 192.168.1.10/24 这样')); return; }
      const ip = ip2int(m[1]);
      const bits = Number(m[2]);
      if (ip == null || bits < 0 || bits > 32) { out.append(note('IP 或掩码位数不对')); return; }
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
      const net = (ip & mask) >>> 0;
      const bcast = (net | (~mask >>> 0)) >>> 0;
      const size = Math.pow(2, 32 - bits);
      const hosts = bits >= 31 ? size : Math.max(size - 2, 0);
      out.append(table(['项目', '值'], [
        ['网络地址', int2ip(net)],
        ['广播地址', int2ip(bcast)],
        ['子网掩码', int2ip(mask)],
        ['通配符掩码', int2ip(~mask >>> 0)],
        ['可用范围', bits >= 31 ? int2ip(net) + ' – ' + int2ip(bcast) : int2ip(net + 1) + ' – ' + int2ip(bcast - 1)],
        ['可用主机数', String(hosts)],
        ['总地址数', String(size)],
        ['二进制掩码', mask.toString(2).padStart(32, '0').match(/.{8}/g).join('.')]
      ], [0, 1]));
    }
    inp.input.addEventListener('input', run);
    root.append(inp, btns(btn('计算', run, 'primary')), out);
    run();
  }

  /* ---------- IPv4 进制 ---------- */
  function ipconvUI(root) {
    const inp = textField('IPv4 或整数', '192.168.1.1 或 3232235777', '192.168.1.1');
    const out = el('div');
    function run() {
      out.textContent = '';
      const s = inp.input.value.trim();
      const n = /^\d+$/.test(s) ? Number(s) : ip2int(s);
      if (n == null || isNaN(n) || n < 0 || n > 4294967295) { out.append(note('输入不对')); return; }
      out.append(table(['形式', '值'], [
        ['点分十进制', int2ip(n)],
        ['十进制整数', String(n)],
        ['十六进制', '0x' + n.toString(16).toUpperCase().padStart(8, '0')],
        ['八进制', '0' + n.toString(8)],
        ['二进制', n.toString(2).padStart(32, '0').match(/.{8}/g).join('.')],
        ['IPv6 映射', '::ffff:' + int2ip(n)]
      ], [0, 1]));
    }
    inp.input.addEventListener('input', run);
    root.append(inp, out);
    run();
  }

  /* ---------- MAC ---------- */
  function macUI(root) {
    const pre = textField('前缀（可留空）', '00:1A:2B', '');
    const cnt = textField('数量', '3', '3', 'number');
    const style = selectField('格式', [
      { value: 'colon', label: 'aa:bb:cc:dd:ee:ff' },
      { value: 'dash', label: 'AA-BB-CC-DD-EE-FF' },
      { value: 'dot', label: 'aabb.ccdd.eeff' }
    ], 'colon');
    const out = outArea('结果', 6);
    const info = el('div');
    function run() {
      const n = Math.min(Math.max(parseInt(cnt.input.value, 10) || 1, 1), 100);
      const fixed = pre.input.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 12);
      const res = [];
      for (let i = 0; i < n; i++) {
        let hex = fixed;
        while (hex.length < 12) hex += Math.floor(Math.random() * 16).toString(16);
        hex = hex.slice(0, 12);
        hex = hex.slice(0, 1) + ((parseInt(hex[1], 16) & 0x0e) | 0x02).toString(16) + hex.slice(2);
        const pairs = hex.match(/.{2}/g);
        if (style.sel.value === 'colon') res.push(pairs.join(':').toLowerCase());
        else if (style.sel.value === 'dash') res.push(pairs.join('-').toUpperCase());
        else res.push(pairs.join('').match(/.{4}/g).join('.'));
      }
      out.ta.value = res.join('\n');
      info.textContent = '第一位字节的本地管理位置 1，避免生成到企业 OUI 段。';
    }
    [pre.input, cnt.input].forEach(i => i.addEventListener('input', run));
    style.sel.addEventListener('change', run);
    root.append(row(pre, cnt, style), btns(btn('生成', run, 'primary'), copyBtn(() => out.ta.value)), out, info);
    run();
  }

  /* ---------- IPv6 ULA ---------- */
  function ipv6UI(root) {
    const cnt = textField('数量', '1', '1', 'number');
    const out = outArea('ULA 地址（fd00::/8 随机）', 4);
    function run() {
      const n = Math.min(Math.max(parseInt(cnt.input.value, 10) || 1, 1), 20);
      const res = [];
      for (let i = 0; i < n; i++) {
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[0] = 0xfd;
        const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
        res.push(hex.match(/.{4}/g).join(':') + '/64');
      }
      out.ta.value = res.join('\n');
    }
    cnt.input.addEventListener('input', run);
    root.append(row(cnt), btns(btn('再生成', run, 'primary'), copyBtn(() => out.ta.value)), out,
      note('ULA 是私有地址段（fc00::/7 中的 fd00::/8），适合内网自用。'));
    run();
  }

  /* ---------- HTTP 状态码 ---------- */
  const STATUS = [
    [100, 'Continue', '继续发送请求体'], [101, 'Switching Protocols', '切换协议'], [103, 'Early Hints', '提前返回资源提示'],
    [200, 'OK', '请求成功'], [201, 'Created', '已创建资源'], [202, 'Accepted', '已接受，稍后处理'],
    [204, 'No Content', '成功但没有返回内容'], [206, 'Partial Content', '返回部分内容（断点续传）'],
    [301, 'Moved Permanently', '永久重定向'], [302, 'Found', '临时重定向'], [303, 'See Other', '用 GET 去看另一个地址'],
    [304, 'Not Modified', '缓存未变'], [307, 'Temporary Redirect', '临时重定向（保持方法）'], [308, 'Permanent Redirect', '永久重定向（保持方法）'],
    [400, 'Bad Request', '请求格式有错'], [401, 'Unauthorized', '未认证'], [403, 'Forbidden', '拒绝访问'],
    [404, 'Not Found', '资源不存在'], [405, 'Method Not Allowed', '方法不被允许'], [406, 'Not Acceptable', '内容协商失败'],
    [408, 'Request Timeout', '请求超时'], [409, 'Conflict', '资源冲突'], [410, 'Gone', '资源已被永久移除'],
    [413, 'Payload Too Large', '请求体过大'], [414, 'URI Too Long', 'URI 过长'], [415, 'Unsupported Media Type', '类型不支持'],
    [418, "I'm a teapot", '我是茶壶（彩蛋）'], [422, 'Unprocessable Entity', '格式对但语义有错'],
    [429, 'Too Many Requests', '限流了'], [431, 'Request Header Fields Too Large', '请求头过大'],
    [451, 'Unavailable For Legal Reasons', '因法律原因不可用'],
    [500, 'Internal Server Error', '服务器内部错误'], [501, 'Not Implemented', '未实现'], [502, 'Bad Gateway', '网关错误'],
    [503, 'Service Unavailable', '服务不可用'], [504, 'Gateway Timeout', '网关超时'], [507, 'Insufficient Storage', '存储不足'],
    [511, 'Network Authentication Required', '需要网络认证（如公共 WiFi）']
  ];
  function statusUI(root) {
    const q = textField('搜索', '404 / 重定向 / timeout', '');
    const out = el('div');
    function run() {
      const k = q.input.value.trim().toLowerCase();
      const rows = STATUS.filter(s => !k || String(s[0]).includes(k) || s[1].toLowerCase().includes(k) || s[2].includes(k))
        .map(s => [String(s[0]), s[1], s[2]]);
      out.textContent = '';
      out.append(rows.length ? table(['码', '名称', '含义'], rows, [0, 1]) : note('没找到这个码'));
    }
    q.input.addEventListener('input', run);
    root.append(q, out);
    run();
  }

  /* ---------- MIME ---------- */
  const MIME = [
    ['html', 'text/html'], ['css', 'text/css'], ['js', 'text/javascript'], ['mjs', 'text/javascript'],
    ['json', 'application/json'], ['xml', 'application/xml'], ['txt', 'text/plain'], ['md', 'text/markdown'],
    ['csv', 'text/csv'], ['yaml', 'application/yaml'], ['toml', 'application/toml'],
    ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['gif', 'image/gif'],
    ['webp', 'image/webp'], ['avif', 'image/avif'], ['svg', 'image/svg+xml'], ['ico', 'image/x-icon'],
    ['woff', 'font/woff'], ['woff2', 'font/woff2'], ['ttf', 'font/ttf'], ['otf', 'font/otf'],
    ['mp3', 'audio/mpeg'], ['wav', 'audio/wav'], ['ogg', 'audio/ogg'], ['flac', 'audio/flac'], ['m4a', 'audio/mp4'],
    ['mp4', 'video/mp4'], ['webm', 'video/webm'], ['mov', 'video/quicktime'], ['m3u8', 'application/vnd.apple.mpegurl'],
    ['pdf', 'application/pdf'], ['zip', 'application/zip'], ['gz', 'application/gzip'], ['tar', 'application/x-tar'],
    ['7z', 'application/x-7z-compressed'], ['rar', 'application/vnd.rar'],
    ['doc', 'application/msword'], ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['xls', 'application/vnd.ms-excel'], ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['ppt', 'application/vnd.ms-powerpoint'], ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['apk', 'application/vnd.android.package-archive'], ['wasm', 'application/wasm'], ['webmanifest', 'application/manifest+json'],
    ['epub', 'application/epub+zip'], ['bin', 'application/octet-stream']
  ];
  function mimeUI(root) {
    const q = textField('搜索扩展名或类型', 'png / video', '');
    const out = el('div');
    function run() {
      const k = q.input.value.trim().toLowerCase().replace(/^\./, '');
      const rows = MIME.filter(m => !k || m[0].includes(k) || m[1].includes(k));
      out.textContent = '';
      out.append(rows.length ? table(['扩展名', 'Content-Type'], rows, [0, 1]) : note('没匹配到'));
    }
    q.input.addEventListener('input', run);
    root.append(q, out);
    run();
  }

  /* ---------- chmod ---------- */
  function chmodUI(root) {
    const num = textField('数字权限', '755 / 644 / 2775', '755');
    const out = el('div');
    const back = textField('符号权限', 'rwxr-xr-x', '');
    const backOut = el('div');
    const perm = (d) => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-');
    /* 带 suid/sgid/sticky 时，符号串的第三位要变成 s/S/t/T（1777 是 rwxrwxrwt，不是 rwxrwxrwx） */
    const permX = (d, bit, ch) => {
      if (bit === 's') return (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 's' : 'S');
      return (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 't' : 'T');
    };
    function run() {
      out.textContent = '';
      const s = num.input.value.trim();
      if (!/^[0-7]{3,4}$/.test(s)) { out.append(note('写 3 或 4 位八进制数字，如 755')); return; }
      const d = s.split('').map(Number);
      const special = s.length === 4 ? d.shift() : 0;
      const suid = special & 4, sgid = special & 2, sticky = special & 1;
      const sym = (suid ? permX(d[0], 's') : perm(d[0]))
        + (sgid ? permX(d[1], 's') : perm(d[1]))
        + (sticky ? permX(d[2], 't') : perm(d[2]));
      const rows = [
        ['数字', s], ['符号', sym],
        ['所有者', perm(d[0])], ['同组', perm(d[1])], ['其他', perm(d[2])],
        ['suid/sgid/sticky', special ? ['—', 'sticky', 'sgid', 'sticky+sgid', 'suid', 'suid+sticky', 'suid+sgid', '全部'][special] : '无'],
        ['命令', 'chmod ' + s + ' 文件名']
      ];
      out.append(table(['项目', '值'], rows, [0, 1]));
    }
    function backRun() {
      backOut.textContent = '';
      const t = back.input.value.trim();
      if (!/^[rwxsStT-]{9}$/.test(t)) { backOut.append(note('写 9 位，如 rwxr-xr-x（特殊位可写 s / S / t / T）')); return; }
      const val = (seg) => (seg[0] === 'r' ? 4 : 0) + (seg[1] === 'w' ? 2 : 0) + (/[xst]/.test(seg[2]) ? 1 : 0);
      const sp = (seg, bit) => (/[sS]/.test(seg[2]) && bit === 's' ? 4 : 0) || (/[tT]/.test(seg[2]) && bit === 't' ? 1 : 0);
      const spv = sp(t.slice(0, 3), 's') + sp(t.slice(3, 6), 's') + sp(t.slice(6, 9), 't');
      const digits = String(val(t.slice(0, 3))) + String(val(t.slice(3, 6))) + String(val(t.slice(6, 9)));
      backOut.append(table(['数字权限'], [[spv ? spv + digits : digits]], [0]));
    }
    num.input.addEventListener('input', run);
    back.input.addEventListener('input', backRun);
    root.append(num, out, el('div', 'sep'), back, backOut);
    run();
    backRun();
  }

  /* ---------- docker run → compose ---------- */
  function dockerUI(root) {
    const a = area('docker run 命令', 'docker run -d --name web -p 8080:80 -v /data:/usr/share/nginx/html -e TZ=Asia/Shanghai --restart unless-stopped nginx:alpine', 8);
    a.ta.value = 'docker run -d --name web -p 8080:80 -v /data:/usr/share/nginx/html -e TZ=Asia/Shanghai --restart unless-stopped nginx:alpine';
    const out = outArea('docker-compose.yml', 14);
    function run() {
      const s = a.ta.value.replace(/\\\n/g, ' ').trim();
      if (!s) { out.ta.value = ''; return; }
      const tokens = s.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
      let i = tokens.indexOf('run');
      if (i < 0) i = 0;
      i++;
      const svc = { ports: [], volumes: [], environment: [], command: [] };
      let name = 'app', image = '', net = '', user = '', workdir = '', entry = '', restart = '';
      const flagVal = (k) => {
        if (tokens[i] === k) { i++; return tokens[i - 1 + 1]; }
        if (tokens[i] && tokens[i].startsWith(k + '=')) return tokens[i].slice(k.length + 1);
        return null;
      };
      for (; i < tokens.length; i++) {
        const t = tokens[i];
        if (t === '-d' || t === '--detach' || t === '-it' || t === '--rm' || t === '-i' || t === '-t') continue;
        if (t === '--name') { name = tokens[++i]; continue; }
        if (t === '-p' || t === '--publish') { svc.ports.push('"' + tokens[++i] + '"'); continue; }
        if (t === '-v' || t === '--volume') { svc.volumes.push('"' + tokens[++i] + '"'); continue; }
        if (t === '-e' || t === '--env') { svc.environment.push('"' + tokens[++i] + '"'); continue; }
        if (t === '--restart') { restart = tokens[++i]; continue; }
        if (t === '--network') { net = tokens[++i]; continue; }
        if (t === '--user') { user = tokens[++i]; continue; }
        if (t === '-w' || t === '--workdir') { workdir = tokens[++i]; continue; }
        if (t === '--entrypoint') { entry = tokens[++i]; continue; }
        if (t.startsWith('-')) continue;
        if (!image) { image = t; continue; }
        svc.command.push(t);
      }
      const q = v => /[:@/]/.test(v) || v === '' ? '"' + v + '"' : v;
      let y = 'services:\n  ' + name + ':\n';
      y += '    image: ' + q(image) + '\n';
      y += '    container_name: ' + name + '\n';
      if (restart) y += '    restart: ' + restart + '\n';
      if (net) y += '    networks: [' + net + ']\n';
      if (user) y += '    user: "' + user + '"\n';
      if (workdir) y += '    working_dir: ' + q(workdir) + '\n';
      if (entry) y += '    entrypoint: ' + q(entry) + '\n';
      if (svc.ports.length) y += '    ports:\n' + svc.ports.map(p => '      - ' + p + '\n').join('');
      if (svc.volumes.length) y += '    volumes:\n' + svc.volumes.map(p => '      - ' + p + '\n').join('');
      if (svc.environment.length) y += '    environment:\n' + svc.environment.map(p => '      - ' + p + '\n').join('');
      if (svc.command.length) y += '    command: ' + q(svc.command.join(' ')) + '\n';
      out.ta.value = y;
    }
    a.ta.addEventListener('input', run);
    root.append(a, btns(btn('转换', run, 'primary'), copyBtn(() => out.ta.value), btn('下载 .yml', () => download('docker-compose.yml', out.ta.value), 'ghost')), out,
      note('常见参数都转了：<code>--name -p -v -e --restart --network --user -w --entrypoint</code>；其余被忽略的 flag 需要自己补。'));
    run();
  }

  /* ---------- 设备信息 ---------- */
  function deviceUI(root) {
    const out = el('div');
    function run() {
      const n = navigator;
      const rows = [
        ['屏幕', screen.width + ' × ' + screen.height + '（可用 ' + screen.availWidth + ' × ' + screen.availHeight + '）'],
        ['视口', innerWidth + ' × ' + innerHeight],
        ['像素比 DPR', String(devicePixelRatio)],
        ['颜色深度', screen.colorDepth + ' bit'],
        ['语言', n.language + (n.languages ? '（' + n.languages.join(', ') + '）' : '')],
        ['时区', Intl.DateTimeFormat().resolvedOptions().timeZone],
        ['平台', n.userAgentData ? n.userAgentData.platform : (n.platform || '—')],
        ['CPU 核心', n.hardwareConcurrency ? n.hardwareConcurrency + ' 核' : '—'],
        ['内存', n.deviceMemory ? n.deviceMemory + ' GB' : '（浏览器不提供）'],
        ['触屏', ('ontouchstart' in window) ? '支持' : '不支持'],
        ['Cookie', n.cookieEnabled ? '启用' : '禁用'],
        ['在线', n.onLine ? '在线' : '离线'],
        ['User Agent', n.userAgent]
      ];
      if (n.connection) rows.push(['网络类型', (n.connection.effectiveType || '—') + ' / 下行约 ' + (n.connection.downlink || '—') + ' Mbps']);
      out.textContent = '';
      out.append(table(['项目', '值'], rows, [0, 1]));
    }
    root.append(btns(btn('重新检测', run, 'primary')), out);
    run();
  }

  /* ---------- Meta 标签 ---------- */
  function metaUI(root) {
    const title = textField('标题', '页面标题');
    const desc = textField('描述', '一句话说清这是什么');
    const url = textField('地址', 'https://example.com/');
    const img = textField('分享图 URL', 'https://example.com/cover.png');
    const site = textField('站点名（可选）', '我的小站');
    const out = outArea('复制到 <head> 里', 20);
    function run() {
      const t = title.input.value, d = desc.input.value, u = url.input.value,
            i = img.input.value, s = site.input.value;
      const lines = [
        '<title>' + t + '</title>',
        '<meta name="description" content="' + d + '">',
        '<meta property="og:type" content="website">',
        s ? '<meta property="og:site_name" content="' + s + '">' : '',
        '<meta property="og:title" content="' + t + '">',
        '<meta property="og:description" content="' + d + '">',
        '<meta property="og:url" content="' + u + '">',
        i ? '<meta property="og:image" content="' + i + '">' : '',
        '<meta name="twitter:card" content="summary_large_image">',
        '<meta name="twitter:title" content="' + t + '">',
        '<meta name="twitter:description" content="' + d + '">',
        i ? '<meta name="twitter:image" content="' + i + '">' : '',
        '<meta itemprop="name" content="' + t + '">',
        '<meta itemprop="description" content="' + d + '">',
        i ? '<meta itemprop="image" content="' + i + '">' : '',
        '<meta name="format-detection" content="telephone=no">',
        '<link rel="canonical" href="' + u + '">'
      ].filter(Boolean);
      out.ta.value = lines.join('\n');
    }
    [title.input, desc.input, url.input, img.input, site.input].forEach(x => x.addEventListener('input', run));
    root.append(title, desc, url, img, site, btns(copyBtn(() => out.ta.value)), out,
      note('微信 / QQ 内置浏览器的分享卡片读的是 HTML 里写死的标签，抓取时不执行 JS：'
        + '<b>标题</b>取 title（没有时才拿 og:title），<b>摘要</b>取 description，'
        + '<b>缩略图</b>取 og:image / itemprop="image"。所以卡片文案必须写进静态 HTML，'
        + '用 JS 后改的值抓不到。'),
      note('三条容易踩的：① 分享图要大于 300×300、公网能直接打开（同域名下的相对路径微信不认，必须写全 https 地址）；'
        + '② 微信抓过一次就缓存卡片，改了标签要换个带 ?v=2 的链接重新发才刷新；'
        + '③ 同一份 HTML 的不同参数链接卡片文案都一样，想每条不同就得在服务端按参数渲染这几个标签。'));
    run();
  }

  /* ---------- Git 备忘 ---------- */
  /* 四列：分类 / 场景 / 命令 / 说明。按分类排好，搜索框对四列一起匹配 */
  const GIT = [
    ['提交', '把改动提交上去', 'git add -A && git commit -m "说明"', '一次暂存并提交全部改动'],
    ['提交', '只提交已跟踪文件', 'git commit -am "说明"', '跳过 git add，但新文件不会被带上'],
    ['提交', '改最后一次提交信息', 'git commit --amend', '还没 push 时用；已 push 会改写历史'],
    ['提交', '把漏掉的文件并进上次提交', 'git add <文件> && git commit --amend --no-edit', '保持原提交信息不变'],
    ['提交', '空提交（触发 CI）', 'git commit --allow-empty -m "触发构建"', '没有改动也能生成一个提交'],
    ['提交', '查看将要提交的内容', 'git diff --staged', '暂存区 vs 上次提交，push 前自查'],
    ['分支', '新建并切过去', 'git switch -c <分支名>', '老写法 git checkout -b 效果一样'],
    ['分支', '列出分支和上游', 'git branch -vv', '看每个分支跟哪个远端分支对应'],
    ['分支', '删掉已合并分支', 'git branch -d <分支名>', '没合并会拒绝，-D 强删'],
    ['分支', '改分支名', 'git branch -m <新名字>', '当前分支改名'],
    ['分支', '合并但保留分支形状', 'git merge --no-ff <分支名>', '总生成一个合并提交，历史看得清'],
    ['分支', '把最近 3 个提交压成一个', 'git rebase -i HEAD~3', '把 pick 改成 squash 或 fixup'],
    ['分支', '只摘一个提交过来', 'git cherry-pick <hash>', '别的分支的单个提交搬到当前分支'],
    ['分支', '同仓库开第二个工作目录', 'git worktree add ../hotfix hotfix', '不用 stash 就能同时开两条线'],
    ['远端', '看远端地址', 'git remote -v', '改地址用 git remote set-url'],
    ['远端', '拉取并清理失效分支', 'git fetch --prune', '远端删掉的分支本地也清掉'],
    ['远端', '首次推送并绑定上游', 'git push -u origin <分支名>', '之后直接 git push'],
    ['远端', '安全强推', 'git push --force-with-lease', '别人有新提交时会拒绝，比 --force 安全'],
    ['远端', '推标签', 'git push --tags', 'tag 不会跟着普通 push 走'],
    ['远端', '不动本地先看远端状态', 'git ls-remote origin', '看远端各分支指向哪个提交'],
    ['远端', '同步远端并变基', 'git pull --rebase', '提交线更干净；有本地改动加 --autostash'],
    ['撤销', '撤销本地未提交改动', 'git restore .', '文件回到上次提交的样子，改动会没'],
    ['撤销', '取消暂存', 'git restore --staged <文件>', '从暂存区拿出来，改动还在'],
    ['撤销', '回退提交但保留改动', 'git reset --soft HEAD~1', '改动回到暂存区，最常用'],
    ['撤销', '回退提交并取消暂存', 'git reset HEAD~1', '改动留在工作区，需要重新 add'],
    ['撤销', '彻底丢弃最近一次提交', 'git reset --hard HEAD~1', '改动一起没，慎用'],
    ['撤销', '回滚某个已推送提交', 'git revert <hash>', '生成反向提交，历史不改，安全'],
    ['撤销', '回滚一次合并提交', 'git revert -m 1 <合并提交hash>', '-m 1 表示保留第一父线'],
    ['撤销', '找回误删的分支/提交', 'git reflog', '再 git switch -c <名字> <hash>'],
    ['暂存', '暂存当前改动', 'git stash push -u -m "说明"', '-u 连未跟踪文件一起收'],
    ['暂存', '看暂存了哪些', 'git stash list', 'stash@{0} 是最新的一条'],
    ['暂存', '取回暂存', 'git stash pop', '恢复并从列表里删掉；apply 则保留'],
    ['暂存', '只取回不删除', 'git stash apply stash@{1}', '同一条 stash 可以用多次'],
    ['排查', '图形化看历史', 'git log --oneline --graph --all -20', '所有分支的提交一张图看完'],
    ['排查', '搜哪次提交改了这个词', 'git log -S "关键词" --oneline', 'pickaxe，按内容增删找提交'],
    ['排查', '看某文件历史', 'git log -p -- <文件>', '带 diff 的完整历史'],
    ['排查', '跨改名追文件历史', 'git log --follow -p <文件>', '文件被重命名也能追到'],
    ['排查', '谁改的这行', 'git blame -L 10,20 <文件>', '看第 10–20 行是谁、哪次提交'],
    ['排查', '忽略空白差异的 blame', 'git blame -w <文件>', '格式化导致的整片变更不干扰'],
    ['排查', '两个分支差多少', 'git diff main...feature --stat', '只看文件级汇总'],
    ['排查', '二分定位坏提交', 'git bisect start / good / bad', '自动折半，几十个提交几次就定位'],
    ['排查', '找丢失的提交', 'git fsck --lost-found', '误删提交后去 .git/lost-found 捞'],
    ['内容', '只提交部分改动', 'git add -p', '按块挑选，y/n/s 逐块决定'],
    ['内容', '导出成补丁', 'git format-patch -1 <hash>', '生成 0001-xxx.patch，可邮件发送'],
    ['内容', '打补丁', 'git am 0001-xxx.patch', '保留作者和提交信息；git apply 只改文件'],
    ['内容', '仓库里搜内容', 'git grep "关键词" <分支>', '不用切分支就能搜别的分支'],
    ['内容', '看某人提交统计', 'git shortlog -sn --all', '按人排行，年度总结好用'],
    ['标签', '打带说明的标签', 'git tag -a v1.2.0 -m "发布说明"', '轻量标签用 git tag v1.2.0'],
    ['标签', '看标签基于哪个提交', 'git describe --tags', '输出 v1.2.0-3-gabc1234 这种'],
    ['清理', '先看会删什么', 'git clean -nd', '预览未跟踪文件，确认后再 -fd'],
    ['清理', '压缩仓库体积', 'git gc --prune=now', '顺手清掉悬空对象'],
    ['清理', '清理已合并分支', 'git branch --merged | grep -v "\\*" | xargs -n 1 git branch -d', '本地的，删前先看列表'],
    ['高级', '子模块一次拉全', 'git submodule update --init --recursive', '克隆后子模块是空的就跑这个'],
    ['高级', '只检出需要的目录', 'git sparse-checkout set <目录>', '大仓库省时间和磁盘'],
    ['高级', '打一个可离线传的包', 'git bundle create repo.bundle --all', '对方 git clone repo.bundle 即可'],
    ['高级', '导出某个版本的快照', 'git archive -o src.zip HEAD', '不带 .git，纯文件'],
    ['高级', '设置常用别名', 'git config --global alias.lg "log --oneline --graph --all"', '之后 git lg 就能用'],
    ['高级', '看当前最新提交号', 'git rev-parse HEAD', '脚本里取 hash 常用'],
    ['高级', '当前改动的文件清单', 'git status --short', 'M 改动、A 新增、?? 未跟踪']
  ];
  function gitUI(root) {
    const q = textField('搜索', '撤销 / stash / rebase / bisect', '');
    const only = selectField('只看哪一类', [
      { value: '', label: '全部' },
      { value: '提交', label: '提交' },
      { value: '分支', label: '分支' },
      { value: '远端', label: '远端' },
      { value: '撤销', label: '撤销 / 回滚' },
      { value: '暂存', label: '暂存 stash' },
      { value: '排查', label: '排查 / 找 bug' },
      { value: '内容', label: '内容与补丁' },
      { value: '标签', label: '标签' },
      { value: '清理', label: '清理' },
      { value: '高级', label: '高级 / 别名' }
    ], '');
    const out = el('div');
    const cnt = el('div', 'note');
    function run() {
      const k = q.input.value.trim().toLowerCase();
      const c = only.sel.value;
      const rows = GIT.filter(g => (!c || g[0] === c) && (!k || g.join(' ').toLowerCase().includes(k)));
      out.textContent = '';
      if (rows.length) {
        const t = table(['分类', '场景', '命令', '说明'], rows, [2]);
        /* 分类列只有两个字，窄屏会被挤成竖排，这里禁止换行 */
        t.querySelectorAll('tr').forEach(tr => { if (tr.firstElementChild) tr.firstElementChild.style.whiteSpace = 'nowrap'; });
        out.append(t);
      } else out.append(note('没匹配到，换个词试试（比如 stash、revert、bisect）'));
      cnt.textContent = '共 ' + rows.length + ' 条 / 全部 ' + GIT.length + ' 条';
    }
    q.input.addEventListener('input', run);
    only.sel.addEventListener('change', run);
    root.append(row(q, only), out, cnt);
    run();
  }

  TT.add([
    { id: 'timestamp', cat: '网络与开发', icon: '⏰', title: '时间戳转换', desc: 'Unix 秒 / 毫秒 / 微秒与各种日期写法互转。', kw: 'timestamp unix 时间戳 日期', ui: tsUI },
    { id: 'date-calc', cat: '网络与开发', icon: '📅', title: '日期计算', desc: '按天周月年推算日期，也能算两个日期差多少天。', kw: 'date 日期 计算 相差', ui: dateUI },
    { id: 'color', cat: '网络与开发', icon: '🎨', title: '颜色转换', desc: 'HEX / RGB / HSL 互转，附同色系梯度和对比度。', kw: 'color hex rgb hsl 颜色', ui: colorUI },
    { id: 'ipv4-subnet', cat: '网络与开发', icon: '🌐', title: 'IPv4 子网计算', desc: 'CIDR 一键算出网络地址、广播、掩码与可用主机数。', kw: 'ip 子网 subnet cidr 掩码', ui: subnetUI },
    { id: 'ipv4-conv', cat: '网络与开发', icon: '🔢', title: 'IPv4 进制转换', desc: '点分十进制、整数、十六进制、二进制互转。', kw: 'ip 进制 转换', ui: ipconvUI },
    { id: 'mac', cat: '网络与开发', icon: '🖧', title: 'MAC 地址生成', desc: '批量生成随机 MAC，可指定前缀和三种写法。', kw: 'mac 地址 生成', ui: macUI },
    { id: 'ipv6-ula', cat: '网络与开发', icon: '🛰', title: 'IPv6 ULA 生成', desc: '生成 fd00::/8 段的私有 IPv6 地址。', kw: 'ipv6 ula 私有', ui: ipv6UI },
    { id: 'http-status', cat: '网络与开发', icon: '📡', title: 'HTTP 状态码', desc: '常见状态码的含义速查，可搜索。', kw: 'http status 状态码 404 500', ui: statusUI },
    { id: 'mime', cat: '网络与开发', icon: '📄', title: 'MIME 类型表', desc: '扩展名对应的 Content-Type 速查。', kw: 'mime content-type 类型', ui: mimeUI },
    { id: 'chmod', cat: '网络与开发', icon: '🔐', title: 'chmod 权限', desc: '数字和 rwx 符号权限互转。', kw: 'chmod 权限 linux 755', ui: chmodUI },
    { id: 'docker', cat: '网络与开发', icon: '🐳', title: 'docker run → compose', desc: '把一长串 docker run 参数变成 compose 文件。', kw: 'docker compose run 转换', ui: dockerUI },
    { id: 'device', cat: '网络与开发', icon: '💻', title: '设备信息', desc: '当前浏览器能拿到的屏幕、时区、UA、核数等。', kw: 'device 设备 屏幕 ua', ui: deviceUI },
    { id: 'meta', cat: '网络与开发', icon: '🏷', title: 'Meta 标签生成', desc: '标题、描述、分享图一次生成 OG / Twitter / 微信分享标签。', kw: 'meta og seo 分享 微信 朋友圈 卡片 缩略图 itemprop', ui: metaUI },
    { id: 'git', cat: '网络与开发', icon: '⑂', title: 'Git 命令备忘', desc: '按提交 / 分支 / 远端 / 撤销 / 排查分类的常用命令，附一句说明。', kw: 'git 命令 备忘 stash rebase revert bisect', ui: gitUI }
  ]);
})();

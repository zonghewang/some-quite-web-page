/* 工具箱核心：注册表、通用表单构件、路由、侧栏搜索 */
(function () {
  const tools = [];

  const $ = s => document.querySelector(s);

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  function add(list) { list.forEach(t => tools.push(t)); }

  /* ---------- 构件 ---------- */
  function btn(label, fn, cls) {
    const b = el('button', 'btn ' + (cls || ''), label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function flash(node, txt) {
    const old = node.textContent;
    node.textContent = txt;
    clearTimeout(node._t);
    node._t = setTimeout(() => { node.textContent = old; }, 1300);
  }

  async function copyText(t) {
    try {
      await navigator.clipboard.writeText(t);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = t;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      return ok;
    }
  }

  function copyBtn(getText) {
    const b = btn('复制', async () => {
      const t = await getText();
      const ok = await copyText(t == null ? '' : String(t));
      flash(b, ok ? '已复制' : '复制失败');
    }, 'ghost');
    return b;
  }

  function area(labelText, placeholder, rows) {
    const wrap = el('div', 'field');
    if (labelText) wrap.append(el('label', 'lab', labelText));
    const ta = el('textarea', 'ta');
    ta.placeholder = placeholder || '';
    ta.rows = rows || 10;
    ta.spellcheck = false;
    wrap.append(ta);
    wrap.ta = ta;
    return wrap;
  }

  function outArea(labelText, rows) {
    const wrap = el('div', 'field');
    if (labelText) wrap.append(el('label', 'lab', labelText));
    const ta = el('textarea', 'ta out');
    ta.readOnly = true;
    ta.rows = rows || 10;
    ta.spellcheck = false;
    wrap.append(ta);
    wrap.ta = ta;
    return wrap;
  }

  function textField(labelText, ph, val, type) {
    const wrap = el('div', 'field');
    if (labelText) wrap.append(el('label', 'lab', labelText));
    const inp = el('input', 'in');
    inp.type = type || 'text';
    inp.placeholder = ph || '';
    if (val != null) inp.value = val;
    wrap.append(inp);
    wrap.input = inp;
    return wrap;
  }

  function selectField(labelText, opts, val) {
    const wrap = el('div', 'field');
    if (labelText) wrap.append(el('label', 'lab', labelText));
    const sel = el('select');
    opts.forEach(o => {
      const op = el('option', null, o.label);
      op.value = o.value;
      if (val != null && o.value === val) op.selected = true;
      sel.append(op);
    });
    wrap.append(sel);
    wrap.sel = sel;
    return wrap;
  }

  /** 只放一行小标题的分组块 */
  function lab(text) {
    const w = el('div', 'field');
    w.append(el('label', 'lab', text));
    return w;
  }

  function row() {
    const r = el('div', 'row');
    for (let i = 0; i < arguments.length; i++) if (arguments[i]) r.append(arguments[i]);
    return r;
  }

  function btns() {
    const r = el('div', 'btns');
    for (let i = 0; i < arguments.length; i++) if (arguments[i]) r.append(arguments[i]);
    return r;
  }

  function note(html) {
    const p = el('p', 'note');
    p.innerHTML = html;
    return p;
  }

  function table(headers, rowsData, monoCols) {
    const t = el('table', 'out');
    const thead = el('thead');
    const tr = el('tr');
    headers.forEach(h => tr.append(el('th', null, h)));
    thead.append(tr);
    const tb = el('tbody');
    rowsData.forEach(r => {
      const rowEl = el('tr');
      r.forEach((c, i) => {
        const td = el('td', monoCols && monoCols.includes(i) ? 'mono' : null);
        td.textContent = c == null ? '' : String(c);
        rowEl.append(td);
      });
      tb.append(rowEl);
    });
    t.append(thead, tb);
    return t;
  }

  /** 通用「输入 → 输出」工具
   * cfg: {inLabel, inPH, outLabel, rows, cta, auto, run(str) -> string|Promise<string>, extra(root, api)} */
  function convert(cfg) {
    return function (root) {
      const a = area(cfg.inLabel, cfg.inPH, cfg.rows || 9);
      const b = outArea(cfg.outLabel || '结果', cfg.rows || 9);
      const state = {};

      const run = async () => {
        try {
          const v = await cfg.run(a.ta.value, state);
          b.ta.value = v == null ? '' : String(v);
        } catch (e) {
          b.ta.value = '出错了：' + (e && e.message ? e.message : e);
        }
      };

      const go = btn(cfg.cta || '转换', run, 'primary');
      const clr = btn('清空', () => { a.ta.value = ''; b.ta.value = ''; }, 'ghost');
      const cp = copyBtn(() => b.ta.value);

      root.append(a);
      if (cfg.extra) cfg.extra(root, { run, out: b.ta, input: a.ta, state });
      if (cfg.auto !== false) a.ta.addEventListener('input', run);
      root.append(btns(go, clr, cp), b);
      if (cfg.inValue) a.ta.value = cfg.inValue;
      run();
      return { run, out: b.ta, input: a.ta, state };
    };
  }

  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  /* ---------- Base64 备份码 ----------
     JSON 直接贴进微信/QQ 会被自动加空格、换行、把引号变成中文引号，粘回来就废了。
     Base64 是一长串连续字符，随便转发都不变形，所以另给一套「备份码」。
     前面挂 TT1: 前缀，贴错东西时一眼能看出这不是备份码。 */
  const B64TAG = 'TT1:';

  function b64enc(str) {
    const u8 = new TextEncoder().encode(str);
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    }
    return B64TAG + btoa(s);
  }

  function b64dec(txt) {
    let s = String(txt).trim().replace(/\s+/g, '');
    if (s.slice(0, B64TAG.length).toUpperCase() === B64TAG) s = s.slice(B64TAG.length);
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(u8);
  }

  /* ---------- 口令加密（可选）----------
     明文备份码谁拿到都能解开，坐标、身份证号都在里面；填了口令就改用 AES-GCM 加密，
     口令本身不保存、不上传，只在这个页面的内存里过一遍。
     格式：TTP1.<迭代次数>.<salt>.<iv>.<密文>，一律 base64url，转微信也不会被吃字符。 */
  const ITER = 120000;

  function toBin(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return s;
  }
  function fromBin(s) {
    const n = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) n[i] = s.charCodeAt(i);
    return n;
  }
  const b64u = u8 => btoa(toBin(u8)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const unb64u = t => {
    let s = String(t).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return fromBin(atob(s));
  };

  const cryptoOK = () => !!(window.crypto && crypto.subtle && crypto.getRandomValues);
  const SEALED = /^TTP1\./;

  async function deriveKey(pwd, salt, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pwd), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function sealText(text, pwd) {
    if (!cryptoOK()) throw new Error('这个浏览器不支持加密（要 https 或本机打开）');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(pwd, salt, ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(text)));
    return 'TTP1.' + ITER + '.' + b64u(salt) + '.' + b64u(iv) + '.' + b64u(ct);
  }

  async function openText(code, pwd) {
    if (!cryptoOK()) throw new Error('这个浏览器不支持解密（要 https 或本机打开）');
    if (!pwd) throw new Error('这是加密备份码，请先填口令');
    const parts = String(code).replace(/\s+/g, '').split('.');
    if (parts.length !== 5 || parts[0] !== 'TTP1') throw new Error('这不是加密备份码');
    const iter = parseInt(parts[1], 10) || ITER;
    let key, pt;
    try {
      key = await deriveKey(pwd, unb64u(parts[2]), iter);
      pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(parts[3]) }, key, unb64u(parts[4]));
    } catch (e) {
      throw new Error('口令不对（或备份码被改坏了）');
    }
    return new TextDecoder().decode(pt);
  }

  /* ---------- 侧栏 + 路由 ---------- */
  let cats = [];

  /* 导航栏：分类标题可折叠（记在本机）、标题带数量、命中词高亮、最近用过单独一栏。
     折叠状态键 tt:nav:fold:<分类>；最近用过的键 tt:recent（最多 5 个 id）。 */
  const NAVK = { recent: 'tt:recent', fold: c => 'tt:nav:fold:' + c };
  function isFolded(c) { return lsGet(NAVK.fold(c), false) === true; }

  /* ---------- 用途小节（1224c 导航重排） ----------
     98 个工具平铺在 6 个大类里，找东西全靠扫。再切一层「你拿它干什么」：
     大类标题和数量不动，点开之后按小节归堆。
     SUBS 定小节的顺序，SUB 定每个工具归哪一节。
     以后新增工具忘了登记也不会消失，会落到「其他」。
     两份表要一起维护：只改 SUB 不改 SUBS，新小节会排在该分类最后。 */
  const SUBS = {
    '数值与单位': ['坐标与测量', '单位与比例', '计算与数论', '时间与钱', '校验'],
    '数据与格式': ['坐标与 GIS', '表格与 CSV', 'JSON 系', '标记与查询', '文档', '学习'],
    '文本': ['清洗与修复', '比较与统计', '命名与格式', '生成', '识别与校验', '正则'],
    '编码与加密': ['Base64 与 URL', '哈希与签名', '加解密', '随机与口令', '图形码'],
    '图片与媒体': ['二维码', '图片处理', '证件与签名', '设计与配色'],
    '网络与开发': ['时间与日期', '网络与 IP', '系统与部署', '颜色与样式']
  };
  const SUB = {
    coord: '坐标与测量', coordstr: '坐标与测量', 'coord-area': '坐标与测量', 'coord-mask': '坐标与测量',
    azimuth: '坐标与测量', helmert: '坐标与测量', dms: '坐标与测量', earthwork: '坐标与测量', slope: '坐标与测量',
    unit: '单位与比例', scale: '单位与比例', ratio: '单位与比例', capacity: '单位与比例',
    base: '计算与数论', roman: '计算与数论', percent: '计算与数论', math: '计算与数论',
    factor: '计算与数论', random: '计算与数论',
    'loan-tax': '时间与钱', rmb: '时间与钱', timezone: '时间与钱',
    crc: '校验',

    'dxf-shp': '坐标与 GIS', 'shp-attr': '坐标与 GIS', 'kml-gpx': '坐标与 GIS',
    'csv-query': '表格与 CSV', 'xlsx-formula': '表格与 CSV',
    json2code: 'JSON 系', 'json-schema': 'JSON 系', 'json-yaml': 'JSON 系',
    'json-csv': 'JSON 系', 'json-toml': 'JSON 系', json: 'JSON 系',
    'cfg-json': 'JSON 系',
    xml: '标记与查询', 'xml-json': '标记与查询', 'md-html': '标记与查询',
    sql: '标记与查询', cron: '标记与查询',
    'pdf-tool': '文档', flashcard: '学习',

    gbk: '清洗与修复', sensitive: '清洗与修复', lines: '清洗与修复',
    repeat: '清洗与修复', obfuscate: '清洗与修复',
    'text-stats': '比较与统计', diff: '比较与统计',
    case: '命名与格式', slug: '命名与格式', ascii: '命名与格式', entities: '命名与格式',
    lorem: '生成',
    idcard: '识别与校验', holiday: '识别与校验', srt: '识别与校验',
    regex: '正则',

    base64: 'Base64 与 URL', 'base64-file': 'Base64 与 URL', url: 'Base64 与 URL', 'url-parse': 'Base64 与 URL',
    hash: '哈希与签名', hmac: '哈希与签名', jwt: '哈希与签名', 'basic-auth': '哈希与签名',
    aes: '加解密',
    id: '随机与口令', password: '随机与口令', token: '随机与口令',
    barcode: '图形码',

    'qr-sheet': '二维码', 'qr-read': '二维码', 'qr-style': '二维码', qrcode: '二维码',
    'img-exif': '图片处理', 'img-join': '图片处理', 'img-mosaic': '图片处理',
    'img-watermark': '图片处理', 'img-grid': '图片处理', 'img-resize': '图片处理', 'img-gif': '图片处理',
    'id-photo': '证件与签名', signature: '证件与签名',
    'color-css': '设计与配色', 'svg-min': '设计与配色',

    timestamp: '时间与日期', 'date-calc': '时间与日期',
    'ipv4-subnet': '网络与 IP', 'ipv4-conv': '网络与 IP', mac: '网络与 IP',
    'ipv6-ula': '网络与 IP', 'http-status': '网络与 IP', mime: '网络与 IP',
    chmod: '系统与部署', docker: '系统与部署', device: '系统与部署', git: '系统与部署',
    color: '颜色与样式', meta: '颜色与样式'
  };

  /* 把一个词在标题里命中的那一段包成 <mark>，搜「哈希」时能一眼看到命中的是哪几个字 */
  function nameNode(text, k) {
    const box = el('span', 'nm');
    const i = k ? text.toLowerCase().indexOf(k) : -1;
    if (i < 0) { box.textContent = text; return box; }
    box.append(text.slice(0, i), el('mark', '', text.slice(i, i + k.length)), text.slice(i + k.length));
    return box;
  }

  function itemEl(t, k) {
    const a = el('a', 'item');
    a.href = '#' + t.id;
    a.dataset.id = t.id;
    a.dataset.cat = t.cat;
    a.title = t.title + (t.desc ? ' — ' + t.desc : '');
    a.append(el('span', 'ico', t.icon || '·'), nameNode(t.title, k));
    return a;
  }

  function renderList(kw) {
    const listEl = $('#list');
    const k = (kw || '').trim().toLowerCase();
    /* 描述式搜索：按空格 / 逗号 / 顿号拆词，「excel 转 json」这种描述也能命中，
       每个词都要在标题、描述、关键词或所属小节里出现过（AND）。
       比以前「整串 includes」宽容得多——记不住工具名也能找。 */
    let words = k.split(/[\s,，、;；/]+/).filter(Boolean);
    /* 中文没有分词，「把 PDF 转成 Word」里的「把」这种单字会把 OR 兜底搅成一锅粥，
       多词时把单字丢掉；只输入一个单字（比如「码」）时还是照用 */
    if (words.length > 1) words = words.filter(w => w.length > 1);
    const hay = t => (t.title + ' ' + (t.desc || '') + ' ' + (t.kw || '') + ' ' + (SUB[t.id] || '')).toLowerCase();
    const hitAll = t => !words.length || words.every(w => hay(t).includes(w));
    /* 「excel 转 json」这种跨词描述，严格 AND 可能一个都命不中（Excel 公式和 JSON 工具是两拨），
       这时退成 OR 给一组候选，总比空手强 */
    const loose = words.length > 0 && !tools.some(hitAll);
    const hitOf = t => loose ? words.some(w => hay(t).includes(w)) : hitAll(t);
    listEl.textContent = '';
    let shown = 0;
    cats.forEach(c => {
      const hit = tools.filter(t => t.cat === c && hitOf(t));
      if (!hit.length) return;
      shown += hit.length;
      const folded = !words.length && isFolded(c);
      const h = el('button', folded ? 'cat fold' : 'cat');
      h.type = 'button';
      h.dataset.cat = c;
      h.setAttribute('aria-expanded', folded ? 'false' : 'true');
      h.append(el('span', 'catnm', c), el('span', 'n', String(hit.length)), el('span', 'chev', folded ? '▸' : '▾'));
      listEl.append(h);
      if (folded) return;
      if (words.length) {
        /* 搜索时平铺：结果本来就少，再套一层小节标题反倒碍眼 */
        hit.forEach(t => listEl.append(itemEl(t, k)));
        return;
      }
      /* 浏览时按用途小节归堆：先按 SUBS 的顺序排，没登记的小节追加到最后 */
      const names = (SUBS[c] || []).filter(s => hit.some(t => (SUB[t.id] || '其他') === s));
      hit.forEach(t => {
        const s = SUB[t.id] || '其他';
        if (!names.includes(s)) names.push(s);
      });
      names.forEach(s => {
        const box = el('div', 'grp');
        box.append(el('div', 'subh', s));
        hit.filter(t => (SUB[t.id] || '其他') === s).forEach(t => box.append(itemEl(t, k)));
        listEl.append(box);
      });
    });
    if (!listEl.children.length) listEl.append(emptyHint(k));
    const meta = $('#smeta');
    if (meta) meta.textContent = k ? '找到 ' + shown + ' 个工具' : '共 ' + tools.length + ' 个工具 · ' + cats.length + ' 类';
    mark();
  }

  /* 搜不到的时候别只丢一句「没找到」：站是纯静态的，没有后端收单，
     所以只做两件事——① 把需求整理成一句话一键复制，粘给豆包就行；
     ② 有 GitHub 账号的直接去仓库开 issue，标题预填好。 */
  function emptyHint(k) {
    const box = el('div', 'empty');
    box.append(el('p', 'note', k ? '没找到「' + k + '」相关的工具。' : '没有可显示的工具。'));
    if (!k) return box;
    const want = '想要一个「' + k + '」相关的工具';
    const b = btn('复制需求', async () => {
      const txt = want + '。\n（现在工具箱 ' + tools.length + ' 个工具里没有覆盖到，页面：' + location.origin + location.pathname + '）';
      const ok = await copyText(txt);
      flash(b, ok ? '已复制，粘给豆包就行' : '复制失败，手动选一下');
    }, 'ghost');
    const a = el('a', 'btn ghost', '去仓库登记');
    a.href = 'https://github.com/zonghewang/some-quite-web-page/issues/new?title=' + encodeURIComponent(want);
    a.target = '_blank';
    a.rel = 'noopener';
    box.append(btns(b, a));
    return box;
  }

  /* 最近用过：顶栏下面一排小胶囊，省得每次从头翻分类 */
  function recentIds() {
    const a = lsGet(NAVK.recent, []);
    return Array.isArray(a) ? a : [];
  }
  function pushRecent(id) {
    if (!id) return;
    const a = recentIds().filter(x => x !== id);
    a.unshift(id);
    lsSet(NAVK.recent, a.slice(0, 5));
  }
  function renderRecent() {
    const box = $('#recent');
    if (!box) return;
    const list = recentIds().map(id => tools.find(t => t.id === id)).filter(Boolean);
    box.textContent = '';
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    box.append(el('div', 'rlab', '最近用过'));
    const row = el('div', 'rrow');
    list.forEach(t => {
      const a = el('a', 'rchip');
      a.href = '#' + t.id;
      a.title = t.title;
      a.append(el('span', 'ico', t.icon || '·'), el('span', '', t.title));
      row.append(a);
    });
    box.append(row);
  }

  function mark() {
    const id = location.hash.replace('#', '');
    document.querySelectorAll('.item').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    const on = document.querySelector('.item.on');
    document.querySelectorAll('#list .cat').forEach(h => h.classList.toggle('on', !!on && h.dataset.cat === on.dataset.cat));
    /* 当前工具如果在收起的那一类里，先把那一类展开，再把这一项滚进可视区 */
    if (on && on.scrollIntoView && window.innerWidth > 860) {
      try { on.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
  }

  /* 切到某个工具时：展开它所在分类（用户此前手动收起的也展开，否则侧栏上看不到高亮） */
  function revealActive(id) {
    const t = tools.find(x => x.id === id);
    if (!t || !isFolded(t.cat)) return;
    lsSet(NAVK.fold(t.cat), false);
    renderList($('#q').value);
  }

  /* 旧的深链一律转到合并后的工具，避免别人存的书签失效 */
  const ALIAS = { dms: 'coord' };

  /* ---------- 本地记忆：上次打开的工具 + 每个工具自己的输入 ----------
     localStorage 里三把键：
       tt:last      上次看的工具 id
       tt:st:<id>   这个工具最近一次的输入快照
       tt:hs:<id>   这个工具的输入历史（最多 8 条）
     快照按「可见输入控件的 DOM 顺序」存值，控件数量变了就不还原（动态加行的工具不冒险）。
     全部只在本机，不上传。 */
  const LK = { last: 'tt:last', st: id => 'tt:st:' + id, hs: id => 'tt:hs:' + id };
  /* 以前每条工具只留 8 条；现在还留常量只为备忘，实际不限制（写不下时自动丢最旧的） */
  /* const HMAX = 8; */
  const SMAX = 200000;
  let leaveHook = null;   /* 切走当前工具前，先把它的输入落盘 */
  /* 一键清空后要重载页面，pagehide 还会调 leaveHook→save()，会把刚清的记录又写回一条。
     清空期间把它关掉。 */
  let wiping = false;
  window.addEventListener('pagehide', () => { if (!wiping && leaveHook) try { leaveHook(); } catch (e) {} });

  function lsGet(k, d) {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  /** 写不进去（配额满 / 隐私模式）返回 false，调用方自己决定丢旧数据 */
  function lsWrite(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* 1222r 起「打开工具就还原上次输入」整块关掉，tt:st:<id> 变成死数据——没人读、也没人再写。
     但老浏览器的 localStorage 里还压着这些快照（每个工具最多 200KB），白占配额。
     1222w 起进站顺手清一次：用 tt:stClean 打标记，只扫一遍；万一以后又启用快照，
     新写进去的 tt:st:* 不会被这个一次性清理误删。 */
  (function purgeStaleSnapshots() {
    try {
      if (localStorage.getItem('tt:stClean') === '1') return;
      const dead = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('tt:st:') === 0) dead.push(k);
      }
      dead.forEach(k => lsDel(k));
      /* 只有真删到东西才落标记：不然「清空全部存储数据」后重载会再写一个 tt:stClean，
         白留一个键（而且让人以为没清干净）。没东西可删时这个循环每次加载跑一遍也没成本。 */
      if (dead.length) localStorage.setItem('tt:stClean', '1');
    } catch (e) {}
  })();

  /* localStorage 在个别手机 WebView / 隐私模式 / iOS 长期不用会被清掉，
     所以「上次打开的工具」再往 cookie 里存一份做兜底（只存一个 id，很小）。 */
  function ckSet(k, v) {
    try { document.cookie = k + '=' + encodeURIComponent(v) + '; path=/tools/; max-age=31536000; SameSite=Lax'; } catch (e) {}
  }
  function ckGet(k) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }
  function storageOK() {
    try {
      localStorage.setItem('tt:probe', '1');
      const ok = localStorage.getItem('tt:probe') === '1';
      localStorage.removeItem('tt:probe');
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- 一键清空本机存储 ----------
     只清「记录类」：tt:*（历史、快照、上次工具、探针）和 PDF 渲染偏好。
     tools.flashcard.v1 是用户自己写进去的内容（卡片本身），不算记录，不在这里删。 */
  const WIPE_KEYS = ['tools.pdfjs.pref'];
  function wipeTargets() {
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (k.indexOf('tt:') === 0 || WIPE_KEYS.indexOf(k) >= 0) keys.push(k);
      }
    } catch (e) {}
    return keys;
  }
  function wipeSummary() {
    const keys = wipeTargets();
    let nTools = 0, nRec = 0, bytes = 0;
    keys.forEach(k => {
      const v = (() => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } })();
      bytes += k.length + v.length;
      if (k.indexOf('tt:hs:') === 0) {
        try {
          const arr = JSON.parse(v);
          if (Array.isArray(arr) && arr.length) { nTools++; nRec += arr.length; }
        } catch (e) {}
      }
    });
    return { keys, nTools, nRec, kb: Math.max(1, Math.round(bytes / 1024)) };
  }
  function wipeStored() {
    const keys = wipeTargets();
    keys.forEach(k => lsDel(k));
    try { document.cookie = 'ttlast=; path=/tools/; max-age=0; SameSite=Lax'; } catch (e) {}
    return keys.length;
  }

  /** 参与记忆的控件：文件框、按钮、只读结果框都不算 */
  function ctrls(pane) {
    return [...pane.querySelectorAll('input, textarea, select')].filter(n =>
      n.type !== 'file' && n.type !== 'button' && n.type !== 'submit' &&
      !(n.tagName === 'TEXTAREA' && n.readOnly));
  }
  function sigOf(list) {
    return list.slice(0, 24).map(n => n.tagName + '/' + (n.type || '')).join(',');
  }
  function snap(pane) {
    const list = ctrls(pane);
    return list.map(n => (n.type === 'checkbox' || n.type === 'radio') ? (n.checked ? 1 : 0) : n.value);
  }
  function snapMeta(pane) {
    return { sig: sigOf(ctrls(pane)), n: ctrls(pane).length };
  }
  /** 还原：控件数量对不上也不整个放弃，按顺序尽量还原前 N 个（小的工具常会在末尾动态加行） */
  function applySnap(pane, v) {
    const list = ctrls(pane);
    if (!v || !v.length || !list.length) return 0;
    const n = Math.min(list.length, v.length);
    for (let i = 0; i < n; i++) {
      const c = list[i];
      if (c.type === 'checkbox' || c.type === 'radio') c.checked = !!v[i];
      else c.value = v[i] == null ? '' : v[i];
    }
    /* 值塞好以后统一广播一次，让工具自己重算 */
    for (let i = 0; i < n; i++) {
      list[i].dispatchEvent(new Event('input', { bubbles: true }));
      list[i].dispatchEvent(new Event('change', { bubbles: true }));
    }
    return n;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function preview(v, k, p) {
    if (p) return p.length > 74 ? p.slice(0, 74) + '…' : p;
    /* 优先显示「用户真动过的那几个框」，没有记录就挑最长的两个（长的通常是粘进来的正文） */
    let arr = (k || []).map(i => String(v && v[i] != null ? v[i] : '')).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!arr.length) {
      arr = (v || []).map(x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim())
        .filter(Boolean).sort((a, b) => b.length - a.length);
    }
    arr = arr.slice(0, 2);
    const s = arr.join(' ｜ ');
    return s ? (s.length > 74 ? s.slice(0, 74) + '…' : s) : '（空）';
  }
  function ftime(t) {
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    const hm = p(d.getHours()) + ':' + p(d.getMinutes());
    return (new Date().toDateString() === d.toDateString())
      ? '今天 ' + hm : (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + hm;
  }

  /* ---------- 「示例」按钮：给工具填一套能直接算出结果的样例值 ----------
     不做到每个工具都完美，原则只有两条：填进去要能出结果；匹配不到的控件一律不动。
     命中顺序：本工具专用样例（EX）→ 控件标签词典（LEX）→ 占位符（看着像数据才用）。 */
  const SAMPLE_TEXT = '你好，世界！Hello world 2026\n订单 123-4567，金额 1280.50，邮箱 hi@example.com\n第三行：尾巴 https://example.com/a?b=1';
  const SAMPLE_JSON = '{"name":"豆包","age":3,"tags":["a","b"],"ok":true,"items":[{"id":1}]}';
  const LEX = [
    [/正则|表达式|pattern|regex/i, '(\\d{3})-(\\d{4})'],
    [/替换为|替换成|改成|写成|with|replacement/i, '$1_$2'],
    [/json/i, SAMPLE_JSON],
    [/base64/i, '5L2g5aW977yM5LiW55WM'],
    [/md5|sha|哈希|摘要/i, 'hello'],
    [/邮箱|email/i, 'hi@example.com'],
    [/网址|url|链接|域名/i, 'https://example.com/a?b=1&c=2'],
    [/手机|电话|tel/i, '13800138000'],
    [/身份证/i, '11010519491231002X'],
    [/银行卡|卡号/i, '6222020200112233445'],
    [/经度|lng|lon|东经/i, '116.397428'],
    [/纬度|lat|北纬/i, '39.90923'],
    [/坐标|coord/i, '116.397428,39.90923'],
    [/金额|单价|价格|费用|预算|租金/i, '1280.50'],
    [/汇率/i, '7.24'],
    [/比例|缩放比|倍率|倍数/i, '1.5'],
    [/带号|zone/i, '39'],
    [/半径|边长|长度|宽度|高度|距离|面积|厚度/i, '12.5'],
    [/数量|次数|份数|条数|页数|个数|层数|台数|人数/i, '3'],
    [/颜色|color|色值/i, '#3b82f6'],
    [/透明度|不透明|alpha/i, '0.85'],
    [/字号|font-size|大小/i, '14'],
    [/分隔符|delimiter|separator|分隔/i, ','],
    [/关键词|搜索词|query|检索/i, '保湿 面霜'],
    [/文件名|名称|标题|name|slug/i, '示例文件'],
    [/姓名/i, '张三'],
    [/地址/i, '北京市朝阳区建国路 88 号'],
    [/备注|说明|描述|备注信息/i, '这是一条示例备注'],
    [/行|列表|清单|域名列表|多行/i, '苹果\n香蕉\n橙子\n苹果'],
    [/文本|原文|内容|正文|语料|source|input|输入|粘贴/i, SAMPLE_TEXT]
  ];
  /* 少数标签太泛、词典命不中的工具，单独给一份（key 用标签的子串，从长到短匹配） */
  const EX = {
    'http-status': { '状态码': '404' },
    'cron': { '表达式': '0 9 * * 1-5' },
    'time-zone': { '城市': 'Asia/Shanghai' },
    'git': { '命令': 'git rebase -i HEAD~3' },
    'radius': { '经度': '116.397428', '纬度': '39.90923', '半径': '500' }
  };
  const PH_BAD = /可选|选填|留空|不填|默认为|默认值|会自动|会自动|会自动|粘|输入|填写|多个用|用逗号|每行一个|换行/;
  function labelOf(ctrl) {
    const f = ctrl.closest ? ctrl.closest('.field') : null;
    const l = f && f.querySelector('label.lab');
    return l ? l.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function todayStr() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function sampleFor(id, label, ctrl) {
    const ex = EX[id];
    if (ex) {
      for (const k of Object.keys(ex)) if (label && label.indexOf(k) >= 0) return ex[k];
    }
    for (const [re, val] of LEX) if (label && re.test(label)) return val;
    if (/日期|时间/.test(label)) return todayStr();
    const ph = String(ctrl.placeholder || '').trim();
    if (ph && ph.length <= 40 && !PH_BAD.test(ph) && /[\w\u4e00-\u9fa5]/.test(ph)) return ph;
    return null;
  }
  function fillExample(id, wrap) {
    const list = [...wrap.querySelectorAll('input, textarea')].filter(n =>
      n.type !== 'file' && n.type !== 'button' && n.type !== 'submit' &&
      n.type !== 'checkbox' && n.type !== 'radio' && n.type !== 'password' &&
      !n.readOnly && !n.disabled);
    let n = 0;
    list.forEach(c => {
      const v = sampleFor(id, labelOf(c), c);
      if (v == null) return;
      if (c.type === 'number' && !/^-?\d+(\.\d+)?$/.test(v)) return;
      if (c.type === 'color' && !/^#[0-9a-f]{3,8}$/i.test(v)) return;
      if (c.type === 'date') { c.value = todayStr(); } else { c.value = v; }
      c.dispatchEvent(new Event('input', { bubbles: true }));
      c.dispatchEvent(new Event('change', { bubbles: true }));
      n++;
    });
    return n;
  }

  /** 给当前工具挂上「自动记住 + 历史」 */
  function memHook(id, pane, wrap) {
    /* 控件查询一律在 wrap 里做：pane 上还挂着标题、描述和「上次看的是…」这些非输入节点 */
    const cnt = el('span', 'mem-cnt');
    const hb = btn('历史输入', () => toggleHist(), 'ghost mem-btn');
    /* 2026-12-23「忘掉本工具记录」移进历史弹窗底部，记忆栏只留条数和入口 */
    /* 2026-12-22 用户要求删掉「示例」按钮：工具统一改成「打开即默认值」，不再由按钮代填。
       fillExample()/LEX/EX 保留在上面备用，想恢复只要把下面三行取消注释。
    const ex = btn('示例', () => {
      const n = fillExample(id, wrap);
      if (!n) { flash(cnt, '这个工具要拖文件/画布操作，没有可填的示例'); return; }
      flash(cnt, '已填入 ' + n + ' 处示例');
    }, 'ghost mem-btn');
    */
    const bar = el('div', 'mem');
    bar.append(cnt, hb);
    wrap.prepend(bar);   /* 放在工具最上面，不用滚到底才看得见 */

    let pop = null, escH = null, t = 0, dirty = false;   /* dirty = 用户真的动过输入 */
    /* 1222e 起历史面板改成带遮罩的弹窗，不再需要「点外面关闭」的 document 监听（原来的 offL） */
    let hint = '';                          /* 用户最后敲的那个框里的字，用来做历史条目预览 */
    const touched = new Set();              /* 动过哪几个框，历史条目里就预览哪几个 */

    const hist = () => lsGet(LK.hs(id), []);
    const paint = () => {
      const n = hist().length;
      cnt.textContent = n ? '已记住 ' + n + ' 条输入' : '输入会记进历史（不会自动填回来）';
      cnt.hidden = false;
      hb.hidden = false;
    };

    const save = () => {
      const v = snap(pane);
      if (JSON.stringify(v).length > SMAX) { flash(cnt, '内容太大，这条没记'); return v; }
      lsWrite(LK.st(id), { v, sig: snapMeta(pane).sig, n: v.length });
      const hs = hist();
      if (same(hs[0] && hs[0].v, v)) return v;
      hs.unshift({ t: Date.now(), v, k: [...touched].filter(i => i >= 0), p: hint || undefined });
      /* 条数不限；真写不进去（浏览器配额）就从最旧的开始丢，保证新的能存 */
      let dropped = 0;
      while (hs.length && !lsWrite(LK.hs(id), hs)) { hs.pop(); dropped++; }
      if (dropped) flash(cnt, '空间不足，丢了 ' + dropped + ' 条最旧的');
      paint();
      return v;
    };
    const saveQuiet = () => {
      const v = snap(pane);
      if (JSON.stringify(v).length <= SMAX) lsWrite(LK.st(id), { v, sig: snapMeta(pane).sig, n: v.length });
    };
    /* 只认人手触发的事件：工具内部自己 dispatch 的 change（挂载时算一次）不算用户输入 */
    const touch = e => {
      if (!e.isTrusted || !e.target || !e.target.tagName) return false;
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return false;
      touched.add(ctrls(pane).indexOf(e.target));
      const s2 = String(e.target.value == null ? '' : e.target.value).replace(/\s+/g, ' ').trim();
      if (s2) hint = s2.slice(0, 120);
      return true;
    };
    const onEdit = e => { if (!touch(e)) return; dirty = true; clearTimeout(t); };
    /* const onEditOld = e => { if (!touch(e)) return; dirty = true; clearTimeout(t); t = setTimeout(saveQuiet, 400); }; */
    const onCommit = e => { if (!touch(e)) return; dirty = true; clearTimeout(t); save(); };

    /* 切走工具时：动过才留一条历史（快照不再落盘，见文件末尾说明） */
    leaveHook = () => {
      clearTimeout(t);
      if (wiping || !dirty) return;    /* 清空中：别把刚清掉的记录写回去 */
      save();
    };

    /* 1222q：原来挂在 #pane 上——#pane 是常驻元素，切工具只清子节点、不摘监听，
       于是每访问一个工具就残留一组闭包，旧闭包写的是「当前」pane 的快照，
       结果所有访过的工具都在往自己的历史里塞别家的输入，看起来就是历史混成一锅。
       改挂到本工具的 wrap（每次切换都会重建），这块 DOM 一离开监听自然消失。 */
    wrap.addEventListener('input', onEdit);
    wrap.addEventListener('change', onCommit);

    function closePop() {
      if (!pop) return;
      pop.remove(); pop = null; hb.classList.remove('on');
      if (escH) { document.removeEventListener('keydown', escH); escH = null; }
    }

    /* 输入历史：带遮罩的弹窗（和导出/导入同一个 .mask + .sheet 骨架）。
       点遮罩不关闭（跟 1222d 一致），要关用 × / 关闭按钮 / ESC。 */
    function toggleHist() {
      if (pop) { closePop(); return; }
      pop = el('div', 'mask');
      const sheet = el('div', 'sheet');
      const hs = hist();

      const head = el('div', 'sheet-head');
      const x = el('button', 'sheet-x', '×');
      x.type = 'button';
      x.title = '关闭';
      head.append(el('b', null, '输入历史'), x);
      sheet.append(head);

      const okStore = storageOK();
      const sub = el('p', 'sheet-sub',
        (hs.length ? '共 ' + hs.length + ' 条' : '还没有记录') +
        ' · 只存在你这台机器的浏览器里' +
        (okStore ? '' : ' · 浏览器禁用了本地存储，记录存不住'));
      sheet.append(sub);

      if (!hs.length) {
        sheet.append(note(ctrls(pane).length
          ? '还没有记录。改一下上面的输入框、或者让工具算一次，就会存下第一条。'
          : '这个工具靠拖文件 / 画布操作，没有可记的输入框；上面那些按钮的结果也不方便重放，所以这里会是空的。'));
      } else {
        const list = el('div', 'histlist');
        let shown = 0;
        const STEP = 40;
        const draw = () => {
          const upto = Math.min(hs.length, shown + STEP);
          for (let i = shown; i < upto; i++) {
            const it = hs[i];
            const r = el('div', 'histrow');
            const m = el('button', 'hist-main');
            m.type = 'button';
            m.title = '恢复这一条输入';
            m.append(el('span', 'ht', ftime(it.t) + '　#' + (hs.length - i)), el('span', 'hp', preview(it.v, it.k, it.p)));
            m.addEventListener('click', () => {
              if (!applySnap(pane, it.v)) { flash(m, '这条记录的输入框数量对不上'); return; }
              closePop();
              flash(cnt, '已恢复 ' + ftime(it.t));
            });
            const d = el('button', 'hist-del', '×');
            d.type = 'button';
            d.title = '删掉这条';
            d.addEventListener('click', () => {
              const at = hs.findIndex(y => y.t === it.t);
              if (at >= 0) hs.splice(at, 1);
              lsWrite(LK.hs(id), hs);
              paint();
              /* 删空就换成空状态，否则就地重画列表，别把整个弹窗关了又开 */
              if (!hs.length) { closePop(); toggleHist(); return; }
              sub.textContent = '共 ' + hs.length + ' 条 · 只存在你这台机器的浏览器里';
              list.textContent = '';
              shown = 0;
              draw();
            });
            r.append(m, d);
            list.append(r);
          }
          shown = upto;
          more.hidden = shown >= hs.length;
          more.textContent = '再看 ' + (hs.length - shown) + ' 条';
        };
        const more = el('button', 'hbtn more');
        more.type = 'button';
        more.addEventListener('click', draw);
        sheet.append(list, more);
        draw();
      }

      const foot = el('div', 'sheet-foot');
      const exp1 = el('button', 'btn', '导出本工具');
      exp1.type = 'button';
      exp1.title = '把这个工具的 ' + hs.length + ' 条记录存成 JSON';
      exp1.addEventListener('click', () => {
        if (!hist().length) { flash(exp1, '还没东西可导'); return; }
        closePop();
        openExport([id], '本工具');
      });
      const expAll = el('button', 'btn', '导出全部工具');
      expAll.type = 'button';
      expAll.title = '把所有工具的历史打成一个 JSON';
      expAll.addEventListener('click', () => {
        const ids = tools.filter(x => lsGet(LK.hs(x.id), []).length).map(x => x.id);
        if (!ids.length) { flash(expAll, '还没东西可导'); return; }
        closePop();
        openExport(ids, '全部工具');
      });
      const imp = el('button', 'btn', '导入备份');
      imp.type = 'button';
      imp.title = '把之前导出的 JSON / 备份码文件读回来';
      const fi = el('input');
      fi.type = 'file';
      fi.accept = '.json,.txt,.b64,application/json,text/plain';
      fi.hidden = true;
      const merged = n => {
        paint();
        closePop(); toggleHist();
        flash(cnt, '导入了 ' + n + ' 条');
      };
      fi.addEventListener('change', () => {
        const f = fi.files && fi.files[0];
        if (!f) return;
        importHist(f, merged, msg => flash(imp, msg), text => {
          closePop();
          openImport(merged, text);   /* 加密备份码：打开抽屉补口令 */
        });
        fi.value = '';
      });
      imp.addEventListener('click', () => fi.click());

      /* 手机上没法「选文件」时用这个：直接贴一段 Base64 / 加密备份码 */
      const pasteImp = el('button', 'btn', '粘贴备份码');
      pasteImp.type = 'button';
      pasteImp.title = '把导出的备份码贴进来（Base64 或加密的都可以）';
      pasteImp.addEventListener('click', () => {
        closePop();
        openImport(merged);
      });

      /* 原来在记忆栏的「忘掉本工具记录」，挪到这里：跟历史条目放在一起更好理解 */
      const forget = el('button', 'btn ghost danger', '忘掉本工具记录');
      forget.type = 'button';
      forget.title = '只清掉这个工具的历史和快照，别的工具不动';
      forget.addEventListener('click', () => {
        lsDel(LK.st(id));
        lsDel(LK.hs(id));
        dirty = false;
        paint();
        closePop();
        flash(cnt, '已忘掉「' + (tools.find(x => x.id === id) || {}).title + '」的记录');
      });

      /* 一键清空：把本机存的所有记录抹掉（历史按工具清太慢，这个是一次到底） */
      const wipe = el('button', 'btn ghost danger', '清空全部存储数据');
      wipe.type = 'button';
      wipe.title = '清掉所有工具的输入历史、快照和偏好设置';
      wipe.addEventListener('click', () => {
        if (sheet.querySelector('.wipebox')) return;
        const sm = wipeSummary();
        const box = el('div', 'wipebox');
        box.append(el('b', null, '确认清空这台机器上存下的记录？'));
        box.append(el('p', null,
          '· ' + sm.nTools + ' 个工具的输入历史，共 ' + sm.nRec + ' 条\n' +
          '· 各工具上次输入的快照、上次打开的工具、最近用过的记录\n' +
          '· PDF 渲染偏好等设置'));
        box.append(el('p', 'wipe-note', '以上合计大约 ' + sm.kb + ' KB。'));
        box.append(el('p', 'wipe-note',
          '学习闪卡里你写的卡片不会被清。清完页面会重新加载，' +
          '这些记录就找不回来了——除非之前导出过备份。'));
        const row = el('div', 'wipe-row');
        const yes = el('button', 'btn primary', '确认清空');
        yes.type = 'button';
        const no = el('button', 'btn', '取消');
        no.type = 'button';
        no.addEventListener('click', () => box.remove());
        yes.addEventListener('click', () => {
          wiping = true;                       /* 别让重载时 pagehide 的 leaveHook 把记录写回来 */
          const n = wipeStored();
          yes.textContent = n ? '已清 ' + n + ' 项，正在重载…' : '本来就没有可清的，正在重载…';
          yes.disabled = true; no.disabled = true;
          /* 必须真重载：只改 hash 的跳转浏览器当同文档导航，页面状态（弹窗、旧 DOM）都还在 */
          setTimeout(() => { try { location.reload(); } catch (e) { location.href = location.pathname + location.search + location.hash; } }, 420);
        });
        row.append(yes, no);
        box.append(row);
        sheet.append(box);
        box.scrollIntoView({ block: 'nearest' });
      });

      const closeBtn = el('button', 'btn ghost', '关闭');
      closeBtn.type = 'button';
      foot.append(exp1, expAll, imp, pasteImp, forget, wipe, closeBtn, fi);
      sheet.append(foot);

      pop.append(sheet);
      document.body.append(pop);
      hb.classList.add('on');
      x.addEventListener('click', closePop);
      closeBtn.addEventListener('click', closePop);
      escH = e => { if (e.key === 'Escape') closePop(); };
      document.addEventListener('keydown', escH);
      /* 遮罩点击不关闭（1222d 定的规矩），只有 × / 关闭 / ESC 能走 */
    }


    /* 2026-12-22 起不再「打开就填上次的输入」：用户要的是每个工具切进来都是它自己的默认值。
       原因不只是习惯问题——applySnap 是按控件顺序硬塞的，工具改过布局以后，
       旧快照会把 '' 或别的工具的值塞进新控件，看起来就是「这块功能不认自己的默认值」。
       想找回某次输入，走「历史输入」自己点那一条，显式恢复。
    const st = lsGet(LK.st(id), null);
    const saved = st && (Array.isArray(st) ? st : st.v);
    if (saved && saved.length) {
      const n = applySnap(pane, saved);
      dirty = false;
      if (n) {
        const short = n < saved.length;
        flash(cnt, short ? '已还原 ' + n + ' 个框（工具布局变了）' : '已恢复上次输入');
        cnt.hidden = false;
      }
    }
    */
    paint();
  }

  /* ---------- 历史记录的导出 / 导入 ---------- */
  function histBundle(ids) {
    const out = {
      app: '小网页集 · 工具箱', kind: 'tool-history', v: 1,
      exportedAt: new Date().toISOString(), tools: {}
    };
    let total = 0;
    ids.forEach(i => {
      const hs = lsGet(LK.hs(i), []);
      if (!hs.length) return;
      const t = tools.find(x => x.id === i);
      out.tools[i] = { id: i, title: t ? t.title : i, count: hs.length, history: hs };
      total += hs.length;
    });
    return { data: out, total: total, tools: Object.keys(out.tools).length };
  }

  function stamp() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  /* 导出弹窗：先看清楚有多大、多少条，再自己选「复制」还是「下载」——
     手机上直接触发下载经常落不了地，复制反而更靠谱。
     另外给一套 Base64 备份码：微信/QQ 转发不会把引号换行搞坏。 */
  function openExport(ids, label) {
    const b = histBundle(ids);
    if (!b.total) return false;

    const json = JSON.stringify(b.data, null, 1);
    let b64 = null;                       /* 用到才编码，几 MB 的备份不白算 */
    let fmt = 'json';

    const back = el('div', 'mask');
    const sheet = el('div', 'sheet');
    const head = el('div', 'sheet-head');
    head.append(el('b', null, '导出历史记录'), el('button', 'sheet-x', '×'));
    head.lastChild.type = 'button';

    const meta = el('p', 'sheet-sub');
    const warn = el('span', 'sheet-warn', '内容是明文（可能含坐标、身份证号等），发出去前想清楚。');

    /* JSON / Base64 两档切换 */
    const seg = el('div', 'seg');
    const sJson = el('button', 'seg-b on', 'JSON');
    const sB64 = el('button', 'seg-b', 'Base64 码');
    sJson.type = sB64.type = 'button';
    sJson.title = '结构化 JSON，适合存文件、电脑上编辑';
    sB64.title = '一长串连续字符，适合微信/QQ 直接发，不会被改坏';
    seg.append(sJson, sB64);

    const ta = el('textarea', 'ta sheet-json');
    ta.readOnly = true;
    ta.spellcheck = false;

    const foot = el('div', 'sheet-foot');
    const cp = el('button', 'btn primary', '复制 JSON');
    cp.type = 'button';
    const dl = el('button', 'btn', '下载 .json');
    dl.type = 'button';
    const close = el('button', 'btn ghost', '关闭');
    close.type = 'button';
    foot.append(cp, dl, close);

    const tip = el('p', 'note');

    /* 可选口令：填了就把备份码加密，导入时必须同一个口令 */
    const errl = el('p', 'note sheet-warn');
    errl.hidden = true;
    const pwdRow = el('div', 'pwdrow');
    const pwd = el('input', 'in sheet-pwd');
    pwd.type = 'password';
    pwd.placeholder = '可选口令（填了就导出加密备份码）';
    pwd.autocomplete = 'new-password';
    const pwdEye = el('button', 'hbtn', '看');
    pwdEye.type = 'button';
    pwdEye.title = '显示 / 隐藏口令';
    pwdRow.append(pwd, pwdEye);

    let cur = json, pending = 0;
    const nameOf = () => '工具箱历史-' + label + '-' + stamp() + (fmt === 'json' ? '.json' : (pwd.value ? '-加密备份码.txt' : '-备份码.txt'));
    const isSealed = () => !!(pwd.value && fmt !== 'json');
    const mimeOf = () => (fmt === 'json' ? 'application/json' : 'text/plain;charset=utf-8');

    /* 加密是异步的（PBKDF2 十几万轮），期间先给个提示，别让人以为卡死 */
    async function build() {
      const my = ++pending;
      if (fmt === 'json') { cur = json; paintFmt(); return; }
      if (!pwd.value) { cur = b64 || (b64 = b64enc(json)); paintFmt(); return; }
      ta.value = '正在用口令加密…（口令越长越慢，几秒内）';
      try {
        const t = await sealText(json, pwd.value);
        if (my !== pending) return;
        cur = t;
        paintFmt();
      } catch (e) {
        if (my !== pending) return;
        cur = '';
        paintFmt();
        errl.textContent = '加密失败：' + (e && e.message ? e.message : e);
        errl.hidden = false;
      }
    }

    function paintFmt() {
      const txt = cur;
      const kb = (new Blob([txt]).size / 1024).toFixed(1);
      ta.value = txt.length > 400000 ? txt.slice(0, 400000) + '\n…（太长，这里只预览一部分，复制和下载都是完整内容）' : txt;
      meta.textContent = '';
      meta.append(label + '：' + b.tools + ' 个工具 · ' + b.total + ' 条记录 · ' + kb + ' KB（' +
        (fmt === 'json' ? 'JSON' : (pwd.value ? '加密备份码，口令才能解' : 'Base64 备份码')) + '）', el('br'), warn);
      warn.textContent = (fmt !== 'json' && pwd.value)
        ? '已加密：没有口令谁也解不开，口令丢了同样找不回。'
        : '内容是明文（可能含坐标、身份证号等），发出去前想清楚；填个口令就能加密。';
      sJson.classList.toggle('on', fmt === 'json');
      sB64.classList.toggle('on', fmt === 'b64');
      cp.textContent = fmt === 'json' ? '复制 JSON' : (pwd.value ? '复制加密码' : '复制备份码');
      dl.textContent = fmt === 'json' ? '下载 .json' : (pwd.value ? '下载 .txt' : '下载 .txt');
      tip.textContent = pwd.value
        ? '这一份是加密的：口令不写在码里，也没上传过任何地方。收的人要打开「历史输入 → 粘贴备份码」，贴码 + 输同一个口令才能导入；口令忘了就解不开了，没人能帮找回。'
        : (fmt === 'b64'
          ? '备份码适合直接发微信/QQ/备忘录：一长串字符，不会被自动加空格或改引号。收的人打开「历史输入 → 粘贴备份码」，贴进去就能合并。想加密就在上面填个口令。'
          : '手机装成 App 后，点「下载」有时会存进「文件」里不好找，用「复制 JSON」更稳：粘贴到微信/备忘录/邮件都行。发微信建议切到「Base64 码」。');
    }

    sJson.addEventListener('click', () => { if (fmt !== 'json') { fmt = 'json'; build(); } });
    sB64.addEventListener('click', () => { if (fmt !== 'b64') { fmt = 'b64'; build(); } });
    pwd.addEventListener('input', () => {
      errl.hidden = true;
      if (fmt === 'json' && pwd.value) { fmt = 'b64'; build(); return; }   /* 填了口令就自动切到备份码 */
      build();
    });
    pwdEye.addEventListener('click', () => {
      pwd.type = pwd.type === 'password' ? 'text' : 'password';
      pwdEye.textContent = pwd.type === 'password' ? '看' : '藏';
    });

    cp.addEventListener('click', async () => {
      if (!cur) { flash(cp, '还没生成'); return; }
      const ok = await copyText(cur);
      flash(cp, ok ? '已复制' : '复制失败，长按下面文本全选');
    });
    dl.addEventListener('click', () => {
      if (!cur) { flash(dl, '还没生成'); return; }
      download(nameOf(), cur, mimeOf());
      flash(dl, '已开始下载');
    });

    sheet.append(head, meta, seg, ta, pwdRow, errl, foot, tip);
    back.append(sheet);
    document.body.append(back);
    paintFmt();

    const kill = () => { back.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') kill(); };
    close.addEventListener('click', kill);
    head.lastChild.addEventListener('click', kill);
    /* 点遮罩不再关闭：手指/鼠标落在抽屉外沿时容易误触把内容清掉；要关只能用 ×、关闭按钮或 ESC。
       原先的遮罩关闭监听：
       back.addEventListener('click', e => { if (e.target === back) kill(); }); */
    document.addEventListener('keydown', esc);
    return true;
  }

  /* 粘贴导入：贴 Base64 / 加密备份码 / JSON，都走同一套合并逻辑 */
  function openImport(done, initText) {
    const back = el('div', 'mask');
    const sheet = el('div', 'sheet');
    const head = el('div', 'sheet-head');
    head.append(el('b', null, '导入备份'), el('button', 'sheet-x', '×'));
    head.lastChild.type = 'button';
    const sub = el('p', 'sheet-sub', '把导出的 Base64 备份码、加密备份码或 JSON 贴进来，和现有记录合并（同一条不会重复，条数不封顶）。');

    const ta = el('textarea', 'ta sheet-json');
    ta.placeholder = 'TT1:xxxxxxxx……（也可以直接贴 { "tools": { … } } 的 JSON）';
    ta.spellcheck = false;

    /* 口令框：贴的是 TTP1. 开头的加密码时才露出来 */
    const pwdRow = el('div', 'pwdrow');
    pwdRow.hidden = true;
    const pwd = el('input', 'in sheet-pwd');
    pwd.type = 'password';
    pwd.placeholder = '这份备份码的口令';
    pwd.autocomplete = 'off';
    const pwdEye = el('button', 'hbtn', '看');
    pwdEye.type = 'button';
    pwdRow.append(pwd, pwdEye);
    pwdEye.addEventListener('click', () => {
      pwd.type = pwd.type === 'password' ? 'text' : 'password';
      pwdEye.textContent = pwd.type === 'password' ? '看' : '藏';
    });

    const foot = el('div', 'sheet-foot');
    const ok = el('button', 'btn primary', '导入');
    ok.type = 'button';
    const close = el('button', 'btn ghost', '关闭');
    close.type = 'button';
    foot.append(ok, close);

    const errl = el('p', 'note sheet-warn');
    errl.hidden = true;
    const kb = el('p', 'note', '备份码前后有换行、空格都不影响，从微信里复制过来也能直接贴。加密备份码要同一个口令，错了会直接提示。');
    sheet.append(head, sub, ta, pwdRow, errl, foot, kb);
    back.append(sheet);
    document.body.append(back);

    const syncPwd = () => {
      const sealed = SEALED.test(ta.value.replace(/^\s+/, ''));
      pwdRow.hidden = !sealed;
      if (!sealed) { pwd.value = ''; }
      return sealed;
    };
    ta.addEventListener('input', syncPwd);
    if (initText) { ta.value = initText; syncPwd(); }

    setTimeout(() => {
      try { (pwdRow.hidden ? ta : pwd).focus(); } catch (e) {}
    }, 30);

    const kill = () => { back.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') kill(); };
    ok.addEventListener('click', () => {
      if (!ta.value.trim()) { flash(ok, '先贴内容'); return; }
      const sealed = syncPwd();
      if (sealed && !pwd.value) {
        errl.textContent = '这是加密备份码，先填口令'; errl.hidden = false;
        try { pwd.focus(); } catch (e) {}
        return;
      }
      errl.hidden = true;
      ok.disabled = true;
      ok.textContent = sealed ? '解锁中…' : '导入中…';
      mergeBundle(ta.value, pwd.value, n => { kill(); done(n); }, m => {
        ok.disabled = false; ok.textContent = '导入';
        errl.textContent = m; errl.hidden = false;
        flash(ok, '没导进去');
      });
    });
    close.addEventListener('click', kill);
    head.lastChild.addEventListener('click', kill);
    /* 点遮罩不再关闭（同上），要关只能用 ×、关闭按钮或 ESC。
       原先的遮罩关闭监听：
       back.addEventListener('click', e => { if (e.target === back) kill(); }); */
    document.addEventListener('keydown', esc);
  }

  /* 统一的合并入口：文本可能是加密备份码 / Base64 备份码 / JSON，先认出来再合并 */
  function mergeBundle(text, pwd, done, fail) {
    const raw = String(text == null ? '' : text);
    const go = s => {
      try {
        const b = JSON.parse(s);
        const src = b && b.tools;
        if (!src || typeof src !== 'object') throw new Error('这不像工具箱导出的备份');
        let n = 0, touchedTools = 0;
        Object.keys(src).forEach(i => {
          if (!tools.some(x => x.id === i)) return;      /* 不认识的工具就跳过 */
          const add = (src[i] && src[i].history || []).filter(x => x && x.v);
          if (!add.length) return;
          const cur = lsGet(LK.hs(i), []);
          const seen = new Set(cur.map(x => JSON.stringify([x.t, x.v])));
          const merged = cur.concat(add.filter(x => !seen.has(JSON.stringify([x.t, x.v]))))
            .sort((a, b2) => (b2.t || 0) - (a.t || 0));
          let arr = merged;
          while (arr.length && !lsWrite(LK.hs(i), arr)) arr.pop();
          n += add.length;
          touchedTools++;
        });
        if (!touchedTools) throw new Error('备份里没有可导入的记录');
        done(n);
      } catch (e) {
        fail('导入失败：' + (e && e.message ? e.message : e));
      }
    };

    let s = raw.trim();
    if (!s) { fail('导入失败：没有内容'); return; }
    if (SEALED.test(s.replace(/\s+/g, ''))) {
      openText(s, pwd).then(t => go(t), e => fail('导入失败：' + (e && e.message ? e.message : e)));
      return;
    }
    /* 以 { 或 [ 开头才当 JSON，其余（含 TT1: 前缀、纯 Base64）都按备份码解 */
    if (!/^[{[]/.test(s)) {
      try { s = b64dec(s); } catch (e) { fail('导入失败：这段既不是 JSON 也不是备份码'); return; }
    }
    go(s);
  }

  function importHist(file, done, fail, onSealed) {
    const fr = new FileReader();
    fr.onload = () => {
      const text = String(fr.result == null ? '' : fr.result);
      /* 选到的是加密备份码：不直接报错，打开粘贴抽屉把内容填好、让人补口令 */
      if (SEALED.test(text.replace(/^\s+/, '').replace(/\s+/g, '')) && onSealed) { onSealed(text); return; }
      mergeBundle(text, '', done, fail);
    };
    fr.readAsText(file);
  }

  /* 「应用启动回上次工具」只做一次：地址里的 ?src=pwa 会一直留在 search 里，
     不置位的话每次点侧栏触发 hashchange，show() 又会把 hash 拽回上次的工具，表现就是点了不跳转。 */
  let appLaunched = false;

  function show() {
    if (leaveHook) { try { leaveHook(); } catch (e) {} leaveHook = null; }
    let raw = location.hash.replace('#', '');
    /* 从桌面图标启动时地址是 index.html?src=pwa，没有锚点；
       这种「应用启动」优先回上次的工具，其他带锚点的分享链接照旧尊重链接。 */
    const appLaunch = !appLaunched && /(^|[?&])src=pwa(&|$)/.test(location.search);
    let lastId = lsGet(LK.last, '') || ckGet('ttlast');
    if (lastId && !tools.some(x => x.id === lastId)) lastId = '';
    if (!raw || (appLaunch && lastId)) {
      if (lastId && (!raw || raw !== lastId)) {
        raw = lastId;
        history.replaceState(null, '', location.pathname + location.search + '#' + raw);
      }
    }
    const id = ALIAS[raw] || raw;
    if (ALIAS[raw]) history.replaceState(null, '', '#' + id);
    if (appLaunch) {
      appLaunched = true;
      /* 启动那一下已经还原完，把 ?src=pwa 摘掉：地址栏干净，分享出去的也是工具直链 */
      history.replaceState(null, '', location.pathname + location.hash);
    }
    if (id === 'diag') { renderDiag(); return; }
    const t = tools.find(x => x.id === id) || tools[0];
    if (!t) return;
    const pane = $('#pane');
    pane.textContent = '';
    pane.append(el('h2', 'h2', t.title));
    if (t.desc) pane.append(el('p', 'desc', t.desc));
    const body = el('div', 'body');
    pane.append(body);
    try {
      t.ui(body);
    } catch (e) {
      body.append(note('这个工具加载出错了：' + (e && e.message ? e.message : e)));
    }
    lsSet(LK.last, t.id);
    ckSet('ttlast', t.id);
    pushRecent(t.id);
    renderRecent();
    revealActive(t.id);
    try { memHook(t.id, pane, body); } catch (e) {}
    if (lastId && lastId !== t.id) {
      const lt = tools.find(x => x.id === lastId);
      if (lt) {
        const jump = el('a', 'backlast', '上次看的是「' + lt.title + '」→ 回去');
        jump.href = '#' + lastId;
        body.prepend(jump);
      }
    }
    mark();
    document.title = t.title + ' · 小网页集工具箱';
    setSide(false);
  }

  function renderDiag() {
    const pane = $('#pane');
    pane.textContent = '';
    pane.append(el('h2', 'h2', '还原自检'));
    pane.append(el('p', 'desc', '「打开时跳回上次的工具」靠这几项，出问题时把这张表截图发我。'));
    let swTxt = '未注册';
    try {
      if (navigator.serviceWorker) {
        swTxt = navigator.serviceWorker.controller ? '已接管（controller 在）' : '已注册，但当前页还没被接管';
      }
    } catch (e) { swTxt = '拿不到：' + e.message; }
    const mode = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ? '独立 App 窗口' : '浏览器标签页';
    const rows = [
      ['页面版本', (document.querySelector('.foot') && document.querySelector('.foot').textContent.match(/版本\s*(\S+)/) || [])[1] || '未知'],
      ['Service Worker', swTxt],
      ['显示模式', mode],
      ['本地存储可用', storageOK() ? '可以' : '被禁用 / 写不进去'],
      ['localStorage 里的上次工具', lsGet(LK.last, '（空）')],
      ['cookie 里的上次工具', ckGet('ttlast') || '（空）'],
      ['有记录的工具数', String(tools.filter(x => lsGet(LK.hs(x.id), []).length).length)],
      ['当前地址', location.href.replace(/^https?:\/\/[^/]+/, '')]
    ];
    const box = el('div', 'body');
    box.append(table(['项', '值'], rows, [0, 1]));
    const again = btn('刷新这个页面', () => location.reload(), 'primary');
    const back = btn('回上次的工具', () => {
      const last = lsGet(LK.last, '') || ckGet('ttlast');
      location.hash = '#' + (last || tools[0].id);
    }, 'ghost');
    box.append(btns(again, back), note('判断标准：能跳回 = 「localStorage 里的上次工具」有值。若这项是空的，多半是浏览器清过存储（iOS 长期不用会清），这时 cookie 兜底也一起被清是正常的，用「导出全部工具」留备份。'));
    pane.append(box);
    document.title = '还原自检 · 小网页集工具箱';
  }

  /* 手机抽屉开关：抽屉 + 遮罩一起切，桌面宽度下忽略 */
  function setSide(open) {
    const side = $('#side');
    if (!side) return;
    if (open && window.innerWidth > 860) return;
    side.classList.toggle('open', !!open);
    const scrim = $('#scrim');
    if (scrim) scrim.classList.toggle('show', !!open && window.innerWidth <= 860);
  }

  /* 统一收起：抽屉和遮罩必须一起收。只收抽屉会留下一层 z-index 29 的全屏遮罩，
     把整页（连☰）都盖死，只能刷新（1224l 修） */
  function closeSide() {
    const side = $('#side');
    if (side) side.classList.remove('open');
    const scrim = $('#scrim');
    if (scrim) scrim.classList.remove('show');
  }

  function start() {
    cats = [];
    tools.forEach(t => {
      t.cat = t.cat || '其他';
      if (!cats.includes(t.cat)) cats.push(t.cat);
    });
    renderList('');
    renderRecent();
    show();
    window.addEventListener('hashchange', show);
    /* 手机返回 / 切后台再回来时，页面可能从 bfcache 直接恢复，这时按当前锚点重建一次 */
    window.addEventListener('pageshow', e => { if (e.persisted) show(); });
    $('#q').addEventListener('input', e => {
      const clr = $('#qclr');
      if (clr) clr.hidden = !e.target.value;
      renderList(e.target.value);
    });
    /* 搜索框里按回车直接跳第一个命中项，不用再挪鼠标 */
    $('#q').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const first = document.querySelector('#list .item');
        if (first) { location.hash = first.getAttribute('href'); e.target.blur(); }
      }
    });
    const clr = $('#qclr');
    if (clr) clr.addEventListener('click', () => { $('#q').value = ''; clr.hidden = true; renderList(''); $('#q').focus(); });
    /* 点了某个工具就把手机抽屉收起来，别挡着内容 */
    $('#list').addEventListener('click', e => {
      const a = e.target.closest ? e.target.closest('.item') : null;
      if (a && window.innerWidth <= 860) closeSide();
    });
    /* 点分类标题收起/展开（键名进 localStorage，刷新后还是你收的那个样子） */
    $('#list').addEventListener('click', e => {
      const h = e.target.closest ? e.target.closest('.cat') : null;
      if (!h) return;
      const c = h.dataset.cat;
      lsSet(NAVK.fold(c), !isFolded(c));
      renderList($('#q').value);
    });
    /* / 聚焦搜索框，Esc 清空；在输入框/文本域里打字时不抢键 */
    document.addEventListener('keydown', e => {
      const tg = e.target;
      const tag = (tg.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || tg.isContentEditable;
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault(); $('#q').focus(); $('#q').select();
      } else if (e.key === 'Escape' && tg === $('#q')) {
        $('#q').value = ''; if (clr) clr.hidden = true; renderList(''); $('#q').blur();
      } else if (e.key === 'Escape') {
        const s2 = $('#side');
        if (s2 && s2.classList.contains('open')) closeSide();
      }
    });
    $('#menuBtn').addEventListener('click', () => setSide(!$('#side').classList.contains('open')));
    /* 手机抽屉自己的关闭按钮（顶栏那条 ☰ 在抽屉外，抽屉盖上后点不到） */
    const closeBtn = $('#sideClose');
    if (closeBtn) closeBtn.addEventListener('click', closeSide);
    /* 遮罩点击走 document 委托，不绑 #scrim：
       #scrim 在 index.html 里排在 <script>TT.start()</script> 之后，绑监听那一刻它还不存在，
       原来那句 scrim.addEventListener 一次都没生效，点遮罩只能靠下面这条兜底把抽屉关掉、
       遮罩自己留着，整页就点不动了（1224l 修）。委托在 document 上，什么时候出现都能收到。 */
    document.addEventListener('click', e => {
      const side = $('#side');
      if (!side || window.innerWidth > 860) return;
      if (!side.classList.contains('open')) return;
      const t = e.target;
      if (t && t.id === 'scrim') { closeSide(); return; }
      if (t && t.closest && t.closest('#menuBtn')) return;   /* ☰ 自己负责开合 */
      if (!side.contains(t)) closeSide();
    });
  }

  /* ---------- 大库按需加载（1224c） ----------
     jsQR / omggif / pdf-lib 三个库合计 795KB 源码，只有 3 个工具用得到，
     原来内联在 tools-data.js 里让另外 95 个工具一起下载解析。改成用到才拉。
     离线单文件（offline.html）里这三个库仍是全量内联，libReady() 一上来就是 true，
     不会去发任何请求，断网也照常。 */
  const LIBS = { jsqr: 'lib-jsqr.js', gif: 'lib-gif.js', pdf: 'lib-pdf.js' };
  /* 版本号从本脚本自己的 ?v= 上取：index.html 里每个 script 都带同一串，
     取不到（离线单文件是内联执行，没有 src）就空串，本来也不走网络 */
  const VER = (() => {
    try {
      const s = document.currentScript;
      const m = s && s.src && s.src.match(/[?&]v=([^&]+)/);
      return m ? m[1] : '';
    } catch (e) { return ''; }
  })();
  function libReady(name) {
    if (name === 'jsqr') return typeof jsQR === 'function';
    if (name === 'gif') return typeof GifWriter === 'function';
    if (name === 'pdf') return !!window.PDFLib;
    return false;
  }
  const libP = {};
  function lib(name) {
    if (libReady(name)) return Promise.resolve();
    if (libP[name]) return libP[name];
    const file = LIBS[name];
    if (!file) return Promise.reject(new Error('未知的库：' + name));
    libP[name] = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = file + (VER ? '?v=' + VER : '');
      s.async = true;
      s.onload = () => {
        if (libReady(name)) return ok();
        libP[name] = null;
        no(new Error(file + ' 下载完了但没挂上全局'));
      };
      s.onerror = () => { libP[name] = null; no(new Error('下载失败：' + file)); };
      document.head.append(s);
    });
    return libP[name];
  }

  window.TT = { add, el, btn, flash, copyText, copyBtn, area, outArea, textField, selectField, row, btns, lab, note, table, convert, download, start, lib, tools: () => tools };
})();

/* 编码与加密 */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert, download, flash } = TT;

  /* ---------- MD5（SubtleCrypto 不提供，自己实现一份） ---------- */
  function md5(str) {
    function rl(n, c) { return (n << c) | (n >>> (32 - c)); }
    function au(x, y) {
      const l = (x & 0xffff) + (y & 0xffff);
      const m = (x >> 16) + (y >> 16) + (l >> 16);
      return (m << 16) | (l & 0xffff);
    }
    function cmn(q, a, b, x, s, t) { return au(rl(au(au(a, q), au(x, t)), s), b); }
    function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
    function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
    function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }

    const bytes = new TextEncoder().encode(str);
    const words = [];
    for (let i = 0; i < bytes.length; i++) words[i >> 2] = (words[i >> 2] || 0) | (bytes[i] << ((i % 4) * 8));
    words[bytes.length >> 2] = (words[bytes.length >> 2] || 0) | (0x80 << ((bytes.length % 4) * 8));
    const len = bytes.length * 8;
    const nWords = (((len + 64) >>> 9) << 4) + 14;
    words[nWords] = len & 0xffffffff;
    words[nWords + 1] = Math.floor(len / 4294967296);

    let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
    for (let i = 0; i < words.length; i += 16) {
      const oa = a, ob = b, oc = c, od = d;
      a = ff(a, b, c, d, words[i] | 0, 7, -680876936);
      d = ff(d, a, b, c, words[i + 1] | 0, 12, -389564586);
      c = ff(c, d, a, b, words[i + 2] | 0, 17, 606105819);
      b = ff(b, c, d, a, words[i + 3] | 0, 22, -1044525330);
      a = ff(a, b, c, d, words[i + 4] | 0, 7, -176418897);
      d = ff(d, a, b, c, words[i + 5] | 0, 12, 1200080426);
      c = ff(c, d, a, b, words[i + 6] | 0, 17, -1473231341);
      b = ff(b, c, d, a, words[i + 7] | 0, 22, -45705983);
      a = ff(a, b, c, d, words[i + 8] | 0, 7, 1770035416);
      d = ff(d, a, b, c, words[i + 9] | 0, 12, -1958414417);
      c = ff(c, d, a, b, words[i + 10] | 0, 17, -42063);
      b = ff(b, c, d, a, words[i + 11] | 0, 22, -1990404162);
      a = ff(a, b, c, d, words[i + 12] | 0, 7, 1804603682);
      d = ff(d, a, b, c, words[i + 13] | 0, 12, -40341101);
      c = ff(c, d, a, b, words[i + 14] | 0, 17, -1502002290);
      b = ff(b, c, d, a, words[i + 15] | 0, 22, 1236535329);

      a = gg(a, b, c, d, words[i + 1] | 0, 5, -165796510);
      d = gg(d, a, b, c, words[i + 6] | 0, 9, -1069501632);
      c = gg(c, d, a, b, words[i + 11] | 0, 14, 643717713);
      b = gg(b, c, d, a, words[i] | 0, 20, -373897302);
      a = gg(a, b, c, d, words[i + 5] | 0, 5, -701558691);
      d = gg(d, a, b, c, words[i + 10] | 0, 9, 38016083);
      c = gg(c, d, a, b, words[i + 15] | 0, 14, -660478335);
      b = gg(b, c, d, a, words[i + 4] | 0, 20, -405537848);
      a = gg(a, b, c, d, words[i + 9] | 0, 5, 568446438);
      d = gg(d, a, b, c, words[i + 14] | 0, 9, -1019803690);
      c = gg(c, d, a, b, words[i + 3] | 0, 14, -187363961);
      b = gg(b, c, d, a, words[i + 8] | 0, 20, 1163531501);
      a = gg(a, b, c, d, words[i + 13] | 0, 5, -1444681467);
      d = gg(d, a, b, c, words[i + 2] | 0, 9, -51403784);
      c = gg(c, d, a, b, words[i + 7] | 0, 14, 1735328473);
      b = gg(b, c, d, a, words[i + 12] | 0, 20, -1926607734);

      a = hh(a, b, c, d, words[i + 5] | 0, 4, -378558);
      d = hh(d, a, b, c, words[i + 8] | 0, 11, -2022574463);
      c = hh(c, d, a, b, words[i + 11] | 0, 16, 1839030562);
      b = hh(b, c, d, a, words[i + 14] | 0, 23, -35309556);
      a = hh(a, b, c, d, words[i + 1] | 0, 4, -1530992060);
      d = hh(d, a, b, c, words[i + 4] | 0, 11, 1272893353);
      c = hh(c, d, a, b, words[i + 7] | 0, 16, -155497632);
      b = hh(b, c, d, a, words[i + 10] | 0, 23, -1094730640);
      a = hh(a, b, c, d, words[i + 13] | 0, 4, 681279174);
      d = hh(d, a, b, c, words[i] | 0, 11, -358537222);
      c = hh(c, d, a, b, words[i + 3] | 0, 16, -722521979);
      b = hh(b, c, d, a, words[i + 6] | 0, 23, 76029189);
      a = hh(a, b, c, d, words[i + 9] | 0, 4, -640364487);
      d = hh(d, a, b, c, words[i + 12] | 0, 11, -421815835);
      c = hh(c, d, a, b, words[i + 15] | 0, 16, 530742520);
      b = hh(b, c, d, a, words[i + 2] | 0, 23, -995338651);

      a = ii(a, b, c, d, words[i] | 0, 6, -198630844);
      d = ii(d, a, b, c, words[i + 7] | 0, 10, 1126891415);
      c = ii(c, d, a, b, words[i + 14] | 0, 15, -1416354905);
      b = ii(b, c, d, a, words[i + 5] | 0, 21, -57434055);
      a = ii(a, b, c, d, words[i + 12] | 0, 6, 1700485571);
      d = ii(d, a, b, c, words[i + 3] | 0, 10, -1894986606);
      c = ii(c, d, a, b, words[i + 10] | 0, 15, -1051523);
      b = ii(b, c, d, a, words[i + 1] | 0, 21, -2054922799);
      a = ii(a, b, c, d, words[i + 8] | 0, 6, 1873313359);
      d = ii(d, a, b, c, words[i + 15] | 0, 10, -30611744);
      c = ii(c, d, a, b, words[i + 6] | 0, 15, -1560198380);
      b = ii(b, c, d, a, words[i + 13] | 0, 21, 1309151649);
      a = ii(a, b, c, d, words[i + 4] | 0, 6, -145523070);
      d = ii(d, a, b, c, words[i + 11] | 0, 10, -1120210379);
      c = ii(c, d, a, b, words[i + 2] | 0, 15, 718787259);
      b = ii(b, c, d, a, words[i + 9] | 0, 21, -343485551);

      a = au(a, oa); b = au(b, ob); c = au(c, oc); d = au(d, od);
    }
    const hex = n => {
      let s = '';
      for (let i = 0; i < 4; i++) s += ((n >> (i * 8 + 4)) & 0xf).toString(16) + ((n >> (i * 8)) & 0xf).toString(16);
      return s;
    };
    return hex(a) + hex(b) + hex(c) + hex(d);
  }

  const buf2hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const buf2b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));

  /* ---------- 哈希 ---------- */
  function hashUI(root) {
    const a = area('文本', '要算哈希的内容', 8);
    a.ta.value = 'hello world';
    const out = el('div');
    async function run() {
      const s = a.ta.value;
      out.textContent = '';
      if (!s) { out.append(note('输入点内容')); return; }
      const enc = new TextEncoder().encode(s);
      const rows = [['MD5', md5(s)]];
      for (const alg of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
        try {
          const d = await crypto.subtle.digest(alg, enc);
          rows.push([alg, buf2hex(d)]);
        } catch (e) {
          rows.push([alg, '（当前环境不支持）']);
        }
      }
      out.append(table(['算法', '结果（hex）'], rows, [1]));
    }
    a.ta.addEventListener('input', run);
    root.append(a, btns(copyBtn(() => [...out.querySelectorAll('tbody tr')].map(tr => tr.children[1].textContent).join('\n'))), out);
    run();
  }

  /* ---------- HMAC ---------- */
  function hmacUI(root) {
    const key = textField('密钥', 'secret');
    const a = area('文本', 'message', 6);
    a.ta.value = 'message';
    const out = outArea('HMAC-SHA256（hex）', 4);
    async function run() {
      try {
        const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key.input.value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(a.ta.value));
        out.ta.value = buf2hex(sig);
      } catch (e) {
        out.ta.value = '计算失败：' + e.message;
      }
    }
    key.input.addEventListener('input', run);
    a.ta.addEventListener('input', run);
    root.append(key, a, btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- JWT ---------- */
  function jwtUI(root) {
    const a = area('JWT', 'eyJhbGciOi...', 6);
    a.ta.value = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IuixhuWMhSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAzNjAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const out = el('div');
    function dec(part) {
      const s = part.replace(/-/g, '+').replace(/_/g, '/');
      const pad = s + '='.repeat((4 - s.length % 4) % 4);
      return JSON.parse(decodeURIComponent(escape(atob(pad))));
    }
    function run() {
      out.textContent = '';
      const t = a.ta.value.trim();
      if (!t) { out.append(note('贴一个 JWT 进来')); return; }
      const parts = t.split('.');
      if (parts.length < 2) { out.append(note('看起来不是 JWT（应该有 2–3 段，用点分隔）')); return; }
      try {
        const head = dec(parts[0]);
        const body = dec(parts[1]);
        const blocks = [];
        const p1 = el('div', 'field');
        p1.append(el('label', 'lab', 'Header'));
        const pre1 = outArea('', 5);
        pre1.ta.value = JSON.stringify(head, null, 2);
        p1.append(pre1.ta);
        const p2 = el('div', 'field');
        p2.append(el('label', 'lab', 'Payload'));
        const pre2 = outArea('', 10);
        pre2.ta.value = JSON.stringify(body, null, 2);
        p2.append(pre2.ta);
        out.append(p1, p2);
        const timeRows = [];
        if (body.iat) timeRows.push(['签发时间 iat', new Date(body.iat * 1000).toLocaleString('zh-CN')]);
        if (body.exp) {
          const exp = new Date(body.exp * 1000);
          timeRows.push(['过期时间 exp', exp.toLocaleString('zh-CN') + (exp.getTime() < Date.now() ? '（已过期）' : '（仍有效）')]);
        }
        if (body.nbf) timeRows.push(['生效时间 nbf', new Date(body.nbf * 1000).toLocaleString('zh-CN')]);
        if (timeRows.length) out.append(table(['字段', '含义'], timeRows, []));
        out.append(note('签名未校验——这里只做解码，验证签名需要密钥。'));
      } catch (e) {
        out.append(note('解不开：' + e.message));
      }
    }
    a.ta.addEventListener('input', run);
    root.append(a, out);
    run();
  }

  /* ---------- ID 生成 ---------- */
  function ulid() {
    const chars = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    let t = Date.now();
    let time = '';
    for (let i = 0; i < 10; i++) { time = chars[t % 32] + time; t = Math.floor(t / 32); }
    let rand = '';
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    for (let i = 0; i < 16; i++) rand += chars[buf[i] % 32];
    return time + rand;
  }
  function uuidv4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function idUI(root) {
    const kind = selectField('类型', [
      { value: 'uuid', label: 'UUID v4' }, { value: 'ulid', label: 'ULID（按时间有序）' },
      { value: 'nano', label: '短 ID（NanoID 风格）' }, { value: 'num', label: '数字串' }
    ], 'uuid');
    const cnt = textField('数量', '5', '5', 'number');
    const len = textField('短 ID 长度', '21', '21', 'number');
    const out = outArea('结果', 10);
    function run() {
      const n = Math.min(Math.max(parseInt(cnt.input.value, 10) || 1, 1), 200);
      const L = Math.min(Math.max(parseInt(len.input.value, 10) || 21, 4), 64);
      const k = kind.sel.value;
      const res = [];
      for (let i = 0; i < n; i++) {
        if (k === 'uuid') res.push(uuidv4());
        else if (k === 'ulid') res.push(ulid());
        else if (k === 'num') res.push(String(Date.now()) + Math.floor(Math.random() * 1000));
        else {
          const alphabet = 'useandom-26T198340PX75pxJACKVERYgqaZbfjSvhknwictBHDlGyrzMULmF';
          const buf = new Uint8Array(L);
          crypto.getRandomValues(buf);
          res.push([...buf].map(b => alphabet[b % alphabet.length]).join(''));
        }
      }
      out.ta.value = res.join('\n');
    }
    [cnt.input, len.input].forEach(i => i.addEventListener('input', run));
    kind.sel.addEventListener('change', run);
    root.append(row(kind, cnt, len), btns(btn('重新生成', run, 'primary'), copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 密码 ---------- */
  function passwordUI(root) {
    const len = textField('长度', '18', '18', 'number');
    const upper = el('input'); upper.type = 'checkbox'; upper.checked = true;
    const lower = el('input'); lower.type = 'checkbox'; lower.checked = true;
    const digit = el('input'); digit.type = 'checkbox'; digit.checked = true;
    const sym = el('input'); sym.type = 'checkbox'; sym.checked = true;
    const lab = (cb, txt) => { const l = el('label', 'lab'); l.append(cb, document.createTextNode(' ' + txt)); return l; };
    const out = outArea('生成的密码', 3);
    const meter = el('div');
    const check = area('检查已有密码的强度', '粘一个密码', 2);
    const strength = el('div');

    function gen() {
      const sets = [];
      if (upper.checked) sets.push('ABCDEFGHJKLMNPQRSTUVWXYZ');
      if (lower.checked) sets.push('abcdefghijkmnopqrstuvwxyz');
      if (digit.checked) sets.push('23456789');
      if (sym.checked) sets.push('!@#$%^&*-_=+?');
      if (!sets.length) { out.ta.value = '至少选一种字符'; return; }
      const all = sets.join('');
      const n = Math.min(Math.max(parseInt(len.input.value, 10) || 16, 4), 128);
      const buf = new Uint32Array(n);
      crypto.getRandomValues(buf);
      let s = '';
      for (let i = 0; i < n; i++) s += all[buf[i] % all.length];
      out.ta.value = s;
      const bits = Math.round(n * Math.log2(all.length));
      meter.textContent = '';
      meter.append(table(['估算强度', '值'], [['字符集大小', all.length], ['信息熵', bits + ' bit'], ['评级', bits < 40 ? '弱' : bits < 60 ? '中' : bits < 90 ? '强' : '很强']], [1]));
    }

    function entropy(pw) {
      let pool = 0;
      if (/[a-z]/.test(pw)) pool += 26;
      if (/[A-Z]/.test(pw)) pool += 26;
      if (/\d/.test(pw)) pool += 10;
      if (/[^A-Za-z0-9]/.test(pw)) pool += 32;
      return Math.round(pw.length * Math.log2(pool || 1));
    }
    /* 常见弱口令（大小写不敏感比对）——只列最常见的几十个，够用来提醒 */
    const WEAK = ['123456', '12345678', '123456789', '1234567890', 'password', 'qwerty', 'qwerty123', '111111',
      '123123', 'abc123', 'admin', 'admin123', 'root', 'iloveyou', '888888', '666666', '000000', '1qaz2wsx',
      'qazwsx', '123qwe', 'zxcvbnm', 'asdfgh', 'asdf1234', 'passw0rd', 'p@ssw0rd', 'letmein', 'welcome',
      'monkey', 'dragon', 'sunshine', 'princess', 'football', 'master', 'woaini', 'woaini1314', '5201314',
      'a123456', 'a12345678', '123abc', '1q2w3e4r', 'q1w2e3r4', '147258', 'abc123456', 'test123', 'guest'];
    const SEQ = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'abcdefghijklmnopqrstuvwxyz'];

    function weakAdvice(pw) {
      const items = [];
      const low = pw.toLowerCase();
      if (WEAK.includes(low)) items.push(['常见弱口令表', '⚠️ 命中「' + low + '」，字典第一批就试它']);
      if (/^\d+$/.test(pw)) items.push(['字符组成', '⚠️ 全是数字']);
      else if (/^[a-z]+$/.test(pw)) items.push(['字符组成', '⚠️ 全是小写字母']);
      else if (/^[a-zA-Z]+$/.test(pw)) items.push(['字符组成', '加点数字或符号会强很多']);
      const seqHit = SEQ.find(q => q.includes(low) || low.includes(q.slice(0, 6)));
      if (seqHit && low.length >= 4) items.push(['键盘 / 字母顺序', '⚠️ 「' + low + '」是连续序列，字典里排很前']);
      if (new Set(pw).size <= 2 && pw.length >= 4) items.push(['字符种类', '⚠️ 只用到了 ' + new Set(pw).size + ' 种字符']);
      if (/(.)\1{2,}/.test(pw)) items.push(['重复字符', '⚠️ 有三个以上相同字符连在一起']);
      if (/(19|20)\d{2}/.test(pw)) items.push(['年份 / 日期', '⚠️ 含 19xx / 20xx，生日和年份是字典重点']);
      if (/^[a-z]+\d{1,2}$/i.test(pw)) items.push(['常见结构', '⚠️ 「单词 + 一两位数字」，破解脚本的标配组合']);
      if (pw.length < 8) items.push(['长度', '⚠️ 短于 8 位，离线爆破很快']);
      else if (pw.length < 12) items.push(['长度', '8–11 位，勉强；12 位以上更稳']);
      else items.push(['长度', '✓ ' + pw.length + ' 位，够长']);

      const bits = entropy(pw);
      /* 按离线爆破 1e10 次/秒估个量级，只当参考 */
      const secs = Math.pow(2, bits) / 2 / 1e10;
      const human = secs < 1 ? '不到 1 秒'
        : secs < 60 ? Math.round(secs) + ' 秒'
        : secs < 3600 ? Math.round(secs / 60) + ' 分钟'
        : secs < 86400 ? Math.round(secs / 3600) + ' 小时'
        : secs < 31557600 ? Math.round(secs / 86400) + ' 天'
        : (secs / 31557600) < 1e6 ? Math.round(secs / 31557600) + ' 年'
        : '远超宇宙年龄';
      return { items: items, bits: bits, human: human };
    }

    check.ta.addEventListener('input', () => {
      const pw = check.ta.value;
      strength.textContent = '';
      if (!pw) return;
      const r = weakAdvice(pw);
      strength.append(table(['指标', '值'], [
        ['长度', pw.length + ' 字符'],
        ['信息熵', r.bits + ' bit'],
        ['评级', r.bits < 40 ? '弱' : r.bits < 60 ? '中' : r.bits < 90 ? '强' : '很强'],
        ['离线爆破耗时（1e10 次/秒）', r.human + '（估算，只作量级参考）']
      ], [1]));
      strength.append(table(['检查项', '结果'], r.items, [1]));
    });

    [len.input].forEach(i => i.addEventListener('input', gen));
    [upper, lower, digit, sym].forEach(c => c.addEventListener('change', gen));
    root.append(row(len), row(lab(upper, '大写'), lab(lower, '小写'), lab(digit, '数字'), lab(sym, '符号')),
      btns(btn('生成', gen, 'primary'), copyBtn(() => out.ta.value)), out, meter, check, strength);
    gen();
  }

  /* ---------- Token ---------- */
  function tokenUI(root) {
    const kind = selectField('形式', [
      { value: 'hex', label: '十六进制' }, { value: 'b64', label: 'Base64URL' },
      { value: 'alnum', label: '字母数字' }
    ], 'hex');
    const len = textField('长度（字符）', '32', '32', 'number');
    const cnt = textField('数量', '3', '3', 'number');
    const out = outArea('Token', 6);
    function run() {
      const n = Math.min(Math.max(parseInt(len.input.value, 10) || 32, 4), 256);
      const c = Math.min(Math.max(parseInt(cnt.input.value, 10) || 1, 1), 50);
      const res = [];
      for (let i = 0; i < c; i++) {
        const buf = new Uint8Array(Math.ceil(n / 2) + 4);
        crypto.getRandomValues(buf);
        let s;
        if (kind.sel.value === 'hex') s = buf2hex(buf).slice(0, n);
        else if (kind.sel.value === 'b64') s = buf2b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, n);
        else {
          const al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
          s = [...buf].map(b => al[b % al.length]).join('').slice(0, n);
        }
        res.push(s);
      }
      out.ta.value = res.join('\n');
    }
    [len.input, cnt.input].forEach(i => i.addEventListener('input', run));
    kind.sel.addEventListener('change', run);
    root.append(row(kind, len, cnt), btns(btn('重新生成', run, 'primary'), copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- AES 文本加解密 ---------- */
  function aesUI(root) {
    const mode = selectField('方向', [{ value: 'enc', label: '加密' }, { value: 'dec', label: '解密' }], 'enc');
    const pass = textField('密码', '至少 4 位', '');
    const a = area('内容', '要加密的文字，或贴密文（以 A2: 开头）', 8);
    const out = outArea('结果', 8);
    const b64u = buf => buf2b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const unb64u = s => {
      const t = s.replace(/-/g, '+').replace(/_/g, '/');
      return Uint8Array.from(atob(t + '='.repeat((4 - t.length % 4) % 4)), c => c.charCodeAt(0));
    };
    async function deriveKey(pw, salt) {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
      );
    }
    async function run() {
      out.ta.value = '';
      try {
        const pw = pass.input.value;
        if (pw.length < 4) { out.ta.value = '密码至少 4 位'; return; }
        if (mode.sel.value === 'enc') {
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await deriveKey(pw, salt);
          const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(a.ta.value));
          const packed = new Uint8Array(16 + 12 + ct.byteLength);
          packed.set(salt, 0); packed.set(iv, 16); packed.set(new Uint8Array(ct), 28);
          out.ta.value = 'A2:' + b64u(packed);
        } else {
          const t = a.ta.value.trim().replace(/^A2:/, '');
          const data = unb64u(t);
          const salt = data.slice(0, 16), iv = data.slice(16, 28), body = data.slice(28);
          const key = await deriveKey(pw, salt);
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body);
          out.ta.value = new TextDecoder().decode(pt);
        }
      } catch (e) {
        out.ta.value = mode.sel.value === 'dec' ? '解不开：密码不对，或者密文被改过' : '加密失败：' + e.message;
      }
    }
    a.ta.addEventListener('input', run);
    pass.input.addEventListener('input', run);
    mode.sel.addEventListener('change', run);
    root.append(row(mode, pass), a, btns(btn('执行', run, 'primary'), copyBtn(() => out.ta.value)), out,
      note('AES-256-GCM，密码经 PBKDF2-SHA256 派生（12 万轮），盐与向量随机。密文以 <code>A2:</code> 开头，只能在本页解。'));
    run();
  }

  /* ---------- Basic Auth ---------- */
  function basicUI(root) {
    const u = textField('用户名', 'user');
    const p = textField('密码', 'pass');
    const out = el('div');
    function run() {
      const raw = u.input.value + ':' + p.input.value;
      const v = 'Basic ' + btoa(unescape(encodeURIComponent(raw)));
      out.textContent = '';
      const box = el('div', 'field');
      box.append(el('label', 'lab', 'Authorization 头'));
      const code = el('div', 'big mono', v);
      code.style.fontSize = '14px';
      code.style.wordBreak = 'break-all';
      box.append(code);
      out.append(box, btns(copyBtn(() => v)), note('放到请求头里：<code>Authorization: ' + v.replace(/</g, '&lt;') + '</code>'));
    }
    [u.input, p.input].forEach(i => i.addEventListener('input', run));
    root.append(row(u, p), out);
    run();
  }

  /* ---------- Base64 文本 ---------- */
  function b64encode(s) {
    return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  }
  function b64decode(s) {
    return new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/\s/g, '')), c => c.charCodeAt(0)));
  }

  /* ---------- Base64 文件 ---------- */
  function b64fileUI(root) {
    const inp = el('input'); inp.type = 'file';
    inp.className = 'in';
    inp.style.padding = '6px';
    const info = el('div', 'note');
    const out = outArea('Base64', 10);
    const actions = el('div');
    let file = null;

    inp.addEventListener('change', () => {
      file = inp.files[0];
      actions.textContent = '';
      if (!file) { out.ta.value = ''; info.textContent = ''; return; }
      const fr = new FileReader();
      fr.onload = () => {
        const dataUrl = String(fr.result);
        out.ta.value = dataUrl.split(',')[1] || '';
        info.textContent = file.name + ' · ' + (file.size / 1024).toFixed(1) + ' KB · ' + (file.type || '未知类型');
        const cpData = btn('复制 data URL', async () => {
          const ok = await TT.copyText(dataUrl);
          flash(cpData, ok ? '已复制' : '复制失败');
        }, 'ghost');
        actions.textContent = '';
        actions.append(
          copyBtn(() => out.ta.value),
          cpData,
          btn('下载 Base64 文本', () => download(file.name + '.base64.txt', out.ta.value), 'ghost')
        );
      };
      fr.readAsDataURL(file);
    });

    const back = area('或者：贴 Base64 / data URL 还原文件', 'data:image/png;base64,...', 5);
    const backInfo = el('div', 'note');
    const backBtn = btn('还原并下载', () => {
      backInfo.textContent = '';
      const t = back.ta.value.trim();
      if (!t) { flash(backBtn, '先贴 Base64'); backInfo.textContent = '把 Base64 或 data URL 贴到上面的框里，再点这个按钮。'; return; }
      try {
        const m = t.match(/^data:([^;]+);base64,(.*)$/s);
        const mime = m ? m[1] : 'application/octet-stream';
        const b64 = m ? m[2] : t.replace(/\s/g, '');
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const blob = new Blob([bytes], { type: mime });
        /* octet-stream 不能直接当扩展名，退回 .bin；体积小于 1 KB 时按字节显示，别写成 0.0 KB */
        const ext = mime === 'application/octet-stream' ? 'bin' : (mime.split('/')[1] || 'bin').replace(/[^a-z0-9.+-]/gi, '') || 'bin';
        const nm = 'restored.' + ext;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = nm;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        /* 下载不占页面，不提示的话点完像没反应；把文件名和体积写出来，被浏览器拦了也知道本该下什么 */
        backInfo.textContent = '已生成 ' + nm + '（' + (bytes.length < 1024 ? bytes.length + ' B' : (bytes.length / 1024).toFixed(1) + ' KB') + '）。没看到文件就去浏览器的下载列表里找，或被拦截时允许本页下载。';
      } catch (e) {
        backInfo.textContent = '还原失败：' + e.message + '（标准 Base64 只含 A–Z a–z 0–9 + / =，带换行会自动忽略）';
      }
    }, 'primary');

    root.append(el('label', 'lab', '选一个文件'), inp, info, btns(), actions, out, back, btns(backBtn), backInfo,
      note('文件不会上传，全部在本地浏览器里转。'));
  }

  /* ---------- URL 编解码 ---------- */
  function urlUI(root) {
    const mode = selectField('方式', [
      { value: 'enc-c', label: '编码（单个参数值，全转义：& = / 也转）' },
      { value: 'enc-all', label: '编码（整段 URL，保留 / ? & = 这些分隔符）' },
      { value: 'dec', label: '解码' }
    ], 'enc-c');
    const a = area('URL 或参数', 'https://example.com/搜索?q=你好 世界', 6);
    const out = outArea('结果', 6);
    function run() {
      const s = a.ta.value;
      try {
        if (mode.sel.value === 'dec') out.ta.value = decodeURIComponent(s);
        else if (mode.sel.value === 'enc-all') out.ta.value = encodeURI(s);
        else out.ta.value = encodeURIComponent(s);
      } catch (e) {
        out.ta.value = '转换失败：' + e.message;
      }
    }
    a.ta.addEventListener('input', run);
    mode.sel.addEventListener('change', run);
    root.append(row(mode), a, btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- URL 解析 ---------- */
  function urlParseUI(root) {
    const inp = textField('URL', 'https://example.com:8443/a/b?x=1&y=2#top', 'https://example.com:8443/a/b?x=1&y=2#top');
    const out = el('div');
    function run() {
      out.textContent = '';
      try {
        const u = new URL(inp.input.value);
        out.append(table(['部分', '值'], [
          ['协议', u.protocol], ['主机', u.hostname], ['端口', u.port || '（默认）'],
          ['路径', u.pathname], ['查询串', u.search], ['锚点', u.hash],
          ['来源', u.origin], ['用户名', u.username || '—']
        ], [1]));
        const params = [...u.searchParams.entries()];
        if (params.length) {
          out.append(TT.lab('查询参数'), table(['参数', '值'], params, [0, 1]));
        }
      } catch (e) {
        out.append(note('不是合法的 URL（记得带 <code>https://</code>）'));
      }
    }
    inp.input.addEventListener('input', run);
    root.append(inp, out);
    run();
  }

  TT.add([
    { id: 'base64', cat: '编码与加密', icon: '🅱', title: 'Base64 文本', desc: '文本与 Base64 互转，支持中文。', kw: 'base64 编码 解码', ui: convert({
        inLabel: '文本或 Base64', inPH: 'hello 或 aGVsbG8=', inValue: '你好，世界 👋', outLabel: '另一边',
        run(v) {
          const s = v.trim();
          if (!s) return '';
          if (/^[A-Za-z0-9+/=\s]+$/.test(s) && s.replace(/\s/g, '').length % 4 === 0 && !/[\u4e00-\u9fa5]/.test(s)) {
            try { return b64decode(s); } catch (e) {}
          }
          return b64encode(v);
        }
      }) },
    { id: 'base64-file', cat: '编码与加密', icon: '📎', title: 'Base64 文件', desc: '本地把文件转成 Base64，或把 Base64 还原成文件。', kw: 'base64 file 文件 图片', ui: b64fileUI },
    { id: 'url', cat: '编码与加密', icon: '🔗', title: 'URL 编解码', desc: '中文、空格、特殊符号的转义与还原。', kw: 'url encode 编码 转义', ui: urlUI },
    { id: 'url-parse', cat: '编码与加密', icon: '🧭', title: 'URL 解析', desc: '拆开协议、主机、路径、查询参数逐项看。', kw: 'url parse 参数', ui: urlParseUI },
    { id: 'hash', cat: '编码与加密', icon: '#', title: '哈希计算', desc: 'MD5、SHA-1、SHA-256、SHA-384、SHA-512 一次算齐。', kw: 'hash md5 sha 摘要', ui: hashUI },
    { id: 'hmac', cat: '编码与加密', icon: '🔑', title: 'HMAC', desc: '用密钥对文本做 HMAC-SHA256 签名。', kw: 'hmac 签名', ui: hmacUI },
    { id: 'jwt', cat: '编码与加密', icon: '🎫', title: 'JWT 解析', desc: '解开 Header / Payload，顺便看签发与过期时间。', kw: 'jwt token 解析', ui: jwtUI },
    { id: 'id', cat: '编码与加密', icon: '🆔', title: 'ID 生成', desc: 'UUID v4、ULID、短 ID、数字串，批量生成。', kw: 'uuid ulid nanoid id', ui: idUI },
    { id: 'password', cat: '编码与加密', icon: '🔒', title: '密码生成与强度', desc: '按字符集生成密码；也能给已有密码做体检——弱口令表、键盘序列、年份、重复字符逐项挑毛病。', kw: 'password 密码 随机 强度 弱口令 检测 安全 爆破', ui: passwordUI },
    { id: 'token', cat: '编码与加密', icon: '🎲', title: '随机 Token', desc: '生成 hex / Base64URL / 字母数字 Token。', kw: 'token 随机 密钥', ui: tokenUI },
    { id: 'aes', cat: '编码与加密', icon: '🛡', title: 'AES 文本加解密', desc: '一个密码加密一段文字，只能在本页解回来。', kw: 'aes 加密 解密 密码', ui: aesUI },
    { id: 'basic-auth', cat: '编码与加密', icon: '🔓', title: 'Basic Auth', desc: '用户名密码转成 Authorization 请求头。', kw: 'basic auth 请求头', ui: basicUI }
  ]);
})();

/* 文本类 */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert } = TT;

  /* ---------- 文本统计 ---------- */
  function statsUI(root) {
    const a = area('文本', '粘一段文字进来', 9);
    const out = el('div');
    const enc = new TextEncoder();
    function run() {
      const s = a.ta.value;
      const chars = [...s].length;
      const noSpace = [...s.replace(/\s/g, '')].length;
      const cjk = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
      const words = (s.match(/[A-Za-z0-9_'-]+/g) || []).length;
      const lines = s ? s.split(/\r?\n/).length : 0;
      const paras = s.split(/\n\s*\n/).filter(x => x.trim()).length;
      const bytes = enc.encode(s).length;
      const minutes = Math.max(1, Math.round((cjk + words * 2) / 400));
      out.textContent = '';
      out.append(table(['项目', '数值'], [
        ['字符数（含空格）', chars], ['字符数（不含空白）', noSpace], ['汉字数', cjk],
        ['英文词数', words], ['行数', lines], ['段落数', paras],
        ['UTF-8 字节', bytes], ['约需阅读', s.trim() ? minutes + ' 分钟' : '—']
      ], [1]));
    }
    a.ta.addEventListener('input', run);
    root.append(a, btns(copyBtn(() => {
      const cells = [...out.querySelectorAll('tbody tr')];
      return cells.map(tr => tr.children[0].textContent + '：' + tr.children[1].textContent).join('\n');
    })), out);
    run();
  }

  /* ---------- 大小写 ---------- */
  function caseUI(root) {
    const a = area('原文', 'hello world / 你好 world', 6);
    const out = el('div');
    const conv = {
      '大写': s => s.toUpperCase(),
      '小写': s => s.toLowerCase(),
      '首字母大写（每个词）': s => s.replace(/\b([a-z])/g, m => m.toUpperCase()),
      '句首大写': s => s.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, m => m.toUpperCase()),
      '驼峰 camelCase': s => s.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^[^a-z]+/, ''),
      '大驼峰 PascalCase': s => {
        const c = s.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, x) => x.toUpperCase()).replace(/^[^a-z]+/, '');
        return c.charAt(0).toUpperCase() + c.slice(1);
      },
      '下划线 snake_case': s => s.trim().toLowerCase().replace(/[\s\-]+/g, '_').replace(/[^a-z0-9_\u4e00-\u9fa5]/g, ''),
      '中划线 kebab-case': s => s.trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9\-\u4e00-\u9fa5]/g, ''),
      '常量 CONSTANT_CASE': s => s.trim().toUpperCase().replace(/[\s\-]+/g, '_').replace(/[^A-Z0-9_\u4e00-\u9fa5]/g, '')
    };
    function run() {
      const s = a.ta.value;
      out.textContent = '';
      const rows = Object.keys(conv).map(k => [k, conv[k](s)]);
      out.append(table(['风格', '结果'], rows, [1]));
    }
    a.ta.addEventListener('input', run);
    root.append(a, out);
    run();
  }

  /* ---------- 行排序去重 ---------- */
  function linesUI(root) {
    const a = area('每行一条', 'b\na\nc\na', 10);
    const mode = selectField('处理', [
      { value: 'asc', label: '升序' }, { value: 'desc', label: '降序' },
      { value: 'uniq', label: '去重（保留首次出现）' }, { value: 'uniq-sort', label: '去重并升序' },
      { value: 'reverse', label: '倒序（不排序）' }, { value: 'shuffle', label: '打乱' }
    ], 'asc');
    const trim = el('input'); trim.type = 'checkbox'; trim.checked = true;
    const trimLab = el('label', 'lab'); trimLab.append(trim, document.createTextNode(' 去掉空行'));
    const out = outArea('结果', 10);
    function run() {
      let lines = a.ta.value.split(/\r?\n/);
      if (trim.checked) lines = lines.filter(x => x.trim() !== '');
      const m = mode.sel.value;
      if (m === 'asc') lines.sort((x, y) => x.localeCompare(y, 'zh-Hans-CN'));
      else if (m === 'desc') lines.sort((x, y) => y.localeCompare(x, 'zh-Hans-CN'));
      else if (m === 'uniq') lines = [...new Set(lines)];
      else if (m === 'uniq-sort') lines = [...new Set(lines)].sort((x, y) => x.localeCompare(y, 'zh-Hans-CN'));
      else if (m === 'reverse') lines.reverse();
      else if (m === 'shuffle') {
        for (let i = lines.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [lines[i], lines[j]] = [lines[j], lines[i]];
        }
      }
      out.ta.value = lines.join('\n');
    }
    a.ta.addEventListener('input', run);
    mode.sel.addEventListener('change', run);
    trim.addEventListener('change', run);
    root.append(a, row(mode, trimLab), btns(btn('处理', run, 'primary'), copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 文本重复 ---------- */
  function repeatUI(root) {
    const a = area('文本', 'a', 4);
    a.ta.value = '哈';
    const times = textField('重复次数', '3', '3', 'number');
    const sep = textField('分隔符', '（默认换行）', '\n');
    const out = outArea('结果', 8);
    function run() {
      const n = Math.min(Math.max(parseInt(times.input.value, 10) || 1, 0), 2000);
      const s = sep.input.value === '\\n' ? '\n' : sep.input.value;
      out.ta.value = Array(n).fill(a.ta.value).join(s);
    }
    [a.ta, times.input, sep.input].forEach(n => n.addEventListener('input', run));
    root.append(a, row(times, sep), btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 文本差异 ---------- */
  function diffUI(root) {
    const g = el('div', 'grid2');
    const a = area('原文本', '', 10);
    const b = area('新文本', '', 10);
    g.append(a, b);
    const out = el('div');
    function run() {
      const A = a.ta.value.split(/\r?\n/), B = b.ta.value.split(/\r?\n/);
      const n = A.length, m = B.length;
      const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const lines = [];
      let i = 0, j = 0, add = 0, del = 0;
      while (i < n && j < m) {
        if (A[i] === B[j]) { lines.push('  ' + A[i]); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { lines.push('- ' + A[i]); i++; del++; }
        else { lines.push('+ ' + B[j]); j++; add++; }
      }
      while (i < n) { lines.push('- ' + A[i++]); del++; }
      while (j < m) { lines.push('+ ' + B[j++]); add++; }
      out.textContent = '';
      out.append(note('新增 ' + add + ' 行，删除 ' + del + ' 行（前缀 <code>+</code> 为新增、<code>-</code> 为删除）'));
      const pre = outArea('逐行对比', Math.min(Math.max(lines.length, 6), 24));
      pre.ta.value = lines.join('\n');
      out.append(pre, btns(copyBtn(() => pre.ta.value)));
    }
    [a.ta, b.ta].forEach(n => n.addEventListener('input', run));
    root.append(g, btns(btn('对比', run, 'primary')), out);
    run();
  }

  /* ---------- Lorem ---------- */
  const ZH = '页面 测试 好玩 生活 情绪 关系 时间 下午 阳光 随机 结果 记录 小工具 浏览器 开心 认真 突然 忽然 其实 大概 稳妥 版本 想法 灵感 空白 颜色 简单 干净'.split(' ');
  const EN = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud'.split(' ');
  function loremUI(root) {
    const cnt = textField('段落数', '3', '3', 'number');
    const len = selectField('每段长度', [
      { value: 's', label: '短（1–2 句）' }, { value: 'm', label: '中（3–4 句）' }, { value: 'l', label: '长（5–7 句）' }
    ], 'm');
    const lang = selectField('语言', [{ value: 'zh', label: '中文' }, { value: 'en', label: '英文' }], 'zh');
    const out = outArea('结果', 12);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    function sentence(l) {
      if (l === 'en') {
        const n = 8 + Math.floor(Math.random() * 8);
        const w = Array.from({ length: n }, () => pick(EN)).join(' ');
        return w.charAt(0).toUpperCase() + w.slice(1) + '.';
      }
      const n = 6 + Math.floor(Math.random() * 8);
      const w = Array.from({ length: n }, () => pick(ZH)).join('');
      return w + (Math.random() > .5 ? '。' : '，还是有点意思。');
    }
    function run() {
      const c = Math.min(Math.max(parseInt(cnt.input.value, 10) || 1, 1), 30);
      const per = len.sel.value === 's' ? 2 : len.sel.value === 'm' ? 4 : 6;
      const paras = [];
      for (let i = 0; i < c; i++) {
        const k = Math.max(1, per + Math.floor(Math.random() * 2) - 1);
        let s = '';
        for (let j = 0; j < k; j++) s += sentence(lang.sel.value) + (lang.sel.value === 'en' ? ' ' : '');
        paras.push(s.trim());
      }
      out.ta.value = paras.join('\n\n');
    }
    [cnt.input].forEach(n => n.addEventListener('input', run));
    [len.sel, lang.sel].forEach(n => n.addEventListener('change', run));
    root.append(row(cnt, len, lang), btns(btn('生成', run, 'primary'), copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 文本 ↔ ASCII / 二进制 / Unicode ---------- */
  function asciiUI(root) {
    const mode = selectField('方向', [
      { value: 'to-code', label: '文本 → 编码' }, { value: 'to-text', label: '编码 → 文本' }
    ], 'to-code');
    const kind = selectField('编码形式', [
      { value: 'dec', label: '十进制（65 66）' },
      { value: 'hex', label: '十六进制（41 42）' },
      { value: 'bin', label: '二进制（01000001）' },
      { value: 'uni', label: 'Unicode 转义（\\u0041）' },
      { value: 'base', label: '"Base64"' }
    ], 'dec');
    const a = area('输入', 'Hello', 6);
    const out = outArea('输出', 6);
    function run() {
      const s = a.ta.value;
      try {
        if (mode.sel.value === 'to-code') {
          const chars = [...s];
          if (kind.sel.value === 'base') {
            out.ta.value = btoa(String.fromCharCode(...new TextEncoder().encode(s)));
          } else {
            out.ta.value = chars.map(c => {
              const cp = c.codePointAt(0);
              if (kind.sel.value === 'dec') return cp;
              if (kind.sel.value === 'hex') return cp.toString(16).toUpperCase().padStart(2, '0');
              if (kind.sel.value === 'uni') return '\\u' + cp.toString(16).toUpperCase().padStart(4, '0');
              return cp.toString(2).padStart(8, '0');
            }).join(' ');
          }
        } else {
          if (kind.sel.value === 'base') {
            out.ta.value = new TextDecoder().decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0)));
          } else {
            const codes = s.trim().split(/[\s,]+/).filter(Boolean).map(x => {
              if (kind.sel.value === 'bin') return parseInt(x, 2);
              if (kind.sel.value === 'hex') return parseInt(x, 16);
              if (kind.sel.value === 'uni') return parseInt(x.replace(/\\u/i, ''), 16);
              return parseInt(x, 10);
            });
            out.ta.value = String.fromCodePoint(...codes);
          }
        }
      } catch (e) {
        out.ta.value = '转换失败：' + e.message;
      }
    }
    a.ta.addEventListener('input', run);
    [mode.sel, kind.sel].forEach(n => n.addEventListener('change', run));
    root.append(row(mode, kind), a, btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 正则测试 ---------- */
  function regexUI(root) {
    const pat = textField('正则', '(\\w+)@(\\w+)\\.com');
    const flags = textField('标志', 'gim', 'g');
    const a = area('测试文本', 'hi@example.com 和 no@demo.com', 8);
    const out = el('div');
    function run() {
      out.textContent = '';
      let re;
      try {
        re = new RegExp(pat.input.value, flags.input.value);
      } catch (e) {
        out.append(note('正则写错了：' + e.message));
        return;
      }
      const s = a.ta.value;
      const rows = [];
      let m;
      let guard = 0;
      if (!re.global) {
        m = re.exec(s);
        if (m) rows.push([0, m[0], m.slice(1).map((g, i) => g == null ? '' : g).join(' | ') || '—']);
      } else {
        while ((m = re.exec(s)) !== null && guard++ < 500) {
          rows.push([m.index, m[0], m.slice(1).map(g => g == null ? '' : g).join(' | ') || '—']);
          if (m[0] === '') re.lastIndex++;
        }
      }
      out.append(note(rows.length ? '匹配到 ' + rows.length + ' 处' : '没有匹配'));
      if (rows.length) out.append(table(['位置', '匹配内容', '分组'], rows, [0, 1, 2]));
      const hl = el('div', 'field');
      hl.append(el('label', 'lab', '高亮预览'));
      const box = el('div', 'ta out');
      box.style.whiteSpace = 'pre-wrap';
      box.innerHTML = '';
      let last = 0;
      rows.forEach(r => {
        const idx = s.indexOf(r[1], last);
        if (idx < 0) return;
        box.append(document.createTextNode(s.slice(last, idx)));
        const mark = el('mark', null, s.slice(idx, idx + r[1].length));
        mark.style.background = 'rgba(208,102,79,.22)';
        box.append(mark);
        last = idx + r[1].length;
      });
      box.append(document.createTextNode(s.slice(last)));
      hl.append(box);
      out.append(hl);
    }
    [pat.input, flags.input, a.ta].forEach(n => n.addEventListener('input', run));
    root.append(row(pat, flags), a, out);
    run();
  }

  /* ---------- Slug ---------- */
  function slugify(s, sep) {
    return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, sep)
      .replace(new RegExp('^\\' + sep + '+|\\' + sep + '+$', 'g'), '');
  }
  function slugUI(root) {
    const a = area('标题', 'Hello World！这是 一个 标题', 4);
    a.ta.value = 'Hello World！这是 一个 标题';
    const sep = selectField('连接符', [{ value: '-', label: '中划线 -' }, { value: '_', label: '下划线 _' }], '-');
    const out = el('div');
    function run() {
      out.textContent = '';
      const v = slugify(a.ta.value, sep.sel.value);
      const p = el('div', 'field');
      p.append(el('label', 'lab', 'Slug'));
      const big = el('div', 'big mono', v || '（空）');
      big.style.wordBreak = 'break-all';
      p.append(big);
      out.append(p, btns(copyBtn(() => v)));
    }
    a.ta.addEventListener('input', run);
    sep.sel.addEventListener('change', run);
    root.append(a, row(sep), out);
    run();
  }

  /* ---------- HTML 实体 ---------- */
  function entitiesUI(root) {
    const mode = selectField('方向', [{ value: 'enc', label: '编码（& < > → 实体）' }, { value: 'dec', label: '解码' }], 'enc');
    const a = area('输入', '<a href="x">链接 & 符号</a>', 6);
    a.ta.value = '<a href="x">链接 & 符号</a>';
    const out = outArea('输出', 6);
    function run() {
      if (mode.sel.value === 'enc') {
        out.ta.value = a.ta.value
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      } else {
        const d = document.createElement('textarea');
        d.innerHTML = a.ta.value;
        out.ta.value = d.value;
      }
    }
    a.ta.addEventListener('input', run);
    mode.sel.addEventListener('change', run);
    root.append(row(mode), a, btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 文本混淆 ---------- */
  function obfuscateUI(root) {
    const mode = selectField('方式', [
      { value: 'rot13', label: 'ROT13' },
      { value: 'reverse', label: '整体反转' },
      { value: 'reverseWords', label: '每个词反转顺序' },
      { value: 'alt', label: '大小写交替' }
    ], 'rot13');
    const a = area('文本', 'Hello World', 6);
    const out = outArea('结果', 6);
    function run() {
      const s = a.ta.value;
      const m = mode.sel.value;
      if (m === 'rot13') out.ta.value = s.replace(/[a-zA-Z]/g, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= c.charCodeAt(0) + 13 ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
      else if (m === 'reverse') out.ta.value = [...s].reverse().join('');
      else if (m === 'reverseWords') out.ta.value = s.split(/(\s+)/).map(w => /\s/.test(w) ? w : [...w].reverse().join('')).join('');
      else out.ta.value = [...s].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join('');
    }
    a.ta.addEventListener('input', run);
    mode.sel.addEventListener('change', run);
    root.append(row(mode), a, btns(copyBtn(() => out.ta.value)), out);
    run();
  }

  /* ---------- 字幕 SRT / VTT ---------- */
  function srtTimeToMs(s) {
    const m = /^(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})$/.exec(s.trim());
    if (!m) return NaN;
    return ((+m[1]) * 3600 + (+m[2]) * 60 + (+m[3])) * 1000 + +(m[4].padEnd(3, '0'));
  }

  function msToSrt(ms, sep) {
    const t = Math.max(0, Math.round(ms));
    const h = Math.floor(t / 3600000), m = Math.floor(t / 60000) % 60, s = Math.floor(t / 1000) % 60, x = t % 1000;
    const p = (n, w) => String(n).padStart(w, '0');
    return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + (sep || ',') + p(x, 3);
  }

  function parseSubs(text) {
    const src = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').trim();
    const blocks = src.split(/\n{2,}/);
    const cues = [];
    const bad = [];
    blocks.forEach((blk, bi) => {
      const lines = blk.split('\n').filter(l => l.trim() !== '');
      if (!lines.length) return;
      if (/^WEBVTT/i.test(lines[0])) { lines.shift(); if (!lines.length) return; }
      let i = 0;
      /* 第一行是序号就跳过 */
      if (/^\d+$/.test(lines[0].trim()) && lines[1] && lines[1].includes('-->')) i = 1;
      const tl = lines[i];
      if (!tl || !tl.includes('-->')) { bad.push('第 ' + (bi + 1) + ' 段没有时间轴行，已跳过'); return; }
      const parts = tl.split('-->');
      const a = srtTimeToMs(parts[0]);
      const b = srtTimeToMs((parts[1] || '').trim().split(/\s+/)[0]);
      if (!isFinite(a) || !isFinite(b)) { bad.push('第 ' + (bi + 1) + ' 段时间写法认不出：' + tl.trim()); return; }
      const body = lines.slice(i + 1).join('\n');
      cues.push({ a: a, b: b, text: body });
    });
    return { cues: cues, bad: bad };
  }

  function srtUI(root) {
    const src = area('字幕内容（SRT 或 WebVTT 都行，从剪映 / PR / 剪映专业版里复制出来即可）',
      '1\n00:00:01,000 --> 00:00:03,500\n第一句\n\n2\n00:00:04,000 --> 00:00:06,000\n第二句', 10);
    const shift = textField('整体平移（秒，可为负）', '0', '0', 'number');
    const scale = textField('时间缩放（倍，1 = 不变）', '1', '1', 'number');
    const fmt = selectField('导出成', [
      { value: 'srt', label: 'SRT（.srt）' },
      { value: 'vtt', label: 'WebVTT（.vtt）' },
      { value: 'txt', label: '纯文本（每句一行）' },
      { value: 'csv', label: 'CSV（序号, 起, 止, 时长, 文本）' }
    ], 'srt');
    const out = outArea('结果', 12);
    const info = el('div');
    let last = null;

    function build() {
      info.textContent = '';
      const { cues, bad } = parseSubs(src.ta.value);
      last = { cues: cues, fmt: fmt.sel.value };
      if (!cues.length) {
        out.ta.value = '';
        info.append(note(bad.length ? bad.join('<br>') : '把字幕粘进来'));
        return;
      }
      const k = parseFloat(scale.input.value) || 1;
      const sh = (parseFloat(shift.input.value) || 0) * 1000;
      const list = cues.map(c => ({ a: c.a * k + sh, b: c.b * k + sh, text: c.text }));

      /* 体检 */
      const probs = [];
      list.forEach((c, i) => {
        if (c.a < 0 || c.b < 0) probs.push('第 ' + (i + 1) + ' 条平移后跑到 0 秒之前了（已按 0 输出）');
        if (c.b < c.a) probs.push('第 ' + (i + 1) + ' 条结束早于开始');
        if (i && c.a < list[i - 1].b - 1) probs.push('第 ' + i + ' 条和第 ' + (i + 1) + ' 条时间重叠');
      });
      bad.forEach(b => probs.push(b));

      const f = fmt.sel.value;
      if (f === 'txt') {
        out.ta.value = list.map(c => c.text.replace(/\n/g, ' ')).join('\n');
      } else if (f === 'csv') {
        /* CSV 里的时间用点分隔，否则逗号会把一列拆成两列 */
        const rows = ['序号,开始,结束,时长(秒),文本'];
        list.forEach((c, i) => rows.push([i + 1, msToSrt(c.a, '.'), msToSrt(c.b, '.'), ((c.b - c.a) / 1000).toFixed(2),
          '"' + c.text.replace(/"/g, '""').replace(/\n/g, ' ') + '"'].join(',')));
        out.ta.value = rows.join('\n');
      } else if (f === 'vtt') {
        const rows = ['WEBVTT', ''];
        list.forEach((c, i) => {
          rows.push(String(i + 1));
          rows.push(msToSrt(Math.max(0, c.a), '.') + ' --> ' + msToSrt(Math.max(0, c.b), '.'));
          rows.push(c.text, '');
        });
        out.ta.value = rows.join('\n');
      } else {
        const rows = [];
        list.forEach((c, i) => {
          rows.push(String(i + 1));
          rows.push(msToSrt(Math.max(0, c.a)) + ' --> ' + msToSrt(Math.max(0, c.b)));
          rows.push(c.text, '');
        });
        out.ta.value = rows.join('\n');
      }

      const total = list.length ? list[list.length - 1].b / 1000 : 0;
      info.append(table(['概况', '值'], [
        ['条数', String(list.length) + (bad.length ? '（另有 ' + bad.length + ' 段没解析出来）' : '')],
        ['首条开始', msToSrt(list[0].a)],
        ['末条结束', msToSrt(list[list.length - 1].b) + '（约 ' + (total / 60).toFixed(1) + ' 分钟）'],
        ['平均每条', ((list.reduce((a, c) => a + (c.b - c.a), 0) / list.length) / 1000).toFixed(2) + ' 秒']
      ], [0, 1]));
      if (probs.length) info.append(note('有 ' + probs.length + ' 处要留意：<br>' + probs.slice(0, 8).join('<br>') + (probs.length > 8 ? '<br>…' : '')));
    }

    const dl = btn('下载', () => {
      if (!last || !last.cues.length) return;
      const ext = { srt: 'srt', vtt: 'vtt', txt: 'txt', csv: 'csv' }[last.fmt];
      TT.download('字幕.' + ext, out.ta.value, ext === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8');
    }, 'primary');

    [src.ta].forEach(t => t.addEventListener('input', build));
    [shift.input, scale.input].forEach(i => i.addEventListener('input', build));
    fmt.sel.addEventListener('change', build);
    root.append(src, row(shift, scale, fmt), btns(btn('转换', build, 'primary'), dl, copyBtn(() => out.ta.value)), info, out,
      note('平移和缩放直接在时间轴上算，序号会重排；WebVTT 的时间用逗号转成点。'));
    build();
  }

  TT.add([
    { id: 'srt', cat: '文本', icon: '🎬', title: '字幕 SRT / VTT', desc: '字幕时间轴整体平移、缩放，SRT / VTT / 纯文本 / CSV 互转，顺手体检重叠。', kw: 'srt vtt 字幕 时间轴 平移 校准 剪映 pr 转换 纯文本 导出', ui: srtUI },
    { id: 'text-stats', cat: '文本', icon: '📊', title: '文本统计', desc: '字符、词、行、段落、字节、阅读时长大致估算。', kw: 'count 字数 统计', ui: statsUI },
    { id: 'case', cat: '文本', icon: 'Aa', title: '大小写与命名', desc: '十种大小写 / 命名风格互转：camel、snake、kebab、常量……', kw: 'case 大小写 命名 camel snake', ui: caseUI },
    { id: 'lines', cat: '文本', icon: '☰', title: '行排序与去重', desc: '按行排序、去重、倒序、打乱。', kw: 'sort uniq 去重 排序', ui: linesUI },
    { id: 'repeat', cat: '文本', icon: '🔁', title: '文本重复', desc: '把一段文本重复 N 次，可指定分隔符。', kw: 'repeat 重复', ui: repeatUI },
    { id: 'diff', cat: '文本', icon: '⚖', title: '文本差异', desc: '两段文本逐行对比，标出增删。', kw: 'diff 对比 比较', ui: diffUI },
    { id: 'lorem', cat: '文本', icon: '📝', title: '占位文本', desc: '按段落数生成中英文 Lorem，排版试稿用。', kw: 'lorem ipsum 占位 假文', ui: loremUI },
    { id: 'ascii', cat: '文本', icon: '🔤', title: '文本与编码', desc: '文本 ↔ ASCII / 十六进制 / 二进制 / Unicode 转义 / Base64。', kw: 'ascii binary unicode 二进制 编码', ui: asciiUI },
    { id: 'regex', cat: '文本', icon: '.*', title: '正则测试', desc: '写正则、贴文本，看匹配位置与分组。', kw: 'regex 正则 匹配', ui: regexUI },
    { id: 'slug', cat: '文本', icon: '🔗', title: 'Slug 生成', desc: '标题转 URL 友好的短横线形式。', kw: 'slug url 标题', ui: slugUI },
    { id: 'entities', cat: '文本', icon: '&lt;', title: 'HTML 实体', desc: 'HTML 特殊字符与实体的互转。', kw: 'html entity 实体 转义', ui: entitiesUI },
    { id: 'obfuscate', cat: '文本', icon: '🙃', title: '文本混淆', desc: 'ROT13、反转、大小写交替，纯好玩。', kw: 'rot13 混淆 加密 玩笑', ui: obfuscateUI }
  ]);
})();

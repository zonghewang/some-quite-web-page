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
  /* ---------- 正则测试 ---------- */
  // 常用规则：选中后把正则、标志、示例文本一起填好，省得每次从零写
  const RE_RULES = [
    {
      v: 'phone', label: '手机号（中国大陆）', re: '1[3-9]\\d{9}', flags: 'g',
      sample: '13812345678 / 15900001111 / 12345（不匹配）/ 138123456789（多一位，也不匹配）',
      tip: '1 开头、第二位 3–9、共 11 位。没有加 \\b 边界，所以「138123456789」里也能抠出前 11 位，要整段卡死就写成 \\b1[3-9]\\d{9}\\b。'
    },
    {
      v: 'email', label: '邮箱', re: '[\\w.+-]+@[\\w-]+\\.[\\w.]+', flags: 'gi',
      sample: 'hi@example.com / no-reply@mail.demo.cn / 写错的：abc@def / 结尾带句号的 a@b.com.',
      tip: '够用就好：本地部分允许字母数字和 . _ + -，域名至少带一级点。结尾的句号也会被吞进去，因为 [\\w.]+ 允许点。'
    },
    {
      v: 'idcard', label: '身份证（18 位）', re: '[1-9]\\d{5}(19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]', flags: 'g',
      sample: '11010519491231002X / 44030419900307123X / 123456789012345678（月份 90，不匹配）',
      tip: '只校验格式，不验最后一位校验码，也不验地区码是否真实存在。校验码得用代码算，正则干不了。'
    },
    {
      v: 'url', label: '网址（http/https）', re: 'https?://[\\w.-]+(?::\\d+)?(?:/[^\\s<>]*)?', flags: 'gi',
      sample: 'https://example.com/a?b=1 和 http://127.0.0.1:8080/x 以及 ftp://not.match',
      tip: '只认 http/https，端口可选。ftp、file 这些协议不会匹配；路径里除了空白和尖括号都能吃，所以紧贴着的中文也会被算进路径。'
    },
    {
      v: 'ipv4', label: 'IPv4 地址', re: '\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b', flags: 'g',
      sample: '192.168.1.1 / 10.0.0.255 / 256.1.1.1（256 越界，不匹配）/ 1.2.3（段数不够）',
      tip: '每段 0–255，且不允许 01 这种前导零。'
    },
    {
      v: 'date', label: '日期 YYYY-MM-DD', re: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])', flags: 'g',
      sample: '2026-12-24 / 2026-02-30（2 月没有 30 号，但这里会匹配）/ 2026-13-01（月份越界，不匹配）',
      tip: '只管月份 1–12、日 1–31，不认大小月和闰年。要严格校验得用日期库。'
    },
    {
      v: 'time', label: '时间 HH:MM[:SS]', re: '(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?', flags: 'g',
      sample: '09:30 / 23:59:59 / 24:00（小时越界，不匹配）/ 9:30（少一位，不匹配）',
      tip: '24 小时制，分钟秒 00–59。写成 9:30 不匹配，需要两位小时。'
    },
    {
      v: 'zip', label: '中国邮政编码', re: '[1-9]\\d{5}(?!\\d)', flags: 'g',
      sample: '100000 / 200030 / 012345（0 开头，不匹配）/ 1234567（七位，不匹配）',
      tip: '六位且不以 0 开头，(?!\\d) 保证后面不再跟数字。'
    },
    {
      v: 'plate', label: '车牌号', re: '[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领][A-HJ-NP-Z][A-HJ-NP-Z0-9]{4}[A-HJ-NP-Z0-9挂学警港澳]', flags: 'g',
      sample: '京A12345 / 粤B1234学 / 沪AD12345（新能源，这里只匹配到前 7 位）/ 京I12345（I 不用，不匹配）',
      tip: '省份简称 + 字母（不含 I、O）+ 5 位。新能源 8 位牌会只命中前 7 位，要一并支持就把 {4} 改成 {4,5}。'
    },
    {
      v: 'cjk', label: '中文字符', re: '[\\u4e00-\\u9fa5]+', flags: 'g',
      sample: '你好 world 世界 123 汉字',
      tip: '基本区汉字（U+4E00–U+9FA5）。生僻字在扩展区，会漏。'
    },
    {
      v: 'uuid', label: 'UUID', re: '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', flags: 'gi',
      sample: '550e8400-e29b-41d4-a716-446655440000 / 550E8400-E29B-41D4-A716-446655440000 / 550e8400e29b41d4a716446655440000（没有横线，不匹配）',
      tip: '八-四-四-四-十二，大小写都认。不校验版本位。'
    },
    {
      v: 'mac', label: 'MAC 地址', re: '(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}', flags: 'g',
      sample: '00:1A:2B:3C:4D:5E / 00-1a-2b-3c-4d-5e / 00:1A:2B:3C:4D（少一段，不匹配）',
      tip: '冒号和短横都认，但同一条里混用也会匹配（正则没卡一致性）。'
    },
    {
      v: 'hexcolor', label: '十六进制颜色', re: '#(?:[0-9a-f]{3}|[0-9a-f]{6})\\b', flags: 'gi',
      sample: '#fff / #d0664f / #12345（五位，不匹配）/ #GGGGGG（非十六进制，不匹配）',
      tip: '三位缩写和六位都认，\\b 防止把 #1234567890 里的前六位当颜色。'
    },
    {
      v: 'htmltag', label: 'HTML 标签（配对）', re: '<([a-z][a-z0-9]*)\\b[^>]*>([\\s\\S]*?)</\\1>', flags: 'gi',
      sample: '<p>正文</p> / <div class="x">嵌套 <b>加粗</b></div> / <span>没闭合',
      tip: '用 \\1 回引标签名保证开闭一致，[\\s\\S]*? 跨行非贪婪。'
    },
    {
      v: 'number', label: '数字（含小数与负号）', re: '-?\\d+(?:\\.\\d+)?', flags: 'g',
      sample: '价格 12.5 元，涨价 -3 元，编号 007，科学计数 1e9（只匹配 1）',
      tip: '整数、小数、负号都认。不认千分位逗号和科学计数法。'
    },
    {
      v: 'blankline', label: '空行', re: '^\\s*$', flags: 'gm',
      sample: '第一段\n\n第二段\n   \n第三段',
      tip: 'm 标志让 ^ $ 按行算，\\s* 也算纯空格行。可以用「替换成空」来删空行。'
    }
  ];

  // 语法速查：这里讲的是正则语法本身（元字符、量词、分组、断言、标志），
  // 不是业务规则（手机号、邮箱那些在上面「常用规则」里）。
  // 每条都带一个能直接跑的最小示例，点「试试」就填进上面的输入框。
  const RE_SYNTAX = [
    {
      g: '字符类：匹配「什么」', items: [
        { t: '\\d', d: '一个数字 0–9', re: '\\d+', f: 'g', s: '订单 2026 号，共 3 件' },
        { t: '\\D', d: '一个非数字字符', re: '\\D+', f: 'g', s: 'abc123中文456' },
        { t: '\\w', d: '字母、数字、下划线（等价 [A-Za-z0-9_]）', re: '\\w+', f: 'g', s: 'user_name-123 和 中文' },
        { t: '\\W', d: '\\w 的反面，标点空格都算', re: '\\W+', f: 'g', s: 'abc -- 中文 !!' },
        { t: '\\s', d: '空白：空格、制表、换行', re: 'a\\sb', f: 'g', s: 'a b / a\tb / aXb' },
        { t: '\\S', d: '非空白，常用来切词', re: '\\S+', f: 'g', s: 'one two  中文  four' },
        { t: '.', d: '任意一个字符，但不含换行（加 s 标志才含）', re: 'a.c', f: 'g', s: 'abc / a c / a\nc（换行不匹配）' },
        { t: '[abc]', d: '方括号里任意一个字符', re: '[aeiou]', f: 'g', s: 'hello world' },
        { t: '[^abc]', d: '不在括号里的任意字符', re: '[^0-9]+', f: 'g', s: 'a1b2c3' },
        { t: '[a-z0-9]', d: '范围，可以连写多个', re: '[A-Z][a-z]+', f: 'g', s: 'Hello World ABC' },
        { t: '[\\u4e00-\\u9fa5]', d: '汉字区间，找中文常用', re: '[\\u4e00-\\u9fa5]+', f: 'g', s: '你好 world 世界 123' }
      ]
    },
    {
      g: '量词：匹配「多少个」', items: [
        { t: '*', d: '前一项出现 0 次或多次', re: 'ab*', f: 'g', s: 'a / ab / abbb / axb' },
        { t: '+', d: '前一项出现 1 次或多次（至少一个）', re: 'ab+', f: 'g', s: 'a（不匹配）/ ab / abbb' },
        { t: '?', d: '前一项出现 0 次或 1 次，可有可无', re: 'colou?r', f: 'g', s: 'color / colour' },
        { t: '{n}', d: '恰好 n 次', re: '\\d{4}', f: 'g', s: '2026 年 12 月 345 日' },
        { t: '{n,}', d: '至少 n 次', re: '\\d{3,}', f: 'g', s: '12 / 345 / 6789' },
        { t: '{n,m}', d: 'n 到 m 次', re: '\\d{2,4}', f: 'g', s: '1 / 22 / 333 / 4444 / 55555' },
        { t: '*? +? {n,m}?', d: '懒惰版：在能匹配的前提下尽量少', re: '<.*?>', f: 'g', s: '<b>x</b> —— 懒惰只吃到第一个 >' },
        { t: '<.*>', d: '对照：贪婪版一次吞到底', re: '<.*>', f: 'g', s: '<b>x</b> —— 贪婪整段吃掉' }
      ]
    },
    {
      g: '分组与引用', items: [
        { t: '(x)', d: '捕获分组，结果里能单独取出来', re: '(\\w+)@(\\w+)', f: 'g', s: 'hi@example 和 a@b' },
        { t: '(?:x)', d: '只分组不捕获，省得占编号', re: '(?:ab)+', f: 'g', s: 'ababab ab a' },
        { t: '(?<name>x)', d: '命名分组，按名字取值', re: '(?<y>\\d{4})-(?<m>\\d{2})', f: 'g', s: '2026-12' },
        { t: '\\1', d: '回引第 1 个分组已经匹配到的内容', re: '(\\w)\\1', f: 'g', s: 'aabbc 11 22 的' },
        { t: '\\k<name>', d: '按名字回引', re: '(?<w>\\w+) \\k<w>', f: 'g', s: 'the the cat sat sat' },
        { t: 'a|b', d: '或：左右任意一个', re: 'cat|dog', f: 'g', s: 'a cat and a dog' }
      ]
    },
    {
      g: '位置与断言：匹配「在哪」，不消耗字符', items: [
        { t: '^', d: '开头。带 m 标志时按行算', re: '^\\w+', f: 'gm', s: 'one line\ntwo line\nthree' },
        { t: '$', d: '结尾。带 m 标志时按行算', re: '\\w+$', f: 'gm', s: 'one line\ntwo line\nthree' },
        { t: '\\b', d: '单词边界，卡住整词不咬半截', re: '\\bcat\\b', f: 'g', s: 'cat / concatenate / cat.' },
        { t: '\\B', d: '非单词边界，找词内部的片段', re: '\\Bcat\\B', f: 'g', s: 'concatenate / cat（独立词不匹配）' },
        { t: '(?=x)', d: '先行断言：后面得是 x', re: '\\d+(?=元)', f: 'g', s: '12元 34个 56元' },
        { t: '(?!x)', d: '否定先行：后面不能是 x', re: '\\d+(?!元)', f: 'g', s: '12元 34个 56元' },
        { t: '(?<=x)', d: '后行断言：前面得是 x', re: '(?<=¥)\\d+', f: 'g', s: '¥100 $200 300' },
        { t: '(?<!x)', d: '否定后行：前面不能是 x', re: '(?<!¥)\\d+', f: 'g', s: '¥100 $200 300' }
      ]
    },
    {
      g: '标志（flags）', items: [
        { t: 'g', d: '全局，找出所有匹配；不加只取第一个', re: '\\d+', f: '', s: '12 34 56 —— 不加 g 只拿 12' },
        { t: 'g', d: '同一个正则加上 g 就看全部', re: '\\d+', f: 'g', s: '12 34 56' },
        { t: 'i', d: '忽略大小写', re: 'abc', f: 'gi', s: 'ABC abc Abc' },
        { t: 'm', d: '多行，^ $ 按每行算', re: '^\\w', f: 'gm', s: 'one\ntwo\nthree' },
        { t: 's', d: 'dotAll，让 . 也能吃换行', re: 'a.b', f: 'gs', s: 'a\nb（不加 s 不匹配）' },
        { t: 'u', d: 'Unicode 模式，支持 \\u{...} 和代理对', re: '\\u{1F600}', f: 'gu', s: '😀 笑脸 以及 😀😀' },
        { t: 'y', d: '粘性：必须从 lastIndex 紧邻处开始', re: '\\d+', f: 'y', s: '12ab34 —— 只匹配开头的 12' }
      ]
    },
    {
      g: '转义与特殊写法', items: [
        { t: '\\.', d: '反斜杠转义，匹配字面的点（不转义时是「任意字符」）', re: '\\d+\\.\\d+', f: 'g', s: '3.14 / 3x14（不匹配）' },
        { t: '\\\\', d: '匹配一个反斜杠本身', re: '\\\\', f: 'g', s: 'C:\\path\\x' },
        { t: '\\t', d: '制表符（Tab）', re: '\\t', f: 'g', s: '列1\t列2' },
        { t: '\\x41', d: '十六进制字符码，41 就是 A', re: '\\x41+', f: 'g', s: 'ABC ABC' },
        { t: '\\u4e2d', d: 'Unicode 码点，4e2d 就是「中」', re: '\\u4e2d', f: 'g', s: '中文 中间' }
      ]
    }
  ];

  // 语法速查面板：横向一行「语法 + 说明 + 试试」，窄屏自动折行
  function syntaxPanel(apply) {
    const wrap = el('div', 're-syn');
    wrap.append(el('div', 'lab', '语法速查 —— 讲语法本身，点「试试」把这条填进上面跑一遍'));
    RE_SYNTAX.forEach(sec => {
      wrap.append(el('h3', null, sec.g));
      sec.items.forEach(it => {
        const r = el('div', 'res-row');
        r.append(el('code', null, it.t));
        r.append(el('span', null, it.d));
        if (it.re) r.append(btn('试试', () => apply(it), 'ghost res-try'));
        wrap.append(r);
      });
    });
    return wrap;
  }

  function regexUI(root) {
    const rule = selectField('常用规则', [{ value: '', label: '自己写（下面的正则可以直接改）' }]
      .concat(RE_RULES.map(r => ({ value: r.v, label: r.label }))), '');
    const pat = textField('正则', '(\\w+)@(\\w+)\\.com');
    const flags = textField('标志', 'gim', 'g');
    const a = area('测试文本', 'hi@example.com 和 no@demo.com', 8);
    a.ta.value = 'hi@example.com 和 no@demo.com';
    const hint = el('div');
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
    rule.sel.addEventListener('change', () => {
      const r = RE_RULES.find(x => x.v === rule.sel.value);
      hint.textContent = '';
      if (!r) { run(); return; }
      pat.input.value = r.re;
      flags.input.value = r.flags;
      a.ta.value = r.sample;
      hint.append(note(r.tip));
      run();
    });
    [pat.input, flags.input, a.ta].forEach(n => n.addEventListener('input', run));
    // 语法速查里点「试试」：把该条语法的最小正则、标志、示例文本填好并立刻跑
    function applySyn(it) {
      pat.input.value = it.re;
      flags.input.value = it.f || '';
      a.ta.value = it.s;
      hint.textContent = '';
      const p1 = el('p', 'note');
      p1.append(document.createTextNode('语法 '), el('code', null, it.t), document.createTextNode(' —— ' + it.d));
      hint.append(p1);
      run();
      if (root.scrollIntoView) root.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    root.append(row(rule), hint, row(pat, flags), a, out, syntaxPanel(applySyn));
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


  /* ---------- 敏感词 / 违规词检测 ---------- */
  const SENS_CATS = [
    {
      cat: '绝对化极限词（广告法）',
      tip: '《广告法》第九条禁止「国家级」「最高级」「最佳」这类绝对化用语，平台判定后轻则下架、重则按虚假宣传处罚。',
      words: ['最佳', '最好', '最大', '最高', '最低', '最强', '最新', '最先进', '最便宜', '最优', '最优秀', '最赚钱', '最受欢迎',
        '最高级', '国家级', '世界级', '国际级', '顶级', '顶尖', '极品', '极佳', '绝佳', '终极', '首个', '首选', '首家', '独家',
        '唯一', '独一无二', '绝无仅有', '史无前例', '前所未有', '万能', '100%', '百分百', '全网最低', '全网第一', '销量第一',
        '排名第一', '第一品牌', '领导品牌', '领袖品牌', '世界领先', '国内领先', '领先上市', '填补空白', '无与伦比', '完美',
        '至尊', '巅峰', '王牌', '金牌', '冠军', '问鼎', '王者', '霸主', '之最', 'NO.1', 'No.1', 'TOP1', '销量冠军', '遥遥领先',
        '史上最低', '仅此一家', '独家代理', '独家配方', '祖传', '宫廷秘方', '御用', '特供', '专供', '国家免检', '免检产品',
        '质量免检', '央视上榜', '央视展播', '专家推荐', '大使推荐', '唯一指定', '独家冠名', '全民疯抢', '抢疯了', '最后一天']
    },
    {
      cat: '效果 / 承诺类',
      tip: '承诺「立刻见效」「永久」「保证治愈」属于虚假宣传，保健、教育、美妆类目尤其容易被判违规。',
      words: ['立即见效', '立刻见效', '瞬间见效', '永久有效', '终身有效', '根治', '治愈', '药到病除', '包治百病', '无所不能',
        '绝对安全', '绝对有效', '无任何副作用', '零副作用', '零风险', '永不反弹', '一次见效', '三天见效', '七天见效',
        '保证有效', '保证治好', '保证过', '包过', '包就业', '包分配', '包退包换', '假一赔十', '无效退款']
    },
    {
      cat: '金融 / 收益承诺',
      tip: '保本、稳赚、零风险属于金融营销禁用表述；荐股、代客理财、内幕消息还可能涉及非法经营。',
      words: ['保本', '保收益', '保本保息', '稳赚', '稳赚不赔', '高收益', '高回报', '躺赚', '零风险投资', '必赚', '包赚',
        '一本万利', '无风险套利', '内幕消息', '荐股', '代客理财', '资金盘', '翻倍收益', '日入过万', '月入十万']
    },
    {
      cat: '站外导流 / 引流',
      tip: '内容是「加微信」「私信领」「扫码进群」这类站外导流时，抖音、小红书都会限流甚至封号。',
      words: ['加微信', '加V', '加vx', '加VX', 'VX：', 'vx：', '微信号', '私信我', '私我', '扫码加群', '进群领', '点击链接',
        '复制口令', '淘宝搜', '拼多多搜', '闲鱼搜', '代购', '刷单', '刷信誉', '返现', '返利', '免费领取', '0元领', '白嫖',
        '暗号', '内部渠道', '低价代拍', '代下单', '私域', '导流']
    },
    {
      cat: '医疗 / 养生违规',
      tip: '普通商品讲「治疗」「降三高」直接被判医疗功效宣称；食品、化妆品讲疗效是硬违规。',
      words: ['治疗', '疗效', '疗程', '抗癌', '防癌', '降三高', '降血压', '降血糖', '降血脂', '壮阳', '丰胸', '特效减肥',
        '排毒', '排宿便', '疏通经络', '神药', '偏方治大病', '增强免疫力', '包治', '药效', '处方级', '医用级']
    },
    {
      cat: '违禁品 / 违法服务',
      tip: '这类词不仅违规，多数直接违法，出现即删。',
      words: ['枪支', '仿真枪', '管制刀具', '弩', '迷药', '听话水', '假证', '办证', '刻章', '发票代开', '代开发票',
        '银行卡出售', '账号出售', '解封微信', '黑客', '木马', '监听', '窃听', '定位器', '开锁工具', '门禁卡复制', '走私']
    },
    {
      cat: '迷信 / 玄学',
      tip: '平台对算命、转运、开光类内容有专门审核，带货更敏感。',
      words: ['转运', '招财', '化太岁', '开光', '灵符', '风水大师', '算命', '改命', '桃花运', '辟邪', '招桃花', '旺夫']
    },
    {
      cat: '低俗 / 辱骂',
      tip: '辱骂词会触发语言暴力审核，评论区同样算。',
      words: ['傻逼', '妈的', '滚蛋', '去死', '神经病', '脑子有病', '垃圾人', '贱人', '废物', '智障']
    }
  ];

  function sensAll() {
    const out = [];
    SENS_CATS.forEach(c => c.words.forEach(w => out.push({ w: w, cat: c.cat })));
    return out;
  }

  function sensScan(text, dict) {
    const low = text.toLowerCase();
    const hits = [];
    dict.forEach(d => {
      const wl = d.w.toLowerCase();
      if (!wl) return;
      let i = low.indexOf(wl);
      while (i >= 0) {
        hits.push({ w: d.w, cat: d.cat, i: i, len: d.w.length });
        i = low.indexOf(wl, i + wl.length);
      }
    });
    hits.sort((a, b) => a.i - b.i || b.len - a.len);
    /* 去掉被更长命中包住的重复项 */
    const clean = [];
    hits.forEach(h => {
      const dup = clean.some(c => h.i >= c.i && h.i + h.len <= c.i + c.len);
      if (!dup) clean.push(h);
    });
    return clean;
  }

  function esc(s) {
    return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  function sensitiveUI(root) {
    const inp = area('要检查的文案', '把标题、详情页、口播稿贴进来，自动标红命中词', 9);
    const maskSel = selectField('替换方式', [
      { value: 'star', label: '同字数星号（＊＊）' },
      { value: 'del', label: '直接删掉' },
      { value: 'block', label: '替换成「□」' }
    ], 'star');
    const extra = textField('自定义补充词（多个用逗号隔开）', '如：我们店的旧口号, 某个竞品名', '');
    const out = el('div');
    const res = el('div');
    const high = el('div');
    high.style.cssText = 'white-space:pre-wrap;line-height:1.85;font-size:14.5px;max-height:320px;overflow:auto;padding:14px 16px;border:1.5px solid var(--line);border-radius:14px;background:#fff';
    const stat = el('p', 'note');
    let lastHits = [], lastText = '';

    function dict() {
      const d = sensAll();
      (extra.input.value || '').split(/[,，、\n]/).map(x => x.trim()).filter(Boolean).forEach(w => d.push({ w: w, cat: '自定义' }));
      return d;
    }

    function run() {
      const text = inp.ta.value;
      lastText = text;
      if (!text.trim()) {
        res.textContent = '';
        high.textContent = '';
        stat.textContent = '贴上文案自动检查';
        out.textContent = '';
        return;
      }
      const hits = sensScan(text, dict());
      lastHits = hits;
      /* 高亮 */
      let html = '', p = 0;
      hits.forEach(h => {
        html += esc(text.slice(p, h.i));
        html += '<mark style="background:#ffe0d6;color:#a4361a;border-radius:4px;padding:0 2px">' + esc(text.substr(h.i, h.len)) + '</mark>';
        p = h.i + h.len;
      });
      html += esc(text.slice(p));
      high.innerHTML = html;

      const cats = {};
      hits.forEach(h => { cats[h.cat] = cats[h.cat] || {}; cats[h.cat][h.w] = (cats[h.cat][h.w] || 0) + 1; });
      res.textContent = '';
      if (!hits.length) {
        stat.textContent = '没命中内置词库（共 ' + dict().length + ' 个词），可以放心用；平台审核还有语义判断，不能百分百保证。';
      } else {
        const rows = [];
        Object.keys(cats).forEach(c => Object.keys(cats[c]).forEach(w => rows.push([c, w, String(cats[c][w])])));
        stat.textContent = '命中 ' + hits.length + ' 处、' + rows.length + ' 个不同的词，涉及 ' + Object.keys(cats).length + ' 类风险';
        rows.sort((a, b) => +b[2] - +a[2]);
        res.append(table(['类别', '命中词', '次数'], rows, [1, 2]));
        const tips = Object.keys(cats).map(c => {
          const found = SENS_CATS.find(x => x.cat === c);
          return found ? '· <b>' + c + '</b>：' + found.tip : '';
        }).filter(Boolean);
        const tipBox = el('div', 'note');
        tipBox.innerHTML = tips.join('<br>');
        res.append(tipBox);
      }
      out.textContent = '';
      const bar = el('div', 'btns');
      bar.append(btn('按当前方式替换并复制', async () => {
        const mode = maskSel.sel.value;
        let p2 = 0, s = '';
        hits.forEach(h => {
          s += text.slice(p2, h.i);
          if (mode === 'star') s += '＊'.repeat(h.len);
          else if (mode === 'block') s += '□'.repeat(h.len);
          p2 = h.i + h.len;
        });
        s += text.slice(p2);
        const ok = await TT.copyText(s);
        TT.flash(stat, ok ? '替换后的文案已复制到剪贴板' : '复制失败，看下面框里手动拿');
        const box = el('textarea', 'ta');
        box.value = s;
        box.rows = 8;
        out.textContent = '';
        out.append(el('p', 'note', '替换后：'), box);
      }, 'primary'));
      bar.append(btn('导出命中清单 CSV', () => {
        const lines = ['序号,命中词,类别,位置,上下文'];
        hits.forEach((h, i) => {
          const ctx = text.slice(Math.max(0, h.i - 12), h.i + h.len + 12).replace(/[",\n]/g, ' ');
          lines.push([i + 1, h.w, h.cat, h.i, ctx].join(','));
        });
        const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = '敏感词命中清单.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, 'ghost'));
      out.append(bar);
    }

    inp.ta.addEventListener('input', () => { clearTimeout(run._t); run._t = setTimeout(run, 160); });
    extra.input.addEventListener('input', () => { clearTimeout(run._t); run._t = setTimeout(run, 300); });
    [maskSel.sel].forEach(s => s.addEventListener('change', run));

    root.append(inp, row(maskSel, extra), stat, high, res, out,
      note('词库是内置的广告法极限词、平台导流话术、医疗功效、金融承诺、违禁品等八类共 ' + sensAll().length + ' 个词，'
        + '纯前端匹配、文案不出本机。<br>'
        + '它只能查<b>字面</b>命中：谐音、拼音首字母、拆字（「微❤」「V X」）这些变体查不出来，平台的语义模型比这词库更严，所以「零命中」不等于「一定过审」。<br>'
        + '想加自己行业的词，填在「自定义补充词」里，逗号分开就行，改完立刻重跑。'));
    run();
  }

  /* ---------- Excel 公式速查 ---------- */
  const XL = [
    /* 文本 */
    ['文本', '合并两列（带间隔符）', '=A2&"-"&B2', '也可以用 =TEXTJOIN("-",TRUE,A2,B2)，后者能忽略空值'],
    ['文本', '取左边 / 右边几个字', '=LEFT(A2,3)　=RIGHT(A2,4)', '按字符数取，中英文都算一个字'],
    ['文本', '从中间截取', '=MID(A2,3,5)', '从第 3 个字符起取 5 个'],
    ['文本', '去掉前后空格', '=TRIM(A2)', '只去普通空格；去不换行空格用 =CLEAN(TRIM(A2))'],
    ['文本', '替换指定文字', '=SUBSTITUTE(A2,"旧","新")', '第 4 个参数可指定替换第几次出现'],
    ['文本', '按分隔符拆分取第 n 段', '=TRIM(MID(SUBSTITUTE(A2,"/",REPT(" ",99)),(n-1)*99+1,99))', '把 n 换成 1、2、3；老版本 Excel 最实用的拆分法'],
    ['文本', '按分隔符拆分（新版一次到位）', '=TEXTSPLIT(A2,"/")', 'Excel 365 / 2021 才有，结果会自动溢出到右边多列'],
    ['文本', '数字转文本保留前导零', '=TEXT(A2,"000000")', '6 位编号补零，如 42 → 000042'],
    ['文本', '身份证取出生日期', '=TEXT(MID(A2,7,8),"0000-00-00")', '18 位身份证第 7 位起 8 位是生日'],
    ['文本', '身份证判性别', '=IF(MOD(MID(A2,17,1),2),"男","女")', '第 17 位奇数为男'],
    ['文本', '提取单元格里的数字', '=TEXTJOIN("",TRUE,IFERROR(MID(A2,ROW($1:$99),1)*1,""))', '数组公式，老版本要按 Ctrl+Shift+Enter'],
    ['文本', '统计某字符出现次数', '=LEN(A2)-LEN(SUBSTITUTE(A2,"，",""))', '把「，」换成要统计的字符'],
    ['文本', '首字母大写 / 全大写 / 全小写', '=PROPER(A2)　=UPPER(A2)　=LOWER(A2)', '英文姓名规范化常 trio 使用'],
    /* 查找引用 */
    ['查找引用', '精确查找（最常用）', '=VLOOKUP($A2,数据!$A:$F,4,0)', '最后参数 0 = 精确匹配；查找值必须在区域第一列'],
    ['查找引用', '反向查找（找不到就左边找）', '=INDEX(数据!$B:$B,MATCH($A2,数据!$C:$C,0))', 'VLOOKUP 只能往右查，往左查要用 INDEX+MATCH'],
    ['查找引用', '多条件查找', '=INDEX(C:C,MATCH(1,(A:A=x)*(B:B=y),0))', '数组公式，新版可直接回车溢出'],
    ['查找引用', '找不到时返回空而不是 #N/A', '=IFERROR(VLOOKUP(A2,B:C,2,0),"")', 'IFERROR 是包装神器，别用 ISERROR 套两层'],
    ['查找引用', '新版一次查一列', '=XLOOKUP(A2,数据!A:A,数据!C:C,"未找到")', 'Excel 365/2021；能左右查、能指定找不到时的返回值'],
    ['查找引用', '模糊匹配（含关键词）', '=VLOOKUP("*"&A2&"*",数据!A:B,2,0)', '通配符匹配，适合名称不完全一致的表'],
    ['查找引用', '区间分级（按分数给等级）', '=LOOKUP(A2,{0,60,80,90},{"不及格","及格","良好","优秀"})', 'LOOKUP 的向量形式天然做区间判断，比分段 IF 清爽'],
    ['查找引用', '取最后一个非空值', '=LOOKUP(9E+307,A:A)', '9E+307 是个足够大的数，专治「最后一行」'],
    ['查找引用', '两表比对找差异', '=IF(COUNTIF(表2!A:A,A2),"在","不在")', '也可以用 =IF(ISNA(MATCH(A2,表2!A:A,0)),"不在","在")'],
    ['查找引用', '跨表引用整列', '=Sheet2!A2', '表名带空格要写成 =\'我的 表\'!A2'],
    ['查找引用', '返回匹配项所在行号', '=MATCH(A2,B:B,0)', '0 精确、1 小于等于、-1 大于等于（后两个要求升/降序）'],
    /* 统计 */
    ['统计', '条件求和', '=SUMIFS(C:C,A:A,"华东",B:B,">100")', '多条件用 SUMIFS；单条件 SUMIF 更快'],
    ['统计', '条件计数', '=COUNTIFS(A:A,"华东",B:B,">100")', '文本条件支持通配符 "*关键字*"'],
    ['统计', '去重后计数', '=SUMPRODUCT(1/COUNTIF(A2:A100,A2:A100))', '区域里不能有空单元格，否则除零报错'],
    ['统计', '唯一值列表（新版）', '=UNIQUE(A2:A100)', '365/2021 才有；配合 SORT 可排序去重'],
    ['统计', '排名（并列同名次）', '=RANK.EQ(B2,$B$2:$B$100)', '想并列也占位用 RANK，中国式排名要配合 COUNTIF'],
    ['统计', '中国式排名（并列不占位）', '=SUMPRODUCT((B$2:B$100>B2)/COUNTIF(B$2:B$100,B$2:B$100))+1', '经典数组写法，1、2、2、3 这种'],
    ['统计', '中位数 / 众数', '=MEDIAN(B2:B100)　=MODE.SNGL(B2:B100)', '算工资中位数比平均值靠谱得多'],
    ['统计', '忽略错误值求和', '=AGGREGATE(9,6,B2:B100)', '9=SUM，6=忽略错误值；也能忽略隐藏行（5）'],
    ['统计', '忽略隐藏行求和（筛选后）', '=SUBTOTAL(9,B2:B100)', '109 才是「忽略手动隐藏 + 筛选」，9 只忽略筛选'],
    ['统计', '按月份汇总', '=SUMPRODUCT((MONTH(A2:A100)=1)*C2:C100)', '日期列整列写 MONTH 会慢，尽量限定区间'],
    ['统计', '最大 / 次大值', '=LARGE(B2:B100,1)　=LARGE(B2:B100,2)', 'SMALL 取最小、次小'],
    ['统计', '统计空白单元格', '=COUNTBLANK(A2:A100)', 'COUNTIF(A2:A100,"") 会把「=""」的假空也算进去'],
    ['统计', '文本型数字转数值求和', '=SUMPRODUCT(--A2:A100)', '或者选列 → 数据 → 分列 → 直接完成'],
    /* 日期时间 */
    ['日期时间', '今天 / 现在', '=TODAY()　=NOW()', '会随重算变化；要冻结按 Ctrl+; 输入静态日期'],
    ['日期时间', '算工龄 / 年龄（整年）', '=DATEDIF(A2,TODAY(),"Y")', 'DATEDIF 是隐藏函数，没有参数提示但能用'],
    ['日期时间', '两个日期差几天', '=B2-A2', '结果单元格格式要设成「常规」或「数值」，否则显示成日期'],
    ['日期时间', '加 N 个工作日', '=WORKDAY(A2,10,假期表!A:A)', '第三个参数是法定节假日清单，不填只跳过周末'],
    ['日期时间', '算两个日期之间的工作日', '=NETWORKDAYS(A2,B2,假期表!A:A)', '含首尾两天'],
    ['日期时间', '取年月日', '=YEAR(A2)　=MONTH(A2)　=DAY(A2)', '拼成文本用 =TEXT(A2,"yyyy年m月")'],
    ['日期时间', '本月第一天 / 最后一天', '=EOMONTH(A2,-1)+1　=EOMONTH(A2,0)', 'EOMONTH 第二参数 0 是本月末，-1 是上月末'],
    ['日期时间', '本月第几个周几', '=INT((DAY(A2)-1)/7)+1', '算「第几个周一」这类排班规则'],
    ['日期时间', '日期转文本再转回日期', '=DATEVALUE(TEXT(A2,"yyyy-mm-dd"))', '常用来清洗「2024.5.1」这类脏日期'],
    ['日期时间', '小时分钟相减得小时数', '=(B2-A2)*24', '乘 24 得小时，乘 1440 得分钟'],
    ['日期时间', '第几周（ISO 周）', '=ISOWEEKNUM(A2)', '和欧洲日历对齐，周一开始算'],
    /* 判断与清洗 */
    ['判断与清洗', '多条件判断', '=IFS(A2>=90,"优",A2>=80,"良",TRUE,"待改进")', 'IFS 比嵌套 IF 好读；老版本仍要 IF 套 IF'],
    ['判断与清洗', '同时满足 / 任一满足', '=AND(A2>0,B2<10)　=OR(A2="",B2="")', '常和 IF 搭配：=IF(AND(...),"通过","驳回")'],
    ['判断与清洗', '判断是否包含某关键词', '=IF(ISNUMBER(SEARCH("退款",A2)),"是","否")', 'SEARCH 不区分大小写、支持通配符；FIND 区分大小写'],
    ['判断与清洗', '去除不可见字符（清洗脏数据）', '=TRIM(CLEAN(SUBSTITUTE(A2,CHAR(160)," ")))', '网页复制的数据常带不换行空格 CHAR(160)'],
    ['判断与清洗', '空值填默认值', '=IF(A2="","未填",A2)', '批量做可以用「查找替换」或 =IFERROR(A2/B2,"")'],
    ['判断与清洗', '四舍五入 / 向上 / 向下', '=ROUND(A2,2)　=ROUNDUP(A2,0)　=ROUNDDOWN(A2,0)', '只是显示位数用单元格格式，别用 ROUND，会影响后续计算'],
    ['判断与清洗', '取整与取余', '=INT(A2)　=MOD(A2,3)', 'MOD 配合行号做斑马纹：=MOD(ROW(),2)=0'],
    ['判断与清洗', '转成百分比文本', '=TEXT(A2,"0.0%")', '真百分比请直接把单元格格式设成百分比'],
    ['判断与清洗', '生成 1~100 的序列', '=SEQUENCE(100)', '365 才有；老版本用 ROW(A1:A100)'],
    ['判断与清洗', '随机抽取不重复的 N 个', '=INDEX(A2:A100,RANDARRAY(5,1,1,99,TRUE))', '365 写法；老版本用 RAND()+LARGE 组合'],
    /* 财务与工程 */
    ['财务', '等额本息月供', '=PMT(年利率/12,期数,-贷款额)', '例：=PMT(4.2%/12,360,-1000000) ≈ 4890 元'],
    ['财务', '等额本息总利息', '=PMT(利率/12,期数,-本金)*期数-本金', '想拆出某期利息用 IPMT，本金用 PPMT'],
    ['财务', '等额本金首月还款', '=本金/期数+本金*月利率', '之后每月递减 = 本金/期数*月利率'],
    ['财务', '内部收益率 IRR', '=IRR(B2:B20)', '现金流第一笔通常是负数（投入）'],
    ['财务', '净现值 NPV', '=NPV(折现率,B3:B20)+B2', 'NPV 从第 1 期开始折现，第 0 期要单独加'],
    ['财务', '含税价 / 不含税价', '=A2/(1+税率)　=A2*(1+税率)', '13% 就写 0.13，别写 13% 又除 100'],
    /* 实用技巧 */
    ['技巧', '快速填充整列公式', '双击单元格右下角小黑十字', '左边列有数据时才会自动填到底'],
    ['技巧', '只粘贴数值', 'Ctrl+Alt+V → V', '或者右键拖动后选「仅填充数值」'],
    ['技巧', '整列快速求和', 'Alt + =', '选中区域下方一格按这个组合键'],
    ['技巧', '跳到最后一行 / 最后一列', 'Ctrl + ↓ / Ctrl + →', '中间有空行会停在空行前一格'],
    ['技巧', '在公式里换行好读', 'Alt + Enter', '长公式拆行，评审时容易看'],
    ['技巧', '锁定引用（$ 的用法）', 'F4 循环切换', '$A$1 全锁、A$1 锁行、$A1 锁列'],
    ['技巧', '显示所有公式', 'Ctrl + `', '反引号键，在 Esc 下面；再按一次恢复'],
    ['技巧', '批量删除空行', 'Ctrl+G → 定位条件 → 空值 → 删除整行', '先选中数据区再操作，避免误删'],
    ['技巧', '一步拆分列', '数据 → 分列（按分隔符 / 固定宽度）', '比写公式快，且结果直接是值'],
    ['技巧', '条件格式标出重复值', '开始 → 条件格式 → 突出显示 → 重复值', '想标唯一值就把下拉改成「唯一」']
  ];

  function formulaUI(root) {
    const q = textField('搜需求（中文就行）', '比如「查不到」「拆分」「月供」「重复值」', '');
    const catSel = selectField('分类', [{ value: '', label: '全部' }].concat(
      [...new Set(XL.map(x => x[0]))].map(c => ({ value: c, label: c }))
    ), '');
    const box = el('div');
    const stat = el('p', 'note');

    function draw() {
      const kw = q.input.value.trim().toLowerCase();
      const cat = catSel.sel.value;
      const rows = XL.filter(x => (!cat || x[0] === cat)
        && (!kw || (x[1] + x[2] + x[3] + x[0]).toLowerCase().includes(kw)));
      box.textContent = '';
      stat.textContent = '收了 ' + XL.length + ' 条常用公式 / 操作，当前筛出 ' + rows.length + ' 条';
      if (!rows.length) {
        box.append(el('p', 'note', '没找到，换个词试试：拆分、查找、求和、日期、月供、去重、快捷键…'));
        return;
      }
      rows.forEach(x => {
        const card = el('div');
        card.style.cssText = 'border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:#fff';
        const top = el('div');
        top.style.cssText = 'display:flex;gap:10px;align-items:baseline;flex-wrap:wrap';
        const tag = el('span', 'lab', x[0]);
        tag.style.cssText = 'font-size:11.5px;color:#a4512f;background:#fbeae1;border-radius:999px;padding:2px 9px';
        const name = el('b');
        name.textContent = x[1];
        top.append(tag, name);
        const code = el('div');
        code.style.cssText = 'font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13.5px;background:#f7f5f0;border-radius:8px;padding:8px 10px;margin:8px 0 4px;overflow-x:auto;white-space:pre-wrap;word-break:break-all';
        code.textContent = x[2];
        const desc = el('div', 'note');
        desc.textContent = x[3];
        const cp = copyBtn(() => x[2]);
        card.append(top, code, desc, btns(cp));
        box.append(card);
      });
    }

    q.input.addEventListener('input', draw);
    catSel.sel.addEventListener('change', draw);
    root.append(row(q, catSel), stat, box,
      note('公式里的 <code>A2</code>、<code>B2</code> 是示例单元格，粘到自己表里要改成实际的列。<br>'
        + '带「365 / 2021 才有」的写法（XLOOKUP、TEXTSPLIT、UNIQUE、SEQUENCE）在 WPS 新版和老 Excel 里可能不认，'
        + '降级写法都写在说明里了。'));
    draw();
  }


  /* ---------- 节假日与工作日 ---------- */
  /* 内置表只放已由国务院办公厅公布的 2025 年，其余年份请自己粘到编辑框里核对 */
  const HOLI_2025 = [
    ['2025-01-01~2025-01-01', '元旦'],
    ['2025-01-28~2025-02-04', '春节'],
    ['!2025-01-26', '春节前补班'],
    ['!2025-02-08', '春节后补班'],
    ['2025-04-04~2025-04-06', '清明'],
    ['2025-05-01~2025-05-05', '劳动节'],
    ['!2025-04-27', '劳动节补班'],
    ['2025-05-31~2025-06-02', '端午'],
    ['2025-10-01~2025-10-08', '国庆 + 中秋'],
    ['!2025-09-28', '国庆前补班'],
    ['!2025-10-11', '国庆后补班']
  ].map(x => x[0] + ' ' + x[1]).join('\n');

  function holidayUI(root) {
    const tbl = area('节假日表（一行一条；! 开头表示调休上班；日期用 2025-01-28~2025-02-04）', '', 8);
    tbl.ta.value = HOLI_2025;
    const useTbl = selectField('怎么算', [
      { value: 'tbl', label: '按下面这张表（含调休）' },
      { value: 'weekend', label: '只算周末（不管法定节假日）' }
    ], 'tbl');
    const dIn = textField('基准日期', '', '');
    const nIn = textField('往后几个工作日（负数=往前）', '10', '10', 'number');
    const aIn = textField('区间开始', '', '');
    const bIn = textField('区间结束', '', '');
    const out = el('div');
    const info = el('p', 'note');

    const pad = n => String(n).padStart(2, '0');
    const fmt = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const parseD = s => {
      const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(String(s).trim());
      return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    };
    const today = new Date();
    dIn.input.value = fmt(today);
    aIn.input.value = fmt(today);
    bIn.input.value = fmt(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()));

    function parseTable() {
      const off = new Set(), work = new Set(), names = new Map();
      tbl.ta.value.split(/\n/).forEach(line => {
        const s = line.trim();
        if (!s) return;
        const forced = s.startsWith('!');
        const body = forced ? s.slice(1).trim() : s;
        const name = (body.split(/\s+/)[1] || '');
        const seg = body.split(/\s+/)[0];
        const m = seg.split(/[~～]/);
        const a = parseD(m[0]);
        if (!a) return;
        const b = m[1] ? parseD(m[1]) : a;
        if (!b) return;
        for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
          const key = fmt(d);
          if (forced) work.add(key);
          else { off.add(key); if (name) names.set(key, name); }
        }
      });
      return { off, work, names };
    }

    function isWorkday(d, T) {
      const key = fmt(d);
      if (useTbl.sel.value === 'weekend') {
        const w = d.getDay();
        return w !== 0 && w !== 6;
      }
      if (T.work.has(key)) return true;
      if (T.off.has(key)) return false;
      const w = d.getDay();
      return w !== 0 && w !== 6;
    }

    function addWorkdays(from, n, T) {
      const d = new Date(from);
      let step = n >= 0 ? 1 : -1;
      let left = Math.abs(n), guard = 0;
      while (left > 0 && guard++ < 20000) {
        d.setDate(d.getDate() + step);
        if (isWorkday(d, T)) left--;
      }
      return d;
    }

    function countBetween(a, b, T) {
      let n = 0, guard = 0;
      const d = new Date(a);
      while (d <= b && guard++ < 20000) {
        if (isWorkday(d, T)) n++;
        d.setDate(d.getDate() + 1);
      }
      return n;
    }

    function run() {
      const T = parseTable();
      const d0 = parseD(dIn.input.value) || new Date();
      const n = parseInt(nIn.input.value, 10) || 0;
      const res = addWorkdays(d0, n, T);
      const a = parseD(aIn.input.value), b = parseD(bIn.input.value);
      const rows = [
        ['基准日', fmt(d0) + '（' + '日一二三四五六'[d0.getDay()] + '）' + (isWorkday(d0, T) ? '　工作日' : '　休息日')],
        [n >= 0 ? '往后 ' + n + ' 个工作日' : '往前 ' + (-n) + ' 个工作日', fmt(res) + '（' + '日一二三四五六'[res.getDay()] + '）'],
        ['自然日差', Math.round((res - d0) / 86400000) + ' 天'],
        ['今天', fmt(new Date()) + '（' + '日一二三四五六'[new Date().getDay()] + '）' + (isWorkday(new Date(), T) ? '　上班' : '　休息')]
      ];
      if (a && b && a <= b) {
        rows.push(['区间 [' + fmt(a) + ' ~ ' + fmt(b) + ']', countBetween(a, b, T) + ' 个工作日 / 共 ' + (Math.round((b - a) / 86400000) + 1) + ' 天']);
      }
      /* 下一个节假日 */
      let nextName = '', nextDay = null;
      if (useTbl.sel.value === 'tbl') {
        for (let i = 0; i < 400 && !nextDay; i++) {
          const d = new Date();
          d.setDate(d.getDate() + i);
          const key = fmt(d);
          if (T.off.has(key)) { nextDay = d; nextName = T.names.get(key) || '节假日'; }
        }
      }
      if (nextDay) rows.push(['下一个节假日', nextName + '　' + fmt(nextDay) + '（还有 ' + Math.round((nextDay - new Date(new Date().toDateString())) / 86400000) + ' 天）']);
      out.textContent = '';
      out.append(table(['项目', '结果'], rows, [0, 1]));
      info.textContent = useTbl.sel.value === 'tbl'
        ? '按表里有 ' + T.off.size + ' 天放假、' + T.work.size + ' 天补班在算'
        : '只用周末规则，调休和法定节假日都没算进去';
    }

    [dIn.input, nIn.input, aIn.input, bIn.input].forEach(x => x.addEventListener('input', run));
    [useTbl.sel].forEach(x => x.addEventListener('change', run));
    tbl.ta.addEventListener('input', () => { clearTimeout(run._t); run._t = setTimeout(run, 300); });

    const btnLoad = btn('载入 2025 年表', () => { tbl.ta.value = HOLI_2025; run(); }, 'ghost');

    root.append(row(dIn, nIn), row(aIn, bIn), row(useTbl), out, info,
      el('div', 'sep'), TT.lab('节假日表（可直接改 / 粘新的年份进来）'), tbl, btns(btnLoad),
      note('内置的只有 <b>2025 年</b>（国务院办公厅公布的那份），2026 及以后请照官方通知粘进来——我不替未来编日期。<br>'
        + '格式很松：<code>2026-02-15~2026-02-22 春节</code> 表示这段放假；<code>!2026-02-14 补班</code> 表示这天要上班（调休）。行尾的中文名会用在「下一个节假日」里。<br>'
        + '常见用法：算出「今天起 20 个工作日后的到期日」、算工期跨了几个工作日、判断某个日期是不是上班日。'));
    run();
  }

  /* ---------- 身份证 / 银行卡校验 ---------- */
  const ID_PROV = {
    11: '北京', 12: '天津', 13: '河北', 14: '山西', 15: '内蒙古', 21: '辽宁', 22: '吉林', 23: '黑龙江',
    31: '上海', 32: '江苏', 33: '浙江', 34: '安徽', 35: '福建', 36: '江西', 37: '山东', 41: '河南',
    42: '湖北', 43: '湖南', 44: '广东', 45: '广西', 46: '海南', 50: '重庆', 51: '四川', 52: '贵州',
    53: '云南', 54: '西藏', 61: '陕西', 62: '甘肃', 63: '青海', 64: '宁夏', 65: '新疆', 71: '台湾',
    81: '香港', 82: '澳门', 91: '国外'
  };
  const CARD_ORG = [
    [/^4/, 'Visa 维萨'], [/^5[1-5]/, 'MasterCard 万事达'], [/^2(2[2-9]|[3-6]\d|7[01]|720)/, 'MasterCard（新号段 2221–2720）'],
    [/^62|^60/, '银联 UnionPay'], [/^3[47]/, 'American Express 运通'], [/^35(2[89]|[3-8]\d)/, 'JCB'],
    [/^6011|^65|^64[4-9]/, 'Discover'], [/^3(0[0-5]|[68]\d)/, 'Diners Club 大来']
  ];

  function idcardUI(root) {
    const one = textField('单个号码（身份证 15/18 位，或银行卡号）', '11010519491231002X', '11010519491231002X');
    const batch = area('批量校验（每行一个，混着身份证和银行卡也行）', '11010519491231002X\n6222020200012345678', 6);
    const out = el('div');
    const info = el('p', 'note');

    function luhn(num) {
      let sum = 0, alt = false;
      for (let i = num.length - 1; i >= 0; i--) {
        let d = +num[i];
        if (alt) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
        alt = !alt;
      }
      return sum % 10 === 0;
    }
    const W = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    const CHK = '10X98765432';

    function checkId(raw) {
      let s = String(raw).trim().toUpperCase().replace(/\s/g, '');
      const rows = [];
      let ok = true;
      if (s.length === 15) {
        if (!/^\d{15}$/.test(s)) return { ok: false, rows: [['格式', '15 位身份证必须是纯数字']] };
        const y = '19' + s.slice(6, 8), m = s.slice(8, 10), d = s.slice(10, 12);
        let sum = 0;
        const base = s.slice(0, 6) + y + m + d + s.slice(12);
        for (let i = 0; i < 17; i++) sum += (+base[i]) * W[i];
        const up = base + CHK[sum % 11];
        rows.push(['类型', '15 位旧号 → 已升级为 18 位：' + up]);
        s = up;
      }
      if (s.length !== 18) return { ok: false, rows: [['长度', '身份证应为 18 位（15 位旧号也能识别），当前 ' + s.length + ' 位']] };
      if (!/^\d{17}[\dX]$/.test(s)) return { ok: false, rows: [['格式', '前 17 位数字 + 末位数字或 X']] };
      let sum = 0;
      for (let i = 0; i < 17; i++) sum += (+s[i]) * W[i];
      const chk = CHK[sum % 11];
      ok = chk === s[17];
      const prov = ID_PROV[s.slice(0, 2)] || '未知';
      const y = +s.slice(6, 10), m = +s.slice(10, 12), d = +s.slice(12, 14);
      const dt = new Date(y, m - 1, d);
      const dateOk = dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
      let age = '';
      if (dateOk) {
        const now = new Date();
        age = now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0);
      }
      rows.push(['校验位', ok ? '✓ 正确（第 18 位应为 ' + chk + '）' : '✗ 错误（按前 17 位算应是 ' + chk + '，实际 ' + s[17] + '）']);
      rows.push(['省级归属', prov + '（' + s.slice(0, 2) + '）']);
      rows.push(['出生日期', dateOk ? (y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0') + '，' + age + ' 岁') : '✗ 日期不合法']);
      rows.push(['性别', (+s[16] % 2 ? '男' : '女')]);
      rows.push(['顺序码', s.slice(14, 17)]);
      return { ok, rows };
    }

    function checkCard(raw) {
      const s = String(raw).replace(/[\s-]/g, '');
      const rows = [];
      if (!/^\d{12,19}$/.test(s)) return { ok: false, rows: [['格式', '银行卡应为 12–19 位数字']] };
      const pas = luhn(s);
      const org = (CARD_ORG.find(x => x[0].test(s)) || [null, '未识别的卡组织（可能是地方行或虚拟号段）'])[1];
      rows.push(['类型', '银行卡　' + org]);
      rows.push(['Luhn 校验', pas ? '✓ 通过（校验位算法正确）' : '✗ 不通过（多半是抄错了某一位）']);
      rows.push(['长度', s.length + ' 位']);
      rows.push(['BIN（前 6 位）', s.slice(0, 6)]);
      return { ok: pas, rows };
    }

    function kind(raw) {
      const s = String(raw).replace(/[\s-]/g, '');
      if (s.length === 18 || s.length === 15) return 'id';
      if (/^\d{12,19}$/.test(s)) return 'card';
      return 'unknown';
    }

    function oneRun() {
      const v = one.input.value.trim();
      out.textContent = '';
      if (!v) { info.textContent = '填一个号码，自动判断是身份证还是银行卡'; return; }
      const k = kind(v);
      const r = k === 'id' ? checkId(v) : k === 'card' ? checkCard(v) : { ok: false, rows: [['格式', '既不像身份证（15/18 位）也不像银行卡（12–19 位数字）']] };
      out.append(table(['项目', '结果'], r.rows, [0, 1]));
      info.textContent = (k === 'id' ? '身份证' : k === 'card' ? '银行卡' : '未知类型') + '　校验' + (r.ok ? '通过' : '未通过');
    }

    function batchRun() {
      const lines = batch.ta.value.split(/\n/).map(s => s.trim()).filter(Boolean);
      out.textContent = '';
      if (!lines.length) return;
      const rows = lines.map((l, i) => {
        const k = kind(l);
        const r = k === 'id' ? checkId(l) : k === 'card' ? checkCard(l) : { ok: false, rows: [] };
        const provRow = r.rows.find(x => x[0] === '省级归属');
        return [String(i + 1), l, k === 'id' ? '身份证' : k === 'card' ? '银行卡' : '未知', r.ok ? '✓' : '✗', provRow ? provRow[1] : ''];
      });
      out.append(table(['#', '号码', '类型', '校验', '归属'], rows, [0, 1, 2, 3]));
      const bad = rows.filter(r => r[3] === '✗').length;
      info.textContent = lines.length + ' 条，通过 ' + (lines.length - bad) + ' 条' + (bad ? '，不通过 ' + bad + ' 条（列表里 ✗ 那些）' : '');
    }

    one.input.addEventListener('input', () => { clearTimeout(oneRun._t); oneRun._t = setTimeout(oneRun, 200); });
    batch.ta.addEventListener('input', () => { clearTimeout(batchRun._t); batchRun._t = setTimeout(batchRun, 300); });

    root.append(row(one), out, info, el('div', 'sep'), TT.lab('批量校验'),
      batch, btns(btn('开始批量校验', batchRun, 'primary')),
      note('身份证只做<b>格式与校验位</b>的数学校验：能验出「抄错一位」，但验不出这个号在公安库里是否真实存在。'
        + '归属只到省级（精确到县区需要完整的行政区划代码表，几十万条，不适合塞进单文件）。<br>'
        + '15 位旧号会自动升级成 18 位并给出结果；末位 X 大小写都认。<br>'
        + '银行卡用 Luhn 模 10 校验 + 卡组织 BIN 前缀识别，同样只能证明「号段和校验位像真的」，不能证明卡有效——验卡要连银行。<br>'
        + '所有计算都在本地，不联网、不上传，放心粘。'));
    oneRun();
  }

  /* ---------- JSON 转实体类 ---------- */
  function json2codeUI(root) {
    const src = area('JSON（对象或数组都行）', '{"id":1,"name":"张工","tags":["a","b"],"addr":{"city":"北京","zip":100000}}', 10);
    src.ta.value = JSON.stringify({
      id: 1, name: '张工', active: true, score: 98.5, tags: ['a', 'b'],
      addr: { city: '北京', zip: 100000, geo: { lat: 39.9, lng: 116.4 } },
      orders: [{ no: 'A1', amount: 12.5 }]
    }, null, 2);
    const lang = selectField('生成目标', [
      { value: 'ts', label: 'TypeScript interface' },
      { value: 'go', label: 'Go struct' },
      { value: 'java', label: 'Java POJO' },
      { value: 'py', label: 'Python dataclass' }
    ], 'ts');
    const nameIn = textField('根类型名', 'Root', 'Root');
    const optChk = el('input');
    optChk.type = 'checkbox';
    const out = outArea('生成结果', 16);
    const info = el('p', 'note');

    function typeOf(v, key) {
      if (v === null) return 'null';
      if (Array.isArray(v)) {
        const inner = [...new Set(v.map(x => typeOf(x, key)))];
        return { arr: inner.length === 1 ? inner[0] : { union: inner } };
      }
      if (typeof v === 'object') return { obj: v };
      if (typeof v === 'number') return Number.isInteger(v) ? 'number' : 'number';
      if (typeof v === 'string') return 'string';
      if (typeof v === 'boolean') return 'boolean';
      return 'any';
    }
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const isIdent = s => /^[A-Za-z_$][\w$]*$/.test(s);

    function build(obj, rootName, acc, pathKey) {
      const iface = { name: rootName, fields: [] };
      Object.keys(obj).forEach(k => {
        const t = typeOf(obj[k], k);
        if (t && t.obj) {
          const childName = rootName + cap(isIdent(k) ? k.replace(/[^\w]/g, '_') : 'Item');
          build(t.obj, childName, acc, k);
          iface.fields.push({ name: k, type: { ref: childName } });
        } else if (t && t.arr) {
          let inner = t.arr;
          if (inner && inner.obj) {
            const childName = rootName + cap(isIdent(k) ? k.replace(/[^\w]/g, '_') : 'Item') + 'Item';
            build(inner.obj, childName, acc, k);
            inner = { ref: childName };
          } else if (inner && inner.union) {
            inner = { union: inner.union.map(u => (u && u.obj) ? 'object' : u) };
          }
          iface.fields.push({ name: k, type: { arr: inner } });
        } else iface.fields.push({ name: k, type: t });
      });
      acc.unshift(iface);
      return acc;
    }

    function tsType(t) {
      if (typeof t === 'string') return t === 'null' ? 'null' : t;
      if (t.ref) return t.ref;
      if (t.arr) return tsType(t.arr) + '[]';
      if (t.union) return t.union.map(tsType).join(' | ');
      return 'any';
    }

    function genTS(obj, rootName) {
      const ifaces = build(obj, rootName, [], '');
      return ifaces.map(it => {
        const body = it.fields.map(f => {
          const t = tsType(f.type);
          const opt = optChk.checked && t.includes('null') ? '?' : '';
          return '  ' + (isIdent(f.name) ? f.name : JSON.stringify(f.name)) + opt + ': ' + t.replace(' | null', opt ? '' : ' | null') + ';';
        }).join('\n');
        return 'export interface ' + it.name + ' {\n' + body + '\n}';
      }).join('\n\n');
    }

    function genGo(obj, rootName) {
      const ifaces = build(obj, rootName, [], '');
      const goType = t => {
        if (typeof t === 'string') return { number: 'float64', string: 'string', boolean: 'bool', null: 'interface{}', any: 'interface{}' }[t] || 'interface{}';
        if (t.ref) return t.ref;
        if (t.arr) return '[]' + goType(t.arr);
        if (t.union) return 'interface{}';
        return 'interface{}';
      };
      return ifaces.map(it => {
        const body = it.fields.map(f => {
          const nm = cap(f.name.replace(/[^\w]/g, '_'));
          const tag = f.name.toLowerCase();
          return '\t' + nm + ' ' + goType(f.type) + ' `json:"' + tag + '"`';
        }).join('\n');
        return 'type ' + it.name + ' struct {\n' + body + '\n}';
      }).join('\n\n');
    }

    function genJava(obj, rootName) {
      const ifaces = build(obj, rootName, [], '');
      const jType = t => {
        if (typeof t === 'string') return { number: 'Double', string: 'String', boolean: 'Boolean', null: 'Object', any: 'Object' }[t] || 'Object';
        if (t.ref) return t.ref;
        if (t.arr) return 'List<' + jType(t.arr).replace('Double', 'Double').replace('String', 'String') + '>';
        return 'Object';
      };
      return ifaces.map(it => {
        const fields = it.fields.map(f => '    private ' + jType(f.type) + ' ' + f.name.replace(/[^\w]/g, '_') + ';').join('\n');
        const getters = it.fields.map(f => {
          const n = f.name.replace(/[^\w]/g, '_');
          return '    public ' + jType(f.type) + ' get' + cap(n) + '() { return ' + n + '; }\n'
            + '    public void set' + cap(n) + '(' + jType(f.type) + ' ' + n + ') { this.' + n + ' = ' + n + '; }';
        }).join('\n');
        return 'public class ' + it.name + ' {\n' + fields + '\n\n' + getters + '\n}';
      }).join('\n\n');
    }

    function genPy(obj, rootName) {
      const ifaces = build(obj, rootName, [], '');
      const pType = t => {
        if (typeof t === 'string') return { number: 'float', string: 'str', boolean: 'bool', null: 'Optional[Any]', any: 'Any' }[t] || 'Any';
        if (t.ref) return '"' + t.ref + '"';
        if (t.arr) { const inner = pType(t.arr); return 'List[' + (inner === '"' + (t.arr.ref || '') + '"' ? 'Any' : inner) + ']'; }
        return 'Any';
      };
      return 'from dataclasses import dataclass\nfrom typing import Any, List, Optional\n\n'
        + ifaces.map(it => '@dataclass\nclass ' + it.name + ':\n'
          + it.fields.map(f => '    ' + f.name.replace(/[^\w]/g, '_') + ': ' + pType(f.type)).join('\n')).join('\n\n\n');
    }

    function run() {
      out.ta.value = '';
      let obj;
      try { obj = JSON.parse(src.ta.value); }
      catch (e) { info.textContent = '⚠ JSON 解析失败：' + e.message; return; }
      if (Array.isArray(obj)) obj = { items: obj };
      if (!obj || typeof obj !== 'object') { info.textContent = '顶层得是对象或数组'; return; }
      const name = (nameIn.input.value || 'Root').replace(/[^\w]/g, '') || 'Root';
      const code = lang.sel.value === 'ts' ? genTS(obj, name)
        : lang.sel.value === 'go' ? genGo(obj, name)
          : lang.sel.value === 'java' ? genJava(obj, name) : genPy(obj, name);
      out.ta.value = code;
      const ifs = (code.match(/interface |struct \{|public class |^class /gm) || []).length;
      info.textContent = '生成完成：' + ifs + ' 个类型，' + code.length + ' 字符';
    }

    src.ta.addEventListener('input', () => { clearTimeout(run._t); run._t = setTimeout(run, 300); });
    [lang.sel].forEach(s => s.addEventListener('change', run));
    [nameIn.input].forEach(i => i.addEventListener('input', run));
    optChk.addEventListener('change', run);

    root.append(src, row(lang, nameIn,
      (() => { const l = el('label', 'lab'); l.append(optChk, document.createTextNode(' 可空字段用 ?')); return l; })()),
      btns(btn('生成', run, 'primary'), copyBtn(() => out.ta.value)), out, info,
      note('类型推导规则：数组按元素类型合并成 <code>T[]</code>（元素类型不一致就退成联合类型 / any），嵌套对象自动提成独立类型并以父名做前缀（<code>RootAddr</code>），'
        + '数字统一给 number / float64 / Double（JSON 分不出 int 和 double）。<br>'
        + 'Go 的 <code>json</code> tag 用的是小写原名；Java 生成的是带 getter/setter 的普通 POJO（不引 Lombok，粘进哪个项目都能编译）。<br>'
        + '字段名里带空格或中文时，TS 会用引号包住键名，Go/Java 会把非法字符换成下划线。'));
    run();
  }

  /* ---------- GBK / 乱码修复 ---------- */
  const GBK_MAP = { ready: false, to: new Map(), byLen: new Map() };

  /* 用浏览器内置的 GBK 解码器反推「字 → 字节」，一次建成后缓存。
     这样编码方向也不用打包 2 万多个字的码表。 */
  function buildGbkMap() {
    if (GBK_MAP.ready) return;
    const dec = new TextDecoder('gbk', { fatal: false });
    for (let lead = 0x81; lead <= 0xFE; lead++) {
      for (let trail = 0x40; trail <= 0xFE; trail++) {
        if (trail === 0x7F) continue;
        const ch = dec.decode(new Uint8Array([lead, trail]));
        if (!ch || ch.length !== 1 || ch === '\uFFFD') continue;
        if (!GBK_MAP.to.has(ch)) GBK_MAP.to.set(ch, [lead, trail]);
      }
    }
    GBK_MAP.ready = true;
  }

  /* Windows-1252 的 0x80–0x9F 不是 Latin-1 的控制字符，而是 € ‚ ƒ … 这些符号；
     「ä¸­æ–‡」里的「–」就是 0x96 被当成 CP1252 读出来的，所以反推必须走这张表。 */
  const CP1252_REV = (() => {
    const specials = '€\u201aƒ\u201e…†‡ˆ‰Š‹Œ\u017d\u2018\u2019\u201c\u201d•\u2013\u2014˜™š›œ\u017eŸ';
    const codes = [0x80,0x82,0x83,0x84,0x85,0x86,0x87,0x88,0x89,0x8A,0x8B,0x8C,0x8E,0x91,0x92,0x93,0x94,0x95,0x96,0x97,0x98,0x99,0x9A,0x9B,0x9C,0x9E,0x9F];
    const m = new Map();
    [...specials].forEach((ch, i) => m.set(ch, codes[i]));
    return m;
  })();

  /* 把「一个字符 = 一个字节」的乱码串还原成字节；有真正的多字节字符就返回 null */
  function toSingleBytes(s) {
    const out = [];
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (c <= 0xFF) out.push(c);
      else if (CP1252_REV.has(ch)) out.push(CP1252_REV.get(ch));
      else return null;
    }
    return new Uint8Array(out);
  }

  function hexBytes(u8) {
    return [...u8].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  }
  function parseHex(s) {
    const clean = s.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2) throw new Error('十六进制位数为奇数，检查一下有没有漏字符');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }
  function encodeGbk(text) {
    buildGbkMap();
    const bytes = [];
    for (const ch of text) {
      const code = ch.codePointAt(0);
      if (code < 0x80) { bytes.push(code); continue; }
      const pair = GBK_MAP.to.get(ch);
      if (pair) { bytes.push(pair[0], pair[1]); continue; }
      throw new Error('「' + ch + '」在 GBK 里没有对应编码（emoji、生僻字、日文假名都可能没有）');
    }
    return new Uint8Array(bytes);
  }
  function decodeAs(u8, label) {
    try { return new TextDecoder(label, { fatal: true }).decode(u8); } catch (e) { return null; }
  }

  /* 打分：像中文的加分，像乱码的减分 */
  function score(s) {
    let v = 0;
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (c >= 0x4E00 && c <= 0x9FFF) v += 2;
      else if (c < 0x80) v += 0.6;
      else if ('ÃÂåäæçèéðï¿½'.includes(ch)) v -= 3;
      else if (c === 0xFFFD) v -= 8;
      else v -= 0.2;
    }
    if (s.includes('锟斤拷')) v -= 10;
    return v;
  }

  function gbkUI(root) {
    const mode = selectField('做什么', [
      { value: 'fix', label: '修复乱码（自动试几种解不开的组合）' },
      { value: 'enc', label: '文本 → GBK 字节（十六进制）' },
      { value: 'dec', label: 'GBK 字节（十六进制）→ 文本' },
      { value: 'u8', label: 'UTF-8 字节（十六进制）→ 文本' }
    ], 'fix');
    const src = area('输入', '粘一段乱码，或者十六进制字节（如 E4 BD A0 E5 A5 BD）', 6);
    const out = el('div');

    function fix() {
      const s = src.ta.value;
      if (!s) { out.append(note('先把乱码粘进来')); return; }
      const cands = [];
      const latin = toSingleBytes(s);
      if (latin) {
        const a = decodeAs(latin, 'utf-8');
        if (a) cands.push(['按 UTF-8 重解（最常见的「ä½ å¥½」型）', a]);
        else {
          const loose = new TextDecoder('utf-8').decode(latin);
          if (loose && !loose.includes('\uFFFD')) cands.push(['按 UTF-8 重解', loose]);
        }
        const b = decodeAs(latin, 'gbk');
        if (b) cands.push(['按 GBK 重解', b]);
      }
      try {
        const g = encodeGbk(s);
        const u = decodeAs(g, 'utf-8');
        if (u) cands.push(['把这段当成 GBK 文字，取其 UTF-8 解读', u]);
      } catch (e) { /* 含无法 GBK 编码的字符时跳过 */ }
      const base = score(s);
      const uniq = [];
      cands.forEach(c => {
        if (c[1] === s || c[1].includes('\uFFFD') || score(c[1]) <= base) return;
        if (!uniq.some(u => u[1] === c[1])) uniq.push(c);
      });
      if (!uniq.length) {
        const lost = /锟斤拷|\uFFFD/.test(s) || /\?{2,}/.test(s);
        out.append(note(lost
          ? '这段是「已经坏掉」的乱码：原始字节在某个环节被替换成了问号或替换符（「锟斤拷」就是 UTF-8 的替换符 U+FFFD 连续出现、再被 GBK 解码出来的样子，等于原字节早就丢了），信息本身没了，任何工具都还原不出来。'
          : '没找到更合理的解读：这段文字本来就没乱，或者说它的字节并没有被错读，直接按原文用就行。'));
        return;
      }
      uniq.sort((a, b) => score(b[1]) - score(a[1]));
      const box = el('div', 'field');
      box.append(el('label', 'lab', '最可能的原文'), el('div', 'big', uniq[0][1].slice(0, 60)));
      out.append(box, el('div', 'sep'),
        table(['解读方式', '结果'], uniq.map(c => [c[0], c[1].slice(0, 200)]), [2]),
        note('乱码都是「字节没错、按错编码读」造成的，所以能反推：一串「ä½ å¥½」其实是 UTF-8 的「你好」被当 Latin-1 读了。'
          + '真正救不回来的是「锟斤拷」和成片的问号——那是字节在更早的环节就被替换掉了，信息已经没了。<br>'
          + '下面的字节方向用来处理老系统导出的文件：先按 GBK 编成字节，再看是不是能按 UTF-8 读。'));
    }

    function run() {
      out.textContent = '';
      const m = mode.sel.value;
      if (m === 'fix') return fix();
      try {
        if (m === 'enc') {
          const t0 = performance.now();
          const bytes = encodeGbk(src.ta.value);
          const ms = Math.round(performance.now() - t0);
          const box = outArea('GBK 字节（十六进制）', 4);
          box.ta.value = hexBytes(bytes);
          out.append(box, table(['字节数', '耗时'], [[String(bytes.length), ms + ' ms']], [1, 2]),
            btns(copyBtn(() => hexBytes(bytes))));
          return;
        }
        const bytes = parseHex(src.ta.value);
        const label = m === 'dec' ? 'gbk' : 'utf-8';
        const text = decodeAs(bytes, label);
        if (text == null) { out.append(note('这些字节按 ' + (m === 'dec' ? 'GBK' : 'UTF-8') + ' 解不出来，检查一下是不是混了别的编码。')); return; }
        const ta = document.createElement('textarea');
        ta.className = 'ta out'; ta.readOnly = true; ta.rows = 6; ta.value = text;
        out.append(ta, btns(copyBtn(() => text)));
      } catch (e) {
        out.append(note('出错了：' + e.message));
      }
    }

    mode.sel.addEventListener('change', run);
    src.ta.addEventListener('input', run);
    root.append(row(mode), src, btns(btn('处理', run, 'primary')), out,
      note('GBK 编码方向的码表是打开工具时用浏览器自带解码器现建的（约 2 万个双字节组合），第一次点会稍慢；解码方向是原生能力，一直很快。<br>'
        + '常见用法：老系统导出的 CSV 用记事本打开是乱码 → 把内容粘进来点「修复」；反过来要把中文写进只认 GBK 的老程序 → 选「文本 → GBK 字节」。'));
    run();
  }

  TT.add([
    { id: 'gbk', cat: '文本', icon: '🔤', title: 'GBK / 乱码修复', desc: '修复「ä½ å¥½」这类编码错读，文本与 GBK 字节互转，也能按十六进制看 UTF-8 字节。', kw: 'gbk gb2312 gb18030 乱码 编码 转码 十六进制 hex utf-8 老系统 csv excel 问号 中文', ui: gbkUI },
    { id: 'holiday', cat: '文本', icon: '📅', title: '节假日与工作日', desc: '内置 2025 年国务院放假与调休表，算 N 个工作日后的日期、区间工作日数；可粘新一年的表。', kw: '节假日 工作日 调休 放假 日历 到期日 工期 排期 2025 2026 补班', ui: holidayUI },
    { id: 'idcard', cat: '文本', icon: '🆔', title: '身份证 / 银行卡校验', desc: '18 位校验位、生日性别归属，15 位自动升级；银行卡 Luhn + 卡组织识别，支持批量。', kw: '身份证 校验 银行卡 luhn 号码 验证 归属 性别 生日 批处理', ui: idcardUI },
    { id: 'json2code', cat: '数据与格式', icon: '⌗', title: 'JSON 转实体类', desc: '一份 JSON 生成 TypeScript 接口、Go struct、Java POJO 或 Python dataclass。', kw: 'json 转 typescript go struct java pojo 实体类 代码生成 接口 类型', ui: json2codeUI },
    { id: 'sensitive', cat: '文本', icon: '🚩', title: '敏感词 / 违规词检测', desc: '广告法极限词、站外导流、医疗功效、金融承诺等八类词库，标红命中并一键打码、导出清单。', kw: '敏感词 违禁词 违规 极限词 广告法 审核 检测 文案 打码 小红书 抖音', ui: sensitiveUI },
    { id: 'xlsx-formula', cat: '数据与格式', icon: 'ƒ', title: 'Excel 公式速查', desc: '一百多条常用公式与操作，按中文需求搜，点一下复制。', kw: 'excel 公式 函数 vlookup sumifs 表格 速查 wps 拆分 查找 月供', ui: formulaUI },
    { id: 'srt', cat: '文本', icon: '🎬', title: '字幕 SRT / VTT', desc: '字幕时间轴整体平移、缩放，SRT / VTT / 纯文本 / CSV 互转，顺手体检重叠。', kw: 'srt vtt 字幕 时间轴 平移 校准 剪映 pr 转换 纯文本 导出', ui: srtUI },
    { id: 'text-stats', cat: '文本', icon: '📊', title: '文本统计', desc: '字符、词、行、段落、字节、阅读时长大致估算。', kw: 'count 字数 统计', ui: statsUI },
    { id: 'case', cat: '文本', icon: 'Aa', title: '大小写与命名', desc: '十种大小写 / 命名风格互转：camel、snake、kebab、常量……', kw: 'case 大小写 命名 camel snake', ui: caseUI },
    { id: 'lines', cat: '文本', icon: '☰', title: '行排序与去重', desc: '按行排序、去重、倒序、打乱。', kw: 'sort uniq 去重 排序', ui: linesUI },
    { id: 'repeat', cat: '文本', icon: '🔁', title: '文本重复', desc: '把一段文本重复 N 次，可指定分隔符。', kw: 'repeat 重复', ui: repeatUI },
    { id: 'diff', cat: '文本', icon: '⚖', title: '文本差异', desc: '两段文本逐行对比，标出增删。', kw: 'diff 对比 比较', ui: diffUI },
    { id: 'lorem', cat: '文本', icon: '📝', title: '占位文本', desc: '按段落数生成中英文 Lorem，排版试稿用。', kw: 'lorem ipsum 占位 假文', ui: loremUI },
    { id: 'ascii', cat: '文本', icon: '🔤', title: '文本与编码', desc: '文本 ↔ ASCII / 十六进制 / 二进制 / Unicode 转义 / Base64。', kw: 'ascii binary unicode 二进制 编码', ui: asciiUI },
    { id: 'regex', cat: '文本', icon: '.*', title: '正则测试', desc: '写正则、贴文本，看匹配位置与分组；内置 17 条常用规则（手机号、邮箱、身份证、车牌…），选中即填好示例。', kw: 'regex 正则 匹配 手机号 邮箱 身份证 车牌 常用规则', ui: regexUI },
    { id: 'slug', cat: '文本', icon: '🔗', title: 'Slug 生成', desc: '标题转 URL 友好的短横线形式。', kw: 'slug url 标题', ui: slugUI },
    { id: 'entities', cat: '文本', icon: '&lt;', title: 'HTML 实体', desc: 'HTML 特殊字符与实体的互转。', kw: 'html entity 实体 转义', ui: entitiesUI },
    { id: 'obfuscate', cat: '文本', icon: '🙃', title: '文本混淆', desc: 'ROT13、反转、大小写交替，纯好玩。', kw: 'rot13 混淆 加密 玩笑', ui: obfuscateUI }
  ]);
})();

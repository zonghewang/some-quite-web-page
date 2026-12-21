/* 数据与格式 */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert, download } = TT;

  /* ---------- YAML 迷你解析 / 输出（够用就行） ---------- */
  function yamlParse(text) {
    const items = [];
    text.replace(/\t/g, '  ').split(/\r?\n/).forEach(line => {
      if (!line.trim() || /^\s*#/.test(line)) return;
      const indent = line.match(/^ */)[0].length;
      items.push({ indent, text: line.trim() });
    });
    let i = 0;

    function scalar(v) {
      v = v.trim();
      if (/^".*"$/.test(v) || /^'.*'$/.test(v)) return v.slice(1, -1).replace(/\\n/g, '\n');
      if (v === 'true' || v === 'yes') return true;
      if (v === 'false' || v === 'no') return false;
      if (v === 'null' || v === '~' || v === '') return null;
      if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
      if (/^\[.*\]$/.test(v)) {
        const inner = v.slice(1, -1).trim();
        return inner ? inner.split(',').map(x => scalar(x)) : [];
      }
      if (/^\{.*\}$/.test(v)) {
        const obj = {};
        v.slice(1, -1).split(',').forEach(kv => {
          const p = kv.split(':');
          if (p.length >= 2) obj[p[0].trim().replace(/^["']|["']$/g, '')] = scalar(p.slice(1).join(':'));
        });
        return obj;
      }
      return v;
    }

    function block(indent) {
      if (!items[i] || items[i].indent < indent) return null;
      if (items[i].text.startsWith('- ') || items[i].text === '-') {
        const arr = [];
        while (items[i] && items[i].indent === indent && (items[i].text.startsWith('- ') || items[i].text === '-')) {
          const rest = items[i].text.replace(/^-\s?/, '');
          if (!rest) {
            i++;
            arr.push(items[i] && items[i].indent > indent ? block(items[i].indent) : null);
          } else if (/^[^:]+:\s*/.test(rest) || /:$/.test(rest)) {
            items[i] = { indent: indent + 2, text: rest };
            arr.push(block(indent + 2));
          } else {
            arr.push(scalar(rest));
            i++;
          }
        }
        return arr;
      }
      const obj = {};
      while (items[i] && items[i].indent === indent) {
        const m = items[i].text.match(/^("[^"]+"|'[^']+'|[^:]+):\s?(.*)$/);
        if (!m) { i++; continue; }
        const key = m[1].replace(/^["']|["']$/g, '').trim();
        const val = m[2];
        i++;
        if (val === '' || val === '|' || val === '>') {
          if (val === '' ) obj[key] = (items[i] && items[i].indent > indent) ? block(items[i].indent) : null;
          else {
            const parts = [];
            while (items[i] && items[i].indent > indent) { parts.push(items[i].text); i++; }
            obj[key] = parts.join(val === '|' ? '\n' : ' ');
          }
        } else obj[key] = scalar(val);
      }
      return obj;
    }
    return block(items.length ? items[0].indent : 0);
  }

  function yamlDump(v, ind) {
    ind = ind || 0;
    const pad = '  '.repeat(ind);
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'string') {
      if (v === '' || /[:#\-\n{}[\]]/.test(v) || /^\s|\s$/.test(v)) return JSON.stringify(v);
      return v;
    }
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '\n' + v.map(x => {
        const d = yamlDump(x, ind + 1);
        return pad + '- ' + d.replace(/^\n\s{2}/, '');
      }).join('\n');
    }
    if (typeof v === 'object') {
      const keys = Object.keys(v);
      if (!keys.length) return '{}';
      return '\n' + keys.map(k => {
        const d = yamlDump(v[k], ind + 1);
        return pad + k + ':' + (d.startsWith('\n') ? d : ' ' + d);
      }).join('\n');
    }
    return String(v);
  }

  /* ---------- TOML 迷你解析 / 输出 ---------- */
  function tomlParse(text) {
    const root = {};
    let cur = root;
    text.split(/\r?\n/).forEach(raw => {
      const line = raw.replace(/\s+#.*$/, '').trim();
      if (!line) return;
      const sec = line.match(/^\[([^\]]+)\]$/);
      if (sec) {
        cur = root;
        sec[1].split('.').forEach(p => {
          p = p.trim().replace(/^["']|["']$/g, '');
          if (!cur[p]) cur[p] = {};
          cur = cur[p];
        });
        return;
      }
      const kv = line.match(/^("[^"]+"|'[^']+'|[^=]+)\s*=\s*(.+)$/);
      if (!kv) return;
      const key = kv[1].trim().replace(/^["']|["']$/g, '');
      let val = kv[2].trim();
      if (/^".*"$/.test(val)) val = val.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
      else if (val === 'true' || val === 'false') val = val === 'true';
      else if (/^-?\d+$/.test(val)) val = parseInt(val, 10);
      else if (/^-?\d+\.\d+$/.test(val)) val = parseFloat(val);
      else if (/^\[.*\]$/.test(val)) {
        const inner = val.slice(1, -1).trim();
        val = inner ? inner.split(',').map(x => x.trim().replace(/^"|"$/g, '')) : [];
      }
      cur[key] = val;
    });
    return root;
  }

  function tomlDump(obj) {
    const scalars = [];
    const tables = [];
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) tables.push(k);
      else scalars.push(k);
    });
    let out = scalars.map(k => {
      const v = obj[k];
      if (typeof v === 'string') return k + ' = "' + v.replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
      if (Array.isArray(v)) return k + ' = [' + v.map(x => typeof x === 'string' ? '"' + x + '"' : x).join(', ') + ']';
      return k + ' = ' + v;
    }).join('\n');
    tables.forEach(k => {
      const body = tomlDump(obj[k]).split('\n').map(l => l ? '  ' + l : l).join('\n');
      out += (out ? '\n\n' : '') + '[' + k + ']\n' + body;
    });
    return out.trim();
  }

  /* ---------- CSV ---------- */
  function csvParse(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c === '\r') {}
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  function csvDump(rows) {
    return rows.map(r => r.map(c => {
      const s = c == null ? '' : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\n');
  }

  /* ---------- XML ---------- */
  function xmlFormat(text, indentUnit) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML 语法有错，没法格式化');
    const unit = indentUnit || '  ';
    function walk(node, depth) {
      const pad = unit.repeat(depth);
      const kids = [...node.childNodes].filter(n => n.nodeType !== 3 || n.textContent.trim());
      const attrs = [...node.attributes].map(a => ' ' + a.name + '="' + a.value + '"').join('');
      if (!kids.length) return pad + '<' + node.tagName + attrs + '/>';
      if (kids.length === 1 && kids[0].nodeType === 3) {
        return pad + '<' + node.tagName + attrs + '>' + kids[0].textContent.trim() + '</' + node.tagName + '>';
      }
      return pad + '<' + node.tagName + attrs + '>\n' + kids.map(k => k.nodeType === 3 ? unit.repeat(depth + 1) + k.textContent.trim() : walk(k, depth + 1)).join('\n') + '\n' + pad + '</' + node.tagName + '>';
    }
    return [...doc.childNodes].filter(n => n.nodeType === 1).map(n => walk(n, 0)).join('\n');
  }

  function xmlToJson(node) {
    const obj = {};
    if (node.attributes.length) [...node.attributes].forEach(a => { obj['@' + a.name] = a.value; });
    const kids = [...node.childNodes].filter(n => n.nodeType === 1);
    const text = [...node.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!kids.length) {
      if (text) return Object.keys(obj).length ? Object.assign(obj, { '#text': text }) : text;
      return Object.keys(obj).length ? obj : '';
    }
    const groups = {};
    kids.forEach(k => { (groups[k.tagName] = groups[k.tagName] || []).push(xmlToJson(k)); });
    Object.keys(groups).forEach(k => {
      obj[k] = groups[k].length === 1 ? groups[k][0] : groups[k];
    });
    return obj;
  }

  /* ---------- Markdown 迷你转换 ---------- */
  function mdToHtml(md) {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(md);
    html = html.replace(/```([\s\S]*?)```/g, (m, code) => '<pre><code>' + code.trim() + '</code></pre>');
    html = html.replace(/^###### (.*)$/gm, '<h6>$1</h6>')
      .replace(/^##### (.*)$/gm, '<h5>$1</h5>')
      .replace(/^#### (.*)$/gm, '<h4>$1</h4>')
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>');
    html = html.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">');
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/^(\s*)[-*] (.*)$/gm, '$1<li>$2</li>');
    html = html.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>');
    html = html.split(/\n{2,}/).map(b => {
      const t = b.trim();
      if (!t || /^<(h\d|ul|pre|blockquote)/.test(t)) return t;
      return '<p>' + t.replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
    return html;
  }

  function htmlToMd(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    function walk(node) {
      if (node.nodeType === 3) return node.textContent;
      if (node.nodeType !== 1) return '';
      const inner = [...node.childNodes].map(walk).join('');
      switch (node.tagName) {
        case 'H1': return '\n# ' + inner + '\n';
        case 'H2': return '\n## ' + inner + '\n';
        case 'H3': return '\n### ' + inner + '\n';
        case 'H4': return '\n#### ' + inner + '\n';
        case 'STRONG': case 'B': return '**' + inner + '**';
        case 'EM': case 'I': return '*' + inner + '*';
        case 'CODE': return '`' + inner + '`';
        case 'PRE': return '\n```\n' + inner.trim() + '\n```\n';
        case 'A': return '[' + inner + '](' + node.getAttribute('href') + ')';
        case 'IMG': return '![' + (node.getAttribute('alt') || '') + '](' + node.getAttribute('src') + ')';
        case 'LI': return '\n- ' + inner.trim();
        case 'BR': return '  \n';
        case 'P': case 'DIV': return '\n' + inner + '\n';
        case 'BLOCKQUOTE': return '\n> ' + inner.trim() + '\n';
        default: return inner;
      }
    }
    return walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- SQL 粗格式化 ---------- */
  function sqlFormat(sql) {
    const KEY = ['select', 'from', 'where', 'and', 'or', 'left join', 'right join', 'inner join', 'join',
      'group by', 'order by', 'having', 'limit', 'offset', 'union', 'insert into', 'update', 'delete from', 'values', 'set'];
    let s = sql.replace(/\s+/g, ' ').trim();
    KEY.forEach(k => {
      const re = new RegExp('\\b' + k.replace(/ /g, '\\s+') + '\\b', 'gi');
      s = s.replace(re, '\n' + k.toUpperCase());
    });
    s = s.replace(/\n\s*\n/g, '\n').replace(/^\n/, '');
    s = s.replace(/,\s*/g, ',\n  ');
    return s;
  }

  /* ---------- Cron 说明 ---------- */
  function describeCron(expr) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length < 5) throw new Error('至少要 5 段：分 时 日 月 周');
    const [min, hour, dom, mon, dow] = parts;
    const desc = (v, unit, names) => {
      if (v === '*') return '每' + unit;
      if (/^\*\/(\d+)$/.test(v)) return '每 ' + RegExp.$1 + unit;
      if (/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(v)) return '第 ' + v + ' ' + unit;
      return v;
    };
    const lines = [
      ['分钟', min, desc(min, '分钟')],
      ['小时', hour, desc(hour, '小时')],
      ['日', dom, dom === '*' ? '每天' : '每月第 ' + dom + ' 天'],
      ['月', mon, mon === '*' ? '每月' : mon + ' 月'],
      ['星期', dow, dow === '*' ? '每天' : '周 ' + dow]
    ];
    return lines;
  }

  function nextRuns(expr, count) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return [];
    const [m, h, dom, mon, dow] = parts;
    const ok = (v, val) => {
      if (v === '*') return true;
      return v.split(',').some(seg => {
        if (/^\*\/(\d+)$/.test(seg)) return val % parseInt(RegExp.$1, 10) === 0;
        if (/^(\d+)-(\d+)$/.test(seg)) return val >= +RegExp.$1 && val <= +RegExp.$2;
        return parseInt(seg, 10) === val;
      });
    };
    const res = [];
    let t = new Date();
    t.setSeconds(0, 0);
    t = new Date(t.getTime() + 60000);
    for (let i = 0; i < 200000 && res.length < count; i++) {
      if (ok(m, t.getMinutes()) && ok(h, t.getHours()) && ok(dom, t.getDate()) &&
          ok(mon, t.getMonth() + 1) && ok(dow, t.getDay())) {
        res.push(new Date(t));
      }
      t = new Date(t.getTime() + 60000);
    }
    return res;
  }

  TT.add([
    {
      id: 'json', cat: '数据与格式', icon: '{ }', title: 'JSON 格式化',
      desc: '美化、压缩、校验；顺手看键数、深度和字节点数。',
      kw: 'json format 美化 压缩 校验',
      ui(root) {
        const a = area('JSON', '{"a":1}', 12);
        a.ta.value = '{"name":"小网页集","tools":58,"tags":["工具","离线"],"nested":{"ok":true}}';
        const ind = selectField('缩进', [{ value: '2', label: '2 空格' }, { value: '4', label: '4 空格' }, { value: 'tab', label: 'Tab' }], '2');
        const out = outArea('结果', 12);
        const info = el('div', 'note');
        function parse() {
          return JSON.parse(a.ta.value);
        }
        function pretty() {
          const obj = parse();
          const pad = ind.sel.value === 'tab' ? '\t' : Number(ind.sel.value);
          out.ta.value = JSON.stringify(obj, null, pad);
          let keys = 0, maxDepth = 0;
          (function walk(v, d) {
            maxDepth = Math.max(maxDepth, d);
            if (Array.isArray(v)) v.forEach(x => walk(x, d + 1));
            else if (v && typeof v === 'object') Object.keys(v).forEach(k => { keys++; walk(v[k], d + 1); });
          })(obj, 1);
          info.textContent = '校验通过 · 键 ' + keys + ' 个 · 最大层级 ' + maxDepth + ' · ' + new TextEncoder().encode(JSON.stringify(obj)).length + ' 字节（压缩后）';
        }
        function minify() {
          out.ta.value = JSON.stringify(parse());
        }
        /* 按钮也要兜住解析失败：以前点「美化 / 压缩」遇到坏 JSON 会直接抛异常，页面只报错不提示 */
        function safe(fn) {
          return function () {
            try { fn(); return; } catch (e) {
              out.ta.value = '';
              info.textContent = '不是合法 JSON：' + e.message;
            }
          };
        }
        function run() {
          info.textContent = '';
          try { pretty(); } catch (e) { out.ta.value = ''; info.textContent = '不是合法 JSON：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        ind.sel.addEventListener('change', run);
        root.append(row(ind), a, btns(btn('美化', safe(pretty), 'primary'), btn('压缩', safe(minify)), copyBtn(() => out.ta.value), btn('下载 .json', () => download('data.json', out.ta.value, 'application/json'), 'ghost')), out, info);
        run();
      }
    },
    {
      id: 'json-yaml', cat: '数据与格式', icon: '⇄', title: 'JSON ↔ YAML',
      desc: '两边互相转，常见结构都认（嵌套、数组、引号、数字、布尔）。',
      kw: 'yaml json yml 转换',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2y', label: 'JSON → YAML' }, { value: 'y2j', label: 'YAML → JSON' }], 'j2y');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"小网页集\",\"tools\":53,\"tags\":[\"工具\",\"离线\"]}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2y') {
              out.ta.value = yamlDump(JSON.parse(a.ta.value)).replace(/^\n/, '');
            } else {
              out.ta.value = JSON.stringify(yamlParse(a.ta.value), null, 2);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out,
          note('YAML 解析是精简版：覆盖常见的映射、数组、注释、引号与行内数组，复杂的锚点/多文档暂不支持。'));
        run();
      }
    },
    {
      id: 'json-csv', cat: '数据与格式', icon: '▦', title: 'JSON ↔ CSV',
      desc: '对象数组与 CSV 互转，自动取键名当表头。',
      kw: 'csv json excel 表格',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2c', label: 'JSON 数组 → CSV' }, { value: 'c2j', label: 'CSV → JSON' }], 'j2c');
        const a = area('输入', '[{"a":1,"b":2}] 或 a,b\\n1,2', 12);
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2c') {
              const arr = JSON.parse(a.ta.value);
              if (!Array.isArray(arr)) throw new Error('需要是数组');
              const keys = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
              out.ta.value = csvDump([keys, ...arr.map(o => keys.map(k => o ? o[k] : ''))]);
            } else {
              const rows = csvParse(a.ta.value);
              if (!rows.length) throw new Error('没读到数据');
              const head = rows[0];
              out.ta.value = JSON.stringify(rows.slice(1).map(r => {
                const o = {};
                head.forEach((h, i) => {
                  const v = r[i];
                  o[h] = v != null && v !== '' && !isNaN(v) && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
                });
                return o;
              }), null, 2);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'json-toml', cat: '数据与格式', icon: '⚙', title: 'JSON ↔ TOML',
      desc: '配置文件的两种写法互换，简单层级够用。',
      kw: 'toml json 配置',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2t', label: 'JSON → TOML' }, { value: 't2j', label: 'TOML → JSON' }], 'j2t');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"demo\",\"port\":8080,\"server\":{\"host\":\"0.0.0.0\"}}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2t') out.ta.value = tomlDump(JSON.parse(a.ta.value));
            else out.ta.value = JSON.stringify(tomlParse(a.ta.value), null, 2);
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'xml', cat: '数据与格式', icon: '</>', title: 'XML 格式化',
      desc: '缩进美化、压缩成一行。',
      kw: 'xml format 美化',
      ui(root) {
        const a = area('XML', '<a><b>1</b></a>', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('结果', 10);
        function run() {
          /* 以前这里把异常静默吞掉：非法 XML 只是结果框空白，看不出为什么，现在把原因写出来 */
          try { out.ta.value = xmlFormat(a.ta.value); }
          catch (e) { out.ta.value = '格式化失败：' + (e.message || e); }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('美化', run, 'primary'), btn('压缩', () => {
          try { xmlFormat(a.ta.value); } catch (e) { out.ta.value = '格式化失败：' + (e.message || e); return; }
          out.ta.value = a.ta.value.replace(/>\s+</g, '><').trim();
        }), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'xml-json', cat: '数据与格式', icon: '↔', title: 'XML ↔ JSON',
      desc: '属性变 @key，文本变 #text，同名子节点自动变数组。',
      kw: 'xml json',
      ui(root) {
        const dir = selectField('方向', [{ value: 'x2j', label: 'XML → JSON' }, { value: 'j2x', label: 'JSON → XML（简单结构）' }], 'x2j');
        const a = area('输入', '', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('输出', 10);
        function run() {
          try {
            if (dir.sel.value === 'x2j') {
              const doc = new DOMParser().parseFromString(a.ta.value, 'application/xml');
              if (doc.querySelector('parsererror')) throw new Error('XML 语法有错');
              const rootEl = doc.documentElement;
              out.ta.value = JSON.stringify({ [rootEl.tagName]: xmlToJson(rootEl) }, null, 2);
            } else {
              const obj = JSON.parse(a.ta.value);
              const key = Object.keys(obj)[0];
              const walk = (name, v) => {
                if (v == null || typeof v !== 'object') return '<' + name + '>' + (v == null ? '' : v) + '</' + name + '>';
                if (Array.isArray(v)) return v.map(x => walk(name, x)).join('');
                const attrs = Object.keys(v).filter(k => k.startsWith('@')).map(k => ' ' + k.slice(1) + '="' + v[k] + '"').join('');
                const kids = Object.keys(v).filter(k => !k.startsWith('@') && k !== '#text').map(k => walk(k, v[k])).join('');
                const text = v['#text'] != null ? v['#text'] : (kids ? '' : '');
                return '<' + name + attrs + '>' + text + kids + '</' + name + '>';
              };
              out.ta.value = '<?xml version="1.0" encoding="UTF-8"?>\n' + walk(key, obj[key]);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'md-html', cat: '数据与格式', icon: 'M↓', title: 'Markdown ↔ HTML',
      desc: '标题、列表、链接、图片、粗斜体、代码块、引用，够日常写东西。',
      kw: 'markdown html md',
      ui(root) {
        const dir = selectField('方向', [{ value: 'm2h', label: 'Markdown → HTML' }, { value: 'h2m', label: 'HTML → Markdown' }], 'm2h');
        const a = area('输入', '# 标题\n\n- 一\n- 二', 12);
        a.ta.value = '# 标题\n\n- 一\n- 二\n\n**粗体** 和 [链接](https://example.com)';
        const out = outArea('输出', 12);
        function run() {
          try {
            out.ta.value = dir.sel.value === 'm2h' ? mdToHtml(a.ta.value) : htmlToMd(a.ta.value);
          } catch (e) { out.ta.value = '转换失败：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'sql', cat: '数据与格式', icon: '🗄', title: 'SQL 格式化',
      desc: '按关键字断行、关键字大写，长 SQL 一眼看清结构。',
      kw: 'sql format 美化',
      ui(root) {
        const a = area('SQL', 'select a,b from t where a=1 and b=2 order by a desc', 10);
        a.ta.value = 'select a,b from t where a=1 and b=2 order by a desc';
        const out = outArea('结果', 12);
        function run() {
          try { out.ta.value = sqlFormat(a.ta.value); } catch (e) { out.ta.value = ''; }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('格式化', run, 'primary'), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'cron', cat: '数据与格式', icon: '⏱', title: 'Cron 表达式',
      desc: '把 5 段 cron 翻译成人话，并算出接下来几次触发时间。',
      kw: 'cron 定时 表达式',
      ui(root) {
        const inp = textField('Cron', '*/5 * * * *', '*/5 * * * *');
        const out = el('div');
        function run() {
          out.textContent = '';
          try {
            const lines = describeCron(inp.input.value);
            out.append(table(['字段', '值', '含义'], lines.map(l => [l[0], l[1], l[2]]), [1, 2]));
            const next = nextRuns(inp.input.value, 5);
            if (next.length) {
              out.append(table(['接下来触发'], next.map(d => [d.toLocaleString('zh-CN')]), [0]));
            }
          } catch (e) {
            out.append(note('表达式不对：' + e.message));
          }
        }
        inp.input.addEventListener('input', run);
        root.append(inp, btns(btn('解析', run, 'primary')), out,
          note('按本机时区计算。仅支持 5 段（分 时 日 月 周），带秒的 6 段表达式请去掉第一段。'));
        run();
      }
    }
  ]);
})();

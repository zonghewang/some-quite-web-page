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

  /* ---------- 侧栏 + 路由 ---------- */
  let cats = [];

  function renderList(kw) {
    const listEl = $('#list');
    const k = (kw || '').trim().toLowerCase();
    listEl.textContent = '';
    cats.forEach(c => {
      const items = tools.filter(t => t.cat === c && (!k ||
        (t.title + ' ' + (t.desc || '') + ' ' + (t.kw || '')).toLowerCase().includes(k)));
      if (!items.length) return;
      listEl.append(el('div', 'cat', c));
      items.forEach(t => {
        const a = el('a', 'item');
        a.href = '#' + t.id;
        a.dataset.id = t.id;
        a.append(el('span', 'ico', t.icon || '·'), el('span', 'nm', t.title));
        listEl.append(a);
      });
    });
    if (!listEl.children.length) listEl.append(el('p', 'note', '没找到相关工具'));
    mark();
  }

  function mark() {
    const id = location.hash.replace('#', '');
    document.querySelectorAll('.item').forEach(a => a.classList.toggle('on', a.dataset.id === id));
  }

  /* 旧的深链一律转到合并后的工具，避免别人存的书签失效 */
  const ALIAS = { dms: 'coord' };

  function show() {
    const raw = location.hash.replace('#', '');
    const id = ALIAS[raw] || raw;
    if (ALIAS[raw]) history.replaceState(null, '', '#' + id);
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
    mark();
    document.title = t.title + ' · 小网页集工具箱';
    $('#side').classList.remove('open');
  }

  function start() {
    cats = [];
    tools.forEach(t => {
      t.cat = t.cat || '其他';
      if (!cats.includes(t.cat)) cats.push(t.cat);
    });
    renderList('');
    show();
    window.addEventListener('hashchange', show);
    $('#q').addEventListener('input', e => renderList(e.target.value));
    $('#menuBtn').addEventListener('click', () => $('#side').classList.toggle('open'));
    document.addEventListener('click', e => {
      const side = $('#side');
      if (window.innerWidth <= 860 && side.classList.contains('open') &&
          !side.contains(e.target) && e.target.id !== 'menuBtn') {
        side.classList.remove('open');
      }
    });
  }

  window.TT = { add, el, btn, flash, copyText, copyBtn, area, outArea, textField, selectField, row, btns, lab, note, table, convert, download, start, tools: () => tools };
})();

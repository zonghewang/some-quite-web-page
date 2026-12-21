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

  /* ---------- 本地记忆：上次打开的工具 + 每个工具自己的输入 ----------
     localStorage 里三把键：
       tt:last      上次看的工具 id
       tt:st:<id>   这个工具最近一次的输入快照
       tt:hs:<id>   这个工具的输入历史（最多 8 条）
     快照按「可见输入控件的 DOM 顺序」存值，控件数量变了就不还原（动态加行的工具不冒险）。
     全部只在本机，不上传。 */
  const LK = { last: 'tt:last', st: id => 'tt:st:' + id, hs: id => 'tt:hs:' + id };
  const HMAX = 8, SMAX = 200000;
  let leaveHook = null;   /* 切走当前工具前，先把它的输入落盘 */

  function lsGet(k, d) {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /** 参与记忆的控件：文件框、按钮、只读结果框都不算 */
  function ctrls(pane) {
    return [...pane.querySelectorAll('input, textarea, select')].filter(n =>
      n.type !== 'file' && n.type !== 'button' && n.type !== 'submit' &&
      !(n.tagName === 'TEXTAREA' && n.readOnly));
  }
  function snap(pane) {
    return ctrls(pane).map(n => (n.type === 'checkbox' || n.type === 'radio') ? (n.checked ? 1 : 0) : n.value);
  }
  function applySnap(pane, v) {
    const list = ctrls(pane);
    if (!v || !v.length || list.length !== v.length) return false;
    list.forEach((n, i) => {
      if (n.type === 'checkbox' || n.type === 'radio') n.checked = !!v[i];
      else n.value = v[i] == null ? '' : v[i];
    });
    /* 值塞好以后统一广播一次，让工具自己重算 */
    list.forEach(n => {
      n.dispatchEvent(new Event('input', { bubbles: true }));
      n.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return true;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function preview(v, k) {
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

  /** 给当前工具挂上「自动记住 + 历史」 */
  function memHook(id, pane, wrap) {
    const cnt = el('span', 'mem-cnt');
    const hb = btn('历史输入', () => toggleHist(), 'ghost mem-btn');
    const clr = el('button', 'mem-x', '忘掉本工具记录');
    clr.type = 'button';
    const bar = el('div', 'mem');
    bar.append(cnt, hb, clr);
    wrap.prepend(bar);   /* 放在工具最上面，不用滚到底才看得见 */

    let pop = null, t = 0, dirty = false;   /* dirty = 用户真的动过输入 */
    const touched = new Set();              /* 动过哪几个框，历史条目里就预览哪几个 */

    const countHist = () => lsGet(LK.hs(id), []).length;
    const paint = () => {
      const n = countHist();
      cnt.textContent = n ? '已记住 ' + n + ' 条输入' : '';
      cnt.hidden = !n;
      hb.hidden = !n;
    };

    const save = () => {
      const v = snap(pane);
      if (JSON.stringify(v).length > SMAX) return v;
      lsSet(LK.st(id), v);
      const hs = lsGet(LK.hs(id), []);
      if (!same(hs[0] && hs[0].v, v)) {
        hs.unshift({ t: Date.now(), v, k: [...touched].filter(i => i >= 0) });
        lsSet(LK.hs(id), hs.slice(0, HMAX));
        paint();
      }
      return v;
    };
    const saveQuiet = () => {
      const v = snap(pane);
      if (JSON.stringify(v).length <= SMAX) lsSet(LK.st(id), v);
    };
    /* 只认人手触发的事件：工具内部自己 dispatch 的 change（挂载时算一次）不算用户输入 */
    const touch = e => {
      if (!e.isTrusted || !e.target || !e.target.tagName) return false;
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return false;
      touched.add(ctrls(pane).indexOf(e.target));
      return true;
    };
    const onEdit = e => { if (!touch(e)) return; dirty = true; clearTimeout(t); t = setTimeout(saveQuiet, 400); };
    const onCommit = e => { if (!touch(e)) return; dirty = true; clearTimeout(t); save(); };

    /* 切走工具时：没动过就只存不记历史，动过才留一条 */
    leaveHook = () => {
      clearTimeout(t);
      if (!dirty) { const v = snap(pane); if (JSON.stringify(v).length <= SMAX) lsSet(LK.st(id), v); return; }
      save();
    };

    pane.addEventListener('input', onEdit);
    pane.addEventListener('change', onCommit);
    window.addEventListener('pagehide', () => { if (leaveHook) try { leaveHook(); } catch (e) {} });

    function toggleHist() {
      if (pop) { pop.remove(); pop = null; hb.classList.remove('on'); return; }
      pop = el('div', 'histpop');
      const hs = lsGet(LK.hs(id), []);
      if (!hs.length) {
        pop.append(note('还没有记录。改几个输入框，或者点一次按钮，就会存下第一条。'));
      } else {
        hs.forEach((it, i) => {
          const r = el('div', 'histrow');
          const m = el('button', 'hist-main');
          m.type = 'button';
          m.title = '恢复这一条输入';
          m.append(el('span', 'ht', ftime(it.t)), el('span', 'hp', preview(it.v, it.k)));
          m.addEventListener('click', () => {
            if (!applySnap(pane, it.v)) { flash(m, '这条记录的输入框数量对不上'); return; }
            pop.remove(); pop = null; hb.classList.remove('on');
            flash(cnt, '已恢复 ' + ftime(it.t));
            cnt.hidden = false;
          });
          const d = el('button', 'hist-del', '×');
          d.type = 'button';
          d.title = '删掉这条';
          d.addEventListener('click', () => {
            const arr = lsGet(LK.hs(id), []);
            arr.splice(i, 1);
            lsSet(LK.hs(id), arr);
            pop.remove(); pop = null; paint(); toggleHist();
          });
          r.append(m, d);
          pop.append(r);
        });
      }
      bar.append(pop);
      hb.classList.add('on');
      /* 点面板外面就关掉 */
      setTimeout(() => {
        const off = ev => {
          if (!pop || bar.contains(ev.target)) return;
          pop.remove(); pop = null; hb.classList.remove('on');
          document.removeEventListener('click', off);
        };
        document.addEventListener('click', off);
      }, 0);
    }

    clr.addEventListener('click', () => {
      lsDel(LK.st(id));
      lsDel(LK.hs(id));
      if (pop) { pop.remove(); pop = null; hb.classList.remove('on'); }
      paint();
      flash(clr, '已清掉');
    });

    /* 打开工具时先把上次的值填回去（这一步不算用户改过） */
    const st = lsGet(LK.st(id), null);
    if (st && applySnap(pane, st)) {
      dirty = false;
      cnt.hidden = false;
      flash(cnt, '已恢复上次输入');
      cnt.hidden = false;
    }
    paint();
  }

  function show() {
    if (leaveHook) { try { leaveHook(); } catch (e) {} leaveHook = null; }
    let raw = location.hash.replace('#', '');
    if (!raw) {
      /* 没带锚点：自动跳回上次用的工具 */
      const last = lsGet(LK.last, '');
      if (last && tools.some(x => x.id === last)) {
        raw = last;
        history.replaceState(null, '', '#' + raw);
      }
    }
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
    lsSet(LK.last, t.id);
    try { memHook(t.id, pane, body); } catch (e) {}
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

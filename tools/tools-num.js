/* 数值与单位 */
(function () {
  const { el, row, btns, btn, note, table, selectField, textField, area, outArea, copyBtn, flash, convert, download } = TT;

  /* 下载链接的 ?v= 取本脚本自己的 src 查询串，跟着版本号自动走，不用每轮手改这里。
     单文件离线版里这段是内联执行、拿不到 src，VQ 为空串（file:// 下本来也不需要防缓存）。 */
  const VQ = (function () {
    try {
      const src = (document.currentScript && document.currentScript.src) || '';
      const m = /[?&]v=([^&]+)/.exec(src);
      return m ? '?v=' + m[1] : '';
    } catch (e) { return ''; }
  })();

  /* ---------- 单位换算 ---------- */
  const UNITS = {
    length: { name: '长度', base: 'm', list: [
      ['m', '米', 1], ['km', '千米', 1000], ['cm', '厘米', 0.01], ['mm', '毫米', 0.001],
      ['μm', '微米', 1e-6], ['nm', '纳米', 1e-9], ['in', '英寸', 0.0254], ['ft', '英尺', 0.3048],
      ['yd', '码', 0.9144], ['mi', '英里', 1609.344], ['nmi', '海里', 1852],
      ['里', '里', 500], ['尺', '尺', 1 / 3], ['寸', '寸', 1 / 30],
      ['au', '天文单位', 1.495978707e11], ['ly', '光年', 9.4607304725808e15]
    ] },
    mass: { name: '重量', base: 'kg', list: [
      ['kg', '千克', 1], ['g', '克', 0.001], ['mg', '毫克', 1e-6], ['t', '吨', 1000],
      ['kt', '千吨', 1e6], ['万t', '万吨', 1e7],
      ['斤', '斤', 0.5], ['两', '两', 0.05], ['lb', '磅', 0.45359237], ['oz', '盎司', 0.028349523125],
      ['ct', '克拉', 0.0002], ['st', '英石', 6.35029318]
    ] },
    area: { name: '面积', base: 'm²', list: [
      ['m²', '平方米', 1], ['km²', '平方千米', 1e6], ['cm²', '平方厘米', 1e-4],
      ['ha', '公顷', 1e4], ['亩', '亩', 2000 / 3], ['ft²', '平方英尺', 0.09290304],
      ['in²', '平方英寸', 0.00064516], ['acre', '英亩', 4046.8564224]
    ] },
    volume: { name: '体积', base: 'L', list: [
      ['L', '升', 1], ['mL', '毫升', 0.001], ['m³', '立方米（方）', 1000], ['cm³', '立方厘米', 0.001],
      ['千m³', '千立方米', 1e6], ['万m³', '万立方米（万立）', 1e7],
      ['gal', '加仑(美)', 3.785411784], ['qt', '夸脱(美)', 0.946352946],
      ['pt', '品脱(美)', 0.473176473], ['floz', '液体盎司(美)', 0.0295735295625],
      ['galuk', '加仑(英)', 4.54609]
    ] },
    temp: { name: '温度', base: '°C', special: true, list: [
      ['C', '摄氏度 °C', 1], ['F', '华氏度 °F', 1], ['K', '开尔文 K', 1]
    ] },
    speed: { name: '速度', base: 'm/s', list: [
      ['m/s', '米每秒', 1], ['km/h', '千米每小时', 1 / 3.6], ['mph', '英里每小时', 0.44704],
      ['kn', '节', 0.5144444444], ['ft/s', '英尺每秒', 0.3048], ['Ma', '马赫(海平面)', 340.3]
    ] },
    data: { name: '数据', base: 'B', list: [
      ['bit', '比特 bit', 0.125], ['B', '字节 B', 1], ['KB', 'KB', 1024], ['MB', 'MB', 1024 ** 2],
      ['GB', 'GB', 1024 ** 3], ['TB', 'TB', 1024 ** 4], ['PB', 'PB', 1024 ** 5],
      ['Kb', 'Kb', 128], ['Mb', 'Mb', 128 * 1024], ['Gb', 'Gb', 128 * 1024 ** 2]
    ] },
    time: { name: '时间', base: 's', list: [
      ['s', '秒', 1], ['ms', '毫秒', 0.001], ['μs', '微秒', 1e-6], ['min', '分钟', 60],
      ['h', '小时', 3600], ['d', '天', 86400], ['wk', '周', 604800],
      ['mo', '月(平均)', 2629800], ['yr', '年(平均)', 31557600]
    ] },
    pressure: { name: '压强', base: 'Pa', list: [
      ['Pa', '帕斯卡', 1], ['kPa', '千帕', 1000], ['MPa', '兆帕', 1e6], ['bar', '巴', 1e5],
      ['atm', '标准大气压', 101325], ['mmHg', '毫米汞柱', 133.322387415], ['psi', '磅力每平方英寸', 6894.757293168]
    ] },
    energy: { name: '能量', base: 'J', list: [
      ['J', '焦耳', 1], ['kJ', '千焦', 1000], ['cal', '卡', 4.184], ['kcal', '千卡', 4184],
      ['Wh', '瓦时', 3600], ['kWh', '千瓦时', 3.6e6], ['eV', '电子伏', 1.602176634e-19], ['BTU', '英热单位', 1055.05585262]
    ] },
    power: { name: '功率', base: 'W', list: [
      ['W', '瓦', 1], ['kW', '千瓦', 1000], ['MW', '兆瓦', 1e6],
      ['hp', '马力(米制)', 735.49875], ['hpuk', '马力(英制)', 745.6998715823]
    ] },
    flowVol: { name: '流量 · 体积（天/月/年）', base: 'm³/天', timeBased: true, list: [
      ['m³/s', '立方米/秒', 86400], ['m³/min', '立方米/分', 1440], ['m³/h', '立方米/时', 24],
      ['L/s', '升/秒', 86.4], ['L/h', '升/时', 0.024],
      ['m³/d', '立方米/天（方/天）', 1], ['千m³/d', '千立方米/天（千立/天）', 1e3], ['万m³/d', '万立方米/天（万立/天）', 1e4],
      ['m³/wk', '立方米/周', 1 / 7],
      ['m³/mo', '立方米/月', pm => 1 / pm], ['千m³/mo', '千立方米/月（千立/月）', pm => 1e3 / pm],
      ['万m³/mo', '万立方米/月（万立/月）', pm => 1e4 / pm],
      ['m³/yr', '立方米/年', (pm, py) => 1 / py], ['千m³/yr', '千立方米/年（千立/年）', (pm, py) => 1e3 / py],
      ['万m³/yr', '万立方米/年（万立/年）', (pm, py) => 1e4 / py]
    ] },
    flowMass: { name: '产量 · 质量（天/月/年）', base: '吨/天', timeBased: true, list: [
      ['kg/s', '千克/秒', 86.4], ['kg/h', '千克/时', 0.024], ['t/h', '吨/时', 24],
      ['t/d', '吨/天', 1], ['千t/d', '千吨/天', 1e3], ['万t/d', '万吨/天', 1e4],
      ['t/wk', '吨/周', 1 / 7],
      ['t/mo', '吨/月', pm => 1 / pm], ['千t/mo', '千吨/月', pm => 1e3 / pm],
      ['万t/mo', '万吨/月', pm => 1e4 / pm],
      ['t/yr', '吨/年', (pm, py) => 1 / py], ['千t/yr', '千吨/年', (pm, py) => 1e3 / py],
      ['万t/yr', '万吨/年', (pm, py) => 1e4 / py]
    ] },
    angle: { name: '角度', base: '°', list: [
      ['°', '度', 1], ['rad', '弧度', 57.29577951308232], ['grad', '百分度', 0.9],
      ['turn', '圈', 360], ["'", '角分', 1 / 60], ['"', '角秒', 1 / 3600]
    ] }
  };

  function fmt(n) {
    if (!isFinite(n)) return String(n);
    if (n === 0) return '0';
    const a = Math.abs(n);
    if (a >= 1e12 || a < 1e-6) return n.toExponential(6).replace('e', 'e');
    const r = Number(n.toPrecision(10));
    return String(r);
  }

  function tempTo(v, from) {
    if (from === 'C') return v;
    if (from === 'F') return (v - 32) * 5 / 9;
    return v - 273.15;
  }
  function tempFrom(c, to) {
    if (to === 'C') return c;
    if (to === 'F') return c * 9 / 5 + 32;
    return c + 273.15;
  }

  function unitConvertUI(root) {
    const cats = Object.keys(UNITS).map(k => ({ value: k, label: UNITS[k].name + '（' + UNITS[k].base + '）' }));
    const catSel = selectField('换算类别', cats, 'length');
    const valIn = textField('数值', '1', '1', 'number');
    const fromSel = selectField('从', [], 'm');
    const toSel = selectField('到（可留空只看全部）', [], '');
    const pmIn = textField('每月按几天', '30', '30', 'number');
    const pyIn = textField('每年按几天', '365', '365', 'number');
    const timeRow = row(pmIn, pyIn);
    timeRow.style.display = 'none';

    const result = el('div');
    let lastUnit = 'm';

    function daysPerMonth() {
      const n = parseFloat(pmIn.input.value);
      return isFinite(n) && n > 0 ? n : 30;
    }
    function daysPerYear() {
      const n = parseFloat(pyIn.input.value);
      return isFinite(n) && n > 0 ? n : 365;
    }
    function labelOf(u, code) {
      const item = u.list.find(x => x[0] === code);
      return item ? item[1] : code;
    }
    /* 单位系数：普通单位是数字；按天/月/年的单位是函数，吃「每月/每年天数」两个参数 */
    function fac(u, code) {
      const item = u.list.find(x => x[0] === code) || u.list[0];
      return typeof item[2] === 'function' ? item[2](daysPerMonth(), daysPerYear()) : item[2];
    }

    function fillUnits() {
      const u = UNITS[catSel.sel.value];
      const opts = u.list.map(x => ({ value: x[0], label: x[1] + ' · ' + x[0] }));
      fromSel.sel.textContent = '';
      toSel.sel.textContent = '';
      opts.forEach(o => {
        const a = el('option', null, o.label); a.value = o.value;
        fromSel.sel.append(a);
        const b = el('option', null, o.label); b.value = o.value;
        toSel.sel.append(b);
      });
      const all = el('option', null, '（全部单位）'); all.value = '';
      toSel.sel.prepend(all);
      toSel.sel.value = '';
      if (u.list.some(x => x[0] === lastUnit)) fromSel.sel.value = lastUnit;
      timeRow.style.display = u.timeBased ? '' : 'none';
    }

    function run() {
      const u = UNITS[catSel.sel.value];
      const v = parseFloat(valIn.input.value);
      const from = fromSel.sel.value;
      const to = toSel.sel.value;
      lastUnit = from;
      result.textContent = '';
      if (!isFinite(v)) { result.append(note('填个数字试试')); return; }

      if (u.special) {
        const c = tempTo(v, from);
        if (to) {
          const outV = tempFrom(c, to);
          const box = el('div', 'field');
          box.append(el('label', 'lab', from + ' → ' + to), el('div', 'big', fmt(outV)),
            el('span', 'pill', v + ' °' + from + ' = ' + fmt(outV) + ' °' + to));
          result.append(box, btns(copyBtn(() => fmt(outV))));
          return;
        }
        const rows = u.list.map(x => [x[1], fmt(tempFrom(c, x[0]))]);
        result.append(table(['单位', '数值'], rows, [1]));
        return;
      }

      const baseVal = v * fac(u, from);
      if (to) {
        const out = baseVal / fac(u, to);
        const big = el('div', 'big', fmt(out));
        const box = el('div', 'field');
        box.append(el('label', 'lab', labelOf(u, from) + ' → ' + labelOf(u, to)), big,
          el('span', 'pill', labelOf(u, from) + ' ' + v + ' = ' + labelOf(u, to) + ' ' + fmt(out)));
        result.append(box, btns(copyBtn(() => fmt(out))));
        if (u.timeBased) result.append(timeNote());
        return;
      }
      const rows = u.list.map(x => [x[1], fmt(baseVal / fac(u, x[0]))]);
      const tsv = () => rows.map(r => r[0] + '\t' + r[1]).join('\n');
      result.append(table(['单位', '数值'], rows, [1]), btns(copyBtn(tsv)),
        note(u.timeBased ? timeNoteText() : '以 ' + labelOf(u, from) + ' 为基准换算；温度按各自公式换算。'));
    }

    function timeNoteText() {
      return '按「1 月 = ' + daysPerMonth() + ' 天、1 年 = ' + daysPerYear() + ' 天」折算，口径可改；' +
        '「天」指每日，「月/年」指月总量、年总量。体积流量与质量产量是两套口径，1 吨水按 1 立方米近似时请自行换算。';
    }
    function timeNote() {
      return note(timeNoteText());
    }

    catSel.sel.addEventListener('change', () => { fillUnits(); run(); });
    fromSel.sel.addEventListener('change', run);
    toSel.sel.addEventListener('change', run);
    valIn.input.addEventListener('input', run);
    [pmIn.input, pyIn.input].forEach(i => i.addEventListener('input', run));

    fillUnits();
    root.append(row(catSel, valIn), row(fromSel, toSel), timeRow, btns(btn('换算', run, 'primary')), result);
    run();
  }

  /* ---------- 比例缩放 ---------- */
  function scaleUI(root) {
    const mode = selectField('比例怎么写', [
      { value: 'n', label: '比例 1 : N（图纸/模型常用）' },
      { value: 'k', label: '倍数 k（1.5 放大到 1.5 倍，0.4 缩到 40%）' },
      { value: 'pct', label: '百分比（130 表示放大到 130%）' }
    ], 'n');
    const ratioIn = textField('比例数值', '100', '100', 'number');
    const dim = selectField('算哪个维度', [
      { value: '1', label: '长度（一次方）' },
      { value: '2', label: '面积（平方）' },
      { value: '3', label: '体积（立方）' },
      { value: 't', label: '时间（一次方）' },
      { value: 'm', label: '质量（随体积立方）' }
    ], '1');
    const valIn = textField('原始数值', '100', '100', 'number');
    const out = el('div');

    /* 时间、质量给个默认换算辅助：放大后时长 = 原时长 × k，质量 = 原质量 × k³ */
    const POWER = { '1': 1, '2': 2, '3': 3, t: 1, m: 3 };

    function factor() {
      const n = parseFloat(ratioIn.input.value);
      if (!isFinite(n) || n <= 0) return NaN;
      if (mode.sel.value === 'n') return 1 / n;
      if (mode.sel.value === 'pct') return n / 100;
      return n;
    }
    function ratioText(k) {
      const n = 1 / k;
      return '1 : ' + fmt(n);
    }

    function run() {
      out.textContent = '';
      const k = factor();
      const p = POWER[dim.sel.value] || 1;
      const v = parseFloat(valIn.input.value);
      if (!isFinite(k)) { out.append(note('比例要写一个大于 0 的数')); return; }
      if (!isFinite(v)) { out.append(note('原始数值填个数字')); return; }

      const mult = Math.pow(k, p);
      const res = v * mult;
      const box = el('div', 'field');
      box.append(
        el('label', 'lab', (dim.sel.selectedOptions[0].textContent || '结果') + '：' + fmt(v) + ' × ' + fmt(k) + (p === 1 ? '' : '^' + p)),
        el('div', 'big', fmt(res)),
        el('span', 'pill', '缩放系数 ' + fmt(mult) + ' · ' + ratioText(k) + ' · ' + fmt(k * 100) + '%')
      );
      out.append(box, btns(copyBtn(() => fmt(res))));

      const rows = [
        ['长度', fmt(v * k), '× k'],
        ['面积', fmt(v * Math.pow(k, 2)), '× k²'],
        ['体积', fmt(v * Math.pow(k, 3)), '× k³'],
        ['时间', fmt(v * k), '× k'],
        ['质量（同材质）', fmt(v * Math.pow(k, 3)), '× k³']
      ];
      const times = f => (f >= 1 ? fmt(f) + ' 倍' : '1/' + fmt(1 / f));
      const shape = k >= 1 ? '放大 ' + fmt(k) + ' 倍的模型' : '1:' + fmt(1 / k) + ' 的模型';
      out.append(table(['维度', '结果（按原值 ' + fmt(v) + ' 算）', '系数'], rows, [1, 2]),
        note('面积跟平方、体积跟立方：' + shape + '，长度是原图的 ' + times(k) +
          '，面积是 ' + times(k * k) + '，体积（和同材质质量）是 ' + times(k * k * k) + '。'));

      // 反推
      revRender(k, v);
    }

    /* ---------- 反推比例 ---------- */
    const revA = textField('原值', '', '100', 'number');
    const revB = textField('缩放后的值', '', '50', 'number');
    const revDim = selectField('维度', [
      { value: '1', label: '长度 / 时间' }, { value: '2', label: '面积' }, { value: '3', label: '体积 / 质量' }
    ], '1');
    const revOut = el('div');
    let revK = NaN, revV = NaN;

    function revRun() {
      revOut.textContent = '';
      const a = parseFloat(revA.input.value);
      const b = parseFloat(revB.input.value);
      const p = Number(revDim.sel.value) || 1;
      if (!isFinite(a) || !isFinite(b) || a === 0) { revOut.append(note('原值和缩放后的值都填上')); return; }
      if (a * b < 0) { revOut.append(note('正负号不一致，算出来的比例没有意义')); return; }
      const k = Math.pow(Math.abs(b / a), 1 / p);
      revK = b / a < 0 ? -k : k;
      revV = a;
      revOut.append(table(['反推结果', '值'], [
        ['缩放系数（该维度）', fmt(b / a)],
        ['实际线性比例 k', fmt(revK)],
        ['比例写法', '1 : ' + fmt(1 / revK)],
        ['百分比', fmt(revK * 100) + '%'],
        ['另一个值 ÷ 原值', fmt(b / a)]
      ], [0, 1]),
        note('反推时先开 ' + p + ' 次方，所以面积缩小到 1/4 对应线性 1:2、体积缩小到 1/8 对应线性 1:2。'));
    }

    function revRender() { revRun(); }

    function setPreset(n) {
      mode.sel.value = 'n';
      ratioIn.input.value = String(n);
      run();
    }

    [ratioIn.input, valIn.input].forEach(i => i.addEventListener('input', run));
    mode.sel.addEventListener('change', run);
    dim.sel.addEventListener('change', run);
    [revA.input, revB.input].forEach(i => i.addEventListener('input', revRun));
    revDim.sel.addEventListener('change', revRun);

    root.append(
      row(mode, ratioIn),
      row(dim, valIn),
      btns(btn('换算', run, 'primary'), btn('1:2', () => setPreset(2), 'ghost'), btn('1:5', () => setPreset(5), 'ghost'),
        btn('1:10', () => setPreset(10), 'ghost'), btn('1:100', () => setPreset(100), 'ghost'), btn('1:1000', () => setPreset(1000), 'ghost')),
      out,
      el('div', 'sep'), TT.lab('反着来：知道原值和缩放后的值，求比例'),
      row(revA, revB, revDim), btns(btn('反推', revRun, 'primary')), revOut,
      note('只做线性（等比）缩放：长度和时间随 k 走，面积随 k²、体积和同材质质量随 k³。'
        + '所以 1:100 的模型，面积是 1/10000、体积是 1/1000000；反过来说，体积缩到 1/8 就是线性 1:2。')
    );
    run();
    revRun();
  }

  /* ---------- 缩放比例反算 ---------- */
  /* 给原值和结果值，算缩放/扩大多少倍、百分之多少，并按维度折算线性比例 */
  function ratioUI(root) {
    const a = textField('原值（改动前）', '比如 100', '100', 'number');
    const b = textField('结果值（改动后）', '比如 20', '20', 'number');
    const dimSel = selectField('这个数是什么量', [
      { value: '1', label: '长度 / 时间 / 质量（一次方）' },
      { value: '2', label: '面积（二次方）' },
      { value: '3', label: '体积（三次方）' },
      { value: '0', label: '只当纯数字，不问维度' }
    ], '1');
    const out = el('div');

    function ratioText(k) {
      if (!isFinite(k) || k === 0) return '0';
      return k === 1 ? '1 : 1' : (k < 1 ? '1 : ' + fmt(1 / k) : fmt(k) + ' : 1');
    }

    function run() {
      const x = parseFloat(a.input.value), y = parseFloat(b.input.value);
      const p = parseInt(dimSel.sel.value, 10);
      out.textContent = '';
      if (!isFinite(x) || !isFinite(y)) { out.append(note('两个数都填上试试')); return; }
      if (x === 0) { out.append(note('原值不能是 0，不然算不出比例')); return; }

      const k = y / x;
      const pct = k * 100;
      const diff = y - x;
      const dir = k >= 1 ? '放大' : '缩小';
      const rows = [
        ['倍数（结果 ÷ 原值）', '×' + fmt(k)],
        ['百分比（结果是原值的几成）', fmt(pct) + ' %'],
        ['变化幅度', dir + ' ' + fmt(Math.abs(1 - k) * 100) + ' %'],
        ['变化量', (diff >= 0 ? '+' : '') + fmt(diff)],
        ['比例写法', ratioText(k)]
      ];
      if (p > 0 && k > 0) {
        const lin = Math.pow(k, 1 / p);
        rows.push(['折算成线性（' + (p === 1 ? '同维度' : p === 2 ? '边长/直径' : '棱长/直径') + '）', '×' + fmt(lin)]);
        rows.push(['线性比例', ratioText(lin)]);
        rows.push(['线性百分比', fmt(lin * 100) + ' %']);
      }

      const box = el('div', 'field');
      box.append(el('label', 'lab', '结果 ÷ 原值'),
        el('div', 'big', fmt(pct) + ' %'),
        el('span', 'pill', fmt(x) + ' → ' + fmt(y) + '　' + dir + ' ' + fmt(Math.abs(1 - k) * 100) + ' %'));

      const tail = [];
      if (p > 0 && k > 0) {
        const lin = Math.pow(k, 1 / p);
        tail.push((p === 1
          ? '这是一次方的量，百分比本身就是线性的：' + fmt(pct) + ' %（' + ratioText(k) + '）。'
          : '这是 ' + p + ' 次方的量，所以线性尺寸只变了 ×' + fmt(lin) + '（' + fmt(lin * 100) + ' %，' + ratioText(lin) + '）。'));
        if (p === 2) tail.push('反过来看：线性缩小到 1/2，面积就是 25%；面积剩 1/4，线性正好 1:2。');
        if (p === 3) tail.push('反过来看：线性缩小到 1/2，体积就是 12.5%；体积剩 1/8，线性正好 1:2。');
      }
      tail.push('判断口径先看手头这两个数是怎么量出来的：量一条边长就用「长度」，量平方数就用「面积」，量立方数就用「体积」。');

      out.append(box, el('div', 'sep'), table(['看什么', '结果'], rows, [1]),
        note(tail.join('')));
    }

    [a.input, b.input].forEach(i => i.addEventListener('input', run));
    dimSel.sel.addEventListener('change', run);
    root.append(row(a, b, dimSel), btns(btn('算比例', run, 'primary'),
      btn('100 → 20', () => { a.input.value = '100'; b.input.value = '20'; run(); }, 'ghost'),
      btn('100 → 250', () => { a.input.value = '100'; b.input.value = '250'; run(); }, 'ghost'),
      btn('100 → 50', () => { a.input.value = '100'; b.input.value = '50'; run(); }, 'ghost')),
      out,
      note('想知道「缩到 1:N 之后尺寸变多少」，用旁边的「比例缩放」；这个工具是反过来的：已经知道改动前后的两个数，倒推比例和百分比。'));
    run();
  }

  /* ---------- 坐标系互转（54 / 80 / 84 / 2000） ---------- */
  /* 椭球：a 长半轴，f 扁率倒数 */
  const ELL = {
    wgs84:    { name: 'WGS84（GPS）', a: 6378137, rf: 298.257223563 },
    cgcs2000: { name: 'CGCS2000（2000 国家坐标系）', a: 6378137, rf: 298.257222101 },
    xian80:   { name: '西安 80', a: 6378140, rf: 298.257 },
    bj54:     { name: '北京 54', a: 6378245, rf: 298.3 }
  };

  /* 火星（GCJ-02）与百度（BD-09）：国家规定的偏移算法，只在 WGS84 上定义 */
  const GCJ = (function () {
    const PI = Math.PI, A = 6378245.0, EE = 0.00669342162296594323;
    function outOfChina(lat, lon) {
      return !(lon > 73.66 && lon < 135.05 && lat > 3.86 && lat < 53.55);
    }
    function tLat(x, y) {
      let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
      r += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
      r += (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3;
      r += (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
      return r;
    }
    function tLon(x, y) {
      let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
      r += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
      r += (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3;
      r += (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
      return r;
    }
    function wgs2gcj(lat, lon) {
      if (outOfChina(lat, lon)) return { lat, lon };
      let dLat = tLat(lon - 105, lat - 35), dLon = tLon(lon - 105, lat - 35);
      const rad = lat / 180 * PI;
      let magic = Math.sin(rad);
      magic = 1 - EE * magic * magic;
      const sq = Math.sqrt(magic);
      dLat = (dLat * 180) / ((A * (1 - EE)) / (magic * sq) * PI);
      dLon = (dLon * 180) / (A / sq * Math.cos(rad) * PI);
      return { lat: lat + dLat, lon: lon + dLon };
    }
    /* 反算迭代逼近，收敛到 1e-10 度以内 */
    function gcj2wgs(lat, lon) {
      if (outOfChina(lat, lon)) return { lat, lon };
      let wLat = lat, wLon = lon;
      for (let i = 0; i < 20; i++) {
        const g = wgs2gcj(wLat, wLon);
        const dLat = g.lat - lat, dLon = g.lon - lon;
        wLat -= dLat; wLon -= dLon;
        if (Math.abs(dLat) < 1e-11 && Math.abs(dLon) < 1e-11) break;
      }
      return { lat: wLat, lon: wLon };
    }
    return { wgs2gcj, gcj2wgs, tLat, tLon, outOfChina };
  })();

  const XPI = Math.PI * 3000 / 180;
  function gcj2bd(lat, lon) {
    const z = Math.sqrt(lon * lon + lat * lat) + 0.00002 * Math.sin(lat * XPI);
    const t = Math.atan2(lat, lon) + 0.000003 * Math.cos(lon * XPI);
    return { lat: z * Math.sin(t) + 0.006, lon: z * Math.cos(t) + 0.0065 };
  }
  function bd2gcj(lat, lon) {
    const x = lon - 0.0065, y = lat - 0.006;
    const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * XPI);
    const t = Math.atan2(y, x) - 0.000003 * Math.cos(x * XPI);
    return { lat: z * Math.sin(t), lon: z * Math.cos(t) };
  }

  /* 可选坐标系：四个椭球系 + 两个加偏系 */
  const SYS = {
    wgs84:    { label: 'WGS84（GPS）', kind: 'ell' },
    cgcs2000: { label: 'CGCS2000（2000 国家坐标系）', kind: 'ell' },
    xian80:   { label: '西安 80', kind: 'ell' },
    bj54:     { label: '北京 54', kind: 'ell' },
    gcj02:    { label: 'GCJ-02 火星（高德 / 腾讯 / 谷歌中国）', kind: 'gcj' },
    bd09:     { label: 'BD-09 百度', kind: 'bd' }
  };

  function ellObj(key) {
    const e = ELL[key];
    return { a: e.a, f: 1 / e.rf, name: e.name };
  }

  /* 高斯-克吕格（横轴墨卡托 k=1），Krüger n 级数，精度毫米级 */
  function tmParams(e) {
    const n = e.f / (2 - e.f), n2 = n * n, n3 = n2 * n;
    const A = e.a / (1 + n) * (1 + n2 / 4 + n2 * n2 / 64 + n2 * n2 * n2 / 256);
    const al = [n / 2 - 2 * n2 / 3 + 5 * n3 / 16, 13 * n2 / 48 - 3 * n3 / 5, 61 * n3 / 240];
    const be = [n / 2 - 2 * n2 / 3 + 37 * n3 / 96, n2 / 48 + n3 / 15, 17 * n3 / 480];
    const de = [2 * n - 2 * n2 / 3 - 2 * n3, 7 * n2 / 3 - 8 * n3 / 5, 56 * n3 / 15];
    return { n, A, al, be, de };
  }

  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /** 经纬度（度）→ 高斯平面：返回 {x: 北, y: 东+500000} */
  function tmForward(lat, lon, e, L0, k0) {
    const { n, A, al } = tmParams(e);
    k0 = k0 || 1;
    const phi = lat * D2R, dl = (lon - L0) * D2R;
    const s = Math.sin(phi), sq = Math.sqrt(n);
    const t = Math.sinh(Math.atanh(s) - 2 * sq / (1 + n) * Math.atanh(2 * sq / (1 + n) * s));
    const xi = Math.atan2(t, Math.cos(dl));
    const eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
    let xi2 = xi, eta2 = eta;
    for (let j = 1; j <= 3; j++) {
      xi2 += al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
      eta2 += al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    }
    return { x: k0 * A * xi2, y: k0 * A * eta2 + 500000 };
  }

  /** 高斯平面 → 经纬度（度） */
  function tmInverse(x, y, e, L0, k0) {
    const { A, be, de } = tmParams(e);
    k0 = k0 || 1;
    const xi = x / (k0 * A), eta = (y - 500000) / (k0 * A);
    let xi2 = xi, eta2 = eta;
    for (let j = 1; j <= 3; j++) {
      xi2 -= be[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
      eta2 -= be[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    }
    const chi = Math.asin(Math.sin(xi2) / Math.cosh(eta2));
    let phi = chi;
    for (let j = 1; j <= 3; j++) phi += de[j - 1] * Math.sin(2 * j * chi);
    const lat = phi * R2D;
    const lon = L0 + Math.atan2(Math.sinh(eta2), Math.cos(xi2)) * R2D;
    return { lat, lon };
  }

  /** 大地坐标 → 空间直角坐标 */
  function geoToEcef(lat, lon, h, e) {
    const phi = lat * D2R, lam = lon * D2R;
    const es = e.f * (2 - e.f);
    const N = e.a / Math.sqrt(1 - es * Math.sin(phi) * Math.sin(phi));
    return {
      X: (N + h) * Math.cos(phi) * Math.cos(lam),
      Y: (N + h) * Math.cos(phi) * Math.sin(lam),
      Z: (N * (1 - es) + h) * Math.sin(phi)
    };
  }

  /** 空间直角坐标 → 大地坐标 */
  function ecefToGeo(X, Y, Z, e) {
    const a = e.a, es = e.f * (2 - e.f);
    const lon = Math.atan2(Y, X);
    const p = Math.sqrt(X * X + Y * Y);
    let lat = Math.atan2(Z, p * (1 - es)), h = 0;
    for (let i = 0; i < 12; i++) {
      const s = Math.sin(lat);
      const N = a / Math.sqrt(1 - es * s * s);
      h = p / Math.cos(lat) - N;
      const next = Math.atan2(Z, p * (1 - es * N / (N + h)));
      if (Math.abs(next - lat) < 1e-13) { lat = next; break; }
      lat = next;
    }
    const s2 = Math.sin(lat);
    const N2 = a / Math.sqrt(1 - es * s2 * s2);
    h = p / Math.cos(lat) - N2;
    return { lat: lat * R2D, lon: lon * R2D, h };
  }

  /** 七参数（位置矢量法，EPSG 9606）：旋转给角秒、尺度给 ppm */
  function helmert(p, e1, e2, prm, rev) {
    const { X, Y, Z } = geoToEcef(p.lat, p.lon, p.h || 0, e1);
    const k = 1 + (rev ? -prm.k : prm.k) * 1e-6;
    const sec = D2R / 3600;
    const rx = (rev ? -prm.rx : prm.rx) * sec;
    const ry = (rev ? -prm.ry : prm.ry) * sec;
    const rz = (rev ? -prm.rz : prm.rz) * sec;
    const sgn = rev ? -1 : 1;
    const X2 = prm.dx * sgn + k * (X - rz * Y + ry * Z);
    const Y2 = prm.dy * sgn + k * (rz * X + Y - rx * Z);
    const Z2 = prm.dz * sgn + k * (-ry * X + rx * Y + Z);
    return ecefToGeo(X2, Y2, Z2, e2);
  }

  function fmtAngle(v) {
    return v.toFixed(9).replace(/0+$/, '').replace(/\.$/, '');
  }
  /** 宽松解析：十进制度、度分秒（116°23′27.6″ / 116 23 27.6 / 116:23:27.6）、带半球字母都认 */
  function parseAngleToDeg(str) {
    const t = String(str).trim();
    if (!t) return NaN;
    let sign = 1;
    const h = t.match(/[NSEWnsew南北东西]/);
    if (h && /[SWsw西南]/.test(h[0])) sign = -1;
    const dmsy = /[°′″'"度分秒]/.test(t) || /[:：]/.test(t) || /^\s*-?\d+(\.\d+)?\s+\d/.test(t);
    if (dmsy) {
      const body = t.replace(/[NSEWnsew南北东西]/g, '')
        .replace(/[°度]/g, ' ').replace(/[′'分]/g, ' ').replace(/[″"秒]/g, ' ')
        .replace(/[:：]/g, ' ').trim();
      const p = body.split(/\s+/).filter(Boolean).map(Number);
      if (!p.length || p.some(n => !isFinite(n))) return NaN;
      const v = Math.abs(p[0] || 0) + (p[1] || 0) / 60 + (p[2] || 0) / 3600;
      return sign * ((p[0] || 0) < 0 ? -v : v);
    }
    const v = parseFloat(t);
    if (!isFinite(v)) return NaN;
    return h ? sign * Math.abs(v) : v;
  }

  /** 度分：116°23.4600′ */
  function toDM(v) {
    const sg = v < 0 ? '-' : '';
    const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60;
    return sg + d + '°' + m.toFixed(4) + '′';
  }

  function toDMS(v) {
    const sign = v < 0 ? '-' : '';
    let a = Math.abs(v);
    let d = Math.floor(a);
    let m = Math.floor((a - d) * 60);
    let s = ((a - d) * 60 - m) * 60;
    if (s >= 59.99995) { s = 0; m += 1; }
    if (m >= 60) { m = 0; d += 1; }
    return sign + d + '°' + String(m).padStart(2, '0') + '′' + s.toFixed(3).padStart(6, '0') + '″';
  }

  function zoneOf(lon, kind) {
    return kind === '6' ? Math.floor(lon / 6) + 1 : Math.round(lon / 3);
  }
  function cmOf(zone, kind) {
    return kind === '6' ? zone * 6 - 3 : zone * 3;
  }

  /* ---- 读取 Shapefile / DBF / ZIP（给「导入 SHP」用） ---- */
  function readSHP(buf, names) {
    if (buf && !(buf instanceof ArrayBuffer)) buf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const dv = new DataView(buf);
    const fileWords = dv.getInt32(24, false);
    const end = Math.min(buf.byteLength, fileWords * 2);
    const kindOf = st => ([1, 11, 21].includes(st) ? 'point'
      : [8, 18, 28].includes(st) ? 'point'
        : [3, 13, 23].includes(st) ? 'line'
          : [5, 15, 25].includes(st) ? 'polygon' : null);
    let kind = kindOf(dv.getInt32(32, true)) || 'point';
    let off = 100, rec = 0;
    const pts = [];
    const groups = [];   /* 每条记录（要素）一组：{ name, kind, rings: [[[x,y],…],…] }，给坐标串转换按区域回填用 */
    const at = (i, dim) => dv.getFloat64(i * 16 + dim * 8, true);
    while (off + 8 <= end) {
      const clen = dv.getInt32(off + 4, false) * 2;
      const c = off + 8;
      const st = dv.getInt32(c, true);
      const nm = () => (names[rec] || ('R' + (rec + 1)));
      const k = kindOf(st);
      if (st === 0) { /* 空记录 */ }
      else if (!k) throw new Error('这个 shp 的几何类型（' + st + '）暂不支持，目前支持点、线、面');
      else if (k === 'point' && [1, 11, 21].includes(st)) {
        const px0 = dv.getFloat64(c + 4, true), py0 = dv.getFloat64(c + 12, true);
        pts.push({ name: nm(), x: px0, y: py0 });
        groups.push({ name: nm(), kind: 'point', rings: [[[px0, py0]]] });
      } else if ([8, 18, 28].includes(st)) {
        /* 多点：只有 numPoints，没有 parts */
        const np = dv.getInt32(c + 36, true);
        const p0 = c + 40;
        const rings = [];
        for (let i = 0; i < np; i++) {
          const qx = dv.getFloat64(p0 + i * 16, true), qy = dv.getFloat64(p0 + i * 16 + 8, true);
          pts.push({ name: nm() + '_' + (i + 1), x: qx, y: qy });
          rings.push([[qx, qy]]);
        }
        groups.push({ name: nm(), kind: 'point', rings });
      } else {
        /* 线 / 面：可能有多个 part，逐个 part 取顶点 */
        const numParts = dv.getInt32(c + 36, true), numPoints = dv.getInt32(c + 40, true);
        if (numParts < 0 || numPoints < 0 || numParts > 100000 || numPoints > 5e6) {
          throw new Error('这个 shp 的记录结构读不出来（parts/points 数值异常）');
        }
        const partsAt = c + 44, ptsAt = c + 44 + numParts * 4;
        const px = i => dv.getFloat64(ptsAt + i * 16, true);
        const py = i => dv.getFloat64(ptsAt + i * 16 + 8, true);
        const rings = [];
        for (let pi = 0; pi < numParts; pi++) {
          const s0 = dv.getInt32(partsAt + pi * 4, true);
          const s1 = pi + 1 < numParts ? dv.getInt32(partsAt + (pi + 1) * 4, true) : numPoints;
          const ring = [];
          for (let i = Math.max(0, s0); i < Math.min(numPoints, s1); i++) ring.push([px(i), py(i)]);
          /* 线 / 面：去掉首尾重复的闭合点，避免下次导出再补一个（线和面统一处理） */
          if ((k === 'polygon' || k === 'line') && ring.length > 2) {
            const a = ring[0], b = ring[ring.length - 1];
            if (Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9) ring.pop();
          }
          ring.forEach((q, i) => {
            pts.push({ name: nm() + (numParts > 1 ? '_' + (pi + 1) : '') + '_' + (i + 1), x: q[0], y: q[1] });
          });
          rings.push(ring);
        }
        groups.push({ name: nm(), kind: k, rings });
      }
      rec++;
      off = c + clen;
    }
    return { type: kind, pts, groups };
  }

  function readDBF(buf) {
    if (buf && !(buf instanceof ArrayBuffer)) buf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    const n = dv.getUint32(4, true), headLen = dv.getUint16(8, true), recLen = dv.getUint16(10, true);
    const fields = [];
    for (let o = 32; o < headLen - 1; o += 32) {
      let name = '';
      for (let i = 0; i < 11; i++) {
        const c = u8[o + i];
        if (!c) break;
        name += String.fromCharCode(c);
      }
      fields.push({ name: name.trim() || 'NAME', len: u8[o + 16] || 1 });
    }
    const dec = new TextDecoder('utf-8');
    const rows = [];
    for (let i = 0; i < n; i++) {
      const base = headLen + i * recLen;
      let p = base + 1;
      const rec = {};
      fields.forEach(f => {
        rec[f.name] = dec.decode(new Uint8Array(buf, p, f.len)).replace(/[\u0000\s]+$/g, '');
        p += f.len;
      });
      rows.push(rec);
    }
    return { fields, rows };
  }

  async function readZIP(buf) {
    const dv = new DataView(buf);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= 0 && i > buf.byteLength - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('这不是 zip（找不到目录结尾）');
    const count = dv.getUint16(eocd + 10, true), cdOff = dv.getUint32(eocd + 16, true);
    let p = cdOff;
    const map = {};
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nlen)).toLowerCase();
      const lnlen = dv.getUint16(lho + 26, true), lelen = dv.getUint16(lho + 28, true);
      const start = lho + 30 + lnlen + lelen;
      map[name] = { method, raw: new Uint8Array(buf, start, csize) };
      p += 46 + nlen + elen + clen;
    }
    for (const k of Object.keys(map)) {
      const e = map[k];
      if (e.method === 8) {
        const st = new Blob([e.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        e.data = new Uint8Array(await new Response(st).arrayBuffer());
      } else if (e.method === 0) e.data = e.raw;
      else throw new Error('zip 里 ' + k + ' 的压缩方式（' + e.method + '）不支持，请用普通 zip');
      e.text = () => new TextDecoder('utf-8').decode(e.data);
    }
    return map;
  }

  /* 从 prj 里猜：是不是地理坐标、中央子午线多少 */
  function guessFromPRJ(txt) {
    if (!txt) return { geo: null, cm: null };
    const geo = /GEOGCS/i.test(txt) && !/PROJCS|PROJECTION/i.test(txt);
    const m = txt.match(/Central_Meridian"?\s*,\s*(-?[\d.]+)/i) || txt.match(/longitude_of_center"?\s*,\s*(-?[\d.]+)/i);
    return { geo, cm: m ? parseFloat(m[1]) : null };
  }

  /* ---- 极简 ZIP（仅存储不压缩）+ Shapefile 写出，给「导出 SHP」用 ---- */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true);
      lh.set(name, 30);
      parts.push(lh, data);
      const ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    const cdSize = central.reduce((a, c) => a + c.length, 0);
    const eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    return new Blob([...parts, ...central, eocd], { type: 'application/zip' });
  }

  /* Shapefile 点图层：返回 {shp, shx, dbf} */
  function buildShape(pts, kind) {
    kind = kind || 'point';
    const base = pts.map(p => ({ name: p.name, x: p.x, y: p.y }));
    if (!base.length) throw new Error('没有点可写');
    if (kind !== 'point') {
      const uniq = [];
      base.forEach(q => {
        if (!uniq.some(u => Math.abs(u.x - q.x) < 1e-9 && Math.abs(u.y - q.y) < 1e-9)) uniq.push(q);
      });
      if (kind === 'line' && uniq.length < 2) throw new Error('线至少要 2 个不重合的点');
      if (kind === 'polygon' && uniq.length < 3) throw new Error('面至少要 3 个不重合的点（首尾点不用重复写）');
      /* 首尾闭合：最后一个点不等于第一个就补一个 */
      const f = base[0], l = base[base.length - 1];
      if (Math.abs(f.x - l.x) > 1e-9 || Math.abs(f.y - l.y) > 1e-9) base.push({ name: f.name, x: f.x, y: f.y });
      if (kind === 'polygon') {
        /* 外环按 Shapefile 规范应为顺时针：X=东 Y=北 时逆时针面积为正，反一下 */
        let area = 0;
        for (let i = 0; i < base.length - 1; i++) area += base[i].x * base[i + 1].y - base[i + 1].x * base[i].y;
        if (area > 0) base.reverse();
      }
    }
    const shapeType = kind === 'point' ? 1 : kind === 'line' ? 3 : 5;
    const n = base.length;
    const bbox = {
      xmin: Math.min(...base.map(p => p.x)), xmax: Math.max(...base.map(p => p.x)),
      ymin: Math.min(...base.map(p => p.y)), ymax: Math.max(...base.map(p => p.y))
    };
    const recBytes = kind === 'point' ? 20 : 48 + 16 * n;  /* 1 个 part */
    const recCountAll = kind === 'point' ? n : 1;
    const shpLen = 100 + recCountAll * (8 + recBytes), shxLen = 100 + recCountAll * 8;
    const shp = new Uint8Array(shpLen), shx = new Uint8Array(shxLen);
    const sd = new DataView(shp.buffer), xd = new DataView(shx.buffer);
    [sd, xd].forEach(dv => {
      dv.setInt32(0, 9994, false);
      dv.setInt32(28, 1000, true);
      dv.setInt32(32, shapeType, true);
      dv.setFloat64(36, bbox.xmin, true); dv.setFloat64(44, bbox.ymin, true);
      dv.setFloat64(52, bbox.xmax, true); dv.setFloat64(60, bbox.ymax, true);
      dv.setFloat64(68, 0, true); dv.setFloat64(76, 0, true);
      dv.setFloat64(84, 0, true); dv.setFloat64(92, 0, true);
    });
    sd.setInt32(24, shpLen / 2, false);
    xd.setInt32(24, shxLen / 2, false);
    const recCount = kind === 'point' ? n : 1;   /* 点一行一个；线/面整条只写一个记录 */
    for (let i = 0; i < recCount; i++) {
      const o = 100 + i * (8 + recBytes);
      sd.setInt32(o, i + 1, false);
      sd.setInt32(o + 4, recBytes / 2, false);
      sd.setInt32(o + 8, shapeType, true);
      if (kind === 'point') {
        sd.setFloat64(o + 12, base[i].x, true);
        sd.setFloat64(o + 20, base[i].y, true);
      } else {
        sd.setFloat64(o + 12, bbox.xmin, true); sd.setFloat64(o + 20, bbox.ymin, true);
        sd.setFloat64(o + 28, bbox.xmax, true); sd.setFloat64(o + 36, bbox.ymax, true);
        sd.setInt32(o + 44, 1, true);       /* numParts */
        sd.setInt32(o + 48, n, true);       /* numPoints */
        sd.setInt32(o + 52, 0, true);       /* parts[0] = 0 */
        for (let j = 0; j < n; j++) {
          sd.setFloat64(o + 56 + j * 16, base[j].x, true);
          sd.setFloat64(o + 56 + j * 16 + 8, base[j].y, true);
        }
      }
      xd.setInt32(100 + i * 8, o / 2, false);
      xd.setInt32(100 + i * 8 + 4, recBytes / 2, false);
    }

    /* DBF：dBASE III，一个 NAME 字段（UTF-8，宽 40 字节） */
    const enc = new TextEncoder();
    const nameLen = 40, recLen = 1 + nameLen, headLen = 32 + 32 + 1;
    /* DBF 记录数必须和几何记录数一致：线/面是一个要素，只写一条属性 */
    const dbfNames = kind === 'point' ? base.map(p => p.name) : [base[0].name];
    const dbf = new Uint8Array(headLen + recLen * dbfNames.length + 1);
    const dd = new DataView(dbf.buffer);
    const now = new Date();
    dbf[0] = 0x03;
    dbf[1] = now.getFullYear() - 1900; dbf[2] = now.getMonth() + 1; dbf[3] = now.getDate();
    dd.setUint32(4, dbfNames.length, true); dd.setUint16(8, headLen, true); dd.setUint16(10, recLen, true);
    const fld = enc.encode('NAME');
    dbf.set(fld, 32);
    dbf[32 + 11] = 0x43; /* 'C' */
    dbf[32 + 16] = nameLen;
    dbf[headLen - 1] = 0x0D;
    dbfNames.forEach((nmStr, i) => {
      const o = headLen + i * recLen;
      dbf[o] = 0x20;
      let bytes = enc.encode(nmStr || ('P' + (i + 1)));
      if (bytes.length > nameLen) {
        bytes = bytes.slice(0, nameLen);
        while (bytes.length && (bytes[bytes.length - 1] & 0xC0) === 0x80) bytes = bytes.slice(0, -1);
      }
      dbf.set(bytes, o + 1);
      for (let k = bytes.length; k < nameLen; k++) dbf[o + 1 + k] = 0x20;
    });
    dbf[dbf.length - 1] = 0x1A;
    return { shp, shx, dbf };
  }

  const WKT_GEOG = {
    wgs84: 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    cgcs2000: 'GEOGCS["GCS_China_Geodetic_Coordinate_System_2000",DATUM["D_China_2000",SPHEROID["CGCS2000",6378137.0,298.257222101]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    xian80: 'GEOGCS["GCS_Xian_1980",DATUM["D_Xian_1980",SPHEROID["Xian_1980",6378140.0,298.257]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    bj54: 'GEOGCS["GCS_Beijing_1954",DATUM["D_Beijing_1954",SPHEROID["Krasovsky_1940",6378245.0,298.3]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    gcj02: 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    bd09: 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'
  };

  const PRJ_SHORT = { wgs84: 'WGS1984', cgcs2000: 'CGCS2000', xian80: 'Xian1980', bj54: 'Beijing1954', gcj02: 'GCJ02', bd09: 'BD09' };

  /* 导出文件名的坐标系标记，跟 .prj 里 PROJCS 的名字同一套写法：
     带号 → CGCS2000_GK_Zone_42，不带号 → CGCS2000_GK_CM_126E，经纬度 → CGCS2000_geo。
     原来两种都写成 _GK126（只有中央子午线），下载下来根本看不出这份文件带不带带号。 */
  function crsTag(key, isPlane, cm, zone) {
    const p = PRJ_SHORT[key] || 'PRJ';
    if (!isPlane) return p + '_geo';
    return p + ((isFinite(zone) && zone > 0) ? '_GK_Zone_' + zone : '_GK_CM_' + cm + 'E');
  }

  function wktOf(key, isPlane, cm, zone) {
    const g = WKT_GEOG[key] || WKT_GEOG.wgs84;
    if (!isPlane) return g;
    /* zone > 0：东坐标带 8 位带号前缀（如 3939712345.6）。这时假东必须写成
       带号×10⁶ + 500000（EPSG 里「… / 3-degree Gauss-Kruger zone 39」就是这么定义的），
       否则 .prj 声明的还是 500000，GIS 会把 3900 多万的 X 当成离谱值。 */
    const pref = isFinite(zone) && zone > 0;
    const fe = pref ? 500000 + zone * 1e6 : 500000;
    const nm = crsTag(key, true, cm, pref ? zone : 0);
    return 'PROJCS["' + nm + '",' + g + ',PROJECTION["Gauss_Kruger"],PARAMETER["False_Easting",' + fe + '.0],'
      + 'PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",' + cm + '],'
      + 'PARAMETER["Scale_Factor",1.0],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]';
  }

  function coordUI(root) {
    const srcSel = selectField('源坐标系', Object.keys(SYS).map(k => ({ value: k, label: SYS[k].label })), 'wgs84');
    const dstSel = selectField('目标坐标系', Object.keys(SYS).map(k => ({ value: k, label: SYS[k].label })), 'gcj02');
    const inKind = selectField('源坐标类型', [
      { value: 'dd', label: '经纬度（十进制度）' },
      { value: 'dms', label: '经纬度（度分秒）' },
      { value: 'xy', label: '高斯平面坐标（米）' }
    ], 'dd');
    const outKind = selectField('输出成', [
      { value: 'dd', label: '经纬度（十进制度）' },
      { value: 'dms', label: '经纬度（度分秒）' },
      { value: 'xy', label: '高斯平面坐标（米）' }
    ], 'dd');

    const bandSel = selectField('分带', [
      { value: '3', label: '3 度带' },
      { value: '6', label: '6 度带' },
      { value: '0', label: '自定义中央子午线' }
    ], '3');
    const cmIn = textField('中央子午线（经纬度输入留空会按点自动推；平面输入请填，或让 Y 带 8 位带号）', '比如 117', '', 'number');
    /* 1224c：带号 ↔ 中央子午线 互推。测绘上习惯直接报「第几带」，
       3 度带 CM = 3×带号（39 带 → 117），6 度带 CM = 6×带号−3（20 带 → 117）。
       反向：3 度带 带号 = CM÷3，6 度带 带号 = (CM+3)÷6，除不尽就说明不是整带，带号留空。
       带号只是「少按几下」的快捷输入，计算仍以中央子午线为准（cmFor 只读 cmIn）。 */
    const zoneNo = textField('带号（与中央子午线互推）', '如 39', '', 'number');
    const zoneOut = selectField('输出 Y 是否带带号', [
      { value: '0', label: '不带（6 位，如 39712345.6）' },
      { value: '1', label: '带带号（8 位，如 3939712345.6）' }
    ], '0');
    const zoneIn = selectField('输入 Y 是否已带带号', [
      { value: '0', label: '不带带号' },
      { value: '1', label: '已带带号（自动去掉）' }
    ], '0');

    const datumSel = selectField('基准转换（54/80 与 84/2000 之间必须要有当地参数）', [
      { value: 'none', label: '不做（只换椭球与投影，点位不动）' },
      { value: '3', label: '三参数（dx dy dz，米）' },
      { value: '7', label: '七参数（dx dy dz + rx ry rz 秒 + 尺度 ppm）' },
      /* 1225b：四参数是平面模型（同一投影带内的 x/y 相似变换），不能跨椭球，
         所以单独一档：只吃平面坐标、只出平面坐标，不碰投影和经纬度。 */
      { value: '4', label: '四参数（平面 dx dy + 旋转 + 尺度，同一投影带内）' }
    ], 'none');
    const p = {};
    ['dx', 'dy', 'dz', 'rx', 'ry', 'rz', 'k'].forEach(k => {
      p[k] = textField({ dx: 'dx（米）', dy: 'dy（米）', dz: 'dz（米）', rx: 'rx（角秒）', ry: 'ry（角秒）', rz: 'rz（角秒）', k: '尺度（ppm）' }[k], '0', '0', 'number');
    });
    const pRow1 = row(p.dx, p.dy, p.dz);
    const pRow2 = row(p.rx, p.ry, p.rz, p.k);
    /* 四参数的两个参数：旋转（度，也认度分秒）和尺度（ppm）。
       公式与「七参数 / 四参数」求参工具同一套：x2 = dx + a·x1 − b·y1，
       y2 = dy + b·x1 + a·y1，其中 a=(1+m)·cosα、b=(1+m)·sinα。 */
    p.rot4 = textField('旋转 α（度，可写度分秒）', '0.0123', '0', 'text');
    /* 名字不能跟七参数那个「尺度（ppm）」撞：label 一重，填写助手和用户都分不清填的是哪一个 */
    p.scl4 = textField('比例因子（ppm）', '12', '0', 'number');
    const pRow4 = row(p.rot4, p.scl4);
    pRow1.style.display = pRow2.style.display = pRow4.style.display = 'none';

    const orderSel = selectField('输入顺序', [
      { value: 'lonlat', label: '经度 / X 在前（习惯写法）' },
      { value: 'latlon', label: '纬度 在前' }
    ], 'lonlat');

    /* 点号是数字时（1、2、103…）以前会被当成坐标吃掉。默认靠「按坐标解释会不会越界」判断，
       判不准（比如纯数字的三列本来都合法）就把这一项改成「首列一定是点名」。 */
    const nameColSel = selectField('首列', [
      { value: 'auto', label: '自动（字母开头，或数字点号明显不像坐标时当点名）' },
      { value: 'name', label: '首列一定是点名（点号是数字也算）' },
      { value: 'none', label: '没有点名，全是坐标' }
    ], 'auto');

    const xyOrderSel = selectField('平面坐标顺序', [
      { value: 'ne', label: 'X=北、Y=东（国内测量习惯）' },
      { value: 'en', label: 'X=东、Y=北（GIS / CAD / SHP 习惯）' }
    ], 'ne');

    const inp = area('批量坐标（一行一个点；可带点名，用逗号/制表符/空格分开）', 'P1,116.391,39.907', 8);
    inp.ta.value = 'P1,116.391,39.907\nP2,116.4043,39.9151\nP3,116.3982,39.9106\nP4,116.3905,39.9101';
    const out = outArea('转换结果', 8);
    const info = el('div');
    const routeInfo = el('p', 'note');
    const expTypeSel = selectField('导出 SHP 的几何', [
      { value: 'point', label: '点（每个点一条记录）' },
      { value: 'line', label: '封闭线（按顺序连成一条闭合折线）' },
      { value: 'polygon', label: '封闭面（按顺序围成一个多边形）' }
    ], 'point');
    const fileCSV = el('input'); fileCSV.type = 'file'; fileCSV.accept = '.csv,.txt,text/csv'; fileCSV.style.display = 'none';
    const fileSHP = el('input'); fileSHP.type = 'file'; fileSHP.accept = '.shp,.zip,.dbf'; fileSHP.style.display = 'none';
    let lastPts = [], lastPlane = false, lastCM = 117, lastZone = 0;
    const dstKey = () => dstSel.sel.value;
    const srcKeyOf = () => srcSel.sel.value;

    /* ---- 带号 ↔ 中央子午线 联动 ----
       src 说明：'zone' 带号被改 → 写中央子午线；'cm' 中央子午线被改 → 反推带号；
                 'band' 换了分带 → 有带号按带号重算，没带号就把现有子午线换成新分带的带号。
       用 linking 挡住互相触发的死循环（改 .value 本身不派发事件，这里只是保险）。 */
    let linking = false;
    const cmOfBand = (z, band) => (band === '6' ? 6 * z - 3 : 3 * z);
    function zoneNoOfCm(cm, band) {
      const z = band === '6' ? (cm + 3) / 6 : cm / 3;
      const r = Math.round(z);
      /* 容差 1e-6：117÷3=39 干净；117.5÷3=39.1667 就不是整带，别硬凑成 39 */
      return Math.abs(z - r) < 1e-6 ? r : null;
    }
    function linkZone(src) {
      if (linking) return;
      const band = bandSel.sel.value;
      /* 自定义子午线：带号没有意义，输入框禁用（内容由 sync 清掉） */
      if (band === '0') return;
      linking = true;
      try {
        if (src === 'zone') {
          const z = parseFloat(zoneNo.input.value);
          if (!isFinite(z)) return;
          const cm = cmOfBand(z, band);
          /* 带号本身要合理：算出来的子午线超出 ±180° 说明带号填错了，不倒塞给中央子午线 */
          if (Math.abs(cm) <= 180) cmIn.input.value = String(+cm.toFixed(6));
        } else if (src === 'cm') {
          const cm = parseFloat(cmIn.input.value);
          if (!isFinite(cm)) { zoneNo.input.value = ''; return; }
          const z = zoneNoOfCm(cm, band);
          zoneNo.input.value = z != null && Math.abs(cmOfBand(z, band)) <= 180 ? String(z) : '';
        } else if (src === 'band') {
          const z = parseFloat(zoneNo.input.value);
          const cm = parseFloat(cmIn.input.value);
          if (isFinite(cm)) {
            /* 换分带时位置不变：中央子午线留着，只把带号换成分带下的号
               （6 度带 20 带 117° 切到 3 度带 = 39 带，否则一换带坐标整体平移 57°） */
            const z2 = zoneNoOfCm(cm, band);
            zoneNo.input.value = z2 != null && z2 >= 1 && z2 <= 60 ? String(z2) : '';
          } else if (isFinite(z)) {
            /* 只有带号、没填子午线：按新分带算出来 */
            const cm2 = cmOfBand(z, band);
            if (Math.abs(cm2) <= 180) cmIn.input.value = String(+cm2.toFixed(6));
          }
        }
      } finally { linking = false; }
    }
    /* 分带相关的显示同步：自定义模式禁带号，其余给对应的占位提示 */
    function linkZoneDisplay() {
      const band = bandSel.sel.value;
      const off = band === '0';
      zoneNo.input.disabled = off;
      if (off) { zoneNo.input.value = ''; zoneNo.input.placeholder = '自定义子午线不用带号'; }
      else zoneNo.input.placeholder = band === '6' ? '如 20（6 度带）' : '如 39（3 度带）';
    }

    function params() {
      const mode = datumSel.sel.value;
      const g = k => parseFloat(p[k].input.value) || 0;
      const o = { mode, dx: g('dx'), dy: g('dy'), dz: g('dz'), rx: g('rx'), ry: g('ry'), rz: g('rz'), k: g('k') };
      if (mode === '4') {
        /* 旋转一栏认「度」也认度分秒（0°1′20.7″）。空格子当 0，别当 NaN 传下去。
           尺度给 ppm，a = k·cosα、b = k·sinα，k = 1 + ppm×10⁻⁶。 */
        const rot = parseAngleToDeg(p.rot4.input.value) || 0;
        const ppm = g('scl4');
        const kk = 1 + ppm * 1e-6;
        o.rot = rot;
        o.ppm = ppm;
        o.a = kk * Math.cos(rot * D2R);
        o.b = kk * Math.sin(rot * D2R);
      }
      return o;
    }

    /* 前两个数是不是一对合理的坐标：经纬度按当前顺序查 ±180 / ±90；平面模式只要是有限数就算合理 */
    function pairOk(ns) {
      if (!ns || ns.length < 2 || !isFinite(ns[0]) || !isFinite(ns[1])) return false;
      if (inKind.sel.value === 'xy') return true;
      const a = ns[0], b = ns[1];
      const lon = orderSel.sel.value === 'lonlat' ? a : b;
      const lat = orderSel.sel.value === 'lonlat' ? b : a;
      return Math.abs(lon) <= 180 && Math.abs(lat) <= 90;
    }

    function splitLine(line) {
      const t = line.trim();
      if (!t) return null;
      let name = '', rest = t;
      const wantName = nameColSel.sel.value !== 'none';
      const m = wantName ? t.match(/^([A-Za-z\u4e00-\u9fa5_][\w\-\u4e00-\u9fa5]*)\s*[,，;\t]\s*(.+)$/) : null;
      if (m) { name = m[1]; rest = m[2]; }
      let nums = [];
      if (inKind.sel.value === 'dms') {
        const re = /(-?\d+(?:\.\d+)?)\s*[°度:：]\s*(\d+(?:\.\d+)?)?\s*[′'分:：]?\s*(\d+(?:\.\d+)?)?\s*[″"秒]?\s*([NSEWnsew])?|(-?\d+(?:\.\d+)?)/g;
        let mm;
        while ((mm = re.exec(rest))) {
          if (mm[5] != null) { nums.push(parseFloat(mm[5])); continue; }
          let v = Math.abs(parseFloat(mm[1])) + (parseFloat(mm[2]) || 0) / 60 + (parseFloat(mm[3]) || 0) / 3600;
          if (parseFloat(mm[1]) < 0 || (mm[4] && /[SWsw]/.test(mm[4]))) v = -v;
          nums.push(v);
        }
      } else {
        nums = rest.replace(/[，;；]/g, ',').replace(/[\t,]/g, ' ').trim().split(/\s+/)
          /* 十进制度模式下也认度分秒：带 ° ′ ″ 的按度分秒算，别被 parseFloat 截成整数度 */
          .map(tok => {
            if (!/[°′″'"]/.test(tok)) return parseFloat(tok);
            try { return parseDeg(tok, 'dms'); } catch (e) { return NaN; }
          });
      }
      /* 数字点号：字母/中文开头那条路走不到这里，补一层判断 */
      if (!name && wantName && nums.length >= 3) {
        const head = rest.split(/[\s,，;；\t]+/)[0];
        if (/^-?\d+(?:\.\d+)?$/.test(head)) {
          const restNums = nums.slice(1);
          if (nameColSel.sel.value === 'name') { name = head; nums = restNums; }
          else if (!pairOk(nums) && pairOk(restNums)) { name = head; nums = restNums; }  /* auto */
          else if (inKind.sel.value === 'xy'
            && Math.abs(nums[0]) < 1e4 && Math.abs(nums[1]) >= 1e4 && Math.abs(nums[2]) >= 1e4) {
            /* 平面坐标里「1, 448481, 4419565」这种：首列小、后两列 6 位上下，基本就是点号 */
            name = head; nums = restNums;
          }
        }
      }
      if (!name) name = 'P' + (splitLine.n = (splitLine.n || 0) + 1);
      return { name, nums };
    }

    function run() {
      splitLine.n = 0;
      const srcKey = srcSel.sel.value, dstKey = dstSel.sel.value;
      const kindOf = k => SYS[k].kind;
      const isEll = k => kindOf(k) === 'ell';
      const isLegacy = k => k === 'xian80' || k === 'bj54';
      const eS = isEll(srcKey) ? ellObj(srcKey) : null;
      const eD = isEll(dstKey) ? ellObj(dstKey) : null;
      const prm = params();
      /* 四参数只定义在平面坐标上：给它经纬度、或者要它出经纬度，都没意义
         （那得先高斯投影）。这里一次性提示，别逐行骂 N 遍。 */
      if (prm.mode === '4' && (inKind.sel.value !== 'xy' || outKind.sel.value !== 'xy')) {
        out.ta.value = '';
        lastPts = [];
        info.textContent = '';
        info.append(note('四参数是<b>平面</b>模型（同一投影带内 x/y 的平移 + 旋转 + 尺度），只能吃平面坐标、只能出平面坐标。'
          + '请把「输入坐标按什么读」切成平面坐标、「输出成什么」切成高斯平面坐标。'
          + '<br>要跨椭球（54/80 ↔ 84/2000）请用七参数；要用经纬度请先投影成平面再套四参数。'));
        return;
      }
      const lines = inp.ta.value.split(/\r?\n/);
      const res = [];
      let ok = 0, bad = 0, northTooBig = 0;
      const pts = [];
      let usedCM = null, usedZone = 0, planeOut = false;
      lines.forEach((line, idx) => {
        if (!line.trim()) return;
        try {
          const rec = splitLine(line);
          if (!rec) return;
          if (rec.nums.length < 2 || rec.nums.some(n => !isFinite(n))) throw new Error('这一行读不到两个数');
          let lat, lon;
          /* 四参数：整条链停在平面 x/y 上，不经过经纬度和投影。
             内部按 x=北、y=东 算（跟「七参数 / 四参数」求参工具同一套），
             输出带号前缀放在平移算完之后再拼 —— 先拼带号就等于给平移量加了 10⁶ 量级。 */
          if (prm.mode === '4') {
            let x = rec.nums[0], y = rec.nums[1];
            if (xyOrderSel.sel.value === 'en') { const t = x; x = y; y = t; }
            if (Math.abs(x) > 8e6) northTooBig++;
            let zIn = 0;
            if (Math.abs(y) > 1e6) {
              zIn = Math.floor(Math.abs(y) / 1e6);
              if (zoneIn.sel.value === '1') y -= Math.sign(y) * zIn * 1e6;
            }
            const x2 = prm.dx + prm.a * x - prm.b * y;
            const y2 = prm.dy + prm.b * x + prm.a * y;
            let yy = y2, zOut = 0;
            if (zoneOut.sel.value === '1') {
              const cmNow = parseFloat(cmIn.input.value);
              zOut = zIn
                || (isFinite(cmNow) ? (zoneNoOfCm(cmNow, bandSel.sel.value === '6' ? '6' : '3') || 0) : 0)
                || (parseFloat(zoneNo.input.value) || 0);
              if (!zOut) throw new Error('输出要带带号，但看不出是第几带：填中央子午线（得是整带）或带号');
              yy = zOut * 1e6 + yy;
            }
            const tx = xyOrderSel.sel.value === 'en'
              ? yy.toFixed(3) + '\t' + x2.toFixed(3)
              : x2.toFixed(3) + '\t' + yy.toFixed(3);
            planeOut = true;
            usedCM = parseFloat(cmIn.input.value) || 117;
            if (zOut) usedZone = zOut;
            pts.push({ name: rec.name, x: yy, y: x2 });
            res.push(rec.name + '\t' + tx);
            ok++;
            return;
          }
          if (inKind.sel.value === 'xy') {
            if (!eS) throw new Error('火星 / 百度坐标请用经纬度输入（它们没有自己的投影）');
            let x = rec.nums[0], y = rec.nums[1];
            if (xyOrderSel.sel.value === 'en') { const t = x; x = y; y = t; }  /* 统一成 x=北 y=东 */
            /* 北坐标超过 800 万米基本不可能（赤道到极地也才 1000 万），多半是把 8 位东坐标填进了 X。
               以前会照算，算出一个 -5° 这种纬度，看着像工具坏了。 */
            if (Math.abs(x) > 8e6) northTooBig++;
            let zone = null;
            if (Math.abs(y) > 1e6) {
              zone = Math.floor(Math.abs(y) / 1e6);
              if (zoneIn.sel.value === '1') y -= Math.sign(y) * zone * 1e6;
            }
            const L0 = cmFor(zone);
            const g = tmInverse(x, y, eS, L0, 1);
            lat = g.lat; lon = g.lon;
          } else {
            const a = rec.nums[0], b = rec.nums[1];
            lon = orderSel.sel.value === 'lonlat' ? a : b;
            lat = orderSel.sel.value === 'lonlat' ? b : a;
          }
          /* 统一成 WGS84 经纬度再往外输出：火星/百度只在这条链上定义 */
          let g2 = { lat, lon, h: 0 };
          if (!isEll(srcKey)) {
            /* 火星 / 百度 → WGS84 */
            const w = srcKey === 'gcj02' ? GCJ.gcj2wgs(lat, lon)
              : (() => { const t = bd2gcj(lat, lon); return GCJ.gcj2wgs(t.lat, t.lon); })();
            g2 = { lat: w.lat, lon: w.lon, h: 0 };
            if (isLegacy(dstKey)) {
              if (prm.mode === 'none') throw new Error('火星/百度 转 54/80 要先经 WGS84 做基准转换，请在下面填三/七参数');
              g2 = helmert(g2, ellObj('wgs84'), eD, prm, true);
            }
          } else if (!isEll(dstKey)) {
            /* 椭球系 → 火星 / 百度 */
            if (isLegacy(srcKey)) {
              if (prm.mode === 'none') throw new Error('从 54/80 转火星/百度必须先做基准转换，请在下面填三参数或七参数');
              g2 = helmert(g2, eS, ellObj('wgs84'), prm, false);
            }
          } else if (prm.mode !== 'none' && (isLegacy(srcKey) || isLegacy(dstKey))) {
            g2 = helmert(g2, eS, eD, prm, false);
          }

          if (!isEll(dstKey)) {
            if (dstKey === 'gcj02') g2 = Object.assign({ h: 0 }, GCJ.wgs2gcj(g2.lat, g2.lon));
            else {
              const t = GCJ.wgs2gcj(g2.lat, g2.lon);
              g2 = Object.assign({ h: 0 }, gcj2bd(t.lat, t.lon));
            }
          }
          let text;
          if (outKind.sel.value === 'xy') {
            if (!eD) throw new Error('火星 / 百度坐标只能输出经纬度（没有自己的投影带）');
            const L0 = cmFor(null, g2.lon);
            const f = tmForward(g2.lat, g2.lon, eD, L0, 1);
            let yy = f.y, zone = 0;
            if (zoneOut.sel.value === '1') {
              /* 带号必须和真正用来投影的中央子午线对应，所以先由 L0 反推；
                 反推不出（自定义了非整带的子午线）才退回按点经度取带。
                 早先直接按点经度取带，填带号 38（CM 114）却输入 116.4° 的点时，
                 会写出 39 带前缀 + 114° 投影 —— 号和投影对不上，GIS 里偏一整带。 */
              const bandNow = bandSel.sel.value === '6' ? '6' : '3';
              zone = zoneNoOfCm(L0, bandNow) || zoneOf(g2.lon, bandNow);
              yy = zone * 1e6 + yy;
            }
            text = xyOrderSel.sel.value === 'en'
              ? yy.toFixed(3) + '\t' + f.x.toFixed(3)
              : f.x.toFixed(3) + '\t' + yy.toFixed(3);
            usedCM = L0;
            planeOut = true;
            /* 导出的点、CSV、SHP 一律用屏幕上显示的那份值（含带号前缀），
               否则「输出带上带号」只在结果框里成立，文件里又变回 6 位。 */
            pts.push({ name: rec.name, x: yy, y: f.x });
            if (zone) usedZone = zone;
          } else if (outKind.sel.value === 'dms') {
            text = toDMS(g2.lon) + 'E\t' + toDMS(g2.lat) + 'N';
            pts.push({ name: rec.name, x: g2.lon, y: g2.lat });
          } else {
            text = fmtAngle(g2.lon) + '\t' + fmtAngle(g2.lat);
            pts.push({ name: rec.name, x: g2.lon, y: g2.lat });
          }
          res.push(rec.name + '\t' + text);
          ok++;
        } catch (err) {
          res.push('! 第 ' + (idx + 1) + ' 行：' + (err && err.message ? err.message : err));
          bad++;
        }
      });
      out.ta.value = res.join('\n');
      lastPts = pts; lastPlane = planeOut; lastCM = usedCM || parseFloat(cmIn.input.value) || 117; lastZone = usedZone;
      info.textContent = '';
      info.append(note('共 ' + (ok + bad) + ' 行：成功 ' + ok + '，失败 ' + bad + '。'
        + (northTooBig
          ? '<br>有 ' + northTooBig + ' 行的<b>北坐标超过 800 万米</b>，八成是 8 位东坐标填进了 X（北）。中国范围内北坐标最大约 590 万米：把「平面坐标顺序」切到 X=东、Y=北，或者手动把两个数对调。'
          : '')
        + (prm.mode === 'none' && srcSel.sel.value !== dstSel.sel.value
          ? '<br>当前<b>没做基准转换</b>：只按各自椭球换投影/经纬度，54、80 的点位不会真正搬到 84/2000 上（差几十到一百多米）。要真实互转，请填当地的七参数。'
          : '')));
    }

    /* 度分秒 / 度.分秒 ↔ 十进制度 小面板：给批量输入配套，三种写法互转 */
    function dmsPanel() {
      const fmtSel = selectField('这两个角度的写法', [
        { value: 'auto', label: '自动识别（带 ° ′ ″ 就是度分秒，否则当十进制度）' },
        { value: 'dd', label: '十进制度（116.391）' },
        { value: 'dms', label: '度分秒（116°23′27.6″）' },
        { value: 'dmss', label: '度.分秒（116.232760，测量/CAD 写法）' }
      ], 'auto');
      const lonIn = textField('经度', '116°23′27.6″ 或 116.391 或 116.232760', '116°23′27.6″');
      const latIn = textField('纬度', '39°54′25.2″ 或 39.907 或 39.542520', '39°54′25.2″');
      const box = el('div');

      /* 按选定写法解析；解析不动时再按其余写法兜底，不抛错 */
      function one(text) {
        return readAngle(text, fmtSel.sel.value).v;
      }

      function triple(v) {
        if (!isFinite(v)) return ['读不出', '—', '—'];
        const parts = ddToParts(v);
        return [fmtAngle(v), partsToDms(parts), partsToDmss(parts)];
      }

      function runPanel() {
        const lon = one(lonIn.input.value), lat = one(latIn.input.value);
        const a = triple(lon), b = triple(lat);
        box.textContent = '';
        box.append(table(['', '十进制度', '度分秒', '度.分秒'],
          [['经度', a[0], a[1], a[2]], ['纬度', b[0], b[1], b[2]]], [1, 2, 3]));
        if (isFinite(lon) && isFinite(lat)) {
          box.append(note('弧度：经 ' + (lon * Math.PI / 180).toFixed(9) + '，纬 ' + (lat * Math.PI / 180).toFixed(9)
            + '　·　批量行：<code>' + fmtAngle(lon) + ',' + fmtAngle(lat) + '</code>'));
        } else {
          box.append(note('有值读不出来：带 ° ′ ″ 的写成 <code>116°23′27.6″</code>；'
            + '度.分秒是「度.分分秒秒」，<code>116.232760</code> = 116°23′27.60″；'
            + '写成十进制度就直接填 <code>116.391</code>。'));
        }
      }

      function toBatch(btnEl) {
        const lon = one(lonIn.input.value), lat = one(latIn.input.value);
        if (!isFinite(lon) || !isFinite(lat)) { TT.flash(btnEl, '先填两个角度'); return; }
        const line = 'P' + (inp.ta.value.trim() ? (inp.ta.value.trim().split(/\r?\n/).length + 1) : 1)
          + ',' + fmtAngle(lon) + ',' + fmtAngle(lat);
        inp.ta.value = (inp.ta.value.replace(/\s+$/, '') + '\n' + line).trim();
        runPanel();
        run();
        TT.flash(btnEl, '已填入');
      }

      function norm(kind, btnEl) {
        const lon = one(lonIn.input.value), lat = one(latIn.input.value);
        if (!isFinite(lon) || !isFinite(lat)) { TT.flash(btnEl, '先填两个角度'); return; }
        const f = kind === 'dd' ? (v => fmtAngle(v))
          : kind === 'dmss' ? (v => partsToDmss(ddToParts(v)))
            : (v => partsToDms(ddToParts(v)));
        lonIn.input.value = f(lon);
        latIn.input.value = f(lat);
        /* 关键：把写法切换成刚整成的这种，否则「自动识别」会把 116.232760 又当十进制度，
           再点一次就越整越偏（反复点击会一直漂） */
        fmtSel.sel.value = kind;
        runPanel();
        TT.flash(btnEl, kind === 'dd' ? '已整成十进制度' : kind === 'dmss' ? '已整成度.分秒' : '已整成度分秒');
      }

      [lonIn.input, latIn.input].forEach(i => i.addEventListener('input', runPanel));
      fmtSel.sel.addEventListener('change', runPanel);

      const wrap = el('div');
      wrap.append(TT.lab('单点换算（成对经纬度，可直接送进上面的坐标批量框）'), fmtSel, row(lonIn, latIn),
        btns(btn('整成度分秒', function () { norm('dms', this); }, 'ghost'),
          btn('整成度.分秒', function () { norm('dmss', this); }, 'ghost'),
          btn('整成十进制度', function () { norm('dd', this); }, 'ghost'),
          btn('填入批量框', function () { toBatch(this); }, 'ghost'),
          copyBtn(() => {
            const lon = one(lonIn.input.value), lat = one(latIn.input.value);
            if (!isFinite(lon) || !isFinite(lat)) return '';
            return fmtAngle(lon) + ',' + fmtAngle(lat) + '\n'
              + partsToDms(ddToParts(lon)) + ',' + partsToDms(ddToParts(lat)) + '\n'
              + partsToDmss(ddToParts(lon)) + ',' + partsToDmss(ddToParts(lat));
          })),
        box);
      runPanel();

      /* ---------- 批量角度换算（原「度分秒换算」工具并入此处） ---------- */
      const bKindSel = selectField('批量角度按什么写法读', [
        { value: 'auto', label: '自动识别（带 ° ′ ″ 就是度分秒，否则当十进制度）' },
        { value: 'dd', label: '十进制度（116.391）' },
        { value: 'dms', label: '度分秒（116°23′27.6″）' },
        { value: 'dmss', label: '度.分秒（116.232760，测量/CAD 写法）' }
      ], 'auto');
      const bIn = area('批量角度（一行一个角度，可带点名；° ′ ″ / 度.分秒 / 十进制都认）', 'P1,116°23′27.6″', 6);
      bIn.ta.value = 'P1,116°23′27.6″\nP2,39°54′25.2″\nP3,116.391\n四号点,116.232760';
      const bOut = outArea('批量结果（点名 / 度分秒 / 十进制度 / 度.分秒）', 6);
      const bInfo = el('div');
      const bFile = el('input'); bFile.type = 'file'; bFile.accept = '.csv,.txt,text/csv'; bFile.style.display = 'none';

      function runBatch() {
        const rows = [], bad = [], mixed = [];
        const kind = bKindSel.sel.value;
        bIn.ta.value.split(/\r?\n/).forEach((line, i) => {
          const t = line.trim();
          if (!t) return;
          let name = 'P' + (i + 1), body = t;
          const m = t.match(/^([A-Za-z_\u4e00-\u9fa5][\w\-\u4e00-\u9fa5]*)\s*[,，;\t]\s*(.+)$/);
          if (m) { name = m[1]; body = m[2]; }
          /* 一行可能写「点名,经度,纬度」：按逗号拆开逐个读，两个值就出两行（经 / 纬） */
          const cells = body.split(/[,，;\t]+/).map(c => c.trim()).filter(c => c !== '');
          const picked = [];
          cells.forEach(c => {
            /* 批量区自己按「按什么写法读」解析，不再借用上面单点面板的下拉 */
            const rd = readAngle(c, kind);
            if (isFinite(rd.v)) picked.push({ v: rd.v, used: rd.used });
          });
          if (!picked.length) { rows.push([name, '! 读不出', '', '']); bad.push(name); return; }
          picked.forEach((it, k) => {
            const suffix = picked.length === 2 ? (k === 0 ? '（经）' : '（纬）')
              : picked.length > 2 ? '（' + (k + 1) + '）' : '';
            const label = name + suffix;
            if (kind !== 'auto' && it.used && it.used !== kind) {
              mixed.push(label + '（按' + (it.used === 'dms' ? '度分秒' : it.used === 'dd' ? '十进制度' : '度.分秒') + '读）');
            }
            const p2 = ddToParts(it.v);
            rows.push([label, partsToDms(p2), fmtAngle(it.v), partsToDmss(p2)]);
          });
        });
        bOut.ta.value = rows.map(r => r.join('\t')).join('\n');
        bInfo.textContent = '';
        bInfo.append(note('共 ' + rows.length + ' 行' + (bad.length ? '，' + bad.length + ' 行读不出（带叹号）' : '')
          + '。度.分秒是「度.分分秒秒」：<code>116.232760</code> ＝ 116°23′27.60″。'));
        if (mixed.length) {
          bInfo.append(note('这几行和选定写法对不上，已按内容本身读，避免算错：<br>' + mixed.join('、')
            + '<br>如果结果看着不对，把它们改成选定的那种写法，或把上面下拉切换到对应写法。'));
        }
      }

      /* 把批量角度换算的结果送进上方坐标批量框：一行两个角度（经度,纬度）直接成点；
         全是单值时按行序两两配对（前一个经度、后一个纬度） */
      function toCoord(btnEl) {
        if (inKind.sel.value === 'xy') {
          TT.flash(btnEl, '上面是平面坐标输入，角度填不进去');
          return;
        }
        const groups = [];
        bIn.ta.value.split(/\r?\n/).forEach((line, i) => {
          const t = line.trim();
          if (!t) return;
          const cells = t.split(/[,，;\t]+/).map(c => c.trim()).filter(c => c !== '');
          if (!cells.length) return;
          let name = 'P' + (i + 1);
          if (/[A-Za-z_\u4e00-\u9fa5]/.test(cells[0])) name = cells.shift();
          const vs = [];
          const bk = bKindSel.sel.value;   /* 跟着批量区的写法读，别再借用单点面板的下拉 */
          cells.forEach(c => { const v = readAngle(c, bk).v; if (isFinite(v)) vs.push(v); });
          groups.push({ name, vs });
        });

        const pts = [], singles = [];
        groups.forEach(g => {
          if (g.vs.length >= 2) pts.push([g.name, g.vs[0], g.vs[1]]);
          else if (g.vs.length === 1) singles.push(g);
        });
        for (let i = 0; i + 1 < singles.length; i += 2) {
          pts.push([singles[i].name, singles[i].vs[0], singles[i + 1].vs[0]]);
        }
        if (!pts.length) { TT.flash(btnEl, '没有可用的角度，先点「换算」'); return; }

        const useDms = inKind.sel.value === 'dms';
        const f = v => (useDms ? partsToDms(ddToParts(v)) : fmtAngle(v));
        const add = pts.map(p => p[0] + ',' + f(p[1]) + ',' + f(p[2])).join('\n');
        inp.ta.value = (inp.ta.value.replace(/\s+$/, '') + '\n' + add).trim();
        run();
        const odd = singles.length % 2 === 1;
        TT.flash(btnEl, '已添加 ' + pts.length + ' 个点' + (odd ? '（最后一行没配对，已跳过）' : ''));
        info.append(note('已从批量角度送 ' + pts.length + ' 个点到上面的坐标框'
          + (odd ? '；最后一行是单个角度，配不成点，已跳过' : '')
          + (useDms ? '（按度分秒写法写入）' : '（按十进制度写入）') + '，直接点「批量转换」即可。'));
      }

      async function importDegCSV(file) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter(l => l.trim() && !/^\s*#/.test(l));
        if (!lines.length) throw new Error('这个 CSV 是空的');
        const cand = [',', '\t', ';', '，'].map(d => ({ d, n: lines[0].split(d).length })).sort((a, b) => b.n - a.n)[0];
        const delim = cand.n > 1 ? cand.d : ',';
        const rows = lines.map(l => l.split(delim).map(c => c.trim().replace(/^["']|["']$/g, '')));
        /* 认清表头，按当前「按什么写法读」挑对应的那一列；没有表头就按老办法取最后一个值 */
        const head = rows[0] && rows[0].some(c => /[a-zA-Z\u4e00-\u9fa5]{2,}/.test(c) && !/[°′″]/.test(c)) ? rows.shift() : null;
        let col = -1;
        if (head) {
          const want = bKindSel.sel.value;
          const find = (re) => head.findIndex(h => re.test(h));
          col = want === 'dd' ? find(/十进[制度]|decimal|dd/i)
            : want === 'dmss' ? find(/度\.分|dmss|分秒(?!.*°)/i)
              : find(/度分秒|dms|°′″/i);
          if (col < 0) col = find(/度分秒|dms|°′″/i);
        }
        const buf = [];
        let loose = false;
        rows.forEach((r, i) => {
          const cells = r.filter(c => c !== '');
          if (!cells.length) return;
          const name = cells.find(c => /[A-Za-z_\u4e00-\u9fa5]/.test(c) && !/[°′″]/.test(c)) || ('P' + (i + 1));
          const vals = cells.filter(c => c !== name);
          if (!vals.length) return;
          /* 表头认得出列就用那列（导出的 CSV 是 点名,度分秒,十进制度,度.分秒，以前固定取最后一列，
             于是把 116.232760 的「度.分秒」当十进制度读，等于把人家的角度读错一层） */
          let picked;
          if (col >= 0 && r[col]) picked = r[col].replace(/^["']|["']$/g, '');
          else {
            /* 没表头、一行多个值时按内容形态挑：带 ° ′ ″ 的必然是度分秒；
               读法选「度.分秒」就挑能按度.分秒解析（分秒都 < 60、4–6 位小数）的那个；其余取第一个纯数字 */
            const withSym = vals.find(v => /[°′″]/.test(v));
            if (withSym) picked = withSym;
            else if (bKindSel.sel.value === 'dmss') {
              picked = vals.find(v => {
                if (!/^\d{1,3}\.\d{4,6}$/.test(v)) return false;
                try { const pp = dmssToParts(v); return pp.m < 60 && pp.s < 60; } catch (e) { return false; }
              }) || vals[vals.length - 1];
            } else {
              picked = vals.find(v => /^[+-]?\d+(\.\d+)?$/.test(v)) || vals[vals.length - 1];
            }
            loose = true;
          }
          if (!picked) return;
          buf.push(name + ',' + picked);
        });
        if (!buf.length) throw new Error('没读出角度：每行要有一个角度值（可带点名）');
        bIn.ta.value = buf.join('\n');
        runBatch();
        bInfo.append(note('已从 CSV 读入 ' + buf.length + ' 个角度'
          + (col >= 0 && head ? '（按表头取了「' + head[col] + '」这一列）'
            : loose ? '（没有表头，按内容形态挑了角度列；挑错了就在上面手动改）' : '') + '。'));
      }

      bFile.addEventListener('change', async () => {
        const f = bFile.files && bFile.files[0];
        bFile.value = '';
        if (!f) return;
        try { await importDegCSV(f); } catch (e) { bInfo.append(note('角度 CSV 读取失败：' + (e.message || e))); }
      });
      bIn.ta.addEventListener('input', runBatch);
      bKindSel.sel.addEventListener('change', runBatch);

      const batchWrap = el('div');
      batchWrap.append(TT.lab('批量角度换算（一行一个角度，也可一行「点名,经度,纬度」；算完可一键加到上方坐标框）'),
        bKindSel, row(bIn), btns(btn('换算', runBatch, 'primary'),
          btn('→ 加到上方坐标框', function () { toCoord(this); }, 'ghost'),
          btn('导入角度 CSV', () => bFile.click(), 'ghost'),
          btn('导出 CSV', () => {
            if (!bOut.ta.value.trim()) { bInfo.append(note('还没有结果，先点「换算」。')); return; }
            TT.download('度分秒换算.csv',
              '点名,度分秒,十进制度,度.分秒\n' + bOut.ta.value.replace(/\t/g, ','), 'text/csv;charset=utf-8');
          }, 'ghost'),
          copyBtn(() => bOut.ta.value)),
        bFile, bOut, bInfo);
      runBatch();

      const all = el('div');
      all.append(wrap, el('div', 'sep'), batchWrap);
      return all;
    }

    /* ---------- 导入：CSV ---------- */
    async function importCSV(file) {
      const text = await file.text();
      const rawLines = text.split(/\r?\n/);
      /* 认「# 坐标串转换导出 坐标系=… 类型=… 中央子午线=…」标记行，用来自动切好坐标系 */
      const meta = {};
      rawLines.forEach(l => {
        if (!/^\s*#/.test(l)) return;
        const k = l.match(/坐标系\s*=\s*([a-z0-9]+)/i);
        const t = l.match(/类型\s*=\s*(ll|xy|dd)/i);
        const cm = l.match(/中央子午线\s*=\s*(-?[\d.]+)/);
        if (k && SYS[k[1].toLowerCase()]) meta.src = k[1].toLowerCase();
        if (t) meta.kind = t[1].toLowerCase();
        if (cm) meta.cm = parseFloat(cm[1]);
      });
      const lines = rawLines.filter(l => l.trim() && !/^\s*#/.test(l));
      if (!lines.length) throw new Error('这个 CSV 是空的');
      const cand = [',', '\t', ';', '，'].map(d => ({ d, n: lines[0].split(d).length })).sort((a, b) => b.n - a.n)[0];
      const delim = cand.n > 1 ? cand.d : ',';
      const rows = lines.map(l => l.split(delim).map(c => c.trim().replace(/^["']|["']$/g, '')));
      /* 认表头：能认「点名,X,Y」「区域,点标识,X,Y」，也能认本工具箱自己导出的「X(原),Y(原),X(转后),Y(转后)」 */
      let head = null;
      const isNumCell = c => /^[-+]?\d+(\.\d+)?$/.test(c);
      const first = rows[0] || [];
      if (first.some(c => /[a-z\u4e00-\u9fa5]/i.test(c) && !/[°′″]/.test(c)) && !first.some(isNumCell)) {
        head = rows.shift().map(h => h.toLowerCase());
      }
      const col = re => (head ? head.findIndex(h => re.test(h)) : -1);
      const postX = head ? head.map((h, i) => ({ h, i })).filter(o => /转后/.test(o.h) && /x/.test(o.h)) : [];
      const postY = head ? head.map((h, i) => ({ h, i })).filter(o => /转后/.test(o.h) && /y/.test(o.h)) : [];
      const rawX = head ? head.map((h, i) => ({ h, i })).filter(o => /x/.test(o.h) && !/转后/.test(o.h)) : [];
      const rawY = head ? head.map((h, i) => ({ h, i })).filter(o => /y/.test(o.h) && !/转后/.test(o.h)) : [];
      const iName = col(/标识|点名|名称|name/);
      const usePost = postX.length && postY.length;
      const iX = usePost ? postX[0].i : (rawX.length ? rawX[0].i : -1);
      const iY = usePost ? postY[0].i : (rawY.length ? rawY[0].i : -1);

      const buf = [];
      rows.forEach((r, i) => {
        let cells = r.map(c => c.trim()).filter(c => c !== '');
        if (cells.length < 2) return;
        let name = '';
        if (head) {
          name = iName >= 0 ? (r[iName] || '') : (cells.find(c => !/^[-+\d.]/.test(c)) || '');
          if (iX >= 0 && iY >= 0) {
            const x = r[iX], y = r[iY];
            if (!isNumCell(x) || !isNumCell(y)) return;
            buf.push((name || 'P' + (i + 1)) + ',' + x + ',' + y);
            return;
          }
        }
        /* 没有表头：本工具箱导出的 CSV 第一列是「区域」序号，先去掉了再用后两列 */
        if (!head && cells.length >= 5 && /^\d+$/.test(cells[0])) cells = cells.slice(1);
        if (!name) name = cells.find(c => !/^[-+\d.]/.test(c)) || ('P' + (i + 1));
        const vals = cells.filter(c => c !== name && /^[-+]?\d/.test(c));
        if (vals.length < 2) return;
        const vx = usePost ? vals[vals.length - 2] : vals[0];
        const vy = usePost ? vals[vals.length - 1] : vals[1];
        buf.push(name + ',' + vx + ',' + vy);
      });
      if (!buf.length) throw new Error('没读出点：每行要有两列坐标（点名列可选）');
      inp.ta.value = buf.join('\n');
      /* 有标记就自动把坐标系切到位：源=目标坐标系、按经纬度还是平面、中央子午线 */
      let auto = '';
      if (meta.src) {
        srcSel.sel.value = meta.src;
        dstSel.sel.value = meta.src;
        if (meta.kind === 'xy') {
          inKind.sel.value = 'xy';
          xyOrderSel.sel.value = 'ne';
          if (isFinite(meta.cm)) cmIn.input.value = String(meta.cm);
        } else {
          inKind.sel.value = 'dd';
          orderSel.sel.value = 'latlon';
        }
        sync();
        auto = '，并自动把源坐标系切到「' + SYS[meta.src].label + '」'
          + (meta.kind === 'xy' ? '、按平面 X=北 Y=东 读' + (isFinite(meta.cm) ? '、中央子午线 ' + meta.cm + '°' : '') : '、按经纬度读（纬度在前）')
          + '（目标坐标系也先设成同一套，要转哪儿改一下就行）';
      }
      run();
      info.append(note('已从 CSV 读入 ' + buf.length + ' 个点（按<b>源坐标系</b>解释，属于<b>转换前</b>的坐标）'
        + (usePost ? '；这份 CSV 带「转后」两列，用的是<b>转换后</b>的 X/Y' : '') + auto + '。'));
    }

    /* ---------- 导入：SHP（或 zip 里的 shp/dbf/prj） ---------- */
    async function importSHP(file) {
      let shpBuf = null, dbfBuf = null, prjTxt = null;
      if (/\.zip$/i.test(file.name)) {
        const z = await readZIP(await file.arrayBuffer());
        Object.keys(z).forEach(k => {
          if (k.endsWith('.shp')) shpBuf = z[k].data;
          else if (k.endsWith('.dbf')) dbfBuf = z[k].data;
          else if (k.endsWith('.prj')) prjTxt = z[k].text();
        });
      } else if (/\.shp$/i.test(file.name)) shpBuf = await file.arrayBuffer();
      else throw new Error('请选 .shp 或含 shp 的 .zip（.dbf 单独的文件读不出坐标）');
      if (!shpBuf) throw new Error('压缩包里没找到 .shp');

      let names = [];
      if (dbfBuf) {
        const d = readDBF(dbfBuf);
        names = d.rows.map(r => {
          const k = Object.keys(r).find(k => /name|名称|点名|id/i.test(k)) || Object.keys(r)[0];
          return r[k];
        });
      }
      const res = readSHP(shpBuf, names);
      const pts = res.pts;
      if (!pts.length) throw new Error('这个图层里没有坐标点');
      const gotType = res.type;

      const g = guessFromPRJ(prjTxt);
      const geo = g.geo != null ? g.geo : (Math.abs(pts[0].y) <= 90 && Math.abs(pts[0].x) <= 180);
      /* 按 prj 里的基准名猜源坐标系 */
      if (prjTxt) {
        if (/Beijing_1954|Krasovsky/i.test(prjTxt)) srcSel.sel.value = 'bj54';
        else if (/Xian_1980|IAG/i.test(prjTxt)) srcSel.sel.value = 'xian80';
        else if (/China_2000|CGCS2000/i.test(prjTxt)) srcSel.sel.value = 'cgcs2000';
        else if (/WGS_1984|WGS84/i.test(prjTxt)) srcSel.sel.value = 'wgs84';
      }
      if (geo) {
        inKind.sel.value = 'dd';
        inp.ta.value = pts.map(p => p.name + ',' + fmtAngle(p.x) + ',' + fmtAngle(p.y)).join('\n');
      } else {
        inKind.sel.value = 'xy';
        xyOrderSel.sel.value = 'en';  /* shp 里 X=东、Y=北 */
        if (g.cm != null) cmIn.input.value = String(g.cm);
        inp.ta.value = pts.map(p => p.name + ',' + p.x.toFixed(3) + ',' + p.y.toFixed(3)).join('\n');
      }
      expTypeSel.sel.value = gotType;   /* 导入什么类型，导出就默认同类型，方便往返 */
      sync();
      run();
      info.append(note('已从 SHP 读入 ' + pts.length + ' 个顶点（原图层是'
        + (gotType === 'point' ? '点' : gotType === 'line' ? '线' : '面') + '，'
        + (gotType === 'point' ? '' : '每个顶点按「点名_序号」拆成了独立点，导出时选「封闭线 / 封闭面」会按顺序再连起来') + '），判定为'
        + (geo ? '经纬度' : '平面坐标（X=东、Y=北' + (g.cm != null ? '，中央子午线 ' + g.cm + '°' : '') + '）')
        + '，源坐标系按 prj 猜为「' + SYS[srcSel.sel.value].label + '」，不对可在上面改。这些都是<b>转换前</b>的坐标。'));
    }

    /* 导出 CSV：带一行坐标系说明，方便下次导回来 */
    function exportCSV() {
      if (!lastPts.length) { info.append(note('还没有转换结果，先点「批量转换」。')); return; }
      const head = ['# 坐标系：' + SYS[dstKey()].label + (lastPlane
          ? '（高斯投影，中央子午线 ' + lastCM + '°，k=1' + (lastZone ? '，东坐标带 ' + lastZone + ' 带号前缀' : '') + '）'
          : '（经纬度）') + ' —— 这是转换后的结果',
        '# 顺序：' + (lastPlane ? (xyOrderSel.sel.value === 'en' ? 'X=东,Y=北' : 'X=北,Y=东') : '经度,纬度'),
        '点名,X,Y'];
      const body = lastPts.map(p => {
        if (!lastPlane) return [p.name, fmtAngle(p.x), fmtAngle(p.y)].join(',');
        return xyOrderSel.sel.value === 'en'
          ? [p.name, p.x.toFixed(3), p.y.toFixed(3)].join(',')
          : [p.name, p.y.toFixed(3), p.x.toFixed(3)].join(',');
      });
      TT.download('points_' + crsTag(dstKey(), lastPlane, lastCM, lastPlane ? lastZone : 0) + '.csv',
        head.concat(body).join('\n'), 'text/csv;charset=utf-8');
    }

    /* 导出 Shapefile（点图层，打包成 zip） */
    function exportSHP(b) {
      /* 先按当前设置重算一遍：改了「输出 Y 是否带带号」却没重新点「批量转换」时，
         lastPts 还是上一次的 6 位值，导出就成了「屏幕上带号、文件里不带」。 */
      try { run(); } catch (e) {}
      if (!lastPts.length) { TT.flash(b, '先转出点再导出'); return; }
      const kind = expTypeSel.sel.value;
      let built;
      try { built = buildShape(lastPts, kind); } catch (e) { TT.flash(b, e.message || '导出失败'); return; }
      const { shp, shx, dbf } = built;
      const nm = kind === 'point' ? 'points' : kind === 'line' ? 'line' : 'polygon';
      const prj = new TextEncoder().encode(wktOf(dstKey(), lastPlane, lastCM, lastPlane ? lastZone : 0));
      const blob = zipStore([
        { name: nm + '.shp', data: shp }, { name: nm + '.shx', data: shx },
        { name: nm + '.dbf', data: dbf }, { name: nm + '.prj', data: prj }
      ]);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nm + '_' + crsTag(dstKey(), lastPlane, lastCM, lastPlane ? lastZone : 0) + '_shp.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      TT.flash(b, '已导出 ' + lastPts.length + ' 点 → '
        + (kind === 'point' ? '点图层' : kind === 'line' ? '1 条封闭线' : '1 个封闭面'));
    }

    /* 中央子午线：手填优先；否则按带号（或输入点的经度）自动推。
       Y 只有 6 位（没带带号）时，Y 本身只表示离中央子午线多远，反推不出是哪一带，只能让用户填 */
    function cmFor(zone, lon) {
      const custom = parseFloat(cmIn.input.value);
      if (isFinite(custom)) return custom;
      const band = bandSel.sel.value;
      if (band === '0') throw new Error('选了自定义中央子午线，记得填数值');
      if (zone != null && isFinite(zone)) return cmOf(zone, band);
      if (lon != null && isFinite(lon)) return cmOf(zoneOf(lon, band), band);
      throw new Error('这批平面坐标的 Y 是 6 位、没带带号，从 Y 反推不出带号'
        + '（Y 只表示离中央子午线多远）。二选一：① 在上面填中央子午线，'
        + '3 度带 = 带号×3（如 39 带 → 117），6 度带 = 带号×6−3；'
        + '② 把 Y 换成带 8 位带号的形式（如 39447924.483），程序会自动去掉带号。');
    }

    function sync() {
      const m = datumSel.sel.value;
      pRow1.style.display = m === 'none' ? 'none' : '';
      pRow2.style.display = m === '7' ? '' : 'none';
      pRow4.style.display = m === '4' ? '' : 'none';
      /* 四参数只有平面两向平移，dz 留着会让人以为要填三维 */
      p.dz.style.display = m === '4' ? 'none' : '';
      const isXY = inKind.sel.value === 'xy' || outKind.sel.value === 'xy';
      bandSel.sel.parentElement.style.display = isXY ? '' : 'none';
      cmIn.parentElement.style.display = isXY ? '' : 'none';
      linkZoneDisplay();
      zoneOut.sel.parentElement.style.display = outKind.sel.value === 'xy' ? '' : 'none';
      zoneIn.sel.parentElement.style.display = inKind.sel.value === 'xy' ? '' : 'none';
      const planeSide = inKind.sel.value === 'xy' || outKind.sel.value === 'xy';
      xyOrderSel.sel.parentElement.style.display = planeSide ? '' : 'none';
      orderSel.sel.parentElement.style.display = planeSide ? '' : '';
      routeInfo.innerHTML = '导入的坐标一律按<b>源坐标系</b>读入（<b>转换前</b>）：现在读作 '
        + SYS[srcSel.sel.value].label + (inKind.sel.value === 'xy' ? '，平面坐标按 ' + (xyOrderSel.sel.value === 'en' ? 'X=东、Y=北' : 'X=北、Y=东') : '，经纬度写法见下')
        + '；导出的 CSV / SHP 一律写<b>目标坐标系</b>的结果（<b>转换后</b>）：现在写作 ' + SYS[dstSel.sel.value].label
        + (outKind.sel.value === 'xy' ? '，高斯投影 ' + (bandSel.sel.value === '0' ? '自定义' : bandSel.sel.value + ' 度带') + '、中央子午线 ' + (parseFloat(cmIn.input.value) || '按点自动') + '°、k=1' : '，经纬度')
        + '。文件名里也会带上目标坐标系，避免拿错。'
        + (m === '4'
          ? '<br><b>四参数</b>：平面坐标按 x₂ = dx + a·x₁ − b·y₁、y₂ = dy + b·x₁ + a·y₁ 变换'
          + '（a = (1+m)·cosα、b = (1+m)·sinα，x=北、y=东），带号前缀在平移算完之后才拼上去。'
          + '平移方向是<b>源 → 目标</b>；若点位整体反向旋转，把 α 取负。'
          : '');
    }

    function fillSample() {
      if (inKind.sel.value === 'dms') inp.ta.value = 'P1,116°23′27.6″E,39°54′25.2″N\nP2,116°24′15.5″E,39°54′54.4″N';
      else if (inKind.sel.value === 'xy') {
        const eSrc = SYS[srcSel.sel.value].kind === 'ell' ? ellObj(srcSel.sel.value) : ellObj('wgs84');
        const band = bandSel.sel.value === '6' ? '6' : '3';
        const f = tmForward(39.907, 116.391, eSrc, cmOf(zoneOf(116.391, band), band), 1);
        inp.ta.value = 'P1,' + f.x.toFixed(3) + ',' + f.y.toFixed(3) + '\nP2,' + f.x.toFixed(3) + ',' + (f.y + 1200).toFixed(3);
      } else inp.ta.value = 'P1,116.391,39.907\nP2,116.4043,39.9151\nP3,116.3982,39.9106\nP4,116.3905,39.9101';
      run();
    }

    [srcSel.sel, dstSel.sel, inKind.sel, outKind.sel, zoneIn.sel, zoneOut.sel, datumSel.sel, orderSel.sel, xyOrderSel.sel]
      .forEach(s2 => s2.addEventListener('change', () => { sync(); run(); }));
    /* 分带：先刷显示（切到自定义会把带号清掉并禁用），再按带号重算中央子午线 */
    bandSel.sel.addEventListener('change', () => { sync(); linkZone('band'); run(); });
    [cmIn.input, p.dx.input, p.dy.input, p.dz.input, p.rx.input, p.ry.input, p.rz.input, p.k.input, p.rot4.input, p.scl4.input]
      .forEach(i => i.addEventListener('input', run));
    /* 中央子午线手改 → 反推带号；带号手改 → 正算中央子午线，都得重跑一遍结果；
       sync() 顺手把下方那句「现在写作 … 中央子午线 …」的说明跟着更新 */
    cmIn.input.addEventListener('input', () => { linkZone('cm'); sync(); });
    zoneNo.input.addEventListener('input', () => { linkZone('zone'); sync(); run(); });
    inp.ta.addEventListener('input', run);
    fileCSV.addEventListener('change', async () => {
      const f = fileCSV.files && fileCSV.files[0];
      fileCSV.value = '';
      if (!f) return;
      try { await importCSV(f); } catch (e) { info.append(note('CSV 读取失败：' + (e.message || e))); }
    });
    fileSHP.addEventListener('change', async () => {
      const f = fileSHP.files && fileSHP.files[0];
      fileSHP.value = '';
      if (!f) return;
      try { await importSHP(f); } catch (e) { info.append(note('SHP 读取失败：' + (e.message || e))); }
    });

    root.append(
      row(srcSel, dstSel), row(inKind, outKind, orderSel, nameColSel), row(bandSel, zoneNo, cmIn),
      row(zoneIn, zoneOut, xyOrderSel, datumSel), pRow1, pRow2, pRow4,
      btns(btn('批量转换', run, 'primary'),
        btn('导入 CSV', () => fileCSV.click(), 'ghost'),
        btn('导入 SHP', () => fileSHP.click(), 'ghost'),
        /* 1222x：全站「示例」按钮按要求删掉，这里漏了一个（坐标串那边还有一个） */
        /* btn('填示例', fillSample, 'ghost'), */
        copyBtn(() => out.ta.value),
        btn('导出 CSV', exportCSV, 'ghost'),
        btn('导出 SHP', function () { exportSHP(this); }, 'ghost')),
      fileCSV, fileSHP,
      routeInfo, row(expTypeSel),
      row(inp), out, info,
      el('div', 'sep'),
      TT.lab('度分秒 / 度.分秒 ↔ 十进制度（三种写法互转，也能一键填进上面的批量框）'),
      dmsPanel(),
      note('说明：<b>84 与 2000</b> 只差厘米级，可当同一套用；<b>54、80</b> 是不同椭球（克拉索夫斯基 / IAG75），要真正和 84/2000 对齐必须用当地七参数（向测绘部门要，一般一个市县一套），'
        + '本工具默认不编参数、也不假装能算。<br>旋转符号按 EPSG 位置矢量法（Position Vector），跟大多数测绘软件一致；若你的参数是坐标框架法，把 rx ry rz 三个符号反过来填。'
        + '<br>高斯投影按 k=1、Y 含 500 km 假东；3 度带中央子午线 = 3×带号，6 度带 = 6×带号−3。'
        + '<br><b>四参数</b>是<b>平面</b>模型（2 平移 + 1 旋转 + 1 尺度），只在同一个投影带内换平面坐标：'
        + '地方独立坐标系 ↔ 2000 平面坐标、换投影面、小区域校正都用它，形变改正范围一般几十平方公里。'
        + '它<b>不能</b>跨椭球——54/80 与 84/2000 之间椭球形状和地心都对不上，必须用七参数（三参数是只补平移的简化版）。'
        + '选了四参数后输入输出都只能是平面坐标，不经过经纬度和投影；带号前缀在平移算完之后才拼。'
        + '<br><b>火星 GCJ-02</b>（高德、腾讯、谷歌中国）和 <b>百度 BD-09</b> 是在 WGS84 上加偏的国标算法，只认经纬度；'
        + '反算（火星/百度 → WGS84）用迭代逼近，误差 1e-10 度以内。它们不能和 54/80 直接互转，请经 WGS84 分两步。'
        + '<br><b>导入 SHP</b>：点、线、面都认，线和面按「点名_序号」拆成顶点；面会自动去掉首尾重复的闭合点。多要素图层会全部拆成一串点，重新导出时只合成一个要素，要保留多个要素请分次导入。'
        + '<br><b>导入 CSV</b>：认「点名,X,Y」三列，也认「区域,点标识,X,Y」，以及「坐标串转换」导出的 <code>区域,点标识,X(原),Y(原),X(转后),Y(转后)</code>（有表头就按表头找列，带「转后」的取转换后的值）。'
        + '导入的都是<b>转换前</b>的坐标，按上面的源坐标系解释；'
        + '若文件第一行带 <code># 坐标系=cgcs2000 类型=xy 中央子午线=117</code> 这种标记（「坐标串转换」导出的 CSV 就带），会<b>自动</b>把源坐标系、经纬度/平面读法、中央子午线一起切好。'
        + '<br><b>导出 SHP</b>：几何可选<b>点</b>（每点一条记录）、<b>封闭线</b>（按批量框顺序连成一条折线并首尾闭合）、<b>封闭面</b>（按顺序围成多边形，自动闭合且外环顺时针）；'
        + '压缩包里是 points / line / polygon 的 .shp / .shx / .dbf / .prj 四件套，属性表只有一个 NAME 字段（点名，UTF-8 编码，QGIS/ArcGIS 里若中文乱码把字段编码改为 UTF-8 即可）；'
        + '坐标按 Shapefile 规范写成 X=东、Y=北，和上面结果里「X 北 / Y 东」的显示顺序是相反的，不需要你自己换。')
    );
    sync();
    /* 「坐标串转换」送过来的点：自动填进批量框，并切好源坐标系、读法、顺序、中央子午线 */
    const hand = window.__coordHandoff;
    if (hand) {
      window.__coordHandoff = null;
      try {
        srcSel.sel.value = hand.src;
        dstSel.sel.value = hand.src;   /* 目标先跟源一致，结果就等于送进来的值，避免一进来就被默认的火星偏了一层 */
        if (hand.geo) {
          inKind.sel.value = 'dd';
          orderSel.sel.value = 'latlon';
        } else {
          inKind.sel.value = 'xy';
          xyOrderSel.sel.value = 'ne';
          if (hand.cm != null) cmIn.input.value = String(hand.cm);
        }
        inp.ta.value = hand.lines;
        sync();
        run();
        info.append(note('已从「坐标串转换」送进 <b>' + hand.n + '</b> 个点，源坐标系自动设成「' + SYS[hand.src].label + '」，'
          + (hand.geo ? '按经纬度读、纬度在前' : '按平面读、X=北 Y=东' + (hand.cm != null ? '，中央子午线 ' + hand.cm + '°' : ''))
          + '。这批是<b>转换后</b>的坐标，接着换目标坐标系再点「批量转换」就行。'));
      } catch (e) {
        info.append(note('接「坐标串转换」的数据失败：' + (e.message || e)));
      }
    }
    run();
  }


  /* ---------- 坐标串转换（储量 / 矿权报盘格式） ---------- */
  /* 格式：n, 拐点数, 点标识, X, Y, …（拐点数个）, 起标高, 止标高, 矿体标识, 面积符号[1/0/-1] */
  function parseNumTok(t) {
    const s = String(t).trim();
    if (/[°′″]/.test(s)) return parseDeg(s, 'dms');
    const v = parseFloat(s.replace(/[NSEWnsew]/g, ''));
    if (!isFinite(v)) throw new Error('读不出数字：' + t);
    return v;
  }

  function detectCoordKind(x, y) {
    const ax = Math.abs(x), ay = Math.abs(y);
    if (ax <= 180 && ay <= 180 && (ax > 90 || ay > 90)) {
      return ax > ay ? 'll-x-lon' : 'll-x-lat';
    }
    return ax >= ay ? 'xy-x-north' : 'xy-x-east';
  }

  /* 报盘坐标串：两种写法都认
     A) n, 1N, F11, X11, Y11 …, S1, E1, KT1, f   （拐点带点标识）
     B) n, 1N, X11, Y11, X12, Y12 …, S1, E1, KT1, f（不带点标识，靠 X/Y 成对往后走）
     nameMode：'auto' 看拐点数后面那个词是不是数字来自动判断，也可强制 'yes' / 'no'。 */
  function parseCoordStr(text, nameMode) {
    const mode = nameMode || 'auto';
    const toks = String(text).split(/[,，;；\s]+/).filter(t => t !== '');
    if (!toks.length) throw new Error('没有内容');
    const isNumTok = t => {
      if (t == null) return false;
      try { return isFinite(parseNumTok(t)); } catch (e) { return false; }
    };
    let i = 0;
    const n = parseInt(toks[i++], 10);
    if (!isFinite(n) || n <= 0) throw new Error('第一个数应该是区域个数');
    const regions = [], warns = [];
    for (let r = 0; r < n; r++) {
      if (i >= toks.length) { warns.push('写了 ' + n + ' 个区域，实际只读到 ' + r + ' 个'); break; }
      const k = parseInt(toks[i++], 10);
      if (!isFinite(k) || k <= 0) throw new Error('第 ' + (r + 1) + ' 个区域的拐点个数读不出来：' + toks[i - 1]);
      const named = mode === 'yes' ? true : mode === 'no' ? false : !isNumTok(toks[i]);
      const verts = [];
      for (let j = 0; j < k; j++) {
        if (i + (named ? 2 : 1) >= toks.length) throw new Error('第 ' + (r + 1) + ' 个区域第 ' + (j + 1) + ' 个拐点字段不够');
        const f = named ? toks[i++] : 'P' + (j + 1);
        const xr = toks[i++], yr = toks[i++];
        verts.push({ f, x: parseNumTok(xr), y: parseNumTok(yr), xr, yr });
      }
      const s = toks[i++] || '', e = toks[i++] || '', kt = toks[i++] || '', flag = toks[i++] || '';
      if (s === '' || e === '' || kt === '') warns.push('第 ' + (r + 1) + ' 个区域少了起标高 / 止标高 / 矿体标识');
      regions.push({ no: r + 1, k, verts, s, e, kt, flag, named });
    }
    if (i < toks.length) warns.push('结尾还有 ' + (toks.length - i) + ' 个多余字段：' + toks.slice(i, i + 6).join(', '));
    return { regions, warns };
  }

  /* 多要素面图层（每个区域一个多边形） */
  function buildPolyFeatures(feats) {
    const shpPts = feats.map(f => {
      const pts = f.pts.map(p => ({ x: p.x, y: p.y }));
      if (pts.length < 3) throw new Error('『' + f.name + '』不足 3 个拐点，围不成面');
      const a0 = pts[0], a1 = pts[pts.length - 1];
      if (Math.abs(a0.x - a1.x) > 1e-9 || Math.abs(a0.y - a1.y) > 1e-9) pts.push({ x: a0.x, y: a0.y });
      let area = 0;
      for (let i = 0; i < pts.length - 1; i++) area += pts[i].x * pts[i + 1].y - pts[i + 1].x * pts[i].y;
      if (area > 0) pts.reverse();   /* 外环顺时针 */
      return { name: f.name, pts };
    });
    const all = [].concat.apply([], shpPts.map(f => f.pts));
    const bbox = {
      xmin: Math.min.apply(null, all.map(p => p.x)), xmax: Math.max.apply(null, all.map(p => p.x)),
      ymin: Math.min.apply(null, all.map(p => p.y)), ymax: Math.max.apply(null, all.map(p => p.y))
    };
    const recLen = s => 48 + 16 * s.pts.length;
    const shpLen = 100 + shpPts.reduce((a, s) => a + 8 + recLen(s), 0);
    const shxLen = 100 + shpPts.length * 8;
    const shp = new Uint8Array(shpLen), shx = new Uint8Array(shxLen);
    const sd = new DataView(shp.buffer), xd = new DataView(shx.buffer);
    [sd, xd].forEach(dv => {
      dv.setInt32(0, 9994, false);
      dv.setInt32(28, 1000, true);
      dv.setInt32(32, 5, true);
      dv.setFloat64(36, bbox.xmin, true); dv.setFloat64(44, bbox.ymin, true);
      dv.setFloat64(52, bbox.xmax, true); dv.setFloat64(60, bbox.ymax, true);
      dv.setFloat64(68, 0, true); dv.setFloat64(76, 0, true);
      dv.setFloat64(84, 0, true); dv.setFloat64(92, 0, true);
    });
    sd.setInt32(24, shpLen / 2, false);
    xd.setInt32(24, shxLen / 2, false);
    let o = 100;
    shpPts.forEach((ft, idx) => {
      const n = ft.pts.length, cb = recLen(ft);
      sd.setInt32(o, idx + 1, false);
      sd.setInt32(o + 4, cb / 2, false);
      sd.setInt32(o + 8, 5, true);
      sd.setFloat64(o + 12, Math.min.apply(null, ft.pts.map(p => p.x)), true);
      sd.setFloat64(o + 20, Math.min.apply(null, ft.pts.map(p => p.y)), true);
      sd.setFloat64(o + 28, Math.max.apply(null, ft.pts.map(p => p.x)), true);
      sd.setFloat64(o + 36, Math.max.apply(null, ft.pts.map(p => p.y)), true);
      sd.setInt32(o + 44, 1, true);
      sd.setInt32(o + 48, n, true);
      sd.setInt32(o + 52, 0, true);
      for (let j = 0; j < n; j++) {
        sd.setFloat64(o + 56 + j * 16, ft.pts[j].x, true);
        sd.setFloat64(o + 56 + j * 16 + 8, ft.pts[j].y, true);
      }
      xd.setInt32(100 + idx * 8, o / 2, false);
      xd.setInt32(100 + idx * 8 + 4, cb / 2, false);
      o += 8 + cb;
    });

    const enc = new TextEncoder();
    const nameLen = 40, recB = 1 + nameLen, headLen = 65;
    const dbf = new Uint8Array(headLen + recB * shpPts.length + 1);
    const dd = new DataView(dbf.buffer);
    const now = new Date();
    dbf[0] = 0x03;
    dbf[1] = now.getFullYear() - 1900; dbf[2] = now.getMonth() + 1; dbf[3] = now.getDate();
    dd.setUint32(4, shpPts.length, true); dd.setUint16(8, headLen, true); dd.setUint16(10, recB, true);
    dbf.set(enc.encode('NAME'), 32);
    dbf[32 + 11] = 0x43;
    dbf[32 + 16] = nameLen;
    dbf[headLen - 1] = 0x0D;
    shpPts.forEach((ft, i) => {
      const b = headLen + i * recB;
      dbf[b] = 0x20;
      let bytes = enc.encode(ft.name || ('R' + (i + 1)));
      if (bytes.length > nameLen) {
        bytes = bytes.slice(0, nameLen);
        while (bytes.length && (bytes[bytes.length - 1] & 0xC0) === 0x80) bytes = bytes.slice(0, -1);
      }
      dbf.set(bytes, b + 1);
      for (let k = bytes.length; k < nameLen; k++) dbf[b + 1 + k] = 0x20;
    });
    dbf[dbf.length - 1] = 0x1A;
    return { shp, shx, dbf };
  }

  /* 同一套基准链：经纬度在源/目标坐标系之间搬（含火星/百度加偏与七参数） */
  function geoShift(g, srcKey, dstKey, prm) {
    const isEll = k => SYS[k].kind === 'ell';
    const isLegacy = k => k === 'xian80' || k === 'bj54';
    let o = { lat: g.lat, lon: g.lon };
    if (!isEll(srcKey)) {
      const w = srcKey === 'gcj02' ? GCJ.gcj2wgs(o.lat, o.lon)
        : (() => { const t = bd2gcj(o.lat, o.lon); return GCJ.gcj2wgs(t.lat, t.lon); })();
      o = { lat: w.lat, lon: w.lon };
      if (isLegacy(dstKey)) {
        if (prm.mode === 'none') throw new Error('火星 / 百度 转 54 / 80 要先经 WGS84 做基准转换，请填三参数或七参数');
        o = helmert({ lat: o.lat, lon: o.lon, h: 0 }, ellObj('wgs84'), ellObj(dstKey), prm, true);
      }
    } else if (!isEll(dstKey)) {
      if (isLegacy(srcKey)) {
        if (prm.mode === 'none') throw new Error('54 / 80 转 火星 / 百度 要先做基准转换，请填三参数或七参数');
        o = helmert({ lat: o.lat, lon: o.lon, h: 0 }, ellObj(srcKey), ellObj('wgs84'), prm, false);
      }
    } else if (prm.mode !== 'none' && (isLegacy(srcKey) || isLegacy(dstKey))) {
      o = helmert({ lat: o.lat, lon: o.lon, h: 0 }, ellObj(srcKey), ellObj(dstKey), prm, false);
    }
    if (!isEll(dstKey)) {
      if (dstKey === 'gcj02') o = GCJ.wgs2gcj(o.lat, o.lon);
      else { const t = GCJ.wgs2gcj(o.lat, o.lon); o = gcj2bd(t.lat, t.lon); }
    }
    return o;
  }

  function coordStrUI(root) {
    const SAMPLE = '2, 4, J1, 39.906, 116.390, J2, 39.906, 116.395, J3, 39.911, 116.395, J4, 39.911, 116.390, 900, 800, KT1, 0, '
      + '3, K5, 39.920, 116.410, K6, 39.920, 116.420, K7, 39.925, 116.415, 850, 780, KT2, -1';

    const srcSel = selectField('源坐标系', Object.keys(SYS).map(k => ({ value: k, label: SYS[k].label })), 'wgs84');
    const dstSel = selectField('目标坐标系', Object.keys(SYS).map(k => ({ value: k, label: SYS[k].label })), 'cgcs2000');
    const meaningSel = selectField('坐标怎么读', [
      { value: 'auto', label: '自动（按数值大小判断）' },
      { value: 'll-x-lat', label: '经纬度：X=纬度、Y=经度' },
      { value: 'll-x-lon', label: '经纬度：X=经度、Y=纬度' },
      { value: 'xy-x-north', label: '平面：X=北、Y=东（测量习惯）' },
      { value: 'xy-x-east', label: '平面：X=东、Y=北（GIS 习惯）' }
    ], 'auto');
    const bandSel = selectField('分带（平面坐标用）', [
      { value: '3', label: '3 度带' },
      { value: '6', label: '6 度带' },
      { value: '0', label: '自定义中央子午线' }
    ], '3');
    const cmIn = textField('中央子午线（留空按带号 / 经度推；Y 是 6 位没带号时请填）', '比如 117', '', 'number');
    const outSel = selectField('输出成', [
      { value: 'keep', label: '跟输入同类型（推荐的报盘做法）' },
      { value: 'll', label: '经纬度（十进制度）' },
      { value: 'plane', label: '高斯平面坐标（米）' }
    ], 'keep');
    const nameSel = selectField('拐点带点标识吗', [
      { value: 'auto', label: '自动（看拐点数后面是不是数字）' },
      { value: 'yes', label: '带点标识（标识, X, Y）' },
      { value: 'no', label: '不带点标识（X, Y 成对）' }
    ], 'auto');
    const datumSel = selectField('基准转换（54/80 与 84/2000 之间需要当地参数）', [
      { value: 'none', label: '不做（只换椭球与投影，点位不动）' },
      { value: '3', label: '三参数（dx dy dz）' },
      { value: '7', label: '七参数（dx dy dz rx ry rz k）' }
    ], 'none');
    const pf = {};
    ['dx', 'dy', 'dz', 'rx', 'ry', 'rz', 'k'].forEach(k => {
      pf[k] = textField({ dx: 'dx（米）', dy: 'dy（米）', dz: 'dz（米）', rx: 'rx（角秒）', ry: 'ry（角秒）', rz: 'rz（角秒）', k: '尺度（ppm）' }[k], '0', '0', 'number');
    });

    const inp = area('坐标串（原样粘进来，可带换行）', '2, 4, J1, 39.906, 116.390, …', 7);
    inp.ta.value = SAMPLE;
    const out = outArea('转换后的坐标串（可直接回填报盘）', 7);
    const info = el('div');
    const box = el('div');
    let last = null;

    function paramObj() {
      const g = k => parseFloat(pf[k].input.value) || 0;
      return { mode: datumSel.sel.value, dx: g('dx'), dy: g('dy'), dz: g('dz'), rx: g('rx'), ry: g('ry'), rz: g('rz'), k: g('k') };
    }

    let decLL = 6;
    function fmtLL(v) {
      return v.toFixed(decLL);
    }

    function run() {
      info.textContent = '';
      box.textContent = '';
      out.ta.value = '';
      last = null;
      const text = inp.ta.value.trim();
      if (!text) { info.append(note('粘一段坐标串进来试试。格式：区域个数, 拐点个数, 点标识, X, Y, …, 起标高, 止标高, 矿体标识, 面积符号')); return; }
      let parsed;
      try { parsed = parseCoordStr(text, nameSel.sel.value); } catch (e) { info.append(note('解析失败：' + (e && e.message ? e.message : e))); return; }
      const regions = parsed.regions;
      if (!regions.length) { info.append(note('没解析出区域')); return; }

      const srcKey = srcSel.sel.value, dstKey = dstSel.sel.value;
      const prm = paramObj();
      let meaning = meaningSel.sel.value;
      if (meaning === 'auto') meaning = detectCoordKind(regions[0].verts[0].x, regions[0].verts[0].y);
      const isLLIn = meaning.indexOf('ll') === 0;
      const xIsLat = meaning === 'll-x-lat';
      const xIsNorth = meaning === 'xy-x-north';
      const outMode = outSel.sel.value === 'keep' ? (isLLIn ? 'll' : 'plane') : outSel.sel.value;
      if (outMode === 'plane' && SYS[dstKey].kind !== 'ell') {
        info.append(note('火星 / 百度没有自己的投影带，输出只能是经纬度；请把「输出成」改成经纬度。'));
        return;
      }

      /* 经纬度小数位：取输入里最多的那种，最少 6 位、最多 9 位 */
      decLL = 6;
      regions.forEach(rg => rg.verts.forEach(v => {
        [v.xr, v.yr].forEach(t => {
          const m = String(t).match(/\.(\d+)$/);
          if (m) decLL = Math.max(decLL, Math.min(9, m[1].length));
        });
      }));
      const rows = [], errs = [];
      let usedCM = null;
      const feats = [];
      const outRegions = [];
      regions.forEach(rg => {
        const conv = [];
        let bad = false;
        rg.verts.forEach(v => {
          try {
            let lat, lon;
            if (isLLIn) {
              lat = xIsLat ? v.x : v.y;
              lon = xIsLat ? v.y : v.x;
            } else {
              let north = xIsNorth ? v.x : v.y;
              let east = xIsNorth ? v.y : v.x;
              let zone = null;
              if (Math.abs(east) > 1e6) { zone = Math.floor(Math.abs(east) / 1e6); east -= Math.sign(east) * zone * 1e6; }
              const custom = parseFloat(cmIn.input.value);
              let L0;
              if (isFinite(custom)) L0 = custom;
              else if (zone != null && isFinite(zone)) L0 = cmOf(zone, bandSel.sel.value === '6' ? '6' : '3');
              else throw new Error('平面坐标的 Y 是 6 位、没带带号，反推不出带号，请填中央子午线（3 度带 = 带号×3），或把 Y 写成 8 位带号');
              const g = tmInverse(north, east, ellObj(srcKey), L0, 1);
              lat = g.lat; lon = g.lon;
            }
            const g2 = geoShift({ lat, lon }, srcKey, dstKey, prm);
            let X, Y;
            if (outMode === 'll') { X = g2.lat; Y = g2.lon; }
            else {
              const custom = parseFloat(cmIn.input.value);
              const L0 = isFinite(custom) ? custom : cmOf(zoneOf(g2.lon, bandSel.sel.value === '6' ? '6' : '3'), bandSel.sel.value === '6' ? '6' : '3');
              const f = tmForward(g2.lat, g2.lon, ellObj(dstKey), L0, 1);
              X = f.x; Y = f.y;
              usedCM = L0;
            }
            conv.push({ f: v.f, X, Y, lat: g2.lat, lon: g2.lon });
            rows.push([String(rg.no), v.f, isLLIn ? v.x.toFixed(9) : v.x.toFixed(3), isLLIn ? v.y.toFixed(9) : v.y.toFixed(3),
              outMode === 'll' ? fmtLL(X) : X.toFixed(3), outMode === 'll' ? fmtLL(Y) : Y.toFixed(3)]);
          } catch (e) {
            bad = true;
            errs.push('区域 ' + rg.no + ' 点 ' + v.f + '：' + (e && e.message ? e.message : e));
            rows.push([String(rg.no), v.f, String(v.x), String(v.y), '! ' + (e && e.message ? e.message : e), '']);
          }
        });
        if (!bad) {
          outRegions.push({ rg, conv });
          feats.push({
            name: '区域' + rg.no + (rg.kt ? '-' + rg.kt : ''),
            pts: conv.map(c => (outMode === 'll' ? { x: c.lon, y: c.lat } : { x: c.Y, y: c.X }))
          });
        }
      });

      /* 拼回原格式：输入的拐点带点标识就带，不带就不带 */
      const lines = [regions.length + ','];
      outRegions.forEach(({ rg, conv }) => {
        const parts = [rg.k + ','];
        conv.forEach(c => {
          if (rg.named !== false) parts.push(c.f + ',');
          if (outMode === 'll') { parts.push(fmtLL(c.X) + ',', fmtLL(c.Y) + ','); }
          else { parts.push(c.X.toFixed(3) + ',', c.Y.toFixed(3) + ','); }
        });
        parts.push(rg.s + ',', rg.e + ',', rg.kt + ',', rg.flag + '');
        lines.push(parts.join(' '));
      });
      out.ta.value = lines.join('\n');
      last = { feats, outMode, usedCM, rows };

      const namedCnt = regions.filter(rg => rg.named !== false).length;
      info.append(note('共 ' + regions.length + ' 个区域、' + rows.length + ' 个拐点：成功 ' + (rows.length - errs.length) + '，失败 ' + errs.length + '。'
        + '判定输入是<b>' + (isLLIn ? (xIsLat ? '经纬度（X=纬度、Y=经度）' : '经纬度（X=经度、Y=纬度）') : (xIsNorth ? '平面（X=北、Y=东）' : '平面（X=东、Y=北）'))
        + '</b>，输出是<b>' + (outMode === 'll' ? '经纬度' : '高斯平面坐标（米，中央子午线 ' + (usedCM || '?') + '°）') + '</b>；拐点'
        + (namedCnt === regions.length ? '带点标识' : namedCnt === 0 ? '不带点标识（X、Y 成对往后走）' : '有的区域带点标识、有的不带')
        + '，输出照原样。'
        + (prm.mode === 'none' && srcKey !== dstKey && (srcKey === 'xian80' || srcKey === 'bj54' || dstKey === 'xian80' || dstKey === 'bj54')
          ? '<br>注意：现在<b>没做基准转换</b>，54 / 80 只换了椭球和投影，点位会和 84/2000 差几十到一百多米。' : '')));
      parsed.warns.forEach(w => info.append(note('提示：' + w)));
      if (errs.length) info.append(note('失败明细：<br>' + errs.slice(0, 8).join('<br>') + (errs.length > 8 ? '<br>…' : '')));

      box.append(TT.lab('解析明细（前 40 行预览）'),
        table(['区域', '点标识', 'X(原)', 'Y(原)', 'X(转后)', 'Y(转后)'], rows.slice(0, 40), [1, 2, 3, 4, 5]));
      if (rows.length > 40) box.append(note('只显示前 40 行，共 ' + rows.length + ' 行。导出的 CSV 是全量。'));
    }

    function exportCSV() {
      if (!last || !last.rows.length) { info.append(note('先点「解析并转换」')); return; }
      const isLL = last.outMode === 'll';
      const cm = last.usedCM || parseFloat(cmIn.input.value);
      /* 第一行带坐标系标记：坐标系互转导入时会认它，自动把源坐标系、读法、中央子午线切好 */
      const mark = '# 坐标串转换导出 坐标系=' + dstSel.sel.value + ' 类型=' + (isLL ? 'll' : 'xy')
        + (isLL ? '' : ' 中央子午线=' + (isFinite(cm) ? cm : ''));
      const head = ['区域', '点标识', 'X(原)', 'Y(原)', 'X(转后)', 'Y(转后)'];
      const body = [mark, head.join(',')].concat(last.rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')));
      TT.download('坐标串转换_' + (isLL ? '经纬度' : '平面') + '.csv', body.join('\n'), 'text/csv;charset=utf-8');
    }

    function exportSHP(b) {
      if (!last || !last.feats.length) { TT.flash(b, '先转换再导出'); return; }
      let built;
      try { built = buildPolyFeatures(last.feats); } catch (e) { TT.flash(b, e.message || '导出失败'); return; }
      const isLL = last.outMode === 'll';
      const wkt = isLL ? WKT_GEOG[dstSel.sel.value] || WKT_GEOG.wgs84
        : wktOf(dstSel.sel.value, true, last.usedCM || parseFloat(cmIn.input.value) || 117);
      const prj = new TextEncoder().encode(wkt);
      const base = isLL ? 'regions_geo'
        : 'regions_GK_CM_' + (last.usedCM || parseFloat(cmIn.input.value) || 117) + 'E';
      const blob = zipStore([
        { name: base + '.shp', data: built.shp }, { name: base + '.shx', data: built.shx },
        { name: base + '.dbf', data: built.dbf }, { name: base + '.prj', data: prj }
      ]);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = base + '_shp.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      TT.flash(b, '已导出 ' + last.feats.length + ' 个面要素');
    }

    /* ---------- 导入 CSV / SHP：读的都是「转换前」的坐标，进来先拼成报盘串 ---------- */
    const csvFile = el('input'); csvFile.type = 'file'; csvFile.accept = '.csv,.txt,text/csv'; csvFile.style.display = 'none';
    const shpFile = el('input'); shpFile.type = 'file'; shpFile.accept = '.zip,.shp'; shpFile.style.display = 'none';

    const numTxt = v => (Math.abs(v) >= 1000 ? v.toFixed(3) : String(Math.round(v * 1e7) / 1e7));

    /* 把分组拼成报盘格式：首行只放区域个数，下面每个区域一条 */
    function serialize(groups) {
      const list = groups.filter(g => g.verts && g.verts.length);
      const lines = [list.length + ','];
      list.forEach(g => {
        const seg = [g.verts.length + ','];
        g.verts.forEach(v => seg.push(v.name + ',', numTxt(v.x) + ',', numTxt(v.y) + ','));
        seg.push((g.s || '0') + ',', (g.e || '0') + ',', (g.kt || 'KT') + ',', String(g.flag == null ? 0 : g.flag));
        lines.push(seg.join(' '));
      });
      return lines.join('\n');
    }

    async function importCSV(file) {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim() && !/^\s*#/.test(l));
      if (!lines.length) throw new Error('这个 CSV 是空的');
      const cand = [',', '\t', ';', '，'].map(d => ({ d, n: lines[0].split(d).length })).sort((a, b) => b.n - a.n)[0];
      const delim = cand.n > 1 ? cand.d : ',';
      const rows = lines.map(l => l.split(delim).map(c => c.trim().replace(/^["']|["']$/g, '')));
      let head = null;
      const first = rows[0] || [];
      if (first.some(c => /点名|标识|区域|名称|name|[xy坐标]/i.test(c)) && !first.some(c => /^[-+]?\d+(\.\d+)?$/.test(c))) {
        head = rows.shift().map(h => h.toLowerCase());
      }
      const find = (re, def) => {
        if (!head) return def;
        const i = head.findIndex(h => re.test(h));
        return i >= 0 ? i : def;
      };
      /* 本工具导出的 CSV 里带「X(转后)」：那是对应目标坐标系的结果，优先用它 */
      const postX = head ? head.map((h, i) => ({ h, i })).filter(o => /转后/.test(o.h) && /x/.test(o.h)) : [];
      const postY = head ? head.map((h, i) => ({ h, i })).filter(o => /转后/.test(o.h) && /y/.test(o.h)) : [];
      const iReg = find(/区域|reg/, 0);
      const iName = find(/标识|点名|名称|name/, 1);
      const iX = postX.length ? postX[0].i : find(/x/, 2);
      const iY = postY.length ? postY[0].i : find(/y/, 3);
      const iS = find(/起标高/, -1), iE = find(/止标高/, -1), iKT = find(/矿体/, -1), iFlag = find(/面积/, -1);
      const map = new Map();
      let skipped = 0;
      rows.forEach(r => {
        if (!r.length) return;
        const reg = String((iReg >= 0 ? r[iReg] : '') || '').trim().replace(/^区域\s*/, '') || '1';
        let x, y;
        try { x = parseNumTok(iX >= 0 ? r[iX] : ''); y = parseNumTok(iY >= 0 ? r[iY] : ''); } catch (e) { skipped++; return; }
        if (!isFinite(x) || !isFinite(y)) { skipped++; return; }
        if (!map.has(reg)) map.set(reg, { no: reg, verts: [], s: '0', e: '0', kt: 'KT' + reg, flag: '0' });
        const g = map.get(reg);
        g.verts.push({
          name: String((iName >= 0 && r[iName]) || ('P' + (g.verts.length + 1))).replace(/[,，]/g, ''),
          x, y
        });
        if (iS >= 0 && r[iS]) g.s = r[iS];
        if (iE >= 0 && r[iE]) g.e = r[iE];
        if (iKT >= 0 && r[iKT]) g.kt = String(r[iKT]).replace(/[,，]/g, '');
        if (iFlag >= 0 && r[iFlag] !== '' && r[iFlag] != null) g.flag = r[iFlag];
      });
      const groups = Array.from(map.values()).sort((a, b) => (parseFloat(a.no) || 0) - (parseFloat(b.no) || 0));
      if (!groups.length) throw new Error('没读出坐标：至少要有「区域, 点标识, X, Y」这几列');
      inp.ta.value = serialize(groups);
      run();
      info.append(note('已从 CSV 读入 ' + groups.reduce((s2, g) => s2 + g.verts.length, 0) + ' 个拐点、' + groups.length
        + ' 个区域（这是<b>转换前</b>的坐标）。' + (head ? '按表头找列' : '没有表头，按「区域, 点标识, X, Y」顺序读')
        + (skipped ? '；有 ' + skipped + ' 行读不出坐标，已跳过' : '')
        + '。标高、矿体标识、面积符号没给的就填了 0 / KT几 / 0，可在上面改。'));
    }

    async function importSHP(file) {
      let shpBuf = null, dbfBuf = null, prjTxt = null;
      if (/\.zip$/i.test(file.name)) {
        const z = await readZIP(await file.arrayBuffer());
        Object.keys(z).forEach(k => {
          if (k.endsWith('.shp')) shpBuf = z[k].data;
          else if (k.endsWith('.dbf')) dbfBuf = z[k].data;
          else if (k.endsWith('.prj')) prjTxt = z[k].text();
        });
      } else if (/\.shp$/i.test(file.name)) shpBuf = await file.arrayBuffer();
      else throw new Error('请选 .shp 或含 shp 的 .zip（.dbf 单独的文件读不出坐标）');
      if (!shpBuf) throw new Error('压缩包里没找到 .shp');

      let names = [];
      if (dbfBuf) {
        const d = readDBF(dbfBuf);
        names = d.rows.map(r => {
          const k = Object.keys(r).find(k => /name|名称|点名|id/i.test(k)) || Object.keys(r)[0];
          return r[k];
        });
      }
      const res = readSHP(shpBuf, names);
      if (!res.groups || !res.groups.length) throw new Error('这个图层里没有要素');
      const groups = [];
      res.groups.forEach((f, fi) => {
        const base = String(f.name || names[fi] || ('区域' + (groups.length + 1))).replace(/[,，]/g, '');
        /* 名字里的「区域N-」是本工具导出时加的，导回来先去掉，免得再导出变成「区域1-区域1-KT1」 */
        const ktBase = base.replace(/^区域\s*\d+\s*-?\s*/, '') || 'KT';
        f.rings.forEach((ring, pi) => {
          if (!ring.length) return;
          groups.push({
            no: groups.length + 1,
            /* shp 里 X=东经、Y=北纬；报盘串是 X 在前（X=纬度/北、Y=经度/东），这里换过来 */
            verts: ring.map((q, i) => ({ name: 'P' + (i + 1), x: q[1], y: q[0] })),
            s: '0', e: '0',
            kt: ((ktBase + (f.rings.length > 1 ? '_' + (pi + 1) : '')) || 'KT').slice(0, 24),
            flag: '0'
          });
        });
      });
      if (!groups.length) throw new Error('图层里没有坐标点');
      const thin = groups.filter(g => g.verts.length < 3).length;

      inp.ta.value = serialize(groups);

      /* 按 prj 判断经纬度 / 平面，顺手带上中央子午线与基准 */
      const g = guessFromPRJ(prjTxt);
      const v0 = groups[0].verts[0];
      const geo = g.geo != null ? g.geo : (Math.abs(v0.x) <= 90 && Math.abs(v0.y) <= 180);
      meaningSel.sel.value = geo ? 'auto' : 'xy-x-north';
      if (!geo && g.cm != null) cmIn.input.value = String(g.cm);
      if (prjTxt) {
        if (/Beijing_1954|Krasovsky/i.test(prjTxt)) srcSel.sel.value = 'bj54';
        else if (/Xian_1980|IAG/i.test(prjTxt)) srcSel.sel.value = 'xian80';
        else if (/China_2000|CGCS2000/i.test(prjTxt)) srcSel.sel.value = 'cgcs2000';
        else if (/WGS_1984|WGS84/i.test(prjTxt)) srcSel.sel.value = 'wgs84';
      }
      syncP();
      run();
      info.append(note('已从 SHP 读入 ' + groups.length + ' 个区域（' + res.groups.length + ' 个要素，原图层是'
        + (res.type === 'point' ? '点' : res.type === 'line' ? '线' : '面') + '；一个面被拆成几块时按块分区域），判定为'
        + (geo ? '经纬度' : '平面坐标（X=北、Y=东' + (g.cm != null ? '，中央子午线 ' + g.cm + '°' : '') + '）')
        + '，源坐标系按 prj 猜为「' + SYS[srcSel.sel.value].label + '」，不对可在上面改。'
        + '标高、矿体标识、面积符号 SHP 里没有，先填了 0 / 图层名 / 0。'
        + (thin ? '<br>有 ' + thin + ' 个区域不足 3 个拐点，围不成面（点图层常见），能转换坐标但导出 SHP 时会被跳过。' : '')));
    }

    csvFile.addEventListener('change', async () => {
      const f = csvFile.files && csvFile.files[0];
      csvFile.value = '';
      if (!f) return;
      try { await importCSV(f); } catch (e) { info.textContent = ''; info.append(note('CSV 读取失败：' + (e.message || e))); }
    });
    shpFile.addEventListener('change', async () => {
      const f = shpFile.files && shpFile.files[0];
      shpFile.value = '';
      if (!f) return;
      try { await importSHP(f); } catch (e) { info.textContent = ''; info.append(note('SHP 读取失败：' + (e.message || e))); }
    });

    /* 把转换后的点直接送进「坐标系互转」，省得导出再导入 */
    function toCoord(btnEl) {
      if (!last || !last.rows.length) { TT.flash(btnEl, '先转换再送'); return; }
      const geo = last.outMode === 'll';
      const lines = [];
      last.rows.forEach(r => {
        if (String(r[4]).charAt(0) === '!' || !isFinite(parseFloat(r[4])) || !isFinite(parseFloat(r[5]))) return;
        /* 点名用「区域n-点标识」：坐标系互转的批量行要求点名以字母或汉字开头，纯数字会被当成坐标 */
        lines.push('区域' + r[0] + '-' + String(r[1]).replace(/[,，]/g, '') + ',' + r[4] + ',' + r[5]);
      });
      if (!lines.length) { TT.flash(btnEl, '没有可送的点'); return; }
      window.__coordHandoff = {
        lines: lines.join('\n'),
        n: lines.length,
        geo,
        src: dstSel.sel.value,
        cm: last.usedCM != null ? last.usedCM : (isFinite(parseFloat(cmIn.input.value)) ? parseFloat(cmIn.input.value) : null)
      };
      location.hash = '#coord';
      TT.flash(btnEl, '已送 ' + lines.length + ' 点到坐标系互转');
    }

    function fillSample() { inp.ta.value = SAMPLE; run(); }

    function syncP() {
      const isXY = meaningSel.sel.value.indexOf('xy') === 0 || (meaningSel.sel.value === 'auto' && outSel.sel.value === 'plane');
      bandSel.sel.parentElement.style.display = meaningSel.sel.value === 'auto' ? '' : (isXY ? '' : 'none');
      cmIn.parentElement.style.display = bandSel.sel.parentElement.style.display;
      ['dx', 'dy', 'dz'].forEach(k => { pf[k].parentElement.style.display = datumSel.sel.value === 'none' ? 'none' : ''; });
      ['rx', 'ry', 'rz', 'k'].forEach(k => { pf[k].parentElement.style.display = datumSel.sel.value === '7' ? '' : 'none'; });
    }

    [srcSel.sel, dstSel.sel, meaningSel.sel, bandSel.sel, outSel.sel, nameSel.sel, datumSel.sel].forEach(s2 => s2.addEventListener('change', () => { syncP(); run(); }));
    [cmIn.input].concat(['dx', 'dy', 'dz', 'rx', 'ry', 'rz', 'k'].map(k => pf[k].input)).forEach(i => i.addEventListener('input', run));
    inp.ta.addEventListener('input', run);

    root.append(
      row(srcSel, dstSel, meaningSel),
      row(bandSel, cmIn, outSel, nameSel),
      row(datumSel, pf.dx, pf.dy, pf.dz),
      row(pf.rx, pf.ry, pf.rz, pf.k),
      row(inp),
      btns(btn('解析并转换', run, 'primary'), /* 1222x 删示例：btn('填示例', fillSample, 'ghost'), */
        btn('导入 CSV', () => csvFile.click(), 'ghost'),
        btn('导入 SHP', () => shpFile.click(), 'ghost'),
        btn('→ 送到坐标系互转', function () { toCoord(this); }, 'ghost'),
        copyBtn(() => out.ta.value),
        btn('导出 CSV', exportCSV, 'ghost'),
        btn('导出 SHP', function () { exportSHP(this); }, 'ghost')),
      csvFile, shpFile,
      out, info, box,
      note('格式（两种都认）：<br>'
        + '① <code>区域个数, 拐点个数, 点标识, X, Y, 点标识, X, Y …, 起标高, 止标高, 矿体标识, 面积符号</code><br>'
        + '② <code>区域个数, 拐点个数, X, Y, X, Y …, 起标高, 止标高, 矿体标识, 面积符号</code>（不带点标识）<br>'
        + '按区域依次串下去，一个区域一条。点标识、矿体标识里不能带逗号；面积符号 1 / 0 / -1 原样保留，不参与计算。'
        + '拐点带不带点标识默认自动判断，也可以在上面手动锁死。'
        + '<br>输入的坐标串和导入的 CSV / SHP 都是<b>转换前</b>的坐标（坐标系看上面的「源坐标系」）；输出的坐标串、导出的 CSV 与 SHP 是<b>转换后</b>的（看「目标坐标系」）。'
        + '<br>SHP 是每个区域一个面要素（环自动闭合、外环顺时针）。'
        + '<br>要继续换算？点「<b>→ 送到坐标系互转</b>」：把这批<b>转换后</b>的点连同坐标系、读法、中央子午线一起带过去，直接接着转，不用导出再导入；'
        + '也可以导出 CSV 后在坐标系互转里「导入 CSV」：那份 CSV 带「转后」两列，第一行还带 <code># 坐标系=… 类型=… 中央子午线=…</code> 标记，'
        + '导入时会自动取转换后的 X / Y，并把源坐标系、读法、中央子午线一起切好，不用手动改。')
    );
    syncP();
    run();
  }

  /* ---------- 度分秒换算 ---------- */
  /* 三种写法互转：十进制度 / 度分秒 / 度.分秒（d.mmss，测量与 CAD 常用） */
  const DMS_PAD = (n, w) => String(n).padStart(w, '0');

  function ddToParts(deg) {
    const sign = deg < 0 ? -1 : 1;
    let a = Math.abs(deg);
    let d = Math.floor(a);
    let m = Math.floor((a - d) * 60 + 1e-12);
    let s = ((a - d) * 60 - m) * 60;
    /* 秒进位修正 */
    s = Math.round(s * 100) / 100;
    if (s >= 60) { s -= 60; m += 1; }
    if (m >= 60) { m -= 60; d += 1; }
    return { sign, d, m, s };
  }

  function partsToDd(p) {
    return p.sign * (p.d + p.m / 60 + p.s / 3600);
  }

  function partsToDms(p) {
    /* 先把秒进位处理好，再拼字符串：秒是整十（10、20、30…）时不能把末尾的 0 当小数零吃掉，否则 10″ 会印成 01″ */
    let d = p.d, m = p.m;
    let ss = Math.round(p.s * 100) / 100;
    if (ss >= 60) { ss -= 60; m += 1; }
    if (m >= 60) { m -= 60; d += 1; }
    const si = Math.floor(ss);
    const sf = Math.round((ss - si) * 100);          /* 小数秒，两位 */
    const frac = sf ? '.' + String(sf).padStart(2, '0').replace(/0+$/, '') : '';
    return (p.sign < 0 ? '-' : '') + d + '°' + DMS_PAD(m, 2) + '′' + DMS_PAD(si, 2) + frac + '″';
  }

  function partsToDmss(p) {
    const ss = Math.round(p.s * 100) / 100;
    const si = Math.floor(ss), sf = Math.round((ss - si) * 100);
    return (p.sign < 0 ? '-' : '') + p.d + '.' + DMS_PAD(p.m, 2) + DMS_PAD(si, 2) + DMS_PAD(sf, 2);
  }

  /* 度.分秒（d.mmss）→ 度分秒：整数是度，后面每两位依次是分、秒，再往后是秒的小数 */
  function dmssToParts(str) {
    const t = String(str).trim();
    /* 已经带 ° ′ ″ 的就是度分秒写法，别再按「度.分分秒秒」拆，否则 116°23′27.6″ 会被读成 116°23′27.6 之外的值 */
    if (/[°′″'"度分秒:：]/.test(t)) return dmsTextToParts(t);
    const m = t.match(/^([NSEWnsew])?\s*([+-]?)(\d+)(?:\.(\d*))?\s*([NSEWnsew])?$/);
    if (!m) throw new Error('读不出度.分秒：' + str);
    const sign = (m[2] === '-' || /[SswWw]/.test(m[1] || '') || /[SswWw]/.test(m[5] || '')) ? -1 : 1;
    const d = parseInt(m[3], 10);
    let frac = (m[4] || '').padEnd(4, '0');
    const mm = parseInt(frac.slice(0, 2), 10) || 0;
    const ss = parseFloat(frac.slice(2, 4) + (frac.length > 4 ? '.' + frac.slice(4) : '')) || 0;
    if (mm > 59) throw new Error('度数后面的「分」超了 60：' + mm + '（检查是不是写成了十进制度）');
    if (ss >= 60) throw new Error('秒数超了 60：' + ss);
    return { sign, d, m: mm, s: ss };
  }

  /* 度分秒文本 → 度分秒 */
  function dmsTextToParts(str) {
    const t = String(str);
    const hemi = t.match(/[NSEWnsew]/);
    const re = /([+-]?\d+(?:\.\d+)?)\s*[°度dD:：]\s*(\d+(?:\.\d+)?)?\s*[′'分mM]?\s*(\d+(?:\.\d+)?)?\s*[″"秒sS]?/;
    const m = t.replace(/[NSEWnsew]/g, '').match(re);
    if (!m) throw new Error('读不出度分秒：' + str);
    let sign = 1;
    if (/[SswWw]/.test(hemi ? hemi[0] : '') || parseFloat(m[1]) < 0) sign = -1;
    const d = Math.abs(parseFloat(m[1]));
    const mm = parseFloat(m[2]) || 0, ss = parseFloat(m[3]) || 0;
    if (mm >= 60 || ss >= 60) throw new Error('分或秒超过 60，检查一下：' + str);
    return { sign, d: Math.floor(d), m: Math.floor(mm), s: ss + (mm - Math.floor(mm)) * 60 };
  }

  function parseDeg(str, kind) {
    if (kind === 'dd') {
      const s = String(str).trim();
      /* 带 ′ ″ 的是度分秒写法：以前直接 parseFloat 会把 116°23′27.6″ 读成 11623，这里一律判错，让它回退到度分秒解析 */
      if (/[′″'"分秒]/.test(s)) throw new Error('这是度分秒写法，不是十进制度：' + str);
      const core = s.replace(/[NSEWnsew°度\s]/g, '');
      if (!/^[+-]?\d+(\.\d+)?$/.test(core)) throw new Error('读不出十进制度：' + str);
      const v = parseFloat(core);
      if (!isFinite(v)) throw new Error('读不出十进制度：' + str);
      const neg = /[SswWw]/.test(s);
      return neg ? -Math.abs(v) : v;
    }
    const parts = kind === 'dmss' ? dmssToParts(str) : dmsTextToParts(str);
    return partsToDd(parts);
  }

  /* 按指定写法读一个角度：先按选定写法严格读，读不出再退回自动识别；
     返回 { v, used }，used 是真正生效的写法（和选定写法不一致时说明内容其实是另一种写法） */
  function readAngle(text, kind) {
    const t = String(text).trim();
    if (!t) return { v: NaN, used: null };
    const looksDms = /[°′″'"度分秒:：]/.test(t);
    const order = kind === 'auto'
      ? [looksDms ? 'dms' : 'dd', looksDms ? 'dd' : 'dms', 'dmss']
      : [kind, looksDms ? 'dms' : 'dd', 'dmss'];
    const seen = [];
    for (const k of order) {
      if (seen.indexOf(k) >= 0) continue;
      seen.push(k);
      try {
        const v = parseDeg(t, k);
        if (isFinite(v)) return { v, used: k };
      } catch (e) { /* 换一种写法再试 */ }
    }
    return { v: NaN, used: null };
  }

  /* 独立版「度分秒换算」UI：已并入 coord 面板，注册处注释掉了；保留代码以便随时恢复入口 */
  function dmsUI(root) {
    const kindSel = selectField('输入格式', [
      { value: 'dd', label: '十进制度（116.391）' },
      { value: 'dms', label: '度分秒（116°23′27.6″）' },
      { value: 'dmss', label: '度.分秒（116.232760，测量/CAD 写法）' }
    ], 'dms');
    const inp = area('批量输入（一行一个角度，可带点名）', '116°23′27.6″', 8);
    inp.ta.value = 'P1,116°23′27.6″\nP2,39°54′25.2″\nP3,116.391';
    const out = outArea('换算结果', 8);
    const info = el('div');
    const demo = el('div');

    function run() {
      const kind = kindSel.sel.value;
      const rows = [];
      const errs = [];
      inp.ta.value.split(/\r?\n/).forEach((line, i) => {
        const t = line.trim();
        if (!t) return;
        let name = 'P' + (i + 1), body = t;
        const m = t.match(/^([A-Za-z\u4e00-\u9fa5_][\w\-\u4e00-\u9fa5]*)\s*[,，;\t]\s*(.+)$/);
        if (m) { name = m[1]; body = m[2]; }
        try {
          const deg = parseDeg(body, kind);
          const p = ddToParts(deg);
          rows.push([name, partsToDms(p), fmt(deg), partsToDmss(p)]);
        } catch (err) {
          rows.push([name, '! ' + (err && err.message ? err.message : err), '', '']);
          errs.push(name);
        }
      });
      out.ta.value = rows.map(r => r[0] + '\t' + r[1] + '\t' + r[2] + '\t' + r[3]).join('\n');
      info.textContent = '';
      info.append(note('共 ' + rows.length + ' 行' + (errs.length ? '，' + errs.length + ' 行有问题（结果里带叹号）' : '') + '。'
        + '度.分秒的写法是「度.分分秒秒」：116.232760 就是 116°23′27.60″，不是 116.23276 度。'));
      /* 首行做示范 */
      demo.textContent = '';
      if (rows.length && rows[0][1].charAt(0) !== '!') {
        demo.append(el('div', 'field').appendChild(el('label', 'lab', '第一行')),
          (() => {
            const box = el('div', 'field');
            box.append(el('div', 'big', rows[0][1]), el('span', 'pill', '十进制度 ' + rows[0][2] + '　·　度.分秒 ' + rows[0][3]));
            return box;
          })());
      }
    }

    [kindSel.sel].forEach(s2 => s2.addEventListener('change', run));
    inp.ta.addEventListener('input', run);

    root.append(
      kindSel, row(inp), btns(btn('换算', run, 'primary'),
        copyBtn(() => out.ta.value),
        btn('下载 CSV', () => TT.download('度分秒换算.csv', out.ta.value.replace(/\t/g, ','), 'text/csv;charset=utf-8'), 'ghost')),
      out, info, demo,
      note('三种写法对照：<code>116°23′27.6″</code> ＝ <code>116.3909999</code> ＝ <code>116.232760</code>。<br>'
        + '批量结果按「点名 / 度分秒 / 十进制度 / 度.分秒」四列输出，复制或下载 CSV 后可以直接贴进 Excel。')
    );
    run();
  }

  /* ---------- 规模核算 ---------- */
  /* 设计规模（每天/每月/每年多少）→ 日/月/年三档总量，吨与万立两套单位体系 */
  const CAP_KINDS = {
    mass: { name: '质量', base: '吨', units: [['吨', 1], ['千吨', 1e3], ['万吨', 1e4]], alias: ['t', 'kt', '万t'] },
    vol: { name: '体积', base: '立方米（方）', units: [['立方米（方）', 1], ['千立方米', 1e3], ['万立方米（万立）', 1e4]], alias: ['m³', '千m³', '万m³'] }
  };

  function capacityUI(root) {
    const kindSel = selectField('按什么计量', [
      { value: 'mass', label: '质量（吨 / 千吨 / 万吨）' },
      { value: 'vol', label: '体积（方 / 千立方米 / 万立方米）' }
    ], 'mass');
    const valIn = textField('设计规模', '比如 5', '5', 'number');
    const unitSel = selectField('规模单位', [
      { value: '1', label: '吨 / 方' },
      { value: '1000', label: '千吨 / 千立方米' },
      { value: '10000', label: '万吨 / 万立方米（万立）' }
    ], '10000');
    const perSel = selectField('这个规模是', [
      { value: 'd', label: '每天的（日规模）' },
      { value: 'mo', label: '每月的（月总量）' },
      { value: 'yr', label: '每年的（年总量）' }
    ], 'd');
    const pmIn = textField('每月按几天', '30', '30', 'number');
    const pyIn = textField('每年按几天', '365', '365', 'number');
    const out = el('div');

    function daysPerMonth() {
      const n = parseFloat(pmIn.input.value);
      return isFinite(n) && n > 0 ? n : 30;
    }
    function daysPerYear() {
      const n = parseFloat(pyIn.input.value);
      return isFinite(n) && n > 0 ? n : 365;
    }

    function big(v, unit) {
      const box = el('div', 'field');
      box.append(el('label', 'lab', '年总量'), el('div', 'big', fmt(v) + ' ' + unit));
      return box;
    }

    function run() {
      const kind = CAP_KINDS[kindSel.sel.value];
      const raw = parseFloat(valIn.input.value);
      const mult = parseFloat(unitSel.sel.value) || 1;
      const pm = daysPerMonth(), py = daysPerYear();
      out.textContent = '';
      if (!isFinite(raw)) { out.append(note('填个数字试试')); return; }
      const v = raw * mult;   // 统一折成基础单位（吨 / 方）
      let daily;
      if (perSel.sel.value === 'd') daily = v;
      else if (perSel.sel.value === 'mo') daily = v / pm;
      else daily = v / py;
      const monthly = daily * pm, yearly = daily * py;
      const unitName = t => t[0];
      const pick = i => kind.units[i];

      const rows = [
        ['每日', fmt(daily / pick(0)[1]), fmt(daily / pick(1)[1]), fmt(daily / pick(2)[1])],
        ['每月', fmt(monthly / pick(0)[1]), fmt(monthly / pick(1)[1]), fmt(monthly / pick(2)[1])],
        ['每年', fmt(yearly / pick(0)[1]), fmt(yearly / pick(1)[1]), fmt(yearly / pick(2)[1])]
      ];
      const periodWord = perSel.sel.value === 'd' ? '日' : perSel.sel.value === 'mo' ? '月' : '年';
      out.append(
        big(yearly / pick(2)[1], unitName(pick(2)) + '/年'),
        el('div', 'sep'),
        table(['周期', unitName(pick(0)), unitName(pick(1)), unitName(pick(2))], rows, [1, 2, 3]),
        note('口径：1 月 = ' + pm + ' 天、1 年 = ' + py + ' 天（可改）。'
          + '你输入的是 ' + fmt(raw) + ' ' + multName(mult) + '/' + periodWord + '，折合每天 ' + fmt(daily) + ' ' + unitName(pick(0)) + '，'
          + '按 24 小时均衡则每小时约 ' + fmt(daily / 24) + ' ' + unitName(pick(0)) + '。')
      );
    }

    function multName(mult) {
      const base = CAP_KINDS[kindSel.sel.value].units;
      if (mult >= 1e4) return base[2][0];
      if (mult >= 1e3) return base[1][0];
      return base[0][0];
    }

    function preset(kind, val, per, mult) {
      kindSel.sel.value = kind;
      valIn.input.value = String(val);
      perSel.sel.value = per;
      unitSel.sel.value = String(mult);
      run();
    }

    [valIn.input, pmIn.input, pyIn.input].forEach(i => i.addEventListener('input', run));
    [kindSel.sel, unitSel.sel, perSel.sel].forEach(s2 => s2.addEventListener('change', run));

    root.append(
      row(kindSel, valIn, unitSel),
      row(perSel, pmIn, pyIn),
      btns(btn('核算', run, 'primary'),
        btn('5 万吨/日', () => preset('mass', 5, 'd', 1e4), 'ghost'),
        btn('10 万立/日', () => preset('vol', 10, 'd', 1e4), 'ghost'),
        btn('100 万吨/年', () => preset('mass', 100, 'yr', 1e4), 'ghost')),
      out,
      note('适合对着设计规模核总量：给了日规模就出月/年总量，给了年总量就倒推日/月；'
        + '千、万只是换个写法，方便和报表口径对齐（1 万立 = 1 万立方米 = 10000 方）。')
    );
    run();
  }

  /* ---------- 进制转换 ---------- */
  function baseUI(root) {
    const inp = textField('数字', '比如 255、0xff、11111111', '255');
    const fromSel = selectField('按几进制解读', [
      { value: 'auto', label: '自动识别' },
      { value: '2', label: '2 进制' }, { value: '8', label: '8 进制' },
      { value: '10', label: '10 进制' }, { value: '16', label: '16 进制' },
      { value: '36', label: '36 进制' }
    ], 'auto');
    const custom = textField('还想看几进制（2-36，可留空）', '比如 7');
    const out = el('div');

    function num(s, base) {
      if (base === 'auto') {
        s = s.trim().toLowerCase();
        if (/^0x[0-9a-f]+$/.test(s)) return parseInt(s.slice(2), 16);
        if (/^0b[01]+$/.test(s)) return parseInt(s.slice(2), 2);
        if (/^0o[0-7]+$/.test(s)) return parseInt(s.slice(2), 8);
        return parseInt(s, 10);
      }
      return parseInt(s.trim(), parseInt(base, 10));
    }

    function run() {
      const n = num(inp.input.value, fromSel.sel.value);
      out.textContent = '';
      if (!isFinite(n) || isNaN(n)) { out.append(note('这个数字读不出来，检查一下字符和进制')); return; }
      const rows = [
        ['2 进制', n.toString(2)],
        ['8 进制', n.toString(8)],
        ['10 进制', n.toString(10)],
        ['16 进制', n.toString(16).toUpperCase()],
        ['36 进制', n.toString(36).toUpperCase()]
      ];
      const b = parseInt(custom.input.value, 10);
      if (b >= 2 && b <= 36) rows.push([b + ' 进制', n.toString(b).toUpperCase()]);
      out.append(table(['进制', '值'], rows, [1]),
        note('支持前缀：<code>0x</code> 十六进制、<code>0b</code> 二进制、<code>0o</code> 八进制。'));
    }
    inp.input.addEventListener('input', run);
    fromSel.sel.addEventListener('change', run);
    custom.input.addEventListener('input', run);
    root.append(row(inp, fromSel), custom, btns(btn('转换', run, 'primary')), out);
    run();
  }

  /* ---------- 罗马数字 ---------- */
  const ROMAN = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  function toRoman(n) {
    if (n < 1 || n > 3999) throw new Error('只支持 1–3999');
    let s = '';
    ROMAN.forEach(([v, sym]) => { while (n >= v) { s += sym; n -= v; } });
    return s;
  }
  function fromRoman(str) {
    const m = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    const s = str.toUpperCase().replace(/[^IVXLCDM]/g, '');
    if (!s) throw new Error('没有罗马数字字符');
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const v = m[s[i]], nx = m[s[i + 1]] || 0;
      n += v < nx ? -v : v;
    }
    return n;
  }

  /* ---------- 百分比 ---------- */
  function percentUI(root) {
    const a = textField('数值 A', '比如 30', '30');
    const b = textField('数值 B', '比如 120', '120');
    const out = el('div');
    function run() {
      const x = parseFloat(a.input.value), y = parseFloat(b.input.value);
      out.textContent = '';
      if (!isFinite(x) || !isFinite(y)) { out.append(note('两个数都填上')); return; }
      /* B 为 0 时比例、增减幅都无意义：以前会印出 NaN % 和 (x/1) 的假百分比，现在直接说明 */
      const zeroB = y === 0;
      const ratioTxt = zeroB ? '—（B 为 0，比例没有意义）' : fmt(x / y * 100) + ' %';
      const diffTxt = zeroB ? '—（B 为 0，无法算增减幅）' : fmt((x - y) / y * 100) + ' %';
      out.append(table(['问法', '答案'], [
        ['A 占 B 的比例', ratioTxt],
        ['A 比 B 多 / 少', diffTxt],
        ['B 的 A%', fmt(y * x / 100)],
        ['A 的 B%', fmt(x * y / 100)],
        ['A 增加 B%', fmt(x * (1 + y / 100))],
        ['A 减少 B%', fmt(x * (1 - y / 100))]
      ], [1]));
    }
    [a.input, b.input].forEach(i => i.addEventListener('input', run));
    root.append(row(a, b), btns(btn('计算', run, 'primary')), out);
    run();
  }

  /* ---------- 数学表达式 ---------- */
  function evaluate(expr) {
    const tokens = expr.match(/\d+\.?\d*(e[+-]?\d+)?|pi|e|sqrt|cbrt|sin|cos|tan|asin|acos|atan|ln|log2|log|exp|abs|round|floor|ceil|[+\-*/%^!(),]/gi);
    if (!tokens) throw new Error('没有可计算的表达式');
    let pos = 0;
    const peek = () => tokens[pos];
    const CONST = { pi: Math.PI, e: Math.E };
    const FN = {
      sqrt: Math.sqrt, cbrt: Math.cbrt, sin: Math.sin, cos: Math.cos, tan: Math.tan,
      asin: Math.asin, acos: Math.acos, atan: Math.atan, ln: Math.log,
      log: Math.log10, log2: Math.log2, exp: Math.exp, abs: Math.abs,
      round: Math.round, floor: Math.floor, ceil: Math.ceil
    };
    function primary() {
      const t = peek();
      if (t === undefined) throw new Error('表达式不完整');
      if (t === '-') { pos++; return -primary(); }
      if (t === '+') { pos++; return primary(); }
      if (t === '(') { pos++; const v = expr2(); if (peek() !== ')') throw new Error('括号没配对'); pos++; return v; }
      if (/^\d/.test(t)) { pos++; return parseFloat(t); }
      const low = t.toLowerCase();
      if (low in CONST) { pos++; return CONST[low]; }
      if (low in FN) {
        pos++;
        if (peek() !== '(') throw new Error(low + ' 后面要跟括号');
        pos++;
        const v = expr2();
        if (peek() !== ')') throw new Error('括号没配对');
        pos++;
        return FN[low](v);
      }
      throw new Error('看不懂这个符号：' + t);
    }
    function power() {
      let v = primary();
      if (peek() === '^') { pos++; v = Math.pow(v, power()); }
      if (peek() === '!') {
        pos++;
        let n = v, r = 1;
        if (n < 0 || n % 1 !== 0 || n > 170) throw new Error('阶乘只支持 0–170 的整数');
        for (let i = 2; i <= n; i++) r *= i;
        v = r;
      }
      return v;
    }
    function term() {
      let v = power();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const op = tokens[pos++];
        const r = power();
        v = op === '*' ? v * r : op === '/' ? v / r : v % r;
      }
      return v;
    }
    function expr2() {
      let v = term();
      while (peek() === '+' || peek() === '-') {
        const op = tokens[pos++];
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    const val = expr2();
    if (pos < tokens.length) throw new Error('多余的符号：' + tokens[pos]);
    return val;
  }

  /* ---------- 质因数 ---------- */
  function factorize(n) {
    if (!Number.isInteger(n) || n < 2 || n > 1e12) throw new Error('填 2 到 1e12 之间的整数');
    const out = [];
    let x = n;
    for (let p = 2; p * p <= x; p++) {
      while (x % p === 0) { out.push(p); x /= p; }
    }
    if (x > 1) out.push(x);
    return out;
  }

  /* ---------- 坐标面积与周长 ---------- */
  const R_EARTH = 6378137;
  const M_PER_DEG = Math.PI * R_EARTH / 180;
  const MU = 2000 / 3;                     /* 1 亩 = 666.6667 m² */

  function parsePts(text) {
    const pts = [];
    text.split(/\r?\n/).forEach(line => {
      const s = line.trim();
      if (!s || s[0] === '#') return;
      const tok = s.split(/[,\s\t;]+/).filter(Boolean);
      let name = '', a = NaN, b = NaN;
      if (tok.length >= 3) { name = tok[0]; a = parseFloat(tok[1]); b = parseFloat(tok[2]); }
      else if (tok.length === 2) { a = parseFloat(tok[0]); b = parseFloat(tok[1]); }
      if (!isFinite(a) || !isFinite(b)) return;
      pts.push({ name: name || ('P' + (pts.length + 1)), a: a, b: b });
    });
    return pts;
  }

  function isGeoPts(pts) {
    return pts.every(p => Math.abs(p.a) <= 180 && Math.abs(p.b) <= 90);
  }

  /* 平面鞋带公式：逆时针为正 */
  function shoelace(xs, ys) {
    let s = 0;
    for (let i = 0, n = xs.length; i < n; i++) {
      const j = (i + 1) % n;
      s += xs[i] * ys[j] - xs[j] * ys[i];
    }
    return s / 2;
  }

  /* 球面多边形面积（Chamberlain & Duquette 近似），单位 m² */
  function sphArea(lons, lats) {
    let s = 0;
    for (let i = 0, n = lons.length; i < n; i++) {
      const j = (i + 1) % n;
      s += (lons[j] - lons[i]) * D2R * (2 + Math.sin(lats[i] * D2R) + Math.sin(lats[j] * D2R));
    }
    return Math.abs(s * R_EARTH * R_EARTH / 2);
  }

  function havDist(lon1, lat1, lon2, lat2) {
    const dLat = (lat2 - lat1) * D2R, dLon = (lon2 - lon1) * D2R;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLon / 2) ** 2;
    return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  /* 相邻边之外的两条边是否相交（判断自相交多边形，面积会算错） */
  function segCross(p1, p2, p3, p4) {
    const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }

  function hasSelfCross(xs, ys) {
    const n = xs.length;
    if (n < 4 || n > 400) return false;
    const P = xs.map((x, i) => [x, ys[i]]);
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (segCross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true;
      }
    }
    return false;
  }

  function coordAreaUI(root) {
    const inp = area('多边形顶点（每行一个：点名, 东坐标E, 北坐标N；只写 E,N 也行；也支持 经度,纬度）',
      'J1, 447838.214, 4419269.997\nJ2, 448265.773, 4419267.089\nJ3, 448269.534, 4419822.259\nJ4, 447842.007, 4419825.167', 9);
    /* 小地块的施工坐标（0~100 m）和经纬度数值范围撞车，光靠「都 ≤180」会认错，给个手动挡 */
    const kind = selectField('坐标类型', [
      { label: '自动判断（按数值范围）', value: 'auto' },
      { label: '经纬度（经度,纬度）', value: 'geo' },
      { label: '平面（东坐标E,北坐标N）', value: 'plane' }
    ], 'auto');
    const out = el('div');
    const rep = outArea('可复制的结论', 7);

    const run = () => {
      out.textContent = '';
      rep.ta.value = '';
      const pts = parsePts(inp.ta.value);
      if (pts.length < 3) {
        out.append(note(pts.length ? '至少要 3 个点才能围成面（现在 ' + pts.length + ' 个）' : '把顶点粘进来'));
        return;
      }
      const mode = kind.sel.value;
      const geo = mode === 'geo' ? true : mode === 'plane' ? false : isGeoPts(pts);
      let xs, ys, perim = 0, area;
      if (geo) {
        const lons = pts.map(p => p.a), lats = pts.map(p => p.b);
        area = sphArea(lons, lats);
        for (let i = 0; i < pts.length; i++) {
          const j = (i + 1) % pts.length;
          perim += havDist(lons[i], lats[i], lons[j], lats[j]);
        }
        const lat0 = lats.reduce((a, b) => a + b, 0) / lats.length;
        xs = lons.map(v => v * M_PER_DEG * Math.cos(lat0 * D2R));
        ys = lats.map(v => v * M_PER_DEG);
      } else {
        xs = pts.map(p => p.a);
        ys = pts.map(p => p.b);
        area = Math.abs(shoelace(xs, ys));
        for (let i = 0; i < pts.length; i++) {
          const j = (i + 1) % pts.length;
          perim += Math.hypot(xs[j] - xs[i], ys[j] - ys[i]);
        }
      }

      /* 质心：先按面积加权算，退化成一条线时用顶点平均值 */
      let cx, cy;
      if (area > 1e-9 && !geo) {
        const s = shoelace(xs, ys);
        let sx = 0, sy = 0;
        for (let i = 0, n = xs.length; i < n; i++) {
          const j = (i + 1) % n;
          const cr = xs[i] * ys[j] - xs[j] * ys[i];
          sx += (xs[i] + xs[j]) * cr;
          sy += (ys[i] + ys[j]) * cr;
        }
        cx = sx / (6 * s); cy = sy / (6 * s);
      } else {
        cx = xs.reduce((a, b) => a + b, 0) / xs.length;
        cy = ys.reduce((a, b) => a + b, 0) / ys.length;
      }

      const w = Math.max.apply(null, xs) - Math.min.apply(null, xs);
      const h = Math.max.apply(null, ys) - Math.min.apply(null, ys);

      const r0 = pts[0], rl = pts[pts.length - 1];
      const closed = Math.abs(r0.a - rl.a) < 1e-9 && Math.abs(r0.b - rl.b) < 1e-9;
      const cross = hasSelfCross(xs, ys);

      out.append(table(['项目', '值'], [
        ['坐标类型', (geo ? '经纬度（球面公式算面积）' : '平面直角坐标（鞋带公式）') + (kind.sel.value === 'auto' ? ' · 自动判断' : ' · 手动指定')],
        ['顶点数', String(pts.length) + (closed ? '（首尾重复，已按闭合处理）' : '（自动首尾相连）')],
        ['面积', area.toFixed(2) + ' m²'],
        ['换算', (area / MU).toFixed(4) + ' 亩 ｜ ' + (area / 1e4).toFixed(4) + ' 公顷 ｜ ' + (area / 1e6).toFixed(6) + ' km²'],
        ['周长', perim.toFixed(2) + ' m ｜ ' + (perim / 1000).toFixed(3) + ' km'],
        ['平均边长', (perim / pts.length).toFixed(2) + ' m'],
        ['外包框', w.toFixed(2) + ' × ' + h.toFixed(2) + ' m'],
        ['顶点平均坐标', geo ? (cx / (M_PER_DEG * Math.cos((pts.reduce((a, p) => a + p.b, 0) / pts.length) * D2R))).toFixed(7) + ', ' + (cy / M_PER_DEG).toFixed(7)
          : cx.toFixed(3) + ', ' + cy.toFixed(3)]
      ], [0, 1]));

      if (cross) out.append(note('⚠️ 这个多边形自相交（边和边交叉了），面积按鞋带公式算出来是「带正负抵消」的结果，实际地块要先把顶点顺序理顺。'));
      if (geo) out.append(note('经纬度按球面公式算面积，几千平方公里以内都很准；平面坐标按你给的 X/E、Y/N 直接算，投影本身带来的变形这里不做改正（要改正就先在「坐标系互转」里转成经纬度再贴进来）。'));

      rep.ta.value = (geo ? '经纬度' : '平面') + '多边形 ' + pts.length + ' 点\n'
        + '面积 ' + area.toFixed(3) + ' m² = ' + (area / MU).toFixed(4) + ' 亩 = ' + (area / 1e4).toFixed(4) + ' 公顷\n'
        + '周长 ' + perim.toFixed(3) + ' m = ' + (perim / 1000).toFixed(3) + ' km\n'
        + '外包框 ' + w.toFixed(2) + ' × ' + h.toFixed(2) + ' m';
    };

    const csv = btn('导出 CSV', () => {
      const pts = parsePts(inp.ta.value);
      if (!pts.length) return;
      const lines = ['序号,点名,东坐标E/经度,北坐标N/纬度'];
      pts.forEach((p, i) => lines.push([i + 1, p.name, p.a, p.b].join(',')));
      TT.download('顶点.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    }, 'ghost');

    inp.ta.addEventListener('input', run);
    kind.sel.addEventListener('change', run);
    root.append(inp, kind, btns(btn('计算', run, 'primary'), copyBtn(() => rep.ta.value), csv), out, rep);
    run();
  }

  /* ---------- 坡度与高差 ---------- */
  function slopeUI(root) {
    const mode = selectField('输入方式', [
      { value: 'dh', label: '水平距离 + 高差' },
      { value: 'two', label: '两点坐标（含标高）' }
    ], 'dh');
    const dIn = textField('水平距离（米）', '120', '120', 'number');
    const hIn = textField('高差（米，上坡为正）', '15', '15', 'number');
    const p1 = textField('起点：X/E, Y/N, 标高', '447838.214, 4419269.997, 102.5', '447838.214, 4419269.997, 102.5');
    const p2 = textField('终点：X/E, Y/N, 标高', '448265.773, 4419267.089, 117.5', '448265.773, 4419267.089, 117.5');
    const geoChk = el('input'); geoChk.type = 'checkbox';
    const geoLab = el('label', 'lab');
    geoLab.append(geoChk, document.createTextNode(' 这点是经纬度（按球面算水平距离）'));
    const out = el('div');
    const batch = area('批量（每行：点名, 起点E, 起点N, 起点Z, 终点E, 终点N, 终点Z）', '', 5);
    const bOut = el('div');

    function how(v) {
      if (v < 0.5) return '平地';
      if (v < 2) return '微坡';
      if (v < 5) return '缓坡';
      if (v < 15) return '中坡';
      if (v < 25) return '陡坡';
      if (v < 45) return '急坡';
      return '峭壁级';
    }

    function calc(D, dh) {
      const deg = Math.atan2(dh, D) * R2D;
      const pct = D === 0 ? Infinity : dh / D * 100;
      const slopeDist = Math.hypot(D, dh);
      const ratio = dh === 0 ? null : Math.abs(D / dh);
      return { D, dh, deg, pct, slopeDist, ratio, cls: how(Math.abs(pct)) };
    }

    function run() {
      out.textContent = '';
      const isTwo = mode.sel.value === 'two';
      let D, dh;
      if (isTwo) {
        const a = p1.input.value.split(/[,\s]+/).map(Number);
        const b = p2.input.value.split(/[,\s]+/).map(Number);
        if (a.length < 3 || b.length < 3 || a.some((v, i) => i < 3 && !isFinite(v)) || b.some((v, i) => i < 3 && !isFinite(v))) {
          out.append(note('两点都按 E, N, 标高 填三个数'));
          return;
        }
        D = geoChk.checked ? havDist(a[0], a[1], b[0], b[1]) : Math.hypot(b[0] - a[0], b[1] - a[1]);
        dh = b[2] - a[2];
      } else {
        D = parseFloat(dIn.input.value);
        dh = parseFloat(hIn.input.value);
        if (!isFinite(D) || !isFinite(dh)) { out.append(note('距离和高差都要填数字')); return; }
      }
      const r = calc(D, dh);
      /* 水平距离 0 = 垂直，百分比/千分比是没有意义的（原来会印 Infinity %） */
      const pctTxt = isFinite(r.pct) ? r.pct.toFixed(3) + ' %' : '—（水平距离为 0）';
      const pmTxt = isFinite(r.pct) ? (r.pct * 10).toFixed(2) + ' ‰' : '—';
      /* 水平距离 0 时，坡比 1:n 与「斜距 ÷ 水平距离」也一起失效，别印 1:0.000 和 10.00000 */
      const vert = !isFinite(r.pct);
      out.append(table(['项目', '值'], [
        ['水平距离', r.D.toFixed(3) + ' m'],
        ['高差', (r.dh >= 0 ? '+' : '') + r.dh.toFixed(3) + ' m（' + (r.dh >= 0 ? '上坡' : '下坡') + '）'],
        ['坡度（百分比）', pctTxt],
        ['坡度（千分比）', pmTxt],
        ['坡度（角度）', r.deg.toFixed(4) + '°'],
        ['坡度（比例）', vert ? '—（水平距离为 0，垂直）' : (r.ratio == null ? '平坡' : '1 : ' + r.ratio.toFixed(3))],
        ['斜距', r.slopeDist.toFixed(3) + ' m'],
        ['坡面长度系数', vert ? '—（水平距离为 0，无法用）' : (r.slopeDist / r.D).toFixed(5) + '（斜距 ÷ 水平距离，算坡面面积用）'],
        ['坡型', r.cls]
      ], [0, 1]));
    }

    function runBatch() {
      bOut.textContent = '';
      const rows = [];
      batch.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t]+/).filter(Boolean);
        const nm = t.length >= 7 ? t[0] : '';
        const v = (t.length >= 7 ? t.slice(1) : t).map(Number);
        if (v.length < 6 || v.slice(0, 6).some(x => !isFinite(x))) return;
        const D = geoChk.checked ? havDist(v[0], v[1], v[3], v[4]) : Math.hypot(v[3] - v[0], v[4] - v[1]);
        const dh = v[5] - v[2];
        const r = calc(D, dh);
        rows.push([nm || '第' + (rows.length + 1) + '行', D.toFixed(3), (dh >= 0 ? '+' : '') + dh.toFixed(3),
          r.pct.toFixed(3) + '%', r.deg.toFixed(3) + '°', r.slopeDist.toFixed(3)]);
      });
      if (!rows.length) { bOut.append(note('批量框里还没有能识别的行')); return; }
      bOut.append(table(['点名', '水平距离 m', '高差 m', '坡度 %', '坡度 °', '斜距 m'], rows, [1, 2, 3, 4, 5]));
    }

    const sync = () => {
      const two = mode.sel.value === 'two';
      [dIn, hIn].forEach(f => { f.style.display = two ? 'none' : ''; });
      [p1, p2].forEach(f => { f.style.display = two ? '' : 'none'; });
      geoLab.style.display = two ? '' : 'none';
      run();
    };
    mode.sel.addEventListener('change', sync);
    [dIn.input, hIn.input, p1.input, p2.input].forEach(i => i.addEventListener('input', run));
    geoChk.addEventListener('change', run);
    root.append(mode, row(dIn, hIn), row(p1), row(p2, geoLab), btns(btn('计算', run, 'primary')), out,
      el('div', 'sep'), TT.lab('批量算一排'), batch,
      btns(btn('批量计算', runBatch, 'primary')), bOut);
    sync();
    runBatch();
  }

  /* ---------- 人民币大写 ---------- */
  const RMB_D = '零壹贰叁肆伍陆柒捌玖';
  const RMB_U = ['', '拾', '佰', '仟'];
  const RMB_B = ['', '万', '亿', '万亿'];

  function rmb4(seg, intPart) {
    /* seg: 0..9999 的一段；intPart: 后面还有没有更高位 */
    let s = '', zero = false;
    const digits = [Math.floor(seg / 1000), Math.floor(seg / 100) % 10, Math.floor(seg / 10) % 10, seg % 10];
    for (let i = 0; i < 4; i++) {
      const d = digits[i];
      if (d === 0) { if (s) zero = true; }
      else {
        if (zero) { s += '零'; zero = false; }
        s += RMB_D[d] + RMB_U[3 - i];
      }
    }
    return s;
  }

  function toRMB(num) {
    if (!isFinite(num)) throw new Error('不是有效数字');
    const neg = num < 0;
    let v = Math.abs(num);
    if (v > 1e16) throw new Error('金额太大（超过万亿）');
    v = Math.round(v * 100) / 100;
    let int = Math.floor(v);
    let dec = Math.round((v - int) * 100);
    if (dec === 100) { int += 1; dec = 0; }

    let intText = '';
    if (int === 0) intText = '零';
    else {
      const segs = [];
      let t = int;
      while (t > 0) { segs.push(t % 10000); t = Math.floor(t / 10000); }
      for (let i = segs.length - 1; i >= 0; i--) {
        const part = rmb4(segs[i], i > 0);
        if (!part) {
          /* 整段是 0：中间补一个零，最高段直接跳过 */
          if (intText && !/零$/.test(intText)) intText += '零';
          continue;
        }
        /* 段内不够 4 位（例如 1001 万）要在前面补零 */
        if (intText && segs[i] < 1000 && !/零$/.test(intText)) intText += '零';
        intText += part + RMB_B[i];
      }
      intText = intText.replace(/零+$/, '').replace(/零{2,}/g, '零');
    }

    const jiao = Math.floor(dec / 10), fen = dec % 10;
    let out = intText + '元';
    if (jiao === 0 && fen === 0) out += '整';
    else {
      if (jiao === 0) out += '零';
      else out += RMB_D[jiao] + '角';
      if (fen) out += RMB_D[fen] + '分';
    }
    return (neg ? '负' : '') + out;
  }

  /* 大写 → 数字：认「壹佰贰拾叁元肆角伍分」也认「一百二十三元四角五分」 */
  const RMB_CN = { '零': 0, '〇': 0, '壹': 1, '贰': 2, '叁': 3, '肆': 4, '伍': 5, '陆': 6, '柒': 7, '捌': 8, '玖': 9,
    '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  const RMB_CNU = { '拾': 10, '十': 10, '佰': 100, '百': 100, '仟': 1000, '千': 1000 };
  const RMB_CNB = { '万': 1e4, '亿': 1e8 };

  function fromRMB(str) {
    const s = String(str).replace(/[\s,，]/g, '');
    if (!s) throw new Error('空');
    const neg = /^负/.test(s);
    const body = s.replace(/^负/, '');
    const m = body.split('元');
    const intStr = (m[0] || '').replace(/[整圆]|^人民币/, '');
    const decStr = (m[1] || '').replace(/整$/, '');
    let total = 0, section = 0, num = 0, seen = false;
    for (const ch of intStr) {
      if (ch in RMB_CN) { num = RMB_CN[ch]; seen = true; }
      else if (ch in RMB_CNU) { section += (num || 1) * RMB_CNU[ch]; num = 0; seen = true; }
      else if (ch in RMB_CNB) {
        section += num; num = 0;
        total += (section || 1) * RMB_CNB[ch];
        section = 0; seen = true;
      } else if (ch === '元' || ch === '圆') continue;
      else throw new Error('认不出「' + ch + '」');
    }
    total += section + num;
    if (!seen) total = 0;
    let dec = 0;
    if (decStr) {
      const j = /([零〇壹贰叁肆伍陆柒捌玖一二两三四五六七八九])角/.exec(decStr);
      const f = /([零〇壹贰叁肆伍陆柒捌玖一二两三四五六七八九])分/.exec(decStr);
      dec = (j ? RMB_CN[j[1]] * 10 : 0) + (f ? RMB_CN[f[1]] : 0);
    }
    return (neg ? -1 : 1) * (total + dec / 100);
  }

  function rmbUI(root) {
    const mode = selectField('方向', [
      { value: 'n2c', label: '数字 → 大写' },
      { value: 'c2n', label: '大写 → 数字' }
    ], 'n2c');
    const one = textField('金额', '1234.56', '1234.56');
    const out = outArea('结果', 3);
    const batch = area('批量（每行一个金额）', '1234.56\n0.05\n100000000\n-890.7', 6);
    const bOut = el('div');

    function run() {
      const v = one.input.value.trim();
      if (!v) { out.ta.value = ''; return; }
      try {
        out.ta.value = mode.sel.value === 'n2c' ? toRMB(parseFloat(v.replace(/[,，\s]/g, ''))) : fromRMB(v).toFixed(2);
      } catch (e) { out.ta.value = '出错了：' + e.message; }
    }

    function runBatch() {
      bOut.textContent = '';
      const rows = [];
      batch.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s) return;
        try {
          if (mode.sel.value === 'n2c') {
            const n = parseFloat(s.replace(/[,，\s]/g, ''));
            if (!isFinite(n)) throw new Error('不是数字');
            rows.push([s, toRMB(n)]);
          } else rows.push([s, fromRMB(s).toFixed(2)]);
        } catch (e) { rows.push([s, '× ' + e.message]); }
      });
      if (!rows.length) { bOut.append(note('批量框还是空的')); return; }
      bOut.append(table([mode.sel.value === 'n2c' ? '数字' : '大写', mode.sel.value === 'n2c' ? '大写' : '数字'], rows, [0]));
    }

    const sync = () => { run(); };
    mode.sel.addEventListener('change', sync);
    one.input.addEventListener('input', run);
    batch.ta.addEventListener('input', () => { if (bOut.children.length) runBatch(); });
    root.append(mode, row(one), btns(btn('转换', run, 'primary'), copyBtn(() => out.ta.value)), out,
      el('div', 'sep'), TT.lab('批量转换'), batch, btns(btn('批量转换', runBatch, 'primary')), bOut);
    run();
  }

  /* ---------- DWG / DXF 转 SHP ---------- */
  const DXF_UNITS = { 0: '未指定单位', 1: '英寸', 2: '英尺', 4: '毫米', 5: '厘米', 6: '米', 14: '分米', 15: '十米', 16: '百米' };
  const DWG_VERS = {
    AC1009: 'R11/R12', AC1012: 'R13', AC1014: 'R14', AC1015: '2000',
    AC1018: '2004（2004 / 2005 / 2006 三版共用这一个格式）',
    AC1021: '2007', AC1024: '2010', AC1027: '2013', AC1032: '2018'
  };

  /* DXF 是「组码 + 值」两行一组；按行读，遇到纯数字行就当组码，下一行是值 */
  function dxfPairs(text) {
    const lines = text.split(/\r\n|\r|\n/);
    const pairs = [];
    for (let i = 0; i < lines.length; i++) {
      const c = lines[i].trim();
      if (/^-?\d+$/.test(c)) {
        pairs.push([parseInt(c, 10), lines[i + 1] == null ? '' : lines[i + 1]]);
        i++;
      }
    }
    return pairs;
  }

  function dxfSections(pairs) {
    const out = {};
    let name = null, buf = null;
    pairs.forEach(p => {
      const c = p[0], t = String(p[1]).trim();
      if (c === 0 && t === 'SECTION') { buf = []; name = null; return; }
      if (c === 0 && t === 'ENDSEC') { if (buf && name) out[name] = buf; buf = null; name = null; return; }
      if (!buf) return;
      if (name === null) { if (c === 2) name = t; return; }
      buf.push(p);
    });
    return out;
  }

  /* 把一段 pairs 按 (0, 类型) 切成记录 */
  function dxfRecords(pairs) {
    const recs = [];
    let cur = null;
    pairs.forEach(p => {
      if (p[0] === 0) {
        if (cur) recs.push(cur);
        cur = { type: String(p[1]).trim(), d: [] };
      } else if (cur) cur.d.push(p);
    });
    if (cur) recs.push(cur);
    return recs;
  }

  const dGet = (rec, code, def) => {
    for (let i = 0; i < rec.d.length; i++) if (rec.d[i][0] === code) return rec.d[i][1];
    return def;
  };
  const dNum = (rec, code, def) => {
    const v = parseFloat(dGet(rec, code, ''));
    return isFinite(v) ? v : def;
  };

  /* POLYLINE 后面跟着一串 VERTEX，再一个 SEQEND，先把它们归到父记录上 */
  function dxfGroup(recs) {
    const out = [];
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i];
      if (r.type === 'POLYLINE') {
        const verts = [];
        let j = i + 1;
        while (j < recs.length && recs[j].type === 'VERTEX') { verts.push(recs[j]); j++; }
        if (j < recs.length && recs[j].type === 'SEQEND') j++;
        r.verts = verts;
        out.push(r);
        i = j - 1;
      } else if (r.type === 'VERTEX' || r.type === 'SEQEND' || r.type === 'ATTRIB') continue;
      else out.push(r);
    }
    return out;
  }

  /* 圆弧近似：从 a 到 b 的凸度段（bulge = tan(θ/4)，正数逆时针） */
  function arcBetween(a, b, bulge, per) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 1e-12) return [b];
    const theta = 4 * Math.atan(bulge);
    const r = d * (1 + bulge * bulge) / (4 * Math.abs(bulge));
    const off = d * (1 - bulge * bulge) / (4 * bulge);
    const cx = (a.x + b.x) / 2 + (-dy / d) * off;
    const cy = (a.y + b.y) / 2 + (dx / d) * off;
    const a0 = Math.atan2(a.y - cy, a.x - cx);
    const seg = Math.max(2, Math.min(180, Math.ceil(Math.abs(theta) / (Math.PI / (per || 16)))));
    const res = [];
    for (let i = 1; i <= seg; i++) {
      const ang = a0 + theta * (i / seg);
      res.push({ x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) });
    }
    res[res.length - 1] = { x: b.x, y: b.y };
    return res;
  }

  function arcPts(cx, cy, r, a0, a1, per) {
    let sweep = a1 - a0;
    while (sweep <= 0) sweep += Math.PI * 2;
    const seg = Math.max(6, Math.min(360, Math.ceil(sweep / (Math.PI / (per || 16)))));
    const res = [];
    for (let i = 0; i <= seg; i++) {
      const ang = a0 + sweep * (i / seg);
      res.push({ x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) });
    }
    return res;
  }

  function dedupePts(pts) {
    const out = [];
    pts.forEach(p => {
      const l = out[out.length - 1];
      if (!l || Math.abs(l.x - p.x) > 1e-9 || Math.abs(l.y - p.y) > 1e-9) out.push(p);
    });
    return out;
  }

  /* LWPOLYLINE / POLYLINE 的顶点与凸度按出现顺序配对 */
  function polyFromRec(rec, verts) {
    const closed = (parseInt(dGet(rec, 70, '0'), 10) & 1) === 1;
    const pts = [], bulges = [];
    if (verts) {
      verts.forEach(v => {
        pts.push({ x: dNum(v, 10, 0), y: dNum(v, 20, 0) });
        bulges.push(dNum(v, 42, 0));
      });
    } else {
      let cx = null, bg = 0;
      rec.d.forEach(p => {
        if (p[0] === 10) {
          if (cx) { pts.push(cx); bulges.push(bg); }
          cx = { x: parseFloat(p[1]) || 0, y: 0 };
          bg = 0;
        } else if (p[0] === 20 && cx) cx.y = parseFloat(p[1]) || 0;
        else if (p[0] === 42) bg = parseFloat(p[1]) || 0;
      });
      if (cx) { pts.push(cx); bulges.push(bg); }
    }
    return { pts, bulges, closed };
  }

  function tessPoly(pts, bulges, closed, per) {
    const n = pts.length;
    if (!n) return [];
    const out = [pts[0]];
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % n], bg = bulges[i] || 0;
      if (!bg) out.push(b);
      else arcBetween(a, b, bg, per).forEach(p => out.push(p));
    }
    if (closed) out.push({ x: pts[0].x, y: pts[0].y });
    return dedupePts(out);
  }

  /* 插入块：先减基点、再缩放、再旋转、最后平移到插入点 */
  function xformPts(pts, t) {
    const c = Math.cos(t.rot), s = Math.sin(t.rot);
    return pts.map(p => {
      const x = (p.x - t.bx) * t.sx, y = (p.y - t.by) * t.sy;
      return { x: t.ox + x * c - y * s, y: t.oy + x * s + y * c };
    });
  }

  /* 把一个 CAD 实体翻成 {kind, layer, name, parts}；块参照递归展开 */
  function dxfEntToFeats(rec, blocks, depth, per, opts, out) {
    const layer = dGet(rec, 8, '0');
    const nm = (dGet(rec, 2, '') || '').toString().trim();
    const name = nm || layer;
    const P = (x, y) => ({ x: x, y: y });
    const push = (kind, parts) => out.push({ kind: kind, layer: layer, name: name, parts: parts });

    switch (rec.type) {
      case 'POINT':
        push('point', [[P(dNum(rec, 10, 0), dNum(rec, 20, 0))]]);
        break;
      case 'LINE':
        push('line', [[P(dNum(rec, 10, 0), dNum(rec, 20, 0)), P(dNum(rec, 11, 0), dNum(rec, 21, 0))]]);
        break;
      case 'LWPOLYLINE':
      case 'POLYLINE': {
        const pl = polyFromRec(rec, rec.verts);
        if (pl.pts.length < 2) break;
        const pts = tessPoly(pl.pts, pl.bulges, pl.closed, per);
        if (pts.length < 2) break;
        push(pl.closed && pts.length >= 4 ? 'polygon' : 'line', [pts]);
        break;
      }
      case 'CIRCLE': {
        const cx = dNum(rec, 10, 0), cy = dNum(rec, 20, 0), r = dNum(rec, 40, 0);
        if (r > 0) push('polygon', [arcPts(cx, cy, r, 0, Math.PI * 2 - 1e-9, per)]);
        break;
      }
      case 'ARC': {
        const cx = dNum(rec, 10, 0), cy = dNum(rec, 20, 0), r = dNum(rec, 40, 0);
        const a0 = dNum(rec, 50, 0) * D2R, a1 = dNum(rec, 51, 0) * D2R;
        if (r > 0) push('line', [arcPts(cx, cy, r, a0, a1, per)]);
        break;
      }
      case 'ELLIPSE': {
        const cx = dNum(rec, 10, 0), cy = dNum(rec, 20, 0);
        const mx = dNum(rec, 11, 1), my = dNum(rec, 21, 0), ratio = dNum(rec, 40, 1);
        let t0 = dNum(rec, 41, 0), t1 = dNum(rec, 42, Math.PI * 2);
        const full = Math.abs(t1 - t0) >= Math.PI * 2 - 1e-9;
        const sweep = full ? Math.PI * 2 - 1e-9 : t1 - t0;
        const seg = Math.max(24, Math.min(360, Math.ceil(Math.abs(sweep) / (Math.PI / (per || 16)))));
        const pts = [];
        for (let i = 0; i <= seg; i++) {
          const t = t0 + sweep * (i / seg);
          pts.push(P(cx + mx * Math.cos(t) - my * ratio * Math.sin(t), cy + my * Math.cos(t) + mx * ratio * Math.sin(t)));
        }
        push(full ? 'polygon' : 'line', [dedupePts(pts)]);
        break;
      }
      case 'SPLINE': {
        /* 有拟合点就用拟合点，没有就用控制多边形，够画出来就行 */
        const fit = [], ctl = [];
        let cur = null;
        rec.d.forEach(p => {
          if (p[0] === 10) { cur = { x: parseFloat(p[1]) || 0, y: 0 }; ctl.push(cur); }
          else if (p[0] === 20 && cur) cur.y = parseFloat(p[1]) || 0;
          else if (p[0] === 11) { cur = { x: parseFloat(p[1]) || 0, y: 0, fit: true }; fit.push(cur); }
          else if (p[0] === 21 && cur && cur.fit) cur.y = parseFloat(p[1]) || 0;
        });
        const pts = dedupePts(fit.length >= 2 ? fit : ctl);
        if (pts.length >= 2) push('line', [pts]);
        break;
      }
      case 'SOLID':
      case 'TRACE':
      case '3DFACE': {
        const pts = dedupePts([
          P(dNum(rec, 10, 0), dNum(rec, 20, 0)), P(dNum(rec, 11, 0), dNum(rec, 21, 0)),
          P(dNum(rec, 13, 0), dNum(rec, 23, 0)), P(dNum(rec, 12, 0), dNum(rec, 22, 0))
        ]);
        if (pts.length >= 3) push('polygon', [pts.concat([pts[0]])]);
        break;
      }
      case 'TEXT':
      case 'MTEXT': {
        if (!opts.textToPoint) break;
        let txt = (dGet(rec, 1, '') || '').toString();
        rec.d.forEach(p => { if (p[0] === 3) txt += p[1]; });
        txt = txt.replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').trim();
        if (txt) out.push({ kind: 'point', layer: layer, name: txt.slice(0, 250), parts: [[P(dNum(rec, 10, 0), dNum(rec, 20, 0))]] });
        break;
      }
      case 'INSERT': {
        if (depth > 6) break;
        const blkName = (dGet(rec, 2, '') || '').trim();
        const blk = blocks[blkName];
        if (!blk) break;
        const t = {
          ox: dNum(rec, 10, 0), oy: dNum(rec, 20, 0),
          sx: dNum(rec, 41, 1) || 1, sy: dNum(rec, 42, 1) || 1,
          rot: dNum(rec, 50, 0) * D2R,
          bx: dNum(blk.base, 10, 0), by: dNum(blk.base, 20, 0)
        };
        const before = out.length;
        blk.ents.forEach(kid => dxfEntToFeats(kid, blocks, depth + 1, per, opts, out));
        for (let i = before; i < out.length; i++) {
          out[i].parts = out[i].parts.map(pp => xformPts(pp, t));
          if (out[i].layer === '0') out[i].layer = layer;   /* 块里 0 层跟随插入层 */
          out[i].name = out[i].name === '0' ? name : out[i].name;
        }
        break;
      }
      default:
        break;   /* HATCH、DIMENSION、LEADER 这些先不转，会计数提示 */
    }
  }

  function dxfParse(text, opts) {
    const pairs = dxfPairs(text);
    const sec = dxfSections(pairs);
    const res = { units: 0, ver: '', layers: {}, feats: [], skipped: {}, blocks: 0, ents: 0 };

    /* 版本与单位 */
    (sec.HEADER || []).forEach((p, i, arr) => {
      if (p[0] === 9 && String(p[1]).trim() === '$ACADVER' && arr[i + 1]) res.ver = String(arr[i + 1][1]).trim();
      if (p[0] === 9 && String(p[1]).trim() === '$INSUNITS' && arr[i + 1]) res.units = parseInt(arr[i + 1][1], 10) || 0;
    });

    /* 块定义 */
    const blocks = {};
    if (sec.BLOCKS) {
      const recs = dxfRecords(sec.BLOCKS);
      let curName = null, curBase = null, curEnts = null;
      recs.forEach(r => {
        if (r.type === 'BLOCK') {
          curName = (dGet(r, 2, '') || '').trim();
          curBase = r;
          curEnts = [];
        } else if (r.type === 'ENDBLK') {
          if (curName) { blocks[curName] = { base: curBase, ents: dxfGroup(curEnts || []) }; res.blocks++; }
          curName = null; curEnts = null;
        } else if (curEnts) curEnts.push(r);
      });
    }

    const ents = dxfGroup(dxfRecords(sec.ENTITIES || []));
    res.ents = ents.length;
    const feats = [];
    ents.forEach(r => {
      const before = feats.length;
      dxfEntToFeats(r, blocks, 0, opts.seg, opts, feats);
      if (feats.length === before) res.skipped[r.type] = (res.skipped[r.type] || 0) + 1;
    });
    res.feats = feats;
    feats.forEach(f => {
      res.layers[f.layer] = res.layers[f.layer] || { point: 0, line: 0, polygon: 0 };
      res.layers[f.layer][f.kind]++;
    });
    return res;
  }

  /* 多要素 Shapefile：一个记录一个要素，线 / 面可以多段 */
  function buildShpMulti(feats, kind) {
    const recs = [];
    if (kind === 'point') {
      feats.forEach(f => f.parts.forEach(pp => { if (pp.length) recs.push({ name: f.name, parts: [[pp[0]]] }); }));
    } else {
      feats.forEach(f => {
        const parts = [];
        f.parts.forEach(pp => {
          let arr = dedupePts(pp);
          if (kind === 'polygon' && arr.length >= 3) {
            const a0 = arr[0], a1 = arr[arr.length - 1];
            if (Math.abs(a0.x - a1.x) > 1e-12 || Math.abs(a0.y - a1.y) > 1e-12) arr = arr.concat([{ x: a0.x, y: a0.y }]);
          }
          if (arr.length >= (kind === 'polygon' ? 4 : 2)) parts.push(arr);
        });
        if (parts.length) recs.push({ name: f.name, parts: parts });
      });
    }
    if (!recs.length) throw new Error(kind === 'point' ? '没有点要素' : kind === 'line' ? '没有线要素' : '没有面要素（封闭多段线 / 圆 / 多边形的才会算面）');

    /* 面：外环顺时针、内环逆时针（Shapefile 规范），不然 ArcGIS 会把洞当成外环 */
    if (kind === 'polygon') {
      recs.forEach(r => {
        r.parts = r.parts.map((pp, pi) => {
          let s = 0;
          for (let i = 0; i < pp.length - 1; i++) s += pp[i].x * pp[i + 1].y - pp[i + 1].x * pp[i].y;
          const ccw = s > 0;
          if ((pi === 0 && ccw) || (pi > 0 && !ccw)) return pp.slice().reverse();
          return pp;
        });
      });
    }

    const shapeType = kind === 'point' ? 1 : kind === 'line' ? 3 : 5;
    const all = [];
    recs.forEach(r => r.parts.forEach(pp => pp.forEach(p => all.push(p))));
    const bbox = {
      xmin: Math.min.apply(null, all.map(p => p.x)), xmax: Math.max.apply(null, all.map(p => p.x)),
      ymin: Math.min.apply(null, all.map(p => p.y)), ymax: Math.max.apply(null, all.map(p => p.y))
    };
    const contents = recs.map(r => {
      if (kind === 'point') return { bytes: 20, npart: 0, npt: 1, pts: r.parts[0] };
      let npt = 0;
      r.parts.forEach(pp => { npt += pp.length; });
      return { bytes: 44 + 4 * r.parts.length + 16 * npt, npart: r.parts.length, npt: npt, parts: r.parts };
    });
    const shpLen = 100 + contents.reduce((a, c) => a + 8 + c.bytes, 0);
    const shxLen = 100 + contents.length * 8;
    const shp = new Uint8Array(shpLen), shx = new Uint8Array(shxLen);
    const sd = new DataView(shp.buffer), xd = new DataView(shx.buffer);
    [sd, xd].forEach(dv => {
      dv.setInt32(0, 9994, false);
      dv.setInt32(24, (dv === sd ? shpLen : shxLen) / 2, false);
      dv.setInt32(28, 1000, true);
      dv.setInt32(32, shapeType, true);
      dv.setFloat64(36, bbox.xmin, true); dv.setFloat64(44, bbox.ymin, true);
      dv.setFloat64(52, bbox.xmax, true); dv.setFloat64(60, bbox.ymax, true);
    });
    let off = 100;
    contents.forEach((c, i) => {
      sd.setInt32(off, i + 1, false);
      sd.setInt32(off + 4, c.bytes / 2, false);
      sd.setInt32(off + 8, shapeType, true);
      if (kind === 'point') {
        sd.setFloat64(off + 12, c.pts[0].x, true);
        sd.setFloat64(off + 20, c.pts[0].y, true);
      } else {
        let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
        c.parts.forEach(pp => pp.forEach(p => {
          if (p.x < xmin) xmin = p.x; if (p.x > xmax) xmax = p.x;
          if (p.y < ymin) ymin = p.y; if (p.y > ymax) ymax = p.y;
        }));
        sd.setFloat64(off + 12, xmin, true); sd.setFloat64(off + 20, ymin, true);
        sd.setFloat64(off + 28, xmax, true); sd.setFloat64(off + 36, ymax, true);
        sd.setInt32(off + 44, c.npart, true);
        sd.setInt32(off + 48, c.npt, true);
        let k = 0, pOff = off + 52;
        c.parts.forEach(pp => { sd.setInt32(pOff, k, true); pOff += 4; k += pp.length; });
        c.parts.forEach(pp => pp.forEach(p => {
          sd.setFloat64(pOff, p.x, true); sd.setFloat64(pOff + 8, p.y, true); pOff += 16;
        }));
      }
      xd.setInt32(100 + i * 8, off / 2, false);
      xd.setInt32(100 + i * 8 + 4, c.bytes / 2, false);
      off += 8 + c.bytes;
    });

    /* DBF：一条记录一个要素，只有一个 NAME 字段 */
    const enc = new TextEncoder();
    const nameLen = 60, recLen = 1 + nameLen, headLen = 32 + 32 + 1;
    const dbf = new Uint8Array(headLen + recLen * recs.length + 1);
    const dd = new DataView(dbf.buffer);
    const now = new Date();
    dbf[0] = 0x03;
    dbf[1] = now.getFullYear() - 1900; dbf[2] = now.getMonth() + 1; dbf[3] = now.getDate();
    dd.setUint32(4, recs.length, true); dd.setUint16(8, headLen, true); dd.setUint16(10, recLen, true);
    dbf.set(enc.encode('NAME'), 32);
    dbf[32 + 11] = 0x43;
    dbf[32 + 16] = nameLen;
    dbf[headLen - 1] = 0x0D;
    recs.forEach((r, i) => {
      const o = headLen + i * recLen;
      dbf[o] = 0x20;
      let bytes = enc.encode(r.name || 'F' + (i + 1));
      if (bytes.length > nameLen) {
        bytes = bytes.slice(0, nameLen);
        while (bytes.length && (bytes[bytes.length - 1] & 0xC0) === 0x80) bytes = bytes.slice(0, -1);
      }
      dbf.set(bytes, o + 1);
      for (let k = bytes.length; k < nameLen; k++) dbf[o + 1 + k] = 0x20;
    });
    dbf[dbf.length - 1] = 0x1A;
    return { shp: shp, shx: shx, dbf: dbf, count: recs.length, bbox: bbox };
  }

  function dxfSHPUI(root) {
    const pick = el('input');
    pick.type = 'file';
    pick.accept = '.dxf,.dwg,.DXF,.DWG,text/plain,application/octet-stream';
    const info = el('div');
    const layerBox = el('div');
    const preview = el('div');
    const log = el('div');

    const xchk = el('input'); xchk.type = 'checkbox';
    const tchk = el('input'); tchk.type = 'checkbox'; tchk.checked = true;
    const segIn = textField('圆 / 弧每圈分几段', '48', '48', 'number');
    const labOf = (cb, txt) => { const l = el('label', 'lab'); l.append(cb, document.createTextNode(' ' + txt)); return l; };

    /* 坐标系设置：大地基准 × 投影 × 带号 / 中央子午线，外加单位与带号前缀的处理 */
    const DATUM = {
      cgcs2000: { nm: 'CGCS2000', short: 'CGCS2000', geo: WKT_GEOG.cgcs2000, epsg: 4490 },
      xian80: { nm: '西安 80', short: 'Xian1980', geo: WKT_GEOG.xian80, epsg: 4610 },
      bj54: { nm: '北京 54', short: 'Beijing1954', geo: WKT_GEOG.bj54, epsg: 4214 },
      wgs84: { nm: 'WGS84', short: 'WGS84', geo: WKT_GEOG.wgs84, epsg: 4326 }
    };
    const datumSel = selectField('大地基准', [
      { value: 'cgcs2000', label: 'CGCS2000（2000 国家大地坐标）' },
      { value: 'xian80', label: '西安 80' },
      { value: 'bj54', label: '北京 54' },
      { value: 'wgs84', label: 'WGS84' },
      { value: 'custom', label: '自定义（粘贴 WKT）' }
    ], 'cgcs2000');
    const projSel = selectField('投影', [
      { value: 'gk3', label: '高斯-克吕格 3 度带' },
      { value: 'gk6', label: '高斯-克吕格 6 度带' },
      { value: 'utm', label: 'UTM（北半球）' },
      { value: 'geo', label: '经纬度（不投影）' }
    ], 'gk3');
    const zoneIn = textField('带号', '39', '39', 'number');
    const cmIn = textField('中央子午线（°E）', '117', '117', 'number');
    const yzSel = selectField('东坐标里的带号', [
      { value: 'auto', label: '自动判断（看数据里有没有 8 位前缀）' },
      { value: 'keep', label: '确实带带号，原样导出，prj 写带号前缀' },
      { value: 'strip', label: '带带号，导出时去掉（X − 带号×10⁶）' },
      { value: 'plain', label: '不带带号，prj 假东写 500000' }
    ], 'auto');
    const unitSel = selectField('图纸长度单位', [
      { value: '1', label: '按图纸原值（当作米）' },
      { value: '0.001', label: '毫米 → 米' },
      { value: '0.01', label: '厘米 → 米' },
      { value: '0.0254', label: '英寸 → 米' }
    ], '1');
    const customWkt = area('自定义 WKT（QGIS / epsg.io 复制来的 .prj 原文，会原样写进 .prj）', 'PROJCS["…"]', 4);
    const prjChk = el('input');
    prjChk.type = 'checkbox';
    prjChk.checked = true;
    const crsInfo = note('');
    const prjPrev = outArea('将写进 .prj 的内容（可复制，QGIS / ArcGIS 都能直接认）', 5);

    function cmOfZone(z, pr) {
      if (!isFinite(z)) return NaN;
      if (pr === 'gk3') return z * 3;
      if (pr === 'gk6') return z * 6 - 3;
      return z * 6 - 183;
    }
    function zoneOfCm(cm, pr) {
      if (!isFinite(cm)) return NaN;
      if (pr === 'gk3') return Math.round(cm / 3);
      if (pr === 'gk6') return Math.round((cm + 3) / 6);
      return Math.round((cm + 183) / 6);
    }
    function unitK() { return parseFloat(unitSel.sel.value) || 1; }

    /* 东坐标是不是 8 位（带号前缀）：抽前 400 个点看中位数 */
    function hasZonePrefix() {
      const k = unitK(), sw = xchk.checked, vals = [];
      activeFeats().forEach(f => f.parts.forEach(pp => pp.forEach(p => {
        if (vals.length < 400) vals.push(Math.abs((sw ? p.y : p.x) * k));
      })));
      if (!vals.length) return false;
      vals.sort((a, b) => a - b);
      return vals[Math.floor(vals.length / 2)] > 1e6;
    }

    function crsPlan() {
      const dk = datumSel.sel.value, pr = projSel.sel.value;
      const unit = unitK();
      /* 这两个框是给手填的，一旦被清空（或者粘进非数字），下面按 NaN 算就会写出
         「第 -27 带 · 中央子午线 NaN°E」这种坐标系的 .prj，GIS 里直接打不开。
         所以这里先互相兜一层，再兜成 3 度带 39 带（117°E）。 */
      let zone = parseInt(zoneIn.input.value, 10);
      let cm = parseFloat(cmIn.input.value);
      if (!isFinite(cm) && isFinite(zone)) cm = cmOfZone(zone, pr);
      if (!isFinite(zone) && isFinite(cm)) zone = zoneOfCm(cm, pr);
      if (!isFinite(zone) || zone < 1 || zone > 60) {
        zone = isFinite(cm) ? Math.min(60, Math.max(1, Math.round(zoneOfCm(cm, pr)))) : (pr === 'utm' ? 50 : 39);
        if (!isFinite(zone) || zone < 1 || zone > 60) zone = pr === 'utm' ? 50 : 39;
      }
      if (!isFinite(cm)) cm = cmOfZone(zone, pr);
      if (!isFinite(cm)) cm = pr === 'utm' ? zone * 6 - 183 : 117;
      if (dk === 'custom') {
        const wkt = customWkt.ta.value.trim();
        return {
          wkt: wkt, label: wkt ? '自定义 WKT' : '自定义', epsg: '', unit: unit,
          strip: false, zone: NaN, plane: pr !== 'geo',
          note: wkt ? '按你粘的 WKT 写，坐标不做任何换算（除单位）' : '还没粘 WKT'
        };
      }
      const D = DATUM[dk];
      if (pr === 'geo') {
        return {
          wkt: D.geo, label: D.nm + ' · 经纬度', epsg: String(D.epsg), unit: unit,
          strip: false, zone: NaN, plane: false, note: '经纬度不用带号，也不用中央子午线'
        };
      }
      const mode = yzSel.sel.value;
      const dataHasPrefix = hasZonePrefix();
      const pref = mode === 'auto' ? dataHasPrefix : (mode === 'keep' || mode === 'strip');
      const strip = mode === 'strip';
      /* 选「确实带带号」但图纸里其实是 6 位（没前缀）：光把 .prj 的假东写成 39 500 000 不够——
         数据本身还是 448481，GIS 里会落在偏西 39 000 000 m 的地方，看上去依然是「没带号」。
         这种时候导出要真把带号补进 X。 */
      const addPrefix = mode === 'keep' && !dataHasPrefix;
      const fe = (pr !== 'utm' && pref && !strip) ? 500000 + zone * 1e6 : 500000;
      const band = pr === 'utm' ? 'UTM 第 ' + zone + ' 带（北半球）'
        : (pr === 'gk3' ? '高斯 3 度带 第 ' + zone + ' 带' : '高斯 6 度带 第 ' + zone + ' 带');
      const nm = D.short + (pr === 'utm' ? '_UTM_Zone_' + zone + 'N'
        : (pr === 'gk3' ? '_3_Degree_GK' : '_6_Degree_GK') + (fe > 1e6 ? '_Zone_' + zone : '_CM_' + cm + 'E'));
      const wkt = 'PROJCS["' + nm + '",' + D.geo + ',PROJECTION["'
        + (pr === 'utm' ? 'Transverse_Mercator' : 'Gauss_Kruger') + '"],PARAMETER["False_Easting",' + fe + '.0],'
        + 'PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",' + cm + '],'
        + 'PARAMETER["Scale_Factor",' + (pr === 'utm' ? '0.9996' : '1.0') + '],'
        + 'PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]';
      const epsg = (pr === 'utm' && dk === 'wgs84') ? String(32600 + zone) : '';
      let note = !pref ? '东坐标没有带号，假东写 500000'
        : strip ? '东坐标保留带号，导出时减 ' + zone + '000000（假东 500000）'
          : addPrefix ? '图纸里是 6 位不带号，导出时补上 ' + zone + ' 带前缀（X + ' + (zone * 1e6) + '），假东写 ' + fe
            : '东坐标保留带号前缀，假东写 ' + fe;
      if (!isFinite(cm) || Math.abs(cm) > 180) {
        note += '；中央子午线超出 ±180°，带号多半填错了';
      } else if (pr === 'gk3' && Math.abs(cm / 3 - Math.round(cm / 3)) > 1e-9) {
        note += '；注意 ' + cm + '°E 不是 3 度带整带中央子午线（' + (Math.floor(cm / 3) * 3) + ' / ' + (Math.ceil(cm / 3) * 3) + '），按自定义子午线写';
      }
      return {
        wkt: wkt, name: nm,
        label: D.nm + ' · ' + band + ' · 中央子午线 ' + cm + '°E', epsg: epsg, unit: unit,
        strip: strip, addPrefix: addPrefix, noPrefix: !dataHasPrefix, zone: zone, plane: true, note: note
      };
    }

    let parsed = null, picked = new Set(), fileName = '';

    function headerInfo(msg, kind) {
      info.textContent = '';
      if (!msg) return;
      const box = el('div', kind === 'bad' ? 'drop on' : '');
      box.style.padding = kind === 'bad' ? '14px' : '0';
      box.style.border = kind === 'bad' ? '1.5px solid var(--line)' : 'none';
      box.style.borderRadius = '12px';
      box.style.textAlign = 'left';
      box.innerHTML = msg;
      info.append(box);
    }

    /* ---- 在页面里直接解 DWG（LibreDWG WASM，用户点同意才加载） ----
       为什么默认不做：LibreDWG 对代理对象（天正之类）、外部参照、非 Z 拉伸的 OCS 还原不全，
       而且错了不报错——一份「看着能开、坐标却是错的」数据比不做更糟。所以这条路只在用户明确要求时走，
       解完把警告写在结果旁边，并保留 ①（CAD 另存 DXF）②（ODA 批转）两条可靠路。 */
    const LD_CDN = 'https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.9.17/';
    let ldP = null;
    function loadLibreDwg(onMsg) {
      if (window.__ttLibreDwg) return Promise.resolve(window.__ttLibreDwg);
      if (ldP) return ldP;
      ldP = (async () => {
        if (onMsg) onMsg('正在下 LibreDWG 解码包（首次约 8MB）…');
        /* 只有 ESM 构建能直接用：它自己会去 CDN 拉 wasm 内核，且跨域模块要求 CDN 带 CORS（jsdelivr 有） */
        const mod = await import(LD_CDN + 'dist/libredwg-web.js');
        if (onMsg) onMsg('正在初始化 WASM 内核（约 7.7MB，手机上慢一点）…');
        const inst = await mod.LibreDwg.create(LD_CDN + 'wasm');
        window.__ttLibreDwg = inst;
        return inst;
      })().catch(e => { ldP = null; throw e; });
      return ldP;
    }

    function askDwgDecode(onYes) {
      const mask = el('div', 'mask');
      const sheet = el('div', 'sheet');
      const head = el('div', 'sheet-head');
      head.append(el('b', '', '在页面里直接解这个 DWG？'));
      const x = el('button', 'sheet-x', '×');
      head.append(x);
      const body = el('div', 'sheet-sub');
      body.innerHTML = '会从 CDN 下 <strong>LibreDWG</strong>（WASM 内核 7.7MB 加加载器，共约 8MB，只下这一次，文件本身不出本机）。<br><br>'
        + '<strong>解出来可能是错的，而且不报错</strong>——这点得说清楚：<br>'
        + '· 代理对象（天正 / Civil 3D / 探索者二次开发画的）几何全丢，可能只剩轴网；<br>'
        + '· 外部参照不会合进来；<br>'
        + '· 非 Z 轴拉伸方向的 OCS 可能没转，图上偏几十米你也看不出来。<br><br>'
        + 'LibreDWG 是 <strong>GPL-3.0</strong>：本页只是按需加载、不修改它；你要是打算对外分发这个页面，建议自托管它的文件并附源码。';
      const foot = el('div', 'sheet-foot');
      function kill() { mask.remove(); document.removeEventListener('keydown', onEsc); }
      function onEsc(e) { if (e.key === 'Escape') kill(); }
      x.addEventListener('click', kill);
      document.addEventListener('keydown', onEsc);
      foot.append(
        btn('我知道，开始解', () => { kill(); onYes(); }, 'primary'),
        btn('算了，走 ①②', kill, 'ghost')
      );
      sheet.append(head, body, foot);
      mask.append(sheet);
      document.body.append(mask);
    }

    function buildLayers() {
      layerBox.textContent = '';
      if (!parsed) return;
      const names = Object.keys(parsed.layers).sort();
      picked = new Set(names);
      const t = table(['导出', '图层', '点', '线', '面'], names.map(nm2 => {
        const L = parsed.layers[nm2];
        return ['', nm2, String(L.point), String(L.line), String(L.polygon)];
      }), [1]);
      t.querySelectorAll('tbody tr').forEach((tr, i) => {
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = true;
        cb.addEventListener('change', () => {
          if (cb.checked) picked.add(names[i]); else picked.delete(names[i]);
          renderPreview();
        });
        tr.firstElementChild.append(cb);
      });
      layerBox.append(el('div', 'sep'), TT.lab('图层（取消勾选就整层不要）'), t,
        btns(btn('全选', () => { t.querySelectorAll('input[type=checkbox]').forEach((c, i) => { c.checked = true; picked.add(names[i]); }); renderPreview(); }, 'ghost'),
          btn('全不选', () => { t.querySelectorAll('input[type=checkbox]').forEach((c, i) => { c.checked = false; picked.delete(names[i]); }); renderPreview(); }, 'ghost')));
    }

    function activeFeats() {
      if (!parsed) return [];
      return parsed.feats.filter(f => picked.has(f.layer));
    }

    function renderPreview() {
      preview.textContent = '';
      log.textContent = '';
      if (!parsed) return;
      const feats = activeFeats();
      const cnt = { point: 0, line: 0, polygon: 0 };
      feats.forEach(f => cnt[f.kind]++);
      preview.append(table(['类型', '要素数', '说明'], [
        ['点', String(cnt.point), '点实体、文字（文字转点）'],
        ['线', String(cnt.line), '直线、开口多段线、圆弧、样条'],
        ['面', String(cnt.polygon), '闭合多段线、圆、椭圆、填充边界面']
      ], [0]));
      const sample = feats.slice(0, 8).map(f => [f.kind === 'point' ? '点' : f.kind === 'line' ? '线' : '面', f.layer,
        (f.name && f.name !== '0') ? f.name : '未命名',
        (f.parts[0] || []).length + ' 点' + (f.parts.length > 1 ? ' / ' + f.parts.length + ' 段' : '')]);
      if (sample.length) preview.append(table(['类型', '图层', '名称', '顶点'], sample, [2]));
      syncCrs();
      const skipped = Object.keys(parsed.skipped || {}).filter(k => tchk.checked || (k !== 'TEXT' && k !== 'MTEXT'));
      if (skipped.length) {
        log.append(note('这些实体暂不转换（' + skipped.map(k => k + ' × ' + parsed.skipped[k]).join('、') + '）：HATCH 填充、DIMENSION 标注、LEADER 引线这类需要另做解析，需要的话我可以再加。'));
      }
    }

    function parseText(text, nm) {
      fileName = nm || 'drawing';
      try {
        parsed = dxfParse(text, { seg: Math.max(6, Math.min(240, parseInt(segIn.input.value, 10) || 48)), textToPoint: tchk.checked });
      } catch (e) {
        parsed = null;
        headerInfo('DXF 解析失败：' + e.message, 'bad');
        layerBox.textContent = ''; preview.textContent = '';
        return;
      }
      const un = DXF_UNITS[parsed.units] || ('代码 ' + parsed.units);
      headerInfo('已读取 <strong>' + fileName + '</strong>：DXF ' + (parsed.ver || '版本未标注')
        + '，单位 ' + un + '，编码 ' + (lastEnc || 'UTF-8') + '，实体 ' + parsed.ents + ' 个，块定义 ' + parsed.blocks + ' 个，'
        + '转出要素 ' + parsed.feats.length + ' 个、图层 ' + Object.keys(parsed.layers).length + ' 个。');
      buildLayers();
      renderPreview();
    }

    /* DXF 编码：以「字节」为准，$DWGCODEPAGE 只当解释用。
       GBK 中文（如「中」= D6 D0）几乎必然让严格 UTF-8 解码失败；反过来 UTF-8 字节用 GBK 解永远不报错，
       所以「严格 UTF-8 能不能过」才是可靠判据，而 $DWGCODEPAGE 常被人改错（另存成 UTF-8 却没改这行）。 */
    function decodeDxf(buf) {
      const probe = new TextDecoder('iso-8859-1').decode(buf.slice(0, Math.min(buf.length, 80000)));
      const m = probe.match(/\$DWGCODEPAGE\s*3\s*([A-Za-z0-9_\-]+)/);
      const cp = m ? m[1].toUpperCase() : '';
      const tryDec = (enc, fatal) => {
        try { return new TextDecoder(enc, { fatal: !!fatal }).decode(buf); } catch (e) { return null; }
      };
      const u8 = tryDec('utf-8', true);
      if (u8 != null) {
        const note = (cp && !/UTF/.test(cp)) ? '（文件里写的是 ' + cp + '，字节其实是 UTF-8）' : '';
        return { txt: u8, enc: 'UTF-8' + note };
      }
      const cjkOf = s => {
        let n = 0;
        for (let i = 0; i < s.length && i < 400000; i++) {
          const c = s.charCodeAt(i);
          if (c >= 0x4e00 && c <= 0x9fff) n++;
        }
        return n;
      };
      const g = tryDec('gbk');
      if (g != null) {
        /* 声明 1252/8859 的文件偶尔其实存的是 GBK（工具有人改错）：谁解出来的汉字多就信谁 */
        if (/(1252|8859)/.test(cp)) {
          const w = tryDec('windows-1252');
          if (w != null && cjkOf(g) > cjkOf(w)) return { txt: g, enc: 'GBK（文件里写 ' + cp + '，但中文只有按 GBK 才读得对）' };
          if (w != null) return { txt: w, enc: 'Windows-1252（$DWGCODEPAGE = ' + cp + '）' };
        }
        return { txt: g, enc: 'GBK' + (/936|GBK|GB2312/.test(cp) ? '（$DWGCODEPAGE = ' + cp + '）' : '（自动判断：不是合法 UTF-8）') };
      }
      return { txt: new TextDecoder('utf-8').decode(buf), enc: 'UTF-8（有些字节解不了，中文可能乱码）' };
    }

    function parseBuf(buf, nm) {
      /* 先看文件头，DWG 是二进制，直接给可操作的提示 */
      const head = String.fromCharCode.apply(null, buf.slice(0, 6));
      if (/^AC10|^AC1/.test(head)) {
        const key = head.slice(0, 6);
        const ver = DWG_VERS[key] || '未知版本';
        parsed = null; lastText = ''; layerBox.textContent = ''; preview.textContent = '';
        headerInfo('<strong>这是二进制 DWG（' + key + ' = AutoCAD ' + ver + '），默认不直接解。</strong><br><br>'
          + '默认不在页面里解，原因不是「跑不起来」，是<strong>跑起来之后不敢用</strong>：代理对象（天正 / Civil 3D / 探索者二次开发画的）在 DWG 里是私有块，第三方解码器只看到一个占位、几何全丢；'
          + '外部参照不会合进来；非 Z 轴拉伸方向的 OCS 容易漏变换——这几类错了也不报错，图上偏几十米你从界面看不出来。'
          + '真想现场试，用下面那个按钮（要你点头才加载 LibreDWG WASM），但结果请拿 CAD / ODA 转的 DXF 复核。<br><br>'
          + '可靠的路还是这两条：<br>'
          + '① <strong>CAD 里另存为 DXF</strong>：文件 → 另存为 → 类型选 <code>AutoCAD 2018 DXF (*.dxf)</code>（低版本也行，R12 以上都支持），'
          + '再把这个 dxf 拖进来。<strong>不用炸开块</strong>，本工具会自己展开块参照；坐标、图层都原样保留。<br>'
          + '② 批量转换用 <strong>ODA File Converter</strong>（免费），选 DWG → DXF，一次转一批；'
          + '或下配套的 <a class="lnk" href="../dwg2dxf/DWG转DXF.zip' + VQ + '" download>DWG转DXF.zip</a>'
          + '（三个文件打一包，解压后把文件夹拖到 BAT 上，它调的就是 ODA；玩法见包里的 说明.md）。想单下：'
          + '<a class="lnk" href="../dwg2dxf/DWG转DXF.bat' + VQ + '" download>DWG转DXF.bat</a> / '
          + '<a class="lnk" href="../dwg2dxf/convert.ps1' + VQ + '" download>convert.ps1</a> / '
          + '<a class="lnk" href="../dwg2dxf/说明.md' + VQ + '">说明.md</a>。<br>'
          + '③ 转出来的 DXF 中文不会乱码：本工具按<b>文件字节</b>自动判 UTF-8 / GBK，不看文件头 '
          + '<code>$DWGCODEPAGE</code> 的自述（实测有声明 936、其实存成 UTF-8 的图）。', 'bad');
        /* 用户明确要求才走这条路：先弹确认，再下 ~8MB 的 LibreDWG */
        const tryWrap = el('div');
        tryWrap.style.cssText = 'margin:10px 0 2px';
        const tryMsg = el('p', 'note', '');
        const tryArea = btns(btn('在页面里试解这个 DWG（约 8MB，先确认）', () => askDwgDecode(async () => {
          tryBtn.disabled = true;
          tryMsg.textContent = '准备中…';
          try {
            const lib = await loadLibreDwg(t => { tryMsg.textContent = t; });
            tryMsg.textContent = '正在解 ' + key + '…';
            const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
            const out = lib.dwg_write_dxf(ab);
            if (!out || !out.length) {
              tryMsg.textContent = '⚠ 解不出来（文件可能损坏或版本太新）。走上面 ①/② 那两条路。';
              tryBtn.disabled = false;
              return;
            }
            const dec2 = decodeDxf(out);
            /* 结果说明写进 log：parseText 会重刷顶部提示区，写在 tryMsg 里会被冲掉 */
            const okMsg = 'LibreDWG 现解：' + Math.round(out.length / 1024) + ' KB DXF（' + dec2.enc + '），下面按 DXF 同一套解析。';
            parseText(dec2.txt, String(nm || key).replace(/\.dwg$/i, '') + '.dwg→dxf');
            log.append(
              note(okMsg),
              note('⚠ 这份是现解的：代理对象缺失、外部参照没合进来、OCS 方向可能偏差，错了不会报错。'
                + '正式用请拿 CAD 或 ODA 转的 DXF 复核一遍。')
            );
          } catch (e) {
            tryMsg.textContent = '⚠ 没解成：' + (e && e.message ? e.message : e)
              + '（网络不通或 CDN 被挡时下不了这 8MB，就用 ①②）';
            tryBtn.disabled = false;
          }
        }), 'primary'));
        const tryBtn = tryArea.querySelector('button');
        tryWrap.append(tryArea, tryMsg);
        info.append(tryWrap);
        return;
      }
      const dec = decodeDxf(buf);
      const txt = dec.txt;
      lastText = txt;
      lastEnc = dec.enc;
      if (/^AutoCAD Binary DXF/.test(txt)) {
        lastText = '';
        headerInfo('这是<strong>二进制 DXF</strong>，请回 CAD 里另存为 <code>ASCII DXF</code>（另存为时去掉「二进制 DXF」选项）。', 'bad');
        return;
      }
      if (!/^\s*0\s*\r?\n\s*SECTION/m.test(txt.slice(0, 4000)) && !/ENTITIES/.test(txt.slice(0, 20000))) {
        headerInfo('这个文件里没找到 DXF 的 SECTION / ENTITIES 标记，可能不是 DXF，或者文件被截断了。', 'bad');
        return;
      }
      parseText(txt, nm);
    }

    pick.addEventListener('change', async () => {
      const f = pick.files && pick.files[0];
      if (!f) return;
      parseBuf(new Uint8Array(await f.arrayBuffer()), f.name);
    });
    let lastText = '';
    let lastEnc = '';   /* 上一次按什么编码读的，显示在提示行里 */
    tchk.addEventListener('change', () => { if (lastText) parseText(lastText, fileName); });
    segIn.input.addEventListener('change', () => { if (lastText) parseText(lastText, fileName); });

    const dz = el('div', 'drop');
    dz.textContent = '把 .dxf（或 .dwg）拖到这里，或点上面「选择 DXF / DWG 文件」';
    ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('on'); }));
    dz.addEventListener('drop', async e => {
      const f = (e.dataTransfer.files || [])[0];
      if (!f) return;
      parseBuf(new Uint8Array(await f.arrayBuffer()), f.name);
    });

    /* 粘贴 DXF 文本（调试 / 小文件方便） */
    const paste = area('或者把 DXF 文本粘进来（纯文本 DXF 才行）', '0\nSECTION\n2\nENTITIES\n...', 4);
    const pasteBtn = btn('解析这段文本', () => {
      lastText = paste.ta.value;
      lastEnc = '粘贴文本';
      if (!lastText.trim()) { headerInfo('先把 DXF 内容粘进框里', 'bad'); return; }
      parseText(lastText, '粘贴内容.dxf');
    }, 'ghost');

    const expBtn = btn('导出 SHP（zip）', () => {
      if (!parsed) { headerInfo('先选一个 DXF 文件', 'bad'); return; }
      const feats = activeFeats();
      if (!feats.length) { headerInfo('勾选的图层里没有可导出的要素', 'bad'); return; }
      const plan = crsPlan();
      if (prjChk.checked && !plan.wkt) { headerInfo('坐标系还没设好：自定义模式要先粘一段 WKT', 'bad'); return; }
      /* 图纸里 X 本来就只有 6 位，还选「导出时去掉带号」→ 会减出负数，这种结果没有任何意义，直接拦下 */
      if (plan.strip && plan.noPrefix) {
        headerInfo('图纸里的东坐标只有 6 位、没有带号，选「带带号，导出时去掉」会减成负数。'
          + '要么改成「确实带带号，原样导出」（导出时自动补 ' + plan.zone + ' 带前缀），要么改成「不带带号」。', 'bad');
        return;
      }
      const prj = prjChk.checked ? plan.wkt : '';
      const enc = new TextEncoder();
      const files = [];
      const summary = [];
      const swap = xchk.checked;
      /* shift > 0：减带号；shift < 0：补带号（选了「确实带带号」但图纸是 6 位的）*/
      const k = plan.unit;
      const shift = plan.strip ? plan.zone * 1e6 : (plan.addPrefix ? -plan.zone * 1e6 : 0);
      const prep = kind => {
        let n = 0;
        const list = feats.filter(f => f.kind === kind).map(f => ({
          name: (f.name && f.name !== '0') ? f.name : '未命名' + (++n),
          parts: f.parts.map(pp => pp.map(p => {
            const x0 = (swap ? p.y : p.x) * k, y0 = (swap ? p.x : p.y) * k;
            return { x: x0 - shift, y: y0 };
          }))
        }));
        return list;
      };
      try {
        [['points', 'point'], ['lines', 'line'], ['polygons', 'polygon']].forEach(([base, kind]) => {
          const list = prep(kind);
          if (!list.length) return;
          const shp = buildShpMulti(list, kind);
          files.push({ name: base + '.shp', data: shp.shp });
          files.push({ name: base + '.shx', data: shp.shx });
          files.push({ name: base + '.dbf', data: shp.dbf });
          files.push({ name: base + '.cpg', data: enc.encode('UTF-8') });
          if (prj) files.push({ name: base + '.prj', data: enc.encode(prj) });
          summary.push(base + '（' + shp.count + ' 个' + (kind === 'point' ? '点' : kind === 'line' ? '条线' : '个面') + '）');
        });
      } catch (e) {
        headerInfo('导出失败：' + e.message, 'bad');
        return;
      }
      const blob = zipStore(files);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (fileName.replace(/\.[^.]+$/, '') || 'drawing') + '_' + (plan.name || 'shp') + '-shp.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      headerInfo('已导出 <strong>' + summary.join('、') + '</strong>'
        + (prj ? '，坐标系 <b>' + plan.label + '</b>' + (plan.epsg ? '（EPSG ' + plan.epsg + '）' : '') : '，没写 .prj（在 GIS 里记得手动指定坐标系）')
        + (shift > 0 ? '，东坐标已减 ' + shift + '（去带号）' : shift < 0 ? '，东坐标已补 ' + plan.zone + ' 带前缀（+' + (-shift) + '）' : '')
        + (k !== 1 ? '，坐标已按 ' + unitSel.sel.selectedOptions[0].textContent + ' 换算' : '')
        + '。zip 里每个图层是标准四件套：.shp 几何、.shx 索引、.dbf 属性（NAME = 图层里的名称/文字）、.prj 坐标系，外加 .cpg 说明中文编码。');
    }, 'primary');

    let lastProj = projSel.sel.value;
    function syncCrs() {
      const dk = datumSel.sel.value, pr = projSel.sel.value;
      if (pr !== lastProj) {
        lastProj = pr;
        const z = zoneOfCm(parseFloat(cmIn.input.value), pr);
        if (isFinite(z) && z >= 1 && z <= 60) zoneIn.input.value = String(z);
        const cm = cmOfZone(parseInt(zoneIn.input.value, 10), pr);
        if (isFinite(cm)) cmIn.input.value = String(cm);
      }
      const isCustom = dk === 'custom', isGeo = pr === 'geo';
      customWkt.style.display = isCustom ? '' : 'none';
      const showZone = !isCustom && !isGeo;
      zoneIn.style.display = showZone ? '' : 'none';
      cmIn.style.display = showZone ? '' : 'none';
      yzSel.style.display = (isCustom || isGeo || pr === 'utm') ? 'none' : '';
      const plan = crsPlan();
      if (!plan.wkt) {
        crsInfo.innerHTML = '<b>坐标系还没设好</b>：自定义模式要么粘一段 WKT，要么换回内置的大地基准。';
      } else {
        crsInfo.innerHTML = '<b>' + plan.label + '</b>' + (plan.epsg ? '（EPSG ' + plan.epsg + '）' : '')
          + '<br>' + (plan.plane ? '投影坐标，单位米' : '地理坐标，单位度') + '；' + plan.note
          + (prjChk.checked ? '' : '；<b>已关掉 .prj</b>，只出几何');
      }
      prjPrev.ta.value = prjChk.checked ? (plan.wkt || '') : '';
      prjPrev.style.display = prjChk.checked ? '' : 'none';
    }
    /* 两个框互推：改带号算子午线，改子午线算带号，顺便夹到合法范围，粘错了也不会算出离谱的值 */
    zoneIn.input.addEventListener('change', () => {
      const pr = projSel.sel.value;
      let z = parseInt(zoneIn.input.value, 10);
      if (isFinite(z)) {
        z = Math.min(60, Math.max(1, z));
        zoneIn.input.value = String(z);
        cmIn.input.value = String(cmOfZone(z, pr));
      } else {
        zoneIn.input.value = String(zoneOfCm(parseFloat(cmIn.input.value), pr) || 1);
      }
      syncCrs();
    });
    cmIn.input.addEventListener('change', () => {
      const pr = projSel.sel.value;
      let cm = parseFloat(cmIn.input.value);
      if (isFinite(cm)) {
        while (cm > 180) cm -= 360;
        while (cm < -180) cm += 360;
        cm = Math.round(cm * 1e6) / 1e6;
        cmIn.input.value = String(cm);
        const z = zoneOfCm(cm, pr);
        if (isFinite(z) && z >= 1 && z <= 60) zoneIn.input.value = String(z);
      }
      syncCrs();
    });
    [datumSel.sel, projSel.sel, yzSel.sel, unitSel.sel].forEach(s => s.addEventListener('change', syncCrs));
    customWkt.ta.addEventListener('input', syncCrs);
    prjChk.addEventListener('change', syncCrs);
    xchk.addEventListener('change', syncCrs);

    pick.style.display = 'none';
    const pickBtn = btn('选择 DXF / DWG 文件', () => pick.click(), 'primary');
    const fn = el('span', 'note', '还没选文件');
    pick.addEventListener('change', () => { fn.textContent = (pick.files && pick.files[0]) ? pick.files[0].name : '还没选文件'; });

    root.append(row(pickBtn, fn), pick, dz, paste, btns(pasteBtn), info, layerBox, preview, log,
      el('div', 'sep'), TT.lab('导出设置'),
      row(labOf(xchk, 'X / Y 互换（有些图纸把北坐标写在 X）'), labOf(tchk, 'TEXT / MTEXT 文字转成点（NAME 存文字）')),
      row(segIn), el('div', 'sep'), TT.lab('坐标系设置（写进 .prj，也决定要不要换算坐标）'),
      row(datumSel, projSel), row(zoneIn, cmIn), row(yzSel, unitSel),
      row(labOf(prjChk, '写 .prj（关掉就只出几何，坐标系由 GIS 里手动指定）')),
      customWkt, crsInfo, prjPrev, btns(expBtn),
      note('本工具读的是 <strong>ASCII DXF</strong>（R12 – 2018）。支持的点：POINT、TEXT、MTEXT；线：LINE、LWPOLYLINE、POLYLINE、ARC、SPLINE；'
        + '面：闭合多段线、CIRCLE、ELLIPSE、SOLID、3DFACE；块参照（INSERT）会自动按插入点、比例、旋转展开，多层嵌套也行。<br>'
        + '闭合多段线按「面」出，开口的按「线」出，所以一份图纸可能同时导出 points / lines / polygons 三个图层。<br>'
        + '导出坐标只做上面两项处理（单位换算、去带号），<strong>不做投影换算</strong>——需要换带、四参数 / 七参数，先在「坐标系互转」里算好再贴回来。<br>'
        + '.prj 只写投影参数，不会改动坐标本身；关掉 .prj 就只出几何，坐标原样。'));
    syncCrs();
  }


  /* ---------- 房贷月供 + 个税（综合所得 / 年终奖） ---------- */
  const TAX_YEAR = [[36000, 0.03, 0], [144000, 0.1, 2520], [300000, 0.2, 16920], [420000, 0.25, 31920],
    [660000, 0.3, 52920], [960000, 0.35, 85920], [Infinity, 0.45, 181920]];
  const TAX_MONTH = [[3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660],
    [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160]];

  function taxOf(income, tab) {
    for (const t of tab) if (income <= t[0]) return Math.max(0, income * t[1] - t[2]);
    return 0;
  }
  function rateOf(income, tab) {
    for (const t of tab) if (income <= t[0]) return t[1];
    return 0.45;
  }
  const yuan = n => (Math.round(n * 100) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function loanTaxUI(root) {
    /* ===== 房贷 ===== */
    const price = textField('房款总价（万元）', '300', '300', 'number');
    const down = textField('首付比例（%）', '30', '30', 'number');
    const years = textField('贷款年限（年）', '30', '30', 'number');
    const rate = textField('年利率（%）', '3.1', '3.1', 'number');
    const kind = selectField('还款方式', [
      { value: 'eq', label: '等额本息（每月一样多）' },
      { value: 'pr', label: '等额本金（每月递减）' }
    ], 'eq');
    const loanOut = el('div');
    const loanTable = el('div');
    let loanRows = [];

    function calcLoan() {
      const total = Math.max(0, parseFloat(price.input.value) || 0) * 10000;
      const dp = Math.max(0, Math.min(100, parseFloat(down.input.value) || 0)) / 100;
      const n = Math.max(1, Math.round((parseFloat(years.input.value) || 1) * 12));
      const i = Math.max(0, parseFloat(rate.input.value) || 0) / 100 / 12;
      const P = total * (1 - dp);
      if (!P) { loanOut.textContent = ''; loanTable.textContent = ''; return; }
      loanRows = [];
      let first, last, sumInt = 0;
      if (kind.sel.value === 'eq') {
        const m = i === 0 ? P / n : P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
        first = last = m;
        let bal = P;
        for (let k = 1; k <= n; k++) {
          const int = bal * i, pri = m - int;
          bal = Math.max(0, bal - pri);
          sumInt += int;
          loanRows.push([k, yuan(m), yuan(pri), yuan(int), yuan(bal)]);
        }
      } else {
        const pri = P / n;
        let bal = P;
        first = pri + P * i;
        for (let k = 1; k <= n; k++) {
          const int = bal * i;
          bal = Math.max(0, bal - pri);
          sumInt += int;
          if (k === n) last = pri + int;
          loanRows.push([k, yuan(pri + int), yuan(pri), yuan(int), yuan(bal)]);
        }
        last = pri + (P - pri * (n - 1)) * i;
      }
      const sum = P + sumInt;
      const rows = [
        ['贷款金额', yuan(P) + ' 元（' + (P / 10000).toFixed(2) + ' 万）'],
        ['首付', yuan(total * dp) + ' 元（' + (total * dp / 10000).toFixed(2) + ' 万）'],
        ['期数', n + ' 期（' + (n / 12).toFixed(1) + ' 年）'],
        ['月供', kind.sel.value === 'eq' ? yuan(first) + ' 元（每期固定）' : yuan(first) + ' 元，逐月递减 ' + yuan(P / n * i) + '，末月 ' + yuan(last)],
        ['总利息', yuan(sumInt) + ' 元'],
        ['本息合计', yuan(sum) + ' 元'],
        ['利息占本金', (sumInt / P * 100).toFixed(1) + ' %']
      ];
      loanOut.textContent = '';
      loanOut.append(table(['项目', '结果'], rows, [0, 1]));
      loanTable.textContent = '';
      const body = loanRows.slice(0, 12);
      loanTable.append(TT.lab('前 12 期还款明细'), table(['期', '月供', '本金', '利息', '剩余本金'], body, [0, 1, 2, 3, 4]));
      if (loanRows.length > 12) {
        const more = btn('展开全部 ' + loanRows.length + ' 期', () => {
          loanTable.textContent = '';
          loanTable.append(TT.lab('全部还款明细'), table(['期', '月供', '本金', '利息', '剩余本金'], loanRows, [0, 1, 2, 3, 4]));
        }, 'ghost');
        const csv = btn('导出明细 CSV', () => {
          const lines = ['期数,月供,本金,利息,剩余本金'].concat(loanRows.map(r => r.join(',').replace(/,/g, '')));
          const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = '还款明细.csv';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        }, 'ghost');
        loanTable.append(btns(more, csv));
      }
    }
    [price.input, down.input, years.input, rate.input].forEach(x => x.addEventListener('input', calcLoan));
    kind.sel.addEventListener('change', calcLoan);

    /* ===== 个税 ===== */
    const salary = textField('月工资（税前，元）', '20000', '20000', 'number');
    const insur = textField('每月五险一金（元）', '3000', '3000', 'number');
    const extraDed = textField('每月专项附加扣除（元）', '2000', '2000', 'number');
    const otherDed = textField('其他扣除（年金、商险等，月）', '0', '0', 'number');
    const bonus = textField('年终奖（元，没有填 0）', '0', '0', 'number');
    const taxOut = el('div');

    function calcTax() {
      const s = Math.max(0, parseFloat(salary.input.value) || 0);
      const ins = Math.max(0, parseFloat(insur.input.value) || 0);
      const ex = Math.max(0, parseFloat(extraDed.input.value) || 0);
      const oth = Math.max(0, parseFloat(otherDed.input.value) || 0);
      const bn = Math.max(0, parseFloat(bonus.input.value) || 0);
      const rows = [];
      let paid = 0, yearTax = 0;
      for (let m = 1; m <= 12; m++) {
        const cumIncome = s * m;
        const cumDed = 5000 * m + (ins + ex + oth) * m;
        const cumTaxable = Math.max(0, cumIncome - cumDed);
        const cumTax = taxOf(cumTaxable, TAX_YEAR);
        const monthTax = Math.max(0, cumTax - paid);
        paid = cumTax;
        yearTax = cumTax;
        rows.push([m, yuan(cumTaxable), (rateOf(cumTaxable, TAX_YEAR) * 100).toFixed(0) + '%', yuan(cumTax), yuan(monthTax)]);
      }
      const netYear = s * 12 - ins * 12 - yearTax;
      taxOut.textContent = '';
      const bRows = [];
      if (bn > 0) {
        /* 年终奖单独计税：奖金 ÷12 找月度税率，税额 = 奖金 × 税率 - 速算扣除 */
        const rowB = TAX_MONTH.find(t => bn / 12 <= t[0]) || TAX_MONTH[6];
        const alone = Math.max(0, bn * rowB[1] - rowB[2]);
        const mergeBase = Math.max(0, (s * 12 + bn) - (5000 * 12 + (ins + ex + oth) * 12));
        const mergeTax = taxOf(mergeBase, TAX_YEAR);
        bRows.push(['年终奖单独计税', yuan(alone) + ' 元']);
        bRows.push(['并入综合所得多缴', yuan(Math.max(0, mergeTax - yearTax)) + ' 元']);
        bRows.push(['建议', alone <= Math.max(0, mergeTax - yearTax) ? '单独计税更省 ' + yuan(Math.max(0, mergeTax - yearTax - alone)) + ' 元' : '并入综合所得更省 ' + yuan(Math.max(0, alone - (mergeTax - yearTax))) + ' 元']);
        bRows.push(['全年总计（含奖）', yuan(yearTax + Math.min(alone, Math.max(0, mergeTax - yearTax))) + ' 元']);
      }
      const head = [
        ['月工资', yuan(s) + ' 元'],
        ['每月扣除合计', yuan(5000 + ins + ex + oth) + ' 元（起征点 5000 + 五险一金 + 专项附加 + 其他）'],
        ['全年个税', yuan(yearTax) + ' 元'],
        ['月均到手（不含奖）', yuan((netYear) / 12) + ' 元'],
        ['全年到手（不含奖）', yuan(netYear) + ' 元']
      ].concat(bRows);
      taxOut.append(table(['项目', '结果'], head, [0, 1]));
      taxOut.append(el('br'));
      taxOut.append(TT.lab('累计预扣逐月表'), table(['月', '累计应纳税所得额', '税率', '累计税额', '当月扣税'], rows, [0, 1, 2, 3, 4]));
      taxOut.append(note('用的是 2019 年起的累计预扣预缴：累计应纳税所得额 = 累计收入 − 累计 5000×月数 − 累计三险一金 − 累计专项附加扣除，'
        + '再按年度综合所得税率表算出累计税额，减去已缴就是当月要扣的。所以工资一样的人，1 月扣得少、年底扣得多。'));
    }
    [salary.input, insur.input, extraDed.input, otherDed.input, bonus.input].forEach(x => x.addEventListener('input', calcTax));

    const resetBtn = btn('填一组常见值（房 300 万 / 首付 3 成 / 30 年 / 3.1%）', () => {
      price.input.value = '300'; down.input.value = '30'; years.input.value = '30'; rate.input.value = '3.1';
      calcLoan();
    }, 'ghost');

    root.append(
      TT.lab('房贷月供'),
      row(price, down), row(years, rate), row(kind), btns(resetBtn), loanOut, loanTable,
      el('div', 'sep'),
      TT.lab('工资个税（累计预扣 + 年终奖对比）'),
      row(salary, insur), row(extraDed, otherDed), row(bonus), taxOut,
      note('房贷按「年利率 ÷ 12 = 月利率」的银行通行算法，等额本息月供四舍五入到分，最后一期可能有几分钱尾差。<br>'
        + '额度、利率、能不能提前还款，最终以贷款合同为准，这里只算数学。<br>'
        + '个税按工资薪金累计预扣法估算，不考虑跨单位、劳务报酬、股权激励等特殊情形；年终奖两种计税口径（单独 / 并入）会给出对比，'
        + '政策到 2027 年底前的口径是二选一。'));
    calcLoan();
    calcTax();
  }


  /* ---------- CRC / 校验和 ---------- */
  function crcUI(root) {
    const data = area('数据', '粘文本，或切到 HEX 模式填 01 03 00 00 00 01', 5);
    data.ta.value = '01 03 00 00 00 01';
    const modeSel = selectField('输入格式', [
      { value: 'hex', label: 'HEX 字节（空格可省略）' },
      { value: 'text', label: '文本（按 UTF-8 取字节）' }
    ], 'hex');
    const swapChk = el('input');
    swapChk.type = 'checkbox';
    const out = el('div');
    const info = el('p', 'note');

    function bytesOf() {
      const s = data.ta.value;
      if (modeSel.sel.value === 'text') return new TextEncoder().encode(s);
      const clean = s.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
      const u8 = new Uint8Array(Math.floor(clean.length / 2));
      for (let i = 0; i < u8.length; i++) u8[i] = parseInt(clean.substr(i * 2, 2), 16);
      return u8;
    }

    function crc16Ref(u8, poly, init) {
      let crc = init;
      for (const b of u8) {
        crc ^= b;
        for (let i = 0; i < 8; i++) crc = (crc & 1) ? ((crc >> 1) ^ poly) : (crc >> 1);
      }
      return crc & 0xFFFF;
    }
    function crc16Msb(u8, poly, init) {
      let crc = init;
      for (const b of u8) {
        crc ^= b << 8;
        for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ poly) : (crc << 1);
        crc &= 0xFFFF;
      }
      return crc & 0xFFFF;
    }
    function crc32(u8) {
      let c = 0xFFFFFFFF;
      for (const b of u8) {
        c ^= b;
        for (let i = 0; i < 8; i++) c = (c & 1) ? ((c >>> 1) ^ 0xEDB88320) : (c >>> 1);
      }
      return (c ^ 0xFFFFFFFF) >>> 0;
    }
    function crc8(u8, poly, init) {
      let c = init;
      for (const b of u8) {
        c ^= b;
        for (let i = 0; i < 8; i++) c = (c & 0x80) ? (((c << 1) ^ poly) & 0xFF) : ((c << 1) & 0xFF);
      }
      return c;
    }

    const hex2 = v => v.toString(16).toUpperCase().padStart(2, '0');
    const le = v => [hex2(v & 0xFF), hex2((v >> 8) & 0xFF)].join(' ');
    const be = v => [hex2((v >> 8) & 0xFF), hex2(v & 0xFF)].join(' ');

    function run() {
      const u8 = bytesOf();
      if (!u8.length) { out.textContent = ''; info.textContent = '填点数据'; return; }
      const sw = swapChk.checked;
      const m = crc16Ref(u8, 0xA001, 0xFFFF);
      const f = crc16Msb(u8, 0x1021, 0xFFFF);
      const x = crc16Msb(u8, 0x1021, 0x0000);
      const a = crc16Ref(u8, 0xA001, 0x0000);
      const c32 = crc32(u8);
      let lrc = 0;
      for (const b of u8) lrc = (lrc + b) & 0xFF;
      lrc = ((~lrc) + 1) & 0xFF;
      let xor = 0, sum8 = 0, sum16 = 0;
      for (const b of u8) { xor ^= b; sum8 = (sum8 + b) & 0xFF; sum16 = (sum16 + b) & 0xFFFF; }
      const rows = [
        ['CRC16/MODBUS', '0x' + m.toString(16).toUpperCase().padStart(4, '0'), sw ? be(m) : le(m), 'Modbus RTU、电表水表；低字节先发'],
        ['CRC16/CCITT-FALSE', '0x' + f.toString(16).toUpperCase().padStart(4, '0'), sw ? le(f) : be(f), 'init 0xFFFF，常见于蓝牙、DL/T 645'],
        ['CRC16/XMODEM', '0x' + x.toString(16).toUpperCase().padStart(4, '0'), sw ? le(x) : be(x), 'init 0x0000，XMODEM 协议'],
        ['CRC16/ARC(IBM)', '0x' + a.toString(16).toUpperCase().padStart(4, '0'), sw ? be(a) : le(a), 'init 0x0000 反射版'],
        ['CRC8/ATM', '0x' + hex2(crc8(u8, 0x07, 0x00)), '—', 'poly 0x07，部分传感器'],
        ['CRC32', '0x' + c32.toString(16).toUpperCase().padStart(8, '0'), '—', 'ZIP / PNG 用的标准 CRC32'],
        ['LRC（Modbus ASCII）', '0x' + hex2(lrc), '—', '求和取反加一'],
        ['SUM8（累加和取低 8 位）', '0x' + hex2(sum8), '—', '国内很多规约的「校验和」'],
        ['SUM16（累加和取低 16 位）', '0x' + sum16.toString(16).toUpperCase().padStart(4, '0'), '—', ''],
        ['BCC（逐字节异或）', '0x' + hex2(xor), '—', '同步通信、部分卡机协议']
      ];
      out.textContent = '';
      out.append(table(['算法', '值', '发送顺序（字节）', '用在哪'], rows, [1, 2]));
      info.textContent = u8.length + ' 字节' + (modeSel.sel.value === 'text' ? '（UTF-8，中文一个字 3 字节）' : '');
    }

    [data.ta, swapChk].forEach(x => x.addEventListener(x.type === 'checkbox' ? 'change' : 'input', () => { clearTimeout(run._t); run._t = setTimeout(run, 200); }));
    [modeSel.sel].forEach(s => s.addEventListener('change', run));
    const exBtn = btn('填个 Modbus 读寄存器例子', () => {
      data.ta.value = '01 03 00 00 00 01';
      modeSel.sel.value = 'hex';
      run();
    }, 'ghost');

    root.append(data, row(modeSel,
      (() => { const l = el('label', 'lab'); l.append(swapChk, document.createTextNode(' 发送顺序反转（高字节先发）')); return l; })()),
      btns(exBtn), out, info,
      note('Modbus RTU 的顺序容易搞错：算出来的 CRC16/MODBUS 是 <code>0xXXXX</code>，但发到线上是<b>低字节在前</b>——'
        + '比如算出 0x0A84，实际发 <code>84 0A</code>。表里的「发送顺序」一列就是直接能抄进代码的那两个字节。<br>'
        + '例子那组 <code>01 03 00 00 00 01</code> 的 CRC 是 0x0A84，发送时是 <code>84 0A</code>（低字节在前），'
        + '对不上说明你抄错了十六进制。<br>'
        + '文本模式按 UTF-8 取字节，所以中文一个字符算 3 字节；只有 ASCII 时 UTF-8 和 GBK 结果一样。'));
    run();
  }

  /* ---------- 跨时区会议时间 ---------- */
  const TZ_CITIES = [
    ['北京', 'Asia/Shanghai'], ['香港', 'Asia/Hong_Kong'], ['台北', 'Asia/Taipei'], ['东京', 'Asia/Tokyo'],
    ['首尔', 'Asia/Seoul'], ['新加坡', 'Asia/Singapore'], ['曼谷', 'Asia/Bangkok'], ['孟买', 'Asia/Kolkata'],
    ['迪拜', 'Asia/Dubai'], ['莫斯科', 'Europe/Moscow'], ['柏林', 'Europe/Berlin'], ['巴黎', 'Europe/Paris'],
    ['伦敦', 'Europe/London'], ['纽约', 'America/New_York'], ['芝加哥', 'America/Chicago'],
    ['丹佛', 'America/Denver'], ['洛杉矶', 'America/Los_Angeles'], ['圣保罗', 'America/Sao_Paulo'],
    ['悉尼', 'Australia/Sydney'], ['奥克兰', 'Pacific/Auckland']
  ];

  function timezoneUI(root) {
    const baseSel = selectField('基准城市', TZ_CITIES.map(c => ({ value: c[1], label: c[0] })), 'Asia/Shanghai');
    const dtIn = el('input');
    dtIn.type = 'datetime-local';
    dtIn.className = 'in';
    dtIn.style.cssText = 'padding:9px 12px;border:1.5px solid var(--line);border-radius:11px;background:#fff;font:inherit';
    const citeBox = el('div');
    const out = el('div');
    const info = el('p', 'note');
    const picked = new Set(['Asia/Shanghai', 'Europe/London', 'America/New_York', 'America/Los_Angeles']);

    TZ_CITIES.forEach(c => {
      const chip = el('label');
      chip.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin:0 12px 8px 0;font-size:13px;cursor:pointer';
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = picked.has(c[1]);
      cb.addEventListener('change', () => { cb.checked ? picked.add(c[1]) : picked.delete(c[1]); render(); });
      chip.append(cb, document.createTextNode(c[0]));
      citeBox.append(chip);
    });

    function nowLocalInput() {
      const d = new Date();
      const p = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    dtIn.value = nowLocalInput();

    /* 把「基准城市的地方时」换算成一个绝对时刻 */
    function baseInstant() {
      const v = dtIn.value;
      if (!v) return new Date();
      const [dpart, tpart] = v.split('T');
      const [Y, M, D] = dpart.split('-').map(Number);
      const [h, mi] = (tpart || '00:00').split(':').map(Number);
      /* 先在 UTC 上拼一个「假装是本地」的时刻，再减去该时区在这个日期的偏移 */
      const guessUTC = Date.UTC(Y, M - 1, D, h, mi);
      const off = tzOffsetMinutes(baseSel.sel.value, new Date(guessUTC));
      return new Date(guessUTC - off * 60000);
    }

    function tzOffsetMinutes(tz, at) {
      const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const parts = dtf.formatToParts(at).reduce((a, p) => { a[p.type] = p.value; return a; }, {});
      const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
      return Math.round((asUTC - at.getTime()) / 60000);
    }

    function fmtIn(tz, at) {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: tz, hour12: false, month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', weekday: 'short'
      }).format(at);
    }

    function render() {
      const at = baseInstant();
      const baseOff = tzOffsetMinutes(baseSel.sel.value, at);
      const rows = [];
      let mutual = 0;
      TZ_CITIES.filter(c => picked.has(c[1])).forEach(c => {
        const off = tzOffsetMinutes(c[1], at);
        const diff = (off - baseOff) / 60;
        const local = fmtIn(c[1], at);
        const hour = +new Intl.DateTimeFormat('en-GB', { timeZone: c[1], hour12: false, hour: '2-digit' }).format(at);
        const work = hour >= 9 && hour < 18;
        if (work) mutual++;
        rows.push([c[0], local, (diff >= 0 ? '+' : '') + diff.toFixed(diff % 1 ? 1 : 0) + ' h', work ? '工作时段' : (hour >= 7 && hour < 22 ? '可接受' : '深夜')]);
      });
      out.textContent = '';
      out.append(table(['城市', '当地时间', '与基准时差', '状态'], rows, [1, 2, 3]));
      const total = picked.size || 1;
      info.textContent = '基准 ' + (TZ_CITIES.find(c => c[1] === baseSel.sel.value) || ['', ''])[0]
        + ' 的这个时刻里，勾选的 ' + total + ' 个城市中有 ' + mutual + ' 个在当地工作时段（9:00–18:00）'
        + (mutual === total ? '，全部可开会' : mutual === 0 ? '，没有城市在上班时间——建议换个时段' : '');
    }

    baseSel.sel.addEventListener('change', render);
    dtIn.addEventListener('input', render);
    const nowBtn = btn('用现在这个时刻', () => { dtIn.value = nowLocalInput(); render(); }, 'ghost');
    const hourScan = btn('找出今天几个整点,谁都在上班', () => {
      /* 以基准城市当天 0–23 点各试一次，统计同时处于 9–18 的城市数 */
      const base = baseSel.sel.value;
      const v = dtIn.value || nowLocalInput();
      const [dpart] = v.split('T');
      const [Y, M, D] = dpart.split('-').map(Number);
      const best = [];
      for (let h = 0; h < 24; h++) {
        const guessUTC = Date.UTC(Y, M - 1, D, h, 0);
        const off = tzOffsetMinutes(base, new Date(guessUTC));
        const at = new Date(guessUTC - off * 60000);
        let ok = 0;
        TZ_CITIES.filter(c => picked.has(c[1])).forEach(c => {
          const hour = +new Intl.DateTimeFormat('en-GB', { timeZone: c[1], hour12: false, hour: '2-digit' }).format(at);
          if (hour >= 9 && hour < 18) ok++;
        });
        best.push({ h: h, ok: ok });
      }
      const max = Math.max(...best.map(b => b.ok));
      const hits = best.filter(b => b.ok === max).map(b => String(b.h).padStart(2, '0') + ':00');
      info.textContent = max === 0 ? '这一天怎么排都凑不齐全部在工作时段，只能挑接受度最高的时段'
        : '最多能凑齐 ' + max + ' 个城市同时上班，基准城市时间：' + hits.join('、') + '（共 ' + (picked.size || 1) + ' 个城市）';
    }, 'ghost');

    root.append(row(baseSel, dtIn), btns(nowBtn, hourScan), citeBox, out, info,
      note('时差用浏览器内置的 IANA 时区数据库算，所以会自动处理夏令时——伦敦和纽约的「+8 小时」在三月和十一月会变一次，这里不会算错。<br>'
        + '基准城市的时间是你按「那个城市的钟表」填的，不是你的系统时间，所以跨时区约会议直接按对方当地时间填更直观。<br>'
        + '「找出谁都在上班」会拿同一小时的 24 个整点各试一遍，取同时处于 9:00–18:00 的城市最多的时段。'));
    render();
  }

  /* ---------- 七参数 / 四参数求解 ---------- */
  /* 最小二乘（Householder QR）：直接解 A x = l 的最小二乘解。
     不用法方程 AᵀA——七参数里坐标是百万米量级，法方程条件数平方后会丢精度（解出来的平移能差几百米）。 */
  function solveLS(A, l) {
    const n = A.length, k = A[0].length;
    if (n < k) throw new Error('方程比未知数少，公共点不够');
    const M = A.map((r, i) => r.slice().concat([l[i]]));
    for (let j = 0; j < k; j++) {
      let norm = 0;
      for (let i = j; i < n; i++) norm += M[i][j] * M[i][j];
      norm = Math.sqrt(norm);
      if (norm < 1e-14) throw new Error('公共点太少或点位共线，方程解不出来');
      const alpha = M[j][j] > 0 ? -norm : norm;
      const v = new Array(n).fill(0);
      for (let i = j; i < n; i++) v[i] = M[i][j];
      v[j] -= alpha;
      let vv = 0;
      for (let i = j; i < n; i++) vv += v[i] * v[i];
      if (vv < 1e-30) continue;
      for (let c = j; c <= k; c++) {
        let dot = 0;
        for (let i = j; i < n; i++) dot += v[i] * M[i][c];
        const f = 2 * dot / vv;
        for (let i = j; i < n; i++) M[i][c] -= f * v[i];
      }
    }
    const x = new Array(k).fill(0);
    for (let i = k - 1; i >= 0; i--) {
      let sum = M[i][k];
      for (let c = i + 1; c < k; c++) sum -= M[i][c] * x[c];
      x[i] = sum / M[i][i];
    }
    return x;
  }

  /* 四参数：X2 = dx + a·X1 − b·Y1 ；Y2 = dy + b·X1 + a·Y1 */
  function fit4(rows) {
    const A = [], l = [];
    rows.forEach(p => {
      A.push([1, 0, p.x1, -p.y1]); l.push(p.x2);
      A.push([0, 1, p.y1, p.x1]); l.push(p.y2);
    });
    const [dx, dy, a, b] = solveLS(A, l);
    const res = rows.map(p => {
      const X = dx + a * p.x1 - b * p.y1, Y = dy + b * p.x1 + a * p.y1;
      return { name: p.name, ex: X - p.x2, ey: Y - p.y2, d: Math.hypot(X - p.x2, Y - p.y2) };
    });
    return { kind: '4', dx, dy, a, b, scale: Math.hypot(a, b), rot: Math.atan2(b, a), res };
  }

  /* 七参数（Bursa-Wolf 线性式）：X2 = dx + m·X1 − rz·Y1 + ry·Z1 … */
  function fit7(rows) {
    const A = [], l = [];
    rows.forEach(p => {
      A.push([1, 0, 0, p.x1, 0, p.z1, -p.y1]); l.push(p.x2);
      A.push([0, 1, 0, p.y1, -p.z1, 0, p.x1]); l.push(p.y2);
      A.push([0, 0, 1, p.z1, p.y1, -p.x1, 0]); l.push(p.z2);
    });
    const [dx, dy, dz, m, rx, ry, rz] = solveLS(A, l);
    const res = rows.map(p => {
      const X = dx + m * p.x1 - rz * p.y1 + ry * p.z1;
      const Y = dy + rz * p.x1 + m * p.y1 - rx * p.z1;
      const Z = dz - ry * p.x1 + rx * p.y1 + m * p.z1;
      return { name: p.name, ex: X - p.x2, ey: Y - p.y2, ez: Z - p.z2, d: Math.hypot(X - p.x2, Y - p.y2, Z - p.z2) };
    });
    return { kind: '7', dx, dy, dz, m, rx, ry, rz, res };
  }

  function rms(res) {
    const s = res.reduce((a, r) => a + r.d * r.d, 0);
    return Math.sqrt(s / res.length);
  }

  function helmertUI(root) {
    const mode = selectField('求什么参数', [
      { value: '4', label: '四参数（平面 X/Y，平移 + 旋转 + 尺度）' },
      { value: '7', label: '七参数（空间 XYZ，Bursa-Wolf）' }
    ], '4');
    const pts = area('公共点（每行一个：点名, 源X, 源Y, 目标X, 目标Y；七参数再加 源Z 和 目标Z）',
      'A, 500000.000, 4000000.000, 500123.456, 4000011.234\nB, 501000.000, 4001000.000, 501118.902, 4000987.001', 7);
    const out = el('div');

    function parse(text, k) {
      const rows = [];
      text.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t;]+/).filter(Boolean);
        let name = '', v;
        if (t.length === k) v = t.map(Number);
        else if (t.length === k + 1) { name = t[0]; v = t.slice(1).map(Number); }
        else return;
        if (v.some(x => !isFinite(x))) return;
        rows.push({ name: name || ('P' + (rows.length + 1)), v });
      });
      return rows;
    }

    function run() {
      out.textContent = '';
      const is7 = mode.sel.value === '7';
      const raw = parse(pts.ta.value, is7 ? 6 : 4);
      const need = is7 ? 3 : 2;
      if (raw.length < need) { out.append(note('至少要 ' + need + ' 组公共点才能解（建议 3 组以上，多出来的点能看出残差）。')); return; }
      const rows = raw.map(r => is7
        ? { name: r.name, x1: r.v[0], y1: r.v[1], z1: r.v[2], x2: r.v[3], y2: r.v[4], z2: r.v[5] }
        : { name: r.name, x1: r.v[0], y1: r.v[1], x2: r.v[2], y2: r.v[3] });
      let R;
      try { R = is7 ? fit7(rows) : fit4(rows); }
      catch (e) { out.append(note(e.message)); return; }

      const box = el('div', 'field');
      box.append(el('label', 'lab', (is7 ? '七参数' : '四参数') + ' · ' + rows.length + ' 组公共点 · 中误差 ' + fmt(rms(R.res)) + ' m'),
        el('div', 'big', is7 ? ('平移 ' + fmt(R.dx) + ' / ' + fmt(R.dy) + ' / ' + fmt(R.dz) + ' m')
          : ('平移 ' + fmt(R.dx) + ' / ' + fmt(R.dy) + ' m')),
        el('span', 'pill', is7
          ? ('旋转 ' + fmt(R.rx * R2D * 3600) + '″ / ' + fmt(R.ry * R2D * 3600) + '″ / ' + fmt(R.rz * R2D * 3600) + '″ · 尺度 ' + fmt((R.m - 1) * 1e6) + ' ppm')
          : ('旋转 ' + fmt(R.rot * R2D) + '° · 尺度 ' + fmt(R.scale) + '（' + fmt((R.scale - 1) * 1e6) + ' ppm）')));
      out.append(box);

      const prow = is7
        ? [['dx（X 平移）', fmt(R.dx) + ' m'], ['dy（Y 平移）', fmt(R.dy) + ' m'], ['dz（Z 平移）', fmt(R.dz) + ' m'],
          ['rx', fmt(R.rx * R2D * 3600) + '″'], ['ry', fmt(R.ry * R2D * 3600) + '″'], ['rz', fmt(R.rz * R2D * 3600) + '″'],
          ['尺度 m', fmt(R.m) + '（' + fmt((R.m - 1) * 1e6) + ' ppm）']]
        : [['dx', fmt(R.dx) + ' m'], ['dy', fmt(R.dy) + ' m'], ['a', fmt(R.a)], ['b', fmt(R.b)],
          ['旋转角', fmt(R.rot * R2D) + '°'], ['尺度', fmt(R.scale) + '（' + fmt((R.scale - 1) * 1e6) + ' ppm）']];
      out.append(el('div', 'sep'), table(['参数', '值'], prow, [1, 2]));

      const rrow = R.res.map(r => is7
        ? [r.name, fmt(r.ex), fmt(r.ey), fmt(r.ez), fmt(r.d)]
        : [r.name, fmt(r.ex), fmt(r.ey), fmt(r.d)]);
      out.append(el('div', 'sep'),
        table(is7 ? ['点', 'ΔX', 'ΔY', 'ΔZ', '点位差'] : ['点', 'ΔX', 'ΔY', '点位差'], rrow, [2, 3, 4, 5]),
        note('残差是「解出的参数把源点算一遍，和目标点差多少」，中误差越小说明公共点越干净；某个点残差明显偏大，多半是那组点抄错或两个坐标系的点没配准。<br>'
          + '四参数用于平面直角坐标（同一个投影带内换基准/换投影面），七参数用于空间直角坐标（54/80 与 84/2000 之间）。'
          + '公共点要**分布开**，全挤在一小片区域解出来的旋转和尺度不可信——这是这套算法唯一的硬要求。'));
    }

    /* 示例是按一套已知参数正算出来的，所以残差应当接近 0 */
    function demo() {
      const n = v => v.toFixed(6);
      if (mode.sel.value === '7') {
        const P = { dx: -100.25, dy: 200.5, dz: 50.75, m: 1.0000012, rx: 0.5 / 3600 * D2R, ry: -0.3 / 3600 * D2R, rz: 0.8 / 3600 * D2R };
        /* 点位拉开到 100 km 级：公共点挤在一小片时旋转与平移互相抵消，参数根本解不出来 */
        const src = [
          ['A', -2148744.255, 4426641.469, 4044655.689],
          ['B', -2203000.000, 4398500.000, 4001200.000],
          ['C', -2095000.000, 4454000.000, 4098000.000],
          ['D', -2251000.000, 4382000.000, 4053000.000],
          ['E', -2052000.000, 4466000.000, 4019000.000]
        ];
        pts.ta.value = src.map(([name, x, y, z]) => {
          const X = P.dx + P.m * x - P.rz * y + P.ry * z;
          const Y = P.dy + P.rz * x + P.m * y - P.rx * z;
          const Z = P.dz - P.ry * x + P.rx * y + P.m * z;
          return [name, n(x), n(y), n(z), n(X), n(Y), n(Z)].join(', ');
        }).join('\n');
      } else {
        const P = { dx: 1000.5, dy: -2000.25, a: 1.000002, b: 0.0000009 };
        const src = [
          ['A', 500000.000, 4000000.000], ['B', 501000.000, 4001000.000],
          ['C', 500500.000, 4001500.000], ['D', 499800.000, 4000500.000]
        ];
        pts.ta.value = src.map(([name, x, y]) => {
          const X = P.dx + P.a * x - P.b * y, Y = P.dy + P.b * x + P.a * y;
          return [name, n(x), n(y), n(X), n(Y)].join(', ');
        }).join('\n');
      }
      run();
    }

    let autoFilled = true;
    pts.ta.addEventListener('input', () => { autoFilled = false; run(); });
    mode.sel.addEventListener('change', () => { if (autoFilled) demo(); else run(); });
    root.append(row(mode), pts, btns(btn('求解参数', run, 'primary'), btn('填一组示例', demo), copyBtn(() => out.innerText)), out);
    demo();
  }

  /* ---------- 土方量（方格网 / 三角网） ---------- */
  function delaunay(pts) {
    /* Bowyer-Watson，点在投影平面上做 */
    const n = pts.length;
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    pts.forEach(p => { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y); });
    const d = Math.max(maxx - minx, maxy - miny) || 1;
    const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
    const P = pts.map(p => ({ x: p.x, y: p.y }));
    const s0 = P.length;
    P.push({ x: cx - 20 * d, y: cy - d });
    P.push({ x: cx, y: cy + 20 * d });
    P.push({ x: cx + 20 * d, y: cy - d });

    function circum(a, b, c) {
      const ax = a.x, ay = a.y, bx = b.x, by = b.y, cx2 = c.x, cy2 = c.y;
      const dd = 2 * (ax * (by - cy2) + bx * (cy2 - ay) + cx2 * (ay - by));
      if (Math.abs(dd) < 1e-12) return null;
      const ux = ((ax * ax + ay * ay) * (by - cy2) + (bx * bx + by * by) * (cy2 - ay) + (cx2 * cx2 + cy2 * cy2) * (ay - by)) / dd;
      const uy = ((ax * ax + ay * ay) * (cx2 - bx) + (bx * bx + by * by) * (ax - cx2) + (cx2 * cx2 + cy2 * cy2) * (bx - ax)) / dd;
      return { x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
    }

    let tris = [{ a: s0, b: s0 + 1, c: s0 + 2 }];
    tris[0].cc = circum(P[tris[0].a], P[tris[0].b], P[tris[0].c]);

    for (let i = 0; i < s0; i++) {
      const p = P[i];
      const bad = [], keep = [];
      tris.forEach(t => {
        const cc = t.cc;
        if (cc && (p.x - cc.x) ** 2 + (p.y - cc.y) ** 2 < cc.r2) bad.push(t); else keep.push(t);
      });
      const edges = new Map();
      bad.forEach(t => {
        [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(([u, v]) => {
          const key = u < v ? u + '_' + v : v + '_' + u;
          if (edges.has(key)) edges.delete(key); else edges.set(key, [u, v]);
        });
      });
      tris = keep;
      edges.forEach(([u, v]) => {
        const t = { a: u, b: v, c: i };
        t.cc = circum(P[u], P[v], P[i]);
        tris.push(t);
      });
    }
    return tris.filter(t => t.a < s0 && t.b < s0 && t.c < s0).map(t => [t.a, t.b, t.c]);
  }

  function earthworkUI(root) {
    const mode = selectField('算法', [
      { value: 'grid', label: '方格网（现状高程按矩形网格填）' },
      { value: 'tin', label: '三角网（散点，自动连三角）' }
    ], 'grid');
    const dzIn = textField('设计标高（m）', '比如 5.00', '5');
    const stepIn = textField('网格间距（m，方格网用）', '10', '10');
    const grid = area('现状高程（方格网：一行一行填，空格或逗号分开；行数 = 列数不限）', '10.20 10.35 10.60\n10.10 10.40 10.55\n9.95 10.22 10.48', 6);
    const tin = area('散点（三角网：点名, E, N, 现状H[, 设计H]；不填设计H 用上面的设计标高）',
      'A, 500000, 4000000, 10.20\nB, 500050, 4000000, 10.35\nC, 500050, 4000050, 10.60\nD, 500000, 4000050, 9.95', 6);
    const out = el('div');
    grid.ta.value = '10.20 10.35 10.60\n10.10 10.40 10.55\n9.95 10.22 10.48';
    tin.ta.value = 'A, 500000, 4000000, 10.20\nB, 500050, 4000000, 10.35\nC, 500050, 4000050, 10.60\nD, 500000, 4000050, 9.95\nE, 500025, 4000025, 11.10';

    function gridRun() {
      const d = parseFloat(stepIn.input.value);
      const H0 = parseFloat(dzIn.input.value);
      if (!isFinite(d) || d <= 0) return out.append(note('网格间距要大于 0'));
      if (!isFinite(H0)) return out.append(note('设计标高填个数字'));
      const rows = grid.ta.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        .map(l => l.split(/[,\s\t;]+/).filter(Boolean).map(Number));
      if (rows.length < 2 || rows.some(r => r.length !== rows[0].length) || rows[0].length < 2)
        return out.append(note('每行的列数要一样，至少 2 行 2 列'));
      const nr = rows.length, nc = rows[0].length;
      let fill = 0, cut = 0, area0 = 0;
      const list = [];
      for (let i = 0; i < nr - 1; i++) {
        for (let j = 0; j < nc - 1; j++) {
          const h = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]];
          const avg = h.reduce((a, b) => a + b, 0) / 4;
          const dh = avg - H0;              /* 正 = 挖（现状高于设计） */
          const a = d * d, v = dh * a;
          area0 += a;
          if (v > 0) cut += v; else fill += -v;
          list.push(['R' + (i + 1) + 'C' + (j + 1), fmt(avg), fmt(dh), fmt(v), dh > 0 ? '挖' : dh < 0 ? '填' : '平']);
        }
      }
      out.textContent = '';
      out.append(
        table(['填方', '挖方', '净方（挖 − 填）', '计算面积'], [[fmt(fill) + ' m³', fmt(cut) + ' m³', fmt(cut - fill) + ' m³', fmt(area0) + ' m²']], [1, 2, 3]),
        el('div', 'sep'),
        table(['格', '平均高程', '高差（+挖 −填）', '体积 m³', '性质'], list, [2, 3, 4]),
        note('算法：每格取四角平均高程减设计标高，乘格面积（' + fmt(d * d) + ' m²）得该格体积；'
          + '四角平均值法在平缓地形误差很小，地形起伏大时把网格调密（间距减半，格数翻四倍）比换算法更有效。<br>'
          + '正数是现状高于设计——要挖走；负数是现状低——要填。')
      );
    }

    function tinRun() {
      const H0 = parseFloat(dzIn.input.value);
      const list = [];
      tin.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t;]+/).filter(Boolean);
        let name = '', v = t.map(Number);
        if (Number.isNaN(v[0])) { name = t[0]; v = t.slice(1).map(Number); }
        if (v.length < 3) return;
        const [x, y, h1, h2] = v;
        if (![x, y, h1].every(isFinite)) return;
        list.push({ name: name || ('P' + (list.length + 1)), x, y, h1, h2: isFinite(h2) ? h2 : H0 });
      });
      if (list.length < 3) return out.append(note('三角网至少要 3 个点'));
      let tris;
      try { tris = delaunay(list); } catch (e) { return out.append(note('连三角失败：' + e.message)); }
      if (!tris.length) return out.append(note('点太集中或共线，连不出三角网'));
      let fill = 0, cut = 0, area0 = 0;
      const rows = tris.map((t, i) => {
        const [a, b, c] = t.map(k => list[k]);
        const ar = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
        const d1 = a.h1 - a.h2, d2 = b.h1 - b.h2, d3 = c.h1 - c.h2;   /* 正 = 现状高于设计 = 挖 */
        const mean = (d1 + d2 + d3) / 3;
        const v = ar * mean;
        area0 += ar;
        if (v > 0) cut += v; else fill += -v;
        return ['T' + (i + 1), a.name + '-' + b.name + '-' + c.name, fmt(ar), fmt(mean), fmt(v)];
      });
      out.textContent = '';
      out.append(
        table(['填方', '挖方', '净方（挖 − 填）', '三角网面积'], [[fmt(fill) + ' m³', fmt(cut) + ' m³', fmt(cut - fill) + ' m³', fmt(area0) + ' m²']], [1, 2, 3]),
        el('div', 'sep'),
        table(['三角', '顶点', '投影面积', '平均高差（+挖 −填）', '体积 m³'], rows, [3, 4, 5]),
        note('算法：散点先做 Delaunay 三角剖分，每个三角形按三顶点高差的平均值乘投影面积（三棱柱体积），汇总填挖。'
          + '凸包以外的区域不参与计算，所以外圈最好把范围线也点上、或者用方格网把边界补齐。<br>'
          + '三角网适合不规则采点（无人机点云抽样、断面点），方格网适合规整的场地平整。')
      );
    }

    function run() {
      out.textContent = '';
      if (mode.sel.value === 'grid') gridRun(); else tinRun();
    }

    function sync() {
      const g = mode.sel.value === 'grid';
      grid.style.display = g ? '' : 'none';
      tin.style.display = g ? 'none' : '';
      stepIn.style.display = g ? '' : 'none';
      run();
    }

    [dzIn.input, stepIn.input].forEach(i => i.addEventListener('input', run));
    [grid.ta, tin.ta].forEach(t => t.addEventListener('input', run));
    mode.sel.addEventListener('change', sync);
    root.append(row(mode, dzIn, stepIn), grid, tin, btns(btn('计算土方', run, 'primary'), copyBtn(() => out.innerText)), out);
    sync();
  }

  /* ---------- 坐标正反算（方位角 / 距离 / 象限角） ----------
     测量里的 X 指北、Y 指东，方位角从 X 轴（正北）顺时针量，跟数学习惯（X 东 Y 北、逆时针）差 90° 且换向，
     这是最容易算错的点，所以工具里把「X = 北」直接写在标题上，并且给了交换两列的口径提示。 */
  function quadrantOf(dX, dY) {
    const R = Math.atan2(Math.abs(dY), Math.abs(dX)) * 180 / Math.PI;
    const ns = dX >= 0 ? '北' : '南';
    const ew = dY >= 0 ? '东' : '西';
    return { r: R, name: ns + ew };
  }

  function azimuthUI(root) {
    const dir = selectField('方向', [
      { value: 'fwd', label: '正算：起点 + 方位角 + 距离 → 下一点' },
      { value: 'inv', label: '反算：两点 → 方位角、距离、象限角' }
    ], 'fwd');
    const fwd = area('正算（每行「点名, X, Y, 方位角, 距离」；只写「方位角, 距离」就从上一点接着推，就是导线推算）',
      'P1, 500000, 4000000\n52°15′00″, 120.5\n40.5, 80', 8);
    const inv = area('反算（每行「起点, X1, Y1, 终点, X2, Y2」；也可以只写 4 个数，点名自动编号）',
      'P1, 500000, 4000000, P2, 500100, 4000080\nP2, 500100, 4000080, P3, 500130, 4000200', 8);
    const out = el('div');
    fwd.ta.value = 'P1, 500000, 4000000\n52°15′00″, 120.5\n40.5, 80';
    inv.ta.value = 'P1, 500000, 4000000, P2, 500100, 4000080\nP2, 500100, 4000080, P3, 500130, 4000200';

    function fwdRun() {
      const rows = [], pts = [];
      let bad = 0, total = 0;
      let prev = null;
      fwd.ta.value.split(/\r?\n/).forEach((line, i) => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t;]+/).filter(Boolean);
        let name = '', azTxt = '', dTxt = '', base = prev;
        if (t.length >= 5) {
          name = t[0]; base = { name: t[0], x: Number(t[1]), y: Number(t[2]) };
          azTxt = t[3]; dTxt = t[4];
        } else if (t.length === 4) {
          base = { name: 'P' + (i + 1), x: Number(t[0]), y: Number(t[1]) };
          name = base.name; azTxt = t[2]; dTxt = t[3];
        } else if (t.length === 3) {
          /* 只有「点名, X, Y」= 重新指一个起点，本行不出段 */
          prev = { name: t[0], x: Number(t[1]), y: Number(t[2]) };
          if (!isFinite(prev.x) || !isFinite(prev.y)) { bad++; prev = null; }
          return;
        } else if (t.length === 2) {
          azTxt = t[0]; dTxt = t[1];
        } else { bad++; return; }
        if (!base || !isFinite(base.x) || !isFinite(base.y)) { bad++; return; }
        const az = parseAngleToDeg(azTxt);
        const dist = parseFloat(String(dTxt).replace(/[,_\s]/g, ''));
        if (!isFinite(az) || !isFinite(dist)) { bad++; return; }
        const a = ((az % 360) + 360) % 360;
        const dX = dist * Math.cos(a * Math.PI / 180);
        const dY = dist * Math.sin(a * Math.PI / 180);
        const to = { name: name || ('P' + (pts.length + 2)), x: base.x + dX, y: base.y + dY };
        total += dist;
        rows.push([base.name, to.name, fmt(+dX.toFixed(4)), fmt(+dY.toFixed(4)), toDMS(a), quadrantOf(dX, dY).name + ' ' + fmtAngle(+quadrantOf(dX, dY).r.toFixed(6)) + '°', fmt(+dist.toFixed(4)), fmt(+to.x.toFixed(3)), fmt(+to.y.toFixed(3))]);
        pts.push(to);
        prev = to;
      });
      out.textContent = '';
      if (!rows.length) { out.append(note('没解析出可算的线。正算每行至少要有「方位角, 距离」，第一行还要带起点坐标。')); return; }
      out.append(
        table(['起点', '终点', 'ΔX', 'ΔY', '方位角', '象限角', '距离', '终点 X', '终点 Y'], rows, [2, 3, 4, 5, 6, 7, 8]),
        note('共 ' + rows.length + ' 段 · 总长 ' + fmt(total) + ' m'
          + (bad ? ' · 有 ' + bad + ' 行没解析出来' : '')
          + '<br>正算 X = 起点X + 距离 × cos(方位角)，Y = 起点Y + 距离 × sin(方位角)。')
      );
    }

    function invRun() {
      const rows = [];
      let bad = 0, total = 0;
      inv.ta.value.split(/\r?\n/).forEach((line, i) => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t;]+/).filter(Boolean);
        let na = '', nb = '', v = t.map(Number);
        if (t.length >= 6 && Number.isNaN(v[0])) { na = t[0]; nb = t[3]; v = [t[1], t[2], t[4], t[5]].map(Number); }
        if (v.length < 4 || !v.slice(0, 4).every(isFinite)) { bad++; return; }
        const [x1, y1, x2, y2] = v;
        const dX = x2 - x1, dY = y2 - y1;
        const dist = Math.hypot(dX, dY);
        const az = ((Math.atan2(dY, dX) * 180 / Math.PI) + 360) % 360;
        const q = quadrantOf(dX, dY);
        total += dist;
        rows.push([na || ('P' + (i + 1)), nb || ('P' + (i + 2)), fmt(+dX.toFixed(4)), fmt(+dY.toFixed(4)), toDMS(az),
          q.name + ' ' + fmtAngle(+q.r.toFixed(6)) + '°', fmt(+dist.toFixed(4)), fmt(az) + '°']);
      });
      out.textContent = '';
      if (!rows.length) { out.append(note('没解析出可算的点对。反算每行至少要 4 个数：X1, Y1, X2, Y2。')); return; }
      out.append(
        table(['起点', '终点', 'ΔX', 'ΔY', '方位角', '象限角', '距离', '方位角（十进制）'], rows, [2, 3, 4, 5, 6, 7]),
        note('共 ' + rows.length + ' 段 · 总长 ' + fmt(total) + ' m'
          + (bad ? ' · 有 ' + bad + ' 行没解析出来' : '')
          + '<br>方位角 = atan2(ΔY, ΔX)，归到 0–360°，从 X 轴（正北）顺时针量；象限角是从北/南端起算到目标方向的锐角（0–90°）。'
          + '<br>如果你的坐标是 CAD 习惯的 X 指东、Y 指北，把两列交换一下再算（等价于方位角从 Y 轴量），或者直接输进来把 X、Y 互换。')
      );
    }

    function run() {
      if (dir.sel.value === 'fwd') fwdRun(); else invRun();
    }

    function sync() {
      const f = dir.sel.value === 'fwd';
      fwd.style.display = f ? '' : 'none';
      inv.style.display = f ? 'none' : '';
      run();
    }

    [fwd.ta, inv.ta].forEach(t => t.addEventListener('input', run));
    dir.sel.addEventListener('change', sync);
    root.append(dir, fwd, inv, btns(btn('计算', run, 'primary'), copyBtn(() => out.innerText)), out);
    sync();
  }

  /* ---------- 坐标脱敏（可逆） ----------
     对外交数据两种做法：整体挪一段（别人直接叠到既有底图上对不上位）、逐点抖一下（挪完形状还在，再抖掉细节）。
     偏移必须是「密钥 + 点名」算出来的确定性值，不能用 Math.random：否则刷新一次、换个行序就还原不回来。
     所以还原的前提写在页面上：同一个密钥、同样的点名（或同样的行序）。 */
  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  function noiseOf(key, tag, mag) {
    let s = (fnv1a(key + '|' + tag) || 0x9e3779b9) >>> 0;
    const rnd = () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * mag;      /* 开根号 → 圆内均匀，不然点会挤在中心 */
    return { dx: Math.cos(a) * r, dy: Math.sin(a) * r };
  }

  function coordMaskUI(root) {
    const dir = selectField('操作', [
      { value: 'mask', label: '脱敏（加平移 + 噪声）' },
      { value: 'unmask', label: '还原（减掉同样的平移 + 噪声）' }
    ], 'mask');
    const kind = selectField('坐标类型', [
      { value: 'plane', label: '平面 E, N（米）' },
      { value: 'geo', label: '经纬度 经度, 纬度（十进制度）' }
    ], 'plane');
    const key = textField('密钥（脱敏与还原要用同一个）', '比如 gk-2026', 'gk-2026');
    const sx = textField('整体平移 ΔX / 经度向（米）', '120', '120', 'number');
    const sy = textField('整体平移 ΔY / 纬度向（米）', '-80', '-80', 'number');
    const mag = textField('逐点噪声幅度（米，0 = 不加）', '15', '15', 'number');
    const src = area('坐标（每行「点名, X, Y」；不写点名就按行号，还原时行序不能变）',
      'J1, 500123.456, 4001234.567\nJ2, 500223.456, 4001334.567', 8);
    src.ta.value = 'J1, 500123.456, 4001234.567\nJ2, 500223.456, 4001334.567\nJ3, 500323.100, 4001250.900\nJ4, 500180.000, 4001400.000';
    const out = outArea('结果（点名, X, Y）', 8);
    const info = el('p', 'note');
    const state = { rows: [] };

    function run() {
      const k = key.input.value.trim();
      const sign = dir.sel.value === 'mask' ? 1 : -1;
      const mx = parseFloat(sx.input.value) || 0;
      const my = parseFloat(sy.input.value) || 0;
      const m = Math.max(0, parseFloat(mag.input.value) || 0);
      const geo = kind.sel.value === 'geo';
      state.rows = [];
      if (!k) { out.ta.value = ''; info.textContent = '先填一个密钥：没密钥算不出偏移，脱敏后也还原不回来。'; return; }
      let bad = 0, sum = 0, max = 0;
      const lines = [];
      src.ta.value.split(/\r?\n/).forEach((line, i) => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t;]+/).filter(Boolean);
        let name = '', v = t.map(Number);
        if (Number.isNaN(v[0])) { name = t[0]; v = t.slice(1).map(x => Number(String(x).replace(/[,_]/g, ''))); }
        if (v.length < 2 || !isFinite(v[0]) || !isFinite(v[1])) { bad++; return; }
        const nm = name || ('P' + (i + 1));
        const n = noiseOf(k, nm, m);
        let x = v[0], y = v[1];
        if (geo) {
          const mPerLon = 111320 * Math.cos(y * Math.PI / 180) || 111320;
          x += sign * (mx + n.dx) / mPerLon;
          y += sign * (my + n.dy) / 111320;
        } else {
          x += sign * (mx + n.dx);
          y += sign * (my + n.dy);
        }
        const d = geo ? 8 : 3;
        const shift = Math.hypot(mx + n.dx, my + n.dy);
        sum += shift; max = Math.max(max, shift);
        lines.push(nm + ', ' + x.toFixed(d) + ', ' + y.toFixed(d));
        state.rows.push([nm, x.toFixed(d), y.toFixed(d)]);
      });
      out.ta.value = lines.join('\n');
      if (!lines.length) { info.textContent = '没解析出坐标：每行至少要有 X 和 Y 两个数。'; return; }
      const weird = geo && state.rows.some(r => Math.abs(parseFloat(r[1])) > 180 || Math.abs(parseFloat(r[2])) > 90);
      info.textContent = lines.length + ' 个点 · 平均位移 ' + fmt(+(sum / lines.length).toFixed(2)) + ' m · 最大 ' + fmt(+max.toFixed(2)) + ' m'
        + (bad ? ' · 有 ' + bad + ' 行没解析出来' : '')
        + (geo ? ' · 经纬度按每点自己的纬度换算（1° 纬度 ≈ 111.32 km）' : '')
        + (weird ? ' · 注意：有坐标超出 ±180 / ±90，看着不像经纬度，平面坐标请把上面切回「平面」' : '');
    }

    [key.input, sx.input, sy.input, mag.input].forEach(i => i.addEventListener('input', run));
    src.ta.addEventListener('input', run);
    [dir.sel, kind.sel].forEach(s => s.addEventListener('change', run));
    root.append(row(dir, kind, key), row(sx, sy, mag), src,
      btns(btn('执行', run, 'primary'), copyBtn(() => out.ta.value),
        btn('下载 CSV', () => download('脱敏坐标.csv', '点名,X,Y\n' + state.rows.map(r => r.join(',')).join('\n'), 'text/csv;charset=utf-8'), 'ghost')),
      out, info,
      note('偏移 = 整体平移 + 每个点自己的噪声，噪声由「密钥 + 点名」算出来，所以：同一个密钥、同样的点名（没有点名就同样的行序），就能原样还原。<br>'
        + '换了密钥、改了点名、删了中间的点，还原都会错位——这不是 bug，是逐点噪声的固有代价。只做整体平移（噪声填 0）则与顺序无关，随便还原。<br>'
        + '别把密钥和数据放在同一个文件里一起发出去，那样等于没脱敏。'));
    run();
  }

  TT.add([
    {
      id: 'crc', cat: '数值与单位', icon: '⊕', title: 'CRC 与校验和',
      desc: 'CRC16/MODBUS、CCITT、XMODEM、CRC32、LRC、BCC 一次算全，直接给出「该先发哪个字节」。',
      kw: 'crc crc16 modbus crc32 lrc bcc 校验和 校验码 通讯 规约 串口 报文',
      ui: crcUI
    },
    {
      id: 'timezone', cat: '数值与单位', icon: '🌐', title: '跨时区会议时间',
      desc: '选几个城市看同一时刻的当地时间，自动处理夏令时，还能找出谁都在上班的整点。',
      kw: '时区 时差 会议 跨时区 世界时钟 夏令时 utc 时区转换 开会时间',
      ui: timezoneUI
    },
    {
      id: 'loan-tax', cat: '数值与单位', icon: '🏠', title: '房贷月供与个税',
      desc: '等额本息/等额本金月供与总利息、逐月明细导出；工资累计预扣逐月表和年终奖两种计税对比。',
      kw: '房贷 月供 等额本息 等额本金 贷款 利息 按揭 提前还款 个税 个人所得税 累计预扣 年终奖 到手工资 税后',
      ui: loanTaxUI
    },
    {
      id: 'dxf-shp', cat: '数据与格式', icon: '📐', title: 'DWG / DXF 转 SHP',
      desc: '把 CAD 图纸转成 Shapefile：点、线、面自动分成三套图层，块参照按插入点展开，坐标系可设（CGCS2000/西安80/北京54/WGS84 × 3度带/6度带/UTM/经纬度），带号与中央子午线互推，Y 的 8 位带号可保留或去掉。',
      kw: 'dwg dxf shp shapefile cad 转换 图纸 图层 arcgis qgis 导出 cad转shp dxf转shp 多段线 块 参照 点线面 坐标系 prj 投影 带号 中央子午线 3度带 6度带 utm 西安80 北京54 cgcs2000 wgs84 epsg',
      ui: dxfSHPUI
    },
    {
      id: 'coord-area', cat: '数值与单位', icon: '🗺', title: '坐标面积与周长',
      desc: '把一圈顶点（平面 E,N 或经纬度）粘进来，直接出面积、亩、公顷、周长和外包框，自相交会提醒。',
      kw: 'area 面积 周长 亩 公顷 多边形 地块 宗地 顶点 坐标 计算 面积计算 闭合',
      ui: coordAreaUI
    },
    {
      id: 'helmert', cat: '数值与单位', icon: '📡', title: '七参数 / 四参数',
      desc: '拿几组公共点反算两套坐标系之间的平移、旋转、尺度：四参数（平面）和七参数（空间 Bursa-Wolf），带逐点残差与中误差。',
      kw: 'helmert 七参数 四参数 三参数 布尔莎 bursa 相似变换 基准转换 公共点 最小二乘 平差 参数求解 坐标转换 dx dy dz 旋转 尺度 ppm 西安80 北京54 wgs84 cgcs2000',
      ui: helmertUI
    },
    {
      id: 'earthwork', cat: '数值与单位', icon: '⛰', title: '土方量',
      desc: '方格网或三角网算填方、挖方、净方：填现状高程或散点，给设计标高，出每格/每三角的体积明细。',
      kw: '土方 土方量 挖方 填方 净方 场平 平整 场地 方格网 三角网 delaunay 断面 高程 方量 计算 结算',
      ui: earthworkUI
    },
    {
      id: 'azimuth', cat: '数值与单位', icon: '🧭', title: '坐标正反算',
      desc: '方位角 + 距离推坐标（导线推算），或两点反算方位角、距离、象限角，批量、认度分秒。',
      kw: '方位角 距离 坐标正算 坐标反算 导线 推算 象限角 放样 测量 坐标增量 极坐标 dx dy',
      ui: azimuthUI
    },
    {
      id: 'coord-mask', cat: '数值与单位', icon: '🫥', title: '坐标脱敏',
      desc: '对外交数据时整体平移 + 逐点加噪声，密钥可逆还原；经纬度和平面坐标都支持，可导 CSV。',
      kw: '坐标 脱敏 偏移 噪声 保密 打散 还原 可逆 平移 加密 测绘 数据外发 隐私',
      ui: coordMaskUI
    },
    {
      id: 'slope', cat: '数值与单位', icon: '🏔', title: '坡度与高差',
      desc: '水平距离和高差互算坡度百分比、千分比、角度和 1:n，也能按两点坐标算斜距，支持批量。',
      kw: 'slope 坡度 高差 坡比 坡长 斜距 角度 百分比 千分 两点 上坡 下坡',
      ui: slopeUI
    },
    {
      id: 'rmb', cat: '数值与单位', icon: '💰', title: '人民币大写',
      desc: '金额与财务大写双向转换，支持角分、负数、到万亿，可批量。',
      kw: 'rmb 人民币 大写 金额 财务 发票 报销 支票 壹贰叁 小写 转换',
      ui: rmbUI
    },
    {
      id: 'unit', cat: '数值与单位', icon: '📐', title: '单位换算',
      desc: '长度、重量、面积、体积、温度、速度、数据、时间、压强、能量、功率、角度，还有按天/月/年折算的流量与产量（万立/天、万吨/年…），一次换出全部单位。',
      kw: 'unit convert 换算 厘米 英寸 斤 磅 温度 摄氏度 华氏 千吨 千立 千立方米 万吨 万立 万立方米 吨/天 立方米 每天 每月 每年 流量 产量',
      ui: unitConvertUI
    },
    /* 已并入「坐标系互转」面板底部（2026-12-21）；这里保留注释，必要时可一键恢复独立入口
    {
      id: 'dms', cat: '数值与单位', icon: '🧭', title: '度分秒换算',
      desc: '十进制度、度分秒、度.分秒（d.mmss）三种写法批量互转，带点名，可导出 CSV。',
      kw: 'dms 度分秒 角度 度数 十进制度 度.分秒 dmss 测量 cad 经纬度 换算 经纬 度分秒转度 度转度分秒 批量',
      ui: dmsUI
    },
    */
    {
      id: 'capacity', cat: '数值与单位', icon: '🏭', title: '规模核算',
      desc: '填一个设计规模（每天的 / 每月的 / 每年的），直接出日、月、年三档总量，吨与千吨/万吨、方与千立/万立一并列出。',
      kw: 'capacity 规模 核算 产能 产量 设计规模 日规模 总量 每日 每月 每年 万吨 万立 千吨 千立 倒推 报表',
      ui: capacityUI
    },
    {
      id: 'scale', cat: '数值与单位', icon: '⤢', title: '比例缩放',
      desc: '按 1:N 或倍数放大缩小：长度 ×k、面积 ×k²、体积 ×k³、时间 ×k 一次算齐，也能反过来由两个值推比例。',
      kw: 'scale 比例 缩放 放大 缩小 图纸 模型 平方 立方 倍数 百分比 面积 体积 时间',
      ui: scaleUI
    },
    {
      id: 'ratio', cat: '数值与单位', icon: '📉', title: '缩放比例反算',
      desc: '填原值和结果值，直接出缩放/扩大多少倍、百分之多少、比例写法，面积体积还能折算回线性尺寸。',
      kw: 'ratio 比例 反算 缩放 扩大 缩小 百分比 倍数 变化率 原值 结果 增长 下降 面积 体积 线性',
      ui: ratioUI
    },
    {
      id: 'coord', cat: '数值与单位', icon: '🌐', title: '坐标系互转',
      desc: '北京 54 / 西安 80 / WGS84 / CGCS2000 / 火星 GCJ-02 / 百度 BD09 批量互转，经纬度与高斯平面双向；内置度分秒、度.分秒 ↔ 十进制度互转；支持导入 CSV 与 SHP（点/线/面都认，自动读 prj 判断经纬度/平面、中央子午线与基准），导出 CSV 与 SHP（可选点 / 封闭线 / 封闭面）并标明目标坐标系。',
      kw: 'coord 坐标 坐标系 54 80 84 2000 北京54 西安80 WGS84 CGCS2000 火星 GCJ02 高德 腾讯 百度 BD09 加偏 偏移 大地坐标 高斯 投影 七参数 三参数 经纬度 度分秒 批量 带号 换带 分带 3度带 6度带 中央子午线 shp shapefile 矢量 导出 图层 arcgis qgis 度分秒 dms 十进制度 度 分 秒 角度 换算',
      ui: coordUI
    },
    {
      id: 'coordstr', cat: '数值与单位', icon: '🧩', title: '坐标串转换',
      desc: '解析「区域个数, 拐点个数, 点标识, X, Y …, 起标高, 止标高, 矿体标识, 面积符号」这类储量/矿权报盘坐标串，按坐标系批量转换后原样回填，可导出 CSV 与 SHP（每区一个面）。',
      kw: 'coordstr 坐标串 储量 矿权 拐点 报盘 格式 面积 累加 矿体 标高 区域 面 多边形 转换 shp 导出 批量 桩点 边界',
      ui: coordStrUI
    },
    {
      id: 'base', cat: '数值与单位', icon: '🔢', title: '进制转换',
      desc: '二、八、十、十六、三十六进制互转，支持 0x / 0b / 0o 前缀。',
      kw: 'base radix binary hex 二进制 十六进制',
      ui: baseUI
    },
    {
      id: 'roman', cat: '数值与单位', icon: 'Ⅻ', title: '罗马数字',
      desc: '1–3999 与罗马数字互转。',
      kw: 'roman 罗马',
      ui: convert({
        inLabel: '数字或罗马数字', inPH: '2026 或 MMXXVI', inValue: '2024', outLabel: '另一边',
        run(v) {
          const s = v.trim();
          if (!s) return '';
          if (/^[IVXLCDMivxlcdm]+$/.test(s)) return String(fromRoman(s));
          const n = parseInt(s, 10);
          if (!Number.isInteger(n)) throw new Error('既不是整数也不是罗马数字');
          return toRoman(n);
        }
      })
    },
    {
      id: 'percent', cat: '数值与单位', icon: '％', title: '百分比计算',
      desc: '比例、增减幅、按百分比取数，六种常见问法一次算完。',
      kw: 'percent 百分比 增长率',
      ui: percentUI
    },
    {
      id: 'math', cat: '数值与单位', icon: '∑', title: '表达式计算',
      desc: '加减乘除、乘方、阶乘、括号，以及 sqrt/sin/cos/log 等函数。',
      kw: 'math calc 计算器 表达式',
      ui: convert({
        inLabel: '表达式', inPH: '(1+2)*3^2 + sqrt(16)', outLabel: '结果', rows: 3,
        extra(root, api) {
          root.append(el('p', 'note', '可用：+ - * / % ^ ! ( )、pi、e、sqrt cbrt sin cos tan asin acos atan ln log2 log exp abs round floor ceil'));
        },
        run(v) {
          if (!v.trim()) return '';
          const r = evaluate(v);
          return fmt(r);
        }
      })
    },
    {
      id: 'factor', cat: '数值与单位', icon: '🧮', title: '质因数分解',
      desc: '拆成质因数连乘，顺带给出约数个数与是否为质数。',
      kw: 'prime factor 质数 约数',
      ui: convert({
        inLabel: '整数（2 以上）', inPH: '360', inValue: '360', rows: 2,
        run(v) {
          const s = v.trim();
          if (!s) return '';
          const n = parseInt(s.replace(/[,_ ]/g, ''), 10);
          const f = factorize(n);
          const grouped = {};
          f.forEach(p => { grouped[p] = (grouped[p] || 0) + 1; });
          const expr = Object.keys(grouped).map(p => grouped[p] > 1 ? p + '^' + grouped[p] : p).join(' × ');
          const count = Object.values(grouped).reduce((a, c) => a + 1, 0) && Object.values(grouped).reduce((a, c) => a * (c + 1), 1);
          return n + ' = ' + expr + '\n质因数：' + f.join(', ') + '\n约数个数：' + count + '\n是否为质数：' + (f.length === 1 && f[0] === n ? '是' : '不是');
        }
      })
    },
    {
      id: 'random', cat: '数值与单位', icon: '🎲', title: '随机数生成',
      desc: '指定范围和个数，生成随机整数或小数，可去重。',
      kw: 'random 随机 抽签 骰子',
      ui(root) {
        const min = textField('最小值', '1', '1', 'number');
        const max = textField('最大值', '100', '100', 'number');
        const cnt = textField('个数', '5', '5', 'number');
        const dec = selectField('类型', [{ value: 'int', label: '整数' }, { value: 'float', label: '小数（两位）' }], 'int');
        const uniq = el('label', 'lab');
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = true;
        uniq.append(cb, document.createTextNode(' 去重'));
        const out = outArea('结果', 6);
        function run() {
          const a = parseFloat(min.input.value), b = parseFloat(max.input.value), c = Math.min(parseInt(cnt.input.value, 10) || 1, 500);
          if (!isFinite(a) || !isFinite(b)) { out.ta.value = '范围填完整'; return; }
          const lo = Math.min(a, b), hi = Math.max(a, b);
          const res = [];
          const seen = new Set();
          let guard = 0;
          while (res.length < c && guard++ < 20000) {
            const v = dec.sel.value === 'int' ? Math.floor(Math.random() * (hi - lo + 1)) + lo : +(Math.random() * (hi - lo) + lo).toFixed(2);
            if (cb.checked) { if (seen.has(v)) continue; seen.add(v); }
            res.push(v);
          }
          out.ta.value = res.join('  ');
        }
        root.append(row(min, max, cnt), row(dec, uniq), btns(btn('生成', run, 'primary'), copyBtn(() => out.ta.value)), out);
        run();
      }
    }
  ]);
})();

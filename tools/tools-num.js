/* 数值与单位 */
(function () {
  const { el, row, btns, btn, note, table, selectField, textField, area, outArea, copyBtn, flash, convert } = TT;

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
      const pct = y === 0 ? NaN : x / y * 100;
      out.append(table(['问法', '答案'], [
        ['A 占 B 的比例', fmt(pct) + ' %'],
        ['A 比 B 多 / 少', fmt((x - y) / (y || 1) * 100) + ' %'],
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

  TT.add([
    {
      id: 'unit', cat: '数值与单位', icon: '📐', title: '单位换算',
      desc: '长度、重量、面积、体积、温度、速度、数据、时间、压强、能量、功率、角度，还有按天/月/年折算的流量与产量（万立/天、万吨/年…），一次换出全部单位。',
      kw: 'unit convert 换算 厘米 英寸 斤 磅 温度 摄氏度 华氏 千吨 千立 千立方米 万吨 万立 万立方米 吨/天 立方米 每天 每月 每年 流量 产量',
      ui: unitConvertUI
    },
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

/* 心灵测试屋 · 共用引擎
 * 用法：页面里 <div id="app"></div>，加载 ../assets/engine.js 与本页 config.js，
 * config.js 里 QE.mount(CFG) 即可。
 */
(function(){
  'use strict';

  var HKEY = 'sqwp.history.v1';

  /* ---------------- 存储 ---------------- */
  function readAll(){
    try{
      var raw = localStorage.getItem(HKEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Object.prototype.toString.call(arr) === '[object Array]' ? arr : [];
    }catch(e){ return []; }
  }
  // 不做条数上限；只在浏览器存储确实写不下时，从最旧的开始让位
  function writeAll(arr){
    var list = arr.slice();
    for (var i = 0; i < 60; i++){
      try{
        localStorage.setItem(HKEY, JSON.stringify(list));
        return;
      }catch(e){
        if (!list.length) return;
        list = list.slice(0, Math.max(0, list.length - (list.length > 20 ? 10 : 1)));
      }
    }
  }
  function saveRecord(rec){
    var arr = readAll();
    rec.at = Date.now();
    var today = new Date().toDateString();
    // 同一天、同一测试、同一结果，只保留最新一条（每日一签之类不会堆重复）
    if (arr.length && arr[0].tid === rec.tid && arr[0].name === rec.name &&
        new Date(arr[0].at).toDateString() === today){
      arr.shift();
    }
    arr.unshift(rec);
    writeAll(arr);
  }
  function removeRecord(at){
    writeAll(readAll().filter(function(r){ return String(r.at) !== String(at); }));
  }
  function clearAll(){ writeAll([]); }

  /* ---------------- 小工具 ---------------- */
  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }
  function fmtTime(ts){
    var d = new Date(ts);
    function p(n){ return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  var toastTimer;
  function toast(msg){
    var t = $('toast');
    if (!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove('on'); }, 1700);
  }
  function copyText(text, okMsg){
    function fallback(){
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); toast(okMsg); }
      catch(e){ toast('复制失败，请手动长按选择'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){ toast(okMsg); }, fallback);
    } else { fallback(); }
  }
  // 稳定字符串哈希 → 0..n-1
  function hashPick(str, n){
    var h = 2166136261;
    for (var i = 0; i < str.length; i++){
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    // finalization：FNV 低位偏置明显，混开后再取模
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) % n;
  }

  /* ---------------- 站点骨架 ---------------- */
  function mount(cfg){
    cfg = cfg || {};
    cfg.root = cfg.root || '../';
    var app = $('app') || document.body.appendChild(Object.assign(document.createElement('div'), { id:'app' }));
    document.title = cfg.pageTitle || cfg.name || document.title;

    var html = '' +
      '<div class="bar">' +
        '<span class="nm">' + esc(cfg.name || '心灵测试屋') + '</span>' +
        '<span>' +
          '<a class="lk" href="' + cfg.root + 'history/index.html" target="_blank" rel="noopener">我的记录</a> ' +
          '<a class="lk" href="' + cfg.root + '../index.html" target="_blank" rel="noopener">首页</a>' +
        '</span>' +
      '</div>' +
      '<section class="view on" id="v-home"></section>' +
      '<section class="view" id="v-quiz"></section>' +
      '<section class="view" id="v-result"></section>';
    app.innerHTML = html;

    var V = { home:$('v-home'), quiz:$('v-quiz'), res:$('v-result') };
    function show(k){
      Object.keys(V).forEach(function(x){ V[x].classList.toggle('on', x === k); });
      window.scrollTo({ top:0, behavior:'smooth' });
    }

    var state = { idx:0, answers:[], fields:{}, phase:'self' };
    var duoA = null; // 邀请方数据

    /* ---------- 首页 ---------- */
    function renderHome(){
      var invitee = cfg.mode === 'duo' && getParam('a');
      if (invitee){
        duoA = { answers:decodeAnswers(getParam('a'), (cfg.duo.questions || []).length), name:getParam('an') || '对方' };
      }
      var intro = (cfg.intro || []).map(function(it){
        return '<div class="note"><b>' + esc(it[0]) + '</b>' + esc(it[1]) + '</div>';
      }).join('');

      var fields = (cfg.fields || []).map(fieldHtml).join('');
      var fieldsBox = fields ? '<div class="form">' + fields + '</div>' : '';

      var head = '<div class="hero">' +
        (cfg.badge ? '<span class="badge">' + esc(cfg.badge) + '</span>' : '') +
        '<h1>' + (cfg.title || esc(cfg.name)) + '</h1>' +
        (cfg.sub ? '<p class="sub">' + esc(cfg.sub) + '</p>' : '') +
        (invitee ? '<div class="duo-box"><b>' + esc(duoA.name) + '</b> 已经答完了，现在轮到你。答完就能看到你们的合盘结果。</div>' : '') +
        (intro ? '<div class="notes">' + intro + '</div>' : '') +
        fieldsBox +
        '<button class="btn" id="startBtn" type="button">' + esc(invitee ? '轮到我，开始' : (cfg.startLabel || '开始')) + '</button>' +
        (cfg.hint ? '<p class="hint-bottom">' + esc(cfg.hint) + '</p>' : '') +
        '</div>';
      V.home.innerHTML = head;

      $('startBtn').addEventListener('click', function(){
        if (cfg.fields && !collectFields()) return;
        state.idx = 0; state.answers = [];
        var qs = currentQuestions();
        if (!qs.length){ doCompute(); return; }
        show('quiz'); renderQuiz();
      });
    }

    function fieldHtml(f){
      var id = 'f_' + f.key;
      if (f.type === 'select'){
        var opts = (f.options || []).map(function(o){
          var val = (o.value !== undefined) ? o.value : o;
          var lab = (o.label !== undefined) ? o.label : o;
          return '<option value="' + esc(val) + '"' + (String(f.def) === String(val) ? ' selected' : '') + '>' + esc(lab) + '</option>';
        }).join('');
        return '<div class="field"><label for="' + id + '">' + esc(f.label) + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</label>' +
          '<select id="' + id + '" data-k="' + esc(f.key) + '">' + opts + '</select></div>';
      }
      var type = f.type === 'time' ? 'time' : (f.type === 'date' ? 'date' : (f.type === 'number' ? 'number' : 'text'));
      return '<div class="field"><label for="' + id + '">' + esc(f.label) + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</label>' +
        '<input id="' + id + '" data-k="' + esc(f.key) + '" type="' + type + '"' +
        (f.def !== undefined ? ' value="' + esc(f.def) + '"' : '') +
        (f.type === 'number' ? ' step="0.1"' : '') + '></div>';
    }

    function collectFields(){
      var ok = true;
      (cfg.fields || []).forEach(function(f){
        var el = document.querySelector('[data-k="' + f.key + '"]');
        var v = el ? el.value.trim() : '';
        if (!v && f.required !== false){
          if (f.required){
            ok = false;
            el && el.focus();
            toast('请先填写「' + f.label + '」');
          }
        }
        state.fields[f.key] = v;
      });
      return ok;
    }

    /* ---------- 题目 ---------- */
    function currentQuestions(){
      if (cfg.mode === 'duo') return (cfg.duo && cfg.duo.questions) || [];
      return cfg.questions || [];
    }

    function renderQuiz(){
      var qs = currentQuestions();
      var q = qs[state.idx];
      var picked = state.answers[state.idx];
      var opts = q.o.map(function(o, i){
        return '<button class="opt' + (picked === i ? ' pick' : '') + '" type="button" data-i="' + i + '">' + esc(o.t) + '</button>';
      }).join('');
      V.quiz.innerHTML = '' +
        '<div class="q-top"><button class="back" id="backBtn" type="button" aria-label="上一题">←</button>' +
        '<span class="step"><em>' + (state.idx + 1) + '</em> / ' + qs.length + '</span></div>' +
        '<div class="bar-line"><i style="width:' + (state.idx / qs.length * 100) + '%"></i></div>' +
        '<div class="q-card">' + (q.tag ? '<span class="q-tag">' + esc(q.tag) + '</span>' : '') +
        '<h2>' + esc(q.q) + '</h2><div class="opts" id="qOpts">' + opts + '</div></div>';

      $('qOpts').addEventListener('click', function(e){
        var b = e.target.closest('.opt');
        if (!b) return;
        state.answers[state.idx] = Number(b.dataset.i);
        renderQuiz();
        setTimeout(function(){
          if (state.idx < qs.length - 1){ state.idx++; renderQuiz(); }
          else { afterQuiz(); }
        }, 160);
      });
      $('backBtn').addEventListener('click', function(){
        if (state.idx === 0){ show('home'); return; }
        state.idx--; renderQuiz();
      });
    }

    function afterQuiz(){
      if (cfg.mode === 'duo' && !duoA){ renderInvite(); return; }
      doCompute();
    }

    /* ---------- 邀请（双人） ---------- */
    function renderInvite(){
      var link = location.origin + location.pathname + '?a=' + encodeAnswers(state.answers) +
        (state.fields.me ? '&an=' + encodeURIComponent(state.fields.me) : '');
      V.res.innerHTML = '' +
        '<div class="res">' +
          '<span class="res-badge">第一步完成</span>' +
          '<div class="res-ico">💌</div>' +
          '<div class="res-name">把链接发给 TA</div>' +
          '<div class="res-sub">TA 打开链接答完，你们的结果就会自动算出来</div>' +
          '<div class="duo-box">' +
            '<b>怎么用</b><br>1. 复制下面的链接，发给对方<br>2. 对方打开后直接答题，无需注册<br>3. 对方答完当场看到你们的结果，你也可以让他把结果链接发回来' +
            '<textarea class="link-out" id="linkOut" readonly rows="4">' + esc(link) + '</textarea>' +
          '</div>' +
          '<div class="act">' +
            '<button class="btn" id="copyLink" type="button">复制邀请链接</button>' +
            '<button class="btn ghost" id="callDiag" type="button">对方不在？先看单人部分</button>' +
          '</div>' +
        '</div>' +
        '<p class="foot">链接里只带答题选项，不含任何个人信息</p>';
      show('res');
      $('linkOut').addEventListener('focus', function(){ this.select(); });
      $('copyLink').addEventListener('click', function(){ copyText(link, '链接已复制，去发给 TA'); });
      var diag = $('callDiag');
      if (cfg.duo && typeof cfg.duo.solo === 'function'){
        diag.addEventListener('click', function(){
          var r = cfg.duo.solo({ answers:state.answers, name:state.fields.me || '你' });
          duoA = null;
          renderResult(r, { record:true, solo:true });
        });
      } else { diag.style.display = 'none'; }
    }

    function encodeAnswers(arr){
      return arr.map(function(i){ return (i === undefined ? 0 : i).toString(36); }).join('');
    }
    function decodeAnswers(str, n){
      var out = [];
      for (var i = 0; i < n; i++){
        var c = str.charAt(i);
        out.push(c ? parseInt(c, 36) : 0);
      }
      return out;
    }
    function getParam(k){
      var m = new RegExp('[?&]' + k + '=([^&#]*)').exec(location.search);
      return m ? decodeURIComponent(m[1]) : '';
    }

    /* ---------- 计算 ---------- */
    function scoreOf(answers, qs){
      var raw = {};
      answers.forEach(function(ai, qi){
        var o = qs[qi] && qs[qi].o[ai];
        if (!o || !o.s) return;
        Object.keys(o.s).forEach(function(k){ raw[k] = (raw[k] || 0) + o.s[k]; });
      });
      return raw;
    }
    function maxOf(qs){
      var max = {};
      qs.forEach(function(q){
        var per = {};
        q.o.forEach(function(o){
          Object.keys(o.s || {}).forEach(function(k){
            if (!per[k] || o.s[k] > per[k]) per[k] = o.s[k];
          });
        });
        Object.keys(per).forEach(function(k){ max[k] = (max[k] || 0) + per[k]; });
      });
      return max;
    }
    function pctOf(raw, max){
      var out = {};
      Object.keys(raw).forEach(function(k){
        out[k] = max[k] ? Math.max(0, Math.min(100, Math.round(raw[k] / max[k] * 100))) : 0;
      });
      return out;
    }

    function doCompute(){
      var qs = currentQuestions();
      var result;
      if (cfg.mode === 'form' || cfg.mode === 'daily' || cfg.mode === 'custom'){
        result = cfg.compute(state.fields, state);
      } else if (cfg.mode === 'duo'){
        if (!duoA){ renderDuoInvite(); return; }
        result = cfg.duo.compute(duoA, { answers:state.answers, name:state.fields.me || '你' }, state.fields);
      } else {
        var raw = scoreOf(state.answers, qs);
        var max = maxOf(qs);
        var pct = pctOf(raw, max);
        if (typeof cfg.computeResult === 'function'){
          result = cfg.computeResult({ raw:raw, max:max, pct:pct, answers:state.answers, qs:qs, fields:state.fields });
        } else {
          result = typeResult(pct, raw);
        }
      }
      renderResult(result, { record:true });
    }

    /* ---------- 双人：第一人生成邀请链接 ---------- */
    function renderDuoInvite(){
      var me = (state.fields.me || '我').trim() || '我';
      var link = location.origin + location.pathname + '?a=' + encodeAnswers(state.answers) +
        '&an=' + encodeURIComponent(me);
      V.res.innerHTML = '<div class="res">' +
        '<span class="res-badge">双人测试 · 差一步</span>' +
        '<div class="res-ico">' + (cfg.inviteIcon || '💌') + '</div>' +
        '<div class="res-name">把这条链接发给' + esc(cfg.inviteTarget || '对方') + '</div>' +
        '<div class="res-sub">' + esc(me) + ' 已经答完了。' + esc(cfg.inviteTarget || '对方') + '打开链接答完，就能看到你们的结果。</div>' +
        '<div class="sections"><div class="sec"><b>专属链接</b><span id="duoLink" style="word-break:break-all;font-size:12px;color:#7b6f96">' + esc(link) + '</span></div>' +
        '<div class="sec p"><b>怎么发</b>复制后直接发微信 / QQ 就行，对方不用登录，答完就出结果。</div></div>' +
        '<div class="act"><div class="two">' +
          '<button class="btn mini" id="copyLinkBtn" type="button">复制链接</button>' +
          '<button class="btn mini ghost" id="againBtn" type="button">重新答一次</button>' +
        '</div><a class="btn ghost" href="' + cfg.root + 'history/index.html" target="_blank" rel="noopener">查看我的测试记录</a></div>' +
        '</div><p class="foot">链接里带着你的答案，别发给无关的人</p>';
      show('res');
      $('copyLinkBtn').addEventListener('click', function(){ copyText(link, '链接已复制，发给他吧'); });
      $('againBtn').addEventListener('click', function(){
        state.idx = 0; state.answers = []; show('quiz'); renderQuiz();
      });
    }

    function typeResult(pct, raw){
      var list = Object.keys(cfg.types).map(function(k){
        return { k:k, t:cfg.types[k], p: pct[k] || 0, r: raw[k] || 0 };
      }).sort(function(a, b){ return (b.p - a.p) || (b.r - a.r); });
      var top = list[0], second = list[1] || top, third = list[2];
      var bars = list.slice(0, 3).map(function(x, i){
        return { n:x.t.name, v:x.p, note: i === 0 ? '主系' : (i === 1 ? '次系' : '潜系') };
      });
      var L = cfg.labels || {};
      return {
        icon: top.t.icon,
        name: top.t.name,
        sub: top.t.sub,
        tags: top.t.tags || [],
        bars: bars,
        sections: [
          { t:L.desc || '你的人设说明', cls:'', body: top.t.desc },
          { t:L.love || '在关系里的样子', cls:'p', body: top.t.love },
          { t:L.pit || '容易踩的坑', cls:'a', body: top.t.pit },
          { t:L.pair || '相性与雷区', cls:'g', body: '最容易搭上：' + top.t.pair + '；最容易磨：' + top.t.clash + '。次系偏 ' + second.t.name + (third ? '，潜系偏 ' + third.t.name : '') + '。' }
        ],
        share: '我在「' + cfg.name + '」里测出的是「' + top.t.name + '」：' + top.t.sub
      };
    }

    /* ---------- 结果 ---------- */
    function renderResult(r, opt){
      opt = opt || {};
      r = r || {};
      var bars = (r.bars || []).map(function(b){
        return '<div class="dim"><div class="d-h"><span class="n">' + esc(b.n) +
          (b.note ? '<span>' + esc(b.note) + '</span>' : '') + '</span>' +
          '<span class="v">' + b.v + '%</span></div>' +
          '<div class="track"><i data-w="' + b.v + '"></i></div></div>';
      }).join('');
      var tags = (r.tags || []).length
        ? '<div class="tags">' + r.tags.map(function(t){ return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
      var secs = (r.sections || []).map(function(s){
        return '<div class="sec ' + (s.cls || '') + '"><b>' + esc(s.t) + '</b>' + s.body + '</div>';
      }).join('');

      V.res.innerHTML = '' +
        '<div class="res">' +
          '<span class="res-badge">' + esc(r.badge || '测试结果') + '</span>' +
          '<div class="res-ico">' + (r.icon || '✨') + '</div>' +
          '<div class="res-name">' + esc(r.name || '') + '</div>' +
          (r.sub ? '<div class="res-sub">' + esc(r.sub) + '</div>' : '') +
          tags +
          (bars ? '<div class="bars">' + bars + '</div>' : '') +
          (r.extra ? r.extra : '') +
          (secs ? '<div class="sections">' + secs + '</div>' : '') +
          '<div class="act">' +
            '<div class="two">' +
              '<button class="btn mini" id="shareBtn" type="button">复制结果</button>' +
              '<button class="btn mini ghost" id="againBtn" type="button">再测一次</button>' +
            '</div>' +
            '<a class="btn ghost" href="' + cfg.root + 'history/index.html" target="_blank" rel="noopener">查看我的测试记录</a>' +
          '</div>' +
        '</div>' +
        '<p class="foot">' + (cfg.foot || '结果已自动保存在本机浏览器，随时可以回来查看') + '</p>';
      show('res');

      setTimeout(function(){
        Array.prototype.forEach.call(V.res.querySelectorAll('.track i'), function(el){
          el.style.width = el.getAttribute('data-w') + '%';
        });
      }, 60);

      if (opt.record){
        saveRecord({
          tid: cfg.id,
          tname: cfg.name,
          href: cfg.root + cfg.id + '/index.html',
          icon: r.icon || '✨',
          name: r.name || '',
          sub: r.sub || '',
          badge: r.badge || '测试结果',
          bars: r.bars || [],
          sections: (r.sections || []).map(function(s){ return { t:s.t, body:s.body }; }),
          tags: r.tags || []
        });
      }

      $('shareBtn').addEventListener('click', function(){
        var lines = [ (r.share || r.name) + '' ];
        (r.sections || []).slice(0, 2).forEach(function(s){ lines.push(s.t + '：' + s.body.replace(/<[^>]+>/g, '')); });
        lines.push(location.href);
        copyText(lines.join('\n'), '结果和链接已复制');
      });
      $('againBtn').addEventListener('click', function(){
        state.idx = 0; state.answers = []; duoA = duoA && cfg.mode === 'duo' ? null : null;
        var qs = currentQuestions();
        if (!qs.length){ show('home'); renderHome(); return; }
        show('quiz'); renderQuiz();
      });
    }

    /* ---------- 启动 ---------- */
    if (cfg.mode === 'form' || cfg.mode === 'daily' || cfg.mode === 'custom' || cfg.mode === 'duo'){
      renderHome();
    } else {
      renderHome();
    }

    window.QE_DEBUG = { scoreOf:scoreOf, maxOf:maxOf, pctOf:pctOf, hashPick:hashPick };

    /* ---------- 自测钩子：?qe_autotest=1 自动答题并出结果，用于开发期验证 ---------- */
    if (getParam('qe_autotest')){
      (cfg.fields || []).forEach(function(f){
        state.fields[f.key] = (f.def !== undefined ? String(f.def) : '');
      });
      var qs2 = currentQuestions();
      var allQs = cfg.mode === 'duo' ? (cfg.duo.questions || []) : qs2;
      var autoAns = allQs.map(function(q, i){
        return hashPick('auto' + i + q.q, q.o.length);
      });
      if (cfg.mode === 'duo'){
        var dres;
        duoA = { answers:autoAns, name:'测试甲' };
        state.answers = autoAns.map(function(a){ return a; });
        state.fields.me = state.fields.me || '测试乙';
        dres = cfg.duo.compute(duoA, { answers:state.answers, name:'测试乙' }, state.fields);
        renderResult(dres, { record:true });
      } else {
        state.answers = autoAns;
        doCompute();
      }
      window.QE_AUTOTEST_DONE = true;
    }
  }

  /* ---------------- 对外 ---------------- */
  window.QE = {
    mount: mount,
    toast: toast,
    copyText: copyText,
    esc: esc,
    fmtTime: fmtTime,
    hashPick: hashPick,
    history: {
      all: readAll,
      remove: removeRecord,
      clear: clearAll,
      save: saveRecord
    }
  };
})();
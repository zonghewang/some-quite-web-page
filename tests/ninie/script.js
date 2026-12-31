/* 电子捏捏 · 五种手感
 * 结构：每种模式一个对象 { init(root), destroy(), count, hint }
 * 计数 / 音效 / 本地记录 走公共层，模式只负责"手感"。
 */
(function(){
  'use strict';

  var $ = function(id){ return document.getElementById(id); };
  var stage = $('stage');
  var hintEl = $('hint');
  var totalEl = $('total');
  var SKEY = 'sqwp.ninie.v1';

  /* ================= 存储 ================= */
  var store = loadStore();
  function loadStore(){
    try{
      var raw = JSON.parse(localStorage.getItem(SKEY) || '{}');
      return {
        total: raw.total | 0,
        modes: raw.modes || {},
        log: Object.prototype.toString.call(raw.log) === '[object Array]' ? raw.log : []
      };
    }catch(e){ return { total:0, modes:{}, log:[] }; }
  }
  function persist(){
    try{ localStorage.setItem(SKEY, JSON.stringify(store)); }catch(e){}
  }
  function addCount(mode, n){
    store.total += n;
    store.modes[mode] = (store.modes[mode] | 0) + n;
    totalEl.textContent = store.total;
    persist();
  }
  function pushLog(mode, n, extra){
    store.log.unshift({ at: Date.now(), mode: mode, n: n, extra: extra || '' });
    if (store.log.length > 60) store.log.length = 60;
    persist();
  }

  /* ================= 音效 ================= */
  var AC = null, muted = false;
  function ctx(){
    if (!AC){
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
    }
    if (AC.state === 'suspended'){ try{ AC.resume(); }catch(e){} }
    return AC;
  }
  function tone(o){
    if (muted) return;
    var ac = ctx(); if (!ac) return;
    var t = ac.currentTime;
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t + (o.dur || 0.1));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.16, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (o.dur || 0.1));
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + (o.dur || 0.1) + 0.03);
  }
  function noise(o){
    if (muted) return;
    var ac = ctx(); if (!ac) return;
    var dur = o.dur || 0.06;
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = o.freq || 1600; bp.Q.value = o.q || 1.1;
    var g = ac.createGain(); g.gain.value = o.gain || 0.12;
    src.connect(bp); bp.connect(g); g.connect(ac.destination);
    src.start();
  }
  var sfx = {
    pop: function(){ noise({ dur:0.05, freq:1700, q:1.4, gain:0.15 }); tone({ f0:760 + Math.random()*260, f1:190, dur:0.075, gain:0.1 }); },
    squish: function(){ noise({ dur:0.13, freq:420, q:0.8, gain:0.1 }); tone({ f0:190, f1:120, dur:0.14, gain:0.08, type:'triangle' }); },
    boing: function(){ tone({ f0:250, f1:520, dur:0.11, gain:0.12, type:'triangle' }); setTimeout(function(){ tone({ f0:520, f1:300, dur:0.16, gain:0.09, type:'triangle' }); }, 90); },
    burst: function(){ noise({ dur:0.3, freq:900, q:0.6, gain:0.22 }); tone({ f0:420, f1:70, dur:0.26, gain:0.14, type:'sawtooth' }); },
    slime: function(){ noise({ dur:0.2, freq:300, q:0.5, gain:0.1 }); tone({ f0:150, f1:260, dur:0.2, gain:0.07, type:'sine' }); }
  };
  function vibrate(ms){
    if (muted) return;
    if (navigator.vibrate){ try{ navigator.vibrate(ms); }catch(e){} }
  }

  /* ================= 公用小工具 ================= */
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
  function el(tag, cls, html){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function toastMsg(msg){
    if (window.QE && QE.toast){ QE.toast(msg); return; }
    var t = $('toast');
    if (!t){ t = el('div', 'toast'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastMsg._t);
    toastMsg._t = setTimeout(function(){ t.classList.remove('on'); }, 1600);
  }

  /* ================= 模式 1：泡泡纸 ================= */
  var paper = {
    hint: '按住屏幕，一格一格戳过去',
    count: 0,
    init: function(root){
      var wrap = el('div', 'paper');
      var pad = el('div', 'paper__pad');
      wrap.appendChild(pad);
      root.appendChild(wrap);
      this.pad = pad; this.wrap = wrap;
      this.left = 0; this.down = false; this.t0 = 0;

      var self = this;
      function build(){
        pad.innerHTML = '';
        var w = pad.clientWidth || 320;
        var h = pad.clientHeight || 420;
        var size = w < 380 ? 34 : w < 480 ? 38 : 42;
        var gap = 5;
        var cols = Math.max(5, Math.floor((w + gap) / (size + gap)));
        var rows = Math.max(4, Math.floor((h + gap) / (size + gap)));
        pad.style.setProperty('--cols', cols);
        var total = cols * rows;
        for (var i = 0; i < total; i++){
          var b = el('div', 'pb');
          b.dataset.i = i;
          pad.appendChild(b);
        }
        self.left = total;
        self.t0 = 0;
      }
      this.build = build;

      function popAt(x, y){
        var node = document.elementFromPoint(x, y);
        if (!node) return;
        var b = node.closest ? node.closest('.pb') : null;
        if (!b || b.classList.contains('popped')) return;
        if (!self.t0) self.t0 = Date.now();
        b.classList.add('popped', 'pulse');
        setTimeout(function(){ b.classList.remove('pulse'); }, 260);
        self.left--;
        self.count++;
        addCount('paper', 1);
        sfx.pop();
        vibrate(5);
        if (!self.left) finishPad();
      }

      function finishPad(){
        var ms = self.t0 ? Date.now() - self.t0 : 0;
        self.wrap.classList.add('done');
        setTimeout(function(){ self.wrap.classList.remove('done'); }, 520);
        toastMsg('这一板戳完了 · ' + Math.round(ms / 1000) + ' 秒');
        pushLog('paper', self.count, ms + 'ms');
        self.count = 0;
        setTimeout(build, 700);
      }

      pad.addEventListener('pointerdown', function(e){
        self.down = true;
        try{ pad.setPointerCapture(e.pointerId); }catch(err){}
        popAt(e.clientX, e.clientY);
        e.preventDefault();
      });
      pad.addEventListener('pointermove', function(e){
        if (!self.down) return;
        popAt(e.clientX, e.clientY);
      });
      function up(){ self.down = false; }
      pad.addEventListener('pointerup', up);
      pad.addEventListener('pointercancel', up);
      pad.addEventListener('lostpointercapture', up);
      pad.addEventListener('contextmenu', function(e){ e.preventDefault(); });

      build();
      this._rebuild = build;
      window.addEventListener('resize', this._onResize = function(){ build(); });
    },
    destroy: function(){
      window.removeEventListener('resize', this._onResize);
    }
  };

  /* ================= 模式 2：软糖 ================= */
  var gummy = {
    hint: '按住它往哪儿拖，就往哪儿拉伸，松手弹回来',
    count: 0,
    init: function(root){
      var board = el('div', 'board');
      var g = el('div', 'gummy', '<div class="gummy__dots"></div><div class="gummy__shine"></div>');
      board.appendChild(g);
      root.appendChild(board);
      this.el = g;

      var self = this, drag = null, rect = null;

      g.addEventListener('pointerdown', function(e){
        try{ g.setPointerCapture(e.pointerId); }catch(err){}
        rect = g.getBoundingClientRect();
        drag = { x0: e.clientX, y0: e.clientY, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
        g.classList.add('grabbing');
        self.count++;
        addCount('gummy', 1);
        sfx.squish();
        vibrate(8);
        e.preventDefault();
      });

      g.addEventListener('pointermove', function(e){
        if (!drag) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var max = 78;
        var d = clamp(dist, 0, max) / max;               // 0~1 拉伸强度
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        var sx = 1 + d * 0.26;
        var sy = 1 - d * 0.2;
        g.style.transform =
          'translate(' + (clamp(dx, -70, 70) * 0.34).toFixed(1) + 'px,' + (clamp(dy, -70, 70) * 0.34).toFixed(1) + 'px)' +
          ' rotate(' + (ang > 90 ? ang - 180 : ang < -90 ? ang + 180 : ang).toFixed(1) + 'deg) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
      });

      function release(){
        if (!drag) return;
        drag = null;
        g.classList.remove('grabbing');
        g.style.transform = '';
      }
      g.addEventListener('pointerup', release);
      g.addEventListener('pointercancel', release);
      g.addEventListener('lostpointercapture', release);
      g.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    },
    destroy: function(){}
  };

  /* ================= 模式 3：包子脸 ================= */
  var face = {
    hint: '捏它的脸，五官会被挤歪，松手自己弹回来',
    count: 0,
    init: function(root){
      var board = el('div', 'board');
      var f = el('div', 'face',
        '<div class="face__skin"></div>' +
        '<div class="face__eye l"></div><div class="face__eye r"></div>' +
        '<div class="face__blush l"></div><div class="face__blush r"></div>' +
        '<div class="face__mouth"></div>');
      board.appendChild(f);
      root.appendChild(board);
      this.el = f;

      var self = this, drag = null, rect = null, eyeL, eyeR, blushL, blushR, mouth, skin;

      f.addEventListener('pointerdown', function(e){
        eyeL = f.querySelector('.face__eye.l'); eyeR = f.querySelector('.face__eye.r');
        blushL = f.querySelector('.face__blush.l'); blushR = f.querySelector('.face__blush.r');
        mouth = f.querySelector('.face__mouth'); skin = f.querySelector('.face__skin');
        rect = f.getBoundingClientRect();
        drag = {
          x0: e.clientX, y0: e.clientY,
          cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2
        };
        f.classList.add('grabbing');
        self.count++;
        addCount('face', 1);
        sfx.squish();
        vibrate(8);
        squeeze(e.clientX, e.clientY);
        e.preventDefault();
        try{ f.setPointerCapture(e.pointerId); }catch(err){}
      });

      f.addEventListener('pointermove', function(e){
        if (!drag) return;
        squeeze(e.clientX, e.clientY);
      });

      function eyeSquash(node, side, nx, dist){
        if (!node) return;
        var press = Math.max(0, side * nx);            // 该侧吃到的力 0~1
        var h = 26 - press * 24 - dist * 4;
        h = Math.max(5, h);
        node.style.height = h.toFixed(1) + 'px';
        node.style.borderRadius = h < 12 ? '6px' : '50%';
      }

      function squeeze(x, y){
        if (!rect) return;
        var nx = clamp((x - drag.cx) / (rect.width / 2), -1, 1);
        var ny = clamp((y - drag.cy) / (rect.height / 2), -1, 1);
        var dist = Math.min(1, Math.sqrt(nx * nx + ny * ny));
        f.style.transform =
          'scale(' + (1 + dist * 0.1).toFixed(3) + ',' + (1 - dist * 0.14).toFixed(3) + ')' +
          ' rotate(' + (nx * 3.4).toFixed(2) + 'deg)';
        f.classList.add('squish');
        // 被捏的那一侧眼睛眯得更狠，另一侧只是被压扁一点
        eyeSquash(eyeL, -1, nx, dist);
        eyeSquash(eyeR, 1, nx, dist);
        // 腮红跟着被挤开
        blushL.style.transform = 'translate(' + (nx * -6).toFixed(1) + 'px,' + (ny * -4).toFixed(1) + 'px) scale(' + (1 + dist * 0.14).toFixed(2) + ')';
        blushR.style.transform = 'translate(' + (nx * 6).toFixed(1) + 'px,' + (ny * -4).toFixed(1) + 'px) scale(' + (1 + dist * 0.14).toFixed(2) + ')';
        // 嘴被挤成 O
        mouth.style.transform = 'translate(' + (nx * 7).toFixed(1) + 'px,' + (ny * 5).toFixed(1) + 'px)';
      }

      function release(){
        if (!drag) return;
        drag = null;
        f.classList.remove('grabbing', 'squish');
        f.style.transform = '';
        [eyeL, eyeR].forEach(function(n){ if (n){ n.style.height = ''; n.style.borderRadius = ''; } });
        [blushL, blushR].forEach(function(n){ if (n){ n.style.transform = ''; } });
        if (mouth) mouth.style.transform = '';
        sfx.boing();
      }
      f.addEventListener('pointerup', release);
      f.addEventListener('pointercancel', release);
      f.addEventListener('lostpointercapture', release);
      f.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    },
    destroy: function(){}
  };

  /* ================= 模式 4：史莱姆 ================= */
  var slime = {
    hint: '按住往外拖，会拉出一条丝，松手整坨缩回来',
    count: 0,
    init: function(root){
      var board = el('div', 'board');
      var anchor = el('div', 'anchor');
      var thread = el('div', 'thread');
      var s = el('div', 'slime',
        '<div class="slime__eye l"></div><div class="slime__eye r"></div><div class="slime__mouth"></div>');
      anchor.appendChild(thread);
      board.appendChild(anchor);
      board.appendChild(s);
      root.appendChild(board);
      this.el = s; this.thread = thread;

      var self = this, drag = null, rect = null;

      s.addEventListener('pointerdown', function(e){
        rect = s.getBoundingClientRect();
        drag = { x0: e.clientX, y0: e.clientY, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
        s.classList.add('grabbing');
        self.count++;
        addCount('slime', 1);
        sfx.slime();
        vibrate(8);
        e.preventDefault();
        try{ s.setPointerCapture(e.pointerId); }catch(err){}
      });

      s.addEventListener('pointermove', function(e){
        if (!drag) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var max = 150;
        var k = clamp(dist, 0, max) / max;
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        s.style.transform =
          'translate(' + (dx * 0.16).toFixed(1) + 'px,' + (dy * 0.16).toFixed(1) + 'px)' +
          ' rotate(' + (ang > 90 ? ang - 180 : ang < -90 ? ang + 180 : ang).toFixed(1) + 'deg)' +
          ' scale(' + (1 + k * 0.3).toFixed(3) + ',' + (1 - k * 0.24).toFixed(3) + ')';
        // 拉丝：从舞台中心朝手指方向伸出，越远越细
        thread.style.width = Math.round(dist * 1) + 'px';
        thread.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
        thread.style.opacity = dist > 8 ? String(clamp(1 - k * 0.5, 0.3, 1)) : '0';
        thread.style.height = Math.max(3, Math.round(11 - k * 8)) + 'px';
      });

      function release(){
        if (!drag) return;
        drag = null;
        s.classList.remove('grabbing');
        s.style.transform = '';
        thread.style.opacity = '0';
        sfx.boing();
      }
      s.addEventListener('pointerup', release);
      s.addEventListener('pointercancel', release);
      s.addEventListener('lostpointercapture', release);
      s.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    },
    destroy: function(){}
  };

  /* ================= 模式 5：气球 ================= */
  var balloon = {
    hint: '抓住气球往远拉，拉过头会爆，松手就弹回去',
    count: 0,
    init: function(root){
      var board = el('div', 'board');
      var b = el('div', 'balloon', '<div class="balloon__knot"></div><div class="balloon__string"></div>');
      board.appendChild(b);
      root.appendChild(board);
      this.el = b; this.board = board;

      var self = this;

      function spawn(){
        if (b.parentNode) return;
        board.appendChild(b);
        b.style.transform = 'scale(.2)';
        b.style.opacity = '0';
        requestAnimationFrame(function(){
          b.style.transition = 'transform .5s cubic-bezier(.24,1.6,.5,1),opacity .3s';
          b.style.transform = '';
          b.style.opacity = '1';
        });
      }

      function burst(){
        var rect = b.getBoundingClientRect();
        if (b.parentNode) b.parentNode.removeChild(b);
        sfx.burst();
        vibrate([12, 26, 12]);
        for (var i = 0; i < 14; i++){
          var p = el('div', 'burst');
          var a = Math.random() * Math.PI * 2;
          var r = 40 + Math.random() * 70;
          p.style.setProperty('--bx', (Math.cos(a) * r).toFixed(0) + 'px');
          p.style.setProperty('--by', (Math.sin(a) * r).toFixed(0) + 'px');
          p.style.left = (rect.left + rect.width / 2 - board.getBoundingClientRect().left) + 'px';
          p.style.top = (rect.top + rect.height / 2 - board.getBoundingClientRect().top) + 'px';
          p.style.animationDelay = (Math.random() * 60).toFixed(0) + 'ms';
          board.appendChild(p);
          (function(node){ setTimeout(function(){ if (node.parentNode) node.parentNode.removeChild(node); }, 700); })(p);
        }
        pushLog('balloon', 1, '爆');
        setTimeout(spawn, 620);
      }

      var drag = null, rect = null;

      b.addEventListener('pointerdown', function(e){
        rect = b.getBoundingClientRect();
        drag = { x0: e.clientX, y0: e.clientY };
        b.classList.add('grabbing');
        self.count++;
        addCount('balloon', 1);
        sfx.squish();
        vibrate(6);
        e.preventDefault();
        try{ b.setPointerCapture(e.pointerId); }catch(err){}
      });

      b.addEventListener('pointermove', function(e){
        if (!drag) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 132){ burst(); drag = null; return; }
        var k = dist / 132;
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        b.style.transform =
          'translate(' + (dx * 0.5).toFixed(1) + 'px,' + (dy * 0.5).toFixed(1) + 'px)' +
          ' rotate(' + (ang > 90 ? ang - 180 : ang < -90 ? ang + 180 : ang).toFixed(1) + 'deg)' +
          ' scale(' + (1 + k * 0.16).toFixed(3) + ',' + (1 - k * 0.1).toFixed(3) + ')';
      });

      function release(){
        if (!drag) return;
        drag = null;
        b.classList.remove('grabbing');
        b.style.transform = '';
        sfx.boing();
      }
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      b.addEventListener('contextmenu', function(e){ e.preventDefault(); });

      spawn();
    },
    destroy: function(){}
  };

  /* ================= 模式切换 ================= */
  var MODES = { paper: paper, gummy: gummy, face: face, slime: slime, balloon: balloon };
  var current = null;

  function mount(name){
    if (current && current.destroy) current.destroy();
    stage.innerHTML = '';
    current = MODES[name] || paper;
    current.count = 0;
    current.init(stage);
    hintEl.textContent = current.hint;
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function(c){
      c.classList.toggle('on', c.dataset.mode === name);
    });
  }

  $('chips').addEventListener('click', function(e){
    var c = e.target.closest ? e.target.closest('.chip') : null;
    if (!c) return;
    if (c.classList.contains('on')) return;
    mount(c.dataset.mode);
  });

  /* ================= 底部按钮 ================= */
  $('btnSound').addEventListener('click', function(){
    muted = !muted;
    this.textContent = muted ? '🔇 静音' : '🔊 音效';
    this.classList.toggle('off', muted);
    if (!muted) sfx.pop();
    try{ localStorage.setItem('sqwp.ninie.muted', muted ? '1' : '0'); }catch(e){}
  });

  $('btnReset').addEventListener('click', function(){
    store.total = 0; store.modes = {};
    persist();
    totalEl.textContent = '0';
    if (current) current.count = 0;
    toastMsg('计数已清零');
  });

  $('btnLog').addEventListener('click', function(){ renderLog(); $('sheet').hidden = false; });

  var MODE_NAME = { paper:'泡泡纸', gummy:'软糖', face:'包子脸', slime:'史莱姆', balloon:'气球' };
  function renderLog(){
    var list = $('logList');
    list.innerHTML = '';
    if (!store.log.length){
      list.appendChild(el('li', 'empty', '还没有记录，先去捏两下'));
      return;
    }
    store.log.slice(0, 30).forEach(function(r){
      var d = new Date(r.at);
      function p(n){ return n < 10 ? '0' + n : '' + n; }
      var time = (d.getMonth() + 1) + '-' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
      var detail = MODE_NAME[r.mode] || r.mode;
      if (r.mode === 'paper' && r.extra){
        var ms = parseInt(r.extra, 10) || 0;
        detail += ' · 一板 ' + Math.round(ms / 1000) + ' 秒';
      } else if (r.mode !== 'paper'){
        detail += ' · 捏了 1 下';
      }
      list.appendChild(el('li', null, '<b>' + detail + '</b><span class="t">' + time + '</span>'));
    });
  }

  $('btnClearLog').addEventListener('click', function(){
    store.log = [];
    persist();
    renderLog();
    toastMsg('记录已清空');
  });

  $('sheet').addEventListener('click', function(e){
    if (e.target.hasAttribute('data-close') || e.target.classList.contains('sheet__mask')){
      $('sheet').hidden = true;
    }
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape') $('sheet').hidden = true;
  });

  /* ================= 启动 ================= */
  try{
    if (localStorage.getItem('sqwp.ninie.muted') === '1'){
      muted = true;
      var sb = $('btnSound');
      sb.textContent = '🔇 静音';
      sb.classList.add('off');
    }
  }catch(e){}

  totalEl.textContent = store.total;
  mount('paper');

  // 供自检用
  window.NINIE = {
    mount: mount,
    store: store,
    modes: MODES,
    get current(){ return current; },
    muted: function(v){ muted = v; }
  };
})();
